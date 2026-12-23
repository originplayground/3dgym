// Equipment from the catalogue, placed so that whatever the hands hold has its grip at the local origin along X.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const F = { finish: 'Stealth Black' }, V = ( x, y, z ) => new THREE.Vector3( x, y, z );
export const split = ( load, bar = 20 ) => { const o = []; let left = ( load - bar ) / 2; for ( const k of [ 20, 15, 10, 5 ] ) while ( left >= k ) { o.push( k ); left -= k; } return o; };
export async function barbell( load ) { const bp = await import( '../assets/bumper-plates/index.js' ), g = new THREE.Group(), full = bp.loadedBarScene( { perSide: split( load ), material: 'bumper-black' } ); full.position.sub( new THREE.Box3().setFromObject( full ).getCenter( V() ) ); g.add( full ); return g; }
export async function plainBar() { const m = await import( '../assets/olympic-barbell/index.js' ), g = new THREE.Group(), b = m.build( {} ); b.position.y = - 0.034; g.add( b ); return g; }
export async function ezBar() { const m = await import( '../assets/ez-curl-bar/index.js' ), g = new THREE.Group(), b = m.build( {} ), s = b.userData.barSpec; b.position.y = - ( s.axisY ?? 0.034 ); g.add( b ); g.userData.camber = b.userData.dims?.camber; return g; }
export async function dumbbell( kg ) { const m = await import( '../assets/dumbbells/index.js' ), g = new THREE.Group(), b = m.build( { weight: kg, units: 'kg' } ); b.position.y = - b.userData.anchors.grip.position.y; g.add( b ); g.userData.r = b.userData.anchors.grip.radius; g.userData.head = b.userData.anchors.grip.position.y; return g; }
export async function kettlebell( kg = 16 ) { const m = await import( '../assets/kettlebells/index.js' ), g = new THREE.Group(), b = m.build( { set: 'off', weight: kg, bodyColor: '#1c1d1f' } ), a = b.userData.anchors; b.position.copy( a.grip.position ).negate(); g.add( b ); g.userData = { r: a.grip.radius, ball: a.grip.position.y - a.sphere.centre.y, br: a.sphere.radius }; return g; }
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
export function mat( { l = 1.95, w = 0.72, h = 0.018, z = 0, x = 0 } = {} ) { const m = new THREE.Mesh( new RoundedBoxGeometry( w, h, l, 3, h * 0.45 ), stuff( 0x1a1c1f, 0.92 ) ); m.userData.dye = 'pad'; m.position.set( x, h / 2, z ); m.receiveShadow = m.castShadow = true; m.name = 'mat'; m.userData.h = h; return m; }
/** A plain padded step or box of any height. */
export function box( { w = 0.62, h = 0.2, l = 0.42, x = 0, z = 0 } = {} ) { const m = new THREE.Mesh( new RoundedBoxGeometry( w, h, l, 4, 0.014 ), stuff( 0x17191c, 0.8 ) ); m.userData.dye = 'frame'; m.position.set( x, h / 2, z ); m.receiveShadow = m.castShadow = true; m.name = 'box'; m.userData.h = h; return m; }
export const group = ( ...o ) => { const g = new THREE.Group(); g.add( ...o ); return g; };

const casts = new THREE.Raycaster();
/** Height of the first surface of `o` under (x, z), or the hit along any ray. */
export function hit( o, from, dir, name ) { o.updateMatrixWorld( true ); casts.set( from, dir ); casts.far = 10; const h = casts.intersectObject( o, true ).filter( ( k ) => k.object.isMesh && ( ! name || name.test( k.object.name ) ) )[ 0 ]; return h ? { p: h.point.clone(), n: h.face.normal.clone().transformDirection( h.object.matrixWorld ), o: h.object } : null; }

