// Equipment from the catalogue, placed so that whatever the hands hold has its grip at the local origin along X.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const F = { finish: 'Stealth Black' }, V = ( x, y, z ) => new THREE.Vector3( x, y, z );
export const split = ( load, bar = 20 ) => { const o = []; let left = ( load - bar ) / 2; for ( const k of [ 20, 15, 10, 5 ] ) while ( left >= k ) { o.push( k ); left -= k; } return o; };
export async function barbell( load ) { const bp = await import( '../assets/bumper-plates/index.js' ), g = new THREE.Group(), full = bp.loadedBarScene( { perSide: split( load ), material: 'bumper-black' } ); full.position.sub( new THREE.Box3().setFromObject( full ).getCenter( V() ) ); g.add( full ); g.userData.free = true; return g; }
export async function plainBar() { const m = await import( '../assets/olympic-barbell/index.js' ), g = new THREE.Group(), b = m.build( {} ); b.position.y = - 0.034; g.add( b ); g.userData.free = true; return g; }
export async function ezBar() { const m = await import( '../assets/ez-curl-bar/index.js' ), g = new THREE.Group(), b = m.build( {} ), s = b.userData.barSpec; b.position.y = - ( s.axisY ?? 0.034 ); g.add( b ); g.userData.camber = b.userData.dims?.camber; g.userData.free = true; return g; }
/** A light hand weight: hexagonal vinyl heads on a round handle, sized from the weight it is ( cast iron, 7.2 g/cm3 ). The gym set starts at 2.5 kg. */
function lightweight( kg ) {

	const g = new THREE.Group(), b = new THREE.Group(), r = 0.0145, grip = 0.112, vol = Math.max( 0.00002, kg / 7200 - Math.PI * r * r * grip ) / 2, a = Math.cbrt( vol / ( 2.598 * 1.15 ) ), w = vol / ( 2.598 * a * a ), hex = new THREE.Shape(); for ( let k = 0; k < 6; k ++ ) hex[ k ? 'lineTo' : 'moveTo' ]( Math.cos( k * Math.PI / 3 ) * ( a - 0.004 ), Math.sin( k * Math.PI / 3 ) * ( a - 0.004 ) ); hex.closePath();
	const head = new THREE.ExtrudeGeometry( hex, { depth: Math.max( 0.004, w - 0.008 ), bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 4 } ).translate( 0, 0, 0.004 ).rotateY( Math.PI / 2 ), skin = new THREE.MeshStandardMaterial( { color: 0x25272b, roughness: 0.62 } ), bar = new THREE.Mesh( new THREE.CylinderGeometry( r, r, grip + 0.01, 40 ).rotateZ( Math.PI / 2 ), skin ); bar.name = 'handle'; b.add( bar );
	for ( const s of [ 1, - 1 ] ) { const m = new THREE.Mesh( head, skin ); m.name = 'head'; m.position.x = s > 0 ? grip / 2 : - grip / 2 - Math.max( 0.012, w ); b.add( m ); } b.traverse( ( o ) => { if ( o.isMesh ) { o.castShadow = o.receiveShadow = true; o.userData.dye = 'pad'; } } ); g.add( b ); g.userData.free = true; g.userData.r = r; g.userData.head = a; return g;

}
export async function dumbbell( kg ) { if ( kg < 2.5 ) return lightweight( kg ); const m = await import( '../assets/dumbbells/index.js' ), g = new THREE.Group(), b = m.build( { weight: kg, units: 'kg' } ); b.position.y = - b.userData.anchors.grip.position.y; g.add( b ); g.userData.free = true; g.userData.r = b.userData.anchors.grip.radius; g.userData.head = b.userData.anchors.grip.position.y; return g; }
export async function kettlebell( kg = 16 ) { const m = await import( '../assets/kettlebells/index.js' ), g = new THREE.Group(), b = m.build( { set: 'off', weight: kg, bodyColor: '#1c1d1f' } ), a = b.userData.anchors; b.position.copy( a.grip.position ).negate(); g.add( b ); g.userData = { free: true, r: a.grip.radius, ball: a.grip.position.y - a.sphere.centre.y, br: a.sphere.radius }; return g; }
export async function trapBar() { const m = await import( '../assets/trap-bar/index.js' ), b = m.build( { ...F, handles: 'raised', load: 'kg:20' } ), g = new THREE.Group(); g.add( b ); g.userData = { free: true, handles: b.userData.handles }; return g; }
export async function flatBench() { const m = await import( '../assets/adjustable-bench/index.js' ), g = m.build( { ...F, backAngle: 0 } ); return g; }
export async function adjustable( deg, seat = 15 ) { const m = await import( '../assets/adjustable-bench/index.js' ); return m.build( { ...F, backAngle: deg, seatAngle: seat } ); }
export async function pressBench() { const m = await import( '../assets/olympic-flat-bench/index.js' ); return m.build( F ); }
export async function rack( o = {} ) { const m = await import( '../assets/power-rack/index.js' ); return m.build( { ...F, jcupHole: 5, safetyHole: 11, ...o } ); }
/** Set the safeties as a spotter would: the highest hole that still leaves `clear` metres under the bar at its lowest. bar: height of the bar's underside there. */
export { setSafeties } from '../humans/rack.js';
export async function machine( id, o = {} ) { const { build } = await loaders[ id ](); return build( { ...F, ...o } ); }
/** Fetch a machine's code ahead of time. */
export const fetchMachine = ( id ) => loaders[ id ]?.();
export const free = [ () => import( '../assets/bumper-plates/index.js' ), () => import( '../assets/dumbbells/index.js' ), () => import( '../assets/adjustable-bench/index.js' ), () => import( '../assets/power-rack/index.js' ), () => import( '../assets/kettlebells/index.js' ), () => import( '../assets/trap-bar/index.js' ), () => import( '../assets/ez-curl-bar/index.js' ), () => import( '../assets/olympic-flat-bench/index.js' ) ];
export const machineIds = () => Object.keys( loaders );
const loaders = {
	'leg-press-45': () => import( '../assets/leg-press-45/index.js' ), 'hack-squat': () => import( '../assets/hack-squat/index.js' ), 'pendulum-squat': () => import( '../assets/pendulum-squat/index.js' ), 'leg-extension': () => import( '../assets/leg-extension/index.js' ), 'seated-leg-curl': () => import( '../assets/seated-leg-curl/index.js' ), 'lying-leg-curl': () => import( '../assets/lying-leg-curl/index.js' ),
	'biceps-curl': () => import( '../assets/biceps-curl/index.js' ), 'triceps-extension': () => import( '../assets/triceps-extension/index.js' ), 'ab-crunch': () => import( '../assets/ab-crunch/index.js' ), 'iso-bench-press': () => import( '../assets/iso-bench-press/index.js' ), 'iso-incline-press': () => import( '../assets/iso-incline-press/index.js' ), 'iso-decline-press': () => import( '../assets/iso-decline-press/index.js' ), 'iso-shoulder-press': () => import( '../assets/iso-shoulder-press/index.js' ), 'iso-row': () => import( '../assets/iso-row/index.js' ), 'iso-high-row': () => import( '../assets/iso-high-row/index.js' ), 'iso-front-pulldown': () => import( '../assets/iso-front-pulldown/index.js' ),
	landmine: () => import( '../assets/landmine/index.js' ), 'cable-column': () => import( '../assets/cable-column/index.js' ), 'functional-trainer': () => import( '../assets/functional-trainer/index.js' ), treadmill: () => import( '../assets/treadmill/index.js' ), 'air-bike': () => import( '../assets/air-bike/index.js' ), rower: () => import( '../assets/rower/index.js' ), 'stair-climber': () => import( '../assets/stair-climber/index.js' ),
};
const stuff = ( color, roughness ) => new THREE.MeshPhysicalMaterial( { color, roughness, sheen: 0.25, sheenRoughness: 0.8 } );
/** A plain wall to lean on: its face is the plane z = 0 of the group, the wall stands behind it. */
export function wall( { w = 1.7, h = 2.3 } = {} ) { const m = new THREE.Mesh( new RoundedBoxGeometry( w, h, 0.10, 3, 0.012 ), stuff( 0x1b1d20, 0.86 ) ); m.userData.dye = 'frame'; m.position.set( 0, h / 2, - 0.05 ); m.receiveShadow = m.castShadow = true; m.name = 'wall'; return m; }
/** A doorway: two short walls and a lintel, their near faces at z = 0. gap: clear width. */
export function doorway( { gap = 0.9, w = 0.5, h = 2.12 } = {} ) { const g = new THREE.Group(), part = ( W, H, x, y, name ) => { const m = new THREE.Mesh( new RoundedBoxGeometry( W, H, 0.11, 3, 0.012 ), stuff( 0x1b1d20, 0.86 ) ); m.userData.dye = 'frame'; m.position.set( x, y, 0.055 ); m.receiveShadow = m.castShadow = true; m.name = name; g.add( m ); return m; }; const l = part( w, h, ( gap + w ) / 2, h / 2, 'wall left' ), r = part( w, h, - ( gap + w ) / 2, h / 2, 'wall right' ); part( gap + 2 * w, 0.14, 0, h + 0.07, 'lintel' ); g.userData.walls = [ l, r ]; g.userData.w = w; return g; }
/** A padded roller on two short posts, to hold the ankles down. */
export function anchor( { w = 0.62, r = 0.045 } = {} ) { const g = new THREE.Group(), pad = new THREE.Mesh( new THREE.CapsuleGeometry( r, w - 0.1, 8, 32 ).rotateZ( Math.PI / 2 ), stuff( 0x17191c, 0.8 ) ), steel = new THREE.MeshPhysicalMaterial( { color: 0x2b2d31, metalness: 0.7, roughness: 0.4 } ); pad.name = 'roller'; pad.userData.dye = 'pad'; g.add( pad ); for ( const s of [ 1, - 1 ] ) { const p = new THREE.Mesh( new THREE.BoxGeometry( 0.04, 1, 0.04 ), steel ), f = new THREE.Mesh( new THREE.BoxGeometry( 0.10, 0.012, 0.34 ), steel ); p.name = 'post'; f.name = 'foot plate'; p.position.x = f.position.x = s * ( w / 2 + 0.005 ); p.userData.dye = f.userData.dye = 'frame'; g.add( p, f ); } g.traverse( ( o ) => { o.castShadow = o.receiveShadow = true; } ); g.name = 'anchor'; g.userData.set = ( y, z ) => { pad.position.set( 0, y, z ); for ( const o of g.children ) if ( o.name === 'post' ) { o.scale.y = y; o.position.y = y / 2; o.position.z = z; } else if ( o.name === 'foot plate' ) o.position.set( o.position.x, 0.006, z ); g.updateMatrixWorld( true ); }; return g; }
const STEEL = () => new THREE.MeshStandardMaterial( { color: 0xb9bdc2, metalness: 1, roughness: 0.24 } ), RUBBER = () => new THREE.MeshStandardMaterial( { color: 0x111214, roughness: 0.82 } );
/** Parts for the simple machines below: square tube from a to b, a cushion, a round bar. */
const maker = ( g ) => { const put = ( geo, mat, name, dye ) => { const m = new THREE.Mesh( geo, mat ); m.name = name; if ( dye ) m.userData.dye = dye; m.castShadow = m.receiveShadow = true; g.add( m ); return m; }, turn = ( m, a, b ) => { m.position.copy( a ).lerp( b, 0.5 ); m.quaternion.setFromUnitVectors( new THREE.Vector3( 0, 1, 0 ), b.clone().sub( a ).normalize() ); return m; }, p = ( v ) => new THREE.Vector3( ...v ); return {
	tube: ( a, b, w = 0.06, name = 'frame' ) => { a = p( a ); b = p( b ); return turn( put( new RoundedBoxGeometry( w, a.distanceTo( b ) + w * 0.9, w, 3, w * 0.16 ), stuff( 0x1b1d20, 0.42 ), name, 'frame' ), a, b ); },
	bar: ( a, b, r = 0.016, name = 'chrome', mat = STEEL() ) => { a = p( a ); b = p( b ); return turn( put( new THREE.CapsuleGeometry( r, a.distanceTo( b ) - r * 2, 8, 32 ), mat, name ), a, b ); },
	pad: ( w, h, l, at, tilt = 0, name = 'pad' ) => { const m = put( new RoundedBoxGeometry( w, h, l, 6, Math.min( h * 0.42, 0.03 ) ), stuff( 0x17191c, 0.72 ), name, 'pad' ); m.position.set( ...at ); m.rotation.x = tilt; return m; }, put } };
