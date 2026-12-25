// Asks the worker for a movement's muscle, crease and cloth shapes and puts them on the body. Without workers the same arithmetic runs here, in small steps.
import { Correctives, isPiece } from './correct.js';
import { MuscleMap } from './muscles.js';
import { stand, dress } from './shape.worker.js';

const nap = () => new Promise( ( r ) => setTimeout( r ) );
/** What is drawn of a person that moves with muscle or cloth. The face and scalp keep plain skinning. */
export const piecesOf = ( h ) => Object.keys( h.meshes ).filter( ( k ) => isPiece( k ) && k !== 'head' ).map( ( k ) => ( { k, m: h.meshes[ k ], g: h.meshes[ k ].geometry, count: h.meshes[ k ].geometry.attributes.position.count } ) );

export class Shaper {

	/** Before the first picture: room on the meshes, so that the shaders are built once. */
	constructor( h, own = { h } ) { this.h = h; this.own = own; this.pieces = piecesOf( h ); Correctives.install( this.own, this.pieces, Correctives.blank( this.pieces ) ); h.ease = 0; this.n = 0; this.wait = new Map(); this.memo = new Map(); }

	/** The editor knows the undressed surface; it may arrive after the first picture. */
	edit( ed ) {

		this.ed = ed; for ( const k in this.own ) if ( k !== 'h' ) ed[ k ] = this.own[ k ]; const h = this.h, meshes = {}; for ( const k of Object.keys( ed.map ) ) { const m = h.meshes[ k ]; if ( ! m || ! isPiece( k ) ) continue; const a = m.geometry.attributes, f = ( q ) => [ q.array, q.itemSize, q.normalized ]; meshes[ k ] = { position: a.position.array, index: m.geometry.index.array, skinIndex: f( a.skinIndex ), skinWeight: f( a.skinWeight ), loose: m.geometry.userData.loose, soft: m.geometry.userData.soft }; }
		this.order = Object.keys( ed.map ).filter( ( k ) => meshes[ k ] && k !== 'head' ); this.set = { who: h.who, names: h.pose.names, map: Object.fromEntries( Object.entries( ed.map ).filter( ( [ k ] ) => meshes[ k ] ) ), meshes, n: ed.n, tri: ed.tri, r0: ed.r0, body: this.body() };
		try { const w = this.w = new Worker( new URL( './shape.worker.js', import.meta.url ), { type: 'module' } ); w.onmessage = ( { data } ) => this.wait.get( data.id )?.( data ); w.onerror = () => this.alone(); w.postMessage( { id: 0, stand: this.set } ); } catch { this.alone(); }

	}
	/** The clothes were changed: nothing worked out for the old ones is of use. */
	refit() { this.wait.clear(); this.w?.terminate(); const s = new Shaper( this.h, this.ed ); s.edit( this.ed ); return s; }
	/** No worker here (a host may forbid them): carry on without. */
	alone() { this.w?.terminate(); this.w = null; const late = [ ...this.wait.values() ]; this.wait.clear(); for ( const f of late ) f( { error: 'no worker' } ); }
	body() { const e = this.ed, h = this.h; this.sig = JSON.stringify( e.values ); return { rest: Float32Array.from( h.pose.rest.flatMap( ( v ) => v.toArray() ) ), height: h.body.height, values: e.values, rows: e.rows.slice(), cloth: Object.fromEntries( this.pieces.filter( ( p ) => p.k !== 'body' ).map( ( p ) => [ p.k, p.g.attributes.position.array.slice() ] ) ) }; }

	/** Shapes for a movement. lit( channels ) as soon as the muscles are laid out. Resolves true once the shapes are on. */
	async run( id, move, { muscles, names, stop, lit } ) {

		const at = JSON.stringify( this.ed.values ), key = `${ id }|${ at }`, had = this.memo.get( key ); let ch, out, marks;
		if ( had ) { ( { ch, out, marks } = had ); lit?.( ch ); } else {

			const raw = await Correctives.gather( move, muscles, stop, nap ); if ( ! raw ) return false; const body = at !== this.sig ? this.body() : undefined; const got = this.w && await this.ask( { raw, names, body }, lit ); if ( stop() ) return false;
			if ( got && ! got.error ) ( { ch, out, marks } = got ); else { const task = Correctives.pick( raw ); marks = task.marks; if ( ! this.fix ) { this.fix = new Correctives( stand( { ...this.set, body: this.body() } ) ); this.map = new MuscleMap( this.fix ); } else dress( this.fix.e, this.body() ); await nap(); ch = this.sort( this.map.channels( names ) ); lit?.( ch ); out = this.sort( await this.fix.work( task, stop ) ); }
			if ( ! out || stop() ) return false; this.memo.set( key, { ch, out, marks } ); if ( this.memo.size > 5 ) this.memo.delete( this.memo.keys().next().value );

		}
		this.h.marks = marks; for ( let i = 0; i < this.pieces.length; i ++ ) { if ( stop() ) return false; Correctives.install( this.ed, this.pieces, out.map( ( o, k ) => k === i ? o : null ) ); await nap(); } return true;

	}
	/** In the order of this.pieces. */
	sort( list ) { return list && this.pieces.map( ( p ) => list[ this.order.indexOf( p.k ) ] ); }
	ask( msg, lit ) { const id = ++ this.n; return new Promise( ( done ) => { let ch; this.wait.set( id, ( d ) => { if ( d.channels ) { ch = this.sort( d.channels ); lit?.( ch ); return; } this.wait.delete( id ); done( { ch, out: this.sort( d.out ), marks: d.marks, error: d.error } ); } ); this.w.postMessage( { id, ...msg } ); } ); }

}
