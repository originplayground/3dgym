// The steps between the exercises: easier ways in and harder ways on. Technique and order follow the FIFA 11+ manual, NASM, McGill and Karpowicz 2009,
// Boren and others 2011 and the other sources named beside each step in src/coach/ladders.js.
import * as THREE from 'three';
import { V, eul, lerp, clamp, smooth, rad, SIDES } from './move.js';
import * as K from './kit.js';
import { deg, width } from './standing.js';
import { matRig, pillow, lieSide, through, FLOOR } from './floor.js';
import { pushSet, pushup, longArms, BODYWEIGHT } from './bodyweight.js';
import { ESSENTIALS } from './essentials.js';

const sg = ( i ) => i ? - 1 : 1, X = V( 1, 0, 0 ), UP = V( 0, 1, 0 ), MAT = 0.018, O = V( 0, MAT, 0 ), none = [];
const LEFT = new THREE.Quaternion().setFromAxisAngle( V( 0, 0, 1 ), - 90 * rad );
const longMat = async () => { const g = await matRig(), m = g.children[ 0 ]; m.scale.z = 2.4 / 1.95; m.position.z = 0.36; return g; }; // a 2.4 m mat: the reaching hand comes down on it too
const FOREARM = ( S, D ) => ( { world: true, u: V( 0, - 1, 0 ), w: V( 0, ( MAT + D.palm - S.ey ) / D.fore, 1 ), d: V( 0, 0, 1 ), elbow: S.el ?? 90, fl: 1, palm: V( 0, - 1, 0 ), rest: true, scap: [ 0, 8 ] } );
const footW = 0.12;
/** Lying with the knees bent: the right leg leaves the mat and comes up to bent hip, bent knee. The foot starts exactly where it stood. thigh: end angle from the mat, bend: end knee angle. */
function legNinety( e, T, p, thigh, bend ) {

	if ( p < 0.0005 ) return T.foot[ 1 ]; const D = e.D, f = T.foot[ 1 ], hp = V( - D.hipX, 0, 0 ).applyQuaternion( T.q ).add( T.hips ), [ A, q0 ] = e.ankleAt( f, 1 ), d = A.clone().sub( hp ), L = Math.min( d.length(), D.leg * 0.999 ), k = clamp( ( D.thigh ** 2 + L * L - D.shank ** 2 ) / ( 2 * D.thigh * L ), - 1, 1 ), u = V( 0, 1, 0.25 ); d.normalize(); u.addScaledVector( d, - u.dot( d ) ).normalize();
	const th = d.clone().multiplyScalar( k ).addScaledVector( u, Math.sqrt( 1 - k * k ) ), t = smooth( p, 0, 1 ), sh = A.clone().sub( hp.clone().addScaledVector( th, D.thigh ) ), a0 = Math.atan2( th.y, th.z ), b0 = Math.atan2( - sh.y, sh.z ), a = lerp( a0, thigh * rad, t ), b = lerp( b0, ( bend - thigh ) * rad, t ), kn = V( lerp( th.x, 0, t ) * D.thigh, Math.sin( a ) * D.thigh, Math.cos( a ) * D.thigh ); // the thigh and the shin each turn in the upright plane
	return { at: hp.clone().add( kn ).add( V( sh.x * ( 1 - t ), - Math.sin( b ) * D.shank * 0.999, Math.cos( b ) * D.shank * 0.999 ) ), q: eul( - ( b0 - b ) / rad - 4 * t, 0, 0 ).multiply( q0 ), pole: kn.clone().multiplyScalar( 1.4 ), free: true };

}
/** Forearm plank with flat hands: one line from the ankle to the shoulder. */
function forearms( e ) { const D = e.D, S = e.S, r = e.line( { p: V( footW, MAT, - 0.78 ), out: 0 }, S.ey + D.upper * 0.99, S.up.S ); return { hips: r.hips, q: eul( r.a, 0, 0 ), a: r.a, neck: [ - 8 ], foot: SIDES.map( ( s, i ) => ( { ...r.foot, p: V( sg( i ) * footW, MAT, - 0.78 ), pole: V( 0, - 1, 0.5 ) } ) ), hand: () => SIDES.map( () => FOREARM( S, D ) ) }; }
function forearmSet( e ) { const S = e.S; S.up = e.probe( 84, 90, { elbow: 90, scap: [ 0, 8 ] } ); S.ey = MAT + 0.042 * e.D.H; S.el = 90; }
function forearmDown( e, p = 0 ) { const S = e.S; for ( let n = 0; n < 3; n ++ ) { S.ey = e.press( ( x ) => { S.ey = x; }, 0.02, 0.10, 'fore upper', { p, o: O, sink: 0.006, side: 'R' } ); S.el = e.root( ( x ) => { S.el = x; e.solve( { p } ); return e.low( 'palm', UP, O, 'R' ) + 0.004; }, 82, 100 ); } }
/** The right leg leaves the floor straight, from where its foot stood. up: 0 to 1; lift: degrees of hip extension past the body line. */
function legUp( e, T, up, lift ) { const D = e.D, f = T.foot[ 1 ]; if ( up < 0.0005 ) return f; const v = UP.clone().applyQuaternion( T.q ), a = Math.atan2( v.z, v.y ) / rad, [ A ] = e.ankleAt( f, 1 ), end = V( - D.hipX, 0, 0 ).addScaledVector( e.thighDir( 1, - lift, 0 ), D.leg * 0.999 ).applyQuaternion( T.q ).add( T.hips ); end.x = lerp( end.x, A.x, 0.6 ); return { at: A.lerp( end, up ), q: e.footQ( 'R', 0 ).clone().multiply( eul( lerp( f.pitch, a + lift + 14, up ), 0, 0 ) ), toes: f.pitch * ( 1 - up ), lay: 1 - smooth( up, 0, 0.15 ), pole: V( 0, - 1, 0.6 ), free: true }; }

