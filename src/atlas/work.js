// How hard each muscle works at each moment of a movement: what the Muscles button shows.
// What is measured: lowering a load takes clearly less activation than lifting it (Eccentric muscle actions produce 36% to 154% less activation than
// concentric muscle actions, ISBS 2010, https://ojs.ub.uni-konstanz.de/cpa/article/view/4531); on the way up in a squat the thighs and low back fade while the glutes come in
// (van den Tillaar and others 2020, https://pmc.ncbi.nlm.nih.gov/articles/PMC7739732); on a rower back extensors, lats and calves act in the first half of the drive and the
// arms in the second (Shaharudin and others 2014, https://pmc.ncbi.nlm.nih.gov/articles/PMC4234948). Everything else here is coaching judgement: where in the
// range the load has the longest lever on the muscle, and the usual textbook order in walking, running and cycling. It shows timing, not a measurement of anybody.
import { MOVES } from './catalogue.js';
import { pullOf } from './stretch.js';

/** Share of the lifting effort while lowering. */
export const LOWER = 0.55;
// level at the start (stretched, or bottom), the middle and the end of the lift
const FLAT = [ 1, 1, 1 ], RISE = [ 0.4, 0.75, 1 ], MID = [ 0.55, 1, 0.75 ], EARLY = [ 1, 0.8, 0.3 ], PULL = { lats: [ 0.65, 1, 0.8 ], biceps: [ 0.45, 0.9, 1 ], rhomboids: [ 0.3, 0.7, 1 ], traps: [ 0.35, 0.7, 1 ], rearDelts: [ 0.3, 0.75, 1 ], forearms: FLAT, abs: FLAT, erectors: FLAT, hams: FLAT, obliques: FLAT },
	SQUAT = { quads: [ 1, 0.85, 0.3 ], glutes: [ 0.6, 1, 0.8 ], adductors: EARLY, hams: [ 0.8, 1, 0.5 ], erectors: [ 1, 0.9, 0.4 ], calves: [ 0.9, 0.9, 0.5 ], abs: [ 1, 0.9, 0.5 ], biceps: FLAT, soleus: [ 1, 0.8, 0.5 ] },
	SLED = { quads: [ 1, 0.85, 0.35 ], glutes: [ 1, 0.75, 0.3 ], adductors: EARLY, hams: [ 0.9, 0.8, 0.4 ] }, PRESS = { pecs: [ 0.8, 1, 0.75 ], frontDelts: [ 0.75, 1, 0.8 ], triceps: [ 0.6, 0.85, 1 ], serratus: [ 0.25, 0.6, 1 ], abs: FLAT },
	OVER = { delts: [ 1, 0.95, 0.65 ], triceps: [ 0.5, 0.85, 1 ], traps: [ 0.35, 0.75, 1 ], serratus: [ 0.45, 0.8, 1 ], pecs: [ 1, 0.5, 0.15 ], abs: FLAT, glutes: FLAT }, CURL = { biceps: [ 0.45, 1, 0.75 ], forearms: [ 0.8, 1, 0.8 ], frontDelts: RISE }, HINGE = { hams: [ 1, 0.85, 0.3 ], glutes: [ 0.8, 1, 0.65 ], erectors: [ 1, 0.9, 0.4 ], quads: [ 1, 0.6, 0.25 ], adductors: [ 1, 0.85, 0.4 ], traps: [ 0.7, 0.9, 1 ], lats: [ 1, 0.8, 0.45 ], forearms: FLAT },
	RAISE = { sideDelts: [ 0.12, 0.65, 1 ], frontDelts: [ 0.12, 0.65, 1 ], rotatorCuff: [ 0.3, 0.8, 1 ], serratus: [ 0.15, 0.6, 1 ], traps: [ 0.15, 0.6, 1 ] }, EXTEND = { triceps: [ 0.7, 0.9, 1 ], forearms: FLAT, abs: FLAT }, HOLD = [ 0.3, 0.8, 1 ], TOP = [ 0.45, 0.8, 1 ], TURN = { rotatorCuff: [ 0.55, 0.85, 1 ], rearDelts: RISE, traps: RISE, pecs: RISE, lats: RISE };
