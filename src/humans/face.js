// Where things sit on a face: beard, blush, eye shadow. Worked out once from the resting head and its landmarks, then carried by the skin, so it follows every slider.
const clamp = ( x, a, b ) => Math.min( b, Math.max( a, x ) ), ss = ( a, b, x ) => { const t = clamp( ( x - a ) / ( b - a ), 0, 1 ); return t * t * ( 3 - 2 * t ); }, mix = ( a, b, t ) => a + ( b - a ) * t, bell = ( ...d ) => Math.exp( - d.reduce( ( s, v ) => s + v * v, 0 ) );
/** Lips in metres from the eye joint: [ height, half width, half height ]; chin: height of its point. */
const MARK = { male: { lip: - 0.0755, wide: 0.026, tall: 0.0108, base: - 0.050, chin: - 0.121 }, female: { lip: - 0.0640, wide: 0.023, tall: 0.0104, base: - 0.041, chin: - 0.104 } };

/** Hair growth of the lower face at a point, 0 to 1 each. p is relative to the eye joints: x sideways, y up, z forward from the eyes. */
export function growth( who, x, y, z ) {

	const M = MARK[ who ], u = Math.abs( x ), t = clamp( ( z + 0.066 ) / 0.078, 0, 1 ), line = mix( - 0.006, M.lip + 0.010, Math.pow( t, 0.62 ) ), neck = mix( M.lip + 0.006, M.chin - 0.012, ss( 0, 0.75, t ) ), lens = Math.sqrt( Math.max( 0, 1 - ( u / ( M.wide + 0.001 ) ) ** 2 ) ), off = 1 - ss( M.tall * lens + 0.0030, M.tall * lens + 0.0002, Math.abs( y - M.lip ) ) * ( u < M.wide ? 1 : 0 );
	const front = ss( - 0.030, - 0.012, z ), all = ss( line + 0.005, line - 0.007, y ) * ss( neck - 0.010, neck + 0.012, y ) * ss( - 0.076, - 0.060, z ) * ( y > M.lip ? 1 - ss( 0.040, 0.026, u ) * front : 1 );
	const lipTop = M.lip + M.tall * lens, tache = front * ss( 0.037, 0.027, u ) * ss( lipTop - 0.004, lipTop + 0.001, y ) * ss( M.base - 0.001 - u * 0.30, M.base - 0.006 - u * 0.30, y ) * ( 1 - 0.5 * ss( 0.0035, 0, u ) );
	const join = front * ss( 0.041, 0.035, u ) * ss( 0.022, 0.028, u ) * ss( M.lip + 0.009, M.lip + 0.003, y ), chin = front * ss( 0.031, 0.022, u ) * ss( neck - 0.006, neck + 0.010, y ) * ss( M.lip - M.tall - 0.001, M.lip - M.tall - 0.006, y ), low = ss( neck + 0.040, neck + 0.026, y );
	return { all: all * off, tache: tache * off, join: join * off * ss( neck, neck + 0.01, y ), chin: chin * off, strap: all * off * Math.max( low, ss( - 0.045, - 0.058, z ) ) };

}
const HOW = { none: () => 0, moustache: ( g ) => g.tache, goatee: ( g ) => g.chin, circle: ( g ) => Math.max( g.tache, g.join, g.chin ), chinstrap: ( g ) => g.strap, short: ( g ) => Math.max( g.all, g.tache ), full: ( g ) => Math.max( g.all, g.tache ), long: ( g ) => Math.max( g.all, g.tache ) };
export const beardAt = ( style, g ) => ( HOW[ style ] ?? HOW.none )( g );
/** Length in metres where a root sits, for a style. */
const LONG = { moustache: 0.0085, goatee: 0.012, circle: 0.0075, chinstrap: 0.0055, short: 0.0060, full: 0.016, long: 0.040 };

/** Per vertex of the head: [ where stubble grows, cheeks, upper lids, freckle zone ]. eye: rest position of the left eye joint. */
export function faceMask( who, pos, eye ) {

	const n = pos.length / 3, out = new Float32Array( n * 4 ); for ( let i = 0; i < n; i ++ ) { const x = pos[ i * 3 ], y = pos[ i * 3 + 1 ] - eye.y, z = pos[ i * 3 + 2 ] - eye.z, u = Math.abs( x ), g = growth( who, x, y, z ), f = ss( - 0.03, 0.0, z );
		out[ i * 4 ] = Math.max( g.all, g.tache ); out[ i * 4 + 1 ] = bell( ( u - 0.046 ) / 0.017, ( y + 0.036 ) / 0.014 ) * ss( - 0.06, - 0.03, z ); out[ i * 4 + 2 ] = f * bell( ( u - 0.031 ) / 0.019, ( y - 0.0095 - 0.12 * ( u - 0.031 ) ) / 0.0075 ); out[ i * 4 + 3 ] = f * clamp( bell( u / 0.052, ( y + 0.030 ) / 0.024 ) * 1.2, 0, 1 ); } return out;

}

