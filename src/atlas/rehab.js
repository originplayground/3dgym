// Rehabilitation: the exercises of the AAOS conditioning programs and joint-replacement guides and of NHS physiotherapy leaflets. Sources, with their exact words, in src/coach/evidence.js.
import * as THREE from 'three';
import { V, eul, lerp, clamp, smooth, rad, SIDES } from './move.js';
import * as K from './kit.js';
import { midfoot, deg } from './standing.js';
import { FLOOR, matRig, supine, lieDown, hook, beside, lieSide, through } from './floor.js';
import { along } from './mobility.js';
import { rail, front, oneLeg, touch, hipY, seat } from './balance.js';

const sg = ( i ) => i ? - 1 : 1, none = [], MAT = 0.018, UP = V( 0, 1, 0 ), X = V( 1, 0, 0 ), O = V( 0, MAT, 0 ), BACK = V( 0, 0, - 1 ), R = 0.016;
const SHOULDER = 'Shoulder rehab', NECK = 'Back & neck rehab', KNEE = 'Hip & knee rehab', FOOT = 'Ankle rehab';
const sideMat = async () => { const g = await matRig(); g.children[ 0 ].rotation.y = Math.PI / 2; return g; }, plain = async () => K.group( K.mat( { l: 0.01, w: 0.01, h: 0.001 } ) );
const wallRig = async () => { const w = K.wall(), g = K.group( w ); w.rotation.y = Math.PI; w.position.z = 0.05; return g; };
const hangs = ( i, elbow = 14 ) => ( { u: V( sg( i ) * 0.15, - 1, 0.04 ), w: V( - sg( i ) * 0.2, 0, 1 ), elbow, palm: V( - sg( i ), 0, - 0.15 ), rest: true } );

/** Sitting tall on a firm chair that fits: thighs level, feet flat under the knees, hands resting on the thighs. */
function sitSetup( e ) { const c = e.m.userData.chair, D = e.D, S = e.S; c.position.set( 0, 0, 0 ); c.scale.y = clamp( ( D.ankle + D.shank - 0.075 ) / 0.45, 0.8, 1.3 ); S.top = 0.45 * c.scale.y; S.sit = 0.09; S.z = 0.20; S.arm = 14; S.in = 0.12; }
function sitDown( e, laps = [ 0, 1 ] ) {

	const S = e.S; S.sit = e.press( ( x ) => { S.sit = x; }, 0.03, 0.18, 'seat thigh', { o: V( 0, S.top, 0 ), sink: 0.014 } ); if ( ! laps.length ) return;
	for ( let n = 0; n < 3; n ++ ) { e.solve( { p: 0 } ); const P = e.h.pose, s = SIDES[ laps[ 0 ] ]; S.in = clamp( S.in + sg( laps[ 0 ] ) * ( P.at( `wrist.${ s }` ).x - P.at( `lowerleg01.${ s }` ).x ) / e.D.fore, - 0.2, 0.6 ); }
	const s = SIDES[ laps[ 0 ] ]; S.arm = e.root( ( x ) => { S.arm = x; e.solve( { p: 0 } ); return e.over( [ `palm${ s }`, `f2${ s }`, `f3${ s }`, `f4${ s }` ], [ `thigh${ s }`, `seat${ s }`, `shin${ s }` ] ) + 0.003; }, - 6, 40 );

}
const lap = ( e, i ) => ( { world: true, u: V( sg( i ) * 0.16, - Math.cos( e.S.arm * rad ), Math.sin( e.S.arm * rad ) ), w: V( - sg( i ) * e.S.in, 0.6, 1 ), elbow: 58, palm: V( - sg( i ) * 0.15, - 0.7, 0 ), rest: true, fl: 0.6 } );
const seated = ( e ) => { const D = e.D, S = e.S; return { hips: V( 0, S.top + S.sit, S.z ), q: eul( 0, 0, 0 ), foot: SIDES.map( ( s, i ) => ( { p: V( sg( i ) * D.hipX * 1.15, 0, S.z + Math.sqrt( Math.max( 0.01, D.thigh ** 2 - ( S.top + S.sit - D.ankle - D.shank * 0.995 ) ** 2 ) ) * 0.995 - 0.015 ), out: 5, pole: V( sg( i ) * 0.04, 0.6, 1.2 ) } ) ), hand: () => SIDES.map( ( s, i ) => lap( e, i ) ) }; };
/** Lying on the back, one leg working on the left, the other knee bent with the foot flat. */
function backSetup( e, z = - 0.12 ) { const T = e.S.T = supine( e, MAT, 0, z ); e.S.fz = T.hips.z + hook( e, T.hips.y, 90, MAT ); lieDown( e, O ); return T; }
const backPose = ( e, left ) => { const S = e.S, T = S.T; return { hips: T.hips, q: T.q, spine: [ 2 ], neck: [ S.neck ?? 6 ], foot: [ left, { p: V( - 0.11, MAT, S.fz ), out: 4, pole: V( - 0.05, 1.6, 0.4 ) } ], hand: () => beside( e, T.hips, T.q ) }; };
/** On the left side with the head on a pillow and the left arm free to work. */
function sidePillow( e ) { const S = e.S, k = { o: O, side: 'L' }, pil = e.m.userData.pillow; S.head = 0; for ( let n = 0; n < 3; n ++ ) { S.hy = e.press( ( x ) => { S.hy = x; }, 0.08, 0.30, 'seat thigh', { ...k, sink: 0.012 } ); S.tilt = e.press( ( x ) => { S.tilt = x; }, - 14, 26, 'back upper', { ...k, sink: 0.012 } ); S.abd = e.root( ( x ) => { S.abd = x; e.solve( { p: 0 } ); return - e.low( 'foot shin', UP, O, 'L' ) - 0.004; }, - 20, 20 ); }
	e.solve( { p: 0 } ); const h = Math.max( 0.04, e.low( 'head', UP, O ) + 0.006 ), P = e.h.pose.at( 'head' ); pil.scale.y = h / pil.userData.h; pil.position.set( P.x + 0.145, MAT + h / 2, P.z + 0.02 ); }

