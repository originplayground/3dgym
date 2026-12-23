// Exercise keys, read from the catalogue's source so this check needs no 3D code.
import { readFileSync } from 'node:fs';
export const MOVES = [ 'squat', 'pulldown', 'press', ...[ 'standing', 'floor', 'machines', 'cables', 'cardio' ].flatMap( ( f ) => { const s = readFileSync( new URL( `../../src/atlas/${ f }.js`, import.meta.url ), 'utf8' ); const at = s.search( /export const (STANDING|FLOOR|MACHINES|CABLES|CARDIO) = \{/ ); return [ ...s.slice( at ).matchAll( /^\t(\w+): /gm ) ].map( ( m ) => m[ 1 ] ); } ) ];
