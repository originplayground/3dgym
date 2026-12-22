import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { build } from '../assets/shoulder-press/index.js';
import { applyFinish, getFinish } from '../core/finish.js';
import { loadHuman } from './human.js';
import { ShoulderPress } from './press.js';
import { Performance } from './performance.js';
import { createStage } from './stage.js';
import { Picture } from './picture.js';
import { LOOKS, WORLDS } from './looks.js';

const q = new URLSearchParams( location.search ), $ = ( s ) => document.querySelector( s ), V = ( ...a ) => new THREE.Vector3( ...a );
const phone = matchMedia( '(pointer: coarse)' ).matches, tierName = q.get( 'tier' ) ?? ( phone ? 'mobile' : 'high' );
const still = q.has( 'seek' ), calm = matchMedia( '(prefers-reduced-motion: reduce)' ).matches;
/** Tell a native host (WKWebView) what is happening. */
const tell = ( type, data = {} ) => { try { window.webkit?.messageHandlers?.gym3d?.postMessage( { type, ...data } ); } catch { /* no host */ } dispatchEvent( new CustomEvent( `gym3d:${ type }`, { detail: data } ) ); };

const renderer = new THREE.WebGLRenderer( { antialias: tierName !== 'high', powerPreference: 'high-performance', preserveDrawingBuffer: still } );
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
$( '#view' ).append( renderer.domElement );
const scene = new THREE.Scene(), FOV = 20, camera = new THREE.PerspectiveCamera( FOV, 1, 0.1, 40 );
const stage = createStage( renderer, scene, { shadow: tierName !== 'low', map: tierName === 'high' ? 2048 : 1024, rays: tierName === 'high' ? 96 : 32 } );
const picture = new Picture( renderer, { direct: tierName !== 'high', exposures: Number( q.get( 'exposures' ) ) || ( phone ? 48 : 96 ) } );
const orbit = new OrbitControls( camera, renderer.domElement );
Object.assign( orbit, { enableDamping: true, dampingFactor: 0.07, enablePan: false, minDistance: 0.7, maxDistance: 9, minPolarAngle: 0.7, maxPolarAngle: 1.60, rotateSpeed: 0.7 } );

const PEOPLE = { male: { x: - 1.0, yaw: 0.13, seat: 1, plate: 11, offset: 0, seed: 1 }, female: { x: 1.0, yaw: - 0.13, seat: 5, plate: 5, offset: 1.9, seed: 4 } };
const pick = q.get( 'world' ), state = { show: q.get( 'show' ) ?? ( innerWidth < innerHeight ? 'male' : 'both' ), view: q.get( 'view' ) ?? 'full', world: WORLDS[ pick ] ? pick : Object.keys( WORLDS )[ 0 ], playing: ! calm, speed: 1, film: ! calm && ! still && ! q.has( 'view' ), shades: null };
const people = {};

async function add( who, bar ) {

	const c = PEOPLE[ who ], h = await loadHuman( who, { tier: tierName, world: state.world, progress: bar } ); await h.hair.ready;
	const g = new THREE.Group(); g.name = `station ${ who }`;
	const machine = build( { selectedPlate: c.plate } );
	machine.traverse( ( o ) => { if ( o.isMesh ) o.castShadow = o.receiveShadow = true; } );
	g.add( machine, h.root ); scene.add( g );
	const press = new ShoulderPress( h, machine, { seat: c.seat } );
	const act = new Performance( h, press, { offset: c.offset, seed: c.seed, on: { rep: ( n, set ) => { hud(); tell( 'rep', { who, rep: n, set } ); }, set: ( set ) => { hud(); tell( 'set', { who, set } ); }, phase: ( name ) => { if ( who === lead() ) $( '#phase' ).textContent = PHASE[ name ]; } } } );
	people[ who ] = { h, g, machine, press, act }; coat( machine, WORLDS[ state.world ] );
	act.update( 1e-4, null ); g.updateMatrixWorld( true ); if ( tierName !== 'low' ) stage.ground( who === 'male' ? 0 : 1, g );

}

/** Coat a machine in the world's colour. Bare metal stays metal. */
function coat( machine, w ) {

	const f = getFinish( machine ), patch = {};
	for ( const [ slot, v ] of Object.entries( f ) ) if ( v && typeof v === 'object' && ! /chrome|zinc|steel|brass/i.test( v.type ) ) patch[ slot ] = { color: new THREE.Color( v.type === 'vinyl' ? w.pad : /rubber|uhmw|grip|cable/i.test( v.type ) ? w.dark : w.frame ).getHex() };
	applyFinish( machine, patch );

}

