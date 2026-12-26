// Training with the body's own weight. Technique follows the Human Kinetics titles named in src/coach/pages.js and the papers in evidence.js.
import * as THREE from 'three';
import { V, eul, lerp, clamp, smooth, rad, SIDES } from './move.js';
import * as K from './kit.js';
import { midfoot, width, deg, hang, stride } from './standing.js';
import { matRig, supine, lieDown, hook, beside, pillow, lieSide, through, FLOOR } from './floor.js';

const sg = ( i ) => i ? - 1 : 1, X = V( 1, 0, 0 ), UP = V( 0, 1, 0 ), DOWN = V( 0, - 1, 0 ), MAT = 0.018, none = [];
const bare = async () => K.group( K.mat( { l: 0.01, w: 0.01, h: 0.001 } ) );
/** The lower of two heights, without a corner where they cross. */
export const soft = ( a, b, r = 0.03 ) => { const d = clamp( 0.5 + ( b - a ) / ( 2 * r ), 0, 1 ); return lerp( b, a, d ) - r * d * ( 1 - d ); };
/** Highest the hips may be for this ankle to stay on its foot. */
const over = ( e, dx, dz, y = 0, k = 0.992 ) => y + e.D.ankle + Math.sqrt( Math.max( 0.01, ( e.D.leg * k ) ** 2 - dx * dx - dz * dz ) );
/** Arms that balance the body: hanging when tall, reaching forward when low. */
const reach = ( p, top = 86 ) => SIDES.map( ( s, i ) => ( { world: true, u: V( sg( i ) * 0.12, - Math.cos( lerp( top, 8, p ) * rad ), Math.sin( lerp( top, 8, p ) * rad ) ), w: V( - sg( i ) * 0.3, 1, 0.2 ), elbow: 10, palm: V( - sg( i ), - 0.3, 0 ), rest: true } ) );

/** A step back into a lunge and up again. Left foot stays; the right foot steps first, then the hips go down between the feet. Shared with the loaded version. */
export function lunge( e, p, { lean = 10 } = {} ) {

	const D = e.D, l = e.S.l, t = 1 - p, go = smooth( t, 0, 0.62 ), x = D.hipX * 1.02, front = { p: V( x, 0, 0 ), out: 4 }, air = Math.sin( Math.PI * go ), pitch = lerp( 0, lerp( 60, 80, smooth( t, 0.5, 0.85 ) ), smooth( go, 0, 0.9 ) ), back = { p: V( - x, 0.055 * air, - l * go ), out: 3, pitch, pole: V( - 0.05, - 0.6, 1 ).lerp( e.kneeOut( { out: 3 }, 1 ), 1 - smooth( go, 0, 0.5 ) ), free: go > 0.001 && go < 0.999 };
	const low = D.thigh * 0.97 + ( e.S.kn ?? D.kneeFront * 0.7 ), hz = - l * 0.5 * smooth( t, 0, 0.9 ), ball = 0.105 * smooth( go, 0, 1 ), top = over( e, 0, 0, 0, 0.997 ), y = soft( soft( lerp( top + 0.02, low, smooth( t, 0.12, 1 ) ), over( e, 0, hz, 0, 0.994 ) ), over( e, 0, - l * go + 0.10 * go - hz, back.p.y + ball, 0.994 ) );
	return { hips: V( 0.02 * go * ( 1 - go ) * 4, y, hz ), q: eul( lerp( lean, 1, p ), 0, 0 ), neck: [ - lean * 0.4 * t ], foot: [ front, back ] };

}
/** The back knee comes to just above the floor: measured on this body's own skin. */
export const kneeLow = ( e ) => { e.S.kn = e.press( ( x ) => { e.S.kn = x; }, 0, 0.16, 'shin thigh', { p: 0, sink: - 0.022, side: 'R' } ); };

/** Push-ups in every version: one straight line from the ankle to the shoulder, turning about the balls of the feet. h: height the feet stand on; wx: how far each foot is from the middle. */
export function pushup( e, p, { pole = [ 0.62, 0.35 ], turn = 0.08 } = {} ) {

	const S = e.S, base = V( S.wx ?? 0.09, S.h ?? MAT, - 0.82 ), r = e.line( { p: base, out: 0 }, lerp( S.lo, S.hi, p ), S.up.S ); S.hz ??= e.line( { p: base, out: 0 }, S.hi, S.up.S ).z + ( S.fwd ?? 0 );
	return { hips: r.hips, q: eul( r.a, 0, 0 ), neck: [ - 6 ], foot: SIDES.map( ( s, i ) => ( { ...r.foot, p: V( sg( i ) * base.x, base.y, base.z ), pole: V( 0, - 1, 0.6 ) } ) ), hand: () => SIDES.map( ( s, i ) => ( { p: V( sg( i ) * S.gx, MAT, S.hz ), flat: UP, d: V( sg( i ) * turn, 0, 1 ), pole: V( sg( i ) * pole[ 0 ], pole[ 1 ], - 0.8 ), scap: S.scap ?? [ 0, lerp( - 6, 10, p ) ], reach: 0.999 } ) ) };

}
export function pushSet( e, w, low = 0.055 ) { const D = e.D, u = e.S.up = e.probe( 84, 80 ); e.S.gx = D.shX * w; e.S.hi = MAT + D.palm + Math.sqrt( ( D.arm * 0.994 ) ** 2 - ( e.S.gx - u.S.x ) ** 2 ); e.S.lo = MAT + D.chest + low; }

