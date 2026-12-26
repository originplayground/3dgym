// Dev page: any exercise, any moment, any camera, one page load. window.__show( key, p, { az, el, dist } ), window.__check( key )
import * as THREE from 'three';
import { createEnvironment } from '../core/environment.js';
import { loadHuman } from '../humans/human.js';
import { Editor } from '../humans/editor.js';
import { SLOT } from '../humans/tailor.js';
import { LOOK } from '../humans/athlete.js';
import { Correctives } from './correct.js';
import { touchOf, FLESH } from './flesh.js';
import { HandLife, LIMIT } from '../humans/handlife.js';
import { handsWrong, armsWrong, tempoWrong, heldRadius, heldAlong, under, airWrong, bodyWrong, bladesWrong } from './rules.js';
import { RESTS } from './rests.js';
import { MOVES, makeMove, thumbsOf } from './catalogue.js';
import { measure } from './standards.js';
import { contacts, clashes, armsInside, samples } from './contact.js';
import { judge } from './rests.js';
import { Glow } from './glow.js';
import { Anatomy, partsOf } from './anatomy.js';
import { DEEP } from './deep.js';
import { Performance } from '../humans/performance.js';
import { MuscleMap } from './muscles.js';
import { workOf, namesOf } from './work.js';
import { pullOf } from './stretch.js';

const q = new URLSearchParams( location.search ), who = q.get( 'who' ) ?? 'male', renderer = new THREE.WebGLRenderer( { antialias: true, preserveDrawingBuffer: true } );
renderer.setSize( innerWidth, innerHeight ); document.body.append( renderer.domElement ); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
const env = createEnvironment( renderer, 'studio' ), scene = new THREE.Scene(); scene.add( env.stage ); env.apply( scene, renderer ); env.fit( new THREE.Sphere( new THREE.Vector3( 0, 0.9, 0 ), 1.3 ) );
const cam = new THREE.PerspectiveCamera( 24, innerWidth / innerHeight, 0.02, 60 ), human = await loadHuman( who, { tier: 'low', kit: 'studio' } ); await human.hair?.ready; scene.add( human.root ); const ed = await Editor.load( human ); await ed.wear( LOOK[ who ].shoeCut ); ed.dress( LOOK[ who ] ); ed.set( {} ); human.adorn( LOOK[ who ] ); window.__ed = ed; human.shades( false );
const cache = {}; let cur, fix; window.__keys = Object.keys( MOVES ); window.__h = human;
window.__use = async ( key, o = {} ) => { const id = key + JSON.stringify( o ); if ( cur?.id !== id ) { if ( cur ) scene.remove( cur.m ); cur = cache[ id ] ??= await makeMove( key, human, o ); cur.id = id; if ( ! cur.m.parent ) scene.add( cur.m ); if ( cur.grips ) cur.wrap(); window.__e = cur; if ( q.get( 'c' ) ) { const t = performance.now(); fix ??= new Correctives( ed ); await fix.run( cur, { muscles: cur.X.muscles } ); console.log( "took", key, performance.now() - t ); } } return cur; };
window.__show = async ( key, p, { az, el, dist, at, on, form } = {} ) => {

	const e = await window.__use( key, form ? { form } : {} ), fr = e.fr ??= e.frame(), v = { ...e.X.view, at: fr.at.toArray(), dist: Math.max( fr.h * 1.12, fr.w * 1.15 ) / 0.4 + 0.5 }, r = e.solve( { p, effort: 0.4 } ); human.commit( 0, 0 ); const t = on ? human.pose.at( on ).clone() : new THREE.Vector3( ...( at ?? v.at ) ), A = az ?? v.az, E = el ?? v.el, d = dist ?? ( on ? 1 : v.dist );
	cam.position.set( Math.sin( A ) * Math.cos( E ), Math.sin( E ), Math.cos( A ) * Math.cos( E ) ).multiplyScalar( d ).add( t ); cam.lookAt( t ); renderer.render( scene, cam ); return r.slack;

};
/** Other footwear from here on. Everything set up so far was fitted to the last pair. */
window.__wear = async ( shoe, look = {} ) => { const r = { ...LOOK[ who ], ...look, shoeCut: shoe }; human.see( look.glass ); await ed.wear( shoe ); ed.dress( r ); human.adorn( r ); for ( const k in cache ) { cache[ k ].m.removeFromParent(); delete cache[ k ]; } cur = null; return { h: human.pose.r( 'foot.L' ).y, shoe: human.shoe.key }; };
const f1 = ( o ) => Object.fromEntries( Object.entries( o ).map( ( [ k, v ] ) => [ k, typeof v === 'number' ? + v.toFixed( k === 'kneeLine' ? 3 : 0 ) : f1( v ) ] ) );
/** Is the drawn skin the skin this pose should have? The shapes are worked out for a few moments and blended in between: here they are worked out afresh
 *  at n moments in between and compared. Gives the worst spot of each piece (all but 1 in 1000 points) in mm, and when. even: the way it was done before, evenly in time. */
