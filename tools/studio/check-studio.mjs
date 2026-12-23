#!/usr/bin/env node
// Holds the studio to its promises, in a real browser.   node tools/studio/check-studio.mjs http://localhost:5173/ [chromium] [language|bodies|motion|claude|flow]
//   language  plain requests become the right changes, and named numbers are met on the tape
//   bodies    every lift still passes its form checks after strong body edits, for both people; the one exception is a lifter who has used up
//             the machine itself (seat on its lowest pin, handles at the end of their travel), which the studio reports to the user
//   motion    every frame of a set at 60 Hz: feet still, hands on the bar, no pops
//   flow      brief to final result, undo and redo, save and reopen, with no page errors
import { chromium } from 'playwright';
const [ url, exe, only ] = process.argv.slice( 2 ); let bad = 0; const ok = ( c, m ) => { if ( ! c ) bad ++; if ( ! c || process.env.V ) console.log( c ? 'ok  ' : 'FAIL', m ); }; let n = 0; const t = ( c, m ) => { n ++; ok( c, m ); };
const b = await chromium.launch( { executablePath: exe || undefined, args: [ '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist' ] } );
const open = async () => { const p = await b.newPage( { viewport: { width: 1280, height: 820 } } ); p.on( 'pageerror', ( e ) => t( false, `page error: ${ e.message }` ) ); await p.goto( `${ url }studio.html` ); await p.waitForFunction( 'window.__studio', null, { timeout: 90000 } ); return p; };
const idle = ( p ) => p.waitForFunction( () => window.__studio.idle() && ! Object.values( window.__studio.S.status ).includes( 'working' ), null, { timeout: 90000 } );
const jobs = {
	async language() {

		const p = await open(), r = ( x, s ) => p.evaluate( ( [ x, s ] ) => window.__studio.read( x, s, window.__studio.S.recipe ), [ x, s ] );
		const g = async ( x, s, f ) => { const o = await r( x, s ); t( o && f( o ), `“${ x }” on ${ s }: ${ JSON.stringify( o ) }` ); };
		await g( '185 cm', 'body', ( o ) => o.measures.height?.to === 185 ); await g( 'about 1.9 m tall', 'body', ( o ) => o.measures.height?.to === 190 ); await g( 'waist 80 cm and bigger arms', 'body', ( o ) => o.measures.waist.to === 80 && o.shape.arms > 0 ); await g( '3 cm shorter', 'body', ( o ) => o.measures.height.by === - 3 );
		await g( 'slightly broader shoulders', 'body', ( o ) => o.shape.shoulders > 0 && o.shape.shoulders < 0.25 ); await g( 'much leaner', 'body', ( o ) => o.shape.weight < - 0.5 ); await g( 'narrower hips', 'body', ( o ) => o.shape.hips < 0 ); await g( 'longer legs', 'body', ( o ) => o.shape.legLength > 0 ); await g( 'less muscular', 'body', ( o ) => o.shape.muscle < 0 );
		await g( 'stronger jaw, narrower nose', 'head', ( o ) => o.shape.jaw > 0 && o.shape.noseWidth < 0 ); await g( 'eyes slightly closer together', 'head', ( o ) => o.shape.eyeSpacing < 0 ); await g( 'fuller lips', 'head', ( o ) => o.shape.upperLip > 0 && o.shape.lowerLip > 0 ); await g( 'darker skin', 'head', ( o ) => o.look.skin < 0 );
		await g( 'auburn and shorter', 'hair', ( o ) => o.look.hair === '#6b2f1b' && o.look.length < 1 ); await g( 'navy tee, white shoes, black shorts', 'kit', ( o ) => o.look.top === '#1c2740' && o.look.shoe === '#ecebe6' && o.look.bottom === '#141517' );
		await g( 'slower lowering', 'form', ( o ) => o.tempo.down > 2.4 ); await g( 'wider stance', 'form', ( o ) => o.form.stance > 1.05 ); await g( 'heavier', 'form', ( o ) => o.load === 120 ); t( await r( 'what is the capital of France', 'body' ) === null, 'an unrelated question changes nothing' );
		const m = await p.evaluate( async () => { const s = window.__studio, o = {}; for ( const [ k, v ] of [ [ 'height', 187 ], [ 'waist', 86 ], [ 'arm', 36 ] ] ) { await s.change( { measures: { [ k ]: { to: v } } }, 'body' ); o[ k ] = [ v, s.viewer.a.measure()[ k ] ]; } return o; } );
		for ( const [ k, [ v, got ] ] of Object.entries( m ) ) t( Math.abs( got - v ) < 0.6, `${ k } asked ${ v }, measured ${ got.toFixed( 1 ) } cm` ); await p.close();

	},
	async bodies() {

		await Promise.all( [ 'male', 'female' ].map( async ( who ) => {

			const p = await open(), out = await p.evaluate( async ( who ) => {

				const s = window.__studio, r = []; const S = [ {}, { height: 1, legLength: 0.7 }, { height: - 1, armLength: - 0.7 }, { weight: 1, waist: 0.6, chest: 0.5, glutes: 0.6 }, { muscle: 1, shoulders: 0.8, arms: 0.8, thighs: 0.8 }, { armLength: 1, legLength: - 0.7, shoulders: - 0.6 } ];
				for ( const exercise of [ 'squat', 'pulldown', 'press' ] ) for ( const shape of S ) { await s.viewer.apply( { who, exercise, shape } ); const a = s.viewer.audit(); r.push( [ exercise, JSON.stringify( shape ), a.form.filter( ( c ) => ! c.ok && ! ( a.end && /Arm at the top|Elbow at the top|Wrist over elbow/.test( c.name ) ) ).map( ( c ) => `${ c.name } ${ c.value }` ), Math.max( ...a.grip ), a.slack, a.thumb ] ); } return r;

			}, who );
			for ( const [ e, s, f, grip, slack, thumb ] of out ) { t( ! f.length, `${ who } ${ e } ${ s }: ${ f.join( '; ' ) || 'form' }` ); t( grip < 16, `${ who } ${ e } ${ s }: finger ${ grip.toFixed( 1 ) } mm from the bar` ); t( slack < 0.012, `${ who } ${ e } ${ s }: hands ${ ( slack * 1000 ).toFixed( 0 ) } mm short` ); t( thumb < 2, `${ who } ${ e } ${ s }: thumb ${ thumb } mm off the fingers` ); } await p.close();

		} ) );

	},
	async motion() { // every frame of a set at 60 Hz: nothing slides, slips or pops

		const p = await open(); for ( const who of [ 'male', 'female' ] ) for ( const exercise of [ 'squat', 'pulldown', 'press' ] ) {

			const o = await p.evaluate( async ( [ who, exercise ] ) => {

				const v = window.__studio.viewer; await v.apply( { who, exercise } ); const a = v.a, h = a.human, P = h.pose, DT = 1 / 60, commit = h.commit, o = { nan: 0, foot: 0, grip: 0, slack: 0, jump: 0, at: '', acc: 0, lo: 1, hi: 0 }, last = {}; h.commit = () => {}; Object.assign( a.perf, { clock: 0, rep: 0, set: 1, resting: 0 } ); let f0;
				for ( let t = 0; t < 36; t += DT ) {

					a.update( DT, null ); const s = a.perf; o.lo = Math.min( o.lo, s.p ); o.hi = Math.max( o.hi, s.p ); o.slack = Math.max( o.slack, s.info.slack ?? 0 ); s.info.hands?.forEach( ( k, i ) => { if ( k.wrist ) o.grip = Math.max( o.grip, P.at( 'wrist.' + 'LR'[ i ] ).distanceTo( k.wrist ) * 1000 ); } );
					const f = [ 'foot.L', 'foot.R', 'toe1-1.L' ].map( ( n ) => P.at( n ).clone() ); f0 ??= f; f.forEach( ( x, i ) => { o.foot = Math.max( o.foot, x.distanceTo( f0[ i ] ) * 1000 ); } );
					for ( const n of [ 'head', 'spine01', 'clavicle.L', 'upperarm01.L', 'lowerarm01.L', 'lowerarm01.R', 'wrist.L', 'lowerleg01.L', 'lowerleg01.R', 'upperleg01.L' ] ) { const L = last[ n ] ??= [], q = P.at( n ).clone(); if ( ! Number.isFinite( q.x + q.y + q.z ) ) o.nan ++; L.push( q ); if ( L.length > 4 ) L.shift(); if ( L.length < 4 ) continue; const d = ( i ) => L[ i + 1 ].clone().sub( L[ i ] ), a0 = d( 1 ).sub( d( 0 ) ), a1 = d( 2 ).sub( d( 1 ) ), j = a1.clone().sub( a0 ).length() * 1000; o.acc = Math.max( o.acc, a1.length() / DT / DT ); if ( j > o.jump ) { o.jump = j; o.at = n; } }

				}
				h.commit = commit; return o;

			}, [ who, exercise ] ), m = `${ who } ${ exercise }: `; if ( process.env.V ) console.log( m, JSON.stringify( o ) );
			t( ! o.nan, m + 'no NaN' ); t( o.lo < 0.01 && o.hi > 0.99, `${ m }full range ${ o.lo.toFixed( 2 ) } to ${ o.hi.toFixed( 2 ) }` ); t( o.foot < 1, `${ m }feet move ${ o.foot.toFixed( 2 ) } mm` ); t( o.grip < 0.5 && o.slack < 0.004, `${ m }hands ${ o.grip.toFixed( 2 ) } mm off, ${ ( o.slack * 1000 ).toFixed( 1 ) } mm short` ); t( o.jump < 5, `${ m }step of ${ o.jump.toFixed( 1 ) } mm at ${ o.at }` ); t( o.acc < 14, `${ m }peak acceleration ${ o.acc.toFixed( 1 ) } m/s²` );

		} await p.close();

	},
	async claude() { // a stand-in for the assistant: good answers are applied, bad ones are survived

		const p = await b.newPage(); p.on( 'pageerror', ( e ) => t( false, `page error: ${ e.message }` ) );
		await p.addInitScript( () => { window.claude = { use: async ( n ) => n !== 'sample' ? null : async ( input, o ) => { window.__asked = { input, o: { ...o, images: o.images?.length } }; if ( /BREAK/.test( input ) ) return { text: 'no json here' }; if ( /DENY/.test( input ) ) throw Object.assign( new Error( 'x' ), { code: 'not_granted' } ); return { text: 'Sure: {"note":"A <b>touch</b> wider.","changes":{"shape":{"shoulders":0.25,"evil":4},"measures":{"waist":{"to":82}},"look":{"top":"javascript:1"}}}' }; } }; } );
		await p.goto( `${ url }studio.html` ); await p.waitForFunction( 'window.__studio', null, { timeout: 90000 } ); await p.evaluate( async () => { await window.__studio.approve( 'previews' ); } ); await idle( p );
		await p.evaluate( () => window.__studio.think( 'body', 'a little wider please' ) ); const o = await p.evaluate( () => [ window.__studio.S.recipe, window.__studio.viewer.a.measure().waist, window.__studio.S.log.body.at( - 1 ), document.querySelector( '[data-id=body] .log b' ), window.__asked.o ] );
		t( o[ 0 ].shape.shoulders === 0.25 && ! ( 'evil' in o[ 0 ].shape ) && o[ 0 ].look.top[ 0 ] === '#', 'only known settings are taken from the answer' ); t( Math.abs( o[ 1 ] - 82 ) < 0.6, 'a named number is met on the tape' ); t( o[ 2 ].by === 'Claude' && /Measured: /.test( o[ 2 ].text ) && ! o[ 3 ], 'the reply is plain text with measured results' );
		await p.evaluate( () => window.__studio.think( 'body', 'BREAK narrower hips' ) ); t( await p.evaluate( () => window.__studio.S.recipe.shape.hips < 0 ), 'an unreadable answer falls back to the phrase reader' ); await p.evaluate( () => window.__studio.think( 'body', 'DENY bigger arms' ) ); t( await p.evaluate( () => window.__studio.S.recipe.shape.arms > 0 && window.__studio.agent.name === 'Phrase reader' ), 'declined permission falls back quietly' ); await p.close();

	},
	// what the film renderer is given: cables and plates move by their vertices, so each cable end must stay on its part and the plates must rise with their carriage
	async film() {

		const q = await b.newPage( { viewport: { width: 64, height: 64 } } ); await q.goto( `${ url }film-dump.html` ); await q.waitForFunction( 'window.dump', null, { timeout: 90000 } );
		for ( const who of [ 'female', 'male' ] ) {

			const c = await q.evaluate( async ( who ) => { const { Athlete } = await import( '/src/humans/athlete.js' ), A = await Athlete.load( who, { tier: 'low' } ), o = []; for ( const form of [ {}, { lean: 10 } ] ) { await A.apply( { who, exercise: 'pulldown', form } ); o.push( A.perf.press.clearance() ); } return o; }, who );
			t( c[ 0 ] > 0.01, `pulldown, ${ who }: the bar passes ${ ( c[ 0 ] * 1000 ).toFixed( 0 ) } mm in front of the face` ); t( c[ 1 ] < 0, `pulldown, ${ who }: sitting too upright is caught` );

		}
		const p = await b.newPage( { viewport: { width: 64, height: 64 } } ); await p.goto( `${ url }film-dump.html` ); await p.waitForFunction( 'window.dump', null, { timeout: 90000 } );
		for ( const [ who, exercise ] of [ [ 'female', 'pulldown' ], [ 'male', 'press' ] ] ) {

			const r = await p.evaluate( async ( recipe ) => {

				const d = await window.dump( { recipe, fps: 15 } ), f32 = ( t ) => new Float32Array( Uint8Array.from( atob( t ), ( c ) => c.charCodeAt( 0 ) ).buffer ), F = d.frames;
				const at = ( m, v ) => [ 0, 1, 2 ].map( ( k ) => m[ k ] * v[ 0 ] + m[ 4 + k ] * v[ 1 ] + m[ 8 + k ] * v[ 2 ] + m[ 12 + k ] );
				const into = ( m, w ) => { const q = [ 0, 1, 2 ].map( ( k ) => w[ k ] - m[ 12 + k ] ), l = m[ 0 ] ** 2 + m[ 1 ] ** 2 + m[ 2 ] ** 2; return [ 0, 4, 8 ].map( ( c ) => ( m[ c ] * q[ 0 ] + m[ c + 1 ] * q[ 1 ] + m[ c + 2 ] * q[ 2 ] ) / l ); };
				const spread = ( P ) => Math.max( ...P.map( ( v ) => Math.hypot( ...v.map( ( x, k ) => x - P[ 0 ][ k ] ) ) ) );
				const j = d.bends.findIndex( ( i ) => d.mats[ i ][ 0 ] === 'cable' ), M = d.base[ d.bends[ j ] ], ends = [ 0, 1 ].map( ( e ) => F.flatMap( ( f, n ) => { if ( typeof f.b[ j ] !== 'string' ) return []; const a = f32( f.b[ j ] ), c = [ 0, 0, 0 ]; for ( let q = 0; q < 12; q ++ ) for ( let k = 0; k < 3; k ++ ) c[ k ] += a[ ( e ? a.length - 39 : 0 ) + q * 3 + k ] / 12; return [ [ n, at( M, c ) ] ]; } ) );
				const slip = ends.map( ( E ) => { const still = spread( E.map( ( x ) => x[ 1 ] ) ); return { still, off: Math.min( still, ...d.moving.map( ( _, k ) => spread( E.map( ( [ n, w ] ) => into( F[ n ].m[ k ], w ) ) ) ) ) }; } );
				const rise = d.bends.flatMap( ( _, k ) => k === j ? [] : [ F.map( ( f ) => f.b[ k ]?.[ 1 ] ?? 0 ) ] ), carriage = Math.min( ...rise.flatMap( ( y ) => d.moving.map( ( _, k ) => Math.max( ...F.map( ( f, n ) => Math.abs( f.m[ k ][ 13 ] - F[ 0 ].m[ k ][ 13 ] - y[ n ] + y[ 0 ] ) ) ) ) ) );
				return { slip, lift: rise.map( ( y ) => Math.max( ...y ) - Math.min( ...y ) ), carriage, n: F.length };

			}, { who, exercise } );
			t( r.slip.every( ( e ) => e.off < 0.0015 ) && r.slip.some( ( e ) => e.still > 0.2 ), `${ exercise } film: both cable ends stay attached (${ r.slip.map( ( e ) => ( e.off * 1000 ).toFixed( 1 ) ).join( ', ' ) } mm)` );
			t( r.lift.length === 4 && r.lift.every( ( y ) => y > 0.25 && Math.abs( y - r.lift[ 0 ] ) < 1e-3 ) && r.carriage < 0.0015, `${ exercise } film: the chosen plates rise with the carriage (${ ( r.lift[ 0 ] * 100 ).toFixed( 0 ) } cm)` );

		}

	},
	async flow() {

		const p = await open(), st = () => p.evaluate( () => window.__studio.S.status ), rec = () => p.evaluate( () => JSON.stringify( window.__studio.S.recipe ) ); await p.click( '#w-new' ); await p.waitForTimeout( 1400 );
		await p.fill( '#brief', '186 cm, navy tee' ); await p.click( '[data-do=start]' ); await p.waitForTimeout( 300 ); await idle( p ); t( ( await st() ).previews === 'review', 'the brief leads to ten views for review' ); t( await p.locator( '.thumb' ).count() === 10, 'ten views' );
		await p.evaluate( () => window.__studio.approve( 'previews' ) ); await idle( p ); const s1 = await st(); t( [ 'body', 'head', 'hair', 'kit', 'form' ].every( ( k ) => s1[ k ] === 'review' ), 'five stages open together' ); t( s1.fitting === 'locked', 'fitting waits for all five' );
		const r0 = await rec(); await p.evaluate( () => window.__studio.think( 'body', 'broader shoulders' ) ); const r1 = await rec(); t( r0 !== r1, 'a message changes the recipe' ); await p.click( '[data-do=undo]' ); await p.waitForTimeout( 300 ); await idle( p ); t( await rec() === r0, 'undo' ); await p.click( '[data-do=redo]' ); await p.waitForTimeout( 300 ); await idle( p ); t( await rec() === r1, 'redo' );
		for ( const k of [ 'body', 'head', 'hair', 'kit', 'form' ] ) await p.evaluate( ( k ) => window.__studio.approve( k ), k ); await idle( p ); t( ( await st() ).fitting === 'review', 'fitting opens after five approvals' );
		await p.evaluate( () => window.__studio.think( 'head', 'stronger jaw' ) ); const s2 = await st(); t( s2.head === 'review' && s2.fitting === 'locked' && s2.body === 'approved', 'an edit reopens only its own stage and the fitting' );
		await p.evaluate( () => window.__studio.approve( 'head' ) ); await idle( p ); await p.evaluate( () => window.__studio.approve( 'fitting' ) ); t( ( await st() ).result === 'review', 'the result opens' );
		const ref = () => p.evaluate( () => { const c = document.querySelector( '[data-id=head] [data-ref] canvas' ), d = c?.getContext( '2d' ).getImageData( 0, 0, c.width, c.height ).data; if ( ! d ) return null; let h = 0, v = new Set(); for ( let i = 0; i < d.length; i += 404 ) { h = ( h * 31 + d[ i ] ) | 0; v.add( d[ i ] ); } return [ h, v.size ]; } );
		const his = await ref(); t( his?.[ 1 ] > 30, 'the approved view is a picture' ); await p.click( '#crumbs [data-go=ideation]' ); await p.click( '[data-who=female]' ); await p.waitForTimeout( 500 ); await idle( p ); await p.evaluate( () => window.__studio.approve( 'previews' ) ); await idle( p ); const hers = await ref(); t( hers?.[ 1 ] > 30 && hers[ 0 ] !== his[ 0 ], 'a new person gets their own approved view' );
		for ( let k = 0; k < 2; k ++ ) { await p.click( '[data-do=undo]' ); await p.waitForTimeout( 500 ); await idle( p ); } t( await p.evaluate( () => window.__studio.S.recipe.who ) === 'male' && ( await ref() )?.[ 0 ] === his[ 0 ], 'undo brings back the first person and their approved view' );
		const back = await p.evaluate( async () => { const s = window.__studio, f = JSON.parse( localStorage.getItem( 'gym3d-studio' ) ), a = JSON.stringify( s.S.recipe ); await s.load( f ); return [ a === JSON.stringify( s.S.recipe ), s.S.status.result ]; } ); t( back[ 0 ] && back[ 1 ] !== 'locked', 'saved project reopens where it was' );
		const hostile = await p.evaluate( async () => { const s = window.__studio; await s.load( { who: 'x', exercise: 'zz', name: '<img src=x onerror=window.__pwn=1>', shape: { waist: 99, nope: 'a' }, look: { top: 'url(evil)', skin: 9 }, load: - 4 } ); return [ window.__pwn, s.S.recipe ]; } ); t( ! hostile[ 0 ] && hostile[ 1 ].who === 'male' && hostile[ 1 ].look.top[ 0 ] === '#' && hostile[ 1 ].look.skin === 1, 'a broken or hostile file is made safe' ); await p.close();

	},
};
if ( process.env.SERIAL ) for ( const [ k, f ] of Object.entries( jobs ) ) { if ( only && ! only.split( ',' ).includes( k ) ) continue; try { await f(); } catch ( e ) { t( false, `${ k }: ${ e.message.split( '\n' )[ 0 ] }` ); } } else await Promise.all( Object.entries( jobs ).filter( ( [ k ] ) => ! only || only.split( ',' ).includes( k ) ).map( async ( [ k, f ] ) => { try { await f(); } catch ( e ) { t( false, `${ k }: ${ e.message.split( '\n' )[ 0 ] }` ); } } ) );
console.log( `${ n - bad } of ${ n } studio checks pass` ); await b.close(); process.exit( bad ? 1 : 0 );
