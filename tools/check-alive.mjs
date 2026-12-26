#!/usr/bin/env node
// What makes the two athletes look alive, measured, not looked at:
//   sway    free arms go with the opposite leg into a lunge, swing back on the way up and settle; in a curl the upper arm drifts forward a little at the top and comes back; nothing jumps; a still or a fit sees none of it
//   face    a small smile that is stronger on one side, never a grin, gone when the work is hard; the face never jumps
//   cloth   no bare skin shows through the cloth of the usual outfit, from five sides at three moments
//   whole   the body without its skin can show every muscle any exercise names, lights the right ones and hides the deep ones honestly
//   node tools/check-alive.mjs [sway|face|cloth|whole] [-v]     SHARD=1/4 takes every fourth exercise of cloth
import { chromium } from 'playwright';
import { createServer } from 'vite';
const only = process.argv.slice( 2 ).filter( ( a ) => a[ 0 ] !== '-' ), [ shard, of ] = ( process.env.SHARD ?? '1/1' ).split( '/' ).map( Number ), loud = process.argv.includes( '-v' ), on = ( k ) => ! only.length || only.includes( k );
const server = await createServer( { configFile: false, root: new URL( '..', import.meta.url ).pathname, server: { port: 0, hmr: false, watch: null }, logLevel: 'error' } ); await server.listen();
const browser = await chromium.launch( { executablePath: process.env.CHROMIUM || undefined, args: [ '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } ); let ok = 0, bad = 0; const t = ( c, m ) => { if ( c ) ok ++; else bad ++; if ( ! c || loud ) console.log( c ? 'ok  ' : 'FAIL', m ); };
const range = ( r, f ) => { const v = r.map( f ); return [ Math.min( ...v ), Math.max( ...v ) ]; }, mean = ( r, f ) => r.reduce( ( s, q ) => s + f( q ), 0 ) / r.length, jump = ( r, f ) => { let m = 0; for ( let i = 3; i < r.length; i ++ ) m = Math.max( m, Math.abs( f( r[ i ] ) - 3 * f( r[ i - 1 ] ) + 3 * f( r[ i - 2 ] ) - f( r[ i - 3 ] ) ) ); return m; };
await Promise.all( [ 'male', 'female' ].map( async ( who ) => {

	const page = await browser.newPage( { viewport: { width: 300, height: 400 } } ); page.on( 'pageerror', ( e ) => t( false, `${ who } page error: ${ e.message }` ) ); await page.goto( `${ server.resolvedUrls.local[ 0 ] }atlas-review.html?who=${ who }` ); await page.waitForFunction( () => window.__ready, null, { timeout: 120000 } ); const run = ( f, ...a ) => page.evaluate( ( [ f, a ] ) => window[ f ]( ...a ), [ f, a ] );
	if ( on( 'sway' ) ) {

		{ const { row: r, still } = await run( '__play', 'reverselunge', 26 ), id = `${ who } reverse lunge: `, down = r.filter( ( q ) => q.n === 'lower' && q.p < 0.75 && q.p > 0.35 ), up = r.filter( ( q ) => q.n === 'press' && q.p > 0.5 && q.p < 0.97 ), low = r.filter( ( q ) => q.p < 0.01 ).slice( - 20 );
			t( mean( down, ( q ) => q.R - q.L ) > 15 && mean( down, ( q ) => q.R - q.L ) < 48, `${ id }stepping back, the opposite arm is ${ mean( down, ( q ) => q.R - q.L ).toFixed( 0 ) }° ahead (15 to 48)` ); t( mean( up, ( q ) => q.L - q.R ) > 4, `${ id }coming up, the arms have swung past each other by ${ mean( up, ( q ) => q.L - q.R ).toFixed( 0 ) }° (over 4)` );
			const [ lo, hi ] = range( r, ( q ) => Math.max( q.L, q.R ) ), back = Math.min( ...r.map( ( q ) => Math.min( q.L, q.R ) ) ); t( hi < 60 && back > - 45, `${ id }arms stay between ${ back.toFixed( 0 ) }° behind and ${ hi.toFixed( 0 ) }° ahead` ); const end = r.filter( ( q ) => q.n === 'rest' ).slice( - 10 ); t( end.length && Math.abs( mean( end, ( q ) => q.L - q.R ) ) < 6, `${ id }arms come to rest ${ Math.abs( mean( end, ( q ) => q.L - q.R ) ).toFixed( 1 ) }° apart` );
			const j = Math.max( jump( r, ( q ) => q.L ), jump( r, ( q ) => q.R ) ); t( j < 1.2, `${ id }an arm jumps ${ j.toFixed( 2 ) }° in one picture` ); t( Math.max( ...still ) < 0.01, `${ id }a still is ${ Math.max( ...still ).toFixed( 2 ) }° off` ); }
		for ( const k of [ 'curl', 'hammercurl' ] ) { const { row: r } = await run( '__play', k, 20 ), id = `${ who } ${ k }: `, top = r.filter( ( q ) => q.n === 'hold' ), low = r.filter( ( q ) => q.p < 0.05 ), g = [ 'L', 'R' ].map( ( s ) => mean( top, ( q ) => q[ s ] ) - mean( low, ( q ) => q[ s ] ) );
			t( g.every( ( d ) => d > 5 && d < 18 ), `${ id }upper arms ${ g.map( ( d ) => d.toFixed( 1 ) ).join( ' and ' ) }° further forward at the top (5 to 18)` ); const [ a, b ] = range( r, ( q ) => q.t ); t( b - a > 0.8 && b - a < 5, `${ id }trunk gives ${ ( b - a ).toFixed( 1 ) }° (0.8 to 5: more is swinging the weight up)` ); const j = jump( r, ( q ) => q.L ); t( j < 0.8, `${ id }arm jumps ${ j.toFixed( 2 ) }° in one picture` ); }
		{ const { row: r } = await run( '__play', 'run', 8 ), L = range( r, ( q ) => q.hL ), R = range( r, ( q ) => q.hR ), m = [ mean( r, ( q ) => q.hL ), mean( r, ( q ) => q.hR ) ]; let c = 0; for ( const q of r ) c += ( q.hL - m[ 0 ] ) * ( q.hR - m[ 1 ] ); t( c < 0, `${ who } run: the arms swing against each other` ); t( L[ 1 ] - L[ 0 ] > 0.2 && Math.abs( L[ 1 ] - L[ 0 ] - R[ 1 ] + R[ 0 ] ) < 0.02, `${ who } run: hands travel ${ ( ( L[ 1 ] - L[ 0 ] ) * 100 ).toFixed( 0 ) } and ${ ( ( R[ 1 ] - R[ 0 ] ) * 100 ).toFixed( 0 ) } cm` ); }

	}
	if ( on( 'face' ) ) { const { row: r } = await run( '__play', 'squat', 40 ), id = `${ who } face: `, hard = r.filter( ( q ) => q.e > 0.8 ), rest = r.filter( ( q ) => q.n === 'rest' ), k = who === 'male' ? [ 'sL', 'sR' ] : [ 'sR', 'sL' ], most = Math.max( ...r.map( ( q ) => Math.max( q.sL, q.sR ) ) ); t( mean( rest, ( q ) => q[ k[ 0 ] ] ) > mean( rest, ( q ) => q[ k[ 1 ] ] ) + 0.02, `${ id }one corner leads, ${ mean( rest, ( q ) => q[ k[ 0 ] ] ).toFixed( 2 ) } to ${ mean( rest, ( q ) => q[ k[ 1 ] ] ).toFixed( 2 ) }` ); t( most > 0.18 && most < 0.42, `${ id }the smile reaches ${ most.toFixed( 2 ) } (0.18 to 0.42: a small one, not a grin)` ); t( hard.length && mean( hard, ( q ) => q.sL + q.sR ) < 0.5 * mean( rest, ( q ) => q.sL + q.sR ), `${ id }hard work takes it to ${ hard.length ? mean( hard, ( q ) => q.sL + q.sR ).toFixed( 2 ) : '?' }, rest ${ mean( rest, ( q ) => q.sL + q.sR ).toFixed( 2 ) }` ); let j = 0; for ( let i = 1; i < r.length; i ++ ) j = Math.max( j, Math.abs( r[ i ].sL - r[ i - 1 ].sL ), Math.abs( r[ i ].sR - r[ i - 1 ].sR ) ); t( j < 0.03, `${ id }a corner moves ${ j.toFixed( 3 ) } in one picture (0.03)` ); }
	if ( on( 'whole' ) ) {

		const gone = await run( '__parts' ); t( ! gone.length, `${ who } whole body: nowhere to show ${ gone.join( ', ' ) }` );
		for ( const k of [ 'curl', 'squat', 'pulldown', 'singlelegrdl', 'hamstretch' ].filter( Boolean ) ) { if ( ! await page.evaluate( ( k ) => window.__keys.includes( k ), k ) ) continue; const w = await run( '__whole', k ), lit = Math.max( ...w.work, ...w.draw ), want = Math.max( ...Object.values( w.now ).flat().map( Number ).filter( Number.isFinite ) ); t( w.seen && w.scan > 2, `${ who } ${ k }: the muscles are drawn` ); t( Math.abs( lit - Math.min( 1, want ) ) < 0.15, `${ who } ${ k }: brightest part ${ lit.toFixed( 2 ) }, the exercise says ${ want.toFixed( 2 ) }` ); }

	}
	if ( on( 'cloth' ) && shard === 1 ) for ( const p of [ 0, 1 ] ) for ( const [ at, deg, n ] of await run( '__smooth', 'curl', p ) ) t( n > 5 && deg < ( who === 'female' && at !== 'middle' ? 8 : 4 ), `${ who } cloth at the ${ at }: bends ${ deg.toFixed( 1 ) }° between two facets (under 8 on a curved chest, 4 on a flat one: no detail of the skin prints through)` );
	if ( on( 'cloth' ) ) { for ( const k of [ 'curl', 'squat', 'pulldown', 'reverselunge', 'run', 'birddog', 'press', 'ohsquat' ].filter( ( _, i ) => i % of === shard - 1 ) ) { const w = await run( '__peep', k ); t( w.cloth > 10000, `${ who } ${ k }: ${ w.cloth } pixels of cloth looked at` ); t( ! w.out.length, `${ who } ${ k }: skin shows through the cloth ${ JSON.stringify( w.out.slice( 0, 4 ) ) }` ); } }
	await page.close();

} ) );
await browser.close(); await server.close(); console.log( `${ ok } of ${ ok + bad } pass` ); process.exit( bad ? 1 : 0 );
