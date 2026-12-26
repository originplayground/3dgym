// The picture: one athlete, one exercise, on a set poured in one colour. Knows nothing about panels.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { loadHuman } from '../humans/human.js';
import { Editor } from '../humans/editor.js';
import { Performance } from '../humans/performance.js';
import { LOOK, lookOf } from '../humans/wardrobe.js';
import { tempoOf } from '../humans/library.js';
import { createStage } from '../humans/stage.js';
import { Picture } from '../humans/picture.js';
import { WORLDS } from '../humans/looks.js';
import { MOVES, WORD, makeMove, formOf } from './catalogue.js';
import * as K from './kit.js';
import { Shaper } from './shaper.js';
import { Glow } from './glow.js';
import { LAB } from '../humans/looks.js';
import { workOf, namesOf } from './work.js';
import { FootCard } from './footing.js';
import { coat } from './coat.js';
import { Pace } from './pace.js';

const FITS = { male: () => import( './fits/male.js' ), female: () => import( './fits/female.js' ) }, read = {}, fits = ( who ) => read[ who ] ??= FITS[ who ]().then( ( m ) => m.default, () => ( {} ) );
const V = ( ...a ) => new THREE.Vector3( ...a ), colour = ( v ) => new THREE.Color( v ), FOV = 20, TAN = Math.tan( FOV * Math.PI / 360 ) * 2, { clamp } = THREE.MathUtils;

/** Beads, bolt heads, end caps and print: drawn, but too small to be worth drawing again into both shadow maps. */
const FINE = /weld|zinc|\bcap\b|cavity|number|label|decal|logo|knurl|thread|stitch|print/i;
export class Scene {

	/** el: the box to draw in. free(): the part of the window no panel covers, { l, r, t, b } in pixels. on: { rep, phase, view, ready } */
	constructor( el, { tier, still = false, calm = false, free, on = {} } ) {

		Object.assign( this, { el, tier, still, calm, free, on, people: {}, kept: new Map(), playing: ! calm, speed: 1, view: 'main', turn: 0, mix: {}, rested: 0 } ); const phone = this.phone = matchMedia( '(pointer: coarse)' ).matches;
		const r = this.r = new THREE.WebGLRenderer( { antialias: tier !== 'high', powerPreference: 'high-performance', preserveDrawingBuffer: still } ); r.debug.checkShaderErrors = !! import.meta.env?.DEV; r.toneMapping = THREE.NeutralToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; el.append( r.domElement );
		this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera( FOV, 1, 0.1, 40 ); this.stage = createStage( r, this.scene, { shadow: tier !== 'low', map: tier === 'high' ? 2048 : 1024, rays: tier === 'high' ? 64 : 24 } );
		this.pic = new Picture( r, { direct: tier !== 'high', exposures: phone ? 32 : 64 } ); this.g = new THREE.Group(); this.scene.add( this.g );
		const o = this.orbit = new OrbitControls( this.cam, r.domElement ); Object.assign( o, { enableDamping: true, dampingFactor: 0.07, enablePan: false, minDistance: 0.6, maxDistance: 14, minPolarAngle: 0.25, maxPolarAngle: 1.62, rotateSpeed: 0.7 } );
		o.addEventListener( 'start', () => { this.fly = null; if ( this.view ) { this.view = null; on.view?.( null ); } } ); o.addEventListener( 'end', () => { const c = this.cam.position, t = o.target; this.letter( Math.atan2( c.x - t.x, c.z - t.z ) ); } );
		this.pace = new Pace( () => this.resize() ); this.seen = new THREE.Matrix4(); this.last = performance.now(); r.domElement.addEventListener( 'webglcontextlost', ( e ) => { e.preventDefault(); r.setAnimationLoop( null ); on.lost?.(); } );

	}