export const REHAB = {
	// ---- shoulder and arm
	codman: {
		label: 'Pendulum swing', group: SHOULDER, kit: 'Table or counter', loads: none, view: { az: 1.0, el: 0.07 }, grip: false, time: { up: 1.1, hold: 0, down: 1.1, pause: 0 }, phases: { press: 'Swing gently forward', hold: 'Arm heavy, shoulder relaxed', lower: 'And back', pause: 'Let it hang' }, muscles: { rotatorCuff: 0.3, erectors: 0.4, hams: 0.3 }, form: { swing: deg( 'Swing', 6, 20, 13 ) }, rig: async () => K.group( K.box( { h: 0.72, w: 0.6, l: 0.5 } ) ),
		setup( e, f ) { const S = e.S, D = e.D, b = e.m.children[ 0 ]; S.a = f.swing; S.lean = 52; const L = e.lean( { lean: S.lean, knee: 14, over: V( 0, D.trunk * 0.62, 0 ), z: midfoot( e ) } ); S.hip = L.hip; const sh = e.on( S.hip, S.lean, V( 0, D.trunk, 0 ) ), h = clamp( sh.y - D.arm * 0.86, 0.45, 1.0 ); S.h = h; S.hz = sh.z + 0.12; b.scale.y = h / 0.72; b.position.set( - D.shX - 0.23, h / 2, S.hz + 0.17 ); },
		pose( e, p ) { const S = e.S, D = e.D, a = lerp( - S.a, S.a, p ) * rad; return { hips: S.hip, q: eul( S.lean, 0, 0 ), spine: [ 0 ], neck: [ - 6 ], foot: e.plant( { stance: 0.9, toes: 6 } ), hand: () => [ { world: true, u: V( 0.02, - Math.cos( a ), Math.sin( a ) ), w: V( - 0.1, 0.1, 1 ), elbow: 4, palm: V( - 1, 0, 0 ), palmWorld: true, rest: true, scap: [ 0, 6 ] }, { p: V( - D.shX - 0.04, S.h, S.hz ), flat: UP, d: V( 0.1, 0, 1 ), pole: V( - 0.7, 0.1, - 0.5 ), scap: [ 2, 0 ] } ] }; },
	},
	crossarm: {
		label: 'Cross-body shoulder stretch', group: SHOULDER, kit: 'No equipment', loads: none, view: { az: 0.9, el: 0.1 }, grip: false, still: 'hold', phases: { press: 'Draw the arm across your chest', hold: 'Hold 30 seconds, shoulder down', lower: 'Ease off', pause: 'Switch arms' }, muscles: { rearDelts: 1, rotatorCuff: 0.7, rhomboids: 0.4 }, stretch: { rearDelts: [ 1, 'L' ], rotatorCuff: [ 0.7, 'L' ], rhomboids: [ 0.4, 'L' ] }, form: { across: deg( 'Across the chest', 108, 122, 119 ) }, rig: plain,
		setup( e, f ) { const S = e.S; S.a = f.across; S.r = 0.05; },
		ready( e ) { const S = e.S; S.r = e.root( ( x ) => { S.r = x; e.solve( { p: 1 } ); return e.clear( [ 'palmR' ], [ 'upperL', 'foreL' ], S.n ) + 0.003; }, 0.02, 0.11 ); },
		pose( e, p ) { const S = e.S, D = e.D, f = e.plant( { stance: 0.9, toes: 8 } ), pl = lerp( 101, S.a, p ), el = 84, u = e.arm( 0, el, pl ); return { hips: V( 0, e.tall( f[ 0 ] ), 0.01 ), q: eul( 0, 0, 0 ), foot: f, hand: () => { // the helping hand holds the upper arm, just above the elbow and never on it

			const sh = V( D.shX, 0, 0 ).add( e.h.pose.at( 'upperarm01.L' ).clone().setX( 0 ) ), c = e.h.pose.at( 'upperarm01.L' ).clone().addScaledVector( u, D.upper * 0.80 ), out = V( u.z, 0, - u.x ).normalize(), n = S.n = out.multiplyScalar( 1 ).add( V( 0, - 0.35, 0 ) ).addScaledVector( u, - n0( u, out ) ).normalize(); void sh;
			return [ { u, w: V( - 0.6, 0.35, - 0.1 ), elbow: 14, palm: V( 0, - 1, 0.2 ), rest: true, scap: [ - 2, lerp( 6, 14, p ) ] }, { p: c.addScaledVector( n, S.r ), flat: n, ball: true, fl: 0, d: V( 0.55, 1, 0.1 ), pole: V( - 0.75, - 0.55, 0.25 ), scap: [ 0, 10 ], reach: 0.999 } ]; } }; },
	},
	sleeper: {
		label: 'Sleeper stretch', group: SHOULDER, kit: 'Mat, pillow', loads: none, view: { az: 2.9, el: 0.45 }, grip: false, still: 'hold', phases: { press: 'Press the forearm down gently', hold: 'Stop at the first stretch, hold 30 seconds', lower: 'Let it come back up', pause: 'Relax' }, muscles: { rotatorCuff: 1, rearDelts: 0.6 }, stretch: { rotatorCuff: [ 1, 'L' ], rearDelts: [ 0.6, 'L', 2 ] }, form: { turn: deg( 'Rotation', 25, 50, 42 ) }, rig: async () => { const g = await sideMat(), p = K.pillow( { w: 0.34, h: 0.10, l: 0.46 } ); g.add( p ); g.userData.pillow = p; return g; },
		setup( e, f ) { Object.assign( e.S, { a: f.turn, hy: 0.2, tilt: 0, abd: 0, head: 0, pt: - 0.05, r: 0.05 } ); },
		ready( e ) { const S = e.S; sidePillow( e ); S.pt = e.press( ( x ) => { S.pt = x; }, - 0.5, 0.35, 'upper', { o: O, sink: 0.010, side: 'L' } ); S.r = e.root( ( x ) => { S.r = x; e.solve( { p: 1 } ); return e.clear( [ 'palmR' ], [ 'foreL' ], S.n ) + 0.003; }, 0.015, 0.09 ); },
		pose( e, p ) { const S = e.S, D = e.D, q = new THREE.Quaternion().setFromAxisAngle( V( 0, 0, 1 ), - 90 * rad ), r = lerp( 4, S.a, p ) * rad, f = V( - Math.sin( r ), Math.cos( r ), 0 ), u = V( 0, S.pt, 1 ).normalize(); return { hips: V( - 0.1, S.hy, 0 ), q, spine: [ 0, S.tilt * 1.7 ], neck: [ 0, 0, S.head ], foot: [ { dir: e.thighDir( 0, 40, S.abd ), knee: 72, ankle: 0 }, { dir: e.thighDir( 1, 46, - 5 ), knee: 78, ankle: 0 } ], hand: () => { const n = S.n = V( Math.cos( r ), Math.sin( r ), 0 ), c = e.h.pose.at( 'upperarm01.L' ).clone().addScaledVector( u, D.upper ).addScaledVector( f, D.fore * 0.70 ); return [ { world: true, u, w: f, elbow: 90, palm: n.clone().negate(), rest: true, fl: 0.5, scap: [ 0, 8 ] }, { p: c.addScaledVector( n, S.r ), flat: n, ball: true, fl: 0.35, d: V( 0, 0, 1 ).addScaledVector( f, - 1.3 ), pole: V( 0.2, 0.8, - 0.45 ), scap: [ 0, 8 ], reach: 0.999 } ]; } }; },
	},
	wallslide: {
		label: 'Forearm wall slide', group: SHOULDER, kit: 'Wall', loads: none, view: { az: 1.75, el: 0.05, dist: 4.6, at: [ 0, 1.1, - 0.4 ] }, grip: false, phases: { press: 'Slide up, press lightly into the wall', hold: 'Reach, ribs down', lower: 'Slide down slowly', pause: 'Elbows under the shoulders' }, muscles: { serratus: 1, traps: 0.7, frontDelts: 0.6, rotatorCuff: 0.5, abs: 0.3 }, form: { height: deg( 'Arm height', 115, 150, 142 ) }, rig: wallRig,
		setup( e, f ) { const S = e.S; S.a = f.height; S.l = [ 2, 3, 4 ]; S.z = - 0.36; S.t = 0; },
		ready( e ) { const S = e.S, k = { n: BACK, o: V(), sink: 0.003 }; S.t = e.root( ( x ) => { S.t = x; e.solve( { p: 0 } ); return e.low( 'palm f5', BACK, O ) - e.low( 'fore', BACK, O ); }, 0.16, - 0.04 ); S.z = e.press( ( x ) => { S.z = x; }, - 0.7, - 0.1, 'fore palm f5', k ); for ( const j of [ 1, 2 ] ) S.l[ j ] = e.press( ( x ) => { S.l[ j ] = x; }, - 2, 14, 'fore palm f5', { ...k, p: j / 2 } ); },
		pose( e, p ) { const S = e.S, D = e.D, a = through( S.l, p ), l = D.leg * 0.998, el = lerp( 80, S.a, p ), u = SIDES.map( ( s, i ) => V( sg( i ) * lerp( 0.02, 0.16, p ), - Math.cos( el * rad ), Math.sin( el * rad ) ).normalize() ), up = ( i ) => V( sg( i ) * lerp( 0.02, 0.14, p ), 1, - S.t ).normalize(); return { hips: V( 0, D.ankle + l * Math.cos( a * rad ), S.z + l * Math.sin( a * rad ) ), q: eul( a, 0, 0 ), neck: [ - a - 6 * p ], foot: e.plant( { stance: 0.8, toes: 4, z: S.z } ), hand: () => SIDES.map( ( s, i ) => ( { world: true, u: u[ i ], w: up( i ), elbow: Math.acos( u[ i ].dot( up( i ) ) ) / rad, palm: V( - sg( i ), 0, 0 ), rest: true, fl: 0.8, scap: [ 0, lerp( 6, 8, p ) ] } ) ) }; },
	},
	traprise: {
		...FLOOR.onearmrow, label: 'Bent-over trapezius raise', group: SHOULDER, view: { az: - 0.55, el: 0.12, dist: 5.4 }, kit: 'Bench, light dumbbell', loads: [ 1, 2, 2.5, 5 ], start: { male: 2.5, female: 1 }, phases: { press: 'Raise to shoulder height, thumb up', hold: 'Shoulder blade back and down', lower: 'Lower to a count of 5', pause: 'Let it hang' }, time: { up: 1.6, hold: 0.8, down: 5, pause: 0.6 }, muscles: { traps: 1, rearDelts: 0.8, rotatorCuff: 0.6, rhomboids: 0.6 }, form: {},
		pose( e, p ) { const T = FLOOR.onearmrow.pose( e, 0 ), hand = T.hand, a = lerp( 76, 0, p ) * rad, t = smooth( p, 0, 1 ); return { ...T, hand: () => { const h = hand(); h[ 0 ] = { u: V( lerp( 0.06, 0.94, t ), - 0.24 * ( 1 - t ) + 0.34 * t, Math.max( 0.06, Math.sin( a ) ) * lerp( 1, 0.9, t ) ), w: V( 0, 0.6, 1 ).lerp( V( 0, 1, 0.3 ), t ), elbow: 7, palm: V( - 1, 0, 0 ).lerp( V( - 0.3, 1, 0 ), t ), scap: [ 0, lerp( 8, - 8, p ) ] }; return h; } }; },
	},
	wristlower: {
		label: 'Slow wrist lowering', group: SHOULDER, kit: 'Chair, table, light dumbbell', loads: [ 1, 2, 2.5, 5 ], unit: 'kg', start: { male: 2, female: 1 }, view: { az: 0.85, el: 0.16, dist: 3.4, at: [ 0.1, 0.8, 0.3 ] }, barR: R, startsTop: true, time: { up: 1.2, hold: 0.6, down: 4, pause: 0.4 }, phases: { lower: 'Lower slowly, count of 4', pause: 'All the way down', press: 'Lift with the help of the other hand', hold: 'Palm down, wrist up' }, muscles: { forearms: 1 }, form: { up: deg( 'Start height', 20, 45, 34 ) },
		async rig( h, load ) { const c = K.chair( { r: R } ), d = await K.dumbbell( load ), t = K.box( { h: 0.7, w: 0.24, l: 0.42 } ), g = K.group( c, d, t ); g.userData = { chair: c, d: [ d ], table: t }; return g; },
		setup( e, f ) { sitSetup( e ); const S = e.S, D = e.D; S.a = f.up; S.u = 18; S.out = 0.42; },
		ready( e ) { const S = e.S, t = e.m.userData.table; sitDown( e, [ 1 ] ); e.solve( { p: 1 } ); const P = e.h.pose, E = P.at( 'lowerarm01.L' ), W = P.at( 'wrist.L' ), y = e.low( 'fore', UP, V(), 'L' ) + 0.004, l = W.z - E.z + 0.02; t.scale.set( 1, y / 0.7, l / 0.42 ); t.position.set( ( E.x + W.x ) / 2 + 0.03, y / 2, W.z - 0.035 - l / 2 ); },
		pose( e, p ) { const S = e.S, T = seated( e ), u = V( S.out, - Math.cos( S.u * rad ), Math.sin( S.u * rad ) ).normalize(), w = V( 0.04, 0, 1 ); return { ...T, neck: [ 12, 14 ], hand: () => [ { world: true, u, w, elbow: Math.acos( clamp( u.dot( w.clone().normalize() ), - 1, 1 ) ) / rad, palm: V( 0, - 1, 0 ), palmWorld: true, ext: lerp( - 42, S.a, p ) }, { ...lap( e, 1 ), fl: 0.6 } ], after: () => { e.carry( e.m.userData.d[ 0 ], 0 ); e.openHand( 'R', 0.6 ); e.gripping[ 1 ] = false; } }; },
	},
	// ---- neck, back
	chintuck: {
		label: 'Chin tuck', group: NECK, kit: 'Chair', loads: none, view: { az: 1.45, el: 0.04, dist: 2.7, at: [ 0, 1.05, 0.2 ] }, grip: false, still: 'hold', time: { up: 1.4, hold: 5, down: 1.4, pause: 1 }, phases: { press: 'Slide the head straight back', hold: 'Double chin, eyes level, 5 seconds', lower: 'Release', pause: 'Relax the jaw' }, muscles: { neckFlexors: 1, traps: 0.3 }, form: { back: deg( 'Chin tuck', 8, 18, 15 ) }, rig: seat,
		setup( e, f ) { sitSetup( e ); e.S.a = f.back; }, ready( e ) { sitDown( e ); }, pose( e, p ) { return { ...seated( e ), neck: [ lerp( 0, 2, p ), 0, 0, lerp( - 9, e.S.a, p ) ], free: 0 }; },
	},
	neckturn: {
		label: 'Neck turn', group: NECK, kit: 'Chair', loads: none, view: { az: 0.35, el: 0.05, dist: 2.7, at: [ 0, 1.05, 0.1 ] }, grip: false, still: 'hold', time: { up: 1.8, hold: 5, down: 1.8, pause: 1 }, phases: { press: 'Turn the head slowly', hold: 'As far as comfortable, 5 seconds', lower: 'Back to the front', pause: 'Then the other side' }, muscles: { neckTurn: 1, levator: 0.4 }, stretch: { neckTurn: [ 1, 'L' ] }, form: { turn: deg( 'Turn', 35, 70, 60 ) }, rig: seat,
		setup( e, f ) { sitSetup( e ); e.S.a = f.turn; }, ready( e ) { sitDown( e ); }, pose( e, p ) { return { ...seated( e ), neck: [ 0, e.S.a * p, 0 ], free: 0 }; },
	},
	pelvictilt: {
		label: 'Pelvic tilt', group: NECK, kit: 'Mat, folded towel', loads: none, view: { az: 1.2, el: 0.12 }, grip: false, time: { up: 1.4, hold: 1.5, down: 1.4, pause: 0.6 }, phases: { press: 'Flatten the low back to the floor', hold: 'Belly drawn in, breathe', lower: 'Release slowly', pause: 'Natural curve' }, muscles: { abs: 1, obliques: 0.5, glutes: 0.4 }, form: { tilt: deg( 'Pelvic tilt', 5, 11, 9 ) }, rig: padMat,
		setup( e, f ) { const T = e.S.T = supine( e, MAT, 0, 0.05 ), S = e.S; S.a = f.tilt; S.y = [ 0, 0, 0 ]; S.sp = [ - 9, 0, 6 ]; S.t = 0; S.fz = T.hips.z + hook( e, T.hips.y, 92, MAT ); lieDown( e, O ); },
		ready( e ) { const S = e.S; for ( let n = 0; n < 2; n ++ ) for ( const j of [ 0, 1, 2 ] ) { S.y[ j ] = e.press( ( x ) => { S.y[ j ] = x; }, - 0.05, 0.06, 'seat', { p: j / 2, o: O, sink: 0.010 } ); S.sp[ j ] = e.root( ( x ) => { S.sp[ j ] = x; e.solve( { p: j / 2 } ); return - e.low( 'back', UP, O ) - 0.010; }, - 24, 30 ); } headPad( e ); },
		pose( e, p ) { const S = e.S, T = S.T, t = lerp( - S.a * 0.6, S.a, p ); return { hips: T.hips.clone().add( V( 0, through( S.y, p ), 0 ) ), q: T.q.clone().multiply( eul( - t, 0, 0 ) ), spine: [ through( S.sp, p ) ], neck: [ S.nk ? through( S.nk, p ) : S.neck ?? 6 ], breath: 0.3, foot: SIDES.map( ( s, i ) => ( { p: V( sg( i ) * 0.12, MAT, S.fz ), out: 4, pole: V( sg( i ) * 0.08, 1.6, 0.4 ) } ) ), hand: () => beside( e, T.hips, T.q ) }; },
	},
	kneeroll: {
		label: 'Knee rolls', group: NECK, kit: 'Mat, folded towel', loads: none, view: { az: 0.75, el: 0.3 }, grip: false, time: { up: 2, hold: 0.8, down: 2, pause: 0.4 }, phases: { press: 'Lower both knees to one side', hold: 'Shoulders stay down', lower: 'Back to the middle', pause: 'Then the other side' }, muscles: { obliques: 1, erectors: 0.5 }, stretch: { obliques: 1 }, form: { roll: deg( 'Roll', 15, 42, 36 ) }, rig: padMat,
		setup( e, f ) { const T = e.S.T = supine( e, MAT, 0, 0.05 ), S = e.S; S.a = f.roll; S.y = [ 0, 0, 0 ]; S.f = [ [ 0, 0, 0 ], [ 0, 0, 0 ] ]; S.fz = T.hips.z + hook( e, T.hips.y, 100, MAT ); lieDown( e, O ); },
		ready( e ) { const S = e.S; for ( const j of [ 1, 2 ] ) S.y[ j ] = e.press( ( x ) => { S.y[ j ] = x; }, - 0.05, 0.08, 'seat', { p: j / 2, o: O, sink: 0.012 } ); for ( const i of [ 0, 1 ] ) for ( const j of [ 0, 1, 2 ] ) S.f[ i ][ j ] = e.press( ( x ) => { S.f[ i ][ j ] = x; }, - 0.06, 0.08, 'foot', { p: j / 2, o: O, sink: 0.003, side: 'LR'[ i ] } ); headPad( e ); },
		pose( e, p ) { const S = e.S, D = e.D, T = S.T, r = S.a * p, pel = r * 0.5, turn = new THREE.Quaternion().setFromAxisAngle( V( 0, 0, 1 ), - r * 0.62 * rad ), hips = T.hips.clone().add( V( 0, through( S.y, p ), 0 ) ); return { hips, q: T.q.clone().multiply( eul( 0, pel, 0 ) ), spine: [ 2, 0, - pel ], neck: [ S.nk ? through( S.nk, p ) : S.neck ?? 6 ], foot: SIDES.map( ( s, i ) => { const [ A, q ] = e.ankleAt( { p: V( sg( i ) * 0.055 + 0.03 * p, MAT + through( S.f[ i ], p ), S.fz ), out: 2 }, i ); return { at: A, q: turn.clone().multiply( q ), pole: V( Math.sin( r * rad ) * 1.6, Math.cos( r * rad ) * 1.6, 0.4 ) }; } ), hand: () => SIDES.map( ( s, i ) => { const y = T.hips.clone().add( V( 0, D.trunk, 0 ).applyQuaternion( T.q ) ); return { p: V( sg( i ) * 0.42, MAT, y.z + D.arm * 0.80 ), flat: UP, d: V( sg( i ) * 0.4, 0, 1 ), pole: V( sg( i ) * 0.6, 0.15, - 0.6 ) }; } ) }; },
	},
	// ---- hip and knee
	pronehipext: {
		label: 'Prone hip extension', group: KNEE, kit: 'Mat, pillow', loads: none, view: { az: 1.1, el: 0.14 }, grip: false, time: { up: 1.4, hold: 0.8, down: 5, pause: 0.6 }, phases: { press: 'Knee bent, lift the thigh', hold: 'Hips stay down, back still', lower: 'Lower to a count of 5', pause: 'Relax' }, muscles: { glutes: 1, hams: 0.4, erectors: 0.35 }, form: { lift: deg( 'Hip lift', 6, 14, 11 ) }, rig: async () => { const g = await matRig(), p = K.pillow( { w: 0.44, h: 0.055, l: 0.24 } ); g.children[ 0 ].position.z = 0.05; g.add( p ); g.userData.pillow = p; p.position.set( 0, MAT + 0.0275, 0 ); return g; },
		setup( e, f ) { const S = e.S; S.a = f.lift; S.y = 0.16; S.q = 88; S.leg = 0; S.nk = 0; S.arm = 0; e.m.userData.pillow.position.z = 0; },
		ready( e ) { const S = e.S, pil = e.solid( /pillow/ ); for ( let n = 0; n < 3; n ++ ) { S.y = e.root( ( x ) => { S.y = x; e.solve( { p: 0 } ); return e.gap( 'seat back', pil ) + 0.018; }, 0.10, 0.26 ); S.q = e.press( ( x ) => { S.q = x; }, 80, 108, 'back', { o: O, sink: 0.012 } ); S.leg = e.press( ( x ) => { S.leg = x; }, - 14, 24, 'foot shin', { o: O, sink: 0.002, side: 'R' } ); S.nk = e.press( ( x ) => { S.nk = x; }, 30, - 50, 'head', { o: O, sink: 0.005 } ); } S.arm = e.press( ( x ) => { S.arm = x; }, - 0.7, 0.8, 'palm fore', { o: O, sink: 0.003, side: 'L' } ); },
		pose( e, p ) { const S = e.S; return { hips: V( 0, S.y, 0 ), q: eul( S.q, 0, 0 ), spine: [ 0 ], neck: [ S.nk ], foot: [ { dir: e.thighDir( 0, lerp( S.leg, S.leg - S.a, p ), 3 ), knee: 90, ankle: 0 }, { dir: e.thighDir( 1, S.leg, 3 ), knee: 4, ankle: - 46 } ], hand: () => SIDES.map( ( s, i ) => ( { u: V( sg( i ) * 0.32, - 1, S.arm ), w: V( sg( i ) * 0.1, 0.1, 1 ), elbow: 5, palm: V( 0, 0, - 1 ), rest: true, fl: 0.3 } ) ) }; },
	},
	sideadd: {
		label: 'Side-lying hip adduction', group: KNEE, kit: 'Mat', loads: none, view: { az: 0.2, el: 0.18 }, grip: false, time: { up: 1.4, hold: 5, down: 2, pause: 0.8 }, phases: { press: 'Lift the lower leg, knee straight', hold: 'Hips stacked', lower: 'Lower slowly', pause: 'Rest' }, muscles: { adductors: 1, quads: 0.3 }, form: { height: deg( 'Height', 7, 15, 12 ) }, rig: sideMat,
		setup( e, f ) { Object.assign( e.S, { a: f.height, hy: 0.2, tilt: 0, abd: 0, dy: 0 } ); }, ready( e ) { const S = e.S; lieSide( e ); S.dy = e.press( ( x ) => { S.dy = x; }, - 0.0055, 0.02, 'seat', { p: 1, o: O, sink: 0.004 } ); },
		pose( e, p ) { const D = e.D, S = e.S, q = new THREE.Quaternion().setFromAxisAngle( V( 0, 0, 1 ), - 90 * rad ); return { hips: V( - 0.1, S.hy + S.dy * p, 0 ), q, spine: [ 0, S.tilt * 1.7 ], neck: [ 0, 0, S.head ?? 0 ], foot: [ { dir: e.thighDir( 0, 0, S.abd - S.a * p ), knee: 2, ankle: 4 }, { p: V( - 0.1 - D.thigh * 0.62, MAT, D.thigh * 0.62 ), out: 48, pole: V( - 0.1, 1.2, 0.75 ) } ], hand: () => [ FLOOR.sidelift.pose( e, 0 ).hand()[ 0 ], { p: V( - 0.1 + D.trunk * 0.62, MAT, D.arm * 0.56 ), flat: UP, d: V( - 0.1, 0, 1 ), pole: V( - 0.4, 0.2, 0.6 ) } ] }; },
	},
	hipextstand: {
		label: 'Standing hip extension', group: KNEE, kit: 'Chair', loads: none, view: { az: 2.0, el: 0.05 }, barR: R, time: { up: 1.4, hold: 2.5, down: 2, pause: 0.6 }, phases: { press: 'Leg straight back', hold: 'Tall back, count of 2 or 3', lower: 'Lower slowly', pause: 'Touch down' }, muscles: { glutes: 1, hams: 0.6, gluteMed: 0.4 }, form: { back: deg( 'Leg back', 8, 18, 15 ) }, rig: seat,
		setup( e, f ) { oneLeg( e ).a = f.back; front( e, 0.27, e.S.x ); }, ready: touch,
		pose( e, p ) { const S = e.S, k = lerp( S.k0 + 9 * smooth( p, 0, 0.3 ), 4, smooth( p, 0.15, 1 ) ); return { hips: V( S.x, hipY( e ), 0.02 ), q: eul( 1 + 3 * p, 0, 0 ), neck: [ - 2 * p ], foot: [ { dir: e.thighDir( 0, lerp( 1 + k / 2, - S.a, p ), 2 ), knee: k, ankle: k / 2 + 1 + 14 * p }, S.f ], hand: () => rail( e ) }; },
	},
	quadset: {
		label: 'Quad set, heel on a towel', group: KNEE, kit: 'Mat, rolled towel', loads: none, view: { az: 1.15, el: 0.16 }, grip: false, still: 'hold', time: { up: 1, hold: 6, down: 1, pause: 1.5 }, phases: { press: 'Tighten the thigh', hold: 'Knee straight, press it down, 5 to 10 seconds', lower: 'Relax', pause: 'Rest' }, muscles: { quads: 1 }, form: {}, rig: async () => { const g = await matRig(), r = K.roll( { r: 0.036, w: 0.34 } ); g.add( r ); g.userData.roll = r; return g; },
		setup( e ) { const S = e.S, D = e.D; S.t = [ 6, 5, 4 ]; S.k = [ 15, 8, 1.5 ]; S.r = 0.036; const T = backSetup( e ); S.c = V( D.hipX, MAT + S.r, T.hips.z + D.leg * 0.985 - 0.02 ); e.m.userData.roll.position.copy( S.c ); },
		ready( e ) { const S = e.S; for ( const j of [ 0, 1, 2 ] ) S.t[ j ] = e.root( ( x ) => { S.t[ j ] = x; e.solve( { p: j / 2 } ); return e.round( 'shin foot', S.c, X, S.r, 'L' ) + 0.004; }, S.k[ j ] * 0.5, 28 ); },
		pose( e, p ) { const S = e.S; return backPose( e, { dir: e.thighDir( 0, through( S.t, p ), 1 ), knee: through( S.k, p ), ankle: lerp( - 14, 4, p ) } ); },
	},
	shortarc: {
		label: 'Short-arc knee extension', group: KNEE, kit: 'Mat, rolled towel', loads: none, view: { az: 1.15, el: 0.16 }, grip: false, time: { up: 1.2, hold: 5, down: 2, pause: 0.6 }, phases: { press: 'Straighten the knee', hold: 'Toes up, 5 seconds, thigh on the roll', lower: 'Lower slowly', pause: 'Heel down' }, muscles: { quads: 1, hipFlexors: 0.25 }, form: {}, rig: async () => { const g = await matRig(), r = K.roll( { r: 0.085, w: 0.40 } ); g.add( r ); g.userData.roll = r; return g; },
		setup( e ) { const S = e.S, D = e.D; S.r = 0.085; S.t = [ 14, 14, 14 ]; S.k0 = 35; const T = backSetup( e ); S.c = V( D.hipX, MAT + S.r, T.hips.z + D.thigh * 0.93 ); e.m.userData.roll.position.copy( S.c ); },
		ready( e ) { const S = e.S; for ( let n = 0; n < 2; n ++ ) { for ( const j of [ 0, 1, 2 ] ) S.t[ j ] = e.root( ( x ) => { S.t[ j ] = x; e.solve( { p: j / 2 } ); return e.round( 'thigh shin', S.c, X, S.r, 'L' ) + 0.008; }, 0, 40 ); S.k0 = e.press( ( x ) => { S.k0 = x; }, 10, 70, 'foot', { o: O, side: 'L', sink: 0.003 } ); } },
		pose( e, p ) { const S = e.S; return backPose( e, { dir: e.thighDir( 0, through( S.t, p ), 1 ), knee: lerp( S.k0, 2, p ), ankle: lerp( - 6, 6, p ) } ); },
	},
	heelslide: {
		label: 'Heel slide', group: KNEE, kit: 'Mat', loads: none, view: { az: 1.15, el: 0.14 }, grip: false, time: { up: 2, hold: 5, down: 2, pause: 0.6 }, phases: { press: 'Slide the heel towards you', hold: 'Bend as far as you can, 5 to 10 seconds', lower: 'Slide back out', pause: 'Knee straight' }, muscles: { hams: 1, hipFlexors: 0.6 }, form: { bend: deg( 'Knee bend', 60, 125, 115 ) }, rig: matRig,
		setup( e, f ) { const S = e.S; S.a = f.bend; S.k0 = 5; S.y = [ 0, 0, 0 ]; backSetup( e ); },
		ready( e ) { const S = e.S; for ( const j of [ 0, 1, 2 ] ) S.y[ j ] = e.press( ( x ) => { S.y[ j ] = x; }, - 0.02, 0.06, 'foot', { p: j / 2, o: O, side: 'L', sink: 0.003 } ); },
		pose( e, p ) { const S = e.S, D = e.D, T = S.T, k = lerp( S.k0, S.a, p ), z = T.hips.z + hook( e, T.hips.y, k, MAT ), h = T.hips.y - MAT - D.ankle, L = Math.hypot( z - T.hips.z, h ), c = ( D.shank ** 2 + L * L - D.thigh ** 2 ) / ( 2 * D.shank * L ), shin = Math.acos( clamp( c, - 1, 1 ) ) / rad + Math.asin( h / L ) / rad, foot = Math.min( 0, - ( 90 - shin ) + lerp( 14, 22, p ) ); // how far the toes point up: the ankle stays relaxed
			return backPose( e, { p: V( D.hipX, MAT + through( S.y, p ), z ), pitch: foot, out: 2, pole: V( 0.03, 1.6, 0.5 ), free: true } ); },
	},
	kneeext: {
		label: 'Seated knee extension', group: KNEE, kit: 'Chair', loads: none, view: { az: 1.15, el: 0.07, dist: 3.8, at: [ 0, 0.7, 0.35 ] }, grip: false, time: { up: 1.6, hold: 5, down: 2.4, pause: 0.6 }, phases: { press: 'Tighten the thigh, straighten slowly', hold: 'Squeeze, 5 seconds, no swing', lower: 'Lower slowly', pause: 'Foot down' }, muscles: { quads: 1, hipFlexors: 0.3 }, form: {}, rig: seat,
		setup( e ) { sitSetup( e ); e.S.up = 0; }, ready( e ) { sitDown( e ); const S = e.S; S.up = e.press( ( x ) => { S.up = x; }, - 12, 14, 'foot', { side: 'L', sink: 0.002 } ); },
		pose( e, p ) { const S = e.S, T = seated( e ); T.foot[ 0 ] = { dir: e.thighDir( 0, 90 + S.up + 2 * p, 3 ), knee: lerp( 90 + S.up, 4, p ), ankle: lerp( 0, 4, p ) }; return T; },
	},
	quadstretch: {
		label: 'Standing quad stretch', group: KNEE, kit: 'Chair', loads: none, view: { az: 2.0, el: 0.05 }, grip: false, still: 'hold', phases: { press: 'Heel to the buttock, then knee back', hold: 'Hold 30 to 60 seconds, back not arched', lower: 'Let go slowly', pause: 'Switch legs' }, muscles: { quads: 1, hipFlexors: 0.4 }, stretch: { quads: [ 1, 'L', 2 ], hipFlexors: [ 0.4, 'L', 2 ] }, form: { bend: deg( 'Knee bend', 146, 150, 150 ) }, rig: seat,
		setup( e, f ) { oneLeg( e ).a = f.bend; front( e, 0.17, e.S.x ); e.m.userData.chair.scale.y *= 1.05; e.S.r = 0.05; e.S.fl = - 2; },
		ready( e ) { const S = e.S; for ( let n = 0; n < 2; n ++ ) { S.r = e.root( ( x ) => { S.r = x; e.solve( { p: 1 } ); return e.clear( [ 'palmL', 'f2L', 'f3L', 'f4L' ], [ 'footL', 'shinL' ], S.n ) + 0.003; }, 0.01, 0.13 ); for ( S.fl = - 2; S.fl > - 18; S.fl -= 1 ) { e.solve( { p: 0 } ); if ( e.contacts[ 2 ].miss < 0.002 ) break; } } }, // the knee goes just far enough back for this body's arm to hold the ankle
		pose( e, p ) { const S = e.S, hips = V( S.x, hipY( e ), 0.02 ), q = eul( 2, 0, 0 ), k = S.a, fl = lerp( S.fl + 5, S.fl, p ); return { hips, q, spine: [ 0, 3 ], neck: [ - 2, 0, 2 ], foot: [ { dir: e.thighDir( 0, fl, 1 ), knee: k, ankle: - 30 }, S.f ], hand: () => { const c = along( e, hips, q, 0, fl, 1, k, 'shin', 1.0 ), n = S.n = c.front.clone().multiplyScalar( 0.45 ).addScaledVector( X, 0.9 ).normalize(), h = rail( e )[ 1 ]; return [ { p: c.p.addScaledVector( n, S.r ), flat: n, ball: true, fl: 0, at: 0.62, d: V( - 0.35, - 1, - 0.35 ), pole: V( 0.6, 0.1, - 1 ), scap: [ - 10, - 10 ], reach: 0.999 }, { p: h.p.clone().add( V( 0, R, 0 ) ), flat: UP, ball: true, fl: 0.3, d: V( 0.1, 0, 1 ), pole: h.pole, reach: 0.999 } ]; } }; },
	},
	stepdown: {
		label: 'Lateral step-down', group: KNEE, kit: 'Step', loads: none, view: { az: 0.6, el: 0.06 }, grip: false, startsTop: true, time: { up: 1.4, hold: 0.4, down: 3, pause: 0.3 }, phases: { lower: 'Bend the standing knee slowly', pause: 'Heel brushes the floor, no weight', press: 'Stand up through the whole foot', hold: 'Hips level' }, muscles: { quads: 1, gluteMed: 0.9, glutes: 0.7, calves: 0.4, hams: 0.35 }, form: { height: { label: 'Step height', min: 8, max: 20, step: 1, unit: 'cm', male: 15, female: 15 } }, rig: async () => K.group( K.box( { h: 0.15, w: 0.42, l: 0.42 } ) ),
		setup( e, f ) { const S = e.S, D = e.D, b = e.m.children[ 0 ]; S.h = f.height / 100; b.scale.y = S.h / 0.15; S.f = { p: V( D.hipX * 0.95, S.h, 0 ), out: 4 }; b.position.set( D.hipX * 0.95 + 0.21 - 0.065, S.h / 2, 0.07 ); S.top = S.h + D.ankle + D.leg * 0.997 - 0.001; S.low = S.top - S.h - 0.01; S.in = 0; },
		ready( e ) { const S = e.S; for ( let n = 0; n < 2; n ++ ) { S.low = e.press( ( x ) => { S.low = x; }, S.top - S.h - 0.09, S.top - S.h + 0.03, 'foot', { side: 'R', sink: 0.001 } ); S.in = e.root( ( x ) => { S.in = x; e.solve( { p: 0 } ); return e.reading( () => toeLine( e ) ); }, - 0.6, 2.6 ); } },
		pose( e, p ) { const D = e.D, S = e.S, t = 1 - p, r = e.squat( { foot: S.f, y: lerp( S.low, S.top, p ), ratio: 0.8, over: V( 0, D.trunk * 0.7, 0.03 ), z: midfoot( e ) } ), pole = e.kneeOut( S.f, 0 ); pole.x += S.in * smooth( t, 0, 0.5 ); return { hips: r.hip.clone().setX( D.hipX * 0.10 ), q: eul( r.lean, 0, 0 ), neck: [ - r.lean * 0.4 ], foot: [ { ...S.f, pole }, { dir: e.thighDir( 1, r.lean + lerp( 6, 14, t ), 2 ), knee: lerp( 8, 4, t ), ankle: lerp( 0, 12, t ) } ], hand: () => SIDES.map( ( s, i ) => ( { world: true, u: V( sg( i ) * lerp( 0.22, 0.5, t ), - 1, lerp( 0.05, 0.4, t ) ), w: V( - sg( i ) * 0.2, 0.3, 1 ), elbow: lerp( 14, 26, t ), palm: V( - sg( i ), - 0.4, 0 ), rest: true } ) ) }; },
	},
	// ---- foot and ankle
	heeldrop: {
		label: 'Heel drop off a step', group: FOOT, kit: 'Step, wall', loads: none, view: { az: 1.75, el: 0.05, dist: 4.4, at: [ 0, 1, - 0.35 ] }, grip: false, startsTop: true, time: { up: 1.2, hold: 0.6, down: 4, pause: 0.6 }, phases: { lower: 'One leg: lower the heel slowly', pause: 'Below the edge of the step', press: 'Rise again, the good leg does the work', hold: 'High on the toes' }, muscles: { calves: 1, soleus: 0.9 }, form: { drop: deg( 'Heel drop', 6, 16, 13 ) }, rig: async () => { const g = await wallRig(), b = K.box( { h: 0.16, w: 0.7, l: 0.36 } ); g.add( b ); g.userData.step = b; return g; },
		setup( e, f ) { const S = e.S, P = e.h.pose; S.a = f.drop; S.h = 0.16; S.b = P.r( 'toe1-1.L' ).clone().sub( P.r( 'foot.L' ) ); S.z = - 0.34; e.m.userData.step.position.set( 0, 0.08, S.z - 0.045 + 0.18 ); S.dy = [ 0, 0, 0 ]; },
		ready( e ) { const S = e.S; S.dy = [ 0, 0, 0 ]; const st = e.solid( /^box/ ); for ( const j of [ 0, 1, 2 ] ) S.dy[ j ] = e.root( ( x ) => { S.dy[ j ] = x; e.solve( { p: j / 2 } ); return e.gap( 'foot', st, 'L' ) + 0.003; }, - 0.03, 0.03 ); },
		pose( e, p ) { const S = e.S, D = e.D, a = lerp( - S.a, 32, p ), x = D.hipX * 0.5, fq = e.footQ( 'L', 3 ).multiply( eul( a, 0, 0 ) ), A = V( x, S.h + D.ankle + S.b.y + through( S.dy, p ), S.z ).sub( S.b.clone().applyQuaternion( fq ) ), hips = V( x * 0.35, A.y + Math.sqrt( ( D.leg * 0.997 ) ** 2 - 0.0016 - ( S.z - 0.02 - A.z ) ** 2 ), S.z - 0.02 ); return { hips, q: eul( 2, 0, 0 ), neck: [ 2 ], foot: [ { at: A, q: fq, toes: a, free: true }, { dir: e.thighDir( 1, 6, 1 ), knee: 38, ankle: - 12 } ], hand: () => SIDES.map( ( s, i ) => ( { p: V( hips.x + sg( i ) * D.shX * 1.1, S.h + D.stand + D.trunk * 0.78, 0 ), flat: V( 0, 0, - 1 ), d: UP, pole: V( sg( i ) * 0.5, - 1, - 0.1 ), scap: [ 0, 0 ] } ) ) }; },
	},
	soleusstretch: {
		label: 'Bent-knee calf stretch', group: FOOT, kit: 'Wall', loads: none, view: { az: 1.75, el: 0.05, dist: 4.4, at: [ 0, 0.9, - 0.4 ] }, grip: false, still: 'hold', phases: { press: 'Bend both knees, heel stays down', hold: 'Hold 30 seconds', lower: 'Ease up', pause: 'Switch legs' }, muscles: { soleus: 1 }, stretch: { soleus: [ 1, 'L' ] }, form: { bend: deg( 'Ankle bend', 21, 30, 27 ) }, rig: wallRig,
		setup( e, f ) { const S = e.S; S.a = f.bend; S.x = e.D.hipX * 0.9; const D = e.D, h = D.shank * Math.sin( 14 * rad ) + D.thigh * Math.sin( 6 * rad ) + D.trunk * Math.sin( 6 * rad ), y = D.ankle + D.shank * Math.cos( 14 * rad ) + D.thigh * Math.cos( 6 * rad ) + D.trunk; S.y = y - 0.05; S.z = - ( h + D.palm + Math.sqrt( ( D.arm * 0.95 ) ** 2 - ( 0.05 + D.hand * 0.35 ) ** 2 ) ); },
		pose( e, p ) { const S = e.S, D = e.D, s = lerp( 14, S.a, p ), t = lerp( 6, - 8, p ), hips = V( 0, D.ankle + D.shank * Math.cos( s * rad ) + D.thigh * Math.cos( t * rad ), S.z + D.shank * Math.sin( s * rad ) + D.thigh * Math.sin( t * rad ) ), y = S.y; return { hips, q: eul( lerp( 6, 9, p ), 0, 0 ), neck: [ - 5 ], foot: [ { p: V( S.x, 0, S.z ), out: - 4, pole: V( 0.02, 0.5, 1.2 ) }, { p: V( - S.x, 0, S.z + D.foot * 2.1 ), out: 3, pole: V( - 0.03, 0.5, 1.2 ) } ], hand: () => SIDES.map( ( q, i ) => ( { p: V( sg( i ) * D.shX * 1.1, y, 0 ), flat: V( 0, 0, - 1 ), d: UP, pole: V( sg( i ) * 0.5, - 1, - 0.1 ), scap: [ 0, 4 ], reach: 0.998 } ) ) }; },
	},
	towelcalf: {
		label: 'Towel calf stretch', group: FOOT, kit: 'Mat, towel', loads: none, view: { az: 1.05, el: 0.12 }, barR: 0.011, still: 'hold', phases: { press: 'Pull the toes towards you', hold: 'Knee straight, sit tall, 30 seconds', lower: 'Let go slowly', pause: 'Switch feet' }, muscles: { calves: 1, soleus: 0.5 }, stretch: { calves: [ 1, 'L' ], soleus: [ 0.5, 'L' ] }, form: { pull: deg( 'Ankle bend', 4, 18, 12 ) }, rig: async () => { const g = await matRig(), s = K.strap(); g.add( s ); g.userData.s = s; return g; },
		setup( e, f ) { const S = e.S; S.a = f.pull; S.y = 0.12; S.f = 88; S.r = [ 0.052, 0.012 ]; S.lean = - 4; S.fr = 88; },
		ready( e ) { const S = e.S; for ( let n = 0; n < 2; n ++ ) { S.y = e.press( ( x ) => { S.y = x; }, 0.05, 0.2, 'seat', { o: O, sink: 0.012 } ); S.f = e.press( ( x ) => { S.f = x; }, 70, 100, 'foot shin thigh', { o: O, sink: 0.004, side: 'LR' } ); } },
		pose( e, p ) { const S = e.S, D = e.D, hips = V( 0, S.y, - 0.35 ), q = eul( S.lean, 0, 0 ), an = lerp( - 16, S.a, p ); return { hips, q, spine: [ 6 ], neck: [ 4 ], foot: SIDES.map( ( s, i ) => ( { dir: e.thighDir( i, S.f, 3 ), knee: 1.5, ankle: i ? - 12 : an } ) ), hand: () => { // the towel goes round the ball of the foot, one end in each hand

			const P = e.h.pose, r = P.rot( 'foot.L' ), toe = V( 0, 0, 1 ).applyQuaternion( r ), top = V( 0, 1, 0 ).applyQuaternion( r ), side = X.clone().applyQuaternion( r ), c = { p: P.at( 'toe1-1.L' ).clone().addScaledVector( side, 0.022 ).addScaledVector( toe, - 0.004 ), dir: toe, front: top }, rr = [ S.r[ 0 ], D.ankle * 0 + 0.036 ];
			const at = SIDES.map( ( s, i ) => { const a = c.p.clone().addScaledVector( side, sg( i ) * rr[ 0 ] ), to = V( P.at( 'root' ).x + sg( i ) * 0.15, P.at( 'upperarm01.L' ).y - 0.24, hips.z + lerp( 0.30, 0.20, p ) ), d = to.clone().sub( a ).normalize(); return { a, d, h: to }; } ); e.m.userData.s.userData.set( c, rr, at ); return SIDES.map( ( s, i ) => ( { p: at[ i ].h, a: V( 0, 1, - 0.3 ).addScaledVector( at[ i ].d, - V( 0, 1, - 0.3 ).dot( at[ i ].d ) ).normalize(), fit: 0.10, d: at[ i ].d.clone().negate(), pole: V( sg( i ) * 0.35, - 0.8, - 0.8 ), scap: [ 0, lerp( 6, - 4, p ) ] } ) ); } }; },
	},
	anklepump: {
		label: 'Ankle pump', group: FOOT, kit: 'Mat', loads: none, view: { az: 1.15, el: 0.16 }, grip: false, time: { up: 0.8, hold: 0.2, down: 0.8, pause: 0.2 }, phases: { press: 'Toes up towards you', hold: 'All the way', lower: 'Point the toes away', pause: 'All the way' }, muscles: { shins: 1, calves: 0.9, soleus: 0.7 }, form: { range: deg( 'Toes up', 5, 20, 14 ) }, rig: matRig,
		setup( e, f ) { const S = e.S; S.a = f.range; backSetup( e ); S.t = [ 0, 0, 0 ]; for ( const j of [ 0, 1, 2 ] ) S.t[ j ] = e.press( ( x ) => { S.t[ j ] = x; }, - 12, 16, 'foot shin thigh', { p: j / 2, o: O, sink: 0.004, side: 'L' } ); },
		pose( e, p ) { const S = e.S; return backPose( e, { dir: e.thighDir( 0, S.t ? through( S.t, p ) : 0, 1 ), knee: 1.5, ankle: lerp( - 38, S.a, p ) } ); },
	},
};
/** How much of v runs along u. */
/** How far the left knee sits outside the line from the ankle over the second and third toes, metres (minus = inside it). */
export function toeLine( e ) { const P = e.h.pose, n = P.at( 'foot.L' ), t = P.at( 'toe1-1.L' ), k = P.at( 'lowerleg01.L' ), x = t.x + 0.025 - n.x, z = t.z - n.z; return ( ( k.x - n.x ) * z - ( k.z - n.z ) * x ) / Math.hypot( x, z ); }
/** A folded towel under the head, as high as this body needs for the face to look straight up while the trunk under it moves. */
function headPad( e ) {

	const S = e.S, pil = e.m.userData.pillow, up = () => { const v = V( 0, 0, 1 ).applyQuaternion( e.h.pose.rot( 'head' ) ); return Math.atan2( - v.z, v.y ); }; S.nk = [ 0, 0, 0 ];
	for ( const j of [ 0, 1, 2 ] ) S.nk[ j ] = e.root( ( x ) => { S.nk[ j ] = x; e.solve( { p: j / 2 } ); return e.reading( up ); }, - 34, 34 );
	const ys = [ 0, 1, 2 ].map( ( j ) => { e.solve( { p: j / 2 } ); return e.low( 'head', UP, O ); } ), h = Math.max( 0.006, ( Math.min( ...ys ) + Math.max( ...ys ) ) / 2 ), top = V( 0, MAT + h, 0 );
	for ( const j of [ 0, 1, 2 ] ) { const n = S.nk[ j ]; S.nk[ j ] = e.press( ( x ) => { S.nk[ j ] = x; }, n - 24, n + 24, 'head', { p: j / 2, o: top, sink: 0.005 } ); } // the neck gives the last few degrees, so the head rests on it throughout
	const P = e.h.pose.at( 'head' ); pil.scale.y = h / pil.userData.h; pil.position.set( P.x, MAT + h / 2, P.z );

}
async function padMat() { const g = await matRig(), p = K.pillow( { w: 0.34, h: 0.05, l: 0.24 } ); g.add( p ); g.userData.pillow = p; return g; }
function n0( u, v ) { return u.dot( v ); }

export { sitSetup, sitDown, seated, lap, hangs };
