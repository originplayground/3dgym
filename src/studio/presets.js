// Ready-made starting points for every card. A preset only moves the same sliders and colours a person can move by hand, so everything stays adjustable.
// Names follow what people ask for: sport builds, the seven face shapes stylists use, and the hair and kit colours reported for 2026 (docs/ATLAS.md lists the sources).
import { STYLES } from '../humans/hairstyles.js';
import { FIELDS, LOOK, optionsOf } from '../humans/wardrobe.js';

/** Body sliders. What a build does not name goes back to 0; height stays unless the build is about height. */
export const BUILDS = {
	athletic: { label: 'Athletic', set: {} },
	runner: { label: 'Runner', set: { weight: - 0.85, muscle: - 0.6, shoulders: - 0.3, chest: - 0.3, delts: - 0.3, arms: - 0.4, thighs: - 0.25, calves: 0.2 }, say: /\b(runner|marathon\w*)\b/ },
	sprinter: { label: 'Sprinter', set: { weight: - 0.5, muscle: 0.5, glutes: 0.5, thighs: 0.7, calves: 0.4, delts: 0.35, abs: 0.6, waist: - 0.2 }, say: /\bsprinter\b/ },
	swimmer: { label: 'Swimmer', set: { weight: - 0.35, muscle: 0.25, shoulders: 0.75, vshape: 0.8, lats: 0.75, waist: - 0.35, armLength: 0.3, legLength: - 0.15 }, say: /\bswimmer\b/ },
	gymnast: { label: 'Gymnast', set: { height: - 0.6, weight: - 0.4, muscle: 0.6, delts: 0.7, arms: 0.6, lats: 0.45, abs: 0.8, waist: - 0.3 }, say: /\bgymnast\b/ },
	physique: { label: 'Physique', set: { weight: - 0.2, muscle: 1, shoulders: 0.55, vshape: 0.6, chest: 0.7, lats: 0.7, delts: 0.85, arms: 0.85, forearms: 0.5, waist: - 0.35, abs: 0.9, thighs: 0.6, calves: 0.5 }, say: /\b(body ?builder|physique)\b/ },
	powerlifter: { label: 'Powerlifter', set: { weight: 0.95, muscle: 0.9, shoulders: 0.45, chest: 0.6, waist: 0.6, hips: 0.2, glutes: 0.5, thighs: 0.7, arms: 0.7, forearms: 0.5, neck: 0.6 }, say: /\b(power ?lifter|strongm[ae]n|strongwoman)\b/ },
	tall: { label: 'Tall and long', set: { height: 0.85, weight: - 0.2, armLength: 0.4, legLength: 0.45 }, say: /\b(basketball|tall and long)\b/ },
	crossfit: { label: 'All-rounder', set: { weight: - 0.1, muscle: 0.55, shoulders: 0.35, delts: 0.5, arms: 0.35, lats: 0.35, glutes: 0.45, thighs: 0.5, abs: 0.5, torsoDepth: 0.25 }, say: /\b(crossfit\w*|all[- ]?rounder)\b/ },
	climber: { label: 'Climber', set: { weight: - 0.65, muscle: 0.05, lats: 0.55, forearms: 0.75, vshape: 0.35, armLength: 0.35, thighs: - 0.3, calves: - 0.2 }, say: /\bclimber\b/ },
	thrower: { label: 'Thrower', set: { height: 0.55, weight: 0.8, muscle: 0.7, shoulders: 0.6, torsoDepth: 0.6, chest: 0.4, arms: 0.55, thighs: 0.5, glutes: 0.4, neck: 0.4 }, say: /\b(thrower|shot ?putter|rugby prop)\b/ },
	compact: { label: 'Compact', set: { height: - 0.8, weight: 0.05, muscle: 0.35, legLength: - 0.3, armLength: - 0.2 }, say: /\b(compact|petite)\b/ },
	soft: { label: 'Soft', set: { weight: 0.8, muscle: - 0.7, abs: - 0.8, stomach: 0.35, armSoft: 0.5, legSoft: 0.5, waist: 0.5, hips: 0.25, fullness: 0.3 }, say: /\b(plus[- ]size|curvy|soft build)\b/ },
	stocky: { label: 'Stocky', set: { height: - 0.45, weight: 0.7, muscle: 0.4, torsoDepth: 0.4, neck: 0.4, waist: 0.4, legLength: - 0.35 }, say: /\bstocky\b/ },
	slim: { label: 'Slim', set: { weight: - 0.8, muscle: - 0.8, shoulders: - 0.25, arms: - 0.4, thighs: - 0.3 }, say: /\bslim build\b/ },
	veteran: { label: 'Veteran', set: { weight: 0.3, muscle: 0.15, abs: - 0.3, stomach: 0.15, waist: 0.25 }, say: /\b(veteran|masters athlete)\b/ },
	everyday: { label: 'Everyday', set: { weight: 0.55, muscle: - 0.75, abs: - 0.7, waist: 0.4, delts: - 0.4, chest: - 0.2 }, say: /\b(everyday|beginner)\b/ },
};
/** Outline of the face only; eyes, nose, mouth and age are left as they are. */
const OUTLINE = [ 'faceShape', 'faceWidth', 'fullness', 'forehead', 'cheekbones', 'cheeks', 'jaw', 'chinWidth', 'chinHeight', 'chin' ];
export const FACES = {
	own: { label: 'As scanned', set: {} }, oval: { label: 'Oval', set: { faceShape: 0.6, chinWidth: - 0.1, cheekbones: 0.15 }, say: /\boval\b/ }, round: { label: 'Round', set: { faceShape: 0.5, faceWidth: 0.25, fullness: 0.55, jaw: - 0.35, chinWidth: 0.2, chinHeight: - 0.3 }, say: /\bround face\b/ }, square: { label: 'Square', set: { faceShape: - 0.65, faceWidth: 0.1, jaw: 0.55, chinWidth: 0.45 }, say: /\bsquare face\b/ },
	heart: { label: 'Heart', set: { forehead: 0.25, faceWidth: 0.1, cheekbones: 0.45, jaw: - 0.4, chinWidth: - 0.55, chin: 0.15 }, say: /\bheart\b/ }, diamond: { label: 'Diamond', set: { forehead: - 0.3, cheekbones: 0.75, fullness: - 0.3, jaw: - 0.15, chinWidth: - 0.4 }, say: /\bdiamond\b/ }, long: { label: 'Long', set: { faceWidth: - 0.5, forehead: 0.3, chinHeight: 0.45 }, say: /\blong face\b/ },
};
export const HAIR = [ [ '#17100c', 'Soft black' ], [ '#2a1a12', 'Espresso' ], [ '#4a2f20', 'Chestnut' ], [ '#7a4c28', 'Honey brown' ], [ '#8f4522', 'Copper' ], [ '#5a1a1c', 'Deep red' ], [ '#b98a5e', 'Apricot blonde' ], [ '#c9a56b', 'Honey blonde' ], [ '#d9d2c6', 'Pearl blonde' ], [ '#8d8a86', 'Silver' ] ];
export const KITS = {
	studio: { label: 'Studio', set: null },
	classic: { label: 'Training kit', set: { topCut: 'own', bottomCut: 'own', top: { male: '#24272b', female: '#2b3036' }, bottom: { male: '#16181a', female: '#17191c' }, shoe: { male: '#d8d8d4', female: '#dcdcd8' }, socks: '#e6e4de' }, say: /\b(classic|training) kit\b/ },
	mono: { label: 'Monochrome', set: { topCut: 'boxy', bottomCut: 'jogger', top: '#17181a', bottom: '#121315', shoe: '#17181a', socks: '#17181a' }, say: /\bmonochrome\b/ },
	black: { label: 'Blackout', set: { topCut: { male: 'compression', female: 'mock' }, bottomCut: { male: 'short5', female: 'own' }, top: '#17181a', bottom: '#121315', shoe: '#17181a', socks: '#17181a' }, say: /\b(blackout|all black)\b/ },
	chalk: { label: 'Chalk', set: { topCut: 'crewneck', bottomCut: 'sweatshort', top: '#ecebe6', bottom: '#d9d6cd', shoe: '#ecebe6', socks: '#ecebe6', sockCut: 'tall' }, say: /\b(chalk|all white)\b/ },
	sage: { label: 'Sage sweats', set: { topCut: 'hoodie', bottomCut: 'jogger', top: '#8d9c82', bottom: '#8d9c82', shoe: '#ecebe6', socks: '#ecebe6' }, say: /\bsage (set|kit|outfit)\b|\bsweat ?suit\b/ },
	mocha: { label: 'Mocha', set: { topCut: 'halfzip', bottomCut: { male: 'sweatshort', female: 'flare' }, top: '#7a5a48', bottom: '#4b362b', shoe: '#e4dccb', socks: '#e4dccb' }, say: /\bmocha\b/ },
	track: { label: 'Tracksuit', set: { topCut: 'track', bottomCut: 'track', top: '#1c2740', bottom: '#1c2740', shoeCut: 'trainer', shoe: '#ecebe6', socks: '#ecebe6' }, say: /\btrack ?suit\b/ },
	court: { label: 'Court', set: { topCut: { male: 'tank', female: 'muscle' }, bottomCut: 'court', top: '#ecebe6', bottom: '#5c1522', topPat: 'stripes', topAlt: '#5c1522', shoeCut: 'court', shoe: '#ecebe6', socks: '#ecebe6', sockCut: 'tall' }, say: /\b(basketball|court) (kit|outfit)\b/ },
	runner: { label: 'Race day', set: { topCut: { male: 'tank', female: 'muscle' }, bottomCut: { male: 'short5', female: 'runshort' }, top: '#d8622a', bottom: '#17181a', topPat: 'fade', topAlt: '#dcb431', shoeCut: 'racer', lace: '#d8622a', shoe: '#ecebe6', socks: '#ecebe6', sockCut: 'quarter' }, say: /\brunning (kit|outfit)\b/ },
	camo: { label: 'Camo', set: { topCut: 'cutoff', bottomCut: 'wide', top: '#5a5c3c', topPat: 'camo', topAlt: '#2d2f22', bottom: '#2b2c26', shoe: '#17181a', socks: '#17181a' }, say: /\bcamo (kit|outfit|set)\b/ },
	dye: { label: 'Marble', set: { topCut: 'boxy', bottomCut: 'parachute', top: '#a9bfd1', topPat: 'marble', topAlt: '#ecebe6', bottom: '#2b3036', shoe: '#ecebe6', socks: '#ecebe6' }, say: /\b(tie[- ]?dye|marble)\b/ },
	cloud: { label: 'Cloud blue', set: { topCut: 'longtee', bottomCut: { male: 'court', female: 'ribtights' }, top: '#a9bfd1', bottom: '#5f7d99', shoe: '#ecebe6', socks: '#ecebe6' }, say: /\bcloud\b/ },
	terracotta: { label: 'Terracotta', set: { topCut: 'muscle', bottomCut: 'bike', top: '#b5583a', bottom: '#6d3020', shoe: '#e4dccb', socks: '#e4dccb' }, say: /\bterr?acott?a\b/ },
	lavender: { label: 'Lavender', set: { topCut: 'crewneck', bottomCut: { male: 'jogger', female: 'capri' }, top: '#a99bc4', bottom: '#5d4f7d', shoe: '#ecebe6', socks: '#ecebe6', sockCut: 'scrunch' }, say: /\blavender\b/ },
	red: { label: 'Bold red', set: { topCut: 'ziphood', bottomCut: 'track', top: '#b3242c', bottom: '#17181a', bottomAlt: '#b3242c', shoe: '#b3242c', socks: '#ecebe6' }, say: /\bbold red\b/ },
	rugby: { label: 'Rugby stripe', set: { topCut: 'longtee', bottomCut: 'sweatshort', top: '#2f6b45', topPat: 'hoops', topAlt: '#ecebe6', bottom: '#c7b392', shoe: '#ecebe6', socks: '#ecebe6', sockCut: 'tall' }, say: /\brugby\b/ },
	flannel: { label: 'Check', set: { topCut: 'cutoff', bottomCut: 'jogger', top: '#7a2a24', topPat: 'check', topAlt: '#17181a', bottom: '#2b2f33', shoe: '#17181a', socks: '#7c8084' }, say: /\b(flannel|plaid)\b/ },
	block: { label: 'Colour block', set: { topCut: 'halfzip', bottomCut: { male: 'tights', female: 'ribtights' }, top: '#1d6f70', topPat: 'block', topAlt: '#ecebe6', bottom: '#1c2740', shoe: '#ecebe6', socks: '#ecebe6' }, say: /\bcolou?r block\b/ },
	navy: { label: 'Navy', set: { topCut: 'own', bottomCut: 'own', top: '#1c2740', bottom: '#141c30', shoe: '#ecebe6', socks: '#ecebe6' }, say: /\bnavy (set|kit|outfit)\b/ },
};
/** What an outfit decides; accessories stay as they are. */
const CLOTH = [ 'topCut', 'top', 'topPat', 'topAlt', 'topFit', 'print', 'bottomCut', 'bottom', 'bottomPat', 'bottomAlt', 'bottomFit', 'shoeCut', 'shoe', 'sole', 'lace', 'sockCut', 'socks' ];
/** What an outfit does not name: plain cloth, the thin barefoot shoe and its sock. */
const PLAIN = { topPat: 'plain', bottomPat: 'plain', topAlt: '#ecebe6', bottomAlt: '#ecebe6', shoeCut: 'barefoot', sockCut: 'own' };
const kitOf = ( key, who, look ) => { const s = KITS[ key ].set, d = s ? { ...LOOK[ who ], ...PLAIN } : LOOK[ who ], out = {}; for ( const k of CLOTH ) { const v = s?.[ k ] ?? ( k === 'sole' && s ? s.shoe : d[ k ] ); out[ k ] = v?.[ who ] ?? v; } return out; };
export const TEMPOS = { steady: { label: 'Steady', set: null }, slow: { label: 'Slow lowering', set: { down: 4, pause: 0.6, up: 1.6, hold: 0.4 } }, paused: { label: 'Paused', set: { down: 2.6, pause: 2, up: 1.2, hold: 0.4 } }, power: { label: 'Fast drive', set: { down: 2, pause: 0.2, up: 0.7, hold: 0.3 } } };
/** Whole looks for the first card: one tap, then every card can still be changed. */
const EXTRA = [ 'tipsK', 'grey', 'beard', 'stubble', 'beardLength', 'eyewear', 'headwear', 'ears', 'neck', 'wrist', 'knees', 'metal' ];
export const LOOKS_ALL = {
	male: { signature: { label: 'Signature', build: 'athletic', hair: [ 'crop', '#17100c' ], kit: 'studio' }, track: { label: 'Track', build: 'sprinter', hair: [ 'fade', '#17100c' ], kit: 'red', more: { eyewear: 'sport', neck: 'chain' } }, iron: { label: 'Iron', build: 'powerlifter', hair: [ 'buzz', '#2a1a12' ], kit: 'black', more: { beard: 'full', wrist: 'wraps', knees: 'sleeves' } }, pool: { label: 'Pool deck', build: 'swimmer', hair: [ 'slick', '#4a2f20' ], kit: 'cloud', more: { stubble: 0.5 } }, retro: { label: 'Retro gym', build: 'physique', hair: [ 'mullet', '#4a2f20' ], kit: 'terracotta', more: { beard: 'moustache', headwear: 'headband', wrist: 'bands' } }, calm: { label: 'Calm', build: 'runner', hair: [ 'twists', '#17100c' ], kit: 'sage', more: { eyewear: 'round' } },
		street: { label: 'Street', build: 'athletic', hair: [ 'locs', '#17100c' ], kit: 'dye', more: { neck: 'curb', ears: 'studs', wrist: 'watch' } }, coach: { label: 'Coach', build: 'veteran', hair: [ 'crew', '#2a1a12' ], kit: 'track', more: { headwear: 'cap', beard: 'short', grey: 0.45, wrist: 'watch' } }, warmup: { label: 'Warm-up', build: 'crossfit', hair: [ 'curls', '#2a1a12' ], kit: 'chalk', more: { headwear: 'headphones', beard: 'goatee' } }, woods: { label: 'Cabin', build: 'thrower', hair: [ 'bald', '#4a2f20' ], kit: 'flannel', more: { beard: 'long', headwear: 'beanie' } } },
	female: { signature: { label: 'Signature', build: 'athletic', hair: [ 'ponytail', '#3b2114' ], kit: 'studio' }, track: { label: 'Track', build: 'sprinter', hair: [ 'braid', '#17100c' ], kit: 'red', more: { eyewear: 'sport', ears: 'studs' } }, iron: { label: 'Iron', build: 'powerlifter', hair: [ 'bun', '#2a1a12' ], kit: 'black', more: { wrist: 'wraps', knees: 'sleeves' } }, barre: { label: 'Barre', build: 'runner', hair: [ 'lowpony', '#7a4c28' ], kit: 'lavender', more: { ears: 'huggies' } }, city: { label: 'City', build: 'swimmer', hair: [ 'bob', '#2a1a12' ], kit: 'mocha', more: { eyewear: 'aviator', neck: 'chain', metal: '#d8b25a' } }, sun: { label: 'Sunrise', build: 'physique', hair: [ 'pixie', '#8f4522' ], kit: 'cloud', more: { ears: 'studs', wrist: 'watch' } },
		street: { label: 'Street', build: 'crossfit', hair: [ 'locs', '#17100c' ], kit: 'dye', more: { headwear: 'beanie', neck: 'tags' } }, coach: { label: 'Coach', build: 'veteran', hair: [ 'lob', '#4a2f20' ], kit: 'track', more: { headwear: 'cap', grey: 0.35, wrist: 'watch' } }, warmup: { label: 'Warm-up', build: 'athletic', hair: [ 'curls', '#17100c' ], kit: 'sage', more: { headwear: 'headphones' } }, long: { label: 'Long run', build: 'climber', hair: [ 'long', '#c9a56b' ], kit: 'runner', more: { headwear: 'headband', ears: 'buds', wrist: 'watch' } } },
};
export const SKINS = [ - 0.9, - 0.6, - 0.3, 0, 0.35, 0.7, 1 ];

