import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { build } from '../assets/shoulder-press/index.js';
import { applyFinish } from '../core/finish.js';
import { loadHuman } from './human.js';
import { ShoulderPress } from './press.js';
import { Performance } from './performance.js';
import { createStage } from './stage.js';
import { LOOKS } from './looks.js';

const q = new URLSearchParams( location.search ), $ = ( s ) => document.querySelector( s ), V = ( ...a ) => new THREE.Vector3( ...a );
const phone = matchMedia( '(pointer: coarse)' ).matches, tierName = q.get( 'tier' ) ?? ( phone ? 'mobile' : 'high' );
const still = q.has( 'seek' ), calm = matchMedia( '(prefers-reduced-motion: reduce)' ).matches;
/** Tell a native host (WKWebView) what is happening. */
const tell = ( type, data = {} ) => { try { window.webkit?.messageHandlers?.gym3d?.postMessage( { type, ...data } ); } catch { /* no host */ } dispatchEvent( new CustomEvent( `gym3d:${ type }`, { detail: data } ) ); };

const renderer = new THREE.WebGLRenderer( { antialias: tierName !== 'high', powerPreference: 'high-performance', preserveDrawingBuffer: still } );
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.02; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
$( '#view' ).append( renderer.domElement );
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera( 26, 1, 0.05, 60 );
const stage = createStage( renderer, scene, { shadow: true, map: tierName === 'high' ? 2048 : 1024 } );
const orbit = new OrbitControls( camera, renderer.domElement );
Object.assign( orbit, { enableDamping: true, dampingFactor: 0.07, enablePan: false, minDistance: 0.55, maxDistance: 7.2, minPolarAngle: 0.7, maxPolarAngle: 1.62, rotateSpeed: 0.7 } );

let composer = null;
if ( tierName === 'high' ) {

	composer = new EffectComposer( renderer, new THREE.WebGLRenderTarget( 4, 4, { type: THREE.HalfFloatType, samples: 4 } ) );
	composer.addPass( new RenderPass( scene, camera ) ); composer.addPass( new UnrealBloomPass( new THREE.Vector2( 4, 4 ), 0.18, 0.5, 1.7 ) ); composer.addPass( new OutputPass() );

}

const PEOPLE = {
	male: { x: - 0.98, yaw: 0.13, seat: 1, plate: 11, finish: 'Stealth Black', offset: 0, seed: 1, finishes: [ 'Stealth Black', 'Red / Black' ] },
	female: { x: 0.98, yaw: - 0.13, seat: 5, plate: 5, finish: 'White / Grey', offset: 1.9, seed: 4, finishes: [ 'White / Grey', 'Platinum / Black' ] },
};
const state = { show: q.get( 'show' ) ?? ( innerWidth < innerHeight ? 'male' : 'both' ), view: q.get( 'view' ) ?? 'full', playing: ! calm, speed: 1, kit: { male: 0, female: 0 } };
const people = {};

async function add( who, bar ) {

	const c = PEOPLE[ who ], h = await loadHuman( who, { tier: tierName, progress: bar } ); await h.hair.ready;
	const g = new THREE.Group(); g.name = `station ${ who }`;
	const machine = build( { finish: c.finish, selectedPlate: c.plate } );
	machine.traverse( ( o ) => { if ( o.isMesh ) o.castShadow = o.receiveShadow = true; } );
	g.add( machine, h.root ); scene.add( g );
	const press = new ShoulderPress( h, machine, { seat: c.seat } );
	const act = new Performance( h, press, { offset: c.offset, seed: c.seed, on: { rep: ( n, set ) => { hud(); tell( 'rep', { who, rep: n, set } ); }, set: ( set ) => { hud(); tell( 'set', { who, set } ); }, phase: ( name ) => { if ( who === lead() ) $( '#phase' ).textContent = PHASE[ name ]; } } } );
	people[ who ] = { h, g, machine, press, act };

}

const PHASE = { press: 'Press, breathe out', hold: 'Hold', lower: 'Lower, breathe in', pause: 'Reset', rest: 'Rest' };
const lead = () => state.show === 'female' ? 'female' : 'male';
const shown = () => state.show === 'both' ? [ 'male', 'female' ] : [ state.show ];

function layout() {

	for ( const [ who, p ] of Object.entries( people ) ) {

		const c = PEOPLE[ who ], both = state.show === 'both'; p.g.visible = both || state.show === who;
		p.g.position.set( both ? c.x : - 0.17, 0, 0 ); p.g.rotation.y = both ? c.yaw : 0; p.g.updateMatrixWorld( true );

	}

}

