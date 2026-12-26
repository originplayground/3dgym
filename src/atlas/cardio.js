// Rhythmic exercise. p is the phase of one full cycle, 0 to 1, left foot first.
// Walking and running use the mean joint angles of real people measured in a motion laboratory (gait.json), not hand-drawn curves.
import * as THREE from 'three';
import { V, eul, lerp, clamp, smooth, rad, SIDES } from './move.js';
import * as K from './kit.js';
import GAIT from './gait.json';

const sg = ( i ) => i ? - 1 : 1, DOWN = V( 0, - 1, 0 ), none = [];
const build = ( id, o = {}, turn = 0 ) => Object.assign( async () => { const m = await K.machine( id, o ), g = K.group( m ); m.rotation.y = turn; g.userData.k = m; g.updateMatrixWorld( true ); return g; }, { id } );
/** Smooth periodic curve through evenly spaced samples (Catmull-Rom). */
const curve = ( a, x ) => { const n = a.length, t = ( ( x % 1 ) + 1 ) % 1 * n, k = Math.floor( t ), f = t - k, g = ( j ) => a[ ( k + j + n ) % n ]; return 0.5 * ( 2 * g( 0 ) + ( g( 1 ) - g( - 1 ) ) * f + ( 2 * g( - 1 ) - 5 * g( 0 ) + 4 * g( 1 ) - g( 2 ) ) * f * f + ( 3 * g( 0 ) - g( - 1 ) - 3 * g( 1 ) + g( 2 ) ) * f * f * f ); };
const wrap = ( x ) => ( ( x % 1 ) + 1 ) % 1;

