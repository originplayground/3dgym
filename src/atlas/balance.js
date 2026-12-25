// Balance: standing work beside or holding a firm chair, as in the Otago programme, plus a star-excursion reach. Sources in src/coach/evidence.js.
import { V, eul, lerp, clamp, smooth, rad, SIDES } from './move.js';
import * as K from './kit.js';
import { midfoot, deg } from './standing.js';

const sg = ( i ) => i ? - 1 : 1, none = [], R = 0.016;
const seat = async () => { const c = K.chair( { r: R } ), g = K.group( c ); g.userData.chair = c; return g; };
/** Both hands on the top rail of a chair in front; the elbows stay a little bent. */
const rail = ( e, w = 0.13 ) => { const c = e.m.userData.chair, z = c.position.z, y = c.userData.h * c.scale.y; return SIDES.map( ( s, i ) => ( { p: V( c.position.x + sg( i ) * w, y, z ), a: V( sg( i ), 0, 0 ), d: V( 0, - 0.55, 1 ), pole: V( sg( i ) * 0.5, - 1, - 0.5 ), scap: [ 0, 0 ], fit: 0.02 } ) ); };
/** The chair in front. Someone too tall to reach the rail standing upright gets a higher one. */
const front = ( e, z, x = 0 ) => { const c = e.m.userData.chair, D = e.D, need = D.ankle + D.leg + D.trunk - Math.sqrt( ( D.arm * 0.95 ) ** 2 - 0.25 ** 2 ) - 0.16; c.position.set( x, 0, z ); c.scale.y = clamp( 1 + 1.4 * ( need / c.userData.h - 1 ), 1, 1.4 ); };
/** Standing on the right leg, the other one hanging free: the knee gives just enough for the shoe to touch the floor at the start. */
const oneLeg = ( e ) => { const S = e.S, D = e.D; S.f = { p: V( - D.hipX * 0.9, 0, 0 ), out: 4 }; S.x = - D.hipX * 0.62; S.k0 = 8; return S; };
const touch = ( e ) => { const S = e.S; S.k0 = e.press( ( x ) => { S.k0 = x; }, 1.5, 40, 'foot', { side: 'L', sink: 0.002 } ); };
const hipY = ( e ) => e.D.ankle + Math.sqrt( ( e.D.leg * 0.9965 ) ** 2 - ( e.S.x + e.S.f.p.x * 0 - e.D.hipX - e.S.f.p.x ) ** 2 );

