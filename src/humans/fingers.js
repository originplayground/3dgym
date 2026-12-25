// A free hand, finger by finger: straight, hook, fist, tabletop, spread, the thumb to each fingertip, or closed on a small ball. Worked out in the rest frame of the
// left hand like the grip in grip.js, on this body's own finger lengths and thicknesses, and mirrored to the right. Angles are what a hand therapist reads: the bend
// at the knuckle, the middle and the end joint, 0 = in line with the back of the hand.
import * as THREE from 'three';
import { PALM, fingerSizes, mirrorQ } from './grip.js';

const V = ( x = 0, y = 0, z = 0 ) => new THREE.Vector3( x, y, z ), Q = () => new THREE.Quaternion(), rad = Math.PI / 180, clamp = THREE.MathUtils.clamp, F = [ 2, 3, 4, 5 ];
const near = ( p, a, b, o ) => { const d = o.copy( b ).sub( a ), t = clamp( p.clone().sub( a ).dot( d ) / d.lengthSq(), 0, 1 ); return o.copy( a ).lerp( b, t ); };

/** Bends [ knuckle, middle, end ] for index to little finger, in degrees. */
export const BENDS = {
	straight: F.map( () => [ 0, 0, 0 ] ), hook: F.map( () => [ 4, 92, 58 ] ), fist: F.map( ( k ) => [ 84 + ( k - 2 ) * 1.5, 100, 62 ] ), table: F.map( () => [ 82, 3, 0 ] ), flatfist: F.map( ( k ) => [ 86 + ( k - 2 ) * 1.5, 100, 4 ] ), loose: F.map( ( k ) => [ 14 + k * 2, 24, 10 ] ),
	tip: ( k ) => F.map( ( j ) => j === k ? { 2: [ 46, 50, 28 ], 3: [ 58, 54, 30 ], 4: [ 62, 50, 28 ], 5: [ 66, 46, 26 ] }[ k ] : j > k ? [ 24, 26, 12 ] : [ 14, 18, 8 ] ),
};

/** How far each finger runs ahead halfway, as a part of the whole movement. */
const LEAD = { 2: - 0.05, 3: - 0.015, 4: 0.02, 5: 0.05 };

export class Hands {

