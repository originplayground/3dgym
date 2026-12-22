#!/usr/bin/env node
// Solves the shoulder press at six rep positions in the real runtime and writes joint transforms for correctives.py.
//   node tools/humans/export-poses.mjs <work dir> [base url] [chromium path]
import { writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
const [ out, url = 'http://localhost:5173/', exe ] = process.argv.slice( 2 );
const b = await chromium.launch( { executablePath: exe, args: [ '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist' ] } );
await Promise.all( [ 'male', 'female' ].map( async ( who ) => {

	const p = await b.newPage( { viewport: { width: 64, height: 64 } } );
	p.on( 'pageerror', ( e ) => { console.error( who, e.message ); process.exit( 1 ); } );
	await p.goto( `${ url }humans-review.html?who=${ who }&p=0&tier=low` ); await p.waitForFunction( 'window.__ready', null, { timeout: 60000 } );
	const s = await p.evaluate( () => [ 0, 0.2, 0.4, 0.6, 0.8, 1 ].map( ( u ) => { window.__sp.solve( { p: u, effort: 0.7 } ); const P = window.__h.pose; return { u, q: P.q.map( ( q ) => q.toArray() ), p: P.p.map( ( v ) => v.toArray() ) }; } ) );
	writeFileSync( `${ out }/${ who }.pose.json`, JSON.stringify( { pad: await p.evaluate( () => { const s = window.__sp; return { x: s.cx, seat: s.seatAt.y, back: s.back.p.toArray(), lean: s.back.lean }; } ), samples: s } ) ); console.log( who, 'poses' ); await p.close();

} ) );
await b.close();
