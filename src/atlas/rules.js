// House rules that every exercise must keep, on top of its own cited standards. Each one is here because a mistake once got past the eye:
// from the front or from above a wrong thumb looks right, and a set that freezes at the top looks finished. So they are measured, on both hands, through the whole movement.
// The limits are working values, a little above what the finished hands show.
import * as THREE from 'three';
import { tempoOf } from '../humans/library.js';

const SIDES = [ 'L', 'R' ], rad = Math.PI / 180, clamp = ( x, a, b ) => Math.min( b, Math.max( a, x ) );

/** Degrees each digit (1 = thumb) points out of the plane of the palm (+ towards the palm, - towards the back of the hand), and how far its lowest skin is above the surface the palm lies on, in millimetres. */
export function digits( e, i ) {

	const P = e.h.pose, s = SIDES[ i ], H = e.hand[ i ], n = H.n.clone().applyQuaternion( P.rot( `wrist.${ s }` ) ), flat = !! e.laid?.[ i ], o = flat && P.at( `wrist.${ s }` ).clone().addScaledVector( n, e.flatHand( i ).palm ), up = n.clone().negate(), out = [];
	for ( let k = 1; k <= 5; k ++ ) { const a = P.at( `finger${ k }-1.${ s }` ), b = P.at( `finger${ k }-2.${ s }` ), c = P.at( `finger${ k }-3.${ s }` ), v = c.clone().multiplyScalar( 2 ).sub( b ).sub( a ).normalize(); if ( k === 1 && flat ) e.thumbEnd( i ); out[ k ] = { out: Math.asin( clamp( v.dot( n ), - 1, 1 ) ) / rad, lift: flat ? e.lowNow( k === 1 ? 'thumbend' : `f${ k }`, up, o, s ) * 1000 : 0 }; }
	return out;

}

/** The athlete's own body: no hand, bar or dumbbell goes further into it than soft flesh gives, and no hand further into the other hand or arm. rows: from window.__sunk, in millimetres. */
export const FLESH = 12;
export const bodyWrong = ( rows ) => [ [ 'hand', 'at', 'the body' ], [ 'held', 'what', 'the body' ], [ 'pair', 'by', 'the other hand or arm' ] ].flatMap( ( [ k, name, into ] ) => { const r = rows.reduce( ( a, b ) => b[ k ] > a[ k ] ? b : a ); return r[ k ] > FLESH ? [ `${ r[ name ] || 'weight' } ${ r[ k ] } mm inside ${ into } at ${ + r.p.toFixed( 2 ) }` ] : []; } );

