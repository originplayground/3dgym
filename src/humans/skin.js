// The body's own skin as points with their bones, so that a pose can be fitted to what the skin touches without posing the whole mesh.
import * as THREE from 'three';

const V = () => new THREE.Vector3(), SKIN = [ 'body', 'head', 'crew', 'tank', 'short', 'tights', 'socks', 'shoe' ];
const REGION = [ [ /^(foot|toe)/, 'foot' ], [ /^lowerleg/, 'shin' ], [ /^upperleg02/, 'thigh' ], [ /^(root|pelvis|upperleg01|spine05)/, 'seat' ], [ /^(spine|clavicle|shoulder|breast)/, 'back' ], [ /^(head|jaw|eye|special|oris|levator|temporal|risorius|orbicularis|tongue|oculi)/, 'head' ], [ /^neck/, 'neck' ], [ /^upperarm/, 'upper' ], [ /^lowerarm/, 'fore' ], [ /^(wrist|metacarpal)/, 'palm' ], [ /^finger1/, 'thumb' ], [ /^finger2/, 'f2' ], [ /^finger3/, 'f3' ], [ /^finger4/, 'f4' ], [ /^finger5/, 'f5' ] ];
export const regionOf = ( n ) => { const r = REGION.find( ( [ re ] ) => re.test( n ) )?.[ 1 ]; return r && r + ( /\.L$/.test( n ) ? 'L' : /\.R$/.test( n ) ? 'R' : '' ); };

/** Which region each vertex of the visible skin belongs to, thinned to `most` points a region. */
export function points( h, most ) {

	const by = {}; for ( const k of SKIN ) { const m = h.meshes[ k ]; if ( ! m?.isSkinnedMesh || ! m.visible ) continue; const g = m.geometry, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, used = g.index ? new Set( g.index.array ) : null;
		for ( let i = 0; i < si.count; i ++ ) { if ( used && ! used.has( i ) ) continue; let b = 0, w = 0; for ( let j = 0; j < 4; j ++ ) if ( sw.getComponent( i, j ) > w ) { w = sw.getComponent( i, j ); b = si.getComponent( i, j ); } const r = regionOf( m.skeleton.bones[ b ].name in h.pose.ix ? m.skeleton.bones[ b ].name : h.pose.names[ b ] ); if ( r ) ( by[ r ] ??= [] ).push( [ m, i ] ); } }
	for ( const r in by ) if ( by[ r ].length > most ) { const l = by[ r ], s = l.length / most; by[ r ] = Array.from( { length: most }, ( _, i ) => l[ Math.floor( i * s ) ] ); } return by;

}

/** The same skin, ready for quick work while a pose is being fitted: about `most` points a region with their bones and weights. Rebuilt when the body's shape changes. */
export function skinOf( h, most = 170 ) {

	const g = h.meshes.body.geometry.attributes.position, key = `${ g.version }/${ h.body.height }`; if ( h.skin?.key === key ) return h.skin.by; const src = points( h, most ), by = {}, v = V();
	for ( const r in src ) by[ r ] = src[ r ].map( ( [ m, i ] ) => { const a = m.geometry.attributes, w = [], U = m.geometry.userData; v.fromBufferAttribute( a.position, i ); /* loose cloth is squashed flat where the body leans on something */ if ( U.off ) { const d = Math.max( 0, U.off[ i ] - 0.005 ); v.x -= a.normal.getX( i ) * d; v.y -= a.normal.getY( i ) * d; v.z -= a.normal.getZ( i ) * d; } for ( let j = 0; j < 4; j ++ ) { const x = a.skinWeight.getComponent( i, j ); if ( x > 0.004 ) { const n = m.skeleton.bones[ a.skinIndex.getComponent( i, j ) ].name, b = h.pose.ix[ n ] ?? a.skinIndex.getComponent( i, j ), r0 = h.pose.r( h.pose.names[ b ] ); w.push( { b, x, v: V().subVectors( v, r0 ) } ); } } return w; } );
	h.skin = { key, by }; return by;

}

/** How far below the hip joint the seat is when this body sits, and how far behind the upper spine the back pad is: measured on the skin, padding pressed in by `give`. */
export function sitting( h, give = 0.018, lean = 0.012 ) {

	const by = skinOf( h ); if ( by.sit ) return by.sit; const P = h.pose, q = new THREE.Quaternion(), v = V(), s = V(), up = new THREE.Quaternion().setFromAxisAngle( new THREE.Vector3( 1, 0, 0 ), - Math.PI / 2 ); P.begin( V(), q ); for ( const x of [ 'L', 'R' ] ) P.world( `upperleg01.${ x }`, up ); P.fk();
	let low = 9, back = 9; const at = ( w ) => { s.set( 0, 0, 0 ); for ( const { b, x, v: o } of w ) s.addScaledVector( v.copy( o ).applyQuaternion( P.q[ b ] ).add( P.p[ b ] ), x ); return s; };
	for ( const r of [ 'seat', 'seatL', 'seatR', 'thighL', 'thighR' ] ) for ( const w of by[ r ] ?? [] ) low = Math.min( low, at( w ).y ); for ( const w of by.back ?? [] ) back = Math.min( back, at( w ).z ); return by.sit = { under: P.at( 'upperleg01.L' ).y - low - give, blades: P.at( 'spine02' ).z - back - lean };

}
