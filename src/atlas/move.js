// One solver for every exercise. An exercise says where the body touches the world (feet, seat, hands on a bar) and which way the trunk
// goes; this file turns that into a skeleton, puts the equipment in the hands, and reads the joint angles back the way a clinic would.
import * as THREE from 'three';
import { eul, between } from '../humans/pose.js';
import { hit } from './kit.js';
import { Exercise, swivel } from '../humans/exercise.js';
import { PALM } from '../humans/grip.js';
import { skinOf, sitting } from '../humans/skin.js';
import { Solid } from './contact.js';
import { soleOf } from '../humans/shoes.js';
import { Hands, BENDS } from '../humans/fingers.js';

export const V = ( x = 0, y = 0, z = 0 ) => new THREE.Vector3( x, y, z ), rad = Math.PI / 180, lerp = THREE.MathUtils.lerp, clamp = THREE.MathUtils.clamp, SIDES = [ 'L', 'R' ];
export { eul, between };
const X = V( 1, 0, 0 ), UP = V( 0, 1, 0 ), ss = ( x, a, b ) => THREE.MathUtils.smoothstep( x, a, b ), Q = () => new THREE.Quaternion();
export const smooth = ss;
/** Direction in the sagittal plane: 0 = up, 90 = forward, 180 = down. */
export const sag = ( deg, x = 0 ) => V( x, Math.cos( deg * rad ), Math.sin( deg * rad ) ).normalize();

/** Which joint range is normal for a healthy adult. Degrees. Sources: Boone and Azen 1979 (PMID 457719), Soucie 2011 (PMID 21070485) and, for the shoulder blade, McClure 2001 (PMID 11408911). */
export const LIMITS = { hipFlex: [ - 25, 138 ], hipAbd: [ - 30, 50 ], knee: [ - 6, 155 ], ankle: [ - 58, 32 ], elbow: [ - 6, 152 ], elev: [ - 5, 182 ], wristExt: [ - 75, 80 ], wristDev: [ - 25, 40 ], lumbar: [ - 30, 45 ] };

export class Move extends Exercise {

	constructor( human, spec, rig, form = {}, tape = null ) {

		super( human, rig, { barR: rig?.userData?.d?.[ 0 ]?.userData?.r ?? spec.barR ?? 0.0145, palm: spec.palm ?? 0.88 } ); this.X = spec; this.form = form; this.stick = spec.stick; this.startsTop = spec.startsTop ?? false; this.cycle = spec.cycle; this.setHands(); this.thumb = form.thumb ?? 'around';
		const P = human.pose, r = ( n ) => P.r( n ), len = ( a, b ) => r( a ).distanceTo( r( b ) ), f = r( 'foot.L' ), t = r( 'toe1-1.L' );
		this.D = { hipX: r( 'upperleg01.L' ).x, thigh: len( 'upperleg01.L', 'lowerleg01.L' ), shank: len( 'lowerleg01.L', 'foot.L' ), ankle: f.y, foot: Math.hypot( t.x - f.x, t.z - f.z ), shX: r( 'upperarm01.L' ).x, upper: len( 'upperarm01.L', 'lowerarm01.L' ), fore: len( 'lowerarm01.L', 'wrist.L' ), hand: this.hand[ 0 ].len, trunk: r( 'upperarm01.L' ).y - r( 'upperleg01.L' ).y, hipY: r( 'upperleg01.L' ).y, headTop: this.h.body.height - r( 'upperleg01.L' ).y, H: this.h.body.height / 1.8 };
		this.D.leg = this.D.thigh + this.D.shank; this.D.arm = this.D.upper + this.D.fore; this.D.stand = this.D.ankle + this.D.leg * 0.998;
		// how thick this body is, read off its own skin: the distance from the joints to whatever they lie on
		const hy = this.D.hipY, worn = [ 'body', 'crew', 'tank', 'short', 'tights' ].map( ( n ) => ( human.fitted?.[ n ] ?? human.meshes[ n ]?.geometry )?.attributes.position ).filter( Boolean ); let pos; const zone = ( y0, y1, x0, x1, pick, from ) => { let o = 0; for ( pos of worn ) for ( let i = 0; i < pos.count; i ++ ) { const y = pos.getY( i ), x = pos.getX( i ); if ( y > y0 && y < y1 && x > x0 && x < x1 ) o = Math.max( o, pick( i ) - from ); } return o; };
		const h0 = r( 'upperleg01.L' ), s1 = r( 'spine01' ), k0 = r( 'lowerleg01.L' );
		this.D.butt = zone( hy - 0.10, hy + 0.08, 0.02, 0.12, ( i ) => - pos.getZ( i ), - h0.z ) + 0.004; this.D.back = zone( s1.y - 0.10, s1.y + 0.02, - 0.1, 0.1, ( i ) => - pos.getZ( i ), - h0.z ) + 0.004; this.D.chest = zone( s1.y - 0.16, s1.y + 0.02, - 0.16, 0.16, ( i ) => pos.getZ( i ), h0.z ) + 0.004; this.D.hipSide = zone( hy - 0.08, hy + 0.06, 0, 0.3, ( i ) => pos.getX( i ), 0 ) + 0.004; this.D.under = human.body.thigh; this.D.kneeFront = zone( k0.y - 0.05, k0.y + 0.05, 0, 0.25, ( i ) => pos.getZ( i ), k0.z ) + 0.003; this.D.calf = zone( k0.y - 0.18, k0.y - 0.06, 0, 0.25, ( i ) => - pos.getZ( i ), - k0.z ) + 0.003;
		this.skin = skinOf( human ); this.D.under = sitting( human ).under; this.D.palm = this.flatHand( 0 ).palm;
		if ( human.hair ) human.hair.backZ = undefined;
		this.S = {}; this.tape = tape; if ( spec.grip !== false ) this.wrap( { thumb: this.thumb } ); spec.setup?.( this, form, rig ); spec.ready?.( this, form, rig ); if ( spec.straight ) this.tauten(); this.aside(); if ( tape?.play && tape.at !== tape.play.length ) throw new Error( 'fits' ); this.tape = null; this.tail();

	}

