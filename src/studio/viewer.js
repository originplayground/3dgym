// One WebGL context for the whole canvas of cards: every preview is rendered here and copied into the card's own 2D canvas.
import * as THREE from 'three';
import { createStage } from '../humans/stage.js';
import { WORLDS } from '../humans/looks.js';
import { coat } from '../atlas/coat.js';
import { Pace } from '../atlas/pace.js';
import { Athlete } from '../humans/athlete.js';
import { LOOKS } from '../humans/looks.js';
import { EXERCISES } from '../humans/library.js';
import { TONES, wordOf } from '../humans/sets.js';
import { buildScene, corners } from './scenes.js';

const V = ( x, y, z ) => new THREE.Vector3( x, y, z );
const body = ( az ) => ( a ) => ( { stand: true, at: V( 0, a.H * 0.5, 0 ), dist: a.H * 2.72, az } ), head = ( az, el = 0.02, up = 0.045, dist = 0.84 ) => ( a ) => ( { stand: true, at: a.human.pose.at( 'head' ).clone().add( V( 0, up, 0.03 ) ), dist, az, el } ), kit = ( az ) => ( a ) => ( { stand: true, at: V( 0, a.H * 0.55, 0 ), dist: a.H * 2.35, az, kit: true } );
/** The second angle: from the side, unless the first already is one, then from the front. */
export const second = ( ex ) => Math.abs( EXERCISES[ ex ].view?.az ?? 0 ) > 0.85 && EXERCISES[ ex ].move ? 'Front' : 'Side';
const lift = ( side ) => ( a ) => {

	const e = a.recipe.exercise, X = EXERCISES[ e ]; if ( X.move ) { const f = a.fr, v = X.view, front = second( e ) === 'Front', q = side ? front ? { az: X.front?.az ?? 0, el: X.front?.el ?? 0.06 } : { az: v.az < 0 ? - 1.5 : 1.5, el: 0.05 } : v; return { at: f.at.clone(), dist: Math.max( f.h * 1.18, f.w * 1.5, 1.5 ) / ( 2 * Math.tan( 12 * Math.PI / 180 ) ), az: q.az, el: q.el ?? 0.05, live: true, word: X.word }; }
	const at = { squat: V( 0, 0.95, - 0.05 ), pulldown: V( 0, 1.12, - 0.1 ), press: V( 0.1, 0.98, 0.1 ) }[ e ], az = { squat: [ 0.12, 1.42 ], pulldown: [ - 0.95, - 1.52 ], press: [ 0.35, 1.45 ] }[ e ][ side ]; return { at, dist: { squat: 4.4, pulldown: 4.7, press: 4.2 }[ e ], az, el: 0.05, live: true, word: X.word };

};
/** Low and close on the shoes. live: beside the nearer foot, going along with it. */
const feet = ( live ) => ( a ) => { const P = a.human.pose; if ( ! live ) return { stand: true, kit: true, at: V( P.at( 'foot.L' ).x * 0.4, 0.085, P.at( 'foot.L' ).z + 0.06 ), dist: 1.55, az: 0.85, el: 0.2 }; const s = ( EXERCISES[ a.recipe.exercise ].view?.az ?? 0.6 ) < 0 ? 'R' : 'L', f = P.at( `foot.${ s }` ); return { at: V( f.x, f.y + 0.01, f.z + 0.06 ), dist: 1.5, az: s === 'L' ? 1.35 : - 1.35, el: 0.14, live: true, word: EXERCISES[ a.recipe.exercise ].word }; };
/** The ten reference views, then the live ones. */
export const VIEWS = {
	'body-front': body( 0 ), 'body-left': body( Math.PI / 2 ), 'body-back': body( Math.PI ), 'face-front': head( 0 ), 'face-left': head( Math.PI / 2 ), 'kit-front': kit( 0.35 ), 'kit-left': kit( Math.PI / 2 ), 'kit-back': kit( Math.PI - 0.35 ), 'hair-front': head( 0.5, 0.18, 0.075, 0.9 ), 'hair-left': head( 2.2, 0.12, 0.05, 1.05 ),
	'kit-feet': feet( false ), 'form-front': lift( 0 ), 'form-left': lift( 1 ), 'form-feet': feet( true ),
};
export const TEN = [ [ 'Body', [ 'body-front', 'body-left', 'body-back' ] ], [ 'Face', [ 'face-front', 'face-left' ] ], [ 'Outfit', [ 'kit-front', 'kit-left', 'kit-back' ] ], [ 'Hair', [ 'hair-front', 'hair-left' ] ] ];
/** Everything a card may be compared with. */
export const REFS = [ ...TEN.flatMap( ( t ) => t[ 1 ] ), 'kit-feet' ];

