// Live editing. Sliders move the MakeHuman base mesh and its joints; every visible surface (skin, kit, lashes, hair roots) is a known mix
// of base vertices, so it all follows, and the lift is solved again on the machine for the new proportions.
import { fetchPack } from './pack.js';
import * as THREE from 'three';

const T = { uint8: Uint8Array, int8: Int8Array, uint16: Uint16Array, int16: Int16Array, uint32: Uint32Array, float32: Float32Array };
const FILES = import.meta.glob( [ './assets/*.pk', '!./assets/*-studio.pk' ], { query: '?url', import: 'default', eager: true } );

async function container( name, over ) {

	const b = over ?? await fetchPack( FILES[ `./assets/${ name }.pk` ] ), n = new DataView( b ).getUint32( 0, true );
	return { h: JSON.parse( new TextDecoder().decode( new Uint8Array( b, 4, n ) ) ), get: ( [ t, o, c ] ) => new T[ t ]( b, 4 + n + o, c ) };

}

export class Editor {

	static async load( human, over = {} ) { const e = new Editor(); e.h = human; e.over = over; e.init( await container( `${ human.who }-edit`, over.edit ) ); return e; }

	init( { h, get } ) {

		const H = this.h; this.packs = {}; this.values = {}; this.count = get( h.rows.count ); this.index = get( h.rows.index ); this.weight = get( h.rows.weight ); this.tri = get( h.skin ); this.base = get( h.base ); this.faces = get( h.faces );
		this.map = Object.fromEntries( Object.entries( h.map ).map( ( [ k, v ] ) => [ k, get( v ) ] ) ); this.probe = h.probe; this.girths = Object.fromEntries( Object.entries( h.girth ).map( ( [ k, [ a, b ] ] ) => [ k, [ get( a ), get( b ) ] ] ) );
		this.sliders = h.sliders.map( ( s ) => ( { ...s, ends: s.ends.map( ( e ) => ( { scale: e.scale, index: get( e.index ), delta: get( e.delta ), joints: get( e.joints ) } ) ) } ) ); this.by = Object.fromEntries( this.sliders.map( ( s ) => [ s.key, s ] ) );
		this.n = h.rows.n; this.d = new Float32Array( this.base.length ); this.rows = new Float32Array( this.n * 3 ); this.joint = h.joints.map( ( n ) => H.pose.ix[ n ] ); this.jd = new Float32Array( h.joints.length * 3 );
		this.rest0 = H.pose.rest.map( ( v ) => v.clone() ); this.fit0 = { ...H.body };
		this.meshes = Object.entries( this.map ).filter( ( [ k ] ) => k !== 'hair' && H.meshes[ k ] ).map( ( [ k, map ] ) => { const g = H.meshes[ k ].geometry; return { k, map, g, p0: g.attributes.position.array.slice(), n0: g.attributes.normal.array.slice(), skin: ! /eyes|cornea|teeth|tongue|lashes|brows/.test( k ) }; } );
		this.rigid = [ 'shoe', 'hoops', 'shield' ].filter( ( k ) => H.meshes[ k ] ).map( ( k ) => { const g = H.meshes[ k ].geometry; return { k, g, p0: g.attributes.position.array.slice() }; } );
		// undressed base surface for the normals: rows positions at rest
		this.r0 = new Float32Array( this.n * 3 ); this.mix( this.base, this.r0 ); this.nr0 = this.normals( this.r0 ); const u = H.meshes.eyes.material.userData.uniforms; this.eye = [ [ u.uL, u.uL.value.clone(), 'eye.L' ], [ u.uR, u.uR.value.clone(), 'eye.R' ] ];

	}

	/** rows = R * base values */
	mix( src, out ) {

		const { count, index, weight, n } = this; let k = 0;
		for ( let i = 0; i < n; i ++ ) { let x = 0, y = 0, z = 0; for ( const e = k + count[ i ]; k < e; k ++ ) { const j = index[ k ] * 3, w = weight[ k ]; x += src[ j ] * w; y += src[ j + 1 ] * w; z += src[ j + 2 ] * w; } out[ i * 3 ] = x / 16384; out[ i * 3 + 1 ] = y / 16384; out[ i * 3 + 2 ] = z / 16384; }

	}

	normals( p ) {

		const n = new Float32Array( p.length ), t = this.tri;
		for ( let i = 0; i < t.length; i += 3 ) { const a = t[ i ] * 3, b = t[ i + 1 ] * 3, c = t[ i + 2 ] * 3, ux = p[ b ] - p[ a ], uy = p[ b + 1 ] - p[ a + 1 ], uz = p[ b + 2 ] - p[ a + 2 ], vx = p[ c ] - p[ a ], vy = p[ c + 1 ] - p[ a + 1 ], vz = p[ c + 2 ] - p[ a + 2 ], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for ( const q of [ a, b, c ] ) { n[ q ] += x; n[ q + 1 ] += y; n[ q + 2 ] += z; } }
		for ( let i = 0; i < n.length; i += 3 ) { const l = Math.hypot( n[ i ], n[ i + 1 ], n[ i + 2 ] ) || 1; n[ i ] /= l; n[ i + 1 ] /= l; n[ i + 2 ] /= l; } return n;

	}

