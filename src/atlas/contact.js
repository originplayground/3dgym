// Skin against steel, pads and floor. Measures the posed skin and clothes, not the skeleton: which part of the body touches what, what hovers, what sinks in.
import * as THREE from 'three';
import { points } from '../humans/skin.js';
export { regionOf, skinOf } from '../humans/skin.js';

const CELL = 0.05, REACH = 0.05, V = () => new THREE.Vector3();

/** Every triangle of the equipment near the body, in a grid of 5 cm cells. */
/** Distance from a point to a triangle (Ericson, Real-Time Collision Detection), in plain numbers. */
function reach( px, py, pz, t, o ) {

	const ax = t[ o ], ay = t[ o + 1 ], az = t[ o + 2 ], abx = t[ o + 3 ] - ax, aby = t[ o + 4 ] - ay, abz = t[ o + 5 ] - az, acx = t[ o + 6 ] - ax, acy = t[ o + 7 ] - ay, acz = t[ o + 8 ] - az, apx = px - ax, apy = py - ay, apz = pz - az, far = ( u, v ) => { const x = apx - abx * u - acx * v, y = apy - aby * u - acy * v, z = apz - abz * u - acz * v; return Math.sqrt( x * x + y * y + z * z ); };
	const d1 = abx * apx + aby * apy + abz * apz, d2 = acx * apx + acy * apy + acz * apz; if ( d1 <= 0 && d2 <= 0 ) return far( 0, 0 ); const bb = abx * abx + aby * aby + abz * abz, bc = abx * acx + aby * acy + abz * acz, cc = acx * acx + acy * acy + acz * acz, d3 = d1 - bb, d4 = d2 - bc; if ( d3 >= 0 && d4 <= d3 ) return far( 1, 0 );
	const vc = d1 * d4 - d3 * d2; if ( vc <= 0 && d1 >= 0 && d3 <= 0 ) return far( d1 / ( d1 - d3 ), 0 ); const d5 = d1 - bc, d6 = d2 - cc; if ( d6 >= 0 && d5 <= d6 ) return far( 0, 1 ); const vb = d5 * d2 - d1 * d6; if ( vb <= 0 && d2 >= 0 && d6 <= 0 ) return far( 0, d2 / ( d2 - d6 ) );
	const va = d3 * d6 - d5 * d4; if ( va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0 ) { const w = ( d4 - d3 ) / ( ( d4 - d3 ) + ( d5 - d6 ) ); return far( 1 - w, w ); } const s = 1 / ( va + vb + vc ); return far( vb * s, vc * s );

}
export class Solid {