/** Hands: a hand that lies on something lies on it with all five digits; an open hand has its thumb level with the fingers; no thumb is ever bent back behind the hand (only another hand can put it there). */
export function handsWrong( e, at = [ 0, 0.25, 0.5, 0.75, 1 ] ) {

	const bad = new Map(), say = ( k, v, t ) => { if ( ! ( bad.get( k )?.v >= v ) ) bad.set( k, { v, t } ); };
	for ( const p of at ) { e.solve( { p } ); for ( const i of [ 0, 1 ] ) {

		const s = i ? 'right' : 'left', d = digits( e, i ), four = d.slice( 2 ), name = ( k ) => [ , 'thumb', 'index finger', 'middle finger', 'ring finger', 'little finger' ][ k ], th = d[ 1 ].out;
		if ( e.laid?.[ i ] ) d.forEach( ( x, k ) => { if ( e.folded?.[ i ] ) { if ( k === 1 ) { const F = e.folded[ i ], g = e.lowNow( 'thumbend', F.n, F.o, SIDES[ i ] ) * 1000; if ( g > 3 || g < - 4 ) say( `${ s }1`, Math.abs( g ), `${ s } thumb is ${ g.toFixed( 0 ) } mm from the top of the bench` ); return; } const g = Math.min( ...[ 1, 2, 3 ].map( ( j ) => e.corner( `${ k }-${ j }`, e.folded[ i ], SIDES[ i ] ) ) ) * 1000, tip = e.corner( `${ k }-3`, e.folded[ i ], SIDES[ i ] ) * 1000; if ( g < - 4 || tip > 3 ) say( `${ s }${ k }`, Math.max( - g, tip ), `${ s } ${ name( k ) } does not lie on the edge it closes over: ${ g.toFixed( 0 ) } to ${ tip.toFixed( 0 ) } mm` ); return; } if ( x.lift > 3 || x.lift < - 4 ) say( `${ s }${ k }`, Math.abs( x.lift ), `${ s } ${ name( k ) } is ${ Math.abs( x.lift ).toFixed( 0 ) } mm ${ x.lift > 0 ? 'off' : 'inside' } the surface the hand lies on` ); } );
		if ( th < - 12 && ! ( e.shaped?.[ i ] && e.X.group?.includes( 'hand' ) ) ) say( `${ s }back`, - th, `${ s } thumb is bent ${ ( - th ).toFixed( 0 ) }° behind the hand` );
		if ( ! e.shaped?.[ i ] && Math.max( ...four.map( ( x ) => x.out ) ) < 15 && th > 25 ) say( `${ s }front`, th, `${ s } hand is open but its thumb hangs ${ th.toFixed( 0 ) }° below the fingers` );

	} }
	return [ ...bad.values() ].map( ( x ) => x.t );

}

/** Arms that are long in the source: the arm that stands on the floor, and the arm that reaches. exercise: [ arms, moment ] ... An arm at rest measures about 10°. */
const LONG = { birddog: 'LR@0 LR@1', birdarm: 'LR@0 LR@1', birdleg: 'LR@0 LR@1', birdsquare: 'LR@0 LR@0.5', donkeykick: 'LR@0 LR@1', catcow: 'LR@0 LR@1', highplank: 'LR@1', mountainclimber: 'LR@0 LR@0.5', shouldertap: 'LR@0 L@1', plankreach: 'LR@0 LR@1', planktap: 'L@1', pushup: 'LR@1', closepushup: 'LR@1', kneepushup: 'LR@1', inclinepushup: 'LR@1', pikepushup: 'LR@1', declinepushup: 'LR@1', dip: 'LR@1', benchdip: 'LR@1', renegaderow: 'LR@0 R@1', downdog: 'LR@1', backsupport: 'LR@1', kneekick: 'R@0 R@1', deadarm: 'L@1', deadbug: 'LR@0 LR@1', superman: 'LR@1', supermanarms: 'LR@1' };
const BENT = 28;
export function armsWrong( key, e ) { const out = []; for ( const t of ( LONG[ key ] ?? '' ).split( ' ' ).filter( Boolean ) ) { const [ arms, p ] = t.split( '@' ); e.solve( { p: + p } ); const a = e.angles(); for ( const s of arms ) if ( a[ s ].elbow > BENT ) out.push( `${ s === 'L' ? 'left' : 'right' } arm should be straight but is bent ${ a[ s ].elbow.toFixed( 0 ) }° at ${ p }` ); } return out; }

