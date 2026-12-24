// Which part of which foot is on the ground, at this moment and through the whole movement. Read off the sole of whatever is worn, as posed; it is where the
// foot touches, not how hard it presses. Drawn as a footprint of small cells, the way a pressure insole shows it.
import * as THREE from 'three';
import { soleOf } from '../humans/shoes.js';

const v = new THREE.Vector3(), w = new THREE.Vector3(), UP = new THREE.Vector3( 0, 1, 0 ), SIDES = [ 'L', 'R' ], FEEL = 0.0032; // metres of give in skin, foam and rubber
/** Rows of the timeline from the heel forward: [ name, regions ]. */
export const ROWS = [ [ 'Heel', [ 'heelOut', 'heelIn' ] ], [ 'Arch', [ 'mid' ] ], [ 'Ball, little toe side', [ 'm5', 'm4' ] ], [ 'Ball, middle', [ 'm3', 'm2' ] ], [ 'Ball, big toe side', [ 'm1' ] ], [ 'Toes 2 to 5', [ 't2', 't3', 't4', 't5' ] ], [ 'Big toe', [ 't1' ] ] ];
export const TOE = { t1: 'big toe', t2: 'second toe', t3: 'third toe', t4: 'fourth toe', t5: 'little toe' };

/** The surface under this foot: the one it was planted on, or the highest one the movement uses that is not above it. */
function ground( e, i, low ) { const t = e.tread?.[ i ]; if ( t ) return t; const y = ( e.floors ?? [ e.m?.userData.top ?? 0 ] ).filter( ( y ) => y <= low + 0.006 ).sort( ( a, b ) => b - a )[ 0 ] ?? 0; return { p: w.set( 0, y, 0 ), n: UP }; }

/** One foot now: { cells: [ { x, z, r, on } ], on: { region: 0 to 1 }, up: how far off the ground, angle: toes up against the ground } */
export function footing( e, i ) {

	const P = e.h.pose, s = SIDES[ i ], S = soleOf( e.h )[ i ], A = P.at( `foot.${ s }` ), q = P.rot( `foot.${ s }` ), T = [ 1, 2, 3, 4, 5 ].map( ( k ) => [ P.at( `toe${ k }-1.${ s }` ), P.rot( `toe${ k }-1.${ s }` ) ] );
	const at = S.pts.map( ( c ) => { const o = new THREE.Vector3(); if ( c.w[ 0 ] ) o.addScaledVector( v.copy( c.at ).applyQuaternion( q ).add( A ), c.w[ 0 ] ); for ( let k = 0; k < 5; k ++ ) if ( c.w[ k + 1 ] ) o.addScaledVector( v.copy( c.toe[ k ] ).applyQuaternion( T[ k ][ 1 ] ).add( T[ k ][ 0 ] ), c.w[ k + 1 ] ); return o; } );
	const feel = FEEL * ( e.h.meshes.shoe.visible ? 1 : 1.4 ), g = ground( e, i, Math.min( ...at.map( ( o ) => o.y ) ) ), gap = at.map( ( o ) => v.copy( o ).sub( g.p ).dot( g.n ) ), on = {}, up = Math.min( ...gap ), cells = S.pts.map( ( c, k ) => { const x = 1 - THREE.MathUtils.smoothstep( gap[ k ], feel * 0.6, feel * 1.9 ); on[ c.r ] = Math.max( on[ c.r ] ?? 0, x ); return { x: c.p.x - S.a.x, z: c.p.z - S.a.z, r: c.r, on: x }; } );
	const d = v.set( 0, 0, 1 ).applyQuaternion( q ), angle = Math.asin( THREE.MathUtils.clamp( d.dot( g.n ), - 1, 1 ) ) * 180 / Math.PI; return { cells, on, up, angle };

}

