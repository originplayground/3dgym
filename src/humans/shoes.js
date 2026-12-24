// The shoe rack, and what the solver has to know about whatever is on the feet. The shapes are built by tools/humans/shoes.py round each athlete's own foot.
import * as THREE from 'three';

/** What can be on the feet. heel and ball: millimetres of sole under the foot; spring: degrees the toes are lifted at rest; flex: how freely the ball of the shoe bends, 1 = as the foot does.
 *  They are kinds of shoe with the features the research describes, not products. say: one line for the picker. ev: claims in src/coach/evidence.js. */
export const SHOES = {
	barefoot: { label: 'Barefoot shoe', heel: 6, ball: 6, spring: 0, flex: 1, say: 'Thin, flat and bendy, with room for the toes. Shows the foot at work.', ev: [ 'minimal', 'minstrength' ] },
	bare: { label: 'Bare feet', heel: 0, ball: 0, spring: 0, flex: 1, say: 'No shoe at all: every toe in view.', ev: [ 'mtpbare', 'rollover' ] },
	toes: { label: 'Toe shoe', heel: 6, ball: 6, spring: 0, flex: 1, say: 'A pocket for each toe on a thin, flat sole.', ev: [ 'minimal', 'halluxjump' ] },
	trainer: { label: 'Cushioned trainer', heel: 36, ball: 28, spring: 9, flex: 0.7, say: 'Thick foam, an 8 mm drop and a rocker under the toes for daily miles.', ev: [ 'dropinjury', 'comfort' ] },
	racer: { label: 'Plated racer', heel: 39, ball: 31, spring: 13, flex: 0.45, say: 'Tall light foam with a stiff curved plate, inside the 40 mm road limit.', ev: [ 'plated', 'platefoam' ] },
	lifter: { label: 'Lifting shoe', heel: 30, ball: 10, spring: 2, flex: 0.8, say: 'A hard raised heel and a strap: less ankle bend, a more upright squat.', ev: [ 'wlshoe', 'wlankle' ] },
	court: { label: 'Court high-top', heel: 26, ball: 20, spring: 5, flex: 0.75, say: 'A high collar and a wide forefoot for jumping and cutting.', ev: [ 'courtshoe' ] },
	cross: { label: 'Cross-trainer', heel: 14, ball: 10, spring: 3, flex: 0.9, say: 'Low, firm and stable for mixed gym work.', ev: [ 'comfort' ] },
	trail: { label: 'Trail shoe', heel: 28, ball: 22, spring: 6, flex: 0.75, say: 'Deep lugs and a guarded toe for loose ground.', ev: [ 'comfort' ] },
};
export const shoeOr = ( k ) => Object.hasOwn( SHOES, k ?? '' ) ? k : 'barefoot';
export const KINDS = Object.keys( SHOES );

/** A shoe file, opened: both shoes as one geometry, and how the foot stands in it. ix: bone name to number. */
export function open( { h, get }, ix ) {

	const f = h.facts, L = h.last, out = { heel: f.heel, ball: f.ball, lift: f.lift, pitch: f.pitch, spring: f.spring, flex: f.flex, rows: get( L.rows ), delta: get( L.delta ), scale: L.scale, joints: get( L.joints ), bones: h.bones };
	const m = h.mesh; if ( ! m ) return out; const n = m.n, two = ( [ a, k ], size, put ) => { const o = new Float32Array( n * 2 * size ); for ( let i = 0; i < n; i ++ ) for ( let c = 0; c < size; c ++ ) { const v = a[ i * size + c ] * ( Array.isArray( k ) ? k[ c ] : k ); o[ i * size + c ] = v; o[ ( n + i ) * size + c ] = put && c === 0 ? - v : v; } return o; };
	const g = out.geometry = new THREE.BufferGeometry(), F = get( m.index ), t = new Uint32Array( F.length * 2 ), set = ( k, a, s ) => g.setAttribute( k, new THREE.BufferAttribute( a, s ) ); for ( let i = 0; i < F.length; i += 3 ) { t.set( [ F[ i ], F[ i + 1 ], F[ i + 2 ] ], i ); t.set( [ F[ i ] + n, F[ i + 2 ] + n, F[ i + 1 ] + n ], F.length + i ); }
	g.setIndex( new THREE.BufferAttribute( t, 1 ) ); set( 'position', two( [ get( m.position ), m.scale ], 3, true ), 3 ); set( 'normal', two( [ get( m.normal ), 1 / 127 ], 3, true ), 3 ); set( 'uv', new Float32Array( n * 4 ), 2 ); set( '_field', two( [ get( m.field ), [ 1 / 0.8, 1 / 4, 1 / 0.2, 1 / 16 ].map( ( v ) => v / 32767 ) ], 4 ), 4 ); set( '_panel', two( [ get( m.panel ), m.scale ], 4 ), 4 ); set( '_ao', two( [ get( m.ao ), 1 / 255 ], 1 ), 1 );
	const J = get( m.joints ), W = get( m.weights ), si = new Uint16Array( n * 8 ), sw = new Float32Array( n * 8 ), side = h.bones.map( ( b ) => [ ix[ b ], ix[ b.replace( /\.L$/, '.R' ) ] ] ); for ( let i = 0; i < n * 4; i ++ ) { si[ i ] = side[ J[ i ] ][ 0 ]; si[ n * 4 + i ] = side[ J[ i ] ][ 1 ]; sw[ i ] = sw[ n * 4 + i ] = W[ i ] / 255; } set( 'skinIndex', si, 4 ); set( 'skinWeight', sw, 4 );
	return out;

}

