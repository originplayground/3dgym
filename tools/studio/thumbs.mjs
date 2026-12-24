#!/usr/bin/env node
// Little pictures for the ready-made buttons, drawn by the studio itself.   node tools/studio/thumbs.mjs http://localhost:5173/ [chromium] [male|female]
import { chromium } from 'playwright'; import { writeFileSync } from 'node:fs';
const [ url, exe, only ] = process.argv.slice( 2 ), out = new URL( '../../src/studio/thumbs/', import.meta.url ).pathname;
const b = await chromium.launch( { executablePath: exe || undefined, args: [ '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist' ] } );
for ( const who of only ? [ only ] : [ 'male', 'female' ] ) {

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
