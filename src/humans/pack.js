// Reads the packed files (tools/humans/pack.mjs writes them): numbers stored as small differences, byte by byte, under gzip.
// Unpacking gives back the ordinary .glb or .bin, so nothing downstream knows the difference. Needs no WebAssembly.
const SIZE = { 1: Uint8Array, 2: Uint16Array, 4: Uint32Array };

/** Undo the packing of the bytes that came out of gzip. */
export function unpack( u8 ) {

	const v = new DataView( u8.buffer, u8.byteOffset, u8.byteLength ), n = v.getUint32( 0, true ), h = JSON.parse( new TextDecoder().decode( u8.subarray( 4, 4 + n ) ) ), out = new Uint8Array( h.size ); let at = 4 + n;
	for ( const [ off, count, width, stride, diff, q, drop ] of h.blocks ) { // width in bytes, stride in numbers, q: [ lowest, step ] for each column of floats kept in 16 bits, drop: low bits left out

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
