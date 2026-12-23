// The studio: a brief becomes ten reference views, five stages are reviewed side by side, then fitted together and filmed.
import { Graph, NODES, BY } from './graph.js';
import { Viewer, TEN } from './viewer.js';
import { Agent, MEASURES, schema, read } from './agent.js';
import { complete, LOOK, TEMPO } from '../humans/athlete.js';
import { EXERCISES } from '../humans/exercises.js';

const FILMS = import.meta.glob( './films/*.mp4', { query: '?url', import: 'default', eager: true } ), POSTERS = import.meta.glob( './films/*.jpg', { query: '?url', import: 'default', eager: true } );
const film = ( r ) => FILMS[ `./films/${ r.who }-${ r.exercise }.mp4` ], poster = ( r ) => POSTERS[ `./films/${ r.who }-${ r.exercise }.jpg` ];
const $ = ( s, r = document ) => r.querySelector( s ), P = { bulb: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.500 1 2.500h6c0-1 .3-1.800 1-2.500A6 6 0 0 0 12 3z', grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', body: 'M12 3a2 2 0 1 1 0 4 2 2 0 0 1 0-4zM6 9l4 1v4l-1 7M18 9l-4 1v4l1 7M10 10h4M10 14h4', head: 'M12 3a6 6 0 0 0-6 6c0 5 3 9 6 9s6-4 6-9a6 6 0 0 0-6-6zM10 18v3M14 18v3', hair: 'M5 21c0-7-1-18 7-18s7 11 7 18M9 21c0-5 0-9 3-13 3 4 3 8 3 13', kit: 'M8 4l-5 4 2 4 3-1v9h8v-9l3 1 2-4-5-4c-1 2-7 2-8 0z', form: 'M3 12h3M18 12h3M6 8v8M18 8v8M9 6v12M15 6v12M9 12h6', fit: 'M4 12l5 5L20 6', star: 'M12 3l2.600 6 6.400.5-4.900 4.200 1.500 6.300L12 16.700 6.400 20l1.500-6.300L3 9.500 9.400 9z', reset: 'M4 12a8 8 0 1 1 2.500 5.800M4 19v-5h5', undo: 'M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3', redo: 'M15 14l5-5-5-5M20 9H10a6 6 0 0 0 0 12h3', save: 'M5 3h11l4 4v14H4V3zM8 3v6h7V3M8 21v-7h8v7', open: 'M3 6h6l2 2h10v11H3z', out: 'M12 3v12M7 8l5-5 5 5M4 15v5h16v-5', pause: 'M8 5v14M16 5v14', play: 'M7 4l13 8-13 8z', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', copy: 'M9 9h11v11H9zM5 15H4V4h11v1', gear: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2', lock: 'M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3', image: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15 9h.01', mic: 'M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM6 11a6 6 0 0 0 12 0M12 17v4', send: 'M4 12l16-8-6 16-3-7z', all: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5', x: 'M6 6l12 12M18 6L6 18', ok: 'M5 12l5 5L19 7' };
const icon = ( n ) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${ P[ n ] }"/></svg>`, esc = ( s ) => String( s ).replace( /[&<>"']/g, ( c ) => `&#${ c.charCodeAt( 0 ) };` );
const el = ( html ) => { const t = document.createElement( 'template' ); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const ICON = { ideation: 'bulb', previews: 'grid', body: 'body', head: 'head', hair: 'hair', kit: 'kit', form: 'form', fitting: 'fit', result: 'star' }, STATUS = { locked: 'Locked', ready: 'Ready', working: 'Working', review: 'Needs review', approved: 'Approved' }, FIVE = [ 'body', 'head', 'hair', 'kit', 'form' ];
const clone = ( o ) => JSON.parse( JSON.stringify( o ) ), GROUP = { body: 'body', head: 'face' };

// ---------------------------------------------------------------- state
const fresh = ( r = {} ) => ( { recipe: complete( r ), brief: '', status: Object.fromEntries( NODES.map( ( n ) => [ n.id, n.id === 'ideation' ? 'ready' : 'locked' ] ) ), approved: null, log: Object.fromEntries( NODES.map( ( n ) => [ n.id, [] ] ) ) } );
let S = fresh(), past = [], future = [], photos = [], refs = {}, base = null, paused = false, focus = null, live = null, cards = {}, viewer, agent, graph, ready = false, filming = true;
const ui = { angle: { body: 0, head: 0, hair: 0, kit: 0, form: 0 }, tab: {}, orbit: {} }, small = matchMedia( '(max-width: 860px)' ).matches || /iPhone|iPad|Android/.test( navigator.userAgent );
const mark = () => { past.push( snap() ); if ( past.length > 80 ) past.shift(); future = []; tools(); };
const store = () => { try { localStorage.setItem( 'gym3d-studio', JSON.stringify( file() ) ); } catch { /* storage may be blocked; Export still works */ } }, file = () => ( { app: 'gym3d-studio', ...S.recipe, studio: { brief: S.brief, status: S.status, approved: S.approved } } );
let tt; const toast = ( t ) => { const o = $( '#toast' ); o.textContent = t; o.classList.add( 'on' ); clearTimeout( tt ); tt = setTimeout( () => o.classList.remove( 'on' ), 2600 ); };
const say = ( id, text, by = 'Agent' ) => { S.log[ id ].push( { by, text, at: Date.now() } ); log( id ); }, setStatus = ( id, s ) => { S.status[ id ] = s; paint(); };

// ---------------------------------------------------------------- the model follows the recipe
let pending = null, busy = false; const dirty = new Set();
async function sync() { // coalesces fast slider moves: only the newest recipe is solved
	pending = S.recipe; if ( busy ) return busy; return busy = ( async () => { while ( pending ) { const r = pending; pending = null; await viewer.apply( r ); } FIVE.concat( 'result', 'fitting' ).forEach( ( id ) => dirty.add( id ) ); numbers(); busy = false; } )().catch( ( e ) => { busy = false; console.error( e ); toast( 'The model could not be updated. Undo the last change and try again.' ); } );
}
/** Merge changes in; returns a plain account of what really moved, measured on the mesh. */
async function change( c, stage ) {

	const before = { m: viewer.a.measure(), r: clone( S.recipe ) }, r = clone( S.recipe ), num = ( o ) => Object.fromEntries( Object.entries( o ?? {} ).filter( ( [ , v ] ) => Number.isFinite( v ) ) ); mark();
	if ( c.reset ) { if ( stage === 'form' ) { delete r.form; r.tempo = { ...TEMPO }; } else if ( GROUP[ stage ] ) for ( const s of viewer.a.editor.sliders ) { if ( s.group === GROUP[ stage ] ) delete r.shape[ s.key ]; } else { const L = LOOK[ r.who ]; for ( const k of stage === 'hair' ? [ 'hair', 'length' ] : [ 'top', 'bottom', 'shoe', 'socks' ] ) r.look[ k ] = L[ k ]; } }
	for ( const [ k, v ] of Object.entries( num( c.shape ) ) ) if ( viewer.a.editor.by[ k ] ) r.shape[ k ] = Math.min( 1, Math.max( - 1, v ) );
	r.look = { ...r.look, ...c.look }; r.form = { ...r.form, ...num( c.form ) }; r.tempo = { ...r.tempo, ...num( c.tempo ) }; if ( c.load !== undefined ) r.load = c.load;
	S.recipe = complete( r ); const notes = [];
	for ( const [ k, q ] of Object.entries( c.measures ?? {} ) ) { // walk the slider until the tape reads the number asked for

		const M = MEASURES[ k ]; if ( ! M || ! q ) continue; await viewer.queue; const e = viewer.a.editor, goal = Number.isFinite( q.to ) ? q.to : before.m[ k ] + q.by; if ( ! Number.isFinite( goal ) ) continue; let lo = - 1, hi = 1, x = 0;
		for ( let n = 0; n < 11; n ++ ) { x = ( lo + hi ) / 2; e.set( { ...S.recipe.shape, [ M[ 0 ] ]: x } ); if ( e.measure()[ k ] < goal ) lo = x; else hi = x; } S.recipe.shape[ M[ 0 ] ] = + x.toFixed( 3 ); viewer.a.sig = null;
		const got = e.measure()[ k ]; if ( Math.abs( got - goal ) > ( k === 'mass' ? 1 : 0.6 ) ) notes.push( `${ goal.toFixed( 0 ) } ${ M[ 1 ] } is outside this slider's range for this person; I stopped at ${ got.toFixed( 1 ) }.` );

	}
	await sync(); touched( stage ); const after = viewer.a.measure(), moved = [], name = { height: 'Height', chest: 'chest', waist: 'waist', hips: 'hips', thigh: 'thigh', calf: 'calf', arm: 'upper arm', shoulders: 'shoulder joints', mass: 'estimated mass' };
	for ( const k in name ) if ( Math.abs( after[ k ] - before.m[ k ] ) > ( k === 'mass' ? 0.4 : 0.25 ) ) moved.push( `${ name[ k ] } ${ before.m[ k ].toFixed( 1 ) } → ${ after[ k ].toFixed( 1 ) } ${ k === 'mass' ? 'kg' : 'cm' }` );
	for ( const s of viewer.a.editor.sliders ) { const a = before.r.shape[ s.key ] ?? 0, b = S.recipe.shape[ s.key ] ?? 0; if ( s.group === 'face' && Math.abs( a - b ) > 0.005 ) moved.push( `${ s.label.toLowerCase() } ${ sg( a ) } → ${ sg( b ) }` ); }
	for ( const [ k, f ] of Object.entries( EXERCISES[ S.recipe.exercise ].form ) ) if ( before.r.form[ k ] !== S.recipe.form[ k ] ) moved.push( `${ f.label.toLowerCase() } ${ + before.r.form[ k ].toFixed( 2 ) } → ${ + S.recipe.form[ k ].toFixed( 2 ) } ${ f.unit }` );
	for ( const k in TEMPO ) if ( before.r.tempo[ k ] !== S.recipe.tempo[ k ] ) moved.push( `${ { up: 'lifting', hold: 'top hold', down: 'lowering', pause: 'bottom pause' }[ k ] } ${ before.r.tempo[ k ].toFixed( 1 ) } → ${ S.recipe.tempo[ k ].toFixed( 1 ) } s` );
	if ( before.r.load !== S.recipe.load ) moved.push( `load ${ before.r.load } → ${ S.recipe.load } ${ EXERCISES[ S.recipe.exercise ].unit }` );
	for ( const k of [ 'skin', 'length' ] ) if ( before.r.look[ k ] !== S.recipe.look[ k ] ) moved.push( `${ k === 'skin' ? 'skin tone' : 'hair length' } ${ + before.r.look[ k ].toFixed( 2 ) } → ${ + S.recipe.look[ k ].toFixed( 2 ) }` );
	const cols = [ 'iris', 'hair', 'top', 'bottom', 'shoe', 'socks' ].filter( ( k ) => before.r.look[ k ] !== S.recipe.look[ k ] ); if ( cols.length ) moved.push( `new colour: ${ cols.map( ( k ) => k === 'shoe' ? 'shoes' : k ).join( ', ' ) }` );
	const bad = viewer.a.report.list.filter( ( q ) => ! q.ok ); if ( bad.length ) notes.push( `Form check to look at: ${ bad.map( ( q ) => `${ q.name.toLowerCase() } is ${ q.value } (${ q.target })` ).join( '; ' ) }.` );
	if ( ! moved.length ) past.pop(); store(); controls(); return { moved, notes };

}
const sg = ( v ) => ( v > 0 ? '+' : '' ) + Math.round( v * 100 );
/** An edit sends its stage, and everything after it, back for review. */
function touched( stage ) { if ( FIVE.includes( stage ) && S.status[ stage ] === 'approved' ) S.status[ stage ] = 'review'; if ( S.status.fitting !== 'locked' && FIVE.some( ( f ) => S.status[ f ] !== 'approved' ) ) S.status.fitting = S.status.result = 'locked'; paint(); tools(); }

// ---------------------------------------------------------------- the process
async function start() {

	if ( ! ready ) return; const text = $( '#brief' ).value.trim(); S.brief = text; mark(); setStatus( 'ideation', 'working' ); await sync(); say( 'ideation', text || 'No brief, start from the preset.', 'You' );
	if ( text || photos.length ) {

		const parts = await think( 'ideation', text || 'Set the general build, hair and clothing colours from the attached photos.', true );
		if ( ! parts ) say( 'ideation', `I could not turn that into settings, so ${ S.recipe.name } starts as the preset. You can change anything on the next cards.` );

	}
	if ( photos.length && ! ( agent.sample && ! agent.off ) ) say( 'ideation', 'Your photos are kept as side-by-side references on every card. Reading them automatically needs Claude, which is not available here.' );
	setStatus( 'ideation', 'approved' ); render( 'ideation' ); await previews(); graph.focus( 'previews' );

}
async function previews() {

	setStatus( 'previews', 'working' ); await sync(); await tick(); refs = {}; const box = cards.previews.querySelector( '.ten' ); for ( const [ , v ] of TEN ) for ( const id of v ) { Object.assign( refs, viewer.stills( [ id ] ) ); fill( box?.querySelector( `[data-v="${ id }"] canvas` ), refs[ id ] ); await tick(); }
	say( 'previews', `Ten matched views of ${ S.recipe.name }, same light and lens. Approve them as the reference the next five stages are judged against, or tell me what to change.` ); setStatus( 'previews', 'review' );

}
/** The reference views always show what was approved, whatever undo, redo or a reopened file did. */
async function references() {

	const want = S.approved, key = JSON.stringify( want ); if ( ! want || refs.key === key ) return;
	await sync(); await viewer.apply( want ); base = viewer.a.measure(); refs = { key, ...viewer.stills( [ ...TEN.flatMap( ( t ) => t[ 1 ] ), 'form-front', 'form-left' ] ) }; await sync();

}
async function approve( id ) {

	mark(); if ( id === 'previews' ) {

		S.approved = clone( S.recipe ); setStatus( id, 'approved' ); await references(); for ( const f of FIVE ) S.status[ f ] = 'working'; paint(); const m = base, X = EXERCISES[ S.recipe.exercise ], bad = viewer.a.report.list.filter( ( c ) => ! c.ok );
		say( 'body', `Fitted and measured: ${ m.height.toFixed( 1 ) } cm tall, chest ${ m.chest.toFixed( 0 ) }, waist ${ m.waist.toFixed( 0 ) }, hips ${ m.hips.toFixed( 0 ) } cm. Move a slider or tell me what to change.` ); say( 'head', 'First pass matches the approved face. Try “slightly stronger jaw” or “eyes a bit further apart”.' ); say( 'hair', 'Every strand is rooted to the scalp, so it follows any change you make to the head. Colour and length are yours.' ); say( 'kit', 'The kit is cut from the body itself and refits after every edit.' );
		say( 'form', `${ X.label } solved on the machine for these proportions. ${ bad.length ? `${ viewer.a.report.list.length - bad.length } of ${ viewer.a.report.list.length } form checks pass.` : `All ${ viewer.a.report.list.length } form checks pass.` }` ); for ( const f of FIVE ) { S.status[ f ] = 'review'; dirty.add( f ); } paint(); graph.focus( 'body' );

	} else if ( FIVE.includes( id ) ) { S.status[ id ] = 'approved'; const left = FIVE.filter( ( f ) => S.status[ f ] !== 'approved' ); if ( left.length ) graph.focus( left[ 0 ] ); else { await fitting(); graph.focus( 'fitting' ); } paint();

	} else if ( id === 'fitting' ) { S.status.fitting = 'approved'; S.status.result = 'review'; paint(); graph.focus( 'result' ); } else { S.status.result = 'approved'; paint(); toast( `${ S.recipe.name } is approved. Save the recipe to keep it.` ); }
	store(); tools();

}
async function fitting() {

	setStatus( 'fitting', 'working' ); await sync(); await tick(); const a = viewer.audit(), worst = Math.max( ...a.grip ), list = [ ...a.form.map( ( c ) => ( { ...c } ) ), { name: 'Fingers on the bar', value: `${ worst.toFixed( 0 ) } mm worst joint to bar`, target: 'every finger wrapped, whole rep', ok: worst < 16 }, { name: 'Reach', value: `${ ( a.slack * 1000 ).toFixed( 0 ) } mm short`, target: 'hands stay on the handles', ok: a.slack < 0.012 } ];
	if ( ! list.some( ( c ) => c.name === 'Left and right' ) ) list.push( { name: 'Left and right', value: `${ a.asym.toFixed( 1 ) }° apart`, target: 'under 3°', ok: a.asym < 3 } ); S.audit = list; const bad = list.filter( ( c ) => ! c.ok ).length;
	say( 'fitting', bad ? `${ bad } of ${ list.length } checks need a look. You can still approve, or go back to Movement.` : `All ${ list.length } checks pass through the whole rep.` ); render( 'fitting' ); setStatus( 'fitting', 'review' );

}
async function think( id, text, quiet ) {

	const was = S.status[ id ], stage = id === 'ideation' || id === 'previews' ? 'body' : id === 'result' || id === 'fitting' ? 'form' : id; if ( ! quiet ) { S.log[ id ].push( { by: 'You', text, at: Date.now(), pics: photos.filter( ( p ) => p.card === id && ! p.sent ).map( ( p ) => p.url ) } ); log( id ); setStatus( id, 'working' ); }
	const pics = photos.filter( ( p ) => quiet || p.card === id && ! p.sent ); pics.forEach( ( p ) => p.sent = true ); let out = false;
	try {

		await viewer.queue; const a = await agent.ask( { text, stage, recipe: S.recipe, measures: round( viewer.a.measure() ), checks: viewer.a.report.list, sliders: viewer.a.editor.sliders, images: pics.map( ( p ) => p.file ).slice( 0, 4 ) } );
		if ( a.ask ) { if ( ! quiet ) say( id, HELP[ stage ] ); } else { const { moved, notes } = await change( a.changes, stage ); out = true; say( id, [ a.note, moved.length ? `Measured: ${ moved.join( ', ' ) }.` : a.note ? '' : 'Nothing needed to change.', ...notes ].filter( Boolean ).join( '\n' ), a.by === 'Claude' ? 'Claude' : 'Agent' ); if ( stage !== id && FIVE.includes( stage ) ) touched( stage ); }

	} catch ( e ) { console.error( e ); say( id, 'That did not go through. Nothing was changed.' ); }
	if ( quiet ) return out; if ( id === 'previews' ) { await previews(); return; } S.status[ id ] = was === 'approved' && out ? 'review' : was; paint(); return out;

}
const HELP = { body: 'I did not catch a change in that. Try “broader shoulders, slightly leaner”, “waist 80 cm” or “3 cm taller”.', head: 'I did not catch a change in that. Try “stronger jaw”, “narrower nose” or “eyes slightly closer together”.', hair: 'I did not catch a change in that. Try “auburn”, “shorter” or “a bit darker”.', kit: 'I did not catch a change in that. Try “navy tee”, “black shorts” or “white shoes”.', form: 'I did not catch a change in that. Try “slower lowering”, “wider stance”, “close grip” or “lighter”.' };
const round = ( m ) => Object.fromEntries( Object.entries( m ).map( ( [ k, v ] ) => [ k, + v.toFixed( 1 ) ] ) ), tick = () => new Promise( ( r ) => setTimeout( r, 0 ) );
async function resetStage( id ) {

	if ( id === 'ideation' ) return ask( 'Start again from the brief?', 'All stages go back to the beginning. Undo brings them back.', 'Start again', () => { mark(); const b = S.brief; S = { ...fresh( { who: S.recipe.who, exercise: S.recipe.exercise } ), brief: b }; refs = {}; all(); sync(); } );
	if ( id === 'previews' ) { mark(); for ( const n of [ ...FIVE, 'fitting', 'result' ] ) S.status[ n ] = 'locked'; await previews(); return; }
	if ( id === 'fitting' ) return fitting(); if ( S.approved ) { mark(); const r = clone( S.recipe ), a = S.approved; if ( GROUP[ id ] ) { for ( const s of viewer.a.editor.sliders ) if ( s.group === GROUP[ id ] ) { if ( a.shape[ s.key ] === undefined ) delete r.shape[ s.key ]; else r.shape[ s.key ] = a.shape[ s.key ]; } if ( id === 'head' ) for ( const k of [ 'skin', 'iris' ] ) r.look[ k ] = a.look[ k ]; } else if ( id === 'form' ) Object.assign( r, clone( { form: a.form, tempo: a.tempo, load: a.load } ) ); else for ( const k of id === 'hair' ? [ 'hair', 'length' ] : [ 'top', 'bottom', 'shoe', 'socks' ] ) r.look[ k ] = a.look[ k ]; S.recipe = complete( r ); await sync(); touched( id ); controls(); store(); say( id, 'Back to the approved view.' ); }

}

// ---------------------------------------------------------------- cards
function render( id ) {

	let c = cards[ id ]; if ( ! c ) { c = cards[ id ] = el( `<section class="card" data-id="${ id }" aria-label="${ BY[ id ].label }"></section>` ); $( '#world' ).append( c ); graph.place( c, id ); }
	const s = S.status[ id ], top = c.querySelector( '.scroll' )?.scrollTop ?? 0; c.dataset.s = s; c.innerHTML = `<header>${ icon( ICON[ id ] ) }<h2>${ BY[ id ].label }</h2><span class="status">${ STATUS[ s ] }</span><button class="ib" data-do="reset" aria-label="Reset ${ BY[ id ].label }" title="Reset"${ s === 'locked' ? ' disabled' : '' }>${ icon( 'reset' ) }</button></header>`;
	if ( s === 'locked' ) { c.append( el( `<div class="wait">${ icon( 'lock' ) }<p>Unlocks when ${ BY[ id ].needs.length > 1 ? 'all five stages are' : `${ BY[ BY[ id ].needs[ 0 ] ].label.toLowerCase() } is` } approved.</p></div>` ) ); return; }
	c.append( ...VIEW[ id ]( id ) ); log( id ); if ( FIVE.includes( id ) || id === 'result' || id === 'fitting' ) dirty.add( id ); const sc = c.querySelector( '.scroll' ); if ( sc && ! sc.classList.contains( 'chat' ) ) sc.scrollTop = top;

}
const composer = ( id ) => el( `<form class="ask" data-ask="${ id }"><textarea rows="1" aria-label="Message the agent" placeholder="Message the agent…"></textarea><button type="button" class="ib" data-do="photo" aria-label="Attach a photo" title="Attach a photo">${ icon( 'image' ) }</button>${ SPEECH ? `<button type="button" class="ib" data-do="mic" aria-label="Dictate" title="Dictate">${ icon( 'mic' ) }</button>` : '' }<button class="btn key">Send</button></form>` ), SPEECH = window.SpeechRecognition ?? window.webkitSpeechRecognition;
const decide = ( no, yes, id ) => el( `<div class="decide"><button class="btn" data-do="reject">${ no }</button><button class="btn key" data-do="approve"${ S.status[ id ] === 'approved' || S.status[ id ] === 'working' ? ' disabled' : '' }>${ icon( 'ok' ) }${ S.status[ id ] === 'approved' ? 'Approved' : yes }</button></div>` );
const still = ( who, ex = 'squat' ) => POSTERS[ `./films/${ who }-${ ex }.jpg` ] ?? POSTERS[ `./films/${ who }-pulldown.jpg` ];
const SW = { hair: [ '#17100c', '#3b2114', '#5a3a22', '#8a6238', '#b08a52', '#6b2f1b', '#8d8a86' ], iris: [ '#3a2314', '#5a3520', '#7a5a38', '#94621f', '#5d7350', '#5b7c96', '#6e7880' ], top: [ '#24272b', '#ecebe6', '#1c2740', '#2447c8', '#2f6b45', '#5c1522', '#8d9c82' ], bottom: [ '#16181a', '#7c8084', '#1c2740', '#1d6f70', '#5a5c3c', '#5c1522', '#c7b392' ], shoe: [ '#d8d8d4', '#17181a', '#b3242c', '#2447c8', '#dcb431' ], socks: [ '#e6e4de', '#17181a', '#7c8084' ] };
const swatch = ( k, label ) => `<div class="row"><span>${ label }</span><div class="sw" role="group" aria-label="${ label }">${ SW[ k ].map( ( c ) => `<button style="--c:${ c }" data-look="${ k }" data-c="${ c }" aria-label="${ label } ${ c }" aria-pressed="${ S.recipe.look[ k ] === c }"></button>` ).join( '' ) }<input type="color" data-look="${ k }" aria-label="${ label }, any colour" value="${ S.recipe.look[ k ] }"></div></div>`;
const slider = ( kind, key, label, v, min, max, step, show, zero = 0 ) => `<div class="sl" data-sl="${ kind }.${ key }" data-zero="${ zero }"><label for="${ kind }-${ key }" title="${ label }">${ label }</label><input id="${ kind }-${ key }" type="range" min="${ min }" max="${ max }" step="${ step }" value="${ v }"><output>${ show }</output></div>`;
const FMT = { shape: sg, look: sg, form: ( v, k ) => { const f = EXERCISES[ S.recipe.exercise ].form[ k ]; return k === 'grip' ? `${ Math.round( v * 100 ) }%` : f.unit === '°' ? `${ Math.round( v ) }°` : `${ v.toFixed( 2 ) }×`; }, tempo: ( v ) => `${ v.toFixed( 1 ) } s` };
const TAPE = [ [ 'height', 'Height' ], [ 'chest', 'Chest' ], [ 'waist', 'Waist' ], [ 'hips', 'Hips' ], [ 'arm', 'Upper arm' ], [ 'thigh', 'Thigh' ], [ 'calf', 'Calf' ], [ 'mass', 'Est. mass' ] ];
const check = ( c ) => `<li class="${ c.ok ? '' : 'no' }">${ icon( c.ok ? 'ok' : 'x' ) }<b>${ esc( c.name ) }</b><span>${ esc( c.value ) }</span><small>Target: ${ esc( c.target ) }</small></li>`;
const SOURCES = { squat: [ [ 'Optimizing Squat Technique, Revisited (NSCA)', 'https://journals.lww.com/nsca-scj/fulltext/2018/12000/optimizing_squat_technique_revisited.10.aspx' ], [ 'Back Squat Assessment, Myer 2014', 'https://journals.lww.com/nsca-scj/Fulltext/2014/12000/The_Back_Squat__A_Proposed_Assessment_of.2.aspx' ] ], pulldown: [ [ 'Grip width and forearm orientation, Lusk 2010', 'https://pubmed.ncbi.nlm.nih.gov/20543740/' ], [ 'Trunk lean and grip, EMG 2025', 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC12452428/' ] ], press: [ [ 'Seated and standing press EMG', 'https://pubmed.ncbi.nlm.nih.gov/23096062/' ], [ 'Scapulohumeral rhythm, measured', 'https://www.wjgnet.com/2218-5836/full/v3/i6/87.htm' ] ] };
const EDIT = {
	body: () => `<div class="sect">${ viewer.a.editor.sliders.filter( ( s ) => s.group === 'body' ).map( ( s ) => slider( 'shape', s.key, s.label, S.recipe.shape[ s.key ] ?? 0, - 1, 1, 0.01, sg( S.recipe.shape[ s.key ] ?? 0 ) ) ).join( '' ) }</div>`,
	head: () => `<div class="sect">${ slider( 'look', 'skin', 'Skin tone', S.recipe.look.skin, - 1, 1, 0.01, sg( S.recipe.look.skin ) ) }${ swatch( 'iris', 'Eyes' ) }</div><div class="sect">${ viewer.a.editor.sliders.filter( ( s ) => s.group === 'face' ).map( ( s ) => slider( 'shape', s.key, s.label, S.recipe.shape[ s.key ] ?? 0, - 1, 1, 0.01, sg( S.recipe.shape[ s.key ] ?? 0 ) ) ).join( '' ) }</div>`,
	hair: () => `<div class="sect">${ swatch( 'hair', 'Colour' ) }${ slider( 'look', 'length', S.recipe.who === 'female' ? 'Ponytail' : 'Length', S.recipe.look.length, 0.3, 1.8, 0.01, `${ Math.round( S.recipe.look.length * 100 ) }%`, 1 ) }</div>`,
	kit: () => `<div class="sect">${ swatch( 'top', S.recipe.who === 'female' ? 'Tank' : 'Tee' ) }${ swatch( 'bottom', S.recipe.who === 'female' ? 'Tights' : 'Shorts' ) }${ swatch( 'shoe', 'Shoes' ) }${ swatch( 'socks', 'Socks' ) }</div>`,
	form: () => { const X = EXERCISES[ S.recipe.exercise ], r = S.recipe; return `<div class="sect"><ul class="checks"></ul></div><div class="sect">${ Object.entries( X.form ).map( ( [ k, f ] ) => slider( 'form', k, f.label, r.form[ k ], f.min, f.max, f.step, FMT.form( r.form[ k ], k ), f[ r.who ] ) ).join( '' ) }<div class="sl"><label for="load">Load</label><select id="load" class="btn" style="height:30px;padding:0 8px">${ X.loads.map( ( l ) => `<option value="${ l }"${ l === r.load ? ' selected' : '' }>${ l } ${ X.unit }</option>` ).join( '' ) }</select><span></span></div></div><div class="sect">${ [ [ 'down', 'Lowering', 1, 6 ], [ 'pause', r.exercise === 'pulldown' ? 'Stretch' : 'Bottom pause', 0, 3 ], [ 'up', r.exercise === 'pulldown' ? 'Pulling' : 'Lifting', 0.6, 4 ], [ 'hold', r.exercise === 'pulldown' ? 'Chest hold' : 'Top hold', 0, 2 ] ].map( ( [ k, l, a, b ] ) => slider( 'tempo', k, l, r.tempo[ k ], a, b, 0.1, FMT.tempo( r.tempo[ k ] ), TEMPO[ k ] ) ).join( '' ) }</div>
		<div class="pad"><div><p class="lab">Working muscles <small>coaching emphasis, not measured</small></p><div class="mus">${ Object.entries( X.muscles ).map( ( [ m, v ] ) => `<span>${ { quads: 'Quads', glutes: 'Glutes', adductors: 'Adductors', erectors: 'Spinal erectors', hams: 'Hamstrings', calves: 'Calves', lats: 'Lats', biceps: 'Biceps', rhomboids: 'Rhomboids', traps: 'Trapezius', rearDelts: 'Rear delts', forearms: 'Forearms', delts: 'Deltoids', triceps: 'Triceps', pecs: 'Upper chest', abs: 'Abdominals' }[ m ] }</span><i style="width:${ v * 100 }%"></i>` ).join( '' ) }</div></div><p class="src">Targets from ${ SOURCES[ r.exercise ].map( ( [ t, u ] ) => `<a href="${ u }" target="_blank" rel="noopener">${ t }</a>` ).join( ' and ' ) }.</p></div>`; },
};
const PAIR = { body: [ 'body-front', 'body-left', 'body-back' ], head: [ 'face-front', 'face-left' ], hair: [ 'hair-front', 'hair-left' ], kit: [ 'kit-front', 'kit-left', 'kit-back' ], form: [ 'form-front', 'form-left' ] }, ANG = { body: [ 'Front', 'Left', 'Back' ], head: [ 'Front', 'Left' ], hair: [ 'Front', 'Side' ], kit: [ 'Front', 'Left', 'Back' ], form: [ 'Three-quarter', 'Side' ] };
function stage( id ) {

	const t = ui.tab[ id ] ?? 'edit', a = ui.angle[ id ], pic = photos[ 0 ], useFilm = id === 'form' && a === 0 && film( S.approved ?? S.recipe ), src = ui.photo?.[ id ] && pic;
	const cmp = el( `<div class="cmp"><div class="two"><div><figure data-ref></figure><p class="cap"><span>${ src ? 'Your photo' : useFilm ? 'Preset, path-traced' : 'Approved view' }</span>${ pic ? `<button class="src" data-do="swap">${ src ? 'Show approved' : 'Show photo' }</button>` : '' }</p></div><div><figure class="hold" title="Drag to turn"><canvas width="${ small ? 384 : 576 }" height="${ small ? 460 : 690 }" data-live="${ id }"></canvas></figure><p class="cap"><span>${ id === 'form' ? 'Live, on the machine' : 'Fitted result' }</span><span>drag to turn</span></p></div></div><div class="tabs">${ ANG[ id ].map( ( n, i ) => `<button class="tab" data-angle="${ i }" aria-pressed="${ i === a }">${ n }</button>` ).join( '' ) }<span class="end"><button class="tab" data-do="large">Enlarge</button></span></div></div>` );
	cmp.querySelector( '[data-ref]' ).append( src ? Object.assign( new Image(), { src: pic.url, alt: 'Your reference photo' } ) : useFilm ? video( S.approved ?? S.recipe ) : copy( refs[ PAIR[ id ][ a ] ] ) );
	const out = [ cmp ]; if ( id === 'body' ) out.push( el( `<dl class="tape">${ TAPE.map( ( [ k, l ] ) => `<div><dt>${ l }</dt><dd data-m="${ k }"></dd></div>` ).join( '' ) }</dl>` ) );
	out.push( el( `<div class="tabs sect" role="tablist"><button class="tab" role="tab" data-tab="edit" aria-selected="${ t === 'edit' }">Adjust</button><button class="tab" role="tab" data-tab="chat" aria-selected="${ t === 'chat' }">Messages</button></div>` ) );
	out.push( t === 'edit' ? el( `<div class="scroll edit">${ EDIT[ id ]() }</div>` ) : el( '<div class="scroll chat"><div class="log"></div></div>' ), decide( 'Reject', `Approve ${ BY[ id ].label.toLowerCase() }`, id ), composer( id ) ); queueMicrotask( numbers ); return out;

}
const video = ( r ) => { const v = el( `<video muted loop playsinline preload="metadata" ${ paused ? '' : 'autoplay' } aria-label="Path-traced film of the preset athlete"></video>` ); if ( poster( r ) ) v.poster = poster( r ); v.src = film( r ); return v; };
const copy = ( c ) => { const o = document.createElement( 'canvas' ); if ( c ) { o.width = c.width; o.height = c.height; o.getContext( '2d' ).drawImage( c, 0, 0 ); } return o; }, fill = ( o, c ) => { if ( o && c ) { o.width = c.width; o.height = c.height; o.getContext( '2d' ).drawImage( c, 0, 0 ); } };
const VIEW = {
	ideation: () => [ el( `<div class="scroll"><div class="pad"><div class="how"><p><b>1. Brief</b>Pick a starting athlete and say what you want.</p><p><b>2. Review</b>Approve ten views, then each part.</p><p><b>3. Film</b>Check the movement and export.</p></div>
		<div><p class="lab">Start from</p><div class="two">${ [ [ 'male', 'Kai' ], [ 'female', 'Nova' ] ].map( ( [ w, n ] ) => `<button class="pick" data-who="${ w }" aria-pressed="${ S.recipe.who === w }">${ still( w ) ? `<img src="${ still( w ) }" alt="">` : '' }<span>${ n }<small>${ w === 'male' ? 'Male, 183 cm' : 'Female, 164 cm' }</small></span></button>` ).join( '' ) }</div></div>
		<div><p class="lab">Exercise</p><div class="three">${ Object.entries( EXERCISES ).map( ( [ k, X ] ) => `<button class="pick" data-ex="${ k }" aria-pressed="${ S.recipe.exercise === k }"><span>${ X.label }</span></button>` ).join( '' ) }</div></div>
		<div><p class="lab">Reference images <small>optional, stay on this page</small></p><button class="drop" data-do="photo">${ photos.length ? photos.map( ( p ) => `<img src="${ p.url }" alt="">` ).join( '' ) : icon( 'image' ) + 'Drop photos here, or choose files' }</button></div>
		<div><label class="lab" for="brief">Brief</label><textarea id="brief" rows="3" placeholder="e.g. 185 cm, broader shoulders, slightly leaner, navy tee">${ esc( S.brief ) }</textarea></div></div><div class="log"></div></div>` ), el( `<div class="decide"><button class="btn key" data-do="start"${ ready && S.status.ideation !== 'working' ? '' : ' disabled' }>${ S.status.ideation === 'approved' ? 'Run the brief again' : 'Start' }</button></div>` ) ],
	previews: () => [ el( `<div class="scroll chat"><div class="pad" style="padding-bottom:4px"><div class="ten">${ TEN.map( ( [ n, v ] ) => `<b>${ n }</b>${ [ 0, 1, 2 ].map( ( i ) => v[ i ] ? `<button class="thumb" data-v="${ v[ i ] }" aria-label="${ n } ${ v[ i ].split( '-' )[ 1 ] }"><canvas></canvas><span>${ v[ i ].split( '-' )[ 1 ].replace( /^./, ( c ) => c.toUpperCase() ) }</span></button>` : '<i></i>' ).join( '' ) }` ).join( '' ) }</div></div><div class="log"></div></div>` ), decide( 'Request changes', 'Approve 10 views', 'previews' ), composer( 'previews' ) ],
	body: stage, head: stage, hair: stage, kit: stage, form: stage,
	fitting: () => [ el( `<div class="cmp"><figure class="hold" style="height:236px"><canvas width="780" height="472" data-live="fitting"></canvas></figure><p class="cap"><span>Everything together, live</span><span>drag to turn</span></p></div>` ), el( `<div class="scroll"><ul class="checks" style="padding:4px 14px">${ ( S.audit ?? [] ).map( check ).join( '' ) }</ul><div class="log"></div></div>` ), decide( 'Back to movement', 'Approve fitting', 'fitting' ), composer( 'fitting' ) ],
	result: () => { const f = film( S.recipe ), show = f && filming, same = isPreset(); return [ el( `<div class="big">${ show ? '' : `<canvas class="hold" width="${ small ? 640 : 840 }" height="${ small ? 740 : 972 }" data-live="result"></canvas>` }</div>` ), el( `<div class="tabs sect"><button class="tab" data-film="0" aria-pressed="${ ! show }">Live 3D</button><button class="tab" data-film="1" aria-pressed="${ !! show }"${ f ? '' : ' disabled' }>Film</button><span class="end"><button class="tab" data-do="large">Enlarge</button></span></div>` ), el( `<p class="note">${ show ? same ? `Path-traced film of ${ esc( S.recipe.name ) }, ${ EXERCISES[ S.recipe.exercise ].label.toLowerCase() }, one looping rep.` : 'This film shows the preset athlete. Your edits are in Live 3D; export the recipe to render them on film.' : 'Your athlete, solved live. Drag to turn.' }</p>` ), el( `<div class="acts"><button class="btn" data-do="recipe">${ icon( 'save' ) }Recipe</button><button class="btn" data-do="frame">${ icon( 'image' ) }Frame</button><button class="btn" data-do="render">${ icon( 'copy' ) }Film command</button></div>` ), decide( 'Keep editing', 'Approve result', 'result' ) ].map( ( n, i ) => { if ( i === 0 && show ) n.append( video( S.recipe ) ); return n; } ); },
};
const isPreset = () => { const r = S.recipe, d = complete( { who: r.who, exercise: r.exercise, name: r.name } ); return JSON.stringify( [ Object.values( r.shape ).filter( ( v ) => v ), r.look, r.form, r.tempo, r.load ] ) === JSON.stringify( [ [], d.look, d.form, d.tempo, d.load ] ); };
function log( id ) { const o = cards[ id ]?.querySelector( '.log' ); if ( ! o ) return; o.replaceChildren( ...S.log[ id ].slice( - 40 ).map( ( m ) => { const n = document.createElement( 'div' ); n.className = `msg${ m.by === 'You' ? ' me' : '' }`; const s = document.createElement( 'small' ); s.textContent = `${ m.by }, ${ new Date( m.at ).toLocaleTimeString( [], { hour: '2-digit', minute: '2-digit' } ) }`; n.append( s, m.text ); for ( const u of m.pics ?? [] ) n.append( Object.assign( new Image(), { src: u, alt: 'Attached photo' } ) ); return n; } ) ); const sc = o.closest( '.chat' ); if ( sc ) sc.scrollTop = id === 'previews' && S.log[ id ].length < 2 ? 0 : 1e6; }
function numbers() { // readouts that follow the solver
	if ( ! viewer?.a?.report ) return; const m = viewer.a.measure(); for ( const o of document.querySelectorAll( '[data-m]' ) ) { const k = o.dataset.m, d = base ? m[ k ] - base[ k ] : 0; o.innerHTML = `${ m[ k ].toFixed( k === 'mass' ? 0 : 1 ) } ${ k === 'mass' ? 'kg' : 'cm' }${ Math.abs( d ) > 0.1 ? `<small>${ d > 0 ? '+' : '' }${ d.toFixed( 1 ) }</small>` : '' }`; }
	const c = cards.form?.querySelector( '.checks' ); if ( c ) c.innerHTML = viewer.a.report.list.map( check ).join( '' ); rails();
}
const rail = ( o ) => { const i = o.querySelector( 'input' ); if ( ! i ) return; const f = ( v ) => `${ ( v - i.min ) / ( i.max - i.min ) * 100 }%`; i.style.setProperty( '--c', f( + o.dataset.zero ) ); i.style.setProperty( '--v', f( + i.value ) ); o.classList.toggle( 'on', Math.abs( i.value - o.dataset.zero ) > 0.004 ); }, rails = () => document.querySelectorAll( '[data-sl]' ).forEach( rail );
function controls() { for ( const id of FIVE ) if ( S.status[ id ] !== 'locked' && ( ui.tab[ id ] ?? 'edit' ) === 'edit' ) { const o = cards[ id ].querySelector( '.edit' ); if ( o ) { const t = o.scrollTop; o.innerHTML = EDIT[ id ](); o.scrollTop = t; } } numbers(); }
function paint() { for ( const n of NODES ) { const c = cards[ n.id ]; if ( ! c || ( c.dataset.s === 'locked' ) !== ( S.status[ n.id ] === 'locked' ) || n.id === 'fitting' && c.dataset.s !== S.status.fitting ) render( n.id ); else { c.dataset.s = S.status[ n.id ]; c.querySelector( '.status' ).textContent = STATUS[ S.status[ n.id ] ]; const b = c.querySelector( '[data-do=approve]' ); if ( b ) { b.disabled = /approved|working/.test( S.status[ n.id ] ); b.lastChild.textContent = S.status[ n.id ] === 'approved' ? 'Approved' : b.dataset.t ??= b.textContent; } } } graph.paint( S.status ); crumbs(); refreshTen(); }
const refreshTen = () => { for ( const o of cards.previews?.querySelectorAll( '[data-v]' ) ?? [] ) { const c = o.querySelector( 'canvas' ); if ( refs[ o.dataset.v ] && ! c.dataset.f ) { fill( c, refs[ o.dataset.v ] ); c.dataset.f = 1; } } };
function all() { NODES.forEach( ( n ) => render( n.id ) ); graph.paint( S.status ); crumbs(); refreshTen(); numbers(); tools(); }
function crumbs() { const o = $( '#crumbs' ); if ( ! o.children.length ) for ( const n of NODES ) o.append( el( `<button class="crumb" data-go="${ n.id }">${ n.label }</button>` ) ); for ( const b of o.children ) { b.dataset.s = S.status[ b.dataset.go ]; b.setAttribute( 'aria-current', b.dataset.go === focus ); b.title = STATUS[ b.dataset.s ]; } }
function tools() { $( '#tools' ).innerHTML = [ [ 'settings', 'gear', 'Settings' ], [ 'open', 'open', 'Open' ], [ 'undo', 'undo', 'Undo', ! past.length ], [ 'redo', 'redo', 'Redo', ! future.length ], [ 'save', 'save', 'Save' ], [ 'recipe', 'out', 'Export' ], [ 'pause', paused ? 'play' : 'pause', paused ? 'Resume all' : 'Pause all' ], [ 'llm', 'copy', 'Copy LLM instructions' ], [ 'new', 'plus', 'New wizard' ] ].map( ( [ d, i, l, off ] ) => `<button class="tool${ d === 'new' ? ' key' : '' }" data-do="${ d }" aria-label="${ l }" title="${ l }"${ off ? ' disabled' : '' }>${ icon( i ) }<span>${ l }</span></button>` ).join( '' ); }

// ---------------------------------------------------------------- actions
const dlg = $( '#dialog' ), modal = ( html, wide ) => { dlg.className = wide ? 'wide' : ''; dlg.innerHTML = html; dlg.showModal(); }, ask = ( t, p, yes, fn ) => { modal( `<h2>${ t }</h2><p>${ p }</p><div class="foot"><button class="btn" data-x>Cancel</button><button class="btn key" data-yes>${ yes }</button></div>` ); $( '[data-yes]', dlg ).onclick = () => { dlg.close(); fn(); }; };
dlg.addEventListener( 'click', ( e ) => { if ( e.target === dlg || e.target.closest( '[data-x]' ) ) dlg.close(); } ); dlg.addEventListener( 'close', () => { large = null; } ); let large = null;
async function saveFile( name, blob ) { try { const d = await window.claude?.use?.( 'downloads' ); if ( d ) { await d.save( { filename: name, data: blob } ); return toast( `Saved ${ name }` ); } } catch { /* fall through to a plain link */ } const a = document.createElement( 'a' ); a.href = URL.createObjectURL( blob ); a.download = name; document.body.append( a ); a.click(); a.remove(); setTimeout( () => URL.revokeObjectURL( a.href ), 5000 ); toast( `Saved ${ name }` ); }
const slug = () => `${ S.recipe.name }-${ S.recipe.exercise }`.toLowerCase().replace( /[^a-z0-9]+/g, '-' );
async function load( j, resume ) {

	const st = j.studio; S = fresh( j ); S.brief = String( st?.brief ?? '' ).slice( 0, 2000 ); refs = {}; past = []; future = []; await sync(); const done = st?.approved && st.status; all(); if ( ! done ) { graph.focus( 'ideation' ); return; }
	S.approved = complete( st.approved ); await references();
	for ( const n of NODES ) if ( STATUS[ st.status[ n.id ] ] ) S.status[ n.id ] = st.status[ n.id ] === 'working' ? 'review' : st.status[ n.id ]; if ( S.status.fitting !== 'locked' ) { const f = S.status.fitting, r = S.status.result; await fitting(); S.status.fitting = f; S.status.result = r; } all(); graph.focus( NODES.find( ( n ) => S.status[ n.id ] === 'review' )?.id ?? 'result' ); if ( resume ) toast( 'Project opened' );

}
const snap = () => clone( { recipe: S.recipe, status: S.status, approved: S.approved ?? null } );
async function step( a, b ) { if ( ! a.length ) return; b.push( snap() ); const s = a.pop(); S.recipe = s.recipe; S.status = s.status; S.approved = s.approved; for ( const k in S.status ) if ( S.status[ k ] === 'working' ) S.status[ k ] = 'review'; await sync(); await references(); all(); store(); }
const DO = {
	start, reset: ( id ) => resetStage( id ), approve: ( id ) => approve( id ), undo: () => step( past, future ), redo: () => step( future, past ),
	reject( id ) { if ( id === 'fitting' ) return graph.focus( 'form' ); if ( id === 'result' ) return graph.focus( 'body' ); if ( S.status[ id ] === 'approved' ) { mark(); S.status[ id ] = 'review'; touched( id ); } if ( FIVE.includes( id ) ) { ui.tab[ id ] = 'chat'; render( id ); } say( id, 'What should be different? Say it here, or use the sliders under Adjust.' ); const t = cards[ id ].querySelector( '.ask textarea' ); t?.focus( { preventScroll: true } ); },
	save() { store(); saveFile( `${ slug() }.json`, new Blob( [ JSON.stringify( file(), null, '\t' ) ], { type: 'application/json' } ) ); }, recipe() { DO.save(); },
	frame() { const c = document.createElement( 'canvas' ); c.width = 960; c.height = 1200; viewer.draw( c, 'form-front', { dt: 0, orbit: ui.orbit.result } ); c.toBlob( ( b ) => saveFile( `${ slug() }.png`, b ), 'image/png' ); },
	async render() { await clip( `node tools/film/film.mjs ${ slug() }.json ${ slug() }.mp4 --blender-python <python with bpy>`, 'Film command copied. Run it in the repo next to your exported recipe.' ); },
	pause() { paused = ! paused; document.querySelectorAll( 'video' ).forEach( ( v ) => paused ? v.pause() : v.play().catch( () => {} ) ); tools(); },
	llm: () => clip( `You are designing an athlete for GYM3D Athlete Studio.\n${ schema( viewer.a.editor.sliders ) }\n\nThe athlete now: ${ JSON.stringify( S.recipe ) }\nAnswer with the complete recipe JSON only. Keep moves small and the body athletic and plausible. I will paste it into Open.`, 'Instructions copied. Paste the reply into Open.' ),
	new: () => ask( 'Start a new wizard?', 'Save first if you want to keep this athlete.', 'New wizard', async () => { S = fresh( { who: S.recipe.who } ); photos = []; refs = {}; past = []; future = []; base = null; S.audit = null; await sync(); all(); graph.focus( 'ideation' ); } ),
	open() { modal( `<h2>Open a recipe</h2><p style="color:var(--text2);margin-bottom:10px">Choose a file saved from the studio, or paste recipe JSON.</p><textarea aria-label="Recipe JSON" placeholder='{ "who": "female", "exercise": "pulldown", "shape": { "shoulders": 0.3 } }'></textarea><div class="foot"><button class="btn" data-x>Cancel</button><button class="btn" data-file>Choose file</button><button class="btn key" data-yes>Open</button></div>` ); const go = ( t ) => { try { const j = JSON.parse( t.slice( t.indexOf( '{' ), t.lastIndexOf( '}' ) + 1 ) ); dlg.close(); hello( false ); load( j, true ); } catch { toast( 'That is not valid recipe JSON.' ); } }; $( '[data-yes]', dlg ).onclick = () => go( $( 'textarea', dlg ).value ); $( '[data-file]', dlg ).onclick = () => { const i = el( '<input type="file" accept=".json,application/json">' ); i.onchange = async () => i.files[ 0 ] && go( await i.files[ 0 ].text() ); i.click(); }; },
	settings() { modal( `<h2>Settings</h2><div class="row"><label for="nm">Name</label><input id="nm" type="text" maxlength="40" value="${ esc( S.recipe.name ) }"></div><div class="row"><span>Detail</span><div class="tabs">${ [ [ 'high', 'Full' ], [ 'mobile', 'Phone' ] ].map( ( [ k, l ] ) => `<button class="tab" data-tier="${ k }" aria-pressed="${ viewer.tier === k }">${ l }</button>` ).join( '' ) }</div></div><div class="row"><span>Agent</span><p style="color:var(--text2)">${ agent.name === 'Claude' ? 'Claude reads your messages and photos. It asks for permission the first time.' : 'Phrase reader: understands plain requests such as “waist 80 cm”. Open this page in Claude to talk to it freely.' }</p></div><div class="foot"><button class="btn key" data-x>Done</button></div>` ); $( '#nm' ).oninput = ( e ) => { S.recipe.name = e.target.value.trim() || 'Athlete'; store(); }; dlg.querySelectorAll( '[data-tier]' ).forEach( ( b ) => b.onclick = async () => { if ( viewer.tier === b.dataset.tier ) return; viewer.tier = b.dataset.tier; if ( viewer.a ) viewer.scene.remove( viewer.a.group ); viewer.people = {}; viewer.a = null; dlg.close(); toast( 'Reloading the athlete…' ); await sync(); } ); },
	swap( id ) { ( ui.photo ??= {} )[ id ] = ! ui.photo[ id ]; render( id ); }, photo( id ) { const i = el( '<input type="file" accept="image/*" multiple>' ); i.onchange = () => attach( i.files, id ); i.click(); },
	mic( id, b ) { const r = new SPEECH(), t = b.closest( '.ask' ).querySelector( 'textarea' ); r.lang = navigator.language; b.classList.add( 'on' ); r.onresult = ( e ) => { t.value = ( t.value + ' ' + e.results[ 0 ][ 0 ].transcript ).trim(); }; r.onend = r.onerror = () => b.classList.remove( 'on' ); r.start(); },
	large( id ) { const f = id === 'result'; modal( `<div class="pair"${ f ? ' style="grid-template-columns:1fr"' : '' }>${ f ? '' : '<div data-l></div>' }<div><canvas width="${ f ? 1200 : 900 }" height="${ f ? 900 : 1080 }"></canvas></div></div><div class="foot"><span class="src" style="margin-right:auto">${ f ? 'Drag to turn' : `Approved view beside the ${ id === 'form' ? 'live movement' : 'result' }. Drag to turn.` }</span><button class="btn" data-x>Close</button></div>`, true ); if ( ! f ) $( '[data-l]', dlg ).append( cloneRef( id ) ); large = { id, c: $( 'canvas', dlg.querySelector( '.pair > div:last-child' ) ) }; turn( large.c, id ); },
};
const cloneRef = ( id ) => { const n = cards[ id ].querySelector( '[data-ref]' ).firstElementChild; if ( n.tagName === 'VIDEO' ) return video( S.approved ); if ( n.tagName === 'IMG' ) return n.cloneNode(); return copy( viewer.stills && refs[ PAIR[ id ][ ui.angle[ id ] ] ] ); };
async function clip( t, ok ) { try { await navigator.clipboard.writeText( t ); toast( ok ); } catch { modal( `<h2>Copy this</h2><textarea readonly></textarea><div class="foot"><button class="btn key" data-x>Done</button></div>` ); $( 'textarea', dlg ).value = t; $( 'textarea', dlg ).select(); } }
function attach( files, id ) { let n = 0; for ( const f of files ) if ( /^image\//.test( f.type ) && photos.length < 8 ) { photos.push( { file: f, url: URL.createObjectURL( f ), card: id } ); n ++; } if ( ! n ) return toast( 'Choose an image file.' ); const t = $( '#brief' ); if ( t ) S.brief = t.value; if ( id === 'ideation' ) render( id ); else toast( `${ n } photo${ n > 1 ? 's' : '' } will go with your next message` ); }
const idOf = ( t ) => t.closest( '.card' )?.dataset.id;
document.addEventListener( 'click', ( e ) => {

	const b = e.target.closest( 'button' ); if ( ! b || b.disabled || dlg.contains( b ) ) return; const id = idOf( b ), d = b.dataset;
	if ( d.do && DO[ d.do ] ) { if ( ! ready && ! [ 'photo' ].includes( d.do ) ) return toast( 'The athlete is still loading.' ); return DO[ d.do ]( id, b ); } if ( d.go ) return graph.focus( d.go ); if ( d.angle ) { ui.angle[ id ] = + d.angle; ui.orbit[ id ] = null; render( id ); }
	if ( d.tab ) { ui.tab[ id ] = d.tab; render( id ); } if ( d.film ) { filming = d.film === '1'; render( 'result' ); }
	if ( d.who || d.ex ) { S.brief = $( '#brief' ).value; const r = d.who ? { who: d.who, exercise: S.recipe.exercise } : { ...S.recipe, exercise: d.ex, form: undefined, load: undefined }; if ( S.status.previews !== 'locked' ) mark(); S.recipe = complete( r ); for ( const n of NODES ) if ( n.id !== 'ideation' ) S.status[ n.id ] = 'locked'; S.status.ideation = 'ready'; S.approved = null; all(); sync(); }
	if ( d.c ) { mark(); S.recipe.look[ d.look ] = d.c; touched( id ); sync(); render( id ); store(); }
	if ( d.v ) { modal( `<div class="pair" style="grid-template-columns:1fr"></div><div class="foot"><button class="btn" data-x>Close</button></div>`, true ); sync().then( () => $( '.pair', dlg )?.append( viewer.stills( [ d.v ], 900, 1100 )[ d.v ] ) ); }

} );
let grabbed = null; document.addEventListener( 'input', ( e ) => {

	const t = e.target, o = t.closest( '[data-sl]' ), id = idOf( t ); if ( t.type === 'range' && o ) { const [ kind, key ] = o.dataset.sl.split( '.' ); if ( grabbed !== t ) { grabbed = t; mark(); } let v = + t.value; if ( kind !== 'form' && kind !== 'tempo' && Math.abs( v - o.dataset.zero ) < 0.03 ) v = + o.dataset.zero; S.recipe = clone( S.recipe ); S.recipe[ kind ][ key ] = v; o.querySelector( 'output' ).textContent = key === 'length' ? `${ Math.round( v * 100 ) }%` : FMT[ kind ]( v, key ); rail( o ); touched( id ); sync(); }
	if ( t.type === 'color' && t.dataset.look ) { if ( grabbed !== t ) { grabbed = t; mark(); } S.recipe = clone( S.recipe ); S.recipe.look[ t.dataset.look ] = t.value; touched( id ); sync(); } if ( t.matches( '.ask textarea' ) ) { t.style.height = '34px'; t.style.height = `${ Math.min( 90, t.scrollHeight ) }px`; }

} );
document.addEventListener( 'change', ( e ) => { grabbed = null; if ( e.target.id === 'load' ) { mark(); S.recipe = complete( { ...S.recipe, load: + e.target.value } ); touched( 'form' ); sync(); } store(); } );
document.addEventListener( 'dblclick', ( e ) => { const o = e.target.closest( '[data-sl]' ); if ( o ) { const i = o.querySelector( 'input' ); i.value = o.dataset.zero; i.dispatchEvent( new Event( 'input', { bubbles: true } ) ); i.dispatchEvent( new Event( 'change', { bubbles: true } ) ); } } );
document.addEventListener( 'submit', ( e ) => { const id = e.target.dataset.ask; if ( ! id ) return; e.preventDefault(); const t = e.target.querySelector( 'textarea' ), v = t.value.trim(); if ( ! v || S.status[ id ] === 'working' ) return; t.value = ''; if ( FIVE.includes( id ) ) { ui.tab[ id ] = 'chat'; render( id ); } think( id, v ); } );
document.addEventListener( 'keydown', ( e ) => { if ( e.key === 'Enter' && ! e.shiftKey && ! e.isComposing && e.target.matches?.( '.ask textarea' ) ) { e.preventDefault(); e.target.form.requestSubmit(); } if ( ( e.metaKey || e.ctrlKey ) && e.key.toLowerCase() === 'z' && ! e.target.matches?.( 'textarea, input[type=text]' ) ) { e.preventDefault(); DO[ e.shiftKey ? 'redo' : 'undo' ](); } } );
for ( const t of [ 'dragover', 'drop', 'dragleave' ] ) document.addEventListener( t, ( e ) => { e.preventDefault(); const z = $( '.drop' ); z?.classList.toggle( 'over', t === 'dragover' ); if ( t === 'drop' && e.dataTransfer.files.length ) attach( e.dataTransfer.files, idOf( e.target ) ?? 'ideation' ); } );
document.addEventListener( 'paste', ( e ) => { if ( e.clipboardData?.files.length ) attach( e.clipboardData.files, idOf( e.target ) ?? 'ideation' ); } );
function turn( c, id ) { // drag a result to walk round it
	c.addEventListener( 'pointerdown', ( e ) => { c.setPointerCapture( e.pointerId ); let x = e.clientX, y = e.clientY; const o = ui.orbit[ id ] ??= [ 0, 0, 1 ], mv = ( q ) => { o[ 0 ] -= ( q.clientX - x ) * 0.009; o[ 1 ] = Math.min( 0.8, Math.max( - 0.15, o[ 1 ] + ( q.clientY - y ) * 0.005 ) ); x = q.clientX; y = q.clientY; dirty.add( id ); }, up = () => { c.removeEventListener( 'pointermove', mv ); c.removeEventListener( 'pointerup', up ); c.removeEventListener( 'pointercancel', up ); }; c.addEventListener( 'pointermove', mv ); c.addEventListener( 'pointerup', up ); c.addEventListener( 'pointercancel', up ); } );
	c.addEventListener( 'dblclick', () => { ui.orbit[ id ] = null; dirty.add( id ); } );
}
document.addEventListener( 'pointerdown', ( e ) => { const c = e.target.closest?.( 'canvas[data-live]' ); if ( c && ! c.dataset.t ) { c.dataset.t = 1; turn( c, c.dataset.live ); c.dispatchEvent( new PointerEvent( 'pointerdown', { pointerId: e.pointerId, clientX: e.clientX, clientY: e.clientY } ) ); } }, true );

// ---------------------------------------------------------------- one loop draws whatever is being looked at
const viewOf = ( id ) => id === 'fitting' || id === 'result' ? 'form-front' : PAIR[ id ][ ui.angle[ id ] ]; let last = 0;
function loop( t ) {

	requestAnimationFrame( loop ); const dt = Math.min( 0.05, ( t - last ) / 1000 ); if ( ! ready || busy || document.hidden || ! $( '#welcome' ).hidden ) { last = t; return; }
	if ( small && t - last < 24 ) return; last = t; const { seen } = graph.near(), move = ( id ) => [ 'form', 'fitting', 'result' ].includes( id );
	if ( large ) { viewer.draw( large.c, viewOf( large.id ), { dt: move( large.id ) ? paused ? 0 : dt : - 1, orbit: ui.orbit[ large.id ] ?? undefined, neutral: large.id === 'body' } ); return; }
	const c = seen.includes( focus ) && cards[ focus ]?.querySelector( 'canvas[data-live]' ); if ( c && graph.z > 0.34 && ( move( focus ) && ! paused || dirty.has( focus ) ) ) { viewer.draw( c, viewOf( focus ), { dt: move( focus ) ? paused ? 0 : dt : - 1, orbit: ui.orbit[ focus ] ?? undefined, neutral: focus === 'body' } ); dirty.delete( focus ); return; }
	for ( const id of seen ) if ( dirty.has( id ) ) { dirty.delete( id ); const k = cards[ id ]?.querySelector( 'canvas[data-live]' ); if ( k ) { viewer.draw( k, viewOf( id ), { dt: move( id ) ? 0 : - 1, orbit: ui.orbit[ id ] ?? undefined, neutral: id === 'body' } ); return; } }

}
function hello( on ) { $( '#welcome' ).hidden = ! on; if ( ! on ) $( '#welcome' ).querySelectorAll( 'video' ).forEach( ( v ) => v.remove() ); }

// ---------------------------------------------------------------- begin
graph = new Graph( $( '#host' ), $( '#world' ), $( '#wires' ), { change: () => { const { best } = graph.near(); if ( best !== focus ) { focus = best; crumbs(); const b = $( `[data-go=${ best }]` ), o = $( '#crumbs' ); if ( b ) o.scrollTo( { left: b.offsetLeft - o.clientWidth / 2 + b.offsetWidth / 2, behavior: 'smooth' } ); if ( [ 'form', 'result', 'fitting' ].includes( best ) ) dirty.add( best ); } const z = $( '#dock output' ); if ( z ) z.textContent = `${ Math.round( graph.z * 100 ) }%`; } } );
$( '#dock' ).append( ...[ [ 'minus', 'Zoom out', () => graph.zoom( 0.8 ) ], null, [ 'plus', 'Zoom in', () => graph.zoom( 1.25 ) ], [ 'all', 'Fit all', () => graph.all() ] ].map( ( q ) => { if ( ! q ) return el( '<output>100%</output>' ); const b = el( `<button class="ib" aria-label="${ q[ 1 ] }" title="${ q[ 1 ] }">${ icon( q[ 0 ] ) }</button>` ); b.onclick = q[ 2 ]; return b; } ) );
tools(); all(); graph.focus( 'ideation', 0 ); addEventListener( 'resize', () => graph.focus( focus ?? 'ideation', 0 ) );
let saved = null; try { saved = JSON.parse( localStorage.getItem( 'gym3d-studio' ) ); } catch { /* none */ }
const W0 = $( '#welcome' ), pic = [ 'male-squat', 'female-pulldown', 'male-press' ].find( ( k ) => FILMS[ `./films/${ k }.mp4` ] || POSTERS[ `./films/${ k }.jpg` ] );
W0.innerHTML = `<div class="say"><h1>Build an athlete. Check the lift. Film it.</h1><p>Shape a lifelike person step by step, watch them move on real equipment, and see the form measured against exercise science.</p><div class="go"><button class="btn key" id="w-new" disabled>New project</button><button class="btn" id="w-open" disabled>Open</button>${ saved?.studio?.approved ? '<button class="btn" id="w-last" disabled>Continue last project</button>' : '' }</div><div class="bar"><i></i></div></div><div class="pic">${ ! pic ? '' : ! FILMS[ `./films/${ pic }.mp4` ] ? `<img src="${ POSTERS[ `./films/${ pic }.jpg` ] }" alt="Path-traced still of an athlete training">` : `<video muted loop playsinline autoplay poster="${ POSTERS[ `./films/${ pic }.jpg` ] ?? '' }" src="${ FILMS[ `./films/${ pic }.mp4` ] }" aria-label="Path-traced film of an athlete training"></video>` }</div>`;
const boot = async () => {

	agent = await new Agent().init(); viewer = new Viewer( { world: ( () => { try { return JSON.parse( localStorage.getItem( 'gym3d-atlas' ) )?.world; } catch { return undefined; } } )(), tier: small ? 'mobile' : 'high', max: small ? [ 1000, 1200 ] : [ 1200, 1200 ] } ); await viewer.use( S.recipe.who, ( e ) => { if ( e.total ) $( '.bar i', W0 ).style.width = `${ Math.min( 92, e.loaded / e.total * 92 ) }%`; } ); await sync();
	ready = true; render( 'ideation' ); const bar = $( '.bar', W0 ); if ( bar ) bar.style.visibility = 'hidden'; for ( const b of W0.querySelectorAll( '.btn' ) ) b.disabled = false;
	$( '#w-new' ).onclick = () => { hello( false ); graph.all( 0 ); setTimeout( () => graph.focus( 'ideation', 900 ), 350 ); }; $( '#w-open' ).onclick = () => DO.open(); if ( $( '#w-last' ) ) $( '#w-last' ).onclick = () => { hello( false ); load( saved, true ); }; requestAnimationFrame( loop ); window.__studio = { get S() { return S; }, viewer, agent, graph, approve, think, change, sync, load, read, idle: () => ! busy };

};
boot().catch( ( e ) => { console.error( e ); $( '.say p', W0 ).textContent = `The studio could not start: ${ e.message }. It needs WebGL 2.`; } );
