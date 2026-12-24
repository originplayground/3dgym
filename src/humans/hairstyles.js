// Ready-made cuts. Every strand starts at its own root on this scalp and is laid by the style's rule: which way it is combed, how it falls,
// where the scissors stop. Lengths in metres, head space (origin at the head joint, y up, z forward, left = +x).
const clamp = ( x, a, b ) => Math.min( b, Math.max( a, x ) ), ss = ( a, b, x ) => { const t = clamp( ( x - a ) / ( b - a ), 0, 1 ); return t * t * ( 3 - 2 * t ); };

/** key → label and how it is made. baked: the sheet that came with the person. tail: tied-back styles; loose: how much of it swings with gravity (m). */
export const STYLES = {
	male: {
		crop: { label: 'Textured crop', baked: true }, buzz: { label: 'Buzz cut' }, fade: { label: 'High fade' }, sidepart: { label: 'Side part' }, slick: { label: 'Slick back' }, afro: { label: 'Rounded afro' }, twists: { label: 'Short twists' }, mullet: { label: 'Modern mullet', loose: 0.03 }, crew: { label: 'Crew cut' }, curls: { label: 'Loose curls' }, mohawk: { label: 'Mohawk' }, locs: { label: 'Locs' }, long: { label: 'Shoulder length', loose: 0.09 }, bald: { label: 'Shaved head' },
	},
	female: {
		ponytail: { label: 'High ponytail', baked: true, tail: 'pony' }, lowpony: { label: 'Low ponytail', tail: 'pony', tie: [ 0, - 0.22, - 1 ] }, braid: { label: 'Braid', baked: true, tail: 'braid' }, bun: { label: 'Top bun', baked: true, tail: 'bun' }, bob: { label: 'Chin bob', loose: 0.06 }, lob: { label: 'Wavy long bob', loose: 0.09 }, pixie: { label: 'Pixie crop' }, afro: { label: 'Rounded afro' }, curls: { label: 'Big curls' }, long: { label: 'Long and straight', loose: 0.12 }, locs: { label: 'Locs' }, buzz: { label: 'Buzz cut' }, mohawk: { label: 'Mohawk' }, bald: { label: 'Shaved head' },
	},
};
export const styleOf = ( who, key ) => STYLES[ who ][ key ] ? key : Object.keys( STYLES[ who ] )[ 0 ];

const random = ( s ) => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul( s ^ s >>> 15, 1 | s ); t = t + Math.imul( t ^ t >>> 7, 61 | t ) ^ t; return ( ( t ^ t >>> 14 ) >>> 0 ) / 4294967296; };

/** What the rules need to know about one head: its roots, and how far the skin is from the middle of the skull in any direction. */
export class Scalp {

