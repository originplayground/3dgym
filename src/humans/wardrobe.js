// Everything about a person that is not a slider on the mesh: skin, make-up, hair colour, beard, clothes, accessories. One table, so that the recipe,
// the studio's cards, the phrase reader and the note to Claude all know the same options.
import { TOPS, BOTTOMS, SOCKS, rackFor } from './tailor.js';
import { STYLES } from './hairstyles.js';
import { SHOES } from './shoes.js';

/** In the order the cloth shader numbers them (materials.js). */
export const PATTERNS = { plain: { label: 'Plain' }, stripes: { label: 'Side stripes' }, camo: { label: 'Camo' }, marble: { label: 'Marble dye' }, block: { label: 'Colour block' }, fade: { label: 'Fade' }, hoops: { label: 'Stripes' }, heather: { label: 'Heather' }, check: { label: 'Check' } };
export const PRINTS = { none: { label: 'No print' }, small: { label: 'Small chest' }, chest: { label: 'Wide chest' }, back: { label: 'Big back' } };
/** Skin sets: textures fetched when chosen. base: how light each is, for the swatch. */
export const COMPLEXIONS = {
	male: { own: { label: 'As scanned', c: '#6b412c' }, deep: { label: 'Deep', c: '#3f2a20' }, brown: { label: 'Warm brown', c: '#9a6a4c' }, bronze: { label: 'Bronze', c: '#b07a58' }, olive: { label: 'Olive', c: '#c39072' }, light: { label: 'Light', c: '#d9ab8c' }, fair: { label: 'Fair', c: '#e2b69c' } },
	female: { own: { label: 'As scanned', c: '#b98a6c' }, deep: { label: 'Deep', c: '#55382a' }, brown: { label: 'Warm brown', c: '#9a6a4c' }, light: { label: 'Light', c: '#d9ab8c' }, fair: { label: 'Fair', c: '#e2b69c' }, rose: { label: 'Rose', c: '#e0a994' }, freckled: { label: 'Freckled', c: '#dca98c' } },
};
export const BEARDS = { none: { label: 'Clean' }, moustache: { label: 'Moustache' }, goatee: { label: 'Goatee' }, circle: { label: 'Circle beard' }, chinstrap: { label: 'Chin strap' }, short: { label: 'Short beard' }, full: { label: 'Full beard' }, long: { label: 'Long beard' } };
export const EYEWEAR = { none: { label: 'None' }, round: { label: 'Round' }, square: { label: 'Square' }, clear: { label: 'Clear frame' }, aviator: { label: 'Aviator' }, sport: { label: 'Sport shield' } };
export const HEADWEAR = { none: { label: 'None' }, headband: { label: 'Headband' }, cap: { label: 'Cap' }, backcap: { label: 'Cap, backwards' }, beanie: { label: 'Beanie' }, headphones: { label: 'Headphones' } };
export const EARS = { none: { label: 'None' }, studs: { label: 'Studs' }, hoops: { label: 'Hoops' }, huggies: { label: 'Small hoops' }, buds: { label: 'Earbuds' } };
export const WRISTS = { none: { label: 'None' }, watch: { label: 'Watch' }, bands: { label: 'Sweatbands' }, wraps: { label: 'Wrist wraps' }, cuff: { label: 'Bracelet' } };
export const NECKS = { none: { label: 'None' }, chain: { label: 'Chain' }, curb: { label: 'Heavy chain' }, tags: { label: 'Tag necklace' } };
export const KNEES = { none: { label: 'None' }, sleeves: { label: 'Knee sleeves' } };

