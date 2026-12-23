// Equipment from the catalogue, placed so that whatever the hands hold has its grip at the local origin along X.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const F = { finish: 'Stealth Black' }, V = ( x, y, z ) => new THREE.Vector3( x, y, z );
export const split = ( load, bar = 20 ) => { const o = []; let left = ( load - bar ) / 2; for ( const k of [ 20, 15, 10, 5 ] ) while ( left >= k ) { o.push( k ); left -= k; } return o; };
export async function barbell( load ) { const bp = await import( '../assets/bumper-plates/index.js' ), g = new THREE.Group(), full = bp.loadedBarScene( { perSide: split( load ), material: 'bumper-black' } ); full.position.sub( new THREE.Box3().setFromObject( full ).getCenter( V() ) ); g.add( full ); return g; }
export async function plainBar() { const m = await import( '../assets/olympic-barbell/index.js' ), g = new THREE.Group(), b = m.build( {} ); b.position.y = - 0.034; g.add( b ); return g; }
export async function ezBar() { const m = await import( '../assets/ez-curl-bar/index.js' ), g = new THREE.Group(), b = m.build( {} ), s = b.userData.barSpec; b.position.y = - ( s.axisY ?? 0.034 ); g.add( b ); g.userData.camber = b.userData.dims?.camber; return g; }
export async function dumbbell( kg ) { const m = await import( '../assets/dumbbells/index.js' ), g = new THREE.Group(), b = m.build( { weight: kg, units: 'kg' } ); b.position.y = - b.userData.anchors.grip.position.y; g.add( b ); g.userData.r = b.userData.anchors.grip.radius; g.userData.head = b.userData.anchors.grip.position.y; return g; }
export async function kettlebell( kg = 16 ) { const m = await import( '../assets/kettlebells/index.js' ), g = new THREE.Group(), b = m.build( { set: 'off', weight: kg } ), a = b.userData.anchors; b.position.copy( a.grip.position ).negate(); g.add( b ); g.userData = { r: a.grip.radius, ball: a.grip.position.y - a.sphere.centre.y, br: a.sphere.radius }; return g; }
export async function flatBench() { const m = await import( '../assets/adjustable-bench/index.js' ), g = m.build( { ...F, backAngle: 0 } ); return g; }
export async function adjustable( deg, seat = 15 ) { const m = await import( '../assets/adjustable-bench/index.js' ); return m.build( { ...F, backAngle: deg, seatAngle: seat } ); }
export async function pressBench() { const m = await import( '../assets/olympic-flat-bench/index.js' ); return m.build( F ); }
export async function rack( o = {} ) { const m = await import( '../assets/power-rack/index.js' ); return m.build( { ...F, jcupHole: 5, safetyHole: 11, ...o } ); }
export async function machine( id, o = {} ) { const { build } = await loaders[ id ](); return build( { ...F, ...o } ); }
const loaders = {
	'leg-press-45': () => import( '../assets/leg-press-45/index.js' ), 'hack-squat': () => import( '../assets/hack-squat/index.js' ), 'pendulum-squat': () => import( '../assets/pendulum-squat/index.js' ), 'leg-extension': () => import( '../assets/leg-extension/index.js' ), 'seated-leg-curl': () => import( '../assets/seated-leg-curl/index.js' ), 'lying-leg-curl': () => import( '../assets/lying-leg-curl/index.js' ),
	'biceps-curl': () => import( '../assets/biceps-curl/index.js' ), 'triceps-extension': () => import( '../assets/triceps-extension/index.js' ), 'ab-crunch': () => import( '../assets/ab-crunch/index.js' ), 'iso-bench-press': () => import( '../assets/iso-bench-press/index.js' ), 'iso-incline-press': () => import( '../assets/iso-incline-press/index.js' ), 'iso-decline-press': () => import( '../assets/iso-decline-press/index.js' ), 'iso-shoulder-press': () => import( '../assets/iso-shoulder-press/index.js' ), 'iso-row': () => import( '../assets/iso-row/index.js' ), 'iso-high-row': () => import( '../assets/iso-high-row/index.js' ), 'iso-front-pulldown': () => import( '../assets/iso-front-pulldown/index.js' ),
	'cable-column': () => import( '../assets/cable-column/index.js' ), 'functional-trainer': () => import( '../assets/functional-trainer/index.js' ), treadmill: () => import( '../assets/treadmill/index.js' ), 'air-bike': () => import( '../assets/air-bike/index.js' ), rower: () => import( '../assets/rower/index.js' ), 'stair-climber': () => import( '../assets/stair-climber/index.js' ),
};
const stuff = ( color, roughness ) => new THREE.MeshPhysicalMaterial( { color, roughness, sheen: 0.25, sheenRoughness: 0.8 } );
/** An exercise mat rolled out on the floor. */
export function mat( { l = 1.95, w = 0.72, h = 0.018, z = 0, x = 0 } = {} ) { const m = new THREE.Mesh( new RoundedBoxGeometry( w, h, l, 3, h * 0.45 ), stuff( 0x1a1c1f, 0.92 ) ); m.position.set( x, h / 2, z ); m.receiveShadow = m.castShadow = true; m.name = 'mat'; m.userData.h = h; return m; }
/** A plain padded step or box of any height. */
export function box( { w = 0.62, h = 0.2, l = 0.42, x = 0, z = 0 } = {} ) { const m = new THREE.Mesh( new RoundedBoxGeometry( w, h, l, 4, 0.014 ), stuff( 0x17191c, 0.8 ) ); m.position.set( x, h / 2, z ); m.receiveShadow = m.castShadow = true; m.name = 'box'; m.userData.h = h; return m; }
export const group = ( ...o ) => { const g = new THREE.Group(); g.add( ...o ); return g; };