window.__skin = async ( key, { n = 12, even = 0 } = {} ) => {

	const e = await window.__use( key ); fix ??= new Correctives( ed ); const t0 = performance.now(), T = Correctives.task( e, e.X.muscles ), ms = performance.now() - t0, L = T.at.length; let row = ( p ) => { const N = T.marks.table.length - 1, x = p * N, i = Math.min( N - 1, Math.floor( x ) ); return T.marks.table[ i ] + ( T.marks.table[ i + 1 ] - T.marks.table[ i ] ) * ( x - i ); };
	if ( even ) { T.at = Array.from( { length: even }, ( _, s ) => s / ( T.cyc ? even : even - 1 ) ); T.touch = []; T.frames = T.at.map( ( p ) => { e.solve( { p } ); T.touch.push( touchOf( e ) ); return Correctives.bones( human.pose ); } ); row = ( p ) => p * ( T.cyc ? even : even - 1 ); }
	const at = Array.from( { length: n }, ( _, i ) => ( i + 0.5 ) / n ), K = T.frames.length, out = await fix.work( { ...T, at: [ ...T.at, ...at ], touch: [ ...T.touch, ...at.map( ( p ) => { e.solve( { p } ); return touchOf( e ); } ) ], frames: [ ...T.frames, ...at.map( ( p ) => { e.solve( { p } ); return Correctives.bones( human.pose ); } ) ] } ); const per = {};
	fix.pieces.forEach( ( q, k ) => at.forEach( ( p, i ) => { const c = row( p ), a = Math.floor( c ), w = c - a, A = out[ k ][ a % K ][ 0 ], B = out[ k ][ ( a + 1 ) % K ][ 0 ], C = out[ k ][ K + i ][ 0 ], d = new Float32Array( q.count ); for ( let j = 0; j < q.count; j ++ ) d[ j ] = Math.hypot( ...[ 0, 1, 2 ].map( ( x ) => A[ j * 3 + x ] * ( 1 - w ) + ( w ? B[ j * 3 + x ] * w : 0 ) - C[ j * 3 + x ] ) ); d.sort(); const v = d[ Math.floor( q.count * 0.999 ) - 1 ] * 1000; if ( ! ( v <= ( per[ q.k ]?.[ 0 ] ?? - 1 ) ) ) per[ q.k ] = [ + v.toFixed( 1 ), + p.toFixed( 2 ) ]; } ) );
	return { per, at: T.at.map( ( x ) => + x.toFixed( 3 ) ), ms, quick: !! e.X.quick, L };

};
/** Does any joint turn faster than a person's can? Followed frame by frame at 60 a second, at the speed it plays: a leg that snaps straight or a hand that flips shows here
 *  and in no still picture. Degrees a second; working limits, a little above what the fastest jumps, sprints and throws ask for. */
