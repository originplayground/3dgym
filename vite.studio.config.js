import { defineConfig } from 'vite';

// `npm run build:studio` emits dist-studio/: index.html, hashed JS, the two editable athletes and the films.
// The campaign bodies are named by shared code but never loaded here, so they are left out.
// Host the folder as is (see docs/STUDIO.md).
export default defineConfig( {
	base: './',
	build: { target: 'es2022', outDir: 'dist-studio', assetsInlineLimit: 0, chunkSizeWarningLimit: 2000, rolldownOptions: { input: 'studio.html' } },
	plugins: [ { name: 'entry-as-index', enforce: 'post', generateBundle( _, bundle ) { bundle[ 'studio.html' ].fileName = 'index.html'; for ( const [ k, a ] of Object.entries( bundle ) ) if ( a.type === 'asset' && a.originalFileNames?.some( ( n ) => /assets\/(fe)?male\.glb$/.test( n ) ) ) delete bundle[ k ]; } } ],
} );