	// ------------------------------------------------------------------ building blocks for the exercise files
	/** Feet side by side: stance is the ankle spacing in shoulder widths. z: where the ankles stand. */
	plant( { stance = 1, toes = 10, z = 0, y = 0, x = 0 } = {} ) { return SIDES.map( ( s, i ) => ( { p: V( x + ( i ? - 1 : 1 ) * this.D.shX * stance, y, z ), out: toes } ) ); }
	/** Bent under load, the knee tracks over the foot. Finds the pole that keeps it there for a foot standing wider than the hip. */
	track( feet ) {

		const aim = ( k ) => { feet.forEach( ( f, i ) => { f.pole = this.kneeOut( f, i ); f.pole.x += ( i ? - 1 : 1 ) * k; } ); let w = 0; for ( const p of [ 0, 0.3 ] ) { this.solve( { p } ); w += this.angles().L.kneeLine; } return w; };
		let lo = - 0.4, hi = 0.8; for ( let n = 0; n < 12; n ++ ) { const k = ( lo + hi ) / 2; if ( aim( k ) < 0 ) lo = k; else hi = k; } return feet;

	}
	/** Knees point where the toes point. */
	kneeOut( f, i, up = 0.6 ) { const t = ( f.out ?? 0 ) * rad, sg = i ? - 1 : 1; return V( sg * Math.sin( t ) * 1.2, up, Math.cos( t ) * 1.2 ); }
	/** Hip position (y, z) from knee and shoulder points in the sagittal plane: hips always behind. */
	hipBetween( knee, shoulder, b = this.D.trunk ) { const a = this.D.thigh, d = V().subVectors( shoulder, knee ).setX( 0 ), L = Math.min( d.length(), ( a + b ) * 0.9995 ); d.normalize(); const c = ( a * a + L * L - b * b ) / ( 2 * a * L ), n = V( 0, d.z, - d.y ); if ( n.z > 0 ) n.negate(); return knee.clone().setX( 0 ).addScaledVector( d, a * c ).addScaledVector( n, a * Math.sqrt( Math.max( 0, 1 - c * c ) ) ); }
	/** Standing on both feet, trunk leaning this far with this knee bend, balanced so that the point `over` (trunk frame, from the hips) is above z. */
	lean( { lean, knee = 5, over = V( 0, this.D.trunk, 0 ), z = 0.05, ankleZ = 0, spread = 0 } ) {

		const { thigh: a, shank: b } = this.D, o = over.clone().applyQuaternion( eul( lean, 0, 0 ) ); let lo = - 30, hi = 45, hip, s = 0;
		for ( let n = 0; n < 24; n ++ ) { s = ( lo + hi ) / 2; const k = V( 0, Math.cos( s * rad ) * b, ankleZ + Math.sin( s * rad ) * b ), t = ( s - knee ) * rad; hip = k.add( V( 0, Math.cos( t ) * a, Math.sin( t ) * a ) ); if ( hip.z + o.z < z ) lo = s; else hi = s; }
		const L = hip.clone().setZ( hip.z - ankleZ ).length(), y = Math.sqrt( Math.max( 0.01, L * L - spread * spread ) ); hip.multiplyScalar( 1 ); hip.y *= y / L; hip.y += this.D.ankle; return { hip, shank: s };

	}
	/** A squat: hips at height y, trunk leaning ratio x the shin angle, point `over` held above z. */
	squat( { y, ratio = 1, over = V( 0, this.D.trunk, 0 ), z = 0.05, foot, add = 0 } ) {

		const D = this.D, A = V( foot.p.x, foot.p.y + D.ankle, foot.p.z ), t = ( foot.out + 9 ) * rad, out = V( Math.sin( t ), 0, Math.cos( t ) ); let lo = - 8, hi = 60, r;
		for ( let n = 0; n < 24; n ++ ) { const a = ( lo + hi ) / 2, o = over.clone().applyQuaternion( eul( a * ratio + add, 0, 0 ) ), S = V( D.hipX, y, z - o.z ), d = A.clone().sub( S ), L = Math.min( d.length(), D.leg * 0.9994 ); d.normalize(); const k = ( D.thigh ** 2 + L * L - D.shank ** 2 ) / ( 2 * D.thigh * L ), side = out.clone().addScaledVector( d, - out.dot( d ) ).normalize(), knee = S.clone().addScaledVector( d, D.thigh * k ).addScaledVector( side, D.thigh * Math.sqrt( Math.max( 0, 1 - k * k ) ) ); r = { lean: a * ratio + add, hip: V( 0, y, S.z ), knee, shank: Math.atan2( knee.z - A.z, knee.y - A.y ) / rad }; if ( a < r.shank ) lo = a; else hi = a; } return r;

	}
	/** Lowest hip height for this squat at which the thigh is `below` metres past level. */
	bottom( o, below = 0.004 ) { let lo = this.D.ankle + 0.12, hi = this.D.stand; for ( let n = 0; n < 20; n ++ ) { const y = ( lo + hi ) / 2; if ( this.squat( { ...o, y } ).knee.y > y + below ) lo = y; else hi = y; } return hi; }
	/** Hip height standing on these feet. */
	tall( foot, soft = 0.997 ) { return foot.p.y + this.D.ankle + Math.sqrt( ( this.D.leg * soft ) ** 2 - ( Math.abs( foot.p.x ) - this.D.hipX ) ** 2 ); }
	/** Direction of the upper arm in the trunk's frame: elevation from hanging, plane 0 = out to the side, 30 = scapular plane, 90 = straight ahead. */
	arm( i, elev, plane = 30 ) { const sg = i ? - 1 : 1, e = elev * rad, p = plane * rad; return V( sg * Math.sin( e ) * Math.cos( p ), - Math.cos( e ), Math.sin( e ) * Math.sin( p ) ); }
	thighDir( i, flex, abd = 0 ) { const sg = i ? - 1 : 1, f = flex * rad, a = abd * rad; return V( sg * Math.sin( a ), - Math.cos( a ) * Math.cos( f ), Math.cos( a ) * Math.sin( f ) ); }
	/** Straight arms at this elevation, standing upright: where the shoulder joint and the grip really end up, measured from the hips. */
	probe( elev, plane, { elbow = 2, scap = [ 0, 0 ] } = {} ) {

		const hx = V( 0, 1, 0 ), hand = SIDES.map( ( s, i ) => ( { u: this.arm( i, elev, plane ), w: elev > 90 ? V( 0, 0, 1 ) : V( 0, 0, 1 ), elbow, palm: V( i ? 1 : - 1, 0, 0 ), scap } ) ); this.settle( { hips: hx, q: eul( 0, 0, 0 ), foot: SIDES.map( () => ( { dir: V( 0, - 1, 0 ) } ) ), arms: hand } );
		const S = this.h.pose.at( 'upperarm01.L' ).clone().sub( hx ), W = this.h.pose.at( 'wrist.L' ).clone().sub( hx ); return { S, W, G: this.held[ 0 ].p.clone().sub( hx ), L: this.held[ 0 ].p.clone().sub( hx ).distanceTo( S ), len: Math.hypot( S.y, S.z ), tip: Math.atan2( S.z, S.y ) / rad };

	}
	/** Arms that hang from a bar hang straight: lengthen the reach at both ends of the lift until the hands would just leave it. */
	tauten() { for ( const [ k, p ] of [ [ 'k0', 0 ], [ 'k1', 1 ] ] ) { this.S[ k ] = 0.9; for ( let st = 0.008; st > 0.0004; ) { this.S[ k ] += st; this.solve( { p } ); if ( this.slack > 0.0012 ) { this.S[ k ] -= st; st /= 2; } if ( this.S[ k ] > 1.06 ) break; } } this.S.km = 0; for ( let n = 0; n < 20; n ++ ) { if ( [ 0.12, 0.25, 0.37, 0.5, 0.62, 0.75, 0.88 ].every( ( p ) => { this.solve( { p } ); return this.slack < 0.004; } ) ) break; this.S.km += 0.0015; } }
	/** Straight arms at moment p: set( x ) moves the body away from the hands until the elbow keeps only its natural angle, or the wrist is bent back as far as it should go. Gives the x that does it. */
	long( set, a, b, p = 1 ) { return this.root( ( x ) => { set( x ); this.solve( { p } ); return this.reading( () => { const q = this.angles().R; return Math.max( 14 - q.elbow, q.wristExt - 78 ) / 1000; } ); }, a, b, 18 ); }
	/** What the camera has to hold: every joint and grip through the whole rep. */
	frame() { const b = new THREE.Box3(); for ( const p of this.X.quick ? Array.from( { length: 25 }, ( _, k ) => k / 24 ) : [ 0, 0.25, 0.5, 0.75, 1 ] ) { this.solve( { p } ); this.h.pose.p.forEach( ( v ) => b.expandByPoint( v ) ); if ( this.X.quick ) b.expandByPoint( this.h.pose.at( 'head' ).clone().add( V( 0, 0.19, 0 ) ) ); for ( const h of this.held ) if ( h?.p ) b.expandByPoint( h.p ); } b.expandByPoint( this.h.pose.at( 'head' ).clone().add( V( 0, 0.19, 0 ) ) ); b.min.y = Math.min( b.min.y, 0 ); const c = b.getCenter( V() ), s = b.getSize( V() ); return { at: c, h: s.y, w: Math.max( s.x, s.z ), r: s.length() / 2 }; }
	/** A point fixed in the trunk ({x, y, z} from the hips, standing) after leaning. */
	on( hips, lean, v ) { return v.clone().applyQuaternion( eul( lean, 0, 0 ) ).add( hips ); }

	/** Put a dumbbell or handle (its grip at the local origin along X) into hand i, or a bar across both. */
	carry( o, i, turn ) { const h = this.held[ i ]; o.position.copy( h.p ); if ( turn ) o.quaternion.copy( turn ); else { const a = i ? h.a.clone().negate() : h.a, y = V( 0, 1, 0 ); if ( Math.abs( a.y ) > 0.95 ) y.set( 0, 0, 1 ); o.quaternion.copy( between( X, V( 0, 1, 0 ), a, y ) ); } o.updateMatrixWorld( true ); }

