#!/usr/bin/env node
// Our athletes next to real people recorded in motion laboratories ( tools/lab.json ). Angles are taken between joint centres on both sides, so no angle convention gets in between.
//   node tools/check-lab.mjs        CHROMIUM=/path/to/chromium if Playwright has none of its own
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { readFileSync } from 'node:fs';
const LAB = JSON.parse( readFileSync( new URL( 'lab.json', import.meta.url ) ) );
const server = await createServer( { configFile: false, root: new URL( '..', import.meta.url ).pathname, server: { port: 0, hmr: false, watch: null }, logLevel: 'error' } ); await server.listen();
const browser = await chromium.launch( { executablePath: process.env.CHROMIUM || undefined, args: [ '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] } ); let bad = 0, n = 0, known = 0;
const say = ( ok, line, why ) => { n ++; if ( ! ok && why ) known ++; else if ( ! ok ) bad ++; console.log( `${ ok ? 'ok   ' : why ? 'known' : 'FAIL ' } ${ line }${ ! ok && why ? `: ${ why }` : '' }` ); };
await Promise.all( [ 'male', 'female' ].map( async ( who ) => {

	const page = await browser.newPage( { viewport: { width: 80, height: 80 } } ); await page.goto( `${ server.resolvedUrls.local[ 0 ] }atlas-review.html?who=${ who }` ); await page.waitForFunction( () => window.__ready, null, { timeout: 120000 } );
	for ( const [ k, L ] of Object.entries( LAB.moves ) ) {

		const got = await page.evaluate( async ( k ) => {

			const e = await window.__use( k ), P = window.__h.pose, N = 60, deg = 180 / Math.PI, row = [], at = ( b, s ) => P.at( `${ b }.${ s }` ).clone(), mid = ( b ) => at( b, 'L' ).add( at( b, 'R' ) ).multiplyScalar( 0.5 ), up = P.at( 'head' ).clone().set( 0, 1, 0 );
			for ( let i = 0; i <= N; i ++ ) {

				e.solve( { p: i / N, effort: 0.4 } ); const hip = mid( 'upperleg01' ), tr = mid( 'upperarm01' ).sub( hip ), lat = at( 'upperleg01', 'L' ).sub( at( 'upperleg01', 'R' ) ).setY( 0 ).normalize(), fw = lat.clone().cross( up ), o = { trunk: Math.atan2( tr.dot( fw ), tr.y ) * deg };
				for ( const s of 'LR' ) { const th = at( 'lowerleg01', s ).sub( at( 'upperleg01', s ) ), sh = at( 'foot', s ).sub( at( 'lowerleg01', s ) ), ar = at( 'lowerarm01', s ).sub( at( 'upperarm01', s ) ); o[ s ] = { knee: th.angleTo( sh ) * deg, thigh: 180 - th.angleTo( up ) * deg, shin: 180 - sh.angleTo( up ) * deg, th, ar }; }
				row.push( o );

			}
			const both = ( o, m ) => ( o.L[ m ] + o.R[ m ] ) / 2, deep = row.reduce( ( a, b ) => both( b, 'knee' ) > both( a, 'knee' ) ? b : a ), sweep = ( s, m ) => Math.max( ...row.flatMap( ( a ) => row.map( ( b ) => a[ s ][ m ].angleTo( b[ s ][ m ] ) ) ) ) * deg, all = ( f ) => row.map( f );
			const out = { knee: both( deep, 'knee' ), thigh: both( deep, 'thigh' ), shin: both( deep, 'shin' ), trunk: deep.trunk, trunkMost: Math.max( ...all( ( o ) => o.trunk ) ), kneeMost: Math.max( ...all( ( o ) => Math.max( o.L.knee, o.R.knee ) ) ) };
			for ( const [ s, w ] of [ [ 'L', 'left' ], [ 'R', 'right' ] ] ) Object.assign( out, { [ `${ w }.kneeLeast` ]: Math.min( ...all( ( o ) => o[ s ].knee ) ), [ `${ w }.kneeMost` ]: Math.max( ...all( ( o ) => o[ s ].knee ) ), [ `${ w }.thighSweep` ]: sweep( s, 'th' ), [ `${ w }.armSweep` ]: sweep( s, 'ar' ) } );
			return out;

		}, k );
		for ( const [ m, [ low, mid, high ] ] of Object.entries( L.is ) ) say( got[ m ] > low - 1 && got[ m ] < high + 1, `${ who } ${ k } ${ m } ${ got[ m ].toFixed( 0 ) }°, ${ L.people } people ${ mid }° ( ${ low } to ${ high } )`, L.known?.[ m ] );

	}
	for ( const [ k, L ] of Object.entries( LAB.curves ) ) {

		const off = await page.evaluate( async ( k ) => {

			const e = await window.__use( k ), G = e.S.G, o = { knee: 0, ankle: 0 }; for ( let i = 0; i < 50; i ++ ) { e.solve( { p: i / 50, effort: 0.4 } ); const a = e.angles().L; for ( const m in o ) o[ m ] = Math.max( o[ m ], Math.abs( a[ m ] - G[ m ][ i * G[ m ].length / 50 | 0 ] ) ); } return o;

		}, k );
		for ( const m in L ) say( off[ m ] <= L[ m ], `${ who } ${ k } ${ m } at most ${ off[ m ].toFixed( 0 ) }° from the laboratory curve at any moment ( limit ${ L[ m ] } )` );

	}

} ) );
await browser.close(); await server.close(); console.log( `${ n - bad - known } of ${ n } measures are within what real people did, ${ known } differ for a stated reason, ${ bad } fail` ); process.exit( bad ? 1 : 0 );
