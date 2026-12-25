// Easier and harder versions of the same exercise. Every step names the checked claim (evidence.js) that puts it there; a step with no source for its place is left out.
// level: how demanding the step is within its own ladder, 1 = start here. It does not compare one ladder with another. Two steps may share a level: do either first.
export const LADDERS = {
	plank: { label: 'Plank', up: 'npready', steps: [ [ 'kneeplank', 1, 'npeasy' ], [ 'plank', 2, 'npeasy' ], [ 'planktap', 3, 'sfreach' ], [ 'shouldertap', 4, 'plankmore' ], [ 'planklegs', 4, 'septorder' ], [ 'plankreach', 5, 'septorder' ] ] },
	sideplank: { label: 'Side plank', up: 'f11next', steps: [ [ 'kneesideplank', 1, 'sideorder' ], [ 'sideplank', 2, 'sideorder' ], [ 'sidehip', 3, 'f11sidesteps' ], [ 'sideleg', 4, 'f11sidesteps' ] ] },
	birddog: { label: 'Bird dog', up: 'moveup', steps: [ [ 'birdarm', 1, 'birdorder' ], [ 'birdleg', 2, 'birdorder' ], [ 'birddog', 3, 'birdpoints' ], [ 'birdsquare', 4, 'birdbox' ] ] },
	deadbug: { label: 'Dead bug', up: 'moveup', steps: [ [ 'deadarm', 1, 'dborder' ], [ 'deadmarch', 2, 'dborder' ], [ 'deadbug', 3, 'dborder' ] ] },
	bridge: { label: 'Bridge', up: 'moveup', steps: [ [ 'bridge', 1, 'bmarchorder' ], [ 'bridgemarch', 2, 'bmarchorder' ], [ 'onelegbridge', 3, 'bsingle' ] ] },
	clam: { label: 'Clam', up: 'moveup', steps: [ [ 'clam', 1, 'clamorder' ], [ 'revclam', 2, 'clamorder' ], [ 'clamlevel', 3, 'clamorder' ], [ 'clamlong', 4, 'clamorder' ] ] },
	squat: { label: 'Bodyweight squat', up: 'f11next', steps: [ [ 'sitstand', 1, 'squatorder' ], [ 'airsquat', 2, 'squatorder' ], [ 'squatraise', 3, 'f11squats' ], [ 'onelegsquat', 4, 'f11squats' ] ] },
	pushup: { label: 'Push-up', up: 'moveup', steps: [ [ 'wallpushup', 1, 'wallserratus' ], [ 'kneepushup', 2, 'wallserratus' ], [ 'inclinepushup', 2, 'inceasy' ], [ 'pushup', 3, 'wallserratus' ], [ 'declinepushup', 4, 'declineload' ] ] },
	row: { label: 'Inverted row', up: 'moveup', steps: [ [ 'kneerow', 1, 'invknees' ], [ 'invertedrow', 2, 'invknees' ] ] },
	dip: { label: 'Dip', up: 'moveup', steps: [ [ 'benchdip', 1, 'dipbar' ], [ 'dip', 2, 'dipbar' ] ] },
	superman: { label: 'Superman', up: 'moveup', steps: [ [ 'supermanarms', 1, 'superms' ], [ 'superman', 2, 'superms' ] ] },
};
const AT = {}; for ( const [ id, l ] of Object.entries( LADDERS ) ) { const of = Math.max( ...l.steps.map( ( s ) => s[ 1 ] ) ); for ( const [ key, level, claim ] of l.steps ) AT[ key ] = { id, label: l.label, up: l.up, of, level, claim, key, steps: l.steps }; }
/** Where an exercise stands: { id, label, level, of, claim, up, steps }, or nothing. */
export const stepOf = ( key ) => AT[ key ];
/** The nearest steps below and above. */
export function near( key ) {

	const m = AT[ key ]; if ( ! m ) return { easier: [], harder: [] }; const at = ( n ) => m.steps.filter( ( s ) => s[ 1 ] === n ).map( ( s ) => s[ 0 ] ), lv = [ ...new Set( m.steps.map( ( s ) => s[ 1 ] ) ) ], i = lv.indexOf( m.level );
	return { easier: at( lv[ i - 1 ] ), harder: at( lv[ i + 1 ] ) };

}
/** The same list with the steps of one ladder standing together, easiest first, where the first of them stood. */
export function climb( keys ) { const seen = new Set(), out = []; for ( const k of keys ) { if ( seen.has( k ) ) continue; for ( const x of AT[ k ] ? AT[ k ].steps.map( ( s ) => s[ 0 ] ).filter( ( x ) => keys.includes( x ) ) : [ k ] ) { seen.add( x ); out.push( x ); } } return out; }