/** Work out one gait cycle for this leg length: where the ankles are, how high the hips ride, how fast the belt runs. */
function stride( e, G, run ) {

	const D = e.D, tilt = ( x ) => G.tilt ? curve( G.tilt, x ) : 13, /* not in the running data: with this tilt the thighs swing through the same angles to the vertical as those of ten other runners ( gait.json, riseSource ) */ N = 100, ank = [], base = e.footQ( 'L', run ? 3 : 7 );
	// a sole with a curved, stiff front rolls over its rocker: the ball bends less, and the last of the stance is on the tip of the shoe
	const { spring = 0, flex = 1 } = e.h.shoe, roll = ( x, ft, t ) => spring > 0 ? lerp( t, clamp( ( - ft - spring - 12 ) / flex, 0, t ), smooth( x, off * 0.72, off * 0.95 ) ) : t;
	const toe = ( x, ft ) => roll( x, ft, clamp( - ft, 0, 46 ) ) * ( 1 - smooth( x, off - 0.02, off + 0.16 ) );
	const off = run ? 0.36 : 0.62; // toe-off: walking about 60 % of the cycle, running before 40 %
	// a chosen angle of the foot at landing changes the last of the swing and the first moments on the ground, and nothing else
	const own = curve( G.hip, 0 ) - tilt( 0 ) - curve( G.knee, 0 ) + curve( G.ankle, 0 ), lands = ( u ) => { const x = wrap( u ); return ( ( e.S.strike ?? own ) - own ) * ( x > 0.5 ? smooth( x, 0.84, 0.97 ) : 1 - smooth( x, 0.01, 0.11 ) ); };
	const at = ( x, more = 0 ) => { const th = curve( G.hip, x ) - tilt( x ), sh = th - curve( G.knee, x ), ft = sh + curve( G.ankle, x ) + lands( x ) + more, a = V( 0, - Math.cos( th * rad ) * D.thigh - Math.cos( sh * rad ) * D.shank, Math.sin( th * rad ) * D.thigh + Math.sin( sh * rad ) * D.shank ), t = toe( x, ft ), under = e.under( 0, base.clone().multiply( eul( - ft, 0, - tip( x, off, run ) ) ), t ); return { a, ft, t, under, low: a.y + under, th, sh }; };
	for ( let k = 0; k < N; k ++ ) ank.push( at( k / N ) );
	let sx = 0, sy = 0, sxx = 0, sxy = 0, n = 0; const a0 = run ? 0.04 : 0.08, a1 = run ? 0.27 : 0.42; for ( let x = a0; x < a1; x += 0.01 ) { const z = at( x ).a.z; sx += x; sy += z; sxx += x * x; sxy += x * z; n ++; } const v = ( n * sxy - sx * sy ) / ( n * sxx - sx * sx ), z0 = ( sy - v * sx ) / n; // metres per cycle under the standing foot
	// the pelvis drops a few degrees on the side whose foot is leaving the ground and stands highest on the side that has just taken the weight; side: how much higher that makes this leg's hip
	const list = ( p ) => ( run ? 3 : 4 ) * Math.sin( ( p + ( run ? 0.06 : 0.10 ) ) * 2 * Math.PI ), side = ( x ) => D.hipX * Math.sin( list( x ) * rad );
	const hip = ( x ) => - Math.min( at( x ).low + side( x ), at( x + 0.5 ).low + side( x + 0.5 ) );
	const soft = ( a, w ) => a.map( ( _, k ) => { let s = 0, t = 0; for ( let j = - 9; j <= 9; j ++ ) { const g = Math.exp( - j * j / ( 2 * w * w ) ); s += a[ ( k + j + N ) % N ] * g; t += g; } return s / t; } );
	// never higher than the standing leg can reach with its knee no more than a few degrees straighter than in the laboratory
	const plan = ( x ) => { const st = smooth( x, 0, 0.08 ) * ( 1 - smooth( x, off * 0.72, off + 0.02 ) ); return lerp( at( x ).a.z, z0 + v * x, st ); }, cap = ( a ) => a.map( ( h, k ) => { for ( const d of [ 0, 0.5 ] ) { const x = wrap( k / N + d ); if ( x < off * 0.97 || x > ( run ? 0.985 : 0.955 ) ) h = Math.min( h, - side( x ) - at( x ).under + Math.sqrt( reach( x ) - plan( x ) ** 2 - 0.0012 ) ); } return h; } );
	const reach = ( x ) => D.thigh ** 2 + D.shank ** 2 + 2 * D.thigh * D.shank * Math.cos( Math.max( run ? 14 : 5, curve( G.knee, x ) - 6 ) * rad );
	let H = cap( soft( Array.from( { length: N }, ( _, k ) => hip( k / N ) ), 3 ) );
	if ( run ) { // the hips ride one wave a step, as measured: they are still falling when the foot lands, lowest over the standing foot, highest just after it has left the ground

		const wave = ( k ) => curve( G.rise, 2 * k / N ) * D.leg / 1000, w0 = wave( 0 ), low = Math.min( ...H ), sink = ( H[ 0 ] - low ) / ( w0 - Math.min( ...G.rise ) * D.leg / 1000 ), h0 = H[ 0 ]; H = H.map( ( _, k ) => { const d = wave( k ) - w0; return h0 + ( d < 0 ? d * sink : d ); } ); // in the air as measured, on the ground as deep as this leg's own bend

	}
	H = cap( soft( H, run ? 0.8 : 1.6 ) ); for ( let n = 0; n < 8; n ++ ) H = cap( soft( H, 0.8 ) ); // smooth, and still within reach where the foot lands
	// With both feet down the two legs of the laboratory curves ask for hips a centimetre apart. A straight leg would have to bend 15 degrees at the knee to make that up; the heel does it with a few: it lifts a little later behind, and the toes come down a little sooner in front.
	const clear = ( x ) => 0.0008 + 0.012 * smooth( x, off * 0.97, off + 0.2 ) * ( 1 - smooth( x, 0.84, 0.95 ) ), low = ( x, k, d ) => { const s = at( x, d ); return H[ k ] + side( x ) + s.low - clear( x ); };
	const heel = soft( Array.from( { length: N }, ( _, k ) => { const x = k / N, ft = at( x ).ft, d = ft > 0 ? - 1 : 1, w = d < 0 ? smooth( x, 0.88, 0.93 ) + 1 - smooth( x, 0.03, 0.09 ) : smooth( x, off * 0.58, off * 0.7 ) * ( 1 - ( run ? smooth( x, 0.5, 0.6 ) : smooth( x, off * 0.9, off * 0.97 ) ) ); /* a runner's foot hangs less steeply than the curves say until it is clear of the ground */ if ( ! w || low( x, k, 0 ) >= 0 ) return 0; let a = 0, b = Math.min( run ? 12 : 10, Math.abs( ft ) ); /* no further than a flat foot */ if ( low( x, k, d * b ) < 0 ) return d * b * w; for ( let j = 0; j < 9; j ++ ) { const m = ( a + b ) / 2; if ( low( x, k, d * m ) < 0 ) a = m; else b = m; } return d * b * w; } ), 1 );
	return { at, v: - v, z0, H, off, list, side, clear, heel, T: - v / G.speed };

}
/** Degrees the outer ( + ) or the inner ( - ) edge of the foot is lower. The laboratory curves are in the side view only; this small roll gives the order pressure plates report: heel, then the outer ball before the inner one, and off over the big toe ( De Cock 2005 ). Its size is a working value. */
const tip = ( u, off, run ) => { const x = wrap( u ); return x > 0.6 && x > off + 0.1 ? 6 * smooth( x, 0.8, 0.98 ) : 6 * ( 1 - smooth( x, off * 0.05, off * ( run ? 0.24 : 0.18 ) ) ) - 6 * smooth( x, off * 0.72, off * 0.97 ) * ( 1 - smooth( x, off + ( run ? 0.06 : 0.02 ), off + ( run ? 0.2 : 0.14 ) ) ); };
function gait( e, p, top ) {

	const S = e.S, R = S.R, D = e.D, run = S.run, G = S.G, hy = top + curve( R.H, p ), sway = run ? 0.008 : 0.018, shift = Math.sin( ( p + 0.02 ) * 2 * Math.PI ) * sway * ( run ? 1 : 1 ), turn = run ? Math.sin( ( p - 0.02 ) * 2 * Math.PI ) * 5 : - Math.cos( ( p - 0.02 ) * 2 * Math.PI ) * 4, list = R.list( p ); // walking, the pelvis goes forward with the landing leg and drops a little on the side that leaves the ground
	const foot = SIDES.map( ( s, i ) => {

		const x = wrap( p + ( i ? 0.5 : 0 ) ), g = R.at( x, curve( R.heel, x ) ), st = smooth( x, 0, 0.08 ) * ( 1 - smooth( x, R.off * 0.72, R.off + 0.02 ) ), plan = R.z0 - R.v * ( x > 0.9 ? x - 1 : x ), a = g.a.clone(); a.z = lerp( a.z, plan, clamp( st, 0, 1 ) );
		const q = e.footQ( s, run ? 3 : 7 ).multiply( eul( - g.ft, 0, - sg( i ) * tip( x, R.off, run ) ) ), y = hy + R.side( x ) + a.y; const lo = y + g.under, clear = top + R.clear( x ), fix = lo < clear || x < R.off * 0.97 ? clear - lo : ( clear - lo ) * ( 1 - smooth( x, R.off * 0.97, R.off + 0.06 ) );
		return { at: V( sg( i ) * ( run ? 0.035 : 0.062 ), y + fix, S.z + a.z ), q, pole: V( sg( i ) * 0.08, 0.1, 1.4 ), toes: g.t };

	} );
	const swing = Math.cos( ( p - 0.0 ) * 2 * Math.PI ); // arms swing against the legs
	return { hips: V( shift, hy, S.z ), q: eul( run ? 7 : 3, turn, list ), spine: [ run ? 2 : 0, 0, - turn * ( run ? 1.9 : 1.6 ) ], neck: [ run ? - 6 : - 2, turn * 0.9, 0 ], foot, hand: () => SIDES.map( ( s, i ) => { const w = ( i ? 1 : - 1 ) * swing, f = run ? - 5 + w * 38 : 4 + w * 19; return { u: V( sg( i ) * 0.14, - Math.cos( f * rad ), Math.sin( f * rad ) ), w: V( - sg( i ) * ( run ? 0.28 : 0.12 ), 0.1, 1 ), elbow: run ? 92 + w * 17 : 20 + w * 12, palm: V( - sg( i ), 0, run ? 0 : - 0.25 ), rest: true, scap: [ 0, w * ( run ? 5 : 3 ) ] }; } ) };

}
const tread = ( key, run, o ) => ( {
	group: 'Cardio', kit: 'Treadmill', loads: none, cycle: true, grip: false, view: { az: 1.15, el: 0.08 }, form: {}, ...o, rig: build( 'treadmill' ),
	setup( e, f ) { const S = e.S; S.strike = f?.strike; S.run = run; S.G = GAIT[ key ]; S.R = stride( e, S.G, run ); const m = e.m.userData.k; S.z = - 0.12; S.top = K.hit( m, V( 0, 0.7, S.z ), DOWN ).p.y; e.m.userData.top = S.top; e.period = S.R.T; m.userData.setSpeed( S.G.speed / 0.44704 ); S.loop = beltLoop( m ); },
	pose( e, p, o2 = {} ) { const S = e.S; const turns = ( ( o2.cycles ?? 0 ) + p ) * S.R.v / S.loop; e.m.userData.k.userData.setBeltPhase( wrap( turns ) ); return gait( e, p, S.top ); },
} );
/** Length of the running belt, from its own geometry: twice the distance between the rollers plus one turn round them. */
function beltLoop( m ) { const a = m.getObjectByName( 'roller-front' ) ?? m.userData.parts.rollers?.front, b = m.getObjectByName( 'roller-rear' ) ?? m.userData.parts.rollers?.rear, A = new THREE.Box3().setFromObject( a ), B = new THREE.Box3().setFromObject( b ), r = ( A.max.y - A.min.y ) / 2; return 2 * A.getCenter( V() ).distanceTo( B.getCenter( V() ) ) + 2 * Math.PI * r; }

