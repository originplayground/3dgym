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