/** Two parallel bars at x = +- half, their tops at height h, with steps to climb on. */
export function dipBars( { half = 0.28, h = 1.32, r = 0.019 } = {} ) { const g = new THREE.Group(), k = maker( g ), y = h - r; for ( const s of [ 1, - 1 ] ) { const x = s * half; k.bar( [ x, y, - 0.30 ], [ x, y, 0.36 ], r, 'grip bar', RUBBER() ); k.tube( [ x, y, - 0.33 ], [ x, 0.03, - 0.62 ], 0.055 ); k.tube( [ x, 0.03, - 0.72 ], [ x, 0.03, 0.42 ], 0.06 ); k.tube( [ x, y, - 0.33 ], [ x, y, - 0.29 ], 0.05, 'collar' ); k.tube( [ x, 0.24, - 0.55 ], [ x + s * 0.17, 0.24, - 0.55 ], 0.045, 'step' ); } k.tube( [ - half, 0.03, - 0.72 ], [ half, 0.03, - 0.72 ], 0.06 ); k.tube( [ - half, 0.70, - 0.475 ], [ half, 0.70, - 0.475 ], 0.055 ); g.userData.r = r; return g; }
const V0 = ( n ) => new THREE.Vector3( n.x, 0, n.z ).normalize();
/** A bar high enough to hang from with straight legs, on two posts. Its middle is at height h. */
export function highBar( { h = 2.62, w = 1.3, r = 0.016 } = {} ) { const g = new THREE.Group(), k = maker( g ); k.bar( [ - w / 2, h, 0 ], [ w / 2, h, 0 ], r, 'pull bar' ); for ( const s of [ 1, - 1 ] ) { const x = s * w / 2; k.tube( [ x, h, 0 ], [ x, h, - 0.42 ], 0.06 ); k.tube( [ x, h, - 0.42 ], [ x, 0.03, - 0.42 ], 0.08 ); k.tube( [ x, 0.03, - 0.85 ], [ x, 0.03, 0.55 ], 0.08 ); k.tube( [ x, h - 0.38, - 0.42 ], [ x, h - 0.03, - 0.07 ], 0.045 ); } k.tube( [ - w / 2, h - 0.03, - 0.42 ], [ w / 2, h - 0.03, - 0.42 ], 0.07 ); k.tube( [ - w / 2, 0.03, - 0.85 ], [ w / 2, 0.03, - 0.85 ], 0.07 ); return g; }
/** A low padded bench on two end frames, open underneath. Its top is at h and it runs along z. */
export function lowBench( { h = 0.42, l = 0.9, w = 0.28 } = {} ) { const g = new THREE.Group(), k = maker( g ); k.pad( w, 0.07, l, [ 0, h - 0.035, 0 ], 0, 'bench pad' ); for ( const s of [ 1, - 1 ] ) { const z = s * ( l / 2 - 0.05 ); k.tube( [ 0, h - 0.09, z ], [ 0, 0.03, z ], 0.05 ); k.tube( [ - 0.22, 0.025, z ], [ 0.22, 0.025, z ], 0.05 ); } return g; }
/** Seated calf machine: seat, a foot bar and a padded lever over the thighs, loaded with one plate. set( knee, foot, seat ) fits it to a body, lift( y ) raises the pad. */
export function calfMachine() {

	const g = new THREE.Group(), k = maker( g ), seat = k.pad( 0.36, 0.08, 0.34, [ 0, 0.46, 0 ], 0, 'seat pad' ), post = k.tube( [ 0, 0.42, 0 ], [ 0, 0.05, 0 ], 0.07 ), base = k.tube( [ 0, 0.035, - 0.2 ], [ 0, 0.035, 0.95 ], 0.07 ); k.tube( [ - 0.26, 0.03, - 0.2 ], [ 0.26, 0.03, - 0.2 ], 0.06 ); k.tube( [ - 0.26, 0.03, 0.95 ], [ 0.26, 0.03, 0.95 ], 0.06 );
	const foot = new THREE.Group(), f = maker( foot ); f.put( new RoundedBoxGeometry( 0.52, 0.05, 0.10, 4, 0.02 ), RUBBER(), 'foot bar' ); f.tube( [ 0, - 0.03, 0 ], [ 0, - 0.10, 0 ], 0.06 ); g.add( foot );
	const arm = new THREE.Group(), a = maker( arm ), roll = a.put( new THREE.CapsuleGeometry( 0.052, 0.34, 12, 40 ).rotateZ( Math.PI / 2 ), stuff( 0x17191c, 0.72 ), 'thigh pad', 'pad' ); a.tube( [ 0, 0.075, 0 ], [ 0, 0.075, 0.44 ], 0.05, 'lever' ); a.tube( [ 0, 0.05, 0 ], [ 0, 0.09, 0 ], 0.045, 'lever' ); for ( const s of [ 1, - 1 ] ) { a.bar( [ 0, 0.10, 0.10 ], [ s * 0.215, 0.10, 0.10 ], 0.0155, 'grip handle', RUBBER() ); } const plate = a.put( new THREE.CylinderGeometry( 0.17, 0.17, 0.045, 64 ).rotateZ( Math.PI / 2 ), RUBBER(), 'plate' ), sleeve = a.bar( [ - 0.10, 0.075, 0.30 ], [ 0.10, 0.075, 0.30 ], 0.024, 'sleeve' ); plate.position.set( 0.055, 0.075, 0.30 ); void sleeve; void roll; void seat; void post; void base; g.add( arm );
	const mast = k.tube( [ 0, 0.05, 0.86 ], [ 0, 0.62, 0.86 ], 0.06 ); void mast; g.userData = { arm, foot, seat, post, mast, pad: 0.052 }; return g;

}
/** Hip machine: a reclined seat between two swinging arms with knee pads and foot pegs, and a weight stack behind. swing( i, at, dir ) lays the pad of arm i against the thigh. */
export function hipMachine( { inside = false } = {} ) {

	const g = new THREE.Group(), k = maker( g ), H = 0.50; k.pad( 0.38, 0.08, 0.40, [ 0, H - 0.04, 0.10 ], - 0.05, 'seat pad' ); const back = k.pad( 0.38, 0.08, 0.56, [ 0, H + 0.285, - 0.18 ], Math.PI / 2 + 0.22, 'back pad' ); void back;
	k.tube( [ 0, H - 0.10, 0.12 ], [ 0, 0.05, 0.12 ], 0.08 ); k.tube( [ 0, 0.035, - 0.72 ], [ 0, 0.035, 0.62 ], 0.08 ); k.tube( [ 0, H - 0.10, - 0.12 ], [ 0, H + 0.45, - 0.30 ], 0.06 ); k.tube( [ - 0.34, 0.03, 0.10 ], [ 0.34, 0.03, 0.10 ], 0.07 ); k.tube( [ - 0.30, 0.03, - 0.72 ], [ 0.30, 0.03, - 0.72 ], 0.07 );
	for ( const s of [ 1, - 1 ] ) { k.tube( [ s * 0.17, 0.05, - 0.66 ], [ s * 0.17, 1.42, - 0.66 ], 0.05 ); k.bar( [ s * 0.11, 0.08, - 0.66 ], [ s * 0.11, 1.40, - 0.66 ], 0.011 ); k.tube( [ 0, H - 0.13, - 0.02 ], [ s * 0.26, H - 0.13, - 0.02 ], 0.045 ); k.tube( [ s * 0.26, H - 0.13, - 0.02 ], [ s * 0.26, H + 0.0, - 0.04 ], 0.036 ); k.bar( [ s * 0.26, H + 0.038, - 0.06 ], [ s * 0.26, H + 0.122, 0.12 ], 0.0165, 'grip handle', RUBBER() ); } k.tube( [ - 0.2, 1.44, - 0.66 ], [ 0.2, 1.44, - 0.66 ], 0.06 );
	const stack = [ 0, 1 ].map( ( top ) => { const w = new THREE.Group(), m = maker( w ); for ( let n = 0; n < ( top ? 6 : 8 ); n ++ ) { const b = m.put( new RoundedBoxGeometry( 0.27, 0.046, 0.11, 3, 0.006 ), RUBBER(), 'stack' ); b.position.set( 0, ( top ? 0.52 : 0.12 ) + n * 0.05, - 0.66 ); } g.add( w ); return w; } )[ 1 ];
	const arms = [ 0, 1 ].map( ( i ) => { const w = new THREE.Group(), m = maker( w ), s = i ? - 1 : 1; const pad = m.put( new RoundedBoxGeometry( 0.055, 0.19, 0.22, 6, 0.024 ), stuff( 0x17191c, 0.72 ), 'knee pad', 'pad' ), rod = m.tube( [ 0, 0, 0 ], [ 0, 0.3, 0 ], 0.045, 'lever' ), up = m.tube( [ 0, 0, 0 ], [ 0, 0.3, 0 ], 0.04, 'lever' ), down = m.tube( [ 0, 0, 0 ], [ 0, 0.3, 0 ], 0.035, 'lever' ), peg = m.put( new RoundedBoxGeometry( 0.17, 0.022, 0.20, 3, 0.008 ), RUBBER(), 'foot peg' ); g.add( w ); void s; return { w, pad, rod, up, down, peg }; } );
	const span = ( m, a, b ) => { m.position.copy( a ).lerp( b, 0.5 ); m.quaternion.setFromUnitVectors( new THREE.Vector3( 0, 1, 0 ), b.clone().sub( a ).normalize() ); m.scale.y = a.distanceTo( b ) / 0.3; };
	/* pad centre, the way its face looks, the direction of the thigh, the sole */
	const swing = ( i, at, n, dir, sole, q ) => { const A = arms[ i ], s = i ? - 1 : 1, z = dir.clone().normalize(), x = n.clone().addScaledVector( z, - n.dot( z ) ).normalize(), y = z.clone().cross( x ); A.pad.position.copy( at ); A.pad.quaternion.setFromRotationMatrix( new THREE.Matrix4().makeBasis( x, y, z ) ); const hub = new THREE.Vector3( s * 0.07, H - 0.17, 0.12 ), low = at.clone().addScaledVector( n, - 0.05 ).setY( hub.y ), rest = sole.clone(); span( A.rod, hub, low ); span( A.up, low, at.clone().addScaledVector( n, - 0.035 ) ); const foot = rest.clone().add( new THREE.Vector3( 0, - 0.012, 0 ) ); const o = V0( n ); span( A.down, low, foot.clone().addScaledVector( o, - 0.10 ) ); A.peg.position.copy( foot ).addScaledVector( o, - 0.025 ); A.peg.quaternion.copy( q ); g.updateMatrixWorld( true ); };
	g.userData = { H, swing, arms, lift: ( u ) => { stack.position.y = u * 0.16; }, seat: 0.05, lean: 0.22 }; return g;

}
/** The end of a cable rope: two cords from one ring, with a rubber stop on each. draw( ring, a, b ) runs them through the two hands. */
export function cord() { const g = new THREE.Group(), k = maker( g ), web = () => new THREE.MeshStandardMaterial( { color: 0x23252a, roughness: 0.96 } ), up = new THREE.Vector3( 0, 1, 0 ), L = [ 0, 1 ].map( () => ( { run: k.put( new THREE.CylinderGeometry( 0.0125, 0.0125, 1, 24 ), web(), 'cord' ), fist: k.put( new THREE.CylinderGeometry( 0.0135, 0.0135, 0.15, 24 ), web(), 'grip cord' ), stop: k.put( new THREE.SphereGeometry( 0.026, 32, 24 ), RUBBER(), 'stop' ) } ) ), ring = k.put( new THREE.TorusGeometry( 0.02, 0.0045, 12, 32 ), STEEL(), 'ring' ); g.userData.draw = ( o, hands ) => { ring.position.copy( o ); hands.forEach( ( { p, a }, i ) => { const s = L[ i ], q = p.clone().addScaledVector( a, - 0.07 ), d = o.clone().sub( q ); s.run.position.copy( q ).lerp( o, 0.5 ); s.run.scale.y = d.length(); s.run.quaternion.setFromUnitVectors( up, d.normalize() ); s.fist.position.copy( p ); s.fist.quaternion.setFromUnitVectors( up, a ); s.stop.position.copy( p ).addScaledVector( a, 0.088 ); } ); g.updateMatrixWorld( true ); }; return g; }
/** An exercise mat rolled out on the floor. */
export function mat( { l = 1.95, w = 1.0, h = 0.018, z = 0, x = 0 } = {} ) { const m = new THREE.Mesh( new RoundedBoxGeometry( w, h, l, 3, h * 0.45 ), stuff( 0x1a1c1f, 0.92 ) ); m.userData.dye = 'pad'; m.position.set( x, h / 2, z ); m.receiveShadow = m.castShadow = true; m.name = 'mat'; m.userData.h = h; return m; }
/** A medicine ball: soft shell, two seams. Its middle is the group's origin. */
export function ball( { r = 0.135 } = {} ) { const g = new THREE.Group(), m = new THREE.Mesh( new THREE.SphereGeometry( r, 56, 40 ), stuff( 0x1d1f22, 0.88 ) ), seam = stuff( 0x34373c, 0.7 ); m.name = 'medicine ball'; m.castShadow = m.receiveShadow = true; g.add( m ); for ( const t of [ 0, 1 ] ) { const s = new THREE.Mesh( new THREE.TorusGeometry( r - 0.0006, 0.0022, 8, 72 ), seam ); s.name = 'medicine ball seam'; if ( t ) s.rotation.y = Math.PI / 2; g.add( s ); } g.position.y = r; g.userData.r = r; return g; }
/** A stretching strap ( or a rolled towel ): round the back of a thigh, one end in each hand. set( { p, dir, front } of the thigh, its half width and depth, both ends ). */
export function strap() {

	const g = new THREE.Group(), m = stuff( 0x3a3d42, 0.92 ), mk = ( geo, n ) => { const o = new THREE.Mesh( geo, m ); o.name = n; o.castShadow = o.receiveShadow = true; o.userData.dye = 'pad'; g.add( o ); return o; }, loop = mk( ( () => { const h = new THREE.Shape(); h.absarc( 0, 0, 1.035, - Math.PI / 2, Math.PI / 2, false ); h.absarc( 0, 0, 0.99, Math.PI / 2, - Math.PI / 2, true ); return new THREE.ExtrudeGeometry( h, { depth: 0.036, bevelEnabled: false, curveSegments: 40 } ).translate( 0, 0, - 0.018 ).rotateX( Math.PI / 2 ); } )(), 'strap' ), ends = [ 0, 1 ].map( () => [ mk( new THREE.BoxGeometry( 0.0035, 0.036, 1 ), 'strap' ), mk( new THREE.CapsuleGeometry( 0.0145, 0.11, 6, 20 ), 'strap end' ) ] ), M = new THREE.Matrix4(), Y = new THREE.Vector3( 0, 1, 0 );
	g.userData = { set( c, r, at ) { const b = c.front.clone().negate(); loop.position.copy( c.p ); loop.quaternion.setFromRotationMatrix( M.makeBasis( b, c.dir, b.clone().cross( c.dir ) ) ); loop.scale.set( r[ 1 ], 1, r[ 0 ] ); at.forEach( ( a, i ) => { const [ band, end ] = ends[ i ], L = a.a.distanceTo( a.h ), z = a.d, s = c.dir.clone().cross( z ).normalize(), y = z.clone().cross( s ); band.position.copy( a.a ).lerp( a.h, 0.5 ); band.quaternion.setFromRotationMatrix( M.makeBasis( s, y, z ) ); band.scale.z = L; end.position.copy( a.h ); end.quaternion.setFromUnitVectors( Y, c.dir ); } ); g.updateMatrixWorld( true ); }, /** The rolled ends are soft: they lie straight across the palms that hold them. */ turn( held ) { ends.forEach( ( [ , end ], i ) => end.quaternion.setFromUnitVectors( Y, held[ i ].a ) ); g.updateMatrixWorld( true ); } }; return g;

}
/** A firm chair seen from behind: the top rail (a round tube, its middle at x = 0, z = 0) is what the hands rest on, the seat reaches away towards +z. */
export function chair( { w = 0.44, h = 0.89, seat = 0.45, d = 0.42, r = 0.016 } = {} ) {

	const g = new THREE.Group(), dark = stuff( 0x1a1c1f, 0.78 ), steel = new THREE.MeshPhysicalMaterial( { color: 0x2b2d31, roughness: 0.42, metalness: 0.7 } ), add = ( geo, m, x, y, z, n ) => { const o = new THREE.Mesh( geo, m ); o.position.set( x, y, z ); o.name = n; o.castShadow = o.receiveShadow = true; o.userData.dye = m === dark ? 'pad' : 'frame'; g.add( o ); return o; }, x = w / 2 - r;
	add( new THREE.CapsuleGeometry( r, w - 2 * r, 8, 28 ).rotateZ( Math.PI / 2 ), steel, 0, h, 0, 'chair rail' ); for ( const s of [ 1, - 1 ] ) { add( new THREE.CylinderGeometry( 0.013, 0.013, h, 18 ), steel, s * x, h / 2, 0, 'chair post' ); add( new THREE.CylinderGeometry( 0.013, 0.013, seat - 0.03, 18 ), steel, s * x, ( seat - 0.03 ) / 2, d, 'chair leg' ); add( new THREE.CylinderGeometry( 0.010, 0.010, d, 14 ).rotateX( Math.PI / 2 ), steel, s * x, seat - 0.05, d / 2, 'chair frame' ); }
	add( new RoundedBoxGeometry( w - 0.03, 0.05, d, 4, 0.018 ), dark, 0, seat - 0.025, d / 2 + 0.012, 'chair seat' ); add( new RoundedBoxGeometry( w - 0.075, 0.17, 0.022, 4, 0.010 ), dark, 0, h - 0.19, 0, 'chair back' ); g.userData = { h, r, w }; return g;

}
/** A plain table. h: height of the top, which is what the hands rest on. */
export function table( { w = 1.1, h = 0.8, l = 0.6 } = {} ) { const g = new THREE.Group(), add = ( geo, m, x, y, z, n, dye ) => { const o = new THREE.Mesh( geo, m ); o.position.set( x, y, z ); o.name = n; o.castShadow = o.receiveShadow = true; o.userData.dye = dye; g.add( o ); return o; }; add( new RoundedBoxGeometry( w, 0.04, l, 4, 0.012 ), stuff( 0x1a1c1f, 0.72 ), 0, h - 0.02, 0, 'table top', 'pad' ); add( new THREE.BoxGeometry( w - 0.12, 0.05, l - 0.12 ), stuff( 0x1a1c1f, 0.8 ), 0, h - 0.065, 0, 'table apron', 'frame' ); for ( const x of [ 1, - 1 ] ) for ( const z of [ 1, - 1 ] ) add( new RoundedBoxGeometry( 0.045, h - 0.04, 0.045, 2, 0.006 ), stuff( 0x1a1c1f, 0.7 ), x * ( w / 2 - 0.06 ), ( h - 0.04 ) / 2, z * ( l / 2 - 0.06 ), 'table leg', 'frame' ); g.userData.h = h; return g; }
/** A plain padded step or box of any height. */
export function box( { w = 0.62, h = 0.2, l = 0.42, x = 0, z = 0 } = {} ) { const m = new THREE.Mesh( new RoundedBoxGeometry( w, h, l, 4, 0.014 ), stuff( 0x17191c, 0.8 ) ); m.userData.dye = 'frame'; m.position.set( x, h / 2, z ); m.receiveShadow = m.castShadow = true; m.name = 'box'; m.userData.h = h; return m; }
/** A towel rolled up tight: its middle is the group's origin, it lies along x. */
export function roll( { r = 0.075, w = 0.42 } = {} ) { const g = new THREE.Group(), cloth = stuff( 0x4a4d52, 0.96 ), a = new THREE.Mesh( new THREE.CylinderGeometry( r, r, w, 56 ).rotateZ( Math.PI / 2 ), cloth ), pts = []; a.name = 'towel roll'; a.userData.dye = 'pad'; for ( let i = 0; i <= 90; i ++ ) { const t = i / 90 * Math.PI * 7, q = r * ( 0.12 + 0.86 * i / 90 ); pts.push( new THREE.Vector3( 0, Math.sin( t ) * q, Math.cos( t ) * q ) ); } const swirl = new THREE.TubeGeometry( new THREE.CatmullRomCurve3( pts ), 220, 0.0016, 6 ); g.add( a ); for ( const s of [ 1, - 1 ] ) { const m = new THREE.Mesh( swirl, stuff( 0x24262a, 0.95 ) ); m.position.x = s * w / 2; m.name = 'towel edge'; g.add( m ); } g.traverse( ( o ) => { o.castShadow = o.receiveShadow = true; } ); g.userData.r = r; return g; }
/** A flat pillow for the head or under the hips. */
export function pillow( { w = 0.46, h = 0.06, l = 0.34 } = {} ) { const m = new THREE.Mesh( new RoundedBoxGeometry( w, h, l, 6, h * 0.49 ), stuff( 0x3a3d42, 0.94 ) ); m.userData.dye = 'pad'; m.userData.h = h; m.name = 'pillow'; m.castShadow = m.receiveShadow = true; return m; }
/** A pair of hand grips beside a seat, on two posts each: x from the middle, y and z of the middle of the grip. */
export function sideGrips( host, { x, y, z, tilt = 0, r = 0.016, l = 0.13 } ) {

	const old = host.getObjectByName( 'side grips' ); if ( old ) { old.position.set( 0, y, z ); old.children.forEach( ( c ) => { c.position.x = Math.sign( c.position.x ) * ( x + c.userData.dx ); } ); return; }
	const g = new THREE.Group(), add = ( geo, m, p, dx = 0 ) => { for ( const s of [ 1, - 1 ] ) { const o = new THREE.Mesh( geo, m ); o.position.copy( p ); o.position.x = s * ( x + dx ); o.userData.dx = dx; o.castShadow = o.receiveShadow = true; o.name = 'side grip'; g.add( o ); } }, rub = stuff( 0x17181a, 0.8 ), steel = stuff( 0x2b2d31, 0.45 ); g.name = 'side grips';
	add( new THREE.CapsuleGeometry( r, l, 6, 24 ).rotateX( Math.PI / 2 ), rub, V( 0, 0, 0 ) ); for ( const q of [ - 1, 1 ] ) { add( new THREE.CylinderGeometry( 0.009, 0.009, 0.085, 16 ), steel, V( 0, - 0.0425, q * ( l / 2 + 0.006 ) ) ); add( new THREE.CylinderGeometry( 0.009, 0.009, 0.12, 16 ).rotateZ( Math.PI / 2 ), steel, V( 0, - 0.085, q * ( l / 2 + 0.006 ) ), - 0.055 ); }
	g.position.set( 0, y, z ); g.rotation.x = - tilt * Math.PI / 180; host.add( g );

}
/** A low step for the feet of a person whose seat is high for them. */
export function footstep( host, { h, z, x = 0, w = 0.55, l = 0.36, y = 0 } ) { const old = host.getObjectByName( 'step' ); if ( old ) { old.removeFromParent(); old.geometry.dispose(); } if ( ! ( h > 0 ) ) return; const b = new THREE.Mesh( new THREE.BoxGeometry( w, h, l ), stuff( 0x1b1c1f, 0.9 ) ); b.userData.dye = 'dark'; b.position.set( x, y + h / 2, z ); b.name = 'step'; b.castShadow = b.receiveShadow = true; host.add( b ); }
export const group = ( ...o ) => { const g = new THREE.Group(); g.add( ...o ); return g; };

