// Every exercise an athlete can be asked to do, in one shape for the studio, the film dump and the checks: the three filmed lifts as they are,
// and the atlas exercises behind the same few functions ( rig, on, assess ), with their form held to the atlas's cited standards.
import { EXERCISES as LIFTS, assess as assessLift } from './exercises.js';
import { MOVES, WORD, makeMove, thumbsOf } from '../atlas/catalogue.js';
import { measure } from '../atlas/standards.js';

const TAPE = { squat: 'SQUAT', pulldown: 'PULL', press: 'PRESS' };
const adapt = ( key, X ) => ( { ...X, key, move: true, loads: X.loads ?? [], unit: X.unit ?? '', form: X.form ?? {}, rig: ( h, load ) => X.rig( h, load ), on: ( h, rig, form, load ) => makeMove( key, h, { form, load, rig } ) } );
export const EXERCISES = Object.fromEntries( Object.entries( MOVES ).map( ( [ k, X ] ) => [ k, LIFTS[ k ] ? { ...LIFTS[ k ], key: k, group: X.group, kit: X.kit } : adapt( k, X ) ] ) );
for ( const k in EXERCISES ) EXERCISES[ k ].word = TAPE[ k ] ?? WORD[ MOVES[ k ].group ] ?? '';
export const defaults = ( key, who ) => Object.fromEntries( Object.entries( EXERCISES[ key ].form ).map( ( [ k, f ] ) => [ k, f[ who ] ] ) );
/** Rhythm of one repetition. A hold is a hold; walking, running and pedalling keep their own beat. */
export const tempoOf = ( X ) => X.time ? { ...X.time } : X.still ? { up: 1.4, hold: 8, down: 1.4, pause: 1.2 } : { up: 1.2, hold: 0.4, down: 2.4, pause: 0.4 };
export const limits = ( X ) => ( { up: [ 0.6, 4 ], hold: X.still || X.time?.hold > 2 ? [ 2, 30 ] : [ 0, 2 ], down: [ Math.min( 1, X.time?.down ?? 1 ), 6 ], pause: [ 0, 3 ] } );

/** Every joint and every hand, on top of what the literature sets for this exercise. */
export function assess( key, e, p = 0 ) {

	if ( LIFTS[ key ] ) return assessLift( key, e, p );
	const list = measure( key, e ).list.map( ( s ) => ( { name: s.label, value: s.value, target: s.target, ok: s.ok, claim: s.claim } ) ), bad = e.audit( [ 0, 0.25, 0.5, 0.75, 1 ], false ), joints = bad.filter( ( b ) => ! / off by |^jump/.test( b ) ), touch = bad.filter( ( b ) => / off by /.test( b ) ), worst = Math.max( 0, ...[ 0, 0.25, 0.5, 0.75, 1 ].flatMap( ( u ) => { e.solve( { p: u } ); return e.contacts.map( ( c ) => c.miss ); } ) );
	list.push( { name: 'Joint range', value: joints.length ? joints[ 0 ].replace( /\.([LR]) /, ' $1 ' ) : 'all inside', target: 'every joint within its normal range', ok: ! joints.length }, { name: 'Contact', value: `${ ( worst * 1000 ).toFixed( 0 ) } mm off at worst`, target: 'hands and feet stay where they belong', ok: ! touch.length } );
	if ( thumbsOf( key ).length ) { const g = Math.max( 0, e.grip?.thumbGap ?? 0 ); list.push( { name: 'Grip', value: g < 1.5 ? 'closed' : `thumb ${ g.toFixed( 0 ) } mm off`, target: 'fingers and thumb round the handle', ok: g < 1.5 } ); }
	e.solve( { p } ); return { list };

}
