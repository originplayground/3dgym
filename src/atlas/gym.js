// Gym staples: curls, shrugs, raises, dips, hanging raises, hip and calf machines. Technique follows the pages named in src/coach/pages.js and the papers in evidence.js.
import * as THREE from 'three';
import { V, eul, lerp, clamp, smooth, rad, SIDES } from './move.js';
import * as K from './kit.js';
import { STANDING, midfoot, barRig, pair, setBar, both, width, deg, hang, drift, clearHips, clearThighs } from './standing.js';
import { FUNCTIONAL } from './functional.js';
import { FLOOR, matRig, supine, lieDown, benchFeet, through } from './floor.js';
import { column, source, rope, reel, level, stand } from './cables.js';

const sg = ( i ) => i ? - 1 : 1, X = V( 1, 0, 0 ), UP = V( 0, 1, 0 ), DOWN = V( 0, - 1, 0 ), FLAT = V( 0, 1, 0 ), none = [];
/** Direction in the plane that points straight ahead: 0 hanging, 90 forward, 180 overhead; o moves it outward. */
const ahead = ( i, a, o = 0.08 ) => V( sg( i ) * o, - Math.cos( a * rad ), Math.sin( a * rad ) ), onward = ( a ) => V( 0, Math.sin( a * rad ), Math.cos( a * rad ) );

function dipRig() { return K.dipBars(); }
function calfRig() { return K.calfMachine(); }

/** Sitting in the hip machine: thighs level, knees over the pegs. inside: the pads press on the inner side of the thigh. */
function hipSeat( inside ) {

	return {
		group: 'Legs', loads: none, grip: true, barR: 0.0165, form: inside ? { open: deg( 'Knees apart at the start', 25, 45, 38 ) } : { open: deg( 'Knees apart at the end', 25, 45, 36 ) },
		rig: async () => { const m = K.hipMachine( { inside } ), g = K.group( m ); g.userData.k = m; return g; },
		setup( e, f ) { const S = e.S, D = e.D; S.open = f.open; S.lean = - 19; S.y = 0.5 + D.butt * 0.72; S.z = - 0.02; S.r = [ 0.07, 0.07 ]; },
		ready( e ) { // the seat, the back pad and both knee pads are met by this body's own skin

			const S = e.S; for ( let n = 0; n < 2; n ++ ) { S.y = e.root( ( y ) => { S.y = y; e.solve( { p: 0.5 } ); return e.gap( 'seat thigh', e.solid( /seat pad/ ) ) + 0.012; }, 0.5, 0.75 ); S.z = e.root( ( z ) => { S.z = z; e.solve( { p: 0.5 } ); return e.gap( 'seat back', e.solid( /back pad/ ) ) + 0.012; }, - 0.16, 0.16 ); }
			SIDES.forEach( ( s, i ) => { S.r[ i ] = e.root( ( r ) => { S.r[ i ] = r; e.solve( { p: 0.5 } ); return e.gap( 'thigh', e.solid( /knee pad/ ), s ) + 0.006; }, 0.02, 0.13 ); } );

		},
		pose( e, p ) {

			const S = e.S, D = e.D, a = inside ? lerp( S.open, 3, p ) : lerp( 4, S.open, p ), flex = 88, hips = V( 0, S.y, S.z ), m = e.m.userData.k, q = eul( S.lean, 0, 0 ), t = 84;
			void flex; const dir = SIDES.map( ( s, i ) => V( sg( i ) * Math.sin( a * rad ), - Math.cos( t * rad ) + 0.05, Math.cos( a * rad ) ).normalize() ), local = dir.map( ( d ) => d.clone().applyQuaternion( q.clone().invert() ) );
			return { hips, q, neck: [ 9 ], foot: SIDES.map( ( s, i ) => ( { dir: local[ i ], knee: 88, ankle: 2 } ) ),
				hand: () => SIDES.map( ( s, i ) => ( { p: V( sg( i ) * 0.26, 0.575, 0.02 ), a: V( 0, - 0.42, - 0.91 ), d: V( 0, - 0.91, 0.42 ), pole: V( sg( i ) * 0.5, 0, - 1 ), reach: 0.995, scap: [ 0, 0 ] } ) ),
				after: () => { SIDES.forEach( ( s, i ) => { const hip = e.h.pose.at( 'upperleg01.' + s ), knee = e.h.pose.at( 'lowerleg01.' + s ), ankle = e.h.pose.at( 'foot.' + s ), d = knee.clone().sub( hip ).normalize(), side = V( d.z, 0, - d.x ).normalize().multiplyScalar( sg( i ) ), n = side.clone().multiplyScalar( inside ? 1 : - 1 ); const at = hip.clone().addScaledVector( d, D.thigh * 0.86 ).addScaledVector( n, - S.r[ i ] - 0.0275 ), h = V( d.x, 0, d.z ).normalize(); m.userData.swing( i, at, n, d, ankle.clone().addScaledVector( h, 0.05 ).setY( ankle.y - D.ankle ), new THREE.Quaternion().setFromAxisAngle( UP, Math.atan2( h.x, h.z ) ) ); } ); m.userData.lift( p ); } };

		},
	};

}

