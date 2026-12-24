#!/usr/bin/env node
// Keeps the README honest: counts what is really in the project and writes it between the <!-- made:… --> marks, and into the page text that names the number of exercises.
//   npm run readme          count and write
//   npm run check:readme    fail when anything written there is out of date
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { createServer } from 'vite';

const check = process.argv.includes( '--check' ), at = ( f ) => new URL( `../${ f }`, import.meta.url ), read = ( f ) => readFileSync( at( f ), 'utf8' );
const server = await createServer( { server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } } ), load = ( f ) => server.ssrLoadModule( `/src/${ f }.js` ), size = ( o ) => Object.keys( o ).length;
const { MOVES, GROUPS, inGroup } = await load( 'atlas/catalogue' ), { CLAIMS } = await load( 'coach/evidence' ), { STANDARDS } = await load( 'atlas/standards' ), { CONDITIONS, GOALS } = await load( 'coach/coach' ), { SHOES } = await load( 'humans/shoes' ), { SETS } = await load( 'humans/sets' ), { BUILDS, FACES, KITS } = await load( 'studio/presets' ), { TOPS, BOTTOMS } = await load( 'humans/tailor' ), { STYLES } = await load( 'humans/hairstyles' );
await server.close();
const n = size( MOVES ), used = new Set( CLAIMS.map( ( c ) => c[ 2 ].replace( /^(\d+)f$/, '$1' ) ) ), pieces = readdirSync( at( 'src/assets' ), { withFileTypes: true } ).filter( ( d ) => d.isDirectory() && ! d.name.startsWith( '_' ) ).length, stretches = inGroup( 'Stretching' ).length;
const table = ( rows ) => rows.map( ( r, i ) => `| ${ r.join( ' | ' ) } |${ i ? '' : `\n|${ r.map( () => '---|' ).join( '' ) }` }` ).join( '\n' );
const made = {
	numbers: table( [ [ 'What', 'How many' ], [ 'Exercises', `**${ n }**, ${ stretches } of them stretches` ], [ 'Sections', GROUPS.length ], [ 'Cited claims', `**${ CLAIMS.length }**, from ${ used.size } sources` ], [ 'Technique lines measured on the athlete', STANDARDS.length ], [ 'Health conditions the coach adapts to', size( CONDITIONS ) ], [ 'Training goals for the week builder', size( GOALS ) ], [ 'Ready-made builds, faces, outfits', `${ size( BUILDS ) }, ${ size( FACES ) }, ${ size( KITS ) }` ], [ 'Hairstyles', `${ size( STYLES.male ) } for Kai, ${ size( STYLES.female ) } for Nova` ], [ 'Tops, bottoms, kinds of footwear', `${ size( TOPS ) }, ${ size( BOTTOMS ) }, ${ size( SHOES ) }` ], [ 'Studio backgrounds', size( SETS ) ], [ 'Pieces of gym equipment', pieces ] ] ),
	exercises: table( [ [ 'Section', 'Count', 'Exercises' ], ...GROUPS.map( ( g ) => { const l = inGroup( g ); return [ `**${ g }**`, l.length, l.map( ( k ) => MOVES[ k ].label ).join( ', ' ) ]; } ) ] ),
};
const stale = [], put = ( f, to ) => { const was = read( f ), now = to( was ); if ( was === now ) return; stale.push( f ); if ( ! check ) writeFileSync( at( f ), now ); };
put( 'README.md', ( t ) => { for ( const [ k, v ] of Object.entries( made ) ) { const re = new RegExp( `(<!-- made:${ k } -->\\n)[\\s\\S]*?(\\n<!-- /made -->)` ); if ( ! re.test( t ) ) throw new Error( `README.md has lost its ${ k } marks` ); t = t.replace( re, ( _, a, b ) => a + v + b ); } return t.replace( /\b\d+ pieces so far/g, `${ pieces } pieces so far` ); } );
for ( const f of [ 'app.html', 'docs/ATLAS.md' ] ) put( f, ( t ) => t.replace( /\b\d+ exercises (?=shown)|(?<=one of )\d+ exercises /g, `${ n } exercises ` ).replace( /holds \d+ stretches/, `holds ${ stretches } stretches` ) );
console.log( stale.length ? `${ check ? 'out of date' : 'updated' }: ${ stale.join( ', ' ) }${ check ? '. Run npm run readme' : '' }` : `up to date: ${ n } exercises, ${ CLAIMS.length } claims, ${ used.size } sources` ); process.exit( check && stale.length ? 1 : 0 );
