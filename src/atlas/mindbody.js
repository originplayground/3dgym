// Mind-body: two mat exercises from Pilates and four standing or supported yoga poses. Sources in src/coach/evidence.js.
import * as THREE from 'three';
import { V, eul, lerp, clamp, smooth, rad, SIDES } from './move.js';
import * as K from './kit.js';
import { midfoot, deg } from './standing.js';
import { matRig, supine, lieDown } from './floor.js';
import { along, toward } from './mobility.js';

const sg = ( i ) => i ? - 1 : 1, none = [], MAT = 0.018, O = V( 0, MAT, 0 ), UP = V( 0, 1, 0 ), X = V( 1, 0, 0 ), Y = V( 0, 1, 0 );
const wide = async () => { const m = K.mat( { l: 2.0, w: 0.8 } ), g = K.group( m ); m.rotation.y = Math.PI / 2; g.userData.top = MAT; return g; };

export const MINDBODY = {
	hundred: {
		label: 'Pilates hundred', group: 'Mind-body', kit: 'Mat', loads: none, cycle: true, period: 1.0, view: { az: 1.1, el: 0.16 }, grip: false, phases: { press: 'Small pulses with long arms', hold: 'Low back stays down', lower: 'Breathe in for 5, out for 5', pause: 'Raise the legs if the back lifts' }, muscles: { abs: 1, obliques: 0.7, hipFlexors: 0.8, quads: 0.5, lats: 0.35, frontDelts: 0.35 }, form: { legs: deg( 'Leg height', 40, 80, 55 ) }, rig: matRig,
		setup( e, f ) { const S = e.S; S.T = supine( e, MAT, 0, - 0.02 ); S.h = f.legs; lieSpine( e ); },
		pose( e, p ) { const S = e.S, T = S.T, w = Math.sin( 2 * Math.PI * p ); return { hips: T.hips, q: T.q, spine: [ 34 ], neck: [ 18 ], foot: SIDES.map( ( s, i ) => ( { dir: e.thighDir( i, S.h, - 1 ), knee: 2, ankle: - 34 } ) ), hand: () => SIDES.map( ( s, i ) => ( { world: true, u: V( sg( i ) * 0.10, 0.02 + 0.07 * w, 1 ), w: V( 0, 1, 0 ), elbow: 3, palm: V( 0, - 1, 0 ), rest: true, fl: 0.8 } ) ) }; },
	},
	onelegstretch: {
		label: 'Pilates one-leg stretch', group: 'Mind-body', kit: 'Mat', loads: none, cycle: true, period: 3.2, view: { az: 1.1, el: 0.16 }, grip: false, phases: { press: 'One knee in, one leg long', hold: 'Pelvis still, back down', lower: 'Change legs smoothly', pause: 'Head and shoulders stay up' }, muscles: { abs: 1, obliques: 0.75, hipFlexors: 0.75, quads: 0.5, hams: 0.3 }, form: { legs: deg( 'Long leg height', 25, 55, 38 ) }, rig: matRig,
		setup( e, f ) { const S = e.S; S.T = supine( e, MAT, 0, - 0.02 ); S.h = f.legs; S.r = [ 0.05, 0.05 ]; lieSpine( e, 0.011, - 116 ); /* the drawn back rounds further than the bones say while a knee is held in */ },
		ready( e ) { const S = e.S; for ( const i of [ 0, 1 ] ) S.r[ i ] = e.root( ( x ) => { S.r[ i ] = x; e.solve( { p: 0.15 } ); return e.clear( [ `palm${ 'LR'[ i ] }` ], [ 'shinL', 'thighL' ], S.n[ i ] ) + 0.003; }, 0.02, 0.13 ); },
		pose( e, p ) { const S = e.S, T = S.T, x = ( ( p % 1 ) + 1 ) % 1, bent = ( y ) => { y = ( ( y % 1 ) + 1 ) % 1; return y < 0.31 ? 1 : y < 0.5 ? 1 - smooth( y, 0.31, 0.5 ) : y < 0.81 ? 0 : smooth( y, 0.81, 1 ); }, b = [ bent( x ), 1 - bent( x ) ], h = b.map( ( v ) => lerp( S.h, 118, v ) ), k = b.map( ( v ) => lerp( 3, 122, v ) ), at = ( leg, i ) => { const own = leg === i, c = along( e, T.hips, T.q, leg, 118, 2, 122, 'shin', own ? 0.58 : 0.10 ), n = c.front.clone().addScaledVector( X, sg( i ) * 0.55 ).normalize(); return { p: c.p.addScaledVector( n, S.r[ own ? 0 : 1 ] ), n, d: toward( e, SIDES[ i ], c.p, i, own ? 0.25 : 0.6 ) }; };
			return { hips: T.hips, q: T.q, spine: [ 36 ], neck: [ 18 ], foot: SIDES.map( ( s, i ) => ( { dir: e.thighDir( i, h[ i ], 2 ), knee: k[ i ], ankle: - 34 } ) ), hand: () => SIDES.map( ( s, i ) => { const L = at( 0, i ), R = at( 1, i ), w = b[ 1 ], m = Math.sin( Math.PI * w ), n = L.n.clone().lerp( R.n, w ).normalize(), q = L.p.clone().lerp( R.p, w ).add( V( sg( i ) * 0.05 * m, 0.10 * m, - 0.04 * m ) ); ( S.n ??= [] )[ i ] = n; return { p: q, flat: n, ball: true, fl: 0.3, d: L.d.clone().lerp( R.d, w ), pole: V( sg( i ) * 0.9, 0.1, 0.4 ), scap: [ 0, 10 ], reach: 0.999 }; } ) }; },
	},
	downdog: {
		label: 'Downward-facing dog', group: 'Mind-body', kit: 'Mat', loads: none, view: { az: 1.1, el: 0.08 }, grip: false, still: 'hold', phases: { press: 'Straighten the legs, heels reach down', hold: 'Back long, head between the arms', lower: 'Soften the knees', pause: 'Push the floor away' }, muscles: { hams: 0.9, calves: 0.9, delts: 0.8, triceps: 0.6, serratus: 0.7, lats: 0.4, quads: 0.5 }, stretch: { hams: [ 0.9, 'LR', 2 ], calves: 0.9 }, form: { knee: deg( 'Start knee bend', 12, 26, 20 ) }, rig: async () => { const m = K.mat( { l: 2.0 } ), g = K.group( m ); g.userData.top = MAT; return g; },
		setup( e, f ) { const S = e.S, D = e.D; S.k = f.knee; S.u = e.probe( 172, 60 ); const s = 27 * rad; S.fz = - 0.52; S.top = V( 0, MAT + D.ankle + D.leg * 1.0006 * Math.cos( s ), S.fz + D.leg * 1.0006 * Math.sin( s ) ); S.reach = ( x ) => { S.R = S.u.S.y + D.arm * 0.985 + x; S.hz = S.top.z + Math.sqrt( S.R ** 2 - ( S.top.y - MAT - D.palm ) ** 2 ); }; S.reach( 0 ); S.x = D.hipX * 1.05; },
		ready( e ) { const S = e.S; S.reach( S.far = e.root( ( x ) => { S.reach( S.far = x ); e.solve( { p: 1 } ); return e.reading( () => 14 - e.angles().R.elbow ); }, - 0.01, 0.10 ) ); }, // long arms, hands as far from the hips as they go
		pose( e, p ) { // hands and feet stay put: the hips travel on an arc about the hands, arms and back in one line

			const D = e.D, S = e.S, H = V( 0, MAT + D.palm, S.hz ), t = 1 - p, y = S.top.y - 0.014 * t * t * S.k / 20, /* squared: the last degrees of a knee hardly lift the hips */ a = Math.asin( clamp( ( y - H.y ) / S.R, - 1, 1 ) ), hips = V( 0, y, H.z - S.R * Math.cos( a ) ), pitch = 90 + a / rad - 5;
			return { hips, q: eul( pitch, 0, 0 ), spine: [ 2 ], neck: [ 4 ], foot: SIDES.map( ( s, i ) => ( { p: V( sg( i ) * S.x, MAT, S.fz ), out: 0, pitch: 20 * smooth( t, 0, 0.6 ), free: t > 0.02, pole: V( sg( i ) * 0.02, - 0.2, 1 ) } ) ), hand: () => SIDES.map( ( s, i ) => ( { p: V( sg( i ) * D.shX * 1.02, MAT, S.hz + 0.03 ), flat: UP, d: V( sg( i ) * 0.03, 0, 1 ), pole: V( sg( i ) * 1, 0.2, - 0.3 ), scap: [ 4, 4 ], reach: 0.999 } ) ) };

		},
	},
	warrior2: {
		label: 'Warrior II', group: 'Mind-body', kit: 'Mat', loads: none, view: { az: 0.3, el: 0.06 }, grip: false, still: 'hold', phases: { press: 'Bend the front knee over the ankle', hold: 'Arms level, back foot pressed down', lower: 'Straighten the front leg', pause: 'Turn the feet, change sides' }, muscles: { quads: 1, glutes: 0.7, gluteMed: 0.8, adductors: 0.7, delts: 0.7, abs: 0.4 }, form: { bend: deg( 'Front knee bend', 40, 67, 65 ) }, rig: wide,
		setup( e, f ) { const S = e.S, D = e.D; S.yaw = 19; S.k = f.bend; S.out = [ 82, - 6 ]; // the front shin upright at the end, the back leg long

			const kn = f.bend * rad, y = D.ankle + D.shank + D.thigh * Math.cos( kn ), c = Math.cos( S.yaw * rad ) * D.hipX, s = Math.sin( S.yaw * rad ) * D.hipX; S.y1 = MAT + y; S.f0 = V( 0.42, MAT, 0 ); S.x1 = S.f0.x - D.thigh * Math.sin( kn ) - c; const back = Math.sqrt( ( D.leg * 0.997 ) ** 2 - ( y - D.ankle ) ** 2 ); S.f1 = V( S.x1 - c - Math.sqrt( back ** 2 - 0.03 ** 2 ), MAT, - 0.02 ); S.z = - 0.02; void s;
			const w = ( S.f0.x - S.f1.x ) / 2; S.x0 = ( S.f0.x + S.f1.x ) / 2; S.y0 = MAT + D.ankle + Math.sqrt( ( D.leg * 0.99 ) ** 2 - ( w - c ) ** 2 - 0.07 ** 2 ); },
		pose( e, p ) { const S = e.S, yaw = S.yaw, hy = Math.min( lerp( S.y0, S.y1, p ), 9 ), x = lerp( S.x0, S.x1, p ); return { hips: V( x, hy, S.z ), q: eul( 0, yaw, 0 ), spine: [ 2, 0, - 12 ], neck: [ 0, 58 * smooth( p, 0, 0.6 ), 0 ], foot: [ { p: S.f0, out: S.out[ 0 ], pole: V( 1.2, 0.6, 0.12 ) }, { p: S.f1, out: S.out[ 1 ], pole: V( - 0.6, 0.6, 0.9 ) } ], hand: () => SIDES.map( ( s, i ) => ( { world: true, u: V( sg( i ), lerp( - 0.5, 0, smooth( p, 0, 0.6 ) ), 0 ), w: V( 0, 0, 1 ), elbow: 3, palm: V( 0, - 1, 0 ), rest: true, fl: 0.8 } ) ) }; },
	},
	tree: {
		label: 'Tree pose', group: 'Mind-body', kit: 'Mat', loads: none, view: { az: 0.2, el: 0.04 }, grip: false, still: 'balance', phases: { press: 'Turn the leg out, foot to the calf', hold: 'Root down, grow tall', lower: 'Lower with control', pause: 'Both feet down, switch' }, muscles: { gluteMed: 1, glutes: 0.5, calves: 0.7, quads: 0.5, abs: 0.4, adductors: 0.4 }, form: {}, rig: matRig,
		setup( e ) { const S = e.S, D = e.D; S.x = D.hipX * 0.7; S.gap = 0.05; S.h = 0.60; S.b = new THREE.Quaternion().setFromRotationMatrix( new THREE.Matrix4().makeBasis( V( 0, 0.27, 0.963 ), V( - 1, 0, 0 ), V( 0, - 0.963, 0.27 ) ) ); },
		ready( e ) { const S = e.S; S.gap = e.root( ( x ) => { S.gap = x; e.solve( { p: 1 } ); return e.clear( [ 'footR' ], [ 'shinL', 'thighL' ], V( - 1, 0, 0 ) ) + 0.003; }, 0.02, 0.24 ); S.hz = e.root( ( x ) => { S.hz = x; e.solve( { p: 1 } ); return e.clear( [ 'palmL' ], [ 'palmR' ], X ) + 0.002; }, - 0.02, 0.03 ); },
		pose( e, p ) { const D = e.D, S = e.S, u = smooth( p, 0, 0.9 ), hy = MAT + D.ankle + D.leg * 0.9965, hips = V( lerp( 0, S.x, smooth( p, 0, 0.3 ) ), hy, 0.01 ), a0 = V( - D.hipX * 1.1, MAT + D.ankle, 0 ), a1 = V( D.hipX * 1.02 - S.gap, MAT + D.ankle + D.shank * S.h + 0.09, 0.0 ), at = a0.clone().lerp( a1, u ).add( V( - 0.12, 0.02, 0.06 ).multiplyScalar( Math.sin( Math.PI * u ) ) ), f = e.footQ( 'R', 0 ), q = f.clone().slerp( S.b.clone().multiply( f ), smooth( p, 0.05, 0.85 ) );
			return { hips, q: eul( 0, 0, 0 ), foot: [ { p: V( D.hipX * 1.02, MAT, 0 ), out: 4 }, p < 0.001 ? { p: V( - D.hipX * 1.1, MAT, 0 ), out: 4 } : { at, q, pole: V( lerp( - 0.1, - 1, smooth( p, 0, 0.5 ) ), 0.2, lerp( 1, 0.75, u ) ), free: true } ], hand: () => SIDES.map( ( s, i ) => ( { p: V( sg( i ) * ( S.hz ?? 0 ) + hips.x, hips.y + D.trunk * 0.74, D.chest + 0.10 ), flat: V( sg( i ), 0, 0 ), d: V( 0, 1, 0.35 ), pole: V( sg( i ), - 0.9, - 0.15 ), scap: [ 0, 2 ] } ) ) }; },
	},
	chairpose: {
		label: 'Chair pose', group: 'Mind-body', kit: 'Mat', loads: none, view: { az: 0.95, el: 0.05 }, grip: false, still: 'hold', phases: { press: 'Sit back, arms reach up', hold: 'Weight in the heels, long back', lower: 'Stand up tall', pause: 'Arms down, breathe' }, muscles: { quads: 1, glutes: 0.7, erectors: 0.6, delts: 0.6, traps: 0.4, calves: 0.4, abs: 0.35 }, form: { depth: deg( 'Knee bend', 45, 120, 114 ) }, rig: matRig,
		setup( e, f ) { const S = e.S, D = e.D; S.f = e.plant( { stance: 0.72, toes: 3 } ).map( ( x ) => ( { ...x, p: x.p.clone().setY( MAT ) } ) ); const at = ( k ) => MAT + D.ankle + Math.sqrt( D.thigh ** 2 + D.shank ** 2 + 2 * D.thigh * D.shank * Math.cos( k * rad ) - ( S.f[ 0 ].p.x - D.hipX ) ** 2 ); S.top = at( 5 ); S.low = at( f.depth ); S.o = { foot: S.f[ 0 ], ratio: 1.15, over: V( 0, D.trunk * 0.85, 0.05 ), z: midfoot( e ) }; },
		ready( e ) { const S = e.S; S.in = e.root( ( x ) => { S.in = x; e.solve( { p: 1 } ); return e.angles().L.kneeLine; }, - 0.6, 0.9 ); },
		pose( e, p ) { const S = e.S, r = e.squat( { ...S.o, y: lerp( S.top, S.low, p ) } ); return { hips: r.hip, q: eul( r.lean, 0, 0 ), neck: [ - r.lean * 0.35 ], foot: S.f.map( ( f, i ) => { const pole = e.kneeOut( f, i ); pole.x += sg( i ) * ( S.in ?? 0 ) * p; return { ...f, pole }; } ), hand: () => SIDES.map( ( s, i ) => ( { u: e.arm( i, lerp( 8, 166, p ), lerp( 40, 74, p ) ), elbow: 4, palm: V( - sg( i ), 0, 0 ), rest: true, fl: 0.7 } ) ) }; },
	},
};
/** Lying with the head and shoulder blades up: the low back and buttocks carry the body. */
function lieSpine( e, sink = 0.010, most = - 104 ) { const S = e.S, T = S.T; for ( let n = 0; n < 3; n ++ ) { T.hips.y = e.press( ( x ) => { T.hips.y = x; }, 0.05, 0.24, 'seat', { o: O, sink: 0.012 } ); let a = - 78; a = e.press( ( x ) => { a = x; T.q = eul( x, 0, 0 ); }, most, - 70, 'back', { o: O, sink } ); T.q = eul( a, 0, 0 ); } }
void lieDown; void Y;