	// ---- athlete and exercise
	person( who, progress ) {

		return this.people[ who ] ??= ( async () => { fits( who ); // seen as soon as the body is here; the surface data for muscle, cloth and shape follows

			const h = await loadHuman( who, { tier: this.tier, kit: 'studio', progress } ); await h.hair?.ready; h.shades( false ); if ( h.meshes.hoops ) h.meshes.hoops.visible = who === 'female'; h.root.traverse( ( o ) => { if ( o.isMesh ) o.frustumCulled = false; } );
			const P = { who, h, sig: null, shape: new Shaper( h ), glow: new Glow( h ), ease: 0 }; P.edit = () => { if ( ! P.edited ) { P.edited = Editor.load( h ).then( ( ed ) => { P.ed = ed; P.shape.edit( ed ); } ); P.edited.catch( () => {} ); } return P.edited; };

		P.edit(); return P;

		} )().catch( ( e ) => { delete this.people[ who ]; throw e; } );

	}

	/** Set up one exercise. Same equipment stays standing when only technique changed. body: { shape, look } from the studio. */
	async use( { who, key, form, load, thumb, body, feet = 'own' }, progress ) {

		const n = ++ this.turn, stale = () => this.turn !== n, P = await this.person( who, progress ); if ( stale() ) return null; const rigId = `${ key }-${ load }-${ who }`, same = this.rigId === rigId, fresh = this.key !== key || this.P !== P;
		const look = body?.look ? lookOf( who, body.look ) : LOOK[ who ], shoe = feet === 'bare' || feet === 'own' ? feet === 'own' ? look.shoeCut : 'bare' : look.shoeCut === 'bare' ? 'barefoot' : look.shoeCut, sig = JSON.stringify( body ?? 0 ) + shoe + ( feet === 'glass' ? '*' : '' ), dressed = P.sig !== sig; if ( dressed ) { await Promise.all( [ P.edit(), body?.look && P.h.hair?.whole() ] ); if ( stale() ) return null; P.sig = null; P.h.see( feet === 'glass' ); const shod = await P.ed.wear( shoe ); if ( stale() ) return null; P.sig = sig; if ( P.ed.dress( look ) || shod ) { P.shape = P.shape.refit(); P.glow.refit(); P.built = false; } P.ed.set( body?.shape ?? {} ); P.h.adorn( look, JSON.stringify( P.ed.values ) ); }
		if ( dressed ) for ( const [ k, v ] of this.kept ) if ( v.e.h === P.h ) this.drop( k ); // set up for another body
		const X = MOVES[ key ], plain = ! body && ( feet === 'own' || feet === 'bare' ) && load === undefined && ( thumb ?? 'around' ) === 'around' && JSON.stringify( { ...formOf( X, who ), ...form } ) === JSON.stringify( formOf( X, who ) ), had = this.kept.get( rigId ), id = JSON.stringify( [ form, thumb ] ), rig = had?.rig ?? await X.rig( P.h, load ?? X.start?.[ who ] ); if ( stale() ) return null;
		if ( ! had ) { coat( rig, this.mix ); rig.traverse( ( o ) => { if ( o.isMesh ) { o.receiveShadow = true; o.castShadow = ! FINE.test( o.name ); } } ); await this.ready( rig, P ); if ( stale() ) { rig.traverse( ( o ) => o.geometry?.dispose() ); return null; } }
		if ( P.h.hair ) P.h.hair.backZ = undefined; const e = had?.id === id ? had.e : await makeMove( key, P.h, { form, load, thumb, rig, tape: plain && ( await fits( who ) )[ key ] && { play: ( await fits( who ) )[ key ], at: 0 } } ); if ( stale() ) return null; if ( P.h.hair ) P.h.hair.backZ = e.backZ ??= P.h.hair.backZ; this.kept.delete( rigId ); this.kept.set( rigId, { e, rig, id } ); while ( this.kept.size > ( this.phone ? 2 : 5 ) ) this.drop( this.kept.keys().next().value );
		if ( rig !== this.e?.m ) { this.pace.reset( 28 ); if ( this.e ) this.g.remove( this.e.m ); this.g.add( rig ); coat( rig, this.mix ); }
		if ( this.P !== P ) { if ( this.P ) this.g.remove( this.P.h.root ); this.g.add( P.h.root ); } if ( fresh || dressed ) { P.h.ease = P.ease = 0; P.glow.clear(); }
		Object.assign( this, { P, e, X, key, rigId } ); this.work = workOf( key, e ); e.startsTop ??= X.startsTop; e.stick ??= X.stick; e.period ??= X.period; this.fr = this.measure();
		const old = fresh ? null : this.act, a = this.act = new Performance( P.h, e, { reps: 10, rest: 4, time: tempoOf( X ), on: { rep: ( r ) => this.on.rep?.( r ), phase: ( p ) => this.on.phase?.( p ) } } ); if ( old ) { a.clock = old.clock; a.rep = old.rep; a.set = old.set; a.s = old.s; a.t = old.t; }
		const p = fresh ? ( e.startsTop ? 1 : 0 ) : this.p; if ( this.footcard ) this.footprint( p ); if ( this.playing ) a.update( 1e-4, this.cam ); else this.pose( p ); this.muscles(); if ( fresh ) { if ( P.h.hair ) P.h.hair.fresh = true; this.frame( this.view ?? 'main', ! this.shown ); this.shown = true; }
		if ( this.tier !== 'low' && ( fresh || ! same ) ) this.floor(); this.settling = this.settle( P, e, `${ rigId }-${ JSON.stringify( [ form, thumb ] ) }`, stale ); return e;

	}

