// Power: jumps, a bound, a slam and two fast lifts. The flight is real: once the feet leave the floor the hips follow gravity, so the height sets the time in the air.
// Technique follows the Human Kinetics titles and the papers named in src/coach/evidence.js.
import { V, eul, lerp, clamp, smooth, rad, SIDES } from './move.js';
import * as K from './kit.js';
import { midfoot, barRig, pair, setBar, both, width, deg } from './standing.js';
import { soft } from './bodyweight.js';

const sg = ( i ) => i ? - 1 : 1, none = [], G = 9.81, bare = async () => K.group( K.mat( { l: 0.01, w: 0.01, h: 0.001 } ) );
/** A smooth curve through [ time, value ] pairs that never overshoots them; T: repeats after this long. Values are numbers or lists of numbers. */
export function curve( k, T ) {

	const many = Array.isArray( k[ 0 ][ 1 ] ), one = ( v ) => { const t = k.map( ( x ) => x[ 0 ] ), n = t.length, y = [ ...v ]; if ( T ) { t.push( t[ 0 ] + T ); y.push( y[ 0 ] ); } const N = t.length, d = [], m = []; for ( let i = 0; i < N - 1; i ++ ) d.push( ( y[ i + 1 ] - y[ i ] ) / ( t[ i + 1 ] - t[ i ] ) ); const mid = ( a, b ) => a * b <= 0 ? 0 : 2 * a * b / ( a + b ); for ( let i = 0; i < N; i ++ ) m.push( i && i < N - 1 ? mid( d[ i - 1 ], d[ i ] ) : T ? mid( d[ N - 2 ], d[ 0 ] ) : 0 ); void n;
		return ( x ) => { if ( T ) x = t[ 0 ] + ( ( ( x - t[ 0 ] ) % T ) + T ) % T; if ( x <= t[ 0 ] ) return y[ 0 ]; if ( x >= t[ N - 1 ] ) return y[ N - 1 ]; let i = 0; while ( x > t[ i + 1 ] ) i ++; const h = t[ i + 1 ] - t[ i ], u = ( x - t[ i ] ) / h, a = u * u, b = a * u; return y[ i ] * ( 2 * b - 3 * a + 1 ) + h * m[ i ] * ( b - 2 * a + u ) + y[ i + 1 ] * ( 3 * a - 2 * b ) + h * m[ i + 1 ] * ( b - a ); }; };
	if ( ! many ) return one( k.map( ( x ) => x[ 1 ] ) ); const f = k[ 0 ][ 1 ].map( ( _, j ) => one( k.map( ( x ) => x[ 1 ][ j ] ) ) ); return ( x ) => f.map( ( g ) => g( x ) );

}
/** Hip height over the ankle, straight above, for this knee bend; dx, dz: how far the hip joint is beside the ankle. */
export const legY = ( D, k, dx = 0, dz = 0 ) => Math.sqrt( Math.max( 0.01, D.thigh ** 2 + D.shank ** 2 + 2 * D.thigh * D.shank * Math.cos( k * rad ) - dx * dx - dz * dz ) );
/** What going up on the toes adds to the ankle. */
export const raise = ( e, f, a ) => e.ankleAt( { ...f, pitch: Math.max( 0, a ) }, 0 )[ 0 ].sub( e.ankleAt( { ...f, pitch: 0 }, 0 )[ 0 ] );
/** An arm swinging beside the body: th from hanging, forward positive. */
const swing = ( i, th, el = 18, out = 0.14 ) => ( { u: V( sg( i ) * out, - Math.cos( th * rad ), Math.sin( th * rad ) ), w: V( - sg( i ) * 0.12, Math.sin( th * rad ), Math.cos( th * rad ) ), elbow: el, palm: V( - sg( i ), 0, 0 ), rest: true } );
/** Hips over planted feet at height y with the heels raised by `pitch`: balance decides where they are and how far the trunk leans. */
export const stand = ( e, o, y, pitch = 0 ) => { const l = raise( e, o.foot, pitch ), f = { ...o.foot, p: o.foot.p.clone().add( l ) }; return e.squat( { ...o, foot: f, y, z: o.z + o.foot.p.z + l.z * 0.6 } ); };
/** Heel lift through a push-off (or, read backwards, a landing). Hip, knee and ankle open together: the knee follows one smooth curve and is still a little bent and still
 *  opening when the toes leave; the heel comes up by whatever is then missing. Worked out the other way round, the knee waits for the ankle and snaps straight at the end.
 *  hip( u, heel ): the hip joint, u from 0 (deepest) to 1 (toes leave); up: the heel at the end; T: seconds; rate: how fast the knee still opens at the end, degrees a second. */