	// ------------------------------------------------------------------ this body's own skin against a surface
	/** Lowest point of these parts of the posed skin above the plane through o with normal n (metres, minus = inside). parts: 'seat back fore'. */
	low( parts, n, o, side ) { return this.reading( () => this.lowNow( parts, n, o, side ) ); }
	lowNow( parts, n = UP, o = null, side = 'LR' ) {

		const P = this.h.pose, v = V(); let d = 9; const o0 = o ? o.dot( n ) : 0;
		for ( const r of parts.split( ' ' ) ) for ( const k of [ r, ...[ ...side ].map( ( s ) => r + s ) ] ) for ( const w of this.skin[ k ] ?? [] ) { let h = 0; for ( const { b, x, v: q } of w ) h += x * ( v.copy( q ).applyQuaternion( P.q[ b ] ).add( P.p[ b ] ).dot( n ) ); if ( h < d ) d = h; }
		return d - o0;

	}
	/** Lay the trunk on a surface: hips and shoulder blades both touch it, pressed in as far as padding gives. Moves T.hips along n and turns T.q. seat: also a seat to sit on, { o, n }. on: measure against this solid (padding is rarely flat) instead of the plane. */
	rest( T, { o, n, on, sink = 0.010, blades = sink, seat, sit = 0.018, arms, spine, knee = 90, flex = 20, at } ) {

		const t = V( 0, n.z, - n.y ); for ( let k = 0; k < 12; k ++ ) { // t runs down the pad, towards the feet or the seat

			if ( at === undefined ) this.settle( { hips: T.hips, q: T.q, spine, foot: SIDES.map( ( s, i ) => ( { dir: seat && flex === 20 ? V( ( i ? - 1 : 1 ) * 0.2, 0, 1 ).applyQuaternion( T.q.clone().invert() ) : this.thighDir( i, flex ), knee } ) ), arms } ); else this.solve( { p: at } );
			const far = ( parts, s, n, o ) => { const g = s ? this.gap( parts, s ) : 0.05; return g < 0.049 ? g : this.low( parts, n, o ); }, a = far( 'seat loin', on, n, o ) + sink, b = far( 'blades', on, n, o ) + blades, turn = clamp( ( b - a ) / ( this.D.trunk * 0.72 ), - 0.12, 0.12 ); T.hips.addScaledVector( n, - a ); T.q.premultiply( Q().setFromAxisAngle( X, - turn ) );
			if ( seat ) { const c = far( seat.parts ?? 'seat thigh', seat.on, seat.n, seat.o ) + sit; T.hips.addScaledVector( t, - c / t.dot( seat.n ) ); if ( Math.abs( c ) > 0.0008 ) continue; } if ( Math.abs( a ) < 0.0008 && Math.abs( b ) < 0.0012 ) break;

		}
		T.lean = Math.atan2( V( 0, 1, 0 ).applyQuaternion( T.q ).z, V( 0, 1, 0 ).applyQuaternion( T.q ).y ) / rad; return T;

	}
	/** The same for a round bar: distance from these parts of the skin to its surface. c: a point on its axis, a: the axis, r: its radius. */
	round( parts, c, a, r, side ) { return this.reading( () => this.roundNow( parts, c, a, r, side ) ); }
	roundNow( parts, c, a, r, side = 'LR' ) { const P = this.h.pose, v = V(), s = V(); let d = 9; for ( const n of parts.split( ' ' ) ) for ( const k of [ n, ...[ ...side ].map( ( x ) => n + x ) ] ) for ( const w of this.skin[ k ] ?? [] ) { s.set( 0, 0, 0 ); for ( const { b, x, v: q } of w ) s.addScaledVector( v.copy( q ).applyQuaternion( P.q[ b ] ).add( P.p[ b ] ), x ); s.sub( c ); const h = s.addScaledVector( a, - s.dot( a ) ).length(); if ( h < d ) d = h; } return d - r; }
	/** Distance from these parts of the skin to a box whose top is at height y and whose front face is at z (it reaches back from there); minus = inside. */
	edge( parts, y, z ) { return this.reading( () => this.edgeNow( parts, y, z ) ); }
	edgeNow( parts, y, z ) { const skin = skinOf( this.h, 700 ) /* a corner slips between points a few centimetres apart */, P = this.h.pose, v = V(), s = V(); let d = 9; for ( const n of parts.split( ' ' ) ) for ( const k of [ n, n + 'L', n + 'R' ] ) for ( const w of skin[ k ] ?? [] ) { s.set( 0, 0, 0 ); for ( const { b, x, v: q } of w ) s.addScaledVector( v.copy( q ).applyQuaternion( P.q[ b ] ).add( P.p[ b ] ), x ); if ( s.y < y + 0.05 && s.z < z + 0.05 ) { const u = s.y - y, f = s.z - z, h = u > 0 && f > 0 ? Math.hypot( u, f ) : Math.max( u, f ); if ( h < d ) d = h; } } return d; }
	/** Sit T.hips down on a seat: legs forward, buttocks and thighs pressed in by `sit`. */
	perch( T, on, sit = 0.018, at, parts = 'seat thigh' ) { for ( let k = 0; k < 6; k ++ ) { if ( at === undefined ) this.settle( { hips: T.hips, q: T.q, foot: SIDES.map( ( s, i ) => ( { dir: V( ( i ? - 1 : 1 ) * 0.2, 0, 1 ).applyQuaternion( T.q.clone().invert() ), knee: 90 } ) ) } ); else this.solve( { p: at } ); const c = this.gap( parts, on ) + sit; T.hips.y -= c; if ( Math.abs( c ) < 0.0008 ) break; } return T; }
	/** Fitting a body to its equipment asks for the same distances every time the same default is set up. fits.js holds those readings, to a hundredth of a millimetre, so that they need not be measured again; anything else is measured. */
	reading( measure ) { const t = this.tape; if ( t?.play ) { if ( t.at >= t.play.length ) throw new Error( 'fits' ); return t.play[ t.at ++ ] / 1e5; } const v = Math.round( measure() * 1e5 ); t?.rec?.push( v ); return v / 1e5; }
	/** Height of these parts of the skin above other parts of the same body, where one is over the other: a head on a forearm, a hand on a thigh. */
	over( parts, under ) { return this.reading( () => this.overNow( parts, under ) ); }
	overNow( parts, under ) {

		const P = this.h.pose, v = V(), s = V(), top = new Map(), G = 0.02; let gap = 0.3; const each = ( key, f ) => { for ( const w of this.skin[ key ] ?? [] ) { s.set( 0, 0, 0 ); for ( const { b, x: a, v: o } of w ) s.addScaledVector( v.copy( o ).applyQuaternion( P.q[ b ] ).add( P.p[ b ] ), a ); f( Math.round( s.x / G ), Math.round( s.z / G ), s.y ); } };
		for ( const key of under ) each( key, ( i, j, y ) => { for ( let a = - 1; a < 2; a ++ ) for ( let b = - 1; b < 2; b ++ ) { const k = ( i + a ) * 1000 + j + b; if ( y > ( top.get( k ) ?? 0 ) ) top.set( k, y ); } } );
		for ( const key of parts ) each( key, ( i, j, y ) => { const t = top.get( i * 1000 + j ); if ( t ) gap = Math.min( gap, y - t ); } ); return gap;

	}
	/** The same along any direction n: how far these parts are clear of the others, where one is in front of the other ( minus = pressed in ). A palm on a thigh, a foot on a calf. */
	clear( parts, under, n ) {

		return this.reading( () => {

			const P = this.h.pose, G = 0.014, u = V( n.y, n.z, n.x ).cross( n ).normalize(), w = n.clone().cross( u ).normalize(), v = V(), s = V(), top = new Map(); let gap = 0.3; const each = ( key, f ) => { for ( const k of [ key, `${ key }L`, `${ key }R` ] ) for ( const p of this.skin[ k ] ?? [] ) { s.set( 0, 0, 0 ); for ( const { b, x: a, v: o } of p ) s.addScaledVector( v.copy( o ).applyQuaternion( P.q[ b ] ).add( P.p[ b ] ), a ); f( Math.round( s.dot( u ) / G ), Math.round( s.dot( w ) / G ), s.dot( n ) ); } };
			for ( const key of under ) each( key, ( i, j, y ) => { for ( let a = - 1; a < 2; a ++ ) for ( let b = - 1; b < 2; b ++ ) { const k = ( i + a ) * 1000 + j + b; if ( y > ( top.get( k ) ?? - 9 ) ) top.set( k, y ); } } );
			for ( const key of parts ) each( key, ( i, j, y ) => { const t = top.get( i * 1000 + j ); if ( t !== undefined ) gap = Math.min( gap, y - t ); } ); return gap;

		} );

	}
	/** The body is never inside itself. A free arm that would pass through the hips, the trunk or a thigh swings that much wider ( `wide`, one angle for each of a few moments ), and a finger of a hand laid on the body lifts until it lies on the skin ( `lift` ). Measured on this body, for every exercise, once it is set up. */
	aside() {

		const loop = !! ( this.cycle || this.X.quick ), n = loop ? 48 : 8, at = Array.from( { length: n + ( loop ? 0 : 1 ) }, ( _, k ) => k / n ), parts = [ 'palm', 'thumb', 'f2', 'f3', 'f4', 'f5' ], blank = ( v ) => SIDES.map( () => at.map( v ) ); this.apart = null; if ( this.X.touch === 'self' ) return;
		const see = ( j, i, l = parts ) => { this.solve( { p: at[ j ] } ); return this.sunk( i, l ); }, bad = ( j, i ) => { const d = see( j, i ); return d > 0.005; };
		if ( ! this.reading( () => { let on = 0; at.forEach( ( _, j ) => { this.solve( { p: at[ j ] } ); if ( this.sunk( 0, parts ) > 0.005 || this.sunk( 1, parts ) > 0.005 ) on = 1e-5; } ); return on; } ) ) return;
		const A = { loop, n, wide: blank( () => 0 ), lift: blank( () => [ 0, 0, 0, 0, 0 ] ) }, free = blank( () => false ); for ( const i of [ 0, 1 ] ) for ( const j of at.keys() ) {

			this.apart = null; free[ i ][ j ] = this.reading( () => { const b = bad( j, i ); return ( ! b || this.laid[ i ] && ! this.mine[ i ] ? 0 : this.freed[ i ] ? 1 : 2 ) * 1e-5; /* a hand flat on a surface keeps all five digits there */ } ) * 1e5; const how = Math.round( free[ i ][ j ] ); if ( ! how ) continue; this.apart = A;
			if ( how === 1 ) A.wide[ i ][ j ] = this.reading( () => { let best = 9, a = 0; for ( let x = 0; x <= 46; x += 2 ) { A.wide[ i ][ j ] = x * rad; const d = see( j, i ); if ( d < best - 0.0005 ) { best = d; a = x * rad; } if ( d < 0.001 ) break; } A.wide[ i ][ j ] = 0; return a; } );
			else for ( let k = 0; k < 5; k ++ ) { const r = parts[ k + 1 ]; A.lift[ i ][ j ][ k ] = this.reading( () => { let best = 9, a = 0; for ( let x = 0; x <= 34; x += 2 ) { A.lift[ i ][ j ][ k ] = x * rad; const d = see( j, i, [ r ] ); if ( d < best - 0.0005 ) { best = d; a = x * rad; } if ( d < 0.002 ) break; } A.lift[ i ][ j ][ k ] = 0; return a; } ); }

		}
		// in good time before and after, so that an arm goes round the leg instead of jumping aside
		const soft = ( l, get, put ) => { const m = l.length, v = l.map( get ), of = ( j ) => loop ? v[ ( j + m ) % m ] : v[ clamp( j, 0, m - 1 ) ]; l.forEach( ( _, j ) => put( j, Math.max( v[ j ], ( of( j - 1 ) + of( j + 1 ) ) * 0.3 + v[ j ] * 0.4 ) ) ); };
		for ( const i of [ 0, 1 ] ) { soft( A.wide[ i ], ( x ) => x, ( j, x ) => { A.wide[ i ][ j ] = x; } ); for ( let k = 0; k < 5; k ++ ) soft( A.lift[ i ], ( x ) => x[ k ], ( j, x ) => { A.lift[ i ][ j ][ k ] = x; } ); } this.apart = A;

	}
	/** Between the measured moments, without a corner in the path. */
	between( l, p, get = ( x ) => x ) { const { n, loop } = this.apart, m = l.length, t = loop ? ( ( p % 1 ) + 1 ) % 1 * n : clamp( p, 0, 1 ) * n, j = Math.min( Math.floor( t ), loop ? m - 1 : m - 2 ), f = t - j, at = ( k ) => get( loop ? l[ ( k + m ) % m ] : l[ clamp( k, 0, m - 1 ) ] ), a = at( j ), b = at( j + 1 ), s = ( x, y, z ) => { const u = y - x, w = z - y; return u * w <= 0 ? 0 : 2 * u * w / ( u + w ); }, u = s( at( j - 1 ), a, b ), w = s( a, b, at( j + 2 ) ); return a + ( ( ( 2 * a - 2 * b + u + w ) * f + ( 3 * b - 3 * a - 2 * u - w ) ) * f + u ) * f; }
	/** How deep these parts of hand i are in the athlete's own hips, trunk or thighs ( metres, 0 = clear ), by the skin and which way it faces. */
	sunk( i, parts ) { const s = SIDES[ i ], fine = this.skin; return this.inside( ( put ) => parts.flatMap( ( k ) => ( fine[ k + s ] ?? [] ).map( ( w ) => put( w, V() ) ) ), [ 'seat', 'seatL', 'seatR', 'thighL', 'thighR', 'shinL', 'shinR', 'back', 'backL', 'backR', i ? 'upperL' : 'upperR', ...( this.balled?.[ i ] ? [ 'fore', 'palm', 'f2', 'f3', 'f4', 'f5' ].map( ( k ) => k + SIDES[ 1 - i ] ) : [] ) ], fine ); }
	/** The same for a straight round bar from c - l * a to c + l * a: how deep it is in the hips, trunk, thighs or shins. */
	speared( c, a, r, l = 0.45, also = [] ) { const x = V( a.y, a.z, a.x ).cross( a ).normalize(), y = a.clone().cross( x ), H = []; for ( let t = - l; t <= l; t += 0.012 ) for ( let k = 0; k < 8; k ++ ) H.push( c.clone().addScaledVector( a, t ).addScaledVector( x, r * Math.cos( k * Math.PI / 4 ) ).addScaledVector( y, r * Math.sin( k * Math.PI / 4 ) ) ); return this.inside( () => H, [ 'seat', 'seatL', 'seatR', 'thighL', 'thighR', 'shinL', 'shinR', 'back', 'backL', 'backR', ...also ] ); }
	inside( points, skin, by = this.skin ) {

		const P = this.h.pose, v = V(), put = ( w, o ) => { o.set( 0, 0, 0 ); for ( const { b, x, v: q } of w ) o.addScaledVector( v.copy( q ).applyQuaternion( P.q[ b ] ).add( P.p[ b ] ), x ); return o; }, C = 0.04, id = ( x, y, z ) => ( Math.floor( x / C ) + 200 ) * 160000 + ( Math.floor( y / C ) + 200 ) * 400 + Math.floor( z / C ) + 200, H = points( put ), box = new THREE.Box3().setFromPoints( H ).expandByScalar( 0.05 ), G = new Map(); let deep = 0;
		for ( const k of skin ) for ( const w of by[ k ] ?? [] ) { if ( ! w.n ) continue; const p = put( w, V() ); if ( ! box.containsPoint( p ) ) continue; const c = id( p.x, p.y, p.z ), e = { p, n: w.n.clone().applyQuaternion( P.q[ w.reduce( ( x, y ) => y.x > x.x ? y : x ).b ] ) }; G.has( c ) ? G.get( c ).push( e ) : G.set( c, [ e ] ); }
		if ( ! G.size ) return 0; for ( const q of H ) { let d = 0.04 ** 2, e; for ( let a = - 1; a < 2; a ++ ) for ( let b = - 1; b < 2; b ++ ) for ( let c = - 1; c < 2; c ++ ) for ( const x of G.get( id( q.x + a * C, q.y + b * C, q.z + c * C ) ) ?? [] ) { const l = x.p.distanceToSquared( q ); if ( l < d ) { d = l; e = x; } } if ( ! e ) continue; const h = v.copy( e.p ).sub( q ).dot( e.n ); if ( h > deep && h * h > d * 0.4 ) deep = h; } return deep;

	}
	/** A ponytail lies in front of a back pad, never in it: remember the pad's face from the side, two centimetres at a time. */
	tail() {

		const H = this.h.hair, m = this.m; if ( ! H || ! m || this.cycle ) return; this.solve( { p: 0 } ); const P = this.h.pose, n = P.at( 'neck01' ), up = P.at( 'head' ).clone().sub( n ).normalize(); if ( up.y < 0.8 ) return; const at = new Map(); let top = - 9;
		for ( let y = n.y - 0.5; y < n.y + 0.35; y += 0.02 ) { const h = hit( m, V( n.x, y, n.z + 0.04 ), V( 0, 0, - 1 ), /back.?(pad|rest)|head.?(pad|rest)/i ); if ( h && n.z - h.p.z < 0.5 ) { at.set( Math.round( y * 50 ), h.p.z + 0.014 ); top = y; } }
		if ( at.size ) H.backZ = ( y ) => at.get( Math.round( Math.min( y, top ) * 50 ) ) ?? ( y > top && y < top + 0.12 ? at.get( Math.round( top * 50 ) ) : - 9 ) ?? - 9;

	}
	/** Distance from these parts of the skin to the nearest surface of some equipment ( metres, minus = inside, 0.05 = nothing within 5 cm ). solid: from this.solid(). */
	gap( parts, solid, side ) { return this.reading( () => this.gapNow( parts, solid, side ) ); }
	gapNow( parts, solid, side = 'LR' ) { const P = this.h.pose, v = V(), s = V(); let d = 0.05; for ( const n of parts.split( ' ' ) ) for ( const k of [ n, ...[ ...side ].map( ( x ) => n + x ) ] ) for ( const w of this.skin[ k ] ?? [] ) { s.set( 0, 0, 0 ); for ( const { b, x, v: q } of w ) s.addScaledVector( v.copy( q ).applyQuaternion( P.q[ b ] ).add( P.p[ b ] ), x ); const h = solid.at( s ); if ( h && h.d < d ) d = h.d; } return d; }
	/** The meshes whose names match, as something to measure against, where they stand now. */
	solid( name ) { if ( this.tape?.play ) return {}; const g = { updateMatrixWorld: () => this.m.updateMatrixWorld( true ), traverseVisible: ( f ) => this.m.traverseVisible( ( o ) => { if ( o.isMesh && name.test( o.name ) ) f( o ); } ) }; return new Solid( g, new THREE.Box3( V( - 9, - 9, - 9 ), V( 9, 9, 9 ) ) ); }
	/** Bring something in from `far` towards `near`, a step at a time, until it is as close as `gap()` allows ( 0 = touching ): for a bar and a body that can also meet from the wrong side. */
	close( set, far, near, gap, step = 0.004 ) { const v = this.reading( () => { let x = far; const n = Math.max( 1, Math.ceil( Math.abs( far - near ) / step ) ); for ( let k = 0; k <= n; k ++ ) { const y = far + ( near - far ) * k / n; set( y ); if ( gap() < 0 ) break; x = y; } return x; } ); set( v ); return v; }
	/** Move something from `a` towards `b` only as far as it must go: the first place where `ok()` holds. */
	until( set, a, b, ok, step = 0.004 ) { const v = this.reading( () => { const n = Math.max( 1, Math.ceil( Math.abs( b - a ) / step ) ); for ( let k = 0; k <= n; k ++ ) { const x = a + ( b - a ) * k / n; set( x ); if ( ok() ) return x; } return a; } ); set( v ); return v; }
	/** Find the x between a and b where f( x ) changes sign. */
	root( f, a, b, n = 14 ) { const fa = f( a ), fb = f( b ); if ( fa * fb > 0 ) { const x = Math.abs( fa ) < Math.abs( fb ) ? a : b; f( x ); return x; } for ( let k = 0; k < n; k ++ ) { const c = ( a + b ) / 2, y = f( c ); if ( Math.abs( y ) < 0.0003 ) return c; if ( y * fa > 0 ) a = c; else b = c; } return ( a + b ) / 2; }
	/** Turn one knob ( set( x ) ) between a and b until this part of the skin touches the surface at moment p of the movement. */
	press( set, a, b, parts, { p = 0, n = UP, o = null, sink = 0.003, side } = {} ) {

		return this.root( ( x ) => { set( x ); this.solve( { p } ); return this.low( parts, n, o, side ) + sink; }, a, b );

	}
	/** Hand i flat on a surface: how far the wrist joint is above it with the palm down, and how far each finger bends for its pads to touch too. */
	flatHand( i ) {

		const P = this.h.pose, s = SIDES[ i ], H = this.hand[ i ], mem = this.skin.flat ??= []; if ( mem[ i ] ) return mem[ i ]; const W = P.r( `wrist.${ s }` ), pts = ( r ) => ( this.skin[ r + s ] ?? [] ).map( ( w ) => { const m = w.reduce( ( x, y ) => y.x > x.x ? y : x ); return m.v.clone().add( P.r( P.names[ m.b ] ) ).sub( W ); } ), deep = ( l ) => Math.max( ...l.map( ( v ) => v.dot( H.n ) ) ), palm = deep( pts( 'palm' ) ) - 0.004;
		return mem[ i ] = { palm, turn: {} };

	}

