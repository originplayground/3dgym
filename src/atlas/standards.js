// What the picture is held to. Each line measures the moving skeleton, not the plan for it, and names the checked claim (src/coach/evidence.js) it comes from.
// [ exercises, what is measured, claim, target in words, ( m ) => [ value, pass ] ]. m: s = samples through the rep { L, R, trunk, lumbar }, a = bottom, b = top, e = the exercise.
const d = ( v ) => `${ Math.round( v ) }°`, within = ( v, lo, hi ) => v >= lo && v <= hi, worst = ( m, f ) => Math.max( ...m.s.flatMap( ( x ) => [ f( x.L ), f( x.R ) ] ) ), least = ( m, f ) => Math.min( ...m.s.flatMap( ( x ) => [ f( x.L ), f( x.R ) ] ) );
const HANDS = 'pulldown press squat bench ohp row deadlift sumo rdl barcurl pullup frontpulldown pushdown skullcrusher hipthrust curl lateral scaption dbpress incline fly onearmrow splitsquat goblet chestpress inclinepress machinepress machinerow highrow machinecurl machinetriceps cableer cableir cablerow pallof bike rowing';
export const STANDARDS = [
	[ HANDS, 'Fingers', 'knuckles', 'side by side, no gaps', ( { e } ) => { const g = Math.max( ...e.grip.gaps ); return [ g <= 0.6 ? 'touching' : `${ g.toFixed( 1 ) } mm apart`, g <= 0.6 ]; } ],
	[ 'pulldown', 'Upper arms at the bottom', 'pdup', 'at least level with the floor', ( { b } ) => [ b.L.humerus <= 90 ? `${ d( 90 - b.L.humerus ) } past level` : `${ d( b.L.humerus - 90 ) } short`, b.L.humerus <= 92 ] ],
	[ 'pulldown', 'Bar at the bottom', 'pdchest', 'down to the chest, in front of the face', ( { e } ) => { const c = Math.round( e.end * 100 ); return [ c < 1.5 ? 'at the collarbones' : `${ c } cm above the collarbones`, c <= 4 && e.clear > 0 ]; } ],
	[ 'frontpulldown', 'Upper arms at the bottom', 'pdup', 'level with the floor or lower', ( { b } ) => [ d( b.L.humerus ), b.L.humerus < 96 ] ],
	[ 'pulldown', 'Trunk', 'pdup', 'upright, a small steady lean', ( m ) => { const t = m.s.map( ( x ) => - x.trunk ); return [ `${ d( Math.max( ...t ) ) } back`, Math.max( ...t ) <= 28 && Math.max( ...t ) - Math.min( ...t ) < 10 ]; } ],
	[ 'press machinepress dbpress', 'Elbow at the start', 'ohpseat', 'about 90°', ( { a } ) => [ `${ d( a.L.elbow ) } bend`, within( a.L.elbow, 80, 122 ) ] ],
	[ 'press machinepress dbpress chestpress inclinepress', 'Elbow at the end', 'ohplock', 'long, not locked', ( { b, e } ) => { const end = e.S?.u1 > 0.999 && b.L.elbow > 40; return [ `${ d( b.L.elbow ) } bend${ end ? ', where the machine stops' : '' }`, end || within( b.L.elbow, 3, 40 ) ]; } ],
	[ 'bench', 'Bar at the bottom', 'benchlow', 'just above the breastbone', ( { a } ) => [ `upper arm ${ d( a.L.elev ) } from the ribs`, within( a.L.elev, 30, 80 ) ] ],
	[ 'incline', 'Bench angle', 'incline30', '30°, never above 45°', ( { e } ) => [ d( e.form.back ), e.form.back <= 45 ] ],
	[ 'row onearmrow', 'Upper arm at the top', 'borow', 'level with the floor', ( { b } ) => [ d( b.L.humerus ), b.L.humerus > 62 ] ],
	[ 'pushup', 'Upper arms at the bottom', 'puline', 'level with the floor', ( { a } ) => [ d( a.L.humerus ), within( a.L.humerus, 76, 112 ) ] ],
	[ 'lateral', 'Arms at the top', 'latheight', 'level with the floor', ( { b } ) => [ d( b.L.humerus ), b.L.humerus <= 96 ] ],
	[ 'squat goblet airsquat splitsquat', 'Knees over feet', 'sqalign', 'in line, within 3 cm', ( m ) => { const k = Math.max( 0, ...m.s.filter( ( x ) => x.L.knee > 40 ).flatMap( ( x ) => m.e.X.label === 'Split squat' ? [ Math.abs( x.L.kneeLine ) ] : [ Math.abs( x.L.kneeLine ), Math.abs( x.R.kneeLine ) ] ) ); return [ `${ ( k * 100 ).toFixed( 1 ) } cm off line`, k < 0.03 ]; } ],
	[ 'squat goblet airsquat hacksquat pendulum', 'Knee bend at the bottom', 'sqstart', '90° while learning, deeper once strong', ( { a } ) => [ d( a.L.knee ), a.L.knee >= 40 && a.L.knee <= 140 ] ],
	[ 'legpress hacksquat pendulum', 'Knees at the end', 'lptech', 'straight, not locked', ( { b } ) => [ `${ d( b.L.knee ) } bend`, within( b.L.knee, 3, 35 ) ] ],
	[ 'deadlift sumo rdl', 'Low back', 'dlround', 'straight, no rounding', ( m ) => { const l = Math.max( ...m.s.map( ( x ) => x.lumbar ) ); return [ `${ d( Math.max( 0, l ) ) } of bend`, l < 12 ]; } ],
	[ 'rdl', 'Knees', 'rdltech', 'slightly bent, not locked', ( { a, b } ) => [ `${ d( Math.min( a.L.knee, b.L.knee ) ) } to ${ d( Math.max( a.L.knee, b.L.knee ) ) }`, within( a.L.knee, 6, 40 ) && b.L.knee >= 2 ] ],
	[ 'sumo', 'Toes out', 'dlstance', 'about 42°', ( { e } ) => [ d( e.form.toes ), within( e.form.toes, 30, 48 ) ] ],
	[ 'deadlift', 'Toes out', 'dlstance', 'about 14°', ( { e } ) => [ d( e.form.toes ), within( e.form.toes, 0, 25 ) ] ],
	[ 'heelraise', 'Knee', 'calfsol', 'straight', ( m ) => { const k = worst( m, ( x ) => x.knee ); return [ `${ d( k ) } bend`, k < 10 ]; } ],
	[ 'birddog', 'Reaching arm and leg', 'birddog', 'level with the floor', ( { b } ) => { const t = [ b.L, b.R ].map( ( x ) => Math.abs( x.thigh ) ), l = Math.min( ...t ); return [ `${ d( l ) } off level`, l < 16 ]; } ],
	[ 'bike', 'Knee at the bottom of the pedal', 'saddle', '25 to 40° bend', ( m ) => { const k = least( m, ( x ) => x.knee ); return [ d( k ), within( k, 23, 42 ) ]; } ],
	[ 'seatedcurl lyingcurl legext', 'Knee and pivot', 'curlaxis', 'in line', ( m ) => [ `${ ( m.e.slack * 1000 ).toFixed( 0 ) } mm off the pad path`, m.e.slack < 0.012 ] ],
	[ 'plank sideplank pushup', 'Body line', 'puline', 'straight, head to heels', ( { b } ) => { const h = Math.max( Math.abs( b.L.hipFlex ), Math.abs( b.R.hipFlex ) ); return [ `hip ${ d( h ) } off straight`, h < 18 ]; } ],
	[ 'cablerow machinerow', 'Trunk', 'rowtech', 'still, back flat', ( m ) => { const t = m.s.map( ( x ) => x.trunk ); return [ `moves ${ d( Math.max( ...t ) - Math.min( ...t ) ) }`, Math.max( ...t ) - Math.min( ...t ) < 12 ]; } ],
];
/** Measure one set-up exercise. Returns [ { label, value, target, ok, claim } ]. */
export function measure( key, e ) {

	const n = e.cycle ? 12 : 5, s = []; for ( let i = 0; i < n; i ++ ) { e.solve( { p: e.cycle ? i / n : i / ( n - 1 ) } ); s.push( e.angles() ); } const m = { s, a: s[ 0 ], b: s[ n - 1 ], e };
	return { samples: s, list: STANDARDS.filter( ( [ k ] ) => k.split( ' ' ).includes( key ) ).map( ( [ , label, claim, target, f ] ) => { const [ value, ok ] = f( m ); return { label, value, target, ok, claim }; } ) };

}