	/** Set the whole body from { key: -1..1 }. Returns true when anything moved. */
	set( values ) {

		const v = {}; for ( const s of this.sliders ) { const x = THREE.MathUtils.clamp( Number( values[ s.key ] ) || 0, - 1, 1 ); if ( Math.abs( x ) > 1e-3 ) v[ s.key ] = x; }
		if ( JSON.stringify( v ) === JSON.stringify( this.values ) ) return false; this.values = v;
		const { d, jd, rows, h } = this; d.fill( 0 ); jd.fill( 0 );
		for ( const [ k, x ] of Object.entries( v ) ) { const e = this.by[ k ].ends[ x < 0 ? 0 : 1 ], a = Math.abs( x ), s = e.scale * a; for ( let i = 0; i < e.index.length; i ++ ) { const j = e.index[ i ] * 3; d[ j ] += e.delta[ i * 3 ] * s; d[ j + 1 ] += e.delta[ i * 3 + 1 ] * s; d[ j + 2 ] += e.delta[ i * 3 + 2 ] * s; } for ( let i = 0; i < jd.length; i ++ ) jd[ i ] += e.joints[ i ] * a; }
		this.mix( d, rows ); const p = this.r0.slice(); for ( let i = 0; i < p.length; i ++ ) p[ i ] += rows[ i ]; const nr = this.normals( p ), n0 = this.nr0;
		for ( const m of this.meshes ) {

			const P = m.g.attributes.position, N = m.g.attributes.normal, a = P.array, b = N.array;
			for ( let i = 0; i < m.map.length; i ++ ) { const r = m.map[ i ] * 3, q = i * 3; for ( let c = 0; c < 3; c ++ ) a[ q + c ] = m.p0[ q + c ] + rows[ r + c ]; if ( ! m.skin ) continue; const x = m.n0[ q ] + nr[ r ] - n0[ r ], y = m.n0[ q + 1 ] + nr[ r + 1 ] - n0[ r + 1 ], z = m.n0[ q + 2 ] + nr[ r + 2 ] - n0[ r + 2 ], l = Math.hypot( x, y, z ) || 1; b[ q ] = x / l; b[ q + 1 ] = y / l; b[ q + 2 ] = z / l; }
			P.needsUpdate = N.needsUpdate = true;

		}

		const J = ( n ) => h.pose.ix[ n ], off = ( n ) => { const i = this.joint.indexOf( J( n ) ) * 3; return [ jd[ i ], jd[ i + 1 ], jd[ i + 2 ] ]; }, fl = off( 'foot.L' ), fr = off( 'foot.R' ), hd = off( 'head' );
		const size = [ 'L', 'R' ].map( ( x ) => { const a = this.rest0[ J( `foot.${ x }` ) ], b = this.rest0[ J( `toe1-1.${ x }` ) ], u = off( `foot.${ x }` ), w = off( `toe1-1.${ x }` ); return [ a, Math.hypot( b.x + w[ 0 ] - a.x - u[ 0 ], b.y + w[ 1 ] - a.y - u[ 1 ], b.z + w[ 2 ] - a.z - u[ 2 ] ) / a.distanceTo( b ) ]; } );
		for ( const m of this.rigid ) { // shoes come in sizes: scaled about the ankle, soles on the floor

			const a = m.g.attributes.position.array, shoe = m.k === 'shoe';
			for ( let i = 0; i < a.length; i += 3 ) { const L = m.p0[ i ] > 0, o = shoe ? ( L ? fl : fr ) : hd, [ c, k ] = shoe ? size[ L ? 0 : 1 ] : [ null, 1 ]; if ( shoe ) { a[ i ] = c.x + ( m.p0[ i ] - c.x ) * k + o[ 0 ]; a[ i + 1 ] = m.p0[ i + 1 ] * k; a[ i + 2 ] = c.z + ( m.p0[ i + 2 ] - c.z ) * k + o[ 2 ]; } else for ( let q = 0; q < 3; q ++ ) a[ i + q ] = m.p0[ i + q ] + o[ q ]; }
			m.g.attributes.position.needsUpdate = true;

		}
		for ( const [ u, c, n ] of this.eye ) u.value.copy( c ).add( new THREE.Vector3( ...off( n ) ) );
		h.hair?.reshape?.( this.map.hair, rows, hd );
		// skeleton: new rest pose, new inverse binds
		this.joint.forEach( ( i, k ) => h.pose.rest[ i ].copy( this.rest0[ i ] ).add( new THREE.Vector3( jd[ k * 3 ], jd[ k * 3 + 1 ], jd[ k * 3 + 2 ] ) ) ); h.rebind();
		const fit = ( k, scale = 1 ) => { const [ i, dir, j ] = this.probe[ k ]; return ( ( d[ i * 3 ] - jd[ j * 3 ] ) * dir[ 0 ] + ( d[ i * 3 + 1 ] - jd[ j * 3 + 1 ] ) * dir[ 1 ] + ( d[ i * 3 + 2 ] - jd[ j * 3 + 2 ] ) * dir[ 2 ] ) * scale; };
		Object.assign( h.body, { upperBack: this.fit0.upperBack + fit( 'upperBack' ), thigh: this.fit0.thigh + fit( 'thigh' ), height: h.pose.r( 'head' ).y + 0.16 } ); return true;

	}