/** On the side, both knees bent, the top thigh held level at hip height; it turns about its own length and the foot swings up. hip: how far the thigh is bent forward. */
const levelClam = ( label, hip, phases, extra ) => ( {
	label, group: 'Hip & knee rehab', kit: 'Mat', loads: none, view: { az: 0.2, el: 0.2 }, grip: false, still: 'reach', time: { up: 1, hold: 5, down: 1, pause: 1 }, phases, muscles: { gluteMed: 1, tfl: 0.7, glutes: 0.45 }, form: { turn: deg( 'Foot lift', 12, 34, 26 ) }, rig: ESSENTIALS.revclam.rig, ...extra,
	setup( e, f ) { Object.assign( e.S, { a: f.turn, hy: 0.2, tilt: 0, abd: 0 } ); e.m.children[ 0 ].position.x = - 0.2; }, ready: lieSide,
	pose( e, p ) {

		const S = e.S, D = e.D, k = 88, dir = e.thighDir( 1, hip, 0 ).normalize(), bend = X.clone().cross( dir ).normalize().applyAxisAngle( dir, - S.a * p * rad );
		return { hips: V( - 0.1, S.hy, 0 ), q: LEFT.clone(), spine: [ 0, S.tilt * 1.7 ], neck: [ 0, 0, S.head ?? 0 ], foot: [ { dir: e.thighDir( 0, 45, S.abd ), knee: k, ankle: 0 }, { dir, bend, knee: k, ankle: 0 } ], hand: () => [ pillow( e ), { p: V( - 0.1 + D.trunk * 0.60, MAT, D.arm * 0.50 ), flat: UP, d: V( - 0.1, 0, 1 ), pole: V( - 0.2, 0.6, 0.6 ) } ] };

	},
} );