	/** roots: n × 3; skin: head mesh vertices × 3; eye: [ y, z ] of the eye joint. All in head space. */
	constructor( roots, skin, eye, male ) {

		this.male = male; this.roots = roots; this.n = roots.length / 3; this.eye = eye[ 0 ]; let w = 0, z = 0, m = 0; for ( let i = 0; i < roots.length; i += 3 ) w = Math.max( w, Math.abs( roots[ i ] ) ); for ( let i = 0; i < roots.length; i += 3 ) if ( Math.abs( roots[ i ] ) > w * 0.93 ) { z += roots[ i + 2 ]; m ++; }
		this.ear = z / m; const C = this.C = [ 0, eye[ 0 ] + 0.025, this.ear - 0.005 ], A = this.A = 72, B = this.B = 36, r = new Float32Array( A * B ), c = new Float32Array( A * B );
		for ( let i = 0; i < skin.length; i += 3 ) { const x = skin[ i ] - C[ 0 ], y = skin[ i + 1 ] - C[ 1 ], q = skin[ i + 2 ] - C[ 2 ], l = Math.hypot( x, y, q ); if ( skin[ i + 1 ] < eye[ 0 ] - 0.13 ) continue; const k = this.cell( x / l, y / l, q / l ); r[ k ] += l; c[ k ] ++; }
		for ( let k = 0; k < r.length; k ++ ) if ( c[ k ] ) r[ k ] /= c[ k ];
		for ( let pass = 0; pass < 80; pass ++ ) { let open = 0; const p = r.slice(), had = c.slice(); for ( let b = 0; b < B; b ++ ) for ( let a = 0; a < A; a ++ ) { const k = b * A + a; if ( had[ k ] && pass < 78 ) continue; let s = had[ k ] ? p[ k ] : 0, t = had[ k ] ? 1 : 0; for ( const [ u, v ] of [ [ 1, 0 ], [ - 1, 0 ], [ 0, 1 ], [ 0, - 1 ] ] ) { const y = b + v; if ( y < 0 || y >= B ) continue; const j = y * A + ( a + u + A ) % A; if ( had[ j ] ) { s += p[ j ]; t ++; } } if ( t ) { r[ k ] = s / t; c[ k ] = 1; } else open ++; } if ( ! open && pass < 77 ) pass = 77; }
		this.r = r; this.clumps = {};

	}
	cell( x, y, z ) { return Math.min( this.B - 1, Math.floor( Math.acos( clamp( y, - 1, 1 ) ) / Math.PI * this.B ) ) * this.A + Math.floor( ( Math.atan2( x, z ) / ( 2 * Math.PI ) + 1 ) * this.A ) % this.A; }
	/** Skin distance along a unit direction, smooth between the table's cells. */
	surf( x, y, z ) {

		const { A, B, r } = this, v = Math.acos( clamp( y, - 1, 1 ) ) / Math.PI * B - 0.5, u = ( Math.atan2( x, z ) / ( 2 * Math.PI ) + 1 ) * A - 0.5, v0 = Math.floor( v ), u0 = Math.floor( u ), fv = v - v0, fu = u - u0, g = ( a, b ) => r[ clamp( b, 0, B - 1 ) * A + ( a % A + A ) % A ];
		return ( g( u0, v0 ) * ( 1 - fu ) + g( u0 + 1, v0 ) * fu ) * ( 1 - fv ) + ( g( u0, v0 + 1 ) * ( 1 - fu ) + g( u0 + 1, v0 + 1 ) * fu ) * fv;

	}
	/** Locks: which of m neighbours each root belongs to. */
	locks( m ) {

		return this.clumps[ m ] ??= ( () => { const { roots: R, n } = this, rnd = random( m ), at = Array.from( { length: m }, () => Math.floor( rnd() * n ) * 3 ), of = new Uint16Array( n ); for ( let i = 0; i < n; i ++ ) { let b = 9, q = 0; const x = R[ i * 3 ], y = R[ i * 3 + 1 ], z = R[ i * 3 + 2 ]; for ( let k = 0; k < m; k ++ ) { const j = at[ k ], d = ( R[ j ] - x ) ** 2 + ( R[ j + 1 ] - y ) ** 2 + ( R[ j + 2 ] - z ) ** 2; if ( d < b ) { b = d; q = k; } } of[ i ] = q; } return { at, of }; } )();

	}

}

