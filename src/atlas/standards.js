// What the picture is held to. Each line measures the moving skeleton, not the plan for it, and names the checked claim (src/coach/evidence.js) it comes from.
// [ exercises, what is measured, claim, target in words, ( m ) => [ value, pass ] ]. m: s = samples through the rep { L, R, trunk, lumbar }, a = bottom, b = top, e = the exercise.
const d = ( v ) => `${ Math.round( v ) }°`, within = ( v, lo, hi ) => v >= lo && v <= hi, worst = ( m, f ) => Math.max( ...m.s.flatMap( ( x ) => [ f( x.L ), f( x.R ) ] ) ), least = ( m, f ) => Math.min( ...m.s.flatMap( ( x ) => [ f( x.L ), f( x.R ) ] ) );
const HANDS = 'chinup invertedrow kbswing onelegrdl rfess landminepress kbpress farmer chop trapbar pulldown press squat bench ohp row deadlift sumo rdl barcurl pullup frontpulldown pushdown skullcrusher hipthrust curl lateral scaption dbpress incline fly onearmrow splitsquat goblet chestpress inclinepress machinepress machinerow highrow machinecurl machinetriceps cableer cableir cablerow pallof bike rowing';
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
	[ 'pushup closepushup declinepushup', 'Upper arms at the bottom', 'puline', 'level with the floor', ( { a } ) => [ d( a.L.humerus ), within( a.L.humerus, 76, 112 ) ] ],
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
	[ 'plank sideplank pushup closepushup', 'Body line', 'puline', 'straight, head to heels', ( { b } ) => { const h = Math.max( Math.abs( b.L.hipFlex ), Math.abs( b.R.hipFlex ) ); return [ `hip ${ d( h ) } off straight`, h < 18 ]; } ],
	[ 'cablerow machinerow', 'Trunk', 'rowtech', 'still, back flat', ( m ) => { const t = m.s.map( ( x ) => x.trunk ); return [ `moves ${ d( Math.max( ...t ) - Math.min( ...t ) ) }`, Math.max( ...t ) - Math.min( ...t ) < 12 ]; } ],
	// ---- body weight and functional training
	[ 'reverselunge sidelunge', 'Working knee', 'lungeup', 'over the front foot', ( { a } ) => [ `${ Math.abs( a.L.kneeLine * 100 ).toFixed( 1 ) } cm off the foot line`, Math.abs( a.L.kneeLine ) < 0.045 ] ],
	[ 'reverselunge', 'Trunk', 'lungeup', 'upright', ( m ) => { const t = Math.max( ...m.s.map( ( x ) => Math.abs( x.trunk ) ) ); return [ `${ d( t ) } lean`, t < 20 ]; } ],
	[ 'sidelunge', 'Straight leg', 'sidestep', 'straight, out to the side', ( { a } ) => [ `${ d( a.R.knee ) } bend, ${ d( a.R.hipAbd ) } out`, a.R.knee < 12 && a.R.hipAbd > 20 ] ],
	[ 'onelegsquat', 'Standing knee', 'slship', 'in line with the foot', ( m ) => { const k = Math.max( ...m.s.map( ( x ) => Math.abs( x.L.kneeLine ) ) ); return [ `${ ( k * 100 ).toFixed( 1 ) } cm off the foot line`, k < 0.045 ]; } ],
	[ 'onelegsquat onelegrdl', 'Hips', 'slship', 'level, no drop', ( m ) => { const k = Math.max( ...m.s.map( ( x ) => Math.abs( x.level ) ) ); return [ `${ d( k ) } off level`, k < 6 ]; } ],
	[ 'wallsit', 'Thighs in the hold', 'wallform', 'level with the floor', ( { b } ) => [ `${ d( Math.abs( b.L.thigh ) ) } off level`, Math.abs( b.L.thigh ) < 8 ] ],
	[ 'wallsit', 'Knees in the hold', 'wallform', 'directly over the feet', ( { b } ) => [ `shin ${ d( Math.abs( b.L.shank ) ) } off upright`, Math.abs( b.L.shank ) < 12 ] ],
	[ 'highplank', 'Body line', 'highline', 'straight, head to toes', ( { b } ) => { const h = Math.max( Math.abs( b.L.hipFlex ), Math.abs( b.R.hipFlex ) ); return [ `hip ${ d( h ) } off straight`, h < 18 ]; } ],
	[ 'highplank', 'Wrists', 'highline', 'under the shoulders', ( { b, e } ) => { e.solve( { p: 1 } ); const P = e.h.pose, z = Math.abs( P.at( 'wrist.L' ).z - P.at( 'upperarm01.L' ).z ); void b; return [ `${ ( z * 100 ).toFixed( 0 ) } cm apart`, z < 0.09 ]; } ],
	[ 'closepushup', 'Elbows', 'closehk', 'close to the sides', ( m ) => { const k = Math.max( ...m.s.map( ( x ) => x.L.hipAbd * 0 + ( x.L.plane < 45 ? x.L.elev * Math.cos( x.L.plane * Math.PI / 180 ) : 0 ) ) ); return [ `${ d( k ) } out`, k < 50 ]; } ],
	[ 'benchdip', 'Upper arms at the bottom', 'dipshoulder', 'behind the body, no higher than level', ( { a } ) => [ d( a.L.humerus ), a.L.humerus <= 94 ] ],
	[ 'chinup', 'Head at the top', 'pulluptech', 'above the bar', ( { e } ) => { e.solve( { p: 1 } ); const P = e.h.pose, y = P.at( 'head' ).y - P.at( 'finger3-1.L' ).y; return [ `${ ( y * 100 ).toFixed( 0 ) } cm above`, y > 0 ]; } ],
	[ 'mountainclimber', 'Hips', 'climbback', 'no rise or fall', ( m ) => { const y = m.s.map( ( _, i ) => { m.e.solve( { p: i / m.s.length } ); return m.e.h.pose.at( 'root' ).y; } ), r = Math.max( ...y ) - Math.min( ...y ); return [ `move ${ ( r * 100 ).toFixed( 1 ) } cm`, r < 0.03 ]; } ],
	[ 'nordic', 'Shoulder to knee', 'nordicline', 'one straight line', ( m ) => { const k = worst( m, ( x ) => Math.abs( x.hipFlex ) ); return [ `hip ${ d( k ) } off straight`, k < 14 ]; } ],
	[ 'clam', 'Knee bend', 'clamstart', 'about 90°', ( { a } ) => [ d( a.L.knee ), within( a.L.knee, 78, 102 ) ] ],
	[ 'clam', 'Heels', 'clamheels', 'together all the way', ( m ) => { const g = [ 0, 0.5, 1 ].map( ( p ) => { m.e.solve( { p } ); const P = m.e.h.pose; return P.at( 'foot.L' ).distanceTo( P.at( 'foot.R' ) ); } ), r = Math.max( ...g ) - Math.min( ...g ); return [ `part by ${ ( r * 100 ).toFixed( 1 ) } cm`, r < 0.03 ]; } ],
	[ 'bicycle', 'Start', 'bikehands', 'hips and knees at 90°', ( { a } ) => [ `hip ${ d( a.L.hipFlex ) }, knee ${ d( a.L.knee ) }`, within( a.L.hipFlex, 74, 106 ) && within( a.L.knee, 78, 102 ) ] ],
	[ 'kbswing', 'Elbows', 'swingarms', 'straight', ( m ) => { const k = worst( m, ( x ) => x.elbow ); return [ `${ d( k ) } bend`, k < 10 ]; } ],
	[ 'kbswing', 'Hands at the top', 'swinghinge', 'about chest height', ( { e } ) => { e.solve( { p: 1 } ); const P = e.h.pose, y = P.at( 'upperarm01.L' ).y - P.at( 'wrist.L' ).y; return [ `${ ( Math.abs( y ) * 100 ).toFixed( 0 ) } cm ${ y < 0 ? 'above' : 'below' } the shoulder`, y > - 0.03 && y < 0.30 ]; } ],
	[ 'kbswing onelegrdl trapbar', 'Low back', 'dlround', 'straight, no rounding', ( m ) => { const l = Math.max( ...m.s.map( ( x ) => x.lumbar ) ); return [ `${ d( Math.max( 0, l ) ) } of bend`, l < 12 ]; } ],
	[ 'onelegrdl', 'Trunk at the bottom', 'slrdldepth', 'level with the floor', ( { a } ) => [ `${ d( a.trunk ) } from upright`, within( a.trunk, 68, 96 ) ] ],
	[ 'onelegrdl', 'Weight', 'slrdlhand', 'in the hand opposite the standing leg', ( { e } ) => { e.solve( { p: 0 } ); const P = e.h.pose, k = e.m.userData.k.getWorldPosition( P.at( 'root' ).clone() ), hand = P.at( 'wrist.L' ).distanceTo( k ) < P.at( 'wrist.R' ).distanceTo( k ) ? 'left' : 'right', stand = P.at( 'foot.L' ).y < P.at( 'foot.R' ).y ? 'left' : 'right'; return [ `${ hand } hand, ${ stand } leg`, hand !== stand ]; } ],
	[ 'frontsquat', 'Upper arms at the bottom', 'frontelbow', 'high', ( { a } ) => [ `${ d( a.R.elev ) } from the ribs`, a.R.elev > 60 && a.L.elev > 60 ] ],
	[ 'frontsquat', 'Hips at the bottom', 'frontcross', 'below the knees', ( { a } ) => [ `thigh ${ d( Math.abs( a.L.thigh ) ) } ${ a.L.thigh < 0 ? 'past' : 'short of' } level`, a.L.thigh < 6 ] ],
	[ 'rfess', 'Raised surface', 'rfeheight', 'no higher than the knee', ( { e } ) => { e.solve( { p: 1 } ); const k = e.D.ankle + e.D.shank; return [ `${ ( ( k - e.S.h ) * 100 ).toFixed( 0 ) } cm below it`, e.S.h <= k ]; } ],
	[ 'rfess', 'Trunk', 'rfefront', 'upright', ( m ) => { const t = Math.max( ...m.s.map( ( x ) => Math.abs( x.trunk ) ) ); return [ `${ d( t ) } lean`, t < 22 ]; } ],
	[ 'landminepress', 'Pressing hand', 'landside', 'same side as the knee that is down', ( { e } ) => { e.solve( { p: 0 } ); const P = e.h.pose, k = P.at( 'lowerleg01.L' ).y < P.at( 'lowerleg01.R' ).y ? 'left' : 'right', h = P.at( 'wrist.L' ).y > P.at( 'wrist.R' ).y ? 'left' : 'right'; return [ `${ h } hand, ${ k } knee`, h === k ]; } ],
	[ 'kbpress', 'Trunk', 'kblean', 'no side bend', ( m ) => { const k = Math.max( ...m.s.map( ( x ) => Math.abs( x.bend ) ) ); return [ `${ d( k ) } of side bend`, k < 6 ]; } ],
	[ 'kbpress', 'Elbow at the end', 'kbturn', 'fully straight', ( { b } ) => [ `${ d( b.L.elbow ) } bend`, b.L.elbow < 10 ] ],
	[ 'farmer', 'Trunk', 'farmspine', 'neutral and still', ( m ) => { const t = m.s.map( ( x ) => x.trunk ), k = Math.max( ...m.s.map( ( x ) => Math.abs( x.lumbar ) ) ); return [ `moves ${ d( Math.max( ...t ) - Math.min( ...t ) ) }`, Math.max( ...t ) - Math.min( ...t ) < 6 && k < 14 ]; } ],
	[ 'chop', 'Feet', 'chopshift', 'both planted', ( m ) => { const z = [ 0, 0.5, 1 ].map( ( p ) => { m.e.solve( { p } ); return [ 'L', 'R' ].map( ( s ) => m.e.h.pose.at( `foot.${ s }` ).clone() ); } ), r = Math.max( ...[ 0, 1 ].flatMap( ( i ) => z.map( ( q ) => q[ i ].distanceTo( z[ 0 ][ i ] ) ) ) ); return [ `move ${ ( r * 100 ).toFixed( 1 ) } cm`, r < 0.02 ]; } ],
	[ 'trapbar', 'Palms', 'trapgrip', 'facing each other', ( { e } ) => { e.solve( { p: 1 } ); const n = [ 0, 1 ].map( ( i ) => e.hand[ i ].n.clone().applyQuaternion( e.h.pose.rot( `wrist.${ 'LR'[ i ] }` ) ) ), k = Math.acos( Math.max( - 1, Math.min( 1, - n[ 0 ].dot( n[ 1 ] ) ) ) ) * 180 / Math.PI; return [ `${ d( k ) } off`, k < 25 ]; } ],
];
/** Measure one set-up exercise. Returns [ { label, value, target, ok, claim } ]. */
export function measure( key, e ) {

	const n = e.cycle ? 12 : 5, s = []; for ( let i = 0; i < n; i ++ ) { e.solve( { p: e.cycle ? i / n : i / ( n - 1 ) } ); s.push( e.angles() ); } const m = { s, a: s[ 0 ], b: s[ n - 1 ], e };
	return { samples: s, list: STANDARDS.filter( ( [ k ] ) => k.split( ' ' ).includes( key ) ).map( ( [ , label, claim, target, f ] ) => { const [ value, ok ] = f( m ); return { label, value, target, ok, claim }; } ) };

}
