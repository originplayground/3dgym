// Ready-made starting points for every card. A preset only moves the same sliders and colours a person can move by hand, so everything stays adjustable.
// Names follow what people ask for: sport builds, the seven face shapes stylists use, and the hair and kit colours reported for 2026 (docs/ATLAS.md lists the sources).
import { STYLES } from '../humans/hairstyles.js';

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
	studio: { label: 'Studio', set: null }, black: { label: 'Blackout', set: { top: '#17181a', bottom: '#121315', shoe: '#17181a', socks: '#17181a' }, say: /\b(blackout|all black)\b/ }, chalk: { label: 'Chalk', set: { top: '#ecebe6', bottom: '#d9d6cd', shoe: '#ecebe6', socks: '#ecebe6' }, say: /\b(chalk|all white)\b/ },
	mocha: { label: 'Mocha', set: { top: '#7a5a48', bottom: '#4b362b', shoe: '#e4dccb', socks: '#e4dccb' }, say: /\bmocha\b/ }, sage: { label: 'Sage', set: { top: '#8d9c82', bottom: '#56624f', shoe: '#ecebe6', socks: '#ecebe6' }, say: /\bsage (set|kit|outfit)\b/ }, cloud: { label: 'Cloud blue', set: { top: '#a9bfd1', bottom: '#5f7d99', shoe: '#ecebe6', socks: '#ecebe6' }, say: /\bcloud\b/ },
	terracotta: { label: 'Terracotta', set: { top: '#b5583a', bottom: '#6d3020', shoe: '#e4dccb', socks: '#e4dccb' }, say: /\bterr?acott?a\b/ }, lavender: { label: 'Lavender', set: { top: '#a99bc4', bottom: '#5d4f7d', shoe: '#ecebe6', socks: '#ecebe6' }, say: /\blavender\b/ }, red: { label: 'Bold red', set: { top: '#b3242c', bottom: '#17181a', shoe: '#b3242c', socks: '#ecebe6' }, say: /\bbold red\b/ }, navy: { label: 'Navy', set: { top: '#1c2740', bottom: '#141c30', shoe: '#ecebe6', socks: '#ecebe6' }, say: /\bnavy (set|kit|outfit)\b/ },
};
export const TEMPOS = { steady: { label: 'Steady', set: null }, slow: { label: 'Slow lowering', set: { down: 4, pause: 0.6, up: 1.6, hold: 0.4 } }, paused: { label: 'Paused', set: { down: 2.6, pause: 2, up: 1.2, hold: 0.4 } }, power: { label: 'Fast drive', set: { down: 2, pause: 0.2, up: 0.7, hold: 0.3 } } };
/** Whole looks for the first card: one tap, then every card can still be changed. */
export const LOOKS_ALL = {
	male: { signature: { label: 'Signature', build: 'athletic', hair: [ 'crop', '#17100c' ], kit: 'studio' }, track: { label: 'Track', build: 'sprinter', hair: [ 'fade', '#17100c' ], kit: 'red' }, iron: { label: 'Iron', build: 'powerlifter', hair: [ 'buzz', '#2a1a12' ], kit: 'black' }, pool: { label: 'Pool deck', build: 'swimmer', hair: [ 'slick', '#4a2f20' ], kit: 'cloud' }, retro: { label: 'Retro gym', build: 'physique', hair: [ 'mullet', '#4a2f20' ], kit: 'terracotta' }, calm: { label: 'Calm', build: 'runner', hair: [ 'twists', '#17100c' ], kit: 'sage' } },
	female: { signature: { label: 'Signature', build: 'athletic', hair: [ 'ponytail', '#3b2114' ], kit: 'studio' }, track: { label: 'Track', build: 'sprinter', hair: [ 'braid', '#17100c' ], kit: 'red' }, iron: { label: 'Iron', build: 'powerlifter', hair: [ 'bun', '#2a1a12' ], kit: 'black' }, barre: { label: 'Barre', build: 'runner', hair: [ 'lowpony', '#7a4c28' ], kit: 'lavender' }, city: { label: 'City', build: 'swimmer', hair: [ 'bob', '#2a1a12' ], kit: 'mocha' }, sun: { label: 'Sunrise', build: 'physique', hair: [ 'pixie', '#8f4522' ], kit: 'cloud' } },
};
export const SKINS = [ - 0.9, - 0.6, - 0.3, 0, 0.35, 0.7, 1 ];

