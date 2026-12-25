// Which parts of the body carry weight in each exercise, and must therefore really touch. Checked on the posed skin by tools/check-moves.mjs.
// 'part part' holds all the way through; 'part@1' only at that moment (0 bottom or start, 1 top or end). Tolerances are working values, not published ones.
const M = 'seat back', H = 'seat back head';
export const RESTS = {
	crunch: 'seat', kneesideplank: 'foreL handL seat@0 shinL', pronehabd: 'seat back', punch: H, wallpushup: 'handL handR', kneepushup: 'handL handR shinL@1 shinR@1', pronerow: 'seat', onelegpress: M, revclam: 'seat upperL foreL handR footL', hipmarch: 'seat',
	pullover: H, hipabd: 'seat back', hipadd: 'seat back', seatedcalf: 'seat', copenhagen: 'foreL handL seat@0',
	dbbench: H, closebench: H, inclinepushup: 'handL handR', pikepushup: 'handL handR', kickback: 'shinR handR', inclinecurl: M, cablerowseated: 'seat', donkeykick: 'handL handR shinL footL shinR@0', calfraise1: 'handL handR', curlup: 'seat', reversecrunch: 'back@0 head handL handR', russiantwist: 'seat', cablekick: 'handL handR', renegaderow: 'handL handR',
	bench: H, incline: H, fly: H, skullcrusher: H, onearmrow: 'shinR handR', pushup: 'handL handR', plyopushup: 'handL@0 handR@0', plank: 'foreL foreR', sideplank: 'foreL handL seat@0 footL', birddog: 'handR shinL footL shinR@0 handL@0', deadbug: H, bridge: 'back head handL handR seat@0', slr: 'seat back head handL handR footL@0', sidelift: 'seat upperL foreL handR footL', sideer: 'seat upperL foreL footL', hipthrust: 'back',
	legpress: M, hacksquat: M, pendulum: M, press: M, chestpress: M, inclinepress: M, machinepress: M, dbpress: M, legext: M, seatedcurl: M, lyingcurl: 'thighL thighR', machinerow: 'seat back', highrow: 'seat', frontpulldown: 'seat', pulldown: 'seat', machinecurl: 'seat upperL upperR', machinetriceps: 'seat upperL upperR', machinecrunch: 'seat back@0', bike: 'seat', rowing: 'seat', sitstand: 'seat@0',
	onelegsquat: 'seat@0', wallsit: 'seat@1 back@1', highplank: 'handL handR', closepushup: 'handL handR', declinepushup: 'handL handR', mountainclimber: 'handL handR', benchdip: 'palmL palmR', superman: 'seat', nordic: 'shinL shinR footL@0 footR@0', onelegbridge: 'back head handL handR seat@0', clam: 'seat upperL foreL handR footL', bicycle: 'seat', invertedrow: 'footL footR', rfess: 'footR', landminepress: 'shinR footR',
	calfstretch: 'handL handR', hipflexorstretch: 'shinR footR', hamstretch: 'seat back head', kneechest: 'seat back head', childpose: 'shinL shinR handL handR', pressup: 'handL handR seat@0', hundred: M, onelegstretch: M, downdog: 'handL handR',
	figure4: 'seat back head', butterfly: 'seat footL footR', seatedreach: 'seat', straddle: 'seat handL handR', doorchest: 'foreL foreR', latstretch: 'handL handR shinL shinR', neckside: 'seat', catcow: 'handL handR shinL shinR', openbook: 'seat upperL', crossover: 'back head', bicepsstretch: 'seat handL handR footL footR',
	codman: 'handR', sleeper: 'upperL seat', wallslide: 'foreL foreR', traprise: 'shinR handR', wristlower: 'seat', tendonglide: 'seat', tabletop: 'seat', fingerspread: 'seat', thumbtouch: 'seat', nerveglide: 'seat', ballsqueeze: 'seat foreL', bandopen: 'seat foreL', handshake: 'seat foreL', forearmturn: 'seat', wristup: 'seat foreL', wristcurl: 'seat foreL@1', chintuck: 'seat', neckturn: 'seat', pelvictilt: 'back@1 head handL handR', kneeroll: 'back head handL handR', pronehipext: 'seat', sideadd: 'seat upperL', hipextstand: 'handL handR', quadset: 'seat back head handL handR', shortarc: 'seat back head handL handR', heelslide: 'seat back head handL handR', kneeext: 'seat', quadstretch: 'palmR', heeldrop: 'handL handR', soleusstretch: 'handL handR', towelcalf: 'seat', anklepump: 'seat back head handL handR',
	tablelat: 'handL handR', stepcalf: 'handL handR', outerhip: 'handL', hurdler: 'seat footR', sidestraddle: 'seat', gluetwist: 'seat footL', bothknees: 'seat@0 back head', sidequad: 'seat upperL', updog: 'handL handR shinL shinR seat@0', pigeon: 'shinL shinR footR', needle: 'shinL shinR handR handL@0 upperL@1', levatorstretch: 'seat f3L f4L', chairtwist: 'seat',
};
/** Deepest a part may press in, mm. Buttocks, thighs and back meet padding and give way themselves; gripping fingers wrap; shoes flex. */
export const SINK = { foot: 10, shin: 22, thigh: 26, seat: 26, back: 24, head: 12, neck: 12, upper: 24, fore: 18, palm: 16, thumb: 16, f2: 17, f3: 17, f4: 17, f5: 17 };
/** Knee machines and saddles: the knee joint is fixed by the axis or the pedal, so the thick muscle above it takes up more of the cushion; the inside of the thighs and the buttock on the raised side close round a saddle. */
const DEEP = { legext: 40, seatedcurl: 40, lyingcurl: 36, machinetriceps: 28, bike: 36 };
/** Out of sight between the thighs, with no room in the real machine either: the bolt that carries the arm pad. */
const HIDDEN = { bandwalk: /loop band/, bandopen: /rubber band/, /* an open ribbon has no inside */ cablekick: /^cuff/, machinecurl: /frame \(zinc\)/ };
/** A foot that is off the ground on purpose; a hand laid over the other hand, not on the handle. */
const LIFTS = { singleleg: ( p ) => p > 0 ? 'R' : '' }, OVER = { pallof: 'R', chop: 'R' };
const GAP = 3, both = ( o, r ) => [ r, `${ r }L`, `${ r }R` ].map( ( k ) => o[ k ] ).filter( Boolean ).reduce( ( a, b ) => ( b.d < a.d ? b : a ), { d: 99, on: '' } );
/** What is wrong with this contact reading at moment p. e: the exercise, solved at p. */
export function judge( key, e, o, p ) {

	const bad = [], say = ( r, c, w ) => bad.push( `${ r } ${ Math.abs( c.d ).toFixed( 0 ) }${ c.d >= 98 ? '+' : '' } mm ${ w }${ c.d < 98 ? ` ${ c.on.slice( 0, 22 ) }` : '' } @${ p }` );
	for ( const r in o ) { const c = o[ r ], lim = SINK[ r.replace( /[LR]$/, '' ) ]; if ( c.d < - ( /^(thigh|shin|seat)/.test( r ) && /-kg-|shaft|head|sleeve|plate/.test( c.on ) ? 14 : /^(thigh|seat.)/.test( r ) && /saddle/.test( c.on ) ? 50.1 : DEEP[ key ] ?? lim ) && ! HIDDEN[ key ]?.test( c.on ) ) say( r, c, 'inside' ); }
	for ( const t of ( RESTS[ key ] ?? '' ).split( ' ' ).filter( Boolean ) ) { const [ r, at ] = t.split( '@' ); if ( at !== undefined && + at !== p ) continue; const m = r.match( /^hand([LR])$/ ); for ( const q of m ? [ 'palm', 'f2', 'f3', 'f4', 'f5' ].map( ( x ) => x + m[ 1 ] ) : [ r ] ) { const c = both( o, q ); if ( c.d > GAP ) say( q, c, 'off' ); } }
	for ( const c of e.contacts ) { const s = 'LR'[ c.i ]; if ( c.free || LIFTS[ key ]?.( p ) === s ) continue; if ( c.kind === 'foot' && ! e.cycle && o[ `foot${ s }` ].d > GAP ) say( `foot${ s }`, o[ `foot${ s }` ], 'off' ); }
	if ( e.grips && e.X.grip !== false && ! e.X.fist ) for ( const [ i, s ] of [ [ 0, 'L' ], [ 1, 'R' ] ] ) { if ( ! e.gripping?.[ i ] || OVER[ key ] === s ) continue; for ( const f of [ 'f2', 'f3', 'f4', 'f5', 'palm' ] ) { const c = o[ f + s ]; if ( c.d > GAP ) say( f + s, c, 'off the grip' ); } }
	return bad;

}