/** Every separate tube in the meshes with this name: its centre line where it is straight, its radius and its length, in `host` space. */
const cacheTubes = new WeakMap();
export function tubes( host, name ) {

	host.updateMatrixWorld( true ); const inv = host.matrixWorld.clone().invert(), out = [];
	host.traverse( ( o ) => {

		if ( ! o.isMesh || ! name.test( o.name ) ) return; const g = o.geometry, pos = g.attributes.position; let parts = cacheTubes.get( g );
		if ( ! parts ) { // vertices that share a place or a triangle belong together

			const id = new Map(), of = new Int32Array( pos.count ), up = []; const find = ( i ) => { while ( up[ i ] !== i ) i = up[ i ] = up[ up[ i ] ]; return i; };
			for ( let i = 0; i < pos.count; i ++ ) { const k = `${ Math.round( pos.getX( i ) * 5e3 ) },${ Math.round( pos.getY( i ) * 5e3 ) },${ Math.round( pos.getZ( i ) * 5e3 ) }`; let n = id.get( k ); if ( n === undefined ) { n = up.length; up.push( n ); id.set( k, n ); } of[ i ] = n; }
			const ix = g.index, n = ix ? ix.count : pos.count, at = ( i ) => of[ ix ? ix.getX( i ) : i ]; for ( let i = 0; i < n; i += 3 ) { const a = find( at( i ) ); up[ find( at( i + 1 ) ) ] = a; up[ find( at( i + 2 ) ) ] = a; }
			const sets = new Map(); for ( let i = 0; i < pos.count; i ++ ) { const r = find( of[ i ] ); ( sets.get( r ) ?? sets.set( r, [] ).get( r ) ).push( V().fromBufferAttribute( pos, i ) ); } parts = [ ...sets.values() ].filter( ( p ) => p.length >= 24 ); cacheTubes.set( g, parts );

		}
		const m = inv.clone().multiply( o.matrixWorld ); for ( const p of parts ) out.push( p.map( ( v ) => v.clone().applyMatrix4( m ) ) );

	} ); return out;

}
const longest = ( pts, c ) => { // direction of greatest spread, by power iteration
	let a = V( 0.3, 0.5, 0.8 ).normalize(); for ( let n = 0; n < 60; n ++ ) { const s = V(); for ( const p of pts ) { const d = p.clone().sub( c ); s.addScaledVector( d, d.dot( a ) ); } a = s.normalize(); } return a; };
/** Centre, axis and radius of the grip nearest to a point, read off its own mesh, in `host` space. */
export function gripNear( host, at, { name = /grip|foam|handle/i, half = 0.05 } = {} ) {

	let best, d = 1e9; for ( const p of tubes( host, name ) ) { const b = new THREE.Box3().setFromPoints( p ), k = b.distanceToPoint( at ) + 0.0005 / b.getSize( V() ).length(); if ( k < d ) { d = k; best = p; } } if ( ! best ) return null;
	const mid = ( q ) => q.reduce( ( s, p ) => s.add( p ), V() ).divideScalar( q.length ), fit = ( q ) => { const c = mid( q ), a = longest( q, c ); let s = 0, s2 = 0, t0 = 9, t1 = - 9; for ( const p of q ) { const e = p.clone().sub( c ), t = e.dot( a ), r = e.addScaledVector( a, - t ).length(); s += r; s2 += r * r; t0 = Math.min( t0, t ); t1 = Math.max( t1, t ); } s /= q.length; return { p: c.addScaledVector( a, ( t0 + t1 ) / 2 ), a, r: s, spread: Math.sqrt( Math.max( 0, s2 / q.length - s * s ) ), len: t1 - t0 }; };
	let f = fit( best ); if ( f.spread > 0.0035 ) { // a bent handle: keep to the straight piece round the point

		for ( let h = half; h < 0.12; h *= 1.3 ) { const q = best.filter( ( p ) => p.distanceTo( at ) < h + 0.02 ); if ( q.length < 24 ) continue; const g = fit( q ); if ( g.len > g.r * 2.6 ) { f = g; break; } }

	}
	const t = clampT( at.clone().sub( f.p ).dot( f.a ), Math.max( 0, f.len / 2 - 0.045 ) ); f.p.addScaledVector( f.a, t ); return f;

}
const clampT = ( x, m ) => Math.max( - m, Math.min( m, x ) );
