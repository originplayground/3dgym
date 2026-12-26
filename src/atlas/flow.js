// More yoga and Pilates: four standing poses, two on the seat bones and hands, one on a knee and a hand. Technique follows the American Council on Exercise and the Human Kinetics excerpts named in src/coach/pages.js.
import * as THREE from 'three';
import { V, eul, lerp, clamp, smooth, rad, SIDES } from './move.js';
import { midfoot, deg } from './standing.js';
import { matRig, wideMat, through } from './floor.js';
import { MINDBODY } from './mindbody.js';
import { spot, lay, layOn } from './flexibility.js';

const sg = ( i ) => i ? - 1 : 1, none = [], MAT = 0.018, O = V( 0, MAT, 0 ), UP = V( 0, 1, 0 ), Z = V( 0, 0, 1 ), Q = () => new THREE.Quaternion(), group = 'Mind-body';
/** A direction in the room, seen from the pelvis. */
const seen = ( q, v ) => v.clone().normalize().applyQuaternion( q.clone().invert() );
/** Arms from the sides to overhead, palms facing each other. */
const overhead = ( e, t, top = 170 ) => SIDES.map( ( s, i ) => ( { u: e.arm( i, lerp( 8, top, t ), lerp( 40, 74, t ) ), elbow: 4, palm: V( - sg( i ), 0, 0 ), rest: true, fl: 0.7 } ) );

/** A long stance, front shin upright at the end. The back leg stays long: the hips swing about the back ankle. heel: how far the back heel is off the floor, in degrees of foot pitch. */
function stance( e, { bend, x, out = 0, heel = 0, long: l = 0.997 } ) {

	const S = e.S, D = e.D, k = bend * rad, R = D.leg * l, h = MAT + D.ankle + D.shank + D.thigh * Math.cos( k ); S.front = V( x, MAT, 0.42 * D.H ); S.z1 = S.front.z - D.thigh * Math.sin( k );
	const back = { p: V( - x, MAT, 0 ), out, pitch: heel || undefined, pole: V( 0, - 0.1, 1 ) }, A = e.ankleAt( back, 1 )[ 0 ], dx = D.hipX + A.x; S.back = back; S.off = A.clone(); back.p.z = S.z1 - A.z - Math.sqrt( R * R - ( h - A.y ) ** 2 - dx * dx ); S.zb = back.p.z + A.z;
	S.y = ( z ) => A.y + Math.sqrt( R * R - ( z - S.zb ) ** 2 - dx * dx ); const f = V( x, MAT + D.ankle, S.front.z ), long = ( z ) => Math.hypot( f.x - D.hipX, S.y( z ) - f.y, f.z - z ) - D.leg * 0.992; let lo = S.zb, hi = S.z1; for ( let n = 0; n < 24; n ++ ) { const c = ( lo + hi ) / 2; if ( long( c ) > 0 ) lo = c; else hi = c; } S.z0 = hi;

}