	/** Hand shapes for this body, finger by finger. */
	get hands() { return this._hands ??= new Hands( this.h, this.hand[ 0 ] ); }

	// ------------------------------------------------------------------ the solver
	/** T: { hips, q, spine, neck, look, scap, foot, hand } -> skeleton. See the exercise files for examples. */
	settle( T, { effort = 0, breath = 0, sway = 0, look = [ 0, 0 ] } = {} ) {

		const P = this.h.pose, D = this.D, q = T.q, hipOff = P.r( 'upperleg01.L' ).clone().sub( P.r( 'root' ) ).setX( 0 ).applyQuaternion( q ), [ flex = 0, side = 0, twist = 0 ] = T.spine ?? [], b = breath * ( T.breath ?? 1 );
		P.begin( T.hips.clone().sub( hipOff ), q );
		// the lumbar spine bends most from front to back, the thoracic spine turns: White and Panjabi's usual picture, spread over five joints
		[ [ 'spine05', 0.22, 0.05, 0.2, 0 ], [ 'spine04', 0.45, 0.15, 0.4, 0 ], [ 'spine03', 0.65, 0.35, 0.6, - 0.3 ], [ 'spine02', 0.85, 0.7, 0.8, - 0.9 ], [ 'spine01', 1, 1, 1, - 1.3 ] ].forEach( ( [ n, f, t, l, c ] ) => P.world( n, q.clone().multiply( eul( flex * f + b * c, twist * t, side * l + sway * 0.12 * l ) ) ) ); P.fk();
		const top = P.rot( 'spine01' ), nk = T.neck ?? [ 0, 0, 0 ], hd = eul( nk[ 0 ] + look[ 1 ] * 0.6 + effort * 0.8, ( nk[ 1 ] ?? 0 ) + look[ 0 ] * ( T.free ?? 0.7 ), nk[ 2 ] ?? 0 );
		const tuck = nk[ 3 ] ?? 0; // + = head slides straight back over the shoulders ( the lower neck extends, the upper neck flexes ), - = head forward
		[ [ 'neck01', 0.2, - 1 ], [ 'neck02', 0.5, - 0.8 ], [ 'neck03', 0.8, - 0.45 ], [ 'head', 1, 0 ] ].forEach( ( [ n, f, t ] ) => { const r = Q().slerp( hd, f ); P.world( n, top.clone().multiply( tuck ? eul( t * tuck, 0, 0 ).multiply( r ) : r ) ); } ); P.fk( 'neck01' );
		let slack = 0; this.contacts = [];
		SIDES.forEach( ( s, i ) => { // ---- legs

			const f = T.foot[ i ], sg = i ? - 1 : 1; P.world( `pelvis.${ s }`, q ); P.fk( `pelvis.${ s }` ); const hip = P.at( `upperleg01.${ s }` ).clone(); let target, fq, pole;
			if ( f.dir ) { // free leg, by joint angles in the pelvis frame

				const th = f.dir.clone().applyQuaternion( q ).normalize(), bend = ( f.bend ? f.bend.clone() : X.clone().cross( f.dir ) ).applyQuaternion( q ); bend.addScaledVector( th, - bend.dot( th ) ).normalize(); const k = Math.max( 1.5, f.knee ?? 0 ) * rad, sh = th.clone().multiplyScalar( Math.cos( k ) ).addScaledVector( bend, Math.sin( k ) ), kn = hip.clone().addScaledVector( th, D.thigh );
				target = kn.clone().addScaledVector( sh, D.shank ); pole = kn.clone().addScaledVector( bend, - 0.4 ); const front = bend.clone().multiplyScalar( - Math.cos( k ) ).addScaledVector( th, Math.sin( k ) ); // the shin's front
				fq = between( V( 0, - 1, 0 ), V( 0, 0, 1 ), sh, front ).multiply( eul( - ( f.ankle ?? 0 ), 0, 0 ) ).multiply( eul( 0, - Math.atan2( P.r( 'toe1-1.L' ).x - P.r( 'foot.L' ).x, P.r( 'toe1-1.L' ).z - P.r( 'foot.L' ).z ) / rad * sg * 0.5, 0 ) );

			} else {

				[ target, fq ] = f.at ? [ f.at.clone(), f.q ] : this.ankleAt( f, i );
				pole = hip.clone().add( f.pole ?? this.kneeOut( f, i ) );

			}
			const miss = this.leg( s, target, pole, fq, ! f.dir || f.exact ); // a leg set by its joint angles keeps them; a planted foot is reached exactly, and so is a leg that straightens in the air ( exact ) slack = Math.max( slack, f.dir ? 0 : miss );
			const bend = f.pitch > 0 && ! f.stiff ? f.pitch : f.toes; if ( bend ) this.toes( s, i, fq, bend, f.n, + ( f.lay ?? 1 ) );
			( this.tread ??= [] )[ i ] = f.p && ! f.free && ! f.dir ? { p: f.p.clone(), n: ( f.n ?? UP ).clone().normalize() } : null; this.contacts.push( { kind: 'foot', i, miss: f.dir ? 0 : miss, free: !! ( f.dir || f.free ) } );

		} );
		this.held = []; this.gripping = [ false, false ]; this.laid = [ false, false ]; this.folded = [ null, null ]; this.shaped = [ null, null ]; const aimed = T.hand?.( this ) ?? T.arms ?? [];
		( T.first ? [ 1, 0 ] : [ 0, 1 ] ).forEach( ( i ) => { const s = SIDES[ i ]; // ---- arms: the shoulder blade follows the arm, so settle twice

			const sg = i ? - 1 : 1, h = ( typeof aimed[ i ] === 'function' ? aimed[ i ]() : aimed[ i ] ) ?? { u: this.arm( i, 9, 20 ), w: V( - sg * 0.2, 0, 1 ), elbow: 14, palm: V( - sg, 0, - 0.2 ), rest: true }, H = this.hand[ i ], names = [ `upperarm01.${ s }`, `upperarm02.${ s }`, `lowerarm01.${ s }`, `lowerarm02.${ s }`, `wrist.${ s }` ], fr = h.world ? Q() : top.clone(); let r; ( this.freed ??= [] )[ i ] = !! h.u; ( this.balled ??= [] )[ i ] = !! h.ball; ( this.mine ??= [] )[ i ] = !! h.mine; if ( h.u && this.apart ) { const a = this.between( this.apart.wide[ i ], this.now?.p ?? 0 ); if ( a ) fr.multiply( Q().setFromAxisAngle( V( 0, 0, 1 ), sg * a ) ); }
			const extra = h.scap ?? T.scap ?? [ 0, 0 ]; let el = h.elev0 ?? 20, plane = 0.3, run;
			for ( let k = 0; k < ( h.u || h.d ? 3 : 5 ); k ++ ) {

				// upward rotation lags for the first 30 degrees and then takes about a third of the movement (McClure 2001); clavicle a third of that
				const up = ss( el, 20, 170 ) * 40 + clamp( el, 0, 30 ) * 0.06 + extra[ 0 ] + b * 0.6, pro = lerp( - 4, 12, plane ) * ss( el, 20, 90 ) * ( 1 - ss( el, 100, 170 ) * 0.9 ) + extra[ 1 ];
				P.world( `clavicle.${ s }`, top.clone().multiply( eul( 0, - sg * pro * 0.8, sg * ( up * 0.45 ) ) ) ); P.world( `shoulder01.${ s }`, top.clone().multiply( eul( 0, - sg * pro, sg * up ) ) ); P.fk( `clavicle.${ s }` );
				const S = P.at( names[ 0 ] ).clone(); let wrist, hq, pole, g;
				if ( h.u ) {

					const u = h.u.clone().applyQuaternion( fr ).normalize(), w = ( h.w ? h.w.clone() : X.clone().cross( h.u ).negate() ).applyQuaternion( fr ); w.addScaledVector( u, - w.dot( u ) ).normalize(); const e = Math.max( 1.5, h.elbow ?? 5 ) * rad, E = S.clone().addScaledVector( u, D.upper ), f = u.clone().multiplyScalar( Math.cos( e ) ).addScaledVector( w, Math.sin( e ) );
					wrist = E.clone().addScaledVector( f, D.fore ); pole = E.clone().addScaledVector( w, - 0.35 ); const pn = h.palm.clone().applyQuaternion( h.palmWorld ? Q() : fr ), d = f.clone(); if ( h.d ) d.copy( h.d ).applyQuaternion( fr ).normalize(); if ( h.dev ) d.applyAxisAngle( pn, h.dev * rad * ( i ? 1 : - 1 ) ); pn.addScaledVector( d, - pn.dot( d ) ).normalize(); if ( h.ext ) d.applyAxisAngle( pn.clone().cross( d ).normalize(), h.ext * rad ), pn.addScaledVector( d, - pn.dot( d ) ).normalize();
					const a = pn.clone().cross( d ).multiplyScalar( Math.sign( H.d.clone().cross( H.a ).dot( H.n ) ) ); hq = between( H.a, H.d, a, d ); g = { p: this.gripAt( i, wrist, hq ), a };

				} else if ( h.put ) { wrist = h.put.p.clone(); hq = h.put.q; g = { p: this.gripAt( i, wrist, hq ), a: H.a.clone().applyQuaternion( hq ) }; pole = S.clone().add( h.pole );

				} else {

					let a = h.a, d = h.d ? h.d.clone() : run ?? h.p.clone().sub( S ); if ( h.flat ) { const n = h.flat.clone().negate(); d.addScaledVector( n, - d.dot( n ) ).normalize(); a = n.clone().cross( d ).multiplyScalar( Math.sign( H.d.clone().cross( H.a ).dot( H.n ) ) ); hq = between( H.a, H.d, a, d ); wrist = h.p.clone().addScaledVector( h.flat, D.palm ).addScaledVector( d, - H.len * ( h.at ?? 0.35 ) ); } else { let o = this.hold( { p: h.p, a }, i, d ); if ( h.fit || h.diag ) { a = this.slant( o.wrist, a, S, h ); o = this.hold( { p: h.p, a }, i, d ); } wrist = o.wrist; hq = o.q; } g = { p: h.p, a, bar: h.loose ? null : h.a }; /* a: how the hand lies on it, bar: the way the bar itself runs; loose: a free weight or a towel, which turns with the hand */ pole = S.clone().add( h.pole ); if ( h.fit ) pole = this.swivel( S, wrist, pole, a, h.fit );

				}
				r = P.limb( ...names, wrist, pole, hq, { twist: 0.35, roll: 0.6, reach: h.reach ?? 0.996 } ); const hu = P.at( names[ 2 ] ).clone().sub( P.at( names[ 0 ] ) ).applyQuaternion( top.clone().invert() ).normalize(); el = Math.acos( clamp( - hu.y, - 1, 1 ) ) / rad; plane = clamp( hu.z / Math.max( 0.2, Math.hypot( hu.x, hu.z ) ), - 0.4, 1 ); this.held[ i ] = g; run = P.at( names[ 4 ] ).clone().sub( P.at( names[ 2 ] ) ).normalize();

			}
			if ( ! h.u ) slack = Math.max( slack, r.err ); this.contacts.push( { kind: 'hand', i, miss: h.u ? 0 : r.err, free: !! h.u } );
			this.laid[ i ] = !! h.flat && ! h.shape && ! h.ball; this.shaped[ i ] = h.shape ? h.shape.map( ( x ) => x?.name ?? '' ) : null;
			if ( h.shape ) this.hands.pose( P, s, i, ...h.shape ); else if ( h.ball ) this.openHand( s, h.fl ?? 0.15 ); else if ( h.flat || h.open ) { this.openHand( s, h.flat ? 1 : 0.5, ! h.flat ); if ( h.flat ) { this.pads( i ); if ( h.edge ) this.fold( i, h.edge ); } else if ( this.life && h.u ) this.liven( s, i, this.life.free[ i ] ); } else if ( h.rest || this.X.grip === false ) { this.openHand( s, h.fl ?? 0, h.u ? 1 - smooth( h.fl ?? 0, 0.1, 0.7 ) : 0 ); if ( h.fl === 1 ) this.pads( i ); else if ( this.life && h.u ) this.liven( s, i, this.life.free[ i ] ); } else { this.fingers( s, i, null, this.across( i ) ); this.gripping[ i ] = true; }
			if ( this.apart && ! h.u ) for ( let k = 1; k <= 5; k ++ ) { const a = this.between( this.apart.lift[ i ], this.now?.p ?? 0, ( x ) => x[ k - 1 ] ); if ( a < 1e-4 ) continue; const b = `finger${ k }-1.${ s }`, ax = P.r( `finger${ k }-3.${ s }` ).clone().sub( P.r( b ) ).normalize().cross( H.n ).normalize().applyQuaternion( P.rot( `wrist.${ s }` ) ); P.world( b, Q().setFromAxisAngle( ax, - a ).multiply( P.rot( b ) ) ); P.fk( b ); }

		} );
		this.slack = slack; T.after?.( this ); return { slack };

	}

