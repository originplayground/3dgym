import { defineConfig } from 'vite';

// `npm run build:humans` emits dist-humans/: index.html, hashed JS and the two athletes.
// Host the folder as is, or add it to an iOS app target (see ios/).
export default defineConfig( {
	base: './',
	build: { target: 'es2022', outDir: 'dist-humans', assetsInlineLimit: 0, chunkSizeWarningLimit: 2000, rolldownOptions: { input: 'humans.html' } },
	plugins: [ { name: 'entry-as-index', enforce: 'post', generateBundle( _, bundle ) { bundle[ 'humans.html' ].fileName = 'index.html'; } } ],
} );
