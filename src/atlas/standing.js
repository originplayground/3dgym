// Exercises done on the feet with a bar, dumbbells, a kettlebell or nothing at all.
import { V, eul, sag, lerp, clamp, smooth, rad, SIDES } from './move.js';
import * as K from './kit.js';

const sg = ( i ) => i ? - 1 : 1, out = ( i ) => V( sg( i ), 0, 0 ), UP = V( 0, 1, 0 ), DOWN = V( 0, - 1, 0 ), FWD = V( 0, 0, 1 );
const midfoot = ( e ) => e.D.foot * 0.42; // ankle to the middle of the shoe
const barRig = async ( h, load ) => { const bar = await K.barbell( load ), g = K.group( bar ); g.userData.bar = bar; return g; };
const pair = async ( h, load ) => { const d = [ await K.dumbbell( load ), await K.dumbbell( load ) ], g = K.group( ...d ); g.userData.d = d; return g; };
const setBar = ( e, y, z ) => { e.m.userData.bar.position.set( 0, y, z ); e.m.userData.bar.updateMatrixWorld( true ); e.barAt = V( 0, y, z ); };
/** Five readings, evenly spaced from the start to the end of the movement, joined without a corner. */
const five = ( a, p ) => { const t = clamp( p, 0, 1 ) * 4, j = Math.min( 3, Math.floor( t ) ), f = t - j, at = ( k ) => a[ clamp( k, 0, 4 ) ], u = ( at( j + 1 ) - at( j - 1 ) ) / 2, w = ( at( j + 2 ) - at( j ) ) / 2; return at( j ) * ( 2 * f ** 3 - 3 * f * f + 1 ) + at( j + 1 ) * ( 3 * f * f - 2 * f ** 3 ) + u * ( f ** 3 - 2 * f * f + f ) + w * ( f ** 3 - f * f ); };
const both = ( e ) => SIDES.forEach( ( s, i ) => e.carry( e.m.userData.d[ i ], i ) );
const width = ( label, min, max, male, female = male ) => ( { label, min, max, step: 0.05, unit: '× shoulders', male, female } );
const deg = ( label, min, max, male, female = male ) => ( { label, min, max, step: 1, unit: '°', male, female } );
const thighFront = ( e ) => { const p = e.h.meshes.body.geometry.attributes.position, y = e.D.hipY - 0.12; let o = 0; for ( let i = 0; i < p.count; i ++ ) if ( Math.abs( p.getY( i ) - y ) < 0.05 && Math.abs( p.getX( i ) ) < 0.2 ) o = Math.max( o, p.getZ( i ) ); return o - e.h.pose.r( 'upperleg01.L' ).z + 0.006; };
const hung = ( e ) => { e.S.lo ??= e.probe( 45, 80 ); e.S.hi ??= e.probe( 8, 60 ); }; // shoulder joint with the arms hanging, leaning and upright
const reachDown = ( e, x, o = e.S.lo ) => Math.sqrt( ( o.L * ( ( o === e.S.lo ? e.S.k0 : e.S.k1 ) ?? 0.998 ) ) ** 2 - ( x - o.S.x ) ** 2 );
const mixed = ( e, k ) => e.S.lo.S.clone().lerp( e.S.hi.S, k );
const over = ( list ) => list; // reads better in the tables below

/** Bar held in straight arms: hips from knee and shoulder, the bar brushing the legs. */
function pull( e, p, { wide, alt } ) {

	const D = e.D, S = e.S, f = e.plant( { stance: S.stance, toes: S.toes, z: 0 } ), x = S.gx, L = lerp( reachDown( e, x ), reachDown( e, x, S.hi ), smooth( p, 0.3, 1 ) ) - ( S.km ?? 0 ) * Math.sin( Math.PI * p ), hipTop = e.tall( f[ 0 ] ), top = hipTop + S.hi.S.y - Math.sqrt( reachDown( e, x, S.hi ) ** 2 - S.tz ** 2 ) /* the bar rests on the front of the thighs, so the arms slope to it and the body can stand tall */, y = lerp( S.low, top, p ), kneeY = D.ankle + D.shank;
	const past = smooth( y, S.low, kneeY + 0.04 ), out = Math.cos( ( S.toes + 6 ) * rad ), sh = lerp( S.shank, wide ? 3 : 2, past ) * ( 1 - smooth( p, 0.75, 1 ) * 0.8 ), knee = V( 0, D.ankle + Math.cos( sh * rad ) * D.shank * S.sq, Math.sin( sh * rad ) * D.shank * out );
	const bz = lerp( S.z, S.tz, smooth( y, kneeY - 0.1, top ) ), shoulder = V( 0, y + Math.sqrt( L * L - ( lerp( 0.02, S.tz, smooth( p, 0.35, 1 ) ) ) ** 2 ), lerp( bz + 0.02, 0.004, smooth( p, 0.3, 1 ) ) ), O = mixed( e, smooth( p, 0.3, 1 ) ), hip = e.hipBetween( knee, shoulder, Math.hypot( O.y, O.z ) ), d = shoulder.clone().sub( hip ), a = ( Math.atan2( d.z, d.y ) - Math.atan2( O.z, O.y ) ) / rad;
	setBar( e, y, bz ); return { hips: hip, q: eul( a, 0, 0 ), neck: [ - a * 0.28 ], foot: f, breath: 0.5, hand: () => SIDES.map( ( s, i ) => ( { p: V( sg( i ) * x, y, bz ), a: out2( i, alt ), d: V( 0, - 1, 0.02 ), pole: V( sg( i ) * 0.5, - 0.4, - 0.6 ), reach: 0.999, scap: [ - 2, 2 ] } ) ) };

}
const out2 = ( i, alt ) => V( alt && i ? sg( i ) * - 1 : sg( i ), 0, 0 );
function pullSetup( e, o ) { Object.assign( e.S, o ); hung( e ); const leg = e.D.thigh, dx = e.D.shX * o.stance - e.D.hipX; e.S.sq = Math.sqrt( Math.max( 0.5, 1 - ( dx * 0.6 / leg ) ** 2 ) ); e.S.z = midfoot( e ) + 0.012; e.S.tz = Math.max( e.S.z, thighFront( e ) + e.barR ); }

