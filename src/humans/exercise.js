// What every exercise shares: hands that close on a real bar, legs planted on a real floor, correctives, and form measurement.
import * as THREE from 'three';
import { share } from './handlife.js';
import { eul, between } from './pose.js';
import { PALM, closeHand, fingerSizes, mirrorQ } from './grip.js';

const V = ( x = 0, y = 0, z = 0 ) => new THREE.Vector3( x, y, z ), rad = Math.PI / 180;
const { clamp } = THREE.MathUtils;

/** The bar decides how the hand lies; the elbow then goes where the wrist is straightest, no further from the coached path (pole) than 42 degrees. */
export function swivel( S, W, pole, a, D, w = 1 ) {

	const d = W.clone().sub( S ), L = clamp( d.length(), 0.05, D.arm * 0.999 ); d.normalize(); const c = ( D.upper ** 2 + L * L - D.fore ** 2 ) / ( 2 * D.upper * L ), r = D.upper * Math.sqrt( Math.max( 0, 1 - c * c ) ), n = pole.clone().sub( S ); n.addScaledVector( d, - n.dot( d ) ).normalize(); const m = d.clone().cross( n ), C = S.clone().addScaledVector( d, D.upper * c ), E = V();
	const cost = ( t ) => { if ( Math.abs( t ) > 42 ) return 1e6; E.copy( C ).addScaledVector( n, r * Math.cos( t * rad ) ).addScaledVector( m, r * Math.sin( t * rad ) ); const dev = Math.asin( clamp( W.clone().sub( E ).normalize().dot( a ), - 1, 1 ) ) / rad; return dev * dev + ( t * 0.3 / w ) ** 2; };
	let b = 0, v = cost( 0 ); for ( let st = 6; st > 0.05; st *= 0.7 ) for ( let n = 0; n < 12; n ++ ) { const l = cost( b - st ), h = cost( b + st ); if ( l < v && l <= h ) { v = l; b -= st; } else if ( h < v ) { v = h; b += st; } else break; }
	cost( b ); return S.clone().add( E.clone().sub( S ).addScaledVector( n, 0.02 * Math.cos( b * rad ) ).addScaledVector( m, 0.02 * Math.sin( b * rad ) ).multiplyScalar( 1.3 ) );

}

export class Exercise {

	constructor( human, machine, { barR = 0.019, palm = 0.86 } = {} ) { this.h = human; this.m = machine; this.barR = barR; this.palm = palm; } // palm: where the bar crosses it, wrist to knuckles

	/** Put the closed hand wrap() found on one side; while it plays, a touch tighter or looser finger by finger ( handlife.js ). bar: what it holds, for exercises that do not keep that themselves. */
	fingers( s, i, bar, slant = 0 ) { // slant: how far the bar is from straight across the palm; worked out every 10 degrees and blended

		const P = this.h.pose, n0 = Math.floor( slant / 10 ), t = slant / 10 - n0, own = Math.abs( slant ) < 0.5 || ! this.grasp, G = own ? this.grips[ i ] ?? this.grips[ 0 ] : this.grasp( n0 * 10 ), G1 = own || t < 0.02 ? null : this.grasp( n0 * 10 + 10 ), mix = ( a, b ) => b ? a.clone().slerp( b, t ) : a;
		for ( const k in G.meta ) { const n = `metacarpal${ k }.${ s }`; P.local( n, mix( G.meta[ k ][ i ], G1?.meta[ k ][ i ] ) ); P.fk( n ); }
		for ( let k = 1; k <= 5; k ++ ) G.fingers[ k ].forEach( ( q, j ) => { const n = `finger${ k }-${ j + 1 }.${ s }`; P.local( n, mix( q[ i ], G1?.fingers[ k ][ j ][ i ] ) ); P.fk( n ); } );
		if ( bar ) { ( this.held ??= [] )[ i ] = bar; ( this.gripping ??= [] )[ i ] = true; this.h.doing = this; } if ( this.life ) this.liven( s, i, this.life.hold[ i ], true );

	}

