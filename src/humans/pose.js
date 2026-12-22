// Pose solver. The skeleton's rest pose has identity rotations, so every joint is posed by its WORLD
// rotation and converted to local at the end. Limbs are solved analytically onto real contact points.
import * as THREE from 'three';

const V = ( x = 0, y = 0, z = 0 ) => new THREE.Vector3( x, y, z ), Q = () => new THREE.Quaternion();
const rad = Math.PI / 180;
export const axisQ = ( x, y, z, deg ) => Q().setFromAxisAngle( V( x, y, z ).normalize(), deg * rad );
/** Rotation (degrees) applied x, then y, then z, in world axes. */
export const eul = ( x, y, z ) => axisQ( 0, 0, 1, z ).multiply( axisQ( 0, 1, 0, y ) ).multiply( axisQ( 1, 0, 0, x ) );

function frame( a, b ) { // orthonormal: a, b made square to a, a x b

	const x = a.clone().normalize(), y = b.clone().addScaledVector( x, - b.dot( x ) ).normalize();
	return new THREE.Matrix4().makeBasis( x, y, x.clone().cross( y ) );

}

/** World rotation taking rest frame (a0, b0) onto (a, b). */
export function between( a0, b0, a, b ) {

	return Q().setFromRotationMatrix( frame( a, b ).multiply( frame( a0, b0 ).transpose() ) );

}

export class Pose {

	constructor( bones ) { // [{ name, parent, head: Vector3 }]

		this.names = bones.map( ( b ) => b.name ); this.ix = Object.fromEntries( this.names.map( ( n, i ) => [ n, i ] ) );
		this.parent = bones.map( ( b ) => b.parent ); this.rest = bones.map( ( b ) => b.head.clone() );
		this.q = bones.map( () => Q() ); this.p = bones.map( () => V() ); this.set = bones.map( () => false );
		this.kids = bones.map( () => [] ); this.parent.forEach( ( p, i ) => p >= 0 && this.kids[ p ].push( i ) );
		this.order = []; const walk = ( i ) => { this.order.push( i ); this.kids[ i ].forEach( walk ); }; walk( this.parent.indexOf( - 1 ) );
		this.at0 = []; this.order.forEach( ( i, k ) => { this.at0[ i ] = k; } ); // depth-first: a subtree is one contiguous run
		this.size = bones.map( () => 1 ); for ( const i of [ ...this.order ].reverse() ) if ( this.parent[ i ] >= 0 ) this.size[ this.parent[ i ] ] += this.size[ i ];
		this.r = ( n ) => this.rest[ this.ix[ n ] ]; this.rootPos = V();

	}

	begin( root, rootQ ) { this.set.fill( false ); this.rootPos.copy( root ); this.world( 'root', rootQ ); }
	/** Set a joint's world rotation. Children without one inherit it. */
	world( n, q ) { const i = this.ix[ n ]; this.q[ i ].copy( q ); this.set[ i ] = true; }
	/** Rotate relative to the parent's posed rotation (world-axis rotation in the parent's rest frame). */
	local( n, q ) { const i = this.ix[ n ]; this.world( n, this.q[ this.parent[ i ] ].clone().multiply( q ) ); }
	fk( from = 'root' ) {

		const s = this.at0[ this.ix[ from ] ], e = s + this.size[ this.ix[ from ] ];
		for ( let k = s; k < e; k ++ ) {

			const i = this.order[ k ];
			const p = this.parent[ i ];
			if ( p < 0 ) this.p[ i ].copy( this.rootPos );
			else {

				if ( ! this.set[ i ] ) this.q[ i ].copy( this.q[ p ] );
				this.p[ i ].copy( this.rest[ i ] ).sub( this.rest[ p ] ).applyQuaternion( this.q[ p ] ).add( this.p[ p ] );

			}

		}

	}
	at( n ) { return this.p[ this.ix[ n ] ]; }
	rot( n ) { return this.q[ this.ix[ n ] ]; }

	/**
	 * Two-bone limb with split (twist) segments. a1,a2 = upper pair, b1,b2 = lower pair, end = wrist/ankle.
	 * Puts `end` on target with the middle joint toward pole; endQ is the hand/foot world rotation.
	 */
	limb( a1, a2, b1, b2, end, target, pole, endQ, { twist = 0.4, roll = 0.55, reach = 0.995 } = {} ) {

		this.fk( a1 );
		const S = this.at( a1 ).clone(), r = ( n ) => this.r( n );
		const u0 = r( b1 ).clone().sub( r( a1 ) ), f0 = r( end ).clone().sub( r( b1 ) ), h0 = u0.clone().cross( f0 );
		const la = u0.length(), lb = f0.length(), goal = target.clone(), aim = goal.clone();
		const swingBase = this.q[ this.parent[ this.ix[ a1 ] ] ].clone();
		let over = 0;
		for ( let k = 0; k < 5; k ++ ) {

			const d = aim.clone().sub( S ); let L = d.length(); const max = ( la + lb ) * reach;
			if ( L > max ) { over = L - max; L = max; } d.normalize();
			const c = ( la * la + L * L - lb * lb ) / ( 2 * la * L ), side = pole.clone().sub( S ); side.addScaledVector( d, - side.dot( d ) ).normalize();
			const u = d.clone().multiplyScalar( c ).addScaledVector( side, Math.sqrt( Math.max( 0, 1 - c * c ) ) ), E = S.clone().addScaledVector( u, la );
			const f = S.clone().addScaledVector( d, L ).sub( E ).normalize(), h = u.clone().cross( f );
			const qU = between( u0, h0, u, h ), qF = between( f0, h0, f, h );
			const su = u0.clone().applyQuaternion( swingBase ).normalize(), sw = Q().setFromUnitVectors( su, u ).multiply( swingBase );
			this.world( a1, sw.slerp( qU, twist ) ); this.world( a2, qU ); this.world( b1, qF );
			// roll the lower segment part of the way to the hand
			const q = endQ.clone().multiply( qF.clone().invert() ), t = V( q.x, q.y, q.z ).dot( f ); const tw = new THREE.Quaternion( f.x * t, f.y * t, f.z * t, q.w );
			if ( tw.lengthSq() < 1e-8 ) tw.identity(); tw.normalize(); if ( tw.w < 0 ) tw.set( - tw.x, - tw.y, - tw.z, - tw.w );
			this.world( b2, Q().slerp( tw, roll ).multiply( qF ) ); this.world( end, endQ );
			this.fk( a1 );
			aim.add( goal.clone().sub( this.at( end ) ) );

		}

		return { over, err: this.at( end ).distanceTo( goal ), elbow: this.at( b1 ).clone() };

	}

	/** Copy to a THREE skeleton's bones. */
	apply( bones ) {

		const inv = Q();
		for ( const i of this.order ) {

			const b = bones[ i ], p = this.parent[ i ];
			if ( p < 0 ) { b.position.copy( this.rootPos ); b.quaternion.copy( this.q[ i ] ); }
			else b.quaternion.copy( inv.copy( this.q[ p ] ).invert().multiply( this.q[ i ] ) );

		}

	}

}
