// Speed and agility: quick feet on the spot and a few steps to the side and back. Order, posture and common mistakes follow the US Marine Corps warm-up films with
// their written steps and the US Army's ATP 7-22.02 ( src/coach/pages.js ); the films set the rhythm. The Army runs its drills over about 25 metres: here
// they travel a few steps one way and the same steps back, facing the same way throughout, as the Army text asks.
import { V, eul, lerp, smooth, SIDES } from './move.js';
import * as K from './kit.js';
import { midfoot, deg } from './standing.js';
import { curve, legY, raise, stand } from './power.js';
import { arm, legOf, thigh, air, mixPole } from './plyo.js';

const GROUP = 'Speed & agility', sg = ( i ) => i ? - 1 : 1, G = 9.81, wrap = ( t, T ) => ( ( t % T ) + T ) % T, bare = async () => K.group( K.mat( { l: 0.01, w: 0.01, h: 0.001 } ) );
const base = { group: GROUP, kit: 'No equipment', loads: [], cycle: true, quick: true, grip: false, rig: bare };
const secs = ( label, min, max, v, step = 0.05 ) => ( { label, min, max, step, unit: 's', male: v, female: v } );

/** A footwork drill, written for its first half; the second half is the first in a mirror ( left is right, +x is -x ).
 *  steps: { i, a, b, x, z, dn, lo, up, to } foot i is on the floor from a to b seconds at x, z, landing with the heel dn degrees up, rolling down to lo and leaving at up;
 *         to: how it travels to its next contact: { lift, z } a low path, or { mids: [ [ share, leg ] ] } a leg shape in the air ( see thigh in plyo.js ).
 *  x: hips to the side, y: heights { t, y, fly } ( fly: free flight until the next one, under gravity ), lean, yaw, roll: curves; arm: the left arm over the whole cycle, the right arm does the same half a cycle later. */