	/** Bend each finger by a few more or fewer degrees than the pose says. */
	liven( s, i, by, held ) {

		const P = this.h.pose; for ( let k = held ? 1 : 2; k <= 5; k ++ ) { const l = share( held, by[ k - 1 ] ); if ( k === 1 ) { l[ 0 ] = 0; l[ 2 ] = l[ 1 ]; } for ( let j = 1; j <= 3; j ++ ) { if ( ! l[ j - 1 ] ) continue; const n = `finger${ k }-${ j }.${ s }`, b = P.ix[ n ], ax = this.hinge( s, i, k ).clone().applyQuaternion( P.q[ b ] ); P.world( n, new THREE.Quaternion().setFromAxisAngle( ax, l[ j - 1 ] * rad ).multiply( P.q[ b ] ) ); P.fk( n ); } }

	}
	/** The line a finger bends about, in its own rest frame. */
	hinge( s, i, k ) { const H = this.hand[ i ]; if ( k > 1 ) return H.k; const P = this.h.pose, m = ( this._hinge ??= [] ); return m[ i ] ??= P.r( `finger1-3.${ s }` ).clone().sub( P.r( `finger1-2.${ s }` ) ).normalize().cross( H.n ).normalize().negate(); }

	/** Wrist position and hand rotation that put bar { p, a } across the palm, knuckles toward d. */
	hold( b, i, d ) {

		const H = this.hand[ i ], a = b.a; d = d.clone().addScaledVector( a, - d.dot( a ) ).normalize();
		const q = between( H.a, H.d, a, d ), n = H.n.clone().applyQuaternion( q );
		return { q, wrist: b.p.clone().addScaledVector( d, - H.len * this.palm ).addScaledVector( n, - ( this.barR + H.len * PALM ) ) };

	}

	/** Foot flat on the floor, toes out by this many degrees. */
	footQ( s, out ) {

		const r = ( n ) => this.h.pose.r( `${ n }.${ s }` ), sg = s === 'L' ? 1 : - 1, f = r( 'foot' ), t = r( 'toe1-1' );
		return eul( 0, sg * ( out - Math.atan2( ( t.x - f.x ) * sg, t.z - f.z ) / rad ), 0 );

	}

	/** Muscle, joint creases, cloth: the shapes worked out live where there are any; else, for the films, the baked ones, sampled at six rep positions. */
	correct( p ) { if ( ! this.raw && this.h.shapes( p ) ) return; const c = clamp( p, 0, 1 ) * 5; for ( let k = 0; k < 6; k ++ ) this.h.setMorph( `c${ k }`, this.raw ? 0 : Math.max( 0, 1 - Math.abs( c - k ) ) * ( this.h.ease ?? 1 ) ); }

	/** Joint angles in degrees and distances in metres, read back from the solved skeleton: what a motion lab would report. */
	measure() {

		const P = this.h.pose, at = ( n ) => P.at( n ), deg = ( a, b ) => a.angleTo( b ) / rad, sub = ( a, b ) => at( a ).clone().sub( at( b ) ), up = V( 0, 1, 0 );
		const side = ( s ) => { const j = ( n ) => `${ n }.${ s }`, trunk = sub( 'neck01', 'root' ), th = sub( j( 'lowerleg01' ), j( 'upperleg01' ) ), sh = sub( j( 'foot' ), j( 'lowerleg01' ) ), hu = sub( j( 'lowerarm01' ), j( 'upperarm01' ) ), fo = sub( j( 'wrist' ), j( 'lowerarm01' ) );
			const lat = V( 1, 0, 0 ), sag = ( v ) => V( 0, v.y, v.z );
			return { elbow: deg( hu, fo ), humerus: deg( hu, V( 0, - 1, 0 ) ), wristSide: Math.asin( clamp( - fo.clone().normalize().dot( this.hand[ s === 'L' ? 0 : 1 ].a.clone().applyQuaternion( P.rot( j( 'wrist' ) ) ) ), - 1, 1 ) ) / rad, arm: deg( hu, trunk.clone().negate() ), forearm: deg( fo, up ), forearmFront: Math.abs( Math.atan2( fo.x, fo.y ) ) / rad, hip: 180 - deg( trunk, th ), knee: deg( th, sh ), shank: deg( sag( sh ).negate(), up ), thighDrop: Math.asin( clamp( - th.clone().normalize().y, - 1, 1 ) ) / rad, scapula: 2 * Math.acos( clamp( Math.abs( P.rot( j( 'shoulder01' ) ).clone().premultiply( P.rot( 'spine01' ).clone().invert() ).w ), 0, 1 ) ) / rad, kneeOut: ( () => { const f = at( j( 'foot' ) ), t = at( j( 'toe1-1' ) ), k = at( j( 'lowerleg01' ) ), d = t.clone().sub( f ).setY( 0 ).normalize(), o = k.clone().sub( f ).setY( 0 ); return o.addScaledVector( d, - o.dot( d ) ).dot( lat ) * ( s === 'L' ? 1 : - 1 ); } )() };

		};
		const L = side( 'L' ), R = side( 'R' ), t = sub( 'neck01', 'root' ), t0 = P.r( 'neck01' ).clone().sub( P.r( 'root' ) ), out = { back: at( 'spine02' ).clone(), heel: Math.max( ...[ 'L', 'R' ].map( ( s ) => Math.abs( at( `foot.${ s }` ).y - P.r( `foot.${ s }` ).y ) ) ), trunk: ( Math.atan2( t.z, t.y ) - Math.atan2( t0.z, t0.y ) ) / rad, // against the same line standing upright
			 biacromial: at( 'upperarm01.L' ).distanceTo( at( 'upperarm01.R' ) ), asym: Math.max( ...Object.keys( L ).map( ( k ) => k === 'kneeOut' ? 0 : Math.abs( L[ k ] - R[ k ] ) ) ) };
		return Object.assign( out, L );

	}

