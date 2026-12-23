#!/usr/bin/env node
// Serves dist-app/ with the headers from vercel.json, so a local check sees what visitors get.   node tools/serve-app.mjs [port]
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
const root = new URL( '../dist-app/', import.meta.url ).pathname, { headers } = JSON.parse( await readFile( new URL( '../vercel.json', import.meta.url ) ) ), TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary', '.bin': 'application/octet-stream', '.woff2': 'font/woff2', '.mp4': 'video/mp4', '.jpg': 'image/jpeg', '.png': 'image/png' };
export const serve = ( port = 0 ) => new Promise( ( done ) => { const s = createServer( async ( q, r ) => {

	const url = new URL( q.url, 'http://x' ).pathname, file = join( root, normalize( url === '/' ? '/index.html' : decodeURIComponent( url ) ) ); for ( const h of headers ) if ( new RegExp( `^${ h.source }$` ).test( url ) ) for ( const { key, value } of h.headers ) r.setHeader( key, value );
	try { if ( ! file.startsWith( root ) ) throw 0; const b = await readFile( file ), m = /bytes=(\d+)-(\d*)/.exec( q.headers.range ?? '' ); r.setHeader( 'Content-Type', TYPE[ extname( file ) ] ?? 'application/octet-stream' ); r.setHeader( 'Accept-Ranges', 'bytes' ); if ( m ) { const e = m[ 2 ] ? Number( m[ 2 ] ) : b.length - 1; r.writeHead( 206, { 'Content-Range': `bytes ${ m[ 1 ] }-${ e }/${ b.length }` } ); r.end( b.subarray( Number( m[ 1 ] ), e + 1 ) ); } else { r.setHeader( 'Content-Length', b.length ); r.end( b ); } } catch { r.writeHead( 404 ); r.end( 'Not found' ); }

} ).listen( port, () => done( { url: `http://localhost:${ s.address().port }/`, close: () => s.close() } ) ); } );
if ( process.argv[ 1 ] === new URL( import.meta.url ).pathname ) console.log( ( await serve( Number( process.argv[ 2 ] ?? 4173 ) ) ).url );
