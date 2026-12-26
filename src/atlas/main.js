// GYM3D Movement Atlas: pick any exercise, see it done to its published standard, ask why.
import { briefer } from './rules.js';
import { Raycaster } from 'three';
import { Scene } from './scene.js';
import { early } from '../humans/pack.js';
import { STUDIO, EDIT } from '../humans/files.js';
import { MOVES, SECTIONS, inGroup, formOf } from './catalogue.js';
import { measure } from './standards.js';
import { WORLDS, LAB } from '../humans/looks.js';
import { stepOf, climb } from '../coach/ladders.js';
import * as UI from './ui.js';

const $ = ( s ) => document.querySelector( s ), all = ( s ) => document.querySelectorAll( s ), q = new URLSearchParams( location.search ), KEY = 'gym3d-atlas', mobile = matchMedia( '(max-width: 860px)' ), narrow = matchMedia( '(max-width: 1280px)' );
const calm = matchMedia( '(prefers-reduced-motion: reduce)' ).matches, still = q.has( 'still' ), tier = q.get( 'tier' ) ?? ( matchMedia( '(pointer: coarse)' ).matches ? 'mobile' : 'high' );
const box = ( k ) => { try { return JSON.parse( localStorage.getItem( k ) ) ?? {}; } catch { return {}; } }, was = box( KEY );
const S = { who: was.who === 'female' ? 'female' : 'male', key: 'pulldown', form: {}, load: undefined, thumb: 'around', feet: 'own', whole: was.whole !== false, world: WORLDS[ was.world ] ? was.world : 'ultramarine', tab: 'form', has: Array.isArray( was.has ) ? was.has.filter( ( k ) => typeof k === 'string' && k in UI.known ) : [], goal: null, days: 3, only: null, glow: false, pull: was.pull !== false, plain: !! was.plain, find: '' };
if ( MOVES[ was.key ] ) S.key = was.key; { const h = location.hash.slice( 1 ); if ( MOVES[ h ] ) S.key = h; } for ( const k of [ 'who', 'key', 'world', 'tab' ] ) if ( q.get( k ) ) S[ k ] = q.get( k ); if ( ! MOVES[ S.key ] ) S.key = 'pulldown';
const save = () => { try { localStorage.setItem( KEY, JSON.stringify( { who: S.who, key: S.key, world: S.world, has: S.has, plain: S.plain, pull: S.pull, whole: S.whole } ) ); } catch { /* private window */ } };
const studio = box( 'gym3d-studio' ), bodyOf = ( who ) => ! S.plain && studio.who === who && studio.shape && ( Object.keys( studio.shape ).length || studio.look ) ? { shape: studio.shape, look: studio.look } : undefined;

let live = null, said = 0, lit = 0, due = 0;
const free = () => { const w = innerWidth, h = innerHeight, row = $( '#musview' ).hidden ? 0 : 36; // the second row, On the skin / Whole body
  if ( mobile.matches ) { const f = document.body.classList.contains( 'fold' ), top = $( '#panel' ).offsetHeight; return { l: 0, r: document.body.classList.contains( 'feet' ) || document.body.classList.contains( 'effort' ) ? w - ( f ? 150 : 140 ) : w, t: 74, b: h - ( f ? 52 : top ) - 88 - row }; } const side = $( '#panel' ).offsetWidth; const card = document.body.classList.contains( 'effort' ) && ! document.body.classList.contains( 'feet' ); return { l: narrow.matches ? card ? 250 : 0 : 330, r: w - side - ( document.body.classList.contains( 'feet' ) || card && ! narrow.matches ? 280 : 0 ), t: 66, b: h - 118 - ( row && ! mobile.matches ? 24 : 0 ) }; };
const V = new Scene( $( '#view' ), { tier, still, calm, free, on: { rep: count, phase: cue, view: () => mark(), tick, lost() { note( 'The graphics context was lost. Reload to continue.' ); } } } );
const note = ( t ) => { $( '#loading' ).classList.toggle( 'under', false ); document.body.append( $( '#loading' ) ); $( '#load-note' ).textContent = t; $( '#loading' ).hidden = false; };