const own = ( set, keys ) => ( { ...Object.fromEntries( keys.map( ( k ) => [ k, 0 ] ) ), ...set } );
/** The change a preset stands for, in the same form the agent's answers take. sliders: the editor's list; look: this athlete's own look. */
export function changeOf( kind, key, { who, sliders, look, tempo } ) {

	const bodyKeys = sliders.filter( ( s ) => s.group === 'body' && s.key !== 'height' ).map( ( s ) => s.key );
	if ( kind === 'build' ) return { shape: own( BUILDS[ key ].set, bodyKeys ) }; if ( kind === 'face' ) return { shape: own( FACES[ key ].set, OUTLINE ) }; if ( kind === 'style' ) return { look: { style: key, length: 1 } };
	if ( kind === 'shoe' ) return { look: { shoeCut: key } }; if ( kind === 'kit' ) return { look: kitOf( key, who ) }; if ( kind === 'tempo' ) return { tempo: { ...( TEMPOS[ key ].set ?? tempo ) } };
	if ( kind === 'look' ) { const L = LOOKS_ALL[ who ][ key ], c = { who, sliders, look, tempo }; return { shape: changeOf( 'build', L.build, c ).shape, look: { ...changeOf( 'kit', L.kit, c ).look, style: L.hair[ 0 ], length: 1, hair: L.hair[ 1 ], ...Object.fromEntries( EXTRA.map( ( k ) => [ k, LOOK[ who ][ k ] ] ) ), ...L.more } }; }

}
/** Is this preset what the recipe holds now? */
export function isOn( kind, key, r, ctx ) { const c = changeOf( kind, key, { ...ctx, who: r.who } ); return Object.entries( c.shape ?? {} ).every( ( [ k, v ] ) => Math.abs( ( r.shape[ k ] ?? 0 ) - v ) < 0.004 ) && Object.entries( c.look ?? {} ).every( ( [ k, v ] ) => k === 'length' && kind !== 'look' || r.look[ k ] === v ) && Object.entries( c.tempo ?? {} ).every( ( [ k, v ] ) => Math.abs( r.tempo[ k ] - v ) < 0.01 ); }