const SHAPE = {
	squat: SQUAT, goblet: SQUAT, airsquat: SQUAT, splitsquat: SQUAT, stepup: SQUAT, sitstand: SQUAT, legpress: SLED, hacksquat: SLED, pendulum: SLED, deadlift: HINGE, sumo: HINGE, rdl: { ...HINGE, erectors: [ 1, 0.85, 0.35 ] },
	bench: PRESS, incline: PRESS, chestpress: PRESS, inclinepress: PRESS, pushup: PRESS, fly: { pecs: [ 1, 0.85, 0.45 ], frontDelts: [ 1, 0.85, 0.5 ], biceps: [ 1, 0.7, 0.3 ] }, ohp: OVER, dbpress: OVER, press: OVER, machinepress: OVER,
	row: PULL, onearmrow: PULL, pulldown: PULL, pullup: PULL, machinerow: PULL, highrow: PULL, frontpulldown: PULL, cablerow: PULL, curl: CURL, barcurl: CURL, machinecurl: CURL, lateral: RAISE, scaption: RAISE, skullcrusher: { triceps: [ 1, 0.9, 0.45 ], forearms: FLAT }, pushdown: EXTEND, machinetriceps: EXTEND,
	legext: { quads: [ 0.6, 0.8, 1 ], tfl: RISE }, seatedcurl: { hams: [ 0.7, 0.9, 1 ], calves: [ 0.7, 0.9, 1 ] }, lyingcurl: { hams: [ 0.75, 1, 0.8 ], calves: [ 0.75, 1, 0.8 ] }, hipthrust: { glutes: TOP, hams: [ 0.8, 0.95, 0.9 ], quads: [ 1, 0.8, 0.5 ], adductors: [ 0.9, 0.9, 0.7 ] }, bridge: { glutes: TOP, hams: [ 0.6, 0.9, 1 ], erectors: TOP }, heelraise: { calves: [ 0.4, 0.8, 1 ], soleus: [ 0.45, 0.8, 1 ] }, machinecrunch: { abs: TOP, obliques: TOP },
	reverselunge: SQUAT, sidelunge: SQUAT, onelegsquat: SQUAT, frontsquat: SQUAT, rfess: SQUAT, wallsit: { quads: HOLD, glutes: HOLD, adductors: HOLD, soleus: HOLD }, closepushup: PRESS, declinepushup: PRESS, landminepress: PRESS, benchdip: { triceps: [ 0.8, 1, 0.7 ], pecs: [ 1, 0.8, 0.4 ], frontDelts: [ 1, 0.8, 0.4 ], traps: FLAT }, kbpress: OVER, chinup: PULL, invertedrow: PULL,
	kbswing: { ...HINGE, glutes: [ 0.7, 1, 0.8 ], hams: [ 1, 0.9, 0.3 ], erectors: [ 1, 0.9, 0.3 ], abs: [ 0.4, 0.6, 1 ] }, onelegrdl: HINGE, trapbar: HINGE, nordic: { hams: [ 1, 0.95, 0.45 ], glutes: FLAT, erectors: [ 1, 0.8, 0.4 ], calves: [ 1, 0.8, 0.4 ] }, onelegbridge: { glutes: TOP, hams: [ 0.7, 0.9, 1 ], erectors: TOP }, clam: { gluteMed: [ 0.3, 0.8, 1 ], glutes: [ 0.3, 0.8, 1 ] }, bicycle: { abs: [ 0.55, 0.85, 1 ], obliques: [ 0.35, 0.8, 1 ], hipFlexors: [ 0.7, 0.9, 1 ] },
	slr: { quads: [ 0.35, 1, 0.8 ], hipFlexors: [ 0.35, 1, 0.8 ], abs: [ 0.4, 1, 0.8 ] }, sidelift: { gluteMed: [ 0.35, 0.8, 1 ], glutes: [ 0.3, 0.8, 1 ], tfl: [ 0.35, 0.8, 1 ] }, sideer: TURN, cableer: TURN, cableir: TURN, singleleg: { gluteMed: [ 0.25, 1, 1 ], calves: [ 0.3, 1, 1 ], quads: [ 0.4, 0.9, 1 ], abs: [ 0.5, 1, 1 ] },
	pushpress: { quads: [ 0.6, 1, 0.3 ], glutes: [ 0.5, 1, 0.5 ], calves: [ 0.3, 1, 0.3 ], delts: [ 0.4, 0.9, 1 ], triceps: [ 0.3, 0.7, 1 ], traps: [ 0.35, 0.75, 1 ], serratus: [ 0.3, 0.7, 1 ], abs: FLAT },
	starreach: SQUAT, chairpose: { quads: HOLD, glutes: HOLD, erectors: HOLD, delts: HOLD, traps: HOLD, calves: HOLD, abs: HOLD }, toeraise: { shins: [ 0.2, 0.8, 1 ], quads: FLAT, glutes: FLAT }, sidelegraise: { gluteMed: [ 0.35, 0.8, 1 ], glutes: [ 0.3, 0.8, 1 ], tfl: [ 0.3, 0.8, 1 ] }, legcurlstand: { hams: [ 0.2, 1, 0.8 ], calves: [ 0.3, 1, 0.8 ], gluteMed: [ 0.6, 1, 1 ] }, tree: { gluteMed: [ 0.25, 1, 1 ], glutes: [ 0.3, 1, 1 ], calves: [ 0.3, 1, 1 ], quads: [ 0.4, 0.9, 1 ], adductors: [ 0.2, 0.7, 1 ], abs: [ 0.5, 1, 1 ] }, tandem: { gluteMed: [ 0.3, 1, 1 ], calves: [ 0.3, 1, 1 ], shins: [ 0.3, 1, 1 ], quads: [ 0.4, 0.9, 1 ], abs: [ 0.5, 1, 1 ] },
	codman: { rotatorCuff: [ 0.6, 0.6, 0.6 ], erectors: FLAT, hams: FLAT }, wallslide: { serratus: [ 0.4, 0.75, 1 ], traps: [ 0.35, 0.7, 1 ], frontDelts: [ 0.5, 0.9, 1 ], rotatorCuff: [ 0.5, 0.8, 1 ], abs: FLAT }, traprise: { traps: [ 0.15, 0.65, 1 ], rearDelts: [ 0.15, 0.65, 1 ], rotatorCuff: [ 0.2, 0.7, 1 ], rhomboids: [ 0.15, 0.6, 1 ] }, wristlower: { forearms: [ 0.6, 0.9, 1 ] }, pronehipext: { glutes: TOP, hams: TOP, erectors: TOP }, sideadd: { adductors: [ 0.35, 0.8, 1 ], quads: FLAT }, hipextstand: { glutes: [ 0.15, 0.7, 1 ], hams: [ 0.2, 0.7, 1 ], gluteMed: FLAT },
	quadset: { quads: [ 0.1, 0.8, 1 ] }, shortarc: { quads: [ 0.35, 0.75, 1 ], hipFlexors: FLAT }, kneeext: { quads: [ 0.3, 0.75, 1 ], hipFlexors: FLAT }, stepdown: SQUAT, heeldrop: { calves: [ 0.9, 1, 0.9 ], soleus: [ 0.9, 1, 0.9 ] }, anklepump: { shins: [ 0.1, 0.6, 1 ], calves: [ 1, 0.5, 0.1 ], soleus: [ 1, 0.5, 0.1 ] },
	dbbench: PRESS, closebench: PRESS, inclinepushup: PRESS, pikepushup: { ...OVER, frontDelts: [ 1, 0.95, 0.65 ] }, thruster: { quads: [ 1, 0.8, 0.25 ], glutes: [ 0.7, 1, 0.4 ], adductors: EARLY, erectors: [ 1, 0.8, 0.4 ], delts: [ 0.3, 0.7, 1 ], triceps: [ 0.2, 0.6, 1 ], traps: [ 0.3, 0.7, 1 ], serratus: [ 0.25, 0.65, 1 ], abs: FLAT }, cablelateral: { ...RAISE, sideDelts: [ 0.5, 0.9, 1 ] }, kickback: { triceps: [ 0.25, 0.7, 1 ], rearDelts: FLAT, lats: FLAT, rhomboids: FLAT }, overheadext: { triceps: [ 1, 0.95, 0.6 ], forearms: FLAT, abs: FLAT, serratus: FLAT }, reversecurl: CURL, inclinecurl: { ...CURL, biceps: [ 0.6, 1, 0.75 ] },
	cablerowseated: PULL, straightarm: { lats: [ 0.8, 1, 0.8 ], triceps: FLAT, rearDelts: RISE, rhomboids: RISE, abs: FLAT, pecs: [ 1, 0.7, 0.3 ] }, renegaderow: { ...PULL, triceps: FLAT, pecs: FLAT, serratus: FLAT, glutes: FLAT }, dbrdl: { ...HINGE, erectors: [ 1, 0.85, 0.35 ] }, forwardlunge: SQUAT, cablekick: { glutes: [ 0.4, 0.75, 1 ], hams: [ 0.5, 0.8, 1 ], gluteMed: FLAT, erectors: RISE, abs: FLAT }, donkeykick: { glutes: [ 0.4, 0.75, 1 ], hams: [ 0.4, 0.75, 1 ], erectors: RISE, abs: FLAT, serratus: FLAT }, calfraise1: { calves: [ 0.7, 0.9, 1 ], soleus: [ 0.7, 0.9, 1 ], gluteMed: FLAT },
};
// one-sided work: which side a muscle works on as the exercise is shown. L: left only, R: right only, a pair: [ left, right ]
const L = [ 1, 0 ], R = [ 0, 1 ], SIDE = {
	copenhagen: { adductors: [ 0.45, 1 ], obliques: [ 1, 0.3 ], gluteMed: [ 1, 0.4 ] }, suitcase: { obliques: [ 0.35, 1 ], quadratus: [ 0.35, 1 ], forearms: L, traps: [ 1, 0.35 ] },
	onearmrow: { lats: L, rhomboids: L, traps: L, rearDelts: L, biceps: L }, cablerow: { lats: L, rhomboids: L, traps: L, rearDelts: L, biceps: L, obliques: [ 0.7, 1 ] }, cableer: { all: L }, cableir: { all: L }, sideer: { all: R }, sidelift: { all: R }, slr: { quads: L, hipFlexors: L },
	reverselunge: { quads: [ 1, 0.5 ], glutes: [ 1, 0.3 ], hams: [ 1, 0.3 ], adductors: [ 1, 0.5 ], calves: [ 0.6, 1 ] }, sidelunge: { quads: [ 1, 0.35 ], glutes: [ 1, 0.35 ], hams: [ 1, 0.4 ], gluteMed: [ 1, 0.5 ] }, onelegsquat: { all: [ 1, 0.2 ], abs: FLAT, erectors: FLAT, hipFlexors: R }, rfess: { quads: [ 1, 0.25 ], glutes: [ 1, 0.15 ], hams: [ 1, 0.15 ], adductors: [ 1, 0.3 ], calves: [ 1, 0.2 ], gluteMed: [ 1, 0.3 ] }, onelegrdl: { hams: [ 1, 0.25 ], glutes: [ 1, 0.4 ], gluteMed: [ 1, 0.3 ], calves: [ 1, 0.15 ], forearms: R }, onelegbridge: { glutes: [ 1, 0.25 ], hams: [ 1, 0.15 ], gluteMed: [ 1, 0.3 ] }, clam: { all: R }, landminepress: { pecs: R, frontDelts: R, triceps: R, serratus: R, forearms: R }, kbpress: { delts: L, frontDelts: L, sideDelts: L, triceps: L, serratus: L, traps: [ 1, 0.4 ], forearms: L, obliques: [ 0.4, 1 ] }, chop: { obliques: [ 1, 0.8 ] },
	splitsquat: { quads: [ 1, 0.55 ], glutes: [ 1, 0.3 ], hams: [ 1, 0.3 ], adductors: [ 1, 0.5 ], calves: [ 0.6, 1 ] }, stepup: { quads: L, glutes: L, hams: L, calves: [ 0.6, 1 ] }, singleleg: { gluteMed: L, calves: L, quads: L }, sideplank: { obliques: [ 1, 0.25 ], quadratus: [ 1, 0.25 ], gluteMed: [ 1, 0.3 ] }, birddog: { glutes: [ 0.35, 1 ], rearDelts: L, obliques: [ 1, 0.7 ] }, deadbug: { hipFlexors: [ 0.6, 1 ], obliques: [ 0.8, 1 ] },
	calfstretch: { calves: L, soleus: L }, hipflexorstretch: { hipFlexors: R, quads: R, glutes: R }, hamstretch: { hams: L, calves: L, quads: L }, kneechest: { glutes: L }, sidelegraise: { glutes: [ 1, 0.3 ], gluteMed: [ 1, 0.7 ], tfl: L }, legcurlstand: { hams: L, calves: [ 1, 0.5 ], gluteMed: R }, starreach: { all: [ 1, 0.25 ], abs: FLAT }, tree: { all: [ 1, 0.35 ], abs: FLAT }, warrior2: { quads: [ 1, 0.5 ], glutes: [ 1, 0.5 ], gluteMed: [ 1, 0.7 ], adductors: [ 1, 0.8 ] }, tandem: { gluteMed: [ 0.8, 1 ] },
	codman: { rotatorCuff: L }, crossarm: { all: L }, sleeper: { all: L }, traprise: { all: L }, wristlower: { all: L }, pronehipext: { glutes: L, hams: L }, sideadd: { all: L }, hipextstand: { glutes: L, hams: L, gluteMed: R }, quadset: { all: L }, shortarc: { all: L }, heelslide: { all: L }, kneeext: { all: L }, quadstretch: { all: L }, stepdown: { all: [ 1, 0.12 ] }, heeldrop: { all: L }, soleusstretch: { all: [ 1, 0.3 ] }, towelcalf: { all: L }, anklepump: { all: L }, neckturn: { neckTurn: R },
	cablelateral: { all: L }, kickback: { all: L }, renegaderow: { lats: L, rhomboids: L, traps: L, rearDelts: L, biceps: L, triceps: R, pecs: R, serratus: R }, forwardlunge: { quads: [ 1, 0.5 ], glutes: [ 1, 0.3 ], hams: [ 1, 0.3 ], adductors: [ 1, 0.5 ], calves: [ 0.6, 1 ], gluteMed: [ 1, 0.4 ] }, cablekick: { glutes: L, hams: L, gluteMed: R }, donkeykick: { glutes: R, hams: R }, calfraise1: { all: L },
};
// both legs do the same thing at the same moment, so left and right share one timing
const BOTH = new Set( [ 'squatjump', 'boxjump', 'slam', 'hangclean', 'hundred' ] );
const STEADY = ( l ) => Object.fromEntries( l.split( ' ' ).map( ( k ) => [ k, [ [ 0, 9, 0.9 ] ] ] ) );
// one leg's cycle from foot strike (walk, run, stairs) or the top of the pedal stroke (bike): [ centre, half width, height ] per burst
const CYCLE = {
	squatjump: { quads: [ [ 0.33, 0.12, 1 ], [ 0.66, 0.09, 0.8 ] ], glutes: [ [ 0.33, 0.12, 1 ], [ 0.67, 0.09, 0.7 ] ], hams: [ [ 0.29, 0.12, 1 ], [ 0.66, 0.08, 0.6 ] ], calves: [ [ 0.38, 0.06, 1 ], [ 0.61, 0.05, 0.7 ] ], soleus: [ [ 0.37, 0.07, 1 ], [ 0.62, 0.06, 0.7 ] ], erectors: [ [ 0.30, 0.13, 1 ], [ 0.67, 0.1, 0.7 ] ], abs: [ [ 0.45, 0.2, 0.7 ], [ 0.64, 0.08, 1 ] ], delts: [ [ 0.38, 0.12, 1 ] ] },
	boxjump: { quads: [ [ 0.17, 0.07, 1 ], [ 0.33, 0.12, 0.8 ], [ 0.72, 0.1, 0.5 ] ], glutes: [ [ 0.17, 0.07, 1 ], [ 0.35, 0.12, 0.8 ] ], hams: [ [ 0.15, 0.07, 1 ], [ 0.33, 0.1, 0.5 ] ], calves: [ [ 0.2, 0.04, 1 ], [ 0.3, 0.05, 0.4 ], [ 0.78, 0.06, 0.5 ] ], soleus: [ [ 0.2, 0.05, 1 ], [ 0.31, 0.06, 0.5 ] ], hipFlexors: [ [ 0.25, 0.05, 1 ] ], abs: [ [ 0.24, 0.1, 1 ] ], erectors: [ [ 0.15, 0.08, 1 ], [ 0.33, 0.1, 0.7 ] ] },
	skater: { gluteMed: [ [ 0.05, 0.1, 1 ], [ 0.38, 0.1, 1 ], [ 0.2, 0.2, 0.7 ] ], glutes: [ [ 0.07, 0.1, 0.8 ], [ 0.38, 0.1, 1 ] ], quads: [ [ 0.07, 0.12, 1 ], [ 0.37, 0.1, 1 ], [ 0.2, 0.2, 0.6 ] ], hams: [ [ 0.05, 0.1, 0.8 ], [ 0.35, 0.1, 1 ] ], calves: [ [ 0.41, 0.06, 1 ], [ 0.02, 0.07, 0.7 ] ], adductors: [ [ 0.05, 0.12, 1 ], [ 0.92, 0.1, 0.5 ] ], ...STEADY( 'obliques abs' ) },
	slam: { lats: [ [ 0.32, 0.09, 1 ] ], abs: [ [ 0.33, 0.1, 1 ] ], obliques: [ [ 0.33, 0.1, 1 ] ], triceps: [ [ 0.31, 0.08, 1 ], [ 0.18, 0.1, 0.5 ] ], glutes: [ [ 0.68, 0.18, 1 ], [ 0.18, 0.08, 0.7 ] ], quads: [ [ 0.62, 0.2, 1 ], [ 0.16, 0.08, 0.7 ] ], erectors: [ [ 0.68, 0.18, 1 ], [ 0.42, 0.1, 0.6 ] ], calves: [ [ 0.24, 0.06, 1 ] ] },
	hangclean: { glutes: [ [ 0.07, 0.07, 1 ], [ 0.27, 0.1, 0.7 ], [ 0.9, 0.12, 0.5 ] ], hams: [ [ 0.05, 0.07, 1 ], [ 0.9, 0.14, 0.7 ] ], quads: [ [ 0.08, 0.06, 1 ], [ 0.25, 0.12, 0.9 ] ], calves: [ [ 0.1, 0.04, 1 ] ], traps: [ [ 0.12, 0.06, 1 ], [ 0.3, 0.2, 0.4 ] ], erectors: [ [ 0.05, 0.08, 1 ], [ 0.25, 0.12, 0.5 ], [ 0.9, 0.14, 0.8 ] ], delts: [ [ 0.14, 0.06, 1 ], [ 0.35, 0.2, 0.5 ] ], biceps: [ [ 0.16, 0.06, 1 ], [ 0.4, 0.2, 0.4 ], [ 0.6, 0.08, 0.6 ] ] },
	hundred: STEADY( 'abs obliques hipFlexors quads lats frontDelts' ),
	onelegstretch: { hipFlexors: [ [ 0.65, 0.25, 1 ], [ 0.15, 0.2, 0.4 ] ], quads: [ [ 0.65, 0.25, 1 ] ], hams: [ [ 0.1, 0.2, 0.7 ] ], ...STEADY( 'abs obliques' ) },
	russiantwist: { obliques: [ [ 0.25, 0.14, 1 ], [ 0.75, 0.14, 1 ], [ 0, 9, 0.55 ] ], ...STEADY( 'abs hipFlexors erectors' ) },
	mountainclimber: { hipFlexors: [ [ 0.2, 0.16, 1 ] ], quads: [ [ 0.62, 0.3, 0.8 ] ], ...STEADY( 'abs obliques serratus triceps pecs frontDelts' ) },
	farmer: { hipFlexors: [ [ 0.22, 0.14, 1 ] ], gluteMed: [ [ 0.75, 0.2, 1 ] ], glutes: [ [ 0.75, 0.2, 1 ] ], calves: [ [ 0.75, 0.2, 1 ] ], quads: [ [ 0.75, 0.2, 1 ] ], ...STEADY( 'forearms traps abs obliques erectors quadratus' ) },
	suitcase: { hipFlexors: [ [ 0.22, 0.14, 1 ] ], gluteMed: [ [ 0.75, 0.2, 1 ] ], glutes: [ [ 0.75, 0.2, 1 ] ], calves: [ [ 0.75, 0.2, 1 ] ], quads: [ [ 0.75, 0.2, 1 ] ], ...STEADY( 'forearms traps abs obliques erectors quadratus' ) },
	walk: { quads: [ [ 0.07, 0.10, 1 ] ], glutes: [ [ 0.06, 0.11, 1 ] ], hams: [ [ 0.95, 0.10, 1 ] ], calves: [ [ 0.38, 0.13, 1 ] ], shins: [ [ 0.02, 0.07, 1 ], [ 0.70, 0.13, 0.7 ] ] },
	run: { quads: [ [ 0.07, 0.11, 1 ] ], glutes: [ [ 0.05, 0.11, 1 ] ], hams: [ [ 0.92, 0.11, 1 ], [ 0.08, 0.10, 0.6 ] ], calves: [ [ 0.15, 0.11, 1 ] ], hipFlexors: [ [ 0.48, 0.14, 1 ] ], shins: [ [ 0.62, 0.16, 0.9 ], [ 0.97, 0.08, 0.8 ] ] },
	stairs: { quads: [ [ 0.10, 0.13, 1 ] ], glutes: [ [ 0.14, 0.15, 1 ] ], hams: [ [ 0.20, 0.14, 1 ] ], calves: [ [ 0.38, 0.12, 1 ] ] },
	bike: { quads: [ [ 0.12, 0.14, 1 ] ], glutes: [ [ 0.20, 0.13, 1 ] ], hams: [ [ 0.38, 0.14, 1 ] ], calves: [ [ 0.30, 0.13, 1 ] ] },
};
// the drive of a rowing stroke runs from 0 to 1, the slide back from 1 to 2
const ROW = { quads: [ [ 0.22, 0.32, 1 ], [ 1.95, 0.15, 0.4 ] ], glutes: [ [ 0.40, 0.32, 1 ] ], calves: [ [ 0.25, 0.3, 1 ] ], hams: [ [ 0.5, 0.35, 1 ], [ 1.75, 0.2, 0.35 ] ], erectors: [ [ 0.45, 0.42, 1 ] ], lats: [ [ 0.55, 0.38, 1 ] ], rhomboids: [ [ 0.82, 0.25, 1 ] ], biceps: [ [ 0.80, 0.24, 1 ] ] };
const wave = ( bumps, x, turn ) => { let v = 0; for ( const [ c, w, a ] of bumps ) { let d = Math.abs( x - c ); d = Math.min( d, turn - d ); v = Math.max( v, a * Math.exp( - ( ( d / w ) ** 2 ) ) ); } return v; }, wrap = ( x ) => ( ( x % 1 ) + 1 ) % 1;
const along = ( [ a, b, c ], p ) => { const x = Math.min( 1, Math.max( 0, p ) ); return x < 0.5 ? a + ( b - a ) * x * 2 : b + ( c - b ) * ( x - 0.5 ) * 2; };