/** Truly held for a while: positions, balances and stretches. Anything else that is "still" at the top is done in repetitions and has to say in its own `time` how long its source holds it. */
const HELD = new Set( 'wallsit highplank plank kneeplank sideplank warrior1 crescent warrior3 triangle boat backsupport downdog warrior2 tree chairpose calfstretch hipflexorstretch hamstretch kneechest childpose crossarm sleeper quadstretch soleusstretch towelcalf singleleg'.split( ' ' ) );
const asked = ( X ) => { const m = X.phases?.hold?.match( /(\d+)(?: (?:to|or) (\d+))? seconds/ ); return m && [ + m[ 1 ], + ( m[ 2 ] ?? m[ 1 ] ) ]; };
/** The hold on screen is shorter than the words ask of a real one: a 30-second stretch is shown for less. */
export const briefer = ( X, hold ) => ( asked( X )?.[ 0 ] ?? 0 ) > hold;
/** Repetitions: no exercise may stand still at the top unless it is a held one, and the time on screen matches the words beside it. */
export function tempoWrong( key, X ) {

	if ( X.cycle || X.lift ) return []; const T = tempoOf( X ), out = [], ask = asked( X );
	if ( X.still && ! X.time && ! HELD.has( key ) ) out.push( `freezes for ${ T.hold } s at the top: give it the hold its source asks for, or list it as a held position` );
	if ( ! X.stretch && ! HELD.has( key ) && ask && ( T.hold < ask[ 0 ] - 0.01 || T.hold > ask[ 1 ] + 0.01 ) ) out.push( `holds ${ T.hold } s but its own words say ${ ask.join( ' to ' ) }` );
	if ( T.hold > 4 && ! X.phases?.hold ) out.push( `stands still for ${ T.hold } s with nothing said about it` );
	return out;

}

const cast = new THREE.Raycaster();
/** A hand that lies on a bench, box or floor has it under all of its digits: none may lie on air. A hand on the body itself, or one that closes over an edge ( measured in handsWrong ), is left alone. */
export function airWrong( u ) { if ( ! u || u.over || ! [ u.palm, u.heel ].some( ( x ) => x !== null && Math.abs( x ) < 12 ) ) return []; const n = u.tips.filter( ( x ) => x === null || Math.abs( x ) > 4 ).length; return n ? [ `${ n } of 5 digits lie on air` ] : u.palm === null ? [ 'the palm lies on air' ] : []; }
/** Under each fingertip (1 = thumb) of a hand laid flat: is there anything? The nearest surface along the palm's normal, in millimetres below (+) or above (-) the plane the hand lies in; null for nothing within 3 cm.
 *  A hand that rests on the body itself is not judged here. */
export function under( e, i ) {

	if ( ! e.laid?.[ i ] ) return null; const P = e.h.pose, s = SIDES[ i ], n = e.hand[ i ].n.clone().applyQuaternion( P.rot( `wrist.${ s }` ) ).negate(), o = P.at( `wrist.${ s }` ).clone().addScaledVector( n, - e.flatHand( i ).palm );
	const other = SIDES[ 1 - i ], body = [ 'back', `back${ other }`, `upper${ other }`, 'neck' ], own = ( b, f ) => { const at = P.at( b ).clone().add( P.at( b ).clone().sub( P.at( f ) ).multiplyScalar( 0.4 ) ), v = at.clone(), q = at.clone(); let d = 9; for ( const k of body ) for ( const w of e.skin[ k ] ?? [] ) { q.set( 0, 0, 0 ); for ( const { b: j, x, v: r } of w ) q.addScaledVector( v.copy( r ).applyQuaternion( P.q[ j ] ).add( P.p[ j ] ), x ); d = Math.min( d, q.distanceTo( at ) ); } return d; }; // a hand laid across the chest has its fingers on the other shoulder: that is no more air than a bench is
	const look = ( b, f ) => { const at = P.at( b ).clone(); if ( f ) at.add( at.clone().sub( P.at( f ) ).multiplyScalar( 0.4 ) ); at.addScaledVector( n, 0.03 - at.clone().sub( o ).dot( n ) ); if ( n.y > 0.98 && Math.abs( at.y - 0.03 ) < 0.006 ) return 0; cast.set( at, n.clone().negate() ); cast.near = 0; cast.far = 0.06; const h = cast.intersectObject( e.m, true ).find( ( x ) => x.object.visible && ! x.object.isLine ); return h ? ( h.distance - 0.03 ) * 1000 : null; };
	return { palm: look( `finger3-1.${ s }`, null ), heel: look( `wrist.${ s }`, null ), tips: [ 1, 2, 3, 4, 5 ].map( ( k ) => { const a = `finger${ k }-3.${ s }`, b = `finger${ k }-2.${ s }`, x = look( a, b ); return x !== null && Math.abs( x ) <= 4 ? x : own( a, b ) < 0.022 ? 0 : x; } ), over: !! e.folded?.[ i ] };

}

