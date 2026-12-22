import { defineConfig } from 'vite';

// `npm run build:studio` emits dist-studio/: index.html, hashed JS, the two editable athletes and the films.
// Host the folder as is (see docs/STUDIO.md).
const finish = {
	name: 'finish-studio', enforce: 'post',
	generateBundle( _, bundle ) {

		const page = bundle[ 'studio.html' ]; page.fileName = 'index.html';
		for ( const [ k, a ] of Object.entries( bundle ) ) {

			if ( a.type !== 'asset' ) continue;
			// the campaign bodies are named by shared code but never loaded here
			if ( a.originalFileNames?.some( ( n ) => /assets\/(fe)?male\.glb$/.test( n ) ) ) delete bundle[ k ];
			// styles go into the page: hosts with a strict content policy refuse a linked sheet
			if ( k.endsWith( '.css' ) ) { const css = String( a.source ).replace( /url\((["']?)\.\//g, 'url($1./assets/' ); page.source = String( page.source ).replace( /<link rel="stylesheet"[^>]*>/, () => `<style>${ css }</style>` ); delete bundle[ k ]; }

		}

	},
};
export default defineConfig( {
	base: './',
	build: { target: 'es2022', outDir: 'dist-studio', assetsInlineLimit: 0, cssCodeSplit: false, chunkSizeWarningLimit: 2000, rolldownOptions: { input: 'studio.html' } },
	plugins: [ finish ],
} );