/** Lay every strand of a style. Returns n × K × 3 in head space. */
export function lay( S, key, K, length = 1 ) {

	const { roots: R, n, eye, ear, C } = S, out = new Float32Array( n * K * 3 ), rnd = random( 11 ), gauss = () => ( rnd() + rnd() + rnd() + rnd() - 2 ) * 1.0, L = S.locks( key === 'twists' ? 190 : key === 'locs' ? 130 : key === 'curls' ? 210 : key === 'fade' ? 420 : 320 ), M = L.at.length, twist = Float32Array.from( { length: M * 4 }, () => rnd() );
	const cut = { bob: eye - 0.105 * length, lob: eye - 0.158 * length, long: eye - ( S.male ? 0.17 : 0.235 ) * length }[ key ], path = new Float32Array( 3 * 64 );
	for ( let i = 0; i < n; i ++ ) {

		const px = R[ i * 3 ], py = R[ i * 3 + 1 ], pz = R[ i * 3 + 2 ]; let ax = px - C[ 0 ], ay = py - C[ 1 ], az = pz - C[ 2 ]; const ra = Math.hypot( ax, ay, az ); ax /= ra; ay /= ra; az /= ra;
		const lk = L.of[ i ], t0 = twist[ lk * 4 ], t1 = twist[ lk * 4 + 1 ], t2 = twist[ lk * 4 + 2 ], up = ( a, b ) => ss( eye + a, eye + b, py + 0.10 * clamp( ear - 0.01 - pz, 0, 0.1 ) ), o = i * K * 3, put = ( k, x, y, z ) => { out[ o + k * 3 ] = x; out[ o + k * 3 + 1 ] = y; out[ o + k * 3 + 2 ] = z; }, u = rnd(), v = rnd();
		if ( key === 'curls' ) { // springs: every lock is a coil that leaves the scalp and falls

			const j = L.at[ lk ], len = ( 0.050 + 0.030 * t2 ) * length * ( 0.55 + 0.45 * up( - 0.05, 0.05 ) ) * ( az > 0.6 ? 0.7 : 1 ), rr = ( 0.0048 + 0.003 * t0 ) * Math.min( 1.3, Math.sqrt( length ) ), turns = 2.0 + 1.2 * t1, a0 = t0 * 6.283, w0 = ( u - 0.5 ) * 0.5; let qx = px, qy = py, qz = pz, dx = ax + ( t1 - 0.5 ) * 0.7, dy = ay + 0.10, dz = az + ( t2 - 0.5 ) * 0.7; const bx = R[ j ] - px, by = R[ j + 1 ] - py, bz = R[ j + 2 ] - pz;
			for ( let k = 0; k < K; k ++ ) { const t = k / ( K - 1 ), g = ss( 0, 0.35, t ) * 0.72, s = 1 / Math.hypot( dx, dy, dz ); dx *= s; dy *= s; dz *= s; const ex = dy, ey = - dx, el = Math.hypot( ex, ey ) || 1, fx = - dz * ey / el, fy = dz * ex / el, fz = ( dx * ey - dy * ex ) / el, ph = a0 + t * turns * 6.283 + w0, r = rr * ss( 0, 0.3, t ) * ( 0.8 + 0.4 * v ); let x = qx + bx * g + ( ex / el * Math.cos( ph ) + fx * Math.sin( ph ) ) * r, y = qy + by * g + ( ey / el * Math.cos( ph ) + fy * Math.sin( ph ) ) * r, z = qz + bz * g + fz * Math.sin( ph ) * r; const vx = x - C[ 0 ], vy = y - C[ 1 ], vz = z - C[ 2 ], d = Math.hypot( vx, vy, vz ), m = S.surf( vx / d, vy / d, vz / d ) + 0.0015; if ( k && d < m ) { x = C[ 0 ] + vx / d * m; y = C[ 1 ] + vy / d * m; z = C[ 2 ] + vz / d * m; } put( k, x, y, z ); const st = len / ( K - 1 ); qx += dx * st; qy += dy * st; qz += dz * st; dy -= 0.30 * ( 8 / K ); } continue;

		}
		if ( key === 'afro' ) { // every hair straight out from the skull with a tight random kink, trimmed to a round outline

			const len = ( 0.046 * length + 0.004 * u ) * ( 0.42 + 0.58 * up( - 0.055, 0.045 ) ) * ( az > 0.55 ? 0.78 : 1 ); let wx = 0, wy = 0, wz = 0;
			for ( let k = 0; k < K; k ++ ) { const t = k / ( K - 1 ), w = 0.0028 * Math.min( 1, t * 4 ); put( k, px + ax * len * t + wx, py + ay * len * t + wy, pz + az * len * t + wz ); wx = gauss() * w * 1.4; wy = gauss() * w * 1.4; wz = gauss() * w * 1.4; } continue;

		}
		if ( key === 'bald' ) { for ( let k = 0; k < K; k ++ ) put( k, px, py, pz ); continue; }
		if ( key === 'twists' || key === 'locs' ) { // two strands rolled round each other: a rope from the middle of its own square of scalp

			const j = L.at[ lk ], cx = R[ j ], cy = R[ j + 1 ], cz = R[ j + 2 ]; let bx = cx - C[ 0 ], by = cy - C[ 1 ], bz = cz - C[ 2 ]; const rb = Math.hypot( bx, by, bz ); bx /= rb; by /= rb; bz /= rb; const h = up( 0.0, 0.07 ), loc = key === 'locs', len = ( loc ? 0.10 + 0.03 * h : 0.020 + 0.030 * h ) * length * ( 0.85 + 0.3 * t0 ), tx = ( t1 - 0.5 ) * 0.9, tz = ( t2 - 0.5 ) * 0.9; let qx = cx, qy = cy, qz = cz, dx = bx + tx + ( loc ? ( cx >= 0 ? 1 : - 1 ) * 0.7 * ss( ear, ear + 0.07, cz ) : 0 ), dy = by, dz = bz + tz, s = 1 / Math.hypot( dx, dy, dz ); dx *= s; dy *= s; dz *= s;
			const a0 = u * 6.283, half = u < 0.5 ? 0 : Math.PI, rr = 0.0032 * Math.sqrt( v );
			for ( let k = 0; k < K; k ++ ) {

				const t = k / ( K - 1 ), g = ss( 0, 0.24, t ), f = ( 1 - 0.55 * ss( 0.8, 1, t ) ) * ( loc ? 0.0029 : 0.0021 ), ph = t * ( loc ? K > 12 ? 20 : 5 : 15 ) + half; let ex = dy, ey = - dx, ez = 0; const el = Math.hypot( ex, ey ) || 1; ex /= el; ey /= el; const fx = dy * ez - dz * ey, fy = dz * ex - dx * ez, fz = dx * ey - dy * ex, ca = Math.cos( ph ) * f + Math.cos( a0 ) * rr * 0.75, sa = Math.sin( ph ) * f + Math.sin( a0 ) * rr * 0.75;
				const x = qx + ex * ca + fx * sa, y = qy + ey * ca + fy * sa, z = qz + ez * ca + fz * sa; put( k, px + ( x - px ) * g, py + ( y - py ) * g, pz + ( z - pz ) * g ); if ( ! k ) put( 0, px, py, pz );
				const st = len / ( K - 1 ); dy -= loc ? 0.42 : 0.16; s = 1 / Math.hypot( dx, dy, dz ); dx *= s; dy *= s; dz *= s; qx += dx * st; qy += dy * st; qz += dz * st; let vx = qx - C[ 0 ], vy = qy - C[ 1 ], vz = qz - C[ 2 ]; const r = Math.hypot( vx, vy, vz ), m = S.surf( vx / r, vy / r, vz / r ) + 0.0045; if ( r < m ) { qx = C[ 0 ] + vx / r * m; qy = C[ 1 ] + vy / r * m; qz = C[ 2 ] + vz / r * m; }
				if ( loc && qz > ear + 0.005 && qy < eye + 0.060 ) { const w = 0.066 * ss( eye + 0.060, eye + 0.018, qy ), sd = cx >= 0 ? 1 : - 1; if ( qx * sd < w ) qx = sd * w; } /* parted: beside the face, not across it */

			} continue;

		}
		// combed styles: length, comb direction, how far it stands off the skin, how soon it bends into the comb, how much gravity pulls
		const h = up( 0.012, 0.078 ), back = ss( ear - 0.005, ear - 0.05, pz ), front = ss( ear + 0.03, ear + 0.085, pz ); let len, cx = 0, cy = 0, cz = 0, rise = 0.5, off = 0.003, turn = 0.5, fall = 0, side = px >= 0 ? 1 : - 1, jag = 0.12, hug = 1;
		if ( key === 'crew' ) { len = ( 0.0045 + 0.012 * h * length ) * ( 0.75 + 0.4 * u ); cz = 0.55; rise = 0.95; turn = 0.12; off = 0.002 * h; jag = 0.25; }
		else if ( key === 'mohawk' ) { const w = Math.exp( - ( ( px / 0.024 ) ** 4 ) ) * up( - 0.02, 0.05 ); len = ( 0.0012 + 0.052 * w * length ) * ( 0.78 + 0.35 * u ); cz = 0.25; rise = 1; turn = 0.06; off = 0; jag = 0.22; }
		else if ( key === 'buzz' ) { len = 0.0036 * length * ( 0.7 + 0.5 * u ); cz = 0.3; cy = - 0.2; rise = 1; turn = 0.05; off = 0; jag = 0.05; }
		else if ( key === 'fade' ) { const f = up( 0.040, 0.088 ); len = ( 0.0009 + 0.032 * Math.pow( f, 1.25 ) * length ) * ( 0.72 + 0.4 * u ); cz = 0.9; cx = - side * 0.15; rise = 0.95; turn = 0.16; off = 0.004 * f; jag = 0.55; }
		else if ( key === 'sidepart' ) { const x0 = 0.032; side = px > x0 ? 1 : - 1; const top = up( 0.035, 0.080 ) * ( side > 0 ? 0.55 : 1 ); len = ( 0.007 + 0.058 * top * length ) * ( 0.85 + 0.2 * u ); cx = side * top * 1.1; cy = - ( 1 - top ) * 0.9; cz = - 0.55; rise = 0.20 + 0.65 * front * top; turn = 0.36; hug = 0.80; off = 0.003 + 0.009 * top * ( 0.4 + 0.6 * front ) * ss( 0, 0.02, Math.abs( px - x0 ) ) * ( 0.4 + 0.6 * u ); }
		else if ( key === 'slick' ) { len = ( 0.010 + 0.078 * h * length ) * ( 0.85 + 0.2 * u ); cz = - 1; cy = - 0.25 * ( 1 - h ); cx = px * 1.5; rise = 0.12 + 0.42 * front * h; turn = 0.5; off = 0.002 + 0.0075 * h * u; jag = 0.10; hug = 0.74; }
		else if ( key === 'mullet' ) { const low = back * ( 1 - ss( eye + 0.03, eye + 0.075, py ) ); len = ( 0.009 + 0.034 * h * ( 1 - low ) + 0.088 * low ) * ( low > 0.3 ? length : 0.6 + 0.4 * length ) * ( 0.8 + 0.3 * u ); cz = - 0.5 + 1.1 * h * front; cy = - 0.8 * ( 1 - h ) - low; cx = side * 0.25; rise = 0.45 + 0.35 * h; turn = 0.26; off = 0.004 + 0.004 * u; fall = low * 0.6; jag = 0.36; hug = 1 - 0.16 * low; }
		else if ( key === 'pixie' ) { const x0 = 0.024; side = px > x0 ? 1 : - 1; len = ( 0.017 + 0.040 * h * length ) * ( 0.82 + 0.3 * u ); cx = side * 0.75 * ( 0.35 + 0.65 * h ); cy = - 0.5 * ( 1 - h ); cz = back > 0.4 ? - 0.35 : 0.30 * h - 0.30 * ( 1 - h ); rise = 0.25 + 0.30 * h; turn = 0.36; off = 0.003 + 0.008 * h * u; jag = 0.24; hug = 0.82; }
		else { const x0 = key === 'bob' ? 0.018 : 0; side = px > x0 ? 1 : - 1; len = 0; cx = side; cz = - 0.38 - 0.35 * front; cy = 0.05; rise = 0.12; turn = 0.55; off = 0.0025 + 0.010 * u * ss( 0.0, 0.03, Math.abs( px - x0 ) ); fall = 1; jag = 0.08; hug = key === 'long' ? 0.25 : 0.62; }
		cx += ( t0 - 0.5 ) * 2 * jag; cy += ( t1 - 0.5 ) * jag; cz += ( t2 - 0.5 ) * 2 * jag; let dx = ax * rise + cx * 0.35, dy = ay * rise + cy * 0.35, dz = az * rise + cz * 0.35, s = 1 / Math.hypot( dx, dy, dz ); dx *= s; dy *= s; dz *= s;
		const loose = cut !== undefined, N = loose ? 40 : K, step = loose ? 0.0085 : len / ( K - 1 ), stop = loose ? cut + ( v - 0.5 ) * ( key === 'bob' ? 0.008 : 0.028 ) + 0.018 * back * ( key === 'bob' ? 1 : 0 ) : - 9; let qx = px, qy = py, qz = pz, m = 1; path[ 0 ] = px; path[ 1 ] = py; path[ 2 ] = pz;
		for ( ; m < N; m ++ ) {

			let vx = qx - C[ 0 ], vy = qy - C[ 1 ], vz = qz - C[ 2 ], r = Math.hypot( vx, vy, vz ); vx /= r; vy /= r; vz /= r; const t = m / ( N - 1 ), drop = loose ? ss( 0.045, - 0.02, qy - eye - 0.03 ) : fall * t; // the comb runs along the skin, gravity takes over below the widest part
			let gx = cx * ( 1 - drop ), gy = cy * ( 1 - drop ) - drop * 1.6, gz = cz * ( 1 - drop ); if ( loose && qy < eye + 0.02 ) { gx *= 0.1; gz *= 0.1; } const dot = ( gx * vx + gy * vy + gz * vz ) * ( 1 - drop ); gx -= dot * vx; gy -= dot * vy; gz -= dot * vz; const w = Math.min( 1, turn * ( loose ? 1.0 : 8 / ( K - 1 ) ) );
			dx += ( gx - dx ) * w; dy += ( gy - dy ) * w; dz += ( gz - dz ) * w; s = 1 / ( Math.hypot( dx, dy, dz ) || 1 ); dx *= s; dy *= s; dz *= s; qx += dx * step; qy += dy * step; qz += dz * step;
			vx = qx - C[ 0 ]; vy = qy - C[ 1 ]; vz = qz - C[ 2 ]; r = Math.hypot( vx, vy, vz ); const lift = off * ss( 0, 0.25, t * ( loose ? 2.5 : 1 ) ), low = S.surf( vx / r, vy / r, vz / r ) + lift; if ( r > low && hug < 1 && qy > eye - 0.03 ) { const w = low + ( r - low ) * hug; qx = C[ 0 ] + vx / r * w; qy = C[ 1 ] + vy / r * w; qz = C[ 2 ] + vz / r * w; } if ( r < low && qy > eye - 0.10 ) { qx = C[ 0 ] + vx / r * low; qy = C[ 1 ] + vy / r * low; qz = C[ 2 ] + vz / r * low; }
			if ( loose && qz > ear + 0.005 && qy < eye + 0.055 ) { const w = ( 0.066 + off * 0.8 ) * ss( eye + 0.055, eye + 0.015, qy ); if ( qx * side < w ) qx = side * w; } // beside the face, not across it
			path[ m * 3 ] = qx; path[ m * 3 + 1 ] = qy; path[ m * 3 + 2 ] = qz; if ( qy < stop ) { m ++; break; }

		}
		if ( ! loose ) { for ( let k = 0; k < K; k ++ ) put( k, path[ k * 3 ], path[ k * 3 + 1 ], path[ k * 3 + 2 ] ); continue; }
		for ( let k = 0; k < K; k ++ ) { // even spacing after the cut; the long one gets its waves, lock by lock, and the bob turns under

			const f = k / ( K - 1 ) * ( m - 1 ), j = Math.min( m - 2, Math.floor( f ) ), e = f - j, g = ( c ) => path[ j * 3 + c ] * ( 1 - e ) + path[ j * 3 + 3 + c ] * e, y = g( 1 ), below = ss( eye + 0.03, eye - 0.06, y ) * ss( 0, 0.2, k / ( K - 1 ) ), wave = key === 'lob' ? 0.0075 * below : 0.0012 * below, ph = y * ( key === 'lob' ? 95 : 60 ) + t0 * 6.283, tuck = key === 'bob' ? 1 - 0.13 * ss( eye - 0.055, eye - 0.115, y ) * ss( 0, 0.3, k / ( K - 1 ) ) : 1;
			const x = g( 0 ), z = g( 2 ); put( k, x * tuck + side * Math.sin( ph ) * wave, y, C[ 2 ] + ( z - C[ 2 ] ) * tuck + Math.cos( ph ) * wave );

		}

	}
	return out;

}

