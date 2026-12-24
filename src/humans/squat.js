// High-bar back squat in the power rack. Nothing here is keyframed: feet are planted, the bar stays over the middle of the foot,
// and the trunk angle is solved so that it runs parallel to the shins. Depth is the hip joint level with the knee joint.
import * as THREE from 'three';
import { eul } from './pose.js';
import { Exercise } from './exercise.js';
import { bare } from './skin.js';

const V = ( x = 0, y = 0, z = 0 ) => new THREE.Vector3( x, y, z ), lerp = THREE.MathUtils.lerp, rad = Math.PI / 180;

export class BackSquat extends Exercise {

	static label = 'Back squat';

	/** rig = { group, bar: Object3D whose origin is the bar's centre, along X } */
	constructor( human, rig, { stance = 1.05, toes = 18, z = - 0.16 } = {} ) {

		super( human, rig.group, { barR: 0.014, palm: 0.84 } ); this.barObj = rig.bar; this.startsTop = true; this.stick = 0.34; this.z = z; this.setHands(); this.fit( { stance, toes } );

	}

	fit( { stance = this.stance, toes = this.toes } = {} ) {

		Object.assign( this, { stance, toes } ); const P = this.h.pose, H = this.h.body.height / 1.8; this.wrap();
		// the shelf: where a bar comes to rest on the upper back, read off the skin
		const y0 = P.r( 'upperarm01.L' ).y + 0.066 * H; let z0 = 0; for ( const n of [ 'body', 'head' ] ) { const a = this.h.meshes[ n ].geometry.attributes.position, on = bare( this.h, n ); for ( let i = 0; i < a.count; i ++ ) { if ( ! on( i ) ) continue; const dy = a.getY( i ) - y0; if ( Math.abs( a.getX( i ) ) < 0.12 && Math.abs( dy ) < this.barR ) z0 = Math.min( z0, a.getZ( i ) - Math.sqrt( this.barR ** 2 - dy * dy ) ); } }
		this.shelf = V( 0, y0, z0 - ( this.h.body.cloth ?? 0.003 ) - 0.005 ).sub( P.r( 'spine01' ) );
		const f = P.r( 'foot.L' ), t = P.r( 'toe1-1.L' ), len = Math.hypot( t.x - f.x, t.z - f.z ); this.mid = this.z; // bar line: over the arch
		this.feet = [ 1, - 1 ].map( ( sg ) => V( sg * P.r( 'upperarm01.L' ).x * stance, f.y, this.z - len * 0.42 * Math.cos( toes * rad ) ) );
		this.gripX = P.r( 'upperarm01.L' ).x * ( this.h.who === 'male' ? 1.58 : 1.95 );
		const leg = P.r( 'upperleg01.L' ).distanceTo( P.r( 'lowerleg01.L' ) ) + P.r( 'lowerleg01.L' ).distanceTo( P.r( 'foot.L' ) );
		this.top = f.y + Math.sqrt( ( leg * 0.9970 ) ** 2 - ( this.feet[ 0 ].x - P.r( 'upperleg01.L' ).x ) ** 2 ) - 0.002; this.low = this.top * 0.5;
		let lo = f.y + 0.15, hi = this.top - 0.1; for ( let n = 0; n < 18; n ++ ) { const y = ( lo + hi ) / 2, k = this.balance( y ); if ( k.knee.y > y - ( this.deeper ?? 0 ) ) lo = y; else hi = y; } this.low = hi;
		// settle the bar on the posed skin: it sinks a few millimetres into the traps, never through them
		const body = this.h.meshes.body, a = body.geometry.attributes.position, near = [], v = V(), on = bare( this.h, 'body' ); for ( let i = 0; i < a.count; i ++ ) if ( on( i ) && Math.abs( a.getX( i ) ) < this.gripX * 0.62 && Math.abs( a.getY( i ) - y0 ) < 0.09 ) near.push( i );
		for ( let n = 0; n < 4; n ++ ) { this.solve( { p: 0.5 } ); this.h.commit( 0, 0 ); const o = this.barObj.position; let d = 1; for ( const i of near ) { body.getVertexPosition( i, v ); d = Math.min( d, Math.hypot( v.y - o.y, v.z - o.z ) ); } this.shelf.z -= THREE.MathUtils.clamp( this.barR - 0.004 - d, - 0.01, 0.01 ); }
		// the hip crease spreads over two joints, so finish on the solved skeleton itself: thigh one degree past level
		for ( let n = 0; n < 6; n ++ ) { this.solve( { p: 0 } ); const a = P.at( 'upperleg01.L' ), k = P.at( 'lowerleg01.L' ); this.low -= a.y - k.y + 0.007; }

	}