const casts = new THREE.Raycaster();
/** Height of the first surface of `o` under (x, z), or the hit along any ray. */
export function hit( o, from, dir, name ) { o.updateMatrixWorld( true ); casts.set( from, dir ); casts.far = 10; const h = casts.intersectObject( o, true ).filter( ( k ) => k.object.isMesh && ( ! name || name.test( k.object.name ) ) )[ 0 ]; return h ? { p: h.point.clone(), n: h.face.normal.clone().transformDirection( h.object.matrixWorld ), o: h.object } : null; }

/** Centre, axis and radius of the rubber grip nearest to a point, read off its own mesh, in `host` space. */
export function gripNear( host, at, { reach = 0.05, name = /grip|foam|handle/i } = {} ) {

	host.updateMatrixWorld( true ); const inv = host.matrixWorld.clone().invert(), v = V(), pts = []; host.traverse( ( o ) => { if ( ! o.isMesh || ! name.test( o.name ) ) return; const p = o.geometry.attributes.position, m = inv.clone().multiply( o.matrixWorld ); for ( let i = 0; i < p.count; i ++ ) { v.fromBufferAttribute( p, i ).applyMatrix4( m ); if ( v.distanceTo( at ) < reach ) pts.push( v.clone() ); } } );
	if ( pts.length < 12 ) return null; let best = null, cost = 1e9;
	const c = pts.reduce( ( s, p ) => s.add( p ), V() ).divideScalar( pts.length ); // the axis is the direction round which the points keep one distance
	const test = ( a, c0 ) => { let s = 0, s2 = 0; for ( const p of pts ) { const d = p.clone().sub( c0 ), r = d.addScaledVector( a, - d.dot( a ) ).length(); s += r; s2 += r * r; } s /= pts.length; return [ s2 / pts.length - s * s, s ]; };
	for ( let i = 0; i < 1500; i ++ ) { const y = 1 - i / 1500, r = Math.sqrt( 1 - y * y ), t = i * 2.399963, a = V( Math.cos( t ) * r, y, Math.sin( t ) * r ), [ k, rr ] = test( a, c ); if ( k < cost ) { cost = k; best = { a, r: rr }; } }
	let c1 = c.clone(); for ( let n = 0, st = 0.004; n < 160; n ++ ) { const t = c1.clone().add( V( Math.sin( n * 7.1 ), Math.sin( n * 3.7 + 1 ), Math.sin( n * 5.3 + 2 ) ).multiplyScalar( st ) ), a = best.a.clone().add( V( Math.sin( n * 2.9 ), Math.sin( n * 9.1 + 1 ), Math.sin( n * 4.3 + 2 ) ).multiplyScalar( st * 5 ) ).normalize(), [ k, rr ] = test( a, t ); if ( k < cost ) { cost = k; best = { a, r: rr }; c1 = t; } else st *= 0.975; }
	return { p: c1, a: best.a, r: best.r, spread: Math.sqrt( cost ) };

}