/** Arms hanging with dumbbells at the sides. */
/** Free arms in a step: the arm opposite the front leg goes ahead with it, both come to rest beside the thighs at the bottom, and coming back they swing the other way and settle. t: 0 standing to 1 down; swing: the pendulum of src/humans/performance.js; ahead: the side whose arm leads (0 left, 1 right). */
export const stride = ( t, swing, ahead ) => SIDES.map( ( s, i ) => { const o = i === ahead ? 1 : - 1, go = smooth( t, 0, 0.42 ) * ( 1 - 0.62 * smooth( t, 0.5, 1 ) ), f = ( 4 + 6 * t + o * ( 13 * go - 19 * swing ) ) * rad, bend = 14 + 20 * go + 16 * Math.abs( swing ) + Math.max( 0, f / rad ) * 0.45; return { world: true, u: V( sg( i ) * 0.17, - Math.cos( f ), Math.sin( f ) ), w: V( - sg( i ) * 0.12, 0.05, 1 ), elbow: bend, palm: V( - sg( i ), 0, - 0.1 ), rest: true, scap: [ 0, o * ( 3 * go - 4 * swing ) ] }; } );
/** The upper arm in a curl: a little behind the line of the body at the bottom, a small swing forward at the top, and back. No one holds it perfectly still. The size is a working value. */
export const drift = ( p, swing ) => - 0.03 + 0.05 * p + 0.17 * smooth( p, 0.55, 1 ) + swing * 0.05 * ( 0.35 + p );
const hang = ( i, o = {} ) => ( { u: V( sg( i ) * 0.12, - 1, 0.02 ), w: FWD, elbow: 4, palm: V( - sg( i ), 0, 0 ), ...o } );