// ---- worlds: everything that is not skin changes colour together
let dye = null; const mix = {}, colour = ( v ) => new THREE.Color( v );
function world( name, cut = calm || still ) {

	if ( ! WORLDS[ name ] ) return; const from = mix.set ? { ...mix } : WORLDS[ name ]; state.world = name; hud();
	const css = document.documentElement.style, hex = '#' + colour( WORLDS[ name ].set ).getHexString(); css.setProperty( '--set', hex ); css.setProperty( '--ink', WORLDS[ name ].ink ); css.setProperty( '--paper', WORLDS[ name ].ink === '#ffffff' ? '#0b0c0d' : '#ffffff' ); $( 'meta[name=theme-color]' ).content = hex;
	dye = { from, to: WORLDS[ name ], k: cut ? 1 : 0, lit: false }; if ( cut ) blend( 0 ); tell( 'world', { world: name } );

}

function blend( dt ) {

	if ( ! dye ) return false; dye.k = Math.min( 1, dye.k + dt / 1.1 ); const k = dye.k, e = k * k * ( 3 - 2 * k );
	for ( const [ n, v ] of Object.entries( dye.to ) ) if ( ! /label$|ink/.test( n ) ) mix[ n ] = /^(key|sky)$/.test( n ) ? dye.from[ n ] + ( v - dye.from[ n ] ) * e : colour( dye.from[ n ] ).lerp( colour( v ), e ).getHex();
	stage.paint( mix ); for ( const p of Object.values( people ) ) { p.h.dye( mix ); coat( p.machine, mix ); }
	if ( ! dye.lit && k >= 0.5 ) { stage.reflect( dye.to ); dye.lit = true; }
	if ( k === 1 ) dye = null; return true;

}

const PHASE = { press: 'Press, breathe out', hold: 'Hold', lower: 'Lower, breathe in', pause: 'Reset', rest: 'Rest' };
const lead = () => state.show === 'female' ? 'female' : 'male';
const shown = () => state.show === 'both' ? [ 'male', 'female' ] : [ state.show ];

function layout() {

	for ( const [ who, p ] of Object.entries( people ) ) {

		const c = PEOPLE[ who ], both = state.show === 'both'; p.g.visible = both || state.show === who;
		p.g.position.set( both ? c.x : - 0.17, 0, 0 ); p.g.rotation.y = both ? c.yaw : 0; p.g.updateMatrixWorld( true ); stage.place( who === 'male' ? 0 : 1, p.g );

	}

}

// ---- camera
const WORD = { both: 'GYM3D', male: 'KAI', female: 'NOVA' };
let move = null;
/** Raise the word behind the subject, sized to what this screen can see there. */
function letter( az, cut ) {

	const both = state.show === 'both', d = Math.max( 2.15 / open, ( both ? 3.75 : 1.9 ) / camera.aspect ) / Math.tan( FOV * Math.PI / 360 ) / 2, wide = 2 * ( Math.min( d, 11 ) + 2.6 ) * Math.tan( FOV * Math.PI / 360 ) * camera.aspect;
	stage.word( { text: WORD[ state.show ], az, x: 0, fit: wide * 0.95, tall: Math.min( 3.1, ( Math.min( d, 11 ) + 2.6 ) * Math.tan( FOV * Math.PI / 360 ) * 2 * open * 0.84 ) }, cut );

}

function frame( view, now ) {

	const wide = camera.aspect, w = lead(), p = people[ w ]; if ( ! p ) return;
	const P = p.h.pose, at = ( n ) => p.h.root.localToWorld( P.at( n ).clone() ), both = state.show === 'both';
	if ( camera.fov !== FOV ) { camera.fov = FOV; camera.updateProjectionMatrix(); }
	const dist = ( v, h ) => Math.max( v / open, h / wide ) / Math.tan( FOV * Math.PI / 360 ) / 2;
	let t, d, az, el;
	if ( both && view === 'full' ) { t = V( 0, 0.98, 0.1 ); d = dist( 2.15, 3.75 ); az = 0; el = 0.035; }
	else if ( view === 'full' ) { t = V( - 0.06, 0.96, 0.1 ); d = dist( 2.15, 1.9 ); az = w === 'male' ? 0.40 : 0.36; el = 0.045; }
	else if ( view === 'face' ) { t = at( 'head' ).add( V( 0, 0.02, 0.03 ) ); d = dist( 0.50, 0.46 ); az = 0.46 + p.g.rotation.y; el = 0.02; }
	else if ( view === 'grip' ) { t = at( 'wrist.L' ).add( V( 0, 0.03, 0 ) ); t.y = 1.27; d = dist( 0.95, 0.62 ); az = 0.75 + p.g.rotation.y; el = 0.05; }
	else { t = V( p.g.position.x + 0.16, 1.05, 0 ); d = dist( 2.1, 1.6 ); az = 2.45; el = 0.08; }
	const to = V( Math.sin( az ) * Math.cos( el ), Math.sin( el ), Math.cos( az ) * Math.cos( el ) ).multiplyScalar( Math.min( d, 13 ) ).add( t );
	orbit.maxDistance = Math.max( 9, d * 1.15 ); letter( az, now || calm || still );
	if ( now || calm || still ) { camera.position.copy( to ); orbit.target.copy( t ); orbit.update(); move = null; }
	else move = { k: 0, p0: camera.position.clone(), t0: orbit.target.clone(), p1: to, t1: t };

}

