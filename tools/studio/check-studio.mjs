#!/usr/bin/env node
// Holds the studio to its promises, in a real browser.   node tools/studio/check-studio.mjs http://localhost:5173/ [chromium] [language|bodies|motion|claude|film|flow|library|styles|typing|people|backgrounds|backdrop|shoes|hands]
//   library   every atlas exercise in the studio, on both people, passes its form checks; on a far-changed body it must solve, and any standard that body cannot meet on that equipment is listed as a note, as the form card shows it (SHARD=1/4 takes every fourth)
//   hands     every exercise, on both people: the soft skin, contact shade and living fingers of the atlas run in the studio too, and the first and last shape are on at the ends of the rep
//             (SHARD=1/4 takes every fourth, ONLY=squat,press names them)
//   styles    every ready-made hairstyle grows from the scalp and leaves the face free; every preset is recognised, and undone in one step
//   shoes     every shoe, on both people: stands on the ground, passes the form checks, rolls from heel to big toe in the run, is asked for in words, undone and saved
//   typing    words with spaces in them can be typed everywhere, and pick an exercise
//   backgrounds  every ready-made background builds, stands clear of the athlete and the equipment of every exercise from both angles, is undone in one step, saved, reopened and
//             sends nothing back for review (SHARD=1/4 takes every fourth exercise)
//   backdrop  choosing one by hand and in words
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
// Hands with no equipment under them, so no contact shade to look for: palms together or crossed, on the lifter's own body, folded over an edge, fists on a mat, one hand over the other.
const BARE = { tree: 'LR', frontsquat: 'LR', curlup: 'LR', squatraise: 'LR', birdsquare: 'L', hipmarch: 'LR', plank: 'LR', pallof: 'R', chop: 'R' };
const jobs = {
	async backgrounds() {

		const [ k, of ] = ( process.env.SHARD ?? '1/1' ).split( '/' ).map( Number ), p = await open();
		const far = await p.evaluate( async ( [ k, of ] ) => {

			const st = window.__studio, v = st.viewer, { SCENES, SETS, TONES } = await import( '/src/humans/sets.js' ), { EXERCISES } = await import( '/src/humans/library.js' ), { VIEWS } = await import( '/src/studio/viewer.js' ), out = [], front = {}, Q = v.cam.position.clone(), I = v.cam.matrixWorld.clone(), c = document.createElement( 'canvas' ); c.width = 60; c.height = 72;
			const points = ( o, f, step ) => o.traverseVisible( ( m ) => { const a = m.isMesh && m.geometry?.attributes.position; if ( ! a ) return; for ( let k = 0; k < ( m.isInstancedMesh ? m.count : 1 ); k ++ ) { if ( m.isInstancedMesh ) m.getMatrixAt( k, I ); for ( let i = 0; i < a.count; i += step ) { m.getVertexPosition( i, Q ); if ( m.isInstancedMesh ) Q.applyMatrix4( I ); m.localToWorld( Q ); f( Q, m ); } } } );
			// how far forward each scene comes; what lies flat on the floor is walked on, not run into
			for ( const scene of Object.keys( SCENES ) ) for ( const tier of [ 'high' ] ) { v.tier = tier; await v.backdrop( { scene, colour: 'noir' }, 'KAI' ); if ( ! v.scenery ) continue; const g = v.scenery; g.position.set( 0, 0, 0 ); g.rotation.y = 0; g.updateMatrixWorld( true ); let z = - 99; points( g, ( q ) => { if ( q.y > 0.06 && Math.abs( q.x ) < 1.6 ) z = Math.max( z, q.z ); }, 1 ); front[ scene ] = z; }
			let n = 0, most = 9, at = '';
			for ( const [ i, exercise ] of Object.keys( EXERCISES ).entries() ) if ( i % of === k - 1 ) for ( const who of [ 'male' ] ) { await v.apply( { who, exercise, shape: {}, set: { scene: 'studio' } } ); for ( const view of [ 'form-front', 'form-left' ] ) { v.draw( c, view, { dt: 0 } ); const s = VIEWS[ view ]( v.a ), sn = Math.sin( s.az ), cs = Math.cos( s.az ); let back = 9; const see = ( q ) => { const x = q.x - s.at.x, z = q.z - s.at.z, lx = cs * x - sn * z, lz = sn * x + cs * z; if ( q.y < 2.6 && Math.abs( lx ) < 1.6 ) if ( lz < back ) back = lz; }; v.a.group.updateMatrixWorld( true ); points( v.a.group, see, 23 ); const room = back + v.behind( s ) + v.scenery.userData.front; n ++; if ( room < most ) { most = room; at = `${ exercise } ${ view }`; } if ( room < 0.03 ) out.push( `${ who } ${ exercise } ${ view }: ${ ( room * 100 ).toFixed( 0 ) } cm` ); } }
			const looks = {}; for ( const [ key, x ] of k === 1 ? Object.entries( SETS ) : [] ) { await v.apply( { who: 'female', exercise: 'pulldown', shape: {}, name: 'Nova', set: x.set } ); const b = document.createElement( 'canvas' ); b.width = 120; b.height = 144; v.draw( b, 'form-front', { dt: 0 } ); const d = b.getContext( '2d' ).getImageData( 0, 0, 120, 60 ).data; let h = 0; for ( let i = 0; i < d.length; i += 40 ) h = ( h * 31 + ( d[ i ] >> 3 ) * 7 + ( d[ i + 1 ] >> 3 ) * 3 + ( d[ i + 2 ] >> 3 ) ) | 0; looks[ key ] = h; }
			return { out, n, front, most, at, same: Object.keys( looks ).length - new Set( Object.values( looks ) ).size, tones: Object.values( TONES ).every( ( w ) => Object.values( w ).every( ( q ) => q !== undefined && q === q ) ) };

		}, [ k, of ] );
		console.log( `     scenes begin ${ Object.entries( far.front ).map( ( [ s, z ] ) => `${ s } ${ ( - z ).toFixed( 2 ) }` ).join( ', ' ) } m behind; ${ far.n } views, least room ${ ( far.most * 100 ).toFixed( 0 ) } cm (${ far.at })` );
		t( far.n > 0 && ! far.out.length, `scenery runs into ${ far.out.join( '; ' ) }` ); t( ! far.same, 'two ready-made backgrounds look the same' ); t( far.tones, 'a colour lacks a tone' ); await p.close();

	},
	async backdrop() { // the picker, as a person uses it

		const p = await open();
		const S = ( e ) => p.evaluate( `JSON.stringify( window.__studio.S.${ e } )` ), pick = async ( kind, to ) => { await p.evaluate( ( q ) => document.querySelector( q ).click(), `[data-set="${ kind }"][data-to="${ to }"]` ); await idle( p ); };
		await p.click( '#w-new' ); await p.waitForTimeout( 600 ); await p.evaluate( () => window.__studio.load( { who: 'male', exercise: 'squat' } ) ); await idle( p ); t( await S( 'recipe.set' ) === '{}', 'a recipe from before keeps the usual background' );
		await p.evaluate( () => document.querySelector( '[data-do=start]' ).click() ); await p.waitForFunction( () => window.__studio.S.status.previews === 'review', null, { timeout: 90000 } ); await p.evaluate( () => window.__studio.approve( 'previews' ) ); await idle( p ); await p.evaluate( () => window.__studio.approve( 'body' ) ); await idle( p );
		t( await p.evaluate( () => !! document.querySelector( '[data-id=form] [data-ref] :is( video, canvas )' ) ), 'the approved view stands beside the movement at first' ); const was = await S( 'status' );
		await p.evaluate( () => document.querySelector( '#tools [data-do=backdrop]' ).click() ); await pick( 'all', 'roof' ); t( await S( 'recipe.set' ) === '{"colour":"midnight","scene":"roof"}' && await S( 'approved.set' ) === await S( 'recipe.set' ), 'one tap sets the rooftop on both sides' ); t( await p.evaluate( () => document.querySelector( '[data-set=all][data-to=roof]' ).getAttribute( 'aria-pressed' ) === 'true' ), 'the chosen one is marked' );
		await pick( 'scene', 'arches' ); await pick( 'colour', 'lilac' ); t( await S( 'recipe.set' ) === '{"colour":"lilac","scene":"arches"}', 'scene and colour apart' ); await pick( 'scene', 'word' ); await pick( 'word', 'own' ); await p.focus( '#setword' ); await p.keyboard.type( 'go! 4 big', { delay: 30 } ); await idle( p ); t( JSON.parse( await S( 'recipe.set' ) ).text === 'GO BIG', `own word: ${ await S( 'recipe.set' ) }` );
		await p.evaluate( () => document.querySelector( '#dialog [data-x]' ).click() ); await p.waitForTimeout( 1500 ); await idle( p ); t( await S( 'status' ) === was, 'a background sends nothing back for review' ); t( await p.evaluate( () => ! document.querySelector( '[data-id=form] figure video' ) ), 'the film gives way to the chosen background' );
		await p.evaluate( () => document.querySelector( '[data-do=undo]' ).click() ); await p.waitForTimeout( 400 ); await idle( p ); t( JSON.parse( await S( 'recipe.set' ) ).text === undefined, 'a typed word is undone in one step' );
		const saved = await p.evaluate( () => localStorage.getItem( 'gym3d-studio' ) ); await p.evaluate( ( j ) => window.__studio.load( JSON.parse( j ) ), saved ); await idle( p ); t( JSON.parse( await S( 'recipe.set' ) ).colour === 'lilac', 'reopened with its background' );
		await p.evaluate( () => window.__studio.load( { who: 'male', exercise: 'squat', set: { colour: '__proto__', scene: 'moon', word: 'own', text: '<b>é 9' } } ) ); await idle( p ); t( await S( 'recipe.set' ) === '{"word":"own","text":"BE"}', `unknown parts are dropped: ${ await S( 'recipe.set' ) }` );
		await p.evaluate( () => window.__studio.think( 'body', 'put him on a rooftop at night, broader shoulders' ) ); await idle( p ); t( JSON.parse( await S( 'recipe.set' ) ).scene === 'roof' && JSON.parse( await S( 'recipe.shape' ) ).shoulders > 0, 'asked for in words, with an edit beside it' ); await p.close();

	},
	async shoes() {

		await Promise.all( [ 'male', 'female' ].map( async ( who ) => {

			const p = await open(), r = await p.evaluate( async ( who ) => {

				const v = window.__studio.viewer, { SHOES } = await import( '/src/humans/shoes.js' ), { footing, through } = await import( '/src/atlas/footing.js' ), out = [];
				for ( const shoeCut of Object.keys( SHOES ) ) for ( const exercise of [ 'airsquat', 'heelraise', 'squatjump', 'run' ] ) {

					await v.apply( { who, exercise, look: { shoeCut }, shape: {} } ); const e = v.a.lift, T = through( e, 0, exercise === 'run' ? 40 : 10 ), bad = v.a.report.list.filter( ( q ) => ! q.ok ).map( ( q ) => `${ q.label ?? q.name } ${ q.value }` ); e.solve( { p: 0, effort: 0 } ); const up = [ 0, 1 ].map( ( i ) => footing( e, i ).up * 1000 );
					const o = { shoeCut, exercise, bad, up, worn: v.a.editor.shoe ?? v.a.human.shoe, blank: ! T[ 0 ].down }; if ( exercise === 'run' ) for ( const f of T ) { const first = ( j ) => { const n = f.rows[ j ].length, k0 = Math.round( ( f.from ?? 0 ) * n ); for ( let k = 0; k < n; k ++ ) if ( f.rows[ j ][ ( k0 + k ) % n ] > 0.5 ) return k; return 99; }; ( o.roll ??= [] ).push( [ first( 0 ), first( 2 ), first( 4 ), first( 6 ), f.last?.includes( 't1' ) ] ); } out.push( o );

				}
				return out;

			}, who );
			for ( const o of r ) { const id = `${ who } ${ o.shoeCut } ${ o.exercise }`; t( ! o.bad.length, `${ id }: ${ o.bad.join( ', ' ) }` ); if ( o.exercise !== 'run' ) t( o.up.every( ( y ) => Math.abs( y ) < 3 ), `${ id }: soles ${ o.up.map( ( y ) => y.toFixed( 1 ) ) } mm from the ground` ); t( ! o.blank, `${ id }: never touches the ground` ); for ( const q of o.roll ?? [] ) t( q[ 0 ] <= q[ 1 ] && q[ 1 ] <= q[ 2 ] && q[ 2 ] <= q[ 3 ] && q[ 4 ], `${ id }: heel, outer ball, inner ball, big toe down at steps ${ q.slice( 0, 4 ) }; big toe last off: ${ q[ 4 ] }` ); }
			if ( who === 'male' ) {

				for ( const [ words, k ] of Object.entries( { 'barefoot shoes': 'barefoot', 'bare feet': 'bare', 'toe shoes': 'toes', 'cushioned running shoes': 'trainer', 'carbon racers': 'racer', 'lifting shoes': 'lifter', 'basketball shoes': 'court', 'gym shoes': 'cross', 'trail shoes': 'trail' } ) ) { const o = await p.evaluate( ( w ) => window.__studio.read( w, 'kit', window.__studio.S.recipe ), words ); t( o?.look?.shoeCut === k, `“${ words }” gives ${ JSON.stringify( o?.look ) }` ); }
				const laces = await p.evaluate( () => window.__studio.read( 'red laces', 'kit', window.__studio.S.recipe ) ); t( laces?.look?.lace && ! laces.look.shoe, `“red laces” gives ${ JSON.stringify( laces?.look ) }` );
				await p.evaluate( () => window.__studio.load( { who: 'male', exercise: 'squat', look: { shoeCut: 'racer', lace: '#d8622a' } } ) ); await idle( p ); await p.evaluate( () => window.__studio.think( 'kit', 'blue racing shoes' ) ); await idle( p ); await p.waitForTimeout( 1200 ); const saved = await p.evaluate( () => localStorage.getItem( 'gym3d-studio' ) ); await p.evaluate( ( j ) => window.__studio.load( JSON.parse( j ) ), saved ); await idle( p ); t( await p.evaluate( () => window.__studio.S.recipe.look.shoeCut ) === 'racer', 'reopened in the same shoes' );
				await p.evaluate( () => window.__studio.load( { who: 'male', exercise: 'squat', look: { shoeCut: 'clogs' } } ) ); await idle( p ); t( await p.evaluate( () => window.__studio.S.recipe.look.shoeCut ) === 'bare', 'an unknown shoe becomes the usual one: bare feet' );

			}
			await p.close();

		} ) );

	},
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
	async hands() {

		const [ shard, of ] = ( process.env.SHARD ?? '1/1' ).split( '/' ).map( Number ), pick = process.env.ONLY?.split( ',' ); await Promise.all( [ 'male', 'female' ].map( async ( who ) => {

			const p = await open(), keys = await p.evaluate( async () => Object.keys( ( await import( '/src/humans/library.js' ) ).EXERCISES ) ); t( keys.length > 270, `${ keys.length } exercises in the studio` );
			for ( const [ i, exercise ] of keys.entries() ) { if ( pick ? ! pick.includes( exercise ) : i % of !== shard - 1 ) continue; const r = await p.evaluate( async ( [ who, exercise, bare ] ) => {

				const v = window.__studio.viewer, { touchOf } = await import( '/src/atlas/flesh.js' ); await v.apply( { who, exercise } ); const a = v.a, H = a.human, M = a.lift; await a.shaped; const out = [], W = () => Array.from( { length: 16 }, ( _, k ) => { const q = H.morphs[ `c${ k }` ]?.[ 0 ]; return q ? q[ 0 ].morphTargetInfluences[ q[ 1 ] ] : 0; } );
				if ( ! H.marks || H.ease !== 1 ) return [ 'no live shapes' ]; const n = H.marks.n, end = H.marks.cyc ? 0 : n - 1; a.hold( 0 ); if ( W()[ 0 ] < 0.999 ) out.push( 'the first shape is not on at the start' ); a.hold( 1 ); if ( W()[ end ] < 0.999 ) out.push( `the last shape is not on at the end: ${ W().slice( 0, n ).map( ( x ) => x.toFixed( 1 ) ) }` );
				const near = [ false, false ], shade = [ false, false ]; for ( const u of [ 0, 0.25, 0.5, 0.75, 1 ] ) { a.hold( u ); touchOf( M ).forEach( ( q, i ) => { if ( q ) near[ i ] = true; if ( H.shade?.on?.[ i ]?.ok ) shade[ i ] = true; } ); }
				const names = H.pose.names; for ( const i of [ 0, 1 ] ) if ( near[ i ] ) { let most = 0; const s = i ? 'R' : 'L'; for ( let k = 0; k < n; k ++ ) for ( const [ m, at ] of H.morphs[ `c${ k }` ] ?? [] ) { const g = m.geometry, I = g.attributes.skinIndex, d = g.morphAttributes.position[ at ], own = m.userData.hand ??= Array.from( { length: I.count }, ( _, q ) => { const b = names[ I.getX( q ) ] ?? ''; return /^(finger|metacarpal|wrist)/.test( b ) ? b.slice( - 1 ) : ''; } ); own.forEach( ( b, q ) => { if ( b === s ) most = Math.max( most, Math.hypot( d.getX( q ), d.getY( q ), d.getZ( q ) ) ); } ); } if ( most * 1000 < 0.3 ) out.push( `${ s } hand: skin does not give (${ ( most * 1000 ).toFixed( 2 ) } mm)` ); if ( ! shade[ i ] && ! ( bare?.includes( s ) ) ) out.push( `${ s } hand: no contact shade` ); }
				let life = 0; for ( let k = 0; k < 60; k ++ ) { a.update( 1 / 20, null ); const L = M.life; if ( L ) life = Math.max( life, ...[ L.hold, L.free ].flat( 4 ).map( ( x ) => Math.abs( x ) ) ); } if ( ! ( life > 0.2 ) ) out.push( 'the hands are lifeless' ); return out;

			}, [ who, exercise, BARE[ exercise ] ] ).catch( ( e ) => [ e.message.slice( 0, 200 ) ] ); t( ! r.length, `${ who } ${ exercise }: ${ r.join( '; ' ) || 'soft, shaded and living hands' }` ); }
			await p.close();

		} ) );

	},
	async library() {

		const [ shard, of ] = ( process.env.SHARD ?? '1/1' ).split( '/' ).map( Number ); await Promise.all( [ 'male', 'female' ].map( async ( who ) => {

			const p = await open(), keys = await p.evaluate( async () => { const { EXERCISES } = await import( '/src/humans/library.js' ); return Object.keys( EXERCISES ).filter( ( k ) => EXERCISES[ k ].move ); } ); t( keys.length > 80, `${ keys.length } atlas exercises in the studio` );
			for ( const [ i, exercise ] of keys.entries() ) { if ( i % of !== shard - 1 ) continue; const r = await p.evaluate( async ( [ who, exercise, i ] ) => {

				const v = window.__studio.viewer, o = []; for ( const shape of [ {}, [ { height: 0.8, legLength: 0.4 }, { height: - 0.7 }, { muscle: 0.8, shoulders: 0.5, arms: 0.6 }, { weight: 0.7, waist: 0.4 } ][ i % 4 ] ] ) { try { await v.apply( { who, exercise, shape } ); const a = v.a; for ( let k = 0; k < 40; k ++ ) a.update( 0.1, null ); const bad = a.human.pose.p.some( ( q ) => ! Number.isFinite( q.x + q.y + q.z ) ), f = a.fr; o.push( [ JSON.stringify( shape ), a.report.list.filter( ( c ) => ! c.ok ).map( ( c ) => `${ c.name } ${ c.value }` ), bad || ! ( f.h > 0.3 && f.h < 3.2 ) ] ); } catch ( e ) { o.push( [ JSON.stringify( shape ), [ e.message ], true ] ); } } return o;

			}, [ who, exercise, i ] ); for ( const [ s, f, broken ] of r ) if ( s !== '{}' && f.length && ! broken ) console.log( `note ${ who } ${ exercise } ${ s }: ${ f.join( '; ' ) }` ); else t( ! f.length && ! broken, `${ who } ${ exercise } ${ s }: ${ f.join( '; ' ) || ( broken ? 'broken pose' : 'form' ) }` ); }
			if ( shard === 1 ) { const s = await p.evaluate( async ( who ) => { const v = window.__studio.viewer; await v.apply( { who, exercise: 'squat' } ); await v.apply( { who, exercise: 'pushup' } ); await v.a.shaped; const on = v.a.human.ease, c = v.a.human.morphs.c0?.length ?? 0; await v.apply( { who, exercise: 'press' } ); return [ on, c, v.a.human.morphs.c0?.length ?? 0, v.a.human.ease, v.a.report.list.every( ( q ) => q.ok ) ]; }, who ); t( s[ 0 ] === 1 && s[ 1 ] > 0 && s[ 2 ] > 0 && s[ 3 ] === 1 && s[ 4 ], `${ who }: muscle and cloth shapes follow from lift to atlas exercise and back (${ s })` ); }
			await p.close();

		} ) );

	},
	async styles() {

		const p = await open(); for ( const who of [ 'male', 'female' ] ) {

			const r = await p.evaluate( async ( who ) => {

				const s = window.__studio, { STYLES } = await import( '/src/humans/hairstyles.js' ), o = []; for ( const style of Object.keys( STYLES[ who ] ) ) for ( const length of [ 0.4, 1, 1.7 ] ) {

					await s.viewer.apply( { who, exercise: 'squat', look: { style, length } } ); const H = s.viewer.a.human, h = H.hair, m = h.main, a = m.tex.image.data, b = h.baked, e = H.pose.r( 'eye.L' ).clone().sub( H.pose.r( 'head' ) ), P = ( i, k ) => [ 0, 1, 2 ].map( ( c ) => m.lo[ c ] + a[ ( i * m.k + k ) * 4 + c ] / 65535 * ( m.hi[ c ] - m.lo[ c ] ) ); let off = 0, face = 0, far = 0, n = 0;
					for ( let i = 0; i < m.n; i += 23 ) { const q = P( i, 0 ); off = Math.max( off, Math.hypot( ...q.map( ( v, c ) => v - ( b.lo[ c ] + b.src[ i * m.k * 4 + c ] / 65535 * ( b.hi[ c ] - b.lo[ c ] ) ) ) ) ); for ( let k = 1; k < m.k; k ++ ) { const x = P( i, k ); n ++; if ( Math.abs( x[ 0 ] ) < 0.045 && x[ 1 ] < e.y + 0.02 && x[ 1 ] > e.y - 0.09 && x[ 2 ] > e.z - 0.01 ) face ++; far = Math.max( far, Math.hypot( ...x.map( ( v, c ) => v - q[ c ] ) ) ); } } o.push( [ style, length, off * 1000, face / n, far, h.style ] );

				} return o;

			}, who ); for ( const [ s, l, off, face, far, on ] of r ) t( on === s && off < 0.5 && face < 0.002 && far < 0.45, `${ who } ${ s } at ${ l }: roots ${ off.toFixed( 2 ) } mm off the scalp, ${ ( face * 100 ).toFixed( 1 ) }% over the face, longest ${ ( far * 100 ).toFixed( 0 ) } cm` );
			const q = await p.evaluate( async ( who ) => {

				const s = window.__studio, L = await import( '/src/studio/presets.js' ), { STYLES } = await import( '/src/humans/hairstyles.js' ), { LOOK } = await import( '/src/humans/athlete.js' ), o = []; if ( s.S.recipe.who !== who ) { document.querySelector( `[data-who=${ who }]` ).click(); await new Promise( ( f ) => setTimeout( f, 300 ) ); while ( ! s.idle() ) await new Promise( ( f ) => setTimeout( f, 50 ) ); }
				const ctx = { who, sliders: s.viewer.a.editor.sliders, look: LOOK[ who ], tempo: { up: 1.2, hold: 0.4, down: 2.4, pause: 0.4 } }, known = new Set( ctx.sliders.map( ( x ) => x.key ) );
				for ( const [ kind, list ] of [ [ 'build', L.BUILDS ], [ 'face', L.FACES ], [ 'style', STYLES[ who ] ], [ 'kit', L.KITS ], [ 'tempo', L.TEMPOS ], [ 'look', L.LOOKS_ALL[ who ] ] ] ) for ( const k of Object.keys( list ) ) { const c = L.changeOf( kind, k, ctx ); await s.change( c, 'look' ); const on = Object.keys( list ).filter( ( j ) => L.isOn( kind, j, s.S.recipe, ctx ) ); o.push( [ `${ kind } ${ k }`, on.length === 1 && on[ 0 ] === k && Object.keys( c.shape ?? {} ).every( ( x ) => known.has( x ) ), on.join() ] ); } return o;

			}, who ); for ( const [ n, ok, on ] of q ) t( ok, `${ who } ${ n } is set and shown as chosen (${ on })` );

		}
		const say = ( x, stage ) => p.evaluate( ( [ x, stage ] ) => window.__studio.read( x, stage, window.__studio.S.recipe, window.__studio.viewer.a.editor.sliders ), [ x, stage ] );
		for ( const [ x, stage, f ] of [ [ 'give her a braid', 'hair', ( o ) => o.look.style === 'braid' ], [ 'low ponytail and copper', 'hair', ( o ) => o.look.style === 'lowpony' && o.look.hair === '#8f4522' ], [ 'long bob', 'hair', ( o ) => o.look.style === 'lob' ], [ 'swimmer', 'body', ( o ) => o.shape.shoulders > 0.4 ], [ 'heart shaped face', 'head', ( o ) => o.shape.chinWidth < 0 ], [ 'mocha set', 'kit', ( o ) => o.look.top === '#7a5a48' ], [ 'Nova doing kettlebell swings', 'body', ( o ) => o.exercise === 'kbswing' ], [ 'front squat', 'body', ( o ) => o.exercise === 'frontsquat' ], [ 'heavier', 'body', ( o ) => ! o.exercise ] ] ) { const o = await say( x, stage ); t( o && f( o ), `“${ x }”: ${ JSON.stringify( o ) }` ); } await p.close();

	},
	/** Everybody the pickers and the dice can make: every garment on four bodies, every accessory, and strangers who still lift by the book. */
	async people() {

		const [ page, of ] = ( process.env.SHARD ?? '1/1' ).split( '/' ).map( Number ), whos = of === 1 ? [ 'male', 'female' ] : [ [ 'male', 'female' ][ ( page - 1 ) % 2 ] ];
		for ( const who of whos ) {

			const p = await open(); await p.evaluate( ( w ) => window.__studio.viewer.use( w ), who );
			const dress = await p.evaluate( async ( who ) => {

				const s = window.__studio, W = await import( '/src/humans/wardrobe.js' ), T = await import( '/src/humans/tailor.js' ), o = [], ends = [ {}, { weight: 0.95, stomach: 0.8, armSoft: 0.8, legSoft: 0.8 }, { weight: - 0.95, muscle: - 0.9, height: - 0.9 }, { muscle: 1, height: 0.9, shoulders: 0.9, thighs: 0.9 } ];
				for ( const f of [ 'topCut', 'bottomCut', 'sockCut' ] ) for ( const [ n, cut ] of Object.keys( W.optionsOf( f, who ) ).entries() ) {

					await s.viewer.apply( { who, exercise: 'airsquat', shape: ends[ n % 4 ], look: { [ f ]: cut } } ); const H = s.viewer.a.human, m = H.meshes[ T.SLOT[ who ][ f ] ], g = m.geometry, P = g.attributes.position.array, N = g.attributes.normal.array, off = g.userData.off; let bad = 0, thin = 9, big = 0; for ( let i = 0; i < P.length; i ++ ) if ( ! Number.isFinite( P[ i ] ) || ! Number.isFinite( N[ i ] ) ) bad ++;
					if ( cut !== 'own' ) for ( const v of off ) { thin = Math.min( thin, v ); big = Math.max( big, v ); } const sh = g.index.array; let long = 0; for ( let i = 0; i < sh.length; i += 3 ) for ( const [ a, b ] of [ [ 0, 1 ], [ 1, 2 ], [ 2, 0 ] ] ) { const x = sh[ i + a ] * 3, y = sh[ i + b ] * 3; long = Math.max( long, Math.hypot( P[ x ] - P[ y ], P[ x + 1 ] - P[ y + 1 ], P[ x + 2 ] - P[ y + 2 ] ) ); } o.push( [ `${ f } ${ cut }`, bad, cut === 'own' ? 1 : thin * 1000, big * 1000, long * 1000, P.length / 3 ] );

				} return o;

			}, who ); for ( const [ n, bad, thin, big, long, count ] of dress ) t( ! bad && thin > 0 && big < 160 && long < 90 && count > 300, `${ who } ${ n }: ${ count } points, ${ thin.toFixed( 1 ) } to ${ big.toFixed( 0 ) } mm off the skin, longest edge ${ long.toFixed( 0 ) } mm${ bad ? `, ${ bad } broken` : '' }` );
			const crowd = await p.evaluate( async ( who ) => {

				const s = window.__studio, W = await import( '/src/humans/wardrobe.js' ), L = await import( '/src/studio/presets.js' ), A = await import( '/src/humans/athlete.js' ); let q = 77; const rnd = () => { q = q * 16807 % 2147483647; return q / 2147483647; }, sl = s.viewer.a.editor.sliders, all = [], o = [], cards = [ 'body', 'head', 'hair', 'kit' ]; let odd = 0;
				for ( let i = 0; i < 500; i ++ ) { const c = L.someone( who, sl, cards, rnd ), r = A.complete( { who, ...c } ); for ( const k in c.look ) if ( r.look[ k ] !== c.look[ k ] ) odd ++; if ( c.shape.age < - 0.25 || Object.values( c.shape ).some( ( v ) => ! ( Math.abs( v ) <= 1 ) ) ) odd ++; all.push( JSON.stringify( [ r.shape, r.look ] ) ); }
				for ( const exercise of [ 'airsquat', 'pushup', 'curl', 'splitsquat', 'ohp', 'rdl', 'plank', 'bridge' ] ) { const c = L.someone( who, sl, cards, rnd ), t0 = performance.now(); await s.viewer.apply( { who, exercise, ...c } ); const a = s.viewer.a, bad = a.report.list.filter( ( x ) => ! x.ok ); o.push( [ exercise, bad.map( ( x ) => `${ x.name } ${ x.value }` ).join( '; ' ), performance.now() - t0, [ c.look.topCut, c.look.bottomCut, c.look.headwear ].join( ' ' ) ] ); }
				return { alike: all.length - new Set( all ).size, odd, o, n: W.variety( who ) };

			}, who ); t( ! crowd.alike && ! crowd.odd, `${ who }: 500 strangers, ${ crowd.alike } alike, ${ crowd.odd } out of range; the pickers alone make ${ crowd.n.toExponential( 1 ) } combinations` ); for ( const [ x, bad, ms, wear ] of crowd.o ) t( ! bad, `${ who } stranger, ${ x }, ${ wear }: ${ bad || 'all form checks pass' } (${ ms.toFixed( 0 ) } ms)` ); await p.close();

		}

	},
	async typing() {

		const p = await open(), words = 'make the waist a bit narrower', idle2 = () => idle( p ); await p.click( '#w-new' ); await p.waitForTimeout( 1400 );
		await p.click( '#exfind' ); await p.keyboard.type( 'split squat' ); t( await p.inputValue( '#exfind' ) === 'split squat', 'a space can be typed in the search' ); const hits = await p.locator( '#exlist button' ).allTextContents(); t( hits.length > 0 && hits.every( ( h ) => /split squat/i.test( h ) ), `search finds ${ hits }` );
		await p.locator( '#exlist button' ).first().click(); await idle2(); t( await p.evaluate( () => window.__studio.viewer.a.doing === window.__studio.S.recipe.exercise && window.__studio.S.recipe.exercise !== 'squat' ), 'the chosen exercise is on the floor' );
		await p.click( '#brief' ); await p.keyboard.type( words ); t( await p.inputValue( '#brief' ) === words, 'a space can be typed in the brief' ); await p.evaluate( () => { document.querySelector( '#brief' ).value = ''; return window.__studio.approve( 'previews' ); } ); await idle2();
		for ( const id of [ 'body', 'hair', 'form' ] ) { await p.evaluate( ( id ) => window.__studio.graph.focus( id, 0 ), id ); await p.waitForTimeout( 500 ); const q = `[data-id=${ id }] .ask textarea`; await p.click( q ); await p.keyboard.type( words ); t( await p.inputValue( q ) === words, `${ id }: “${ await p.inputValue( q ) }”` ); await p.fill( q, '' ); }
		await p.evaluate( () => window.__studio.graph.focus( 'hair', 0 ) ); await p.waitForTimeout( 500 ); const was = await p.evaluate( () => JSON.stringify( window.__studio.S.recipe ) ); await p.click( '[data-id=hair] [data-preset="style.fade"]' ); await p.waitForTimeout( 400 ); await idle2(); t( await p.evaluate( () => window.__studio.viewer.a.human.hair.style ) === 'fade' && await p.getAttribute( '[data-id=hair] [data-preset="style.fade"]', 'aria-pressed' ) === 'true', 'one tap changes the hairstyle' ); await p.click( '[data-do=undo]' ); await p.waitForTimeout( 400 ); await idle2(); t( await p.evaluate( () => JSON.stringify( window.__studio.S.recipe ) ) === was && await p.evaluate( () => window.__studio.viewer.a.human.hair.style ) === 'crop', 'and one undo takes it back' ); await p.close();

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