	/** Let go of equipment that has been put away. */
	drop( id ) { const k = this.kept.get( id ); this.kept.delete( id ); if ( k && k.rig !== this.e?.m ) k.rig.traverse( ( o ) => o.geometry?.dispose() ); }
	/** Shaders are built while the last exercise is still on screen, so that the new one arrives without a hitch. */
	async ready( rig, P ) { const r = this.r, jobs = [], n0 = r.info.programs.length; r.setRenderTarget( this.pic.direct ? null : this.pic.frame ); try { jobs.push( r.compileAsync( rig, this.cam, this.scene ) ); if ( ! P.built ) { P.built = true; jobs.push( r.compileAsync( P.h.root, this.cam, this.scene ) ); } } finally { r.setRenderTarget( null ); } if ( r.info.programs.length === n0 ) return; /* nothing new to compile */ await Promise.race( [ Promise.all( jobs ).catch( () => {} ), new Promise( ( f ) => setTimeout( f, 4000 ) ) ] ); }
	/** Fetch what an exercise needs before it is asked for. */
	warm( key ) { const id = MOVES[ key ]?.rig?.id; if ( id ) K.fetchMachine( id )?.catch( () => {} ); }
	/** The rest of the gym comes in one piece at a time while nothing else is going on. */
	async stock() { if ( navigator.connection?.saveData ) return; const idle = () => new Promise( ( r ) => ( window.requestIdleCallback ?? ( ( f ) => setTimeout( f, 200 ) ) )( r ) ); for ( const f of [ ...K.machineIds().map( ( id ) => () => K.fetchMachine( id ) ), ...K.free ] ) { await idle(); await f().catch( () => {} ); } }

	/** Muscle, creases and cloth for this movement, worked out beside the picture and eased in when they are ready. */
	async settle( P, e, id, stop ) {

		if ( ! P.edited ) await new Promise( ( r ) => setTimeout( r, 120 ) ); await P.edit(); if ( stop() ) return; const names = namesOf( this.X ), job = P.shape.run( id, e, { muscles: this.X.muscles, names, stop, lit: ( ch ) => { if ( ! stop() ) { P.glow.lay( names, ch, Object.keys( this.X.stretch ?? {} ) ); this.rested = 0; } } } ); if ( ! this.playing ) this.pose( this.p );
		if ( await job && ! stop() ) { P.ease = 1; if ( this.calm || this.still ) P.h.ease = 1; if ( ! this.playing ) this.pose( this.p ); this.rested = 0; return true; }

	}

	floor() { this.g.updateMatrixWorld( true ); this.stage.ground( 0, this.g, this.still ); this.stage.place( 0, this.g ); this.stage.place( 1, { position: V(), rotation: V(), visible: false } ); }

	/** The body through the whole movement, and as much of the equipment as belongs in the picture. */
	measure() { const f = this.e.frame(), b = new THREE.Box3( V( f.at.x - f.w / 2, f.at.y - f.h / 2, f.at.z - f.w / 2 ), V( f.at.x + f.w / 2, f.at.y + f.h / 2, f.at.z + f.w / 2 ) ), m = new THREE.Box3().setFromObject( this.e.m ), lim = b.clone().expandByScalar( 0.12 ); if ( ! m.isEmpty() ) b.union( m.intersect( lim ) ); b.min.y = Math.max( 0, b.min.y ); const c = b.getCenter( V() ), s = b.getSize( V() ); return { at: c, h: s.y, w: Math.max( s.x, s.z ), body: f }; }