let held = 0;
/** Muscles light up when asked; a stretch shows what it stretches unless that was switched off. */
const glows = ( key = S.key ) => MOVES[ key ].stretch ? S.pull : S.glow;
function cue( p = V.act?.phase ) { const X = MOVES[ S.key ]; $( '#cue' ).textContent = p === 'rest' ? 'Rest' : X.phases?.[ p ] ?? ''; if ( narrow.matches && ! mobile.matches ) under(); }
function count() { const a = V.act, X = MOVES[ S.key ]; if ( a ) $( '#rep' ).textContent = X.cycle ? '' : `${ Math.min( a.reps, a.rep + 1 ) } of ${ a.reps }${ a.left > 0 && a.time.hold > 2 ? `, ${ briefer( X, a.time.hold ) ? 'demo ' : '' }hold ${ Math.ceil( a.left ) } s` : '' }`; }
function tick( now ) { if ( ! V.act ) return; { const n = V.act.time.hold > 2 ? Math.ceil( V.act.left ?? 0 ) : 0; if ( n !== held ) { held = n; count(); } }  // a long hold counts down, so that it never looks as if the set had stopped
	 if ( now - lit > 100 ) { lit = now; UI.lit( $( '#lit' ), $( '#body' ), V.levels, S.only, MOVES[ S.key ] ); if ( UI.effort( $( '#effort' ), S.whole && glows() ? V.levels : null, MOVES[ S.key ] ) ) { V.resize(); V.frame( V.view ?? 'main' ); } } if ( document.activeElement !== $( '#scrub' ) || V.playing ) $( '#scrub' ).value = V.p; if ( now - said > 90 && S.tab === 'form' && live ) { said = now; UI.liveJoints( $( '#body' ), live.joints, V.e.angles() ); } }

