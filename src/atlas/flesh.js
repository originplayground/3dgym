// Soft flesh of the hands: joints that fold instead of creasing, pads that fill out as the fingers close, and skin that flattens on what it touches and is pushed out beside it.
// Works on the undressed surface inside correct.js, so it costs nothing while a movement plays: the result is part of the shapes that are blended anyway.
// The idea that a pad must flatten and widen under load, rather than stop at the surface, comes from studying handcraft (Kevin Ngo, MIT); there a fingertip bone is scaled, here the skin itself is moved.
const HAND = /^(wrist|metacarpal\d|finger\d-\d)\.([LR])$/;
/** Working values, in metres. near: skin this close to a surface is drawn onto it. rest: where it comes to lie, so that the shade of the contact ( shade.js ) fits underneath. give: no point of the skin is ever moved further. out: how much of what is pressed away shows beside the contact. */
export const FLESH = { near: 0.0022, rest: 0.0007, give: 0.009, out: 0.75, most: 0.0028, pad: 0.0011, ball: 0.0018, rounds: 7 };

export class Flesh {

	/** c: a Correctives instance ( names, si, sw, n, g ). */
	constructor( c, smoothen ) {

		this.c = c; this.smoothen = smoothen; const { n, names, si, sw } = c; this.on = names.map( ( k ) => HAND.exec( k ) ); this.w = [ new Float32Array( n ), new Float32Array( n ) ]; const f = new Float32Array( n );
		for ( let i = 0; i < n; i ++ ) for ( let k = 0; k < 4; k ++ ) { const h = this.on[ si[ i * 4 + k ] ], x = sw[ i * 4 + k ]; if ( h && x ) this.w[ h[ 2 ] === 'L' ? 0 : 1 ][ i ] += x; }
		for ( let i = 0; i < n; i ++ ) f[ i ] = c.done[ i ] ? Math.min( 1, this.w[ 0 ][ i ] + this.w[ 1 ][ i ] ) : 0; this.fine = smoothen( f, c.g, 3, 0.5, 1 ).map( ( x, i ) => x * ( 1 - c.keep[ i ] ) );
		this.rows = [ 0, 1 ].map( ( s ) => { const o = []; for ( let i = 0; i < n; i ++ ) if ( c.done[ i ] && this.w[ s ][ i ] > 0.02 ) o.push( i ); return Uint32Array.from( o ); } );

	}

	/** Which way each palm faces at rest, and how fleshy every point of it is. */
	rest() {

		const { c } = this, r = c.h.pose.r, { N, si, sw } = c; this.pad = [ 0, 1 ].map( ( s ) => {

			const S = s ? 'R' : 'L', w = r( `wrist.${ S }` ), d = r( `finger3-1.${ S }` ).clone().sub( w ).normalize(), a = r( `finger5-1.${ S }` ).clone().sub( r( `finger2-1.${ S }` ) ), p = d.clone().cross( a ).normalize(), q = r( `finger3-3.${ S }` ).clone().sub( r( `finger3-1.${ S }` ) ); if ( p.dot( q ) < 0 ) p.negate(); // fingers at rest lean toward the palm
			const list = []; for ( const i of this.rows[ s ] ) { const u = Math.max( 0, N[ i * 3 ] * p.x + N[ i * 3 + 1 ] * p.y + N[ i * 3 + 2 ] * p.z ); if ( u < 0.05 ) continue; for ( let k = 0; k < 4; k ++ ) { const b = si[ i * 4 + k ], x = sw[ i * 4 + k ], m = x && /^finger(\d)-(\d)/.exec( c.names[ b ] ); if ( ! m || ( m[ 1 ] !== '1' && m[ 2 ] === '3' ) ) continue; const thumb = m[ 1 ] === '1'; if ( thumb && m[ 2 ] !== '1' ) continue; list.push( [ i, u * x, thumb ? c.names.indexOf( `finger3-1.${ S }` ) : c.names.indexOf( `finger${ m[ 1 ] }-${ + m[ 2 ] + 1 }.${ S }` ), thumb ? c.names.indexOf( `wrist.${ S }` ) : b, thumb ? FLESH.ball : FLESH.pad ] ); } }
			return list;

		} );

	}

