// More strength work: presses, curls, extensions, rows, lunges and trunk exercises that fill the gaps in the list. Technique follows the pages named in src/coach/pages.js and the papers in evidence.js.
import * as THREE from 'three';
import { V, eul, lerp, clamp, smooth, rad, SIDES } from './move.js';
import * as K from './kit.js';
import { STANDING, midfoot, barRig, pair, setBar, both, width, deg, thighFront } from './standing.js';
import { FLOOR, matRig, supine, lieDown, benchFeet, hook, through } from './floor.js';
import { column, source, rope, reel, level, shortBar, stand } from './cables.js';
import { soft, kneeLow } from './bodyweight.js';
import { REHAB } from './rehab.js';

const sg = ( i ) => i ? - 1 : 1, X = V( 1, 0, 0 ), UP = V( 0, 1, 0 ), DOWN = V( 0, - 1, 0 ), FWD = V( 0, 0, 1 ), MAT = 0.018, O = V( 0, MAT, 0 ), none = [];
const bare = async () => K.group( K.mat( { l: 0.01, w: 0.01, h: 0.001 } ) );
/** Highest the hips may be for an ankle dx to the side and dz in front to stay on its foot. */
const over = ( e, dx, dz, y = 0, k = 0.992 ) => y + e.D.ankle + Math.sqrt( Math.max( 0.01, ( e.D.leg * k ) ** 2 - dx * dx - dz * dz ) );
/** Hang a bar or handle on the cable: origin at c, its eye towards the pulley, then reel the cable to the eye. */
const hook2 = ( e, c, y ) => { const h = e.m.userData.h; y ??= e.S.src.clone().sub( c ).setX( 0 ).normalize(); h.position.copy( c ); h.quaternion.setFromRotationMatrix( new THREE.Matrix4().makeBasis( X, y, X.clone().cross( y ) ) ); h.updateMatrixWorld( true ); e.S.miss = reel( e.m.userData.k, null, h.userData.end.clone().applyMatrix4( h.matrixWorld ), e.m.userData.hole ); };
const black = new THREE.MeshStandardMaterial( { color: 0x121316, roughness: 0.85 } ), steel = new THREE.MeshStandardMaterial( { color: 0xb9bdc2, metalness: 1, roughness: 0.28 } ), web = new THREE.MeshStandardMaterial( { color: 0x1d1e22, roughness: 0.95 } );
const put = ( g, geo, m, p, name ) => { const o = new THREE.Mesh( geo, m ); if ( p ) o.position.copy( p ); o.name = name; o.castShadow = o.receiveShadow = true; g.add( o ); return o; };
const VX = 0.062;
/** The close-grip row handle: two upright grips side by side, joined to one eye. */
function rowHandle() {

	const g = new THREE.Group(), rod = ( a, b, r, m, n ) => { const d = b.clone().sub( a ), o = put( g, new THREE.CylinderGeometry( r, r, d.length(), 20 ), m, a.clone().lerp( b, 0.5 ), n ); o.quaternion.setFromUnitVectors( UP, d.normalize() ); };
	for ( const s of [ 1, - 1 ] ) { put( g, new THREE.CapsuleGeometry( 0.0155, 0.115, 6, 24 ), black, V( s * VX, 0, 0 ), 'row grip' ); for ( const y of [ 0.066, - 0.066 ] ) rod( V( s * VX, y, 0 ), V( 0, y * 0.25, 0.145 ), 0.0055, steel, 'row frame' ); }
	put( g, new THREE.TorusGeometry( 0.018, 0.0045, 10, 28 ), steel, V( 0, 0, 0.158 ), 'row eye' ).rotation.y = Math.PI / 2; g.name = 'handle'; g.userData.end = V( 0, 0, 0.176 ); return g;

}
const STEP = 0.07; // the working foot must swing clear of the floor with a straight knee
/** A padded cuff that closes round the ankle, with a ring in front. */
function cuff() { const g = new THREE.Group(); put( g, new THREE.CylinderGeometry( 0.052, 0.048, 0.055, 40, 1, true ), Object.assign( web.clone(), { side: THREE.DoubleSide } ), null, 'cuff' ); const r = put( g, new THREE.TorusGeometry( 0.014, 0.003, 10, 28 ), steel, V( 0, 0, 0.064 ), 'cuff ring' ); r.rotation.y = Math.PI / 2; g.name = 'cuff set'; g.userData.end = V( 0, 0, 0.14 ); put( g, new THREE.BoxGeometry( 0.02, 0.004, 0.07 ), web, V( 0, 0, 0.108 ), 'cuff strap' ); return g; }

/** The hands on a bench edge or on the floor, the body one straight line from ankle to shoulder: where the shoulder is when the arms are long, and when the chest arrives between the hands. */
function handsHigh( e, h, w ) {

	const S = e.S, D = e.D; S.up = e.probe( 84, 80 ); S.gx = D.shX * w; S.base = V( 0.09, 0, - 0.95 ); const arm = Math.sqrt( ( D.arm * 0.994 ) ** 2 - ( S.gx - S.up.S.x ) ** 2 ), at = ( y ) => { const r = e.line( { p: S.base, out: 0 }, y, S.up.S ), t = ( 90 - r.a ) * rad; return { ...r, y, t }; };
	let lo = 0.4, hi = 1.7; for ( let n = 0; n < 24; n ++ ) { const y = ( lo + hi ) / 2, r = at( y ); if ( y - arm * Math.cos( r.t * 0.8 ) > h + D.palm ) hi = y; else lo = y; } const T = at( hi ); S.hi = hi; S.hz = T.z + arm * Math.sin( T.t * 0.8 ); S.h = h;
	lo = 0.2; hi = S.hi; for ( let n = 0; n < 24; n ++ ) { const y = ( lo + hi ) / 2, r = at( y ), dist = ( y - h ) * Math.cos( r.t ) - ( r.z - S.hz ) * Math.sin( r.t ); if ( dist > D.chest + 0.05 ) hi = y; else lo = y; } S.lo = hi;

}

