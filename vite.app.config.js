import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';

// `npm run build:app` emits dist-app/, the site Vercel hosts: index.html, hashed JS, the two athletes, the machines and the films.
const css = () => readFileSync( new URL( 'src/atlas/atlas.css', import.meta.url ), 'utf8' ).replaceAll( '../humans/', '/src/humans/' );
const inline = { // styles go into the page: one request fewer, and hosts with a strict content policy refuse a linked sheet
	name: 'inline-style', apply: 'build',
	transformIndexHtml: { order: 'pre', handler: ( html ) => html.replace( /<link rel="stylesheet"[^>]*>/, () => `<style>${ css() }</style>` ) },
};
const finish = {
	name: 'finish-app', enforce: 'post',
	generateBundle( _, bundle ) {

		bundle[ 'app.html' ].fileName = 'index.html';
		// the page's code is asked for with the page itself, not once the small starter has run
		const m = Object.values( bundle ).find( ( c ) => c.type === 'chunk' && c.facadeModuleId?.endsWith( 'src/atlas/main.js' ) ), h = bundle[ 'app.html' ]; if ( m ) h.source = String( h.source ).replace( '</head>', `<link rel="modulepreload" crossorigin href="./${ m.fileName }">\n</head>` );
		// the campaign bodies are named by shared code but never loaded here
		for ( const [ k, a ] of Object.entries( bundle ) ) if ( a.type === 'asset' && a.originalFileNames?.some( ( n ) => /assets\/(fe)?male\.glb$/.test( n ) ) ) delete bundle[ k ];

	},
};
export default defineConfig( {
	base: './',
	build: { target: 'es2022', outDir: 'dist-app', assetsInlineLimit: 0, chunkSizeWarningLimit: 2000, modulePreload: { polyfill: false }, rolldownOptions: { input: 'app.html' } },
	plugins: [ inline, finish ],
} );