	/** Where the ankle is, and how the foot is turned, for a foot described by its contact with a surface. */
	ankleAt( f, i ) {

		const P = this.h.pose, D = this.D, s = SIDES[ i ], n = ( f.n ?? V( 0, 1, 0 ) ).clone().normalize(), base = f.t ? between( V( 0, 0, 1 ), V( 0, 1, 0 ), f.t, n ) : Q(), turn = base.multiply( this.footQ( s, f.out ?? 0 ) ), fq = turn.clone().multiply( eul( f.pitch ?? 0, 0, 0 ) ), target = f.p.clone().addScaledVector( n, D.ankle );
		if ( f.pitch ) { // heel up: rolls about the ball of the foot; toes up: about the heel

			const piv = P.r( f.pitch > 0 ? `toe1-1.${ s }` : `foot.${ s }` ).clone().sub( P.r( `foot.${ s }` ) ); if ( f.pitch < 0 ) piv.z -= 0.05; if ( f.pitch < 0 ) piv.y = - D.ankle; target.add( piv.clone().applyQuaternion( turn ) ).sub( piv.clone().applyQuaternion( fq ) );
			if ( ! f.stiff ) target.addScaledVector( n, f.p.dot( n ) - target.dot( n ) - this.under( i, fq, Math.max( 0, f.pitch ), n ) ); // whatever is on the foot: its lowest point is on the surface

		}
		return [ target, fq ];

	}
	/** How far the ball bends in this shoe when the foot would bend it by so much: a stiff sole keeps part of it back. */
	give( deg ) { return deg * this.h.shoe.flex; }
	/** Lowest point of the sole along n, measured from the ankle, for a foot turned by fq with the toes lifted by `bend` degrees. only: [ from, to ] of the parts to look at, 0 the foot and 1 to 5 the toes. */
	under( i, fq, bend = 0, n = UP, part ) {

		const S = soleOf( this.h )[ i ], a = n.clone().applyQuaternion( fq.clone().invert() ), q = fq.clone().multiply( eul( - this.give( bend ), 0, 0 ) ), b = n.clone().applyQuaternion( q.invert() ); let low = 9;
		for ( const p of S.pts ) { let y = 0, t = 0; if ( part !== undefined && p.w[ part ] < 0.5 ) continue; if ( p.w[ 0 ] ) y += p.w[ 0 ] * a.dot( p.at ); for ( let k = 1; k < 6; k ++ ) if ( t = p.w[ k ] ) y += t * ( a.dot( S.heads[ k - 1 ] ) + b.dot( p.toe[ k - 1 ] ) ); if ( y < low ) low = y; } return low;

	}
	/** Lift the toes by `bend` degrees at their knuckles, then let each one down, or up, until its own pad lies on the ground the foot stands on. */
	toes( s, i, fq, bend, n = UP, lay = 1 ) {

		const P = this.h.pose, e = this.give( bend ); if ( this.h.shoe.flex < 1 ) lay = 0; // in a firm shoe the toes go where the toe box goes, together
		const ground = lay && bend > 0 ? this.under( i, fq, bend, n ) : 0, k0 = ss( bend, 3, 12 ) * lay;
		for ( let t = 1; t <= 5; t ++ ) { let a = e; if ( lay && bend > 0 ) { let lo = Math.max( - 5, e - 18 ), hi = e + 18; const at = ( x ) => this.under( i, fq, x / this.h.shoe.flex, n, t ) - ground - 0.0006; if ( at( lo ) > 0 ) a = lo; else if ( at( hi ) < 0 ) a = hi; else { for ( let j = 0; j < 9; j ++ ) { const m = ( lo + hi ) / 2; if ( at( m ) < 0 ) lo = m; else hi = m; } a = ( lo + hi ) / 2; } a = lerp( e, a, k0 ); } const b = `toe${ t }-1.${ s }`; P.world( b, fq.clone().multiply( eul( - a, 0, 0 ) ) ); P.fk( b ); }

	}
	/** One straight line from the ankles to the shoulders (push-up, plank): hips and lean for a shoulder height. O: shoulder from hips, standing. */
	line( foot, y, O ) { let a = 78, r; const R = Math.sqrt( ( this.D.leg * 0.998 ) ** 2 - Math.max( 0, Math.abs( foot.p.x ) - this.D.hipX ) ** 2 ); /* feet apart: the legs slope outwards */ for ( let n = 0; n < 6; n ++ ) { const f = { ...foot, pitch: a - 4 }, A = this.ankleAt( f, 0 )[ 0 ].setX( 0 ), up = V( 0, R, 0 ).add( O.clone().setX( 0 ) ), L = up.length(), t = Math.asin( clamp( ( y - A.y ) / L, - 0.4, 0.9 ) ) / rad, tip = Math.atan2( up.z, up.y ) / rad; a = 90 - t - tip; r = { a, foot: f, hips: A.clone().add( V( 0, R, 0 ).applyQuaternion( eul( a, 0, 0 ) ) ), z: A.z + Math.cos( t * rad ) * L }; } return r; }
	/** Palm resting on a surface at height y beside a body that lies down. */
	restHand( hips, q, i, y ) { const D = this.D, sg = i ? - 1 : 1, S = V( sg * D.shX, D.trunk, 0 ).applyQuaternion( q ).add( hips ), dir = V( 0, - 1, 0 ).applyQuaternion( q ).setY( 0 ).normalize(), out = V( sg, 0, 0 ).applyQuaternion( q ), L = Math.sqrt( ( D.arm * 0.975 + D.hand * 0.35 ) ** 2 - ( S.y - y ) ** 2 ); return { p: S.clone().setY( y ).addScaledVector( dir, L * 0.96 ).addScaledVector( out, L * 0.26 ), flat: V( 0, 1, 0 ), d: dir.addScaledVector( out, 0.15 ), pole: out.clone().add( V( 0, 0.15, 0 ) ) }; }