	constructor( root, near ) {

		this.t = []; this.n = []; this.name = []; this.part = []; this.parts = 1; this.grid = new Map(); const A = V(), B = V(), C = V(), m = new THREE.Matrix4(), im = new THREE.Matrix4(), b = new THREE.Box3(), e1 = V(), e2 = V(); root.updateMatrixWorld( true );
		root.traverseVisible( ( o ) => {

			if ( ! o.isMesh || ! o.geometry?.attributes.position || ( o.material?.transparent && o.material.opacity < 0.3 ) ) return; const p = o.geometry.attributes.position, part = /vinyl|saddle|\(seat\)/.test( o.name ) ? this.parts ++ : 0, ix = o.geometry.index, n = ix ? ix.count : p.count;
			for ( let k = 0; k < ( o.isInstancedMesh ? o.count : 1 ); k ++ ) {

				m.copy( o.matrixWorld ); if ( o.isInstancedMesh ) { o.getMatrixAt( k, im ); m.multiply( im ); } if ( ! o.geometry.boundingBox ) o.geometry.computeBoundingBox(); if ( ! b.copy( o.geometry.boundingBox ).applyMatrix4( m ).intersectsBox( near ) ) continue;
				for ( let i = 0; i < n; i += 3 ) {

					const at = ( j ) => ix ? ix.getX( i + j ) : i + j; A.fromBufferAttribute( p, at( 0 ) ).applyMatrix4( m ); B.fromBufferAttribute( p, at( 1 ) ).applyMatrix4( m ); C.fromBufferAttribute( p, at( 2 ) ).applyMatrix4( m ); b.makeEmpty().expandByPoint( A ).expandByPoint( B ).expandByPoint( C ); if ( ! b.intersectsBox( near ) ) continue;
					const nn = e1.subVectors( B, A ).cross( e2.subVectors( C, A ) ); if ( nn.lengthSq() < 1e-16 ) continue; nn.normalize(); const id = this.name.length; this.t.push( A.x, A.y, A.z, B.x, B.y, B.z, C.x, C.y, C.z ); this.n.push( nn.x, nn.y, nn.z ); this.name.push( o.name || o.parent?.name || 'equipment' ); this.part.push( part ); b.intersect( near );
					const d0 = nn.dot( A ), lo = b.min, hi = b.max; for ( let x = Math.floor( lo.x / CELL ); x <= Math.floor( hi.x / CELL ); x ++ ) for ( let y = Math.floor( lo.y / CELL ); y <= Math.floor( hi.y / CELL ); y ++ ) for ( let z = Math.floor( lo.z / CELL ); z <= Math.floor( hi.z / CELL ); z ++ ) { if ( Math.abs( nn.x * ( x + 0.5 ) * CELL + nn.y * ( y + 0.5 ) * CELL + nn.z * ( z + 0.5 ) * CELL - d0 ) > CELL * 0.88 ) continue; const key = ( x + 512 ) * 1048576 + ( y + 512 ) * 1024 + z + 512, l = this.grid.get( key ); if ( l ) l.push( id ); else this.grid.set( key, [ id ] ); }

				}

			}

		} ); this.seen = new Uint32Array( this.name.length ); this.stamp = 0; this.best = new Float64Array( this.parts ); this.out = new Int32Array( this.parts ); this.side = new Float64Array( this.parts );

	}
	/** Signed distance to the nearest surface within 5 cm: + outside, - inside. Every cushion counts by itself, so the board and frame inside a seat cannot hide how deep someone has sunk into it. */
	at( p ) {

		const cx = Math.floor( p.x / CELL ), cy = Math.floor( p.y / CELL ), cz = Math.floor( p.z / CELL ), t = this.t, n = this.n, best = this.best.fill( REACH ), out = this.out.fill( - 1 ), side = this.side, st = ++ this.stamp;
		for ( let x = cx - 1; x <= cx + 1; x ++ ) for ( let y = cy - 1; y <= cy + 1; y ++ ) for ( let z = cz - 1; z <= cz + 1; z ++ ) for ( const i of this.grid.get( ( x + 512 ) * 1048576 + ( y + 512 ) * 1024 + z + 512 ) ?? [] ) {

			if ( this.seen[ i ] === st ) continue; this.seen[ i ] = st; const k = this.part[ i ], s = ( p.x - t[ i * 9 ] ) * n[ i * 3 ] + ( p.y - t[ i * 9 + 1 ] ) * n[ i * 3 + 1 ] + ( p.z - t[ i * 9 + 2 ] ) * n[ i * 3 + 2 ]; if ( Math.abs( s ) > best[ k ] + 1e-5 ) continue;
			const d = reach( p.x, p.y, p.z, t, i * 9 ); if ( d < best[ k ] - 1e-5 || ( d < best[ k ] + 1e-5 && out[ k ] >= 0 && Math.abs( s ) > Math.abs( side[ k ] ) ) ) { best[ k ] = Math.min( d, best[ k ] ); out[ k ] = i; side[ k ] = s; }

		}
		let m = - 1; for ( let k = 0; k < this.parts; k ++ ) if ( out[ k ] >= 0 && ( m < 0 || best[ k ] < best[ m ] - 1e-5 ) ) m = k; if ( m < 0 ) return null;
		let d = side[ m ] < 0 ? - best[ m ] : best[ m ], i = out[ m ]; if ( d < 0 ) for ( let k = 1; k < this.parts; k ++ ) if ( k !== m && out[ k ] >= 0 && side[ k ] < d && - side[ k ] > best[ k ] * 0.985 ) { d = side[ k ]; i = out[ k ]; } // straight under the cushion's own face
		return { d, name: this.name[ i ], n: V().fromArray( n, i * 3 ) };

	}

}