	/** Lean, hip and knee for a hip height: bar over mid-foot, trunk parallel to the shin. */
	balance( hipY ) {

		const P = this.h.pose, hip0 = P.r( 'upperleg01.L' ), up = P.r( 'spine01' ).clone().sub( hip0 ).add( this.shelf ), A = this.feet[ 0 ], la = P.r( 'lowerleg01.L' ).distanceTo( hip0 ), lb = P.r( 'foot.L' ).distanceTo( P.r( 'lowerleg01.L' ) ), out = V( Math.sin( ( this.toes + 9 ) * rad ), 0, Math.cos( ( this.toes + 9 ) * rad ) );
		let lo = - 2, hi = 62, r; for ( let n = 0; n < 22; n ++ ) {

			const a = ( lo + hi ) / 2, c = Math.cos( a * rad ), s = Math.sin( a * rad ), z = this.mid - ( up.y * s + up.z * c ), S = V( hip0.x, hipY, z ), d = A.clone().sub( S ), L = Math.min( d.length(), ( la + lb ) * 0.9994 ); d.normalize();
			const k = ( la * la + L * L - lb * lb ) / ( 2 * la * L ), side = out.clone().addScaledVector( d, - out.dot( d ) ).normalize(), knee = S.clone().addScaledVector( d, la * k ).addScaledVector( side, la * Math.sqrt( Math.max( 0, 1 - k * k ) ) );
			r = { lean: a, hip: S, knee, shank: Math.atan2( knee.z - A.z, knee.y - A.y ) / rad }; if ( a < r.shank ) lo = a; else hi = a;

		}

		return r;

	}

	bar( p, i ) { const o = this.barObj; return { p: V( ( i ? - 1 : 1 ) * this.gripX, o.position.y, o.position.z ), a: V( i ? - 1 : 1, 0, 0 ) }; }

	solve( { p, effort = 0, breath = 0, sway = 0, look = [ 0, 0 ], drive = 0 } ) {

		const P = this.h.pose, b = this.balance( lerp( this.low, this.top, p ) ), a = b.lean, rq = eul( a, 0, sway * 0.15 );
		const off = P.r( 'upperleg01.L' ).clone().sub( P.r( 'root' ) ); off.x = 0; off.applyQuaternion( rq ); P.begin( V( 0, b.hip.y, b.hip.z ).sub( off ), rq ); // one rigid, braced column from pelvis to bar
		for ( const n of [ 'spine05', 'spine04', 'spine03', 'spine02', 'spine01' ] ) P.world( n, rq ); P.fk();
		const s1 = P.at( 'spine01' ), at = s1.clone().add( this.shelf.clone().applyQuaternion( rq ) ); this.barObj.position.set( 0, at.y, at.z ); this.barObj.updateMatrixWorld( true );
		const hx = a * 0.20 - 4 + look[ 1 ] + effort * 1.2, hy = look[ 0 ]; // gaze ahead and slightly up, neck long
		P.world( 'neck01', eul( a * 0.86 + 5, hy * 0.2, 0 ) ); P.world( 'neck02', eul( a * 0.62 + 3, hy * 0.45, 0 ) ); P.world( 'neck03', eul( hx + a * 0.18 + 1, hy * 0.75, 0 ) ); P.world( 'head', eul( hx, hy, sway * 0.2 ) ); P.fk( 'neck01' );
		let slack = 0; const hands = [];
		[ 'L', 'R' ].forEach( ( s, i ) => {

			const sg = i ? - 1 : 1, g = this.bar( p, i );
			P.world( `clavicle.${ s }`, rq.clone().multiply( eul( 0, sg * 15, - sg * 5 ) ) ); P.world( `shoulder01.${ s }`, rq.clone().multiply( eul( 0, sg * 22, - sg * 8 ) ) ); P.fk( `clavicle.${ s }` );
			const S = P.at( `upperarm01.${ s }` ).clone(), pole = S.clone().add( V( sg * 0.32, - 1, - 0.34 ).applyQuaternion( rq ) ); // elbows under the bar, not winged back
			const k = this.hold( g, i, V( - sg * 0.12, 1, - 0.16 ).applyQuaternion( eul( a * 0.8, 0, 0 ) ) ), r = P.limb( `upperarm01.${ s }`, `upperarm02.${ s }`, `lowerarm01.${ s }`, `lowerarm02.${ s }`, `wrist.${ s }`, k.wrist, pole, k.q, { twist: 0.35, roll: 0.6, reach: 0.99 } );
			slack = Math.max( slack, r.over ); hands.push( { ...r, grip: g.p, wrist: k.wrist } ); this.fingers( s, i, effort );

		} );
		[ 'L', 'R' ].forEach( ( s, i ) => { // the knee travels in the line of the toes

			const sg = i ? - 1 : 1, f = this.feet[ i ], lb = P.r( `foot.${ s }` ).distanceTo( P.r( `lowerleg01.${ s }` ) ), t = this.toes * rad, k = b.shank * rad, fwd = lb * Math.sin( k ) + 0.10;
			P.world( `pelvis.${ s }`, rq ); P.fk( `pelvis.${ s }` ); this.leg( s, f, V( f.x + sg * Math.sin( t ) * fwd, f.y + lb * Math.cos( k ), f.z + Math.cos( t ) * fwd ), this.footQ( s, this.toes ) );

		} );
		this.correct( p ); return { slack, hands, lean: a, shank: b.shank, barOff: at.z - this.mid };

	}

}
