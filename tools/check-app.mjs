#!/usr/bin/env node
// Uses the built site (npm run build:app) the way a visitor would, served with the headers from vercel.json.   node tools/check-app.mjs [job,job]   (PARTS=1 does one at a time, for a small machine; PICK=male,0 runs one half of one athlete’s exercises)
import { MOVES } from './evidence/moves.mjs';
import { chromium } from 'playwright';
import { serve } from './serve-app.mjs';
import { readdirSync, statSync } from 'node:fs';
{ const at = ( d ) => Math.max( ...readdirSync( new URL( `../${ d }`, import.meta.url ), { recursive: true } ).map( ( f ) => statSync( new URL( `../${ d }/${ f }`, import.meta.url ) ).mtimeMs ) ); if ( at( 'src' ) > at( 'dist-app' ) ) { console.log( 'FAIL the build is older than the source: run npm run build:app first' ); process.exit( 1 ); } }
const only = process.argv[ 2 ]?.split( ',' ), site = await serve(), browser = await chromium.launch( { executablePath: process.env.CHROMIUM || undefined, args: [ '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist' ] } ); let bad = 0, n = 0;
const ok = ( name, pass, more = '' ) => { n ++; if ( ! pass ) bad ++; console.log( `${ pass ? 'ok  ' : 'FAIL' } ${ name }${ pass ? '' : ` ${ more }` }` ); };
async function visit( q = '', size = [ 1440, 900 ], seed ) {

	const ctx = await browser.newContext( { viewport: { width: size[ 0 ], height: size[ 1 ] }, hasTouch: size[ 0 ] < 600 } ), p = await ctx.newPage(), errors = []; p.on( 'pageerror', ( e ) => errors.push( e.message ) ); p.on( 'console', ( m ) => { if ( m.type() === 'error' ) errors.push( m.text() ); } );
	if ( seed ) await p.addInitScript( ( s ) => { for ( const k in s ) if ( ! localStorage.getItem( k ) ) localStorage.setItem( k, JSON.stringify( s[ k ] ) ); }, seed ); await p.goto( `${ site.url }?still&tier=low&${ q }` ); await until( p, () => window.__ready ); return { p, errors, close: () => ctx.close() };

}
async function until( p, f, arg, ms = 45000 ) { const t = Date.now(); while ( Date.now() - t < ms ) { if ( await p.evaluate( f, arg ).catch( () => false ) ) return true; await p.waitForTimeout( 80 ); } return false; }
const set = ( p, key ) => until( p, ( k ) => gym3d.V.key === k && gym3d.live(), key ), text = ( p, s ) => p.locator( s ).innerText(), press = ( p, s ) => p.locator( s ).first().dispatchEvent( 'click' );

