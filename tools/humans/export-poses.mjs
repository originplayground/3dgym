#!/usr/bin/env node
// Solves every exercise at six rep positions in the real runtime and writes joint transforms for correctives.py.
//   node tools/humans/export-poses.mjs <work dir> [base url] [chromium path]
import { writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
const [ out, url = 'http://localhost:5173/', exe ] = process.argv.slice( 2 );
const b = await chromium.launch( { executablePath: exe, args: [ '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist' ] } );
for ( const who of [ 'male', 'female' ] ) for ( const ex of [ 'campaign', 'press', 'pulldown', 'squat' ] ) {

	const p = await b.newPage( { viewport: { width: 64, height: 64 } } );
	p.on( 'pageerror', ( e ) => { console.error( who, ex, e.message ); process.exit( 1 ); } );
	await p.goto( `${ url }humans-review.html?who=${ who }&p=0&tier=low&ex=${ ex }` ); await p.waitForFunction( 'window.__ready', null, { timeout: 60000 } );
	const s = await p.evaluate( () => [ 0, 0.2, 0.4, 0.6, 0.8, 1 ].map( ( u ) => { window.__sp.solve( { p: u, effort: 0.7 } ); const P = window.__h.pose; return { u, q: P.q.map( ( q ) => q.toArray() ), p: P.p.map( ( v ) => v.toArray() ) }; } ) );
	const pad = await p.evaluate( () => { const s = window.__sp; return s.seatAt && { x: s.cx, seat: s.seatAt.y, back: s.back.p.toArray(), lean: s.back.lean }; } );
	writeFileSync( `${ out }/${ who }.${ ex === 'campaign' ? '' : ex + '.' }pose.json`, JSON.stringify( { exercise: ex === 'campaign' ? 'press' : ex, pad, samples: s } ) ); console.log( who, ex, 'poses' ); await p.close();

}
await b.close();
