// The coach. It does not write facts: it finds the checked claims that answer a question, puts danger first, and says so when it has nothing.
import { CLAIMS, TOPICS } from './evidence.js';
import { MUSCLES } from './anatomy.js';
import SOURCES from './sources.json' with { type: 'json' };

export { TOPICS, MUSCLES, SOURCES };
export const claims = CLAIMS.map( ( [ id, topic, src, say, quote, tags ] ) => ( { id, topic, src, say, quote, full: src.endsWith( 'f' ), moves: tags.split( ' ' ).filter( ( t ) => t[ 0 ] !== '#' ), tags: tags.split( ' ' ).filter( ( t ) => t[ 0 ] === '#' ).map( ( t ) => t.slice( 1 ) ) } ) );
export const byId = Object.fromEntries( claims.map( ( c ) => [ c.id, c ] ) );
/** Who said it, in one line. */
export const source = ( src ) => { const s = SOURCES[ /^\d+f$/.test( src ) ? src.slice( 0, - 1 ) : src ]; return { ...s, line: [ s.a, s.y, s.j ].filter( Boolean ).join( ', ' ) }; };

const ORDER = [ 'technique', 'grip', 'safety', 'mechanics', 'anatomy', 'physio', 'cardiac', 'strength', 'motor', 'athletic', 'ot', 'ergo' ];
/** Everything checked that concerns one exercise, most useful first. */
export const forMove = ( key ) => claims.filter( ( c ) => c.moves.includes( key ) ).sort( ( a, b ) => ORDER.indexOf( a.topic ) - ORDER.indexOf( b.topic ) || a.moves.length - b.moves.length );