function drill( e, h, { steps, x = [ [ 0, 0 ] ], y, z = 0, lean, yaw = [ [ 0, 0 ] ], roll = [ [ 0, 0 ] ], arm: A, free = 0 } ) {

	const S = e.S, D = e.D, T = e.period = 2 * h, twice = ( k, s ) => curve( [ ...k, ...k.map( ( [ t, v ] ) => [ t + h, s * v ] ) ], T ); S.h = h; S.zh = z; S.free = free;
	S.x = twice( x, - 1 ); S.yaw = twice( yaw, - 1 ); S.roll = twice( roll, - 1 ); S.lean = typeof lean === 'number' ? () => lean : twice( lean, 1 ); S.arm = curve( A, T );
	S.feet = [ 0, 1 ].map( ( i ) => [ ...steps.filter( ( s ) => s.i === i ).map( ( s ) => ( { ...s } ) ), ...steps.filter( ( s ) => s.i !== i ).map( ( s ) => ( { ...s, i, a: s.a + h, b: s.b + h, x: - s.x } ) ) ].map( ( s ) => { const n = Math.floor( s.a / T ); return { ...s, a: s.a - n * T, b: s.b - n * T }; } ).sort( ( p, q ) => p.a - q.a ) );
	// heights: free flight where nothing touches the floor, a smooth curve that takes over its speed where something does
	const Y = y( ( i, t, knee, pitch ) => { const f = S.feet[ i ].find( ( s ) => wrap( t - s.a, T ) <= s.b - s.a + 1e-6 ) ?? S.feet[ i ][ 0 ], l = raise( e, { p: V(), out: 5 }, pitch ); return D.ankle + l.y + legY( D, knee, f.x + sg( i ) * Math.abs( l.x ) - S.x( t ) - sg( i ) * D.hipX, ( f.z ?? 0 ) + l.z - z ); } ), n = Y.length, at = ( k ) => { const w = Math.floor( k / n ), q = Y[ k - w * n ]; return { ...q, t: q.t + w * h }; };
	const slope = ( k ) => { const o = at( k - 1 ), c = at( k ), q = at( k + 1 ); if ( c.fly ) return ( q.y - c.y ) / ( q.t - c.t ) + G * ( q.t - c.t ) / 2; if ( o.fly ) return ( c.y - o.y ) / ( c.t - o.t ) - G * ( c.t - o.t ) / 2; const p = ( c.y - o.y ) / ( c.t - o.t ), r = ( q.y - c.y ) / ( q.t - c.t ); return p * r <= 0 ? 0 : 2 * p * r / ( p + r ); }, M = Y.map( ( _, k ) => slope( k ) );
	S.y = ( t ) => { t = wrap( t, h ); let k = n - 1; while ( k >= 0 && Y[ k ].t > t + 1e-9 ) k --; const a = at( k ), b = at( k + 1 ), d = b.t - a.t, u = ( t - a.t ) / d, m = M[ ( k + n ) % n ], w = M[ ( k + 1 + n ) % n ]; if ( a.fly ) { const s = t - a.t; return a.y + m * s - G * s * s / 2; } const u2 = u * u, u3 = u2 * u; return a.y * ( 2 * u3 - 3 * u2 + 1 ) + m * d * ( u3 - 2 * u2 + u ) + b.y * ( 3 * u2 - 2 * u3 ) + w * d * ( u3 - u2 ); };
	S.up = Y.filter( ( q ) => q.fly ).map( ( q ) => [ q.t, ( Y[ Y.indexOf( q ) + 1 ]?.t ?? Y[ 0 ].t + h ) ] );

}
const body = ( S, t ) => ( { hips: V( S.x( t ), S.y( t ), S.zh ), q: eul( S.lean( t ), S.yaw( t ), S.roll( t ) ) } );
const planted = ( s, u ) => ( { p: V( s.x, 0, s.z ?? 0 ), out: s.out ?? 5, pitch: u < 0.4 ? lerp( s.dn ?? 0, s.lo ?? 0, smooth( u, 0, 0.4 ) ) : lerp( s.lo ?? 0, s.up ?? 0, smooth( u, s.from ?? 0.55, 1 ) ) } );
/** Hips too high for a foot that is this flat: the heel comes up until the leg reaches. */
function tiptoe( e, f, i, hips, q ) { const D = e.D, h = V( sg( i ) * D.hipX, 0, 0 ).applyQuaternion( q ).add( hips ), L = D.leg * 0.9975, short = ( a ) => { f.pitch = a; return e.ankleAt( f, i )[ 0 ].distanceTo( h ) > L; }; const a0 = Math.max( 0, f.pitch ); if ( ! short( f.pitch ) ) return; let lo = a0, hi = 46; if ( short( hi ) ) return; for ( let n = 0; n < 10; n ++ ) { const m = ( lo + hi ) / 2; if ( short( m ) ) lo = m; else hi = m; } f.pitch = hi; }
function pose( e, p ) {

	const S = e.S, T = e.period, t = wrap( p * T, T ), { hips, q } = body( S, t ), yaw = S.yaw( t ), roll = S.roll( t ), lean = S.lean( t );
	const foot = SIDES.map( ( _, i ) => {

		const L = S.feet[ i ], n = L.length, on = L.find( ( s ) => wrap( t - s.a, T ) < s.b - s.a ); let f;
		if ( on ) { f = planted( on, wrap( t - on.a, T ) / ( on.b - on.a ) ); tiptoe( e, f, i, hips, q ); f.free = Math.abs( f.pitch ) > 0.05; if ( ! f.free ) f.pitch = 0; f.pole = e.kneeOut( f, i ); return f; }
		let k = 0, best = 9; L.forEach( ( s, j ) => { const d = wrap( t - s.b, T ); if ( d < best ) { best = d; k = j; } } ); const a = L[ k ], b = L[ ( k + 1 ) % n ], gap = wrap( b.a - a.b, T ), u = best / gap, to = a.to ?? {};
		if ( to.mids ) { // a shape of the leg, joined to the push-off and to the landing

			const c = ( a.leg ??= curve( [ [ 0, legOf( e, ...Object.values( body( S, a.b ) ), i, { ...planted( a, 1 ) } ) ], ...to.mids, [ 1, legOf( e, ...Object.values( body( S, b.a ) ), i, { ...planted( b, 0 ) } ) ] ] ) )( u ); f = air( e, hips, q, i, c, 5 ); return mixPole( f, e.kneeOut( { out: 5 }, i ), smooth( Math.sin( Math.PI * u ), 0, 0.5 ) );

		}
		const m = smooth( u, 0, 1 ), up = Math.sin( Math.PI * u ), lag = to.early ? smooth( u, 0, to.early ) : m; f = { p: V( lerp( a.x, b.x, m ), ( to.lift ?? 0.05 ) * up ** 1.3, lerp( a.z ?? 0, b.z ?? 0, lag ) + ( to.z ?? 0 ) * up ), out: lerp( a.out ?? 5, b.out ?? 5, m ), pitch: lerp( a.up ?? 0, b.dn ?? 0, m ) + ( to.point ?? 8 ) * up, free: true }; f.pole = e.kneeOut( f, i );
		{ const H = V( sg( i ) * e.D.hipX, 0, 0 ).applyQuaternion( q ).add( hips ), A = e.ankleAt( f, i )[ 0 ], y = H.y - Math.sqrt( Math.max( 0, ( e.D.leg * 0.996 ) ** 2 - ( A.x - H.x ) ** 2 - ( A.z - H.z ) ** 2 ) ); if ( A.y < y ) f.p.y += y - A.y; } return f; // in the air the foot goes up with the hips

	} );
	return { hips, q, spine: [ S.curl ?? 0, - roll * 0.8, - yaw ], neck: [ - lean * 0.6 ], free: 0.3, foot, hand: () => { const c = [ S.arm( t ), S.arm( t + T / 2 ) ]; return c.map( ( a, i ) => e.X.palmUp ? { u: V( sg( i ), - 0.05, 0.05 ), w: V( 0, 0.4, 1 ), elbow: a[ 2 ], palm: UP, rest: true, fl: 0.5 } : arm( i, a ) ); } };

}
const UP = V( 0, 1, 0 );
/** A crouch that is in balance: hips behind, trunk forward, for this knee bend. */
const crouch = ( e, knee, stance = 1.1 ) => { const f = e.plant( { stance, toes: 5 } )[ 0 ], o = { foot: f, ratio: 0.95, over: V( 0, e.D.trunk * 0.75, 0.05 ), z: midfoot( e ) }, r = stand( e, o, e.D.ankle + legY( e.D, knee, f.p.x - e.D.hipX ) ); return { z: r.hip.z, lean: r.lean }; };

