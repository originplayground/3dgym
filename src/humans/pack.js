// Reads the packed files (tools/humans/pack.mjs writes them): numbers stored as small differences, byte by byte, under gzip.
// Unpacking gives back the ordinary .glb or .bin, so nothing downstream knows the difference. Needs no WebAssembly.
const SIZE = { 1: Uint8Array, 2: Uint16Array, 4: Uint32Array };

const word = ( u8, at, n, i ) => u8[ at + i ] | u8[ at + n + i ] << 8, back = ( z ) => ( z >>> 1 ) ^ - ( z & 1 );
const WAYS = {
	/** Unit vectors folded onto a square: two numbers in place of three. */
	fold( u8, at, out, off, count, [ , bits ] ) {

		const n = count / 3, f = new Float32Array( count ), m = 2 ** bits - 1; let x = 0, y = 0;
		for ( let i = 0; i < n; i ++ ) { x += back( word( u8, at, n * 2, i ) ); y += back( word( u8, at, n * 2, n + i ) ); let a = x / m * 2 - 1, b = y / m * 2 - 1; const c = 1 - Math.abs( a ) - Math.abs( b ); if ( c < 0 ) { const t = a; a = ( 1 - Math.abs( b ) ) * ( a < 0 ? - 1 : 1 ); b = ( 1 - Math.abs( t ) ) * ( b < 0 ? - 1 : 1 ); } const l = 1 / Math.hypot( a, b, c ); f[ i * 3 ] = a * l; f[ i * 3 + 1 ] = b * l; f[ i * 3 + 2 ] = c * l; }
		out.set( new Uint8Array( f.buffer ), off ); return at + n * 4;

	},
	/** Strands of K points ( x, y, z, seed ), one seed a strand: each point as its step from the one before, or as the change in that step. */
	strands( u8, at, out, off, count, [ , K, order ], drop ) {

		const n = count / 4 / K, w = n * ( K * 3 + 1 ), a = new Uint16Array( count ), top = 65535; let j = 0;
		for ( let k = 0; k < K; k ++ ) for ( let c = 0; c < 3; c ++ ) for ( let i = 0; i < n; i ++, j ++ ) { const o = ( i * K + k ) * 4 + c; a[ o ] = back( word( u8, at, w, j ) ) + ( k ? order === 2 && k > 1 ? 2 * a[ o - 4 ] - a[ o - 8 ] : a[ o - 4 ] : 0 ); }
		for ( let i = 0; i < n; i ++, j ++ ) { const v = word( u8, at, w, j ); for ( let k = 0; k < K; k ++ ) a[ ( i * K + k ) * 4 + 3 ] = v; }
		for ( let i = 0; i < count; i ++ ) a[ i ] = Math.min( top, a[ i ] << drop ); out.set( new Uint8Array( a.buffer ), off ); return at + w * 2;

	},
};

/** Undo the packing of the bytes that came out of gzip. */
export function unpack( u8 ) {

	const v = new DataView( u8.buffer, u8.byteOffset, u8.byteLength ), n = v.getUint32( 0, true ), h = JSON.parse( new TextDecoder().decode( u8.subarray( 4, 4 + n ) ) ), out = new Uint8Array( h.size ); let at = 4 + n;
	for ( const [ off, count, width, stride, diff, q, drop, way ] of h.blocks ) { // width in bytes, stride in numbers, q: [ lowest, step ] for each column of floats kept in 16 bits, drop: low bits left out, way: a layout of its own

		if ( way ) { at = WAYS[ way[ 0 ] ]( u8, at, out, off, count, way, drop ); continue; }
		if ( ! width ) { out.set( u8.subarray( at, at + count ), off ); at += count; continue; }
		const w = q ? 2 : width, a = new SIZE[ w ]( count ); for ( let k = 0; k < w; k ++ ) { const s = k * 8; for ( let i = 0; i < count; i ++ ) a[ i ] |= u8[ at + i ] << s; at += count; }
		if ( diff ) { const mask = w === 4 ? - 1 : ( 1 << ( w * 8 ) ) - 1; for ( let i = 0; i < count; i ++ ) { const z = a[ i ], d = ( z >>> 1 ) ^ - ( z & 1 ); a[ i ] = ( ( i < stride ? 0 : a[ i - stride ] ) + d ) & mask; } }
		if ( drop ) for ( let i = 0; i < count; i ++ ) a[ i ] = Math.min( 65535, a[ i ] << drop );
		if ( q ) { const f = new Float32Array( count ); for ( let i = 0; i < count; i ++ ) { const c = i % stride; f[ i ] = q[ 0 ][ c ] + a[ i ] * q[ 1 ][ c ]; } out.set( new Uint8Array( f.buffer ), off ); } else out.set( new Uint8Array( a.buffer ), off );

	}
	return out.buffer;

}

const asked = new Map();
/** Ask for a file now, to be read later. */
export const early = ( url ) => { if ( asked.has( url ) ) return; const r = fetch( url ); r.catch( () => asked.delete( url ) ); asked.set( url, r ); };

/** progress: ( bytes so far ) => void. */
export async function fetchPack( url, progress ) {

	const r = await ( asked.get( url ) ?? fetch( url ) ); asked.delete( url ); if ( ! r.ok ) throw new Error( `${ url }: ${ r.status }` ); let got = 0;
	const seen = r.body.pipeThrough( new TransformStream( { transform( c, o ) { got += c.byteLength; progress?.( got ); o.enqueue( c ); } } ) );
	return unpack( new Uint8Array( await new Response( seen.pipeThrough( new DecompressionStream( 'gzip' ) ) ).arrayBuffer() ) );

}