// ---- camera
let move = null;
function frame( view, now ) {

	const wide = camera.aspect, w = lead(), p = people[ w ]; if ( ! p ) return;
	const P = p.h.pose, at = ( n ) => p.h.root.localToWorld( P.at( n ).clone() ), both = state.show === 'both';
	const dist = ( v, h ) => Math.max( v / open, h / wide ) / Math.tan( camera.fov * Math.PI / 360 ) / 2;
	let t, d, az, el;
	if ( both && view === 'full' ) { t = V( 0, 0.93, 0.15 ); d = dist( 2.15, 3.7 ); az = 0.0; el = 0.06; }
	else if ( view === 'full' ) { t = V( - 0.08, 0.86, 0.15 ); d = dist( 2.05, 1.85 ); az = w === 'male' ? 0.52 : 0.46; el = 0.07; }
	else if ( view === 'face' ) { t = at( 'head' ).add( V( 0, 0.03, 0.03 ) ); d = dist( 0.46, 0.44 ); az = 0.42 + p.g.rotation.y; el = 0.02; }
	else if ( view === 'grip' ) { t = at( 'wrist.L' ).add( V( 0, 0.03, 0 ) ); t.y = 1.24; d = dist( 0.95, 0.62 ); az = 0.75 + p.g.rotation.y; el = 0.05; }
	else { t = V( p.g.position.x + 0.16, 1.12, 0 ); d = dist( 1.75, 1.3 ); az = 2.35; el = 0.10; }
	const to = V( Math.sin( az ) * Math.cos( el ), Math.sin( el ), Math.cos( az ) * Math.cos( el ) ).multiplyScalar( Math.min( d, 9.5 ) ).add( t );
	orbit.maxDistance = Math.max( 7.2, d * 1.15 );
	if ( now || calm || still ) { camera.position.copy( to ); orbit.target.copy( t ); orbit.update(); move = null; }
	else move = { k: 0, p0: camera.position.clone(), t0: orbit.target.clone(), p1: to, t1: t };

}

const sph = new THREE.Spherical(), sph1 = new THREE.Spherical(), tmp = V();
function glide( dt ) { // swing around the subject instead of cutting through it

	if ( ! move ) return; move.k = Math.min( 1, move.k + dt / 0.95 ); const e = 1 - Math.pow( 1 - move.k, 4 );
	sph.setFromVector3( tmp.subVectors( move.p0, move.t0 ) ); sph1.setFromVector3( tmp.subVectors( move.p1, move.t1 ) );
	let da = sph1.theta - sph.theta; da -= Math.round( da / ( 2 * Math.PI ) ) * 2 * Math.PI;
	orbit.target.lerpVectors( move.t0, move.t1, e );
	sph.set( sph.radius + ( sph1.radius - sph.radius ) * e, sph.phi + ( sph1.phi - sph.phi ) * e, sph.theta + da * e ); camera.position.setFromSpherical( sph ).add( orbit.target );
	if ( move.k === 1 ) move = null;

}
orbit.addEventListener( 'start', () => { move = null; } );

// ---- interface
function hud() {

	const p = people[ lead() ]; if ( ! p ) return; const a = p.act, u = p.machine.userData;
	$( '#who' ).textContent = state.show === 'both' ? `${ LOOKS.male.label } and ${ LOOKS.female.label }` : LOOKS[ state.show ].label;
	$( '#rep' ).textContent = Math.min( a.reps, a.rep + ( a.resting > 0 ? 0 : 1 ) ); $( '#reps' ).textContent = a.reps; $( '#set' ).textContent = a.set; $( '#load' ).textContent = `${ shown().map( ( w ) => people[ w ]?.machine.userData.load.value ).filter( ( x ) => x !== undefined ).join( ' / ' ) } ${ u.load.units }`;
	for ( const b of document.querySelectorAll( '[data-show]' ) ) b.setAttribute( 'aria-pressed', b.dataset.show === state.show );
	for ( const b of document.querySelectorAll( '[data-view]' ) ) b.setAttribute( 'aria-pressed', b.dataset.view === state.view );
	$( '#play' ).setAttribute( 'aria-label', state.playing ? 'Pause' : 'Play' ); $( '#play' ).dataset.on = state.playing;
	$( '#slow' ).setAttribute( 'aria-pressed', state.speed < 1 );
	$( '#kitname' ).textContent = state.show === 'both' ? '' : LOOKS[ lead() ].kit[ state.kit[ lead() ] ].name;

}

const api = window.gym3d = {
	people, camera, orbit, draw,
	show( s ) { state.show = s; layout(); hud(); frame( state.view ); },
	view( v ) { state.view = v; hud(); frame( v ); },
	kit( who, i ) { const n = LOOKS[ who ].kit.length; state.kit[ who ] = i ?? ( state.kit[ who ] + 1 ) % n; people[ who ].h.setLook( state.kit[ who ] ); applyFinish( people[ who ].machine, { preset: PEOPLE[ who ].finishes[ state.kit[ who ] ] } ); hud(); },
	play( on = ! state.playing ) { state.playing = on; hud(); }, speed( v ) { state.speed = v; hud(); },
	info: () => ( { ...state, calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, pixelRatio: renderer.getPixelRatio(), tier: tierName } ),
};
document.addEventListener( 'click', ( e ) => {

	const b = e.target.closest( 'button' ); if ( ! b ) return;
	if ( b.dataset.show ) api.show( b.dataset.show ); else if ( b.dataset.view ) api.view( b.dataset.view );
	else if ( b.id === 'play' ) api.play(); else if ( b.id === 'slow' ) api.speed( state.speed < 1 ? 1 : 0.4 ); else if ( b.id === 'kit' ) shown().forEach( ( w ) => api.kit( w ) );

} );
addEventListener( 'keydown', ( e ) => { if ( e.code === 'Space' && ! e.target.closest( 'button' ) ) { e.preventDefault(); api.play(); } } );