/** Muscle bursts per side, read off the feet: what carries and pushes while the foot is down, what lifts while it travels. */
const STANCE = { quads: [ 0.4, 0.55, 1 ], glutes: [ 0.55, 0.6, 1 ], calves: [ 0.7, 0.45, 1 ], soleus: [ 0.55, 0.6, 1 ], gluteMed: [ 0.45, 0.65, 1 ], adductors: [ 0.3, 0.5, 0.7 ] }, AIR = { hipFlexors: [ 0.4, 0.4, 1 ], hams: [ 0.35, 0.45, 1 ], shins: [ 0.75, 0.4, 0.9 ], adductors: [ 0.6, 0.45, 1 ], tfl: [ 0.45, 0.45, 1 ], gluteMed: [ 0.4, 0.4, 0.8 ] };
const work = ( e ) => { const T = e.period, S = e.S, steady = { abs: 0.8, obliques: 0.8, erectors: 0.7, sideDelts: 0.8, delts: 0.6 }; return Object.fromEntries( Object.keys( e.X.muscles ).map( ( k ) => [ k, [ 0, 1 ].map( ( i ) => steady[ k ] ? [ [ 0, 9, steady[ k ] ] ] : S.feet[ i ].flatMap( ( s, j, L ) => { const n = L[ ( j + 1 ) % L.length ], g = wrap( n.a - s.b, T ), out = [], w = ( [ c, d, a ], t0, l ) => [ wrap( t0 + c * l, T ) / T, Math.max( 0.012, d * l / T ), a ]; if ( STANCE[ k ] ) out.push( w( STANCE[ k ], s.a, s.b - s.a ) ); if ( AIR[ k ] && g > 0.05 ) out.push( w( AIR[ k ], s.b, g ) ); return out; } ) ) ] ) ); };