	/** Tape measure and scales, in centimetres and kilograms, from the mesh itself. */
	measure() {

		const P = ( i, c ) => this.base[ i * 3 + c ] + this.d[ i * 3 + c ], out = {}; let lo = 9, hi = - 9;
		for ( let i = 0; i < 13380; i ++ ) { const y = P( i, 1 ); if ( y < lo ) lo = y; if ( y > hi ) hi = y; } out.height = ( hi - lo ) * 100;
		for ( const [ k, [ e, t ] ] of Object.entries( this.girths ) ) { const p = Array.from( t, ( f, i ) => [ 0, 1, 2 ].map( ( c ) => P( e[ i * 2 ], c ) * ( 1 - f ) + P( e[ i * 2 + 1 ], c ) * f ) ); out[ k ] = p.reduce( ( s, a, i ) => { const b = p[ ( i + 1 ) % p.length ]; return s + Math.hypot( a[ 0 ] - b[ 0 ], a[ 1 ] - b[ 1 ], a[ 2 ] - b[ 2 ] ); }, 0 ) * 100; }
		let v = 0; const f = this.faces; for ( let i = 0; i < f.length; i += 4 ) for ( const [ a, b, c ] of [ [ f[ i ], f[ i + 1 ], f[ i + 2 ] ], [ f[ i ], f[ i + 2 ], f[ i + 3 ] ] ] ) v += P( a, 0 ) * ( P( b, 1 ) * P( c, 2 ) - P( b, 2 ) * P( c, 1 ) ) + P( a, 1 ) * ( P( b, 2 ) * P( c, 0 ) - P( b, 0 ) * P( c, 2 ) ) + P( a, 2 ) * ( P( b, 0 ) * P( c, 1 ) - P( b, 1 ) * P( c, 0 ) );
		out.mass = v / 6 * 1040; const r = ( n ) => this.h.pose.r( n ); out.shoulders = r( 'upperarm01.L' ).distanceTo( r( 'upperarm01.R' ) ) * 100; return out;

	}

	/** Take the last exercise's correctives off again. */
	bare() { const H = this.h; this.ex = null; for ( const k of Object.keys( H.morphs ) ) if ( /^c\d$/.test( k ) ) delete H.morphs[ k ]; for ( const [ n, m ] of Object.entries( H.meshes ) ) { const own = this[ `own-${ n }` ]; if ( ! own || ! m.morphTargetInfluences ) continue; const g = m.geometry, old = m.morphTargetInfluences; g.dispose(); g.morphAttributes.position = own.p.slice(); g.morphAttributes.normal = own.n.slice(); m.morphTargetDictionary = { ...own.d }; m.morphTargetInfluences = own.p.map( ( _, i ) => old[ i ] ?? 0 ); } }

	/** Swap in the correctives baked for an exercise (six shapes, so the cost on the GPU never changes). */
	async exercise( ex ) {

		if ( this.ex === ex ) return; const { h, get } = this.packs[ ex ] ??= await container( `${ this.h.who }-${ ex }`, this.over[ ex ] ); this.ex = ex; const H = this.h;
		for ( const k of Object.keys( H.morphs ) ) if ( /^c\d$/.test( k ) ) delete H.morphs[ k ];
		for ( const [ n, m ] of Object.entries( H.meshes ) ) {

			const g = m.geometry, own = this[ `own-${ n }` ] ??= { p: g.morphAttributes.position ?? [], n: g.morphAttributes.normal ?? [], d: { ...m.morphTargetDictionary }, i: m.morphTargetInfluences?.length ?? 0 }; if ( ! h[ n ] ) continue;
			const count = g.attributes.position.count, p = own.p.slice(), q = own.n.slice(), dict = { ...own.d };
			for ( const [ k, [ ix, dp, dn ] ] of Object.entries( h[ n ] ) ) { const I = get( ix ), A = get( dp ), B = get( dn ), a = new Int16Array( count * 3 ), b = new Int8Array( count * 3 ); for ( let i = 0; i < I.length; i ++ ) for ( let c = 0; c < 3; c ++ ) { a[ I[ i ] * 3 + c ] = A[ i * 3 + c ]; b[ I[ i ] * 3 + c ] = B[ i * 3 + c ]; } dict[ k ] = p.length; p.push( new THREE.BufferAttribute( a, 3, true ) ); q.push( new THREE.BufferAttribute( b, 3, true ) ); ( H.morphs[ k ] ??= [] ).push( [ m, dict[ k ] ] ); }
			const old = m.morphTargetInfluences ?? []; g.dispose(); g.morphAttributes.position = p; g.morphAttributes.normal = q; g.morphTargetsRelative = true; m.morphTargetDictionary = dict; m.morphTargetInfluences = p.map( ( _, i ) => i < own.i ? old[ i ] ?? 0 : 0 );

		}

	}

}
