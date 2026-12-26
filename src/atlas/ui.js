// Panels: Form, Why, Coach. Text about training only ever comes from the checked claims in src/coach.
import { RAMP, rampAt } from './ramp.js';
import { DEEP } from './deep.js';
import { MOVES, formOf, thumbsOf } from './catalogue.js'; export { GROUPS } from './catalogue.js';
import { LIMITS } from './move.js';
import { pullsOf } from './stretch.js';
import { THUMBS } from '../humans/grip.js';
import { stepOf } from '../coach/ladders.js';
import { byId, source, forMove, MUSCLES, CONDITIONS, GOALS, advise, plan, ask } from '../coach/coach.js';

export const esc = ( s ) => String( s ).replace( /[&<>"]/g, ( c ) => ( { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' } )[ c ] );
export const NAMES = Object.fromEntries( Object.entries( MOVES ).map( ( [ k, x ] ) => [ k, x.label ] ) );
const pressed = ( b ) => `aria-pressed="${ !! b }"`;

const THUMB_CLAIM = { around: 'closed', same: 'open', hook: 'hook' };

export const cite = ( c ) => { const s = source( c.src ); return `<details class="cite"><summary>${ esc( s.line ) }</summary><blockquote>“${ esc( c.quote ) }”</blockquote><a href="${ esc( s.url ) }" target="_blank" rel="noopener">${ esc( s.t ) }</a></details>`; };
const claim = ( c ) => `<li class="claim"><p>${ esc( c.say ) }</p>${ cite( c ) }</li>`;
const rows = ( l ) => `<ul class="rows">${ l.map( claim ).join( '' ) }</ul>`;
const care = ( key, has ) => advise( key, has ).filter( ( a ) => a.level === 'care' ).map( ( a ) => `<div class="note"><p><b>${ esc( a.who ) }: read this first.</b> ${ esc( a.claim.say ) }</p>${ cite( a.claim ) }</div>` ).join( '' );
export const unitOf = ( f, v ) => `${ f.step < 0.1 ? v.toFixed( 2 ) : v }${ f.unit === '°' ? '°' : f.unit ? ` ${ f.unit }` : '' }`;

// ---- joints on show: the ones that travel
const JOINTS = { hipFlex: 'Hip bend', hipAbd: 'Hip outward', knee: 'Knee bend', ankle: 'Ankle', elev: 'Arm raise', elbow: 'Elbow bend', wristExt: 'Wrist', wristDev: 'Wrist to the side', lumbar: 'Low back' };
const val = ( s, k, side ) => k === 'lumbar' ? s.lumbar : s[ side ][ k ];
export function joints( samples, arm ) { // arm: the working hand of a drill shown on one hand

	const out = []; for ( const k in JOINTS ) { let best; for ( const side of arm && /^(elev|elbow|wrist)/.test( k ) ? [ arm ] : [ 'L', 'R' ] ) { const v = samples.map( ( s ) => val( s, k, side ) ).filter( Number.isFinite ); if ( ! v.length ) continue; const lo = Math.min( ...v ), hi = Math.max( ...v ); if ( ! best || hi - lo > best.hi - best.lo + 1 ) best = { k, side, lo, hi, label: JOINTS[ k ] }; } if ( best ) out.push( best ); }
	return out.sort( ( a, b ) => ( b.hi - b.lo ) - ( a.hi - a.lo ) ).slice( 0, 5 );

}
const pct = ( k, v ) => Math.min( 100, Math.max( 0, ( v - LIMITS[ k ][ 0 ] ) / ( LIMITS[ k ][ 1 ] - LIMITS[ k ][ 0 ] ) * 100 ) );
export function liveJoints( root, list, a ) { for ( const j of list ) { const o = root.querySelector( `[data-j=${ j.k }]` ); if ( ! o ) continue; const v = val( a, j.k, j.side ); o.querySelector( 's' ).style.left = `${ pct( j.k, v ) }%`; o.querySelector( '.num' ).textContent = `${ Math.round( v ) || 0 }°`; } }

/** How hard, as bars: level of of. */
export const rungs = ( n, of ) => `<i class="rungs" aria-hidden="true">${ Array.from( { length: of }, ( _, i ) => `<s${ i < n ? ' class="on"' : '' }></s>` ).join( '' ) }</i>`;
/** The easier and harder versions, each one tap away. */
function ladder( key ) {

	const m = stepOf( key ); if ( ! m ) return ''; const c = byId[ m.claim ], up = byId[ m.up ];
	return `<h2>Progressions: ${ esc( m.label.toLowerCase() ) }</h2><p class="soft" id="ladder-n">Level ${ m.level } of ${ m.of }. Start at 1 and move up. The levels compare these exercises with each other only.</p><ol class="ladder" aria-labelledby="ladder-n">${ m.steps.map( ( [ k, n ] ) => `<li><button data-go="${ k }" ${ k === key ? 'aria-current="step"' : '' }><span class="num"><span class="sr">Level </span>${ n }</span><b>${ esc( NAMES[ k ] ) }</b>${ rungs( n, m.of ) }</button></li>` ).join( '' ) }</ol>`
		+ `<ul class="rows"><li class="claim"><p><b>Why here.</b> ${ esc( c.say ) }</p>${ cite( c ) }</li><li class="claim"><p><b>When to move up.</b> ${ esc( up.say ) }</p>${ cite( up ) }</li></ul>`;

}
export function formTab( S, live ) {

	const X = MOVES[ S.key ], f = { ...formOf( X, S.who ), ...S.form }, T = thumbsOf( S.key ), loads = X.loads ?? [], load = S.load ?? X.start?.[ S.who ], i = loads.indexOf( load ), w = byId[ THUMB_CLAIM[ S.thumb ] ];
	return care( S.key, S.has )
		+ ( loads.length ? `<div class="field first"><div><span>Load</span></div><div class="step"><button data-load="-1" aria-label="Lighter" ${ i <= 0 ? 'disabled' : '' }>−</button><output>${ load } ${ esc( X.unit ?? '' ) }</output><button data-load="1" aria-label="Heavier" ${ i >= loads.length - 1 ? 'disabled' : '' }>+</button></div></div>` : '' )
		+ ( T.length ? `<div class="field ${ loads.length ? '' : 'first' }"><div><span>Thumb</span>${ T.length === 1 ? `<b>${ esc( THUMBS[ T[ 0 ] ].label ) }</b>` : '' }</div>${ T.length === 1 ? '' : `<div class="pick" role="group" aria-label="Thumb" style="margin-top:8px">${ T.map( ( k ) => `<button data-thumb="${ k }" ${ pressed( S.thumb === k ) }>${ esc( THUMBS[ k ].label ) }</button>` ).join( '' ) }</div>` }<div class="soft">${ esc( w.say ) }</div>${ cite( w ) }${ T.length === 1 ? `<p class="soft">${ esc( byId.open.say ) }</p>` : '' }</div>` : '' )
		+ Object.entries( X.form ?? {} ).map( ( [ k, o ] ) => `<div class="field"><div><label for="f-${ k }">${ esc( o.label ) }</label><output data-o="${ k }">${ unitOf( o, f[ k ] ) }</output></div><input type="range" id="f-${ k }" data-form="${ k }" min="${ o.min }" max="${ o.max }" step="${ o.step }" value="${ f[ k ] }"></div>` ).join( '' )
		+ ladder( S.key )
		+ `<h2>Measured on the athlete</h2><div id="checks">${ checks( live ) }</div>`
		+ `<h2>Joint angles now</h2><div id="joints">${ jointRows( live ) }</div><p class="soft" style="margin-top:10px">Full bar: the range the model may never leave. Shaded: the range this movement uses.</p>${ cite( byId.romdb ) }`
		+ ( S.custom ? `<p style="margin-top:22px">Body from your Studio athlete, ${ esc( S.custom ) }. <button class="link" id="plain">Use the original</button></p>` : '' );

}
export const jointRows = ( live ) => ( live?.joints ?? [] ).map( ( j ) => `<div class="joint" data-j="${ j.k }"><span>${ j.label }</span><i><u style="left:${ pct( j.k, j.lo ) }%;right:${ 100 - pct( j.k, j.hi ) }%"></u><s></s></i><span class="num"></span></div>` ).join( '' );
export const checks = ( live ) => live?.list?.length ? `<ul class="rows">${ live.list.map( ( c ) => `<li><div class="check"><b>${ esc( c.label ) }</b><span class="num ${ c.ok ? '' : 'off' }">${ esc( c.value ) }</span><span class="soft">Standard: ${ esc( c.target ) }${ c.ok ? '' : '. Outside it now.' }</span></div>${ cite( byId[ c.claim ] ) }</li>` ).join( '' ) }</ul>` : ! live ? '<p class="soft">Measuring.</p>' : '<p class="soft">No numeric standard was found for this exercise. The joints still stay inside normal limits.</p>';

export function whyTab( S ) {

	const X = MOVES[ S.key ], L = forMove( S.key ), pulls = pullsOf( X ), work = Object.entries( X.muscles ).filter( ( [ k ] ) => ! pulls[ k ] ), pull = Object.entries( pulls ).map( ( [ k, v ] ) => [ k, v.much ] );
	return ( pull.length ? `<h2>Being stretched</h2><p class="soft" style="margin-bottom:8px">Shown in ice blue. The bands on the body spread and brighten as the muscle lengthens, worked out from this athlete’s own joint angles. It is a guide to where to feel it, not a measurement of the muscle. Choose one to see it alone.</p>${ bars( S, pull, true ) }` : '' )
		+ ( work.length ? `<h2>Muscles at work</h2><p class="soft" style="margin-bottom:8px">${ pull.length ? 'Shown in orange. These hold the position.' : 'Bars show each muscle’s relative emphasis; with Muscles on, they follow the movement as it happens. The timing is a coaching judgement guided by published measurements, not a recording. Choose one to see it alone on the body.' }</p>${ bars( S, work ) }` : '' )
		+ [ [ 'How to do it', [ 'technique', 'grip' ] ], [ 'Stay safe', [ 'safety' ] ], [ 'What the research measured', [ 'mechanics', 'anatomy', 'motor', 'strength', 'athletic' ] ], [ 'In rehab', [ 'physio', 'cardiac', 'ot', 'ergo' ] ] ].map( ( [ t, k ] ) => { const l = L.filter( ( c ) => k.includes( c.topic ) ); return l.length ? `<h2>${ t }</h2>${ rows( l ) }` : ''; } ).join( '' );

}

const TRY = [ 'How wide should I grip?', 'Is this safe with back pain?', 'When can I lift after bypass surgery?', 'How should I set up my desk?', 'How many sets for muscle?' ];
export function answer( A ) {

	if ( ! A ) return ''; const open = `${ A.lead ? `<p class="lead">${ esc( A.lead ) }</p>` : '' }`, m = A.muscle && MUSCLES[ A.muscle ];
	if ( A.kind === 'urgent' ) return `<div class="urgent">${ open }${ rows( A.claims ) }</div>`;
	return `<div class="ans">${ open || '<p class="lead">What the sources say:</p>' }${ rows( A.claims ) }${ m ? `<p class="lead">${ esc( m[ 0 ] ) }</p><p>${ esc( m[ 1 ] ) }</p>${ cite( { src: m[ 2 ], quote: m[ 3 ] } ) }` : '' }${ A.moves.length ? `<p class="lead">Show me</p><div class="chips">${ A.moves.map( ( k ) => `<button data-go="${ k }">${ esc( NAMES[ k ] ) }</button>` ).join( '' ) }</div>` : '' }</div>`;

}
export function coachTab( S ) {

	const p = S.goal && plan( S.goal, S.days, S.has ), G = S.goal && GOALS[ S.goal ];
	return `<form class="ask" id="ask"><input name="q" value="${ esc( S.q ?? '' ) }" placeholder="Ask about an exercise, injury or joint" aria-label="Ask the coach" autocomplete="off" maxlength="240"><button>Ask</button></form><div id="answer" aria-live="polite">${ S.answer ? answer( S.answer ) : `<div class="chips">${ TRY.map( ( t ) => `<button data-try="${ t }">${ t }</button>` ).join( '' ) }</div>` }</div>`
		+ `<h2>About you</h2><p class="soft">Changes the warnings and the programme. It stays in this browser.</p><div class="chips">${ Object.entries( CONDITIONS ).map( ( [ k, c ] ) => `<button data-has="${ k }" ${ pressed( S.has.includes( k ) ) }>${ esc( c.label ) }</button>` ).join( '' ) }</div>`
		+ `<h2>Build a week</h2><div class="chips" style="margin-top:0">${ Object.entries( GOALS ).map( ( [ k, g ] ) => `<button data-goal="${ k }" ${ pressed( S.goal === k ) }>${ esc( g.label ) }</button>` ).join( '' ) }</div>`
		+ ( p ? `${ G.days[ 0 ] !== G.days[ 1 ] ? `<div class="pick" role="group" aria-label="Days a week" style="margin-top:12px">${ Array.from( { length: G.days[ 1 ] - G.days[ 0 ] + 1 }, ( _, i ) => G.days[ 0 ] + i ).map( ( d ) => `<button data-days="${ d }" ${ pressed( p.week.length === d ) }>${ d } days a week</button>` ).join( '' ) }</div>` : '' }<p class="lead">${ esc( p.dose ) }</p>${ p.clear ? '<div class="note"><p><b>Get cleared first.</b> Agree this with the clinician who knows your case before you start.</p></div>' : '' }${ p.week.map( ( d ) => `<div class="day"><b>Day ${ d.d }</b>${ d.day.map( ( k ) => `<button data-go="${ k }" aria-current="${ S.key === k }">${ esc( NAMES[ k ] ) }</button>` ).join( '' ) }</div>` ).join( '' ) }${ p.swapped.length ? `<h2>Changed for you</h2><ul class="rows">${ p.swapped.map( ( s ) => `<li class="claim"><p><b>${ esc( NAMES[ s.from ] ) }${ s.to ? `, now ${ esc( NAMES[ s.to ] ) }` : ', left out' }.</b> ${ esc( s.why.say ) }</p>${ cite( s.why ) }</li>` ).join( '' ) }</ul>` : '' }<h2>Why this dose</h2>${ rows( p.claims ) }` : '' )
		+ '<div class="note plain" style="margin:34px 0 0"><p>General information from published sources, matched by software. It is not a diagnosis, a prescription or medical clearance, and no clinician has reviewed it for you.</p></div>';

}
export { ask, CONDITIONS as known };
/** What is burning at this moment, in words and in the bars. */
export function lit( line, body, levels, only, X ) {

	const pulls = Object.fromEntries( Object.entries( pullsOf( X ) ).map( ( [ k, v ] ) => [ k, v.much ] ) ), use = { ...X.muscles, ...pulls }, name = ( l ) => l.map( ( x ) => muscleName( x[ 0 ] ) ).join( ', ' );

	const now = levels ? Object.entries( levels ).map( ( [ k, v ] ) => [ k, Math.max( ...v ) ] ).filter( ( x ) => ! only || x[ 0 ] === only ) : [], t = now.filter( ( x ) => x[ 1 ] > 0.5 ).sort( ( a, b ) => use[ b[ 0 ] ] - use[ a[ 0 ] ] ).slice( 0, innerWidth < 600 ? 2 : 4 ); const pull = t.filter( ( x ) => pulls[ x[ 0 ] ] ), text = pull.length ? `Stretching: ${ name( pull ) }` : name( t ); if ( line.textContent !== text ) { line.textContent = text; line.classList.toggle( 'pull', !! pull.length ); }
	for ( const b of body.querySelectorAll( '[data-muscle]' ) ) { const v = levels?.[ b.dataset.muscle ], x = v ? Math.max( ...v ) : use[ b.dataset.muscle ]; b.lastElementChild.style.transform = `scaleX(${ ( x ?? 0 ).toFixed( 2 ) })`; }

}
let shown = '';
/** Returns true when the card has come or gone, and with it the room for the picture. The card beside the body without skin: how hard each muscle works at this moment, left and right by themselves, in the colours it has on the body. levels: null puts it away. */
export function effort( el, levels, X ) {

	if ( ! levels ) { if ( shown ) { shown = ''; el.hidden = true; document.body.classList.remove( 'effort' ); return true; } return false; } const pulls = pullsOf( X ), keys = Object.keys( levels ).slice( 0, 8 ), id = X.label + keys.join();
	const came = ! shown; if ( shown !== id ) { shown = id; el.hidden = false; document.body.classList.add( 'effort' ); el.innerHTML = `<h2>${ keys.every( ( k ) => pulls[ k ] ) ? 'Muscle stretch' : X.stretch ? 'Stretch and effort' : 'Muscle effort' }</h2><p class="ends"><span>L</span><span>R</span></p><ul>${ keys.map( ( k ) => `<li data-k="${ k }"><b>${ esc( muscleName( k ) ) }${ DEEP[ k ] !== undefined ? '<small>deep</small>' : '' }</b><i class="l"><u></u></i><i><u></u></i></li>` ).join( '' ) }</ul><p class="scale"><em style="background:linear-gradient(90deg,${ keys.every( ( k ) => pulls[ k ] ) ? '#123440,var(--ice, #6fdcff)' : RAMP.map( ( [ a, c ] ) => `#${ c.toString( 16 ).padStart( 6, '0' ) } ${ a * 100 }%` ).join() })"></em><span>${ keys.every( ( k ) => pulls[ k ] ) ? 'slack' : 'rest' }</span><span>${ keys.every( ( k ) => pulls[ k ] ) ? 'long' : 'full' }</span></p><p class="fine">An estimate for each phase of the movement, not a measurement.</p>`; }
	for ( const li of el.querySelectorAll( 'li' ) ) { const v = levels[ li.dataset.k ] ?? [ 0, 0 ], ice = pulls[ li.dataset.k ]; li.querySelectorAll( 'u' ).forEach( ( u, i ) => { u.style.transform = `scaleX(${ Math.max( 0.02, v[ i ] ).toFixed( 3 ) })`; u.style.background = ice ? 'var(--ice)' : `#${ rampAt( v[ i ] ).getHexString() }`; } ); } return came;

}
/** A bar per muscle, longest first. */
const bars = ( S, l, pull ) => l.sort( ( a, b ) => b[ 1 ] - a[ 1 ] ).map( ( [ k, v ] ) => { const m = MUSCLES[ k ]; return `<button class="muscle${ pull ? ' pull' : '' }" data-muscle="${ k }" aria-expanded="${ S.only === k }"><b>${ esc( m?.[ 0 ] ?? k ) }</b><i style="transform:scaleX(${ v })"></i></button>${ S.only === k && m ? `<p>${ esc( m[ 1 ] ) }</p>${ cite( { src: m[ 2 ], quote: m[ 3 ] } ) }` : '' }`; } ).join( '' );
export const muscleName = ( k ) => MUSCLES[ k ]?.[ 0 ] ?? k;