/** Combed over the skull to a tie, for ties other than the one that was baked. */
export function comb( S, K, tie ) {

	const { roots: R, n, C } = S, l = Math.hypot( ...tie ), T = tie.map( ( v ) => v / l ), rt = S.surf( ...T ) + 0.010, at = T.map( ( v, c ) => C[ c ] + v * rt ), out = new Float32Array( n * K * 3 ), rnd = random( 5 ), L = S.locks( 260 );
	for ( let i = 0; i < n; i ++ ) {

		const p = [ 0, 1, 2 ].map( ( c ) => R[ i * 3 + c ] ), a = p.map( ( v, c ) => v - C[ c ] ), ra = Math.hypot( ...a ), b = T.map( ( v ) => v + ( rnd() + rnd() - 1 ) * 0.05 ), rb = Math.hypot( ...b ); for ( let c = 0; c < 3; c ++ ) { a[ c ] /= ra; b[ c ] /= rb; }
		const w = Math.acos( clamp( a[ 0 ] * b[ 0 ] + a[ 1 ] * b[ 1 ] + a[ 2 ] * b[ 2 ], - 1, 1 ) ), sw = Math.max( Math.sin( w ), 1e-4 ), lay = 0.0006 + 0.0056 * Math.pow( rnd(), 1.5 ), ph = L.of[ i ] * 2.399, amp = Math.sin( L.of[ i ] * 12.9 ) * 0.0016, sd = [ a[ 1 ] * b[ 2 ] - a[ 2 ] * b[ 1 ], a[ 2 ] * b[ 0 ] - a[ 0 ] * b[ 2 ], a[ 0 ] * b[ 1 ] - a[ 1 ] * b[ 0 ] ], sl = Math.hypot( ...sd ) || 1, o = i * K * 3;
		for ( let k = 0; k < K; k ++ ) { const t = k / ( K - 1 ), d = a.map( ( v, c ) => ( Math.sin( ( 1 - t ) * w ) * v + Math.sin( t * w ) * b[ c ] ) / sw ), dl = Math.hypot( ...d ) || 1, r = S.surf( d[ 0 ] / dl, d[ 1 ] / dl, d[ 2 ] / dl ) + lay * ss( 0, 0.22, t ) + 0.0055 * ss( 0.72, 1, t ) * Math.min( w / 0.8, 1 ), e = ss( 0.86, 1, t ), f = 1 - ss( 0, 0.12, t ); for ( let c = 0; c < 3; c ++ ) { const q = C[ c ] + d[ c ] / dl * r + sd[ c ] / sl * amp * Math.sin( ph + t * 5 ) * Math.sin( Math.PI * t ), end = at[ c ] + ( q - at[ c ] ) * 0.45; out[ o + k * 3 + c ] = ( q + ( end - q ) * e ) * ( 1 - f ) + ( p[ c ] + ( q - p[ c ] ) * ( t ? 1 : 0 ) ) * f; } }

	}
	return { out, at, dir: T };

}