/** What is going on, in words a trainer uses. */
export function saying( f ) {

	const o = ( ...r ) => Math.max( ...r.map( ( k ) => f.on[ k ] ?? 0 ) ) > 0.5, heel = o( 'heelIn', 'heelOut' ), out = o( 'm4', 'm5' ), mid = o( 'm2', 'm3' ), inn = o( 'm1' ), toes = Object.keys( TOE ).filter( ( k ) => o( k ) ), ball = out || mid || inn;
	if ( f.up > 0.006 || ! heel && ! ball && ! toes.length ) return 'In the air'; if ( heel && ! ball && ! toes.length ) return f.on.heelOut > 0.5 && ! ( f.on.heelIn > 0.5 ) ? 'Heel down, outer edge' : 'Heel down'; if ( heel && out && ! inn ) return 'Rolling on from the outer edge'; if ( heel ) return 'Whole foot down';
	if ( ball ) return out && ! inn ? 'On the outer ball' : inn && ! out ? 'Rolling off the inner ball and toes' : 'On the ball and toes'; return toes.length === 1 ? `Last off: the ${ TOE[ toes[ 0 ] ] }` : `On the toes`;

}

/** The movement in n steps: for each foot which row touches when, and the largest toe and ankle angles. Leaves the body where it was asked to be. */
export function through( e, p = 0, n = 60 ) {

	const solve = ( x ) => e.solve( { p: x, effort: 0.4 } ), out = [ 0, 1 ].map( () => ( { rows: ROWS.map( () => [] ), first: null, last: null, down: 0, mtp: - 99, strike: null } ) ), ys = new Set( [ e.m?.userData.top ?? 0 ] ); e.floors = null; const N = e.cycle ? n : n + 1, at = ( k ) => k / n;
	for ( let k = 0; k < N; k += 3 ) { solve( at( k ) ); for ( const t of e.tread ?? [] ) if ( t && t.n.y > 0.99 ) ys.add( Math.round( t.p.y * 1000 ) / 1000 ); } e.floors = [ ...ys ];
	const F = []; for ( let k = 0; k < N; k ++ ) { solve( at( k ) ); const a = e.angles?.(); F.push( [ 0, 1 ].map( ( i ) => { const f = footing( e, i ), o = out[ i ]; ROWS.forEach( ( [ , r ], j ) => o.rows[ j ].push( Math.max( ...r.map( ( x ) => f.on[ x ] ?? 0 ) ) ) ); const down = Object.values( f.on ).some( ( x ) => x > 0.5 ); if ( down ) { o.down ++; if ( a ) o.mtp = Math.max( o.mtp, a[ SIDES[ i ] ].mtp ); } return { down, on: f.on, angle: f.angle }; } ) ); }
	for ( const i of [ 0, 1 ] ) { const o = out[ i ], k = F.findIndex( ( f, j ) => f[ i ].down && ! F[ ( j + N - 1 ) % N ][ i ].down ); o.down /= N; if ( k < 0 || ! e.cycle ) continue; const f = F[ k ][ i ]; o.strike = f.angle; let j = k; while ( F[ ( j + 1 ) % N ][ i ].down && j < k + N ) j ++; o.from = at( k ); o.last = Object.entries( F[ j % N ][ i ].on ).filter( ( [ , x ] ) => x > 0.5 ).map( ( [ r ] ) => r ); }
	solve( p ); return out;

}

/** The angle at landing puts a running foot into one of three groups: Altman and Davis 2012. */
export const strikeOf = ( a ) => a > 8 ? 'Heel first' : a < - 1.6 ? 'Ball of the foot first' : 'Midfoot';

const esc = ( s ) => String( s ).replace( /[<&]/g, '' );
/** The card. draw() once a frame while it is on show. */
export class FootCard {

