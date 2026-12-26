// Lat pulldown on src/assets/lat-pulldown. The lifter faces the tower, thighs under the rollers; the bar follows the machine's own
// line of pull, the trunk stays tall with a slight lean, and the shoulder blades set down and back before the elbows drive.
import * as THREE from 'three';
import { sitting } from './skin.js';
import { DIM } from '../assets/lat-pulldown/index.js';
import { bentPath } from '../assets/_shared/swept-tube.js';
import { eul } from './pose.js';
import { Exercise, swivel } from './exercise.js';

const V = ( x = 0, y = 0, z = 0 ) => new THREE.Vector3( x, y, z ), lerp = THREE.MathUtils.lerp, ss = THREE.MathUtils.smoothstep;

export class LatPulldown extends Exercise {

	static label = 'Lat pulldown';

	constructor( human, machine, { width = 1.5, lean = [ 11, 17 ] } = {} ) {

		super( human, machine, { barR: DIM.bar.gripR, palm: 0.90 } ); this.ud = machine.userData; this.lean = lean; this.stick = 0.72;
		machine.rotation.y = Math.PI; machine.updateMatrixWorld( true ); this.ud.setPull( 0 );
		this.group = machine.getObjectByName( 'lat bar' ); this.setHands(); this.fit( width );

	}

	fit( width = this.width ) {

		this.D = undefined;
		this.width = width; const P = this.h.pose, B = DIM.bar, drop = B.drop * Math.PI / 180, m = this.m;
		// where the hand really is: on the middle line of the bar, bend and all ( the machine is turned to face the lifter, so left and right swap ). Over the width of a hand the bar is taken as the chord that fits it best.
		const half = P.r( 'upperarm01.L' ).x * width, line = bentPath( [ V( 0, - B.hang, 0 ), V( B.half, - B.hang, 0 ), V( B.half + B.endLen * Math.cos( drop ), - B.hang - B.endLen * Math.sin( drop ), 0 ) ], 0.07, 24 );
		const at = ( d ) => { let k = 1; for ( ; k < line.length - 1; k ++ ) { const l = line[ k ].distanceTo( line[ k - 1 ] ); if ( d <= l ) break; d -= l; } const u = line[ k ].clone().sub( line[ k - 1 ] ).normalize(); return line[ k - 1 ].clone().addScaledVector( u, d ); };
		const s = half <= B.half ? half : B.half + ( half - B.half ) / Math.cos( drop ), a = at( s - 0.03 ), c = at( s + 0.03 ), g = a.clone().add( c ).add( at( s ) ).divideScalar( 3 ), t = c.clone().sub( a ).normalize();
		this.gripLocal = [ - 1, 1 ].map( ( x ) => V( x * g.x, g.y, 0 ) ); this.axisLocal = [ - 1, 1 ].map( ( x ) => V( x * t.x, t.y, 0 ) );
		this.wrap(); this.plant = null; this.legs = 0;
		const ray = new THREE.Raycaster(), pads = []; m.traverse( ( o ) => { if ( o.isMesh && /seat|pad/i.test( o.name ) && ! /thigh|roller/i.test( o.name ) ) pads.push( o ); } );
		ray.set( V( 0, 0.75, - DIM.seat.z ), V( 0, - 1, 0 ) ); this.seatY = ray.intersectObjects( pads, false )[ 0 ]?.point.y ?? 0.5;
		// sit so that the bar comes down to the upper chest: hips where the chest just meets the bar's path
		this.hipZ = - DIM.seat.z - 0.03; this.u0 = 0; this.u1 = 1; this.gap = 0.080; this.face = this.profile();
		for ( let k = 0; k < 5; k ++ ) {

			// lowest: bar 2.5 cm above the line under the collarbones; highest: arms long, shoulders carried up by the bar
			let lo = 0, hi = 1; for ( let n = 0; n < 14; n ++ ) { const u = ( lo + hi ) / 2; this.u1 = u; this.solve( { p: 1 } ); const c = this.chest(); if ( this.barAt( u ).y > c.y + 0.025 && this.fold < 146 ) lo = u; else hi = u; }
			this.u1 = lo; this.solve( { p: 1 } ); const low = this.barAt( lo ), c = this.chest(); this.hipZ += low.z - this.gap - c.z - Math.max( 0, low.y - c.y ) * 0.25; this.hipZ = Math.min( Math.max( this.hipZ, - DIM.seat.z - 0.09 ), - DIM.seat.z + 0.10 );
			lo = 0; hi = 0.6; for ( let n = 0; n < 12; n ++ ) { const u = ( lo + hi ) / 2; this.u0 = u; if ( this.reach() > 0.0002 ) lo = u; else hi = u; } this.u0 = hi;
			// sit a little further back if the bar or its hook would come within 12 mm of the face
			if ( k < 4 ) this.gap = Math.min( Math.max( this.gap + 0.013 - this.clearance(), 0.080 ), 0.095 );

		}
		this.clear = this.clearance();

	}