/** The eight busiest muscles of an exercise: what the body has room to show at once. */
export const namesOf = ( X ) => Object.entries( { ...X.muscles, ...Object.fromEntries( Object.keys( X.stretch ?? {} ).map( ( k ) => [ k, 2 ] ) ) } ).sort( ( a, b ) => b[ 1 ] - a[ 1 ] ).slice( 0, 8 ).map( ( x ) => x[ 0 ] );

/** key, e: the standing exercise. Gives ( p, phase ) => { muscle: [ left, right ] }, 0 to 1. */
export function workOf( key, e ) {

	const X = MOVES[ key ], use = X.muscles, names = namesOf( X ), size = ( k ) => 0.4 + 0.6 * use[ k ]; let finish = 0.4, top = 0, arms;
	if ( key === 'rowing' || key === 'bike' ) { // read the timing off the machine itself

		const z = [ [], [] ]; for ( let k = 0; k < 24; k ++ ) { e.solve( { p: k / 24 } ); for ( const i of [ 0, 1 ] ) z[ i ].push( e.h.pose.at( `wrist.${ 'LR'[ i ] }` ).z ); }
		if ( key === 'rowing' ) finish = Math.max( 0.15, z[ 0 ].indexOf( Math.min( ...z[ 0 ] ) ) / 24 ); else { top = wrap( e.S.bt + 0.5 + ( e.S.flip ? 0.5 : 0 ) ); arms = z.map( ( a ) => { const v = a.map( ( _, k ) => a[ ( k + 1 ) % 24 ] - a[ ( k + 23 ) % 24 ] ), m = Math.max( ...v.map( Math.abs ) ) || 1; return v.map( ( x ) => x / m ); } ); }

	}
	const pull = X.stretch && pullOf( X, e ), ever = X.stretch ? names.filter( ( k ) => ! X.stretch[ k ] ) : names;
	return ( p, phase = 'press' ) => {

		const out = pull ? pull.level( phase === 'rest' ? 0 : p ) : {}; for ( const k of ever ) {

			let v; if ( phase === 'rest' ) v = [ 0.03, 0.03 ]; else if ( key === 'rowing' ) { const x = p < finish ? p / finish : 1 + ( p - finish ) / ( 1 - finish ), a = wave( ROW[ k ] ?? [], x, 2 ); v = [ a, a ]; } else if ( e.cycle ) v = [ 0, 1 ].map( ( i ) => { if ( arms && /^(pecs|triceps|lats|biceps)$/.test( k ) ) { const s = arms[ i ][ Math.floor( wrap( p ) * 24 ) % 24 ]; return Math.max( 0, /pecs|triceps/.test( k ) ? s : - s ); } return wave( CYCLE[ key ]?.[ k ] ?? [], wrap( p - top + ( i && ! BOTH.has( key ) ? 0.5 : 0 ) ), 1 ); } );
			else { const a = along( SHAPE[ key ]?.[ k ] ?? HOLD, p ) * ( phase === 'lower' ? LOWER : phase === 'pause' ? 0.7 : 1 ), s = SIDE[ key ]?.[ k ] ?? SIDE[ key ]?.all ?? FLAT; v = [ a * s[ 0 ], a * s[ 1 ] ]; }
			out[ k ] = [ v[ 0 ] * size( k ), v[ 1 ] * size( k ) ];

		} return out;

	};

}