// ---- loop, with resolution that follows the frame time so phones stay smooth
let open = 1, dpr = Math.min( devicePixelRatio, phone ? 2 : 1.75 ), ms = 16, count = 0, last = 0;
function resize() {

	const el = $( '#view' ), w = el.clientWidth, h = el.clientHeight, top = 14, low = h - $( 'footer' ).offsetHeight - 6;
	camera.aspect = w / h; open = Math.max( 0.5, ( low - top ) / h ); // the part of the screen the controls leave free
	camera.setViewOffset( w, h, 0, Math.round( h / 2 - ( low + top ) / 2 ), w, h ); renderer.setPixelRatio( dpr ); renderer.setSize( w, h ); if ( composer ) { composer.setPixelRatio( dpr ); composer.setSize( w, h ); }

}
let was = '';
new ResizeObserver( () => { const el = $( '#view' ), k = `${ el.clientWidth }x${ el.clientHeight }`; if ( k === was ) return; was = k; resize(); if ( people.male ) frame( state.view, true ); } ).observe( $( '#view' ) );
function draw() { return composer ? composer.render() : renderer.render( scene, camera ); }

function step( dt ) {

	for ( const w of shown() ) if ( people[ w ] ) people[ w ].act.update( dt, camera );
	let k = 0; for ( const w of shown() ) if ( people[ w ] ) for ( const s of 'LR' ) { const { pose, root } = people[ w ].h, a = root.localToWorld( tmp.copy( pose.at( `foot.${ s }` ) ) ), x = a.x, z = a.z, b = root.localToWorld( tmp.copy( pose.at( `toe1-1.${ s }` ) ) ), l = Math.hypot( b.x - x, b.z - z ); stage.feet[ k ++ ].set( x + ( b.x - x ) * 0.55, z + ( b.z - z ) * 0.55, ( b.x - x ) / l, ( b.z - z ) / l ); }
	while ( k < 4 ) stage.feet[ k ++ ].set( 0, 99, 0, 1 );
	const p = people[ lead() ]; if ( p ) $( '#bar' ).style.transform = `scaleX(${ p.act.p.toFixed( 3 ) })`;

}

function tick( now ) {

	const raw = Math.min( 100, now - last ), dt = raw / 1000; last = now;
	glide( dt ); orbit.update();
	if ( state.playing ) step( dt * state.speed );
	draw();
	ms += ( raw - ms ) * 0.05; if ( ++ count > 90 ) { const d = ms > 21 ? dpr * 0.86 : ms < 12.5 ? dpr * 1.08 : dpr, c = Math.max( 0.8, Math.min( d, devicePixelRatio, phone ? 2 : 1.75 ) ); if ( Math.abs( c - dpr ) > 0.04 ) { dpr = c; resize(); } count = 0; }

}

renderer.domElement.addEventListener( 'webglcontextlost', ( e ) => { e.preventDefault(); renderer.setAnimationLoop( null ); $( '#load-note' ).textContent = 'The graphics context was lost. Reload to continue.'; $( '#loading' ).hidden = false; } );

( async () => {

	const got = {}, note = $( '#load-note' ), prog = ( w ) => ( e ) => { got[ w ] = e.loaded; const b = Object.values( got ).reduce( ( a, c ) => a + c, 0 ); note.textContent = `Loading athletes, ${ ( b / 1e6 ).toFixed( 0 ) } MB`; };
	try {

		resize();
		const first = lead(), other = first === 'male' ? 'female' : 'male', a = add( first, prog( first ) ), b = add( other, prog( other ) );
		await ( state.show === 'both' || still ? Promise.all( [ a, b ] ) : a );
		const begin = () => { layout(); hud(); };
		begin(); step( 1e-4 ); frame( state.view, true );
		if ( still ) { const T = Number( q.get( 'seek' ) ); const seek = window.__seek = ( s ) => { for ( let t = 0; t < s; t += 1 / 30 ) step( 1 / 30 ); frame( state.view, true ); draw(); }; move = null; seek( T ); draw(); $( '#loading' ).hidden = true; window.__info = api.info(); window.__ready = true; return; }
		$( '#loading' ).hidden = true; last = performance.now(); renderer.setAnimationLoop( tick ); tell( 'ready' );
		await b; begin();

	} catch ( e ) { console.error( e ); note.textContent = 'The athletes could not be loaded. Check the connection and reload.'; tell( 'error', { message: String( e?.message ?? e ) } ); }

} )();