// ---- people: what to know before they train. clear: have a clinician agree first. care: exercises that need the named claim read first.
export const CONDITIONS = {
	heart: { label: 'Heart disease', clear: true, claims: [ 'ahasafe', 'aharx', 'cochranecr', 'crcore' ], good: 'walk bike legpress chestpress machinerow sitstand', care: { deadlift: 'valsalva', sumo: 'valsalva', squat: 'valsalva', bench: 'valsalva', ohp: 'valsalva', plank: 'valsalva', pallof: 'valsalva', frontsquat: 'valsalva', trapbar: 'valsalva', highplank: 'valsalva', farmer: 'valsalva', wallsit: 'valsalva', pushpress: 'valsalva', hangclean: 'valsalva', hundred: 'valsalva' } },
	hf: { label: 'Heart failure', clear: true, claims: [ 'hfpef', 'hfstr', 'cochranecr' ], good: 'walk bike sitstand legpress', care: { deadlift: 'valsalva', sumo: 'valsalva', squat: 'valsalva', plank: 'valsalva', run: 'hfpef', frontsquat: 'valsalva', trapbar: 'valsalva', highplank: 'valsalva', farmer: 'valsalva', wallsit: 'valsalva', pushpress: 'valsalva', hangclean: 'valsalva', hundred: 'valsalva' } },
	surgery: { label: 'Open-heart surgery', clear: true, claims: [ 'sternal', 'aharx', 'crcore' ], good: 'walk sitstand', care: { press: 'sternal', chestpress: 'sternal', bench: 'sternal', pulldown: 'sternal', pullup: 'sternal', pushup: 'sternal', chinup: 'sternal', invertedrow: 'sternal', benchdip: 'sternal', closepushup: 'sternal', declinepushup: 'sternal', highplank: 'sternal', mountainclimber: 'sternal', kbpress: 'sternal', landminepress: 'sternal', kbswing: 'sternal', farmer: 'sternal', pushpress: 'sternal', hangclean: 'sternal', slam: 'sternal', downdog: 'sternal', pressup: 'sternal', childpose: 'sternal' } },
	bp: { label: 'High blood pressure', clear: true, claims: [ 'ahabp', 'valsalva', 'cooldown' ], good: 'walk bike legpress chestpress machinerow', care: { deadlift: 'valsalva', sumo: 'valsalva', squat: 'valsalva', legpress: 'valsalva', plank: 'valsalva', pallof: 'valsalva', frontsquat: 'valsalva', trapbar: 'valsalva', highplank: 'valsalva', farmer: 'valsalva', wallsit: 'valsalva', pushpress: 'valsalva', hangclean: 'valsalva', hundred: 'valsalva' } },
	beta: { label: 'Beta blockers', clear: true, claims: [ 'beta', 'beta2' ], good: 'walk bike', care: { run: 'beta', walk: 'beta', bike: 'beta', rowing: 'beta', stairs: 'beta' } },
	diabetes: { label: 'Diabetes', clear: true, claims: [ 'diabhigh', 'diablow', 'beta' ], good: 'walk bike legpress machinerow chestpress', care: {} },
	copd: { label: 'COPD', clear: true, claims: [ 'pulm' ], good: 'walk bike sitstand', care: {} },
	cancer: { label: 'Cancer treatment', clear: true, claims: [ 'cancer', 'cancerbone' ], good: 'walk bike sitstand machinerow', care: { deadlift: 'cancerbone', squat: 'cancerbone', run: 'cancerbone', trapbar: 'cancerbone', frontsquat: 'cancerbone' } },
	pregnant: { label: 'Pregnancy', clear: true, claims: [ 'preg', 'pregnew' ], good: 'walk bike machinerow sitstand', care: { run: 'pregnew', squatjump: 'pregnew', boxjump: 'pregnew', skater: 'pregnew' } },
	back: { label: 'Low back pain', claims: [ 'lbpcpg', 'lbpold', 'traction', 'cauda', 'pilateslbp' ], good: 'birddog sideplank bridge plank walk machinerow pressup', care: { row: 'rowload', deadlift: 'flexlbp', sumo: 'flexlbp', machinecrunch: 'absback', rowing: 'rowback', lyingcurl: 'curlback', trapbar: 'flexlbp', kbswing: 'swingback', bicycle: 'absback', hangclean: 'flexlbp' } },
	shoulder: { label: 'Shoulder pain', claims: [ 'rccpg', 'fullcan', 'siderot', 'subac' ], good: 'scaption sideer cableer machinerow cablerow', care: { bench: 'benchnarrow', pullup: 'pullupwide', lateral: 'subac', benchdip: 'dipshoulder', chinup: 'pullupwide' } },
	knee: { label: 'Knee osteoarthritis', claims: [ 'koa', 'sqpfp', 'chair' ], good: 'bike legpress sitstand legext walk slr clam', care: { stairs: 'stairup', splitsquat: 'lungestep', squat: 'sqpfp', run: 'steprate', rfess: 'lungestep', frontsquat: 'sqpfp', onelegsquat: 'sqpfp', chairpose: 'sqpfp' } },
	acl: { label: 'ACL surgery', clear: true, claims: [ 'acl4', 'acl3', 'aclexp' ], good: 'legpress slr bike', care: { legext: 'acl4', legpress: 'acl3', run: 'aclexp', squat: 'aclexp', onelegsquat: 'aclexp', rfess: 'aclexp', frontsquat: 'aclexp', nordic: 'aclexp', squatjump: 'landacl', boxjump: 'landacl', skater: 'landacl' } },
	tkr: { label: 'Knee replacement', clear: true, claims: [ 'tka', 'tkacpm' ], good: 'sitstand slr bike legpress', care: { run: 'tka', squatjump: 'tka', boxjump: 'tka', skater: 'tka' } },
	achilles: { label: 'Achilles pain', claims: [ 'achpain', 'achhsr' ], good: 'heelraise bike legpress', care: { run: 'achpain', squatjump: 'achpain', boxjump: 'achpain', skater: 'achpain' } },
	bone: { label: 'Osteoporosis', clear: true, claims: [ 'boneflex', 'bonevert' ], good: 'legpress sitstand stepup machinerow walk', care: { machinecrunch: 'boneflex', deadlift: 'boneflex', rdl: 'boneflex', rowing: 'boneflex', run: 'bonevert', trapbar: 'boneflex', kbswing: 'boneflex', onelegrdl: 'boneflex', bicycle: 'boneflex', chop: 'boneflex', slam: 'boneflex', hundred: 'boneflex', onelegstretch: 'boneflex', childpose: 'boneflex', squatjump: 'bonevert', boxjump: 'bonevert', skater: 'bonevert' } },
	falls: { label: 'Unsteady, 65 or over', claims: [ 'falls', 'otagofalls', 'home', 'older', 'chairtest' ], good: 'sitstand singleleg stepup heelraise walk legpress tandem toeraise sidelegraise legcurlstand', care: { run: 'screen', onelegsquat: 'falls', onelegrdl: 'falls', squatjump: 'falls', boxjump: 'falls', skater: 'falls', starreach: 'falls', tree: 'falls' } },
	pd: { label: 'Parkinson’s', clear: true, claims: [ 'parkinson', 'falls' ], good: 'legpress sitstand machinerow walk bike', care: { run: 'falls', onelegsquat: 'falls', onelegrdl: 'falls', squatjump: 'falls', boxjump: 'falls', skater: 'falls', starreach: 'falls', tree: 'falls' } },
	stroke: { label: 'Stroke', clear: true, claims: [ 'stroke', 'cimt', 'falls' ], good: 'sitstand walk legpress', care: { run: 'falls', onelegsquat: 'falls', onelegrdl: 'falls', squatjump: 'falls', boxjump: 'falls', skater: 'falls', starreach: 'falls', tree: 'falls' } },
};
/** What a person's history says about one exercise. */
export function advise( key, has = [] ) { const out = []; for ( const k of has ) { const c = CONDITIONS[ k ], id = c?.care[ key ]; if ( id ) out.push( { level: 'care', who: c.label, claim: byId[ id ] } ); else if ( c?.good.split( ' ' ).includes( key ) ) out.push( { level: 'good', who: c.label } ); } return out; }

