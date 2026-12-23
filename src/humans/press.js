// Shoulder press on src/assets/shoulder-press. The machine's own geometry is the only source of truth:
// grips come from the press arm, seat and back pad from ray casts, and the body is solved onto them.
import * as THREE from 'three';
import { sitting } from './skin.js';
import { DIM } from '../assets/shoulder-press/index.js';
import { eul, between } from './pose.js';
import { Exercise } from './exercise.js';
import { PALM } from './grip.js';

const V = ( x = 0, y = 0, z = 0 ) => new THREE.Vector3( x, y, z ), rad = Math.PI / 180;
const lerp = THREE.MathUtils.lerp;
// centre line of the wide (pronated) part of the handle, machine space (see `hp` in the machine's index.js)
const BAR = [ V( 0.5, 1.018, 0.205 ), V( 0.297, 1.07, 0.236 ) ], BAR_R = 0.019;

export class ShoulderPress extends Exercise {

	constructor( human, machine, { seat = 1, grip = 0.62, guard = false } = {} ) {

		super( human, machine, { barR: BAR_R } ); this.ud = machine.userData;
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
		this.guard = guard; this.seat = seat; this.inmost = grip <= 0.461; this.setHands(); this.wrap(); this.limits();

	}

	/** World frame of the bar under each hand, for a press position. */
	bar( u, i ) {

		this.ud.setPress( u ); this.arm.updateWorldMatrix( true, false );
		const inv = this.m.matrixWorld.clone().invert().multiply( this.arm.matrixWorld );
		return { p: this.gripLocal[ i ].clone().applyMatrix4( inv ), a: this.axisLocal[ i ].clone().transformDirection( inv ) };

	}

	limits() { // the range this person owns: soft elbows at the top; at the bottom the hands stop level with the chin, stack still floating

		this.min = 0; this.max = 1; this.plant = null;
		for ( let u = 1; u > 0.4; u -= 0.02 ) { this.max = u; if ( this.solve( { p: 1 } ).slack < 0.002 ) break; }
		if ( this.guard ) for ( let u = 0; u < 0.5; u += 0.01 ) { this.min = u; this.solve( { p: 0 } ); if ( this.measure().elbow <= 118 ) break; }

	}

	/**
	 * p 0..1 rep position; the rest are additive layers that make it breathe.
	 * { effort, breath, sway, look: [yaw, pitch] , fatigue }
	 */
	solve( { p, effort = 0, breath = 0, sway = 0, look = [ 0, 0 ], tremor = 0, drive = 0 } ) {

		const P = this.h.pose, B = this.h.body, u = lerp( this.min, this.max, p );
		const lean = this.back.lean / rad, arch = 5 + effort * 2.5 + breath * 1.2;
		const rq = eul( - lean + 7, 0, sway * 0.4 );
		// hips on the seat, spine against the pad
		const hipOff = P.r( 'upperleg01.L' ).clone().sub( P.r( 'root' ) ); hipOff.x = 0; hipOff.applyQuaternion( rq );
		const root = V( this.cx, this.seatAt.y + sitting( this.h ).under + ( this.h.perch ?? 0 ), this.back.p.z + 0.13 ).sub( hipOff );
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
		const s2 = P.at( 'spine02' ); root.z += padZ( s2.y ) + ( sitting( this.h ).blades + ( this.h.lay ?? 0 ) ) / Math.cos( this.back.lean ) - s2.z; trunk();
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
			const wrist = bar.p.clone().addScaledVector( d, - H.len * this.palm ).addScaledVector( n, - ( BAR_R + H.len * PALM ) );
			if ( tremor ) wrist.addScaledVector( n, 0 );
			const S = P.at( `upperarm01.${ s }` );
			// elbow travels just in front of the shoulder plane, then under the hand
			const pole = S.clone().add( V( sg * lerp( 0.42, 0.75, p ), lerp( - 1, - 0.25, p ), lerp( 0.24, 0.42, p ) ) );
			const r = P.limb( `upperarm01.${ s }`, `upperarm02.${ s }`, `lowerarm01.${ s }`, `lowerarm02.${ s }`, `wrist.${ s }`, wrist, pole, q, { twist: 0.35, roll: 0.6, reach: 0.992 } );
			slack = Math.max( slack, r.over ); out.push( { ...r, grip: bar.p, wrist } );
			// fingers: contact angles found once by wrap(), tightened a touch with effort
			this.fingers( s, i, effort );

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
		this.correct( p );
		return { slack, hands: out };

	}

}