/** The hands on the mat behind, the heels in front, legs straight: the hips rise on an arc about the heels and the shoulders go where trunk and arms allow. */
function lever( e, p ) {

	const S = e.S, D = e.D, L = D.leg * 0.9985, o = S.o[ 0 ].clone().lerp( S.o[ 1 ], p ), T = Math.hypot( o.y, o.z ), tip = Math.atan2( o.z, o.y ), ya = lerp( S.ya[ 0 ], S.ya[ 1 ], p ), W = MAT + D.palm, R = Math.sqrt( ( D.arm * lerp( 0.98, S.k ?? 0.98, p ) ) ** 2 - ( S.gx - o.x ) ** 2 );
	if ( S.fix !== S.ya[ 1 ] + S.k ) { // the top: one straight line from shoulder to heel; the hands go under the shoulders there

		let lo = 0, hi = 60; for ( let n = 0; n < 30; n ++ ) { const t = ( lo + hi ) / 2, a = - ( 90 - t ) * rad; if ( S.ya[ 1 ] + L * Math.sin( t * rad ) + T * Math.cos( a + tip ) < W + Math.sqrt( R * R - S.dz ** 2 ) ) lo = t; else hi = t; } S.t1 = hi; S.hz = S.za - L * Math.cos( hi * rad ) + T * Math.sin( - ( 90 - hi ) * rad + tip ) + S.dz; S.fix = S.ya[ 1 ] + S.k;

	}
	const t0 = Math.asin( clamp( ( S.y0 - S.ya[ 0 ] ) / L, - 0.2, 0.4 ) ) / rad, t = lerp( t0, S.t1, p ), H = V( 0, ya + L * Math.sin( t * rad ), S.za - L * Math.cos( t * rad ) ), d = V( 0, W - H.y, S.hz - H.z ), c = d.length(); d.divideScalar( c ); const k = ( T * T + c * c - R * R ) / ( 2 * c ), n = V( 0, - d.z, d.y ), h = Math.sqrt( Math.max( 0, T * T - k * k ) ), s = d.multiplyScalar( k ).addScaledVector( n, h ), a = Math.atan2( s.z, s.y ) - tip; return { H, a: a / rad, flex: 90 - t + a / rad };

}