export const BALANCE = {
	tandem: {
		label: 'Heel-to-toe stand', group: 'Balance', kit: 'Beside a chair', loads: none, view: { az: 0.75, el: 0.05 }, grip: false, still: 'balance', time: { up: 1.4, hold: 10, down: 1.4, pause: 1.2 }, phases: { press: 'Heel right in front of the toes', hold: 'Hold 10 seconds, look ahead', lower: 'Step back beside', pause: 'Swap the front foot' }, muscles: { gluteMed: 0.8, calves: 0.7, shins: 0.6, quads: 0.4, abs: 0.4 }, form: {}, rig: seat,
		setup( e ) { const c = e.m.userData.chair, D = e.D; c.rotation.y = - Math.PI / 2; c.position.set( - 0.52, 0, 0.12 ); e.S.z = 0.28; e.S.x = D.hipX * 0.5; },
		ready( e ) { const S = e.S; S.z = e.root( ( x ) => { S.z = x; e.solve( { p: 1 } ); return e.low( 'foot', V( 0, 0, 1 ), V(), 'L' ) + e.low( 'foot', V( 0, 0, - 1 ), V(), 'R' ) + 0.002; }, 0.16, 0.40 ); },
		pose( e, p ) { const D = e.D, S = e.S, u = smooth( p, 0, 0.8 ), up = Math.sin( Math.PI * u ), hy = D.ankle + Math.sqrt( ( D.leg * 0.9965 ) ** 2 - ( S.z * 0.5 * u ) ** 2 - ( D.hipX ) ** 2 ) - 0.002; return { hips: V( lerp( S.x * 0.9, 0, smooth( p, 0.4, 1 ) ) - S.x * 0.7 * up, hy, S.z * 0.5 * smooth( p, 0.2, 1 ) + 0.01 * ( 1 - p ) ), q: eul( 0, 0, 0 ), foot: [ { p: V( lerp( S.x * 2.6, 0, u ), 0.05 * up, S.z * u ), out: 0, pitch: - 6 * Math.sin( Math.PI * smooth( p, 0.35, 0.8 ) ), free: up > 0.001, pole: V( 0.02, 0.6, 1.2 ) }, { p: V( 0, 0, 0 ), out: 0, pole: V( - 0.02, 0.6, 1.2 ) } ], hand: () => SIDES.map( ( s, i ) => ( { u: V( sg( i ) * lerp( 0.15, 0.55, p ), - 1, 0.08 ), w: V( - sg( i ) * 0.2, 0.2, 1 ), elbow: 16, palm: V( - sg( i ), - 0.4, - 0.1 ), rest: true } ) ) }; },
	},
	toeraise: {
		label: 'Toe raise', group: 'Balance', kit: 'Chair', loads: none, view: { az: 1.05, el: 0.05 }, barR: R, phases: { press: 'Back onto the heels, toes up', hold: 'Tall, no leaning back', lower: 'Toes down slowly', pause: 'Whole foot down' }, muscles: { shins: 1, quads: 0.3, glutes: 0.3 }, form: { lift: deg( 'Toe lift', 9, 17, 14 ) }, rig: seat,
		setup( e, f ) { const S = e.S; S.f = e.plant( { stance: 0.85, toes: 5 } ); S.a = f.lift; front( e, 0.232 ); },
		pose( e, p ) { const D = e.D, S = e.S, a = - S.a * p, f = S.f.map( ( x ) => ( { ...x, p: x.p.clone().setY( - 0.0016 * smooth( p, 0, 0.4 ) * ( 1 - 0.7 * smooth( p, 0.6, 1 ) * smooth( S.a, 9, 15 ) ) ), pitch: a } ) ), A = e.ankleAt( f[ 0 ], 0 )[ 0 ], lean = 5 * p, z = lerp( 0.03, - 0.035, p ); return { hips: V( 0, A.y + Math.sqrt( ( D.leg * 0.997 ) ** 2 - ( A.x - D.hipX ) ** 2 - ( z - A.z ) ** 2 ), z ), q: eul( lean, 0, 0 ), neck: [ - lean * 0.6 ], foot: f, hand: () => rail( e, 0.16 ) }; },
	},
	sidelegraise: {
		label: 'Standing side leg raise', group: 'Balance', kit: 'Chair', loads: none, view: { az: 2.75, el: 0.06 }, barR: R, phases: { press: 'Leg out, toes face forward', hold: 'Trunk stays tall', lower: 'Return slowly', pause: 'Touch down' }, muscles: { gluteMed: 1, glutes: 0.45, tfl: 0.6 }, form: { height: deg( 'Height', 15, 35, 28 ) }, rig: seat,
		setup( e, f ) { oneLeg( e ).a = f.height; front( e, 0.27, e.S.x ); }, ready: touch,
		pose( e, p ) { const S = e.S, k = lerp( S.k0, 2, smooth( p, 0, 0.35 ) ); return { hips: V( S.x, hipY( e ), 0.02 ), q: eul( 1, 0, 0 ), foot: [ { dir: e.thighDir( 0, 1 + k / 2, lerp( 1, S.a, p ) ), knee: k, ankle: k / 2 + 1 }, S.f ], hand: () => rail( e ) }; },
	},
	legcurlstand: {
		label: 'Standing leg curl', group: 'Balance', kit: 'Chair', loads: none, view: { az: 2.0, el: 0.05 }, barR: R, phases: { press: 'Heel towards the bottom', hold: 'Knees side by side', lower: 'Lower slowly', pause: 'Touch down' }, muscles: { hams: 1, calves: 0.35, gluteMed: 0.4 }, form: { bend: deg( 'Knee bend', 60, 110, 92 ) }, rig: seat,
		setup( e, f ) { oneLeg( e ).a = f.bend; front( e, 0.27, e.S.x ); }, ready: touch,
		pose( e, p ) { const S = e.S, k = lerp( S.k0, S.a, p ); return { hips: V( S.x, hipY( e ), 0.02 ), q: eul( 1, 0, 0 ), foot: [ { dir: e.thighDir( 0, lerp( 1 + S.k0 / 2, 0, smooth( p, 0.1, 0.7 ) ) + 4 * Math.sin( Math.PI * smooth( p, 0, 0.8 ) ), 2 ), knee: k, ankle: lerp( S.k0 / 2 + 1, - 4, p ) + 16 * Math.sin( Math.PI * smooth( p, 0, 0.7 ) ) }, S.f ], hand: () => rail( e ) }; },
	},
	starreach: {
		label: 'Single-leg reach', group: 'Balance', kit: 'No equipment', loads: none, view: { az: 0.85, el: 0.06 }, grip: false, startsTop: true, phases: { lower: 'Bend the standing knee, reach', pause: 'Toes brush the floor', press: 'Stand up through the whole foot', hold: 'Level hips, then again' }, muscles: { gluteMed: 1, quads: 0.95, glutes: 0.6, hams: 0.45, calves: 0.5, abs: 0.4 }, form: { reach: { label: 'Reach', min: 34, max: 52, step: 1, unit: '% leg', male: 46, female: 46 } }, rig: async () => K.group( K.mat( { l: 0.01, w: 0.01, h: 0.001 } ) ),
		setup( e, f ) { const S = e.S, D = e.D; S.f = { p: V( D.hipX * 0.95, 0, 0 ), out: 4 }; S.l = f.reach / 100 * D.leg; S.in = 0; const at = ( k ) => D.ankle + Math.sqrt( D.thigh ** 2 + D.shank ** 2 + 2 * D.thigh * D.shank * Math.cos( k * rad ) ); S.top = at( 4 ) - 0.001; let k = 40; const far = ( x ) => { const y = at( x ), r = e.squat( { foot: S.f, y, ratio: 0.7, over: V( 0, D.trunk * 0.7, 0.06 ), z: midfoot( e ) } ); return Math.hypot( y - D.ankle, S.l - r.hip.z, D.hipX * 0.9 ); }; while ( k < 95 && far( k ) > D.leg * 0.985 ) k ++; S.low = at( k ); S.y = 0; },
		ready( e ) { const S = e.S; for ( let n = 0; n < 2; n ++ ) { S.y = e.press( ( x ) => { S.y = x; }, - 0.05, 0.08, 'foot', { side: 'R', sink: 0.001 } ); S.in = e.root( ( x ) => { S.in = x; e.solve( { p: 0 } ); return e.angles().L.kneeLine; }, - 0.6, 0.9 ); } },
		pose( e, p ) { const D = e.D, S = e.S, t = 1 - p, r = e.squat( { foot: S.f, y: lerp( S.low, S.top, p ), ratio: 0.7, over: V( 0, D.trunk * 0.7, 0.06 ), z: midfoot( e ) } ), pole = e.kneeOut( S.f, 0 ); pole.x += S.in * smooth( t, 0, 0.5 ); const g = smooth( t, 0, 0.85 ); return { hips: r.hip.clone().setX( D.hipX * 0.06 ), q: eul( r.lean, 0, 0 ), neck: [ - r.lean * 0.45 ], foot: [ { ...S.f, pole }, { p: V( lerp( - D.hipX * 0.9, - 0.02, g ), lerp( 0.10, S.y, smooth( t, 0.2, 1 ) ), lerp( 0.02, S.l, g ) ), out: 3, pitch: lerp( 0, 8, g ), stiff: true, free: true, pole: V( - 0.05, 1, 0.8 ) } ], hand: () => SIDES.map( ( s, i ) => ( { world: true, u: V( sg( i ) * lerp( 0.25, 0.85, t ), - 1, lerp( 0.05, 0.35, t ) ), w: V( - sg( i ) * 0.2, 0.3, 1 ), elbow: lerp( 14, 24, t ), palm: V( - sg( i ), - 0.5, 0 ), rest: true } ) ) }; },
	},
};
void clamp; export { rail, front, oneLeg, touch, hipY, seat };
