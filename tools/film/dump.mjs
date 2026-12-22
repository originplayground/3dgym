#!/usr/bin/env node
// Solves an exercise in the real runtime and writes everything the path tracer needs: the machine as GLB, and per frame the
// joint transforms, face, ponytail and moving machine parts. The film can never drift from what the app shows.
//   node tools/film/dump.mjs <out dir> <base url> '{"recipe":{"who":"male","exercise":"squat"},"fps":30}'  (or "p":0.3 for one still) [chromium]
import { writeFileSync, mkdirSync } from 'node:fs';
import { chromium } from 'playwright';
const [ out, url, arg, exe ] = process.argv.slice( 2 ); mkdirSync( out, { recursive: true } );
const b = await chromium.launch( { executablePath: exe, args: [ '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist' ] } );
const p = await b.newPage( { viewport: { width: 64, height: 64 } } );
p.on( 'pageerror', ( e ) => { console.error( e.message ); process.exit( 1 ); } ); p.on( 'console', ( m ) => m.type() === 'error' && console.error( m.text() ) );
await p.goto( `${ url }film-dump.html` ); await p.waitForFunction( 'window.dump', null, { timeout: 60000 } );
const r = await p.evaluate( async ( a ) => {

	const d = await window.dump( a ), s = ( u ) => { let t = ''; for ( let i = 0; i < u.length; i += 32768 ) t += String.fromCharCode( ...u.subarray( i, i + 32768 ) ); return btoa( t ); };
	return { ...d, machine: s( new Uint8Array( d.machine ) ) };

}, JSON.parse( arg ) );
writeFileSync( `${ out }/machine.glb`, Buffer.from( r.machine, 'base64' ) ); delete r.machine;
writeFileSync( `${ out }/take.json`, JSON.stringify( r ) ); console.log( out, r.frames.length, 'frames', r.moving.length, 'moving parts' );
await b.close();
