// Dev page: any exercise, any moment, any camera, one page load. window.__show( key, p, { az, el, dist } ), window.__check( key )
import * as THREE from 'three';
import { createEnvironment } from '../core/environment.js';
import { loadHuman } from '../humans/human.js';
import { Editor } from '../humans/editor.js';
import { LOOK } from '../humans/athlete.js';
import { Correctives } from './correct.js';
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
const cam = new THREE.PerspectiveCamera( 24, innerWidth / innerHeight, 0.02, 60 ), human = await loadHuman( who, { tier: 'low', kit: 'studio' } ); await human.hair?.ready; scene.add( human.root ); const ed = await Editor.load( human ); ed.set( {} ); human.paint( LOOK[ who ] ); human.shades( false );
const cache = {}; let cur, fix; window.__keys = Object.keys( MOVES ); window.__h = human;
window.__use = async ( key, o = {} ) => { const id = key + JSON.stringify( o ); if ( cur?.id !== id ) { if ( cur ) scene.remove( cur.m ); cur = cache[ id ] ??= await makeMove( key, human, o ); cur.id = id; if ( ! cur.m.parent ) scene.add( cur.m ); if ( cur.grips ) cur.wrap(); window.__e = cur; if ( q.get( 'c' ) ) { const t = performance.now(); fix ??= new Correctives( ed ); await fix.run( cur, { muscles: cur.X.muscles } ); console.log( "took", key, performance.now() - t ); } } return cur; };
window.__show = async ( key, p, { az, el, dist, at, on, form } = {} ) => {

	const e = await window.__use( key, form ? { form } : {} ), fr = e.fr ??= e.frame(), v = { ...e.X.view, at: fr.at.toArray(), dist: Math.max( fr.h * 1.12, fr.w * 1.15 ) / 0.4 + 0.5 }, r = e.solve( { p, effort: 0.4 } ); human.commit( 0, 0 ); const t = on ? human.pose.at( on ).clone() : new THREE.Vector3( ...( at ?? v.at ) ), A = az ?? v.az, E = el ?? v.el, d = dist ?? ( on ? 1 : v.dist );
	cam.position.set( Math.sin( A ) * Math.cos( E ), Math.sin( E ), Math.cos( A ) * Math.cos( E ) ).multiplyScalar( d ).add( t ); cam.lookAt( t ); renderer.render( scene, cam ); return r.slack;

};
/** Other footwear from here on. Everything set up so far was fitted to the last pair. */
window.__wear = async ( shoe, look = {} ) => { const r = { ...LOOK[ who ], ...look, shoeCut: shoe }; human.see( look.glass ); await ed.wear( shoe ); ed.dress( r ); human.paint( r ); for ( const k in cache ) { cache[ k ].m.removeFromParent(); delete cache[ k ]; } cur = null; return { h: human.pose.r( 'foot.L' ).y, shoe: human.shoe.key }; };
const f1 = ( o ) => Object.fromEntries( Object.entries( o ).map( ( [ k, v ] ) => [ k, typeof v === 'number' ? + v.toFixed( k === 'kneeLine' ? 3 : 0 ) : f1( v ) ] ) );
/** Skin against equipment: what should rest rests, what holds holds, nothing sinks in further than flesh and foam give. */
const touch = ( key, e ) => ( e.X.quick ? Array.from( { length: 16 }, ( _, i ) => i / 16 ) : e.cycle ? [ 0, 0.25, 0.5, 0.75 ] : [ 0, 0.5, 1 ] ).flatMap( ( p ) => judge( key, e, contacts( e, p ), p ) );
window.__check = async ( key, o ) => { const e = await window.__use( key, o ), bad = [ ...e.audit( e.X.quick ? Array.from( { length: 24 }, ( _, i ) => i / 24 ) : undefined ), ...clashes( e ) ], hit = [ ...e.collide(), ...e.pierce?.() ?? [], ...armsInside( e ) ], an = [ 0, 1 ].map( ( p ) => { e.solve( { p } ); return f1( e.angles() ); } ); return { bad, hit, an, touch: touch( key, e ), pull: MOVES[ key ].stretch ? pullOf( MOVES[ key ], e ).gain : {}, std: measure( key, e ).list, grip: e.grip && { gaps: e.grip.gaps, thumbGap: e.grip.thumbGap, touch: e.grip.touch, thumbIn: e.grip.thumbIn } }; };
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
