// The packed studio athletes. Apart from human.js so that the page can ask for one before the rest of the code has arrived.
export const STUDIO = { male: new URL( './assets/male-studio.pk', import.meta.url ).href, female: new URL( './assets/female-studio.pk', import.meta.url ).href };
/** Other complexions, one head sheet and one body sheet each, fetched when chosen. */
const SHEETS = import.meta.glob( './assets/skins/*.webp', { query: '?url', import: 'default', eager: true } );
export const skinSheet = ( who, k, part ) => SHEETS[ `./assets/skins/${ who }-skin-${ k }-${ part }.webp` ];
