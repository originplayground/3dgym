#!/usr/bin/env node
// Plays 62 s at 60 Hz (a full set, the rest, the next set) for both athletes in the real runtime and measures it.
//   npm run check:humans            CHROMIUM=/path/to/chrome to use a browser of your own
// Fails on NaN, a hand off the bar, a sliding foot, a finger inside the bar, or a step in velocity (a visible pop).
import { chromium } from 'playwright';
import { createServer } from 'vite';

const server = await createServer( { logLevel: 'error', server: { port: 5196, hmr: false } } ); await server.listen();
const browser = await chromium.launch( { executablePath: process.env.CHROMIUM, args: [ '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist' ] } );
let failed = 0;
const row = ( ok, name, v, lim ) => { if ( ! ok ) failed ++; console.log( `  ${ ok ? 'ok  ' : 'FAIL' } ${ name.padEnd( 34 ) } ${ v } (limit ${ lim })` ); };
try {

	const page = await browser.newPage( { viewport: { width: 200, height: 200 } } ), errors = [];
	page.on( 'pageerror', ( e ) => errors.push( String( e ) ) ); page.on( 'console', ( m ) => { if ( m.type() === 'error' && ! /404/.test( m.text() ) ) errors.push( m.text() ); } );
	await page.goto( `${ server.resolvedUrls.local[ 0 ] }humans.html?seek=0&show=both&tier=low` );
	await page.waitForFunction( 'window.__ready', null, { timeout: 60000 } );
	for ( const who of [ 'male', 'female' ] ) {

		const r = await page.evaluate( ( who ) => {

			const { h, act, press } = window.gym3d.people[ who ], P = h.pose, DT = 1 / 60, commit = h.commit; h.commit = () => {};
			Object.assign( act, { clock: 0, rep: 0, set: 1, resting: 0 } );
			const joints = [ 'head', 'spine01', 'clavicle.L', 'upperarm01.L', 'lowerarm01.L', 'lowerarm01.R', 'wrist.L', 'wrist.R', 'lowerleg01.L', 'foot.L' ];
			const o = { frames: 0, nan: 0, grip: 0, foot: 0, slack: 0, jump: 0, at: '', acc: 0, head: 0, morph: 0, sets: 0, lo: 1, hi: 0, minFinger: 99 }, last = {}, m0 = {}; let f0 = null;
			for ( let t = 0; t < 62; t += DT ) {

				const s = act.update( DT, null ); o.frames ++; o.lo = Math.min( o.lo, act.p ); o.hi = Math.max( o.hi, act.p ); o.slack = Math.max( o.slack, act.info.slack );
				act.info.hands.forEach( ( k, i ) => { o.grip = Math.max( o.grip, P.at( 'wrist.' + 'LR'[ i ] ).distanceTo( k.wrist ) * 1000 ); } );
				for ( const n of joints ) { // third difference: how far a joint lands from where its motion was heading

					const L = last[ n ] ??= [], p = P.at( n ).clone(); if ( ! Number.isFinite( p.x + p.y + p.z ) ) o.nan ++; L.push( p ); if ( L.length > 4 ) L.shift(); if ( L.length < 4 ) continue;
					const d = ( a, b ) => a.clone().sub( b ), a1 = d( d( L[ 3 ], L[ 2 ] ), d( L[ 2 ], L[ 1 ] ) ), a0 = d( d( L[ 2 ], L[ 1 ] ), d( L[ 1 ], L[ 0 ] ) ), acc = a1.length() / DT / DT;
					o.acc = Math.max( o.acc, acc ); if ( n === 'head' ) o.head = Math.max( o.head, acc ); const j = d( a1, a0 ).length() * 1000; if ( j > o.jump ) { o.jump = j; o.at = `${ n }, ${ s.name }`; }

				}
				for ( const k in h.morphs ) { const [ m, i ] = h.morphs[ k ][ 0 ], v = m.morphTargetInfluences[ i ]; if ( ! Number.isFinite( v ) ) o.nan ++; if ( ! /blink|^c\d/.test( k ) && k in m0 ) o.morph = Math.max( o.morph, Math.abs( v - m0[ k ] ) ); m0[ k ] = v; }
				const f = P.at( 'foot.L' ); f0 ??= f.clone(); o.foot = Math.max( o.foot, f.distanceTo( f0 ) * 1000 );

			}
			o.sets = act.set; for ( const u of [ 0, 0.5, 1 ] ) { press.solve( { p: u } ); o.minFinger = Math.min( o.minFinger, ...Object.values( press.gripReport( u ) ).flat() ); }
			h.commit = commit; return o;

		}, who );
		console.log( `${ who }: ${ r.frames } frames, ${ r.sets } sets, rep range ${ r.lo.toFixed( 2 ) }..${ r.hi.toFixed( 2 ) }` );
		row( r.nan === 0, 'NaN values', r.nan, 0 ); row( r.sets >= 2 && r.lo < 0.01 && r.hi > 0.99, 'full range, second set reached', `${ r.sets } sets`, '>= 2' );
		row( r.grip < 0.5, 'wrist off its target, mm', r.grip.toFixed( 5 ), 0.5 ); row( r.slack < 0.002, 'arm out of reach, m', r.slack.toFixed( 4 ), 0.002 );
		row( r.minFinger > 3, 'finger joint centre to bar, mm', r.minFinger.toFixed( 1 ), '> 3' ); row( r.foot < 0.5, 'foot slide, mm', r.foot.toFixed( 3 ), 0.5 );
		row( r.head < 1, 'head acceleration, m/s2', r.head.toFixed( 2 ), 1 ); row( r.acc < 14, 'peak joint acceleration, m/s2', r.acc.toFixed( 2 ), 14 );
		row( r.jump < 5, `largest frame-to-frame step, mm`, `${ r.jump.toFixed( 2 ) } at ${ r.at }`, 5 ); row( r.morph < 0.06, 'face change per frame', r.morph.toFixed( 3 ), 0.06 );

	}
	row( errors.length === 0, 'page errors', errors.length ? errors[ 0 ] : 0, 0 );

} finally { await browser.close(); await server.close(); }
console.log( failed ? `${ failed } FAILED` : 'ALL PASS' ); process.exit( failed ? 1 : 0 );
