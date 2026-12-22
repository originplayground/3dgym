// What every exercise shares: hands that close on a real bar, legs planted on a real floor, correctives, and form measurement.
import * as THREE from 'three';
import { axisQ, eul, between } from './pose.js';

const V = ( x = 0, y = 0, z = 0 ) => new THREE.Vector3( x, y, z ), rad = Math.PI / 180;
const clamp = THREE.MathUtils.clamp;

export class Exercise {

	constructor( human, machine, { barR = 0.019, palm = 0.86 } = {} ) { this.h = human; this.m = machine; this.barR = barR; this.palm = palm; } // palm: where the bar crosses it, wrist to knuckles

	/** Curl the fingers of one hand to the contact angles wrap() found, a touch tighter with effort. */
	fingers( s, i, effort = 0 ) {

		const P = this.h.pose;
		for ( const [ k, ax, ang ] of this.curl[ i ] ) ang.forEach( ( deg, j ) => { const n = `finger${ k }-${ j + 1 }.${ s }`; P.local( n, ( j || k > 1 ) ? axisQ( ax.x, ax.y, ax.z, deg * ( 1 + effort * 0.012 ) ) : ang.base ); P.fk( n ); } );

	}

	/** Wrist position and hand rotation that put bar { p, a } across the palm, knuckles toward d. */
	hold( b, i, d ) {

		const H = this.hand[ i ], a = b.a; d = d.clone().addScaledVector( a, - d.dot( a ) ).normalize();
		const q = between( H.a, H.d, a, d ), n = H.n.clone().applyQuaternion( q );
		return { q, wrist: b.p.clone().addScaledVector( d, - H.len * this.palm ).addScaledVector( n, - ( this.barR + H.len * 0.115 ) ) };

	}

	/** Foot flat on the floor, toes out by this many degrees. */
	footQ( s, out ) {

		const r = ( n ) => this.h.pose.r( `${ n }.${ s }` ), sg = s === 'L' ? 1 : - 1, f = r( 'foot' ), t = r( 'toe1-1' );
		return eul( 0, sg * ( out - Math.atan2( ( t.x - f.x ) * sg, t.z - f.z ) / rad ), 0 );

	}

	/** Baked correctives (muscle, joint creases, cloth), sampled at six rep positions. */
	correct( p ) { const c = clamp( p, 0, 1 ) * 5; for ( let k = 0; k < 6; k ++ ) this.h.setMorph( `c${ k }`, this.raw ? 0 : Math.max( 0, 1 - Math.abs( c - k ) ) ); }