	setHands() { // hand frames in the rest pose

		const P = this.h.pose; this.hand = [ 'L', 'R' ].map( ( s ) => {

			const w = P.r( `wrist.${ s }` ), d = P.r( `finger3-1.${ s }` ).clone().sub( w ), len = d.length(); d.normalize();
			const a = P.r( `finger5-1.${ s }` ).clone().sub( P.r( `finger2-1.${ s }` ) ); a.addScaledVector( d, - a.dot( d ) ).normalize();
			const c = P.r( `finger3-3.${ s }` ).clone().sub( P.r( `finger3-1.${ s }` ) ), n = d.clone().cross( a ); if ( n.dot( c.addScaledVector( d, - c.dot( d ) ) ) < 0 ) n.negate();
			return { d, a, n, len, k: d.clone().cross( n ).normalize() };

		} );

	}

	/** Close both hands on this bar. thumb: around, hook or same (see grip.js). */
	wrap( { thumb = this.thumb ?? 'around', barR = this.barR, palm = this.palm } = {} ) {

		this.thumb = thumb; const P = this.h.pose, H = { ...this.hand[ 0 ] }, S = fingerSizes( this.h ), both = ( q ) => [ q, mirrorQ( q ) ], made = {};
		this.grasp = ( slant ) => made[ slant ] ??= ( () => { const G = closeHand( P, H, S, { barR, palm, thumb, slant } ); return { ...G, meta: Object.fromEntries( Object.entries( G.meta ).map( ( [ k, q ] ) => [ k, both( q ) ] ) ), fingers: Object.fromEntries( Object.entries( G.fingers ).map( ( [ k, l ] ) => [ k, l.map( both ) ] ) ) }; } )();
		const G = this.grasp( 0 ); this.grips = [ G ]; return this.grip = G.report;

	}

	/** Distance (m) from each finger joint's centre to the bar surface: the grip check. */
	gripReport( u ) {

		const P = this.h.pose, o = {};
		[ 'L', 'R' ].forEach( ( s, i ) => { const b = this.bar( this.max ? THREE.MathUtils.lerp( this.min, this.max, u ) : u, i ); for ( let k = 1; k <= 5; k ++ ) {

			// the tip lies one more phalanx past the last joint
			const j = [ 1, 2, 3 ].map( ( n ) => P.at( `finger${ k }-${ n }.${ s }` ).clone() ), r2 = P.r( `finger${ k }-2.${ s }` ), r3 = P.r( `finger${ k }-3.${ s }` );
			j.push( r3.clone().sub( r2 ).multiplyScalar( 0.85 ).applyQuaternion( P.rot( `finger${ k }-3.${ s }` ) ).add( j[ 2 ] ) );
			o[ s + k ] = j.map( ( p ) => { const d = p.sub( b.p ); return + ( ( d.addScaledVector( b.a, - d.dot( b.a ) ).length() - this.barR ) * 1000 ).toFixed( 1 ); } );

		} } );
		return o;

	}