	pose( p, effort = 0.4 ) { this.p = p; if ( ! this.e ) return; const h = this.P.h; this.e.solve( { p, effort } ); this.act.eyes( 0, 2 ); this.act.blinkT = 9; this.act.face( 0, { effort, exhale: 0, breath: 0, f: 0, calm: 0 } ); h.commit( this.act.t, 0 ); this.rested = 0; }
	/** Put the movement at p and hold it there. */
	seek( p ) { this.play( false ); if ( this.e ) this.e.life = null; this.pose( p ); if ( this.act?.cyc ) this.act.clock = p * ( this.e.period ?? 1 ); const b = this.e?.beats?.find( ( x ) => p < x[ 0 ] )?.[ 1 ]; if ( b && this.act ) this.on.phase?.( this.act.phase = b ); } // the words follow the picture
	play( on ) { this.playing = on; this.rested = 0; }

	/** The footprint card in el, or none. */
	footprint( p = this.p, el = this.footcard?.el ) { this.footcard = el ? this.footcard?.el === el ? this.footcard : new FootCard( el ) : null; if ( el && this.e ) this.footcard.set( this.e, this.X.label, p ?? 0 ); }
	// ---- muscles
	/** only: one muscle, or null for all that work. whole: the body without its skin, every muscle in view, instead of light on the skin. */
	muscles( on = this.glow, only = this.only, whole = this.whole ) {

		const lab = !! ( on && whole ), moved = lab !== !! this.lab; Object.assign( this, { glow: on, only, whole, lab } ); if ( moved && this.place ) this.world( this.place ); const P = this.P; if ( ! P ) return; this.rested = 0;
		if ( lab && ! P.ana ) this.strip( P ).catch( ( e ) => { console.error( e ); this.on.trouble?.(); } ); const ready = lab && P.ana?.mesh; if ( ready ) P.ana.want = 1; else if ( P.ana?.mesh ) P.ana.want = 0; P.glow.want = ( on || only ) && ! ready ? 1 : 0; if ( ready && ( this.calm || this.still ) ) P.ana.show = 1;

	}
	/** Lay out the muscles of this athlete: once, when first asked for. */
	async strip( P ) {

		P.ana = {}; try { await P.edit(); const { Anatomy } = await import( './anatomy.js' ), A = await Anatomy.open( P.ed, P.glow ); P.shape = P.shape.refit(); P.glow.refit(); P.ana = A; this.rested = 0; } catch ( e ) { P.ana = null; throw e; }
		this.pic.direct || await this.r.compileAsync( P.h.root, this.cam, this.scene ).catch( () => {} ); if ( this.P !== P ) return; this.muscles(); const n = this.turn; this.settling = this.settle( P, this.e, `${ this.rigId }-whole`, () => this.turn !== n ); await this.settling;

	}
	/** Light up what works at this very moment: brighter while lifting than while lowering, left and right by themselves. */
	light( dt ) {

		const P = this.P, a = this.act; if ( ! P || ! a ) return false; let busy = false; if ( P.h.ease !== P.ease ) { P.h.ease = P.ease > P.h.ease ? Math.min( P.ease, P.h.ease + dt / 0.35 ) : P.ease; if ( ! this.playing ) this.pose( this.p ); busy = true; }
		const A = P.ana?.mesh ? P.ana : null, bare = A && ( A.want || A.show ); if ( ! P.glow.want && ! P.glow.show && ! bare ) { this.levels = null; return busy; } const all = this.work( this.p, this.playing ? a.phase : 'press' ); this.levels = all; const now = this.only ? { [ this.only ]: all[ this.only ] } : all, t = this.calm || this.still ? 9 : dt; if ( bare ) { A.lay( P.glow.names ); busy = A.set( now, t, Object.keys( this.X.stretch ?? {} ) ) || busy; } return P.glow.set( now, t ) || busy;

	}