// ---- film: a cut of long-lens shots that never repeats an angle twice running. Touch the picture and the camera is yours.
const SHOTS = [
	{ full: 1, s: 7, az: [ - 0.10, 0.10 ], el: 0.035 },
	{ j: 'head', y: 0.02, size: 0.66, s: 4.6, az: [ 0.95, 0.66 ], el: 0.0, fov: 11 },
	{ j: 'foot.L', y: 0.04, size: 0.62, s: 3.6, az: [ 1.25, 0.95 ], el: 0.10, fov: 13 },
	{ j: 'spine02', y: 0.12, size: 1.25, s: 5, az: [ - 0.62, - 0.36 ], el: - 0.03, fov: 14 },
	{ j: 'wrist.L', y: 0.02, size: 0.58, s: 4.2, az: [ 0.30, 0.62 ], el: 0.06, fov: 12, follow: 1 },
	{ j: 'lowerleg01.L', y: - 0.10, size: 1.05, s: 4.2, az: [ 0.72, 0.46 ], el: 0.05, fov: 14 },
	{ j: 'head', y: - 0.04, size: 0.95, s: 5, az: [ - 0.10, 0.12 ], el: 0.02, fov: 12 },
];
let shot = null, reel = 0;
function cut( n = reel + 1 ) { reel = n; const s = SHOTS[ n % SHOTS.length ], l = shown(); shot = { ...s, t: 0, who: l[ ( n + Math.floor( n / SHOTS.length ) ) % l.length ] }; if ( ! s.full && ! people[ shot.who ] ) shot.who = lead(); shot.at = null; roll( 0 ); letter( shot.full ? 0 : ( shot.az[ 0 ] + shot.az[ 1 ] ) / 2, true ); }
function roll( dt ) {

	if ( ! shot ) return; shot.t += dt; if ( shot.t > shot.s ) { cut(); return; }
	const p = people[ shot.who ], e = shot.t / shot.s, az = ( shot.full ? ( state.show === 'both' ? 0 : 0.36 ) : p.g.rotation.y ) + shot.az[ 0 ] + ( shot.az[ 1 ] - shot.az[ 0 ] ) * e, fov = shot.fov ?? FOV; let t, d;
	if ( camera.fov !== fov ) { camera.fov = fov; camera.updateProjectionMatrix(); } const tan = Math.tan( fov * Math.PI / 360 ) * 2;
	if ( shot.full ) { t = V( state.show === 'both' ? 0 : - 0.06, 0.97, 0.1 ); d = Math.max( 2.15 / open, ( state.show === 'both' ? 3.7 : 1.85 ) / camera.aspect ) / tan * ( 1.03 - 0.07 * e ); }
	else { const a = p.h.root.localToWorld( p.h.pose.at( shot.j ).clone() ); a.y += shot.y; if ( ! shot.at ) shot.at = a; else shot.at.lerp( a, 1 - Math.exp( - dt * ( shot.follow ? 5 : 1.5 ) ) ); t = shot.at; d = Math.max( shot.size, shot.size * 0.85 / camera.aspect ) / tan; }
	orbit.target.copy( t ); camera.position.set( Math.sin( az ) * Math.cos( shot.el ), Math.sin( shot.el ), Math.cos( az ) * Math.cos( shot.el ) ).multiplyScalar( d ).add( t ); camera.lookAt( t );

}
function film( on ) { wake(); if ( on === state.film && ( ! on || shot ) ) return; state.film = on; if ( on ) { move = null; cut( 0 ); } else shot = null; hud(); }