/** Where the tapping hand lands on the other shoulder: the way the skin faces there, the way the fingers point, and the spot, from the shoulder joint. */
const TAP = { n: [ - 0.3, - 0.5, 0.8 ], d: [ 0.9, 0.3, 0.45 ], o: [ - 0.075, - 0.045, 0 ] };
/** Hands on the hips: palms on the side of the pelvis just under the waist, fingers forwards. */
const HIP = { n: V( 1, 0.12, 0.1 ).normalize(), d: V( 0, - 0.75, 1 ).normalize(), o: V( 0, 0.10, 0.01 ) };
const onHips = ( S, hips, lean, up = 0 ) => SIDES.map( ( s, i ) => { const q = eul( lean, 0, 0 ), side = ( v ) => V( sg( i ) * v.x, v.y, v.z ).applyQuaternion( q ); return { p: hips.clone().add( side( HIP.o.clone().add( V( S.hw, up * 0.2, 0 ) ) ) ), flat: side( HIP.n ), d: side( HIP.d.clone().add( V( 0, up, 0 ) ) ) /* in a deep bend the thigh comes up to the fingers: the hands sit a little higher and point further forward */, pole: side( V( 1, 0, - 0.9 ) ) }; } );
const DOG = FLOOR.birddog;
export const PROGRESS = {
	kneeplank: {
		label: 'Plank from the knees', group: 'Core', kit: 'Mat', loads: none, view: { az: 1.1, el: 0.12 }, grip: false, still: 'hold', time: { up: 1.2, hold: 12, down: 1.2, pause: 1.2 }, phases: { press: 'Lift the hips into line', hold: 'Straight from head to knees, 10 to 15 seconds', lower: 'Ease down', pause: 'Rest' }, muscles: { abs: 0.85, obliques: 0.55, serratus: 0.45, glutes: 0.35 }, form: {}, rig: longMat,
		setup( e ) { const S = e.S; forearmSet( e ); S.k = e.D.kneeFront; S.bend = 24; }, ready( e ) { const S = e.S; for ( let n = 0; n < 2; n ++ ) { forearmDown( e, 1 ); S.k = e.press( ( x ) => { S.k = x; }, 0, 0.14, 'thigh', { p: 1, o: O, sink: 0.008 } ); S.bend = e.press( ( x ) => { S.bend = x; }, 0, 60, 'foot', { p: 1, o: O } ); } },
		pose( e ) { // one line from the knee to the shoulder; the shins lie behind

			const D = e.D, S = e.S, sy = S.ey + D.upper * 0.99, ky = MAT + S.k, len = Math.hypot( D.thigh + S.up.S.y, S.up.S.z ), off = Math.atan2( S.up.S.z, D.thigh + S.up.S.y ) / rad, a = 90 - Math.asin( clamp( ( sy - ky ) / len, - 0.9, 0.9 ) ) / rad - off, q = eul( a, 0, 0 ), hips = V( 0, ky, - 0.42 ).add( V( 0, D.thigh, 0 ).applyQuaternion( q ) );
			return { hips, q, neck: [ - 8 ], foot: SIDES.map( ( s, i ) => ( { dir: e.thighDir( i, 0, 2 ), knee: S.bend, ankle: - 40 } ) ), hand: () => SIDES.map( () => FOREARM( S, D ) ) };

		},
	},
	planktap: {
		label: 'Plank with forward tap', group: 'Core', kit: 'Mat', loads: none, view: { az: 1.05, el: 0.12 }, grip: false, time: { up: 1.1, hold: 0.4, down: 1.1, pause: 0.5 }, phases: { press: 'Reach one arm forward', hold: 'Tap the floor, hips quiet', lower: 'Bring the forearm back', pause: 'Both forearms down, then switch' }, muscles: { abs: 1, obliques: 0.85, serratus: 0.7, traps: 0.4, glutes: 0.4, quads: 0.35 }, form: {}, rig: longMat,
		setup( e ) { forearmSet( e ); e.S.f1 = 62; }, ready( e ) { const S = e.S; forearmDown( e, 0 ); S.f1 = e.root( ( x ) => { S.f1 = x; e.solve( { p: 1 } ); return - ( e.low( 'palm', UP, O, 'L' ) + 0.004 ); }, 40, 84 ); },
		pose( e, p ) { const S = e.S, D = e.D, T = forearms( e ), f = lerp( 0, S.f1, smooth( p, 0, 0.85 ) ), base = FOREARM( S, D ), g0 = Math.acos( clamp( - ( base.w.y / Math.hypot( base.w.y, 1 ) ), - 1, 1 ) ) / rad, g = lerp( g0, S.f1 + 6, smooth( p, 0.35, 1 ) ), lift = 9 * Math.sin( Math.PI * p ); return { ...T, hand: () => [ { ...base, u: V( 0.04 * p, - Math.cos( f * rad ), Math.sin( f * rad ) ), w: V( 0, - Math.cos( ( g + lift ) * rad ), Math.sin( ( g + lift ) * rad ) ), elbow: p < 0.001 ? base.elbow : Math.max( 3, g + lift - f ), scap: [ 6 * p, 8 ] }, base ] }; },
	},
	planklegs: {
		label: 'Plank with alternating leg lift', group: 'Core', kit: 'Mat', loads: none, view: { az: 1.1, el: 0.12 }, grip: false, still: 'reach', time: { up: 0.9, hold: 2, down: 0.9, pause: 0.6 }, phases: { press: 'Lift one straight leg', hold: 'Hold 2 seconds, pelvis level', lower: 'Set it down', pause: 'Then the other leg' }, muscles: { abs: 1, glutes: 0.8, obliques: 0.8, serratus: 0.5, quads: 0.4, erectors: 0.4 }, form: {}, rig: longMat,
		setup( e ) { forearmSet( e ); e.S.lift = 2; }, ready( e ) { const S = e.S; forearmDown( e, 0 ); S.lift = e.root( ( x ) => { S.lift = x; e.solve( { p: 1 } ); return e.low( 'foot', UP, O, 'R' ) - 0.125; }, - 8, 14 ); }, // the foot is held 10 to 15 cm up
		pose( e, p ) { const T = forearms( e ); T.foot[ 1 ] = legUp( e, T, smooth( p, 0, 1 ), e.S.lift ); return T; },
	},
	shouldertap: {
		label: 'High plank with shoulder taps', group: 'Core', kit: 'Mat', loads: none, view: { az: 0.75, el: 0.08 }, grip: false, time: { up: 0.8, hold: 0.4, down: 0.8, pause: 0.5 }, phases: { press: 'Lift one hand', hold: 'Tap the other shoulder, hips quiet', lower: 'Set the hand down softly', pause: 'High plank, then switch' }, muscles: { abs: 1, obliques: 0.95, serratus: 0.85, triceps: 0.5, frontDelts: 0.4, glutes: 0.4, quads: 0.35 }, form: {}, rig: matRig,
		setup( e ) { e.S.wx = e.D.shX; pushSet( e, 1.0 ); e.S.th = 0.10; }, ready( e ) { const S = e.S; S.first = 1; longArms( e ); S.first = 0; S.th = e.root( ( x ) => { S.th = x; e.solve( { p: 1 } ); return e.clear( [ 'palmR', 'f2R', 'f3R', 'f4R' ], [ 'upperL', 'back' ], V( ...TAP.n ).normalize() ) + 0.002; }, 0.02, 0.16 ); },
		pose( e, p ) { const S = e.S, T = pushup( e, 1 ), t = S.first ? 0 : p, base = T.hand();
			return { ...T, hand: () => { if ( t < 0.0005 ) return base; const sh = e.h.pose.at( 'upperarm01.L' ), g = base[ 1 ], n1 = V( ...TAP.n ).normalize(), d1 = V( ...TAP.d ).normalize(), to = sh.clone().add( V( ...TAP.o ) ).addScaledVector( n1, S.th ), k = smooth( t, 0.05, 1 ), at = g.p.clone().lerp( to, smooth( t, 0, 1 ) ); at.y += 0.03 * Math.sin( Math.PI * t ); at.z -= 0.03 * Math.sin( Math.PI * t );
				const face = ( n, d ) => { const z = d.clone().addScaledVector( n, - d.dot( n ) ).normalize(); return new THREE.Quaternion().setFromRotationMatrix( new THREE.Matrix4().makeBasis( n.clone().cross( z ), n, z ) ); }, m = face( UP, g.d ).slerp( face( n1, d1 ), k );
				return [ base[ 0 ], { ...g, p: at, flat: UP.clone().applyQuaternion( m ), d: V( 0, 0, 1 ).applyQuaternion( m ), pole: V( - 0.7, lerp( 0.35, - 1, k ), lerp( - 0.8, - 0.2, k ) ), scap: [ 0, 10 ] } ]; } }; },
	},
	birdarm: {
		...DOG, label: 'Bird dog, arm only', phases: { press: 'Reach one arm forward', hold: 'Back still, both knees down', lower: 'Set the hand down', pause: 'Then the other arm' }, muscles: { rearDelts: 0.6, traps: 0.6, erectors: 0.5, obliques: 0.4, abs: 0.35 },
		pose( e, p ) { const A = DOG.pose( e, 0 ), B = DOG.pose( e, p ); return { ...A, hand: () => [ B.hand()[ 0 ], A.hand()[ 1 ] ] }; },
	},
	birdleg: {
		...DOG, label: 'Bird dog, leg only', phases: { press: 'Slide one leg back and lift it', hold: 'Back still, both hands down', lower: 'Bring the knee back', pause: 'Then the other leg' }, muscles: { glutes: 0.8, erectors: 0.65, hams: 0.4, abs: 0.4, obliques: 0.4 },
		pose( e, p ) { const A = DOG.pose( e, 0 ), B = DOG.pose( e, p ); return { ...B, hand: () => A.hand() }; },
	},
	birdsquare: {
		...DOG, label: 'Bird dog, drawing squares', still: undefined, time: undefined, cycle: true, period: 6, phases: { press: 'Hand and foot up', hold: 'Out to the side', lower: 'Down', pause: 'Back in, trunk still' }, muscles: { erectors: 0.9, glutes: 0.9, abs: 0.6, obliques: 0.65, rearDelts: 0.6, traps: 0.5 }, form: { size: { label: 'Square', min: 6, max: 20, step: 2, unit: 'cm', male: 14, female: 14 } },
		setup( e, f ) { DOG.setup( e, f ); e.period = 6; e.S.sq = f.size / 200; e.S.go = 1; },
		pose( e, p, o ) { // the opposite hand and foot each trace a square with rounded corners; only the shoulder and the hip move

			const S = e.S, T = DOG.pose( e, 1 ); if ( ! S.go ) return DOG.pose( e, p ); void o; const t = ( ( p % 1 ) + 1 ) % 1 * 4, k = Math.floor( t ), u = smooth( t - k, 0, 1 ), C = [ [ - 1, - 1 ], [ - 1, 1 ], [ 1, 1 ], [ 1, - 1 ] ], a = C[ k ], b = C[ ( k + 1 ) % 4 ], x = lerp( a[ 0 ], b[ 0 ], u ) * S.sq, y = lerp( a[ 1 ], b[ 1 ], u ) * S.sq, L = e.D.leg, g = T.foot[ 1 ];
			g.dir = g.dir.clone().normalize().multiplyScalar( L ).add( V( - x, 0, 0 ) ).add( V( 0, 0, - 1 ).multiplyScalar( y ) ).normalize();
			return { ...T, foot: [ T.foot[ 0 ], g ], hand: () => { const h = T.hand(), l = h[ 0 ], P = e.h.pose.at( 'upperarm01.L' ), r = l.p.clone().sub( P ), n = r.length(); r.add( V( x, y, 0 ) ).normalize().multiplyScalar( n ); return [ { ...l, p: P.clone().add( r ) }, h[ 1 ] ]; } };

		},
	},
	sidehip: {
		...FLOOR.sideplank, label: 'Side plank with hip raise', still: undefined, time: { up: 1.2, hold: 0.5, down: 1.4, pause: 0.3 }, phases: { press: 'Raise the hips', hold: 'One line, shoulder to foot', lower: 'Lower the hips to the floor', pause: 'Touch, then up again' }, muscles: { obliques: 1, quadratus: 1, gluteMed: 0.85, abs: 0.5 },
	},
	sideleg: {
		...FLOOR.sideplank, label: 'Side plank with leg lift', still: undefined, time: { up: 1, hold: 0.5, down: 1.4, pause: 0.4 }, phases: { press: 'Lift the top leg', hold: 'Hips high, pelvis still', lower: 'Lower it slowly', pause: 'Feet together, hips stay up' }, muscles: { gluteMed: 1, obliques: 0.95, quadratus: 0.95, glutes: 0.7, abs: 0.5 }, form: { height: deg( 'Leg lift', 12, 34, 26 ) },
		setup( e, f ) { FLOOR.sideplank.setup( e, f ); e.S.raw = 1; e.S.a = f.height; }, ready( e ) { FLOOR.sideplank.ready( e ); e.S.raw = 0; },
		pose( e, p ) { if ( e.S.raw ) return FLOOR.sideplank.pose( e, p ); const T = FLOOR.sideplank.pose( e, 1 ), f = T.foot[ 1 ]; return { ...T, foot: [ T.foot[ 0 ], { ...f, dir: f.dir.clone().applyAxisAngle( V( 0, 0, 1 ), - e.S.a * smooth( p, 0, 1 ) * rad ) } ], hand: () => [ T.hand()[ 0 ], { u: V( - 1, 0.02, 0.06 ), w: V( - 1, 0.02, 0.04 ), elbow: 4, palm: V( 0, 0, 1 ), rest: true, fl: 0.6 } ] }; },
	},
	bridgemarch: {
		...FLOOR.bridge, label: 'Marching bridge', group: 'Hip & knee rehab', time: { up: 1.1, hold: 0.5, down: 1.1, pause: 0.5 }, phases: { press: 'Hips high, lift one foot', hold: 'Pelvis level', lower: 'Set the foot down', pause: 'Hips stay up, then the other foot' }, muscles: { glutes: 1, hams: 0.7, gluteMed: 0.5, hipFlexors: 0.4, erectors: 0.45, abs: 0.4 },
		setup( e, f ) { e.S.raw = 1; FLOOR.bridge.setup( e, f ); e.S.raw = 0; },
		pose( e, p ) { const T = FLOOR.bridge.pose( e, e.S.raw ? p : 1 ); if ( ! e.S.raw ) T.foot[ 1 ] = legNinety( e, T, p, 84, 92 ); return T; },
	},
	deadarm: {
		...FLOOR.bridge, label: 'Dead bug, arms only', group: 'Core', view: { az: 1.05, el: 0.2 }, time: { up: 1.6, hold: 0.5, down: 1.6, pause: 0.5 }, phases: { press: 'Take one straight arm overhead', hold: 'Low back stays where it is', lower: 'Bring it back', pause: 'Feet firm, then the other arm' }, muscles: { abs: 0.7, obliques: 0.5, frontDelts: 0.4 }, form: {},
		setup( e ) { FLOOR.bridge.setup( e, { knee: 95 } ); }, ready( e ) { const S = e.S; FLOOR.bridge.ready?.( e ); S.far = e.root( ( x ) => { S.far = x; e.solve( { p: 1 } ); return e.reading( () => 12 - e.angles().L.elbow ); }, 0, 0.16 ); }, pose( e, p ) { const T = FLOOR.bridge.pose( e, 0 ), t = smooth( p, 0, 1 ); return { ...T, hand: () => { const h = T.hand(); if ( p < 0.0005 ) return h; const w = h[ 0 ], S = e.h.pose.at( 'upperarm01.L' ).clone(), v = w.p.clone().sub( S ), a0 = Math.atan2( v.y, v.z ), turn = - ( Math.PI - 0.14 - a0 ) * t, r = ( x ) => x.clone().applyAxisAngle( X, turn ); v.x *= 1 - 0.7 * t; v.setLength( v.length() + ( e.S.far ?? 0 ) * t ** 4 ); return [ { ...w, p: S.clone().add( r( v ) ), flat: r( w.flat ), d: r( w.d.clone().setX( w.d.x * ( 1 - t ) ) ), scap: [ 0, 4 * t ] }, h[ 1 ] ]; } }; },
	},
	deadmarch: {
		...FLOOR.bridge, label: 'Dead bug, one leg at a time', group: 'Core', view: { az: 1.05, el: 0.2 }, still: 'reach', time: { up: 1.6, hold: 10, down: 1.6, pause: 0.8 }, phases: { press: 'Bring one leg up, hip and knee at 90°', hold: 'Back neutral, count of 10', lower: 'Foot back to the mat', pause: 'Then the other leg' }, muscles: { abs: 0.8, obliques: 0.55, hipFlexors: 0.6 }, form: {},
		setup( e ) { FLOOR.bridge.setup( e, { knee: 95 } ); }, ready( e ) { FLOOR.bridge.ready?.( e ); }, pose( e, p ) { const T = FLOOR.bridge.pose( e, 0 ); T.foot[ 1 ] = legNinety( e, T, p, 90, 90 ); return T; },
	},
	clamlevel: levelClam( 'Clam, top leg level', 45, { press: 'Knee stays at hip height, foot up', hold: 'Hold 5 seconds, hips stacked', lower: 'Foot back down', pause: 'Thigh still level' } ),
	clamlong: levelClam( 'Clam, hip straight', 0, { press: 'Thigh in line with the body, foot up', hold: 'Hold 5 seconds, back still', lower: 'Foot back level with the knee', pause: 'Thigh still level' }, { muscles: { gluteMed: 1, glutes: 0.55, tfl: 0.5 } } ),
	squatraise: {
		label: 'Squat with toe raise', group: 'Bodyweight', kit: 'No equipment', loads: none, view: { az: 0.85, el: 0.05, dist: 4.4, at: [ 0, 0.85, 0 ] }, startsTop: true, grip: false, time: { up: 1.6, hold: 0.5, down: 2.2, pause: 0.3 }, phases: { lower: 'Heels down, bend slowly to 90°', pause: 'Knees over the feet', press: 'Straighten up', hold: 'Up on your toes' }, muscles: { quads: 0.95, glutes: 0.8, calves: 0.8, soleus: 0.55, hams: 0.4, erectors: 0.35 }, form: {}, rig: async () => K.group( K.mat( { l: 0.01, w: 0.01, h: 0.001 } ) ),
		setup( e ) { const S = e.S, D = e.D; S.feet = e.plant( { stance: 0.62, toes: 6 } ); S.o = { foot: S.feet[ 0 ], ratio: 1, over: V( 0, D.trunk * 0.72, 0.02 ), z: 0.05 }; S.top = e.tall( S.feet[ 0 ], 0.999 ); const L = Math.hypot( D.thigh, D.shank ); let lo = 0.2, hi = S.top; for ( let n = 0; n < 20; n ++ ) { const y = ( lo + hi ) / 2, r = e.squat( { ...S.o, y } ); if ( V( D.hipX, y, r.hip.z ).distanceTo( V( S.feet[ 0 ].p.x, D.ankle, 0 ) ) < L ) lo = y; else hi = y; } S.low = hi; S.hw = 0.19; },
		ready( e ) { const S = e.S; S.hw = e.root( ( x ) => { S.hw = x; e.solve( { p: 1 } ); return e.clear( [ 'palmL', 'f2L', 'f3L', 'f4L', 'f5L' ], [ 'seat', 'back', 'belly', 'thighL' ], HIP.n.clone() ) + 0.002; }, 0.12, 0.24 ); },
		pose( e, p ) { const S = e.S, D = e.D, u = smooth( p, 0, 0.8 ), rise = 32 * smooth( p, 0.72, 1 ), r = e.squat( { ...S.o, y: lerp( S.low, S.top, u ) } ), f = S.feet.map( ( x ) => ( { ...x, pitch: rise } ) ), A = e.ankleAt( S.feet[ 0 ], 0 )[ 0 ], B = e.ankleAt( f[ 0 ], 0 )[ 0 ]; void D; return { hips: r.hip.clone().add( V( 0, B.y - A.y, ( B.z - A.z ) * 0.98 ) ), q: eul( r.lean, 0, 0 ), neck: [ - r.lean * 0.45 ], foot: f, hand: () => onHips( S, r.hip.clone().add( V( 0, B.y - A.y, ( B.z - A.z ) * 0.98 ) ), r.lean, 0.25 * ( 1 - smooth( p, 0.1, 0.5 ) ) ) }; },
	},
	kneerow: {
		...BODYWEIGHT.invertedrow, label: 'Inverted row, knees bent', phases: { press: 'Chest to the bar, elbows back', hold: 'Straight from knee to shoulder', lower: 'Lower until the arms are long', pause: 'Knees at 90°, feet flat' }, muscles: { lats: 0.85, rhomboids: 1, traps: 0.8, rearDelts: 0.75, biceps: 0.65, glutes: 0.4, forearms: 0.5 }, form: { width: width( 'Grip width', 1.3, 1.7, 1.4 ) },
		ready( e ) { const S = e.S; for ( S.rz = 0.02; S.rz < 0.3; S.rz += 0.01 ) if ( ! [ - 0.018, 0, 0.018 ].some( ( z ) => [ - 0.03, - 0.02, - 0.01, 0, 0.01, 0.02, 0.03 ].some( ( x ) => K.hit( S.r0, V( S.sx + x, S.y + 0.2, S.r0z + S.rz + z ), V( 0, - 1, 0 ), /screw/ )?.p.y > S.y - 0.06 ) ) ) break; },
		pose( e, p ) { // the body turns about the knees, straight from there to the shoulders; the feet stay flat

			const D = e.D, S = e.S, R = D.thigh * 0.998, ky = D.ankle + D.shank * 0.998, A = V( 0, ky, 0 ), O2 = S.up.S, len = R + O2.y, th = ( y ) => Math.asin( clamp( ( y - A.y + O2.z * 0.9 ) / len, - 0.7, 0.7 ) ), top = th( S.y - D.chest - e.barR - S.off ); let low = th( S.y - S.arm ); const bz = A.z - Math.cos( top ) * ( R + S.touch - 0.05 ); for ( let n = 0; n < 4; n ++ ) { const lead = Math.abs( A.z - Math.cos( low ) * len - bz ); low = th( S.y - Math.sqrt( S.arm ** 2 - lead ** 2 ) ); }
			const t = lerp( low, top, p ), dir = V( 0, Math.sin( t ), - Math.cos( t ) ), hips = A.clone().addScaledVector( dir, R ), q = eul( - 90 + t / rad, 0, 0 ); S.bz = bz; e.m.userData.bar.position.set( 0, S.y, bz ); e.m.userData.r.position.z = bz - ( S.rz ?? 0 ); S.r0z = e.m.userData.r.position.z; e.m.updateMatrixWorld( true );
			return { hips, q, neck: [ lerp( 8, 4, p ) ], foot: SIDES.map( ( s, i ) => ( { p: V( sg( i ) * 0.11, 0, S.fz ?? 0 ), out: 4, pole: V( sg( i ) * 0.02, 1.4, 0.6 ) } ) ), hand: () => SIDES.map( ( s, i ) => ( { p: V( sg( i ) * S.gx, S.y, bz ), a: V( sg( i ), 0, 0 ), d: V( 0, 1, lerp( 0.1, 0.05, p ) ), pole: V( sg( i ) * 0.75, - 0.5, lerp( 0.4, 0.55, p ) ), scap: [ - 2, lerp( 9, - 13, p ) ], reach: 0.999 } ) ) };

		},
	},
	supermanarms: {
		...BODYWEIGHT.superman, label: 'Superman, arms only', phases: { press: 'Lift the arms, legs stay down', hold: '2 to 4 seconds, thumbs up, look down', lower: 'Lower slowly', pause: 'Relax' }, muscles: { traps: 0.8, rearDelts: 0.7, erectors: 0.6, rhomboids: 0.4 }, form: { height: deg( 'Chest lift', 2, 14, 8 ) },
		setup( e, f ) { BODYWEIGHT.superman.setup( e, { height: 8 } ); e.S.bend = f.height; },
		pose( e, p ) { const S = e.S, T = BODYWEIGHT.superman.pose( e, p ); return { ...T, spine: [ lerp( 0, - S.bend, p ) ], neck: [ lerp( S.nk, S.nk * 0.4 + 6, p ) ], foot: SIDES.map( ( s, i ) => ( { dir: e.thighDir( i, S.leg, 3 ), knee: 4, ankle: - 46 } ) ), hand: () => SIDES.map( ( s, i ) => ( { u: e.arm( i, lerp( S.arm[ 0 ], 172, p ), 60 ), elbow: 6, palm: V( - sg( i ), 0, 0 ), rest: true, fl: 0.8 } ) ) }; },
	},
};