	// ---- colour
	world( name = this.place, cut = this.calm || this.still ) { this.place = name; const to = this.lab ? LAB : WORLDS[ name ]; this.dye = { from: this.mix.set === undefined ? to : { ...this.mix }, to, k: cut ? 1 : 0, lit: false }; if ( cut ) this.blend( 0 ); }
	blend( dt ) {

		const d = this.dye; if ( ! d ) return false; d.k = Math.min( 1, d.k + dt / 1.1 ); const e = d.k * d.k * ( 3 - 2 * d.k );
		for ( const [ n, v ] of Object.entries( { grid: 0, ...d.to } ) ) if ( ! /label$|ink/.test( n ) ) this.mix[ n ] = /^(key|sky|grid)$/.test( n ) ? ( d.from[ n ] ?? 0 ) + ( v - ( d.from[ n ] ?? 0 ) ) * e : colour( d.from[ n ] ).lerp( colour( v ), e ).getHex();
		this.stage.paint( this.mix ); ( this.scene.background ??= new THREE.Color() ).set( this.mix.set ); if ( this.e ) coat( this.e.m, this.mix ); if ( ! d.lit && d.k >= 0.5 ) { this.stage.reflect( d.to ); d.lit = true; } if ( d.k === 1 ) this.dye = null; this.rested = 0; return true;

	}

	// ---- camera
	letter( az, cut = false ) {

		if ( ! this.e ) return; const { w, h } = this.size, f = this.free(), back = Math.max( 2.3, this.fr.w / 2 + 1.1 ), d = this.dist + back, see = TAN * d, tall = see * ( f.b - f.t ) / h * 0.94, fit = see * this.cam.aspect * ( f.r - f.l ) / w * 0.9;
		this.stage.word( { text: WORD[ this.X.group ] ?? 'GYM3D', az, x: this.fr.at.x, z: this.fr.at.z, back, fit, tall: Math.min( 3.3, tall ), stretch: 2.2 }, cut );

	}