	constructor( el ) { this.el = el; }
	/** Everything that stays the same for this movement on this body. */
	set( e, title, p ) {

		this.e = e; const C = this.C = through( e, p ), F = [ footing( e, 0 ), footing( e, 1 ) ], z = F.flatMap( ( f ) => f.cells.map( ( c ) => c.z ) ), z0 = Math.min( ...z ), z1 = Math.max( ...z ), H = ( z1 - z0 ) * 100 + 2;
		// seen from above with the toes up: the left foot is on the left
		const print = ( f, x ) => `<g transform="translate(${ x } 0)">${ f.cells.map( ( c ) => `<circle cx="${ ( - c.x * 100 ).toFixed( 2 ) }" cy="${ ( ( z1 - c.z ) * 100 + 1 ).toFixed( 2 ) }" r=".18"/>` ).join( '' ) }</g>`;
		const near = this.near = C[ 0 ].down || ! C[ 1 ].down ? 0 : 1, c = C[ near ], n = c.rows[ 0 ].length, bar = ( r ) => { let o = '', s = - 1; for ( let k = 0; k <= n; k ++ ) { const on = k < n && r[ k ] > 0.5; if ( on && s < 0 ) s = k; if ( ! on && s >= 0 ) { o += `<i style="left:${ ( s / n * 100 ).toFixed( 1 ) }%;width:${ ( ( k - s ) / n * 100 ).toFixed( 1 ) }%"></i>`; s = - 1; } } return o; };
		const move = c.down > 0.02 && c.down < 0.98 || c.rows.some( ( r ) => Math.max( ...r ) - Math.min( ...r ) > 0.5 );
		this.el.innerHTML = `<div class="prints"><span>L</span><svg viewBox="-12 0 24 ${ H.toFixed( 1 ) }" role="img" aria-label="Both soles from above, lit where they touch the ground">${ print( F[ 0 ], - 6.2 ) }${ print( F[ 1 ], 6.2 ) }</svg><span>R</span></div><p class="say" aria-live="off"></p><dl><div><dt>Ankle</dt><dd data-a></dd></div><div><dt>Big toe joint</dt><dd data-t></dd></div></dl>`
			+ ( move ? `<div class="lanes" aria-label="${ esc( title ) }: which part of the ${ near ? 'right' : 'left' } foot is down, and when"><b></b>${ ROWS.map( ( [ t ], j ) => `<div><span>${ t }</span><em>${ bar( c.rows[ j ] ) }</em></div>` ).join( '' ) }</div>` : '' ) + `<p class="fine">${ move && e.period && e.cycle ? `${ near ? 'Right' : 'Left' } foot down ${ Math.round( c.down * 100 ) } % of each cycle${ c.strike !== null && e.X.form?.strike ? `. ${ strikeOf( c.strike ) }, ${ Math.round( c.strike ) }°` : '' }. ` : '' }Shows where the sole touches in this pose. It is not a pressure measurement.</p>`;
		this.dots = [ ...this.el.querySelectorAll( 'svg g' ) ].map( ( g ) => [ ...g.children ] );
		this.head = this.el.querySelector( '.lanes b' ); this.draw( p );

	}
	draw( p ) {

		const e = this.e; if ( ! e ) return; const F = [ footing( e, 0 ), footing( e, 1 ) ], a = e.angles?.(); F.forEach( ( f, i ) => f.cells.forEach( ( c, k ) => { const q = Math.round( c.on * 8 ), d = this.dots[ i ][ k ]; if ( d.q !== q ) { d.q = q; d.setAttribute( 'r', ( 0.18 + 0.30 * q / 8 ).toFixed( 2 ) ); d.style.fillOpacity = ( 0.28 + 0.72 * q / 8 ).toFixed( 2 ); d.classList.toggle( 'on', q > 3 ); } } ) );
		const s = SIDES[ this.near ], put = ( q, t ) => { const n = this.el.querySelector( q ); if ( n.textContent !== t ) n.textContent = t; }, A = a && Math.round( a[ s ].ankle ), M = a && Math.round( a[ s ].mtp ); const word = saying( F[ this.near ] ); put( '.say', `${ this.near ? 'Right' : 'Left' } foot: ${ word[ 0 ].toLowerCase() }${ word.slice( 1 ) }` ); this.el.querySelector( 'dl' ).hidden = ! a; put( '[data-a]', `${ Math.abs( A ) }° ${ A < - 1 ? 'pointed' : A > 1 ? 'bent up' : '' }`.trim() ); put( '[data-t]', `${ Math.max( 0, M ) }° up` ); if ( this.head ) this.head.style.setProperty( '--p', ( ( p % 1 ) + 1 ) % 1 || 0 );

	}

}