const flat = new WeakMap(), ray = new THREE.Ray(), IM = new THREE.Matrix4(), MW = new THREE.Matrix4(), INV = new THREE.Matrix4(), BB = new THREE.Box3();
/** Triangles of a geometry as plain numbers: corner, two edges. Rebuilt when its points move. */
function corners( g ) {

	const pos = g.attributes.position, was = flat.get( g ); if ( was && was.v === pos.version ) return was; const ix = g.index, n = Math.floor( ( ix ? ix.count : pos.count ) / 3 ), a = was?.a.length === n * 9 ? was.a : new Float32Array( n * 9 ), at = ( i ) => ix ? ix.getX( i ) : i;
	for ( let i = 0; i < n; i ++ ) { const p = at( i * 3 ), q = at( i * 3 + 1 ), r = at( i * 3 + 2 ), o = i * 9, x = pos.getX( p ), y = pos.getY( p ), z = pos.getZ( p ); a[ o ] = x; a[ o + 1 ] = y; a[ o + 2 ] = z; a[ o + 3 ] = pos.getX( q ) - x; a[ o + 4 ] = pos.getY( q ) - y; a[ o + 5 ] = pos.getZ( q ) - z; a[ o + 6 ] = pos.getX( r ) - x; a[ o + 7 ] = pos.getY( r ) - y; a[ o + 8 ] = pos.getZ( r ) - z; } const f = { a, n, v: pos.version }; flat.set( g, f ); return f;

}
/** The first surface of `o` a ray meets, within 10 m. Same answer as three's Raycaster, several times faster on these meshes. */
export function hit( o, from, dir, name ) {

	o.updateMatrixWorld( true ); let best = 10, on = null, inst = null, tri = - 1;
	o.traverse( ( m ) => {

		if ( ! m.isMesh || ( name && ! name.test( m.name ) ) || ! m.geometry?.attributes.position ) return; const g = m.geometry; if ( ! g.boundingBox ) g.computeBoundingBox(); const mat = Array.isArray( m.material ) ? m.material[ 0 ] : m.material; if ( ! mat ) return;
		for ( let k = 0; k < ( m.isInstancedMesh ? m.count : 1 ); k ++ ) {

			MW.copy( m.matrixWorld ); if ( m.isInstancedMesh ) { m.getMatrixAt( k, IM ); MW.multiply( IM ); } INV.copy( MW ).invert(); ray.origin.copy( from ).applyMatrix4( INV ); ray.direction.copy( from ).add( dir ).applyMatrix4( INV ).sub( ray.origin ); // not made unit length: t stays in metres of the world
			BB.copy( g.boundingBox ).expandByScalar( 1e-5 ); if ( ! ray.intersectsBox( BB ) ) continue; const { a, n } = corners( g ), ox = ray.origin.x, oy = ray.origin.y, oz = ray.origin.z, dx = ray.direction.x, dy = ray.direction.y, dz = ray.direction.z, sd = mat.side;
			for ( let i = 0, q = 0; i < n; i ++, q += 9 ) {

				const e1x = a[ q + 3 ], e1y = a[ q + 4 ], e1z = a[ q + 5 ], e2x = a[ q + 6 ], e2y = a[ q + 7 ], e2z = a[ q + 8 ], px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz; if ( det === 0 || ( sd === THREE.FrontSide && det < 0 ) || ( sd === THREE.BackSide && det > 0 ) ) continue;
				const f = 1 / det, sx = ox - a[ q ], sy = oy - a[ q + 1 ], sz = oz - a[ q + 2 ], u = f * ( sx * px + sy * py + sz * pz ); if ( u < - 1e-6 || u > 1 + 1e-6 ) continue; const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, v = f * ( dx * qx + dy * qy + dz * qz ); if ( v < - 1e-6 || u + v > 1 + 1e-6 ) continue;
				const t = f * ( e2x * qx + e2y * qy + e2z * qz ); if ( t >= 0 && t < best ) { best = t; on = m; tri = q; inst = MW.clone(); }

			}

		}

	} ); if ( ! on ) return null; const { a } = corners( on.geometry ); return { p: from.clone().addScaledVector( dir, best ), n: V( a[ tri + 3 ], a[ tri + 4 ], a[ tri + 5 ] ).cross( V( a[ tri + 6 ], a[ tri + 7 ], a[ tri + 8 ] ) ).normalize().transformDirection( inst ), o: on };

}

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
			const sets = new Map(); for ( let i = 0; i < pos.count; i ++ ) { const r = find( of[ i ] ); ( sets.get( r ) ?? sets.set( r, [] ).get( r ) ).push( V().fromBufferAttribute( pos, i ) ); } { // a straight run of tube has points only at its ends: fill in along the long edges, or a fit would only see the bends

				const a = V(), b = V(); for ( let i = 0; i < n; i ++ ) { const p = ix ? ix.getX( i ) : i, j = i % 3 === 2 ? i - 2 : i + 1, q = ix ? ix.getX( j ) : j; if ( p > q && ix ) continue; a.fromBufferAttribute( pos, p ); b.fromBufferAttribute( pos, q ); const w = a.distanceTo( b ), c = Math.floor( w / 0.012 ); if ( c < 1 || c > 40 ) continue; const set = sets.get( find( of[ p ] ) ); for ( let t = 1; t <= c; t ++ ) set.push( a.clone().lerp( b, t / ( c + 1 ) ) ); }

			}
			parts = [ ...sets.values() ].filter( ( p ) => p.length >= 24 ); cacheTubes.set( g, parts );

		}
		const m = inv.clone().multiply( o.matrixWorld ); for ( const p of parts ) out.push( p.map( ( v ) => v.clone().applyMatrix4( m ) ) );

	} ); return out;

}
const longest = ( pts, c ) => { // direction of greatest spread: power iteration on the covariance
	let xx = 0, xy = 0, xz = 0, yy = 0, yz = 0, zz = 0; for ( const p of pts ) { const x = p.x - c.x, y = p.y - c.y, z = p.z - c.z; xx += x * x; xy += x * y; xz += x * z; yy += y * y; yz += y * z; zz += z * z; }
	const a = V( 0.3, 0.5, 0.8 ).normalize(); for ( let n = 0; n < 60; n ++ ) a.set( xx * a.x + xy * a.y + xz * a.z, xy * a.x + yy * a.y + yz * a.z, xz * a.x + yz * a.y + zz * a.z ).normalize(); return a; };
