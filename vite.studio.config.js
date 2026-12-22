import { defineConfig } from 'vite';

// `npm run build:studio` emits dist-studio/: index.html, hashed JS and the two editable athletes and the films.
// Host the folder as is (see docs/STUDIO.md).
export default defineConfig( {
	base: './',
	build: { target: 'es2022', outDir: 'dist-studio', assetsInlineLimit: 0, chunkSizeWarningLimit: 2000, rolldownOptions: { input: 'studio.html' } },
	plugins: [ { name: 'entry-as-index', enforce: 'post', generateBundle( _, bundle ) { bundle[ 'studio.html' ].fileName = 'index.html'; } } ],
} );
