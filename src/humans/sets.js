// What stands behind the athlete in the Studio: a colour, a scene and, if wanted, a word. Data only; src/studio/scenes.js builds the scenes.
import { WORLDS } from './looks.js';

const rgb = ( h ) => [ h >> 16 & 255, h >> 8 & 255, h & 255 ], mix = ( a, b, t ) => { const x = rgb( a ), y = rgb( b ); return x.reduce( ( s, v, i ) => s << 8 | Math.round( v + ( y[ i ] - v ) * t ), 0 ); }, light = ( h ) => { const [ r, g, b ] = rgb( h ); return ( 0.3 * r + 0.59 * g + 0.11 * b ) / 255; };
/** Every tone a set needs, from its one colour. top: what the wall fades to overhead. */
const tone = ( label, set, o = {} ) => { const pale = light( set ) > 0.5, up = ( t ) => mix( set, 0xffffff, t ), down = ( t ) => mix( set, 0x000000, t ); return { label, ink: pale ? '#16181a' : '#ffffff', set, word: up( pale ? 0.18 : 0.07 ), a: up( 0.06 ), b: down( 0.26 ), c: up( 0.2 ), lens: up( 0.26 ), label2: pale ? 0x1c1d1f : 0xf3f1ee, frame: down( 0.03 ), pad: down( 0.14 ), dark: down( pale ? 0.3 : 0.42 ), key: pale ? 0.68 : 1, sky: pale ? 0.75 : 1, warm: 0xfff3e6, ...o }; };
/** The colours of the Studio: the Atlas's four and ten more. */
export const COLOURS = {
	...WORLDS,
	bone: tone( 'Bone', 0xcdbfa9 ), sand: tone( 'Sand', 0xb98d5f, { key: 0.8, sky: 0.85 } ), terracotta: tone( 'Terracotta', 0xa4492b ), tangerine: tone( 'Tangerine', 0xd4591a, { key: 0.85 } ), rose: tone( 'Rose', 0xc58a90, { key: 0.75, sky: 0.8 } ), lilac: tone( 'Lilac', 0x8e7fb8, { key: 0.85, sky: 0.9 } ), forest: tone( 'Forest', 0x1d4a35 ), teal: tone( 'Teal', 0x0f5a5e ), midnight: tone( 'Midnight', 0x111a33, { key: 1.08, sky: 1.05 } ), graphite: tone( 'Graphite', 0x3a3d41 ),
};
/** Skies and floors that belong to one scene and are not offered as plain colours. */
const PLACES = { dusk: tone( 'Dusk', 0x8a3a22, { top: 0x2c1c4a, key: 0.95, warm: 0xffd9b0 } ), dawn: tone( 'Dawn', 0xc98f86, { top: 0x7f9fc4, key: 0.72, sky: 0.8, warm: 0xffe6d2 } ), track: tone( 'Track', 0x9a3826, { top: 0x5f7f9e, key: 0.95 } ) };
export const TONES = { ...COLOURS, ...PLACES };

/** What stands in the set. */
export const SCENES = { word: 'Big word', open: 'Open wall', studio: 'Photo studio', arches: 'Arches', halo: 'Ring light', steps: 'Steps', fins: 'Fins', drape: 'Curtain', gym: 'Gym floor', lockers: 'Locker room', track: 'Running track', roof: 'Rooftop', dunes: 'Low sun' };
export const WORDINGS = { auto: 'Exercise', name: 'Athlete’s name', own: 'My own word' };

/** Ready-made backgrounds, one tap each. auto: what the Studio does when nothing is chosen. */
export const SETS = {
	auto: { label: 'Exercise word', set: {} },
	white: { label: 'White studio', say: /\bwhite (studio|background|backdrop)\b/, set: { colour: 'chalk', scene: 'studio' } },
	blackout: { label: 'Blackout', say: /\b(blackout|black (background|backdrop))\b/, set: { colour: 'noir', scene: 'open' } },
	halo: { label: 'Ring light', say: /\b(ring light|halo)\b/, set: { colour: 'noir', scene: 'halo' } },
	gym: { label: 'Gym floor', say: /\b(in|at) (a|the) gym\b|\bgym (floor|background|backdrop)\b/, set: { colour: 'graphite', scene: 'gym' } },
	lockers: { label: 'Locker room', say: /\blocker ?room\b|\blockers\b/, set: { colour: 'teal', scene: 'lockers' } },
	roof: { label: 'Rooftop night', say: /\broof ?top\b|\bcity (at night|lights|skyline)\b/, set: { colour: 'midnight', scene: 'roof' } },
	dusk: { label: 'Desert dusk', say: /\b(desert|dusk|sunset)\b/, set: { colour: 'dusk', scene: 'dunes' } },
	dawn: { label: 'Soft dawn', say: /\b(dawn|sunrise)\b/, set: { colour: 'dawn', scene: 'dunes' } },
	track: { label: 'Running track', say: /\b(running|race|athletics) track\b|\bstadium\b/, set: { colour: 'track', scene: 'track' } },
	arches: { label: 'Terracotta arches', say: /\barch(es|way)\b/, set: { colour: 'terracotta', scene: 'arches' } },
	steps: { label: 'Sand steps', say: /\b(steps|stairs) (behind|background)\b/, set: { colour: 'sand', scene: 'steps' } },
	drape: { label: 'Red curtain', say: /\b(curtain|drapes?)\b/, set: { colour: 'oxblood', scene: 'drape' } },
	fins: { label: 'Forest fins', set: { colour: 'forest', scene: 'fins' } },
	lilac: { label: 'Lilac arches', set: { colour: 'lilac', scene: 'arches' } },
	rose: { label: 'Rose curtain', set: { colour: 'rose', scene: 'drape' } },
	name: { label: 'Name in lights', set: { colour: 'tangerine', scene: 'word', word: 'name' } },
	bone: { label: 'Plain bone', set: { colour: 'bone', scene: 'open' } },
};

/** What the letters can spell: A to Z and spaces. */
export const spell = ( t ) => String( t ?? '' ).normalize( 'NFD' ).toUpperCase().replace( /[^A-Z ]/g, '' ).replace( / +/g, ' ' ).trimStart().slice( 0, 12 );
/** A background with only what is known and differs from the automatic one. */
export function setOf( s ) {

	const o = {}; if ( ! s || typeof s !== 'object' ) return o; const has = ( l, k ) => typeof k === 'string' && Object.hasOwn( l, k );
	if ( has( TONES, s.colour ) ) o.colour = s.colour; if ( has( SCENES, s.scene ) && s.scene !== 'word' ) o.scene = s.scene; if ( has( WORDINGS, s.word ) && s.word !== 'auto' ) o.word = s.word; const t = spell( s.text ).trim(); if ( t ) o.text = t; return o;

}
export const sameSet = ( a, b ) => JSON.stringify( setOf( a ) ) === JSON.stringify( setOf( b ) );
/** The word that stands there, or null. */
export const wordOf = ( set, name, auto ) => ( set.scene ?? 'word' ) !== 'word' ? null : ( set.word === 'name' ? spell( name ).trim() : set.word === 'own' ? set.text ?? '' : '' ) || auto;
