// Loaded and unloaded lunges, a side-to-side squat, the concentration curl and a plank on two limbs. Technique follows the US Marine Corps films, the ISSA page and the Human Kinetics excerpt named in src/coach/pages.js.
import { V, eul, lerp, clamp, smooth, rad, SIDES } from './move.js';
import * as K from './kit.js';
import { barRig, pair, setBar, both, deg } from './standing.js';
import { matRig } from './floor.js';
import { lunge, kneeLow, soft, pushSet, pushup, longArms, BODYWEIGHT } from './bodyweight.js';
import { spot, lay, layOn } from './flexibility.js';

const sg = ( i ) => i ? - 1 : 1, X = V( 1, 0, 0 ), UP = V( 0, 1, 0 ), MAT = 0.018, none = [];
const bare = async () => K.group( K.mat( { l: 0.01, w: 0.01, h: 0.001 } ) );
const over = ( e, dx, dz, y = 0, k = 0.992 ) => y + e.D.ankle + Math.sqrt( Math.max( 0.01, ( e.D.leg * k ) ** 2 - dx * dx - dz * dz ) );
const step = BODYWEIGHT.reverselunge.form.step;

export const EXTRAS = {
	barlunge: {
		label: 'Barbell reverse lunge', group: 'Legs', kit: '20 kg bar, plates', loads: [ 20, 30, 40, 50, 60, 80 ], unit: 'kg', start: { male: 40, female: 20 }, view: { az: 1.1, el: 0.05, dist: 4.8, at: [ 0, 0.95, - 0.2 ] }, startsTop: true, stick: 0.3,
		phases: { lower: 'Step back, hips straight down', pause: 'Back knee just off the floor', press: 'Drive up in one motion', hold: 'Tall, feet hip width' }, muscles: { quads: 1, glutes: 1, hams: 0.6, adductors: 0.5, erectors: 0.5, gluteMed: 0.45, calves: 0.4, abs: 0.4 }, form: { step }, rig: barRig,
		setup( e, f ) { const S = e.S, D = e.D; S.l = f.step * D.leg; S.b = V( 0, D.trunk + 0.045, - 0.21 ); S.gx = D.shX * 1.55; },
		ready( e ) { const S = e.S; for ( S.b.z = - 0.21; S.b.z < - 0.05; S.b.z += 0.004 ) { e.solve( { p: 1 } ); if ( e.round( 'back upper neck', e.barAt, X, e.barR ) < 0.002 ) break; } kneeLow( e ); },
		pose( e, p ) { const S = e.S, T = lunge( e, p, { lean: 7 } ), up = UP.clone().applyQuaternion( T.q ), back = V( 0, 0, - 1 ).applyQuaternion( T.q ), b = S.b.clone().applyQuaternion( T.q ).add( T.hips ); setBar( e, b.y, b.z ); e.m.userData.bar.position.x = T.hips.x; e.m.userData.bar.updateMatrixWorld( true ); return { ...T, breath: 0.4, hand: () => SIDES.map( ( s, i ) => ( { p: V( T.hips.x + sg( i ) * S.gx, b.y, b.z ), a: V( sg( i ), 0, 0 ), d: up.clone().addScaledVector( back, 0.3 ), pole: up.clone().multiplyScalar( - 1 ).addScaledVector( X, sg( i ) * 0.9 ), scap: [ 2, - 14 ], reach: 0.999 } ) ) }; },
	},
	crosslunge: {
		label: 'Crossover lunge', group: 'Functional', kit: 'No equipment', loads: none, view: { az: 0.55, el: 0.06, dist: 4.4, at: [ - 0.1, 0.85, 0.15 ] }, startsTop: true, grip: false, stick: 0.3,
		phases: { lower: 'Cross over, then sit straight down', pause: 'Back knee behind the front heel', press: 'Push up off the front foot', hold: 'Tall, feet under the shoulders' }, muscles: { quads: 0.95, glutes: 1, gluteMed: 0.8, adductors: 0.5, hams: 0.45, calves: 0.35, abs: 0.3 }, form: { cross: { label: 'How far across', min: 8, max: 18, step: 1, unit: 'cm', male: 14, female: 12 } }, rig: bare,
		setup( e, f ) { const S = e.S, D = e.D; S.w = D.shX * 0.8; S.fx = - S.w - f.cross / 100; S.fz = D.leg * 0.66; S.kn = 0.04; S.in = 0; S.r = [ 0.05, 0.05 ]; },
		ready( e ) { const S = e.S; kneeLow( e ); S.in = e.root( ( x ) => { S.in = x; e.solve( { p: 0 } ); return e.angles().L.kneeLine; }, - 1.6, 0.6 ); kneeLow( e ); for ( const i of [ 0, 1 ] ) S.r[ i ] = e.root( ( x ) => { S.r[ i ] = x; const s = SIDES[ i ]; return Math.min( ...[ 0, 0.25, 1 ].map( ( p ) => { e.solve( { p } ); return e.clear( [ `palm${ s }`, `f3${ s }`, `f4${ s }` ], [ `seat${ s }`, 'seat', `thigh${ s }`, 'back' ], S.n[ i ] ); } ) ) + 0.003; }, - 0.05, 0.12 ); },
		pose( e, p ) { // the left foot swings in front of the right one and lands across it; the right foot stays and rolls onto its ball

			const D = e.D, S = e.S, t = 1 - p, go = smooth( t, 0, 0.55 ), air = Math.sin( Math.PI * go ), low = smooth( t, 0.25, 1 ), front = { p: V( lerp( S.w, S.fx, smooth( go, 0.25, 1 ) ), 0.07 * air, S.fz * smooth( go, 0, 0.85 ) ), out: lerp( 6, 0, go ), pitch: 12 * Math.sin( Math.PI * smooth( go, 0, 0.5 ) ) - 7 * Math.sin( Math.PI * smooth( go, 0.55, 1 ) ), free: go > 0.001 && go < 0.999 };
			front.pole = V( lerp( 0.12, S.in, low ), 0.5, 1.2 ); const back = { p: V( - S.w, 0, 0 ), out: lerp( 6, 0, go ), pitch: lerp( 34 * smooth( go, 0.2, 1 ), 76, smooth( t, 0.45, 0.95 ) ), pole: V( - 0.12, - 0.6 * low, 1 ) }, B = e.ankleAt( back, 1 )[ 0 ], x = lerp( - S.w * 0.55 * air * ( 1 - low ), S.fx + D.hipX * 0.75, smooth( t, 0.1, 0.9 ) ), hz = S.fz * 0.42 * smooth( t, 0.08, 0.95 );
			const y = soft( soft( lerp( over( e, S.w - D.hipX, 0, 0, 0.997 ) + 0.02, D.thigh * 0.82 + S.kn, low ), over( e, x + D.hipX - front.p.x, S.fz * smooth( go, 0, 0.85 ) - hz, front.p.y, 0.994 ) ), B.y - D.ankle + over( e, x - D.hipX - B.x, hz - B.z, 0, 0.994 ) ), hips = V( x, y, hz ), q = eul( 3 + 5 * low, - 4 * low, 0 );
			return { hips, q, spine: [ 0, 0, 4 * low ], neck: [ - 3 ], foot: [ front, back ], hand: () => SIDES.map( ( s, i ) => { const n = V( sg( i ) * 0.95, 0.1, 0.28 ).normalize().applyQuaternion( q ); ( S.n ??= [] )[ i ] = n; return { p: V( sg( i ) * D.hipSide * 0.72, 0.115 * D.H, 0.035 ).applyQuaternion( q ).add( hips ).addScaledVector( n, S.r[ i ] ), flat: n, ball: true, fl: 0.25, d: V( - sg( i ) * 0.27, - 0.4, 0.92 ).applyQuaternion( q ), pole: V( sg( i ), 0, - 0.55 ).applyQuaternion( q ), scap: [ 2, - 4 ], reach: 0.999 }; } ) };

		},
	},
	dblateral: {
		label: 'Dumbbell lateral squat', group: 'Legs', kit: 'Dumbbells', loads: [ 5, 7.5, 10, 12.5, 15, 20 ], unit: 'kg each', start: { male: 12.5, female: 7.5 }, view: { az: 0.3, el: 0.05, dist: 4.8, at: [ 0, 0.85, 0 ] }, startsTop: true, stick: 0.3, barR: 0.016,
		phases: { lower: 'Shift over one leg, sit down', pause: 'Other leg straight, both feet flat', press: 'Push back to the middle', hold: 'Wide stance, chest up' }, muscles: { quads: 1, glutes: 0.95, adductors: 0.9, gluteMed: 0.5, hams: 0.45, erectors: 0.45, delts: 0.35, abs: 0.35 }, form: { depth: deg( 'Knee bend', 60, 105, 94 ) }, rig: pair,
		setup( e, f ) { const D = e.D, S = e.S, L = Math.sqrt( D.thigh ** 2 + D.shank ** 2 + 2 * D.thigh * D.shank * Math.cos( f.depth * rad ) ); S.R = D.leg * 0.9985; S.hz = - 0.225 * D.H; S.y = Math.sqrt( L * L - S.hz ** 2 - 0.0004 ); const dx = Math.sqrt( S.R ** 2 - S.hz ** 2 - S.y ** 2 ); S.a = ( dx + 2 * D.hipX + 0.02 ) / 2; S.x = S.a - 0.02 - D.hipX; S.in = 0; S.up = 0.03; S.fw = 0.055; },
		ready( e ) { const S = e.S; for ( let n = 0; n < 2; n ++ ) S.in = e.root( ( x ) => { S.in = x; e.solve( { p: 0 } ); return e.angles().L.kneeLine; }, - 0.6, 0.8 ); for ( S.up = - 0.02; S.up < 0.14; S.up += 0.006 ) { e.solve( { p: 1 } ); if ( e.gap( 'back upper chest neck head', e.solid( /-kg-|shaft/ ) ) > - 0.004 && e.reading( () => e.angles().L.elbow / 1000 ) < 0.147 ) break; } },
		pose( e, p ) { const D = e.D, S = e.S, t = smooth( 1 - p, 0, 1 ), x = S.x * t, z = lerp( 0.01, S.hz, t ), y = D.ankle + Math.sqrt( S.R ** 2 - ( S.a + x - D.hipX ) ** 2 - z * z ), a = lerp( 2, 30, t ), q = eul( a, 0, 0 ), feet = SIDES.map( ( s, i ) => ( { p: V( sg( i ) * S.a, 0, 0 ), out: 6 } ) ), hips = V( x, y, z ); feet[ 0 ].pole = e.kneeOut( feet[ 0 ], 0 ); feet[ 0 ].pole.x += S.in * t; return { hips, q, spine: [ - 3 ], neck: [ - a * 0.5 ], foot: feet, breath: 0.4, hand: () => SIDES.map( ( s, i ) => ( { p: V( sg( i ) * ( D.shX + 0.02 ), D.trunk + 0.075 + S.up, 0.075 + S.fw ).applyQuaternion( q ).add( hips ), a: V( - sg( i ) * 0.12, 0.1, 1 ).applyQuaternion( q ), d: V( 0, 1, - 0.85 ).applyQuaternion( q ), pole: V( sg( i ) * 0.35, - 0.3, 1 ).applyQuaternion( q ), scap: [ 2, 8 ] } ) ), after: both }; },
	},
	conccurl: {
		label: 'Concentration curl', group: 'Arms', kit: 'Bench, one dumbbell', loads: [ 2.5, 5, 7.5, 10, 12.5, 15 ], unit: 'kg', start: { male: 10, female: 5 }, view: { az: 0.55, el: 0.08, dist: 3.8, at: [ 0, 0.7, 0.15 ] }, barR: 0.016, phases: { press: 'Curl to the shoulder, arm still', hold: 'Squeeze', lower: 'Lower all the way, slowly', pause: 'Arm long, elbow on the thigh' }, muscles: { biceps: 1, forearms: 0.6 }, form: {},
		async rig( h, load ) { const d = await K.dumbbell( load ), b = K.lowBench( { h: 0.44, l: 1.05, w: 0.32 } ), g = K.group( b, d ); b.rotation.y = Math.PI / 2; g.userData = { d: [ d ], bench: b }; return g; },
		setup( e ) { const S = e.S, D = e.D, b = e.m.userData.bench; b.scale.y = clamp( ( D.ankle + D.shank - 0.06 ) / 0.44, 0.8, 1.3 ); S.top = 0.44 * b.scale.y; S.sit = 0.09; S.c = [ 3, - 0.3, 0.1, 0.32, 30 ]; S.fx = D.hipX * S.c[ 0 ]; S.lean = 38; S.r = [ 0.09, 0.05 ]; S.at = 0.80; },
		ready( e ) { const S = e.S; for ( let n = 0; n < 3; n ++ ) { S.sit = e.press( ( x ) => { S.sit = x; }, 0.03, 0.18, 'seat', { o: V( 0, S.top, 0 ), sink: 0.014 } ); S.lean = e.root( ( x ) => { S.lean = x; e.solve( { p: 0 } ); return e.reading( () => e.h.pose.at( 'upperarm01.L' ).distanceTo( S.E ) - e.D.upper ); }, 20, 60 ); S.r[ 0 ] = e.root( ( x ) => { S.r[ 0 ] = x; e.solve( { p: 0 } ); return e.clear( [ 'upperL', 'foreL' ], [ 'thighL' ], S.m ) + 0.004; }, 0.04, 0.2 ); } layOn( e, 1, [ 'thighR' ], 0 ); },
		pose( e, p ) { // the upper arm is laid against the inside of the thigh and stays there: only the elbow bends

			const S = e.S, D = e.D, hips = V( 0, S.top + S.sit, 0 ), z = Math.sqrt( Math.max( 0.01, D.thigh ** 2 - ( S.fx - D.hipX ) ** 2 - ( hips.y - D.ankle - D.shank * 0.998 ) ** 2 ) );
			return { hips, q: eul( S.lean, 0, 0 ), spine: [ 6, 0, - 6 ], neck: [ 0, 14, 0 ], foot: SIDES.map( ( s, i ) => ( { p: V( sg( i ) * S.fx, 0, z ), out: S.c[ 4 ], pole: V( sg( i ) * S.c[ 3 ], 0.7, 1.2 ) } ) ), hand: () => { const P = e.h.pose, c = spot( e, 0, 'thigh', S.at ), m = c.side.clone().negate(); m.addScaledVector( c.dir, - m.dot( c.dir ) ).normalize(); S.m = m; S.E = c.c.clone().addScaledVector( m, S.r[ 0 ] ).addScaledVector( c.front, 0.01 ); const u = S.E.clone().sub( P.at( 'upperarm01.L' ) ).normalize(), w = V( S.c[ 1 ], S.c[ 2 ], 0.9 ); w.addScaledVector( u, - w.dot( u ) ).normalize(); const k = lerp( 8, 116, p ) * rad, r = spot( e, 1, 'thigh', 0.72, 0.15 );
				return [ { world: true, u, w, elbow: k / rad, palm: u.clone().multiplyScalar( - Math.sin( k ) ).addScaledVector( w, Math.cos( k ) ), scap: [ - 2, 6 ] }, { ...lay( e, 1, r, { d: r.dir.clone().addScaledVector( r.side, - 1.7 ), pole: V( - 1, 0.6, - 0.3 ), scap: [ 2, 4 ] } ) } ]; }, after: () => { e.carry( e.m.userData.d[ 0 ], 0 ); e.gripping[ 1 ] = false; } };

		},
	},
	plankreach: {
		label: 'Plank with arm and leg lift', group: 'Core', kit: 'Mat', loads: none, view: { az: 1.05, el: 0.12 }, grip: false, still: 'reach', time: { up: 1.4, hold: 3, down: 1.6, pause: 1 }, phases: { press: 'Lift one arm and the other leg', hold: 'Hips level, spine long', lower: 'Set them down quietly', pause: 'High plank, then switch' }, muscles: { abs: 1, obliques: 0.9, serratus: 0.8, glutes: 0.7, erectors: 0.55, rearDelts: 0.45, triceps: 0.45, quads: 0.4 }, form: { lift: deg( 'Leg lift', 5, 14, 10 ) }, rig: matRig,
		setup( e, f ) { pushSet( e, 1.0 ); e.S.lift = f.lift; e.S.far = 0.985; }, ready( e ) { const S = e.S; S.first = 1; longArms( e ); S.first = 0; S.far = e.root( ( x ) => { S.far = x; e.solve( { p: 1 } ); return 0.012 - e.reading( () => e.angles().L.elbow / 1000 ); }, 0.9, 1.4 ); },
		pose( e, p ) { const D = e.D, S = e.S, T = pushup( e, 1 ), t = S.first ? 0 : smooth( p, 0, 1 ), base = T.hand(), H = T.hips.clone().add( V( - 0.012 * t, 0, 0 ) ), feet = T.foot.map( ( f, i ) => ( { ...f, p: V( sg( i ) * D.hipX, f.p.y, f.p.z ) } ) );
			const up = UP.clone().applyQuaternion( T.q ), a = Math.atan2( up.z, up.y ) / rad, f1 = feet[ 1 ], [ A ] = e.ankleAt( f1, 1 ), end = V( - D.hipX, 0, 0 ).addScaledVector( e.thighDir( 1, - S.lift, 0 ), D.leg * 0.999 ).applyQuaternion( T.q ).add( H );
			if ( t > 0.0005 ) feet[ 1 ] = { at: A.lerp( end, t ), q: e.footQ( 'R', 0 ).clone().multiply( eul( lerp( f1.pitch, a + S.lift + 14, t ), 0, 0 ) ), toes: f1.pitch * ( 1 - t ), lay: 1 - smooth( t, 0, 0.15 ), pole: V( 0, - 1, 0.6 ), free: true }; // the lifted leg starts where the foot stood
			return { hips: H, q: T.q, neck: T.neck, foot: feet, hand: () => { const O2 = e.h.pose.at( 'upperarm01.L' ), g = base[ 0 ], r0 = Math.hypot( O2.y - g.p.y - D.palm, O2.z - g.p.z ), f = lerp( Math.atan2( g.p.z - O2.z, O2.y - g.p.y - D.palm ) / rad, 180 - a - 4, t ), r = lerp( r0, D.arm * S.far, t ) * ( 1 - 0.14 * Math.sin( Math.PI * smooth( p, 0, 0.8 ) ) ); return [ { ...g, p: V( lerp( g.p.x, D.shX * 0.9, t ), O2.y - Math.cos( f * rad ) * r - D.palm, O2.z + Math.sin( f * rad ) * r + D.hand * 0.35 * t ), d: V( 0, 0.12 * t, 1 ), pole: V( 0.4, 0.35 * ( 1 - t ) - 0.3 * t, lerp( - 0.8, 0.2, t ) ), scap: [ 0, lerp( 10, 0, t ) ] }, base[ 1 ] ]; } }; },
	},
};
