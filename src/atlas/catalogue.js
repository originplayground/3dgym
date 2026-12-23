import { STANDING } from './standing.js';
import { FLOOR } from './floor.js';
import { MACHINES } from './machines.js';
import { CABLES } from './cables.js';
import { CARDIO } from './cardio.js';
import { Move } from './move.js';
import { LIFTS, makeLift } from './lifts.js';
export const MOVES = { ...LIFTS, ...STANDING, ...FLOOR, ...MACHINES, ...CABLES, ...CARDIO };
export const formOf = ( X, who ) => Object.fromEntries( Object.entries( X.form ).map( ( [ k, f ] ) => [ k, f[ who ] ] ) );
/** rig: reuse equipment that already stands there (only the technique changed). */
export async function makeMove( key, human, { form = {}, load, thumb, rig } = {} ) {

	const X = MOVES[ key ], f = { ...formOf( X, human.who ), ...form, ...( thumb ? { thumb } : {} ) }, kg = load ?? X.start?.[ human.who ]; rig ??= await X.rig( human, kg ); if ( X.lift ) return makeLift( X, human, f, rig );
	return new Move( human, X, rig, f );

}
