#!/usr/bin/env node
// Packs the studio athletes and their edit and lift data for the web: src/humans/assets/*.glb and *.bin -> *.pk. Run after tools/humans/build.py or correctives.py.
//   npm run pack:humans
import { readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { unpack } from '../../src/humans/pack.js';
const DIR = new URL( '../../src/humans/assets/', import.meta.url ), ARR = { 1: Uint8Array, 2: Uint16Array, 4: Uint32Array };
/** Bits kept for each kind of float. 16 bits over a body height is 0.03 mm. */
const FIRST = 0.45, FOLD = 11; // part of the strands that comes with the athlete ( TIERS.mobile.hair in human.js is all a phone draws ); bits a side for normals
const BITS = { POSITION: 16, NORMAL: 11, TEXCOORD_0: 14, _FIELD: 12, _PANEL: 12, _AO: 9, _SCALP: 10 };
const gz = ( u ) => gzipSync( u, { level: 9 } );
function code( a, w, stride, diff ) { const n = a.length, out = new Uint8Array( n * w ), bits = w * 8; for ( let i = 0; i < n; i ++ ) { let z = a[ i ]; if ( diff ) { let d = z - ( i < stride ? 0 : a[ i - stride ] ); if ( w < 4 ) d = ( d << ( 32 - bits ) ) >> ( 32 - bits ); else d |= 0; z = ( ( d << 1 ) ^ ( d >> 31 ) ) >>> 0; } for ( let k = 0; k < w; k ++ ) out[ k * n + i ] = z >>> ( k * 8 ); } return out; }
const zig = ( v ) => ( ( v << 1 ) ^ ( v >> 31 ) ) & 65535, two = ( a ) => { const n = a.length, o = new Uint8Array( n * 2 ); a.forEach( ( v, i ) => { o[ i ] = v; o[ n + i ] = v >> 8; } ); return o; };
/** Normals folded onto a square. */
function fold( b ) {

	const f = new Float32Array( b.buffer.slice( b.byteOffset, b.byteOffset + b.length ) ), n = f.length / 3, m = 2 ** FOLD - 1, o = new Uint16Array( n * 2 ); let x = 0, y = 0;
	for ( let i = 0; i < n; i ++ ) { let [ a, c, d ] = f.subarray( i * 3, i * 3 + 3 ); const s = Math.abs( a ) + Math.abs( c ) + Math.abs( d ) || 1; a /= s; c /= s; if ( d < 0 ) { const t = a; a = ( 1 - Math.abs( c ) ) * ( a < 0 ? - 1 : 1 ); c = ( 1 - Math.abs( t ) ) * ( c < 0 ? - 1 : 1 ); } const p = Math.round( ( a + 1 ) / 2 * m ), q = Math.round( ( c + 1 ) / 2 * m ); o[ i ] = zig( p - x ); o[ n + i ] = zig( q - y ); x = p; y = q; }
	return [ [ f.length, 4, 0, 0, 0, 0, [ 'fold', FOLD ] ], two( o ) ];

}
/** Strands of K points, 12 bits a number, a third of their own width. */
const strands = ( K ) => ( b ) => {

	const a = Uint16Array.from( new Uint16Array( b.buffer.slice( b.byteOffset, b.byteOffset + b.length ) ), ( v ) => Math.min( 4095, Math.round( v / 16 ) ) ), n = a.length / 4 / K; let best;
	for ( let i = 0; i < a.length; i ++ ) if ( i % 4 === 3 && a[ i ] !== a[ Math.floor( i / 4 / K ) * K * 4 + 3 ] ) throw new Error( 'a strand with more than one seed' );
	for ( const order of [ 1, 2 ] ) { const o = []; for ( let k = 0; k < K; k ++ ) for ( let c = 0; c < 3; c ++ ) for ( let i = 0; i < n; i ++ ) { const q = ( i * K + k ) * 4 + c; o.push( zig( a[ q ] - ( k ? order === 2 && k > 1 ? 2 * a[ q - 4 ] - a[ q - 8 ] : a[ q - 4 ] : 0 ) ) ); } for ( let i = 0; i < n; i ++ ) o.push( a[ i * K * 4 + 3 ] ); const u = two( Uint16Array.from( o ) ), size = gz( u ).length; if ( ! best || size < best.size ) best = { size, u, order }; }
	return [ [ a.length, 2, 0, 0, 0, 4, [ 'strands', K, best.order ] ], best.u ];

};
/** parts: [ { off, bytes, width, strides, bits } ] in order; everything between is copied. */
function pack( file, parts, src = readFileSync( file ) ) {

	const blocks = [], streams = []; let at = 0; const raw = ( to ) => { if ( to > at ) { blocks.push( [ at, to - at, 0 ] ); streams.push( src.subarray( at, to ) ); } };
	for ( const p of parts.filter( ( p ) => p.bytes > 64 ).sort( ( a, b ) => a.off - b.off ) ) {

		raw( p.off ); at = p.off + p.bytes; if ( p.way ) { const [ block, b ] = p.way( src.subarray( p.off, at ) ); blocks.push( [ p.off, ...block ] ); streams.push( b ); continue; } const buf = src.buffer.slice( src.byteOffset + p.off, src.byteOffset + at ); let a, q, w = p.width;
		if ( p.bits ) { const f = new Float32Array( buf ), c = p.strides[ 0 ], lo = Array( c ).fill( Infinity ), hi = Array( c ).fill( - Infinity ); f.forEach( ( x, i ) => { lo[ i % c ] = Math.min( lo[ i % c ], x ); hi[ i % c ] = Math.max( hi[ i % c ], x ); } ); const m = 2 ** p.bits - 1, st = lo.map( ( l, i ) => ( hi[ i ] - l ) / m || 1 ); a = Uint16Array.from( f, ( x, i ) => Math.round( ( x - lo[ i % c ] ) / st[ i % c ] ) ); q = [ lo, st ]; w = 2; } else a = new ARR[ w ]( buf ); if ( p.drop ) a = a.map( ( x ) => Math.min( ( 65536 >> p.drop ) - 1, Math.round( x / 2 ** p.drop ) ) );
		let best; for ( const s of p.strides ) for ( const d of [ 0, 1 ] ) { const b = code( a, w, s, d ), n = gz( b ).length; if ( ! best || n < best.n ) best = { n, b, s, d }; }
		blocks.push( q ? [ p.off, a.length, 4, best.s, best.d, q ] : [ p.off, a.length, w, best.s, best.d, ...( p.drop ? [ 0, p.drop ] : [] ) ] ); streams.push( best.b );

	}
	raw( src.length ); const head = Buffer.from( JSON.stringify( { size: src.length, blocks } ) ), n = Buffer.alloc( 4 ); n.writeUInt32LE( head.length ); const all = Buffer.concat( [ n, head, ...streams ] ), out = gz( all ), to = new URL( file.href.replace( /\.(glb|bin)$/, '.pk' ) ), back = new Uint8Array( unpack( all ) );
	let worst = 0; for ( const p of parts ) if ( p.bits === 16 ) { const x = new Float32Array( src.buffer.slice( src.byteOffset + p.off, src.byteOffset + p.off + p.bytes ) ), y = new Float32Array( back.buffer.slice( p.off, p.off + p.bytes ) ); x.forEach( ( v, i ) => { worst = Math.max( worst, Math.abs( v - y[ i ] ) ); } ); } else if ( ! p.bits && ! p.drop && ! p.way ) for ( let i = p.off; i < p.off + p.bytes; i ++ ) if ( src[ i ] !== back[ i ] ) throw new Error( `${ file }: byte ${ i } differs` );
	writeFileSync( to, out ); console.log( `${ to.pathname.split( '/' ).at( - 1 ) }: ${ ( src.length / 1e6 ).toFixed( 2 ) } -> ${ ( out.length / 1e6 ).toFixed( 2 ) } MB, position error at most ${ ( worst * 1000 ).toFixed( 3 ) } mm` );

}
function glb( name ) {

	const f = new URL( `${ name }.glb`, DIR ), b = readFileSync( f ), n = b.readUInt32LE( 12 ), j = JSON.parse( b.subarray( 20, 20 + n ) ), base = 28 + n, W = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 }, C = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }, use = new Map();
	const note = ( i, kind ) => { const a = j.accessors[ i ]; if ( a.bufferView !== undefined ) use.set( a.bufferView, { a, kind } ); if ( a.sparse ) { use.set( a.sparse.indices.bufferView, { a: { componentType: a.sparse.indices.componentType, type: 'SCALAR' }, kind: 'index' } ); use.set( a.sparse.values.bufferView, { a, kind: 'delta' } ); } };
	for ( const m of j.meshes ) for ( const p of m.primitives ) { note( p.indices, 'index' ); for ( const [ k, i ] of Object.entries( p.attributes ) ) note( i, k ); for ( const t of p.targets ?? [] ) for ( const i of Object.values( t ) ) note( i, 'delta' ); }
	const parts = []; for ( const [ i, { a, kind } ] of use ) { const v = j.bufferViews[ i ], w = W[ a.componentType ], c = C[ a.type ], st = ( v.byteStride ?? w * c ) / w; if ( v.byteLength % w ) continue; const bits = a.componentType === 5126 && st === c ? BITS[ kind ] : 0; if ( a.componentType === 5126 && ! bits ) { console.log( `  ${ name }: ${ kind } kept as it is` ); continue; } parts.push( { off: base + ( v.byteOffset ?? 0 ), bytes: v.byteLength, width: w, strides: kind === 'index' ? [ 1, 3 ] : [ st ], bits } ); }
	for ( const p of parts ) if ( p.bits === BITS.NORMAL && p.strides[ 0 ] === 3 ) { p.way = fold; delete p.bits; }
	const seen = new Set( parts.map( ( p ) => p.off ) ), H = j.extras?.hair, sheet = ( i, K, part = 1 ) => { const v = j.bufferViews[ i ], off = base + ( v.byteOffset ?? 0 ), bytes = Math.floor( v.byteLength / 8 / K * part ) * 8 * K; if ( ! seen.has( off ) ) parts.push( { off, bytes, way: strands( K ) } ); return [ off, bytes, v.byteLength ]; };
	if ( H ) { if ( H.tail ) sheet( H.tail.view, 1 ); const [ off, had, all ] = sheet( H.view, H.points, FIRST ), rest = new URL( `${ name.split( '-' )[ 0 ] }-hair.pk`, DIR ), [ block, bytes ] = strands( H.points )( b.subarray( off + had, off + all ) ), head = Buffer.from( JSON.stringify( { size: all - had, blocks: [ [ 0, ...block ] ] } ) ), n = Buffer.alloc( 4 ); n.writeUInt32LE( head.length ); const z = gz( Buffer.concat( [ n, head, bytes ] ) ); writeFileSync( rest, z ); console.log( `${ name.split( '-' )[ 0 ] }-hair.pk: ${ ( z.length / 1e6 ).toFixed( 2 ) } MB` ); b.fill( 0, off + had, off + all ); parts.push( { off: off + had, bytes: all - had, width: 2, strides: [ 4 ] } ); }
	pack( f, parts, b );

}
function bin( name ) {

	const f = new URL( `${ name }.bin`, DIR ), b = readFileSync( f ), n = b.readUInt32LE( 0 ), h = JSON.parse( b.subarray( 4, 4 + n ) ), parts = [], W = { uint8: 1, int8: 1, uint16: 2, int16: 2, uint32: 4, float32: 4 };
	( function walk( o ) { if ( Array.isArray( o ) && o.length === 3 && W[ o[ 0 ] ] ) { if ( o[ 0 ] !== 'float32' ) parts.push( { off: 4 + n + o[ 1 ], bytes: o[ 2 ] * W[ o[ 0 ] ], width: W[ o[ 0 ] ], strides: [ 1, 3 ] } ); else if ( o === h.base ) parts.push( { off: 4 + n + o[ 1 ], bytes: o[ 2 ] * 4, width: 4, strides: [ 3 ], bits: 16 } ); } else if ( o && typeof o === 'object' ) Object.values( o ).forEach( walk ); } )( h ); pack( f, parts );

}
for ( const who of [ 'male', 'female' ] ) { glb( `${ who }-studio` ); for ( const k of [ 'edit', 'flesh', 'squat', 'pulldown', 'press', ...[ 'bare', 'toes', 'trainer', 'racer', 'lifter', 'court', 'cross', 'trail' ].map( ( n ) => `shoe-${ n }` ) ] ) bin( `${ who }-${ k }` ); }