const sph = new THREE.Spherical(), sph1 = new THREE.Spherical(), tmp = V();
function glide( dt ) { // swing around the subject instead of cutting through it

	if ( ! move ) return; move.k = Math.min( 1, move.k + dt / 0.95 ); const e = 1 - Math.pow( 1 - move.k, 4 );
	sph.setFromVector3( tmp.subVectors( move.p0, move.t0 ) ); sph1.setFromVector3( tmp.subVectors( move.p1, move.t1 ) );
	let da = sph1.theta - sph.theta; da -= Math.round( da / ( 2 * Math.PI ) ) * 2 * Math.PI;
	orbit.target.lerpVectors( move.t0, move.t1, e );
	sph.set( sph.radius + ( sph1.radius - sph.radius ) * e, sph.phi + ( sph1.phi - sph.phi ) * e, sph.theta + da * e ); camera.position.setFromSpherical( sph ).add( orbit.target );
	if ( move.k === 1 ) move = null;

}
orbit.addEventListener( 'start', () => { move = null; film( false ); } );
// walk far enough round and the word follows to the other side
orbit.addEventListener( 'end', () => { const a = Math.atan2( camera.position.x - orbit.target.x, camera.position.z - orbit.target.z ); letter( a ); } );

// ---- interface
function hud() {

	const both = state.show === 'both', on = ( sel, f ) => { for ( const b of document.querySelectorAll( sel ) ) b.setAttribute( 'aria-pressed', f( b ) ); };
	$( '#who' ).textContent = both ? `${ LOOKS.male.label } and ${ LOOKS.female.label }` : LOOKS[ state.show ].label;
	$( '#wears' ).innerHTML = both ? '' : LOOKS[ state.show ].wears.map( ( x ) => `<li>${ x }</li>` ).join( '' );
	on( '[data-show]', ( b ) => b.dataset.show === state.show ); on( '[data-view]', ( b ) => ! state.film && b.dataset.view === state.view ); on( '[data-world]', ( b ) => b.dataset.world === state.world );
	on( '#film', () => state.film ); on( '#slow', () => state.speed < 1 ); on( '#shades', () => shown().every( ( w ) => state.shades ?? LOOKS[ w ].shades ) );
	$( '#play' ).setAttribute( 'aria-label', state.playing ? 'Pause' : 'Play' ); $( '#play' ).dataset.on = state.playing; $( '#tint' ).textContent = WORLDS[ state.world ].label;
	const p = people[ lead() ]; if ( ! p ) return; const a = p.act;
	$( '#rep' ).textContent = String( Math.min( a.reps, a.rep + ( a.resting > 0 ? 0 : 1 ) ) ).padStart( 2, '0' ); $( '#reps' ).textContent = a.reps; $( '#set' ).textContent = a.set;
	$( '#load' ).textContent = `${ shown().map( ( w ) => people[ w ]?.machine.userData.load.value ).filter( ( x ) => x !== undefined ).join( ' / ' ) } ${ p.machine.userData.load.units }`;

}

const api = window.gym3d = {
	people, camera, orbit, draw, world, film, picture, stage,
	show( s ) { state.show = s; layout(); hud(); if ( state.film ) cut( 0 ); else frame( state.view ); },
	view( v ) { state.view = v; shot = null; state.film = false; hud(); frame( v ); },
	shades( on = ! shown().every( ( w ) => state.shades ?? LOOKS[ w ].shades ) ) { state.shades = on; for ( const p of Object.values( people ) ) p.h.shades( on ); hud(); },
	play( on = ! state.playing ) { state.playing = on; if ( ! on ) awake(); hud(); }, speed( v ) { state.speed = v; hud(); },
	info: () => ( { ...state, calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, pixelRatio: renderer.getPixelRatio(), tier: tierName, exposures: picture.n } ),
};
document.addEventListener( 'click', ( e ) => {

	const b = e.target.closest( 'button' ); if ( ! b ) return; const d = b.dataset;
	if ( d.show ) api.show( d.show ); else if ( d.view ) api.view( d.view ); else if ( d.world ) world( d.world );
	else if ( b.id === 'play' ) api.play(); else if ( b.id === 'slow' ) api.speed( state.speed < 1 ? 1 : 0.35 ); else if ( b.id === 'shades' ) api.shades(); else if ( b.id === 'film' ) film( ! state.film );

} );
// while the film runs the interface leaves the picture; any movement or touch brings it back
let idle = 0; const wake = () => { document.body.classList.remove( 'idle' ); clearTimeout( idle ); if ( ! still ) idle = setTimeout( () => { if ( state.film && state.playing && ! document.querySelector( 'button:focus-visible' ) ) document.body.classList.add( 'idle' ); }, 3600 ); };
for ( const n of [ 'pointermove', 'pointerdown', 'keydown', 'focusin' ] ) addEventListener( n, wake );
addEventListener( 'keydown', ( e ) => { if ( e.code === 'Space' && ! e.target.closest( 'button' ) ) { e.preventDefault(); api.play(); } } );

