// Shoulder press on src/assets/shoulder-press. The machine's own geometry is the only source of truth:
// grips come from the press arm, seat and back pad from ray casts, and the body is solved onto them.
import * as THREE from 'three';
import { DIM } from '../assets/shoulder-press/index.js';
import { axisQ, eul, between } from './pose.js';

const V = ( x = 0, y = 0, z = 0 ) => new THREE.Vector3( x, y, z ), rad = Math.PI / 180;
const clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp, ss = THREE.MathUtils.smoothstep;
// centre line of the wide (pronated) part of the handle, machine space (see `hp` in the machine's index.js)
const BAR = [ V( 0.5, 1.018, 0.205 ), V( 0.297, 1.07, 0.236 ) ], BAR_R = 0.019, PALM = 0.86; // where the bar crosses the palm, wrist to knuckles

export class ShoulderPress {

	constructor( human, machine, { seat = 1, grip = 0.62 } = {} ) {

		this.h = human; this.m = machine; this.ud = machine.userData;
		this.ud.setSeatHeight( seat ); this.ud.setPress( 0 ); machine.updateMatrixWorld( true );
		const pivot = V( 0, DIM.pivot.y, DIM.pivot.z ), arm = this.ud.parts.arm;
		this.arm = arm;
		this.gripLocal = [ 1, - 1 ].map( ( s ) => { const p = BAR[ 0 ].clone().lerp( BAR[ 1 ], grip ); p.x *= s; return p.sub( pivot ); } );
		this.axisLocal = [ 1, - 1 ].map( ( s ) => { const d = BAR[ 0 ].clone().sub( BAR[ 1 ] ).normalize(); d.x *= s; return d; } ); // toward the outside
		// pads, by ray cast in the machine's frame
		const inv = machine.matrixWorld.clone().invert(), pads = [];
		machine.traverse( ( o ) => { if ( o.isMesh && /pad/i.test( o.name ) ) pads.push( o ); } );
		const ray = new THREE.Raycaster(), cast = ( o, d ) => { ray.set( o.applyMatrix4( machine.matrixWorld ), d.transformDirection( machine.matrixWorld ) ); const h = ray.intersectObjects( pads, false )[ 0 ]; return h ? h.point.clone().applyMatrix4( inv ) : null; };
		const off = DIM.shift;
		this.seatAt = cast( V( off.x, 0.62, off.z + 0.36 ), V( 0, - 1, 0 ) );
		const b1 = cast( V( off.x, 0.72, 2 ), V( 0, 0, - 1 ) ), b2 = cast( V( off.x, 1.0, 2 ), V( 0, 0, - 1 ) );
		this.back = { p: b1, lean: Math.atan2( b1.z - b2.z, b2.y - b1.y ) };
		this.cx = off.x;
		const lean = Math.tan( this.back.lean ); if ( human.hair ) human.hair.backZ = ( y ) => y < 1.32 ? this.back.p.z - ( y - this.back.p.y ) * lean + 0.012 : - 9; // the ponytail lies on the pad
		this.setHands(); this.wrap(); this.limits();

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
			const bar = w.clone().addScaledVector( H.d, H.len * PALM ).addScaledVector( H.n, BAR_R + H.len * 0.115 );
			const dist = ( p ) => { const d = p.clone().sub( bar ); return d.addScaledVector( H.a, - d.dot( H.a ) ).length() - BAR_R; };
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

	/** World frame of the bar under each hand, for a press position. */
	bar( u, i ) {

		this.ud.setPress( u ); this.arm.updateWorldMatrix( true, false );
		const inv = this.m.matrixWorld.clone().invert().multiply( this.arm.matrixWorld );
		return { p: this.gripLocal[ i ].clone().applyMatrix4( inv ), a: this.axisLocal[ i ].clone().transformDirection( inv ) };

	}

	limits() { // furthest press this person's arms reach with a soft elbow

		this.max = 1;
		for ( let u = 1; u > 0.4; u -= 0.02 ) { this.max = u; if ( this.solve( { p: 1 } ).slack < 0.002 ) break; }

	}

	/**
	 * p 0..1 rep position; the rest are additive layers that make it breathe.
	 * { effort, breath, sway, look: [yaw, pitch] , fatigue }
	 */
	solve( { p, effort = 0, breath = 0, sway = 0, look = [ 0, 0 ], tremor = 0, drive = 0 } ) {

		const P = this.h.pose, B = this.h.body, u = p * this.max;
		const lean = this.back.lean / rad, arch = 5 + effort * 2.5 + breath * 1.2;
		const rq = eul( - lean + 7, 0, sway * 0.4 );
		// hips on the seat, spine against the pad
		const hipOff = P.r( 'upperleg01.L' ).clone().sub( P.r( 'root' ) ); hipOff.x = 0; hipOff.applyQuaternion( rq );
		const root = V( this.cx, this.seatAt.y + B.thigh * 0.80, this.back.p.z + 0.13 ).sub( hipOff );
		const trunk = () => {

			P.begin( root, rq );
			P.world( 'spine05', eul( - lean + 5, 0, sway * 0.3 ) );
			P.world( 'spine04', eul( - lean + 2 - arch * 0.3, 0, 0 ) );
			P.world( 'spine03', eul( - lean + 0 - arch * 0.5, 0, - sway * 0.2 ) );
			P.world( 'spine02', eul( - lean + 1.5 - arch * 0.45 - breath * 0.8, 0, - sway * 0.4 ) );
			P.world( 'spine01', eul( - lean + 3 - arch * 0.1 - breath * 1.4, 0, - sway * 0.5 ) );
			P.fk();

		};
		trunk();
		const padZ = ( y ) => this.back.p.z - ( y - this.back.p.y ) * Math.tan( this.back.lean );
		const s2 = P.at( 'spine02' ); root.z += padZ( s2.y ) + B.upperBack / Math.cos( this.back.lean ) - 0.012 - s2.z; trunk();
		// neck and head: eyes level, chin tucks back as the handles pass, then through
		const tuck = Math.sin( Math.min( 1, p * 1.6 ) * Math.PI ) ** 2 * 3;
		const hx = - 2 + look[ 1 ] - tuck * 0.4 + effort * 1.5 - drive * 2, hy = look[ 0 ];
		P.world( 'neck01', eul( - lean * 0.35 + 6, hy * 0.2, 0 ) ); P.world( 'neck02', eul( - lean * 0.2 + 4 + tuck * 0.4, hy * 0.45, 0 ) );
		P.world( 'neck03', eul( hx + 2, hy * 0.75, sway * 0.4 ) ); P.world( 'head', eul( hx, hy, sway * 0.6 ) ); P.fk( 'neck01' );
		// shoulder girdle: upward rotation with elevation (about 1 deg per 2 deg of arm), depressed and set at the bottom
		const up = lerp( 5, 25, p ) + breath * 1.2 + effort * 1.5;
		let slack = 0; const out = [];
		const top = P.rot( 'spine01' );
		[ 'L', 'R' ].forEach( ( s, i ) => {

			const sg = i ? - 1 : 1, bar = this.bar( u, i ), H = this.hand[ i ];
			P.world( `clavicle.${ s }`, eul( 0, sg * lerp( 7, 2, p ), sg * up * 0.62 ).multiply( top ) );
			P.world( `shoulder01.${ s }`, eul( 0, sg * lerp( 9, 3, p ), sg * up ).multiply( top ) );
			P.fk( `clavicle.${ s }` );
			// hand: bar across the palm, fingers up, wrist slightly laid back
			const tilt = lerp( 24, 14, p ) * rad, d = V( - sg * 0.10, Math.cos( tilt ), - Math.sin( tilt ) );
			const a = bar.a.clone(); d.addScaledVector( a, - d.dot( a ) ).normalize();
			const q = between( H.a, H.d, a, d ), n = H.n.clone().applyQuaternion( q );
			const wrist = bar.p.clone().addScaledVector( d, - H.len * PALM ).addScaledVector( n, - ( BAR_R + H.len * 0.115 ) );
			if ( tremor ) wrist.addScaledVector( n, 0 );
			const S = P.at( `upperarm01.${ s }` );
			// elbow travels just in front of the shoulder plane, then under the hand
			const pole = S.clone().add( V( sg * lerp( 0.42, 0.75, p ), lerp( - 1, - 0.25, p ), lerp( 0.24, 0.42, p ) ) );
			const r = P.limb( `upperarm01.${ s }`, `upperarm02.${ s }`, `lowerarm01.${ s }`, `lowerarm02.${ s }`, `wrist.${ s }`, wrist, pole, q, { twist: 0.35, roll: 0.6, reach: 0.992 } );
			slack = Math.max( slack, r.over ); out.push( { ...r, grip: bar.p, wrist } );
			// fingers: contact angles found once by wrap(), tightened a touch with effort
			for ( const [ k, ax, ang ] of this.curl[ i ] ) ang.forEach( ( deg, j ) => P.local( `finger${ k }-${ j + 1 }.${ s }`, ( j || k > 1 ) ? axisQ( ax.x, ax.y, ax.z, deg * ( 1 + effort * 0.012 ) ) : ang.base ) || P.fk( `finger${ k }-${ j + 1 }.${ s }` ) );

		} );
		// legs: feet flat and wide, knees over them, quiet drive through the floor
		[ 'L', 'R' ].forEach( ( s, i ) => {

			const sg = i ? - 1 : 1, hip = P.at( `upperleg01.${ s }` ).clone(), r = ( n ) => P.r( `${ n }.${ s }` );
			const thigh = r( 'lowerleg01' ).distanceTo( r( 'upperleg01' ) ), foot = r( 'foot' );
			const kneeX = this.cx + sg * ( 0.20 + 0.002 * effort ), out2 = 13;
			const target = ( this.plant ??= [] )[ i ] ??= V( kneeX + sg * 0.012, foot.y, hip.z + thigh * 0.93 ); // planted once, never slides
			P.world( `pelvis.${ s }`, rq ); P.fk( `pelvis.${ s }` );
			const rest = Math.atan2( ( P.r( `toe1-1.${ s }` ).x - foot.x ) * sg, P.r( `toe1-1.${ s }` ).z - foot.z ) / rad;
			const fq = eul( 0, sg * ( out2 - rest ), 0 );
			this.leg( s, target, V( kneeX, hip.y + 1.2, hip.z + 1.4 ), fq );

		} );
		// baked correctives (deltoid, armpit, hip, cloth folds), sampled at p = 0, 1/3, 2/3, 1
		const c = clamp( p, 0, 1 ) * 3; for ( let k = 0; k < 4; k ++ ) this.h.setMorph( `c${ k }`, this.raw ? 0 : Math.max( 0, 1 - Math.abs( c - k ) ) );
		return { slack, hands: out };

	}

	/** Distance (m) from each finger joint's centre to the bar surface: the grip check. */
	gripReport( u ) {

		const P = this.h.pose, o = {};
		[ 'L', 'R' ].forEach( ( s, i ) => { const b = this.bar( u * this.max, i ); for ( let k = 1; k <= 5; k ++ ) {

			// the tip lies one more phalanx past the last joint
			const j = [ 1, 2, 3 ].map( ( n ) => P.at( `finger${ k }-${ n }.${ s }` ).clone() ), r2 = P.r( `finger${ k }-2.${ s }` ), r3 = P.r( `finger${ k }-3.${ s }` );
			j.push( r3.clone().sub( r2 ).multiplyScalar( 0.85 ).applyQuaternion( P.rot( `finger${ k }-3.${ s }` ) ).add( j[ 2 ] ) );
			o[ s + k ] = j.map( ( p ) => { const d = p.sub( b.p ); return + ( ( d.addScaledVector( b.a, - d.dot( b.a ) ).length() - BAR_R ) * 1000 ).toFixed( 1 ); } );

		} } );
		return o;

	}

	leg( s, target, pole, fq ) {

		const P = this.h.pose, n = ( x ) => `${ x }.${ s }`, S = P.at( n( 'upperleg01' ) ).clone();
		const u0 = P.r( n( 'lowerleg01' ) ).clone().sub( P.r( n( 'upperleg01' ) ) ), f0 = P.r( n( 'foot' ) ).clone().sub( P.r( n( 'lowerleg01' ) ) ), h0 = V( 1, 0, 0 );
		const la = u0.length(), lb = f0.length(), d = target.clone().sub( S ), L = Math.min( d.length(), ( la + lb ) * 0.995 ); d.normalize();
		const c = ( la * la + L * L - lb * lb ) / ( 2 * la * L ), side = pole.clone().sub( S ); side.addScaledVector( d, - side.dot( d ) ).normalize();
		const u = d.clone().multiplyScalar( c ).addScaledVector( side, Math.sqrt( Math.max( 0, 1 - c * c ) ) ), f = S.clone().addScaledVector( d, L ).sub( S.clone().addScaledVector( u, la ) ).normalize(), h = u.clone().cross( f );
		const qU = between( u0, h0, u, h ), qF = between( f0, h0, f, h ), base = P.rot( n( 'pelvis' ) );
		// the hip crease spreads over two joints
		P.world( n( 'upperleg01' ), base.clone().slerp( qU, 0.80 ) ); P.world( n( 'upperleg02' ), qU );
		P.fk( n( 'upperleg01' ) );
		// split hip shortens the reach a little: re-aim the shank at the foot
		const K = P.at( n( 'lowerleg01' ) ), f2 = target.clone().sub( K ).normalize();
		P.world( n( 'lowerleg01' ), between( f0, h0, f2, h ) ); P.world( n( 'lowerleg02' ), between( f0, h0, f2, h ).slerp( fq, 0.08 ) ); P.world( n( 'foot' ), fq ); P.fk( n( 'lowerleg01' ) );

	}

}