export function drive( e, f, hip, { up, T, rate = 260, from = 48 } ) {

	const D = e.D, knee = ( u, g ) => { const L = hip( u, g ).distanceTo( e.ankleAt( { ...f, pitch: g }, 0 )[ 0 ] ); return Math.acos( clamp( ( L * L - D.thigh ** 2 - D.shank ** 2 ) / ( 2 * D.thigh * D.shank ), - 1, 1 ) ) / rad; };
	const kE = knee( 1, up ), k0 = knee( 0, 0 ), want = kE + Math.min( from, ( k0 - kE ) * 0.7 ); let lo = 0, hi = 1; for ( let n = 0; n < 16; n ++ ) { const m = ( lo + hi ) / 2; if ( knee( m, 0 ) > want ) lo = m; else hi = m; }
	const u1 = lo, d = 1 - u1, k1 = knee( u1, 0 ), r1 = ( k1 - knee( u1 - 0.01, 0 ) ) / 0.01 * d, r2 = - rate * T * d, N = 14, keys = [ [ u1, 0 ] ]; let g0 = 0;
	for ( let n = 1; n < N; n ++ ) { const w = n / N, a = w * w, b = a * w, k = k1 * ( 2 * b - 3 * a + 1 ) + r1 * ( b - 2 * a + w ) + kE * ( 3 * a - 2 * b ) + r2 * ( b - a ), u = u1 + d * w; let p = g0, q = Math.max( up, g0 ); for ( let i = 0; i < 12; i ++ ) { const m = ( p + q ) / 2; if ( knee( u, m ) < k ) p = m; else q = m; } g0 = ( p + q ) / 2; keys.push( [ u, g0 ] ); }
	keys.push( [ 1, up ] ); const c = curve( keys ), sl = ( up - keys[ N - 1 ][ 1 ] ) / ( d / N ); return ( u ) => u <= u1 ? 0 : u >= 1 ? up : u > keys[ N - 1 ][ 0 ] ? keys[ N - 1 ][ 1 ] + sl * ( u - keys[ N - 1 ][ 0 ] ) : c( u );

}
export const feet = ( S, y, z, pitch, free ) => S.f.map( ( f, i ) => ( { ...f, p: V( f.p.x, y, z ), pitch, free, pole: S.pole[ i ] } ) );
/** Knees over the feet at this moment of the movement. */
export const aim = ( e, p ) => { const S = e.S; S.pole = S.f.map( ( f, i ) => e.kneeOut( f, i ) ); S.in = e.root( ( x ) => { S.f.forEach( ( f, i ) => { S.pole[ i ] = e.kneeOut( f, i ); S.pole[ i ].x += sg( i ) * x; } ); e.solve( { p } ); return e.angles().L.kneeLine; }, - 0.6, 0.9 ); };