	/** Where to stand for a view: { t, d, az, el } */
	spot( view ) {

		const v = this.X.view ?? { az: 0.6, el: 0.05 }, F = this.fr, { w, h } = this.size, f = this.free(), dist = ( H, W ) => Math.max( H * h / ( f.b - f.t ), W * w / ( f.r - f.l ) / this.cam.aspect ) / TAN;
		if ( view === 'grip' && this.e.held?.length ) return this.closeup( dist ); if ( view === 'feet' ) return this.lowdown( dist );
		if ( view === 'main' && this.X.close ) { const P = this.P.h.pose, n = this.X.close, t = n.on.reduce( ( o, k ) => o.add( P.at( k ) ), V() ).divideScalar( n.on.length ).add( V( 0, n.up ?? 0, 0 ) ); return { t, d: dist( n.h, n.h * 0.9 ), az: v.az, el: v.el }; } // the work is in the hand: go close
		const front = view === 'front' && this.X.front, az = { front: front ? front.az : 0, side: Math.PI / 2 * ( Math.sin( v.az ) < 0 ? - 1 : 1 ), back: Math.PI }[ view ] ?? v.az, d = dist( F.h * 1.06, F.w * 1.04 ) + F.body.w * 0.2; return { t: F.at.clone(), d, az, el: view === 'main' ? v.el : front ? front.el : 0.05 };

	}
	closeup( dist ) { // the side of the hand nothing stands in front of, knuckles and thumb in sight

		const P = this.P.h.pose, i = Math.sin( ( this.X.view?.az ?? 0.6 ) ) < 0 ? 1 : 0, s = 'LR'[ i ], W = P.at( `wrist.${ s }` ).clone(), T = P.at( `finger1-3.${ s }` ), K = P.at( `finger3-1.${ s }` ), t = W.clone().lerp( K, 0.8 ), out = t.clone().sub( P.at( 'spine02' ) ).setY( 0 ).normalize(), thumb = T.clone().sub( K ).normalize(), ray = new THREE.Raycaster(); let best, score = - 9; const elbow = P.at( `lowerarm01.${ s }` ), head = P.at( 'head' );
		const near = ( a, dir, r ) => { const v = a.clone().sub( t ), k = v.dot( dir ); return k > 0 && v.addScaledVector( dir, - k ).length() < r; };
		for ( let a = 0; a < 24; a ++ ) for ( const el of [ - 0.05, 0.2, 0.45 ] ) { const az = a / 24 * Math.PI * 2, dir = V( Math.sin( az ) * Math.cos( el ), Math.sin( el ), Math.cos( az ) * Math.cos( el ) ); if ( t.y + dir.y * 1.5 < 0.05 ) continue; ray.set( t.clone().addScaledVector( dir, 0.07 ), dir ); ray.far = 1.6; const blocked = ray.intersectObject( this.e.m, true ).length || near( elbow, dir, 0.1 ) || near( head, dir, 0.18 ) || near( P.at( 'spine02' ), dir, 0.24 ); const q = dir.dot( thumb ) * 0.8 + dir.dot( out ) * 0.35 - Math.abs( el - 0.2 ) * 0.3 - ( blocked ? 3 : 0 ); if ( q > score ) { score = q; best = { t, az, el }; } }
		this.palm = `finger3-1.${ s }`; this.step = K.clone(); return { ...best, d: Math.max( 0.95, dist( 0.36, 0.36 ) ) };

	}
	/** Both feet from the side, low, from where nothing stands in front of them. The camera then goes along with the nearer foot. */
	lowdown( dist ) {

		const P = this.P.h.pose, near = Math.sin( this.X.view?.az ?? 0.6 ) < 0 ? 1 : 0, s = 'LR'[ near ], a = P.at( `foot.${ s }` ), b = P.at( `toe1-1.${ s }` ), t = a.clone().lerp( b, 0.45 ), along = b.clone().sub( a ).setY( 0 ).normalize(), out = V( along.z, 0, - along.x ).multiplyScalar( near ? - 1 : 1 ), ray = new THREE.Raycaster(); let best, score = - 9; this.along = `foot.${ s }`; this.step = a.clone();
		for ( const turn of [ 0, 0.35, - 0.35, 0.7, - 0.7, 1.1, - 1.1 ] ) for ( const el of [ 0.10, 0.24, 0.42 ] ) { const h = out.clone().applyAxisAngle( V( 0, 1, 0 ), turn ), dir = h.multiplyScalar( Math.cos( el ) ).setY( Math.sin( el ) ); let hid = 0; for ( const o of [ a, b, t ] ) { ray.set( o.clone().setY( Math.max( o.y, 0.03 ) + 0.02 ).addScaledVector( dir, 0.09 ), dir ); ray.far = 1.6; if ( ray.intersectObject( this.e.m, true ).some( ( q ) => q.object.visible ) ) hid ++; } const k = - hid * 3 - Math.abs( turn ) - el * 1.2; if ( k > score ) { score = k; best = { t: t.clone().setY( t.y + 0.05 ), az: Math.atan2( dir.x, dir.z ), el }; } }
		return { ...best, d: Math.max( 1.15, dist( 0.42, 0.52 ) ) };

	}
	/** Go with the foot, so that landing and push-off are both in the picture, or with the hand, so that it never leaves it. */
	follow( dt ) { const n = this.view === 'grip' ? this.palm : this.footcard && this.along, a = n && ! this.fly && this.P?.h.pose.at( n ); if ( ! a ) return; const k = this.playing ? 1 - Math.exp( - dt * 14 ) : 1, d = a.clone().sub( this.step ).multiplyScalar( k ); this.step.add( d ); this.orbit.target.add( d ); this.cam.position.add( d ); }
	frame( view, cut = false ) {

		if ( ! this.e ) return; this.view = view; const s = this.spot( view ), to = V( Math.sin( s.az ) * Math.cos( s.el ), Math.sin( s.el ), Math.cos( s.az ) * Math.cos( s.el ) ).multiplyScalar( s.d ).add( s.t ); if ( view !== 'grip' && view !== 'feet' ) { this.dist = s.d; this.stage.room( Math.max( 9, s.d * 1.2 ) ); } this.orbit.maxDistance = Math.max( 9, s.d * 1.2 ); this.letter( s.az, cut || this.calm || this.still );
		if ( cut || this.calm || this.still ) { this.cam.position.copy( to ); this.orbit.target.copy( s.t ); this.orbit.update(); this.fly = null; } else this.fly = { k: 0, p0: this.cam.position.clone(), t0: this.orbit.target.clone(), p1: to, t1: s.t }; this.rested = 0;

	}
	glide( dt ) {

		const m = this.fly; if ( ! m ) return; m.k = Math.min( 1, m.k + dt / 0.9 ); const e = 1 - ( 1 - m.k ) ** 4, a = new THREE.Spherical().setFromVector3( m.p0.clone().sub( m.t0 ) ), b = new THREE.Spherical().setFromVector3( m.p1.clone().sub( m.t1 ) ); let da = b.theta - a.theta; da -= Math.round( da / ( 2 * Math.PI ) ) * 2 * Math.PI;
		this.orbit.target.lerpVectors( m.t0, m.t1, e ); a.set( a.radius + ( b.radius - a.radius ) * e, a.phi + ( b.phi - a.phi ) * e, a.theta + da * e ); this.cam.position.setFromSpherical( a ).add( this.orbit.target ); if ( m.k === 1 ) this.fly = null;

	}
	/** Pixels to a CSS pixel: as fine as the screen up to a limit on the whole picture, then the rung of the ladder. Held still, as fine as may be. */
	fine() { const { w, h } = this.size, top = Math.min( devicePixelRatio, this.phone ? 2 : 1.75, Math.max( 0.9, Math.sqrt( 3.8e6 / ( w * h ) ) ) ); return Math.max( Math.min( 0.8, top ), this.sharp ? Math.min( top, top * this.pace.rung.size * 1.5 ) : top * this.pace.rung.size ); }
	resize() {

		const w = this.el.clientWidth, h = this.el.clientHeight, f = this.free(); this.size = { w, h }; this.cam.aspect = w / h; this.cam.setViewOffset( w, h, Math.round( w / 2 - ( f.l + f.r ) / 2 ), Math.round( h / 2 - ( f.t + f.b ) / 2 ), w, h ); this.dpr = this.fine(); this.pic.smooth( this.sharp ? 4 : this.pace.rung.samples ); this.stage.sharpness( this.sharp ? 1 : this.pace.rung.shadow ); this.r.setPixelRatio( this.dpr ); this.r.setSize( w, h ); this.pic.resize(); this.rested = 0; if ( this.e ) this.draw(); // a new size wipes the canvas: fill it again before it is shown

	}

