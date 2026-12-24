// Which muscles a stretch lengthens, and by how much right now. The Stretching section lights these in ice blue with tension lines; working muscles stay orange.
// Which muscle a position lengthens comes from the sources named in src/coach/evidence.js, wherever one measured it (ultrasound elastography, imaging, cadavers).
// How far it has lengthened is read off this body's own solved joints, with rough lever arms: it follows the pose, it is not a measurement of anybody's muscle.
const sin = ( d ) => Math.sin( d * Math.PI / 180 ), deg = ( x ) => Math.asin( Math.max( - 1, Math.min( 1, x ) ) ) * 180 / Math.PI;
const fwd = ( j ) => deg( sin( j.elev ) * sin( j.plane ) ); // how far the upper arm points ahead ( + ) or behind ( - )

/** Length of a muscle in degrees of joint travel that stretch it: ( j, a, sg ) with j the joints of that side, a the whole reading, sg + 1 for the left. */
export const LENGTH = {
	hams: ( j ) => j.hipFlex - 0.7 * j.knee, glutes: ( j ) => j.hipFlex + 0.4 * j.hipRot - 0.4 * j.hipAbd, piriformis: ( j ) => 0.6 * j.hipFlex + 0.6 * j.hipRot - 0.6 * j.hipAbd, gluteMed: ( j ) => - j.hipAbd + 0.2 * j.hipFlex, tfl: ( j ) => - j.hipAbd - 0.4 * j.hipFlex,
	adductors: ( j ) => j.hipAbd + 0.15 * j.hipFlex, hipFlexors: ( j, a ) => - j.hipFlex - 0.4 * a.lumbar, quads: ( j ) => j.knee - 0.4 * j.hipFlex, calves: ( j ) => j.ankle - 0.3 * j.knee, soleus: ( j ) => j.ankle, shins: ( j ) => - j.ankle,
	pecs: ( j ) => - j.plane * sin( j.elev ), frontDelts: ( j ) => - fwd( j ), biceps: ( j ) => - fwd( j ) - 0.6 * j.elbow, triceps: ( j ) => j.elbow + 0.7 * j.elev, rearDelts: ( j ) => j.plane * sin( j.elev ), rhomboids: ( j ) => j.plane * sin( j.elev ), rotatorCuff: ( j ) => j.plane * sin( j.elev ) + 0.3 * j.fore,
	lats: ( j, a, sg ) => j.elev + 0.6 * sg * a.bend + 0.4 * a.lumbar, obliques: ( j, a, sg ) => sg * a.bend + 0.8 * Math.abs( a.twist ), quadratus: ( j, a, sg ) => sg * a.bend + 0.5 * a.lumbar, erectors: ( j, a ) => a.lumbar, abs: ( j, a ) => - a.lumbar,
	upperTraps: ( j, a, sg ) => 0.5 * a.neck[ 0 ] + sg * a.neck[ 2 ], levator: ( j, a, sg ) => 0.6 * a.neck[ 0 ] + sg * a.neck[ 2 ], traps: ( j, a, sg ) => a.neck[ 0 ] + sg * a.neck[ 2 ] + 0.5 * Math.abs( a.neck[ 1 ] ), neckTurn: ( j, a, sg ) => sg * a.neck[ 1 ] + sg * a.neck[ 2 ],
	wristFlexors: ( j ) => j.wristExt - 0.2 * j.elbow, wristExtensors: ( j ) => - j.wristExt - 0.2 * j.elbow,
};
/** { muscle: [ how much, sides, when ] } of a move, filled in. sides: 'L', 'R' or 'LR'. when: 1 = most at the end of the movement, 0 = most at its start, 2 = held long all the way through, measured from standing with the arms down. */
export const pullsOf = ( X ) => Object.fromEntries( Object.entries( X.stretch ?? {} ).map( ( [ k, v ] ) => { const [ much = 1, sides = 'LR', when = 1 ] = Array.isArray( v ) ? v : [ v ]; return [ k, { much, sides, when } ]; } ) );
export const lengthOf = ( k, a, s ) => LENGTH[ k ]( a[ s ], a, s === 'L' ? 1 : - 1 );

const STEPS = 6;
/** ( p ) => { muscle: [ left, right ] }, 0 to 1: read from the pose at seven moments when the exercise is set up. gain: degrees each lit muscle lengthens, for the checks. */
export function pullOf( X, e ) {

	const pulls = pullsOf( X ), rows = [], keys = Object.keys( pulls ); for ( let k = 0; k <= STEPS; k ++ ) { e.solve( { p: k / STEPS } ); const a = e.angles(); rows.push( Object.fromEntries( keys.map( ( m ) => [ m, [ 'L', 'R' ].map( ( s ) => lengthOf( m, a, s ) ) ] ) ) ); }
	const gain = {}, tab = {}; for ( const m of keys ) { const { sides, when, much } = pulls[ m ]; tab[ m ] = [ 0, 1 ].map( ( i ) => { if ( ! sides.includes( 'LR'[ i ] ) ) return null; const v = rows.map( ( r ) => r[ m ][ i ] ), long = v[ when ? STEPS : 0 ], short = when === 2 ? 0 : v[ when ? 0 : STEPS ]; ( gain[ m ] ??= [] ).push( long - short ); const a = v[ 0 ], z = v[ STEPS ]; if ( when === 2 ) return v.map( ( x ) => ( 0.45 + 0.55 * much ) * ( 0.45 + 0.55 * Math.min( 1, Math.max( 0, ( x - a ) / Math.max( 1, z - a ) ) ) ) ); return v.map( ( x ) => ( 0.45 + 0.55 * much ) * ( 0.12 + 0.88 * Math.min( 1, Math.max( 0, ( x - short ) / Math.max( 1, long - short ) ) ) ) ); } ); }
	const at = ( v, p ) => { if ( ! v ) return 0; const x = Math.min( 1, Math.max( 0, p ) ) * STEPS, i = Math.min( STEPS - 1, Math.floor( x ) ); return v[ i ] + ( v[ i + 1 ] - v[ i ] ) * ( x - i ); };
	return { gain, level: ( p ) => Object.fromEntries( keys.map( ( m ) => [ m, [ at( tab[ m ][ 0 ], p ), at( tab[ m ][ 1 ], p ) ] ] ) ) };

}
