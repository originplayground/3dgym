// The canvas under the cards: pan, zoom, pinch, wires. Card layout and the right-angled, rounded wires follow Humanoit's graph (MIT, see THIRD-PARTY.md).
export const W = 420, H = 712, GX = 120, GY = 110;
export const NODES = [
	{ id: 'ideation', label: 'Ideation', col: 0, row: 0.5, needs: [] }, { id: 'previews', label: 'Preview assets', col: 1, row: 0.5, needs: [ 'ideation' ] },
	{ id: 'body', label: 'Body', col: 2, row: 0, needs: [ 'previews' ] }, { id: 'head', label: 'Head', col: 3, row: 0, needs: [ 'previews' ] }, { id: 'hair', label: 'Hair', col: 4, row: 0, needs: [ 'previews' ] },
	{ id: 'kit', label: 'Clothing', col: 2.5, row: 1, needs: [ 'previews' ] }, { id: 'form', label: 'Movement', col: 3.5, row: 1, needs: [ 'previews' ] },
	{ id: 'fitting', label: 'Final fitting', col: 5, row: 0.5, needs: [ 'body', 'head', 'hair', 'kit', 'form' ] }, { id: 'result', label: 'Final result', col: 6, row: 0.5, needs: [ 'fitting' ] },
];
export const BY = Object.fromEntries( NODES.map( ( n ) => [ n.id, n ] ) );
const pos = ( n ) => [ n.col * ( W + GX ), n.row * ( H + GY ) ];

function route( pts, r = 18 ) { let d = `M${ pts[ 0 ] }`; for ( let i = 1; i < pts.length; i ++ ) { const p = pts[ i ], a = pts[ i - 1 ], b = pts[ i + 1 ]; if ( ! b ) { d += `L${ p }`; break; } const l = Math.hypot( p[ 0 ] - a[ 0 ], p[ 1 ] - a[ 1 ] ), m = Math.hypot( b[ 0 ] - p[ 0 ], b[ 1 ] - p[ 1 ] ), q = Math.min( r, l / 2, m / 2 ); if ( q < 0.5 ) { d += `L${ p }`; continue; } d += `L${ p[ 0 ] + ( a[ 0 ] - p[ 0 ] ) / l * q },${ p[ 1 ] + ( a[ 1 ] - p[ 1 ] ) / l * q }Q${ p } ${ p[ 0 ] + ( b[ 0 ] - p[ 0 ] ) / m * q },${ p[ 1 ] + ( b[ 1 ] - p[ 1 ] ) / m * q }`; } return d; }

export class Graph {

	constructor( host, world, svg, { change } = {} ) {

		Object.assign( this, { host, world, svg, change } ); this.x = 0; this.y = 0; this.z = 1; this.pointers = new Map(); this.wires();
		host.addEventListener( 'wheel', ( e ) => { if ( ! e.ctrlKey && ! e.metaKey && e.target.closest( '.scroll' ) && canScroll( e.target.closest( '.scroll' ), e.deltaY ) ) return; e.preventDefault(); this.stop(); if ( e.ctrlKey || e.metaKey || Math.abs( e.deltaY ) > 60 && ! e.deltaX && e.deltaMode === 0 && Number.isInteger( e.deltaY ) ) this.zoom( Math.exp( - e.deltaY * ( e.ctrlKey ? 0.01 : 0.0016 ) ), e.clientX, e.clientY ); else { this.x -= e.deltaX; this.y -= e.deltaY; this.put(); } }, { passive: false } );
		host.addEventListener( 'pointerdown', ( e ) => { if ( e.target.closest( 'button, input, textarea, select, a, .hold, summary, video' ) || ( e.pointerType === 'touch' && e.target.closest( '.scroll' ) ) ) return; this.stop(); this.pointers.set( e.pointerId, [ e.clientX, e.clientY ] ); host.setPointerCapture( e.pointerId ); host.classList.add( 'panning' ); } );
		host.addEventListener( 'pointermove', ( e ) => { const p = this.pointers.get( e.pointerId ); if ( ! p ) return; const o = [ ...this.pointers.values() ]; if ( o.length === 2 ) { const q = o.find( ( v ) => v !== p ), a = Math.hypot( p[ 0 ] - q[ 0 ], p[ 1 ] - q[ 1 ] ), b = Math.hypot( e.clientX - q[ 0 ], e.clientY - q[ 1 ] ); this.zoom( b / Math.max( a, 1 ), ( e.clientX + q[ 0 ] ) / 2, ( e.clientY + q[ 1 ] ) / 2 ); this.x += ( e.clientX - p[ 0 ] ) / 2; this.y += ( e.clientY - p[ 1 ] ) / 2; } else { this.x += e.clientX - p[ 0 ]; this.y += e.clientY - p[ 1 ]; } p[ 0 ] = e.clientX; p[ 1 ] = e.clientY; this.put(); } );
		for ( const t of [ 'pointerup', 'pointercancel' ] ) host.addEventListener( t, ( e ) => { this.pointers.delete( e.pointerId ); if ( ! this.pointers.size ) host.classList.remove( 'panning' ); } );

	}