	/** Joint angles in degrees and distances in metres, read back from the solved skeleton: what a motion lab would report. */
	measure() {

		const P = this.h.pose, at = ( n ) => P.at( n ), deg = ( a, b ) => a.angleTo( b ) / rad, sub = ( a, b ) => at( a ).clone().sub( at( b ) ), up = V( 0, 1, 0 );
		const side = ( s ) => { const j = ( n ) => `${ n }.${ s }`, trunk = sub( 'neck01', 'root' ), th = sub( j( 'lowerleg01' ), j( 'upperleg01' ) ), sh = sub( j( 'foot' ), j( 'lowerleg01' ) ), hu = sub( j( 'lowerarm01' ), j( 'upperarm01' ) ), fo = sub( j( 'wrist' ), j( 'lowerarm01' ) );
			const lat = V( 1, 0, 0 ), sag = ( v ) => V( 0, v.y, v.z );
			return { elbow: deg( hu, fo ), arm: deg( hu, trunk.clone().negate() ), forearm: deg( fo, up ), forearmFront: Math.abs( Math.atan2( fo.x, fo.y ) ) / rad, hip: 180 - deg( trunk, th ), knee: deg( th, sh ), shank: deg( sag( sh ).negate(), up ), thighDrop: Math.asin( clamp( - th.clone().normalize().y, - 1, 1 ) ) / rad, scapula: 2 * Math.acos( clamp( Math.abs( P.rot( j( 'shoulder01' ) ).clone().premultiply( P.rot( 'spine01' ).clone().invert() ).w ), 0, 1 ) ) / rad, kneeOut: ( () => { const f = at( j( 'foot' ) ), t = at( j( 'toe1-1' ) ), k = at( j( 'lowerleg01' ) ), d = t.clone().sub( f ).setY( 0 ).normalize(), o = k.clone().sub( f ).setY( 0 ); return o.addScaledVector( d, - o.dot( d ) ).dot( lat ) * ( s === 'L' ? 1 : - 1 ); } )() };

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

	/** Close each finger joint by joint until it touches the bar, for this hand on this bar. */
	wrap() {

		const P = this.h.pose, FLESH = [ 0, 0.0105, 0.0092, 0.0082 ].map( ( x ) => x * this.h.body.height / 1.8 );
		this.curl = [ 'L', 'R' ].map( ( s, i ) => {

			const H = this.hand[ i ], r = ( n ) => P.r( `${ n }.${ s }` ), w = r( 'wrist' );
			// the bar in the hand's rest frame
			const bar = w.clone().addScaledVector( H.d, H.len * this.palm ).addScaledVector( H.n, this.barR + H.len * 0.115 );
			const dist = ( p ) => { const d = p.clone().sub( bar ); return d.addScaledVector( H.a, - d.dot( H.a ) ).length() - this.barR; };
			return [ 1, 2, 3, 4, 5 ].map( ( k ) => {

				const j = [ 1, 2, 3 ].map( ( n ) => r( `finger${ k }-${ n }` ) ), tip = j[ 2 ].clone().addScaledVector( j[ 2 ].clone().sub( j[ 1 ] ), 0.85 ), pts = [ ...j, tip ];
				const ang = [ 0, 0, 0 ]; let q = new THREE.Quaternion(), at = j[ 0 ].clone(), ax = H.k, from = 0;
				if ( k === 1 ) { // thumb: swing under the bar first, then close toward the little finger

					const T0 = j[ 1 ].clone().sub( j[ 0 ] ).normalize(), goal = H.n.clone().multiplyScalar( 0.86 ).addScaledVector( H.d, 0.10 ).addScaledVector( H.a, 0.10 ).normalize();
					ang.base = new THREE.Quaternion().setFromUnitVectors( T0, goal ); q = ang.base.clone(); ax = T0.clone().cross( H.a.clone().multiplyScalar( 0.8 ).addScaledVector( H.d, 0.6 ).normalize() ).normalize();
					at.add( j[ 1 ].clone().sub( j[ 0 ] ).applyQuaternion( q ) ); from = 1;

				}

				const cap = k === 1 ? [ 0, 80, 85 ] : [ 92, 112, 80 ];
				for ( let n = from; n < 3; n ++ ) {

					const seg = pts[ n + 1 ].clone().sub( pts[ n ] ); let best = 0;
					for ( let a = 0; a <= cap[ n ]; a += 1 ) { if ( dist( at.clone().add( seg.clone().applyQuaternion( q.clone().multiply( axisQ( ax.x, ax.y, ax.z, a ) ) ) ) ) < FLESH[ n + 1 ] ) break; best = a; }
					ang[ n ] = best; q.multiply( axisQ( ax.x, ax.y, ax.z, best ) ); at.add( seg.applyQuaternion( q ) );

				}

				return [ k, ax, ang ];

			} );

		} );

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

	leg( s, target, pole, fq ) { // the split hip bends the thigh a little short, so aim past the target until the ankle is on it

		const P = this.h.pose, foot = P.ix[ `foot.${ s }` ], S = P.at( `upperleg01.${ s }` ).clone(), d = target.clone().sub( S ).normalize(), K = P.ix[ `lowerleg01.${ s }` ], len = P.r( `foot.${ s }` ).distanceTo( P.r( `lowerleg01.${ s }` ) );
		const miss = ( x ) => { this.stride( s, target.clone().addScaledVector( d, x ), pole, fq, target ); return P.p[ K ].distanceTo( target ) - len; };
		let a = 0, fa = miss( 0 ), b = 0.012, fb = miss( b );
		for ( let k = 0; k < 8 && Math.abs( fb ) > 1e-4 && Math.abs( fb - fa ) > 1e-7; k ++ ) { const c = clamp( b - fb * ( b - a ) / ( fb - fa ), - 0.2, 0.2 ); a = b; fa = fb; b = c; fb = miss( c ); }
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