/** { region: { d: closest signed distance in mm, area: share of the points within 8 mm, on, floor: height of the lowest point in mm } } at this moment of the movement. */
export function contacts( e, p, { most = 420, solve = true } = {} ) {

	if ( solve ) e.solve( { p } ); const h = e.h; h.commit( 0, 0 ); const by = h.touchPoints ??= points( h, most ), box = new THREE.Box3(); h.pose.p.forEach( ( v ) => box.expandByPoint( v ) ); box.expandByScalar( 0.25 ); const S = new Solid( e.m, box ), v = V(), out = {};
	for ( const r in by ) { const o = out[ r ] = { d: 99, area: 0, on: '', floor: 1e4 }; let c = 0; for ( const [ m, i ] of by[ r ] ) { m.getVertexPosition( i, v ); if ( v.y * 1000 < o.floor ) o.floor = v.y * 1000; const k = S.at( v ), d = Math.min( k?.d ?? 99, v.y ), n = k && k.d <= v.y ? k.name : 'floor'; if ( d < 0.008 ) c ++; if ( d * 1000 < o.d ) { o.d = d * 1000; o.on = n; } } o.area = c / by[ r ].length; }
	return out;

}

/** Points about 4 mm apart all over each held thing, in its own frame: x, y, z in a row. */
export function samples( e, held ) { const root = e.m, P = V(), A = V(), B = V(), C = V(); return held.map( ( h ) => { root.updateMatrixWorld( true ); const inv = h.matrixWorld.clone().invert(), out = [], m = new THREE.Matrix4(), im = new THREE.Matrix4(), seen = new Set(); h.traverseVisible( ( o ) => { if ( ! o.isMesh || ! o.geometry?.attributes.position ) return; const a = o.geometry.attributes.position, ix = o.geometry.index, n = ix ? ix.count : a.count; for ( let k = 0; k < ( o.isInstancedMesh ? o.count : 1 ); k ++ ) { m.copy( inv ).multiply( o.matrixWorld ); if ( o.isInstancedMesh ) { o.getMatrixAt( k, im ); m.multiply( im ); } for ( let i = 0; i < n; i += 3 ) { const q = [ A, B, C ]; q.forEach( ( v, j ) => v.fromBufferAttribute( a, ix ? ix.getX( i + j ) : i + j ).applyMatrix4( m ) ); for ( let j = 0; j < 3; j ++ ) { const s = q[ j ], t = q[ ( j + 1 ) % 3 ], l = s.distanceTo( t ), c = Math.max( 1, Math.ceil( l / 0.004 ) ); for ( let r = 0; r < c; r ++ ) { P.lerpVectors( s, t, r / c ); const key = `${ Math.round( P.x * 250 ) },${ Math.round( P.y * 250 ) },${ Math.round( P.z * 250 ) }`; if ( ! seen.has( key ) ) { seen.add( key ); out.push( P.x, P.y, P.z ); } } } } } } ); return out; } ); }
/** Steel through steel: a bar, dumbbell or kettlebell in the hands must never pass through the rack, the bench, the floor or its twin. Walks along every edge of what is carried. Returns what it meets, at moments p. */
export function clashes( e, at = [ 0, 0.25, 0.5, 0.75, 1 ] ) {

	const held = [], bad = new Map(), P = V(); e.m?.traverse( ( o ) => { if ( o.userData.free ) held.push( o ); } ); if ( ! held.length ) return [];
	const root = e.m, under = ( o, l ) => { for ( ; o; o = o.parent ) if ( l.includes( o ) ) return true; return false; }, view = ( f ) => ( { updateMatrixWorld: () => root.updateMatrixWorld( true ), traverseVisible: ( g ) => root.traverseVisible( ( o ) => { if ( o.isMesh && f( o ) ) g( o ); } ) } );
	const pts = samples( e, held );
	let still, moving = held.length > 1; for ( const p of at ) { e.solve( { p } ); root.updateMatrixWorld( true ); const box = new THREE.Box3(); held.forEach( ( h ) => box.expandByObject( h ) ); box.expandByScalar( 0.06 ); still = new Solid( view( ( o ) => ! under( o, held ) ), box ); held.forEach( ( h, k ) => { const twin = moving ? new Solid( view( ( o ) => under( o, held.filter( ( x ) => x !== h ) ) ), box ) : null, l = pts[ k ]; for ( let i = 0; i < l.length; i += 3 ) { P.set( l[ i ], l[ i + 1 ], l[ i + 2 ] ).applyMatrix4( h.matrixWorld ); if ( P.y < - 0.004 ) { bad.set( `floor @${ p }`, 1 ); continue; } for ( const s of [ still, twin ] ) { const c = s?.at( P ); if ( c && c.d < 0.0015 && c.d > - 0.03 ) bad.set( `${ s === twin ? 'its twin' : c.name } @${ p }`, 1 ); } } } ); }
	return [ ...bad.keys() ].map( ( k ) => `steel through ${ k }` );

}

