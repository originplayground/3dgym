// Records the contact readings that set each exercise up in its default form (src/atlas/fits/*.js), so that the page need not measure them again.
//   npm run fits            measure and write
//   npm run check:fits      set every exercise up both ways and compare the bodies, joint by joint
// Run after any change to the body, an exercise or its equipment. Needs CHROMIUM like the other checks.
import { writeFileSync, mkdirSync } from 'node:fs';
import { createServer } from 'vite';
import { chromium } from 'playwright';

const check = process.argv.includes( '--check' ), server = await createServer( { server: { port: 0, hmr: false }, logLevel: 'error' } ); await server.listen(); const port = server.httpServer.address().port;
const b = await chromium.launch( { executablePath: process.env.CHROMIUM || undefined, args: [ '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } ); let bad = 0, n = 0;
await Promise.all( [ 'male', 'female' ].map( async ( who ) => {

	const g = await b.newPage( { viewport: { width: 120, height: 120 } } ); await g.goto( `http://localhost:${ port }/atlas-review.html?who=${ who }` ); await g.waitForFunction( 'window.__ready', null, { timeout: 120000 } ); const keys = await g.evaluate( () => window.__keys ?? import( '/src/atlas/catalogue.js' ).then( ( m ) => Object.keys( m.MOVES ) ) ), out = {};
	for ( const key of keys ) { const r = await g.evaluate( ( [ key, check ] ) => window.__fit( key, check ), [ key, check ] ); n ++; if ( check ) { if ( ! ( r.off < 0.0005 ) || r.again ) { bad ++; console.log( `FAIL ${ who } ${ key }: ${ r.again ? 'readings do not match, measured afresh' : `off by ${ ( r.off * 1000 ).toFixed( 2 ) } mm` }` ); } } else if ( r.length ) out[ key ] = r; }
	if ( ! check ) { mkdirSync( 'src/atlas/fits', { recursive: true } ); writeFileSync( `src/atlas/fits/${ who }.js`, `// written by tools/fits.mjs\nexport default ${ JSON.stringify( out ) };\n` ); }

} ) ); await b.close(); await server.close();
console.log( check ? `${ n - bad } of ${ n } exercise and athlete pairs stand the same with recorded readings` : `${ n } recorded` ); process.exit( bad ? 1 : 0 );
