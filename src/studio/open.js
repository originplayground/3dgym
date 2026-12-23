// Opens the athlete studio inside the atlas page: same document, same host, no second page to route.
import html from '../../studio.html?raw';
import css from './studio.css?inline';

export async function open() {

	const page = new DOMParser().parseFromString( html, 'text/html' ); for ( const s of page.querySelectorAll( 'script' ) ) s.remove();
	document.querySelectorAll( 'head style, head link[rel=stylesheet]' ).forEach( ( s ) => { if ( ! /@font-face/.test( s.textContent ) || s.sheet?.cssRules.length > 1 ) s.disabled = true, s.remove(); } );
	const s = document.createElement( 'style' ); s.textContent = css; document.head.append( s ); document.documentElement.removeAttribute( 'style' ); document.documentElement.removeAttribute( 'data-day' ); document.body.className = ''; document.body.replaceChildren( ...page.body.childNodes ); document.title = page.title;
	const back = document.createElement( 'button' ); back.className = 'tool'; back.textContent = 'Atlas'; back.onclick = () => { try { history.replaceState( null, '', location.pathname ); } catch { /* sandboxed frame */ } location.reload(); }; document.querySelector( '#bar .logo' ).after( back );
	await import( './main.js' );

}