/** Regions of the sole, from heel to toes, as pressure studies divide it. */
export const REGIONS = [ 'heelIn', 'heelOut', 'mid', 'm1', 'm2', 'm3', 'm4', 'm5', 't1', 't2', 't3', 't4', 't5' ];

/** The underside of what is on the feet, thinned to one low point every centimetre: { at: from the ankle, foot: weight on the foot bone, toe: [ bone, weight, from its knuckle ], region }. Worked out once for a shoe on a body. */
export function soleOf( h ) {

	const shod = h.meshes.shoe.visible, m = shod ? h.meshes.shoe : h.meshes.body, g = m.geometry, p = g.attributes.position, key = `${ g.uuid }/${ p.version }`; if ( h.soles?.key === key ) return h.soles.by; const P = h.pose, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, v = new THREE.Vector3();
	const by = [ 'L', 'R' ].map( ( s ) => {

		const a = P.r( `foot.${ s }` ), cell = new Map(), sg = s === 'L' ? 1 : - 1, ids = [ 1, 2, 3, 4, 5 ].flatMap( ( k ) => [ [ P.ix[ `toe${ k }-1.${ s }` ], k ], [ P.ix[ `toe${ k }-2.${ s }` ], k ] ] ), of = new Map( ids );
		for ( let i = 0; i < p.count; i ++ ) { if ( p.getX( i ) * sg <= 0 || p.getY( i ) > 0.05 ) continue; const k = `${ Math.floor( p.getX( i ) / 0.010 ) }/${ Math.floor( p.getZ( i ) / 0.010 ) }`, c = cell.get( k ); if ( c === undefined || p.getY( i ) < p.getY( c ) ) cell.set( k, i ); }
		const pts = [ ...cell.values() ].map( ( i ) => { v.fromBufferAttribute( p, i ); const w = [ 0, 0, 0, 0, 0, 0 ]; for ( let c = 0; c < 4; c ++ ) w[ of.get( si.getComponent( i, c ) ) ?? 0 ] += sw.getComponent( i, c ); return { p: v.clone(), at: v.clone().sub( a ), w: w.map( ( x ) => x < 0.02 ? 0 : x ), toe: [ 1, 2, 3, 4, 5 ].map( ( k ) => v.clone().sub( P.r( `toe${ k }-1.${ s }` ) ) ) }; } );
		for ( const q of pts ) { const t = q.w.reduce( ( x, y ) => x + y, 0 ); q.w = q.w.map( ( x ) => x / t ); }
		// regions by the skeleton inside: heel, midfoot, the five heads, the five toes
		const heads = [ 1, 2, 3, 4, 5 ].map( ( k ) => P.r( `toe${ k }-1.${ s }` ) ), z0 = Math.min( ...pts.map( ( q ) => q.p.z ) ), z1 = heads[ 1 ].z, len = z1 - z0; for ( const q of pts ) { let b = 0, d = 9; heads.forEach( ( h2, k ) => { const e = Math.abs( q.p.x - h2.x ); if ( e < d ) { d = e; b = k; } } ); const u = ( q.p.z - z0 ) / len, on = q.p.z > heads[ b ].z + 0.018 * len / 0.18; q.r = on ? `t${ b + 1 }` : q.p.z > heads[ b ].z - 0.034 * len / 0.18 ? `m${ b + 1 }` : u < 0.34 ? ( ( q.p.x - a.x ) * sg < 0 ? 'heelIn' : 'heelOut' ) : 'mid'; }
		return { pts, heads: heads.map( ( x ) => x.clone().sub( a ) ), a: a.clone() };

	} );
	h.soles = { key, by }; return by;

}