export const FLOW = {
	warrior1: {
		label: 'Warrior I', group, kit: 'Mat', loads: none, view: { az: 1.05, el: 0.06 }, grip: false, still: 'hold', phases: { press: 'Lunge into the front leg, arms up', hold: 'Hips square, back heel down', lower: 'Straighten the front leg', pause: 'Reset, change sides' }, muscles: { quads: 1, glutes: 0.6, hams: 0.45, gluteMed: 0.5, calves: 0.5, delts: 0.6, traps: 0.4, abs: 0.4 }, form: { bend: deg( 'Front knee bend', 30, 54, 50 ) }, rig: matRig,
		setup( e, f ) { stance( e, { bend: f.bend, x: 0.035, out: 47 } ); },
		pose( e, p ) { const S = e.S, z = lerp( S.z0, S.z1, p ), t = smooth( p, 0, 0.9 ); return { hips: V( 0, S.y( z ), z ), q: eul( lerp( 7, 13, t ), 0, 0 ), spine: [ - lerp( 7, 14, t ) ], neck: [ - 2 * t ], foot: [ { p: S.front, out: 0, pole: V( 0.02, 0.6, 1.2 ) }, S.back ], hand: () => overhead( e, t ) }; },
	},
	crescent: {
		label: 'Crescent lunge', group, kit: 'Mat', loads: none, view: { az: 1.05, el: 0.06 }, grip: false, still: 'hold', phases: { press: 'Sink into the front leg, arms up', hold: 'Push back through the heel', lower: 'Straighten the front leg', pause: 'Reset, change sides' }, muscles: { quads: 1, hipFlexors: 0.6, glutes: 0.65, hams: 0.45, gluteMed: 0.5, calves: 0.6, delts: 0.6, abs: 0.4 }, form: { bend: deg( 'Front knee bend', 30, 52, 46 ) }, rig: matRig,
		setup( e, f ) { stance( e, { bend: f.bend, x: e.D.hipX * 1.05, out: 2, heel: 46, long: 0.988 } ); },
		pose( e, p ) { const S = e.S, z = lerp( S.z0, S.z1, p ), t = smooth( p, 0, 0.9 ); return { hips: V( 0, S.y( z ), z ), q: eul( lerp( 15, 20, t ), 0, 0 ), spine: [ - lerp( 15, 19, t ) ], neck: [ - 2 * t ], foot: [ { p: S.front, out: 2, pole: V( 0.02, 0.6, 1.2 ) }, S.back ], hand: () => overhead( e, t ) }; },
	},
	warrior3: {
		label: 'Warrior III', group, kit: 'Mat', loads: none, view: { az: 1.15, el: 0.05 }, grip: false, still: 'balance', phases: { press: 'Tip forward, the back leg lifts', hold: 'One long line, fingers to heel', lower: 'Come up with control', pause: 'Tall, then switch' }, muscles: { hams: 1, glutes: 0.9, gluteMed: 0.85, calves: 0.8, erectors: 0.65, abs: 0.5, delts: 0.5, quads: 0.4 }, form: { depth: deg( 'Trunk angle', 45, 86, 80 ) }, rig: matRig,
		setup( e, f ) { e.S.a = f.depth; },
		pose( e, p ) { // the back foot leaves the mat, then leg and trunk tip as one piece about the standing hip

			const D = e.D, S = e.S, a = lerp( 0, S.a, p ), t = p, r = e.lean( { lean: a, knee: lerp( 3, 9, smooth( t, 0, 0.7 ) ), z: midfoot( e ) * 0.9, over: V( 0, D.trunk * 0.52, 0 ) } ), hips = r.hip.clone().add( V( lerp( 0, D.hipX * 0.75, smooth( t, 0, 0.6 ) ), MAT, 0 ) ), q = eul( a, 0, 0 ), end = V( - D.hipX, 0, 0 ).addScaledVector( e.thighDir( 1, - 5 * t, 1 ), D.leg * lerp( 0.975, 0.9995, smooth( t, 0, 0.5 ) ) ).applyQuaternion( q ).add( hips );
			const lifted = p < 0.001 ? { p: V( - D.hipX, MAT, 0 ), out: 4 } : { at: V( - D.hipX, MAT + D.ankle, 0 ).lerp( end, smooth( t, 0, 0.3 ) ).add( V( 0, 0.02 * Math.sin( Math.PI * smooth( t, 0, 0.4 ) ), 0 ) ), q: e.footQ( 'R', lerp( 4, 0, t ) ).clone().multiply( eul( lerp( 0, S.a + 24, t ), 0, 0 ) ), pole: V( - 0.02, 0.3 - t, 1 ), free: true };
			return { hips, q, neck: [ - a * 0.08 ], foot: [ { p: V( D.hipX, MAT, 0 ), out: 4 }, lifted ], hand: () => SIDES.map( ( s, i ) => ( { u: e.arm( i, 168, 74 ), elbow: 4, palm: V( - sg( i ), 0, 0 ), rest: true, fl: 0.7 } ) ) };

		},
	},
	triangle: {
		label: 'Triangle pose', group, kit: 'Mat', loads: none, view: { az: 0.25, el: 0.06 }, grip: false, still: 'hold', phases: { press: 'Reach out, tip from the front hip', hold: 'Hand on the shin, chest open', lower: 'Press the feet down, come up', pause: 'Turn the feet, change sides' }, muscles: { quads: 0.8, obliques: 1, hipFlexors: 0.4, glutes: 0.5, delts: 0.5, gluteMed: 0.5, abs: 0.4 }, stretch: { hams: [ 1, 'L' ], adductors: [ 0.8, 'L' ] }, form: { tip: deg( 'Pelvis tilt', 44, 54, 48 ) }, rig: MINDBODY.warrior2.rig,
		setup( e, f ) { MINDBODY.warrior2.setup( e, { bend: 58 } ); const S = e.S; S.tip = f.tip; S.r = [ 0.05, 0.05 ]; S.at = 0.6; },
		ready( e ) { const S = e.S; for ( let n = 0; n < 2; n ++ ) { S.at = e.root( ( x ) => { S.at = x; e.solve( { p: 1 } ); return e.reading( () => e.angles().L.elbow / 1000 ) - 0.007 - x * 0.0005; }, 0.15, 0.96 ); layOn( e, 0, [ 'shinL' ] ); } },
		pose( e, p ) { // both legs stay long: the hips sit where the two feet allow it

			const S = e.S, D = e.D, yaw = lerp( 19, 44, p ), q = Q().setFromAxisAngle( Z, - S.tip * p * rad ).multiply( eul( 0, yaw, 0 ) ), F = [ S.f0, S.f1 ], h = SIDES.map( ( s, i ) => V( sg( i ) * D.hipX, 0, 0 ).applyQuaternion( q ) ), z = lerp( S.z, - 0.05, p ), y = ( x, i ) => F[ i ].y + D.ankle + Math.sqrt( Math.max( 0, ( D.leg * ( i ? 0.9985 : 0.994 ) ) ** 2 - ( x + h[ i ].x - F[ i ].x ) ** 2 - ( z + h[ i ].z - F[ i ].z ) ** 2 ) ) - h[ i ].y;
			let lo = S.f1.x, hi = S.f0.x; for ( let n = 0; n < 24; n ++ ) { const c = ( lo + hi ) / 2; if ( y( c, 0 ) < y( c, 1 ) ) lo = c; else hi = c; } const t = smooth( p, 0, 1 ), on = smooth( p, 0.45, 1 );
			return { hips: V( hi, y( hi, 0 ), z ), q, spine: [ 2 + 8 * t, - 9 * t, lerp( - 12, - 36, t ) ], neck: [ 0, lerp( 0, - 8, t ), 0 ], foot: [ { p: S.f0, out: S.out[ 0 ], pole: V( 1.2, 0.6, 0.12 ) }, { p: S.f1, out: S.out[ 1 ], pole: V( - 0.6, 0.6, 0.9 ) } ], hand: () => { const P = e.h.pose, c = spot( e, 0, 'shin', S.at, - 0.35 ), sh = P.at( 'upperarm01.L' ), g = lay( e, 0, c, { d: V( 0.05, - 1, 0 ), pole: V( 0.1, 0.2, - 1 ), scap: [ 0, 6 ] } ), far = sh.clone().add( V( 1, - 0.02, 0 ).multiplyScalar( D.arm * 0.985 + D.hand * 0.35 ) ), m = on; return [ { ...g, p: far.lerp( g.p, m ).add( V( 0.10 * Math.sin( Math.PI * m ), 0, 0 ) ), flat: V( 0, 1, 0 ).lerp( g.flat, m ).normalize(), d: V( 1, 0, 0 ).lerp( g.d, m ) }, { world: true, u: V( lerp( - 1, 0.03, t ), lerp( 0, 1, t ) + 0.02, 0 ), w: Z, elbow: 3, palm: V( 0, lerp( - 1, 0, t ), lerp( 0.02, 1, t ) ), rest: true, fl: 0.8 } ]; } };

		},
	},
	boat: {
		label: 'Boat pose', group, kit: 'Mat', loads: none, view: { az: 1.1, el: 0.1 }, grip: false, still: 'hold', phases: { press: 'Lean back until the feet float', hold: 'Chest up, long back, legs long', lower: 'Bend the knees, feet down', pause: 'Hands behind the thighs, sit tall' }, muscles: { abs: 1, hipFlexors: 0.9, quads: 0.7, erectors: 0.6, obliques: 0.55, adductors: 0.4, rhomboids: 0.35 }, form: { lean: { ...deg( 'Lean back', 30, 44, 40 ), female: 34 }, fold: { ...deg( 'Fold at the hip', 84, 98, 88 ), female: 95 } }, rig: matRig,
		setup( e, f ) { const S = e.S; S.a = f.lean; S.v = f.fold; S.y = [ 0.1, 0.1, 0.1 ]; S.f = 112; S.at = 0.56; S.r = [ 0.07, 0.07 ]; },
		ready( e ) { const S = e.S; for ( let n = 0; n < 2; n ++ ) { S.f = e.press( ( x ) => { S.f = x; }, 80, 132, 'foot', { o: O, sink: 0.002 } ); for ( const j of [ 0, 1, 2 ] ) S.y[ j ] = e.press( ( x ) => { S.y[ j ] = x; }, 0.04, 0.2, 'seat', { p: j / 2, o: O, sink: 0.014 } ); } layOn( e, 0, [ 'thighL' ], [ 0, 0.25, 1 ] ); S.r[ 1 ] = S.r[ 0 ]; S.at = e.root( ( x ) => { S.at = x; return 0.018 - Math.min( ...[ 0.8, 0.87, 0.94, 1 ].map( ( q ) => { e.solve( { p: q } ); return e.reading( () => e.angles().L.elbow / 1000 ); } ) ); }, 0.3, 0.8 ); },
		pose( e, p ) { const S = e.S, a = lerp( 26, S.a, smooth( p, 0, 0.75 ) ), f = lerp( S.f, S.v, smooth( p, 0, 1 ) ), k = lerp( 116, 1.5, smooth( p, 0.15, 1 ) ), tilt = S.f + 26 - 116, hips = V( 0, through( S.y, p ), - 0.3 ); return { hips, q: eul( - a, 0, 0 ), spine: [ lerp( 5, 3, p ) ], neck: [ lerp( 6, 10, p ) ], foot: SIDES.map( ( s, i ) => ( { dir: e.thighDir( i, f, 1 ), knee: k, exact: true, ankle: lerp( - tilt, - 26, smooth( p, 0, 0.6 ) ) } ) ), hand: () => SIDES.map( ( s, i ) => { const c = spot( e, i, 'thigh', lerp( S.at - 0.3, S.at, smooth( p, 0, 0.7 ) ) ), n = c.side.clone().addScaledVector( c.front, - 0.3 ); n.addScaledVector( c.dir, - n.dot( c.dir ) ).normalize(); return lay( e, i, { ...c, n }, { d: c.c.clone().sub( e.h.pose.at( `upperarm01.${ s }` ) ).normalize().addScaledVector( c.side, - 0.2 ), pole: V( sg( i ) * 0.9, - 0.5, - 0.3 ), scap: [ - 2, lerp( 2, 15, p ) ], fl: 0.45 } ); } ) }; },
	},
	backsupport: {
		label: 'Pilates back support', group, kit: 'Mat', loads: none, view: { az: 1.15, el: 0.1 }, grip: false, still: 'hold', phases: { press: 'Press the hands down, hips up', hold: 'One line, shoulders to feet', lower: 'Lower with control', pause: 'Chest open, legs long' }, muscles: { glutes: 1, hams: 0.9, rhomboids: 0.7, traps: 0.6, rearDelts: 0.6, triceps: 0.6, erectors: 0.6, abs: 0.4 }, form: {}, rig: () => wideMat( 1.25 ),
		setup( e ) { const S = e.S, D = e.D; S.gx = D.shX * 1.78; S.dz = - 0.04; S.k = 0.98; S.o = [ - 28, - 60 ].map( ( a ) => e.probe( a, 90, { scap: [ 0, - 12 ] } ).S ); S.ya = [ 0.06, 0.06 ]; S.y0 = 0.1; S.za = 0.78 * D.H; },
		ready( e ) { const S = e.S; for ( let n = 0; n < 4; n ++ ) { for ( const j of [ 1, 0 ] ) S.ya[ j ] = e.press( ( x ) => { S.ya[ j ] = x; }, 0.02, 0.16, 'foot', { p: j, o: O, sink: 0.004 } ); S.y0 = e.press( ( x ) => { S.y0 = x; }, 0.04, 0.2, 'seat thigh', { o: O, sink: 0.012 } ); S.k = e.root( ( x ) => { S.k = x; e.solve( { p: 1 } ); return 0.014 - e.reading( () => e.angles().L.elbow / 1000 ); }, 0.95, 1.1 ); } },
		pose( e, p ) { const S = e.S, r = lever( e, p ); return { hips: r.H, q: eul( r.a, 0, 0 ), spine: [ lerp( 4, 0, p ) ], neck: [ lerp( 4, 8, p ) ], foot: SIDES.map( ( s, i ) => ( { dir: e.thighDir( i, r.flex, 0 ), knee: 1.5, ankle: lerp( - 26, - 46, p ) } ) ), hand: () => SIDES.map( ( s, i ) => ( { p: V( sg( i ) * S.gx, MAT, S.hz ), flat: UP, d: V( sg( i ), 0, 0.3 ), pole: V( sg( i ) * 0.3, 0.1, - 1 ), scap: [ 0, - 12 ], reach: 0.999 } ) ) }; },
	},
	kneekick: {
		label: 'Pilates kneeling side kick', group, kit: 'Mat', loads: none, view: { az: 0.35, el: 0.08 }, grip: false, phases: { press: 'Swing the top leg forward', hold: 'Leg stays level, trunk still', lower: 'Swing it back', pause: 'Long leg, just behind the hip' }, muscles: { obliques: 1, gluteMed: 0.95, quadratus: 0.7, tfl: 0.6, hipFlexors: 0.55, glutes: 0.5, serratus: 0.5, abs: 0.45, triceps: 0.4 }, form: { kick: deg( 'Kick forward', 30, 60, 48 ) }, rig: () => wideMat( 1.7 ),
		setup( e, f ) { const S = e.S; S.kick = f.kick; S.kx = 0.14; S.ky = 0.07; S.bend = 90; S.roll = 48; S.hx = e.D.arm * Math.sin( 18 * rad ); },
		ready( e ) { const S = e.S, D = e.D, roll = () => { S.roll = e.root( ( x ) => { S.roll = x; e.solve( { p: 0.5 } ); return e.reading( () => Math.hypot( e.h.pose.at( 'upperarm01.R' ).y - MAT - D.palm, S.hx ) - D.arm * 0.995 ); }, 25, 75 ); }; for ( let n = 0; n < 3; n ++ ) { S.ky = e.press( ( x ) => { S.ky = x; }, 0.03, 0.14, 'thigh shin', { p: 0.5, o: O, sink: 0.008, side: 'R' } ); S.bend = e.press( ( x ) => { S.bend = x; }, 72, 116, 'foot', { p: 0.5, o: O, side: 'R' } ); roll(); } },
		pose( e, p ) { // the trunk is an arch from the head to the supporting knee; only the top leg moves, always at the same height

			const S = e.S, D = e.D, q = Q().setFromAxisAngle( Z, S.roll * rad ), th = V( 0.24, - 1, 0 ).normalize(), rh = V( - D.hipX, 0, 0 ).applyQuaternion( q ), hips = V( S.kx, S.ky, 0.30 ).addScaledVector( th, - D.thigh ).sub( rh ), a = lerp( - 14, S.kick, p ) * rad, leg = V( Math.cos( a ), 0.0, Math.sin( a ) );
			return { hips, q, spine: [ 0, 20, 0 ], neck: [ 0, 0, - 4 ], foot: [ { dir: seen( q, leg ), bend: seen( q, V( Math.sin( a ), 0, - Math.cos( a ) ) ), knee: 1.5, ankle: - 34 }, { dir: seen( q, th ), bend: seen( q, V( 0, 0, - 1 ) ), knee: S.bend, ankle: - 54 } ], hand: () => { const s = e.h.pose.at( 'upperarm01.R' ); return [ { u: V( 0.88, 0.34, 0.22 ), w: V( - 0.45, 1, - 0.18 ), elbow: 138, palm: V( - 0.7, - 0.5, 0.2 ), rest: true, fl: 0.4 }, { p: V( s.x - D.hand * 0.35 - S.hx, MAT, s.z ), flat: UP, d: V( - 1, 0, 0 ), pole: V( 0.3, 0.1, - 1 ), scap: [ 0, 4 ], reach: 0.999 } ]; } };

		},
	},
};
