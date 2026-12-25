#!/usr/bin/env node
// The soft, living hand (src/atlas/flesh.js, src/humans/handlife.js), measured on every exercise where a hand presses on something, on both athletes:
//   - the drawn skin of the hand is not inside the floor, the bench or the bar, however far the bare pose was; flesh bulges beside the contact, but never further than its limit; no skin is torn;
//   - fingers that tighten, ease and trail stay inside their limits for a minute of play and never jump; a still, a check or a fit sees none of it.
// It says nothing about where the hand is: check-moves does that.
//   node tools/check-hands.mjs [keys,comma,separated] [-v]     SHARD=1/4 checks every fourth exercise
import { chromium } from 'playwright';
import { createServer } from 'vite';
const only = process.argv.slice( 2 ).find( ( a ) => a[ 0 ] !== '-' )?.split( ',' ), loud = process.argv.includes( '-v' ), [ shard, of ] = ( process.env.SHARD ?? '1/1' ).split( '/' ).map( Number );
const TEAR = 9; // mm two neighbouring points of skin may be pulled apart: more, and skin has come out on the wrong side of a bar
const LEFT = { flat: 0.5, bar: 1.5 }; // mm the drawn skin may still be inside. Working values: a bar is held, and the web of the thumb folds round it.
const server = await createServer( { configFile: false, root: new URL( '..', import.meta.url ).pathname, server: { port: 0, hmr: false, watch: null }, logLevel: 'error' } ); await server.listen();
const browser = await chromium.launch( { executablePath: process.env.CHROMIUM || undefined, args: [ '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } ); let ok = 0, bad = 0, hands = 0; const worst = { flat: [ 0 ], bar: [ 0 ], far: [ 0 ], tear: [ 0 ] };
await Promise.all( [ 'male', 'female' ].map( async ( who ) => {

	const page = await browser.newPage( { viewport: { width: 60, height: 60 } } ); await page.goto( `${ server.resolvedUrls.local[ 0 ] }atlas-review.html?who=${ who }` ); await page.waitForFunction( () => window.__ready, null, { timeout: 120000 } );
	for ( const k of [ 'curl', 'birddog', 'run' ].filter( ( _, i ) => i % of === shard - 1 || of === 1 ) ) { const l = await page.evaluate( ( k ) => window.__life( k ), k ), out = []; for ( const m of [ 'hold', 'free' ] ) if ( ! ( l.top[ m ] > 0.2 && l.top[ m ] <= l.limit[ m ] ) ) out.push( `${ m } fingers move ${ l.top[ m ].toFixed( 1 ) }°, limit ${ l.limit[ m ] }` ); if ( l.jump > 0.4 ) out.push( `a finger jumps ${ l.jump.toFixed( 2 ) }° in one frame` ); if ( l.left > 0.01 ) out.push( `a still is ${ l.left.toFixed( 2 ) }° off after playing` ); if ( out.length ) { bad ++; console.log( `FAIL ${ who } ${ k }: ${ out.join( '; ' ) }` ); } else ok ++; if ( loud ) console.log( `     ${ who } ${ k }: ${ JSON.stringify( l ) }` ); }
	for ( const k of ( only ?? await page.evaluate( () => window.__keys ) ).filter( ( _, i ) => i % of === shard - 1 ) ) try {

		const { out: F, most } = await page.evaluate( ( k ) => window.__felt( k ), k ), out = []; let n = 0;
		F.forEach( ( both, q ) => both.forEach( ( f, i ) => { if ( ! f ) return; n ++; const t = f.flat ? 'flat' : 'bar', at = `${ i ? 'right' : 'left' } hand at ${ q / 2 }`; if ( f.left > worst[ t ][ 0 ] ) worst[ t ] = [ f.left, who, k, at ]; if ( f.tear > worst.tear[ 0 ] ) worst.tear = [ f.tear, who, k, at ]; if ( f.tear > TEAR ) out.push( `${ at }: skin torn ${ f.tear.toFixed( 1 ) } mm apart` ); if ( f.far > worst.far[ 0 ] ) worst.far = [ f.far, who, k, at ]; if ( f.left > LEFT[ t ] ) out.push( `${ at }: skin still ${ f.left.toFixed( 1 ) } mm inside ( the bare pose was ${ f.deep.toFixed( 1 ) } )` ); if ( f.far > most + 0.01 ) out.push( `${ at }: flesh bulges ${ f.far.toFixed( 1 ) } mm` ); } ) );
		hands += n; if ( out.length ) { bad ++; console.log( `FAIL ${ who } ${ k }: ${ out.join( '; ' ) }` ); } else ok ++; if ( loud && n ) console.log( `     ${ who } ${ k }: ${ F.map( ( b ) => b.map( ( f ) => f ? `${ f.deep.toFixed( 1 ) }>${ f.left.toFixed( 1 ) }+${ f.far.toFixed( 1 ) }~${ f.tear.toFixed( 1 ) }` : '-' ).join( ' ' ) ).join( ' | ' ) }` );

	} catch ( e ) { bad ++; console.log( `FAIL ${ who } ${ k }: ${ e.message.slice( 0, 300 ) }` ); }

} ) );
await browser.close(); await server.close(); console.log( `${ ok } of ${ ok + bad } pass, ${ hands } hands pressed on something; deepest skin left ${ JSON.stringify( worst ) }` ); process.exit( bad ? 1 : 0 );