/** Four crossing steps to the left, right foot crossing. first: 1 in front, -1 behind. */
function crossing( e, { st, knee, lift, turn, first, w, cr = 0.12, dz = 0.13, arms, lean, z, pitch, extra = 0.16 } ) {

	const h = 4 * st + extra, x0 = - cr - w / 2, x1 = x0 + cr + w, sw = 0.86 * st, on = ( k ) => k * st + extra * 0.5, at = ( k ) => on( k ) + sw, lo = pitch, c = { lo, dn: lo + 6, up: lo + 18, from: 0.6 }, to = { lift, early: 0.55 }, zl = 0;
	drill( e, h, { z, lean, arm: arms, steps: [ { i: 1, a: at( 0 ), b: on( 2 ), x: x0 + cr, z: first * dz, ...c, to }, { i: 0, a: at( 1 ), b: on( 3 ), x: x1, z: zl, ...c, to }, { i: 1, a: at( 2 ), b: h + on( 1 ), x: x1 + cr, z: - first * dz, ...c, to }, { i: 0, a: at( 3 ), b: h + on( 0 ), x: x1 + cr + w, z: zl, ...c, to } ],
		x: [ [ on( 0 ), x0 - 0.16 ], [ at( 0 ), x0 + 0.02 ], [ at( 1 ), ( x0 + cr + x1 ) / 2 - 0.02 ], [ at( 2 ), x1 + 0.02 ], [ at( 3 ), x1 + cr + w / 2 - 0.02 ] ], yaw: [ [ 0, 0 ], [ at( 0 ) - 0.02, first * turn ], [ at( 1 ), 0 ], [ at( 2 ) - 0.02, - first * turn ], [ at( 3 ), 0 ] ],
		y: ( Y ) => { const lvl = Math.min( Y( 0, at( 0 ), knee, lo ), Y( 0, at( 2 ), knee, lo ), Y( 1, at( 1 ), knee * 0.8, lo ), Y( 0, at( 3 ), knee * 0.8, lo ) ); return [ 0, 1, 2, 3 ].flatMap( ( k ) => [ { t: at( k ) - sw * 0.45, y: lvl + 0.006 }, { t: at( k ), y: lvl - 0.006 } ] ); } } );
	e.S.t = [ on, at ]; return h;

}
/** Side steps to the left that never cross: the back foot pushes, the front foot reaches, the back foot follows to the same distance. */
function sliding( e, { n = 2, d, s, w, knee, z, lean, arms, lo = 0, wait = 0.14, curl = 0, tilt = 0 } ) {

	const h = n * d + wait, X0 = - n * s / 2, steps = [], x = [], roll = [], c = ( k ) => X0 + k * s; for ( let k = 0; k < n; k ++ ) { const t = wait / 2 + k * d, q = { lo, dn: lo + 4, from: 0.5, out: 5 };
		steps.push( { i: 0, a: t + 0.50 * d, b: ( k === n - 1 ? h + wait / 2 + 0.50 * d : t + d + 0.10 * d ), x: c( k + 1 ) + w / 2, ...q, up: k === n - 1 ? lo + 30 : lo + 10, to: { lift: 0.045 } }, { i: 1, a: t + 0.97 * d, b: k === n - 1 ? h + wait / 2 + 0.10 * d : t + d + 0.50 * d, x: c( k + 1 ) - w / 2, ...q, up: k === n - 1 ? lo + 10 : lo + 30, to: { lift: 0.045 } } );
		x.push( [ t + 0.06 * d, c( k ) + 0.01 * k ], [ t + 0.5 * d, c( k ) + s * 0.50 ] ); roll.push( [ t, 0 ], [ t + 0.5 * d, tilt ] ); }
	e.S.curl = curl; drill( e, h, { steps, x, roll, z, lean, arm: arms( h, ( k, u ) => wait / 2 + ( k + u ) * d ), y: ( Y ) => { const t = wait / 2, l = Y( 0, t, knee, lo ); return Array.from( { length: n } ).flatMap( ( _, k ) => [ { t: t + ( k + 0.04 ) * d, y: l - 0.006 }, { t: t + ( k + 0.5 ) * d, y: l + 0.004 }, { t: t + ( k + 0.8 ) * d, y: l + 0.012 } ] ); } } ); return h;

}
const beats = ( e, list ) => { const T = e.period, h = T / 2; e.beats = [ 0, h ].flatMap( ( o ) => list.map( ( [ t, k ] ) => [ ( o + t ) / T, k ] ) ); e.beats.at( - 1 )[ 0 ] = 1.01; };
const RUN = [ [ 0, [ - 38, 10, 88, 0.12 ] ], [ 0.5, [ 42, 8, 92, 0.22 ] ] ], run = ( T, off = 0 ) => RUN.map( ( [ t, a ] ) => [ wrap( t + off, 1 ) * T, a ] ).sort( ( a, b ) => a[ 0 ] - b[ 0 ] );

