// The three studio lifts as members of the exercise library: same solver as the films, plus the shared angle report and safety audit.
import { EXERCISES } from '../humans/exercises.js';
import { Move } from './move.js';
import { footstep } from './kit.js';
import { skinOf } from '../humans/skin.js';

const VIEW = { squat: { group: 'Legs', view: { az: 0.72, el: 0.06 } }, pulldown: { group: 'Pull', view: { az: - 2.35, el: 0.10 } }, press: { group: 'Shoulders', view: { az: 0.62, el: 0.05 } } };
export const LIFTS = Object.fromEntries( Object.entries( EXERCISES ).map( ( [ k, x ] ) => [ k, { ...x, ...VIEW[ k ], lift: k } ] ) );
const BORROW = [ 'angles', 'kneeLine', 'audit', 'lowest', 'collide', 'frame', 'solid', 'flatHand', 'thumbEnd', 'lowNow' ];
export function makeLift( X, human, form, m, tape ) {

	const { thumb, ...f } = form, borrow = ( e ) => { for ( const k of BORROW ) e[ k ] = Move.prototype[ k ]; e.skin = skinOf( human ); return e; }; if ( tape?.play ) [ human.perch, human.lay, human.step ] = tape.play.map( ( v ) => v / 1e5 ); else human.perch = human.lay = human.step = 0;
	if ( tape?.play && X.lift === 'pulldown' ) footstep( m, { h: human.step, z: tape.play[ 3 ] / 1e5 } ); let e = X.on( human, m, f );
	if ( X.lift !== 'squat' && ! tape?.play ) { // sat down on the machine's real padding by this body's own skin, then set up again from there

		borrow( e ).m = m; const by = Object.assign( Object.create( e ), { gap: Move.prototype.gapNow } ), seat = e.solid( /seat pad.*vinyl/ ), back = X.lift === 'press' && e.solid( /back pad.*vinyl/ );
		let z = 0; for ( let n = 0; n < 6; n ++ ) { e.solve( { p: 0.5 } ); human.perch -= by.gap( 'seat', seat ) + 0.018; if ( back ) human.lay -= by.gap( 'back', back ) + 0.012; else human.step = Math.max( 0, human.step - ( by.gap( 'thigh', seat ) + 0.018 ) * 1.6 ); }
		if ( ! back ) { if ( human.step < 0.02 ) human.step = 0; z = human.pose.at( 'foot.L' ).z + 0.08; footstep( m, { h: human.step, z } ); }
		for ( const k of [ 'perch', 'lay', 'step' ] ) human[ k ] = Math.round( human[ k ] * 1e5 ) / 1e5; tape?.rec?.push( ...[ human.perch, human.lay, human.step, z ].map( ( v ) => Math.round( v * 1e5 ) ) );
		e = X.on( human, m, f );

	}
	 if ( thumb ) { e.thumb = thumb; e.wrap(); }
	borrow( e ); const inner = e.solve.bind( e ); e.X = X; e.form = form; e.rig = m; e.m = m;
	e.solve = ( o ) => { const r = inner( o ), slack = r.slack ?? 0; e.slack = slack; e.held = r.hands ?? []; e.contacts = [ 0, 1 ].map( ( i ) => ( { kind: 'hand', i, miss: slack } ) ); return { ...r, slack }; };
	return e;

}