const FAST = { foot: 1400, lowerleg01: 1150, upperleg01: 900, lowerarm01: 1450, upperarm01: 1100, wrist: 1100, lowerarm02: 900, upperarm02: 900, clavicle: 500, spine: 400, neck: 500, head: 500 };
window.__fast = async ( key ) => {

	const e = await window.__use( key ), P = human.pose, cyc = !! e.cycle, T = e.period ?? e.X.period ?? 2.5, n = Math.round( T * 60 ), top = {}; let prev;
	for ( let i = 0; i <= n; i ++ ) { e.solve( { p: cyc ? i % n / n : i / n } ); const R = P.names.map( ( _, j ) => P.parent[ j ] < 0 ? null : P.q[ P.parent[ j ] ].clone().conjugate().multiply( P.q[ j ] ) ); if ( prev ) P.names.forEach( ( m, j ) => { if ( ! R[ j ] || /finger|meta|toe|jaw|eye|tongue|oris/.test( m ) ) return; const k = m.replace( /\.[LR]$/, '' ), d = prev[ j ].angleTo( R[ j ] ) * 180 / Math.PI * n / T; if ( d > ( top[ k ]?.[ 0 ] ?? 0 ) ) top[ k ] = [ Math.round( d ), + ( i / n ).toFixed( 3 ) ]; } ); prev = R; }
	return { T, top, out: Object.entries( top ).filter( ( [ k, v ] ) => v[ 0 ] > ( FAST[ k ] ?? FAST[ k.replace( /\d+$/, '' ) ] ?? 900 ) ).map( ( [ k, v ] ) => `${ k } turns at ${ v[ 0 ] }° a second at ${ v[ 1 ] }` ) };

};
/** Skin against equipment: what should rest rests, what holds holds, nothing sinks in further than flesh and foam give. */
const touch = ( key, e ) => ( e.X.quick ? Array.from( { length: 16 }, ( _, i ) => i / 16 ) : e.cycle ? [ 0, 0.25, 0.5, 0.75 ] : [ 0, 0.5, 1 ] ).flatMap( ( p ) => judge( key, e, contacts( e, p ), p ) );
window.__check = async ( key, o ) => { const e = await window.__use( key, o ), bad = [ ...e.audit( e.X.quick ? Array.from( { length: 24 }, ( _, i ) => i / 24 ) : undefined ), ...clashes( e ), ...handsWrong( e ), ...armsWrong( key, e ), ...tempoWrong( key, MOVES[ key ] ) ], hit = [ ...e.collide(), ...e.pierce?.() ?? [], ...armsInside( e ) ], an = [ 0, 1 ].map( ( p ) => { e.solve( { p } ); return f1( e.angles() ); } ); return { quick: !! e.X.quick, bad, hit, an, touch: touch( key, e ), pull: MOVES[ key ].stretch ? pullOf( MOVES[ key ], e ).gain : {}, std: measure( key, e ).list, grip: e.grip && { gaps: e.grip.gaps, thumbGap: e.grip.thumbGap, touch: e.grip.touch, thumbIn: e.grip.thumbIn } }; };
/** Changing a slider on standing equipment must give the same pose as setting it up afresh. */
window.__reuse = async ( key ) => { const X = MOVES[ key ], f = Object.fromEntries( Object.entries( X.form ).map( ( [ k, v ] ) => [ k, v.max ] ) ), at = ( e ) => [ 0, 0.5, 1 ].flatMap( ( p ) => { e.solve( { p } ); return human.pose.p.map( ( v ) => v.clone() ); } ), a = await makeMove( key, human ), b = at( await makeMove( key, human, { form: f, rig: a.m } ) ), c = at( await makeMove( key, human, { form: f } ) ); return Math.max( ...b.map( ( v, i ) => v.distanceTo( c[ i ] ) ) ); };
/** Both ends of every slider, the lightest and heaviest load, every thumb position on offer. */
window.__ends = async ( key, skin = true ) => {

	const X = MOVES[ key ], L = X.loads ?? [], sets = [ ...Object.entries( X.form ?? {} ).flatMap( ( [ k, f ] ) => [ [ `${ k } ${ f.min }`, { form: { [ k ]: f.min } } ], [ `${ k } ${ f.max }`, { form: { [ k ]: f.max } } ] ] ), ...( L.length ? [ [ `load ${ L[ 0 ] }`, { load: L[ 0 ] } ], [ `load ${ L.at( - 1 ) }`, { load: L.at( - 1 ) } ] ] : [] ), ...thumbsOf( key ).slice( 1 ).map( ( t ) => [ `thumb ${ t }`, { thumb: t } ] ) ], out = [];
	for ( const [ name, o ] of sets ) { const e = await makeMove( key, human, o ), bad = [ ...e.audit(), ...clashes( e, [ 0, 0.5, 1 ] ) ]; if ( e.grip && Math.max( ...e.grip.gaps ) > 0.6 ) bad.push( `finger gap ${ Math.max( ...e.grip.gaps ) } mm` ); if ( skin ) bad.push( ...touch( key, e ) ); if ( bad.length ) out.push( `${ name }: ${ bad.slice( 0, 4 ).join( ', ' ) }` ); e.m.traverse( ( q ) => q.geometry?.dispose() ); } return { n: sets.length, out };

};
/** The same picture with its muscles lit: orange for work, ice blue for stretch. */
window.__lit = async ( key, p, o = {} ) => { const e = await window.__use( key ), g = human.glow ??= new Glow( human ), X = MOVES[ key ]; if ( g.on !== key ) { human.map ??= new MuscleMap( new Correctives( ed ) ); const n = namesOf( X ); g.lay( n, human.map.channels( n ), Object.keys( X.stretch ?? {} ) ); g.on = key; g.work = workOf( key, e ); } g.want = 1; g.set( g.work( p, 'press' ), 9 ); return window.__show( key, p, o ); };
/** How far every lit muscle lengthens, in degrees of joint travel. */
window.__pull = async ( key ) => { const e = await window.__use( key ); return MOVES[ key ].stretch ? pullOf( MOVES[ key ], e ).gain : {}; };
window.__arms = async ( key, o ) => armsInside( await window.__use( key, o ) );
/** Bare skin that shows through cloth: small islands of skin with cloth all round them. Everything is drawn in one flat colour per piece, by its own material, so what the material leaves out stays out. Returns pixels per picture. */
let flat = false; window.__peep = async ( key, ps = [ 0, 0.5, 1 ] ) => {

	const e = await window.__use( key ); if ( q.get( 'c' ) === null ) { fix ??= new Correctives( ed ); await fix.run( e, { muscles: e.X.muscles } ); } if ( ! flat ) { flat = true; scene.background = new THREE.Color( 0 ); renderer.shadowMap.enabled = false; const cloth = Object.values( SLOT[ who ] ).map( ( k ) => human.meshes[ k ] ); for ( const m of Object.values( human.meshes ) ) if ( m !== human.meshes.body && ! cloth.includes( m ) ) m.visible = false; else {

		const c = m === human.meshes.body ? '1.0, 0.0' : '0.0, 1.0', M = m.material, own = M.onBeforeCompile, id = M.customProgramCacheKey(); M.onBeforeCompile = ( s, r ) => { own.call( M, s, r ); s.fragmentShader = s.fragmentShader.replace( /}\s*$/, `gl_FragColor = vec4( ${ c }, ( vViewPosition.z - 2.0 ) * 0.5, 1.0 ); }` ); }; M.customProgramCacheKey = () => `${ id }flat${ c }`; M.needsUpdate = true;

	} }
	env.stage.visible = false; e.m.visible = false; const body = Object.values( human.meshes ).filter( ( m ) => m.visible );
	const out = [], gl = renderer.getContext(), W = gl.drawingBufferWidth, H = gl.drawingBufferHeight, px = new Uint8Array( W * H * 4 ); let cloth = 0;
	for ( const p of ps ) for ( const az of [ 0, 1.3, 2.4, 3.9, 5.2 ] ) {

		await window.__show( key, p, { az, el: 0.1, on: 'spine05', dist: 3 } ); gl.readPixels( 0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px ); const kind = ( i ) => px[ i * 4 + 1 ] > 128 ? 2 : px[ i * 4 ] > 128 ? 1 : 0, seen = new Uint8Array( W * H );
		for ( let i = 0; i < W * H; i ++ ) { if ( kind( i ) === 2 ) cloth ++; if ( seen[ i ] || kind( i ) !== 1 ) continue; const st = [ i ]; seen[ i ] = 1; let n = 0, open = false, away = 0, rim = 0; while ( st.length ) { const j = st.pop(), x = j % W; n ++; for ( const k of [ x ? j - 1 : - 1, x < W - 1 ? j + 1 : - 1, j - W, j + W ] ) { if ( k < 0 || k >= W * H ) { open = true; continue; } const t = kind( k ); if ( t === 0 ) open = true; if ( t === 2 ) { rim ++; if ( Math.abs( px[ k * 4 + 2 ] - px[ j * 4 + 2 ] ) > 4 ) away ++; /* over 3 cm behind or before: another limb, seen between two pieces of cloth */ } if ( t === 1 && ! seen[ k ] ) { seen[ k ] = 1; st.push( k ); } } } if ( ! open && n > 1 && n < 400 && away < rim * 0.5 ) out.push( { p, az, n, at: [ i % W, Math.floor( i / W ) ] } ); }

	}
	e.m.visible = true; return { out, cloth, W, H, drawn: body.map( ( m ) => m.name ) };

};
/** How smooth the cloth on the trunk lies where the skin under it has its finest detail: the sharpest bend between two neighbouring facets within 1.5 cm, in degrees, as drawn. */
window.__smooth = async ( key, p = 0 ) => {

	const e = await window.__use( key ); fix ??= new Correctives( ed ); await fix.run( e, { muscles: e.X.muscles } ); e.solve( { p } ); human.commit( 0, 0 ); human.root.updateMatrixWorld( true ); const out = [], T = ed.cutter(), { P, n, tri } = T, area = new Float32Array( n ), v = [ 0, 1, 2 ].map( () => new THREE.Vector3() ), s1 = human.pose.r( 'spine01' ).y, s3 = human.pose.r( 'spine03' ).y;
	for ( let i = 0; i < tri.length; i += 3 ) { v.forEach( ( q, c ) => q.fromArray( P, tri[ i + c ] * 3 ) ); const w = v[ 1 ].sub( v[ 0 ] ).cross( v[ 2 ].sub( v[ 0 ] ) ).length(); for ( let c = 0; c < 3; c ++ ) area[ tri[ i + c ] ] += w; }
	for ( const [ name, ok ] of [ [ 'left', ( x, y ) => x > 0.06 && x < 0.16 && y > s3 - 0.05 && y < s1 + 0.02 ], [ 'right', ( x, y ) => x < - 0.06 && x > - 0.16 && y > s3 - 0.05 && y < s1 + 0.02 ], [ 'middle', ( x, y ) => Math.abs( x ) < 0.02 && y > s3 - 0.30 && y < s3 + 0.02 ] ] ) {

		let k = - 1, a = 9; for ( let i = 0; i < n; i ++ ) if ( T.on[ i ] && area[ i ] < a && P[ i * 3 + 2 ] > 0.05 && ok( P[ i * 3 ], P[ i * 3 + 1 ] ) ) { a = area[ i ]; k = i; } const slot = SLOT[ who ].topCut, m = human.meshes[ slot ], g = m.geometry, map = ed.map[ slot ], ix = g.index.array, near = new Map(), edge = new Map(); let worst = 0;
		for ( let i = 0; i < map.length; i ++ ) { const r = map[ i ]; if ( Math.hypot( P[ r * 3 ] - P[ k * 3 ], P[ r * 3 + 1 ] - P[ k * 3 + 1 ], P[ r * 3 + 2 ] - P[ k * 3 + 2 ] ) < 0.015 ) near.set( i, m.getVertexPosition( i, new THREE.Vector3() ) ); }
		for ( let i = 0; i < ix.length; i += 3 ) { const t = [ ix[ i ], ix[ i + 1 ], ix[ i + 2 ] ]; if ( ! t.every( ( q ) => near.has( q ) ) ) continue; const N = near.get( t[ 1 ] ).clone().sub( near.get( t[ 0 ] ) ).cross( near.get( t[ 2 ] ).clone().sub( near.get( t[ 0 ] ) ) ).normalize(); for ( let c = 0; c < 3; c ++ ) { const u = t[ c ], w = t[ ( c + 1 ) % 3 ], id = u < w ? `${ u }_${ w }` : `${ w }_${ u }`; if ( edge.has( id ) ) worst = Math.max( worst, edge.get( id ).angleTo( N ) * 57.3 ); else edge.set( id, N ); } } out.push( [ name, worst, near.size ] );

	} return out;

};
/** One and a half sets played at 60 pictures a second: what the arms, the trunk and the face do. */
window.__play = async ( key, secs = 40 ) => {

	const e = await window.__use( key ), P = human.pose, keep = human.commit, act = new Performance( human, e, { reps: 4, rest: 4, seed: 3 } ), row = [], morph = ( k ) => { const l = human.morphs[ k ]?.[ 0 ]; return l ? l[ 0 ].morphTargetInfluences[ l[ 1 ] ] : 0; }, a = new THREE.Vector3(), b = new THREE.Vector3(); human.commit = () => {};
	const arm = ( s ) => { a.copy( P.at( `lowerarm01.${ s }` ) ).sub( P.at( `upperarm01.${ s }` ) ); return Math.atan2( a.z, - a.y ) * 57.3; }, hand = ( s ) => P.at( `wrist.${ s }` ).z - P.at( `upperarm01.${ s }` ).z, trunk = () => { a.copy( P.at( 'neck01' ) ).sub( P.at( 'spine05' ) ); return Math.atan2( a.z, a.y ) * 57.3; };
	for ( let i = 0; i < secs * 60; i ++ ) { const r = act.update( 1 / 60, cam ); row.push( { n: r.name, p: act.p, rep: act.rep, set: act.set, sw: act.swing, L: arm( 'L' ), R: arm( 'R' ), hL: hand( 'L' ), hR: hand( 'R' ), t: trunk(), e: act.s.effort.x, sL: morph( 'smileL' ), sR: morph( 'smileR' ), bl: morph( 'blinkL' ) } ); }
	human.commit = keep; const still = [ 0, 1 ].map( ( p ) => { e.solve( { p } ); const A = arm( 'R' ); e.solve( { p, swing: 0 } ); return Math.abs( arm( 'R' ) - A ); } ); return { row, still };

};
/** Every muscle an exercise names, and whether the body without skin can show it. */
window.__parts = async () => { const gone = new Set(), some = Object.values( MOVES ).flatMap( ( X ) => namesOf( X ) ); for ( const m of new Set( some ) ) if ( ! partsOf( m ).length && ! ( m in DEEP ) ) gone.add( m ); return [ ...gone ]; };
window.__whole = async ( key, p = 0.6 ) => { const e = await window.__use( key ), g = human.glow ??= new Glow( human ), A = human.ana ??= await Anatomy.open( ed, g ), X = MOVES[ key ], n = namesOf( X ); human.map ??= new MuscleMap( new Correctives( ed ) ); g.lay( n, human.map.channels( n ), Object.keys( X.stretch ?? {} ) ); A.lay( n ); A.want = 1; g.want = 1; fix = new Correctives( ed ); await fix.run( e, { muscles: X.muscles } ); const now = workOf( key, e )( p, 'press' ); for ( let i = 0; i < 40; i ++ ) { g.set( now, 0.1 ); A.set( now, 0.1, Object.keys( X.stretch ?? {} ) ); } await window.__show( key, p, {} ); return { now, work: [ ...A.u.uWork.value ], draw: [ ...A.u.uDraw.value ], seen: A.mesh.visible, scan: A.scan }; };
window.__ready = true;
/** Record the contact readings of a default setup, or compare a setup from the record with a measured one. */
window.__fit = async ( key, check ) => {

	const at = ( e ) => [ 0, 0.5, 1 ].flatMap( ( p ) => { e.solve( { p } ); return human.pose.names.map( ( n ) => human.pose.at( n ).clone() ); } );
	if ( ! check ) { const t = { rec: [] }; await makeMove( key, human, { tape: t } ); return t.rec; }
	const play = ( await import( `./fits/${ who }.js` ) ).default[ key ] ?? [], a = at( await makeMove( key, human, {} ) ), t = { play, at: 0 }, b = at( await makeMove( key, human, { tape: t } ) ); return { off: Math.max( ...a.map( ( v, i ) => v.distanceTo( b[ i ] ) ) ), again: play.length > 0 && ! MOVES[ key ].lift && t.at !== play.length };

};