	wires() {

		const mid = H + GY / 2; this.paths = {}; this.svg.setAttribute( 'viewBox', `0 0 ${ 7 * ( W + GX ) } ${ 2 * H + GY }` ); this.svg.style.width = `${ 7 * ( W + GX ) }px`; this.svg.style.height = `${ 2 * H + GY }px`;
		for ( const n of NODES ) for ( const f of n.needs ) {

			const a = BY[ f ], [ ax, ay ] = pos( a ), [ bx, by ] = pos( n ), y1 = ay + 23, y2 = by + 23, x1 = ax + W, x2 = bx, pts = n.col - a.col <= 1 && a.row === n.row ? [ [ x1, y1 ], [ x2, y2 ] ] : [ [ x1, y1 ], [ x1 + GX / 2, y1 ], [ x1 + GX / 2, mid ], [ x2 - GX / 2, mid ], [ x2 - GX / 2, y2 ], [ x2, y2 ] ];
			const p = document.createElementNS( 'http://www.w3.org/2000/svg', 'path' ); p.setAttribute( 'd', route( pts ) ); this.svg.append( p ); this.paths[ `${ f }-${ n.id }` ] = p;

		}

	}

	paint( status ) { for ( const n of NODES ) for ( const f of n.needs ) { const p = this.paths[ `${ f }-${ n.id }` ]; p.dataset.s = status[ f ] !== 'approved' ? 'idle' : status[ n.id ] === 'working' ? 'working' : status[ n.id ] === 'approved' ? 'done' : 'open'; } }
	place( el, id ) { const [ x, y ] = pos( BY[ id ] ); el.style.left = `${ x }px`; el.style.top = `${ y }px`; }
	put() { this.world.style.transform = `translate(${ this.x }px,${ this.y }px) scale(${ this.z })`; this.host.style.backgroundPosition = `${ this.x }px ${ this.y }px`; this.host.style.backgroundSize = `${ Math.max( 14, 26 * this.z ) }px ${ Math.max( 14, 26 * this.z ) }px`; this.host.classList.toggle( 'far', this.z < 0.5 ); this.change?.( this ); }
	zoom( k, cx = this.host.clientWidth / 2, cy = this.host.clientHeight / 2 ) { const r = this.host.getBoundingClientRect(), z = Math.min( 1.8, Math.max( 0.12, this.z * k ) ), q = z / this.z; cx -= r.left; cy -= r.top; this.x = cx - ( cx - this.x ) * q; this.y = cy - ( cy - this.y ) * q; this.z = z; this.put(); }
	stop() { cancelAnimationFrame( this.raf ); }
	go( x, y, z, ms = 520 ) {

		this.stop(); const a = [ this.x, this.y, this.z ], t0 = performance.now(), cw = this.host.clientWidth / 2, ch = this.host.clientHeight / 2; if ( ms < 20 || matchMedia( '(prefers-reduced-motion: reduce)' ).matches ) { Object.assign( this, { x, y, z } ); return this.put(); }
		const c0 = [ ( cw - a[ 0 ] ) / a[ 2 ], ( ch - a[ 1 ] ) / a[ 2 ] ], c1 = [ ( cw - x ) / z, ( ch - y ) / z ]; // glide the centre in world space, so the path never swings
		const f = ( t ) => { const k = Math.min( 1, ( t - t0 ) / ms ), e = 1 - ( 1 - k ) ** 4; this.z = a[ 2 ] * ( z / a[ 2 ] ) ** e; this.x = cw - ( c0[ 0 ] + ( c1[ 0 ] - c0[ 0 ] ) * e ) * this.z; this.y = ch - ( c0[ 1 ] + ( c1[ 1 ] - c0[ 1 ] ) * e ) * this.z; this.put(); if ( k < 1 ) this.raf = requestAnimationFrame( f ); }; this.raf = requestAnimationFrame( f );

	}

	focus( id, ms ) { const [ x, y ] = pos( BY[ id ] ), w = this.host.clientWidth, h = this.host.clientHeight, z = Math.min( 1.15, ( w - 20 ) / W, ( h - 24 ) / H ); this.go( w / 2 - ( x + W / 2 ) * z, h / 2 - ( y + H / 2 ) * z, z, ms ); }
	all( ms ) { const ww = 7 * W + 6 * GX, hh = 2 * H + GY, w = this.host.clientWidth, h = this.host.clientHeight, z = Math.min( ( w - 48 ) / ww, ( h - 48 ) / hh ); this.go( ( w - ww * z ) / 2, ( h - hh * z ) / 2, z, ms ); }
	/** The card nearest the middle of the screen, and which are on it at all. */
	near() { const w = this.host.clientWidth, h = this.host.clientHeight; let best, bd = 1e9; const seen = []; for ( const n of NODES ) { const [ x, y ] = pos( n ), l = x * this.z + this.x, t = y * this.z + this.y, r = l + W * this.z, b = t + H * this.z; if ( r < 0 || b < 0 || l > w || t > h ) continue; seen.push( n.id ); const d = Math.hypot( ( l + r ) / 2 - w / 2, ( t + b ) / 2 - h / 2 ); if ( d < bd ) { bd = d; best = n.id; } } return { best, seen }; }

}
const canScroll = ( el, d ) => d > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0;