	// ---- loop
	start() { this.last = performance.now(); this.r.setAnimationLoop( ( t ) => this.tick( t ) ); }
	stop() { this.r.setAnimationLoop( null ); this.r.dispose(); this.r.domElement.remove(); }
	draw() { this.pic.live( this.scene, this.cam ); }
	lens() { const dir = this.cam.getWorldDirection( V() ), focus = this.orbit.target.clone().sub( this.cam.position ).dot( dir ); return { focus, lens: Math.min( 0.02, 0.0036 * focus ) }; }
	tick( now ) {

		const raw = Math.min( 100, Math.max( 0, now - this.last ) ), dt = raw / 1000; this.last = now; let busy = this.blend( dt ) | this.stage.update( dt ) | ( this.e && this.tier !== 'low' && this.stage.settle() ); this.glide( dt ); this.follow( dt ); this.orbit.update();
		if ( this.playing && this.act ) { this.act.update( dt * this.speed, this.cam ); this.p = this.act.p; } busy |= this.light( dt ); this.footcard?.draw( this.p ); this.on.tick?.( now );
		this.cam.updateMatrixWorld(); const same = this.cam.matrixWorld.equals( this.seen ); this.seen.copy( this.cam.matrixWorld );
		if ( this.playing || busy || ! same || this.rested < 6 ) { this.rested = this.playing || busy || ! same ? 0 : this.rested + 1; if ( this.sharp && ! this.rested ) { this.sharp = false; this.resize(); } else this.draw(); } else { if ( ! this.sharp ) { this.sharp = true; if ( Math.abs( this.fine() - this.dpr ) > 0.02 || this.pace.rung.shadow < 1 ) { const n = this.rested; this.resize(); this.rested = n; } } this.pic.expose( this.scene, this.cam, this.stage, this.lens() ); return; } // at rest the photograph develops
		if ( this.playing || ! same ) this.pace.frame( raw );

	}

}