// ---- programmes: the dose is the guideline's, the exercises are from this library
const BASE = { A: [ 'squat', 'bench', 'row', 'rdl', 'press', 'pallof' ], B: [ 'legpress', 'pulldown', 'incline', 'seatedcurl', 'lateral', 'heelraise' ], C: [ 'deadlift', 'chestpress', 'machinerow', 'splitsquat', 'curl', 'plank' ] };
export const GOALS = {
	strength: { label: 'Strength', dose: '2 to 3 sets, 80% of your best single or more, heavy lifts first', days: [ 2, 3 ], claims: [ 'acsm', 'rir', 'failure', 'fullrom' ], days_: BASE },
	muscle: { label: 'Muscle', dose: '3 to 4 sets each, light or heavy, about 10 sets per muscle a week', days: [ 2, 3 ], claims: [ 'hyper', 'lightheavy', 'tempo', 'rir' ], days_: BASE },
	health: { label: 'General health', dose: 'All major muscles twice a week, plus 150 minutes of moderate cardio', days: [ 2, 2 ], claims: [ 'who', 'aerobic', 'screen' ], days_: { A: [ 'legpress', 'chestpress', 'machinerow', 'seatedcurl', 'press', 'plank', 'walk' ], B: [ 'goblet', 'pulldown', 'pushup', 'rdl', 'lateral', 'sideplank', 'bike' ] } },
	bodyweight: { label: 'Body weight only', dose: '2 to 4 sets each, stopping 1 to 3 clean reps before you would fail', days: [ 2, 3 ], claims: [ 'lightheavy', 'rir', 'declineload', 'fullrom' ], days_: { A: [ 'airsquat', 'pushup', 'invertedrow', 'onelegbridge', 'reverselunge', 'plank', 'clam' ], B: [ 'reverselunge', 'closepushup', 'chinup', 'bridge', 'sidelunge', 'sideplank', 'bicycle' ] } },
	cardiac: { label: 'Heart, once cleared', clear: true, dose: '1 set of 8 to 12, 40 to 60% of your best single, twice a week, breathing out on the effort', days: [ 2, 2 ], claims: [ 'aharx', 'ahabp', 'cooldown', 'beta' ], days_: { A: [ 'walk', 'legpress', 'chestpress', 'machinerow', 'seatedcurl', 'legext', 'curl', 'pushdown', 'heelraise' ], B: [ 'bike', 'sitstand', 'chestpress', 'cablerow', 'lateral', 'seatedcurl', 'legext', 'curl', 'heelraise' ] } },
	steady: { label: 'Balance and falls', dose: 'Balance and everyday movements, plus strength work, on 3 or more days', days: [ 3, 3 ], claims: [ 'falls', 'otagofalls', 'older', 'chair', 'chairtest' ], days_: { A: [ 'sitstand', 'tandem', 'heelraise', 'legcurlstand', 'legpress', 'walk' ], B: [ 'stepup', 'singleleg', 'toeraise', 'machinerow', 'bridge', 'walk' ], C: [ 'sitstand', 'tandem', 'sidelegraise', 'heelraise', 'chestpress', 'walk' ] } },
	mobility: { label: 'Mobility', dose: '60 seconds in total for each stretch, on 2 or more days a week', days: [ 2, 3 ], claims: [ 'acsmflex', 'stretchdose', 'calfhold' ], days_: { A: [ 'calfstretch', 'hipflexorstretch', 'hamstretch', 'childpose' ], B: [ 'kneechest', 'pressup', 'downdog', 'hipflexorstretch' ], C: [ 'calfstretch', 'hamstretch', 'warrior2', 'childpose' ] } },
};
/** A week. Exercises a condition warns about are swapped for one it recommends. */
export function plan( goal, days, has = [] ) {

	const G = GOALS[ goal ], n = Math.min( G.days[ 1 ], Math.max( G.days[ 0 ], days ) ), good = [ ...new Set( has.flatMap( ( k ) => CONDITIONS[ k ].good.split( ' ' ) ) ) ], swapped = [];
	const week = Object.entries( G.days_ ).slice( 0, n ).map( ( [ d, list ] ) => { const day = []; for ( const k of list ) { const care = advise( k, has ).find( ( a ) => a.level === 'care' ); let use = k; if ( care ) { use = good.find( ( g ) => ! day.includes( g ) && ! list.includes( g ) && ! advise( g, has ).some( ( a ) => a.level === 'care' ) ); swapped.push( { from: k, to: use, why: care.claim, who: care.who } ); } if ( use && ! day.includes( use ) ) day.push( use ); } return { d, day }; } );
	return { ...G, week, swapped, clear: G.clear || has.some( ( k ) => CONDITIONS[ k ].clear ), claims: G.claims.map( ( i ) => byId[ i ] ) };

}

