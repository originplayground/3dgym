// House rules that every exercise must keep, on top of its own cited standards. Each one is here because a mistake once got past the eye:
// from the front or from above a wrong thumb looks right, and a set that freezes at the top looks finished. So they are measured, on both hands, through the whole movement.
// The limits are working values, a little above what the finished hands show.
import { tempoOf } from '../humans/library.js';

const SIDES = [ 'L', 'R' ], rad = Math.PI / 180, clamp = ( x, a, b ) => Math.min( b, Math.max( a, x ) );

/** Degrees each digit (1 = thumb) points out of the plane of the palm (+ towards the palm, - towards the back of the hand), and how far its lowest skin is above the surface the palm lies on, in millimetres. */
export function digits( e, i ) {

	const P = e.h.pose, s = SIDES[ i ], H = e.hand[ i ], n = H.n.clone().applyQuaternion( P.rot( `wrist.${ s }` ) ), flat = !! e.laid?.[ i ], o = flat && P.at( `wrist.${ s }` ).clone().addScaledVector( n, e.flatHand( i ).palm ), up = n.clone().negate(), out = [];
	for ( let k = 1; k <= 5; k ++ ) { const a = P.at( `finger${ k }-1.${ s }` ), b = P.at( `finger${ k }-2.${ s }` ), c = P.at( `finger${ k }-3.${ s }` ), v = c.clone().multiplyScalar( 2 ).sub( b ).sub( a ).normalize(); if ( k === 1 && flat ) e.thumbEnd( i ); out[ k ] = { out: Math.asin( clamp( v.dot( n ), - 1, 1 ) ) / rad, lift: flat ? e.lowNow( k === 1 ? 'thumbend' : `f${ k }`, up, o, s ) * 1000 : 0 }; }
	return out;

}

/** Hands: a hand that lies on something lies on it with all five digits; an open hand has its thumb level with the fingers; no thumb is ever bent back behind the hand (only another hand can put it there). */
export function handsWrong( e, at = [ 0, 0.25, 0.5, 0.75, 1 ] ) {

	const bad = new Map(), say = ( k, v, t ) => { if ( ! ( bad.get( k )?.v >= v ) ) bad.set( k, { v, t } ); };
	for ( const p of at ) { e.solve( { p } ); for ( const i of [ 0, 1 ] ) {

		const s = i ? 'right' : 'left', d = digits( e, i ), four = d.slice( 2 ), name = ( k ) => [ , 'thumb', 'index finger', 'middle finger', 'ring finger', 'little finger' ][ k ], th = d[ 1 ].out;
		if ( e.laid?.[ i ] ) d.forEach( ( x, k ) => { if ( x.lift > 3 || x.lift < - 4 ) say( `${ s }${ k }`, Math.abs( x.lift ), `${ s } ${ name( k ) } is ${ Math.abs( x.lift ).toFixed( 0 ) } mm ${ x.lift > 0 ? 'off' : 'inside' } the surface the hand lies on` ); } );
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
