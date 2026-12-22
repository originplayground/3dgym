#!/usr/bin/env node
// Renders a path-traced, seamlessly looping film of a recipe saved from the studio.
//   node tools/film/film.mjs <recipe.json> <out.mp4> --blender-python <python with bpy> --hdri <gym.hdr> [--url http://localhost:5173/] [--chromium path]
//                            [--w 640 --h 800 --fps 30 --spp 20 --threads 4] [--ffmpeg ffmpeg] [--work dir]
// Frames already in the work folder are kept, so an interrupted film carries on where it stopped.
import { spawnSync } from 'node:child_process';
import { readFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const [ recipeFile, out, ...rest ] = process.argv.slice( 2 ), o = { url: 'http://localhost:5173/', w: 640, h: 800, fps: 30, spp: 20, threads: 4, ffmpeg: 'ffmpeg' };
for ( let i = 0; i < rest.length; i += 2 ) o[ rest[ i ].slice( 2 ) ] = rest[ i + 1 ];
const here = dirname( fileURLToPath( import.meta.url ) ), recipe = JSON.parse( readFileSync( recipeFile, 'utf8' ) ), work = o.work ?? join( tmpdir(), 'gym3d-film', basename( out, '.mp4' ) ); mkdirSync( work, { recursive: true } );
const run = ( c, a, soft ) => { const r = spawnSync( c, a, { stdio: [ 'ignore', 'pipe', 'inherit' ], encoding: 'utf8', maxBuffer: 1 << 28 } ); if ( r.status !== 0 ) { console.error( r.signal ?? '', r.stdout?.slice( - 2000 ) ); if ( soft ) return null; process.exit( r.status || 1 ); } return r.stdout; }; // a killed process has no status, only a signal
// one camera and one side of the room per lift: the working joints side-on enough to judge, the face still visible
const SET = {
	squat: { shot: { az: 0.13, el: 0.05, dist: 3.7, at: [ 0, 1.0, 0 ], cam: 0.0006 }, turn: 0 },
	pulldown: { shot: { az: - 1.0, el: 0.05, dist: 3.9, at: [ 0, 1.22, - 0.05 ], cam: 0.0006 }, turn: 120 },
	press: { shot: { az: 0.6, el: 0.05, dist: 3.4, at: [ 0.1, 1.06, 0.1 ], cam: 0.0006 }, turn: 200 },
}[ recipe.exercise ];
if ( ! existsSync( join( work, 'take.json' ) ) ) console.log( run( 'node', [ join( here, 'dump.mjs' ), work, o.url, JSON.stringify( { recipe, fps: + o.fps } ), ...( o.chromium ? [ o.chromium ] : [] ) ] ).trim() );
const n = JSON.parse( readFileSync( join( work, 'take.json' ), 'utf8' ) ).frames.length, left = () => { const have = new Set( readdirSync( work ).filter( ( f ) => /^\d+\.png$/.test( f ) ) ); return ( o.only ? o.only.split( ',' ).map( Number ) : [ ...Array( n ).keys() ] ).filter( ( i ) => ! have.has( `${ String( i ).padStart( 4, '0' ) }.png` ) ); };
const { cam, ...shot } = SET.shot;
// short batches: Cycles holds several gigabytes, and a batch that dies is simply run again
for ( let todo = left(), tries = 0; todo.length; todo = left() ) { if ( tries ++ > n / 20 ) { console.error( `${ todo.length } frames could not be rendered` ); process.exit( 1 ); } run( o[ 'blender-python' ], [ join( here, 'shoot.py' ), join( here, `../../src/humans/assets/${ recipe.who }-studio.glb` ), work, o.hdri, work, JSON.stringify( {
	frames: todo.slice( 0, 45 ), shots: [ { shot: 'full', ...shot, drift: [ cam * 30, n ] } ], w: + o.w, h: + o.h, spp: + o.spp, threads: + o.threads, vellus: 5000, exposure: 0.45, room: { turn: SET.turn },
	lights: [ [ [ 2.4, 3, 3.2 ], [ 0, 1, 0 ], [ 1.6, 1.6 ], 150, [ 1, 0.95, 0.88 ] ], [ [ - 3, 2.6, - 2.4 ], [ 0, 1.1, 0 ], [ 0.8, 2 ], 60, [ 0.86, 0.93, 1 ] ] ] } ) ], true ); }
if ( o.only ) process.exit( 0 ); // --only 0,44 renders those stills and stops
run( o.ffmpeg, [ '-y', '-loglevel', 'error', '-framerate', String( o.fps ), '-i', join( work, '%04d.png' ), '-c:v', 'libx264', '-crf', '19', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out ] );
console.log( out, n, 'frames' );