// ---- questions
const STOP = new Set( 'a an the i im ive my me you your we it its is are am was be do does did can could should would will how what where when why which who for of on in at to with from and or but if then than that this these those have has had get got go going there any some much many more less good best right way use using make about into out up down one im feel after before during while not no yes please tell show want need know exercise exercises workout training train safe ok okay long still them they'.split( ' ' ) );
const stem = ( w ) => w.replace( /(ies)$/, 'y' ).replace( /([^s])s$/, '$1' ).replace( /(.{3,})(ing|ed)$/, '$1' ).replace( /(.)\1$/, '$1' ).replace( /e$/, '' );
const SAME = { shin: 'tibialis', lats: 'lat', pecs: 'chest', bicep: 'biceps', tricep: 'triceps', glute: 'glutes', butt: 'glutes', quad: 'quads', hammy: 'hamstrings', grown: 'growth', bigger: 'size', mass: 'size', bulk: 'size', ringing: 'ear', gap: 'spacing', apart: 'spacing', space: 'spacing', gripping: 'grip', hold: 'grip', hands: 'hand', finger: 'fingers', tummy: 'abs', stomach: 'abs', sugar: 'glucose', bp: 'pressure', cardiac: 'heart', stent: 'heart', arthritis: 'osteoarthritis', kneecap: 'patellofemoral', cuff: 'rotator', sore: 'pain', hurts: 'pain', hurt: 'pain', ache: 'pain', aches: 'pain', aching: 'pain', elderly: 'older', senior: 'older', kid: 'children', child: 'children', box: 'lifting', boxes: 'lifting', computer: 'desk', wfh: 'desk', twisted: 'sprain', rolled: 'sprain', pulled: 'strain', deep: 'depth', low: 'depth', wide: 'width', narrow: 'width', breath: 'breathing', beginner: 'beginner', wraps: 'wrap', reps: 'reps', stretch: 'stretching', round: 'rounding', rounded: 'rounding', running: 'run', jogging: 'run', jog: 'run', cycling: 'bike', walking: 'walk', treadmill: 'walk' };
const words = ( t ) => t.toLowerCase().replace( /[’']/g, '' ).replace( /box jump/g, 'plyobox jump' ).replace( /how (high|tall)/g, 'height' ).replace( /hold\w* (a |the |my |each |this |your )?stretch/g, 'seconds stretch' ).replace( /blood pressure/g, 'pressure' ).replace( /heart rate/g, 'heartrate' ).replace( /heart failure/g, 'heartfailure' ).replace( /pull ?up/g, 'pull-up' ).replace( /push ?up/g, 'push-up' ).split( /[^a-z0-9-]+/ ).filter( ( w ) => w && ! STOP.has( w ) ).map( ( w ) => SAME[ w ] ?? w );
const freq = {}; for ( const c of claims ) for ( const t of new Set( c.tags.map( stem ) ) ) freq[ t ] = ( freq[ t ] ?? 0 ) + 1;

/** Things no app should discuss before the emergency number. */
const URGENT = [
	{ re: /chest (pain|pressure|tight|discomfort)|(pain|pressure|tight\w*) (in|on|across) (my |the )?chest|crushing|heart attack (now|right now)|(jaw|left arm) (pain|ache|numb)/, id: 'chestpain', not: /muscle sore|bench.*(sore|doms)/ },
	{ re: /faint|passed out|pass out|black(ed|ing)? out|collaps/, id: 'faint' },
	{ re: /(numb|tingl|no feeling|lost feeling).*(between|groin|genital|saddle|both legs)|(bladder|bowel|incontinen|cant pee|wet myself)|both legs.*(weak|numb)/, id: 'cauda' },
	{ re: /heat ?stroke|(confus|disorient|vomit|seizure).*(heat|hot|sun)|(heat|hot|sun).*(confus|disorient|vomit|seizure)/, id: 'heat' },
	{ re: /concuss|(hit|banged|knock\w*|bump\w*|drop\w*).*\b(my |the |on )?head\b/, id: 'concussion' },
];
const DRUGS = /steroid|sarms?\b|testosterone|\btren\b|clenbuterol|ephedr|\bhgh\b|\bpeptides?\b|creatine|protein powder|pre-?workout|ibuprofen|painkiller|dosage/;
const NUMBER = 'Call your local emergency number (112 or 999 in Europe and the UK, 911 in the US).';

/** names: { key: label } of the exercises. now: the exercise on screen. */
export function ask( text, { names = {}, now, has = [] } = {} ) {

	const q = text.toLowerCase().replace( /[’']/g, '' ), hot = URGENT.filter( ( u ) => u.re.test( q ) && ! u.not?.test( q ) );
	if ( hot.length ) return { kind: 'urgent', lead: hot[ 0 ].id === 'concussion' ? 'Stop training and get this looked at.' : `Stop now. ${ NUMBER }`, claims: hot.map( ( u ) => byId[ u.id ] ), moves: [] };
	if ( DRUGS.test( q ) ) return { kind: 'unknown', lead: 'I do not advise on drugs or supplements. Ask a doctor or pharmacist.', claims: [], moves: [] };
	const W = [ ...new Set( words( q ) ) ], S = W.map( stem ), flat = q.replace( /[-\s]+/g, ' ' );
	// which exercise do they mean?
	const hits = Object.entries( names ).map( ( [ k, l ] ) => { const n = l.toLowerCase().replace( /[^a-z0-9 -]/g, '' ).replace( /[-\s]+/g, ' ' ); return [ k, flat.includes( n ) || flat.replace( / /g, '' ).includes( n.replace( / /g, '' ) ) ? n.length + 10 : 0 ]; } ).filter( ( h ) => h[ 1 ] ).sort( ( a, b ) => b[ 1 ] - a[ 1 ] ); let about = hits[ 0 ]?.[ 0 ];
	const SHORT = { squat: 'squat', bench: 'bench', pulldown: 'pulldown', deadlift: 'deadlift', 'pull-up': 'pullup', 'push-up': 'pushup', plank: 'plank', row: 'row', lunge: 'splitsquat', rower: 'rowing', run: 'run', bike: 'bike', walk: 'walk', stairs: 'stairs', curl: 'curl' }; if ( ! about ) for ( const w of W ) if ( SHORT[ w ] ) { about = SHORT[ w ]; break; }
	const named = about ? new Set( [ ...( names[ about ] ?? '' ).toLowerCase().split( /[^a-z0-9]+/ ), about, ...Object.keys( SHORT ).filter( ( w ) => SHORT[ w ] === about ) ].map( stem ) ) : new Set(), rest = S.filter( ( w ) => ! named.has( w ) );
	// a person describing themselves
	const mine = Object.entries( { heart: /heart (attack|disease|problem|condition|patient)|cardiac|stent|angina/, hf: /heart failure|hfpef|hfref/, surgery: /bypass|open heart|sternotomy|valve (surgery|replacement)/, bp: /blood pressure|hypertens/, beta: /beta ?block/, diabetes: /diabet|insulin/, copd: /copd|emphysema/, cancer: /cancer|chemo/, pregnant: /pregnan/, back: /back (pain|hurt|ache|sore)|(sore|bad|painful) (lower |low )?back|sciatica/, shoulder: /shoulder (pain|hurt|ache|imping)|rotator|imping|(sore|bad|painful) shoulder/, knee: /knee.*arthrit|arthrit.*knee|osteoarthr/, acl: /\bacl\b/, tkr: /knee replacement|tkr|tka|arthroplasty/, achilles: /achill/, bone: /osteopor|weak bones|brittle/, falls: /\bfall(s|ing|en)?\b|unsteady/, pd: /parkinson/, stroke: /\bstroke\b/ } ).filter( ( [ , re ] ) => re.test( q ) ).map( ( [ k ] ) => k );
	const score = claims.map( ( c ) => {

		const T = c.tags.map( stem ); let s = 0, tagged = 0; ( rest.length ? rest : S ).forEach( ( w ) => { if ( T.includes( w ) ) { s += 3 / Math.sqrt( freq[ w ] ); tagged ++; } else if ( w.length > 3 && stem( c.say.toLowerCase() ).split( /[^a-z0-9-]+/ ).some( ( x ) => stem( x ) === w ) ) s += 0.4; } );
		for ( const m of mine ) if ( about && CONDITIONS[ m ].care[ about ] === c.id ) { s += 6; tagged ++; }
		for ( const m of mine ) if ( CONDITIONS[ m ].claims.includes( c.id ) ) { s += 3 - CONDITIONS[ m ].claims.indexOf( c.id ) * 0.35; tagged ++; }
		if ( about ) { if ( c.moves.includes( about ) ) { s += tagged ? 1.6 : 0.5; if ( W.length <= 1 ) s += 1; } else if ( c.moves.length && ! tagged ) s = 0; else if ( c.moves.length && tagged ) s *= 0.8; } else if ( now && tagged && c.moves.includes( now ) ) s += 0.25;
		return { c, s, tagged };

	} ).filter( ( x ) => x.s >= 1 && ( x.tagged || about ) ).sort( ( a, b ) => b.s - a.s );
	const muscle = Object.entries( MUSCLES ).find( ( [ k, m ] ) => W.some( ( w ) => w.length > 3 && ( stem( k.toLowerCase() ) === stem( w ) || m[ 0 ].toLowerCase().split( ' ' ).some( ( x ) => x.length > 5 && stem( x ) === stem( w ) ) ) ) );
	if ( ( ! score.length || about && rest.length && ! mine.length && ! score.some( ( x ) => x.tagged ) ) && ! muscle ) return { kind: 'unknown', lead: 'I have no checked source for that, so I will not guess. Ask a physiotherapist or your doctor, or try a question about an exercise, a muscle or a condition.', claims: [], moves: [] };
	const best = score[ 0 ]?.s ?? 0, list = score.filter( ( x ) => x.s > best * 0.42 ).slice( 0, 4 ).map( ( x ) => x.c ), all = [ ...new Set( [ ...has, ...mine ] ) ];
	const moves = [ ...new Set( [ about, ...mine.flatMap( ( k ) => CONDITIONS[ k ].good.split( ' ' ) ) ].filter( Boolean ) ) ].filter( ( k ) => ! advise( k, mine ).some( ( a ) => a.level === 'care' ) || k === about ).slice( 0, 4 );
	const clear = mine.some( ( k ) => CONDITIONS[ k ].clear ); return { kind: 'answer', lead: clear ? 'Check with the clinician who knows your case before you start. This is what the sources say:' : /pain/.test( W.join( ' ' ) ) && ! /pain-free/.test( q ) ? 'I cannot diagnose pain. If it is severe, follows an injury or lasts, see a clinician. This is what the sources say:' : '', claims: list, muscle: muscle && ( list.length < 2 || muscle[ 0 ] ) ? muscle[ 0 ] : undefined, moves, about, conditions: all, care: about ? advise( about, all ).filter( ( a ) => a.level === 'care' ) : [] };

}
