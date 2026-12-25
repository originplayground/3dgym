import { quietly } from '../assets/_shared/cable-system.js';
import { STANDING } from './standing.js';
import { FLOOR } from './floor.js';
import { MACHINES } from './machines.js';
import { CABLES } from './cables.js';
import { CARDIO } from './cardio.js';
import { BODYWEIGHT } from './bodyweight.js';
import { FUNCTIONAL } from './functional.js';
import { POWER } from './power.js';
import { PLYO } from './plyo.js';
import { AGILITY } from './agility.js';
import { MOBILITY } from './mobility.js';
import { BALANCE } from './balance.js';
import { MINDBODY } from './mindbody.js';
import { REHAB } from './rehab.js';
import { HANDS } from './hands.js';
import { STRETCHES } from './stretches.js';
import { FLEX } from './flexibility.js';
import { GYM } from './gym.js';
import { STRENGTH } from './strength.js';
import { ESSENTIALS } from './essentials.js';
import { FLOW } from './flow.js';
import { EXTRAS } from './extras.js';
import { PROGRESS } from './progress.js';
import { Move } from './move.js';
import { LIFTS, makeLift } from './lifts.js';
export const MOVES = { ...LIFTS, ...STANDING, ...FLOOR, ...MACHINES, ...CABLES, ...BODYWEIGHT, ...FUNCTIONAL, ...POWER, ...PLYO, ...AGILITY, ...MOBILITY, ...BALANCE, ...MINDBODY, ...REHAB, ...HANDS, ...STRETCHES, ...FLEX, ...GYM, ...STRENGTH, ...ESSENTIALS, ...FLOW, ...EXTRAS, ...PROGRESS, ...CARDIO };
// where the frame of the machine does not stand in front of the lifter (found by casting rays from every joint)
for ( const [ k, az, el ] of [ [ 'squat', 0.2, 0.05 ], [ 'pendulum', 1.15, 0.2 ], [ 'machinerow', 1.65, 0.12 ], [ 'highrow', 1.6, 0.08 ], [ 'frontpulldown', 1.5, 0.08 ], [ 'machinepress', 0.12, 0.16 ] ] ) MOVES[ k ] = { ...MOVES[ k ], view: { az, el } };
// Front views: step aside where a column or console hides the athlete, and look down on someone lying on their back.
for ( const [ k, az, el ] of [ [ 'pulldown', - 0.62, 0.08 ], [ 'pushdown', - 0.6, 0.08 ], [ 'cablerow', - 0.5, 0.08 ], [ 'rowing', 0.6, 0.12 ], [ 'stairs', 0.6, 0.1 ], [ 'legpress', 0.5, 0.6 ], ...[ 'bench', 'fly', 'skullcrusher', 'hipthrust', 'bridge', 'deadbug', 'slr', 'onelegbridge', 'bicycle', 'hamstretch', 'kneechest', 'hundred', 'onelegstretch', 'pelvictilt', 'kneeroll', 'quadset', 'shortarc', 'heelslide', 'anklepump' ].map( ( k ) => [ k, 0, 0.75 ] ), [ 'incline', 0, 0.4 ], ...[ 'crunch', 'punch', 'dbbench', 'closebench', 'curlup', 'reversecrunch', 'bridgemarch', 'deadarm', 'deadmarch' ].map( ( k ) => [ k, 0, 0.75 ] ), [ 'cablerowseated', - 0.6, 0.12 ], [ 'straightarm', - 0.6, 0.08 ], [ 'cablekick', 0.65, 0.08 ], [ 'er90', - 0.6, 0.08 ], [ 'onelegpress', 0.5, 0.6 ], [ 'wallpushup', 2.6, 0.1 ], [ 'calfraise1', 2.6, 0.1 ], [ 'invertedrow', 0, 0.6 ], [ 'kneerow', 0, 0.6 ], [ 'machinecrunch', 0, 0.3 ], [ 'calfstretch', 2.6, 0.1 ], [ 'soleusstretch', 2.6, 0.1 ], [ 'wallslide', 2.6, 0.1 ], [ 'toeraise', 0.6, 0.06 ], [ 'legcurlstand', 0.6, 0.06 ], [ 'sidelegraise', 0.5, 0.06 ], [ 'boxjump', 0.45, 0.08 ], [ 'boxdrive', 0.45, 0.08 ], [ 'depthjump', 0.3, 0.08 ], [ 'chestpass', 2.6, 0.1 ] ] ) MOVES[ k ] = { ...MOVES[ k ], front: { az, el } };
// Two more ways into the list: what needs no weights, and what trains whole-body patterns, one side at a time or on your feet.
export const SECTIONS = {
	Bodyweight: 'airsquat squatraise wallpushup kneepushup pronerow crunch kneesideplank sidehip sideleg kneeplank planktap planklegs shouldertap reverselunge sidelunge onelegsquat crosslunge stepup sitstand wallsit heelraise singleleg pushup closepushup declinepushup benchdip dip pullup chinup invertedrow kneerow hangraise inclinepushup pikepushup calfraise1 donkeykick curlup reversecrunch highplank plankreach plank sideplank copenhagen mountainclimber bicycle birddog birdarm birdleg birdsquare deadbug deadarm deadmarch superman supermanarms bridge bridgemarch onelegbridge nordic clam revclam clamlevel clamlong'.split( ' ' ),
	Functional: 'ohsquat kbswing goblet frontsquat trapbar rfess splitsquat onelegrdl stepup farmer suitcase forwardlunge barlunge crosslunge dblateral thruster dbrdl renegaderow landminepress kbpress onearmrow cablerow chop pallof sitstand'.split( ' ' ),
	Plyometrics: 'pogo turnjump squatjump tuckjump starjump splitjump boxjump broadjump lateraljump hurdlehop skater singlehop boxdrive depthjump plyopushup chestpass slam'.split( ' ' ),
	'Speed & agility': 'highknees buttkick shuffle sideslide lateralskip carioca sidecross halflateral straddlehop skater turnjump'.split( ' ' ),
	Mobility: 'catcow openbook kneeroll childpose pressup updog downdog wallslide anklepump'.split( ' ' ),
	Stretching: 'hamstretch seatedreach straddle sidestraddle butterfly standham hurdler toetouch groinlunge outerhip quadstretch sidequad hipflexorstretch figure4 gluetwist pigeon crossover kneechest bothknees calfstretch soleusstretch towelcalf stepcalf doorchest chestclasp upperback tricepsstretch bicepsstretch latstretch tablelat crossarm sleeper wristflex wristext neckside levatorstretch neckturn sidebend chairtwist openbook needle catcow childpose pressup updog kneeroll downdog'.split( ' ' ),
	'Shoulder rehab': 'punch pronehabd er90 codman crossarm sleeper wallslide traprise wristlower scaption sideer cableer cableir'.split( ' ' ),
	'Wrist, hand & elbow rehab': 'tendonglide tabletop fingerspread thumbtouch nerveglide ballsqueeze bandopen handshake forearmturn wristup wristcurl wristlower wristflex wristext'.split( ' ' ),
	'Back & neck rehab': 'chintuck neckturn pelvictilt kneeroll birddog birdarm birdleg birdsquare deadarm deadmarch kneechest pressup pronehipext'.split( ' ' ),
	'Hip & knee rehab': 'hipmarch revclam clamlevel clamlong bandwalk quadset shortarc heelslide kneeext slr quadstretch stepdown stepup sitstand pronehipext sideadd sidelift clam hipextstand bridge bridgemarch'.split( ' ' ),
	'Ankle rehab': 'anklepump towelcalf calfstretch soleusstretch heelraise heeldrop toeraise singleleg'.split( ' ' ),
};
/** The list's sections in order, and the one word painted on the set behind each. */
export const GROUPS = [ 'Bodyweight', 'Functional', 'Stretching', 'Mobility', 'Plyometrics', 'Speed & agility', 'Power', 'Balance', 'Mind-body', 'Squat', 'Hinge', 'Legs', 'Push', 'Pull', 'Shoulders', 'Arms', 'Core', 'Shoulder rehab', 'Wrist, hand & elbow rehab', 'Back & neck rehab', 'Hip & knee rehab', 'Ankle rehab', 'Cardio' ];
export const WORD = { Legs: 'LEGS', Pull: 'PULL', Shoulders: 'DELTS', Hinge: 'HINGE', Push: 'PUSH', Arms: 'ARMS', 'Shoulder rehab': 'REHAB', 'Wrist, hand & elbow rehab': 'REHAB', 'Back & neck rehab': 'REHAB', 'Hip & knee rehab': 'REHAB', 'Ankle rehab': 'REHAB', Squat: 'SQUAT', Core: 'CORE', Cardio: 'CARDIO', Bodyweight: 'BODY', Functional: 'MOVE', Power: 'POWER', Plyometrics: 'JUMP', 'Speed & agility': 'FAST', Stretching: 'STRETCH', Mobility: 'MOBILE', Balance: 'STEADY', 'Mind-body': 'FLOW' };
export const inGroup = ( g ) => SECTIONS[ g ] ?? Object.keys( MOVES ).filter( ( k ) => MOVES[ k ].group === g );
export const formOf = ( X, who ) => Object.fromEntries( Object.entries( X.form ).map( ( [ k, f ] ) => [ k, f[ who ] ] ) );
/** rig: reuse equipment that already stands there (only the technique changed). */
export async function makeMove( key, human, { form = {}, load, thumb, rig, tape } = {} ) {

	const X = MOVES[ key ], f = { ...formOf( X, human.who ), ...form, ...( thumb ? { thumb } : {} ) }, kg = load ?? X.start?.[ human.who ]; rig ??= await X.rig( human, kg ); const set = ( t ) => quietly( () => X.lift ? makeLift( X, human, f, rig, t ) : new Move( human, X, rig, f, t ) );
	if ( tape?.play?.length ) try { return set( tape ); } catch ( e ) { if ( e.message !== 'fits' ) throw e; console.warn( `${ key }: measured afresh` ); } return set( tape?.rec ? tape : null );

}

/** Thumb positions a coach would allow here. An open thumb needs a load that cannot fall on you. */
const OPEN = new Set( [ 'pulldown', 'press', 'machinecurl', 'machinetriceps' ] );
export const thumbsOf = ( key ) => { const X = MOVES[ key ]; if ( X.grip === false ) return []; return Array.isArray( X.thumbs ) ? X.thumbs : OPEN.has( key ) ? [ 'around', 'same' ] : [ 'around' ]; };