const m = ( a, b ) => ( { male: a, female: b } ), k = ( kind, card, label, d, more = {} ) => ( { kind, card, label, d: d?.male !== undefined ? d : m( d, d ), ...more } ), hex = ( ...a ) => k( 'hex', ...a ), pick = ( card, label, of, d = 'none' ) => k( 'pick', card, label, d, { of: typeof of === 'function' ? of : () => of } ), num = ( card, label, d, min, max, show ) => k( 'num', card, label, d, { min, max, show } );
/** key → { kind: hex | pick | num, card, label, d: { male, female }, of( who ) | min, max } */
export const FIELDS = {
	skin: num( 'head', 'Skin tone', 0, - 1, 1 ), complexion: pick( 'head', 'Complexion', ( w ) => COMPLEXIONS[ w ], 'own' ), warmth: num( 'head', 'Undertone', 0, - 1, 1 ), freckles: num( 'head', 'Freckles', 0, 0, 1 ), moles: num( 'head', 'Moles', 0, 0, 1 ), vitiligo: num( 'head', 'Vitiligo', 0, 0, 1 ), blush: num( 'head', 'Blush', 0, 0, 1 ),
	iris: hex( 'head', 'Eyes', m( '#5a3520', '#7a5a38' ) ), brow: hex( 'head', 'Brow colour', m( '#0b0706', '#1c100a' ) ), browFull: num( 'head', 'Brow fullness', 0, - 1, 1 ),
	lip: hex( 'head', 'Lip colour', m( '#8a4a40', '#a03a44' ) ), lipK: num( 'head', 'Lip colour strength', 0, 0, 1 ), lid: hex( 'head', 'Eye shadow', m( '#4a3428', '#6a4436' ) ), lidK: num( 'head', 'Eye shadow strength', 0, 0, 1 ), liner: num( 'head', 'Eyeliner', 0, 0, 1 ),
	style: pick( 'hair', 'Style', ( w ) => STYLES[ w ], m( 'crop', 'ponytail' ) ), hair: hex( 'hair', 'Colour', m( '#17100c', '#3b2114' ) ), length: num( 'hair', 'Length', 1, 0.3, 1.8 ), tips: hex( 'hair', 'Tip colour', m( '#b98a5e', '#b98a5e' ) ), tipsK: num( 'hair', 'Tips', 0, 0, 1 ), grey: num( 'hair', 'Grey strands', 0, 0, 1 ),
	beard: pick( 'hair', 'Beard', BEARDS ), stubble: num( 'hair', 'Stubble', 0, 0, 1 ), beardLength: num( 'hair', 'Beard length', 1, 0.5, 1.8 ),
	topCut: pick( 'kit', 'Top', ( w ) => rackFor( 'topCut', w ), 'own' ), top: hex( 'kit', 'Top colour', m( '#24272b', '#2b3036' ) ), topPat: pick( 'kit', 'Top pattern', PATTERNS, 'plain' ), topAlt: hex( 'kit', 'Top second colour', '#ecebe6' ), print: pick( 'kit', 'Print', PRINTS ), topFit: num( 'kit', 'Top fit', 1, 0.5, 1.6 ),
	bottomCut: pick( 'kit', 'Bottoms', ( w ) => rackFor( 'bottomCut', w ), 'own' ), bottom: hex( 'kit', 'Bottoms colour', m( '#16181a', '#17191c' ) ), bottomPat: pick( 'kit', 'Bottoms pattern', PATTERNS, 'plain' ), bottomAlt: hex( 'kit', 'Bottoms second colour', '#ecebe6' ), bottomFit: num( 'kit', 'Bottoms fit', 1, 0.5, 1.6 ),
	shoeCut: pick( 'kit', 'Shoes', () => SHOES, 'barefoot' ), shoe: hex( 'kit', 'Shoe colour', m( '#d8d8d4', '#dcdcd8' ) ), sole: hex( 'kit', 'Sole colour', m( '#d8d8d4', '#dcdcd8' ) ), lace: hex( 'kit', 'Lace colour', m( '#24272b', '#2b3036' ) ), sockCut: pick( 'kit', 'Sock height', () => SOCKS, 'own' ), socks: hex( 'kit', 'Socks', '#e6e4de' ),
	eyewear: pick( 'kit', 'Eyewear', EYEWEAR ), headwear: pick( 'kit', 'Headwear', HEADWEAR ), ears: pick( 'kit', 'Ears', EARS, m( 'none', 'hoops' ) ), neck: pick( 'kit', 'Neck', NECKS ), wrist: pick( 'kit', 'Wrists', WRISTS ), knees: pick( 'kit', 'Knees', KNEES ), gear: hex( 'kit', 'Gear colour', '#17181a' ), metal: hex( 'kit', 'Metal', '#c9ccd0' ),
};
export const fieldsOf = ( card ) => Object.keys( FIELDS ).filter( ( f ) => FIELDS[ f ].card === card );
export const optionsOf = ( f, who ) => FIELDS[ f ].of( who );
/** The look an athlete arrives with. */
export const LOOK = { male: {}, female: {} }; for ( const w in LOOK ) for ( const [ f, x ] of Object.entries( FIELDS ) ) LOOK[ w ][ f ] = x.d[ w ];
/** Any object in, a complete and valid look out. Recipes saved before a field existed keep their look: a sole was the colour of its shoe. */
export function lookOf( who, o = {} ) {

	const out = {}; for ( const [ f, x ] of Object.entries( FIELDS ) ) { const v = o?.[ f ], d = x.d[ who ]; out[ f ] = x.kind === 'num' ? Number.isFinite( v ) ? Math.min( x.max, Math.max( x.min, v ) ) : d : x.kind === 'hex' ? /^#[0-9a-f]{6}$/i.test( v ) ? v : d : typeof v === 'string' && Object.hasOwn( x.of( who ), v ) ? v : d; }
	if ( ! /^#[0-9a-f]{6}$/i.test( o?.sole ) ) out.sole = out.shoe; return out;

}
/** How many different people the pickers alone give, before a single slider is moved. */
export const variety = ( who ) => Object.values( FIELDS ).filter( ( x ) => x.kind === 'pick' ).reduce( ( n, x ) => n * Object.keys( x.of( who ) ).length, 1 );
export { TOPS, BOTTOMS, SOCKS };