// ---- loop, with resolution that follows the frame time so phones stay smooth
let open = 1, dpr = Math.min( devicePixelRatio, phone ? 2 : 1.75 ), ms = 16, count = 0, last = 0;
function resize() {

	const el = $( '#view' ), w = el.clientWidth, h = el.clientHeight, top = 14, low = w > 1180 ? h - 62 : w > 860 ? h - 92 : h - $( 'footer' ).offsetHeight - 4;
	camera.aspect = w / h; open = Math.max( 0.5, ( low - top ) / h ); // the part of the screen the controls leave free
	camera.setViewOffset( w, h, 0, Math.round( h / 2 - ( low + top ) / 2 ), w, h ); renderer.setPixelRatio( dpr ); renderer.setSize( w, h ); picture.resize();

}
let was = '', rested = 0; const seen = new THREE.Matrix4();
new ResizeObserver( () => { const el = $( '#view' ), k = `${ el.clientWidth }x${ el.clientHeight }`; if ( k === was ) return; was = k; resize(); if ( ! people[ lead() ] ) return; if ( state.film ) cut( reel ); else frame( state.view, true ); } ).observe( $( '#view' ) );
function draw() { picture.live( scene, camera ); }
/** Focus on the eyes, or on whatever the camera is looking at if that is not a face. */
function lens() {

	const dir = camera.getWorldDirection( V() ), p = people[ shot?.who ?? lead() ]; let focus = orbit.target.clone().sub( camera.position ).dot( dir );
	if ( p ) { const f = p.h.root.localToWorld( p.h.pose.at( 'head' ).clone() ).add( V( 0, 0, 0.08 ) ).sub( camera.position ).dot( dir ); if ( Math.abs( f - focus ) < 0.35 ) focus = f; }
	return { focus, lens: Math.min( 0.034, 0.0052 * focus * 20 / camera.fov ) };

}
/** Jump to a shot of the film: number, and how far into it. */
api.shot = ( n, e = 0.5 ) => { state.film = true; cut( n ); roll( shot.s * e ); hud(); draw(); };
/** Expose the whole photograph now (stills, tests). */
api.photograph = ( n = picture.exposures ) => { awake(); picture.n = 0; const l = lens(); for ( let i = 0; i < n; i ++ ) picture.expose( scene, camera, stage, l ); };

/** Nobody is photographed mid-blink. */
function awake() { for ( const p of Object.values( people ) ) { p.act.blinkT = 9; p.act.nextBlink = Math.max( p.act.nextBlink, p.act.t + 0.4 ); p.act.update( 1e-4, camera ); } }
function step( dt ) {

	for ( const w of shown() ) if ( people[ w ] ) people[ w ].act.update( dt, camera );
	const p = people[ lead() ]; if ( p ) $( '#bar' ).style.transform = `scaleX(${ p.act.p.toFixed( 3 ) })`;

}

function tick( now ) {

	const raw = Math.min( 100, now - last ), dt = raw / 1000; last = now;
	const busy = blend( dt ) | stage.update( dt ); glide( dt );
	if ( state.film && shot ) { if ( state.playing ) roll( dt * ( 0.4 + 0.6 * state.speed ) ); } else orbit.update();
	if ( state.playing ) step( dt * state.speed );
	camera.updateMatrixWorld(); const same = camera.matrixWorld.equals( seen ); seen.copy( camera.matrixWorld );
	// at rest the picture develops; the frame counter only runs while something moves
	if ( state.playing || busy || ! same || rested < 6 ) { rested = state.playing || busy || ! same ? 0 : rested + 1; draw(); } else { picture.expose( scene, camera, stage, lens() ); return; }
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
		begin(); world( state.world, true ); step( 1e-4 ); frame( state.view, true ); if ( state.film ) cut( 0 );
		if ( still ) { const T = Number( q.get( 'seek' ) ); const seek = window.__seek = ( s ) => { for ( let t = 0; t < s; t += 1 / 30 ) step( 1 / 30 ); frame( state.view, true ); draw(); }; move = null; seek( T ); draw(); $( '#loading' ).hidden = true; window.__info = api.info(); window.__ready = true; return; }
		$( '#loading' ).hidden = true; last = performance.now(); renderer.setAnimationLoop( tick ); tell( 'ready' );
		await b; begin(); blend( 0 ); if ( state.film && state.show === 'both' ) cut( 0 );

	} catch ( e ) { console.error( e ); note.textContent = 'The athletes could not be loaded. Check the connection and reload.'; tell( 'error', { message: String( e?.message ?? e ) } ); }

} )();
