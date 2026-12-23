// Dev page: one frame of one person, any pose and camera. humans-review.html?who=male&view=face&p=0.5
import * as THREE from 'three';
import { createEnvironment } from '../core/environment.js';
import { loadHuman } from './human.js';
import { LOOKS } from './looks.js';
import { EXERCISES, make, assess } from './exercises.js';

const q = new URLSearchParams( location.search ), who = q.get( 'who' ) ?? 'male', pose = q.get( 'p' );
const renderer = new THREE.WebGLRenderer( { antialias: true, preserveDrawingBuffer: true } );
renderer.setSize( innerWidth, innerHeight ); document.body.append( renderer.domElement );
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
const env = createEnvironment( renderer, q.get( 'env' ) ?? 'studio' ), scene = new THREE.Scene();
scene.add( env.stage ); env.apply( scene, renderer ); env.fit( new THREE.Sphere( new THREE.Vector3( 0, 0.9, 0 ), 1.1 ) );
const cam = new THREE.PerspectiveCamera( 24, innerWidth / innerHeight, 0.02, 50 );
const human = await loadHuman( who, { world: q.get( 'world' ) ?? undefined, tier: q.get( 'tier' ) ?? 'high', kit: q.get( 'kit' ) ?? 'campaign' } );
await human.hair?.ready;
scene.add( human.root ); window.__h = human;
if ( q.get( 'kit' ) === 'studio' ) { const { Editor } = await import( './editor.js' ), ed = window.__ed = await Editor.load( human ); await ed.exercise( q.get( 'ex' ) ?? 'press' ); const v = Object.fromEntries( ( q.get( 'edit' ) ?? '' ).split( ',' ).filter( Boolean ).map( ( x ) => x.split( ':' ) ).map( ( [ k, x ] ) => [ k, + x ] ) ), t = performance.now(); ed.set( v ); window.__edit = { ms: performance.now() - t, m: ed.measure() }; human.paint( { top: 0x23262b, bottom: 0x15171a, shoe: 0xd8d8d4, socks: 0xe6e4de } ); }
if ( pose !== null ) {

	const ex = q.get( 'ex' ) ?? 'campaign', sp = window.__sp = ex === 'campaign' ? await EXERCISES.press.campaign( human ) : await make( ex, human ); scene.add( sp.m ); if ( q.get( 'thumb' ) ) { sp.thumb = q.get( 'thumb' ); window.__ms = performance.now(); sp.wrap(); window.__ms = performance.now() - window.__ms; } if ( ex !== 'campaign' ) window.__form = assess( ex, sp ); if ( q.get( 'raw' ) ) sp.raw = true;
	const r = sp.solve( { p: Number( pose ), effort: 0.5 } ); window.__r = { max: sp.max, slack: r.slack, grip: sp.grip, ms: window.__ms };
	human.commit( 0, 0 );

} else human.commit( 0, 0 );
for ( const [ k, v ] of Object.entries( LOOKS[ who ].face ) ) human.setMorph( k, v );
for ( const kv of ( q.get( 'morph' ) ?? '' ).split( ',' ).filter( Boolean ) ) { const [ k, v ] = kv.split( ':' ); human.setMorph( k, Number( v ) ); }
if ( q.get( 'sweat' ) ) human.setSkin( { sweat: Number( q.get( 'sweat' ) ) } );
const at = ( n ) => human.pose.p[ human.pose.ix[ n ] ].lengthSq() ? human.pose.at( n ) : human.pose.r( n );
const H = at( 'head' ).clone(), c = at( 'spine03' ).clone(), hand = at( 'finger3-1.L' ).clone(), foot = at( 'foot.L' ).clone();
const views = { face: [ H.clone().add( new THREE.Vector3( 0, 0.045, 0.04 ) ), 0.95, 0.16, 0.02 ], face34: [ H.clone().add( new THREE.Vector3( 0, 0.045, 0.02 ) ), 0.95, 0.65, 0.05 ], full: [ new THREE.Vector3( H.x, H.y * 0.5 + 0.1, 0 ), 4.6, 0.35, 0.1 ], side: [ new THREE.Vector3( H.x, H.y * 0.5 + 0.1, 0 ), 4.6, 1.45, 0.05 ], back: [ new THREE.Vector3( H.x, H.y * 0.5 + 0.1, 0 ), 4.6, 2.7, 0.1 ], torso: [ c.clone().add( new THREE.Vector3( 0, 0.18, 0 ) ), 2.4, 0.4, 0.1 ], hand: [ hand, 0.9, 0.4, 0.1 ], handback: [ hand, 0.9, 2.6, 0.2 ], foot: [ foot, 1.3, 0.9, 0.35 ], ear: [ H.clone().add( new THREE.Vector3( 0, 0.045, 0 ) ), 0.95, 1.5, 0.05 ], nape: [ H.clone().add( new THREE.Vector3( 0, 0.03, 0 ) ), 1.2, 2.6, 0.15 ] };
let [ tgt, dist, az, el ] = views[ q.get( 'view' ) ?? 'full' ];
if ( q.get( 'az' ) ) az = Number( q.get( 'az' ) );
cam.position.set( Math.sin( az ) * Math.cos( el ), Math.sin( el ), Math.cos( az ) * Math.cos( el ) ).multiplyScalar( dist ).add( tgt ); cam.lookAt( tgt );
renderer.render( scene, cam ); renderer.render( scene, cam );
window.__shoot = ( t, d, a, e ) => { tgt = t; cam.position.set( Math.sin( a ) * Math.cos( e ), Math.sin( e ), Math.cos( a ) * Math.cos( e ) ).multiplyScalar( d ).add( tgt ); cam.lookAt( tgt ); renderer.render( scene, cam ); };
window.__info = { calls: renderer.info.render.calls, tris: renderer.info.render.triangles };
window.__ready = true;