/** The bar under each closed hand, measured. */
/** What each finger of each closed hand lies on, at both ends of the movement. */
window.__along = async ( key ) => { const e = await window.__use( key ); return [ 0, 1 ].map( ( p ) => { e.solve( { p } ); e.m.updateMatrixWorld( true ); return [ 0, 1 ].map( ( i ) => ( { r: heldAlong( e, i ), want: e.barR * 1000 } ) ); } ); };
window.__bars = async ( key ) => { const e = await window.__use( key ); return [ 0, 0.5, 1 ].map( ( p ) => { e.solve( { p } ); e.m.updateMatrixWorld( true ); return [ 0, 1 ].map( ( i ) => heldRadius( e, i ) ); } ); };
/** What lies under each flat hand. */
window.__under = async ( key ) => { const e = await window.__use( key ); return [ 0, 0.5, 1 ].map( ( p ) => { e.solve( { p } ); e.m.updateMatrixWorld( true ); return [ 0, 1 ].map( ( i ) => under( e, i ) ); } ); };
window.__air = async ( key ) => ( await window.__under( key ) ).flatMap( ( both, p ) => both.flatMap( ( u, i ) => airWrong( u ).map( ( t ) => `${ i ? 'right' : 'left' } hand: ${ t }, at ${ p / 2 }` ) ) );
/** The soft hand, measured ( tools/check-hands.mjs ): for each hand at three moments how deep the bare pose had it inside what it touches, how deep the drawn skin still is, and how far flesh bulges beside, in mm. */
window.__felt = async ( key ) => { const e = await window.__use( key ), out = []; fix ??= new Correctives( ed ); fix.watch = true; for ( const p of [ 0, 0.5, 1 ] ) { e.solve( { p } ); const touch = [ touchOf( e ) ]; await fix.work( { frames: [ Correctives.bones( human.pose ) ], touch, at: [ p ], muscles: {} } ); out.push( fix.felt.map( ( f, i ) => f && { deep: f.deep * 1000, far: f.far * 1000, left: f.left * 1000, tear: f.tear * 1000, flat: !! touch[ 0 ][ i ].n } ) ); } return { out, most: FLESH.most * 1000 }; };
/** The living hand: a minute of it at 60 frames a second. Furthest any finger goes from its pose, the largest step from one frame to the next, and whether a still is left alone. */
window.__life = async ( key ) => {

	const e = await window.__use( key ), P = human.pose, F = [ 1, 2, 3, 4, 5 ].flatMap( ( k ) => [ 1, 2, 3 ].flatMap( ( j ) => [ 'L', 'R' ].map( ( s ) => `finger${ k }-${ j }.${ s }` ) ) ), rot = () => F.map( ( n ) => P.rot( `wrist.${ n.slice( - 1 ) }` ).clone().invert().multiply( P.rot( n ) ) ), L = new HandLife( 1 ), top = { hold: 0, free: 0 }; let jump = 0, was;
	e.life = null; e.solve( { p: 0.4 } ); const still = rot(); for ( let f = 0; f < 3600; f ++ ) { const t = f / 60, x = t % 2 / 2, name = [ 'pause', 'press', 'hold', 'lower' ][ Math.floor( t / 2 ) % 4 ]; if ( f % 40 === 0 ) e.solve( { p: name === 'press' ? x : name === 'lower' ? 1 - x : name === 'hold' ? 1 : 0 } ); const r = L.step( 1 / 60, t, { name, x, effort: name === 'pause' ? 0 : 0.7 }, e ); for ( const k of [ 'hold', 'free' ] ) for ( const h of r[ k ] ) for ( const v of h ) top[ k ] = Math.max( top[ k ], Math.abs( v ) ); if ( was ) jump = Math.max( jump, ...r.hold.flat().map( ( v, i ) => Math.abs( v - was[ i ] ) ) ); was = r.hold.flat(); }
	e.life = L; e.solve( { p: 0.4 } ); const live = rot(); e.life = null; e.solve( { p: 0.4 } ); const after = rot(); return { limit: LIMIT, top, jump, moved: Math.max( ...live.map( ( q, i ) => q.angleTo( still[ i ] ) ) ) * 180 / Math.PI, left: Math.max( ...after.map( ( q, i ) => q.angleTo( still[ i ] ) ) ) * 180 / Math.PI };

};