function world( name, cut ) { S.world = name; ink(); V.world( name, cut ); mark(); }
/** The page goes with the picture: dark while the body is looked at without its skin. */
function ink() { const w = glows() && S.whole ? LAB : WORLDS[ S.world ], css = document.documentElement, day = w.ink !== '#ffffff', hex = '#' + w.set.toString( 16 ).padStart( 6, '0' ); css.style.setProperty( '--set', hex ); css.style.setProperty( '--ink', w.ink ); css.style.setProperty( '--paper', day ? '#ffffff' : '#0b0c0d' ); css.toggleAttribute( 'data-day', day ); $( 'meta[name=theme-color]' ).content = hex; }
function glow() { const was = $( '#musview' ).hidden; V.muscles( glows(), S.only, S.whole ); ink(); mark(); if ( $( '#musview' ).hidden !== was ) { V.resize(); V.frame( V.view ?? 'main' ); } }
function mark() {

	const on = ( s, f ) => { for ( const b of all( s ) ) b.setAttribute( 'aria-pressed', f( b ) ); }; on( '[data-who]', ( b ) => b.dataset.who === S.who ); on( '[data-view]', ( b ) => b.dataset.view === V.view ); on( '[data-world]', ( b ) => b.dataset.world === S.world ); on( '#muscles', () => glows() ); on( '[data-body]', ( b ) => ( b.dataset.body === 'whole' ) === S.whole ); $( '#musview' ).hidden = ! glows(); document.body.classList.toggle( 'lab', glows() && S.whole ); $( '#muscles' ).textContent = MOVES[ S.key ].stretch ? 'Stretch' : 'Muscles'; on( '#slow', () => V.speed < 1 );
	for ( const b of all( '[data-tab]' ) ) b.setAttribute( 'aria-selected', b.dataset.tab === S.tab ); for ( const b of all( '#list button' ) ) b.setAttribute( 'aria-current', b.dataset.go === S.key ); $( '#play' ).dataset.on = V.playing; $( '#play' ).setAttribute( 'aria-label', V.playing ? 'Pause' : 'Play' ); $( '[data-view=grip]' ).hidden = MOVES[ S.key ].grip === false; on( '[data-feet]', ( b ) => b.dataset.feet === ( S.feet !== 'own' ? S.feet : ( bodyOf( S.who )?.look?.shoeCut ?? 'bare' ) === 'bare' ? 'bare' : 'shoe' ) ); $( '#body' ).setAttribute( 'aria-labelledby', `t-${ S.tab }` );

}
/** On narrow screens the effort card stands under the title, however many lines that takes. */
function under() { const y = Math.round( $( '#now' ).getBoundingClientRect().bottom ); if ( y > ( under.y ?? 0 ) || under.key !== S.key ) { under.y = y; under.key = S.key; document.documentElement.style.setProperty( '--under', `${ y + 14 }px` ); } }
function title() { const X = MOVES[ S.key ]; $( '#name' ).textContent = X.label.replace( 'Countermovement', 'Counter\u00ADmovement' ); $( '#kit' ).textContent = [ X.kit, stepOf( S.key ) && `Level ${ stepOf( S.key ).level } of ${ stepOf( S.key ).of }` ].filter( Boolean ).join( ' · ' ); document.title = `${ X.label } · GYM3D Movement Atlas`; cue(); count(); if ( ! narrow.matches ) $( '#index' ).style.top = `${ Math.round( $( '#now' ).getBoundingClientRect().bottom + 14 ) }px`; else $( '#index' ).style.top = ''; }
const level = ( k ) => { const s = stepOf( k ); return s ? `&nbsp;<small title="${ s.label } progression, level ${ s.level } of ${ s.of }"><span class="sr">level </span>${ s.level }<span aria-hidden="true">/</span><span class="sr"> of </span>${ s.of }</small>` : ''; };
function list() { const f = S.find.trim().toLowerCase(), hit = ( k ) => { const X = MOVES[ k ]; return ! f || `${ X.label } ${ X.group } ${ Object.keys( SECTIONS ).filter( ( g ) => SECTIONS[ g ].includes( k ) ).join( ' ' ) } ${ X.kit } ${ Object.keys( { ...X.muscles, ...X.stretch } ).map( UI.muscleName ).join( ' ' ) }`.toLowerCase().includes( f ); }; const h = UI.GROUPS.map( ( g ) => { const l = climb( inGroup( g ).filter( hit ) ); return l.length ? `<section><h2>${ g }</h2>${ l.map( ( k ) => `<button data-go="${ k }">${ UI.esc( MOVES[ k ].label ) }${ level( k ) }</button>` ).join( '' ) }</section>` : ''; } ).join( '' ); $( '#list' ).innerHTML = h && h + '<section class="more"><h2>More</h2><button data-studio>Athlete studio</button></section>' || '<p class="none">Nothing by that name. Try a muscle, such as glutes.</p>'; mark(); }
function panel( top = false ) { const b = $( '#body' ), y = b.scrollTop; S.custom = bodyOf( S.who ) ? studio.name ?? 'custom' : null; b.innerHTML = S.tab === 'form' ? UI.formTab( S, live ) : S.tab === 'why' ? UI.whyTab( S ) : UI.coachTab( S ); b.scrollTop = top ? 0 : y; mark(); }

/** Bring the picture in line with the state. Latest call wins. */
async function apply( progress ) {

	const key = S.key, e = await V.use( { who: S.who, key, form: { ...formOf( MOVES[ key ], S.who ), ...S.form }, load: S.load, thumb: S.thumb, body: bodyOf( S.who ), feet: S.feet }, progress ); if ( ! e ) return;
	if ( live && ! still ) await new Promise( ( r ) => requestAnimationFrame( () => setTimeout( r ) ) ); if ( V.e !== e ) return; // picture first, readings after
	const p = V.p, m = e.read ??= measure( key, e ); live = { list: m.list, joints: UI.joints( m.samples, MOVES[ key ].close?.on[ 0 ].slice( - 1 ) ) }; if ( V.playing ) V.act.update( 1e-4, V.cam ); else V.pose( p ?? 0 );
	if ( S.tab === 'form' && $( '#checks' ) ) { $( '#checks' ).innerHTML = UI.checks( live ); $( '#joints' ).innerHTML = UI.jointRows( live ); } cue(); count(); return e;

}
const fail = ( e ) => { console.error( e ); $( '#cue' ).textContent = 'This did not load. Check the connection and choose it again.'; };
function go( key ) {

	S.key = key; S.form = {}; S.load = undefined; S.thumb = 'around'; S.only = null; live = null; V.muscles( glows( key ), null, S.whole ); ink(); V.view ??= 'main'; if ( V.view === 'grip' && MOVES[ key ].grip === false ) V.view = 'main'; $( '#index' ).classList.remove( 'open' ); $( '#browse' ).setAttribute( 'aria-expanded', 'false' );
	try { history.replaceState( null, '', `#${ key }` ); } catch { /* sandboxed frame */ } title(); panel( S.tab !== 'coach' ); save(); return apply().catch( fail );

}