/** Kettlebell horns in its own frame: sideways from the middle, how far the hands sit below the grip bar; the tilt and the distance from the chest are chosen by eye. */
const HORN = { x: 0.0815, down: 0.070, tip: 25, out: 0.105 };
/** Raise the starting angle of the arms until the dumbbells clear the thighs. */
const clearThighs = ( e ) => { for ( e.S.a0 = 9; e.S.a0 < 24; e.S.a0 += 1 ) { e.solve( { p: 0 } ); if ( e.gap( 'thigh seat', e.solid( /-kg-|shaft/ ) ) > - 0.004 ) break; } };
/** The same for dumbbells that hang: big ones are carried a little wider. */
const clearHips = ( e, from, at ) => { for ( e.S.w = from; e.S.w < from + 0.2; e.S.w += 0.015 ) { if ( Math.min( ...at.map( ( p ) => { e.solve( { p } ); return e.gap( 'thigh seat', e.solid( /-kg-|shaft/ ) ); } ) ) > - 0.004 ) break; } };
export const STANDING = {
	deadlift: {
		straight: true, label: 'Deadlift', group: 'Hinge', kit: '20 kg bar, bumper plates', loads: [ 60, 80, 100, 120, 140, 180, 220 ], unit: 'kg', start: { male: 140, female: 80 }, view: { az: 1.05, el: 0.06, dist: 4.4, at: [ 0, 0.8, 0 ] }, thumbs: [ 'around', 'hook' ], stick: 0.35,
		phases: { press: 'Push the floor away', hold: 'Hips to the bar, stand tall', lower: 'Hips back, bar on the legs', pause: 'Reset the brace' }, breathe: 'Brace before the bar leaves the floor',
		muscles: { glutes: 1, hams: 0.8, erectors: 0.9, quads: 0.7, traps: 0.5, lats: 0.4, forearms: 0.6 },
		form: { stance: width( 'Stance', 0.7, 1.1, 0.8 ), toes: deg( 'Toes out', 0, 25, 12 ) }, rig: barRig,
		setup( e, f ) { pullSetup( e, { stance: f.stance, toes: f.toes, shank: 8, low: 0.225, gx: e.D.shX * Math.max( 1.25, f.stance + 0.38 ) } ); }, pose: ( e, p ) => pull( e, p, {} ),
	},
	sumo: {
		straight: true, label: 'Sumo deadlift', group: 'Hinge', kit: '20 kg bar, bumper plates', loads: [ 60, 80, 100, 120, 140, 180, 220 ], unit: 'kg', start: { male: 140, female: 80 }, view: { az: 0.7, el: 0.06, dist: 4.4, at: [ 0, 0.8, 0 ] }, thumbs: [ 'around', 'hook' ], stick: 0.35,
		phases: { press: 'Spread the floor', hold: 'Hips to the bar, stand tall', lower: 'Knees out over the toes', pause: 'Reset the brace' }, muscles: { glutes: 1, quads: 0.85, adductors: 0.8, hams: 0.6, erectors: 0.7, traps: 0.5, forearms: 0.6 },
		form: { stance: width( 'Stance', 1.5, 2.0, 1.75 ), toes: deg( 'Toes out', 30, 45, 42 ) }, rig: barRig,
		setup( e, f ) { pullSetup( e, { stance: f.stance, toes: f.toes, shank: 10, low: 0.225, gx: e.D.shX * 0.92, cz: [ 0, 0, 0, 0, 0 ] } ); },
		ready( e ) { // the bar keeps to the front of the legs on the way up: found from in front, for this body

			const S = e.S, X = V( 1, 0, 0 ); S.lean0 = 46; for ( const j of [ 0, 1, 2, 3, 4 ] ) S.cz[ j ] = e.close( ( x ) => { S.cz[ j ] = x; e.solve( { p: j / 4 } ); }, 0.14, 0, () => Math.min( 0.003 - e.speared( e.barAt, X, e.barR ), 0.008 - e.sunk( 1, [ 'thumb' ] ) ) ); // the bar brushes the legs, and the thumbs round it do not press in

		},
		pose( e, p ) { // wide feet: the squat solver finds knees over toes, the bar stays over the arch

			const D = e.D, S = e.S, f = e.plant( { stance: S.stance, toes: S.toes } ), L = reachDown( e, S.gx ), topY = e.tall( f[ 0 ] ), top = topY + S.hi.S.y - reachDown( e, S.gx, S.hi ), O = mixed( e, p ), y = lerp( S.low, top, p ), bz = lerp( 0.045, S.tz - 0.01, smooth( p, 0.5, 1 ) );
			const Lp = lerp( L, reachDown( e, S.gx, S.hi ), p ) - ( S.km ?? 0 ) * Math.sin( Math.PI * p ), len = Math.hypot( O.y, O.z ), tip = Math.atan2( O.z, O.y ) / rad;
			const want = lerp( S.lean0, 0, smooth( p, 0.3, 1 ) ) /* the knees open first, the chest follows: the shins are out of the bar's way */, hy = Math.min( topY, y + Lp - Math.cos( ( want + tip ) * rad ) * len ), lean = Math.acos( clamp( ( y + Lp - hy ) / len, - 1, 1 ) ) / rad - tip, r = { lean, hip: V( 0, hy, bz + 0.02 * ( 1 - p ) - ( S.tz - O.z ) * smooth( p, 0.5, 1 ) - Math.sin( ( lean + tip ) * rad ) * len ) }; const cz = five( S.cz, p ); setBar( e, y, bz + cz );
			return { hips: r.hip, q: eul( r.lean, 0, 0 ), neck: [ - r.lean * 0.28 ], foot: f, breath: 0.5, hand: () => SIDES.map( ( s, i ) => ( { p: V( sg( i ) * S.gx, y, bz + cz ), a: out( i ), d: V( 0, - 1, 0.02 ), pole: V( sg( i ) * 0.5, - 0.4, - 0.6 ), reach: 0.999, scap: [ - 2, 2 ] } ) ) };

		},
	},
	rdl: {
		straight: true, label: 'Romanian deadlift', group: 'Hinge', kit: '20 kg bar, bumper plates', loads: [ 40, 60, 80, 100, 120, 140 ], unit: 'kg', start: { male: 100, female: 60 }, view: { az: 1.3, el: 0.05, dist: 4.4, at: [ 0, 0.85, 0 ] }, startsTop: true, thumbs: [ 'around', 'hook' ],
		phases: { lower: 'Hips travel back', pause: 'Back flat, hamstrings long', press: 'Hips drive forward', hold: 'Stand tall' }, muscles: { hams: 1, glutes: 0.9, erectors: 0.8, lats: 0.35, forearms: 0.5 },
		form: { depth: deg( 'Trunk angle', 45, 80, 70 ) }, rig: barRig,
		setup( e, f ) { pullSetup( e, { stance: 0.85, toes: 8, shank: 0, low: 0.4, gx: e.D.shX * 1.2 } ); e.S.lean = f.depth; },
		pose( e, p ) { const S = e.S, a = lerp( S.lean, 0, p ), f = e.plant( { stance: S.stance, toes: S.toes } ), r = e.lean( { lean: a, knee: lerp( 20, 9, p ), z: lerp( S.z + 0.05, 0.004, smooth( p, 0.15, 1 ) ) } ), s = e.on( r.hip, a, mixed( e, p ) ), L = lerp( reachDown( e, S.gx ), reachDown( e, S.gx, S.hi ), p ) - ( S.km ?? 0 ) * Math.sin( Math.PI * p ), bz = lerp( S.z, S.tz + 0.012, smooth( p, 0.3, 1 ) ), y = s.y - Math.sqrt( L * L - ( s.z - bz ) ** 2 ); setBar( e, y, bz ); return { hips: r.hip, q: eul( a, 0, 0 ), neck: [ - a * 0.2 ], foot: f, breath: 0.5, hand: () => SIDES.map( ( q, i ) => ( { p: V( sg( i ) * S.gx, y, bz ), a: out( i ), d: V( 0, - 1, 0 ), pole: V( sg( i ) * 0.5, - 0.4, - 0.6 ), reach: 0.999, scap: [ - 2, 2 ] } ) ) }; },
	},
	row: {
		label: 'Bent-over row', group: 'Pull', kit: '20 kg bar, bumper plates', loads: [ 20, 40, 60, 80, 100 ], unit: 'kg', start: { male: 60, female: 40 }, view: { az: 1.1, el: 0.08, dist: 4.2, at: [ 0, 0.8, 0.05 ] }, thumbs: [ 'around', 'hook' ],
		phases: { press: 'Elbows drive back', hold: 'Bar to the lower ribs', lower: 'Lower with control', pause: 'Long arms, back still' }, muscles: { lats: 0.9, rhomboids: 0.9, traps: 0.8, rearDelts: 0.6, biceps: 0.6, erectors: 0.7, hams: 0.35 },
		form: { trunk: deg( 'Trunk angle', 45, 75, 62 ), width: width( 'Grip width', 1.1, 1.7, 1.3 ) }, rig: barRig,
		setup( e, f ) { e.S = { a: f.trunk, gx: e.D.shX * f.width, z: midfoot( e ) }; hung( e ); },
		pose( e, p ) { const S = e.S, D = e.D, a = S.a, f = e.plant( { stance: 0.95, toes: 10 } ), r = e.lean( { lean: a, knee: 26, z: S.z + 0.06 } ), t = V( 0, Math.cos( a * rad ), Math.sin( a * rad ) ), n = V( 0, - t.z, t.y ), s = e.on( r.hip, a, S.lo.S ), low = V( 0, s.y - reachDown( e, S.gx ), s.z + 0.0 ), high = r.hip.clone().addScaledVector( t, D.trunk * 0.44 ).addScaledVector( n, D.chest * 0.92 + e.barR ), b = low.lerp( high, p ); setBar( e, b.y, b.z ); return { hips: r.hip, q: eul( a, 0, 0 ), neck: [ - a * 0.2 ], foot: f, breath: 0.4, hand: () => SIDES.map( ( q, i ) => ( { p: V( sg( i ) * S.gx, b.y, b.z ), a: out( i ), d: V( 0, - 1, lerp( 0, 0.12, p ) ), pole: V( sg( i ) * 0.45, 0.55, - 0.7 ), scap: [ 0, lerp( 7, - 13, p ) ], reach: 0.998 } ) ) }; },
	},
	ohp: {
		label: 'Overhead press', group: 'Push', kit: '20 kg bar, bumper plates', loads: [ 20, 30, 40, 50, 60, 80 ], unit: 'kg', start: { male: 50, female: 30 }, view: { az: 0.7, el: 0.03, dist: 5, at: [ 0, 1.1, 0 ] },
		phases: { press: 'Press up and slightly back', hold: 'Bar over the ears', lower: 'Bring it down past the face', pause: 'Bar on the shoulders' }, muscles: { delts: 1, triceps: 0.8, traps: 0.7, serratus: 0.6, abs: 0.5, glutes: 0.4 },
		form: { width: width( 'Grip width', 1.1, 1.6, 1.25 ) }, rig: barRig, setup( e, f ) { const o = e.probe( 168, 45 ); e.S = { gx: e.D.shX * f.width, up: o.S, L: o.L, lift: 0.12 }; }, ready( e ) { for ( let n = 0; n < 20; n ++ ) { e.solve( { p: 0 } ); if ( e.angles().L.elbow < 146 ) break; e.S.lift += 0.008; } },
		pose( e, p ) { const D = e.D, S = e.S, f = e.plant( { stance: 0.95, toes: 10 } ), hy = e.tall( f[ 0 ] ), sy = hy + D.trunk, top = hy + S.up.y + Math.sqrt( ( S.L * 0.997 ) ** 2 - ( S.gx - S.up.x ) ** 2 ) , b = V( 0, lerp( sy + S.lift, top, p ), lerp( D.chest + 0.06, S.up.z + 0.015, smooth( p, 0.25, 0.9 ) ) + 0.045 * Math.sin( Math.PI * clamp( p * 1.9, 0, 1 ) ) ), back = lerp( - 5, - 1, smooth( p, 0.2, 0.8 ) ); setBar( e, b.y, b.z ); return { hips: V( 0, hy, 0.01 ), q: eul( back * 0.4, 0, 0 ), spine: [ back * 0.6 ], neck: [ lerp( - 4, 1, smooth( p, 0.35, 0.7 ) ) ], foot: f, breath: 0.4, hand: () => SIDES.map( ( q, i ) => ( { p: V( sg( i ) * S.gx, b.y, b.z ), a: out( i ), d: V( 0, 1, lerp( - 0.4, - 0.14, p ) ), pole: V( sg( i ) * lerp( 0.3, 0.6, p ), lerp( - 1, 0, p ), lerp( 0.5, 0.35, p ) ) } ) ) }; },
	},
	curl: {
		label: 'Dumbbell curl', group: 'Arms', kit: 'Dumbbells', loads: [ 5, 7.5, 10, 12.5, 15, 20 ], unit: 'kg each', start: { male: 15, female: 7.5 }, view: { az: 0.55, el: 0.04, dist: 4.2, at: [ 0, 1, 0 ] }, barR: 0.016,
		phases: { press: 'Curl and turn the palm up', hold: 'Squeeze, elbow nearly still', lower: 'Lower all the way', pause: 'Arm long' }, muscles: { biceps: 1, forearms: 0.6, frontDelts: 0.25 }, form: {}, rig: pair, ready( e ) { clearHips( e, 0.13, [ 0, 0.06 ] ); },
		pose( e, p, { swing = 0 } = {} ) { const f = e.plant( { stance: 0.85, toes: 8 } ), t = smooth( p, 0.05, 0.5 ); return { hips: V( 0, e.tall( f[ 0 ] ), 0.01 + 0.006 * swing ), q: eul( - 1.1 * swing, 0, 0 ), spine: [ - 1.6 * swing ], neck: [ 2 * swing ], foot: f, hand: () => SIDES.map( ( s, i ) => ( { u: V( sg( i ) * lerp( e.S.w ?? 0.13, 0.13, smooth( p, 0, 0.35 ) ), - 1, drift( p, swing ) ), w: V( sg( i ) * 0.10, 0, 1 ), elbow: lerp( 8, 128, p ), palm: V( - sg( i ) * ( 1 - t ), lerp( 0, 0.4, t ), t ).lerp( V( 0, 1, - 0.3 ), smooth( p, 0.45, 1 ) ), scap: [ 2.5 * smooth( p, 0.6, 1 ), - 3 + 2 * smooth( p, 0.6, 1 ) ] } ) ), after: both }; },
	},
	barcurl: {
		label: 'Barbell curl', group: 'Arms', kit: '20 kg bar', loads: [ 20, 30, 40, 50 ], unit: 'kg', start: { male: 30, female: 20 }, view: { az: 0.7, el: 0.04, dist: 4.4, at: [ 0, 1, 0 ] },
		phases: { press: 'Curl, elbows at the ribs', hold: 'Squeeze', lower: 'Lower all the way', pause: 'Arms long' }, muscles: { biceps: 1, forearms: 0.6, frontDelts: 0.25 }, form: { width: width( 'Grip width', 0.95, 1.4, 1.1 ) }, rig: barRig,
		setup( e, f ) { e.S = { gx: e.D.shX * f.width + 0.02 }; },
		pose( e, p ) { const D = e.D, f = e.plant( { stance: 0.95, toes: 8 } ), hy = e.tall( f[ 0 ] ), u = V( 0, - 1, 0.05 + 0.16 * p ).normalize(), w = V( 0, u.z, - u.y ), k = lerp( 10, 125, p ) * rad, fd = u.clone().multiplyScalar( Math.cos( k ) ).addScaledVector( w, Math.sin( k ) ), pn = u.clone().multiplyScalar( - Math.sin( k ) ).addScaledVector( w, Math.cos( k ) ), b = V( 0, hy + D.trunk + 0.004, 0.0 ).addScaledVector( u, D.upper * 0.985 ).addScaledVector( fd, D.fore + D.hand * 0.88 ).addScaledVector( pn, 0.03 ); b.z = Math.max( b.z, thighFront( e ) + 0.02 ); b.y = Math.max( b.y, hy + D.trunk + 0.004 - Math.sqrt( ( D.upper * 0.985 + D.fore + D.hand * 0.88 ) ** 2 - ( e.S.gx - D.shX ) ** 2 - b.z ** 2 ) + 0.003 ); /* round the thighs and with a wide grip the arms reach less far down */ setBar( e, b.y, b.z ); return { hips: V( 0, hy, 0.0 ), q: eul( 0, 0, 0 ), foot: f, hand: () => SIDES.map( ( s, i ) => ( { p: V( sg( i ) * e.S.gx, b.y, b.z ), a: V( - sg( i ), 0, 0 ), d: fd, pole: V( sg( i ) * 0.02, - 1, - 0.25 ), scap: [ 0, - 3 ] } ) ) }; },
	},
	lateral: {
		label: 'Lateral raise', group: 'Shoulders', kit: 'Dumbbells', loads: [ 2.5, 5, 7.5, 10, 12.5 ], unit: 'kg each', start: { male: 7.5, female: 5 }, view: { az: 0.35, el: 0.04, dist: 4.4, at: [ 0, 1.05, 0 ] }, barR: 0.016,
		phases: { press: 'Lead with the elbows', hold: 'Arms level with the shoulders', lower: 'Lower slowly', pause: 'Reset' }, muscles: { sideDelts: 1, traps: 0.6, serratus: 0.45, frontDelts: 0.35 }, form: { plane: deg( 'Arms in front of the body', 0, 40, 20 ), height: deg( 'Height', 60, 90, 88 ) }, rig: pair,
		setup( e, f ) { e.S = { ...f }; }, ready: clearThighs, pose( e, p ) { const f = e.plant( { stance: 0.95, toes: 8 } ); return { hips: V( 0, e.tall( f[ 0 ] ), 0.01 ), q: eul( 1.5, 0, 0 ), foot: f, hand: () => SIDES.map( ( s, i ) => ( { u: e.arm( i, lerp( e.S.a0 ?? 9, e.S.height, p ), e.S.plane ), w: V( - sg( i ) * 0.3, 0, 1 ), elbow: 14, palm: V( - sg( i ) * ( 1 - p ), - p, 0.12 * p ) } ) ), after: both }; },
	},
	scaption: {
		label: 'Scaption, thumbs up', group: 'Shoulder rehab', kit: 'Light dumbbells', loads: [ 1, 2, 2.5, 5 ], unit: 'kg each', start: { male: 2.5, female: 1 }, view: { az: 0.55, el: 0.04, dist: 4.4, at: [ 0, 1.1, 0 ] }, barR: 0.016,
		phases: { press: 'Raise with thumbs up', hold: 'Shoulder height', lower: 'Lower slowly', pause: 'Shoulders relaxed' }, muscles: { rotatorCuff: 0.9, sideDelts: 0.8, frontDelts: 0.6, serratus: 0.7, traps: 0.5 }, form: { height: deg( 'Height', 45, 120, 90 ) }, rig: pair,
		setup( e, f ) { e.S = { ...f }; }, ready: clearThighs, pose( e, p ) { const f = e.plant( { stance: 0.9, toes: 8 } ); return { hips: V( 0, e.tall( f[ 0 ] ), 0.01 ), q: eul( 0, 0, 0 ), foot: f, hand: () => SIDES.map( ( s, i ) => { const u = e.arm( i, lerp( e.S.a0 ?? 9, e.S.height, p ), 35 ); return { u, w: V( - sg( i ) * 0.45, 0.2, 1 ), elbow: 7, palm: V( - sg( i ), 0, 0.7 ).lerp( V( - sg( i ) * 0.8, 0, 0.57 ), p ) }; } ), after: both }; },
	},
	dbpress: {
		label: 'Dumbbell shoulder press', group: 'Push', kit: 'Dumbbells, upright bench', loads: [ 5, 7.5, 10, 15, 20, 25 ], unit: 'kg each', start: { male: 17.5, female: 10 }, view: { az: 0.5, el: 0.05, dist: 4.4, at: [ 0, 1, 0 ] }, barR: 0.016,
		phases: { press: 'Press up, not together', hold: 'Tall, soft elbows', lower: 'Lower to ear height', pause: 'Forearms upright' }, muscles: { delts: 1, triceps: 0.75, traps: 0.6, serratus: 0.5 }, form: {},
		async rig( h, load ) { const g = await pair( h, load ), b = await K.adjustable( 75, 0 ); g.add( b ); g.userData.bench = b; return g; },
		setup( e ) { const b = e.m.userData.bench, s = K.hit( b, V( 0, 2, 0.40 ), DOWN, /pad/ ), k = K.hit( b, V( 0, 0.75, 2 ), V( 0, 0, - 1 ), /back-pad/ ), k2 = K.hit( b, V( 0, 0.62, 2 ), V( 0, 0, - 1 ), /back-pad/ ); e.S = { seat: s.p.y, back: k.p, lean: Math.atan2( k2.p.z - k.p.z, k.p.y - k2.p.y ) / rad, up: e.probe( 160, 40 ), T: { hips: V( 0, s.p.y + e.D.under, k.p.z + e.D.back ), q: eul( - Math.atan2( k2.p.z - k.p.z, k.p.y - k2.p.y ) / rad + 3, 0, 0 ) } }; const t = e.S.lean * rad; e.rest( e.S.T, { o: k.p, n: V( 0, Math.sin( t ), Math.cos( t ) ), on: e.solid( /back-pad.*vinyl/ ), spine: [ - 3 ], sink: 0.010, seat: { o: s.p, n: UP, on: e.solid( /seat-pad.*vinyl/ ) }, arms: SIDES.map( ( q, i ) => ( { u: e.arm( i, 90, 20 ), elbow: 90, palm: V( 0, - 1, 0 ) } ) ) } ); },
		pose( e, p ) { const D = e.D, S = e.S, a = - S.lean, hips = S.T.hips, hz = hips.z; return { hips, q: S.T.q, spine: [ - 3 ], neck: [ 10 ], foot: SIDES.map( ( s, i ) => ( { p: V( sg( i ) * 0.21, 0, hz + D.thigh * 0.95 ), out: 14, pole: V( sg( i ) * 0.25, 1, 1 ) } ) ), hand: () => SIDES.map( ( s, i ) => ( { p: V( sg( i ) * ( D.shX + D.upper * 0.90 ), hips.y + Math.cos( a * rad ) * D.trunk + D.fore * 1.0, hips.z + Math.sin( a * rad ) * D.trunk + 0.10 ).lerp( e.on( hips, a, S.up.S ).setX( sg( i ) * D.shX * 1.12 ).add( V( 0, S.up.L * 0.978, 0.05 ) ), p ), a: V( sg( i ), 0, 0.28 ), d: V( 0, 1, lerp( - 0.12, - 0.1, p ) ), pole: V( sg( i ) * 0.7, lerp( - 0.9, - 0.1, p ), 0.4 ) } ) ), after: both }; },
	},
	goblet: {
		label: 'Goblet squat', group: 'Squat', kit: 'Kettlebell', loads: [ 8, 12, 16, 20, 24, 32 ], unit: 'kg', start: { male: 24, female: 12 }, view: { az: 0.75, el: 0.05, dist: 4.4, at: [ 0, 0.85, 0 ] }, startsTop: true, stick: 0.34, barR: 0.0165,
		phases: { lower: 'Sit down between the hips', pause: 'Elbows inside the knees', press: 'Drive the floor away', hold: 'Stand tall' }, muscles: { quads: 1, glutes: 0.85, adductors: 0.6, erectors: 0.45, abs: 0.5, biceps: 0.3 }, form: { stance: width( 'Stance', 1, 1.5, 1.15 ), toes: deg( 'Toes out', 5, 35, 20 ) },
		async rig( h, load ) { const k = await K.kettlebell( load ), g = K.group( k ); g.userData.k = k; return g; },
		setup( e, f ) { e.S.f = e.plant( { stance: f.stance, toes: f.toes } )[ 0 ]; e.S.o = { foot: e.S.f, ratio: 0.72, over: V( 0, e.D.trunk * 0.95, 0.06 ), z: midfoot( e ) }; e.S.low = e.bottom( e.S.o, 0.012 ); e.S.top = e.tall( e.S.f ); e.S.feet = e.plant( { stance: f.stance, toes: f.toes } ); }, ready( e ) { e.track( e.S.feet ); },
		pose( e, p ) { // both hands round the horns: the sides of the handle, one each side, palms facing in, the little fingers just above the bell; the top tips a little towards the chest

			const S = e.S, D = e.D, r = e.squat( { ...S.o, y: lerp( S.low, S.top, p ) } ), q = eul( r.lean, 0, 0 ), kq = q.clone().multiply( eul( - HORN.tip, 0, 0 ) ), c = V( 0, D.trunk * 0.88, D.chest + HORN.out ).applyQuaternion( q ).add( r.hip ), on = ( x, y ) => V( x, y, 0 ).applyQuaternion( kq ).add( c );
			return { hips: r.hip, q, neck: [ - r.lean * 0.5 ], foot: S.feet, hand: () => SIDES.map( ( s, i ) => ( { p: on( sg( i ) * HORN.x, 0 ), a: V( 0, - 1, 0 ).applyQuaternion( kq ), pole: V( sg( i ) * 0.45, - 1, 0.05 ).applyQuaternion( q ) } ) ), after() { const k = e.m.userData.k; k.position.copy( on( 0, HORN.down ) ); k.quaternion.copy( kq ); k.updateMatrixWorld( true ); } };

		},
	},
	airsquat: {
		label: 'Bodyweight squat', group: 'Squat', kit: 'No equipment', loads: [], view: { az: 0.75, el: 0.05, dist: 4.4, at: [ 0, 0.85, 0 ] }, startsTop: true, grip: false,
		phases: { lower: 'Hips back and down', pause: 'Heels down', press: 'Stand up', hold: 'Tall' }, muscles: { quads: 0.9, glutes: 0.75, adductors: 0.5, erectors: 0.35, calves: 0.3 }, form: { depth: deg( 'Knee bend', 40, 120, 105 ), stance: width( 'Stance', 0.9, 1.5, 1.1 ) }, rig: async () => K.group( K.mat( { l: 0.01, w: 0.01, h: 0.001 } ) ),
		setup( e, f ) { e.S.feet = e.plant( { stance: f.stance, toes: 15 } ); e.S.o = { foot: e.S.feet[ 0 ], ratio: 1, over: V( 0, e.D.trunk * 0.72, 0.05 ), z: midfoot( e ) }; const D = e.D, L = Math.sqrt( D.thigh ** 2 + D.shank ** 2 + 2 * D.thigh * D.shank * Math.cos( f.depth * rad ) ); let lo = 0.2, hi = e.tall( e.S.feet[ 0 ] ); e.S.top = hi; for ( let n = 0; n < 20; n ++ ) { const y = ( lo + hi ) / 2, r = e.squat( { ...e.S.o, y } ), d = V( D.hipX, y, r.hip.z ).distanceTo( V( e.S.feet[ 0 ].p.x, D.ankle, 0 ) ); if ( d < L ) lo = y; else hi = y; } e.S.low = hi; }, ready( e ) { e.track( e.S.feet ); },
		pose( e, p ) { const S = e.S, r = e.squat( { ...S.o, y: lerp( S.low, S.top, p ) } ); return { hips: r.hip, q: eul( r.lean, 0, 0 ), neck: [ - r.lean * 0.45 ], foot: S.feet, hand: () => SIDES.map( ( s, i ) => ( { world: true, u: V( sg( i ) * 0.12, - Math.cos( lerp( 86, 8, p ) * rad ), Math.sin( lerp( 86, 8, p ) * rad ) ), w: V( - sg( i ) * 0.3, 1, 0.2 ), elbow: 10, palm: V( - sg( i ), - 0.3, 0 ), rest: true } ) ) }; },
	},
	splitsquat: {
		label: 'Split squat', group: 'Squat', kit: 'Dumbbells', loads: [ 5, 10, 15, 20, 25 ], unit: 'kg each', start: { male: 15, female: 7.5 }, view: { az: 1.1, el: 0.04, dist: 4.4, at: [ 0, 0.85, 0 ] }, startsTop: true, barR: 0.016,
		phases: { lower: 'Straight down', pause: 'Back knee just off the floor', press: 'Drive through the front foot', hold: 'Tall' }, muscles: { quads: 0.95, glutes: 0.9, hams: 0.4, adductors: 0.5, calves: 0.3 }, form: { step: { label: 'Step length', min: 0.6, max: 0.88, step: 0.02, unit: '× leg', male: 0.86, female: 0.86 } }, rig: pair, setup( e, f ) { e.S.l = f.step * e.D.leg; }, ready( e ) { clearHips( e, 0.20, [ 0, 0.5, 1 ] ); },
		pose( e, p ) { const D = e.D, l = e.S.l, front = { p: V( 0.11, 0, l * 0.5 ), out: 4 }, pitch = lerp( 74, 46, p ), back = { p: V( - 0.11, 0, - l * 0.5 ), out: 2, pitch }, hy = ( z, y ) => D.ankle + y + Math.sqrt( ( D.leg * 0.985 ) ** 2 - z * z ), top = Math.min( hy( l * 0.5 + 0.02, 0 ), hy( l * 0.5 - 0.09, 0.09 ) ) - 0.01, low = D.thigh * 0.97 + D.kneeFront * 0.7, y = lerp( low, top, p ); return { hips: V( 0, y, lerp( 0.0, - 0.02, p ) ), q: eul( lerp( 9, 3, p ), 0, 0 ), neck: [ - 4 ], foot: [ front, { ...back, pole: V( - 0.05, - 0.6, 1 ) } ], hand: () => SIDES.map( ( s, i ) => hang( i, { world: true, u: V( sg( i ) * ( e.S.w ?? 0.20 ), - 1, 0.02 ) } ) ), after: both }; },
	},
	stepup: {
		label: 'Step-up', group: 'Hip & knee rehab', kit: 'Step', loads: [], view: { az: 1.1, el: 0.05, dist: 4.4, at: [ 0, 0.95, 0.1 ] }, grip: false, phases: { press: 'Whole foot on, stand up', hold: 'Tall on one leg', lower: 'Lower slowly', pause: 'Toes touch lightly' }, muscles: { quads: 0.9, glutes: 0.9, calves: 0.4, hams: 0.4 }, form: { height: { label: 'Step height', min: 10, max: 26, step: 2, unit: 'cm', male: 20, female: 20 } },
		rig: async () => { const g = K.group( K.box( { h: 0.2, l: 0.46 } ) ); return g; }, setup( e, f ) { const h = e.S.h = f.height / 100, b = e.m.children[ 0 ]; b.scale.y = h / 0.2; b.position.set( 0, h / 2, 0.30 ); },
		pose( e, p, { swing = 0 } = {} ) { const D = e.D, h = e.S.h, top = h + D.ankle + D.leg * 0.996, z0 = - 0.20, z = lerp( z0 + 0.13, 0.245, smooth( p, 0, 0.62 ) ), front = { p: V( 0.09, h, 0.22 ), out: 5 }, off = smooth( p, 0.08, 1 ), pitch = lerp( 26, 4, off ) + 20 * Math.sin( Math.PI * off ), back = { free: p > 0 && p < 1, p: V( - 0.10, lerp( 0, h, smooth( p, 0.05, 0.55 ) ) + 0.09 * Math.sin( Math.PI * off ), lerp( z0, 0.2, smooth( p, 0.35, 1 ) ) ), out: 5, pitch }, reach = Math.sqrt( ( D.leg * 0.992 ) ** 2 - ( z - ( z0 + 0.02 ) ) ** 2 ) + D.ankle + 0.054, y = lerp( Math.min( reach, top - 0.001 ), top, smooth( p, 0, 1 ) ); return { hips: V( lerp( 0.0, 0.055, smooth( p, 0, 0.5 ) ), y, z ), q: eul( lerp( 16, 1, p ), 0, 0 ), neck: [ - lerp( 8, 0, p ) ], foot: [ front, back ], hand: () => stride( 0, - 0.8 * swing, 1 ) }; },
	},
	heelraise: {
		label: 'Heel raise', group: 'Ankle rehab', kit: 'No equipment', loads: [], view: { az: 1.25, el: 0.02, dist: 3.8, at: [ 0, 0.9, 0 ] }, grip: false, phases: { press: 'Rise onto the balls of the feet', hold: 'As high as you can', lower: 'Lower slowly', pause: 'Heels touch' }, muscles: { calves: 1, soleus: 0.8 }, form: { height: deg( 'Height', 15, 45, 38 ) }, rig: async () => K.group( K.mat( { l: 0.01, w: 0.01, h: 0.001 } ) ),
		setup( e, f ) { e.S.a = f.height; }, pose( e, p ) { const flat = e.plant( { stance: 0.6, toes: 5 } ), f = flat.map( ( x ) => ( { ...x, pitch: e.S.a * p } ) ), A = e.ankleAt( flat[ 0 ], 0 )[ 0 ], B = e.ankleAt( f[ 0 ], 0 )[ 0 ]; return { hips: V( 0, e.tall( flat[ 0 ], 0.9975 ) + B.y - A.y, ( B.z - A.z ) * 0.98 + 0.01 ), q: eul( 0, 0, 0 ), foot: f }; },
	},
	sitstand: {
		label: 'Sit to stand', group: 'Hip & knee rehab', kit: 'Bench or firm chair', loads: [], view: { az: 1.0, el: 0.05, dist: 4.2, at: [ 0, 0.8, 0 ] }, grip: false, phases: { press: 'Nose over toes, then stand', hold: 'Tall', lower: 'Reach back, sit slowly', pause: 'Sit tall' }, muscles: { quads: 0.95, glutes: 0.85, erectors: 0.4, hams: 0.35, calves: 0.3 }, form: { height: { label: 'Seat height', min: 40, max: 60, step: 1, unit: 'cm', male: 45, female: 45 } },
		rig: async () => K.group( K.box( { h: 0.45, l: 0.46, w: 0.6 } ) ), setup( e, f ) { const b = e.m.children[ 0 ]; e.S.h = f.height / 100; b.scale.y = e.S.h / 0.45; e.S.sit = e.D.under; }, ready( e ) { e.S.sit = e.press( ( x ) => { e.S.sit = x; }, 0.03, 0.16, 'seat', { o: V( 0, e.S.h, 0 ), sink: 0.014 } ); for ( e.S.back = 0; e.S.back < 0.10; e.S.back += 0.01 ) { e.solve( { p: 0 } ); const b = e.solid( /^box/ ); if ( e.gap( 'shin foot', b ) > - 0.002 && e.gap( 'thigh', b ) > - 0.022 ) break; } if ( e.S.back ) e.S.sit = e.root( ( x ) => { e.S.sit = x; e.solve( { p: 0 } ); return e.gap( 'seat', e.solid( /^box/ ) ) + 0.010; }, e.S.sit - 0.04, e.S.sit + 0.004 ); for ( let n = 0; n < 3; n ++ ) { e.S.arm = 14; e.solve( { p: 0 } ); const P = e.h.pose; e.S.in = clamp( ( e.S.in ?? 0.12 ) + ( P.at( 'wrist.L' ).x - P.at( 'lowerleg01.L' ).x ) / e.D.fore, 0, 0.6 ); } e.S.arm = e.root( ( x ) => { e.S.arm = x; e.solve( { p: 0 } ); return e.over( [ 'palmL', 'f2L', 'f3L', 'f4L' ], [ 'thighL', 'seatL', 'shinL' ] ) + 0.003; }, 2, 40 ); }, // on a high seat the shins stand more upright: sit nearer the front edge
		pose( e, p ) { // the trunk leans first while the hips stay on the seat, then hips and knees straighten together

			const D = e.D, S = e.S, f = e.plant( { stance: 0.85, toes: 8 } ), y0 = S.h + S.sit, top = e.tall( f[ 0 ] ), z0 = - ( Math.sqrt( Math.max( 0.02, D.leg ** 2 * 0.52 - ( y0 - D.ankle ) ** 2 ) ) ), rise = smooth( p, 0.24, 1 ), y = lerp( y0, top, rise ), lean = p < 0.38 ? lerp( 0, 38, smooth( p, 0, 0.38 ) ) : lerp( 38, 0, smooth( p, 0.38, 1 ) ), zs = e.squat( { y: Math.max( y, D.ankle + 0.3 ), ratio: 0, add: lean, over: V( 0, D.trunk * 0.62, 0 ), z: midfoot( e ) * 0.9, foot: f[ 0 ] } ).hip.z, hz = lerp( z0, zs, smooth( p, 0.26, 0.62 ) ), b = e.m.children[ 0 ]; b.position.set( 0, S.h / 2, z0 - 0.09 - ( S.back ?? 0 ) );
			return { hips: V( 0, y, hz ), q: eul( lean * 0.85, 0, 0 ), spine: [ lean * 0.15 ], neck: [ - lean * 0.4 ], foot: f, hand: () => SIDES.map( ( s, i ) => ( { world: true, u: V( sg( i ) * 0.16, - Math.cos( lerp( S.arm ?? 24, 62, smooth( p, 0, 0.35 ) ) * ( 1 - rise * 0.88 ) * rad ), Math.sin( lerp( S.arm ?? 24, 62, smooth( p, 0, 0.35 ) ) * ( 1 - rise * 0.88 ) * rad ) ), w: V( - sg( i ) * lerp( S.in ?? 0.12, 0.3, smooth( p, 0, 0.35 ) ), 0.6, 1 ), elbow: lerp( 58, 14, smooth( p, 0, 0.35 ) ), palm: V( - sg( i ) * lerp( 0.15, 0.7, smooth( p, 0, 0.35 ) ), - 0.7, 0 ), rest: true, fl: lerp( 0.6, 0, smooth( p, 0, 0.35 ) ) } ) ) };

		},
	},
	singleleg: {
		label: 'Single-leg stance', group: 'Ankle rehab', kit: 'Beside a support', loads: [], view: { az: 0.4, el: 0.03, dist: 4.2, at: [ 0, 0.95, 0 ] }, grip: false, still: 'balance', phases: { press: 'Lift one foot', hold: 'Hold steady', lower: 'Lower', pause: 'Both feet down' }, muscles: { gluteMed: 0.9, calves: 0.6, quads: 0.4, abs: 0.4 }, form: {}, rig: async () => K.group( K.box( { h: 0.9, l: 0.3, w: 0.36, x: 0.80, z: 0.06 } ) ),
		pose( e, p ) { const D = e.D, l = smooth( p, 0, 0.35 ), up = smooth( p, 0.25, 1 ); return { hips: V( lerp( 0, D.hipX * 0.82, l ), D.ankle + D.leg * 0.9965, 0.01 ), q: eul( 0, 0, 0 ), foot: [ { p: V( D.hipX * 1.1, 0, 0 ), out: 6 }, { p: V( - D.hipX * 1.1, 0.20 * up, - 0.16 * up ), out: 6, pitch: 24 * up } ], hand: () => SIDES.map( ( s, i ) => ( { u: V( sg( i ) * lerp( 0.15, 0.32, p ), - 1, 0.05 ), w: V( - sg( i ) * 0.2, 0, 1 ), elbow: 14, palm: V( - sg( i ), 0, - 0.2 ), rest: true } ) ) }; },
	},
};
void over; void UP;
export { midfoot, barRig, pair, setBar, both, width, deg, hang, hung, reachDown, mixed, thighFront, clearHips, clearThighs };
