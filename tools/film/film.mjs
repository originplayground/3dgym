#!/usr/bin/env node
// Renders a path-traced, seamlessly looping film of a recipe saved from the studio.
//   node tools/film/film.mjs <recipe.json> <out.mp4> --blender-python <python with bpy> [--world ultramarine|chalk|…, any colour in src/humans/sets.js] [--url http://localhost:5173/] [--chromium path]
//                            [--w 640 --h 800 --fps 30 --spp 20 --threads 4] [--ffmpeg ffmpeg] [--work dir]
// Frames already in the work folder are kept, so an interrupted film carries on where it stopped.
import { spawnSync } from 'node:child_process';
import { readFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { TONES as WORLDS } from '../../src/humans/sets.js';

const [ recipeFile, out, ...rest ] = process.argv.slice( 2 ), o = { url: 'http://localhost:5173/', w: 640, h: 800, fps: 30, spp: 20, threads: 4, ffmpeg: 'ffmpeg' };
for ( let i = 0; i < rest.length; i += 2 ) o[ rest[ i ].slice( 2 ) ] = rest[ i + 1 ];
const here = dirname( fileURLToPath( import.meta.url ) ), recipe = JSON.parse( readFileSync( recipeFile, 'utf8' ) ), work = o.work ?? join( tmpdir(), 'gym3d-film', basename( out, '.mp4' ) ); mkdirSync( work, { recursive: true } );
const run = ( c, a, soft ) => { const r = spawnSync( c, a, { stdio: [ 'ignore', 'pipe', 'inherit' ], encoding: 'utf8', maxBuffer: 1 << 28 } ); if ( r.status !== 0 ) { console.error( r.signal ?? '', r.stdout?.slice( - 2000 ) ); if ( soft ) return null; process.exit( r.status || 1 ); } return r.stdout; }; // a killed process has no status, only a signal
// one camera and one world per lift: the working joints side-on enough to judge, the face still visible
const SETS = {
	squat: { shot: { az: 0.38, el: 0.06, dist: 3.7, at: [ 0, 1.0, 0 ], cam: 0.0006 }, world: 'ultramarine', rim: 25 }, // from this side the rim light glares off the temple
	pulldown: { shot: { az: - 1.0, el: 0.05, dist: 4.4, at: [ 0, 1.1, - 0.32 ], cam: 0.0006 }, world: 'oxblood' },
	press: { shot: { az: 0.6, el: 0.05, dist: 4.25, at: [ 0.1, 0.9, 0.12 ], cam: 0.0006 }, world: 'chalk' },
};
if ( ! existsSync( join( work, 'take.json' ) ) ) console.log( run( 'node', [ join( here, 'dump.mjs' ), work, o.url, JSON.stringify( { recipe, fps: + o.fps } ), ...( o.chromium ? [ o.chromium ] : [] ) ] ).trim() );
// an atlas exercise brings the view the studio shows it in
const view = JSON.parse( readFileSync( join( work, 'take.json' ), 'utf8' ) ).view, SET = SETS[ recipe.exercise ] ?? { shot: { az: view.az, el: view.el, dist: Math.max( view.h * 1.18, view.w * 1.5, 1.5 ) / 0.425, at: view.at, cam: 0.0006 }, world: 'ultramarine' };
const world = WORLDS[ o.world ?? recipe.world ?? recipe.set?.colour ?? SET.world ] ?? WORLDS[ SET.world ];
const n = JSON.parse( readFileSync( join( work, 'take.json' ), 'utf8' ) ).frames.length, left = () => { const have = new Set( readdirSync( work ).filter( ( f ) => /^\d+\.png$/.test( f ) ) ); return ( o.only ? o.only.split( ',' ).map( Number ) : [ ...Array( n ).keys() ] ).filter( ( i ) => ! have.has( `${ String( i ).padStart( 4, '0' ) }.png` ) ); };
const { cam, ...shot } = SET.shot;
// short batches: Cycles holds several gigabytes, and a batch that dies is simply run again
for ( let todo = left(), tries = 0; todo.length; todo = left() ) { if ( tries ++ > n / 20 ) { console.error( `${ todo.length } frames could not be rendered` ); process.exit( 1 ); } run( o[ 'blender-python' ], [ join( here, 'shoot.py' ), join( here, `../../src/humans/assets/${ recipe.who }-studio.glb` ), work, '-', work, JSON.stringify( {
	frames: todo.slice( 0, 45 ), shots: [ { shot: 'full', ...shot, drift: [ cam * 30, n ] } ], w: + o.w, h: + o.h, spp: + o.spp, threads: + o.threads, vellus: 5000, exposure: 0.35, grade: 'AgX - Punchy', room: { world, light: 0.55 * world.sky, glow: 0.3 },
	lights: [ [ [ - 2.7, 4.3, 4.7 ], [ 0, 0.95, 0 ], [ 2.4, 2.4 ], 620 * world.key, [ 1, 0.94, 0.86 ] ], [ [ 0.5, 6.5, 0.9 ], [ 0, 0, 0 ], [ 5, 5 ], 260 * world.sky, [ 1, 0.985, 0.965 ] ], [ [ 4.2, 3, - 4 ], [ 0, 1.1, 0 ], [ 0.9, 3.2 ], SET.rim ?? 190, [ 1, 1, 1 ] ], [ [ - 4.6, 2.6, - 3.4 ], [ 0, 1.1, 0 ], [ 0.7, 3 ], 110, [ 1, 1, 1 ] ] ] } ) ], true ); }
if ( o.only ) process.exit( 0 ); // --only 0,44 renders those stills and stops
run( o.ffmpeg, [ '-y', '-loglevel', 'error', '-framerate', String( o.fps ), '-i', join( work, '%04d.png' ), '-c:v', 'libx264', '-crf', '19', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out ] );
console.log( out, n, 'frames' );
