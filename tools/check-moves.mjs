#!/usr/bin/env node
// Every exercise, both athletes: joints inside published limits, hands and feet where they belong, no bone through steel, no jumps, fingers
// closed side by side, skin touching what it rests on or holds and not sinking into it, each closed hand closed on the bar that is really there ( within 1.2 mm of its radius ) with all four fingers on it, none over the end of the sleeve, and the cited technique standards (src/atlas/standards.js) met, no joint turning faster than a person's can, and in quick exercises the drawn skin within 8 mm of the skin the pose should have; no hand, bar or dumbbell inside the athlete's own body, or one hand in the other, by more than flesh gives ( src/atlas/rules.js ). Also: moving a slider on standing equipment changes nothing else.
//   node tools/check-moves.mjs [keys,comma,separated] [-v]     SHARD=1/4 checks every fourth exercise
import { chromium } from 'playwright';
import { createServer } from 'vite';
const CLASPED = new Set( [ 'pallof', 'chop' ] ); // the right hand closes over the left one, not over the handle
const only = process.argv.slice( 2 ).find( ( a ) => a[ 0 ] !== '-' )?.split( ',' ), loud = process.argv.includes( '-v' ), PARTS = Number( process.env.PARTS ?? 2 ), [ shard, of ] = ( process.env.SHARD ?? '1/1' ).split( '/' ).map( Number );
const server = await createServer( { configFile: false, root: new URL( '..', import.meta.url ).pathname, server: { port: 0, hmr: false, watch: null }, logLevel: 'error' } ); await server.listen(); const url = server.resolvedUrls.local[ 0 ];
const browser = await chromium.launch( { executablePath: process.env.CHROMIUM || undefined, args: [ '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } ); let ok = 0, bad = 0, std = 0, ends = 0, bars = 0;
await Promise.all( [ 'male', 'female' ].flatMap( ( who ) => Array.from( { length: PARTS }, async ( _, part ) => {

	const page = await browser.newPage( { viewport: { width: 120, height: 120 } } ); await page.goto( `${ url }atlas-review.html?who=${ who }` ); await page.waitForFunction( () => window.__ready, null, { timeout: 120000 } );
	for ( const k of ( only ?? await page.evaluate( () => window.__keys ) ).filter( ( _, i ) => i % of === shard - 1 ).filter( ( _, i ) => i % PARTS === part ) ) try {

		const r = await page.evaluate( ( k ) => window.__check( k ), k ), g = r.grip, out = [ ...r.bad.slice( 0, 6 ), ...r.hit.slice( 0, 5 ), ...r.touch.slice( 0, 6 ) ]; if ( g && ( Math.max( ...g.gaps ) > 0.6 || Math.min( ...g.gaps ) < - 2.5 || g.thumbGap > 1.5 || Math.max( ...g.touch ) > 1 ) ) out.push( `grip ${ JSON.stringify( g ) }` );
		for ( const [ m, v ] of Object.entries( r.pull ) ) if ( Math.min( ...v ) < 6 ) out.push( `${ m } shown as stretched but lengthens only ${ v.map( ( x ) => x.toFixed( 0 ) ).join( ' and ' ) }°` );
		for ( const s of r.std ) { std ++; if ( ! s.ok ) out.push( `${ s.label }: ${ s.value }, want ${ s.target }` ); }
		const d = await page.evaluate( ( k ) => window.__reuse( k ), k ); if ( d > 0.002 ) out.push( `slider on standing equipment is off by ${ ( d * 1000 ).toFixed( 1 ) } mm` );
		const v = await page.evaluate( ( k ) => window.__fast( k ), k ); out.push( ...v.out );
		if ( r.quick ) { const w = ( await page.evaluate( ( k ) => window.__skin( k, { n: 11 } ), k ) ).per.body; if ( ! ( w?.[ 0 ] <= 8 ) ) out.push( `skin drawn ${ w[ 0 ] } mm from where it should be at ${ w[ 1 ] }` ); }
		for ( const t of await page.evaluate( ( k ) => window.__air( k ), k ) ) out.push( t );
		for ( const t of await page.evaluate( ( k ) => window.__body( k ), k ) ) out.push( t );
		for ( const [ q, both ] of ( await page.evaluate( ( k ) => window.__bars( k ), k ) ).entries() ) for ( const [ i, h ] of both.entries() ) { const n = h?.seen ?? []; if ( n.length < 30 ) continue; /* held from the end, by a rope or a plate edge: nothing round to measure */ const off = ( n[ n.length >> 1 ] - h.want ) * 1000; bars ++; if ( Math.abs( off ) > 1.2 ) out.push( `${ 'left right'.split( ' ' )[ i ] } hand closed on a ${ ( h.want * 1000 ).toFixed( 1 ) } mm bar that is ${ ( h.want * 1000 + off ).toFixed( 1 ) } mm thick, at ${ q / 2 }` ); const side = Math.max( h.want - n[ Math.floor( 0.1 * ( n.length - 1 ) ) ], n[ Math.floor( 0.9 * ( n.length - 1 ) ) ] - h.want ) * 1000; if ( side > 2.5 ) out.push( `${ 'left right'.split( ' ' )[ i ] } hand sits ${ side.toFixed( 1 ) } mm off the middle of its bar, at ${ q / 2 }` ); }
		for ( const [ q, both ] of ( await page.evaluate( ( k ) => window.__along( k ), k ) ).entries() ) for ( const [ i, h ] of both.entries() ) for ( const [ n, v ] of ( h.r ?? [] ).entries() ) if ( v !== null && v < h.want - 3.5 && ! ( CLASPED.has( k ) && i ) ) out.push( `${ 'left right'.split( ' ' )[ i ] } ${ 'index middle ring little'.split( ' ' )[ n ] } finger is off the end of its grip: ${ v.toFixed( 1 ) } mm of bar there, not ${ h.want.toFixed( 1 ) }, at ${ q }` );
		const x = await page.evaluate( ( k ) => window.__ends( k ), k ); ends += x.n; out.push( ...x.out );
		if ( out.length ) { bad ++; console.log( `FAIL ${ who } ${ k }: ${ out.join( '; ' ) }` ); } else ok ++; if ( loud ) console.log( `     ${ who } ${ k }: ${ r.std.map( ( s ) => `${ s.label } ${ s.value }` ).join( ', ' ) }` );

	} catch ( e ) { bad ++; console.log( `FAIL ${ who } ${ k }: ${ e.message.slice( 0, 300 ) }` ); }

} ) ) );
await browser.close(); await server.close(); console.log( `${ ok } of ${ ok + bad } exercise and athlete pairs pass, ${ std } cited standards measured, ${ ends } slider, load and thumb extremes solved, ${ bars } bars under closed hands measured` ); process.exit( bad ? 1 : 0 );
