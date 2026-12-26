// Live editing. Sliders move the MakeHuman base mesh and its joints; every visible surface (skin, kit, lashes, hair roots) is a known mix
// of base vertices, so it all follows, and the lift is solved again on the machine for the new proportions.
import { fetchPack } from './pack.js';
import * as THREE from 'three';
import { Tailor, RACKS, SLOT, cutOr } from './tailor.js';
import { open, shoeOr } from './shoes.js';

const T = { uint8: Uint8Array, int8: Int8Array, uint16: Uint16Array, int16: Int16Array, uint32: Uint32Array, float32: Float32Array };
const FILES = import.meta.glob( [ './assets/*.pk', '!./assets/*-studio.pk' ], { query: '?url', import: 'default', eager: true } );

export const unpackBin = ( name ) => container( name );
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
		this.r0 = new Float32Array( this.n * 3 ); this.mix( this.base, this.r0 ); this.nr0 = this.normals( this.r0 ); const u = H.meshes.eyes.material.userData.uniforms; this.eye = [ [ u.uL, u.uL.value.clone(), 'eye.L' ], [ u.uR, u.uR.value.clone(), 'eye.R' ] ]; this.sheathe();

	}

	/** Put on other shoes. The foot is set the way the shoe holds it: raised by the sole, heel up by its drop. Returns true when they are other ones. */
	async wear( key ) {

		key = shoeOr( key ); const H = this.h, was = this.shod ?? 'barefoot'; this.want = key; if ( key === was ) return false; this.shoes ??= {}; const own = this.rigid.find( ( r ) => r.k === 'shoe' ); this.shoes.barefoot ??= { geometry: own.g, p0: own.p0, ...H.shoe };
		const S = this.shoes[ key ] ??= open( await container( `${ H.who }-shoe-${ key }`, this.over[ `shoe-${ key }` ] ), H.pose.ix ); if ( this.want !== key ) return false; // something else was chosen meanwhile
		if ( S.geometry ) { own.g = H.meshes.shoe.geometry = S.geometry; own.p0 = S.p0 ??= S.geometry.attributes.position.array.slice(); } H.meshes.shoe.visible = !! S.geometry; H.shoe = { ...S, key }; this.last = S.rows ? { ...S, joint: S.bones.map( ( n ) => H.pose.ix[ n ] ) } : null; this.shod = key; this.ex = null; H.soles = H.touchPoints = null;
		const v = this.values; this.values = {}; this.again = true; this.set( v ); this.again = false; return true;

	}

	/** Where the collar of the shoe is, seen from the ankle: skin below it is not drawn. */
	covered( T ) {

		const F = new Float32Array( this.n ).fill( - 0.05 ), H = this.h, S = this.rigid.find( ( r ) => r.k === 'shoe' ); if ( ! H.meshes.shoe.visible || H.glass ) return F; const f = S.g.attributes._field, a = this.rest0[ H.pose.ix[ 'foot.L' ] ], B = 24, rim = new Float32Array( B ), lift = this.last?.lift ?? 0, at = ( x, z ) => ( Math.floor( ( Math.atan2( x - a.x, z - a.z ) / ( 2 * Math.PI ) + 1 ) * B ) ) % B;
		for ( let i = 0; i < f.count; i ++ ) if ( f.getZ( i ) < 0.5 && S.p0[ i * 3 ] > 0 ) { const b = at( S.p0[ i * 3 ], S.p0[ i * 3 + 2 ] ); rim[ b ] = Math.max( rim[ b ], S.p0[ i * 3 + 1 ] - lift ); }
		for ( let r = 0; r < this.n; r ++ ) { if ( T.foot[ r ] < 0.4 ) continue; const x = Math.abs( T.P[ r * 3 ] ), b = at( x, T.P[ r * 3 + 2 ] ), y = T.P[ r * 3 + 1 ]; F[ r ] = Math.max( - 0.05, Math.min( rim[ b ], rim[ ( b + 1 ) % B ], rim[ ( b + B - 1 ) % B ] ) + 0.004 - y ); } return F;

	}

	/** The part of the sock that is down inside the shoe is left out: cloth and upper lie closer together than either is thick. */
	sheathe() {

		const { socks: k, shoe: b } = this.h.meshes, g = k.geometry, whole = g.userData.whole ??= g.index.array.slice(); if ( ! b.visible ) { if ( g.index.count !== whole.length ) g.setIndex( new THREE.BufferAttribute( whole, 1 ) ); return; }
		const p = g.attributes.position, q = b.geometry.attributes.position, f = b.geometry.attributes._field, B = 24, rim = new Float32Array( B ), a = this.h.pose.r( 'foot.L' ), at = ( x, z ) => Math.floor( ( Math.atan2( x - a.x, z - a.z ) / ( 2 * Math.PI ) + 1 ) * B ) % B;
		for ( let i = 0; i < q.count; i ++ ) if ( f.getZ( i ) < 0.5 && q.getX( i ) > 0 ) { const c = at( q.getX( i ), q.getZ( i ) ); rim[ c ] = Math.max( rim[ c ], q.getY( i ) ); } const low = rim.map( ( v, c ) => Math.min( v, rim[ ( c + 1 ) % B ], rim[ ( c + B - 1 ) % B ] ) );
		const inside = ( i ) => p.getY( i ) < low[ at( Math.abs( p.getX( i ) ), p.getZ( i ) ) ] - 0.006, out = []; for ( let i = 0; i < whole.length; i += 3 ) if ( ! ( inside( whole[ i ] ) && inside( whole[ i + 1 ] ) && inside( whole[ i + 2 ] ) ) ) out.push( whole[ i ], whole[ i + 1 ], whole[ i + 2 ] ); g.setIndex( out );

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

	/** Put on garments: { topCut, bottomCut, sockCut, topFit, bottomFit }. Returns true when the clothes are other ones, so that whoever holds their geometry looks again. */
	dress( look = {} ) {

		const H = this.h, slots = SLOT[ H.who ], want = Object.fromEntries( Object.keys( slots ).map( ( s ) => { const k = cutOr( s, H.who, look[ s ] ), f = RACKS[ s ][ k ].ease && s !== 'sockCut' ? Math.round( ( look[ s === 'topCut' ? 'topFit' : 'bottomFit' ] ?? 1 ) * 20 ) / 20 : 1; return [ s, `${ k }/${ f }` ]; } ) ), shoe = `${ this.shod ?? 'barefoot' }${ H.glass ? '*' : '' }`, sig = JSON.stringify( [ want, shoe ] ); if ( sig === ( this.worn ?? JSON.stringify( [ Object.fromEntries( Object.keys( slots ).map( ( s ) => [ s, 'own/1' ] ) ), 'barefoot' ] ) ) ) return false; const reclad = JSON.stringify( want ) !== JSON.stringify( this.wornBy ?? Object.fromEntries( Object.keys( slots ).map( ( s ) => [ s, 'own/1' ] ) ) );
		const T = this.tailor ??= new Tailor( this ), was = this.wornBy ?? {}, fields = this.fields ??= {}; this.stock ??= Object.fromEntries( Object.values( slots ).map( ( k ) => { const e = this.meshes.find( ( m ) => m.k === k ), F = new Float32Array( this.n ).fill( - 0.05 ), f = e.g.attributes._field, map = this.map[ k ], all = new Float32Array( this.n ), { Q: r0, M: nr0 } = T; for ( let i = 0; i < map.length; i ++ ) { const r = map[ i ], o = r * 3; F[ r ] = Math.max( F[ r ], f.getX( i ) ); all[ r ] = Math.max( 0, ( e.p0[ i * 3 ] - r0[ o ] ) * nr0[ o ] + ( e.p0[ i * 3 + 1 ] - r0[ o + 1 ] ) * nr0[ o + 1 ] + ( e.p0[ i * 3 + 2 ] - r0[ o + 2 ] ) * nr0[ o + 2 ] ); } return [ k, { ...e, F, all } ]; } ) );
		const layer = ( s ) => fields[ slots[ s ] ] ?? this.stock[ slots[ s ] ], own = ( s ) => want[ s ].startsWith( 'own/' ); // tops hang over what is round the hips
		for ( const [ s, k ] of Object.entries( slots ) ) {

			const turn = s === 'topCut' ? 'bottomCut' : s === 'bottomCut' ? 'topCut' : 'bottomCut'; if ( was[ s ] === want[ s ] && ( own( s ) || was[ turn ] === want[ turn ] ) || ! was[ s ] && own( s ) ) continue; const m = H.meshes[ k ], [ key, fit ] = want[ s ].split( '/' ), i = this.meshes.findIndex( ( q ) => q.k === k ), old = m.geometry; let e = this.stock[ k ], F = e.F;
			if ( key !== 'own' ) { T.bound = [ 'topCut', 'bottomCut' ].every( ( q ) => RACKS[ q ][ want[ q ].split( '/' )[ 0 ] ].bind ); /* a close tank goes inside close shorts: a hem over the hip would crumple where the hip folds */ T.under = s === 'topCut' && own( 'bottomCut' ) ? this.stock[ slots.bottomCut ].all : null; T.over = s === 'sockCut' ? layer( 'bottomCut' ).F : s === 'bottomCut' && ( ! own( 'topCut' ) || H.who === 'male' ) ? layer( 'topCut' ).all : null; T.overF = s === 'bottomCut' && T.over && layer( 'topCut' ).F; T.tuck = ! own( 'topCut' ) && ! RACKS.topCut[ want.topCut.split( '/' )[ 0 ] ].ease && RACKS[ s ][ key ].ease || s === 'bottomCut' && T.bound; const c = T.cut( s, key, + fit ), g = new THREE.BufferGeometry(), a = ( n, v, size ) => g.setAttribute( n, new THREE.BufferAttribute( v, size ) ); g.setIndex( c.index ); a( 'position', c.position, 3 ); a( 'normal', c.normal, 3 ); a( 'uv', new Float32Array( c.map.length * 2 ), 2 ); a( '_field', c.field, 4 ); a( '_panel', c.panel, 4 ); a( '_ao', c.ao, 1 ); a( 'skinIndex', c.skinIndex, 4 ); a( 'skinWeight', c.skinWeight, 4 ); e = { k, map: c.map, g, p0: c.position.slice(), n0: c.normal.slice(), skin: true }; F = c.F; e.all = c.all; g.userData = { off: c.off, thick: c.thick, loose: c.loose, soft: c.soft, cut: key }; }
			this.meshes[ i ] = e; this.map[ k ] = e.map; m.geometry = e.g; m.morphTargetDictionary = {}; m.morphTargetInfluences = []; delete this[ `own-${ k }` ]; for ( const c in H.morphs ) H.morphs[ c ] = H.morphs[ c ].filter( ( [ q ] ) => q !== m ); if ( key === 'own' ) { e.g.morphAttributes = {}; } if ( old !== this.stock[ k ].g && old !== e.g ) old.dispose(); fields[ k ] = { F, all: e.all, roomy: key !== 'own' && RACKS[ s ][ key ].ease ? 0.045 : key !== 'own' && RACKS[ s ][ key ].bind ? 0.003 : 0 };

		}
		for ( const k of Object.values( slots ) ) fields[ k ] ??= { F: this.stock[ k ].F, all: this.stock[ k ].all, roomy: 0 }; const bare = Object.values( slots ).every( ( k ) => this.map[ k ] === this.stock[ k ].map ), plain = bare && shoe === 'barefoot', socks = H.meshes.socks; socks.visible = ! want.sockCut.startsWith( 'none/' ) && ! H.glass && ! ( this.shod === 'bare' && want.sockCut.startsWith( 'own/' ) ); const layers = Object.keys( fields ).filter( ( q ) => q !== 'socks' || socks.visible ).map( ( q ) => fields[ q ] ); layers.push( { F: this.covered( T ), roomy: 0 } );
		for ( const k of [ 'body', 'head' ] ) { const f = H.meshes[ k ].geometry.attributes._field, own = T.skinField[ k ], map = this.map[ k ]; for ( let i = 0; i < map.length; i ++ ) { let c = - 0.05; for ( const q of layers ) c = Math.max( c, q.F[ map[ i ] ] - q.roomy ); f.setX( i, plain ? own[ i * 4 ] : Math.min( 0.05, - c ) ); } f.needsUpdate = true; } // skin well inside a garment is not drawn
		H.touchPoints = null; this.worn = sig; this.wornBy = want; this.tailored = ! bare; H.soles = null; if ( ! reclad ) { this.sheathe(); return true; } this.ex = null; const v = this.values; this.values = {}; this.again = true; this.set( v ); this.again = false; this.sheathe(); return true;

	}

	/** Set the whole body from { key: -1..1 }. Returns true when anything moved. */
	set( values ) {

		const v = {}; for ( const s of this.sliders ) { const x = THREE.MathUtils.clamp( Number( values[ s.key ] ) || 0, - 1, 1 ); if ( Math.abs( x ) > 1e-3 ) v[ s.key ] = x; }
		if ( ! this.again && JSON.stringify( v ) === JSON.stringify( this.values ) ) return false; this.values = v;
		const { d, jd, rows, h } = this; d.fill( 0 ); jd.fill( 0 );
		for ( const [ k, x ] of Object.entries( v ) ) { const e = this.by[ k ].ends[ x < 0 ? 0 : 1 ], a = Math.abs( x ), s = e.scale * a; for ( let i = 0; i < e.index.length; i ++ ) { const j = e.index[ i ] * 3; d[ j ] += e.delta[ i * 3 ] * s; d[ j + 1 ] += e.delta[ i * 3 + 1 ] * s; d[ j + 2 ] += e.delta[ i * 3 + 2 ] * s; } for ( let i = 0; i < jd.length; i ++ ) jd[ i ] += e.joints[ i ] * a; }
		this.mix( d, rows ); const last = this.last, jl = jd.slice(), J = ( n ) => h.pose.ix[ n ], own = ( n ) => { const i = this.joint.indexOf( J( n ) ) * 3; return [ jd[ i ], jd[ i + 1 ], jd[ i + 2 ] ]; };
		const size = [ 'L', 'R' ].map( ( x ) => { const a = this.rest0[ J( `foot.${ x }` ) ], b = this.rest0[ J( `toe1-1.${ x }` ) ], u = own( `foot.${ x }` ), w = own( `toe1-1.${ x }` ); return [ a, Math.hypot( b.x + w[ 0 ] - a.x - u[ 0 ], b.y + w[ 1 ] - a.y - u[ 1 ], b.z + w[ 2 ] - a.z - u[ 2 ] ) / a.distanceTo( b ) ]; } );
		const up = last ? last.lift + ( last.lift + 0.006 ) * ( ( size[ 0 ][ 1 ] + size[ 1 ][ 1 ] ) / 2 - 1 ) : 0; if ( last ) { // the foot as the shoe holds it, and the whole body raised by the sole

			for ( let i = 0; i < last.rows.length; i ++ ) for ( let c = 0; c < 3; c ++ ) rows[ last.rows[ i ] * 3 + c ] += last.delta[ i * 3 + c ] * last.scale; for ( let i = 1; i < rows.length; i += 3 ) rows[ i ] += up;
			last.joint.forEach( ( j, i ) => { const o = this.joint.indexOf( j ) * 3; for ( let c = 0; c < 3; c ++ ) jl[ o + c ] += last.joints[ i * 3 + c ] + ( c === 1 ? up : 0 ); } );

		}
		const p = this.r0.slice(); for ( let i = 0; i < p.length; i ++ ) p[ i ] += rows[ i ]; const nr = this.normals( p ), n0 = this.nr0;
		const kept = Object.values( this.stock ?? {} ).filter( ( e ) => ! this.meshes.includes( e ) ); h.fitted = Object.fromEntries( kept.map( ( e ) => [ e.k, e.g ] ) ); // the kit of the body's own cut goes on being measured when something else is worn
		for ( const m of [ ...this.meshes, ...kept ] ) {

			const P = m.g.attributes.position, N = m.g.attributes.normal, a = P.array, b = N.array;
			for ( let i = 0; i < m.map.length; i ++ ) { const r = m.map[ i ] * 3, q = i * 3; for ( let c = 0; c < 3; c ++ ) a[ q + c ] = m.p0[ q + c ] + rows[ r + c ]; if ( ! m.skin ) continue; const x = m.n0[ q ] + nr[ r ] - n0[ r ], y = m.n0[ q + 1 ] + nr[ r + 1 ] - n0[ r + 1 ], z = m.n0[ q + 2 ] + nr[ r + 2 ] - n0[ r + 2 ], l = Math.hypot( x, y, z ) || 1; b[ q ] = x / l; b[ q + 1 ] = y / l; b[ q + 2 ] = z / l; }
			P.needsUpdate = N.needsUpdate = true;

		}

		const off = ( n ) => { const i = this.joint.indexOf( J( n ) ) * 3; return [ jl[ i ], jl[ i + 1 ], jl[ i + 2 ] ]; }, fl = off( 'foot.L' ), fr = off( 'foot.R' ), hd = off( 'head' );
		for ( const m of this.rigid ) { // shoes come in sizes: scaled about the ankle, soles on the floor

			const a = m.g.attributes.position.array, shoe = m.k === 'shoe';
			for ( let i = 0; i < a.length; i += 3 ) { const L = m.p0[ i ] > 0, o = shoe ? ( L ? fl : fr ) : hd, [ c, k ] = shoe ? size[ L ? 0 : 1 ] : [ null, 1 ]; if ( shoe ) { a[ i ] = c.x + ( m.p0[ i ] - c.x ) * k + o[ 0 ]; a[ i + 1 ] = m.p0[ i + 1 ] * k; a[ i + 2 ] = c.z + ( m.p0[ i + 2 ] - c.z ) * k + o[ 2 ]; } else for ( let q = 0; q < 3; q ++ ) a[ i + q ] = m.p0[ i + q ] + o[ q ]; }
			m.g.attributes.position.needsUpdate = true;

		}
		for ( const [ u, c, n ] of this.eye ) u.value.copy( c ).add( new THREE.Vector3( ...off( n ) ) );
		h.hair?.reshape?.( this.map.hair, rows, hd );
		// skeleton: new rest pose, new inverse binds
		this.joint.forEach( ( i, k ) => h.pose.rest[ i ].copy( this.rest0[ i ] ).add( new THREE.Vector3( jl[ k * 3 ], jl[ k * 3 + 1 ], jl[ k * 3 + 2 ] ) ) ); h.rebind();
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

	/** The tailor of this body: he also knows the bones of every point of the surface. */
	cutter() { return this.tailor ??= new Tailor( this ); }
	/** The surface under the skin, depth metres in. Over the breast it is the flat muscle beneath, not the form of the skin. */
	lay( depth ) {

		const T = this.cutter(), P = T.form.slice(), n = this.n, N = this.nr0; if ( ! T.male ) { let q = [ 0, 1, 2 ].map( ( c ) => T.smooth( Float32Array.from( { length: n }, ( _, r ) => P[ r * 3 + c ] ), 150 ) ); const s1 = T.j( 'spine01' ), s3 = T.j( 'spine03' ), ss = ( a, b, x ) => { const t = Math.min( 1, Math.max( 0, ( x - a ) / ( b - a ) ) ); return t * t * ( 3 - 2 * t ); }; for ( let r = 0; r < n; r ++ ) { const o = r * 3, x = Math.abs( P[ o ] ), y = P[ o + 1 ], w = ss( 0.05, 0.6, N[ o + 2 ] ) * ss( s3[ 1 ] - 0.07, s3[ 1 ] + 0.01, y ) * ss( s1[ 1 ] + 0.07, s1[ 1 ] - 0.01, y ) * ss( 0.17, 0.12, x ) * ss( 0.5, 0.1, T.arm[ r ] ) * 0.8; for ( let c = 0; c < 3; c ++ ) P[ o + c ] += ( q[ c ][ r ] - P[ o + c ] ) * w; } }
		for ( let i = 0; i < P.length; i ++ ) P[ i ] -= N[ i ] * depth; return P;

	}
	/** One more surface that goes with the body: it follows the sliders and every exercise from here on. */
	add( k, { mesh, map, p0, n0 } ) { this.h.meshes[ k ] = mesh; this.map[ k ] = map; this.meshes.push( { k, map, g: mesh.geometry, p0, n0, skin: true } ); const v = this.values; this.values = {}; this.again = true; this.set( v ); this.again = false; }

	/** Take the last exercise's correctives off again. */
	bare() { const H = this.h; this.ex = null; for ( const k of Object.keys( H.morphs ) ) if ( /^c\d$/.test( k ) ) delete H.morphs[ k ]; for ( const [ n, m ] of Object.entries( H.meshes ) ) { const own = this[ `own-${ n }` ]; if ( ! own || ! m.morphTargetInfluences ) continue; const g = m.geometry, old = m.morphTargetInfluences; g.dispose(); g.morphAttributes.position = own.p.slice(); g.morphAttributes.normal = own.n.slice(); m.morphTargetDictionary = { ...own.d }; m.morphTargetInfluences = own.p.map( ( _, i ) => old[ i ] ?? 0 ); } }

	/** Swap in the correctives baked for an exercise (six shapes, so the cost on the GPU never changes). */
	async exercise( ex ) {

		if ( this.ex === ex ) return; const { h, get } = this.packs[ ex ] ??= await container( `${ this.h.who }-${ ex }`, this.over[ ex ] ); this.ex = ex; const H = this.h;
		for ( const k of Object.keys( H.morphs ) ) if ( /^c\d$/.test( k ) ) delete H.morphs[ k ];
		for ( const [ n, m ] of Object.entries( H.meshes ) ) {

			const g = m.geometry, own = this[ `own-${ n }` ] ??= { p: g.morphAttributes.position ?? [], n: g.morphAttributes.normal ?? [], d: { ...m.morphTargetDictionary }, i: m.morphTargetInfluences?.length ?? 0 }; if ( ! h[ n ] || g.userData.cut ) continue;
			const count = g.attributes.position.count, p = own.p.slice(), q = own.n.slice(), dict = { ...own.d };
			for ( const [ k, [ ix, dp, dn ] ] of Object.entries( h[ n ] ) ) { const I = get( ix ), A = get( dp ), B = get( dn ), a = new Int16Array( count * 3 ), b = new Int8Array( count * 3 ); for ( let i = 0; i < I.length; i ++ ) for ( let c = 0; c < 3; c ++ ) { a[ I[ i ] * 3 + c ] = A[ i * 3 + c ]; b[ I[ i ] * 3 + c ] = B[ i * 3 + c ]; } dict[ k ] = p.length; p.push( new THREE.BufferAttribute( a, 3, true ) ); q.push( new THREE.BufferAttribute( b, 3, true ) ); ( H.morphs[ k ] ??= [] ).push( [ m, dict[ k ] ] ); }
			const old = m.morphTargetInfluences ?? []; g.dispose(); g.morphAttributes.position = p; g.morphAttributes.normal = q; g.morphTargetsRelative = true; m.morphTargetDictionary = dict; m.morphTargetInfluences = p.map( ( _, i ) => i < own.i ? old[ i ] ?? 0 : 0 );

		}

	}

}
