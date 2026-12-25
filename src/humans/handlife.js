// What keeps a hand from looking like a prop. A hand on a bar closes a touch before the load comes and eases when it goes; a free hand breathes, and its fingers trail behind the arm.
// Every finger has its own pace, so no two arrive together. Nothing here is technique: a still, a check or a fit never sees it ( Move.life is null there ), and every angle stays inside LIMIT.
// Closing before the lift is how people grip ( Johansson and Westling 1984 and the work that followed it ); that the outer fingers settle last, and that the end joint gives back
// while the knuckle tightens, was learned from handcraft ( Kevin Ngo, MIT ). The sizes are working values.
/** Degrees: hold = around a bar, free = nothing in the hand. */
export const LIMIT = { hold: 1.2, free: 8 };
const PACE = [ 10, 12, 11, 9, 7.5 ], SHARE = [ 0.6, 0.89, 1, 0.97, 0.79 ], clamp = ( x, a, b ) => Math.min( b, Math.max( a, x ) ); // thumb, index .. little
const ease = ( o, to, w, dt ) => { const e = Math.exp( - w * dt ), d = o.x - to, k = ( o.v + w * d ) * dt; o.v = ( o.v - w * k ) * e; o.x = to + ( d + k ) * e; return o.x; };

export class HandLife {

	constructor( seed = 1 ) { const five = () => PACE.map( () => ( { x: 0, v: 0 } ) ); this.seed = seed; this.s = [ 0, 1 ].map( () => ( { hold: five(), free: five(), at: null } ) ); this.hold = [ 0, 1 ].map( () => [ 0, 0, 0, 0, 0 ] ); this.free = [ 0, 1 ].map( () => [ 0, 0, 0, 0, 0 ] ); }
	/** r: { name, x } the phase and how far through it; effort 0 to 1; move: the last solved pose is read for how fast each hand travels. */
	step( dt, t, { name, x, effort }, move ) {

		const P = move.h.pose, soon = name === 'pause' && x > 0.25, want = clamp( ( soon ? 0.75 : name === 'rest' ? 0 : 0.35 ) + effort * 0.8, 0, 1 ) * 2 - 1;
		this.s.forEach( ( S, i ) => {

			const side = i ? 'R' : 'L', q = P.rot( `wrist.${ side }` ), n = move.hand[ i ].n, p = P.at( `wrist.${ side }` ); let v = 0;
			if ( S.at && dt > 1e-3 ) { const w = n.clone().applyQuaternion( q ); v = clamp( ( ( p.x - S.at.x ) * w.x + ( p.y - S.at.y ) * w.y + ( p.z - S.at.z ) * w.z ) / dt, - 2.5, 2.5 ); } ( S.at ??= p.clone() ).copy( p );
			for ( let k = 0; k < 5; k ++ ) {

				this.hold[ i ][ k ] = clamp( ease( S.hold[ k ], want * SHARE[ k ], PACE[ k ], dt ), - LIMIT.hold, LIMIT.hold );
				const idle = 1.5 * Math.sin( t * 1.7 - k * 0.32 + i * 0.7 ) + 1.1 * Math.sin( t * ( 0.61 + 0.05 * k ) + this.seed + i * 2.1 + k ); // breath, passing from finger to finger, and a slower wandering of each one
				this.free[ i ][ k ] = clamp( ease( S.free[ k ], idle - v * 4.5, PACE[ k ] * 0.8, dt ), - LIMIT.free, LIMIT.free );

			}

		} ); return this;

	}

}
/** Degrees added at the knuckle, middle and end joint. A pad pressed on a bar bends back at the end joint while the knuckle closes. */
export const share = ( held, d ) => held ? [ d, d * 0.5, - d * 0.6 ] : [ d * 0.7, d, d * 0.5 ];
