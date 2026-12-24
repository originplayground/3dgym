#!/usr/bin/env node
// Little pictures for the ready-made buttons, drawn by the studio itself.   node tools/studio/thumbs.mjs http://localhost:5173/ [chromium] [male|female|sets]
import { chromium } from 'playwright'; import { writeFileSync } from 'node:fs';
const [ url, exe, only ] = process.argv.slice( 2 ), out = new URL( '../../src/studio/thumbs/', import.meta.url ).pathname;
const b = await chromium.launch( { executablePath: exe || undefined, args: [ '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist' ] } );
if ( ! only || only === 'sets' ) { // the backgrounds, with somebody standing in them for scale

	const p = await b.newPage( { viewport: { width: 900, height: 600 } } ); await p.goto( `${ url }studio.html` ); await p.waitForFunction( 'window.__studio', null, { timeout: 90000 } );
	const all = await p.evaluate( async () => { const v = window.__studio.viewer, { SETS } = await import( '/src/humans/sets.js' ), out = [], c = document.createElement( 'canvas' ); c.width = 312; c.height = 276; const view = ( a ) => { const at = a.human.pose.at( 'head' ).clone(); return { stand: true, kit: true, word: 'SQUAT', at: at.set( 0, 1.12, 0 ), dist: 5.2, az: 0.35, el: 0.03 }; }; for ( const [ k, s ] of Object.entries( SETS ) ) { await v.apply( { who: 'male', exercise: 'squat', name: 'Kai', shape: {}, set: s.set } ); await v.a.shaped; v.draw( c, view ); out.push( [ `set-${ k }`, c.toDataURL( 'image/webp', 0.84 ) ] ); } return out; } );
	for ( const [ n, d ] of all ) writeFileSync( `${ out }${ n }.webp`, Buffer.from( d.split( ',' )[ 1 ], 'base64' ) ); console.log( 'sets', all.length ); await p.close();

}
for ( const who of only === 'sets' ? [] : only ? [ only ] : [ 'male', 'female' ] ) {

	const p = await b.newPage( { viewport: { width: 900, height: 600 } } ); await p.goto( `${ url }studio.html` ); await p.waitForFunction( 'window.__studio', null, { timeout: 90000 } );
	const all = await p.evaluate( async ( who ) => {

		const v = window.__studio.viewer, L = await import( '/src/studio/presets.js' ), H = await import( '/src/humans/hairstyles.js' ), A = await import( '/src/humans/athlete.js' ), out = [], w = 252, h = 276, c = document.createElement( 'canvas' ); c.width = w; c.height = h;
		const head = ( up, dist, az, el ) => ( a ) => { const at = a.human.pose.at( 'head' ).clone(); at.y += up; at.z += 0.02; return { stand: true, at, dist, az, el }; }, build = ( a ) => { const at = a.human.pose.at( 'head' ).clone(); return { stand: true, at: at.set( 0, a.H * 0.60, 0 ), dist: 3.4, az: 0.45, el: 0.03 }; }; const VIEWS = { 't-hair': head( 0.035, 1.15, 0.6, 0.10 ), 't-back': head( 0.02, 1.35, 2.35, 0.10 ), 't-face': head( 0.035, 0.95, 0, 0.02 ), 't-build': build };
		await v.use( who ); const ctx = { who, sliders: v.a.editor.sliders, look: A.LOOK[ who ], tempo: {} };
		for ( const [ kind, list, view ] of [ [ 'style', H.STYLES[ who ], 't-hair' ], [ 'build', L.BUILDS, 't-build' ], [ 'face', L.FACES, 't-face' ], [ 'look', L.LOOKS_ALL[ who ], 't-build' ], [ 'kit', L.KITS, 't-build' ] ] ) for ( const k of Object.keys( list ) ) {

			const x = L.changeOf( kind, k, ctx ); await v.apply( { who, exercise: 'squat', shape: x.shape, look: { ...ctx.look, ...x.look } } ); await v.a.human.skinned; v.draw( c, kind === 'style' && list[ k ].tail ? VIEWS[ 't-back' ] : VIEWS[ view ], { neutral: kind === 'build' } ); out.push( [ `${ who }-${ kind }-${ k }`, c.toDataURL( 'image/webp', 0.82 ) ] );

		}
		return out;

	}, who );
	for ( const [ n, d ] of all ) writeFileSync( `${ out }${ n }.webp`, Buffer.from( d.split( ',' )[ 1 ], 'base64' ) ); console.log( who, all.length ); await p.close();

}
await b.close();