export const AGILITY = {
	highknees: {
		label: 'High knees', ...base, view: { az: 0.95, el: 0.03 }, phases: { left: 'Left knee to hip height', right: 'Right knee to hip height' }, muscles: { hipFlexors: 1, calves: 0.9, quads: 0.7, glutes: 0.6, soleus: 0.7, shins: 0.5, abs: 0.6 }, form: { knee: deg( 'Knee height', 75, 98, 92 ), step: secs( 'One step', 0.25, 0.36, 0.26, 0.01 ) },
		setup( e, f ) { const h = f.step, k = f.knee, on = h * 0.54, X = e.D.hipX * 0.75; drill( e, h, { z: 0, lean: 4, arm: run( 2 * h, 0.5 + 0.27 / 2 ), x: [ [ 0, 0.006 ], [ h * 0.5, 0.012 ] ], steps: [ { i: 0, a: 0, b: on, x: X, z: - 0.05, dn: 20, lo: 7, up: 32, from: 0.5, to: { mids: [ [ 0.2, thigh( e, 16, 1, 72, 44 ) ], [ 0.52, thigh( e, k, 1, 104, 4 ) ], [ 0.82, thigh( e, 42, 1, 58, 6 ) ] ] } } ], y: ( Y ) => [ { t: 0, y: Y( 0, 0, 17, 20 ) }, { t: on, y: Y( 0, on, 9, 32 ), fly: true } ] } ); e.beats = [ [ 0.5, 'right' ], [ 1.01, 'left' ] ]; }, pose,
	},
	buttkick: {
		label: 'Butt kicks', ...base, view: { az: 1.25, el: 0.03 }, phases: { left: 'Left heel under the hip', right: 'Right heel under the hip' }, muscles: { hams: 1, calves: 0.9, soleus: 0.7, quads: 0.6, glutes: 0.5, hipFlexors: 0.6, abs: 0.4 }, form: { bend: deg( 'Knee bend', 110, 142, 134 ), step: secs( 'One step', 0.27, 0.4, 0.29, 0.01 ) },
		setup( e, f ) { const h = f.step, on = h * 0.54, X = e.D.hipX * 0.8; drill( e, h, { z: 0, lean: 5, arm: run( 2 * h, 0.5 + 0.27 / 2 ), x: [ [ 0, 0.006 ], [ h * 0.5, 0.012 ] ], steps: [ { i: 0, a: 0, b: on, x: X, z: - 0.06, dn: 18, lo: 7, up: 32, from: 0.5, to: { mids: [ [ 0.26, thigh( e, 10, 1, 86, 68 ) ], [ 0.52, thigh( e, 46, 1, f.bend, f.bend - 50 ) ], [ 0.8, thigh( e, 34, 1, 72, 36 ) ] ] } } ], y: ( Y ) => [ { t: 0, y: Y( 0, 0, 18, 18 ) }, { t: on, y: Y( 0, on, 9, 32 ), fly: true } ] } ); e.beats = [ [ 0.5, 'right' ], [ 1.01, 'left' ] ]; }, pose,
	},
	shuffle: {
		label: 'Lateral shuffle', ...base, view: { az: 0.12, el: 0.05 }, phases: { push: 'Push off the back foot', gather: 'Feet back to the same distance, never touching' }, muscles: { gluteMed: 1, glutes: 0.9, quads: 0.95, adductors: 0.7, calves: 0.6, soleus: 0.6, hams: 0.4, erectors: 0.5, abs: 0.4 }, form: { depth: deg( 'Knee bend', 45, 80, 70 ), step: { label: 'Step', min: 0.35, max: 0.6, step: 0.05, unit: 'm', male: 0.5, female: 0.45 } },
		setup( e, f ) { const c = crouch( e, f.depth ), d = 0.7; sliding( e, { d, s: f.step, w: e.D.shX * 2.3, knee: f.depth, ...c, arms: ( h, at ) => [ 0, 1 ].flatMap( ( m ) => [ 0, 1 ].flatMap( ( k ) => [ [ m * h + at( k, 0.05 ), [ 26, 18, 88, 0.05 ] ], [ m * h + at( k, 0.55 ), [ 34, 24, 80, 0.02 ] ] ] ) ) } ); beats( e, [ [ 0.07 + 0.5 * d, 'push' ], [ 0.07 + d, 'gather' ], [ 0.07 + 1.5 * d, 'push' ], [ 0.14 + 2 * d, 'gather' ] ] ); }, pose,
	},
	sideslide: {
		label: 'Side slide with arm swing', ...base, view: { az: 0.12, el: 0.04 }, phases: { open: 'Feet apart, arms swing out and up', cross: 'Feet back, arms cross in front' }, muscles: { gluteMed: 1, calves: 0.8, quads: 0.7, glutes: 0.7, adductors: 0.7, soleus: 0.6, sideDelts: 0.7, abs: 0.3 }, form: { step: { label: 'Step', min: 0.3, max: 0.55, step: 0.05, unit: 'm', male: 0.45, female: 0.4 } },
		setup( e, f ) { const c = crouch( e, 30, 0.8 ), d = 0.62; sliding( e, { d, s: f.step, w: e.D.hipX * 2.3, knee: 30, ...c, lo: 6, arms: ( h, at ) => [ 0, 1 ].flatMap( ( m ) => [ 0, 1 ].flatMap( ( k ) => [ [ m * h + at( k, 0.02 ), [ ( m + k ) % 2 ? 58 : 38, - 16, 22, 0.5 ] ], [ m * h + at( k, 0.27 ), [ 16, 62, 14, 0.1 ] ], [ m * h + at( k, 0.52 ), [ 6, 128, 14, 0.05 ] ], [ m * h + at( k, 0.77 ), [ 18, 58, 14, 0.1 ] ] ] ) ) } ); beats( e, [ [ 0.07 + 0.55 * d, 'open' ], [ 0.07 + d, 'cross' ], [ 0.07 + 1.55 * d, 'open' ], [ 0.14 + 2 * d, 'cross' ] ] ); }, pose,
	},
	lateralskip: {
		label: 'Lateral skip', ...base, view: { az: 0.15, el: 0.04 }, phases: { step: 'Step to the side, toes forward', hop: 'Hop on that foot, other knee up' }, muscles: { calves: 1, hipFlexors: 0.9, gluteMed: 0.9, glutes: 0.7, quads: 0.7, soleus: 0.7, adductors: 0.4, abs: 0.4 }, form: { hop: { label: 'Hop to the side', min: 0.1, max: 0.3, step: 0.02, unit: 'm', male: 0.2, female: 0.18 }, knee: deg( 'Knee height', 70, 100, 90 ) },
		setup( e, f ) {

			const s = 0.5, h = 3 * s, w = e.D.shX * 2, dl = f.hop, g = 0.12, x0 = ( w - 3 * dl - g ) / 2, X = [ x0, x0 + dl - w, x0 + 2 * dl + g ], steps = [], hx = [], mids = [ [ 0.24, thigh( e, 30, 2, 70, 34 ) ], [ 0.5, thigh( e, f.knee, 2, 98, 4 ) ], [ 0.8, thigh( e, 40, 3, 56, 4 ) ] ];
			X.forEach( ( x, k ) => { const i = k % 2, t = k * s, c = { i, z: - 0.05, dn: 16, lo: 4, up: 30, from: 0.5 }; steps.push( { ...c, a: t, b: t + 0.2, x, to: { lift: 0.012, point: 4 } }, { ...c, a: t + 0.31, b: t + s + 0.02, x: x + dl, up: 24, to: { mids } } ); hx.push( [ t + 0.1, x - sg( i ) * e.D.hipX * 0.62 + dl * 0.1 ], [ t + 0.36, x + dl - sg( i ) * e.D.hipX * 0.62 ] ); } );
			drill( e, h, { z: 0, lean: 3, steps, x: hx, arm: [ 0, 1, 2, 3, 4, 5 ].map( ( k ) => [ k * s + 0.27, k % 2 ? [ - 34, 11, 72, 0.12 ] : [ 42, 9, 84, 0.2 ] ] ), y: ( Y ) => [ 0, 1, 2 ].flatMap( ( k ) => { const t = k * s, i = k % 2; return [ { t: t + 0.02, y: Y( i, t + 0.02, 15, 14 ) }, { t: t + 0.2, y: Y( i, t + 0.19, 9, 28 ), fly: true }, { t: t + 0.31, y: Y( i, t + 0.32, 15, 15 ) } ]; } ) } );
			beats( e, [ 0, 1, 2 ].flatMap( ( k ) => [ [ k * s + 0.16, 'step' ], [ ( k + 1 ) * s, 'hop' ] ] ) );

		}, pose,
	},
	carioca: {
		label: 'Carioca', ...base, palmUp: true, view: { az: 0.2, el: 0.05 }, phases: { behind: 'Cross behind', open: 'Step out, feet parallel', front: 'Cross in front, hips turn, chest does not' }, muscles: { gluteMed: 1, adductors: 0.9, obliques: 0.9, calves: 0.8, hipFlexors: 0.6, quads: 0.6, glutes: 0.6, sideDelts: 0.5 }, form: { step: { label: 'Stride', min: 0.3, max: 0.5, step: 0.02, unit: 'm', male: 0.42, female: 0.38 }, turn: deg( 'Hip turn', 15, 40, 30 ) },
		setup( e, f ) { const st = 0.26; crossing( e, { st, knee: 20, lift: 0.075, turn: f.turn, first: - 1, w: f.step, lean: 3, z: 0.01, pitch: 9, arms: [ [ 0, [ 0, 88, 5, 0 ] ], [ 0.6, [ 0, 88, 5, 0 ] ] ] } ); const [ , at ] = e.S.t; beats( e, [ [ at( 0 ), 'behind' ], [ at( 1 ), 'open' ], [ at( 2 ), 'front' ], [ e.period / 2, 'open' ] ] ); }, pose: ( e, p ) => pose( e, p + 0.5 ),
	},
	sidecross: {
		label: 'Crossover', ...base, view: { az: 0.2, el: 0.05 }, phases: { front: 'Cross in front of the lead leg', open: 'Uncross', behind: 'Cross behind' }, muscles: { gluteMed: 1, quads: 0.95, glutes: 0.8, adductors: 0.8, calves: 0.7, soleus: 0.6, hipFlexors: 0.5, erectors: 0.5, abs: 0.4 }, form: { step: { label: 'Stride', min: 0.3, max: 0.5, step: 0.02, unit: 'm', male: 0.4, female: 0.36 }, depth: deg( 'Knee bend', 35, 60, 46 ) },
		setup( e, f ) { const st = 0.3, c = crouch( e, f.depth ); crossing( e, { st, knee: f.depth, lift: 0.085, turn: 12, first: 1, w: f.step, lean: c.lean, z: c.z, pitch: 6, dz: 0.14, arms: [ [ 0, [ 6, 16, 90, 0 ] ], [ 0.5, [ 10, 18, 90, 0 ] ] ] } ); const [ , at ] = e.S.t; beats( e, [ [ at( 0 ), 'front' ], [ at( 1 ), 'open' ], [ at( 2 ), 'behind' ], [ e.period / 2, 'open' ] ] ); }, pose,
	},
	halflateral: {
		label: 'Half-squat laterals', ...base, view: { az: 0.2, el: 0.05 }, phases: { step: 'Stay in the half squat, step to the side', hop: 'Hop after it, trunk still', stick: 'Land soft, feet straight ahead' }, muscles: { quads: 1, glutes: 0.95, gluteMed: 0.9, adductors: 0.6, calves: 0.7, soleus: 0.6, hams: 0.5, erectors: 0.5 }, form: { depth: deg( 'Knee bend', 60, 95, 78 ), step: { label: 'Distance', min: 0.3, max: 0.6, step: 0.05, unit: 'm', male: 0.5, female: 0.45 } },
		setup( e, f ) {

			const c = crouch( e, f.depth ), n = 0.85, h = 2 * n, w = e.D.shX * 2.2, s = f.step, k = { lo: 0, dn: 14, out: 5 }, L = w / 2, steps = [], P = { ...k };
			// count 1: the left foot steps, both hop and land; count 2: the same back to the right, right foot first; counts 3 and 4 are the mirror
			steps.push( { ...P, i: 0, a: 0.30, b: 0.46, x: L + s * 0.72, dn: 4, up: 26, from: 0.3, to: { lift: 0.012 } }, { ...P, i: 0, a: 0.58, b: n + 0.46, x: L + s, up: 26, from: 0.82, to: { lift: 0.05 } }, { ...P, i: 1, a: 0.58, b: n + 0.08, x: - L + s, up: 8, from: 0.8, to: { lift: 0.045 } }, { ...P, i: 1, a: n + 0.30, b: n + 0.46, x: - L + s * 0.28, dn: 4, up: 26, from: 0.3, to: { lift: 0.012 } }, { ...P, i: 1, a: n + 0.58, b: h + 0.08, x: - L, up: 8, from: 0.8, to: { lift: 0.045 } }, { ...P, i: 0, a: n + 0.58, b: h + 0.46, x: L, up: 26, from: 0.82, to: { lift: 0.05 } } );
			drill( e, h, { ...c, steps, x: [ [ 0.02, 0 ], [ 0.30, s * 0.42 ], [ 0.58, s * 0.95 ], [ 0.72, s ], [ n + 0.02, s ], [ n + 0.30, s * 0.58 ], [ n + 0.58, s * 0.05 ], [ n + 0.72, 0 ] ], arm: [ [ 0, [ 36, 22, 108, 0.0 ] ], [ h, [ 38, 22, 106, 0.0 ] ] ], y: ( Y ) => { const l = Y( 0, 0, f.depth, 0 ); return [ 0, n ].flatMap( ( t ) => [ { t: t + 0.06, y: l }, { t: t + 0.30, y: l + 0.004 }, { t: t + 0.46, y: l + 0.055, fly: true }, { t: t + 0.58, y: l + 0.045 }, { t: t + 0.72, y: l - 0.008 } ] ); } } );
			beats( e, [ 0, n ].flatMap( ( t ) => [ [ t + 0.32, 'step' ], [ t + 0.58, 'hop' ], [ t + n, 'stick' ] ] ) );

		}, pose,
	},
	straddlehop: {
		label: 'Side straddle hop', ...base, view: { az: 0.3, el: 0.04 }, phases: { together: 'Feet together, arms at the sides', open: 'Hop the feet apart, arms straight and up', cross: 'Hands cross overhead, switch the front one', close: 'Hop back together' }, muscles: { calves: 1, gluteMed: 0.8, sideDelts: 0.9, quads: 0.7, adductors: 0.7, glutes: 0.5, soleus: 0.7, abs: 0.3 }, form: { width: { label: 'Feet apart', min: 1.6, max: 2.6, step: 0.1, unit: '× hips', male: 2.3, female: 2.2 }, pace: secs( 'One hop out and back', 1.0, 1.6, 1.33 ) },
		setup( e, f ) {

			const h = f.pace, D = e.D, N = D.hipX * 0.62, W = D.hipX * f.width * 1.25, k = h / 1.33, t = [ 0.24, 0.50, 0.80, 1.06 ].map( ( x ) => x * k ), z = - 0.03, c = { z, dn: 22, lo: 2, up: 32, from: 0.45 }, steps = [ 0, 1 ].flatMap( ( i ) => [ { ...c, i, a: t[ 1 ], b: t[ 2 ], x: sg( i ) * W, out: 14, to: { lift: 0.015, point: 4 } }, { ...c, i, a: t[ 3 ], b: h + t[ 0 ], x: sg( i ) * N, from: 0.62, to: { lift: 0.015, point: 4 } } ] );
			const A = ( m ) => [ [ m * h + 0.05, [ 4, 9, 4, 0.08 ] ], [ m * h + ( t[ 0 ] + t[ 1 ] ) / 2, [ 0, 92, 4, 0.02 ] ], [ m * h + lerp( t[ 1 ], t[ 2 ], 0.45 ), [ m ? 9 : - 7, 198, 5, 0.02 ] ], [ m * h + lerp( t[ 2 ], t[ 3 ], 0.5 ), [ 0, 100, 4, 0.02 ] ], [ m * h + t[ 3 ] + 0.09 * k, [ 4, 18, 4, 0.08 ] ] ];
			drill( e, h, { z: - 0.02, lean: 5, steps, arm: [ ...A( 0 ), ...A( 1 ) ], y: ( Y ) => { const m = ( a, b ) => ( a + b ) / 2; return [ { t: m( 0, t[ 0 ] ) * 0.55, y: Y( 0, 0, 40, 6 ) }, { t: t[ 0 ], y: Y( 0, t[ 0 ], 8, 30 ), fly: true }, { t: t[ 1 ], y: Y( 0, t[ 1 ], 16, 20 ) }, { t: m( t[ 1 ], t[ 2 ] ), y: Y( 0, m( t[ 1 ], t[ 2 ] ), 48, 4 ) }, { t: t[ 2 ], y: Y( 0, t[ 2 ], 10, 30 ), fly: true }, { t: t[ 3 ], y: Y( 0, t[ 3 ], 18, 20 ) } ]; } } );
			beats( e, [ [ t[ 0 ] * 0.8, 'together' ], [ t[ 1 ], 'open' ], [ t[ 2 ], 'cross' ], [ h - 0.1, 'close' ], [ h, 'together' ] ] );

		}, pose,
	},
};
for ( const k in AGILITY ) AGILITY[ k ].work = work;
