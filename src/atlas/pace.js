// Keeps the picture smooth on slow graphics. A short ladder of picture qualities: down at once when frames come late, up again only
// after a long calm stretch, and never twice to a rung that has already proved too much. The rung is remembered for the next visit.
const KEY = 'gym3d-pace', LONG = 21.5, CALM = 17.6;
/** size: resolution against the most this screen is given; samples: edge smoothing; shadow: against the full shadow map. */
export const RUNGS = [ { size: 1, samples: 4, shadow: 1 }, { size: 0.86, samples: 4, shadow: 1 }, { size: 0.74, samples: 2, shadow: 1 }, { size: 0.64, samples: 2, shadow: 0.5 }, { size: 0.55, samples: 0, shadow: 0.5 } ];
const kept = () => { try { return Number( JSON.parse( localStorage.getItem( KEY ) )?.at ) || 0; } catch { return 0; } };

export class Pace {

	/** change( rung ) is called when the picture should be drawn another way. */
	constructor( change, { at = kept(), long = LONG, calm = CALM } = {} ) { this.change = change; this.long = long; this.easy = calm; this.at = Math.min( RUNGS.length - 1, Math.max( 0, at ) ); this.bar = 0; this.reset( 12 ); }
	get rung() { return RUNGS[ this.at ]; }
	/** Start counting afresh. skip: frames to look past, such as those after new equipment came in. */
	reset( skip = 6 ) { this.skip = skip; this.list = []; this.calm = 0; }
	to( at ) { if ( at === this.at ) return; this.at = at; try { localStorage.setItem( KEY, JSON.stringify( { at } ) ); } catch { /* private window */ } this.reset(); this.change( this.rung ); }
	/** One moving frame took ms, from its start to the next one's. */
	frame( ms ) {

		if ( this.skip > 0 ) { this.skip --; return; } if ( ms >= 400 ) return; // the page was away
		this.list.push( ms ); if ( this.list.length < 20 ) return; const mid = this.list.sort( ( a, b ) => a - b )[ 10 ]; this.list = [];
		if ( mid > this.long && this.at < RUNGS.length - 1 ) { this.bar = Math.max( this.bar, this.at + 1 ); this.to( Math.min( RUNGS.length - 1, this.at + ( mid > this.long * 2.8 ? 3 : mid > this.long * 1.6 ? 2 : 1 ) ) ); }
		else if ( mid < this.easy && this.at > this.bar ) { if ( ++ this.calm >= 15 ) this.to( this.at - 1 ); } else this.calm = 0;

	}

}