	leg( s, target, pole, fq, exact = false ) { // the split hip bends the thigh a little short, so aim past the target until the ankle is on it

		const P = this.h.pose, foot = P.ix[ `foot.${ s }` ], S = P.at( `upperleg01.${ s }` ).clone(), d = target.clone().sub( S ).normalize(), K = P.ix[ `lowerleg01.${ s }` ], len = P.r( `foot.${ s }` ).distanceTo( P.r( `lowerleg01.${ s }` ) );
		const miss = ( x ) => { this.stride( s, target.clone().addScaledVector( d, x ), pole, fq, target ); return P.p[ K ].distanceTo( target ) - len; };
		let a = 0, fa = miss( 0 ), b = 0.012, fb = miss( b );
		for ( let k = 0; k < 8 && Math.abs( fb ) > 1e-4 && Math.abs( fb - fa ) > 1e-7; k ++ ) { const c = clamp( b - fb * ( b - a ) / ( fb - fa ), - 0.2, 0.2 ); a = b; fa = fb; b = c; fb = miss( c ); }
		if ( exact && Math.abs( fb ) > 2e-4 ) { // stepped past a straight leg, where nothing changes any more: close in between a bent leg and a straight one instead

			let lo = - 0.06, hi = Math.min( 0.2, ( P.r( `lowerleg01.${ s }` ).distanceTo( P.r( `upperleg01.${ s }` ) ) + len ) * 0.9995 - target.distanceTo( S ) ); const fl = miss( lo ), fh = miss( hi );
			if ( hi > lo && fl * fh < 0 ) for ( let k = 0; k < 14; k ++ ) { const m = ( lo + hi ) / 2; if ( miss( m ) * fl > 0 ) lo = m; else hi = m; } else if ( Math.abs( fl ) < Math.abs( fh ) ) miss( lo );

		}
		return P.p[ foot ].distanceTo( target );

	}

	stride( s, target, pole, fq, end ) {

		const P = this.h.pose, n = ( x ) => `${ x }.${ s }`, S = P.at( n( 'upperleg01' ) ).clone();
		const u0 = P.r( n( 'lowerleg01' ) ).clone().sub( P.r( n( 'upperleg01' ) ) ), f0 = P.r( n( 'foot' ) ).clone().sub( P.r( n( 'lowerleg01' ) ) ), h0 = V( 1, 0, 0 );
		const la = u0.length(), lb = f0.length(), d = target.clone().sub( S ), L = Math.min( d.length(), ( la + lb ) * 0.9995 ); d.normalize();
		const c = ( la * la + L * L - lb * lb ) / ( 2 * la * L ), side = pole.clone().sub( S ); side.addScaledVector( d, - side.dot( d ) ).normalize();
		const u = d.clone().multiplyScalar( c ).addScaledVector( side, Math.sqrt( Math.max( 0, 1 - c * c ) ) ), f = S.clone().addScaledVector( d, L ).sub( S.clone().addScaledVector( u, la ) ).normalize(), h = u.clone().cross( f );
		const qU = between( u0, h0, u, h ), qF = between( f0, h0, f, h ), base = P.rot( n( 'pelvis' ) );
		// the hip crease spreads over two joints
		P.world( n( 'upperleg01' ), base.clone().slerp( qU, 0.80 ) ); P.world( n( 'upperleg02' ), qU );
		P.fk( n( 'upperleg01' ) );
		// split hip shortens the reach a little: re-aim the shank at the foot
		const K = P.at( n( 'lowerleg01' ) ), f2 = end.clone().sub( K ).normalize();
		P.world( n( 'lowerleg01' ), between( f0, h0, f2, h ) ); P.world( n( 'lowerleg02' ), between( f0, h0, f2, h ) ); P.world( n( 'foot' ), fq ); P.fk( n( 'lowerleg01' ) );

	}

}
