// The body's own skin as points with their bones, so that a pose can be fitted to what the skin touches without posing the whole mesh.
import * as THREE from 'three';

const V = () => new THREE.Vector3(), SKIN = [ 'body', 'head', 'crew', 'tank', 'short', 'tights', 'socks', 'shoe' ];
const REGION = [ [ /^(foot|toe)/, 'foot' ], [ /^lowerleg/, 'shin' ], [ /^upperleg02/, 'thigh' ], [ /^(root|pelvis|upperleg01|spine05)/, 'seat' ], [ /^(spine|clavicle|shoulder|breast)/, 'back' ], [ /^(head|jaw|eye|special|oris|levator|temporal|risorius|orbicularis|tongue|oculi)/, 'head' ], [ /^neck/, 'neck' ], [ /^upperarm/, 'upper' ], [ /^lowerarm/, 'fore' ], [ /^(wrist|metacarpal)/, 'palm' ], [ /^finger1/, 'thumb' ], [ /^finger2/, 'f2' ], [ /^finger3/, 'f3' ], [ /^finger4/, 'f4' ], [ /^finger5/, 'f5' ] ];
export const regionOf = ( n ) => { const r = REGION.find( ( [ re ] ) => re.test( n ) )?.[ 1 ]; return r && r + ( /\.L$/.test( n ) ? 'L' : /\.R$/.test( n ) ? 'R' : '' ); };

/** The vertices that can be seen: of the skin, only faces that are not wholly tucked inside a garment. stock: under the kit the body was built with, whatever is worn now. */
function shown( g, stock, barefoot ) {

	const t = g.index?.array, f = g.attributes._field, F = g.userData.bare; if ( ! t ) return null; if ( ! F || ! f ) return new Set( t );
	const at = stock ? ( i ) => barefoot ? Math.max( F[ i ], f.getX( i ) ) /* no shoes on: the skin of the foot, which that kit has in a sock and a shoe, is what touches things */ : F[ i ] : ( i ) => f.getX( i ), o = new Set(), half = t.length / 2, twin = t[ 0 ] === t[ half ] && t[ 2 ] === t[ half + 1 ]; // every face is four-sided: its second triangle is half the list further on, or next in line
	for ( let i = 0; i < ( twin ? half : t.length ); i += twin ? 3 : 6 ) { const j = twin ? i + half : i + 3, q = [ t[ i ], t[ i + 1 ], t[ i + 2 ], t[ j ], t[ j + 1 ], t[ j + 2 ] ]; if ( q.some( ( v ) => at( v ) >= - 0.014 ) ) for ( const v of q ) o.add( v ); }
	return o;

}

/** Which region each vertex of the visible skin belongs to, thinned to `most` points a region. fitted: count the close-fitting kit in place of what is worn. */
export function points( h, most, fitted = false ) {

	const by = {}; for ( const k of SKIN ) { const m = h.meshes[ k ]; if ( ! m?.isSkinnedMesh || ! m.visible ) continue; const g = fitted && h.fitted?.[ k ] || m.geometry, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, used = shown( g, fitted, ! h.meshes.shoe?.visible );
		for ( let i = 0; i < si.count; i ++ ) { if ( used && ! used.has( i ) ) continue; let b = 0, w = 0; for ( let j = 0; j < 4; j ++ ) if ( sw.getComponent( i, j ) > w ) { w = sw.getComponent( i, j ); b = si.getComponent( i, j ); } const r = regionOf( m.skeleton.bones[ b ].name in h.pose.ix ? m.skeleton.bones[ b ].name : h.pose.names[ b ] ); if ( r ) ( by[ r ] ??= [] ).push( [ m, i, g ] ); } }
	for ( const r in by ) if ( by[ r ].length > most ) { const l = by[ r ], s = l.length / most; by[ r ] = Array.from( { length: most }, ( _, i ) => l[ Math.floor( i * s ) ] ); } return by;

}

/** The same skin, ready for quick work while a pose is being fitted. Always in the close-fitting kit, so that a hoodie never changes anybody's technique. About `most` points a region with their bones and weights. Rebuilt when the body's shape changes. */
export function skinOf( h, most = 340 ) {

	const g = h.meshes.body.geometry.attributes.position, key = `${ g.version }/${ h.body.height }/${ !! h.meshes.shoe?.visible }`; const slot = most === 340 ? 'skin' : `skin${ most }`; if ( h[ slot ]?.key === key ) return h[ slot ].by; const src = points( h, most, true ), by = {}, v = V();
	for ( const r in src ) by[ r ] = src[ r ].map( ( [ m, i, g ] ) => { const a = g.attributes, w = []; v.fromBufferAttribute( a.position, i ); for ( let j = 0; j < 4; j ++ ) { const x = a.skinWeight.getComponent( i, j ); if ( x > 0.004 ) { const n = m.skeleton.bones[ a.skinIndex.getComponent( i, j ) ].name, b = h.pose.ix[ n ] ?? a.skinIndex.getComponent( i, j ), r0 = h.pose.r( h.pose.names[ b ] ); w.push( { b, x, v: V().subVectors( v, r0 ) } ); } } if ( a.normal ) w.n = V().fromBufferAttribute( a.normal, i ); const all = w.reduce( ( s, c ) => s + c.x, 0 ); for ( const c of w ) c.x /= all; return w; } ); // shares too small to matter are dropped, so the rest are made whole again: 0.4 % of a point 1.4 m up is 6 mm
	// the upper back ( the shoulder blades ) and the small of the back apart, close together: a pad's edge slips between points a few centimetres apart
	const back = () => { const up = h.pose.names.map( ( n ) => /^(spine0[12]|clavicle|shoulder)/.test( n ) ), f = most < 700 ? skinOf( h, 700 ) : by, all = [ 'back', 'backL', 'backR' ].flatMap( ( r ) => f[ r ] ?? [] ).filter( ( w ) => ! ( w.n?.z > 0 ) ), at = ( w ) => up[ w.reduce( ( x, y ) => y.x > x.x ? y : x ).b ]; return { blades: all.filter( at ), loin: all.filter( ( w ) => ! at( w ) ) }; }; let two; for ( const k of [ 'blades', 'loin' ] ) Object.defineProperty( by, k, { get: () => ( two ??= back() )[ k ], enumerable: false } );
	h[ slot ] = { key, by }; return by;

}

/** How far below the hip joint the seat is when this body sits, and how far behind the upper spine the back pad is: measured on the skin, padding pressed in by `give`. */
export function sitting( h, give = 0.018, lean = 0.012 ) {

	const by = skinOf( h ); if ( by.sit ) return by.sit; const P = h.pose, q = new THREE.Quaternion(), v = V(), s = V(), up = new THREE.Quaternion().setFromAxisAngle( new THREE.Vector3( 1, 0, 0 ), - Math.PI / 2 ); P.begin( V(), q ); for ( const x of [ 'L', 'R' ] ) P.world( `upperleg01.${ x }`, up ); P.fk();
	let low = 9, back = 9; const at = ( w ) => { s.set( 0, 0, 0 ); for ( const { b, x, v: o } of w ) s.addScaledVector( v.copy( o ).applyQuaternion( P.q[ b ] ).add( P.p[ b ] ), x ); return s; };
	for ( const r of [ 'seat', 'seatL', 'seatR', 'thighL', 'thighR' ] ) for ( const w of by[ r ] ?? [] ) low = Math.min( low, at( w ).y ); for ( const w of by.back ?? [] ) back = Math.min( back, at( w ).z ); return by.sit = { under: P.at( 'upperleg01.L' ).y - low - give, blades: P.at( 'spine02' ).z - back - lean };

}
