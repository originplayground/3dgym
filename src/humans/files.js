// The packed studio athletes. Apart from human.js so that the page can ask for one before the rest of the code has arrived.
export const STUDIO = { male: new URL( './assets/male-studio.pk', import.meta.url ).href, female: new URL( './assets/female-studio.pk', import.meta.url ).href };
/** The surface under the clothes and all the ways a body can be shaped: also what the athlete's clothes are cut from. */
export const EDIT = { male: new URL( './assets/male-edit.pk', import.meta.url ).href, female: new URL( './assets/female-edit.pk', import.meta.url ).href };
/** The rest of the hair. The athlete arrives with the first part of the strands, which is all a head at normal distance is drawn with; these follow for close-ups and other cuts. */
export const HAIR = { male: new URL( './assets/male-hair.pk', import.meta.url ).href, female: new URL( './assets/female-hair.pk', import.meta.url ).href };
/** Other complexions, one head sheet and one body sheet each, fetched when chosen. */
const SHEETS = import.meta.glob( './assets/skins/*.webp', { query: '?url', import: 'default', eager: true } );
export const skinSheet = ( who, k, part ) => SHEETS[ `./assets/skins/${ who }-skin-${ k }-${ part }.webp` ];