/** What a closed hand really holds: the radius of the steel ( rubber, wood ) under it, looked for from all round at three places along the grip, against the radius the fingers were closed on. Metres. */
export function heldRadius( e, i ) {

	const g = e.held?.[ i ]; if ( ! e.gripping?.[ i ] || ! g?.p || ! g.a ) return null; const a = ( g.bar ?? g.a ).clone().normalize(), w = e.h.pose.at( `wrist.${ i ? 'R' : 'L' }` ).clone().sub( g.p ), side = w.addScaledVector( a, - w.dot( a ) ).normalize(), out = [], far = 0.05;
	for ( const s of [ - 0.025, 0, 0.025 ] ) for ( let k = 0; k < 12; k ++ ) { const d = side.clone().applyAxisAngle( a, k * Math.PI / 6 ), o = g.p.clone().addScaledVector( a, s ).addScaledVector( d, far ); cast.set( o, d.clone().negate() ); cast.near = 0; cast.far = far; const h = cast.intersectObject( e.m, true ).find( ( x ) => x.object.visible && ! x.object.isLine && ! /mat|floor/i.test( x.object.name ) ); if ( h ) out.push( far - h.distance ); }
	return { want: e.barR, seen: out.sort( ( x, y ) => x - y ) };

}

/** The same under each of the four fingers by itself, where its middle bone crosses the bar: a hand that hangs over the end of a rubber sleeve has a finger on thinner steel. Millimetres, index to little finger; null where nothing was met. */
export function heldAlong( e, i ) {

	const g = e.held?.[ i ]; if ( ! e.gripping?.[ i ] || ! g?.p || ! g.a ) return null; const s = SIDES[ i ], P = e.h.pose, a = ( g.bar ?? g.a ).clone().normalize(), far = 0.05;
	return [ 2, 3, 4, 5 ].map( ( k ) => {

		const j = P.at( `finger${ k }-2.${ s }` ).clone().add( P.at( `finger${ k }-3.${ s }` ) ).multiplyScalar( 0.5 ), d = j.sub( g.p ), along = d.dot( a ), out = []; d.addScaledVector( a, - along ).normalize();
		for ( let n = - 2; n <= 2; n ++ ) { const q = d.clone().applyAxisAngle( a, n * 0.35 ); cast.set( g.p.clone().addScaledVector( a, along ).addScaledVector( q, far ), q.negate() ); cast.near = 0; cast.far = far; const h = cast.intersectObject( e.m, true ).find( ( x ) => x.object.visible && ! x.object.isLine && ! /mat|floor/i.test( x.object.name ) ); if ( h ) out.push( ( far - h.distance ) * 1000 ); }
		return out.length > 2 ? out.sort( ( x, y ) => x - y )[ out.length >> 1 ] : null;

	} );

}

/** Lying or sitting with the back on a pad, the shoulder blades are on it, not just the loin: an athlete who hunches forward off the pad still touches it lower down. Left out: chest on the pad, lying on the front, and moves where the source lifts or turns the shoulders. */
const BLADES_OFF = new Set( [ 'machinerow', 'pronehabd', 'hundred', 'onelegstretch', 'kneeroll' ] );
export function bladesWrong( key, e, rests ) {

	if ( ! /(^| )back( |$)/.test( rests ?? '' ) || BLADES_OFF.has( key ) || ! e.gap ) return [];
	return [ 0, 0.5, 1 ].flatMap( ( p ) => { e.solve( { p } ); const g = Math.round( e.gap( 'blades', e.solid( /./ ) ) * 1000 ); return g > 3 ? [ `shoulder blades ${ g >= 50 ? '50 or more' : g } mm off the pad at ${ p }` ] : []; } );

}