/** An arm through the body: no point of the bone from the middle of the upper arm to the wrist may lie inside the shirt. Returns the worst place of each arm. */
export function armsInside( e, at = [ 0, 0.25, 0.5, 0.75, 1 ] ) {

	const h = e.h, P = h.pose, sh = h.meshes.crew?.visible ? h.meshes.crew : h.meshes.tank, g = sh.geometry.attributes.position, r = P.r( 'spine01' ), low = P.r( 'spine05' ).y, H = 6, W = 20, out = [];
	const ring = sh.userData.ring ??= Array.from( { length: H * W }, ( _, j ) => { const y = low + ( r.y - low ) * ( Math.floor( j / W ) / ( H - 1 ) ), t = j % W / W * Math.PI * 2; let b = - 1, d = 9; for ( let i = 0; i < g.count; i ++ ) { const X = g.getX( i ), Z = g.getZ( i ) - r.z; if ( Math.abs( X ) > 0.17 || Math.abs( g.getY( i ) - y ) > 0.02 ) continue; const a = Math.atan2( X, Z ) - t, q = Math.abs( Math.atan2( Math.sin( a ), Math.cos( a ) ) ); if ( q < d ) { d = q; b = i; } } return d < 0.2 ? b : - 1; } ).filter( ( i ) => i >= 0 );
	const A = V(), B = V(), o = V(), v = V(), q = V(), worst = {}; for ( const p of at ) {

		e.solve( { p } ); h.commit( 0, 0 ); A.copy( P.at( 'spine05' ) ); B.copy( P.at( 'spine01' ) ).sub( A ); const L = B.length(), n = B.clone().divideScalar( L );
		const pts = ring.map( ( i ) => { sh.getVertexPosition( i, v ); const t = v.clone().sub( A ).dot( n ), d = v.clone().sub( A ).addScaledVector( n, - t ), l = d.length(); return { t, d: d.divideScalar( l ), l }; } );
		for ( const s of [ 'L', 'R' ] ) for ( const [ a, b, f ] of [ [ 'upperarm01', 'lowerarm01', 0.5 ], [ 'lowerarm01', 'wrist', 0 ] ] ) for ( let k = 0; k <= 8; k ++ ) {

			o.lerpVectors( P.at( `${ a }.${ s }` ), P.at( `${ b }.${ s }` ), f + ( 1 - f ) * k / 8 ); q.copy( o ).sub( A ); const t = q.dot( n ); if ( t < 0 || t > L ) continue; q.addScaledVector( n, - t ); const l = q.length(); q.divideScalar( l ); let w = 0, sum = 0; for ( const c of pts ) { const u = Math.exp( - ( ( ( c.t - t ) / 0.05 ) ** 2 ) - 12 * ( 1 - q.dot( c.d ) ) ); w += u; sum += u * c.l; }
			const deep = ( sum / w - l ) * 1000; if ( deep > ( worst[ s ]?.deep ?? 12 ) ) worst[ s ] = { deep, p };

		}

	}
	for ( const s in worst ) out.push( `arm${ s } ${ worst[ s ].deep.toFixed( 0 ) } mm inside the trunk @${ worst[ s ].p }` ); return out;

}
