// First thing on the page: start the athlete's download at once, beside the code that will draw it.
import { early } from '../humans/pack.js';
import { STUDIO, EDIT } from '../humans/files.js';
let who = new URLSearchParams( location.search ).get( 'who' ); if ( ! STUDIO[ who ] ) try { who = JSON.parse( localStorage.getItem( 'gym3d-atlas' ) )?.who; } catch { /* private window */ }
if ( ! STUDIO[ who ] ) who = 'male'; early( STUDIO[ who ] ); early( EDIT[ who ] ); import( './main.js' );