	/** Fingers that bend push their pads out; the ball of the thumb rises as the hand closes. Y: surface, Z: its normals, M: bone matrices. */
	fill( Y, Z, M ) {

		const mem = new Map(), bend = ( a, b ) => { const k = a * 1000 + b; let v = mem.get( k ); if ( v === undefined ) { let t = 0; for ( let i = 0; i < 3; i ++ ) for ( let j = 0; j < 3; j ++ ) t += M[ a * 12 + i * 4 + j ] * M[ b * 12 + i * 4 + j ]; v = Math.min( 1, Math.acos( Math.max( - 1, Math.min( 1, ( t - 1 ) / 2 ) ) ) / 1.4 ); mem.set( k, v ); } return v; };
		for ( const l of this.pad ) for ( const [ i, w, a, b, most ] of l ) { const h = w * most * bend( a, b ); for ( let c = 0; c < 3; c ++ ) Y[ i * 3 + c ] += Z[ i * 3 + c ] * h; }

	}

	/** touch: for each hand null, { o, n } for a flat surface ( with f, at, r: one that ends in an edge the fingers close over ), or { p, a, r } for a bar. Moves the skin of Y. Gives how far the deepest point had sunk, the furthest bulge, how deep any skin of the hand still is, and ( only for a check, c.watch ) how far two neighbouring points were pulled apart. */
	press( Y, Z, touch ) {

		const { c, smoothen } = this, X = Y.slice(), out = [ null, null ]; touch?.forEach( ( T, s ) => {

			if ( ! T ) return; const rows = this.rows[ s ], w = this.w[ s ], sunk = new Float32Array( c.n ), { near, rest, give, out: share, most, rounds } = FLESH; let deep = 0, far = 0;
			let W = null; if ( ! T.n ) { // which way out of the bar: against the way the skin faces, over a finger's width, and evenly from point to point, or skin in a crease comes out on two sides
				const F = smoothen( Z, c.g, 8, 0.5 ), U = new Float32Array( c.n * 3 ), a = T.a; for ( const i of rows ) { const t = F[ i * 3 ] * a[ 0 ] + F[ i * 3 + 1 ] * a[ 1 ] + F[ i * 3 + 2 ] * a[ 2 ], d = [ 0, 1, 2 ].map( ( q ) => Y[ i * 3 + q ] - T.p[ q ] ), e = d[ 0 ] * a[ 0 ] + d[ 1 ] * a[ 1 ] + d[ 2 ] * a[ 2 ], x = d.map( ( z, q ) => ( z - a[ q ] * e ) / T.r ), l = Math.hypot( ...x ), m = Math.min( 1, Math.max( 0, ( 1 - l - 0.25 ) / 0.35 ) ); for ( let q = 0; q < 3; q ++ ) U[ i * 3 + q ] = x[ q ] / ( l || 1 ) * ( 1 - m ) - ( F[ i * 3 + q ] - a[ q ] * t ) * m; } W = smoothen( U, c.g, 8, 0.5 );
			}
			const gap = ( i, v, back ) => { const x = Y[ i * 3 ], y = Y[ i * 3 + 1 ], z = Y[ i * 3 + 2 ]; if ( T.f ) { const u = ( x - T.o[ 0 ] ) * T.n[ 0 ] + ( y - T.o[ 1 ] ) * T.n[ 1 ] + ( z - T.o[ 2 ] ) * T.n[ 2 ] + T.r, e = ( x - T.at[ 0 ] ) * T.f[ 0 ] + ( y - T.at[ 1 ] ) * T.f[ 1 ] + ( z - T.at[ 2 ] ) * T.f[ 2 ] + T.r, l = u > 0 && e > 0 ? Math.hypot( u, e ) : 0, a = l ? u / l : u > e ? 1 : 0, b = l ? e / l : 1 - a; for ( let q = 0; q < 3; q ++ ) v[ q ] = T.n[ q ] * a + T.f[ q ] * b; return ( l || Math.max( u, e ) ) - T.r; } /* the edge of a bench: top, corner and front */ if ( T.n ) { v[ 0 ] = T.n[ 0 ]; v[ 1 ] = T.n[ 1 ]; v[ 2 ] = T.n[ 2 ]; return ( x - T.o[ 0 ] ) * v[ 0 ] + ( y - T.o[ 1 ] ) * v[ 1 ] + ( z - T.o[ 2 ] ) * v[ 2 ]; } const dx = x - T.p[ 0 ], dy = y - T.p[ 1 ], dz = z - T.p[ 2 ], t = dx * T.a[ 0 ] + dy * T.a[ 1 ] + dz * T.a[ 2 ]; v[ 0 ] = dx - T.a[ 0 ] * t; v[ 1 ] = dy - T.a[ 1 ] * t; v[ 2 ] = dz - T.a[ 2 ] * t; const l = Math.hypot( v[ 0 ], v[ 1 ], v[ 2 ] ) || 1; v[ 0 ] /= l; v[ 1 ] /= l; v[ 2 ] /= l; const m = back && l < T.r ? Math.min( 1, Math.max( 0, ( 1 - l / T.r - 0.25 ) / 0.35 ) ) : 0; if ( ! m ) return l - T.r; // skin deep in a bar leaves it the way it went in, against its own normal, and not on the far side
				const zt = W[ i * 3 ] * T.a[ 0 ] + W[ i * 3 + 1 ] * T.a[ 1 ] + W[ i * 3 + 2 ] * T.a[ 2 ], u = [ 0, 1, 2 ].map( ( q ) => v[ q ] * ( 1 - m ) + ( W[ i * 3 + q ] - T.a[ q ] * zt ) * m ), n = Math.hypot( ...u ); if ( n < 0.05 ) return l - T.r; const c = ( u[ 0 ] * v[ 0 ] + u[ 1 ] * v[ 1 ] + u[ 2 ] * v[ 2 ] ) / n * l; for ( let q = 0; q < 3; q ++ ) v[ q ] = u[ q ] / n; return c - Math.sqrt( c * c + T.r * T.r - l * l ); }, v = [ 0, 0, 0 ];
			const lay = () => { for ( const i of rows ) { const k = Math.min( 1, w[ i ] * 2 ), d = gap( i, v, true ); if ( d > near ) continue; const to = d <= 0 ? rest : rest + d * d / near * ( 1 - rest / near ), m = Math.min( give, to - d ) * k; for ( let q = 0; q < 3; q ++ ) Y[ i * 3 + q ] += v[ q ] * m; } }; // onto the surface, and gently toward it just beside
			for ( const i of rows ) { const d = gap( i, v ); if ( d < 0 ) { sunk[ i ] = - d * Math.min( 1, w[ i ] * 2 ); if ( sunk[ i ] > deep ) deep = sunk[ i ]; } } lay();
			const wide = smoothen( sunk, c.g, rounds, 0.4, 1 ); for ( const i of rows ) { const h = Math.min( most, Math.max( 0, wide[ i ] - sunk[ i ] ) * share * 2 ) * Math.min( 1, w[ i ] * 2 ); if ( h < 1e-5 ) continue; if ( h > far ) far = h; for ( let q = 0; q < 3; q ++ ) Y[ i * 3 + q ] += Z[ i * 3 + q ] * h; }
			const was = X, go = new Float32Array( c.n * 3 ); for ( const i of rows ) for ( let q = 0; q < 3; q ++ ) go[ i * 3 + q ] = Y[ i * 3 + q ] - was[ i * 3 + q ]; const even = smoothen( go, c.g, 2, 0.5 ); for ( const i of rows ) for ( let q = 0; q < 3; q ++ ) Y[ i * 3 + q ] = was[ i * 3 + q ] + even[ i * 3 + q ]; lay(); lay(); // flesh moves together, no lumps
			let left = 0; for ( const i of rows ) if ( w[ i ] > 0.5 ) left = Math.max( left, - gap( i, v ) ); let tear = 0; if ( c.watch ) { const e = ( A, a, b ) => Math.hypot( A[ a * 3 ] - A[ b * 3 ], A[ a * 3 + 1 ] - A[ b * 3 + 1 ], A[ a * 3 + 2 ] - A[ b * 3 + 2 ] ), t = c.tri; for ( let i = 0; i < t.length; i += 3 ) if ( w[ t[ i ] ] > 0.02 ) for ( let q = 0; q < 3; q ++ ) { const a = t[ i + q ], b = t[ i + ( q + 1 ) % 3 ]; tear = Math.max( tear, e( Y, a, b ) - e( was, a, b ) ); } } out[ s ] = { deep, far, left, tear };

		} ); return out;

	}

}

/** What each hand presses on, as numbers a worker can be sent. move: a solved Move. */
export function touchOf( move ) {

	const P = move.h.pose; return [ 0, 1 ].map( ( i ) => {

		if ( move.laid?.[ i ] && move.flatHand ) { const s = i ? 'R' : 'L', q = P.rot( `wrist.${ s }` ), n = move.hand[ i ].n.clone().applyQuaternion( q ).negate(), o = P.at( `wrist.${ s }` ).clone().addScaledVector( n, - move.flatHand( i ).palm ); const T = { o: o.toArray(), n: n.toArray() }, e = move.folded?.[ i ]; if ( e ) { T.o = e.o.toArray(); T.n = e.n.toArray(); T.f = e.f.toArray(); T.at = e.at.toArray(); T.r = e.r; } return T; }
		const g = move.held?.[ i ]; return move.gripping?.[ i ] && g?.p && g.a ? { p: g.p.toArray(), a: ( g.bar ?? g.a ).clone().normalize().toArray(), r: move.barR } : null;

	} );

}