document.addEventListener( 'click', ( ev ) => {

	const b = ev.target.closest( 'button' ); if ( ! b ) return; const d = b.dataset;
	if ( d.go ) go( d.go );
	else if ( d.who ) { if ( d.who === S.who ) return; S.who = d.who; S.load = undefined; S.form = {}; live = null; panel(); save(); b.setAttribute( 'aria-busy', 'true' ); apply( ( e ) => { if ( e.loaded ) $( '#cue' ).textContent = `Loading athlete, ${ ( e.loaded / 1e6 ).toFixed( 0 ) } MB`; } ).catch( fail ).finally( () => b.removeAttribute( 'aria-busy' ) ); }
	else if ( d.world ) { world( d.world ); save(); } else if ( d.view ) { feet( d.view === 'feet' ); V.resize(); V.frame( d.view ); mark(); }
	else if ( d.feet ) { S.feet = d.feet; mark(); live = null; apply().catch( fail ); }
	else if ( d.tab ) { if ( document.body.classList.contains( 'fold' ) ) fold( false ); S.tab = d.tab; panel( true ); }
	else if ( d.load ) { const X = MOVES[ S.key ], i = X.loads.indexOf( S.load ?? X.start[ S.who ] ) + Number( d.load ); if ( X.loads[ i ] === undefined ) return; S.load = X.loads[ i ]; panel(); $( `[data-load="${ d.load }"]:not(:disabled)` )?.focus(); apply().catch( fail ); }
	else if ( d.thumb ) { S.thumb = d.thumb; panel(); $( `[data-thumb=${ d.thumb }]` ).focus(); if ( V.view !== 'grip' ) V.frame( 'grip' ); mark(); apply().catch( fail ); }
	else if ( d.muscle ) { S.only = S.only === d.muscle ? null : d.muscle; glow(); panel(); $( `[data-muscle=${ d.muscle }]` ).focus(); }
	else if ( d.body ) { S.whole = d.body === 'whole'; save(); glow(); }
	else if ( d.has ) { S.has = S.has.includes( d.has ) ? S.has.filter( ( k ) => k !== d.has ) : [ ...S.has, d.has ]; save(); panel(); $( `[data-has=${ d.has }]` ).focus(); }
	else if ( d.goal ) { S.goal = S.goal === d.goal ? null : d.goal; panel(); $( `[data-goal=${ d.goal }]` ).focus(); } else if ( d.days ) { S.days = Number( d.days ); panel(); $( `[data-days="${ d.days }"]` ).focus(); }
	else if ( d.try ) question( d.try ); else if ( 'studio' in d ) openStudio();
	else ( { play() { V.play( ! V.playing ); mark(); }, slow() { V.speed = V.speed < 1 ? 1 : 0.3; mark(); }, muscles() { if ( MOVES[ S.key ].stretch ) { S.pull = ! S.pull; save(); } else S.glow = ! S.glow; if ( ! glows() ) S.only = null; glow(); if ( S.tab === 'why' ) panel(); }, browse() { $( '#index' ).classList.add( 'open' ); b.setAttribute( 'aria-expanded', 'true' ); $( '#shut' ).focus(); }, shut() { $( '#index' ).classList.remove( 'open' ); $( '#browse' ).setAttribute( 'aria-expanded', 'false' ); $( '#browse' ).focus(); }, fold: () => fold(), plain() { S.plain = true; save(); panel(); apply().catch( fail ); }, 'to-studio': openStudio } )[ b.id ]?.();

} );
/** The footprint card comes with the camera on the feet, and stays while somebody looks round. */
function feet( on ) { $( '#feet' ).hidden = ! on; document.body.classList.toggle( 'feet', on ); V.footprint( V.p, on ? $( '#feet .card' ) : null ); if ( ! on && S.feet !== 'own' ) { S.feet = 'own'; live = null; apply().catch( fail ); } }
function fold( on = ! document.body.classList.contains( 'fold' ) ) { document.body.classList.toggle( 'fold', on ); $( '#fold' ).setAttribute( 'aria-label', on ? 'Show details' : 'Hide details' ); V.resize(); if ( V.view ) V.frame( V.view ); }
function question( t ) { S.q = t; S.answer = UI.ask( t, { names: UI.NAMES, now: S.key, has: S.has } ); panel( true ); }
document.addEventListener( 'submit', ( e ) => { e.preventDefault(); const t = new FormData( e.target ).get( 'q' ).trim(); if ( t ) { question( t ); $( '#ask input' ).focus( { preventScroll: true } ); } } );
document.addEventListener( 'input', ( e ) => { const t = e.target; if ( t.id === 'find' ) { S.find = t.value; list(); } else if ( t.id === 'scrub' ) { V.seek( Number( t.value ) ); mark(); } else if ( t.dataset.form ) { const k = t.dataset.form, v = Number( t.value ); S.form = { ...S.form, [ k ]: v }; $( `[data-o=${ k }]` ).textContent = UI.unitOf( MOVES[ S.key ].form[ k ], v ); if ( ! due ) due = requestAnimationFrame( () => { due = 0; apply().catch( fail ); } ); } } );
document.addEventListener( 'keydown', ( e ) => { if ( e.code === 'Space' && ! e.target.closest?.( 'button, input, textarea, select, summary, a, [contenteditable], .card' ) ) { e.preventDefault(); $( '#play' ).click(); } if ( e.key === 'Escape' && $( '#index' ).classList.contains( 'open' ) ) $( '#shut' ).click(); } );
document.addEventListener( 'pointerover', ( ev ) => { const d = ev.target.closest?.( 'button' )?.dataset; if ( d?.go ) V.warm( d.go ); else if ( d?.who && ! V.people[ d.who ] ) { early( STUDIO[ d.who ] ); early( EDIT[ d.who ] ); } } );
addEventListener( 'hashchange', () => { const h = location.hash.slice( 1 ); if ( h === 'studio' ) openStudio(); else if ( MOVES[ h ] && h !== S.key ) go( h ); } );