export const POWER = {
	squatjump: {
		label: 'Countermovement jump', group: 'Power', kit: 'No equipment', loads: none, cycle: true, quick: true, view: { az: 0.95, el: 0.03 }, grip: false, phases: { lower: 'Drop fast, arms back', press: 'Ankles, knees and hips together', hold: 'Tall in the air', pause: 'Land softly, knees over toes' }, muscles: { quads: 1, glutes: 0.95, calves: 0.9, hams: 0.55, soleus: 0.7, erectors: 0.5, abs: 0.4, delts: 0.35 }, form: { height: { label: 'Jump height', min: 10, max: 45, step: 1, unit: 'cm', male: 35, female: 26 }, depth: deg( 'Knee bend', 60, 105, 88 ) }, rig: bare,
		setup( e, f ) {

			const S = e.S, D = e.D, h = f.height / 100; S.f = e.plant( { stance: 0.92, toes: 8 } ); S.pole = S.f.map( ( x, i ) => e.kneeOut( x, i ) ); const o = S.o = { foot: S.f[ 0 ], ratio: 0.95, over: V( 0, D.trunk * 0.75, 0.05 ), z: midfoot( e ) }, dx = S.f[ 0 ].p.x - D.hipX, at = ( k ) => D.ankle + legY( D, k, dx ); S.up = 38; S.dn = 24;
			S.top = at( 5 ); S.low = at( f.depth ) - 0.012; S.H0 = at( 14 ) + raise( e, S.f[ 0 ], S.up ).y; S.H1 = at( 24 ) + raise( e, S.f[ 0 ], S.dn ).y; S.end = at( f.depth * 0.9 ); S.air = curve( [ [ 0, 14 ], [ 0.14, 6 ], [ 0.4, 6 ], [ 1, 24 ] ] ); S.v = Math.sqrt( 2 * G * h ); S.tf = ( S.v + Math.sqrt( S.v ** 2 + 2 * G * ( S.H0 - S.H1 ) ) ) / G; const vl = G * S.tf - S.v;
			S.t = [ 0.35, 0.35 + 0.48 ]; S.t.push( S.t[ 1 ] + 2 * ( S.H0 - S.low ) / S.v ); S.t.push( S.t[ 2 ] + S.tf ); S.t.push( S.t[ 3 ] + 2 * ( S.H1 - S.end ) / vl ); S.t.push( S.t[ 4 ] + 0.18 ); S.t.push( S.t[ 5 ] + 0.75 ); const [ a, b, c, d, g, k, T ] = S.t; e.period = T; e.beats = [ [ a / T, 'pause' ], [ b / T, 'lower' ], [ c / T, 'press' ], [ d / T, 'hold' ], [ 1.01, 'pause' ] ];
			S.arm = curve( [ [ 0, 6 ], [ a, 20 ], [ Math.min( b - 0.08, c - 0.36 ), - 48 ], [ c - 0.02, 118 ], [ ( c + d ) / 2, 158 ], [ d, 96 ], [ g, 44 ], [ k + 0.2, 30 ] ], T ); S.go = [ stand( e, o, S.H0, S.up ), stand( e, o, S.H1, S.dn ) ]; const hip = ( a, b ) => ( u, g ) => { const y = lerp( a, b, u * u ); return V( D.hipX, y, stand( e, o, y, g ).hip.z ); }; S.heel = drive( e, S.f[ 0 ], hip( S.low, S.H0 ), { up: S.up, T: c - b } ); S.sink = drive( e, S.f[ 0 ], hip( S.end, S.H1 ), { up: S.dn, T: g - d } );

		},
		ready( e ) { aim( e, e.S.t[ 1 ] / e.period ); },
		pose( e, p ) {

			const S = e.S, T = e.period, t = ( ( p % 1 ) + 1 ) % 1 * T, [ a, b, c, d, g, k ] = S.t, arm = S.arm( t ), hand = () => SIDES.map( ( s, i ) => swing( i, arm, lerp( 14, 26, smooth( Math.abs( arm ), 20, 90 ) ) ) );
			if ( t > c && t < d ) { const u = t - c, x = u / ( d - c ), y = S.H0 + S.v * u - G * u * u / 2, pitch = lerp( S.up, S.dn, smooth( x, 0.35, 1 ) ) + 8 * Math.sin( Math.PI * Math.min( 1, x * 2 ) ), kn = S.air( x ), fy = Math.max( 0, y - e.D.ankle - legY( e.D, kn, S.f[ 0 ].p.x - e.D.hipX ) - raise( e, S.f[ 0 ], pitch ).y ), m = smooth( x, 0, 1 ), lean = lerp( S.go[ 0 ].lean, S.go[ 1 ].lean, m ); return { hips: V( 0, y, lerp( S.go[ 0 ].hip.z, S.go[ 1 ].hip.z, x ) ), q: eul( lean, 0, 0 ), neck: [ - lean * 0.5 ], foot: feet( S, fy, 0, pitch, true ), hand }; }
			let y, pitch = 0; if ( t <= a ) y = S.top; else if ( t < b ) y = lerp( S.top, S.low, smooth( t, a, b ) ); else if ( t <= c ) { const u = ( t - b ) / ( c - b ); y = lerp( S.low, S.H0, u * u ); pitch = S.heel( u ); } else if ( t < g ) { const u = ( t - d ) / ( g - d ); y = lerp( S.end, S.H1, ( 1 - u ) ** 2 ); pitch = S.sink( 1 - u ); } else y = lerp( S.end, S.top, smooth( t, k, T ) );
			const r = stand( e, S.o, y, pitch ); return { hips: r.hip, q: eul( r.lean, 0, 0 ), neck: [ - r.lean * 0.5 ], foot: feet( S, 0, 0, pitch, pitch > 0 ), hand };

		},
	},
	boxjump: {
		label: 'Box jump', group: 'Power', kit: 'Plyometric box', loads: none, cycle: true, quick: true, view: { az: 1.15, el: 0.06 }, grip: false, phases: { lower: 'Quick dip, arms back', press: 'Jump up, not forward', hold: 'Land softly, whole foot on', pause: 'Stand tall, step down' }, muscles: { quads: 1, glutes: 0.95, calves: 0.85, hams: 0.55, soleus: 0.6, hipFlexors: 0.45, abs: 0.45, erectors: 0.4 }, form: { height: { label: 'Box height', min: 20, max: 50, step: 2, unit: 'cm', male: 40, female: 30 } }, rig: async () => K.group( K.box( { h: 0.4, l: 0.55, w: 0.76 } ) ),
		setup( e, f ) {

			const S = e.S, D = e.D, h = S.h = f.height / 100, b = e.m.children[ 0 ]; S.f = e.plant( { stance: 0.92, toes: 7 } ); S.pole = S.f.map( ( x, i ) => e.kneeOut( x, i ) ); const dx = S.f[ 0 ].p.x - D.hipX, at = ( k ) => D.ankle + legY( D, k, dx ), over = V( 0, D.trunk * 0.75, 0.05 ), toe = D.foot + 0.085; S.zF = toe + 0.13; S.zL = S.zF + 0.115; b.scale.y = h / 0.4; b.position.set( 0, h / 2, S.zF + 0.275 );
			S.o = { foot: S.f[ 0 ], ratio: 0.95, over, z: midfoot( e ) }; S.b = { ...S.o, foot: { ...S.f[ 0 ], p: V( S.f[ 0 ].p.x, h, S.zL ) } }; S.up = 34; S.top = at( 5 ); S.low = at( 84 ) - 0.012; S.H0 = at( 14 ) + raise( e, S.f[ 0 ], S.up ).y; S.H1 = h + at( 62 ); S.end = h + at( 88 );
			const apex = Math.max( S.H1 + 0.055, S.H0 + 0.12 ); S.v = Math.sqrt( 2 * G * ( apex - S.H0 ) ); S.tf = S.v / G + Math.sqrt( 2 * ( apex - S.H1 ) / G ); const vl = G * S.tf - S.v, t = S.t = [ 0.3 ]; t.push( t[ 0 ] + 0.45 ); t.push( t[ 1 ] + 2 * ( S.H0 - S.low ) / S.v ); t.push( t[ 2 ] + S.tf ); t.push( t[ 3 ] + 2 * ( S.H1 - S.end ) / vl ); t.push( t[ 4 ] + 0.15 ); t.push( t[ 5 ] + 0.7 ); t.push( t[ 6 ] + 0.35 ); t.push( t[ 7 ] + 1.15 ); t.push( t[ 8 ] + 0.95 ); const T = e.period = t[ 9 ];
			e.beats = [ [ t[ 0 ] / T, 'pause' ], [ t[ 1 ] / T, 'lower' ], [ t[ 2 ] / T, 'press' ], [ t[ 5 ] / T, 'hold' ], [ 1.01, 'pause' ] ]; S.arm = curve( [ [ 0, 6 ], [ t[ 0 ], 18 ], [ t[ 1 ] - 0.08, - 46 ], [ t[ 2 ], 110 ], [ t[ 3 ], 88 ], [ t[ 4 ], 70 ], [ t[ 6 ], 8 ], [ t[ 7 ] + 0.7, 24 ], [ t[ 8 ], 16 ] ], T );
			const go = stand( e, S.o, S.H0, S.up ), on = stand( e, S.b, S.H1 ); S.heel = drive( e, S.f[ 0 ], ( u, g ) => { const y = lerp( S.low, S.H0, u * u ); return V( D.hipX, y, stand( e, S.o, y, g ).hip.z + 0.05 * smooth( u, 0.3, 1 ) ); }, { up: S.up, T: t[ 2 ] - t[ 1 ] } ); S.go = [ { z: go.hip.z + 0.05, a: go.lean + 4 }, { z: on.hip.z, a: on.lean } ]; // flight path of the shoes: up beside the box first, then over its edge

			S.fy = curve( [ [ 0, 0 ], [ 0.42, h + 0.075 ], [ 0.72, h + 0.07 ], [ 1, h ] ] ); S.fz = curve( [ [ 0, 0 ], [ 0.40, 0.09 ], [ 1, S.zL ] ] );
			const d = t[ 7 ], w = t[ 8 ] - d, u = t[ 9 ] - t[ 8 ], x = S.f[ 0 ].p.x; S.bl = curve( [ [ d, [ h, S.zL, 0 ] ], [ d + w * 0.26, [ h + 0.085, S.zL * 0.62, 10 ] ], [ d + w * 0.46, [ h + 0.07, S.zL * 0.16, 22 ] ], [ d + w * 0.60, [ h * 0.66, - 0.005, 30 ] ], [ d + w * 0.86, [ 0, 0, 26 ] ], [ t[ 8 ], [ 0, 0, 0 ] ] ] ); S.br = curve( [ [ t[ 8 ] - 0.05, [ h, S.zL, 0 ] ], [ t[ 8 ] + u * 0.28, [ h + 0.085, S.zL * 0.62, 10 ] ], [ t[ 8 ] + u * 0.50, [ h + 0.07, S.zL * 0.16, 18 ] ], [ t[ 8 ] + u * 0.64, [ h * 0.6, - 0.005, 20 ] ], [ t[ 8 ] + u * 0.85, [ 0, 0, 8 ] ], [ T, [ 0, 0, 0 ] ] ] );
			S.hz = curve( [ [ d, 0.012 + S.zL ], [ d + w * 0.4, S.zL * 0.80 ], [ d + w * 0.9, S.zL * 0.42 ], [ t[ 8 ] + u * 0.5, 0.05 ], [ T, 0.012 ] ] ); S.hx = curve( [ [ d, 0 ], [ d + w * 0.3, - x * 0.75 ], [ d + w * 0.75, - x * 0.45 ], [ t[ 8 ] + u * 0.15, x * 0.72 ], [ t[ 8 ] + u * 0.7, x * 0.55 ], [ T, 0 ] ] ); S.ln = curve( [ [ d, 1 ], [ d + w * 0.6, 24 ], [ t[ 8 ] + u * 0.4, 12 ], [ T, 1 ] ] );

		},
		ready( e ) { aim( e, e.S.t[ 1 ] / e.period ); },
		pose( e, p ) {

			const S = e.S, D = e.D, T = e.period, t = ( ( p % 1 ) + 1 ) % 1 * T, q = S.t, arm = S.arm( t ), hand = () => SIDES.map( ( s, i ) => swing( i, arm, lerp( 14, 30, smooth( Math.abs( arm ), 20, 90 ) ) ) ), out = ( hips, lean, foot ) => ( { hips, q: eul( lean, 0, 0 ), neck: [ - lean * 0.5 ], foot, hand } );
			if ( t > q[ 2 ] && t < q[ 3 ] ) { const u = t - q[ 2 ], x = u / ( q[ 3 ] - q[ 2 ] ); return out( V( 0, S.H0 + S.v * u - G * u * u / 2, lerp( S.go[ 0 ].z, S.go[ 1 ].z, x ) ), lerp( S.go[ 0 ].a, S.go[ 1 ].a, smooth( x, 0, 1 ) ) + 8 * Math.sin( Math.PI * x ), ( () => { const g = lerp( S.up, 0, smooth( x, 0.05, 0.75 ) ), y = S.H0 + S.v * u - G * u * u / 2; return feet( S, - soft( - S.fy( x ), - ( y - D.ankle - legY( D, 9, S.f[ 0 ].p.x - D.hipX, S.fz( x ) + raise( e, S.f[ 0 ], g ).z - lerp( S.go[ 0 ].z, S.go[ 1 ].z, x ) ) - raise( e, S.f[ 0 ], g ).y ), 0.03 * smooth( x, 0, 0.1 ) + 1e-4 ), S.fz( x ), g, true ); } )() ); }
			if ( t <= q[ 2 ] ) { let y = S.top, pitch = 0, k = 0; if ( t > q[ 1 ] ) { const u = ( t - q[ 1 ] ) / ( q[ 2 ] - q[ 1 ] ); y = lerp( S.low, S.H0, u * u ); k = smooth( u, 0.3, 1 ); pitch = S.heel( u ); } else if ( t > q[ 0 ] ) y = lerp( S.top, S.low, smooth( t, q[ 0 ], q[ 1 ] ) ); const r = stand( e, S.o, y, pitch ); return out( r.hip.setZ( r.hip.z + 0.05 * k ), r.lean + 4 * k, feet( S, 0, 0, pitch, pitch > 0 ) ); }
			if ( t <= q[ 7 ] ) { const y = t < q[ 4 ] ? lerp( S.end, S.H1, ( 1 - ( t - q[ 3 ] ) / ( q[ 4 ] - q[ 3 ] ) ) ** 2 ) : lerp( S.end, S.h + S.top, smooth( t, q[ 5 ], q[ 6 ] ) ), r = stand( e, S.b, y ); return out( r.hip, r.lean, feet( S, S.h, S.zL, 0, false ) ); }
			const L = S.bl( t ), R = S.br( t ), hz = S.hz( t ), hx = S.hx( t ), legs = [ L, R ].map( ( [ y, z, a ], i ) => ( { ...S.f[ i ], p: V( S.f[ i ].p.x, y, z ), pitch: a, free: a > 0.5 || ( y > 0.001 && y !== S.h ), pole: S.pole[ i ] } ) ), top = legs.map( ( f, i ) => { const A = e.ankleAt( f, i )[ 0 ]; return A.y + legY( D, 5, A.x - hx - sg( i ) * D.hipX, A.z - hz ); } ), y = Math.min( soft( top[ 0 ], top[ 1 ], 0.05 ), S.h + S.top ), lean = S.ln( t ); return out( V( hx, y, hz - 0.10 * Math.sin( Math.PI * clamp( ( t - q[ 7 ] ) / ( q[ 8 ] - q[ 7 ] ), 0, 1 ) ) * 0 ), lean, legs );

		},
	},
	skater: {
		label: 'Lateral bound', group: 'Power', kit: 'No equipment', loads: none, cycle: true, quick: true, view: { az: 0.12, el: 0.05 }, grip: false, phases: { pause: 'Stick it, knee over the foot', lower: 'Load the hip', press: 'Push the floor away sideways', hold: 'Travel across, stay low' }, muscles: { gluteMed: 1, glutes: 0.95, quads: 0.9, adductors: 0.6, calves: 0.7, hams: 0.5, obliques: 0.45, abs: 0.4 }, form: { width: { label: 'Bound', min: 0.9, max: 1.5, step: 0.05, unit: '× leg', male: 1.35, female: 1.3 } }, rig: bare,
		setup( e, f ) {

			const S = e.S, D = e.D, W = S.W = f.width * D.leg / 2, k = S.k = 26; S.t = [ 0.26, 0.72, 0.98 ]; S.rise = 0.055; // landing 0, deepest, stick, loaded, then push, flight

			S.x1 = W - D.hipX - 0.40 * D.leg; S.x0 = - ( - W + D.hipX + 0.16 * D.leg ); S.dz = ( kn ) => - Math.sin( lerp( 4, 26, smooth( kn, 10, 70 ) ) * rad ) * 0.30 * D.leg * smooth( kn, 6, 60 ) - 0.02; S.yo = ( kn, x, a = 0 ) => { const l = raise( e, { p: V(), out: 5 }, a ); return D.ankle + l.y + legY( D, kn, W + l.x - x - D.hipX, l.z - S.dz( kn ) ); }; S.y1 = S.yo( 15, S.x1, 34 ); S.y0 = S.yo( k, S.x0, 14 );
			S.v = Math.sqrt( 2 * G * S.rise ); S.tf = ( S.v + Math.sqrt( S.v ** 2 + 2 * G * ( S.y1 - S.y0 ) ) ) / G; S.t.push( S.t[ 2 ] + 0.30 ); S.t.push( S.t[ 3 ] + S.tf ); const [ a, b, c, d, g ] = S.t, x = W - D.hipX * 0.25; e.period = g * 2; const T = g * 2; e.beats = [ 0, 0.5 ].flatMap( ( o ) => [ [ o + b / T, 'pause' ], [ o + c / T, 'lower' ], [ o + d / T, 'press' ], [ o + 0.5, 'hold' ] ] );
			S.kn = curve( [ [ 0, k ], [ a, 62 ], [ b, 54 ], [ c, 70 ], [ d, 15 ] ] ); S.hx = curve( [ [ 0, S.x0 ], [ a, x - 0.01 ], [ b, x ], [ c, x - 0.05 ], [ d, S.x1 ] ] ); S.lean = curve( [ [ 0, 24 ], [ a, 36 ], [ b, 32 ], [ c, 40 ], [ d, 22 ], [ g, 24 ] ] ); S.side = curve( [ [ 0, - 3 ], [ a, 4 ], [ b, 3 ], [ c, 2 ], [ d, 8 ], [ g, 3 ] ] );
			// the free foot, from the hips: pushed off, then behind the standing leg, then reaching for the next landing
			S.fr = curve( [ [ 0, [ - 0.50 * D.leg, - 0.80 * D.leg, - 0.10 ] ], [ a, [ - 0.10, - 0.62 * D.leg, - 0.36 * D.leg ] ], [ b, [ - 0.05, - 0.62 * D.leg, - 0.38 * D.leg ] ], [ c, [ - 0.10, - 0.60 * D.leg, - 0.30 * D.leg ] ], [ d, [ - 0.42 * D.leg, - 0.76 * D.leg, - 0.02 ] ], [ g, [ 0, 0, 0 ] ] ] ); S.A = curve( [ [ 0, [ 20, 10 ] ], [ a, [ - 42, 62 ] ], [ b, [ - 36, 56 ] ], [ c, [ - 48, 66 ] ], [ d, [ 30, 6 ] ], [ g, [ 10, 20 ] ] ] );

		},
		pose( e, p ) { // the second half is the first one in a mirror

			const S = e.S, D = e.D, T = e.period, h = T / 2, w = ( ( p % 1 ) + 1 ) % 1 * T, flip = w >= h, t = flip ? w - h : w, m = flip ? - 1 : 1, [ , , , d, g ] = S.t, air = t > d, u = air ? ( t - d ) / ( g - d ) : 0, W = S.W; let hips, own, free; const lean = S.lean( t );
			if ( air ) { const s = t - d; hips = V( lerp( S.x1, - S.x0, u ), S.y1 + S.v * s - G * s * s / 2, lerp( S.dz( 15 ), S.dz( S.k ), u ) ); const A = [ - S.x0 + 0.50 * D.leg, hips.y - 0.80 * D.leg, hips.z - 0.10 ], k = u; own = V( lerp( W, A[ 0 ], k ), lerp( 0, Math.max( 0, A[ 1 ] ), smooth( u, 0, 0.8 ) ) + 0.03 * Math.sin( Math.PI * u ), lerp( 0, A[ 2 ], k ) ); { const an = own.clone().add( raise( e, { p: V(), out: 5 }, lerp( 34, 40, u ) ) ); an.y += D.ankle; const hj = V( hips.x + D.hipX, hips.y, hips.z ), v = hj.sub( an ), L = v.length(), m = ( D.thigh + D.shank ) * 0.9935; if ( L > m ) own.add( v.multiplyScalar( 1 - m / L ) ); } const f0 = S.fr( d ); free = V( lerp( S.x1 + f0[ 0 ], - W, smooth( u, 0, 1 ) ), lerp( Math.max( 0.02, S.y1 + f0[ 1 ] ), 0, smooth( u, 0, 1 ) ), lerp( hips.z + f0[ 2 ], 0, k ) ); }
			else { const x = S.hx( t ), k = S.kn( t ), pitch = t > S.t[ 2 ] ? 34 * smooth( t, ( S.t[ 2 ] + d ) / 2, d ) : 14 * ( 1 - smooth( t, 0, 0.12 ) ), dz = S.dz( k ); hips = V( x, S.yo( k, x, pitch ), dz ); own = V( W, 0, 0 ); own.a = pitch; const f = S.fr( t ); free = V( x + f[ 0 ], Math.max( 0.05, hips.y + f[ 1 ] ), hips.z + f[ 2 ] ); }
			const side = S.side( t ), a = S.A( t ); hips.y -= D.hipX * Math.sin( side * rad ); const q = eul( lean, 0, side * m ), mir = ( v ) => V( v.x * m, v.y, v.z ), legs = [ { p: mir( own ), out: 5, pitch: air ? lerp( 34, 40, u ) : own.a, free: air || own.a > 0 }, { p: mir( free ), out: 5, pitch: air ? lerp( 44, 14, smooth( u, 0, 1 ) ) : lerp( 44, 74, smooth( t, 0, 0.26 ) ) - 30 * smooth( t, S.t[ 2 ], d ), free: true } ], arms = [ swing( 0, flip ? a[ 1 ] : a[ 0 ], 46, 0.34 ), swing( 1, flip ? a[ 0 ] : a[ 1 ], 46, 0.34 ) ];
			return { hips: mir( hips ), q, spine: [ 4, side * - 0.5 * m ], neck: [ - lean * 0.55 ], foot: flip ? [ legs[ 1 ], legs[ 0 ] ] : legs, hand: () => arms };

		},
	},
	slam: {
		label: 'Medicine-ball slam', group: 'Power', kit: 'Medicine ball', loads: none, cycle: true, quick: true, view: { az: 0.95, el: 0.05 }, grip: false, phases: { press: 'Reach tall, ball overhead', lower: 'Throw it down with the whole trunk', hold: 'Follow through, squat to the ball', pause: 'Pick it up, chest up' }, muscles: { lats: 1, abs: 0.95, triceps: 0.6, obliques: 0.6, glutes: 0.6, quads: 0.5, erectors: 0.5, calves: 0.4 }, form: {}, rig: async () => { const b = K.ball(), g = K.group( b ); g.userData.b = b; return g; },
		setup( e ) {

			const S = e.S, D = e.D; S.r = e.m.userData.b.userData.r; S.f = e.plant( { stance: 1.25, toes: 14 } ); S.sp = S.f[ 0 ].p.x - D.hipX; S.pole = S.f.map( ( x, i ) => e.kneeOut( x, i ) ); S.zb = D.foot + 0.10 + S.r; const T = e.period = 4.0; e.beats = [ [ 1.0 / T, 'press' ], [ 1.42 / T, 'lower' ], [ 2.35 / T, 'hold' ], [ 1.01, 'pause' ] ];
			// [ trunk lean, knee bend, heel raise ]
			S.body = curve( [ [ 0, [ 2, 6, 0 ] ], [ 0.35, [ 6, 16, 0 ] ], [ 0.92, [ - 4, 6, 20 ] ], [ 1.04, [ - 5, 6, 22 ] ], [ 1.15, [ 3, 12, 21 ] ], [ 1.24, [ 20, 26, 12 ] ], [ 1.32, [ 33, 42, 2 ] ], [ 1.44, [ 45, 62, 0 ] ], [ 1.58, [ 49, 72, 0 ] ], [ 2.15, [ 46, 96, 0 ] ], [ 2.45, [ 46, 96, 0 ] ], [ 3.3, [ 10, 18, 0 ] ], [ 3.7, [ 2, 6, 0 ] ] ], T );
			// the ball while it is held, seen from the shoulders: angle from hanging, share of the arm's reach. Up close past the face; down with bent elbows, close to the body,
			// and out of the hands at knee height 0.4 s after the top: read frame by frame off the US Marine Corps film ( mcslam in src/coach/pages.js )
			S.arm = curve( [ [ 0, [ 44, 0.74 ] ], [ 0.35, [ 68, 0.74 ] ], [ 0.62, [ 118, 0.80 ] ], [ 0.92, [ 172, 1.13 ] ], [ 1.04, [ 178, 1.16 ] ], [ 1.14, [ 166, 1.02 ] ], [ 1.21, [ 142, 0.90 ] ], [ 1.27, [ 114, 0.84 ] ], [ 1.33, [ 88, 0.90 ] ], [ 1.38, [ 70, 0.97 ] ], [ 1.43, [ 53, 1.03 ] ] ] ); S.rel = 1.43; S.hit = 1.49; S.grab = 2.2; S.off = 2.45; S.back = 3.45; S.k = 96;

		},
		ready( e ) { const S = e.S, T = e.period; aim( e, S.grab / T ); S.hi = e.root( ( x ) => { S.hi = x; e.solve( { p: 1 / T } ); return e.angles().L.elbow - 16; }, 0.85, 1.12 ); S.k = e.root( ( k ) => { S.k = k; e.solve( { p: 2.3 / T } ); return e.D.arm * 0.965 - e.h.pose.at( 'upperarm01.L' ).distanceTo( e.h.pose.at( 'wrist.L' ) ); }, 60, 118 ); },
		pose( e, p ) {

			const S = e.S, D = e.D, T = e.period, t = ( ( p % 1 ) + 1 ) % 1 * T, w = ( x ) => { let [ a, k, h ] = S.body( x ); k *= 1 + ( S.k / 96 - 1 ) * smooth( k, 50, 96 ); const l = raise( e, S.f[ 0 ], h ), r = e.lean( { lean: a, knee: k, z: midfoot( e ) + l.z * 0.7, ankleZ: l.z, over: V( 0, D.trunk * 0.8, 0.05 ), spread: S.sp } ); r.hip.y += l.y; return { a, k, h, hip: r.hip }; }, B = w( t );
			const sh = ( b ) => e.on( b.hip, b.a, V( 0, D.trunk * 1.0, 0.0 ) ), held = ( x, b ) => { const [ th, k0 ] = S.arm( x ), g = th * rad, k = k0 * lerp( 1, S.hi ?? 1, smooth( th, 110, 172 ) ); return sh( b ).add( V( 0, - Math.cos( g ), Math.sin( g ) ).applyQuaternion( eul( b.a, 0, 0 ) ).multiplyScalar( k * D.arm * 1.08 ) ); }, rest = V( 0, S.r + 0.001, S.zb ), start = held( 0, w( 0 ) );
			let ball, C, open = 0; if ( t <= S.rel ) ball = C = held( t, B ); else if ( t < S.off ) { const g = held( S.rel, S.b0 ??= w( S.rel ) ), u = clamp( ( t - S.rel ) / ( S.hit - S.rel ), 0, 1 ); ball = g.clone().lerp( rest, u ); ball.y = lerp( g.y, rest.y, u ); const fol = sh( B ).add( V( 0, - 1, 0.42 ).normalize().multiplyScalar( D.arm * 0.96 ) ), k = 1 - Math.exp( ( S.rel - t ) / 0.05 ); C = g.clone().lerp( fol, k ).lerp( rest, smooth( t, 1.6, S.grab ) ); open = 0.07 * smooth( t, S.rel, S.rel + 0.10 ) * ( 1 - smooth( t, S.grab - 0.18, S.grab ) ); } else { const k = smooth( t, S.off, S.back ), wv = ( x ) => rest.clone().lerp( start, x ); C = wv( k ); ball = C; }
			if ( t > S.rel ) { const F = sh( B ), v = C.clone().sub( F ), L = v.length(), m = D.arm * 1.02; if ( L > m ) { const on = ball === C; C = F.add( v.multiplyScalar( m / L ) ); if ( on ) ball = C; } }
			if ( ball === C ) C = ball.clone(); const b = e.m.userData.b; b.position.copy( ball ); b.rotation.x = 0.4 * ball.y; b.updateMatrixWorld( true ); const dn = smooth( C.y, sh( B ).y + 0.35, sh( B ).y - 0.1 );
			return { hips: B.hip, q: eul( B.a, 0, 0 ), spine: [ lerp( 0, 10, smooth( B.a, 10, 46 ) ) ], neck: [ - B.a * 0.35 ], foot: feet( S, 0, 0, B.h, B.h > 0 ), hand: () => SIDES.map( ( s, i ) => { const n = V( sg( i ), - 0.12, - 0.25 * dn ).normalize(); const F = sh( B ), v = C.clone().sub( F ), L = v.length() / ( D.arm * 1.08 ), w = v.clone().normalize(), d = v.normalize().add( V( 0, 1.5 * clamp( 1.06 - L, 0, 0.5 ), 0 ) ).normalize(); return { p: C.clone().addScaledVector( n, S.r + open ), flat: n, d, ball: true, pole: V( sg( i ) * 0.75, - w.z, w.y ), scap: [ 0, 5 ], reach: 0.999 }; } ) };

		},
	},
	pushpress: {
		label: 'Push press', group: 'Power', kit: '20 kg bar, bumper plates', loads: [ 20, 30, 40, 50, 60, 80, 100 ], unit: 'kg', start: { male: 60, female: 40 }, view: { az: 0.8, el: 0.03 }, stick: 0.6, time: { up: 1.0, hold: 0.7, down: 1.8, pause: 0.5 },
		phases: { press: 'Shallow dip, drive, then press', hold: 'Bar over the ears, elbows long', lower: 'Back to the shoulders, knees give', pause: 'Bar on the shoulders, trunk tall' }, muscles: { delts: 1, quads: 0.85, glutes: 0.75, triceps: 0.85, calves: 0.6, traps: 0.65, serratus: 0.55, abs: 0.5 }, form: { width: width( 'Grip width', 1.15, 1.35, 1.25 ), dip: deg( 'Dip', 20, 45, 34 ) }, rig: barRig,
		setup( e, f ) { const o = e.probe( 168, 45 ), S = e.S, D = e.D; Object.assign( S, { gx: D.shX * f.width, up: o.S, L: o.L, lift: 0.02, dip: f.dip } ); S.f = e.plant( { stance: 0.95, toes: 10 } ); S.pole = S.f.map( ( x, i ) => e.kneeOut( x, i ) ); S.H = raise( e, S.f[ 0 ], 24 ); }, ready( e ) { const S = e.S; for ( let r = 0; r < 2; r ++ ) { for ( let n = 0; n < 24; n ++ ) { if ( [ 0, 0.24 ].every( ( p ) => { e.solve( { p } ); const a = e.angles().L; return a.elbow < 146 && a.wristExt < 74; } ) ) break; S.lift += 0.006; } S.z = e.root( ( x ) => { S.z = x; e.solve( { p: 0 } ); return e.round( 'back upper neck head', e.m.userData.bar.position, V( 1, 0, 0 ), e.barR ) - 0.002; }, - 0.05, 0.10 ); } aim( e, 0.24 ); },
		pose( e, p ) { // legs first: the bar stays on the shoulders through the dip and the drive, and leaves them only when hips, knees and ankles are straight

			const D = e.D, S = e.S, dip = smooth( p, 0, 0.24 ) * ( 1 - smooth( p, 0.24, 0.46 ) ), k = lerp( 4, S.dip, dip ), rise = smooth( p, 0.36, 0.50 ) * ( 1 - smooth( p, 0.56, 0.80 ) ), l = raise( e, S.f[ 0 ], 24 * rise ), hy = D.ankle + legY( D, k, S.f[ 0 ].p.x - D.hipX ) + l.y - 0.001, u = smooth( p, 0.42, 1 ), sy = hy + D.trunk, top = D.ankle + legY( D, 4, S.f[ 0 ].p.x - D.hipX ) + S.up.y + Math.sqrt( ( S.L * 1.009 ) ** 2 - ( S.gx - S.up.x ) ** 2 ), low = sy + S.lift, back = lerp( - 4, - 1, smooth( p, 0.5, 0.9 ) ) * ( 1 - dip * 0.6 ), z0 = 0.01 + l.z * 0.55 - 0.02 * dip;
			const b = V( 0, Math.min( lerp( low, top, u ), sy - D.trunk + S.up.y + Math.sqrt( ( S.L * 1.009 ) ** 2 - ( S.gx - S.up.x ) ** 2 ) ), z0 + lerp( D.chest * 0.62 + 0.055 + ( S.z ?? 0 ), S.up.z + 0.015, smooth( u, 0.3, 0.95 ) ) + 0.05 * Math.sin( Math.PI * clamp( u * 1.8, 0, 1 ) ) ); setBar( e, b.y, b.z );
			return { hips: V( 0, hy, z0 ), q: eul( back * 0.4, 0, 0 ), spine: [ back * 0.6 ], neck: [ lerp( - 8, 1, smooth( u, 0.4, 0.8 ) ) ], foot: feet( S, 0, 0, 24 * rise, rise > 0 ), breath: 0.4, hand: () => SIDES.map( ( q, i ) => ( { p: V( sg( i ) * S.gx, b.y, b.z ), a: V( sg( i ), 0, 0 ), d: V( 0, 1, lerp( - 0.75, - 0.14, smooth( u, 0, 0.5 ) ) ), pole: V( sg( i ) * lerp( 0.32 + ( e.form.width - 1.25 ) * ( e.form.width > 1.25 ? 3 : 1.4 ), 0.6, u ), lerp( - 1, 0, u ), lerp( 0.95, 0.35, u ) ), scap: [ 2, 4 * ( 1 - u ) ] } ) ) };

		},
	},
	hangclean: {
		label: 'Dumbbell hang power clean', group: 'Power', kit: 'Dumbbells', loads: [ 5, 7.5, 10, 12.5, 15, 20, 25 ], unit: 'kg each', start: { male: 15, female: 7.5 }, cycle: true, quick: true, view: { az: 0.95, el: 0.04 }, barR: 0.016, phases: { press: 'Hips, knees, ankles, then pull', hold: 'Elbows through, catch in a quarter squat', pause: 'Stand tall', lower: 'Lower with control, hinge' }, muscles: { glutes: 1, hams: 0.8, quads: 0.9, traps: 0.85, calves: 0.7, erectors: 0.7, delts: 0.5, biceps: 0.4 }, form: { lean: deg( 'Hinge', 30, 50, 42 ) }, rig: pair,
		setup( e, f ) {

			const S = e.S, T = e.period = 4.6; S.f = e.plant( { stance: 0.85, toes: 8 } ); S.sp = S.f[ 0 ].p.x - e.D.hipX; S.pole = S.f.map( ( x, i ) => e.kneeOut( x, i ) ); S.w = 0.2; S.open = 0; e.beats = [ [ 0.55 / T, 'press' ], [ 1.05 / T, 'hold' ], [ 2.3 / T, 'pause' ], [ 1.01, 'lower' ] ];
			S.body = curve( [ [ 0, [ f.lean, 32, 0 ] ], [ 0.12, [ f.lean, 32, 0 ] ], [ 0.46, [ - 2, 4, 26 ] ], [ 0.56, [ - 2, 5, 26 ] ], [ 0.84, [ 10, 52, 0 ] ], [ 1.05, [ 11, 56, 0 ] ], [ 1.75, [ 1, 5, 0 ] ], [ 2.4, [ 1, 5, 0 ] ], [ 3.2, [ 3, 12, 0 ] ], [ 4.4, [ f.lean, 32, 0 ] ] ], T );
			// upper arm: forward angle, out to the side; elbow bend; shoulder shrug
			S.arm = curve( [ [ 0, [ 4, 0, 4, 0 ] ], [ 0.40, [ 2, 4, 4, 3 ] ], [ 0.54, [ - 4, 34, 48, 12 ] ], [ 0.70, [ 14, 38, 112, 8 ] ], [ 0.86, [ 46, 12, 136, 2 ] ], [ 1.05, [ 48, 10, 137, 2 ] ], [ 1.75, [ 38, 10, 137, 2 ] ], [ 2.4, [ 38, 10, 137, 2 ] ], [ 2.8, [ 12, 14, 84, 2 ] ], [ 3.2, [ 3, 4, 8, 0 ] ], [ 4.4, [ 4, 0, 4, 0 ] ] ], T );

		},
		ready( e ) { const S = e.S, T = e.period; aim( e, 1.0 / T ); for ( S.w = 0.14; S.w < 0.4; S.w += 0.015 ) { if ( Math.min( ...[ 0, 0.25, 0.42, 3.2, 3.8 ].map( ( t ) => { e.solve( { p: t / T } ); return e.gap( 'thigh seat', e.solid( /-kg-|shaft/ ) ); } ) ) > - 0.008 ) break; } for ( S.open = 0; S.open < 0.4; S.open += 0.03 ) { if ( Math.min( ...[ 0.8, 0.9, 1.05, 2 ].map( ( t ) => { e.solve( { p: t / T } ); return Math.min( e.gap( 'head neck', e.solid( /-kg-|shaft/ ) ), e.gap( 'upper back', e.solid( /-kg-/ ) ) + 0.012 ); } ) ) > 0.022 ) break; } },
		pose( e, p ) {

			const S = e.S, D = e.D, T = e.period, t = ( ( p % 1 ) + 1 ) % 1 * T, [ a, k, h ] = S.body( t ), [ fw, ab, el, sh ] = S.arm( t ), l = raise( e, S.f[ 0 ], h ), r = e.lean( { lean: a, knee: k, z: midfoot( e ) * 0.9 + l.z * 0.7, ankleZ: l.z, over: V( 0, D.trunk * 0.8, 0.06 ), spread: S.sp } ); r.hip.y += l.y; const th = fw * rad;
			return { hips: r.hip, q: eul( a, 0, 0 ), neck: [ - a * 0.4 ], foot: feet( S, 0, 0, h, h > 0 ), breath: 0.4, hand: () => SIDES.map( ( s, i ) => ( { world: true, u: V( sg( i ) * ( S.w * ( 1 - smooth( el, 8, 90 ) ) + 0.05 + Math.sin( ab * rad ) + S.open * 0.3 * smooth( el, 60, 130 ) ), - Math.cos( th ), Math.sin( th ) ), w: V( sg( i ) * ( S.open * smooth( el, 60, 130 ) - 0.02 ), Math.sin( th ) + 0.001, Math.cos( th ) ), elbow: el, palm: V( - sg( i ), 0, 0 ), scap: [ sh, 2 ] } ) ), after: () => both( e ) };

		},
	},
};