export const CARDIO = {
	walk: tread( 'walk', false, { label: 'Treadmill walk', phases: { press: 'Heel first, roll through', hold: 'Tall and relaxed', lower: 'Push off behind you', pause: 'Arms swing' }, muscles: { calves: 0.7, glutes: 0.5, quads: 0.45, hams: 0.4, shins: 0.5 } } ),
	run: tread( 'run', true, { label: 'Treadmill run', form: { strike: { label: 'Foot angle at landing', min: - 10, max: 25, step: 1, unit: '°', male: 19, female: 19 } }, phases: { press: 'Land under the body', hold: 'Tall, slight forward lean', lower: 'Push off', pause: 'Quick, light steps' }, muscles: { calves: 1, quads: 0.8, glutes: 0.75, hams: 0.65, hipFlexors: 0.5, shins: 0.4 } } ),
	bike: {
		label: 'Air bike', group: 'Cardio', kit: 'Fan bike', loads: none, cycle: true, view: { az: 1.15, el: 0.06 }, period: 1.0, barR: 0.0191, phases: { press: 'Push and pull', hold: 'Knee stays bent at the bottom', lower: 'Smooth circles', pause: 'Relax the shoulders' }, muscles: { quads: 1, glutes: 0.7, hams: 0.5, calves: 0.45, pecs: 0.3, lats: 0.3, triceps: 0.3, biceps: 0.3 }, form: { knee: { label: 'Knee bend at the bottom', min: 25, max: 40, step: 1, unit: '°', male: 32, female: 32 } }, rig: build( 'air-bike' ),
		setup( e, f ) {

			const S = e.S, D = e.D, m = e.m.userData.k, ud = m.userData; S.low = ( a ) => { ud.setCrank( a ); m.updateMatrixWorld( true ); return pedal( m, 'left' ).p; };
			let best = 1, d = 9, bt = 0, y = 9; for ( let k = 0; k < 60; k ++ ) { const p = S.low( k / 60 ); if ( p.y < y ) { y = p.y; bt = k / 60; } } S.bt = bt; ud.setSeatFore( 3 );
			for ( let h = 1; h <= 11; h ++ ) { ud.setSeatHeight( h ); m.updateMatrixWorld( true ); const hip = seatHip( e, m ), a = S.low( bt ).add( V( 0, D.ankle, - D.foot * 0.86 ) ), L = a.sub( hip ).setX( 0 ).length(), k = Math.acos( clamp( ( L * L - D.thigh ** 2 - D.shank ** 2 ) / ( 2 * D.thigh * D.shank ), - 1, 1 ) ) / rad; if ( Math.abs( k - f.knee ) < d ) { d = Math.abs( k - f.knee ); best = h; } } ud.setSeatHeight( best ); S.pad = best; m.updateMatrixWorld( true ); S.hip = seatHip( e, m ); e.period = 1.0;
			S.g = SIDES.map( ( s, i ) => { const side = i ? 'right' : 'left', arm = m.userData.parts.arms[ side ] ?? m.getObjectByName( `arm-${ side }` ), g = ud.grips[ side ], c = g.root.clone().lerp( g.tip, 0.5 ); return { arm, c, a: g.tip.clone().sub( g.root ).normalize() }; } ); const flip = S.g[ 0 ].c.x < 0; if ( flip ) S.g.reverse(); S.flip = flip; e.wrap(); for ( S.lean = 12; S.lean < 34; S.lean += 1 ) { let w = 0; for ( const p of [ 0, 0.1, 0.4, 0.5, 0.6, 0.9 ] ) w = Math.max( w, e.solve( { p } ).slack ); if ( w < 0.002 ) break; }
			// then set the saddle by the knee itself, as a bike fitter does
			best = 1; d = 1e9; for ( let h = 1; h <= 11; h ++ ) { ud.setSeatHeight( h ); m.updateMatrixWorld( true ); S.hip = seatHip( e, m ); let k = 180; for ( const o of [ 0, 0.03, 0.06, 0.09 ] ) { e.solve( { p: ( S.bt + 1 - o ) % 1 } ); const a = e.angles(); k = Math.min( k, a.L.knee, a.R.knee ); } if ( Math.abs( k - f.knee ) < d ) { d = Math.abs( k - f.knee ); best = h; } } ud.setSeatHeight( best ); S.pad = best; m.updateMatrixWorld( true ); S.hip = seatHip( e, m ); for ( S.lean = 12; S.lean < 34; S.lean += 1 ) if ( Math.max( ...[ 0, 0.1, 0.4, 0.5, 0.6, 0.9 ].map( ( p ) => e.solve( { p } ).slack ) ) < 0.002 ) break;

		},
		pose( e, p ) { const S = e.S, D = e.D, m = e.m.userData.k; m.userData.setCrank( p ); m.updateMatrixWorld( true ); const g = S.g.map( ( x ) => ( { p: x.c.clone().applyMatrix4( x.arm.matrixWorld ), a: x.a.clone().transformDirection( x.arm.matrixWorld ) } ) ), lean = S.lean ?? 12; return { hips: S.hip, q: eul( lean * 0.5, 0, 0 ), spine: [ lean * 0.55 ], neck: [ - 10 ], foot: SIDES.map( ( s, i ) => { const c = pedal( m, S.flip ? ( i ? 'left' : 'right' ) : ( i ? 'right' : 'left' ) ), up = clamp( ( c.p.y - 0.30 ) / 0.34, - 0.5, 0.5 ), q = e.footQ( s, 4 ).multiply( eul( 17 + up * 8, 0, 0 ) ), ball = V( 0, - D.ankle - 0.004, D.foot * 0.86 ); return { at: c.p.clone().add( V( sg( i ) * 0.018, 0, 0 ) ).sub( ball.applyQuaternion( q ) ), q, pole: V( sg( i ) * 0.15, 0.8, 1.2 ) }; } ), hand: () => SIDES.map( ( s, i ) => ( { p: g[ i ].p, a: g[ i ].a, pole: V( sg( i ) * 0.6, - 0.8, - 0.3 ), scap: [ 0, 5 ] } ) ) }; },
	},
	rowing: {
		label: 'Rowing machine', group: 'Cardio', kit: 'Flywheel rower', loads: none, cycle: true, view: { az: 1.3, el: 0.08 }, period: 2.5, barR: 0.0165, phases: { press: 'Legs, then back, then arms', hold: 'Handle to the lower ribs', lower: 'Arms, body, then slide', pause: 'Arms long, lean from the hips' }, muscles: { quads: 0.9, glutes: 0.75, lats: 0.8, erectors: 0.6, rhomboids: 0.6, hams: 0.5, biceps: 0.5, calves: 0.3 }, form: {}, rig: build( 'rower' ),
		setup( e ) { const S = e.S, D = e.D, m = e.m.userData.k; m.userData.setReach( 0 ); m.userData.setStroke( 0 ); m.updateMatrixWorld( true ); S.up = e.probe( 80, 88, { scap: [ 0, 9 ] } ); const g = K.gripNear( m.getObjectByName( 'handle' ), V( 0.22, 0, 0 ), { name: /handle \(grip/ } ); e.barR = g.r; S.h = m.getObjectByName( 'handle' ); S.g = [ g, K.gripNear( S.h, V( - 0.22, 0, 0 ), { name: /handle \(grip/ } ) ]; S.seatTop = 0.383 + 0.03; const f = K.hit( m, V( 0.13, 0.9, 0.10 ), DOWN, /foot/ ); S.F = f.p; S.N = V( 0, Math.SQRT1_2, - Math.SQRT1_2 ); S.t = V( 0, Math.SQRT1_2, Math.SQRT1_2 ); { // this body's own slide: hips open enough at the catch, knees not locked at the finish
				const y = S.seatTop + D.under, A = e.ankleAt( { p: S.F, n: S.N, t: S.t, out: 3, pitch: 0 }, 0 )[ 0 ]; let zc0 = 9, zf0 = - 9; const all = Array.from( { length: 40 }, ( _, k ) => { m.userData.setStroke( k / 40 ); return m.userData.state.seatZ; } ); zc0 = Math.max( ...all ); zf0 = Math.min( ...all ); const need = A.z - Math.sqrt( ( D.leg * 0.983 ) ** 2 - ( y + 0.045 - A.y ) ** 2 ); if ( need < zf0 ) { m.userData.setReach( zf0 - need ); zf0 -= m.userData.reach(); } const zf = Math.max( zf0, A.z - Math.sqrt( ( D.leg * 0.986 ) ** 2 - ( y + 0.045 - A.y ) ** 2 ) ); S.zc0 = zc0; S.zc = zc0 - 0.03; const slide = () => { S.k = ( S.zc - zf ) / ( zc0 - zf0 ); }; slide(); e.wrap(); for ( let n = 0; n < 16; n ++ ) { e.solve( { p: 0 } ); if ( e.angles().L.hipFlex < 131 ) break; S.zc -= 0.015; slide(); } } e.period = 60 / 24; e.wrap(); void D; S.perch = new Array( 10 ).fill( 0 ); { let on; for ( let n = 0; n < 3; n ++ ) S.perch = S.perch.map( ( y, k ) => { e.solve( { p: k / 10 } ); const c = e.gap( 'seat', e.solid( /\(seat\)/ ) ) + 0.012; return y - c; } ); void on; } { // the pull ends where the handle meets these ribs

				const z = ( p ) => { m.userData.setStroke( p ); m.updateMatrixWorld( true ); return S.h.getWorldPosition( V() ).z; }, zs = Array.from( { length: 61 }, ( _, k ) => z( k / 60 ) ); S.pm = zs.indexOf( Math.min( ...zs ) ) / 60; S.pa = S.pm * 0.62; S.pb = Math.min( 0.9, S.pm + ( S.pm - S.pa ) * 1.3 ); S.zh = z; for ( S.r = 1; S.r > 0.3; S.r -= 0.05 ) { e.solve( { p: S.pm } ); if ( ! e.reading( () => e.pierce( [ S.pm ] ).length ) ) break; }

			} },
		pose( e, p ) { const S = e.S, D = e.D, m = e.m.userData.k; if ( S.r < 1 && p > S.pa && p < S.pb ) { const out = p < S.pm, a = out ? S.pa : S.pb, za = S.zh( a ), want = za + ( S.zh( p ) - za ) * S.r; let lo = a, hi = S.pm; for ( let n = 0; n < 12; n ++ ) { const c = ( lo + hi ) / 2; if ( S.zh( c ) > want ) lo = c; else hi = c; } m.userData.setStroke( ( lo + hi ) / 2 ); } else m.userData.setStroke( p ); m.updateMatrixWorld( true ); const g = S.g.map( ( x, i ) => { const a = x.a.clone().transformDirection( S.h.matrixWorld ); if ( a.x * sg( i ) < 0 ) a.negate(); return { p: x.p.clone().applyMatrix4( S.h.matrixWorld ), a }; } ), st = m.userData.state;
			const hip = V( 0, S.seatTop + D.under + ( S.perch ? curve( S.perch, p ) : 0 ), S.zc + ( st.seatZ - S.zc0 ) * S.k ); m.userData.parts.seat.position.z += hip.z - st.seatZ; const reach = ( l ) => { const sh = S.up.S.clone().setX( 0 ).applyQuaternion( eul( l, 0, 0 ) ).add( hip ); return Math.hypot( g[ 0 ].p.y - sh.y, g[ 0 ].p.z - sh.z, g[ 0 ].p.x - S.up.S.x ); }; let lo = - 22, hi = 32; for ( let n = 0; n < 16; n ++ ) { const c = ( lo + hi ) / 2; if ( reach( c ) > S.up.L * 0.985 ) lo = c; else hi = c; } const want = hi, lean = clamp( want, - 20, 30 ), back = lean; const near = clamp( ( S.up.L * 0.985 - reach( - 20 ) ) / 0.4, 0, 1 );
			return { hips: hip, q: eul( back * 0.5, 0, 0 ), spine: [ back * 0.62 + 3 ], neck: [ - back * 0.55 ], foot: SIDES.map( ( s, i ) => { const bend = smooth( st.seatU ?? 0, 0, 0.35 ), q = e.ankleAt( { p: S.F, n: S.N, t: S.t, out: 3, pitch: lerp( 14, 0, bend ) }, i ); return { at: q[ 0 ].setX( sg( i ) * 0.13 ), q: q[ 1 ], pole: V( sg( i ) * 0.2, 1.2, 0.4 ), toes: lerp( 14, 0, bend ) }; } ), hand: () => SIDES.map( ( s, i ) => ( { p: g[ i ].p, a: g[ i ].a, pole: V( sg( i ) * lerp( 0.3, 0.42, near ), - 0.7, - 0.6 ), scap: [ 0, lerp( 10, - 10, near ) ], reach: 0.999 } ) ) }; },
	},
	stairs: {
		label: 'Stair climber', group: 'Cardio', kit: 'Stair machine', loads: none, cycle: true, view: { az: 2.35, el: 0.16 }, period: 2.0, barR: 0.019, phases: { press: 'Whole foot on the step', hold: 'Stand tall', lower: 'Push through the heel', pause: 'Rails only for balance' }, muscles: { glutes: 1, quads: 0.9, calves: 0.5, hams: 0.45 }, form: {}, rig: build( 'stair-climber', {}, Math.PI ),
		setup( e ) { // steps come down towards the climber; each foot rides one step down and then steps up past the other

			const S = e.S, m = e.m.userData.k, kin = m.userData.kin, D = e.D; e.period = 2.0; S.nose = ( u ) => { const q = kin.poseOf( 0, u ); return V( 0, q.y, - q.z ); }; let u0 = 0; for ( let u = 0; u < 12; u += 0.05 ) { const y = S.nose( u ).y; if ( y > 0.55 && y < 0.95 && S.nose( u + 0.1 ).y < y ) { u0 = u; if ( y < 0.80 ) break; } } S.u0 = u0; e.m.userData.top = 0.1; S.down = S.nose( u0 + 1 ).sub( S.nose( u0 ) ); void D; const inv = m.matrixWorld.clone().invert(), at = K.hit( m, V( 0.333, 1.9, 0.055 ), DOWN ).p, g = K.gripNear( m, at.clone().applyMatrix4( inv ), { name: /^frame|rail|metal|plastic/ } ); S.g = { p: g.p.applyMatrix4( m.matrixWorld ), a: g.a.transformDirection( m.matrixWorld ) }; if ( S.g.a.z > 0 ) S.g.a.negate(); e.barR = 0.0264; /* the rubber sleeve on the rail, read off with rays: the frame is one mesh with the posts, too much to read a thickness from */ e.wrap(); S.m0 = S.g.p.clone();

		},
		ready( e ) { const S = e.S; let best = 0, d = 1e9; for ( let k = - 0.16; k <= 0.081; k += 0.02 ) { S.g.p.copy( S.m0 ).addScaledVector( S.g.a, - k ); let w = 0; for ( const p of [ 0, 0.25 ] ) { e.solve( { p } ); w = Math.max( w, Math.abs( e.angles().L.wristDev ) + Math.max( 0, e.slack - 0.002 ) * 2e4 ); } const m = e.m.userData.k, x = V( 1, 0, 0 ).addScaledVector( S.g.a, - S.g.a.x ).normalize(), y = S.g.a.clone().cross( x ); for ( const t of [ - 0.045, - 0.03, 0, 0.03, 0.045 ] ) for ( const n of [ x, y, y.clone().negate() ] ) { const h = K.hit( m, S.g.p.clone().addScaledVector( S.g.a, t ).addScaledVector( n, 0.06 ), n.clone().negate() ); if ( ! h || Math.abs( h.p.clone().sub( S.g.p ).dot( n ) - e.barR ) > 0.0015 ) w += 1e3; } /* on the sleeve, not on a collar or a bracket */ if ( w < d ) { d = w; best = k; } } S.g.p.copy( S.m0 ).addScaledVector( S.g.a, - best ); }, // hold the rail where the wrist stays straightest
		pose( e, p ) {

			const S = e.S, D = e.D, m = e.m.userData.k, u = p * 2; m.userData.setStairPhase( wrap( u + S.u0 ) ); m.updateMatrixWorld( true ); const on = 1.24, tread = 0.05; // a foot rides 62 % of the cycle
			const foot = SIDES.map( ( s, i ) => { const x = wrap( p + ( i ? 0.5 : 0 ) ) * 2, at = ( v ) => S.nose( S.u0 + v ).add( V( 0, 0, tread ) ); let q; if ( x <= on ) q = { p: at( x ), h: smooth( x, on * 0.72, on ) * 22 }; else { const t = ( x - on ) / ( 2 - on ), a = at( on ), b = at( 0 ), k = smooth( t, 0, 1 ); q = { p: a.clone().lerp( b, k ), h: lerp( 22, 0, smooth( t, 0, 0.6 ) ) }; q.p.y += Math.sin( Math.PI * t ) * 0.075 + 0.07 * Math.sin( Math.PI * smooth( t, 0, 0.9 ) ); q.p.z -= Math.sin( Math.PI * Math.min( 1, t * 1.15 ) ) * 0.10; } const A = e.ankleAt( { p: q.p.clone().setX( sg( i ) * 0.095 ), out: 5, pitch: q.h }, i ); return { at: A[ 0 ], q: A[ 1 ], toes: q.h, pole: V( sg( i ) * 0.18, 0.3, 1.3 ), x }; } );
			const mid = S.nose( S.u0 + 0.62 ), sup = V( 0, S.nose( S.u0 ).y + S.down.y * 0.62, 0 ), lean = 7, hy = mid.y * 0 + sup.y + D.ankle + D.leg * 0.93 - 0.012 * Math.cos( p * 4 * Math.PI ); return { hips: V( Math.sin( p * 2 * Math.PI ) * 0.022, hy, S.nose( S.u0 + 0.5 ).z + 0.02 ), q: eul( lean, 0, 0 ), neck: [ - 6 ], foot, hand: () => SIDES.map( ( s, i ) => ( { p: S.g.p.clone().multiply( V( sg( i ), 1, 1 ) ), a: S.g.a.clone().multiply( V( sg( i ), 1, 1 ) ), diag: true, pole: V( sg( i ) * 0.45, - 0.6, - 1 ) } ) ) };

		},
	},
};
const pedal = ( m, side ) => { const g = m.userData.parts.pedals[ side ]; let lo; g.traverse( ( o ) => { if ( o.isMesh && /\(pedal\)/.test( o.name ) ) lo = o; } ); const b = new THREE.Box3().setFromObject( lo ), c = b.getCenter( V() ); return { p: c.setY( b.max.y + 0.012 ) }; };
const seatHip = ( e, m ) => { const b = new THREE.Box3(); m.userData.parts.saddle.traverse( ( o ) => { if ( o.isMesh && /\(saddle\)/.test( o.name ) ) b.expandByObject( o ); } ); return V( 0, b.max.y + e.D.under + 0.016, b.min.z + 0.13 ); };