/** The athlete studio takes over the page. Coming back is a reload, so nothing of either view lingers. */
async function openStudio() { V.stop(); note( 'Opening the studio' ); const { open } = await import( '../studio/open.js' ); await open(); }

let size = ''; new ResizeObserver( () => { const k = `${ innerWidth }x${ innerHeight }`; if ( k === size ) return; size = k; V.resize(); title(); if ( V.e ) V.frame( V.view ?? 'main', true ); } ).observe( $( '#view' ) );
$( '#worlds' ).innerHTML = Object.entries( WORLDS ).map( ( [ k, w ] ) => `<button data-world="${ k }" aria-label="${ w.label }" style="--c:#${ w.set.toString( 16 ).padStart( 6, '0' ) }"></button>` ).join( '' );
window.gym3d = { V, S, Ray: Raycaster, go, apply, world, question, panel, live: () => live };
( async () => {

	if ( location.hash === '#studio' ) { await openStudio(); return; }
	try {

		V.resize(); V.muscles( glows(), null, S.whole ); list(); title(); world( S.world, true ); panel( true ); document.fonts?.ready.then( title ); { const l = $( '#loading' ); $( '#view' ).after( l ); l.classList.add( 'under' ); } // the list and the panels work while the athlete is on the way
		await apply( ( e ) => { if ( e.loaded ) $( '#load-note' ).textContent = `Loading athlete, ${ ( e.loaded / 1e6 ).toFixed( 0 ) } MB`; } ); while ( ! V.e ) await new Promise( ( r ) => setTimeout( r, 30 ) ); /* another exercise was chosen meanwhile */ V.draw(); $( '#loading' ).hidden = true; if ( ! still ) { V.start(); V.settling.finally( () => V.stock() ); } else await V.settling; window.__ready = true;

	} catch ( e ) { console.error( e ); note( 'The athlete could not be loaded. Check the connection and reload.' ); }

} )();
