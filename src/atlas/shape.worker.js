// The slow arithmetic of correct.js and muscles.js, away from the picture. Talks to shaper.js.
import * as THREE from 'three';
import { Correctives } from './correct.js';
import { MuscleMap } from './muscles.js';

let fix, map, newest = 0;
const attr = ( [ a, size, norm ] ) => new THREE.BufferAttribute( a, size, norm );
/** Just enough of a person and an editor for the two classes to work on. */
export function stand( { who, names, map: rows, meshes, n, tri, r0, body } ) {

	const ix = Object.fromEntries( names.map( ( k, i ) => [ k, i ] ) ), h = { who, body: {}, pose: { names, ix, r: ( k ) => h.at[ ix[ k ] ] }, meshes: Object.fromEntries( Object.entries( meshes ).map( ( [ k, g ] ) => [ k, { geometry: { userData: { loose: g.loose, soft: g.soft }, index: { array: g.index }, attributes: { position: { array: g.position }, skinIndex: attr( g.skinIndex ), skinWeight: attr( g.skinWeight ) } } } ] ) ) }, e = { h, n, tri, r0, map: rows };
	dress( e, body ); return e;

}
/** Another body shape: joints, surface and clothes where they are now. */
export function dress( e, { rest, height, values, rows, cloth } ) { e.h.at = Array.from( { length: rest.length / 3 }, ( _, i ) => new THREE.Vector3( ...rest.subarray( i * 3, i * 3 + 3 ) ) ); e.h.body.height = height; e.values = values; e.rows = rows; for ( const k in cloth ) e.h.meshes[ k ].geometry.attributes.position.array = cloth[ k ]; }

if ( typeof DedicatedWorkerGlobalScope !== 'undefined' ) onmessage = async ( { data: d } ) => {

	try {

		if ( d.stand ) { fix = new Correctives( stand( d.stand ) ); map = new MuscleMap( fix ); postMessage( { id: d.id } ); return; }
		newest = d.id; if ( d.body ) dress( fix.e, d.body ); if ( d.names ) { const ch = map.channels( d.names ); postMessage( { id: d.id, channels: ch }, ch.flat().map( ( a ) => a.buffer ) ); }
		const task = Correctives.pick( d.raw ), out = await fix.work( task, () => newest !== d.id ); postMessage( { id: d.id, out, marks: task.marks }, out ? out.flat( 2 ).map( ( a ) => a.buffer ) : [] );

	} catch ( e ) { postMessage( { id: d.id, error: e.message } ); }

};