// what people call the cuts; the plain words only count when the sentence is about hair
const CUTS = { locs: [ /\b(locs|dreadlocks?)\b/ ], mohawk: [ /\bmohawk\b/ ], crew: [ /\bcrew ?cut\b/ ], bald: [ /\b(bald|shaved head)\b/ ], curls: [ /\b(big|loose) curls\b/, /\bcurl\w*\b/ ], long: [ /\b(long (straight )?hair|shoulder[- ]length)\b/ ], lowpony: [ /\blow (pony ?tail|pony)\b/ ], ponytail: [ /\b(high )?(pony ?tail|pony)\b/ ], braid: [ /\b(braid\w*|plait\w*)\b/ ], bun: [ /\b(top ?knot|bun)\b/ ], lob: [ /\b(lob|long bob)\b/ ], bob: [ /\bbob\b/ ], pixie: [ /\bpixie\b/ ], afro: [ /\bafro\b/ ], buzz: [ /\bbuzz\w*\b/ ], fade: [ null, /\b(taper|fade)\b/ ], sidepart: [ /\bside[- ]?part\w*\b/ ], slick: [ /\bslick\w*( back)?\b/ ], twists: [ null, /\btwists?\b/ ], mullet: [ /\bmullet\b/ ], crop: [ null, /\b(crop|curls?|coils?)\b/ ] };
export function cutOf( text, who, hairy ) { for ( const [ k, [ a, b ] ] of Object.entries( CUTS ) ) if ( STYLES[ who ][ k ] && ( a?.test( text ) || hairy && b?.test( text ) ) ) return k; return null; }
export const named = ( list, text ) => Object.keys( list ).find( ( k ) => list[ k ].say?.test( text ) );


