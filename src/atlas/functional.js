// Whole-body work that trains movements rather than single muscles: hinges, carries, chops, presses from a kneeling or standing base.
import * as THREE from 'three';
import { V, eul, sag, between, lerp, clamp, smooth, rad, SIDES } from './move.js';
import * as K from './kit.js';
import { midfoot, barRig, pair, setBar, both, width, deg, hang, clearHips } from './standing.js';
import { column, source, rope, level } from './cables.js';
import { soft } from './bodyweight.js';

const sg = ( i ) => i ? - 1 : 1, X = V( 1, 0, 0 ), DOWN = V( 0, - 1, 0 ), FWD = V( 0, 0, 1 ), none = [];
const bell = async ( h, load ) => { const k = await K.kettlebell( load ), g = K.group( k ); g.userData.k = k; return g; };
/** A kettlebell whose handle lies along a and whose ball hangs towards `to` from the handle. */
const place = ( k, p, a, to ) => { const y = to.clone().negate(); y.addScaledVector( a, - y.dot( a ) ).normalize(); k.position.copy( p ); k.quaternion.setFromRotationMatrix( new THREE.Matrix4().makeBasis( a, y, a.clone().cross( y ) ) ); k.updateMatrixWorld( true ); };
const over = ( e, dx, dz, y = 0, k = 0.992 ) => y + e.D.ankle + Math.sqrt( Math.max( 0.01, ( e.D.leg * k ) ** 2 - dx * dx - dz * dz ) );
const free = ( i, o = {} ) => ( { u: V( sg( i ) * 0.2, - 1, 0.04 ), w: V( - sg( i ) * 0.2, 0, 1 ), elbow: 14, palm: V( - sg( i ), 0, - 0.2 ), rest: true, ...o } );

/** A straight arm is straight: move the hand out until the elbow opens to `to` degrees and the hand is still on the handle. */
const long = ( e, p, to, set ) => { let x = 0; for ( let k = 1; k <= 60; k ++ ) { set( k * 0.0005 ); const slack = e.solve( { p } ).slack, a = e.angles(); if ( slack > 0.0006 ) break; x = k * 0.0005; if ( a.L.elbow <= to ) break; } set( x ); };
const along = ( k, p ) => { if ( ! k ) return 0; const x = clamp( p, 0, 1 ) * ( k.length - 1 ), i = Math.min( k.length - 2, Math.floor( x ) ); return lerp( k[ i ], k[ i + 1 ], smooth( x - i, 0, 1 ) ); };