	/** A fixed handle decides how the hand lies; the elbow then goes where the wrist is straightest, but no further from the coached path than it must. */
	swivel( S, W, pole, a, w ) { return swivel( S, W, pole, a, this.D, w ); }

	/** A hand may lie a little diagonally on a handle. Up to 20 degrees of that keeps the wrist straighter. */
	slant( W, a, S, h ) { const E = this.swivel( S, W, S.clone().add( h.pole ), a, h.fit ?? 0.01 ), D = this.D, d = W.clone().sub( S ), L = clamp( d.length(), 0.05, D.arm * 0.998 ), n = E.sub( S ); d.normalize(); n.addScaledVector( d, - n.dot( d ) ).normalize(); const c = ( D.upper ** 2 + L * L - D.fore ** 2 ) / ( 2 * D.upper * L ), el = S.clone().addScaledVector( d, D.upper * c ).addScaledVector( n, D.upper * Math.sqrt( Math.max( 0, 1 - c * c ) ) ), f = W.clone().sub( el ).normalize(), dev = Math.asin( clamp( f.dot( a ), - 1, 1 ) ) / rad, over = clamp( Math.abs( dev ) - 14, 0, 20 ) * Math.sign( dev ); if ( ! over ) return a; const ax = a.clone().cross( f ); return ax.length() < 0.05 ? a : a.clone().applyAxisAngle( ax.normalize(), - over * rad ); }

	gripAt( i, wrist, q ) { const H = this.hand[ i ], h = this.D.hand; return wrist.clone().add( H.d.clone().multiplyScalar( h * this.palm ).addScaledVector( H.n, this.barR + h * PALM ).applyQuaternion( q ) ); }
	/** Relaxed (0) or flat on a surface (1). free (0 to 1): nothing in or under the hand, so the fingers lie almost side by side and each one curls a little more than the one before it, as in a hand at rest. */
	openHand( s, flat, free = 0 ) { free = Number( free ); const P = this.h.pose, H = this.hand[ s === 'L' ? 0 : 1 ], loose = 1 - flat, turn = Math.sign( H.n.clone().cross( H.d ).dot( H.a ) );
		const side = ( k ) => { const g = P.r( `finger${ k }-3.${ s }` ).clone().sub( P.r( `finger${ k }-1.${ s }` ) ); return Math.atan2( g.dot( H.a ), g.dot( H.d ) ); }, mid = side( 3 ), close = ( k ) => Q().setFromAxisAngle( H.n, - turn * ( ( side( k ) - mid ) * lerp( 0.95, 0.45, flat ) - ( free ? free * ( 0.88 * ( rest[ k - 2 ] - rest[ 1 ] ) * rad - ( side( k ) - mid ) * ( 1 - lerp( 0.95, 0.45, flat ) ) ) : 0 ) ) ), rest = free ? this.hands.beside( BENDS.loose ) : null; // fingers side by side when relaxed, a little apart when they carry weight
		const n1 = `finger1-1.${ s }`, t1 = side( 1 ) - mid; P.local( n1, Q().setFromAxisAngle( H.n, - turn * Math.sign( t1 ) * 0.34 * loose ) ); P.fk( n1 );
		for ( let k = 2; k <= 5; k ++ ) for ( let j = 1; j <= 3; j ++ ) { const n = `finger${ k }-${ j }.${ s }`, seg = j < 3 ? P.r( `finger${ k }-${ j + 1 }.${ s }` ).clone().sub( P.r( n ) ) : P.r( n ).clone().sub( P.r( `finger${ k }-2.${ s }` ) ), up = seg.normalize().dot( H.n ), prev = j > 1 ? this._f : 0, now = - Math.asin( clamp( up, - 1, 1 ) ) * flat; this._f = now; const curl = loose * [ 0, 13, 22, 11 ][ j ] * ( lerp( 0.8, 0.95, free ) + ( k - 2 ) * 0.2 ) * rad, q = Q().setFromAxisAngle( H.k, now - prev + curl ); P.local( n, j === 1 ? q.multiply( close( k ) ) : q ); P.fk( n ); } if ( flat > 0 ) { // the thumb comes into the plane of the hand as the hand opens: all the way once it is flat

		const n = `finger1-1.${ s }`, b = P.r( n ), w = P.r( `wrist.${ s }` ), t = P.r( `finger1-3.${ s }` ), t2 = t.clone().add( t.clone().sub( P.r( `finger1-2.${ s }` ) ) ), L = t2.distanceTo( b ), bn = b.clone().sub( w ).dot( H.n ), tn = t2.clone().sub( b ).dot( H.n ), ang = Math.asin( clamp( tn / L, - 1, 1 ) ) - Math.asin( clamp( ( 0.004 - bn ) / L, - 1, 1 ) ); if ( ang > 0 ) { const side = Q().setFromAxisAngle( H.n, - turn * Math.sign( t1 ) * 0.34 * loose ); P.local( n, side.multiply( Q().setFromAxisAngle( t2.sub( b ).normalize().cross( H.n ).normalize(), - ang * Math.min( 1, flat / 0.9 ) ) ) ); P.fk( n ); }

	} }

	/** The skin of the thumb's last bone. The rest of the thumb's skin runs down over the ball of the thumb, which is part of the palm. */
	thumbEnd( i ) { const P = this.h.pose, s = SIDES[ i ]; return this.skin[ `thumbend${ s }` ] ??= ( this.skin[ `thumb${ s }` ] ?? [] ).filter( ( w ) => /^finger1-3/.test( P.names[ w.reduce( ( x, y ) => y.x > x.x ? y : x ).b ] ) ); }