const JOBS = {
	async pick( who, part ) { // every exercise, from the list, as a click

		const { p, errors, close } = await visit( `who=${ who }&key=airsquat` ), keys = await p.evaluate( () => [ ...new Set( [ ...document.querySelectorAll( '#list [data-go]' ) ].map( ( b ) => b.dataset.go ) ) ] ); if ( ! part ) ok( `${ who }: every exercise listed`, keys.length === MOVES.length, keys.length ); const wrong = [];
		for ( const k of keys.filter( ( _, i ) => i % 2 === part ) ) { await press( p, `#list [data-go="${ k }"]` ); if ( ! await set( p, k ) ) { wrong.push( `${ k } did not load` ); continue; } const r = await p.evaluate( () => ( { off: gym3d.live().list.filter( ( c ) => ! c.ok ).map( ( c ) => c.label ), title: document.querySelector( '#name' ).textContent, joints: gym3d.live().joints.length, slack: gym3d.V.e.slack } ) ); if ( r.off.length || ! r.title || r.joints < 3 || r.slack > 0.01 ) wrong.push( `${ k } ${ JSON.stringify( r ) }` ); await press( p, '[data-tab=why]' ); if ( await p.locator( '#body .claim' ).count() < 1 ) wrong.push( `${ k } has no evidence` ); await press( p, '[data-tab=form]' ); }
		ok( `${ who } ${ part + 1 }/2: each one loads, meets its standards and shows its evidence`, ! wrong.length, wrong.join( '; ' ) ); ok( `${ who } ${ part + 1 }/2: no errors`, ! errors.length, errors.slice( 0, 3 ).join( ' | ' ) ); await close();

	},
	async feet() { // the foot view: what lands first, the way the foot rolls, what leaves last, on every kind of footwear

		const { p, errors, close } = await visit( 'key=run' ); await press( p, '[data-view=feet]' ); ok( 'the Feet view shows the footprint', await until( p, () => ! document.querySelector( '#feet' ).hidden && document.querySelectorAll( '#feet circle' ).length > 200 ) );
		for ( const [ v, want ] of [ [ 19, 'Heel first' ], [ 3, 'Midfoot' ], [ - 6, 'Ball of the foot first' ] ] ) { await p.locator( '[data-form=strike]' ).evaluate( ( o, v ) => { o.value = v; o.dispatchEvent( new Event( 'input', { bubbles: true } ) ); }, v ); ok( `landing at ${ v }° reads ${ want.toLowerCase() }`, await until( p, ( w ) => document.querySelector( '#feet .fine' ).textContent.includes( w ), want ), await text( p, '#feet .fine' ) ); }
		for ( const f of [ 'glass', 'bare', 'shoe' ] ) { await press( p, `[data-feet=${ f }]` ); ok( `${ f }: worn, and the button says so`, await until( p, ( f ) => gym3d.S.feet === f && gym3d.live() && document.querySelector( `[data-feet=${ f }]` ).getAttribute( 'aria-pressed' ) === 'true' && gym3d.V.P.h.meshes.shoe.visible === ( f !== 'bare' ), f ) ); ok( `${ f }: standards met`, await until( p, () => gym3d.live().list.every( ( q ) => q.ok ) ), JSON.stringify( await p.evaluate( () => gym3d.live().list ) ) ); }
		await press( p, '#list [data-go=squatjump]' ); await set( p, 'squatjump' ); ok( 'in the air at the top of a jump, down again after it', await until( p, () => { const V = gym3d.V, say = ( x ) => { V.seek( x ); V.footcard.draw( x ); return document.querySelector( '#feet .say' ).textContent; }; return /in the air/.test( say( 0.5 ) ) && ! /in the air/.test( say( 0.02 ) ); } ), await text( p, '#feet .say' ) );
		await press( p, '[data-view=main]' ); ok( 'another view puts the card away', await until( p, () => document.querySelector( '#feet' ).hidden ) ); ok( 'feet: no errors', ! errors.length, errors.slice( 0, 3 ).join( ' | ' ) ); await close();

	},
	async form() {

		const { p, errors, close } = await visit( 'key=pulldown' ); const thumbs = () => p.locator( '[data-thumb]' ).allInnerTexts();
		ok( 'pulldown offers a closed and an open thumb', ( await thumbs() ).length === 2, await thumbs() ); await press( p, '[data-thumb=same]' ); ok( 'open thumb is taken up', await until( p, () => gym3d.V.e.thumb === 'same' ) ); ok( 'open thumb names its rule', /selectorized/.test( await text( p, '#body' ) ) );
		const spread = () => p.evaluate( () => gym3d.V.e.h.pose.at( 'wrist.L' ).x - gym3d.V.e.h.pose.at( 'wrist.R' ).x ), wide = await spread(); await p.locator( '[data-form=width]' ).evaluate( ( o ) => { o.value = o.max; o.dispatchEvent( new Event( 'input', { bubbles: true } ) ); } ); ok( 'grip slider moves the hands', await until( p, () => gym3d.V.e.form.width === + document.querySelector( '[data-form=width]' ).max && gym3d.V.e.thumb === 'same' ) && await spread() > wide + 0.03 ); await until( p, () => /1\.90/.test( document.querySelector( '[data-o=width]' ).textContent ) );
		await press( p, '[data-load="1"]' ); ok( 'load moves the pin', await until( p, () => /-11-/.test( gym3d.V.rigId ) ) ); await press( p, '#list [data-go=bench]' ); await set( p, 'bench' ); ok( 'bench press never offers an open thumb', ( await thumbs() ).length === 0 && ! /Same side/.test( ( await text( p, '#body' ) ).split( 'Grip width' )[ 0 ].split( 'Thumb on' )[ 0 ] ) );
		await press( p, '#list [data-go=deadlift]' ); await set( p, 'deadlift' ); ok( 'deadlift offers hook', /Hook/.test( ( await thumbs() ).join() ) ); await p.locator( '#scrub' ).evaluate( ( o ) => { o.value = 0; o.dispatchEvent( new Event( 'input', { bubbles: true } ) ); } ); ok( 'scrubbing stops and poses', await p.evaluate( () => ! gym3d.V.playing && gym3d.V.p === 0 ) );
		await press( p, '[data-view=grip]' ); const seen = await p.evaluate( async () => { const V = gym3d.V, out = []; for ( let i = 0; i < 200 && ( V.fly || ! i ); i ++ ) await new Promise( ( r ) => setTimeout( r, 50 ) ); for ( const x of [ 0, 0.5, 1 ] ) { V.seek( x ); V.tick( performance.now() ); V.tick( performance.now() ); V.cam.updateMatrixWorld(); const q = V.P.h.pose.at( V.palm ).clone().project( V.cam ), f = V.free(), X = ( q.x + 1 ) / 2 * V.size.w, Y = ( 1 - q.y ) / 2 * V.size.h; out.push( X > f.l && X < f.r && Y > f.t && Y < f.b ); } return out; } ); ok( 'the Grip view keeps the hand in the picture from the floor to the top', seen.every( Boolean ), seen.join() ); await press( p, '[data-view=main]' );
		await press( p, '#muscles' ); ok( 'muscles light up', await until( p, () => ( gym3d.V.tick( performance.now() ), gym3d.V.P.glow.show === 1 ) && gym3d.V.P.glow.pieces.some( ( x ) => x.g.attributes.aWork0.array.some( ( v ) => v > 128 ) ) ) );
		ok( 'on bare skin too', await p.evaluate( () => { gym3d.V.draw(); return [ 'body', 'head' ].every( ( k ) => gym3d.V.P.h.meshes[ k ].geometry.attributes.aWork0 ); } ) );
		{ const at = ( x ) => p.evaluate( ( x ) => { const V = gym3d.V; V.seek( x ); V.tick( performance.now() ); return Object.values( V.levels ).map( ( v ) => Math.max( ...v ) ); }, x ), a = await at( 0.1 ), b = await at( 0.98 ); ok( 'and burn differently at the bottom and the top of the rep', a.some( ( v, i ) => Math.abs( v - b[ i ] ) > 0.15 ), `${ a } ${ b }` ); }
		{ const blank = await p.evaluate( () => { const V = gym3d.V, c = V.r.domElement, n = document.createElement( 'canvas' ); V.dpr = Math.max( 0.8, V.dpr * 0.9 ); V.resize(); n.width = n.height = 16; const x = n.getContext( '2d' ); x.drawImage( c, 0, 0, 16, 16 ); return new Set( x.getImageData( 0, 0, 16, 16 ).data ).size; } ); ok( 'a change of picture size never shows an empty frame', blank > 6, blank ); }
		{ const run = () => p.evaluate( () => gym3d.V.playing ), was = await run(); await p.evaluate( () => document.activeElement?.blur() ); await p.keyboard.press( 'Space' ); ok( 'Space plays and pauses', await run() === ! was ); await p.keyboard.press( 'Space' ); await p.locator( '#find' ).click(); await p.keyboard.type( 'split squat' ); ok( 'and types a space in the search', await p.locator( '#find' ).inputValue() === 'split squat' && await run() === was, await p.locator( '#find' ).inputValue() ); }
		ok( 'every section is in the list', await p.evaluate( () => { document.querySelector( '#find' ).value = ''; document.querySelector( '#find' ).dispatchEvent( new Event( 'input', { bubbles: true } ) ); return [ 'Bodyweight', 'Functional', 'Power', 'Mobility', 'Balance', 'Mind-body' ].every( ( g ) => document.querySelector( '#list' ).textContent.includes( g ) ); } ) );
		await p.locator( '#find' ).fill( 'glute' ); ok( 'search finds by muscle', await p.locator( '#list [data-go]' ).count() > 5 );
		await press( p, '[data-who=female]' ); ok( 'athlete swaps', await until( p, () => gym3d.V.P.who === 'female' ) ); ok( 'form: no errors', ! errors.length, errors.slice( 0, 3 ).join( ' | ' ) ); await close();

	},
	async coach() {

		const { p, errors, close } = await visit( 'key=pulldown&tab=coach' ), say = async ( t ) => { await p.locator( '#ask input' ).fill( t ); await p.locator( '#ask' ).evaluate( ( f ) => f.requestSubmit() ); return text( p, '#answer' ); };
		ok( 'emergencies come first', /emergency number/.test( await say( 'I have crushing chest pain while lifting' ) ) ); ok( 'no source, no answer', /will not guess/.test( await say( 'What is the best brand of blender?' ) ) ); const a = await say( 'How wide should I grip on the pulldown?' ); ok( 'a sourced answer', /shoulder/.test( a ) && await p.locator( '#answer a[href^="https://"]' ).count() > 0, a );
		await press( p, '[data-has=back]' ); await press( p, '[data-goal=strength]' ); ok( 'back pain changes the programme', /Changed for you/.test( await text( p, '#body' ) ) && ! ( await p.locator( '.day [data-go=deadlift]' ).count() ) ); await p.locator( '.day [data-go]' ).first().dispatchEvent( 'click' ); ok( 'programme opens an exercise', await until( p, () => gym3d.V.key !== 'pulldown' ) );
		await press( p, '#list [data-go=deadlift]' ); await set( p, 'deadlift' ); await press( p, '[data-tab=form]' ); ok( 'a warning stands on a lift that needs care', /Low back pain/i.test( await text( p, '#body .note' ) ) ); const html = await p.evaluate( () => { gym3d.question( '<img src=x onerror=alert(1)>' ); gym3d.S.tab = 'coach'; gym3d.panel(); return !! document.querySelector( '#body img' ); } ); ok( 'typed text stays text', ! html );
		ok( 'coach: no errors', ! errors.length, errors.slice( 0, 3 ).join( ' | ' ) ); await close();

	},
	async phone() {

		for ( const [ w, h ] of [ [ 390, 844 ], [ 360, 640 ], [ 1024, 768 ] ] ) { const { p, errors, close } = await visit( 'key=machinepress', [ w, h ] ); const r = await p.evaluate( () => { const out = [], W = innerWidth; for ( const e of document.querySelectorAll( 'header button, #transport button, #tabs button, #browse, #body button' ) ) { const b = e.getBoundingClientRect(); if ( ! b.width || getComputedStyle( e ).visibility === 'hidden' ) continue; if ( b.left < - 1 || b.right > W + 1 ) out.push( `${ e.textContent } off screen` ); if ( b.height < 38 ) out.push( `${ e.textContent } ${ b.height } px tall` ); } const h1 = document.querySelector( 'h1' ).getBoundingClientRect(); if ( h1.right > W ) out.push( 'title off screen' ); if ( document.querySelector( '#body' ).scrollWidth > document.querySelector( '#body' ).clientWidth + 1 ) out.push( 'panel scrolls sideways' ); return out; } ); ok( `${ w }×${ h }: everything on screen and big enough to tap`, ! r.length, r.join( '; ' ) ); await press( p, '#browse' ); ok( `${ w }×${ h }: the list opens`, await p.locator( '#index.open' ).count() === 1 ); await press( p, '#list [data-go=curl]' ); ok( `${ w }×${ h }: and picks`, await set( p, 'curl' ) && await p.locator( '#index.open' ).count() === 0 ); ok( `${ w }×${ h }: no errors`, ! errors.length, errors.join( ' | ' ) ); await close(); }

	},
	async studio() {

		const { p, errors, close } = await visit( 'key=press', undefined, { 'gym3d-studio': { who: 'male', name: 'Test', shape: { shoulders: 0.8 }, look: { top: '#aa3311' } } } ); ok( 'a Studio body trains in the atlas', await p.evaluate( () => gym3d.V.P.ed.values.shoulders === 0.8 && /Test/.test( document.querySelector( '#body' ).textContent ) ) );
		await press( p, '#to-studio' ); ok( 'the studio opens in place', await until( p, () => document.querySelector( '#welcome' ) && ! document.querySelector( '#welcome' ).hidden && document.querySelector( '#w-new' )?.offsetWidth > 0 ) ); { await p.locator( '#w-new:not([disabled])' ).waitFor( { timeout: 60000 } ); await p.locator( '#w-new' ).click(); await p.waitForTimeout( 1500 ); await p.locator( '#brief' ).click(); await p.keyboard.type( 'broader shoulders and a braid' ); const v = await p.locator( '#brief' ).inputValue(); ok( 'the studio, opened from the atlas, takes spaces', v.endsWith( 'broader shoulders and a braid' ), v ); }
		ok( 'studio: no errors', ! errors.length, errors.slice( 0, 3 ).join( ' | ' ) ); await close();

	},
};
const list = process.env.PICK ? [ [ 'pick', ...process.env.PICK.split( ',' ).map( ( v, i ) => i ? Number( v ) : v ) ] ] : [ [ 'pick', 'male', 0 ], [ 'pick', 'male', 1 ], [ 'pick', 'female', 0 ], [ 'pick', 'female', 1 ], [ 'form' ], [ 'feet' ], [ 'coach' ], [ 'phone' ], [ 'studio' ] ].filter( ( [ j ] ) => ! only || only.includes( j ) ); let next = 0;
await Promise.all( Array.from( { length: Number( process.env.PARTS ?? 4 ) }, async () => { while ( next < list.length ) { const [ j, ...a ] = list[ next ++ ]; await JOBS[ j ]( ...a ).catch( ( e ) => ok( `${ j } ${ a.join( ' ' ) }`, false, e.message.slice( 0, 300 ) ) ); } } ) );
await browser.close(); site.close(); console.log( `${ n - bad } of ${ n } checks pass` ); process.exit( bad ? 1 : 0 );
