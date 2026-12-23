// The three studio lifts as members of the exercise library: same solver as the films, plus the shared angle report and safety audit.
import { EXERCISES } from '../humans/exercises.js';
import { Move } from './move.js';

const VIEW = { squat: { group: 'Legs', view: { az: 0.72, el: 0.06 } }, pulldown: { group: 'Pull', view: { az: - 2.35, el: 0.10 } }, press: { group: 'Shoulders', view: { az: 0.62, el: 0.05 } } };
export const LIFTS = Object.fromEntries( Object.entries( EXERCISES ).map( ( [ k, x ] ) => [ k, { ...x, ...VIEW[ k ], lift: k } ] ) );
const BORROW = [ 'angles', 'kneeLine', 'audit', 'lowest', 'collide', 'frame' ];
export async function makeLift( X, human, form, load ) {

	const { thumb, ...f } = form, m = await X.rig( human, load ), e = X.on( human, m, f ); if ( thumb ) { e.thumb = thumb; e.wrap(); }
	for ( const k of BORROW ) e[ k ] = Move.prototype[ k ]; const inner = e.solve.bind( e ); e.X = X; e.form = form; e.rig = m; e.m = m;
	e.solve = ( o ) => { const r = inner( o ), slack = r.slack ?? 0; e.slack = slack; e.held = r.hands ?? []; e.contacts = [ 0, 1 ].map( ( i ) => ( { kind: 'hand', i, miss: slack } ) ); return { ...r, slack }; };
	return e;

}