	constructor( human, H ) {

		const P = human.pose, r = ( n ) => P.r( `${ n }.L` ); Object.assign( this, { H, S: fingerSizes( human ), w: r( 'wrist' ).clone(), done: new Map() } ); const { S } = this;
		this.k = Object.fromEntries( F.map( ( k ) => { const p = [ 1, 2, 3 ].map( ( n ) => r( `finger${ k }-${ n }` ).clone() ); p.push( p[ 2 ].clone().addScaledVector( p[ 2 ].clone().sub( p[ 1 ] ), 0.85 ) ); return [ k, p ]; } ) );
		const T = this.T = [ 1, 2, 3 ].map( ( n ) => r( `finger1-${ n }` ).clone() ); T.push( T[ 2 ].clone().addScaledVector( T[ 2 ].clone().sub( T[ 1 ] ), 0.85 ) ); this.seg = [ 0, 1, 2 ].map( ( n ) => T[ n + 1 ].clone().sub( T[ n ] ) );
		const d = this.seg[ 2 ].clone().normalize(); this.pad0 = H.a.clone().addScaledVector( d, - H.a.dot( d ) ).normalize(); this.bend = d.clone().cross( this.pad0 ).normalize(); this.tr = [ S[ '1-2' ].w * 0.42, S[ '1-2' ].w * 0.40, S[ '1-3' ].w * 0.5 ];
		this.palmN = this.w.dot( H.n ) + H.len * PALM; // the skin of the palm

	}
	flex( deg ) { return Q().setFromAxisAngle( this.H.k, deg * rad ); }
	/** The thumb from five angles: the saddle joint as a turn about a, d, n, then two hinges. */
	thumb( x ) {

		const { H, T, seg, bend } = this, ax = V().addScaledVector( H.a, x[ 0 ] ).addScaledVector( H.d, x[ 1 ] ).addScaledVector( H.n, x[ 2 ] ), L = ax.length(), q1 = L < 1e-6 ? Q() : Q().setFromAxisAngle( ax.divideScalar( L ), L * rad ), l2 = Q().setFromAxisAngle( bend, x[ 3 ] * rad ), l3 = Q().setFromAxisAngle( bend, x[ 4 ] * rad ), q2 = q1.clone().multiply( l2 ), q3 = q2.clone().multiply( l3 ), p = [ T[ 0 ] ]; [ q1, q2, q3 ].forEach( ( q, n ) => p.push( p[ n ].clone().add( seg[ n ].clone().applyQuaternion( q ) ) ) ); return { q: [ q1, l2, l3 ], p, pad: this.pad0.clone().applyQuaternion( q3 ) };

	}
	/** Four fingers from their bends. spread: degrees away from the middle finger's line, index to little. */
	/** Fingers side by side: how far each one leans toward the middle finger so that skin meets skin, however long and thick they are. */
	beside( bends ) { const { H, S, k: K } = this, x = F.map( ( k ) => K[ k ][ 0 ].dot( H.a ) ), w = F.map( ( k ) => S[ `${ k }-2` ].w ), at = [ 0, x[ 1 ], 0, 0 ], out = [ 0, 0, 0, 0 ]; for ( const [ i, j, g ] of [ [ 0, 1, - 1 ], [ 2, 1, 1 ], [ 3, 2, 1 ] ] ) { const k = i + 2, L = K[ k ][ 1 ].distanceTo( K[ k ][ 0 ] ) + 0.7 * K[ k ][ 2 ].distanceTo( K[ k ][ 1 ] ) * Math.max( 0, Math.cos( bends[ i ][ 1 ] * rad ) ), to = at[ j ] + g * ( w[ i ] + w[ j ] ) / 2 * 0.96, d = clamp( ( to - x[ i ] ) / L, - 0.19, 0.19 ); out[ i ] = Math.asin( d ) / rad; at[ i ] = x[ i ] + d * L; } return out; }
	four( bends, spread = this.beside( bends ), ball ) {

		const { H, S, k: K } = this, out = { fingers: {}, joints: {}, caps: [], flex: {} };
		F.forEach( ( k, i ) => {

			const at = K[ k ][ 0 ].clone(), J = [ at.clone() ], q = [], ang = []; let F0 = 0, prev = Q();
			for ( let n = 0; n < 3; n ++ ) {

				const seg = K[ k ][ n + 1 ].clone().sub( K[ k ][ n ] ), a = spread[ i ] * rad, y = Q().setFromUnitVectors( seg.clone().normalize(), H.d.clone().multiplyScalar( Math.cos( a ) ).addScaledVector( H.a, Math.sin( a ) ) );
				const s = seg.applyQuaternion( y ), r = S[ `${ k }-${ Math.min( n + 2, 3 ) }` ].t / 2 * 0.95; let b = bends[ i ][ n ]; const end = ( x ) => s.clone().applyQuaternion( this.flex( F0 + x ) ).add( at );
				if ( ball ) { const inside = ( x ) => near( ball.c, at, end( x ), V() ).distanceTo( ball.c ) < ball.r + r; let x = Math.min( 0, b ); while ( x < b && ! inside( x + 1 ) ) x ++; b = x; } // closes until it meets the ball
				else if ( n ) while ( b > 0 && end( b ).dot( H.n ) < this.palmN + r * 0.9 ) b -= 1; // the fingertips stop at the palm
				ang.push( b ); F0 += b; const w = this.flex( F0 ).multiply( y ); q.push( prev.clone().invert().multiply( w ) ); prev = w; at.add( s.applyQuaternion( this.flex( F0 ) ) ); J.push( at.clone() ); out.caps.push( { a: J[ n ], b: J[ n + 1 ], r: S[ `${ k }-${ n + 1 }` ].t / 2 * ( n ? 0.95 : 0.85 ), k } );

			}
			out.fingers[ k ] = q; out.joints[ k ] = J; out.flex[ k ] = ang; ( out.pads ??= {} )[ k ] = J[ 2 ].clone().lerp( J[ 3 ], 0.62 ).addScaledVector( H.n.clone().applyQuaternion( this.flex( F0 ) ), S[ `${ k }-3` ].t / 2 );

		} ); return out;

	}
	/** Find the thumb: its pad on `to` ( facing `face` ), or its tip along `dir`; never inside a finger, the palm or the ball. */
	find( { to, face, dir, tip, end = 0 }, caps, ball ) {

		const m = V(), c = V(), H = this.H; const cost = ( x ) => {

			const t = this.thumb( x ); let e = 0; for ( const n of [ 1, 2 ] ) for ( const f of [ 0.35, 0.7, 1 ] ) { m.copy( t.p[ n ] ).lerp( t.p[ n + 1 ], f ); let g = 1; for ( const s of caps ) g = Math.min( g, near( m, s.a, s.b, c ).distanceTo( m ) - s.r - this.tr[ n ] ); if ( ball ) g = Math.min( g, m.distanceTo( ball.c ) - ball.r - this.tr[ n ] ); g = Math.min( g, m.dot( H.n ) - this.palmN + 0.012 - this.tr[ n ] * 0.6 + ( dir ? 1 : 0 ) ); if ( g < 0 ) e += ( g * 1000 ) ** 2 * 1.5; }
			if ( to ) { m.copy( t.p[ 2 ] ).lerp( t.p[ 3 ], 0.6 ).addScaledVector( t.pad, this.tr[ 2 ] * 0.9 ); e += ( m.distanceTo( to ) * 1000 ) ** 2 * 1.2; if ( face ) e += ( 1 - t.pad.dot( face ) ) * 60; }
			if ( dir ) e += ( 1 - c.copy( t.p[ 3 ] ).sub( t.p[ 1 ] ).normalize().dot( dir ) ) * 9000; if ( tip ) e += ( 1 - t.pad.dot( tip ) ) * 200;
			e += ( x[ 0 ] ** 2 + x[ 1 ] ** 2 + x[ 2 ] ** 2 ) * 0.012 + x[ 3 ] ** 2 * 0.006 + ( x[ 4 ] - end ) ** 2 * ( end ? 0.05 : 0.004 ); return e + Math.max( 0, - x[ 3 ] - 5 ) ** 2 + Math.max( 0, x[ 3 ] - 55 ) ** 2 + Math.max( 0, - x[ 4 ] - 8 ) ** 2 + Math.max( 0, x[ 4 ] - 75 ) ** 2 + Math.max( 0, Math.hypot( x[ 0 ], x[ 1 ], x[ 2 ] ) - 70 ) ** 2;

		};
		let best, bv = 1e9, seed = 7; const rnd = () => ( seed = ( seed * 16807 ) % 2147483647 ) / 2147483647 * 2 - 1; for ( const s0 of [ [ 0, 0, 0, 5, 5 ], [ 30, 20, 0, 15, 20 ], [ 0, 45, 20, 20, 25 ], [ 0, - 45, 0, 15, 25 ], [ 30, 45, 40, 15, 25 ], [ - 30, - 30, 20, 15, 25 ], [ - 30, 30, - 20, 15, 25 ] ] ) { let x = s0, f = cost( x ), st = 20; for ( let n = 0; n < 220; n ++ ) { const y = x.map( ( u ) => u + rnd() * st ), g = cost( y ); if ( g < f ) { x = y; f = g; st *= 1.15; } else st *= 0.978; st = clamp( st, 0.4, 28 ); } if ( f < bv ) { bv = f; best = x; } }
		for ( let n = 0, st = 6; n < 420; n ++ ) { const y = best.map( ( u ) => u + rnd() * st ), g = cost( y ); if ( g < bv ) { best = y; bv = g; } else st = Math.max( 0.12, st * 0.985 ); } return { ...this.thumb( best ), x: best, cost: bv };

	}
	/** One hand shape. bends: a name in BENDS or the bends themselves; thumb: beside | out | back | front | over | base | a fingertip 2 to 5 | ball. Kept, because the same few are asked for again. */
	shape( name, { bends = name, spread, thumb = 'beside', ball } = {} ) {

		const id = JSON.stringify( [ name, bends, spread, thumb, ball ] ), old = this.done.get( id ); if ( old ) return old; const H = this.H, B = typeof thumb === 'number' ? BENDS.tip( thumb ) : typeof bends === 'string' ? BENDS[ bends ] : bends, o = ball ? { r: ball.r, c: this.w.clone().addScaledVector( H.d, H.len * ( ball.at ?? 0.93 ) ).addScaledVector( H.a, ball.side ?? 0 ).addScaledVector( H.n, H.len * PALM + ball.r - ( ball.give ?? 0 ) ) } : null, four = this.four( B, spread, o ), dir = ( d, a, n ) => V().addScaledVector( H.d, d ).addScaledVector( H.a, a ).addScaledVector( H.n, n ).normalize(); let t;
		if ( thumb === 'beside' ) t = this.find( { dir: dir( 1, - 0.10, 0.06 ), tip: dir( 0, 0.7, 0.7 ) }, four.caps ); else if ( thumb === 'out' ) t = this.find( { dir: dir( 0.55, - 1, 0.05 ), tip: dir( 0.5, 0.6, 0.5 ) }, four.caps ); else if ( thumb === 'back' ) t = this.find( { dir: dir( 0.36, - 1, - 0.30 ), tip: dir( 0.4, 0.5, 0.7 ) }, four.caps ); else if ( thumb === 'front' ) t = this.find( { dir: dir( 0.8, - 0.35, 0.75 ) }, four.caps );
		else if ( thumb === 'over' ) { const a = four.joints[ 2 ][ 1 ].clone().lerp( four.joints[ 2 ][ 2 ], 0.55 ), b = four.joints[ 3 ][ 1 ].clone().lerp( four.joints[ 3 ][ 2 ], 0.5 ), n = this.H.n.clone().applyQuaternion( this.flex( four.flex[ 3 ][ 0 ] + four.flex[ 3 ][ 1 ] ) ).negate(); t = this.find( { to: a.lerp( b, 0.55 ).addScaledVector( n, this.S[ '3-2' ].t / 2 ), face: n.clone().negate(), end: 38 }, four.caps ); } // across the middle bones of the fist
		else if ( thumb === 'base' ) t = this.find( { to: this.k[ 5 ][ 0 ].clone().addScaledVector( H.d, - 0.004 ).addScaledVector( H.n, this.palmN - this.k[ 5 ][ 0 ].dot( H.n ) + 0.002 ), face: H.n.clone().negate() }, four.caps );
		else if ( thumb === 'ball' ) t = this.find( { to: o.c.clone().addScaledVector( dir( 0.45, - 0.55, 0.7 ), o.r ), face: dir( 0.45, - 0.55, 0.7 ).negate() }, four.caps, o );
		else { const to = four.pads[ thumb ]; t = this.find( { to, face: H.n.clone().applyQuaternion( this.flex( four.flex[ thumb ].reduce( ( a, b ) => a + b ) ) ).negate() }, four.caps.filter( ( c ) => c.k !== thumb ) ); four.gap = t.p[ 2 ].clone().lerp( t.p[ 3 ], 0.6 ).addScaledVector( t.pad, this.tr[ 2 ] * 0.9 ).distanceTo( to ); }
		const both = ( q ) => [ q, mirrorQ( q ) ], s = { name, flex: four.flex, joints: four.joints, pads: four.pads, thumb: { p: t.p, pad: t.p[ 2 ].clone().lerp( t.p[ 3 ], 0.6 ).addScaledVector( t.pad, this.tr[ 2 ] * 0.9 ) }, gap: four.gap, cost: t.cost, ball: o, q: Object.fromEntries( [ [ 1, t.q ], ...F.map( ( k ) => [ k, four.fingers[ k ] ] ) ].map( ( [ k, l ] ) => [ k, l.map( both ) ] ) ) }; this.done.set( id, s ); return s;

	}
	/** Put a hand in shape a, or part of the way from a to b: t for the fingers, u for the thumb. Both ends are exact; on the way the little finger leads and the index finger follows, unless they close on a ball together. */
	pose( P, s, i, a, b = a, t = 0, u = t ) { const lead = a.ball || b.ball ? 0 : 4 * t * ( 1 - t ); for ( let k = 1; k <= 5; k ++ ) for ( let j = 0; j < 3; j ++ ) { const n = `finger${ k }-${ j + 1 }.${ s }`; P.local( n, a.q[ k ][ j ][ i ].clone().slerp( b.q[ k ][ j ][ i ], k === 1 ? u : t + LEAD[ k ] * lead ) ); P.fk( n ); } }

}