export class Viewer {

	constructor( { tier = 'high', world, max = [ 1200, 1200 ] } = {} ) {

		this.tier = tier; const r = this.r = new THREE.WebGLRenderer( { antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' } ); r.setPixelRatio( 1 ); r.setSize( ...max, false ); this.max = max;
		r.toneMapping = THREE.NeutralToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.setScissorTest( true );
		this.scene = new THREE.Scene(); this.stage = createStage( r, this.scene, { map: tier === 'high' ? 2048 : 1024 } ); this.world( this.home = WORLDS[ world ] ? world : 'ultramarine' ); this.set = {};
		this.cam = new THREE.PerspectiveCamera( 24, 1, 0.05, 60 ); this.people = {}; this.time = 0; this.pace = new Pace( () => {}, tier === 'high' ? {} : { long: 44, calm: 36 } ); // a phone draws at half rate here

	}

	/** The set, one colour. */
	world( name ) { if ( this.on === name ) return; this.on = name; const w = this.w = TONES[ name ]; this.stage.paint( w ); this.stage.reflect( w ); this.scene.background = new THREE.Color( w.set ); this.coated = null; if ( this.a?.rig ) this.dress(); }
	/** What stands behind the athlete: a colour, a scene and perhaps a word (src/humans/sets.js). Nothing chosen: the exercise's own word in the house colour. */
	async backdrop( set = {}, name = '' ) {

		this.world( TONES[ set.colour ] ? set.colour : this.home ); this.set = set; this.name = name; const kind = set.scene ?? 'word', key = kind === 'word' || kind === 'open' ? '' : `${ kind } ${ this.on } ${ this.tier }`; if ( key === ( this.built ?? '' ) ) return;
		const g = key ? await buildScene( kind, this.w, { low: this.tier !== 'high' } ) : null; if ( this.scenery ) { this.scene.remove( this.scenery ); this.scenery.userData.dispose(); } this.scenery = g; this.built = key; if ( g ) this.scene.add( g ); this.stage.room( /roof|dunes|track/.test( key ) ? 11.2 : 0 );

	}
	/** How much further back the scene has to stand for this machine, seen from this side. */
	behind( s ) {

		const m = this.a.rig; if ( s.stand || ! m ) return 0; const by = m.userData.reach ??= {}, k = s.az.toFixed( 2 ); if ( by[ k ] === undefined ) { const c = Math.cos( s.az ), n = Math.sin( s.az ); let z = 0; m.updateWorldMatrix( true, true ); corners( m, 11, ( q ) => { const x = q.x - s.at.x, y = q.z - s.at.z; if ( Math.abs( c * x - n * y ) < 2 ) z = Math.max( z, - n * x - c * y ); } ); by[ k ] = z; } return Math.max( 0, by[ k ] + 0.15 - this.scenery.userData.front );

	}
	dress() { const m = this.a.rig; if ( m && this.coated !== m ) { coat( m, this.w ); this.coated = m; } }

	async use( who, progress ) {

		this.people[ who ] ??= Athlete.load( who, { tier: this.tier, progress } ); const a = await this.people[ who ]; if ( this.a && this.a !== a ) this.scene.remove( this.a.group ); this.a = a; this.scene.add( a.group ); return a;

	}

	/** Bring the athlete to a recipe. Calls run one after another. */
	apply( recipe ) { return this.queue = ( this.queue ?? Promise.resolve() ).catch( () => {} ).then( async () => { const a = await this.use( recipe.who ); a.onflesh = () => { if ( this.a === a ) this.onflesh?.(); }; const r = await a.apply( recipe ); a.H = a.editor.measure().height / 100; this.standing = undefined; await this.backdrop( recipe.set, recipe.name ); this.dress(); return r; } ); }

	pose( stand, dt ) {

		const a = this.a;
		if ( stand ) { if ( this.standing ) return; if ( a.human.hair ) a.human.hair.backZ = undefined; a.stand(); for ( const k of Object.keys( a.human.morphs ) ) if ( ! /^c\d$/.test( k ) ) a.human.setMorph( k, 0 ); for ( const [ k, v ] of Object.entries( LOOKS[ a.human.who ].face ) ) a.human.setMorph( k, v ); a.human.setSkin( { sweat: 0.05, flush: 0 } ); this.standing = true; return; }
		if ( this.standing !== false ) { a.rig.visible = true; if ( a.human.hair ) a.human.hair.backZ = a.back; if ( a.human.hair ) a.human.hair.fresh = true; } this.standing = false; if ( dt >= 0 ) a.update( dt, this.cam );

	}

	/** Draw one view into a 2D canvas. orbit: [ azimuth, elevation, zoom ] added by the viewer's hand. */
	draw( canvas, view, { dt = - 1, orbit = [ 0, 0, 1 ], neutral = false } = {} ) {

		const a = this.a; if ( ! a?.recipe || ! canvas.width ) return; const at = typeof view === 'function' ? view : VIEWS[ view ], probe = at( a ); a.light( ! probe.stand && !! this.muscles, probe.stand ? - 1 : dt ); this.pose( !! probe.stand, dt ); const s = at( a ), fine = dt > 0 ? this.pace.rung.size : 1, w = Math.round( Math.min( canvas.width, this.max[ 0 ] ) * fine ), h = Math.round( Math.min( canvas.height, this.max[ 1 ] ) * fine ), c = this.cam;
		if ( neutral ) a.human.paint( { top: 0x8d8f91, bottom: 0x7d7f82, shoe: 0xb9b9b6, socks: 0xb9b9b6, topPat: 'plain', bottomPat: 'plain', print: 'none' } );
		const az = s.az + orbit[ 0 ], el = THREE.MathUtils.clamp( ( s.el ?? 0.03 ) + orbit[ 1 ], - 0.12, 1.2 ), d = s.dist * orbit[ 2 ] * Math.max( 1, ( s.stand ? 0.44 : 0.78 ) / ( w / h ) );
		c.aspect = w / h; c.position.set( Math.sin( az ) * Math.cos( el ), Math.sin( el ), Math.cos( az ) * Math.cos( el ) ).multiplyScalar( d ).add( s.at ); c.position.y = Math.max( 0.06, c.position.y ); c.lookAt( s.at ); c.updateProjectionMatrix();
		const open = ! s.stand || s.kit, word = ! open ? null : wordOf( this.set, this.name, s.word ?? '' ), B = 2.4;
		/* The place stays put for the first half radian of a turn, so it moves as a real one would, and then comes round with the camera. */
		if ( this.scenery ) { const g = this.scenery, turn = s.az + orbit[ 0 ] - THREE.MathUtils.clamp( orbit[ 0 ], - 0.5, 0.5 ); g.visible = open; g.rotation.y = turn; g.position.set( s.at.x, 0, s.at.z ).add( V( - Math.sin( turn ), 0, - Math.cos( turn ) ).multiplyScalar( this.behind( s ) ) ); }
		this.stage.word( ! word ? null : { text: word, az, x: s.at.x, z: s.at.z, back: B, fit: 0.44 * ( d + B ) * c.aspect * 0.92, tall: 0.44 * ( d + B ) * 0.86, stretch: 2.2 }, true );
		this.r.setViewport( 0, 0, w, h ); this.r.setScissor( 0, 0, w, h ); this.r.render( this.scene, c ); canvas.getContext( '2d' ).drawImage( this.r.domElement, 0, this.max[ 1 ] - h, w, h, 0, 0, canvas.width, canvas.height );
		if ( neutral ) a.human.paint( a.recipe.look );

	}

	/** Still images of a set of views: { view: canvas }. */
	stills( views, w = 400, h = 480 ) { const out = {}; for ( const v of views ) { const c = document.createElement( 'canvas' ); c.width = w; c.height = h; this.draw( c, v, { neutral: v.startsWith( 'body' ), dt: v.startsWith( 'form' ) ? 0 : - 1 } ); out[ v ] = c; } return out; }

	/** Contact between body and machine, over the whole rep. */
	audit() {

		const a = this.a, L = a.lift, X = EXERCISES[ a.recipe.exercise ], out = { grip: [], slack: 0, asym: 0 }; if ( X.move ) { L.solve( { p: 0 } ); return { move: true, form: a.report.list, exercise: X.label }; } this.pose( false, - 1 );
		for ( const p of [ 0, 0.25, 0.5, 0.75, 1 ] ) { const r = L.solve( { p } ); a.human.commit( 0, 0 ); const g = L.gripReport( p ); out.grip.push( ...Object.entries( g ).filter( ( [ k ] ) => k[ 1 ] !== '1' ).map( ( [ , j ] ) => Math.min( ...j.map( Math.abs ) ) ) ); out.slack = Math.max( out.slack, r.slack ?? 0 ); out.asym = Math.max( out.asym, L.measure().asym ); }
		this.standing = undefined; return { ...out, thumb: L.grip?.thumbGap ?? 0, end: L.u0 !== undefined ? L.u0 < 0.01 : L.max !== undefined && L.seat === 1 && ( L.max > 0.998 || L.inmost ), form: a.report.list, exercise: EXERCISES[ a.recipe.exercise ].label };

	}

}