/** Strands of a beard, rooted in the head as it is now. head: { position, normal, index, rest }. Returns points in head space or null. */
export function growBeard( { who, style, length = 1, head, eye, joint, K = 6, max = 14000, curl = 0 } ) {

	if ( ! LONG[ style ] ) return null; const { position: P, normal: N, index: T, rest: R } = head; let s = 5; const rnd = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul( s ^ s >>> 15, 1 | s ); t = t + Math.imul( t ^ t >>> 7, 61 | t ) ^ t; return ( ( t ^ t >>> 14 ) >>> 0 ) / 4294967296; };
	const w = new Float32Array( R.length / 3 ); for ( let i = 0; i < w.length; i ++ ) { const y = R[ i * 3 + 1 ] - eye.y; if ( y < 0.01 ) w[ i ] = beardAt( style, growth( who, R[ i * 3 ], y, R[ i * 3 + 2 ] - eye.z ) ); }
	const list = [], sum = []; let total = 0; for ( let i = 0; i < T.length; i += 3 ) { const a = T[ i ], b = T[ i + 1 ], c = T[ i + 2 ], m = ( w[ a ] + w[ b ] + w[ c ] ) / 3; if ( m < 0.03 ) continue; const ux = P[ b * 3 ] - P[ a * 3 ], uy = P[ b * 3 + 1 ] - P[ a * 3 + 1 ], uz = P[ b * 3 + 2 ] - P[ a * 3 + 2 ], vx = P[ c * 3 ] - P[ a * 3 ], vy = P[ c * 3 + 1 ] - P[ a * 3 + 1 ], vz = P[ c * 3 + 2 ] - P[ a * 3 + 2 ]; total += Math.hypot( uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx ) * m / 2; list.push( i ); sum.push( total ); }
	const n = Math.min( max, Math.round( total * 1.7e6 ) ), out = new Float32Array( n * K * 3 ), base = LONG[ style ] * length;
	for ( let i = 0; i < n; i ++ ) {

		const q = rnd() * total; let lo = 0, hi = sum.length - 1; while ( lo < hi ) { const m = lo + hi >> 1; if ( sum[ m ] < q ) lo = m + 1; else hi = m; } let u = rnd(), v = rnd(); if ( u + v > 1 ) { u = 1 - u; v = 1 - v; } const t = list[ lo ], k = [ T[ t ], T[ t + 1 ], T[ t + 2 ] ], f = [ 1 - u - v, u, v ], at = ( A, c ) => A[ k[ 0 ] * 3 + c ] * f[ 0 ] + A[ k[ 1 ] * 3 + c ] * f[ 1 ] + A[ k[ 2 ] * 3 + c ] * f[ 2 ];
		const px = at( P, 0 ), py = at( P, 1 ), pz = at( P, 2 ), nx = at( N, 0 ), ny = at( N, 1 ), nz = at( N, 2 ), g = growth( who, at( R, 0 ), at( R, 1 ) - eye.y, at( R, 2 ) - eye.z ), here = beardAt( style, g ), mo = g.tache > g.all; let L = base * ( 0.65 + 0.5 * rnd() ) * ( 0.35 + 0.65 * here ); if ( mo && style !== 'moustache' ) L = Math.min( L, 0.0085 * Math.sqrt( length ) ); if ( style === 'long' || style === 'full' ) L *= mo ? 1 : 0.45 + 0.75 * Math.max( g.chin, ss( - 0.05, 0.005, at( R, 2 ) - eye.z ) * 0.8 );
		// grows out along the skin and down; a moustache is combed to its own side
		const side = px >= 0 ? 1 : - 1; let dx = nx * 0.42 + ( mo ? side * 0.75 : - side * 0.05 ) + ( rnd() - 0.5 ) * 0.35, dy = ny * 0.42 - ( mo ? 0.62 : 0.85 ) + ( rnd() - 0.5 ) * 0.25, dz = nz * 0.42 + ( mo ? 0.10 : 0.22 ) + ( rnd() - 0.5 ) * 0.25; let into = dx * nx + dy * ny + dz * nz; if ( into < 0.30 ) { dx += nx * ( 0.30 - into ); dy += ny * ( 0.30 - into ); dz += nz * ( 0.30 - into ); } const l = Math.hypot( dx, dy, dz ); dx /= l; dy /= l; dz /= l;
		const ph = rnd() * 6.283, c = curl * Math.min( 0.0016, L * 0.16 ); for ( let j = 0; j < K; j ++ ) { const e = j / ( K - 1 ), d = L * e, sag = style === 'long' ? e * e * 0.35 * L : 0, a = ph + e * 9; out.set( [ px - joint.x + dx * d + Math.cos( a ) * c * e, py - joint.y + dy * d - sag, pz - joint.z + dz * d + Math.sin( a ) * c * e ], ( i * K + j ) * 3 ); }

	}
	return { points: out, n, K };

}