	/** How far the bar ends above the line just under the collarbones, metres. */
	get end() { this.solve( { p: 1 } ); return this.barAt( this.u1 ).y - this.chest().y; }

	/** The face from the side, as edited: the foremost point of every centimetre, from the head joint. */
	profile() {

		const a = this.h.meshes.head.geometry.attributes.position, o = this.h.pose.r( 'head' ), best = new Map();
		for ( let i = 0; i < a.count; i ++ ) { const x = a.getX( i ) - o.x, y = a.getY( i ) - o.y, z = a.getZ( i ) - o.z, k = Math.round( y * 100 ); if ( Math.abs( x ) < 0.06 && z > 0 && z > ( best.get( k )?.z ?? 0 ) ) best.set( k, V( x, y, z ) ); }
		return [ ...best.values() ];

	}

	/** Least distance in metres between the face and the bar or its hook over the rep; negative is contact. */
	clearance() {

		let c = 1; const P = this.h.pose, hang = DIM.bar.hang, R = DIM.bar.r, v = V(), M = new THREE.Matrix4();
		for ( let p = 0; p <= 1.001; p += 0.04 ) for ( const breath of [ 0, 1 ] ) {

			this.solve( { p, breath } ); this.barAt( lerp( this.u0, this.u1, p ) ); M.copy( this.group.matrixWorld ).invert(); const s = Math.sign( this.group.matrixWorld.elements[ 10 ] ), at = P.at( 'head' ), q = P.rot( 'head' );
			for ( const f of this.face ) { v.copy( f ).applyQuaternion( q ).add( at ).applyMatrix4( M ); if ( v.y > - hang - R && v.y < 0.03 ) c = Math.min( c, - s * v.z - R ); }

		}
		return c;

	}

	/** How far the arms fall short of the bar at the worst moment near the top: the blades set before the elbows bend, and breathing moves the trunk. */
	reach() { let s = 0; for ( const p of [ 0, 0.04, 0.09, 0.15, 0.22 ] ) for ( const breath of [ 0, 1 ] ) s = Math.max( s, this.solve( { p, breath, sway: 1 } ).slack ); return s; }
	chest() { const P = this.h.pose, q = P.rot( 'spine01' ), H = this.h.body.height; return P.at( 'neck01' ).clone().add( V( 0, - 0.058 * H / 1.8, ( this.h.body.chest ?? 0.105 ) * H / 1.8 ).applyQuaternion( q ) ); } // on the skin, just under the collarbones
	barAt( u ) { this.ud.setPull( u ); this.group.updateWorldMatrix( true, false ); return V( 0, - DIM.bar.hang, 0 ).applyMatrix4( this.group.matrixWorld ); }
	bar( p, i ) { this.ud.setPull( lerp( this.u0, this.u1, p ) ); this.group.updateWorldMatrix( true, false ); return { p: this.gripLocal[ i ].clone().applyMatrix4( this.group.matrixWorld ), a: this.axisLocal[ i ].clone().transformDirection( this.group.matrixWorld ) }; }