	/** The ball of the thumb: the name of that part of the skin. */
	thenar( i ) { const s = SIDES[ i ], k = `thenar${ s }`; this.skin[ k ] ??= ( this.skin[ `thumb${ s }` ] ?? [] ).filter( ( w ) => /^finger1-1/.test( this.h.pose.names[ w.reduce( ( x, y ) => y.x > x.x ? y : x ).b ] ) ); return k; }

	/** Fingers of a flat hand: each one turned at the knuckle until its pads lie in the plane of the palm. Worked out once for this body. */
	pads( i ) {

		const P = this.h.pose, s = SIDES[ i ], H = this.hand[ i ], F = this.flatHand( i ); this.thumbEnd( i ); const q = P.rot( `wrist.${ s }` ), n = H.n.clone().applyQuaternion( q ).negate(), o = P.at( `wrist.${ s }` ).clone().addScaledVector( n, - F.palm );
		for ( const k of [ 1, 2, 3, 4, 5 ] ) { const b = `finger${ k }-1.${ s }`, q0 = P.rot( b ).clone(), ax = ( k === 1 ? P.r( `finger1-3.${ s }` ).clone().sub( P.r( b ) ).normalize().cross( H.n ).normalize().negate() : H.k.clone() ).applyQuaternion( q ), put = ( a ) => { P.world( b, Q().setFromAxisAngle( ax, a ).multiply( q0 ) ); P.fk( b ); }; const part = k === 1 ? `thumbend` : `f${ k }`; // the thumb by its free end: the ball of the thumb is part of the palm and always touches
			if ( F.turn[ k ] === undefined ) { let a = - 0.7, c = 0.7; const f = ( x ) => { put( x ); return this.lowNow( part, n, o, s ) + 0.0015; }; const fa = f( a ), fc = f( c ); if ( fa * fc > 0 ) { F.turn[ k ] = Math.abs( fa ) < Math.abs( fc ) ? a : c; } else { for ( let j = 0; j < 14; j ++ ) { const m = ( a + c ) / 2; if ( f( m ) * fa > 0 ) a = m; else c = m; } F.turn[ k ] = ( a + c ) / 2; } } put( F.turn[ k ] ); }

	}

	/** How far, in degrees, the handle in this hand is from lying straight across the palm. */
	across( i ) { const g = this.held[ i ], H = this.hand[ i ]; if ( ! g?.bar ) return 0; const b = g.bar.clone().applyQuaternion( this.h.pose.rot( `wrist.${ SIDES[ i ] }` ).clone().invert() ); return Math.atan( b.dot( H.d ) / ( b.dot( H.a ) || 1e-6 ) ) / rad; }

	/** The hand grips the edge of a bench: the palm and the thumb stay on top, the four fingers close over the edge, joint by joint, until each part lies against the front. edge: { o: a point on the line where top and front would meet, n: the way the top faces, f: the way it faces, r: how round the corner is }. */
	fold( i, edge ) {

		const P = this.h.pose, s = SIDES[ i ], H = this.hand[ i ], q = P.rot( `wrist.${ s }` ), ax = H.k.clone().applyQuaternion( q ), T = this.folded[ i ] = { o: edge.o, n: edge.n ?? UP, f: edge.f.clone().normalize(), at: edge.o, r: edge.r ?? 0 }, most = [ 88, 92, 58 ], W = P.at( `wrist.${ s }` ); this.kept ??= []; let F = this.kept[ i ]; if ( ! F || F.at.distanceTo( W ) > 0.001 ) F = this.kept[ i ] = { at: W.clone() };
		for ( let k = 2; k <= 5; k ++ ) for ( let j = 1; j <= 3; j ++ ) { // the first time by search, then from memory: the hand does not move on the bench

			const id = `${ k }-${ j }`, on = [ 1, 2, 3 ].slice( j - 1 ).map( ( m ) => `finger${ k }-${ m }.${ s }` ), q0 = on.map( ( b ) => P.rot( b ).clone() ), put = ( a ) => { const t = Q().setFromAxisAngle( ax, a ); on.forEach( ( b, m ) => P.world( b, t.clone().multiply( q0[ m ] ) ) ); P.fk( on[ 0 ] ); }; // the bones beyond the joint go with it
			if ( F[ id ] === undefined ) { let a = 0, c = most[ j - 1 ] * rad; const clear = ( x ) => { put( x ); return Math.min( ...[ 1, 2, 3 ].slice( j - 1 ).map( ( m ) => this.corner( `${ k }-${ m }`, T, s ) + ( j === 1 ? [ 0, 0.0038, - 0.007, - 0.012 ] : [ 0, 0, 0.0028, 0.001 ] )[ m ] ) ); }; /* the knuckle stops a little early, so that the next joint can bring the tip in */ /* the full pad at the root of the finger gives more than the ones further out */ if ( clear( c ) > 0 ) a = c; else for ( let m = 0; m < 14; m ++ ) { const x = ( a + c ) / 2; if ( clear( x ) > 0 ) a = x; else c = x; } F[ id ] = a; }
			put( F[ id ] );

		}
		const on = [ 1, 2, 3 ].map( ( m ) => `finger1-${ m }.${ s }` ), q0 = on.map( ( b ) => P.rot( b ).clone() ), at = P.at( on[ 2 ] ).clone().sub( P.at( on[ 0 ] ) ).cross( T.n ).normalize().negate(), put = ( a ) => { const t = Q().setFromAxisAngle( at, a ); on.forEach( ( b, m ) => P.world( b, t.clone().multiply( q0[ m ] ) ) ); P.fk( on[ 0 ] ); }; this.thumbEnd( i ); // the thumb down onto the top
		if ( F.thumb === undefined ) { let a = - 0.2, c = 0.6; for ( let m = 0; m < 14; m ++ ) { const x = ( a + c ) / 2; put( x ); if ( this.lowNow( 'thumbend', T.n, T.o, s ) > - 0.001 ) a = x; else c = x; } F.thumb = a; } put( F.thumb );

	}
	/** Distance from the skin of one finger bone ( '3-2' ) to a bench edge, as fold keeps it; minus = inside. */
	corner( id, T, s ) {

		const P = this.h.pose, v = V(), p = V(), list = this.skin[ `bone${ id }${ s }` ] ??= ( this.skin[ `f${ id[ 0 ] }${ s }` ] ?? [] ).filter( ( w ) => P.names[ w.reduce( ( x, y ) => y.x > x.x ? y : x ).b ].startsWith( `finger${ id }` ) ); let d = 9;
		for ( const w of list ) { p.set( 0, 0, 0 ); for ( const { b, x, v: q } of w ) p.addScaledVector( v.copy( q ).applyQuaternion( P.q[ b ] ).add( P.p[ b ] ), x ); const h = cornerAt( p, T ); if ( h < d ) d = h; } return d;

	}

	solve( o ) { this.now = o; this.h.doing = this; const T = this.X.pose( this, o.p, o ); const r = this.settle( T, o ); this.h.shapes( o.p ); return { ...r, hands: this.held }; }

	// ------------------------------------------------------------------ what a motion lab would report
	angles() {

		const P = this.h.pose, inv = ( n ) => P.rot( n ).clone().invert(), out = {}; const dir = ( a, b, f ) => P.at( b ).clone().sub( P.at( a ) ).normalize().applyQuaternion( inv( f ) ), r0 = ( a, b ) => P.r( b ).clone().sub( P.r( a ) ).normalize();
		SIDES.forEach( ( s, i ) => {

			const n = ( x ) => `${ x }.${ s }`, sg = i ? - 1 : 1, o = out[ s ] = {}, t = dir( n( 'upperleg01' ), n( 'lowerleg01' ), 'root' ), t0 = r0( n( 'upperleg01' ), n( 'lowerleg01' ) ), k = dir( n( 'lowerleg01' ), n( 'foot' ), n( 'upperleg02' ) ), k0 = r0( n( 'lowerleg01' ), n( 'foot' ) );
			o.hipFlex = ( Math.atan2( t.z, - t.y ) - Math.atan2( t0.z, - t0.y ) ) / rad; if ( o.hipFlex < - 90 ) o.hipFlex += 360; o.hipAbd = ( Math.asin( clamp( sg * t.x, - 1, 1 ) ) - Math.asin( sg * t0.x ) ) / rad;
			const th = P.at( n( 'lowerleg01' ) ).clone().sub( P.at( n( 'upperleg01' ) ) ), sh = P.at( n( 'foot' ) ).clone().sub( P.at( n( 'lowerleg01' ) ) ); o.knee = th.angleTo( sh ) / rad; o.kneeSag = ( Math.atan2( k0.z, - k0.y ) - Math.atan2( k.z, - k.y ) ) / rad;
			const f = dir( n( 'foot' ), n( 'lowerleg01' ), n( 'foot' ) ), f0 = r0( n( 'foot' ), n( 'lowerleg01' ) ); o.ankle = ( Math.atan2( f.z, f.y ) - Math.atan2( f0.z, f0.y ) ) / rad - ( this.h.shoe.pitch ?? 0 ); { const e = new THREE.Euler().setFromQuaternion( inv( n( 'foot' ) ).multiply( P.rot( n( 'toe1-1' ) ) ) ); o.mtp = - e.x / rad + ( this.h.shoe.spring ?? 0 ) + ( this.h.shoe.pitch ?? 0 ); } o.kneeLine = this.kneeLine( s, sg );
			{ const back = X.clone().cross( t ), out = t.clone().cross( back ), z = k.clone().applyQuaternion( P.rot( n( 'upperleg02' ) ) ).applyQuaternion( inv( 'root' ) ); o.hipRot = o.knee > 25 ? Math.atan2( - sg * z.dot( out ), z.dot( back ) ) / rad : 0; } /* + = turned out; read from the bent shin, so only with a bent knee */
			const u = dir( n( 'upperarm01' ), n( 'lowerarm01' ), 'spine01' ), hu = P.at( n( 'lowerarm01' ) ).clone().sub( P.at( n( 'upperarm01' ) ) ), fo = P.at( n( 'wrist' ) ).clone().sub( P.at( n( 'lowerarm01' ) ) );
			o.elev = Math.acos( clamp( - u.y, - 1, 1 ) ) / rad; o.plane = Math.atan2( u.z, sg * u.x ) / rad; o.elbow = hu.angleTo( fo ) / rad;
			const H = this.hand[ i ], q = P.rot( n( 'wrist' ) ), d = H.d.clone().applyQuaternion( q ), nn = H.n.clone().applyQuaternion( q ), aa = H.a.clone().applyQuaternion( q ), ff = fo.clone().normalize(); o.wristExt = Math.asin( clamp( ff.dot( nn ), - 1, 1 ) ) / rad; if ( ff.dot( d ) < 0 ) o.wristExt = Math.sign( o.wristExt ) * 180 - o.wristExt; /* folded past a right angle */ o.wristDev = Math.asin( clamp( - ff.dot( aa ), - 1, 1 ) ) / rad; // + = extension, + = toward the little finger
			o.shank = Math.atan2( - sh.z, - sh.y ) / rad; o.thigh = Math.asin( clamp( - th.normalize().y, - 1, 1 ) ) / rad; o.humerus = Math.acos( clamp( - hu.normalize().y, - 1, 1 ) ) / rad; o.fore = Math.acos( clamp( ff.y, - 1, 1 ) ) / rad;

		} );
		const pel = P.rot( 'root' ), e = new THREE.Euler().setFromQuaternion( inv( 'root' ).multiply( P.rot( 'spine02' ) ) ); out.lumbar = e.x / rad; out.bend = e.z / rad; out.twist = e.y / rad; { const h = new THREE.Euler().setFromQuaternion( inv( 'spine01' ).multiply( P.rot( 'head' ) ) ); out.neck = [ h.x / rad, h.y / rad, h.z / rad ]; } const up = V( 0, 1, 0 ).applyQuaternion( P.rot( 'spine03' ) ); out.trunk = Math.atan2( up.z, up.y ) / rad; out.level = Math.asin( clamp( X.clone().applyQuaternion( pel ).y, - 1, 1 ) ) / rad; return out;

	}

