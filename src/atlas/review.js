// Dev page: any exercise, any moment, any camera, one page load. window.__show( key, p, { az, el, dist } ), window.__check( key )
import * as THREE from 'three';
import { createEnvironment } from '../core/environment.js';
import { loadHuman } from '../humans/human.js';
import { Editor } from '../humans/editor.js';
import { LOOK } from '../humans/athlete.js';
import { Correctives } from './correct.js';
import { touchOf, FLESH } from './flesh.js';
import { HandLife, LIMIT } from '../humans/handlife.js';
import { handsWrong, armsWrong, tempoWrong, heldRadius, heldAlong, under, airWrong } from './rules.js';
import { MOVES, makeMove, thumbsOf } from './catalogue.js';
import { measure } from './standards.js';
import { contacts, clashes, armsInside } from './contact.js';
import { judge } from './rests.js';
import { Glow } from './glow.js';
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