	solve( { p, effort = 0, breath = 0, sway = 0, look = [ 0, 0 ], drive = 0 } ) {

		const P = this.h.pose, B = this.h.body, lean = lerp( this.lean[ 0 ], this.lean[ 1 ], ss( p, 0, 1 ) ), set = ss( p, 0, 0.35 ); // blades first, then arms
		const rq = eul( - lean + 3, 0, sway * 0.3 ), hipOff = P.r( 'upperleg01.L' ).clone().sub( P.r( 'root' ) ); hipOff.x = 0; hipOff.applyQuaternion( rq );
		const root = V( 0, this.seatY + sitting( this.h ).under + ( this.h.perch ?? 0 ), this.hipZ ).sub( hipOff ), ex = 2 + set * 4 + breath * 1.2;
		P.begin( root, rq );
		P.world( 'spine05', eul( - lean + 2, 0, sway * 0.3 ) ); P.world( 'spine04', eul( - lean, 0, sway * 0.2 ) ); P.world( 'spine03', eul( - lean - ex * 0.4, 0, 0 ) );
		P.world( 'spine02', eul( - lean - ex * 0.7 - breath * 0.6, 0, - sway * 0.2 ) ); P.world( 'spine01', eul( - lean + 2 - ex * 0.5 - breath, 0, - sway * 0.3 ) ); P.fk();
		const hx = - lean * 0.45 - 2 + look[ 1 ] * 0.7 - drive * 1.5, hy = look[ 0 ]; // the neck stays in line with the trunk, so the bar passes in front of the face; eyes just over the bar
		P.world( 'neck01', eul( - lean * 0.95, hy * 0.2, 0 ) ); P.world( 'neck02', eul( - lean * 0.85, hy * 0.45, 0 ) ); P.world( 'neck03', eul( hx - lean * 0.2, hy * 0.75, sway * 0.3 ) ); P.world( 'head', eul( hx, hy, sway * 0.5 ) ); P.fk( 'neck01' );
		const top = P.rot( 'spine01' ), up = lerp( 27, 3, set * 0.55 + p * 0.45 ) + breath * 0.8, back = lerp( 2, 15, set * 0.4 + p * 0.6 ); let slack = 0; const hands = [];
		[ 'L', 'R' ].forEach( ( s, i ) => {

			const sg = i ? - 1 : 1, b = this.bar( p, i );
			P.world( `clavicle.${ s }`, eul( 0, sg * back * 0.75, sg * up * 0.62 ).multiply( top ) ); P.world( `shoulder01.${ s }`, eul( 0, sg * back, sg * up ).multiply( top ) ); P.fk( `clavicle.${ s }` );
			const S = P.at( `upperarm01.${ s }` ).clone(), pole = S.clone().add( V( sg * lerp( 0.75, 0.70, p ), - 1, lerp( 0.45, 0.18, p ) ) ), D = this.D ??= { upper: P.r( 'upperarm01.L' ).distanceTo( P.r( 'lowerarm01.L' ) ), fore: P.r( 'lowerarm01.L' ).distanceTo( P.r( 'wrist.L' ) ), arm: 0 }; D.arm = D.upper + D.fore;
			// wrist in line with the forearm: two passes, since the forearm depends on the wrist
			let d = b.p.clone().sub( S ).normalize(), r, k; for ( let n = 0; n < 3; n ++ ) { k = this.hold( b, i, d ); const el = swivel( S, k.wrist, pole, b.a, D, 0.5 ); r = P.limb( `upperarm01.${ s }`, `upperarm02.${ s }`, `lowerarm01.${ s }`, `lowerarm02.${ s }`, `wrist.${ s }`, k.wrist, el, k.q, { twist: 0.35, roll: 0.6, reach: 0.994 } ); d = b.p.clone().sub( r.elbow ).normalize().multiplyScalar( 0.8 ).add( V( 0, 0.2, - 0.03 ) ); this.fold = r.elbow.clone().sub( S ).angleTo( k.wrist.clone().sub( r.elbow ) ) * 180 / Math.PI; }
			slack = Math.max( slack, r.over ); hands.push( { ...r, grip: b.p, wrist: k.wrist } ); this.fingers( s, i, b );

		} );
		[ 'L', 'R' ].forEach( ( s, i ) => {

			const sg = i ? - 1 : 1, hip = P.at( `upperleg01.${ s }` ).clone(), r = ( n ) => P.r( `${ n }.${ s }` ), th = r( 'lowerleg01' ).distanceTo( r( 'upperleg01' ) );
			const t = ( this.plant ??= [] )[ i ] ??= V( sg * 0.165, 0, this.hipZ + th * 0.93 );
			t.y = r( 'foot' ).y + ( this.h.step ?? 0 ); t.z = this.hipZ + th * 0.93; P.world( `pelvis.${ s }`, rq ); P.fk( `pelvis.${ s }` ); this.leg( s, t, V( sg * 0.17, hip.y + 1.2, hip.z + 1.4 ), this.footQ( s, 8 ) );

		} );
		this.correct( p ); return { slack, hands };

	}

}