/** Holding at the top, the arms are long: raise the shoulders until the right elbow keeps only its natural angle, or the wrist is bent back as far as it should go. */
export const longArms = ( e, fwd = [ 0.03 ] ) => { const S = e.S, y = S.hi; for ( const f of fwd ) { S.fwd = f; S.hi = e.long( ( x ) => { S.hi = x; S.hz = undefined; }, y - 0.01, y + 0.07 ); e.solve( { p: 1 } ); if ( e.angles().R.elbow < 27 ) break; } }; // fwd: how far the hands may stand in front of the shoulders, tried in turn

export const BODYWEIGHT = {
	reverselunge: {
		label: 'Reverse lunge', group: 'Bodyweight', kit: 'No equipment', loads: none, view: { az: 1.1, el: 0.04, dist: 4.4, at: [ 0, 0.85, - 0.2 ] }, startsTop: true, grip: false, stick: 0.3,
		phases: { lower: 'Step back, then straight down', pause: 'Back knee just off the floor', press: 'Drive through the front heel', hold: 'Tall, feet together' }, muscles: { quads: 0.9, glutes: 0.95, hams: 0.5, adductors: 0.45, calves: 0.35, abs: 0.3 }, form: { step: { label: 'Step length', min: 0.7, max: 0.9, step: 0.02, unit: '× leg', male: 0.84, female: 0.84 } }, rig: bare,
		setup( e, f ) { e.S.l = f.step * e.D.leg; }, ready: kneeLow, pose: ( e, p, { swing = 0 } = {} ) => ( { ...lunge( e, p ), hand: () => stride( 1 - p, swing, 1 ) } ),
	},
	sidelunge: {
		label: 'Side lunge', group: 'Bodyweight', kit: 'No equipment', loads: none, view: { az: 0.15, el: 0.05, dist: 4.4, at: [ 0.25, 0.85, 0 ] }, startsTop: true, grip: false, stick: 0.3,
		phases: { lower: 'Wide step, hips back', pause: 'Knee over the foot, other leg straight', press: 'Push the floor away', hold: 'Feet together, tall' }, muscles: { quads: 0.95, glutes: 0.9, adductors: 0.85, gluteMed: 0.5, hams: 0.4, calves: 0.3 }, form: { depth: deg( 'Knee bend', 55, 95, 82 ) }, rig: bare,
		setup( e, f ) { // the straight leg swings like a compass about its own ankle; the step is as long as that makes it

			const D = e.D, L = Math.sqrt( D.thigh ** 2 + D.shank ** 2 + 2 * D.thigh * D.shank * Math.cos( f.depth * rad ) ), S = e.S; S.R = D.leg * 0.9985; S.hz = - 0.215 * D.H; S.y = Math.sqrt( L * L - S.hz ** 2 - 0.0004 ); S.dx = Math.sqrt( S.R ** 2 - S.hz ** 2 - S.y ** 2 );

		}, ready( e ) { const S = e.S; S.in = 0; for ( let n = 0; n < 2; n ++ ) S.in = e.root( ( x ) => { S.in = x; e.solve( { p: 0 } ); return e.angles().L.kneeLine; }, - 0.6, 0.8 ); },
		pose( e, p ) { const D = e.D, S = e.S, t = smooth( 1 - p, 0.02, 1 ), go = smooth( 1 - p, 0, 0.62 ), dx = S.dx * t, hz = lerp( 0.01, S.hz, t ), y = D.ankle + Math.sqrt( S.R ** 2 - dx * dx - hz * hz ), f0 = D.hipX, hx = dx, air = Math.sin( Math.PI * go ), left = { p: V( lerp( f0, S.dx + D.hipX + 0.02, go ), 0.05 * air, 0 ), out: lerp( 5, 10, go ), pitch: 14 * air, free: go > 0.001 && go < 0.999 }, lean = lerp( 1, 34, t ); left.pole = e.kneeOut( left, 0 ); left.pole.x += ( S.in ?? 0 ) * t; return { hips: V( hx, y, hz ), q: eul( lean, 0, 0 ), neck: [ - lean * 0.45 ], foot: [ left, { p: V( - f0, 0, 0 ), out: 5 } ], hand: () => reach( p, 74 ) }; },
	},
	onelegsquat: {
		label: 'Single-leg squat to box', group: 'Bodyweight', kit: 'Box or bench', loads: none, view: { az: 1.0, el: 0.05, dist: 4.4, at: [ 0, 0.85, 0 ] }, startsTop: true, grip: false, stick: 0.3,
		phases: { lower: 'Reach back, sit slowly', pause: 'Touch the box, stay tight', press: 'Whole foot down, stand up', hold: 'Tall on one leg' }, muscles: { quads: 1, glutes: 0.95, gluteMed: 0.7, hams: 0.45, calves: 0.4, abs: 0.4 }, form: { height: { label: 'Box height', min: 35, max: 60, step: 1, unit: 'cm', male: 46, female: 43 } }, rig: async () => K.group( K.box( { h: 0.45, l: 0.42, w: 0.6 } ) ),
		setup( e, f ) { const b = e.m.children[ 0 ], S = e.S, D = e.D; S.h = f.height / 100; b.scale.y = S.h / 0.45; b.position.y = S.h / 2; S.sit = D.under; S.back = 0; S.f = { p: V( D.hipX * 0.95, 0, 0 ), out: 6 }; S.in = 0; },
		ready( e ) { const S = e.S; S.sit = e.press( ( x ) => { S.sit = x; }, 0.03, 0.18, 'seat', { o: V( 0, S.h, 0 ), sink: 0.012 } ); for ( S.back = 0; S.back < 0.14; S.back += 0.01 ) { e.solve( { p: 0 } ); const b = e.solid( /^box/ ); if ( e.gap( 'shin foot', b ) > 0.004 && e.gap( 'thigh', b ) > - 0.02 ) break; } S.sit = e.root( ( x ) => { S.sit = x; e.solve( { p: 0 } ); return e.gap( 'seat', e.solid( /^box/ ) ) + 0.010; }, 0.03, 0.18 ); S.in = e.root( ( x ) => { S.in = x; e.solve( { p: 0.15 } ); return e.angles().L.kneeLine; }, - 0.5, 0.8 ); },
		pose( e, p ) { const D = e.D, S = e.S, y = lerp( S.h + S.sit, over( e, 0, 0, 0, 0.996 ), p ), r = e.squat( { foot: S.f, y, ratio: 0.95, over: V( 0, D.trunk * 0.78, 0.13 ), z: midfoot( e ) } ), low = e.squat( { foot: S.f, y: S.h + S.sit, ratio: 0.95, over: V( 0, D.trunk * 0.78, 0.13 ), z: midfoot( e ) } ), t = 1 - p; e.m.children[ 0 ].position.z = low.hip.z - 0.13 - S.back; const pole = e.kneeOut( S.f, 0 ); pole.x += S.in * smooth( t, 0, 0.5 ); const kn = lerp( 42, 14, smooth( t, 0, 0.8 ) ); let u0 = kn, u1 = 100; for ( let n = 0; n < 18; n ++ ) { const c = ( u0 + u1 ) / 2; if ( r.hip.y - Math.cos( c * rad ) * D.thigh - Math.cos( ( c - kn ) * rad ) * D.shank < D.ankle + 0.075 ) u0 = c; else u1 = c; } return { hips: r.hip.clone().setX( D.hipX * 0.04 ), q: eul( r.lean, 0, 0 ), neck: [ - r.lean * 0.45 ], foot: [ { ...S.f, pole }, { dir: e.thighDir( 1, r.lean + u1, 3 ), knee: kn, ankle: 5 } ], hand: () => reach( p, 84 ) }; },
	},
	wallsit: {
		label: 'Wall sit', group: 'Bodyweight', kit: 'Wall', loads: none, view: { az: 1.1, el: 0.05, dist: 4.6, at: [ 0, 0.85, 0.2 ] }, grip: false, still: 'hold', phases: { press: 'Slide down, back flat', hold: 'Thighs level, keep breathing', lower: 'Slide up slowly', pause: 'Rest tall' }, muscles: { quads: 1, glutes: 0.5, adductors: 0.35, hams: 0.3, abs: 0.25 }, form: { depth: deg( 'Knee bend', 50, 90, 90 ) }, rig: async () => K.group( K.wall() ),
		setup( e, f ) { const D = e.D, S = e.S; S.z = D.back; S.tilt = Math.atan2( D.back - D.butt, D.trunk ) / rad; S.k = f.depth; },
		ready( e ) { const S = e.S, k = { p: 1, n: V( 0, 0, 1 ), o: V() }; for ( let n = 0; n < 3; n ++ ) { S.z = e.press( ( x ) => { S.z = x; }, 0.04, 0.24, 'seat loin', { ...k, sink: 0.006 } ); S.tilt = e.press( ( x ) => { S.tilt = x; }, - 14, 14, 'blades', { ...k, sink: 0.004 } ); } S.arm = e.root( ( x ) => { S.arm = x; e.solve( { p: 1 } ); return e.over( [ 'palmL', 'f2L', 'f3L', 'f4L' ], [ 'thighL', 'seatL', 'shinL' ] ) + 0.003; }, - 10, 60 ); },
		pose( e, p ) { const D = e.D, S = e.S, dz = Math.sin( S.k * rad ) * D.thigh, low = D.ankle + D.shank + Math.cos( S.k * rad ) * D.thigh, high = D.ankle + Math.sqrt( ( D.leg * 0.985 ) ** 2 - dz * dz ), y = lerp( high, low, p ), f = e.plant( { stance: 0.72, toes: 6, z: S.z + dz } ); return { hips: V( 0, y, S.z ), q: eul( S.tilt, 0, 0 ), neck: [ 2 ], foot: f, hand: () => SIDES.map( ( s, i ) => ( { world: true, u: V( sg( i ) * 0.10, - Math.cos( lerp( 4, S.arm ?? 20, smooth( p, 0.3, 1 ) ) * rad ), Math.sin( lerp( 4, S.arm ?? 20, smooth( p, 0.3, 1 ) ) * rad ) ), w: V( - sg( i ) * 0.10, 0.1, 1 ), elbow: lerp( 12, 74, smooth( p, 0.2, 1 ) ), palm: V( - sg( i ) * 0.3, - 0.9, 0 ).lerp( V( - sg( i ), 0, 0 ), 1 - smooth( p, 0.3, 1 ) ), rest: true, fl: lerp( 0, 0.6, p ) } ) ) }; },
	},
	highplank: {
		label: 'High plank', group: 'Bodyweight', kit: 'Mat', loads: none, view: { az: 1.05, el: 0.12 }, grip: false, still: 'hold', phases: { press: 'Push the floor away', hold: 'One line, wrists under shoulders', lower: 'Ease off, stay in line', pause: 'Reset the brace' }, muscles: { abs: 1, serratus: 0.85, obliques: 0.65, triceps: 0.4, quads: 0.35, glutes: 0.35 }, form: {}, rig: matRig,
		setup( e ) { pushSet( e, 1.0 ); }, ready: ( e ) => longArms( e ), pose( e, p ) { return pushup( e, lerp( 0.985, 1, p ) ); },
	},
	closepushup: {
		label: 'Close-grip push-up', group: 'Bodyweight', kit: 'Mat', loads: none, view: { az: 1.05, el: 0.12 }, grip: false, startsTop: true, phases: { lower: 'Elbows brush the ribs', pause: 'Chest just above the hands', press: 'Push the floor away', hold: 'Arms long, one line' }, muscles: { triceps: 1, pecs: 0.85, frontDelts: 0.6, serratus: 0.6, abs: 0.55 }, form: { width: width( 'Hand width', 0.75, 1.0, 0.85 ) }, rig: matRig,
		setup( e, f ) { pushSet( e, f.width, 0.032 ); }, ready: ( e ) => longArms( e, [ 0.015 ] ), pose: ( e, p ) => pushup( e, p, { pole: [ 0.12, 0.2 ] } ),
	},
	declinepushup: {
		label: 'Feet-elevated push-up', group: 'Bodyweight', kit: 'Box, mat', loads: none, view: { az: 1.05, el: 0.12 }, grip: false, startsTop: true, phases: { lower: 'One line, head in line', pause: 'Upper arms level with the floor', press: 'Push the floor away', hold: 'Arms long, ribs down' }, muscles: { pecs: 1, frontDelts: 0.75, triceps: 0.8, serratus: 0.65, abs: 0.6 }, form: { height: { label: 'Box height', min: 10, max: 30, step: 5, unit: 'cm', male: 30, female: 20 } }, rig: async () => { const m = K.mat( { l: 1.0, z: 0.45 } ), b = K.box( { h: 0.3, l: 0.42, w: 0.62 } ), g = K.group( b, m ); return g; },
		setup( e, f ) { const h = e.S.h = f.height / 100, b = e.m.children[ 0 ]; b.scale.y = h / 0.3; pushSet( e, 1.2, - 0.014 ); b.position.set( 0, h / 2, - 0.82 - 0.02 ); e.solve( { p: 1 } ); e.m.children[ 1 ].position.z = e.S.hz + 0.08; }, ready: ( e ) => longArms( e, [ 0.02, 0.03, 0.038, 0.046 ] ), pose: ( e, p ) => pushup( e, p, { turn: - 0.05 } ),
	},
	benchdip: {
		label: 'Bench dip', group: 'Bodyweight', kit: 'Bench or box', loads: none, view: { az: 1.15, el: 0.08 }, grip: false, startsTop: true, phases: { lower: 'Slide down close to the bench', pause: 'Upper arms no lower than level', press: 'Straighten the elbows', hold: 'Shoulders away from the ears' }, muscles: { triceps: 1, pecs: 0.6, frontDelts: 0.55, traps: 0.35 }, form: { depth: deg( 'Elbow bend', 45, 90, 78 ) }, rig: async () => K.group( K.box( { h: 0.45, l: 0.42, w: 1.1 } ) ),
		setup( e, f ) { const S = e.S, D = e.D; S.b = 0.45; e.m.children[ 0 ].position.set( 0, 0.225, - 0.21 ); S.hip = D.butt + 0.03; S.k = f.depth; S.gx = D.shX * 1.08; S.up = e.probe( - 24, 90 ); },
		ready( e ) { const S = e.S; for ( let n = 0; n < 12; n ++ ) { let g = 9; for ( const p of [ 0, 0.5, 1 ] ) { e.solve( { p } ); g = Math.min( g, e.gap( 'seat back', e.solid( /^box/ ) ) ); } if ( g > 0.006 ) break; S.hip += 0.01; } S.fz = undefined; S.far = e.long( ( x ) => { S.far = x; }, - 0.01, 0.10 ); S.fz = undefined; },
		pose( e, p ) { // shoulders go straight down in front of the hands

			const D = e.D, S = e.S, T = 14 * rad, r = 0.014, back = 0.65 * e.hand[ 0 ].len - 0.014, hz = - r + r * Math.sin( T ) - back * Math.cos( T ), hy0 = S.b - r + r * Math.cos( T ) + back * Math.sin( T ), wy = hy0 + 0.35 * e.hand[ 0 ].len * Math.sin( T ) + D.palm, /* the palm lies over the round edge, knuckles just in front of it */ a = lerp( - 9, - 15, p ), sz = S.hip + 0.0 + Math.sin( a * rad ) * D.trunk + S.up.S.z, L = ( k ) => Math.sqrt( D.upper ** 2 + D.fore ** 2 + 2 * D.upper * D.fore * Math.cos( k * rad ) ), y = ( k ) => wy + Math.sqrt( L( k ) ** 2 - ( sz - hz + D.hand * 0.35 ) ** 2 - ( S.gx - D.shX ) ** 2 ), sy = lerp( y( S.k ), y( 6 ) + ( S.far ?? 0 ), p ), hy = sy - S.up.S.y; S.fz ??= S.hip + hook( e, hy + 0.0, 78 );
			return { hips: V( 0, hy, S.hip ), q: eul( a, 0, 0 ), neck: [ - a * 0.5 ], foot: SIDES.map( ( s, i ) => ( { p: V( sg( i ) * 0.11, 0, S.fz ), out: 5, pole: V( sg( i ) * 0.08, 1, 0.5 ) } ) ), hand: () => SIDES.map( ( s, i ) => ( { p: V( sg( i ) * S.gx, hy0, hz ), flat: V( 0, Math.cos( T ), Math.sin( T ) ), d: V( sg( i ) * - 0.12, 0, 1 ), edge: { o: V( 0, S.b, 0 ), f: V( 0, 0, 1 ), r: 0.014 }, pole: V( sg( i ) * 0.12, 0.25, - 1 ), scap: [ - 4, lerp( - 6, 0, p ) ], reach: 0.999 } ) ) };

		},
	},
	chinup: {
		label: 'Chin-up', group: 'Bodyweight', kit: 'Pull-up bar', loads: none, view: { az: 0.6, el: 0.02 }, barR: 0.016, stick: 0.6, phases: { press: 'Shoulder blades first, elbows to the ribs', hold: 'Chin over the bar', lower: 'Lower all the way', pause: 'Long arms' }, muscles: { lats: 1, biceps: 0.95, rhomboids: 0.55, traps: 0.5, pecs: 0.4, abs: 0.4, forearms: 0.6 }, form: { width: width( 'Grip width', 0.9, 1.15, 1.0 ) }, rig: async ( h, l ) => FLOOR.pullup.rig( h, l ),
		setup( e, f ) { FLOOR.pullup.setup( e, f ); },
		pose( e, p ) { const S = e.S, D = e.D, y = lerp( S.low, S.top, p ), a = lerp( 0, - 14, smooth( p, 0.1, 0.8 ) ), sz = S.b.z - lerp( 0.02, 0.17, smooth( p, 0.05, 0.9 ) ), hips = V( 0, y, sz - Math.sin( a * rad ) * D.trunk ); return { hips, q: eul( a, 0, 0 ), neck: [ lerp( - 6, 4, p ) ], foot: SIDES.map( ( s, i ) => ( { dir: e.thighDir( i, lerp( 8, 16, p ), 1 ), knee: lerp( 88, 70, p ), ankle: - 20 } ) ), hand: () => SIDES.map( ( s, i ) => ( { p: V( sg( i ) * S.gx, S.b.y, S.b.z ), a: V( - sg( i ), 0, 0 ), d: V( 0, 1, lerp( 0, 0.25, p ) ), pole: V( sg( i ) * lerp( 0.6, 0.35, p ), lerp( 0.1, - 1, p ), lerp( 0.8, 0.45, p ) ), fit: 0.02, scap: [ lerp( 6, - 8, smooth( p, 0, 0.4 ) ), lerp( 0, - 8, p ) ], reach: 0.999 } ) ) }; },
	},
	invertedrow: {
		label: 'Inverted row', group: 'Bodyweight', kit: 'Bar set in a rack', loads: none, view: { az: 0.95, el: 0.14 }, barR: 0.0145, stick: 0.7, phases: { press: 'Chest to the bar, elbows back', hold: 'Squeeze, hips in line', lower: 'Lower until the arms are long', pause: 'One line, heels down' }, muscles: { lats: 0.9, rhomboids: 1, traps: 0.85, rearDelts: 0.8, biceps: 0.7, erectors: 0.4, glutes: 0.35, forearms: 0.5 }, form: { width: width( 'Grip width', 1.2, 1.7, 1.4 ) },
		rig: async () => { const r = await K.rack(), bar = await K.plainBar(), g = K.group( r, bar ); g.userData = { r, bar }; return g; },
		setup( e, f ) { // the bar lies on the safeties, so pulling down on it presses it into steel

			const S = e.S, D = e.D; const u = S.up = e.probe( 84, 80, { scap: [ 0, 9 ] } ); S.gx = D.shX * f.width; S.arm = Math.sqrt( ( u.L * 0.997 ) ** 2 - ( S.gx - u.S.x ) ** 2 ); const want = 0.018 + D.back + 0.07 + S.arm; const hole = K.setSafeties( e.m.userData.r, want, 0 ); const rest = e.m.userData.r.userData.anchors.barRests.find( ( o ) => o.kind === 'safety' ), hit = K.hit( e.m.userData.r, V( rest.left.x, hole.top + 0.15, 0 ), DOWN, /safety/ ); S.y = ( hit?.p.y ?? hole.top ) + e.barR + 0.001; S.sx = rest.left.x; S.r0 = e.m.userData.r; S.r0z = 0; S.off = 0.012; S.heel = [ 0.05, 0.05, 0.05 ]; S.touch = D.trunk * 0.80;

		},
		ready( e ) { const S = e.S; for ( let n = 0; n < 2; n ++ ) for ( const j of [ 0, 1, 2 ] ) S.heel[ j ] = e.press( ( x ) => { S.heel[ j ] = x; }, 0.02, 0.18, 'foot', { p: j / 2, sink: - 0.001 } ); for ( S.rz = 0.02; S.rz < 0.3; S.rz += 0.01 ) if ( ! [ - 0.018, 0, 0.018 ].some( ( z ) => [ - 0.03, - 0.02, - 0.01, 0, 0.01, 0.02, 0.03 ].some( ( x ) => K.hit( S.r0, V( S.sx + x, S.y + 0.2, S.r0z + S.rz + z ), DOWN, /screw/ )?.p.y > S.y - 0.06 ) ) ) break; },
		pose( e, p ) { // the whole body turns about the heels, straight as a board

			const D = e.D, S = e.S, R = D.leg * 0.998, A = V( 0, through( S.heel, p ), 0 ), O = S.up.S, len = R + O.y, th = ( y ) => Math.asin( clamp( ( y - A.y + O.z * 0.9 ) / len, - 0.2, 0.9 ) ), top = th( S.y - D.chest - e.barR - S.off ), lowY = S.y - Math.sqrt( S.arm ** 2 - S.lead ** 2 || S.arm ** 2 ), low = th( lowY ), t = lerp( low, top, p ), dir = V( 0, Math.sin( t ), - Math.cos( t ) ), hips = A.clone().addScaledVector( dir, R ), q = eul( - 90 + t / rad, 0, 0 );
			if ( S.lead === undefined ) { const t0 = th( S.y - S.arm ); void t0; const at = ( w ) => A.z - Math.cos( w ) * ( R + S.touch ); S.bz = at( top ); S.lead = Math.abs( A.z - Math.cos( low ) * len - S.bz ); } const dz = 0.546 - S.bz; void dz; e.m.userData.bar.position.set( 0, S.y, S.bz ); e.m.userData.r.position.z = S.bz - ( S.rz ?? 0 ); S.r0z = e.m.userData.r.position.z; e.m.updateMatrixWorld( true );
			return { hips, q, neck: [ lerp( 8, 4, p ) ], foot: SIDES.map( ( s, i ) => ( { dir: V( sg( i ) * 0.02, - 1, 0 ), knee: 2, ankle: 4 } ) ), hand: () => SIDES.map( ( s, i ) => ( { p: V( sg( i ) * S.gx, S.y, S.bz ), a: V( sg( i ), 0, 0 ), d: V( 0, 1, lerp( 0.1, 0.05, p ) ), pole: V( sg( i ) * 0.75, - 0.5, lerp( 0.4, 0.55, p ) ), scap: [ - 2, lerp( 9, - 13, p ) ], reach: 0.999 } ) ) };

		},
	},
	superman: {
		label: 'Superman', group: 'Bodyweight', kit: 'Mat', loads: none, view: { az: 1.1, el: 0.14 }, grip: false, still: 'hold', time: { up: 1.2, hold: 3, down: 1.6, pause: 0.8 }, phases: { press: 'Lift arms, chest and legs together', hold: '2 to 4 seconds, thumbs up, look down', lower: 'Lower slowly', pause: 'Relax' }, muscles: { erectors: 1, glutes: 0.8, hams: 0.45, traps: 0.5, rearDelts: 0.45 }, form: { height: deg( 'Leg lift', 5, 15, 10 ) }, rig: async () => { const g = await matRig(); g.children[ 0 ].position.z = 0.28; return g; },
		setup( e, f ) { const S = e.S; S.a = f.height; S.y = [ 0.11, 0.11, 0.11 ]; S.q = 90; S.leg = 0; S.arm = [ 168, 168, 172 ]; S.nk = 0; },
		ready( e ) { const S = e.S, o = V( 0, MAT, 0 ); for ( let n = 0; n < 3; n ++ ) { for ( const j of [ 0, 1, 2 ] ) S.y[ j ] = e.press( ( x ) => { S.y[ j ] = x; }, 0.05, 0.24, 'seat thigh', { p: j / 2, o, sink: 0.010 } ); S.q = e.press( ( x ) => { S.q = x; }, 80, 96, 'back', { p: 0, o, sink: 0.010 } ); S.leg = e.press( ( x ) => { S.leg = x; }, - 12, 14, 'foot', { p: 0, o, sink: 0.002 } ); S.nk = e.press( ( x ) => { S.nk = x; }, 30, - 40, 'head', { p: 0, o, sink: 0.004 } ); } S.arm[ 0 ] = e.press( ( x ) => { S.arm[ 0 ] = x; }, 110, 186, 'fore palm f2 f3 f4 f5 thumb', { p: 0, o, sink: 0.004 } ); },
		pose( e, p ) { const S = e.S, bend = lerp( 0, - 20, p ); return { hips: V( 0, through( S.y, p ), - 0.05 ), q: eul( S.q, 0, 0 ), spine: [ bend ], neck: [ lerp( S.nk, S.nk * 0.4 + 4, p ) ], foot: SIDES.map( ( s, i ) => ( { dir: e.thighDir( i, lerp( S.leg, S.leg - S.a - 2, p ), 3 ), knee: 4, ankle: - 46 } ) ), hand: () => SIDES.map( ( s, i ) => ( { u: e.arm( i, lerp( S.arm[ 0 ], 168, p ), 60 ), elbow: 6, palm: V( - sg( i ), 0, 0 ), rest: true, fl: 0.8 } ) ) }; },
	},
	mountainclimber: {
		label: 'Mountain climber', group: 'Bodyweight', kit: 'Mat', loads: none, cycle: true, period: 1.3, grip: false, view: { az: 1.1, el: 0.1 }, phases: { press: 'Knee drives to the chest', hold: 'Back flat', lower: 'Step back, switch', pause: 'Hips stay level' }, muscles: { abs: 0.9, hipFlexors: 1, obliques: 0.6, serratus: 0.6, quads: 0.6, triceps: 0.4 }, form: {}, rig: matRig,
		setup( e ) { pushSet( e, 1.0 ); e.period = 1.3; }, ready: ( e ) => longArms( e ),
		pose( e, p ) { const T = pushup( e, 1 ), D = e.D; T.hips.z -= 0.012; e.S.scap = [ 0, 10 ]; T.foot = T.foot.map( ( f, i ) => { const x = ( ( p + ( i ? 0.5 : 0 ) ) % 1 + 1 ) % 1, k = x < 0.5 ? Math.sin( Math.PI * smooth( x, 0, 0.5 ) ) : 0, s = smooth( k, 0, 1 ); if ( ! k ) return f; const A = e.ankleAt( f, i )[ 0 ], to = V( sg( i ) * 0.10, MAT + D.shank * 0.56, T.hips.z - 0.11 ), at = A.clone().lerp( to, s ); at.y += 0.05 * Math.sin( Math.PI * s ); return { at, q: e.footQ( SIDES[ i ], 0 ).multiply( eul( lerp( f.pitch, 76, s ), 0, 0 ) ), toes: lerp( f.pitch, 0, smooth( s, 0, 0.9 ) ), lay: 1 - smooth( s, 0, 0.35 ), pole: V( sg( i ) * 0.05, - 1, 0.6 ).lerp( V( sg( i ) * 0.02, - 0.4, 1 ), s ), free: true }; } ); return T; },
	},
	nordic: {
		label: 'Nordic hamstring curl', group: 'Bodyweight', kit: 'Mat, ankle anchor', loads: none, view: { az: 1.1, el: 0.08 }, startsTop: true, grip: false, stick: 0.5, phases: { lower: 'Fall as slowly as you can', pause: 'Hold where you still control it', press: 'Pull back with the hamstrings', hold: 'Tall from knee to ear' }, muscles: { hams: 1, calves: 0.5, glutes: 0.6, erectors: 0.5, abs: 0.4 }, form: { lean: deg( 'Forward lean', 20, 55, 46 ) }, rig: async () => { const g = await matRig(), a = K.anchor(); g.add( a ); g.userData.a = a; return g; },
		setup( e, f ) { const S = e.S; S.a = f.lean; S.k = [ e.D.kneeFront, e.D.kneeFront, e.D.kneeFront ]; S.sh = [ 0, 0 ]; e.m.userData.a.userData.set( 0.16, - 0.30 ); },
		ready( e ) { const S = e.S, o = V( 0, MAT, 0 ); for ( let n = 0; n < 2; n ++ ) { for ( const j of [ 0, 1, 2 ] ) S.k[ j ] = e.press( ( x ) => { S.k[ j ] = x; }, 0.02, 0.12, 'thigh shin', { p: j / 2, o, sink: 0.010 } ); for ( const j of [ 0, 1 ] ) S.sh[ j ] = e.press( ( x ) => { S.sh[ j ] = x; }, - 12, 12, 'foot', { p: j, o, sink: 0.004 } ); } e.solve( { p: 0.5 } ); const P = e.h.pose, a = P.at( 'foot.L' ), k = P.at( 'lowerleg01.L' ), c = a.clone().lerp( k, 0.14 ); S.r = e.root( ( y ) => { e.m.userData.a.userData.set( y, c.z ); return e.round( 'shin foot', V( 0, y, c.z ), X, 0.045 ) - 0.002; }, 0.10, 0.30 ); e.m.userData.a.userData.set( S.r, c.z ); },
		pose( e, p ) { const D = e.D, S = e.S, a = lerp( S.a, 2, p ), k = V( 0, MAT + through( S.k, p ), 0.05 ), hips = k.clone().add( V( 0, Math.cos( a * rad ), Math.sin( a * rad ) ).multiplyScalar( D.thigh * 0.998 ) ); return { hips, q: eul( a, 0, 0 ), neck: [ - 4 ], foot: SIDES.map( ( s, i ) => ( { dir: V( sg( i ) * 0.04, - 1, 0 ), knee: 90 - a + lerp( S.sh[ 0 ], S.sh[ 1 ], p ), ankle: - 50 } ) ), hand: () => SIDES.map( ( s, i ) => ( { u: V( sg( i ) * 0.30, - 1, lerp( 0.55, 0.12, p ) ), w: V( - sg( i ) * 0.12, 0.5, 1 ), elbow: lerp( 96, 128, p ), palm: V( 0, - 0.6, 1 ), ext: 0, rest: true } ) ) }; },
	},
	onelegbridge: {
		label: 'Single-leg bridge', group: 'Bodyweight', kit: 'Mat', loads: none, view: { az: 1.15, el: 0.12 }, grip: false, phases: { press: 'Push through one heel', hold: 'Hips level, thighs side by side', lower: 'Lower slowly', pause: 'Touch the floor' }, muscles: { glutes: 1, hams: 0.8, gluteMed: 0.6, erectors: 0.45, abs: 0.35 }, form: { knee: deg( 'Knee bend', 90, 135, 120 ) }, rig: matRig,
		setup( e, f ) { FLOOR.bridge.setup( e, f ); }, pose( e, p ) { const T = FLOOR.bridge.pose( e, p ), S = e.S, D = e.D, f = T.foot[ 0 ], hp = T.hips.clone().add( V( D.hipX, 0, 0 ) ), A = V( f.p.x, f.p.y + D.ankle, f.p.z ), d = A.sub( hp ), L = Math.min( d.length(), D.leg * 0.999 ), k = ( D.thigh ** 2 + L * L - D.shank ** 2 ) / ( 2 * D.thigh * L ), u = V( 0, 1, 0.25 ); d.normalize(); u.addScaledVector( d, - u.dot( d ) ).normalize(); const th = d.multiplyScalar( k ).addScaledVector( u, Math.sqrt( Math.max( 0, 1 - k * k ) ) ).applyQuaternion( T.q.clone().invert() ).setX( - 0.02 ); void S; T.foot[ 1 ] = { dir: th, knee: 8, ankle: 8 }; return T; },
	},
	clam: {
		label: 'Side-lying clam', group: 'Bodyweight', kit: 'Mat', loads: none, view: { az: 0.2, el: 0.18 }, grip: false, phases: { press: 'Open the top knee, heels touch', hold: 'Hips stacked, do not roll back', lower: 'Close slowly', pause: 'Knees together' }, muscles: { gluteMed: 1, glutes: 0.9, tfl: 0.35 }, form: { open: deg( 'Knee opening', 20, 45, 36 ) }, rig: async () => FLOOR.sidelift.rig(),
		setup( e, f ) { Object.assign( e.S, { a: f.open, hy: 0.2, tilt: 0, abd: 0, top: - 8 } ); }, ready( e ) { lieSide( e ); const S = e.S; S.top = e.root( ( x ) => { S.top = x; e.solve( { p: 0 } ); return - e.over( [ 'thighR', 'shinR' ], [ 'thighL', 'shinL' ] ) - 0.006; }, - 24, 8 ); S.fold = e.root( ( x ) => { S.fold = x; e.solve( { p: 0 } ); return e.over( [ 'footR' ], [ 'footL' ] ) + 0.004; }, - 0.6, 0.6 ); },
		pose( e, p ) { // the top leg turns about the line from its hip to its heel, so the heels never part

			const S = e.S, D = e.D, q = new THREE.Quaternion().setFromAxisAngle( V( 0, 0, 1 ), - 90 * rad ), k = 88, dir = e.thighDir( 1, 45, S.top ).normalize(), bend = X.clone().cross( dir ).normalize().applyAxisAngle( dir, S.fold ?? 0 ), foot = dir.clone().multiplyScalar( D.thigh + Math.cos( k * rad ) * D.shank ).addScaledVector( bend, Math.sin( k * rad ) * D.shank ).normalize(), r = S.a * p * rad;
			return { hips: V( - 0.1, S.hy, 0 ), q, spine: [ 0, S.tilt * 1.7 ], neck: [ 0, 0, S.head ?? 0 ], foot: [ { dir: e.thighDir( 0, 45, S.abd ), knee: k, ankle: 0 }, { dir: dir.applyAxisAngle( foot, r ), bend: bend.applyAxisAngle( foot, r ), knee: k, ankle: 0 } ], hand: () => [ pillow( e ), { p: V( - 0.1 + D.trunk * 0.60, MAT, D.arm * 0.50 ), flat: UP, d: V( - 0.1, 0, 1 ), pole: V( - 0.2, 0.6, 0.6 ) } ] };

		},
	},
	bicycle: {
		label: 'Bicycle crunch', group: 'Bodyweight', kit: 'Mat', loads: none, view: { az: 1.05, el: 0.22 }, grip: false, phases: { press: 'Elbow towards the opposite knee', hold: 'Low back stays down', lower: 'Back to the middle, pause', pause: 'Knees over hips' }, muscles: { abs: 1, obliques: 0.95, hipFlexors: 0.6, quads: 0.35 }, form: {}, rig: matRig,
		setup( e ) { e.S.T = supine( e, MAT, 0, 0.2 ); lieDown( e, V( 0, MAT, 0 ) ); e.S.y = [ 0, 0, 0 ]; }, ready( e ) { const S = e.S, o = V( 0, MAT, 0 ); for ( const j of [ 0, 1, 2 ] ) S.y[ j ] = e.press( ( x ) => { S.y[ j ] = x; }, - 0.05, 0.08, 'seat', { p: j / 2, o, sink: 0.010 } ); },
		pose( e, p ) { const S = e.S, T = S.T, t = smooth( p, 0, 1 ); return { hips: T.hips.clone().add( V( 0, S.y ? through( S.y, p ) : 0, 0 ) ), q: T.q, spine: [ lerp( 26, 38, t ), 0, lerp( 0, 32, t ) ], neck: [ lerp( 14, 16, t ), 0, 0 ], foot: [ { dir: e.thighDir( 0, lerp( 90, 112, t ), 2 ), knee: lerp( 90, 104, t ), ankle: 0 }, { dir: e.thighDir( 1, lerp( 90, 28, t ), 2 ), knee: lerp( 90, 8, t ), ankle: - 10 } ], hand: () => SIDES.map( ( s, i ) => ( { u: V( sg( i ) * lerp( 0.86, i ? 0.62 : 0.9, t ), 0.34, lerp( 0.42, i ? 0.72 : 0.3, t ) ), w: V( - sg( i ) * 0.45, 1, - 0.18 ), elbow: 138, palm: V( - sg( i ) * 0.7, - 0.5, 0.2 ), rest: true, fl: 0.4 } ) ) }; },
	},
};
void hang; void beside;