	kneeLine( s, sg ) { const P = this.h.pose, f = P.at( `foot.${ s }` ), t = P.at( `toe1-1.${ s }` ), k = P.at( `lowerleg01.${ s }` ), d = t.clone().sub( f ).setY( 0 ); if ( d.length() < 0.05 ) return 0; d.normalize(); const o = k.clone().sub( f ).setY( 0 ); return o.sub( d.multiplyScalar( o.dot( d ) ) ).x * sg; }

	/** Every joint inside its normal range, every contact held, nothing through the floor. Returns a list of what is wrong. */
	audit( at = [ 0, 0.25, 0.5, 0.75, 1 ], skin = true ) {

		const bad = [], P = this.h.pose;
		for ( const p of at ) {

			this.solve( { p, effort: 0.4 } ); const a = this.angles();
			for ( const s of SIDES ) for ( const k in LIMITS ) { const v = a[ s ][ k ]; if ( v !== undefined && ( v < LIMITS[ k ][ 0 ] || v > LIMITS[ k ][ 1 ] ) ) bad.push( `${ k }.${ s } ${ v.toFixed( 0 ) } @${ p }` ); }
			if ( a.lumbar < LIMITS.lumbar[ 0 ] || a.lumbar > LIMITS.lumbar[ 1 ] ) bad.push( `lumbar ${ a.lumbar.toFixed( 0 ) } @${ p }` );
			for ( const c of this.contacts ) if ( c.miss > 0.006 ) bad.push( `${ c.kind }${ c.i ? 'R' : 'L' } off by ${ ( c.miss * 1000 ).toFixed( 0 ) } mm @${ p }` );
			if ( skin ) { const low = this.lowest(); if ( low.y < - ( /rehab$/.test( this.X.group ) || this.X.group === 'Core' || this.m.userData.top === 0.018 ? 0.028 : 0.016 ) + ( this.m.userData.top ?? 0 ) ) bad.push( `skin ${ ( - low.y * 1000 ).toFixed( 0 ) } mm under the floor near ${ low.near } @${ p }` ); }

		}
		// smoothness: no joint may jump between neighbouring frames ( a slow run of positions is looked at every thirtieth of a second )
		let jump = 0, who = ''; const q0 = []; const N = this.X.calm ? Math.round( this.period * 30 ) : 60; for ( let k = 0; k <= N; k ++ ) { this.solve( { p: k / N } ); P.q.forEach( ( q, i ) => { if ( q0[ i ] ) { const d = 2 * Math.acos( Math.min( 1, Math.abs( q.dot( q0[ i ] ) ) ) ) / rad; if ( d > jump ) { jump = d; who = P.names[ i ] + ' @' + ( k / N ).toFixed( 2 ); } } ( q0[ i ] ??= Q() ).copy( q ); } ); }
		if ( jump > ( this.X.quick ? 1100 * this.period / 60 : this.X.calm ? 13 : this.cycle ? 28 : 13 ) ) bad.push( `jump ${ jump.toFixed( 0 ) } deg ${ who }` );
		return bad;

	}

	/** The lowest point of the posed skin and clothes, and the joint next to it. */
	lowest() { this.h.commit( 0, 0 ); let y = 9; const v = V(), at = V(); for ( const n of [ 'body', 'head', 'crew', 'tank', 'short', 'tights' ] ) { const m = this.h.meshes[ n ]; if ( ! m?.visible || ! m.isSkinnedMesh ) continue; const c = m.geometry.attributes.position.count; for ( let i = 0; i < c; i += 5 ) { m.getVertexPosition( i, v ); if ( v.y < y ) { y = v.y; at.copy( v ); } } } for ( const s of SIDES ) { const m = this.h.meshes.shoe; if ( ! m.visible ) break; const c = m.geometry.attributes.position.count; void s; for ( let i = 0; i < c; i += 9 ) { m.getVertexPosition( i, v ); if ( v.y < y ) { y = v.y; at.copy( v ); } } break; } let near = '', d = 9; this.h.pose.p.forEach( ( p, i ) => { const k = p.distanceTo( at ); if ( k < d ) { d = k; near = this.h.pose.names[ i ]; } } ); return { y, near, at }; }

	/** Equipment inside the trunk: rays from the spine out to the shirt must reach it. Skin and padding together may give 25 mm, measured square to the surface. */
	pierce( at = this.cycle ? [ 0, 0.2, 0.36, 0.7 ] : [ 0, 0.5, 1 ] ) {

		if ( ! this.m ) return []; const P = this.h.pose, sh = this.h.meshes.crew?.visible ? this.h.meshes.crew : this.h.meshes.tank, g = sh.geometry.attributes.position, n = g.count, r = P.r( 'spine01' ), low = P.r( 'spine04' ).y, ray = new THREE.Raycaster(), bad = new Set();
		// a ring of points on the shirt at four heights, chosen once on the resting body
		const pick = this.ring ??= []; if ( ! pick.length ) for ( let k = 0; k < 4; k ++ ) for ( let w = 0; w < 10; w ++ ) { const y = low + ( r.y - low ) * ( 0.05 + 0.3 * k ), t = w / 10 * Math.PI * 2; let b = - 1, d = 9; for ( let i = 0; i < n; i ++ ) { const X = g.getX( i ), Z = g.getZ( i ) - r.z; if ( Math.abs( X ) > 0.17 || Math.abs( g.getY( i ) - y ) > 0.02 ) continue; const q = Math.abs( Math.atan2( Math.sin( Math.atan2( X, Z ) - t ), Math.cos( Math.atan2( X, Z ) - t ) ) ); if ( q < d ) { d = q; b = i; } } if ( b >= 0 && d < 0.3 ) pick.push( b ); }
		const v = V(), A = V(), B = V(), o = V(); for ( const p of at ) { this.solve( { p } ); this.h.commit( 0, 0 ); this.m.updateMatrixWorld( true ); A.copy( P.at( 'spine05' ) ); B.copy( P.at( 'spine01' ) ).sub( A ); for ( const i of pick ) { sh.getVertexPosition( i, v ); const t = Math.min( 1, Math.max( 0, o.copy( v ).sub( A ).dot( B ) / B.lengthSq() ) ); o.copy( A ).addScaledVector( B, t ); const d = v.clone().sub( o ), L = d.length(); ray.set( o, d.normalize() ); ray.far = L; const h = ray.intersectObject( this.m, true ).find( ( x ) => x.object.visible && ! x.object.isLine ); if ( ! h ) continue; const deep = ( L - h.distance ) * Math.abs( o.copy( h.face.normal ).transformDirection( h.object.matrixWorld ).dot( d ) ); this.deep?.push( [ p, pick.indexOf( i ), deep, h.object.name ] ); if ( deep > 0.025 ) bad.add( `${ h.object.name || h.object.parent?.name } ${ ( deep * 1000 ).toFixed( 0 ) } mm inside the trunk @${ p }` ); } }
		return [ ...bad ];

	}

	/** Bones that pass through solid parts of the machine (ray along the bone). allow: names of parts the body rests in. */
	collide( at = [ 0, 0.5, 1 ] ) {

		if ( ! this.m ) return []; const P = this.h.pose, ray = new THREE.Raycaster(), bad = new Set(), segs = [ [ 'root', 'spine01' ], [ 'spine01', 'head' ], ...SIDES.flatMap( ( s ) => [ [ 'upperleg02', 'lowerleg01' ], [ 'lowerleg01', 'foot' ], [ 'upperarm01', 'lowerarm01' ], [ 'lowerarm01', 'wrist' ], [ 'foot', 'toe1-1' ] ].map( ( x ) => x.map( ( n ) => `${ n }.${ s }` ) ) ) ];
		for ( const p of at ) { this.solve( { p } ); this.m.updateMatrixWorld( true ); for ( const [ a, b ] of segs ) { const A = a === 'root' ? P.at( 'upperleg01.L' ).clone().add( P.at( 'upperleg01.R' ) ).multiplyScalar( 0.5 ) : P.at( a ), d = P.at( b ).clone().sub( A ), L = d.length(); ray.set( A, d.normalize() ); ray.far = L; for ( const h of ray.intersectObject( this.m, true ) ) if ( h.object.visible && ! h.object.isLine && ! this.X.touch?.test( `${ a } through ${ h.object.name }` ) ) bad.add( `${ a } through ${ h.object.name || h.object.parent?.name } @${ p }` ); } } return [ ...bad ];

	}

}

/** Distance from a point to the rounded edge where a top ( through o, facing n ) meets a front ( through at, facing f ). */
export const cornerAt = ( p, { o, n, at, f, r } ) => { const u = ( p.x - o.x ) * n.x + ( p.y - o.y ) * n.y + ( p.z - o.z ) * n.z + r, w = ( p.x - at.x ) * f.x + ( p.y - at.y ) * f.y + ( p.z - at.z ) * f.z + r; return ( u > 0 && w > 0 ? Math.hypot( u, w ) : Math.max( u, w ) ) - r; };
