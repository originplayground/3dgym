// First thing on the page: start the athlete's download at once, beside the code that will draw it.
import { early } from '../humans/pack.js';
import { STUDIO } from '../humans/files.js';
let who = new URLSearchParams( location.search ).get( 'who' ); if ( ! STUDIO[ who ] ) try { who = JSON.parse( localStorage.getItem( 'gym3d-atlas' ) )?.who; } catch { /* private window */ }
early( STUDIO[ who ] ?? STUDIO.male ); import( './main.js' );