export const GYM = {
	hammercurl: {
		...STANDING.curl, label: 'Hammer curl', phases: { press: 'Curl with the thumbs up', hold: 'Squeeze, wrists straight', lower: 'Lower all the way', pause: 'Arms long' }, muscles: { biceps: 1, forearms: 0.8, frontDelts: 0.2 },
		pose( e, p, { swing = 0 } = {} ) { const f = e.plant( { stance: 0.85, toes: 8 } ); return { hips: V( 0, e.tall( f[ 0 ] ), 0.01 + 0.006 * swing ), q: eul( - 1.1 * swing, 0, 0 ), spine: [ - 1.6 * swing ], neck: [ 2 * swing ], foot: f, hand: () => SIDES.map( ( s, i ) => ( { u: V( sg( i ) * lerp( e.S.w ?? 0.13, 0.13, smooth( p, 0.3, 0.7 ) ), - 1, drift( p, swing ) ), w: V( sg( i ) * 0.06, 0, 1 ), elbow: lerp( 8, 126, p ), palm: V( - sg( i ), 0, 0 ), scap: [ 2.5 * smooth( p, 0.6, 1 ), - 3 ] } ) ), after: both }; },
	},
	shrug: {
		label: 'Dumbbell shrug', group: 'Shoulders', kit: 'Dumbbells', loads: [ 10, 15, 20, 25, 30 ], unit: 'kg each', start: { male: 25, female: 12.5 }, view: { az: 0.5, el: 0.04, dist: 4.4, at: [ 0, 1.05, 0 ] }, barR: 0.016, 
		phases: { press: 'Lift the shoulders to the ears', hold: 'Arms long, neck relaxed', lower: 'Lower slowly', pause: 'Shoulders all the way down' }, muscles: { traps: 1, forearms: 0.6, rhomboids: 0.3 }, form: {}, rig: pair, ready( e ) { clearHips( e, 0.13, [ 0, 1 ] ); },
		pose( e, p ) { const f = e.plant( { stance: 0.95, toes: 8 } ); return { hips: V( 0, e.tall( f[ 0 ] ), 0.01 ), q: eul( 1, 0, 0 ), foot: f, hand: () => SIDES.map( ( s, i ) => hang( i, { u: V( sg( i ) * ( e.S.w ?? 0.13 ), - 1, 0.02 ), scap: [ lerp( - 5, 18, p ), - 2 ] } ) ), after: both }; },
	},
	frontraise: {
		label: 'Dumbbell front raise', group: 'Shoulders', kit: 'Dumbbells', loads: [ 2.5, 5, 7.5, 10, 12.5 ], unit: 'kg each', start: { male: 7.5, female: 5 }, view: { az: 1.0, el: 0.04, dist: 4.4, at: [ 0, 1.05, 0 ] }, barR: 0.016,
		phases: { press: 'Lift straight ahead', hold: 'Level with the shoulders', lower: 'Lower slowly', pause: 'Lightly at the thighs' }, muscles: { frontDelts: 1, sideDelts: 0.4, pecs: 0.35, serratus: 0.45, traps: 0.4 }, form: { height: deg( 'Height', 70, 90, 88 ) }, rig: pair,
		setup( e, f ) { e.S = { ...f }; }, ready: clearThighs, pose( e, p ) { const f = e.plant( { stance: 0.95, toes: 8 } ), a = lerp( ( e.S.a0 ?? 9 ) + 6, e.S.height, p ), t = 0.35 * smooth( p, 0.55, 1 ); return { hips: V( 0, e.tall( f[ 0 ] ), 0.01 ), q: eul( 0, 0, 0 ), foot: f, hand: () => SIDES.map( ( s, i ) => ( { u: ahead( i, a, 0.05 ), w: onward( a ).addScaledVector( X, - sg( i ) * 0.25 ), elbow: 10, palm: V( - sg( i ) * t, - Math.sin( a * rad ), - Math.cos( a * rad ) ), scap: [ 0, 0 ] } ) ), after: both }; },
	},
	goodmorning: {
		label: 'Barbell good morning', group: 'Hinge', kit: '20 kg bar, plates', loads: [ 20, 30, 40, 50, 60, 80 ], unit: 'kg', start: { male: 40, female: 20 }, view: { az: 1.2, el: 0.05, dist: 4.6, at: [ 0, 0.95, 0 ] }, startsTop: true, straight: true,
		phases: { lower: 'Push the hips back', pause: 'Back flat, hamstrings long', press: 'Hips forward', hold: 'Stand tall' }, muscles: { hams: 1, erectors: 0.95, glutes: 0.85, abs: 0.4, adductors: 0.4 }, form: { depth: deg( 'Trunk angle', 35, 75, 60 ) }, rig: barRig,
		setup( e, f ) { const S = e.S, D = e.D; S.lean = f.depth; S.b = V( 0, D.trunk + 0.045, - 0.10 ); S.gx = D.shX * 1.55; },
		ready( e ) { const S = e.S; for ( S.b.z = - 0.21; S.b.z < - 0.05; S.b.z += 0.004 ) { e.solve( { p: 1 } ); if ( e.round( 'back upper neck', e.barAt, X, e.barR ) < 0.002 ) break; } },
		pose( e, p ) { const S = e.S, a = lerp( S.lean, 2, p ), f = e.plant( { stance: 0.9, toes: 8 } ), r = e.lean( { lean: a, knee: lerp( 20, 3, p ), over: V( 0, S.b.y, S.b.z * 0.6 ), z: lerp( midfoot( e ), 0.03, p ), spread: e.D.shX * 0.9 - e.D.hipX } ), q = eul( a, 0, 0 ), b = S.b.clone().applyQuaternion( q ).add( r.hip ), up = DOWN.clone().negate().applyQuaternion( q ), back = V( 0, 0, - 1 ).applyQuaternion( q ); setBar( e, b.y, b.z ); return { hips: r.hip, q, neck: [ - a * 0.15 ], foot: f, breath: 0.4, hand: () => SIDES.map( ( s, i ) => ( { p: V( sg( i ) * S.gx, b.y, b.z ), a: V( sg( i ), 0, 0 ), d: up.clone().addScaledVector( back, 0.3 ), pole: up.clone().multiplyScalar( - 1 ).addScaledVector( X, sg( i ) * 0.9 ), scap: [ 2, - 14 ], reach: 0.999 } ) ) }; },
	},
	reversefly: {
		label: 'Incline reverse fly', group: 'Pull', kit: 'Adjustable bench, dumbbells', loads: [ 2.5, 5, 7.5, 10 ], unit: 'kg each', start: { male: 7.5, female: 2.5 }, view: { az: 2.45, el: 0.16, dist: 4.2, at: [ 0, 0.85, 0.1 ] }, barR: 0.016,
		phases: { press: 'Open the arms wide', hold: 'Shoulder blades together', lower: 'Lower slowly', pause: 'Arms hang' }, muscles: { rearDelts: 1, rhomboids: 0.85, traps: 0.75, sideDelts: 0.35 }, form: {},
		async rig( h, load ) { const d = [ await K.dumbbell( load ), await K.dumbbell( load ) ], b = await K.adjustable( 45, 0 ), g = K.group( b, ...d ); b.rotation.y = Math.PI; g.userData = { d, bench: b }; return g; },
		setup( e ) { const S = e.S, D = e.D, k = K.hit( e.m.userData.bench, V( 0, 2, 0.05 ), DOWN, /back-pad/ ); S.o = k.p; S.lean = 45; S.up = D.trunk * 0.62; S.g = D.chest * 0.9; },
		ready( e ) { const S = e.S, pad = e.solid( /back-pad.*vinyl/ ); S.g = e.root( ( x ) => { S.g = x; e.solve( { p: 0.5 } ); return e.gap( 'chest belly', pad ) + 0.010; }, 0.02, 0.34 ); },
		pose( e, p ) { const S = e.S, D = e.D, q = eul( S.lean, 0, 0 ), t = V( 0, 1, 0 ).applyQuaternion( q ), n = V( 0, 0, - 1 ).applyQuaternion( q ), hips = S.o.clone().addScaledVector( n, S.g ).addScaledVector( t, - S.up ), a = lerp( 14, 88, p ), wide = 0.34, kz = hips.z + Math.sqrt( Math.max( 0.01, D.thigh ** 2 - ( wide - D.hipX ) ** 2 - Math.max( 0, hips.y - D.ankle - D.shank ) ** 2 ) ) * 0.78; return { hips, q, neck: [ - 12 ], foot: SIDES.map( ( s, i ) => ( { p: V( sg( i ) * wide, 0, kz - 0.10 ), out: 14, pole: V( sg( i ) * 0.55, 0.5, 1 ) } ) ),
			hand: () => SIDES.map( ( s, i ) => ( { world: true, u: V( sg( i ) * Math.sin( a * rad ), - Math.cos( a * rad ), 0.10 * p ), w: V( sg( i ) * Math.cos( a * rad ), Math.sin( a * rad ), 0 ).multiplyScalar( - 0.35 ).add( V( 0, - 0.5 * p, 1 ) ), elbow: 16, palm: V( - sg( i ) * Math.cos( a * rad ), - Math.sin( a * rad ), 0 ), palmWorld: true, scap: [ 0, lerp( 7, - 12, p ) ] } ) ), after: both }; },
	},
	facepull: {
		label: 'Cable face pull', group: 'Pull', kit: 'Cable column, rope', loads: none, view: { az: 0.95, el: 0.08, dist: 4.4, at: [ 0, 1.15, 0.2 ] }, barR: 0.0135, phases: { press: 'Pull the rope to the face', hold: 'Elbows high, thumbs back', lower: 'Reach forward slowly', pause: 'Arms long' }, muscles: { rearDelts: 1, traps: 0.8, rhomboids: 0.8, rotatorCuff: 0.75, biceps: 0.35, abs: 0.25 }, form: {},
		rig: column( { hole: 1, pos: V( 0, 0, 1.62 ), turn: Math.PI, tool: K.cord } ),
		setup( e ) { const S = e.S, D = e.D; Object.assign( S, stand( e, { stance: 1.05, knee: 14, lean: - 3 } ) ); S.eye = S.hips.y + D.trunk + 0.17 * D.H; e.m.userData.hole = level( e, S.eye + 0.04 ); S.src = source( e.m.userData.k, null, e.m.userData.hole ); S.up = e.probe( 84, 84, { scap: [ 0, 6 ] } ); },
		pose( e, p ) { const S = e.S, D = e.D, lean = - 3, sh = e.on( S.hips, lean, S.up.S ), far = V( 0.075, S.eye - 0.13, sh.z + D.arm * 1.02 ), near = V( D.shX + 0.03, S.eye + 0.05, sh.z + 0.05 ), t = smooth( p, 0, 1 ) * 0.5 + p * 0.5, L = 0.30;
			const P = SIDES.map( ( s, i ) => { const v = far.clone().lerp( near, t ); v.x *= sg( i ); return v; } ), thumb = SIDES.map( ( s, i ) => V( - sg( i ) * lerp( 0.05, 0.15, p ), lerp( 1, 0.32, t ), lerp( - 0.12, - 0.9, t ) ).normalize() );
			return { hips: S.hips, q: eul( lean, 0, 0 ), neck: [ 2 ], foot: S.f, hand: () => SIDES.map( ( s, i ) => ( { p: P[ i ], a: thumb[ i ].clone().negate(), d: V( - sg( i ) * 0.30 * p, lerp( 0.10, 1, t ), lerp( 1, 0.1, t ) ), pole: V( sg( i ), lerp( - 0.35, - 0.1, t ), lerp( - 0.1, 0, t ) ), scap: [ 0, lerp( 7, - 12, p ) ], reach: 0.999 } ) ),
				after: () => { const h = e.m.userData.h, W = SIDES.map( ( s, i ) => ( { p: e.held[ i ].p.clone(), a: thumb[ i ] } ) ), back = W.map( ( w ) => w.p.clone().addScaledVector( w.a, - 0.07 ) ), mid = back[ 0 ].clone().add( back[ 1 ] ).multiplyScalar( 0.5 ), half = back[ 0 ].distanceTo( back[ 1 ] ) / 2, dir = S.src.clone().sub( mid ).normalize(), ring = mid.addScaledVector( dir, Math.sqrt( Math.max( 0.004, L * L - half * half ) ) ); h.position.set( 0, 0, 0 ); h.quaternion.identity(); h.userData.draw( ring, W ); S.miss = reel( e.m.userData.k, null, ring.clone().addScaledVector( dir, 0.02 ), e.m.userData.hole ); } }; },
	},
	dip: {
		label: 'Parallel-bar dip', group: 'Bodyweight', kit: 'Dip bars', loads: none, view: { az: 1.05, el: 0.06, dist: 4.8, at: [ 0, 1.15, 0 ] }, barR: 0.019, startsTop: true, stick: 0.35, phases: { lower: 'Elbows bend back', pause: 'Upper arms level', press: 'Push the bars down', hold: 'Arms straight, shoulders away from the ears' }, muscles: { triceps: 1, pecs: 0.9, frontDelts: 0.75, lats: 0.35, abs: 0.3 }, form: { depth: deg( 'Elbow bend at the bottom', 70, 95, 88 ) },
		rig: async () => { const b = dipRig(), g = K.group( b ); g.userData.k = b; return g; },
		setup( e, f ) { const S = e.S, D = e.D; S.f = f.depth; S.hx = 0.28; S.y = 1.32 - 0.019; const R = D.fore + D.hand * 0.55; S.top = Math.sqrt( ( ( D.upper + R ) * 0.988 ) ** 2 - ( S.hx - D.shX ) ** 2 ); S.R = R; S.low = Math.sqrt( D.upper ** 2 + R ** 2 - 2 * D.upper * R * Math.cos( ( 180 - S.f ) * rad ) ); S.O = e.probe( 6, 90, { scap: [ - 5, 0 ] } ); },
		ready( e ) { const S = e.S; S.low = e.root( ( x ) => { S.low = x; e.solve( { p: 0 } ); return S.f - e.angles().L.elbow; }, 0.25, 0.60 ); S.top = e.long( ( x ) => { S.top = x; }, S.top - 0.01, S.top + 0.09 ); },
		pose( e, p ) { const S = e.S, D = e.D, a = lerp( 26, 6, p ), fw = lerp( 0.13, 0.015, p ), L = lerp( S.low, S.top, p ), q = eul( a, 0, 0 ), sh = V( 0, S.y + 0.03 + Math.sqrt( Math.max( 0.01, L * L - fw * fw ) ) - 0.03, fw ), hips = sh.clone().sub( S.O.S.clone().setX( 0 ).applyQuaternion( q ) ); void D; return { hips, q, neck: [ - a * 0.3 ], foot: SIDES.map( ( s, i ) => ( { dir: e.thighDir( i, lerp( 20, 8, p ), - 1 ), knee: lerp( 86, 80, p ), ankle: - 25 } ) ), hand: () => SIDES.map( ( s, i ) => ( { p: V( sg( i ) * S.hx, S.y, 0 ), a: V( 0, 0, - 1 ), d: V( - sg( i ) * 0.05, - 1, lerp( 0.25, 0.12, p ) ), pole: V( sg( i ) * 0.22, 0.15, - 1 ), scap: [ lerp( 3, - 7, p ), 2 ], reach: 0.999 } ) ) }; },
	},
	hangraise: {
		...FLOOR.pullup, label: 'Hanging leg raise', kit: 'High bar', rig: async () => { const b = K.highBar(), g = K.group( b ); g.userData.k = b; return g; }, group: 'Core', view: { az: 1.05, el: 0.02 }, stick: 0.5, phases: { press: 'Curl the pelvis, lift the legs', hold: 'Thighs level or higher', lower: 'Lower without swinging', pause: 'Legs hang' }, muscles: { abs: 1, hipFlexors: 0.95, obliques: 0.8, forearms: 0.6, lats: 0.35 }, form: { knee: deg( 'Knee bend at the top', 0, 100, 90, 95 ) },
		setup( e, f ) { const S = e.S, u = S.up = e.probe( 172, 25, { scap: [ 6, 0 ] } ); S.b = V( 0, 2.62, 0 ); S.gx = e.D.shX * 1.2; S.low = S.b.y - Math.sqrt( u.L ** 2 - ( S.gx - u.S.x ) ** 2 ) - u.S.y; S.k = f.knee; },
		pose( e, p ) { const S = e.S, t = lerp( 6, e.S.k < 40 ? 88 : 98, p ), c = lerp( 0, 24, smooth( p, 0.2, 1 ) ), a = lerp( 1, - 4, p ), q = eul( a - c * 0.55, 0, 0 ), sh = V( 0, S.low + e.D.trunk, S.b.z - 0.012 * p ), make = () => sh.clone().sub( S.sv ?? V( 0, e.D.trunk, 0 ) ); const T = { hips: make(), q, spine: [ c ], neck: [ lerp( - 2, 12, p ) ], foot: SIDES.map( ( s, i ) => ( { dir: e.thighDir( i, t - c * 0.35, 1 ), knee: lerp( 6, S.k, smooth( p, 0, 0.9 ) ), ankle: - 18 } ) ), hand: () => SIDES.map( ( s, i ) => ( { p: V( sg( i ) * S.gx, S.b.y, S.b.z ), a: V( sg( i ), 0, 0 ), d: UP, pole: V( sg( i ) * 0.8, 0.1, 0.5 ), scap: [ 4, 0 ], reach: 0.999 } ) ) }; for ( let n = 0; n < 2; n ++ ) { e.settle( T ); const at = e.h.pose.at( 'upperarm01.L' ).add( e.h.pose.at( 'upperarm01.R' ) ).multiplyScalar( 0.5 ), want = V( 0, S.b.y - Math.sqrt( S.up.L ** 2 - ( S.gx - S.up.S.x ) ** 2 ), S.b.z - 0.02 ); T.hips.add( want.sub( at ).setX( 0 ) ); } return T; },
	},
	pullover: {
		label: 'Dumbbell pullover', group: 'Pull', kit: 'Flat bench, dumbbells', loads: [ 2.5, 5, 7.5, 10, 12.5 ], unit: 'kg each', start: { male: 10, female: 5 }, view: { az: 1.25, el: 0.14 }, barR: 0.016, phases: { press: 'Pull back over the chest', hold: 'Arms upright', lower: 'Reach overhead', pause: 'Long, ribs down' }, muscles: { lats: 0.9, pecs: 1, triceps: 0.5, serratus: 0.4, frontDelts: 0.4, abs: 0.3 }, form: { reach: deg( 'Arms overhead', 130, 165, 152 ) }, rig: FLOOR.fly.rig,
		setup( e, f ) { FLOOR.fly.setup.call( this, e, {} ); e.S.reach = f.reach; }, ready: FLOOR.fly.ready,
		pose( e, p ) { const S = e.S, a = lerp( S.reach, 88, p ); return { hips: S.T.hips, q: S.T.q, spine: [ - 3 ], neck: [ S.neck ?? 5 ], foot: S.feet, hand: () => SIDES.map( ( s, i ) => ( { u: ahead( i, a, 0.02 ), w: onward( a ), elbow: 10, palm: V( - sg( i ), 0, 0 ), scap: [ lerp( 6, - 3, p ), 0 ] } ) ), after: both }; },
	},
	cablefly: {
		label: 'Standing cable fly', group: 'Push', kit: 'Two cable columns', loads: none, view: { az: 0.45, el: 0.06, dist: 5.2, at: [ 0, 1.15, 0 ] }, barR: 0.0155, phases: { press: 'Sweep the hands together', hold: 'Squeeze below the chest', lower: 'Open slowly', pause: 'Hands level with the body, elbows soft' }, muscles: { pecs: 1, frontDelts: 0.6, serratus: 0.4, abs: 0.35, biceps: 0.25 }, form: {},
		rig: async () => { const c = await Promise.all( [ 1, - 1 ].map( ( s ) => column( { hole: 1, pos: V( s * 1.62, 0, - 0.06 ), turn: - s * Math.PI / 2 } )() ) ), g = K.group( ...c ); g.userData = { ks: c.map( ( x ) => x.userData.k ), hs: c.map( ( x ) => x.userData.h ), k: c[ 0 ].userData.k, hole: 1 }; g.updateMatrixWorld( true ); return g; },
		setup( e ) { const S = e.S; S.f = e.plant( { stance: 0.8, toes: 6 } ); S.f[ 0 ].p.z = 0.20; S.f[ 1 ].p.z = - 0.24; S.f[ 1 ].pitch = 24; e.m.userData.k = e.m.userData.ks[ 0 ]; e.m.userData.hole = level( e, e.D.stand + e.D.trunk + 0.30 ); S.src = e.m.userData.ks.map( ( k ) => source( k, null, e.m.userData.hole ) ); }, ready( e ) { const S = e.S; S.pl = e.root( ( x ) => { S.pl = x; e.solve( { p: 1 } ); return 0.075 - e.held[ 0 ].p.x; }, 50, 100 ); },
		pose( e, p ) { const S = e.S, D = e.D, el = lerp( 78, 48, p ), pl = lerp( 6, S.pl ?? 80, p ), y = D.ankle + Math.sqrt( ( D.leg * 0.985 ) ** 2 - 0.24 ** 2 ) - 0.005; return { hips: V( 0, y, 0.0 ), q: eul( 4, 0, 0 ), neck: [ - 2 ], foot: S.f, hand: () => SIDES.map( ( s, i ) => ( { u: e.arm( i, el, pl ), w: V( - sg( i ) * 1, lerp( - 0.1, - 0.25, p ), lerp( 1, 0.2, p ) ), elbow: lerp( 24, 20, p ), palm: V( - sg( i ) * lerp( 0.25, 1, p ), lerp( - 0.15, 0, p ), lerp( 1, 0.25, p ) ), scap: [ - 4, lerp( - 9, 7, p ) ] } ) ), after: () => { S.missed = SIDES.map( ( s, i ) => { e.m.userData.k = e.m.userData.ks[ i ]; rope( e, i, e.m.userData.hs[ i ], S.src[ i ] ); return S.miss; } ); S.miss = Math.max( ...S.missed ); } }; },
	},
	hipabd: { ...hipSeat( false ), label: 'Hip abduction machine', kit: 'Seated hip machine, outer pads', view: { az: 1.15, el: 0.24, dist: 4.2, at: [ 0, 0.8, 0 ] }, phases: { press: 'Press the knees apart', hold: 'Pause, back on the pad', lower: 'Close slowly', pause: 'Knees together' }, muscles: { gluteMed: 1, glutes: 0.7 } },
	hipadd: { ...hipSeat( true ), label: 'Hip adduction machine', kit: 'Seated hip machine, inner pads', view: { az: 0.5, el: 0.16, dist: 4.2, at: [ 0, 0.8, 0 ] }, phases: { press: 'Squeeze the knees together', hold: 'Pause, back on the pad', lower: 'Open slowly', pause: 'Knees wide, comfortable' }, muscles: { adductors: 1 }, },
	seatedcalf: {
		label: 'Seated calf raise', group: 'Legs', kit: 'Seated calf machine', loads: none, view: { az: 1.15, el: 0.06, dist: 4.0, at: [ 0, 0.75, 0.2 ] }, barR: 0.0155, phases: { press: 'Lift the heels high', hold: 'Squeeze', lower: 'Lower the heels slowly', pause: 'Heels below the bar' }, muscles: { soleus: 1, calves: 0.4 }, form: { drop: deg( 'Heel drop', 8, 20, 15 ), rise: deg( 'Heel rise', 20, 35, 28 ) },
		rig: async () => { const m = calfRig(), g = K.group( m ); g.userData.k = m; return g; },
		setup( e, f ) { const S = e.S, D = e.D, P = e.h.pose, u = e.m.userData.k.userData; S.f = f; S.b = P.r( 'toe1-1.L' ).clone().sub( P.r( 'foot.L' ) ); S.y = 0.5 + D.butt * 0.72; S.r = 0.09; S.bar = V( 0, S.y - D.shank * 0.98 - D.ankle * 0.5, D.thigh * 0.98 + 0.08 ); S.up = 0.012; u.foot.position.set( 0, S.bar.y - 0.025, S.bar.z ); },
		ready( e ) { const S = e.S, u = e.m.userData.k.userData; S.y = e.root( ( y ) => { S.y = y; e.solve( { p: 0.5 } ); return e.gap( 'seat thigh', e.solid( /seat pad/ ) ) + 0.012; }, 0.5, 0.72 ); S.up = e.root( ( x ) => { S.up = x; return Math.min( ...[ 0, 0.5, 1 ].map( ( p ) => { e.solve( { p } ); return e.gap( 'foot', e.solid( /foot bar/ ) ); } ) ) + 0.003; }, - 0.03, 0.05 ); S.r = e.root( ( r ) => { S.r = r; e.solve( { p: 0.5 } ); return e.gap( 'thigh', e.solid( /thigh pad/ ) ) + 0.008; }, 0.0, 0.14 ); void u; },
		pose( e, p ) { const S = e.S, D = e.D, u = e.m.userData.k.userData, a = lerp( - S.f.drop, S.f.rise, p ), hips = V( 0, S.y, - 0.02 ); return { hips, q: eul( 6, 0, 0 ), neck: [ - 2 ], foot: SIDES.map( ( s, i ) => { const q = e.footQ( s, 4 ).multiply( eul( a, 0, 0 ) ), b = S.b.clone(); b.x *= sg( i ); return { at: V( sg( i ) * D.hipX * 1.25, S.bar.y + S.b.y * 0 + 0.028 + S.up, S.bar.z ).sub( b.applyQuaternion( q ) ), q, toes: a, free: true, pole: V( sg( i ) * 0.05, 1, 0.6 ) }; } ),
			hand: () => { const hip = e.h.pose.at( 'upperleg01.L' ), knee = e.h.pose.at( 'lowerleg01.L' ), d = knee.clone().sub( hip ).setX( 0 ).normalize(), n = V( 0, d.z, - d.y ), at = hip.clone().setX( 0 ).addScaledVector( d, D.thigh * 0.80 ).addScaledVector( n, S.r + u.pad ); S.piv ??= V( 0, 0, 0 ); u.arm.position.copy( at ); if ( ! S.set ) { S.set = true; S.mast = at.clone().add( V( 0, 0.075, 0.44 ) ); } u.arm.rotation.x = - Math.asin( clamp( ( S.mast.y - at.y - 0.075 ) / 0.44, - 0.6, 0.6 ) ); u.mast.position.set( 0, S.mast.y / 2, S.mast.z + 0.01 ); u.mast.scale.y = ( S.mast.y ) / 0.63; u.arm.updateMatrixWorld( true ); u.mast.updateMatrixWorld( true ); return SIDES.map( ( s, i ) => ( { p: V( sg( i ) * 0.155, 0.10, 0.10 ).applyMatrix4( u.arm.matrixWorld ), a: V( sg( i ), 0, 0 ), d: V( 0, - 0.45, 1 ), pole: V( sg( i ) * 0.35, - 0.8, - 0.5 ), scap: [ 0, 3 ], reach: 0.995 } ) ); } }; },
	},
	copenhagen: {
		...FLOOR.sideplank, still: undefined, time: { up: 3, hold: 0.5, down: 3, pause: 0.8 }, label: 'Copenhagen side plank', kit: 'Low bench, mat', view: { az: 0.3, el: 0.12, dist: 4.4, at: [ - 0.1, 0.4, 0 ] }, phases: { press: 'Press the top leg into the bench, lift', hold: 'One line, breathe', lower: 'Lower with control', pause: 'Rest' }, muscles: { adductors: 1, obliques: 0.8, abs: 0.5, gluteMed: 0.35 },
		rig: async () => { const g = await matRig(), b = K.lowBench( { h: 0.38, l: 0.86, w: 0.26 } ); g.children[ 0 ].rotation.y = Math.PI / 2; g.add( b ); g.userData.b = b; return g; },
		setup( e ) { const S = e.S, D = e.D; Object.assign( S, { ey: 0.018 + 0.042 * D.H, h: 0.38, rt: [ 0.06, 0.05, 0.045 ], lo: 0.105, under: 0.055, low: D.hipSide + 0.006, el: 90 } ); S.bx = - ( D.leg * 0.99 ); e.m.userData.b.position.x = S.bx; },
		ready( e ) { const S = e.S, k = { o: V( 0, 0.018, 0 ), side: 'L' }, top = e.solid( /bench pad/ ); for ( let n = 0; n < 2; n ++ ) { S.ey = e.press( ( x ) => { S.ey = x; }, 0.02, 0.10, 'fore upper', { ...k, p: 1, sink: 0.006 } ); S.el = e.root( ( x ) => { S.el = x; e.solve( { p: 1 } ); return e.low( 'palm', FLAT, k.o, 'L' ) + 0.004; }, 82, 100 ); for ( const j of [ 0, 1, 2 ] ) S.rt[ j ] = e.root( ( x ) => { S.rt[ j ] = x; e.solve( { p: j / 2 } ); return e.gap( 'foot shin', top, 'R' ) + 0.004; }, 0.0, 0.16 ); S.low = e.press( ( x ) => { S.low = x; }, 0.08, 0.30, 'seat thigh', { ...k, p: 0, sink: 0.012, side: 'L' } ); S.lo = e.press( ( x ) => { S.lo = x; }, 0.04, 0.16, 'foot', { ...k, p: 0 } ); S.under = e.root( ( x ) => { S.under = - x; e.solve( { p: 1 } ); return e.gap( 'foot shin', top, 'L' ) - 0.002; }, - 0.14, - 0.02 ) * - 1; }
			S.ab = [ 0, 1, 2 ].map( ( j ) => e.root( ( x ) => { S.ab = [ x, x, x ]; e.solve( { p: j / 2 } ); return e.over( [ 'palmR', 'f2R', 'f3R', 'f4R' ], [ 'thighR', 'seatR' ] ) + 0.003; }, - 0.2, 0.6 ) ); },
		pose( e, p ) { // lying on the left side, the inside of the upper foot on the bench, the lower leg rises to meet it from below

			const D = e.D, S = e.S, m = 0.018, sy = S.ey + D.upper * 0.99, up = smooth( p, 0, 0.9 ), ft = S.h + through( S.rt, p ), fb = lerp( S.lo, S.h - 0.07 - S.under, up ), mid = ft - D.hipX, th = Math.asin( ( sy + D.shX * 0.93 - mid ) / ( D.leg + D.trunk ) ) / rad, hy = lerp( S.low, mid + Math.sin( th * rad ) * D.leg, up ), z = V( 0, 0, 1 );
			let T; const make = ( bend ) => { const q = new THREE.Quaternion().setFromAxisAngle( z, - ( 90 - th - bend * 0.35 ) * rad ), hips = V( 0, hy, 0 ); return { hips, q, spine: [ 0, bend * 0.65 ], neck: [ 0, 0, - bend * 0.5 ], foot: SIDES.map( ( s, i ) => { const fy = i ? ft : fb, o = V( 0, hy, 0 ).add( V( ( i ? - 1 : 1 ) * D.hipX, 0, 0 ).applyQuaternion( q ) ); return { dir: V( - Math.sqrt( ( D.leg * 0.999 ) ** 2 - ( o.y - fy ) ** 2 ), fy - o.y, 0 ).applyQuaternion( q.clone().invert() ), knee: 3, ankle: 2 }; } ), hand: () => [ { world: true, u: V( 0, - 1, 0 ), w: V( 0, ( m + D.palm - S.ey ) / D.fore, 1 ), d: V( 0, 0, 1 ), elbow: S.el, fl: 1, palm: V( 0, - 1, 0 ), rest: true, scap: [ 6, 0 ] }, { u: V( - ( S.ab ? through( S.ab, p ) : 0.1 ), - 1, 0.02 ), w: V( 0, 0, 1 ), elbow: 8, palm: V( 1, 0, 0 ), rest: true, fl: 0.6 } ] }; };
			let a = - 30, b = 55; for ( let n = 0; n < 13; n ++ ) { const c = S.bend = ( a + b ) / 2; T = make( c ); e.settle( T ); if ( e.h.pose.at( 'upperarm01.L' ).y < sy ) a = c; else b = c; } return T;

		},
	},
	suitcase: {
		...FUNCTIONAL.farmer, label: 'Suitcase hold and march', kit: 'Dumbbell', loads: [ 5, 10, 15, 20, 25, 30 ], unit: 'kg', start: { male: 20, female: 10 }, phases: { press: 'Short steps, stay tall', hold: 'Do not lean to the weight', lower: 'Set the foot down quietly', pause: 'Switch' }, muscles: { obliques: 1, quadratus: 0.9, forearms: 0.8, gluteMed: 0.75, abs: 0.6, traps: 0.55, erectors: 0.5 },
		rig: async ( h, load ) => { const d = await K.dumbbell( load ), g = K.group( d ); g.userData.d = [ d ]; return g; }, ready( e ) { clearHips( e, 0.17, [ 0, 0.15, 0.25, 0.65, 0.75, 0.85 ] ); e.S.w += 0.012; },
		pose( e, p ) { const T = FUNCTIONAL.farmer.pose.call( this, e, p ), h = T.hand; return { ...T, hand: () => { const v = h(); v[ 1 ] = hang( 1, { world: true, u: V( - 0.13, - 1, 0.02 ), rest: true, fl: 0.6 } ); return v; }, after: () => e.carry( e.m.userData.d[ 0 ], 0 ) }; },
	},
};
void width; void supine; void lieDown; void benchFeet;
