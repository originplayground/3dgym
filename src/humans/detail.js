// Tileable micro-detail, generated once at start-up: skin pores, knit fabric, sweat beads.
// RG = normal xy, B = height, A = cavity. Mip-mapped, so detail fades instead of shimmering.
import * as THREE from 'three';

function rng( s ) { return () => { s = ( s * 1664525 + 1013904223 ) >>> 0; return s / 4294967296; }; }

function fromHeight( h, n, k ) {

	const d = new Uint8Array( n * n * 4 ), w = ( x ) => ( x + n ) % n;
	for ( let y = 0; y < n; y ++ ) for ( let x = 0; x < n; x ++ ) {

		const gx = ( h[ y * n + w( x + 1 ) ] - h[ y * n + w( x - 1 ) ] ) * k, gy = ( h[ w( y + 1 ) * n + x ] - h[ w( y - 1 ) * n + x ] ) * k;
		const l = 1 / Math.hypot( gx, gy, 1 ), i = ( y * n + x ) * 4;
		d[ i ] = ( - gx * l * 0.5 + 0.5 ) * 255; d[ i + 1 ] = ( - gy * l * 0.5 + 0.5 ) * 255;
		d[ i + 2 ] = Math.max( 0, Math.min( 1, h[ y * n + x ] ) ) * 255; d[ i + 3 ] = 255;

	}

	const t = new THREE.DataTexture( d, n, n );
	t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8;
	t.needsUpdate = true;
	return t;

}

// distance to nearest / second nearest jittered cell point, tileable
function worley( n, cells, seed ) {

	const r = rng( seed ), px = [], py = [];
	for ( let i = 0; i < cells * cells; i ++ ) { px.push( r() ); py.push( r() ); }
	const f1 = new Float32Array( n * n ), f2 = new Float32Array( n * n );
	for ( let y = 0; y < n; y ++ ) for ( let x = 0; x < n; x ++ ) {

		const u = x / n * cells, v = y / n * cells, cx = Math.floor( u ), cy = Math.floor( v );
		let a = 9, b = 9;
		for ( let j = - 1; j <= 1; j ++ ) for ( let i = - 1; i <= 1; i ++ ) {

			const k = ( ( cy + j + cells ) % cells ) * cells + ( cx + i + cells ) % cells;
			const q = Math.hypot( cx + i + px[ k ] - u, cy + j + py[ k ] - v );
			if ( q < a ) { b = a; a = q; } else if ( q < b ) b = q;

		}

		f1[ y * n + x ] = a; f2[ y * n + x ] = b;

	}

	return [ f1, f2 ];

}

let cache;
export function detailTextures() {

	if ( cache ) return cache;
	const n = 256, sm = ( a, b, x ) => { const t = Math.max( 0, Math.min( 1, ( x - a ) / ( b - a ) ) ); return t * t * ( 3 - 2 * t ); };
	// skin: polygonal furrows between raised cells, a pore pit where furrows meet
	const [ a1, a2 ] = worley( n, 26, 7 ), [ b1, b2 ] = worley( n, 47, 21 );
	const pore = new Float32Array( n * n ), knit = new Float32Array( n * n ), bead = new Float32Array( n * n );
	for ( let i = 0; i < n * n; i ++ ) pore[ i ] = 0.35 + 0.35 * sm( 0, 0.45, a2[ i ] - a1[ i ] ) + 0.22 * sm( 0, 0.4, b2[ i ] - b1[ i ] ) - 0.25 * sm( 0.9, 1.15, a2[ i ] );
	// warp-knit: interlocking V stitches with a woven rib
	for ( let y = 0; y < n; y ++ ) for ( let x = 0; x < n; x ++ ) {

		const c = 16, u = x / n * c, v = y / n * c, fu = u - Math.floor( u ), side = Math.abs( fu - 0.5 ) * 2;
		const s = v + side * 0.55, fs = s - Math.floor( s );
		knit[ y * n + x ] = 0.25 + 0.75 * Math.sqrt( Math.max( 0, 1 - ( ( fs - 0.5 ) * 2 ) ** 2 ) ) * Math.sqrt( Math.max( 0, 1 - ( side * 2 - 1 ) ** 2 ) );

	}

	const r = rng( 99 );
	for ( let k = 0; k < 150; k ++ ) {

		const cx = r() * n, cy = r() * n, R = 1.5 + 6.5 * r() ** 3;
		for ( let j = - 9; j <= 9; j ++ ) for ( let i = - 9; i <= 9; i ++ ) {

			const q = Math.hypot( i, j * 0.85 ) / R; if ( q >= 1 ) continue;
			const id = ( ( Math.floor( cy ) + j + n ) % n ) * n + ( Math.floor( cx ) + i + n ) % n;
			bead[ id ] = Math.max( bead[ id ], Math.sqrt( 1 - q * q ) * R / 8 );

		}

	}

	return cache = { pore: fromHeight( pore, n, 3.2 ), knit: fromHeight( knit, n, 2.2 ), bead: fromHeight( bead, n, 5 ) };

}