// ---------------------------------------------------------------- somebody new
const WARDROBE = [ [ '#24272b', '#16181a', '#ecebe6' ], [ '#ecebe6', '#17181a', '#b3242c' ], [ '#8d9c82', '#56624f', '#ecebe6' ], [ '#7a5a48', '#4b362b', '#e4dccb' ], [ '#a9bfd1', '#1c2740', '#ecebe6' ], [ '#b5583a', '#2b2f33', '#e4dccb' ], [ '#a99bc4', '#5d4f7d', '#ecebe6' ], [ '#b3242c', '#17181a', '#ecebe6' ], [ '#1c2740', '#c7b392', '#ecebe6' ], [ '#2f6b45', '#17181a', '#ecebe6' ], [ '#dcb431', '#2b2f33', '#17181a' ], [ '#5c1522', '#d9d6cd', '#d58ba0' ], [ '#7c8084', '#24272b', '#d8622a' ], [ '#1d6f70', '#141c30', '#ecebe6' ], [ '#d58ba0', '#5c1522', '#ecebe6' ], [ '#5a5c3c', '#2b2c26', '#c7b392' ] ];
const EYES = [ '#3a2314', '#5a3520', '#7a5a38', '#94621f', '#5d7350', '#5b7c96', '#6e7880' ];
/** A new adult, card by card: body, head, hair, kit. Every value is one a person could have set by hand, kept to the middle of its range. rnd: 0..1. */
export function someone( who, sliders, cards, rnd = Math.random ) {

	const out = { shape: {}, look: {} }, one = ( a ) => a[ Math.floor( rnd() * a.length ) ], maybe = ( p ) => rnd() < p, bell = ( s, lim = 0.8 ) => Math.max( - lim, Math.min( lim, ( rnd() + rnd() + rnd() - 1.5 ) * 1.2 * s ) ), r2 = ( v ) => Math.round( v * 100 ) / 100, any = ( f, plain = 0 ) => { const k = Object.keys( optionsOf( f, who ) ); return maybe( plain ) ? LOOK[ who ][ f ] : one( k ); }, L = out.look, reset = ( card ) => { for ( const [ f, x ] of Object.entries( FIELDS ) ) if ( x.card === card ) L[ f ] = LOOK[ who ][ f ]; };
	if ( cards.includes( 'body' ) ) { const b = BUILDS[ one( Object.keys( BUILDS ) ) ].set; for ( const s of sliders ) if ( s.group === 'body' ) out.shape[ s.key ] = r2( Math.max( - 0.95, Math.min( 0.95, ( b[ s.key ] ?? 0 ) + bell( s.key === 'height' ? 0.9 : s.key === 'stomach' ? 0.1 : 0.3 ) ) ) ); }
	if ( cards.includes( 'head' ) ) {

		for ( const s of sliders ) if ( s.group === 'face' ) out.shape[ s.key ] = r2( bell( 0.55, 0.7 ) ); out.shape.age = r2( - 0.2 + rnd() * rnd() * 1.1 ); for ( const k of [ 'african', 'asian', 'european' ] ) out.shape[ k ] = 0; out.shape[ one( [ 'african', 'asian', 'european' ] ) ] = r2( rnd() * 0.9 ); reset( 'head' );
		Object.assign( L, { complexion: any( 'complexion' ), skin: r2( bell( 0.45, 0.6 ) ), warmth: r2( bell( 0.35 ) ), iris: one( EYES ), browFull: r2( bell( 0.8 ) ), freckles: maybe( 0.22 ) ? r2( 0.3 + rnd() * 0.6 ) : 0, moles: maybe( 0.35 ) ? r2( 0.2 + rnd() * 0.6 ) : 0, vitiligo: maybe( 0.05 ) ? r2( 0.3 + rnd() * 0.5 ) : 0 } ); if ( who === 'female' && maybe( 0.4 ) ) Object.assign( L, { lipK: r2( rnd() * 0.8 ), lip: one( [ '#a03a44', '#8a4a40', '#b45a5a', '#6e2430', '#c07868' ] ), liner: r2( rnd() * 0.8 ), lidK: r2( rnd() * 0.6 ), blush: r2( rnd() * 0.5 ) } );

	}
	if ( cards.includes( 'hair' ) ) { reset( 'hair' ); const c = maybe( 0.9 ) ? one( HAIR.slice( 0, 8 ) )[ 0 ] : one( [ ...HAIR.slice( 8 ).map( ( h ) => h[ 0 ] ), '#d58ba0', '#2447c8' ] ); Object.assign( L, { style: any( 'style' ), hair: c, length: r2( 0.75 + rnd() * 0.6 ), brow: maybe( 0.8 ) && c < '#8' ? c : '#3a261a', grey: maybe( 0.18 ) ? r2( 0.15 + rnd() * 0.6 ) : 0, tipsK: maybe( 0.12 ) ? 1 : 0, tips: one( [ '#b98a5e', '#c9a56b', '#8f4522' ] ) } ); if ( who === 'male' ) Object.assign( L, { beard: any( 'beard', 0.4 ), stubble: maybe( 0.45 ) ? r2( 0.3 + rnd() * 0.6 ) : 0, beardLength: r2( 0.7 + rnd() * 0.7 ) } ); }
	if ( cards.includes( 'kit' ) ) { reset( 'kit' ); const [ a, b, c ] = one( WARDROBE ), shoe = one( [ '#ecebe6', '#ecebe6', '#17181a', c ] ); Object.assign( L, { topCut: any( 'topCut' ), bottomCut: any( 'bottomCut' ), sockCut: any( 'sockCut' ), top: a, bottom: b, topAlt: c, bottomAlt: c, topPat: any( 'topPat', 0.55 ), print: any( 'print', 0.7 ), bottomPat: 'plain', topFit: r2( 0.85 + rnd() * 0.35 ), bottomFit: r2( 0.85 + rnd() * 0.35 ), shoe, sole: maybe( 0.5 ) ? '#ecebe6' : shoe, socks: one( [ '#ecebe6', '#17181a', c ] ), eyewear: any( 'eyewear', 0.7 ), headwear: any( 'headwear', 0.65 ), ears: any( 'ears', 0.5 ), neck: any( 'neck', 0.65 ), wrist: any( 'wrist', 0.55 ), knees: any( 'knees', 0.8 ), gear: one( [ '#17181a', '#17181a', a, b, c ] ), metal: one( [ '#c9ccd0', '#d8b25a' ] ) } ); }
	return out;

}