const own = ( set, keys ) => ( { ...Object.fromEntries( keys.map( ( k ) => [ k, 0 ] ) ), ...set } );
/** The change a preset stands for, in the same form the agent's answers take. sliders: the editor's list; look: this athlete's own look. */
export function changeOf( kind, key, { who, sliders, look, tempo } ) {

	const bodyKeys = sliders.filter( ( s ) => s.group === 'body' && s.key !== 'height' ).map( ( s ) => s.key );
	if ( kind === 'build' ) return { shape: own( BUILDS[ key ].set, bodyKeys ) }; if ( kind === 'face' ) return { shape: own( FACES[ key ].set, OUTLINE ) }; if ( kind === 'style' ) return { look: { style: key, length: 1 } };
	if ( kind === 'kit' ) { const s = KITS[ key ].set ?? look; return { look: { top: s.top, bottom: s.bottom, shoe: s.shoe, socks: s.socks } }; } if ( kind === 'tempo' ) return { tempo: { ...( TEMPOS[ key ].set ?? tempo ) } };
	if ( kind === 'look' ) { const L = LOOKS_ALL[ who ][ key ], c = { who, sliders, look, tempo }; return { shape: changeOf( 'build', L.build, c ).shape, look: { ...changeOf( 'kit', L.kit, c ).look, style: L.hair[ 0 ], length: 1, hair: L.hair[ 1 ] } }; }

}
/** Is this preset what the recipe holds now? */
export function isOn( kind, key, r, ctx ) { const c = changeOf( kind, key, { ...ctx, who: r.who } ); return Object.entries( c.shape ?? {} ).every( ( [ k, v ] ) => Math.abs( ( r.shape[ k ] ?? 0 ) - v ) < 0.004 ) && Object.entries( c.look ?? {} ).every( ( [ k, v ] ) => k === 'length' && kind !== 'look' || r.look[ k ] === v ) && Object.entries( c.tempo ?? {} ).every( ( [ k, v ] ) => Math.abs( r.tempo[ k ] - v ) < 0.01 ); }

// what people call the cuts; the plain words only count when the sentence is about hair
const CUTS = { lowpony: [ /\blow (pony ?tail|pony)\b/ ], ponytail: [ /\b(high )?(pony ?tail|pony)\b/ ], braid: [ /\b(braid\w*|plait\w*)\b/ ], bun: [ /\b(top ?knot|bun)\b/ ], lob: [ /\b(lob|long bob)\b/ ], bob: [ /\bbob\b/ ], pixie: [ /\bpixie\b/ ], afro: [ /\bafro\b/ ], buzz: [ /\bbuzz\w*\b/ ], fade: [ null, /\b(taper|fade)\b/ ], sidepart: [ /\bside[- ]?part\w*\b/ ], slick: [ /\bslick\w*( back)?\b/ ], twists: [ null, /\btwists?\b/ ], mullet: [ /\bmullet\b/ ], crop: [ null, /\b(crop|curls?|coils?)\b/ ] };
export function cutOf( text, who, hairy ) { for ( const [ k, [ a, b ] ] of Object.entries( CUTS ) ) if ( STYLES[ who ][ k ] && ( a?.test( text ) || hairy && b?.test( text ) ) ) return k; return null; }
export const named = ( list, text ) => Object.keys( list ).find( ( k ) => list[ k ].say?.test( text ) );