export const FUNCTIONAL = {
	kbswing: {
		label: 'Kettlebell swing', group: 'Functional', kit: 'Kettlebell', loads: [ 8, 12, 16, 20, 24, 32 ], unit: 'kg', start: { male: 24, female: 16 }, view: { az: 1.15, el: 0.05, dist: 4.8, at: [ 0, 0.95, 0.15 ] }, barR: 0.0165, stick: 0.2, tempo: 'swing',
		phases: { press: 'Snap the hips, stand tall', hold: 'Bell floats at chest height', lower: 'Wait, then hinge', pause: 'Bell high between the thighs' }, muscles: { glutes: 1, hams: 0.95, erectors: 0.8, lats: 0.45, abs: 0.6, obliques: 0.4, quads: 0.4, forearms: 0.5 }, form: { stance: width( 'Stance', 1.15, 1.6, 1.35 ), lean: deg( 'Hinge', 45, 70, 60 ) }, rig: bell,
		setup( e, f ) { Object.assign( e.S, { stance: f.stance, lean: f.lean, back: 30 } ); e.S.up = e.probe( 70, 90, { scap: [ 0, 6 ] } ); }, ready( e ) { const S = e.S; S.k = [ 0, 0, 0, 0, 0 ]; for ( S.back = 38; S.back > 2; S.back -= 2 ) { let g = 9; for ( const p of [ 0, 0.1, 0.2, 0.3 ] ) { e.solve( { p } ); g = Math.min( g, e.gap( 'thigh seat shin', e.solid( /./ ) ) ); } if ( g > 0.004 ) break; } S.k.forEach( ( _, i ) => long( e, i / 4, 6, ( x ) => { S.k[ i ] = x; } ) ); },
		pose( e, p ) { // the hips finish first; the arms are ropes that follow

			const D = e.D, S = e.S, h = smooth( p, 0, 0.72 ), a = lerp( S.lean, 0, h ), f = e.plant( { stance: S.stance, toes: 14 } ), r = e.lean( { lean: a, knee: lerp( 34, 3, h ), z: lerp( midfoot( e ) + 0.03, 0.02, h ), over: V( 0, D.trunk * 0.9, 0 ), spread: Math.abs( f[ 0 ].p.x ) - D.hipX } ), sh = e.on( r.hip, a, S.up.S.clone().setX( 0 ) ), w = lerp( - S.back, 86, smooth( p, 0.04, 1 ) ) * rad, L = Math.sqrt( ( S.up.L * 0.992 ) ** 2 - ( S.up.S.x - 0.042 ) ** 2 ) + along( S.k, p ), d = V( 0, - Math.cos( w ), Math.sin( w ) ), g = sh.clone().addScaledVector( d, L );
			return { hips: r.hip, q: eul( a, 0, 0 ), neck: [ - a * 0.35 ], foot: f.map( ( x, i ) => ( { ...x, pole: e.kneeOut( x, i ) } ) ), breath: 0.4, hand: () => SIDES.map( ( s, i ) => ( { p: V( sg( i ) * 0.042, g.y, g.z ), a: V( sg( i ), 0, 0 ), d, pole: V( sg( i ) * 0.7, - 0.2, - 0.6 ), scap: [ 0, 6 ], reach: 0.999 } ) ), after: () => place( e.m.userData.k, g, X, d ) };

		},
	},
	onelegrdl: {
		label: 'Single-leg deadlift', group: 'Functional', kit: 'Kettlebell', loads: [ 4, 8, 12, 16, 20, 24 ], unit: 'kg', start: { male: 16, female: 8 }, view: { az: 1.1, el: 0.05, dist: 4.6, at: [ 0, 0.9, - 0.1 ] }, barR: 0.0165, startsTop: true,
		phases: { lower: 'Hinge, free leg reaches back', pause: 'One line from heel to head', press: 'Hips drive forward', hold: 'Tall on one leg' }, muscles: { hams: 1, glutes: 0.9, gluteMed: 0.6, erectors: 0.6, calves: 0.4, obliques: 0.4, forearms: 0.4 }, form: { depth: deg( 'Trunk angle', 45, 84, 76 ) }, rig: bell,
		setup( e, f ) { e.S.a = f.depth; e.S.wide = 0.2; }, ready( e ) { const S = e.S; for ( S.wide = 0.10; S.wide < 0.4; S.wide += 0.02 ) { e.solve( { p: 1 } ); const g = e.gap( 'thigh shin seat', e.solid( /./ ) ); e.solve( { p: 0.5 } ); if ( Math.min( g, e.gap( 'thigh shin seat', e.solid( /./ ) ) ) > 0.002 ) break; } },
		pose( e, p ) { const D = e.D, S = e.S, a = lerp( S.a, 0, p ), t = 1 - p, r = e.lean( { lean: a, knee: lerp( 6.5, 19, smooth( t, 0, 0.7 ) ), z: midfoot( e ) * 0.9, over: V( 0, D.trunk * 0.42, 0 ) } ), k = lerp( D.hipX * 0.5, D.hipX * 0.72, t ); return { hips: r.hip.clone().setX( k ), q: eul( a, 0, 0 ), neck: [ - a * 0.12 ], foot: [ { p: V( D.hipX * 1.0, 0, 0 ), out: 5 }, { dir: e.thighDir( 1, lerp( - 3, - 6, smooth( t, 0, 0.5 ) ) + 10 * Math.sin( Math.PI * Math.min( 1, t * 2 ) ) * ( t < 0.5 ? 1 : 0 ), 2 ), knee: lerp( 58, 6, smooth( t, 0.05, 0.85 ) ), ankle: lerp( - 6, 0, t ) } ], hand: () => [ { world: true, ...free( 0, { u: V( 0.24 + 0.4 * t, - 1, 0.04 + 0.02 * t ), w: V( - 0.2, 0, 1 ) } ) }, { world: true, u: V( - lerp( S.wide, 0.02, smooth( t, 0, 0.6 ) ), - 1, lerp( 0.04, 0.0, t ) ), w: FWD, elbow: 3, palm: V( 1, 0, 0 ), scap: [ 0, 2 ] } ], after: () => { const h = e.held[ 1 ]; place( e.m.userData.k, h.p, h.a.clone().setY( 0 ).normalize(), DOWN ); } }; },
	},
	frontsquat: {
		label: 'Front squat', group: 'Functional', kit: '20 kg bar, power rack', loads: [ 20, 40, 60, 80, 100, 120 ], unit: 'kg', start: { male: 80, female: 40 }, view: { az: 0.5, el: 0.05, dist: 4.8, at: [ 0, 0.95, 0 ] }, startsTop: true, stick: 0.33,
		phases: { lower: 'Elbows high, sit straight down', pause: 'Hip crease below the knee', press: 'Lead with the elbows', hold: 'Tall, bar on the shoulders, arms crossed' }, muscles: { quads: 1, glutes: 0.8, adductors: 0.55, erectors: 0.7, abs: 0.6, rhomboids: 0.35 }, form: { stance: width( 'Stance', 0.95, 1.4, 1.1 ), toes: deg( 'Toes out', 5, 30, 18 ) },
		async rig( h, load ) { const r = await K.rack(), g = await barRig( h, load ); g.add( r ); g.userData.r = r; return g; },
		setup( e, f ) { const S = e.S, D = e.D; S.ht = 43; S.f = e.plant( { stance: f.stance, toes: f.toes } ); S.b = V( 0, D.trunk + 0.084 /* on the front of the shoulders, over the raised arms */, D.chest * 0.62 + 0.03 ); S.o = { foot: S.f[ 0 ], ratio: 0.72, over: S.b, z: midfoot( e ) }; S.low = e.bottom( S.o, 0.02 ); S.top = e.tall( S.f[ 0 ] ) - 0.005; e.m.userData.r.position.z = - 0.02; },
		ready( e ) { const S = e.S; e.track( S.f ); S.b.z = e.close( ( z ) => { S.b.z = z; e.solve( { p: 1 } ); }, 0.24, 0.02, () => 0.006 - e.speared( e.barAt, X, e.barR, 0.2, [ 'neck' ] ), 0.002 ); e.solve( { p: 0 } ); if ( e.m.userData.r ) S.safety = K.setSafeties( e.m.userData.r, e.m.userData.bar.position.y - e.barR ); },
		pose( e, p ) { const D = e.D, S = e.S, r = e.squat( { ...S.o, y: lerp( S.low, S.top, p ) } ), q = eul( r.lean, 0, 0 ), b = S.b.clone().applyQuaternion( q ).add( r.hip ); setBar( e, b.y, b.z ); return { hips: r.hip, q, neck: [ - r.lean * 0.6 ], foot: S.f, breath: 0.4, hand: () => SIDES.map( ( s, i ) => ( { p: V( - sg( i ) * D.shX * 0.4, b.y + e.barR * Math.cos( S.ht * rad ), b.z + e.barR * Math.sin( S.ht * rad ) ), flat: sag( S.ht ) /* how far the palm tips forward over the bar */, at: 0.9 /* the fingers lie over the bar, onto the other shoulder */, ball: true, fl: - 0.4, d: V( - sg( i ), 0.75, - 0.9 ), pole: V( sg( i ), i ? 0 : - 0.2, 1 ).applyQuaternion( q ), scap: [ 4, 12 ], reach: 0.999 } ) ) }; },
	},
	rfess: {
		label: 'Rear-foot-elevated split squat', group: 'Functional', kit: 'Dumbbells, padded box', loads: [ 2.5, 5, 7.5, 10, 12.5, 15, 20, 25 ], unit: 'kg each', start: { male: 15, female: 7.5 }, view: { az: 1.1, el: 0.05, dist: 4.6, at: [ 0, 0.85, - 0.2 ] }, startsTop: true, barR: 0.016, stick: 0.3,
		phases: { lower: 'Straight down, trunk tall', pause: 'Back knee just off the floor', press: 'Push through the front heel', hold: 'Tall, front knee soft' }, muscles: { quads: 1, glutes: 0.95, hams: 0.5, adductors: 0.55, gluteMed: 0.45, calves: 0.3, forearms: 0.3 }, form: { step: { label: 'Step length', min: 0.75, max: 1.0, step: 0.02, unit: '× leg', male: 0.9, female: 0.9 } },
		async rig( h, load ) { const g = await pair( h, load ), b = K.box( { h: 0.38, l: 0.34, w: 0.6 } ); g.add( b ); g.userData.b = b; return g; },
		setup( e, f ) { const S = e.S, D = e.D; S.l = f.step * D.leg; S.h = Math.min( 0.33, D.ankle + D.shank - 0.12 ); const b = e.m.userData.b; b.scale.y = S.h / 0.38; b.position.y = S.h / 2; S.ay = [ 0.06, 0.06, 0.06 ]; S.low = D.thigh * 0.97 + D.kneeFront * 0.7; },
		ready( e ) { const S = e.S; for ( let n = 0; n < 2; n ++ ) { for ( const j of [ 0, 1, 2 ] ) S.ay[ j ] = e.root( ( x ) => { S.ay[ j ] = x; e.solve( { p: j / 2 } ); return e.gap( 'foot shin', e.solid( /^box/ ), 'R' ) + 0.003; }, - 0.02, 0.26 ); S.low = e.press( ( x ) => { S.low = x; }, 0.38, 0.62, 'shin thigh', { p: 0, sink: - 0.025, side: 'R' } ); } clearHips( e, 0.20, [ 0, 0.5, 1 ] ); },
		pose( e, p ) { // front shin near upright; the rear foot lies laces down on the box

			const D = e.D, S = e.S, l = S.l, x = 0.10, front = { p: V( x, 0, l * 0.46 ), out: 4 }, A = V( - x, S.h + ( S.ay[ 0 ] * ( 1 - p ) * ( 1 - 2 * p ) + S.ay[ 1 ] * 4 * p * ( 1 - p ) + S.ay[ 2 ] * p * ( 2 * p - 1 ) ), - l * 0.54 ), hz = lerp( l * 0.46 - D.thigh * 0.94, l * 0.46 - 0.27, smooth( p, 0, 1 ) ), top = over( e, x - D.hipX, l * 0.46 - hz, 0, 0.988 ), y = soft( lerp( S.low, top, p ), top, 0.01 ), hips = V( 0, y, hz ), lean = lerp( 11, 6, p ), q = eul( lean, 0, 0 );
			const H = V( - D.hipX, 0, 0 ).applyQuaternion( q ).add( hips ), d = A.clone().sub( H ), L = Math.min( d.length(), D.leg * 0.998 ), c = ( D.thigh ** 2 + L * L - D.shank ** 2 ) / ( 2 * D.thigh * L ), u = V( 0, - 0.5, 1 ); d.normalize(); u.addScaledVector( d, - u.dot( d ) ).normalize(); const th = d.clone().multiplyScalar( c ).addScaledVector( u, Math.sqrt( Math.max( 0, 1 - c * c ) ) ), kn = H.clone().addScaledVector( th, D.thigh ), sh = A.clone().sub( kn ).normalize(), knee = Math.acos( clamp( th.dot( sh ), - 1, 1 ) ) / rad, b = e.m.userData.b; b.position.z = A.z - 0.205; const bend = sh.clone().addScaledVector( th, - sh.dot( th ) ).normalize().applyQuaternion( q.clone().invert() );
			return { hips, q, neck: [ - 4 ], foot: [ front, { dir: th.applyQuaternion( q.clone().invert() ), bend, knee, ankle: - clamp( 90 - Math.asin( clamp( sh.y, - 1, 1 ) ) / rad, 22, 50 ) } ], hand: () => SIDES.map( ( s, i ) => hang( i, { world: true, u: V( sg( i ) * ( S.w ?? 0.20 ), - 1, 0.02 ) } ) ), after: () => both( e ) };

		},
	},
	landminepress: {
		label: 'Half-kneeling landmine press', group: 'Functional', kit: 'Landmine, mat', loads: none, view: { az: - 0.9, el: 0.08 }, barR: 0.025, stick: 0.45, phases: { press: 'Press up and away', hold: 'Reach, ribs down', lower: 'Back to the shoulder', pause: 'Squeeze the back glute' }, muscles: { frontDelts: 1, pecs: 0.7, triceps: 0.75, serratus: 0.75, abs: 0.6, obliques: 0.6, glutes: 0.5 }, form: {},
		async rig() { const m = await K.machine( 'landmine', { yaw: 180, pitch: 30 } ), mat = K.mat( { l: 1.1, w: 0.8 } ), g = K.group( m, mat ); g.userData = { k: m, mat }; return g; },
		setup( e ) { // the hand presses on the arc of a bar hinged to the floor

			const S = e.S, D = e.D, m = e.m.userData.k, bar = m.userData.parts.bar, s = bar.userData.barSpec; m.position.set( - D.shX * 0.9, 0, 0 ); S.kf = D.kneeFront; S.R = m.userData.anchors.landmine.sleeve.end.z + ( s?.length ?? 2.2 ) - 0.075; S.pv = m.userData.anchors.landmine.pivot.y; S.up = e.probe( 120, 78, { scap: [ 0, 8 ] } );

		},
		ready( e ) { const S = e.S, o = V( 0, 0.018, 0 ); for ( let n = 0; n < 2; n ++ ) { S.kf = e.press( ( x ) => { S.kf = x; }, 0.02, 0.12, 'thigh shin', { p: 0.5, o, sink: 0.010, side: 'R' } ); S.tuck = e.press( ( x ) => { S.tuck = x; }, 78, 134, 'foot', { p: 0.5, o, side: 'R' } ); } },
		pose( e, p ) {

			const D = e.D, S = e.S, lean = lerp( 2, 9, p ), hy = 0.018 + S.kf + D.thigh * 0.998, hips = V( 0, hy, 0 ), sh = e.on( hips, lean, S.up.S ), x = - D.shX * 0.95, y0 = sh.y - 0.005, z0 = sh.z + D.chest * 0.45 + 0.15; if ( S.z === undefined ) S.z = z0 + Math.sqrt( S.R ** 2 - ( y0 - S.pv ) ** 2 ); // where the hinge stands so that the bar end starts in front of the shoulder
			const a0 = Math.asin( ( y0 - S.pv ) / S.R ), reachMax = ( a ) => Math.hypot( S.pv + Math.sin( a ) * S.R - sh.y, S.z - Math.cos( a ) * S.R - sh.z ); let lo = a0, hi = 1.3; const want = S.up.L * 0.985; for ( let n = 0; n < 24; n ++ ) { const c = ( lo + hi ) / 2; if ( reachMax( c ) < want ) lo = c; else hi = c; } const a = lerp( a0, lo, p ), g = V( x, S.pv + Math.sin( a ) * S.R, S.z - Math.cos( a ) * S.R ), ax = V( 0, Math.sin( a ), - Math.cos( a ) ); e.m.userData.k.position.set( x, 0, S.z ); e.m.userData.k.userData.setSwivel( { yaw: 180, pitch: a / rad } ); e.m.userData.mat.position.z = - 0.12;
			return { hips, q: eul( lean, 0, 0 ), neck: [ - lean * 0.6 ], foot: [ { p: V( 0.13, 0, D.thigh * 0.96 ), out: 3, pole: V( 0.05, 1, 0.8 ) }, { dir: V( - 0.02, - Math.cos( lean * rad ), Math.sin( lean * rad ) ), knee: S.tuck ?? 92, ankle: 12 } ], hand: () => [ { u: V( 0.32, - 1, 0.05 ), w: V( - 0.5, 0.1, 1 ), elbow: 70, palm: V( - 1, 0, 0 ), rest: true }, { p: g, a: ax.clone().negate(), fit: 0.02, d: V( 0, 1, 0.1 ), pole: V( - lerp( 0.35, 0.5, p ), - 1, lerp( - 0.1, 0, p ) ), scap: [ 0, lerp( - 6, 10, p ) ], reach: 0.999 } ] };

		},
	},
	kbpress: {
		label: 'One-arm kettlebell press', group: 'Functional', kit: 'Kettlebell', loads: [ 4, 8, 12, 16, 20, 24 ], unit: 'kg', start: { male: 16, female: 8 }, view: { az: 0.55, el: 0.03, dist: 5, at: [ 0, 1.15, 0 ] }, barR: 0.0165, stick: 0.45, phases: { press: 'Press and turn the palm forward', hold: 'Bell over the shoulder, elbow straight', lower: 'Back down the same path', pause: 'Bell on the forearm, wrist straight' }, muscles: { delts: 1, triceps: 0.8, traps: 0.65, serratus: 0.6, obliques: 0.6, abs: 0.5, glutes: 0.35 }, form: {}, rig: bell,
		setup( e ) { e.S.f = e.plant( { stance: 0.95, toes: 10 } ); e.S.up = e.probe( 168, 45 ); e.S.rack = 0.03; }, ready( e ) { const S = e.S; for ( S.tip = 76; S.tip > - 10; S.tip -= 3 ) { let g = 9; for ( const p of [ 0, 0.5, 1 ] ) { e.solve( { p } ); g = Math.min( g, e.gap( 'fore upper back', e.solid( /./ ), 'L' ) ); } if ( g > - 0.010 ) break; } long( e, 1, 5, ( x ) => { S.hi = x; } ); },
		pose( e, p ) { // the ball rests against the back of the forearm all the way

			const D = e.D, S = e.S, t = smooth( p, 0, 1 ), hy = e.tall( S.f[ 0 ] ), turn = lerp( 78, 0, smooth( p, 0.08, 0.8 ) ) * rad, sh = V( 0, hy, 0.01 ).add( S.up.S ), g = V( lerp( D.shX * 0.80, D.shX * 1.04, smooth( p, 0, 0.5 ) ) + 0.13 * Math.sin( Math.PI * p ), lerp( sh.y + S.rack, sh.y + S.up.L * 0.9995 + ( S.hi ?? 0 ), p ), lerp( D.chest + 0.075, sh.z + 0.005, smooth( p, 0.1, 0.95 ) ) );
			return { hips: V( 0, hy, 0.01 ), q: eul( 0, 0, 0 ), foot: S.f, neck: [ 0 ], breath: 0.4, hand: () => [ { p: g, a: V( Math.cos( turn ), 0, Math.sin( turn ) ), d: V( 0, 1, 0 ), pole: V( lerp( 0.25, 0.7, smooth( p, 0.05, 0.6 ) ), lerp( - 1, - 0.4, p ), lerp( 0.1, 0.35, p ) ), fit: 0.02, loose: true, scap: [ lerp( - 2, 4, t ), 0 ], reach: 0.999 }, free( 1, { u: V( - 0.3, - 1, 0.03 ) } ) ], after: () => { const h = e.held[ 0 ], P = e.h.pose, f = P.at( 'wrist.L' ).clone().sub( P.at( 'lowerarm01.L' ) ).normalize(), n = e.hand[ 0 ].n.clone().applyQuaternion( P.rot( 'wrist.L' ) ), c = ( S.tip ?? 20 ) * rad; place( e.m.userData.k, h.p, h.a.clone(), n.multiplyScalar( - Math.cos( c ) ).addScaledVector( f, - Math.sin( c ) ) ); } };

		},
	},
	farmer: {
		label: 'Farmer’s hold and march', group: 'Functional', kit: 'Dumbbells', loads: [ 10, 15, 20, 25, 30 ], unit: 'kg each', start: { male: 25, female: 15 }, view: { az: 0.7, el: 0.04, dist: 4.6, at: [ 0, 0.95, 0 ] }, barR: 0.016, cycle: true, period: 2.4, phases: { press: 'Short steps, stay tall', hold: 'Shoulders level', lower: 'Set the foot down quietly', pause: 'Switch' }, muscles: { forearms: 1, traps: 0.85, obliques: 0.75, abs: 0.6, gluteMed: 0.7, erectors: 0.55, quads: 0.45, calves: 0.4 }, form: { knee: deg( 'Knee lift', 20, 70, 42 ) }, rig: pair,
		setup( e, f ) { e.S.a = f.knee; e.period = 2.4; }, ready( e ) { clearHips( e, 0.16, [ 0, 0.25, 0.75 ] ); },
		pose( e, p ) { // weight over one foot before the other leaves the floor

			const D = e.D, S = e.S, x = D.hipX * 0.92, side = Math.sin( 2 * Math.PI * p ), way = Math.sign( side ) * smooth( Math.abs( side ), 0, 0.55 ), lift = SIDES.map( ( s, i ) => { const v = i ? side : - side; return smooth( v, 0.42, 1 ); } ), hx = way * D.hipX * 0.62, y = Math.min( over( e, 0, 0, 0, 0.9965 ), over( e, x - D.hipX + Math.abs( hx ), 0, 0, 0.9985 ) );
			return { hips: V( hx, y, 0.012 ), q: eul( 0, 0, 0 ), foot: SIDES.map( ( s, i ) => { const l = lift[ i ], a = S.a * l * rad, k = ( S.a * 1.55 * l ) * rad, kz = Math.sin( a ) * D.thigh, z = kz - Math.sin( k - a ) * D.shank, dy = D.leg - Math.cos( a ) * D.thigh - Math.cos( k - a ) * D.shank; return { p: V( sg( i ) * x + hx * 0.25 * l, dy * 0.98, z ), out: 6, pitch: 12 * l, free: l > 0 }; } ), hand: () => SIDES.map( ( s, i ) => hang( i, { world: true, u: V( sg( i ) * ( S.w ?? 0.16 ), - 1, 0.02 ) } ) ), after: () => both( e ) };

		},
	},
	chop: {
		label: 'Cable chop', group: 'Functional', kit: 'Cable column, handle', loads: none, view: { az: 0.35, el: 0.08 }, barR: 0.0155, phases: { press: 'Turn hips and trunk together', hold: 'Hands past the far hip', lower: 'Return with control', pause: 'Long spine, both hands high' }, muscles: { obliques: 1, abs: 0.85, glutes: 0.5, lats: 0.5, quads: 0.35, erectors: 0.35 }, form: {}, rig: column( { hole: 1, pos: V( - 1.35, 0, 0.30 ), turn: Math.PI / 2 } ),
		setup( e ) { const S = e.S; S.f = e.plant( { stance: 1.35, toes: 14 } ); S.y = e.tall( S.f[ 0 ], 0.982 ); e.m.userData.hole = level( e, S.y + e.D.trunk + 0.30 ); S.src = source( e.m.userData.k, null, e.m.userData.hole ); },
		pose( e, p ) { // the arms stay long and in front of the breastbone: the trunk carries them round

			const D = e.D, S = e.S, t = smooth( p, 0, 1 ), tw = lerp( - 26, 26, t ), pel = tw * 0.55, q = eul( lerp( 4, 15, t ), pel, 0 ), hips = V( lerp( - 0.045, 0.045, t ), S.y - 0.045 * Math.sin( Math.PI * t * 0.8 ) - 0.02, - 0.03 - 0.03 * t ), C = V( 0, S.y + D.trunk * 0.97, 0.03 ), az = lerp( - 48, 44, t ) * rad, el = lerp( 24, - 42, t ) * rad, R = D.arm * 1.03, g = C.clone().add( V( Math.sin( az ) * Math.cos( el ), Math.sin( el ), Math.cos( az ) * Math.cos( el ) ).multiplyScalar( R ) ), a = V( Math.cos( az ), 0, - Math.sin( az ) );
			return { hips, q, spine: [ lerp( - 2, 8, t ), 0, tw * 0.75 ], neck: [ 0, tw * 0.1 ], free: 0.4, foot: S.f.map( ( f, i ) => ( { ...f, pole: e.kneeOut( f, i ) } ) ), hand: () => SIDES.map( ( s, i ) => ( { p: i ? g.clone().add( a.clone().multiplyScalar( - 0.036 ).add( V( Math.sin( az ) * 0.012, - 0.03, Math.cos( az ) * 0.012 ) ) ) : g, a: V( 0, - 1, 0 ).applyAxisAngle( a, - el * 0.8 ), fit: 0.02, loose: true, pole: V( sg( i ) * 0.8, - 0.7, - 0.1 ), scap: [ 0, 6 ], reach: 0.999 } ) ), after: () => rope( e, 0 ) };

		},
	},
	trapbar: {
		label: 'Trap-bar deadlift', group: 'Functional', kit: 'Trap bar, 20 kg plates', loads: [], view: { az: 0.95, el: 0.06, dist: 4.6, at: [ 0, 0.8, 0 ] }, thumbs: [ 'around', 'hook' ], barR: 0.017, stick: 0.35,
		phases: { press: 'Push the floor away', hold: 'Stand tall inside the bar', lower: 'Hips back, arms long', pause: 'Reset the brace' }, muscles: { quads: 0.95, glutes: 1, hams: 0.65, erectors: 0.75, traps: 0.6, forearms: 0.6, lats: 0.3 }, form: { stance: width( 'Stance', 0.7, 1.05, 0.85 ) },
		async rig() { const m = await K.trapBar(), g = K.group( m ); g.userData.bar = m; return g; },
		setup( e, f ) { const S = e.S, h = e.m.userData.bar.userData.handles; S.h = h.raised.left.clone(); S.gx = Math.abs( S.h.x ); S.f = e.plant( { stance: f.stance, toes: 8, z: - 0.055 } ); S.lo = e.probe( 34, 60 ); S.hi = e.probe( 14, 20 ); S.top = e.tall( S.f[ 0 ] ); S.L = [ S.lo, S.hi ].map( ( o ) => Math.sqrt( ( o.L * 0.997 ) ** 2 - ( S.gx - o.S.x ) ** 2 ) ); },
		pose( e, p ) { // the hands start at the handles' height and rise beside the hips; the hip height is whatever long arms need

			const D = e.D, S = e.S, z0 = - 0.055, t = smooth( p, 0, 1 ), L = lerp( S.L[ 0 ], S.L[ 1 ], t ), O = S.lo.S.clone().lerp( S.hi.S, t ), a = lerp( 40, 0, smooth( p, 0, 0.96 ) ), o = O.clone().setX( 0 ).applyQuaternion( eul( a, 0, 0 ) ), hy = lerp( S.h.y + S.L[ 0 ] - S.lo.S.clone().setX( 0 ).applyQuaternion( eul( 40, 0, 0 ) ).y, S.top, p ), y = hy + o.y - L, hz = lerp( 0.02, 0.0, t ) - o.z, bar = e.m.userData.bar; bar.position.set( 0, y - S.h.y, 0 ); bar.updateMatrixWorld( true ); void D; void z0;
			return { hips: V( 0, hy, hz ), q: eul( a, 0, 0 ), neck: [ - a * 0.4 ], foot: S.f, breath: 0.5, hand: () => SIDES.map( ( s, i ) => ( { p: V( sg( i ) * S.gx, y, 0 ), a: V( 0, 0, 1 ), d: DOWN, pole: V( sg( i ) * 0.5, - 0.2, - 0.8 ), reach: 0.999, scap: [ - 2, 1 ] } ) ) };

		},
	},
};
void between; void clamp;