/** What has sunk into the athlete, in mm, at each phase: a hand, or anything the hands hold, in the trunk, hips or thighs; and one hand in the other hand or arm. The body is the skin that is drawn, before the flesh gives way. */
let own = null; window.__sunk = async ( key, ps = [ 0, 0.25, 0.5, 0.75, 1 ], o = {} ) => {

	const e = await window.__use( key, o ), m = human.meshes.body, g = m.geometry, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, ix = g.index.array;
	if ( ! own ) {

		const bones = m.skeleton.bones.map( ( b ) => b.name ), of = Array.from( { length: si.count }, ( _, i ) => { let k = 0; for ( let c = 1; c < 4; c ++ ) if ( sw.getComponent( i, c ) > sw.getComponent( i, k ) ) k = c; return bones[ si.getComponent( i, k ) ] ?? ''; } ), take = ( re ) => { const tri = []; for ( let i = 0; i < ix.length; i += 3 ) if ( re.test( of[ ix[ i ] ] ) && re.test( of[ ix[ i + 1 ] ] ) && re.test( of[ ix[ i + 2 ] ] ) ) tri.push( ix[ i ], ix[ i + 1 ], ix[ i + 2 ] ); const n = new Map(); for ( let i = 0; i < tri.length; i += 3 ) for ( let k = 0; k < 3; k ++ ) { const a = tri[ i + k ], b = tri[ i + ( k + 1 ) % 3 ], id = Math.min( a, b ) * 1e6 + Math.max( a, b ); n.set( id, ( n.get( id ) ?? 0 ) + 1 ); } const rim = new Set(); for ( const [ id, c ] of n ) if ( c === 1 ) rim.add( Math.floor( id / 1e6 ) ).add( id % 1e6 ); return { tri, rim, at: [ ...new Set( tri ) ] }; };
		own = { hand: of.map( ( n, i ) => [ i, n ] ).filter( ( [ i, n ] ) => /^(finger|metacarpal|wrist|hand)/.test( n ) && i % 3 === 0 ), core: take( /^(root|pelvis|spine|upperleg|lowerleg|breast)/ ), L: take( /^(finger|metacarpal|wrist|hand|lowerarm|upperarm|shoulder|clavicle).*L$/ ), R: take( /^(finger|metacarpal|wrist|hand|lowerarm|upperarm|shoulder|clavicle).*R$/ ) };

	}
	const held = []; e.m?.traverse( ( o ) => { if ( o.userData.free || o === e.m.userData.bar ) held.push( o ); } ); const steel = held.length ? samples( e, held ) : [];
	const out = [], C = new THREE.Vector3(), Q = new THREE.Vector3(), N = new THREE.Vector3(), cs = 0.03, id = ( x, y, z ) => ( Math.floor( x / cs ) + 200 ) * 160000 + ( Math.floor( y / cs ) + 200 ) * 400 + Math.floor( z / cs ) + 200;
	const flesh = ( { tri, at, rim } ) => { // how deep a point is under this skin

		const X = new Map(), M = new Map(), G = new Map(); for ( const i of at ) { X.set( i, m.getVertexPosition( i, new THREE.Vector3() ) ); M.set( i, new THREE.Vector3() ); }
		for ( let i = 0; i < tri.length; i += 3 ) { const a = tri[ i ], b = tri[ i + 1 ], c = tri[ i + 2 ]; N.subVectors( X.get( b ), X.get( a ) ).cross( C.subVectors( X.get( c ), X.get( a ) ) ); M.get( a ).add( N ); M.get( b ).add( N ); M.get( c ).add( N ); } for ( const [ i, q ] of X ) { M.get( i ).normalize(); const k = id( q.x, q.y, q.z ); G.has( k ) ? G.get( k ).push( i ) : G.set( k, [ i ] ); }
		return ( q ) => { let d = 0.035 ** 2, k = - 1; for ( let a = - 1; a < 2; a ++ ) for ( let b = - 1; b < 2; b ++ ) for ( let c = - 1; c < 2; c ++ ) for ( const j of G.get( id( q.x + a * cs, q.y + b * cs, q.z + c * cs ) ) ?? [] ) { const l = X.get( j ).distanceToSquared( q ); if ( l < d ) { d = l; k = j; } } if ( k < 0 || rim.has( k ) ) return 0; const h = - C.subVectors( q, X.get( k ) ).dot( M.get( k ) ); return h > 0 && h * h > d * 0.5 ? h : 0; };

	};
	for ( const p of ps ) {

		e.solve( { p } ); human.commit( 0, 0 ); human.root.updateMatrixWorld( true ); e.m?.updateMatrixWorld( true ); const core = flesh( own.core ), near = human.pose.at( 'wrist.L' ).distanceTo( human.pose.at( 'wrist.R' ) ) < 0.4 || human.pose.at( 'wrist.L' ).distanceTo( human.pose.at( 'upperarm01.R' ) ) < 0.4 ? { L: flesh( own.R ), R: flesh( own.L ) } : null;
		let hand = 0, at = '', bar = 0, what = '', pair = 0, by = ''; for ( const [ i, name ] of own.hand ) { m.getVertexPosition( i, Q ); let h = core( Q ); if ( h > hand ) { hand = h; at = name; } if ( near && ( h = near[ name.slice( - 1 ) ]?.( Q ) ?? 0 ) > pair ) { pair = h; by = name; } }
		held.forEach( ( o, k ) => { const l = steel[ k ]; for ( let i = 0; i < l.length; i += 9 ) { const h = core( Q.set( l[ i ], l[ i + 1 ], l[ i + 2 ] ).applyMatrix4( o.matrixWorld ) ); if ( h > bar ) { bar = h; what = o.name; } } } );
		out.push( { p, hand: Math.round( hand * 1000 ), at, held: Math.round( bar * 1000 ), what, pair: Math.round( pair * 1000 ), by } );

	}
	return out;

};
/** The rule about the athlete's own body, all through the movement: closer together where it runs in a cycle or is quick. */
window.__body = async ( key ) => { const e = await window.__use( key ), n = e.cycle || e.X.quick ? 12 : 4; return [ ...bladesWrong( key, e, RESTS[ key ] ), ...bodyWrong( await window.__sunk( key, Array.from( { length: n + 1 }, ( _, i ) => i / n ) ) ) ]; };
