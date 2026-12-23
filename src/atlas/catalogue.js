import { STANDING } from './standing.js';
import { FLOOR } from './floor.js';
import { Move } from './move.js';
export const MOVES = { ...STANDING, ...FLOOR };
export const formOf = ( X, who ) => Object.fromEntries( Object.entries( X.form ).map( ( [ k, f ] ) => [ k, f[ who ] ] ) );
export async function makeMove( key, human, { form = {}, load } = {} ) { const X = MOVES[ key ], rig = await X.rig( human, load ?? X.start?.[ human.who ] ); return new Move( human, X, rig, { ...formOf( X, human.who ), ...form } ); }