/** Centre, axis and radius of the grip nearest to a point, read off its own mesh, in `host` space. */
export function gripNear( host, at, { name = /grip|foam|handle/i, half = 0.05 } = {} ) {

	let best, d = 1e9; for ( const p of tubes( host, name ) ) { const b = new THREE.Box3().setFromPoints( p ), k = b.distanceToPoint( at ) + 0.0005 / b.getSize( V() ).length(); if ( k < d ) { d = k; best = p; } } if ( ! best ) return null;
	const mid = ( q ) => q.reduce( ( s, p ) => s.add( p ), V() ).divideScalar( q.length ), fit = ( q ) => { const c = mid( q ), a = longest( q, c ); let s = 0, s2 = 0, n = 0, t0 = 9, t1 = - 9; const far = []; for ( const p of q ) { const x = p.x - c.x, y = p.y - c.y, z = p.z - c.z, t = x * a.x + y * a.y + z * a.z, r = Math.sqrt( Math.max( 0, x * x + y * y + z * z - t * t ) ); far.push( r ); t0 = Math.min( t0, t ); t1 = Math.max( t1, t ); } far.sort( ( x, y ) => x - y ); const top = far[ far.length >> 1 ] > far[ far.length - 1 ] * 0.6 ? far[ far.length >> 1 ] * 0.9 : far[ Math.floor( far.length * 0.75 ) ] * 0.9; for ( const r of far ) if ( r > top ) { s += r; s2 += r * r; n ++; } /* points on the end caps and their bevels lie inside the bar and say nothing about its thickness */ s /= n; return { p: c.addScaledVector( a, ( t0 + t1 ) / 2 ), a, r: s, spread: Math.sqrt( Math.max( 0, s2 / n - s * s ) ), len: t1 - t0 }; };
	let f = fit( best ); if ( f.spread > 0.0035 ) { // a bent handle: the straightest piece near the point that is long enough to give a direction

		let least = 9; const mids = best.filter( ( p, i ) => i % 7 === 0 && p.distanceTo( at ) < 0.09 ); for ( const c of [ at, ...mids ] ) for ( const h of [ half, half * 1.3, half * 1.6 ] ) { const q = best.filter( ( p ) => p.distanceTo( c ) < h + 0.012 ); if ( q.length < 24 ) continue; const g = fit( q ); if ( g.len < g.r * 4.2 ) continue; const v = g.spread + g.p.distanceTo( at ) * 0.08; if ( v < least ) { least = v; f = g; } }

	}
	settle( best, at, f );
	const t = clampT( at.clone().sub( f.p ).dot( f.a ), Math.max( 0, f.len / 2 - 0.052 ) ); f.p.addScaledVector( f.a, t ); return f;

}
/** A handle that curves: its true middle, thickness and direction where the hand is, from round slices under the hand. */
function settle( pts, at, f ) {

	for ( let round = 0; round < 3; round ++ ) {

		const x = V( 0, 1, 0 ).cross( f.a ).normalize(); if ( x.lengthSq() < 0.5 ) x.set( 1, 0, 0 ); const y = f.a.clone().cross( x ), o = f.p.clone().addScaledVector( f.a, at.clone().sub( f.p ).dot( f.a ) );
		const slice = ( t0 ) => { // the circle through the points of a slice 24 mm thick
			let n = 0, sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0, sxz = 0, syz = 0, sz = 0, st = 0; for ( const p of pts ) { const d = p.clone().sub( o ), t = d.dot( f.a ); if ( Math.abs( t - t0 ) > 0.012 ) continue; const u = d.dot( x ), v = d.dot( y ); if ( Math.hypot( u, v ) > f.r * 2 ) continue; const z = u * u + v * v; n ++; st += t; sx += u; sy += v; sxx += u * u; syy += v * v; sxy += u * v; sxz += u * z; syz += v * z; sz += z; }
			if ( n < 12 ) return null; const a = sxx - sx * sx / n, b = sxy - sx * sy / n, c = syy - sy * sy / n, g = ( sxz - sx * sz / n ) / 2, h = ( syz - sy * sz / n ) / 2, k = a * c - b * b; if ( k < 1e-3 * a * c ) return null; const cx = ( g * c - h * b ) / k, cy = ( h * a - g * b ) / k; return { p: o.clone().addScaledVector( f.a, st / n ).addScaledVector( x, cx ).addScaledVector( y, cy ), r: Math.sqrt( Math.max( 0, sz / n - 2 * ( cx * sx + cy * sy ) / n + cx * cx + cy * cy ) ) }; };
		const l = slice( - 0.03 ), m = slice( 0 ), r = slice( 0.03 ); if ( ! l || ! m || ! r || Math.max( l.r, m.r, r.r ) - Math.min( l.r, m.r, r.r ) > 0.0015 ) return; f.a.copy( r.p ).sub( l.p ).normalize(); f.p.copy( m.p ).add( l.p ).add( r.p ).divideScalar( 3 ); f.r = ( l.r + m.r + r.r ) / 3;

	}

}
const clampT = ( x, m ) => Math.max( - m, Math.min( m, x ) );