export const STRENGTH = {
	// ---- pressing
	dbbench: {
		...FLOOR.incline, label: 'Dumbbell bench press', kit: 'Flat bench, dumbbells', start: { male: 25, female: 10 }, view: { az: 0.75, el: 0.2 }, phases: { press: 'Press up, hands a little closer', hold: 'Over the shoulders', lower: 'Lower in line with the chest', pause: 'Forearms upright' }, muscles: { pecs: 1, frontDelts: 0.75, triceps: 0.7, serratus: 0.3 }, form: {},
		async rig( h, load ) { const d = [ await K.dumbbell( load ), await K.dumbbell( load ) ], b = await K.flatBench(), g = K.group( b, ...d ); g.userData = { d, bench: b, half: ( ( [ , r, l ] ) => 0.472 * l + 0.17 * r )( new THREE.Box3().setFromObject( d[ 0 ] ).getSize( V() ).toArray().sort( ( a, b ) => a - b ) ) }; return g; },
		setup( e ) { const D = e.D, top = K.hit( e.m.userData.bench, V( 0, 0.9, 0 ), DOWN, /pad/ ).p.y, T = supine( e, top, 0, 0 ); T.hips.z = - 0.35 + D.trunk; Object.assign( e.S, { T, top, slope: 0, up: e.probe( 88, 80, { scap: [ - 4, - 9 ] } ), gx: Math.max( D.shX * 1.05, e.m.userData.half + 0.012 ), touch: D.trunk * 0.76, depth: D.chest + 0.015, feet: benchFeet( e, T.hips ) } ); },
		ready( e ) { lieDown( e, V( 0, e.S.top, 0 ), { p: 0.5, on: e.solid( /pad.*vinyl/ ) } ); },
	},
	closebench: {
		...FLOOR.bench, label: 'Close-grip bench press', group: 'Arms', loads: [ 20, 40, 60, 80, 100, 120 ], start: { male: 60, female: 40 }, view: { az: 0.75, el: 0.24 }, phases: { press: 'Press up, hips stay down', hold: 'Bar over the shoulders', lower: 'Elbows close to the ribs', pause: 'Bar to the chest' }, muscles: { triceps: 1, pecs: 0.85, frontDelts: 0.75, serratus: 0.3 }, form: { width: width( 'Grip width', 0.95, 1.2, 1.0 ) },
		pose( e, p ) { const T = FLOOR.bench.pose( e, p ), h = T.hand; return { ...T, hand: () => h().map( ( x, i ) => ( { ...x, pole: V( sg( i ) * lerp( 0.30, 0.36, p ), lerp( - 0.75, - 0.2, p ), lerp( 0.75, 0.7, p ) ) } ) ) }; },
	},
	inclinepushup: {
		label: 'Incline push-up, hands raised', group: 'Bodyweight', kit: 'Bench or box', loads: none, view: { az: 1.05, el: 0.08 }, grip: false, startsTop: true, phases: { lower: 'Chest towards the edge, one line', pause: 'Elbows about 45° from the body', press: 'Push away from the bench', hold: 'Arms long, ribs down' }, muscles: { pecs: 0.9, triceps: 0.7, frontDelts: 0.45, serratus: 0.55, abs: 0.45 }, form: { height: { label: 'Bench height', min: 30, max: 60, step: 5, unit: 'cm', male: 45, female: 45 } }, rig: async () => K.group( K.box( { h: 0.45, l: 0.42, w: 0.95 } ) ),
		setup( e, f ) { const h = f.height / 100, b = e.m.children[ 0 ]; b.scale.y = h / 0.45; handsHigh( e, h, 1.2 ); b.position.set( 0, h / 2, e.S.hz + 0.21 - 0.07 ); },
		ready( e ) { const S = e.S; S.hi = e.long( ( x ) => { S.hi = x; }, S.hi - 0.01, S.hi + 0.10 ); },
		pose( e, p ) { const S = e.S, r = e.line( { p: S.base, out: 0 }, lerp( S.lo, S.hi, p ), S.up.S ); return { hips: r.hips, q: eul( r.a, 0, 0 ), neck: [ - 5 ], foot: SIDES.map( ( s, i ) => ( { ...r.foot, p: V( sg( i ) * 0.09, 0, S.base.z ), pole: V( 0, - 1, 0.6 ) } ) ), hand: () => SIDES.map( ( s, i ) => ( { p: V( sg( i ) * S.gx, S.h, S.hz ), flat: UP, d: V( - sg( i ) * 0.10, 0, 1 ), pole: V( sg( i ) * 0.46, 0.25, - 0.9 ), scap: [ 0, lerp( - 6, 10, p ) ], reach: 0.999 } ) ) }; },
	},
	pikepushup: {
		label: 'Pike push-up', group: 'Bodyweight', kit: 'Mat', loads: none, view: { az: 1.1, el: 0.08 }, grip: false, startsTop: true, phases: { lower: 'Head towards the floor', pause: 'Hips stay high', press: 'Push the floor away', hold: 'An upside-down V' }, muscles: { frontDelts: 1, delts: 0.9, triceps: 0.8, pecs: 0.45, serratus: 0.6, traps: 0.5, abs: 0.35 }, form: {}, rig: async () => { const m = K.mat( { l: 2.0 } ), g = K.group( m ); g.userData.top = MAT; return g; },
		setup( e ) { // the hips stay over the feet; the shoulders travel down and forward between the hands

			const S = e.S, D = e.D; S.u = e.probe( 165, 65 ); S.foot = { p: V( 0.10, MAT, - 0.50 ), out: 0, pitch: 34 }; S.A = e.ankleAt( S.foot, 0 )[ 0 ].clone().setX( 0 ); S.R = D.leg * 0.9985; S.len = Math.hypot( S.u.S.y, S.u.S.z ); S.tip = Math.atan2( S.u.S.z, S.u.S.y ) / rad;
			const h = V( 0, S.A.y + S.R * Math.cos( 23 * rad ), S.A.z + S.R * Math.sin( 23 * rad ) ), L0 = D.arm * 0.992; S.reach = ( x ) => { const L = L0 + x, sy = MAT + D.palm + L * Math.cos( 22 * rad ); S.top = V( 0, sy, h.z + Math.sqrt( Math.max( 0.01, S.len ** 2 - ( h.y - sy ) ** 2 ) ) ); S.hz = S.top.z + L * Math.sin( 22 * rad ); }; S.reach( 0 ); S.low = 0.34; S.gx = D.shX * 1.2;

		},
		ready( e ) { const S = e.S; S.far = e.long( ( x ) => { S.reach( S.far = x ); }, - 0.01, 0.10 ); S.reach( S.far ); S.low = e.press( ( x ) => { S.low = x; }, 0.2, 0.55, 'head', { p: 0, o: O, sink: - 0.03 } ); },
		pose( e, p ) {

			const S = e.S, D = e.D, low = V( 0, S.low, S.hz - 0.045 ), s = low.clone().lerp( S.top, p ); s.z += 0.02 * Math.sin( Math.PI * p ); // two circles: legs about the ankles, trunk about the shoulders
			const d = s.clone().sub( S.A ), L = d.length(), c = ( S.R ** 2 + L * L - S.len ** 2 ) / ( 2 * L ), n = V( 0, d.z, - d.y ).normalize(); if ( n.y < 0 ) n.negate(); const hips = S.A.clone().addScaledVector( d.normalize(), c ).addScaledVector( n, Math.sqrt( Math.max( 0, S.R ** 2 - c * c ) ) ), t = s.clone().sub( hips ), a = Math.atan2( t.z, t.y ) / rad - S.tip;
			return { hips, q: eul( a, 0, 0 ), neck: [ lerp( - 4, 0, p ) ], foot: SIDES.map( ( q, i ) => ( { ...S.foot, p: V( sg( i ) * 0.10, MAT, - 0.50 ), pole: V( sg( i ) * 0.02, - 0.1, 1 ) } ) ), hand: () => SIDES.map( ( q, i ) => ( { p: V( sg( i ) * S.gx, MAT, S.hz ), flat: UP, d: V( - sg( i ) * 0.05, 0, 1 ), pole: V( sg( i ) * 0.75, 0.2, - 0.75 ), scap: [ lerp( 2, 6, p ), 2 ], reach: 0.999 } ) ) };

		},
	},
	thruster: {
		label: 'Thruster', group: 'Functional', kit: '20 kg bar, bumper plates', loads: [ 20, 30, 40, 50, 60 ], unit: 'kg', start: { male: 40, female: 20 }, view: { az: 0.7, el: 0.04, dist: 5.2, at: [ 0, 1.1, 0 ] }, stick: 0.3, startsTop: true, time: { up: 1.6, hold: 0.6, down: 2.4, pause: 0.3 },
		phases: { lower: 'Bar to the shoulders, then squat', pause: 'Back straight, elbows forward', press: 'Stand up fast and press', hold: 'Bar overhead, arms long' }, muscles: { quads: 1, delts: 0.95, glutes: 0.85, triceps: 0.75, traps: 0.55, serratus: 0.5, erectors: 0.55, abs: 0.5, adductors: 0.4 }, form: { width: width( 'Grip width', 1.15, 1.35, 1.25 ) }, rig: barRig,
		setup( e, f ) { const o = e.probe( 168, 45 ), S = e.S, D = e.D; S.f = e.plant( { stance: 1.1, toes: 18 } ); Object.assign( S, { gx: D.shX * f.width, up: o.S, L: o.L, lift: 0.02, z: 0.02 } ); S.o = { foot: S.f[ 0 ], ratio: 0.8, over: V( 0, D.trunk * 0.95, D.chest * 0.4 ), z: midfoot( e ) }; S.low = e.bottom( S.o, 0.004 ); S.top = e.tall( S.f[ 0 ] ) - 0.003; },
		ready( e ) { const S = e.S; e.track( S.f ); for ( let r = 0; r < 2; r ++ ) { for ( let n = 0; n < 24; n ++ ) { if ( [ 0, 0.5 ].every( ( p ) => { e.solve( { p } ); const a = e.angles().L; return a.elbow < 146 && a.wristExt < 74; } ) ) break; S.lift += 0.006; } S.z = e.root( ( x ) => { S.z = x; e.solve( { p: 0 } ); return e.round( 'back upper neck head', e.m.userData.bar.position, X, e.barR ) - 0.002; }, - 0.05, 0.12 ); } },
		pose( e, p ) { // the bar rides on the shoulders until the legs are almost straight, then the drive carries it overhead

			const D = e.D, S = e.S, k = smooth( p, 0, 0.56 ), u = smooth( p, 0.44, 1 ), r = e.squat( { ...S.o, y: lerp( S.low, S.top, k ) } ), hip = r.hip.clone(); hip.z = lerp( hip.z, 0.012, smooth( k, 0.6, 1 ) ); const a = r.lean * ( 1 - smooth( k, 0.6, 1 ) ), q = eul( a, 0, 0 ), rack = V( 0, D.trunk + S.lift, D.chest * 0.62 + 0.055 + S.z ).applyQuaternion( q ).add( hip ), top = V( 0, hip.y + S.up.y + Math.sqrt( ( S.L * 0.997 ) ** 2 - ( S.gx - S.up.x ) ** 2 ), hip.z + S.up.z + 0.012 ), b = rack.clone(); b.y = lerp( rack.y, top.y, u ); b.z = lerp( rack.z, top.z, smooth( u, 0.3, 0.95 ) ) + 0.05 * Math.sin( Math.PI * clamp( u * 1.8, 0, 1 ) ); setBar( e, b.y, b.z );
			return { hips: hip, q, neck: [ - a * 0.6 - 7 * ( 1 - smooth( u, 0.5, 0.9 ) ) ], foot: S.f, breath: 0.4, hand: () => SIDES.map( ( s, i ) => ( { p: V( sg( i ) * S.gx, b.y, b.z ), a: V( sg( i ), 0, 0 ), d: V( 0, 1, lerp( - 0.75, - 0.14, smooth( u, 0, 0.5 ) ) ).applyQuaternion( q ), pole: V( sg( i ) * lerp( 0.32 + ( e.form.width - 1.25 ) * ( e.form.width > 1.25 ? 3 : 1.4 ), 0.6, u ), lerp( - 0.9, 0, u ), lerp( 1, 0.35, u ) ).applyQuaternion( q ), scap: [ 2, 4 * ( 1 - u ) ] } ) ) };

		},
	},
	cablelateral: {
		label: 'Cable lateral raise', group: 'Shoulders', kit: 'Cable column, handle', loads: none, view: { az: 0.3, el: 0.06, dist: 4.8, at: [ - 0.1, 1.05, 0 ] }, barR: 0.0155, phases: { press: 'Lift straight out to the side', hold: 'Arm level, pause one second', lower: 'Lower slowly', pause: 'Hand in front of the thigh' }, muscles: { sideDelts: 1, traps: 0.55, rotatorCuff: 0.45, serratus: 0.45, frontDelts: 0.35 }, form: { height: deg( 'Height', 60, 90, 88 ) }, rig: column( { hole: 12, pos: V( - 1.45, 0, 0.34 ), turn: Math.PI / 2 } ),
		setup( e, f ) { const S = e.S; Object.assign( S, stand( e, { stance: 1.0, knee: 10 } ) ); S.a = f.height; e.m.userData.hole = level( e, S.hips.y ); S.src = source( e.m.userData.k, null, e.m.userData.hole ); },
		pose( e, p ) { const S = e.S, n = smooth( p, 0, 0.9 ), w = lerp( 21, S.a, p ), d = e.arm( 0, w, lerp( 95, 22, smooth( p, 0, 0.55 ) ) ); return { hips: S.hips, q: eul( 0, 0, 0 ), foot: S.f, hand: () => [ { u: d, w: V( - 0.3, 0, 1 ), elbow: 12, palm: V( - ( 1 - n ), - n, lerp( - 0.5, 0.05, n ) ), scap: [ 0, lerp( 4, - 2, p ) ] }, { u: V( - 0.35, - 1, - 0.1 ), w: V( 0.8, 0.2, 0.6 ), elbow: 75, palm: V( 0.4, 0, - 1 ), rest: true } ], after: () => rope( e, 0 ) }; },
	},
	// ---- arms
	kickback: {
		...FLOOR.onearmrow, label: 'Triceps kickback', group: 'Arms', loads: [ 1, 2, 2.5, 5, 7.5, 10 ], start: { male: 7.5, female: 2.5 }, phases: { press: 'Straighten the elbow', hold: 'Arm long beside the trunk', lower: 'Lower to a right angle', pause: 'Forearm hangs straight down' }, muscles: { triceps: 1, rearDelts: 0.45, lats: 0.35, rhomboids: 0.3 }, form: {},
		ready( e ) { const S = e.S; FLOOR.onearmrow.ready( e ); for ( S.w = 0.07; S.w < 0.5; S.w += 0.03 ) if ( [ 0, 0.25, 0.5, 0.75, 1 ].every( ( p ) => { e.solve( { p } ); return e.gap( 'thigh seat', e.solid( /-kg-|shaft/ ) ) > 0.002; } ) ) break; },
		pose( e, p ) { const T = FLOOR.onearmrow.pose( e, p ), h = T.hand; return { ...T, hand: () => { const r = h(); r[ 0 ] = { u: V( e.S.w ?? 0.07, - 1, - 0.14 ), w: V( ( e.S.w ?? 0.07 ) * 0.6, 0, 1 ), elbow: lerp( 88, 5, p ), palm: V( - 1, 0, 0 ), scap: [ 0, - 6 ] }; return r; } }; },
	},
	overheadext: {
		label: 'Overhead cable triceps extension', group: 'Arms', kit: 'Cable column, rope', loads: none, view: { az: 1.05, el: 0.05, dist: 5.0, at: [ 0, 1.15, - 0.25 ] }, barR: 0.0135, phases: { press: 'Straighten the elbows overhead', hold: 'Arms long, elbows still', lower: 'Bend at the elbows only', pause: 'Hands behind the head' }, muscles: { triceps: 1, forearms: 0.3, abs: 0.35, serratus: 0.3 }, form: {}, rig: column( { hole: 1, pos: V( 0, 0, - 1.62 ), turn: 0, tool: K.cord } ),
		setup( e ) { const S = e.S, D = e.D; S.f = e.plant( { stance: 0.6, toes: 5 } ); S.f[ 0 ].p.z = 0.24; S.f[ 1 ].p.z = - 0.26; S.f[ 1 ].pitch = 26; S.y = Math.min( over( e, 0, 0.21, 0, 0.985 ), over( e, 0, 0.26, 0.05, 0.99 ) ); e.m.userData.hole = level( e, S.y + D.trunk + 0.33 ); S.src = source( e.m.userData.k, null, e.m.userData.hole ); },
		pose( e, p ) { const S = e.S, a = 8, k = lerp( 112, 8, p ), t = lerp( 164, 158, p ), u = V( 0.13, - Math.cos( t * rad ), Math.sin( t * rad ) ); return { hips: V( 0, S.y, 0.03 ), q: eul( a, 0, 0 ), neck: [ 2 ], foot: S.f, hand: () => SIDES.map( ( s, i ) => ( { u: V( sg( i ) * u.x, u.y, u.z ), w: V( - sg( i ) * 0.12, Math.sin( t * rad ) * - 1, - 1 ), elbow: k, palm: V( - sg( i ), 0, 0 ), scap: [ 6, 0 ] } ) ), after: () => { const W = e.held.map( ( h ) => ( { p: h.p.clone(), a: h.a.clone() } ) ), back = W.map( ( w ) => w.p.clone().addScaledVector( w.a, - 0.07 ) ), mid = back[ 0 ].clone().add( back[ 1 ] ).multiplyScalar( 0.5 ), half = back[ 0 ].distanceTo( back[ 1 ] ) / 2, dir = S.src.clone().sub( mid ).normalize(), ring = mid.addScaledVector( dir, Math.sqrt( Math.max( 0.004, 0.09 - half * half ) ) ), h = e.m.userData.h; h.position.set( 0, 0, 0 ); h.quaternion.identity(); h.userData.draw( ring, W ); S.miss = reel( e.m.userData.k, null, ring.clone().addScaledVector( dir, 0.02 ), e.m.userData.hole ); } }; },
	},
	reversecurl: {
		...STANDING.barcurl, label: 'Reverse curl', loads: [ 20, 30, 40 ], start: { male: 20, female: 20 }, phases: { press: 'Curl with the knuckles up', hold: 'Wrists straight, elbows still', lower: 'Lower all the way', pause: 'Arms long' }, muscles: { biceps: 0.8, forearms: 1, frontDelts: 0.3 }, form: { width: width( 'Grip width', 1.0, 1.4, 1.1 ) },
		pose( e, p ) { const D = e.D, f = e.plant( { stance: 0.95, toes: 8 } ), hy = e.tall( f[ 0 ] ), u = V( 0, - 1, 0.05 + 0.10 * p ).normalize(), w = V( 0, u.z, - u.y ), k = lerp( 12, 116, p ) * rad, fd = u.clone().multiplyScalar( Math.cos( k ) ).addScaledVector( w, Math.sin( k ) ), pn = u.clone().multiplyScalar( - Math.sin( k ) ).addScaledVector( w, Math.cos( k ) ), b = V( 0, hy + D.trunk + 0.004, 0 ).addScaledVector( u, D.upper * 0.985 ).addScaledVector( fd, D.fore + D.hand * 0.86 ).addScaledVector( pn, - 0.03 ); b.z = Math.max( b.z, thighFront( e ) + 0.02 ); b.y = Math.max( b.y, hy + D.trunk + 0.004 - Math.sqrt( ( D.upper * 0.985 + D.fore + D.hand * 0.86 ) ** 2 - ( e.S.gx - D.shX ) ** 2 - b.z ** 2 ) + 0.012 ); /* round the thighs the arms reach less far down */ setBar( e, b.y, b.z ); return { hips: V( 0, hy, 0 ), q: eul( 0, 0, 0 ), foot: f, hand: () => SIDES.map( ( s, i ) => ( { p: V( sg( i ) * e.S.gx, b.y, b.z ), a: V( sg( i ), 0, 0 ), d: fd, pole: V( sg( i ) * 0.05, - 1, - 0.25 ), scap: [ 0, - 3 ] } ) ) }; },
	},
	inclinecurl: {
		label: 'Incline dumbbell curl', group: 'Arms', kit: 'Adjustable bench, dumbbells', loads: [ 5, 7.5, 10, 12.5, 15 ], unit: 'kg each', start: { male: 10, female: 5 }, view: { az: 0.95, el: 0.06, dist: 4.4, at: [ 0, 0.85, 0 ] }, barR: 0.016, phases: { press: 'Curl, upper arms hang still', hold: 'Squeeze', lower: 'Lower until long', pause: 'Arms hang behind the body' }, muscles: { biceps: 1, forearms: 0.55, frontDelts: 0.2 }, form: {},
		async rig( h, load ) { const g = await pair( h, load ), b = await K.adjustable( 60, 0 ); g.add( b ); g.userData.bench = b; return g; }, setup: STANDING.dbpress.setup,
		ready( e ) { const S = e.S; for ( S.w = 0.17; S.w < 0.6; S.w += 0.03 ) if ( [ 0, 0.12, 0.25, 0.37, 0.5, 0.75, 1 ].every( ( p ) => { e.solve( { p } ); return e.gap( 'thigh seat back', e.solid( /-kg-|shaft/ ) ) > 0.002; } ) ) break; },
		pose( e, p ) { const T = STANDING.dbpress.pose( e, 0 ), t = smooth( p, 0.02, 0.4 ); T.foot = T.foot.map( ( f, i ) => ( { p: f.p.clone().setX( sg( i ) * 0.13 ), out: 6, pole: V( sg( i ) * 0.12, 1, 1 ) } ) ); return { ...T, hand: () => SIDES.map( ( s, i ) => ( { world: true, u: V( sg( i ) * ( e.S.w ?? 0.17 ), - 1, lerp( - 0.02, 0.06, p ) ), w: V( sg( i ) * ( 0.08 + ( ( e.S.w ?? 0.17 ) - 0.17 ) * 1.4 ), 0, 1 ), elbow: lerp( 7, 124, p ), palm: V( - sg( i ) * ( 1 - t ), lerp( 0, 0.4, t ), t ).lerp( V( 0, 1, - 0.3 ), smooth( p, 0.45, 1 ) ), scap: [ 0, - 4 ] } ) ) }; },
	},
	// ---- pulling
	cablerowseated: {
		label: 'Seated cable row', group: 'Pull', kit: 'Low bench, foot plates, cable column, row handle', loads: none, view: { az: 1.2, el: 0.1, dist: 5.0, at: [ 0, 0.75, 0.3 ] }, barR: 0.0155, phases: { press: 'Elbows back past the ribs', hold: 'Shoulder blades together', lower: 'Reach long, back stays tall', pause: 'Arms long, trunk upright' }, muscles: { lats: 1, rhomboids: 0.9, traps: 0.8, rearDelts: 0.65, biceps: 0.6, erectors: 0.4 }, form: {},
		async rig( h ) { const g = await column( { hole: 12, pos: V( 0, 0, 1.95 ), turn: Math.PI, tool: rowHandle } )( h ), b = K.lowBench( { h: 0.36, l: 0.62, w: 0.34 } ), plates = SIDES.map( ( s, i ) => { const o = new THREE.Group(); put( o, new THREE.BoxGeometry( 0.17, 0.32, 0.028 ), black, V( 0, 0, 0.014 ), 'foot plate' ); put( o, new THREE.BoxGeometry( 0.05, 0.05, 0.30 ), steel, V( sg( i ) * 0.03, - 0.12, 0.17 ), 'plate arm' ); return o; } ), rail = put( g, new THREE.BoxGeometry( 0.07, 0.05, 2.0 ), steel, V( 0, 0.025, 0.95 ), 'floor rail' ); void rail; g.add( b, ...plates ); Object.assign( g.userData, { bench: b, plates } ); return g; },
		setup( e ) { const S = e.S, D = e.D; S.sit = D.under; S.z = 0; S.top = 0.36; S.th = 92; S.k = 26; S.dz = [ 0, 0 ]; S.up = e.probe( 66, 88, { scap: [ 0, 8 ] } ); S.y = S.top + S.sit + D.trunk * 0.40; S.hy = 0.48; e.m.userData.hole = level( e, S.y + 0.02 ); S.src = source( e.m.userData.k, null, e.m.userData.hole ); },
		ready( e ) { // the seat, then the plates, are met by this body's own skin

			const S = e.S, D = e.D; S.sit = e.press( ( x ) => { S.sit = x; }, 0.03, 0.18, 'seat', { o: V( 0, S.top, 0 ), sink: 0.014 } ); S.y = S.top + S.sit + D.trunk * 0.40; e.solve( { p: 0 } ); const P = e.h.pose;
			SIDES.forEach( ( s, i ) => { const o = e.m.userData.plates[ i ]; const a = P.at( `foot.${ s }` ), b = P.at( `lowerleg01.${ s }` ), dn = a.clone().sub( b ).setX( 0 ).normalize(); o.quaternion.setFromUnitVectors( FWD, dn ); const t = V( 0, 1, 0 ).applyQuaternion( o.quaternion ); S.d0 = e.root( ( x ) => { o.position.copy( a ).addScaledVector( t, 0.055 ).addScaledVector( dn, x ); o.updateMatrixWorld( true ); return - e.gap( 'foot', e.solid( /foot plate/ ), s ) - 0.001; }, 0.14, 0.02 ); } );
			S.b = e.root( ( x ) => { S.b = x; e.solve( { p: 1 } ); return e.held[ 0 ].p.z - 0.055 - e.front; }, 0, 0.3 );

		},
		pose( e, p ) { const S = e.S, D = e.D, hips = V( 0, S.top + S.sit, S.z ), sh = e.on( hips, 0, S.up.S ), y = lerp( S.y + 0.07, S.y, smooth( p, 0, 0.8 ) ), far = sh.z + Math.sqrt( Math.max( 0.02, ( S.up.L * 0.992 ) ** 2 - ( sh.y - y ) ** 2 - ( S.up.S.x - VX ) ** 2 ) ), near = hips.z + D.chest + 0.075, z = lerp( far, near, p ); return { hips, q: eul( 0, 0, 0 ), neck: [ 2 ], foot: SIDES.map( ( s, i ) => ( { dir: e.thighDir( i, S.th, 5 ), knee: S.k, ankle: 0 } ) ), hand: () => SIDES.map( ( s, i ) => ( { p: V( sg( i ) * VX, y, z ), a: V( 0, - 1, 0 ), fit: 0.02, pole: V( sg( i ) * lerp( 0.4, 0.34, p ), - 0.7, lerp( - 0.2, - 0.8, p ) ), scap: [ lerp( 0, - 3, p ), lerp( 9, - 13, p ) ], reach: 0.999 } ) ), after: () => { const h = e.m.userData.h, c = V( 0, y, z ), n = S.src.clone().sub( c ).setX( 0 ).normalize(); h.position.copy( c ); h.quaternion.setFromUnitVectors( FWD, FWD.clone().lerp( n, 0.5 ).normalize() ); h.updateMatrixWorld( true ); S.miss = reel( e.m.userData.k, null, h.userData.end.clone().applyMatrix4( h.matrixWorld ), e.m.userData.hole ); } }; },
	},
	straightarm: {
		label: 'Straight-arm pulldown', group: 'Pull', kit: 'Cable column, straight bar', loads: none, view: { az: 1.05, el: 0.06, dist: 4.8, at: [ 0, 1.1, 0.2 ] }, barR: 0.0145, phases: { press: 'Sweep the bar down, arms straight', hold: 'Bar at the front of the waist', lower: 'Up slowly', pause: 'Hands about head height' }, muscles: { lats: 1, triceps: 0.45, rearDelts: 0.45, rhomboids: 0.35, abs: 0.45, pecs: 0.3 }, form: {}, rig: column( { hole: 1, pos: V( 0, 0, 1.42 ), turn: Math.PI, tool: shortBar } ),
		setup( e ) { const S = e.S; Object.assign( S, stand( e, { stance: 0.8, knee: 16, lean: 10 } ) ); e.m.userData.hole = level( e, 3 ); S.src = source( e.m.userData.k, null, e.m.userData.hole ); S.hi = e.probe( 96, 86, { elbow: 6 } ); S.lo = e.probe( 20, 80, { elbow: 6 } ); S.end = 22; },
		ready( e ) { const S = e.S; S.end = e.root( ( x ) => { S.end = x; e.solve( { p: 1 } ); return e.round( 'thigh seat', e.bar, X, e.barR ) - 0.012; }, 4, 44 ); },
		pose( e, p ) { const S = e.S, D = e.D, lean = 10, gx = D.shX * 0.95, t = lerp( 100, S.end, p ), o = S.hi.S.clone().lerp( S.lo.S, p ), sh = e.on( S.hips, lean, o.setX( 0 ) ), L = Math.sqrt( ( lerp( S.hi.L, S.lo.L, p ) * 0.985 ) ** 2 - ( gx - D.shX ) ** 2 ), d = V( 0, - Math.cos( t * rad ), Math.sin( t * rad ) ), b = sh.addScaledVector( d, L ); e.bar = b; return { hips: S.hips, q: eul( lean, 0, 0 ), neck: [ - 5 ], foot: S.f, hand: () => SIDES.map( ( s, i ) => ( { p: V( sg( i ) * gx, b.y, b.z ), a: V( sg( i ), 0, 0 ), d, pole: V( sg( i ) * 1, - 0.1, - 0.35 ), scap: [ lerp( 0, - 4, p ), lerp( 5, - 5, p ) ], reach: 0.999 } ) ), after: () => hook2( e, b ) }; },
	},
	renegaderow: {
		label: 'Renegade row', group: 'Functional', kit: 'Dumbbells, mat', loads: [ 5, 7.5, 10, 12.5, 15 ], unit: 'kg each', start: { male: 10, female: 5 }, view: { az: 1.0, el: 0.14 }, barR: 0.016, phases: { press: 'Row one bell, elbow by the ribs', hold: 'Hips stay level', lower: 'Set it down quietly', pause: 'One straight line, feet wide' }, muscles: { lats: 1, abs: 0.95, obliques: 0.9, rhomboids: 0.8, triceps: 0.55, pecs: 0.5, serratus: 0.55, biceps: 0.5, glutes: 0.4 }, form: {},
		async rig( h, load ) { const g = await pair( h, load ), b = new THREE.Box3().setFromObject( g.userData.d[ 0 ] ); g.userData.r = 0.004 - b.min.y; g.add( K.mat() ); return g; },
		setup( e ) { const S = e.S, D = e.D; S.r = e.m.userData.r; S.gx = D.shX * 1.0; S.u = e.probe( 84, 86, { scap: [ 0, 8 ] } ); S.gy = MAT + S.r; S.hi = S.gy + Math.sqrt( ( S.u.L * 0.988 ) ** 2 - ( S.gx - S.u.S.x ) ** 2 ); S.x = 0.21; },
		pose( e, p ) { // feet wide, one bell carries the shoulders while the other is rowed: the trunk does not turn

			const S = e.S, D = e.D, base = V( S.x, MAT, - 0.82 ), r = e.line( { p: base, out: 0 }, S.hi, S.u.S ), hz = r.z, dz = ( S.x - D.hipX + 0.03 ) ** 2 / ( 2 * D.leg * 0.95 ) + 0.005, t = smooth( p, 0, 1 ), up = V( D.shX + 0.055, S.hi - 0.10, hz - D.trunk * 0.50 ), from = V( S.gx, S.gy, hz ), P = from.clone().lerp( up, t ); P.y = lerp( from.y, up.y, smooth( p, 0, 0.95 ) ); P.z = lerp( from.z, up.z, smooth( p, 0.08, 1 ) );
			return { hips: r.hips.clone().add( V( - 0.02 * t, 0, 0 ) ), q: eul( r.a, 0, 0 ), neck: [ - 6 ], foot: SIDES.map( ( s, i ) => ( { ...r.foot, p: V( sg( i ) * S.x, MAT, base.z + dz ), pole: V( 0, - 1, 0.6 ) } ) ), hand: () => [ { p: P, a: V( 0, 0, - 1 ), fit: 0.03, loose: true, d: V( 0, - 1, lerp( 0, 0.12, p ) ), pole: V( lerp( 0.5, 0.22, t ), lerp( 0.3, 1, t ), - 0.8 ), scap: [ 0, lerp( 8, - 10, p ) ], reach: 0.999 }, { p: V( - S.gx, S.gy, hz ), a: V( 0, 0, - 1 ), d: DOWN, pole: V( - 0.5, 0.3, - 0.8 ), scap: [ 0, 8 ], reach: 0.999 } ], after: both };

		},
	},
	// ---- legs
	dbrdl: {
		label: 'Dumbbell Romanian deadlift', group: 'Hinge', kit: 'Dumbbells', loads: [ 5, 7.5, 10, 15, 20, 25, 30 ], unit: 'kg each', start: { male: 25, female: 12.5 }, view: { az: 1.2, el: 0.05, dist: 4.4, at: [ 0, 0.85, 0 ] }, startsTop: true, barR: 0.016, phases: { lower: 'Push the hips back', pause: 'Mid-shin, back long', press: 'Drive the hips forward', hold: 'Tall' }, muscles: { hams: 1, glutes: 0.9, erectors: 0.75, traps: 0.35, adductors: 0.4, forearms: 0.5 }, form: { depth: deg( 'Trunk angle', 50, 82, 78 ) }, rig: pair,
		setup( e, f ) { e.S.a = f.depth; e.S.w = 0.12; }, ready( e ) { const S = e.S; for ( S.w = 0.12; S.w < 0.42; S.w += 0.015 ) if ( [ 0, 0.25, 0.5, 0.75, 1 ].every( ( p ) => { e.solve( { p } ); return e.gap( 'thigh seat shin', e.solid( /-kg-|shaft/ ) ) > 0.002; } ) ) break; },
		pose( e, p ) { const S = e.S, a = lerp( S.a, 0, p ), f = e.plant( { stance: 0.55, toes: 5 } ), r = e.lean( { lean: a, knee: lerp( 22, 4, p ), z: lerp( midfoot( e ) + 0.05, 0.01, smooth( p, 0.15, 1 ) ) } ); return { hips: r.hip, q: eul( a, 0, 0 ), neck: [ - a * 0.2 ], foot: f, breath: 0.5, hand: () => SIDES.map( ( s, i ) => ( { world: true, u: V( sg( i ) * S.w, - 1, 0.02 ), w: FWD, elbow: 4, palm: V( - sg( i ), 0, 0 ), scap: [ - 2, 2 ] } ) ), after: both }; },
	},
	forwardlunge: {
		label: 'Forward lunge', group: 'Functional', kit: 'Dumbbells', loads: [ 2.5, 5, 7.5, 10, 12.5, 15, 20 ], unit: 'kg each', start: { male: 12.5, female: 5 }, view: { az: 1.1, el: 0.04, dist: 4.6, at: [ 0, 0.85, 0.25 ] }, startsTop: true, barR: 0.016, stick: 0.3, phases: { lower: 'Step forward, then down', pause: 'Back knee just off the floor', press: 'Push back off the front foot', hold: 'Tall, feet together' }, muscles: { quads: 1, glutes: 0.95, hams: 0.5, adductors: 0.45, calves: 0.4, gluteMed: 0.4, forearms: 0.3 }, form: { step: { label: 'Step length', min: 0.7, max: 0.9, step: 0.02, unit: '× leg', male: 0.84, female: 0.84 } }, rig: pair,
		setup( e, f ) { e.S.l = f.step * e.D.leg; e.S.w = 0.2; }, ready( e ) { const S = e.S; kneeLow( e ); for ( S.w = 0.14; S.w < 0.42; S.w += 0.015 ) if ( [ 0, 0.25, 0.5, 0.75, 1 ].every( ( p ) => { e.solve( { p } ); return e.gap( 'thigh seat', e.solid( /-kg-|shaft/ ) ) > 0.002; } ) ) break; },
		pose( e, p, { swing = 0 } = {} ) { // the left foot travels and lands before the hips go down; the right foot stays and rolls up onto its ball

			const D = e.D, S = e.S, l = S.l, t = 1 - p, go = smooth( t, 0, 0.55 ), x = D.hipX * 1.02, air = Math.sin( Math.PI * go ), front = { p: V( x, 0.07 * air, l * go ), out: 4, pitch: 14 * Math.sin( Math.PI * smooth( go, 0, 0.55 ) ) - 9 * Math.sin( Math.PI * smooth( go, 0.5, 1 ) ), free: go > 0.001 && go < 0.999 };
			const pitch = lerp( lerp( 0, 42, smooth( go, 0.2, 1 ) ), 79, smooth( t, 0.5, 0.95 ) ), back = { p: V( - x, 0, 0 ), out: 3, pitch, pole: V( - 0.05, - 0.6, 1 ).lerp( e.kneeOut( { out: 3 }, 1 ), 1 - smooth( t, 0.25, 0.6 ) ) }, B = e.ankleAt( back, 1 )[ 0 ], hz = l * 0.5 * smooth( t, 0.04, 0.85 ), low = D.thigh * 0.97 + ( S.kn ?? D.kneeFront * 0.7 );
			const y = soft( soft( lerp( over( e, 0, 0, 0, 0.997 ) + 0.02, low, smooth( t, 0.2, 1 ) ), over( e, 0, l * go - hz, front.p.y, 0.994 ) ), B.y - D.ankle + over( e, 0, hz - B.z, 0, 0.994 ) ), lean = 6 * Math.sin( Math.PI * 0.5 * t ) + 1;
			return { hips: V( - 0.03 * air, y, hz ), q: eul( lean, 0, 0 ), neck: [ - 2 ], foot: [ front, back ], hand: () => SIDES.map( ( s, i ) => ( { world: true, u: V( sg( i ) * S.w, - 1, 0.02 + swing * ( i ? - 0.035 : 0.12 ) ), w: FWD, elbow: 4 + 5 * Math.abs( swing ), palm: V( - sg( i ), 0, 0 ) } ) ), after: both };

		},
	},
	cablekick: {
		...REHAB.hipextstand, label: 'Cable glute kickback', group: 'Legs', kit: 'Cable column, ankle cuff, low step, chair', view: { az: 1.35, el: 0.06, dist: 5.0, at: [ 0, 0.9, 0.25 ] }, time: undefined, phases: { press: 'Heel back and slightly up', hold: 'Squeeze, back does not arch', lower: 'Resist the cable on the way in', pause: 'Working leg stays straight' }, muscles: { glutes: 1, hams: 0.6, gluteMed: 0.5, erectors: 0.3, abs: 0.35 }, form: { back: deg( 'Leg back', 8, 18, 15 ) },
		async rig( h, load ) { const c = await REHAB.hipextstand.rig( h, load ), g = await column( { hole: 24, pos: V( 0, 0, 1.75 ), turn: Math.PI, tool: cuff } )( h ), u = g.userData, b = K.box( { h: STEP, w: 0.2, l: 0.36 } ); g.add( c, b ); g.userData = { ...c.userData, ...u, step: b }; g.updateMatrixWorld( true ); return g; },
		setup( e, f ) { REHAB.hipextstand.setup( e, f ); const S = e.S; S.f = { ...S.f, p: S.f.p.clone().setY( STEP ) }; e.m.userData.chair.scale.y += 1.1 * STEP / e.m.userData.chair.userData.h; e.m.userData.step.position.set( S.f.p.x - 0.03, STEP / 2, S.f.p.z + 0.06 ); e.m.userData.hole = level( e, 0.12 ); S.src = source( e.m.userData.k, null, e.m.userData.hole ); }, ready: undefined,
		pose( e, p ) { const S = e.S, T = REHAB.hipextstand.pose( e, p ); T.hips.y += STEP - 0.010; T.q = eul( lerp( 6, 10, p ), 0, 0 ); T.neck = [ - 4 ]; const d = T.foot[ 0 ]; d.dir = e.thighDir( 0, lerp( 14, 10 - S.a, p ), 2 ); d.knee = 4; d.ankle = lerp( - 8, 8, p ); return { ...T, after: () => { const P = e.h.pose, a = P.at( 'foot.L' ), k = P.at( 'lowerleg01.L' ), up = k.clone().sub( a ).normalize(), c = a.clone().addScaledVector( up, 0.075 ), n = S.src.clone().sub( c ); n.addScaledVector( up, - n.dot( up ) ).normalize(); const h = e.m.userData.h; h.position.copy( c ); h.quaternion.setFromRotationMatrix( new THREE.Matrix4().makeBasis( up.clone().cross( n ), up, n ) ); h.updateMatrixWorld( true ); S.miss = reel( e.m.userData.k, null, h.userData.end.clone().applyMatrix4( h.matrixWorld ), e.m.userData.hole ); } }; },
	},
	donkeykick: {
		...FLOOR.birddog, label: 'Bent-knee hip extension on all fours', group: 'Bodyweight', still: undefined, phases: { press: 'Lift the thigh, knee stays bent', hold: 'Thigh in line, low back still', lower: 'Lower slowly', pause: 'Knee under the hip' }, muscles: { glutes: 1, hams: 0.45, erectors: 0.4, abs: 0.45, serratus: 0.3 },
		pose( e, p ) { const T = FLOOR.birddog.pose( e, 0 ), h = T.hand, S = e.S, a = 90 - Math.asin( clamp( T.foot[ 1 ].dir.y, - 1, 1 ) ) / rad - 90; const start = Math.atan2( T.foot[ 1 ].dir.z, - T.foot[ 1 ].dir.y ) / rad; T.foot[ 1 ] = { dir: e.thighDir( 1, lerp( start, - 2, smooth( p, 0, 1 ) ), 1 ), knee: lerp( S.bend, 90, p ), ankle: lerp( - 54, - 20, p ) }; return { ...T, hand: h }; },
	},
	calfraise1: {
		label: 'Single-leg calf raise', group: 'Bodyweight', kit: 'Wall', loads: none, view: { az: 1.75, el: 0.05, dist: 4.4, at: [ 0, 0.95, - 0.35 ] }, grip: false, time: { up: 1.4, hold: 3, down: 2.4, pause: 0.6 }, phases: { press: 'Rise onto the toes of one foot', hold: 'High, knee straight', lower: 'Lower slowly', pause: 'Heel touches' }, muscles: { calves: 1, soleus: 0.85, gluteMed: 0.35 }, form: { height: deg( 'Height', 18, 40, 34 ) }, rig: async () => { const w = K.wall(), g = K.group( w ); w.rotation.y = Math.PI; w.position.z = 0.05; return g; },
		setup( e, f ) { const S = e.S, P = e.h.pose; S.a = f.height; S.b = P.r( 'toe1-1.L' ).clone().sub( P.r( 'foot.L' ) ); S.z = - 0.46; },
		pose( e, p ) { const S = e.S, D = e.D, x = D.hipX * 0.6, foot = { p: V( x, 0, S.z ), out: 4, pitch: S.a * p }, A = e.ankleAt( foot, 0 )[ 0 ], hz = A.z + 0.012, hips = V( x * 0.35, A.y + Math.sqrt( ( D.leg * 0.997 ) ** 2 - 0.0016 - ( hz - A.z ) ** 2 ), hz ); return { hips, q: eul( 2, 0, 0 ), neck: [ 2 ], foot: [ foot, { dir: e.thighDir( 1, 6, 1 ), knee: 62, ankle: - 8 } ], hand: () => SIDES.map( ( s, i ) => ( { p: V( hips.x + sg( i ) * D.shX * 1.1, D.stand + D.trunk * 0.98, 0 ), flat: V( 0, 0, - 1 ), d: UP, pole: V( sg( i ) * 0.5, - 1, - 0.1 ), scap: [ 0, 0 ] } ) ) }; },
	},
	// ---- trunk
	curlup: {
		label: 'Curl-up', group: 'Core', kit: 'Mat', loads: none, view: { az: 1.05, el: 0.16 }, grip: false, time: { up: 1.4, hold: 1.5, down: 2, pause: 0.6 }, phases: { press: 'Lift the shoulder blades', hold: 'Hold 1 or 2 seconds', lower: 'Lower slowly', pause: 'Knees bent, feet flat' }, muscles: { abs: 1, obliques: 0.6 }, form: { lift: deg( 'Curl', 18, 36, 30 ) }, rig: matRig,
		setup( e, f ) { const S = e.S, T = S.T = supine( e, MAT, 0, 0.05 ); S.a = f.lift; S.K = [ [ 0.06, - 0.10, 0.5, 1.2, 0.1, 0.15, 0.2 ], [ 0.06, - 0.13, 0.5, 1.2, 0.1, 0.15, 0.2 ] ]; /* for each arm: how far across, how far up, the lean of the fingers, the elbow's way out, the tilt of the palm (2), how far the elbow stays off the ribs */ S.h = [ 0.05, 0.09 ]; S.fz = T.hips.z + hook( e, T.hips.y, 90, MAT ); lieDown( e, O ); S.y = [ 0, 0, 0 ]; },
		ready( e ) { const S = e.S; for ( const j of [ 1, 2 ] ) S.y[ j ] = e.press( ( x ) => { S.y[ j ] = x; }, - 0.05, 0.08, 'seat', { p: j / 2, o: O, sink: 0.010 } ); const chest = [ 'back', 'backL', 'backR' ], f = ( s ) => [ 'palm', 'f2', 'f3', 'f4', 'f5' ].map( ( k ) => k + s ); for ( const [ i, t, on ] of [ [ 0, 'L', chest ], [ 1, 'R', [ ...chest, 'foreL', ...f( 'L' ) ] ] ] ) S.h[ i ] = e.root( ( x ) => { S.h[ i ] = x; e.solve( { p: 0 } ); return Math.min( e.over( f( t ), on ) + 0.003, e.over( [ `fore${ t }` ], on ) + 0.008 ); }, - 0.05, 0.2 ); }, // each arm comes down until its hand or forearm rests
		pose( e, p ) { // arms crossed on the chest, the right over the left

			const S = e.S, T = S.T, t = smooth( p, 0, 1 ); return { hips: T.hips.clone().add( V( 0, through( S.y ?? [ 0, 0, 0 ], p ), 0 ) ), q: T.q, spine: [ lerp( 2, S.a, t ) ], neck: [ lerp( S.neck ?? 6, 8, t ) ], foot: SIDES.map( ( s, i ) => ( { p: V( sg( i ) * 0.12, MAT, S.fz ), out: 5, pole: V( sg( i ) * 0.06, 1.6, 0.4 ) } ) ), hand: () => { const P = e.h.pose, K = S.K, top = P.rot( 'spine01' ), c = P.at( 'upperarm01.L' ).clone().add( P.at( 'upperarm01.R' ) ).multiplyScalar( 0.5 ); return SIDES.map( ( s, i ) => ( { p: V( - sg( i ) * K[ i ][ 0 ], K[ i ][ 1 ], e.D.chest * 0.55 + S.h[ i ] ).applyQuaternion( top ).add( c ), flat: V( - sg( i ) * K[ i ][ 4 ], K[ i ][ 5 ], 1 ).normalize().applyQuaternion( top ), d: V( - sg( i ), K[ i ][ 2 ], 0 ).applyQuaternion( top ), pole: V( sg( i ) * Math.cos( K[ i ][ 3 ] ), - Math.sin( K[ i ][ 3 ] ), K[ i ][ 6 ] ).applyQuaternion( top ), scap: [ 0, 8 ], reach: 0.999 } ) ); } };

		},
	},
	reversecrunch: {
		label: 'Reverse crunch', group: 'Core', kit: 'Mat', loads: none, view: { az: 1.05, el: 0.14 }, grip: false, time: { up: 1.6, hold: 0.8, down: 2.4, pause: 0.5 }, phases: { press: 'Roll the hips off the mat', hold: 'Knees towards the head', lower: 'Roll down slowly', pause: 'Knees over the hips' }, muscles: { abs: 1, obliques: 0.75, hipFlexors: 0.6 }, form: { lift: deg( 'Pelvis roll', 18, 40, 32 ) }, rig: matRig,
		setup( e, f ) { const S = e.S, T = S.T = supine( e, MAT, 0, 0.12 ); S.a = f.lift; lieDown( e, O ); S.up = [ 0, 0, 0 ]; },
		ready( e ) { const S = e.S; e.solve( { p: 0 } ); S.c = e.h.pose.at( 'spine01' ).clone(); for ( const j of [ 1, 2 ] ) S.up[ j ] = e.press( ( x ) => { S.up[ j ] = x; }, - 0.05, 0.08, 'back', { p: j / 2, o: O, sink: 0.010 } ); },
		pose( e, p ) { // the upper back stays where it is; the pelvis rolls up towards the ribs

			const S = e.S, T = S.T, D = e.D, r = S.a * smooth( p, 0, 1 ), q = T.q.clone().multiply( eul( - r, 0, 0 ) ), sh = V( 0, D.trunk, 0 ).applyQuaternion( T.q ).add( T.hips ), y = V( sh.x, MAT, sh.z ), R = { hips: T.hips.clone(), q, spine: [ r ], neck: [ S.neck ?? 6 ], foot: SIDES.map( ( s, i ) => ( { dir: e.thighDir( i, lerp( 90, 98, p ), 2 ), knee: 90, ankle: - 8 } ) ), hand: () => SIDES.map( ( s, i ) => ( { p: V( sg( i ) * ( D.shX + D.arm * 0.30 ), MAT, y.z + D.arm * 0.84 ), flat: UP, d: V( sg( i ) * 0.2, 0, 1 ), pole: V( sg( i ), 0.15, - 0.4 ) } ) ) };
			if ( S.c ) for ( let n = 0; n < 3; n ++ ) { e.settle( R ); R.hips.add( S.c.clone().add( V( 0, through( S.up, p ), 0 ) ).sub( e.h.pose.at( 'spine01' ) ).setX( 0 ) ); } return R;

		},
	},
	russiantwist: {
		label: 'Russian twist', group: 'Core', kit: 'Mat, medicine ball', loads: none, cycle: true, period: 3.6, view: { az: 0.7, el: 0.14 }, grip: false, phases: { press: 'Turn the shoulders to one side', hold: 'Lead with the shoulders', lower: 'Back through the middle', pause: 'Long spine, lean back a little' }, muscles: { obliques: 1, abs: 0.85, hipFlexors: 0.5, erectors: 0.3 }, form: { turn: deg( 'Turn', 20, 40, 34 ), lean: deg( 'Lean back', 30, 45, 36 ) }, rig: async () => { const g = await matRig(), b = K.ball( { r: 0.105 } ); g.add( b ); g.userData.b = b; return g; },
		setup( e, f ) { const S = e.S, D = e.D; S.r = 0.105; S.tw = f.turn; S.a = f.lean; S.y = D.under; S.z = - 0.25; e.period = 3.6; },
		ready( e ) { const S = e.S; S.y = e.press( ( x ) => { S.y = x; }, 0.04, 0.2, 'seat', { p: 0, o: O, sink: 0.012 } ); },
		pose( e, p ) { // pelvis and feet stay still; the ribs carry the arms and the ball round

			const S = e.S, D = e.D, w = Math.sin( 2 * Math.PI * p ), tw = S.tw * w, hips = V( 0, MAT + S.y, S.z ), fz = hips.z + hook( e, hips.y, 92, MAT );
			return { hips, q: eul( - S.a, 0, 0 ), spine: [ 9, 0, tw ], neck: [ 12, - tw * 0.1 ], foot: SIDES.map( ( s, i ) => ( { p: V( sg( i ) * 0.12, MAT, fz ), out: 5, pole: V( sg( i ) * 0.06, 1.6, 0.5 ) } ) ), hand: () => { const P = e.h.pose, top = P.rot( 'spine01' ), c = P.at( 'upperarm01.L' ).clone().add( P.at( 'upperarm01.R' ) ).multiplyScalar( 0.5 ), C = c.add( V( w * 0.03, - 0.12, D.chest * 0.5 + 0.30 ).applyQuaternion( top ) ), b = e.m.userData.b; b.position.copy( C ); b.quaternion.copy( top ); b.updateMatrixWorld( true ); return SIDES.map( ( s, i ) => { const n = V( sg( i ), - 0.1, - 0.12 ).normalize().applyQuaternion( top ); return { p: C.clone().addScaledVector( n, S.r ), flat: n, d: V( 0, 0.5, 1 ).applyQuaternion( top ), ball: true, pole: V( sg( i ) * 0.55, - 1, - 0.1 ).applyQuaternion( top ), scap: [ 0, 5 ], reach: 0.999 }; } ); } };

		},
	},
};
