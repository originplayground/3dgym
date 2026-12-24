// Strand hair: instanced camera-facing ribbons, positions fetched from a texture, shaded with a
// two-lobe hair model (white primary, tinted secondary) inside three's own light loop.
import * as THREE from 'three';
import { growBeard } from './face.js';
import { fetchPack } from './pack.js';
import { HAIR } from './files.js';
import { Scalp, STYLES, comb, lay, styleOf } from './hairstyles.js';

const C = THREE.ShaderChunk;
const NODES = 12;

function dataTexture( a, w, h ) {

	const t = new THREE.DataTexture( a, w, h, THREE.RGBAIntegerFormat, THREE.UnsignedShortType );
	t.internalFormat = 'RGBA16UI'; t.minFilter = t.magFilter = THREE.NearestFilter; t.unpackAlignment = 2; t.needsUpdate = true;
	return t;

}

function strip( k, count ) {

	const g = new THREE.InstancedBufferGeometry(), p = new Float32Array( k * 2 * 3 ), ix = [];
	for ( let i = 0; i < k; i ++ ) for ( let s = 0; s < 2; s ++ ) p.set( [ i, s * 2 - 1, 0 ], ( i * 2 + s ) * 3 );
	for ( let i = 0; i < k - 1; i ++ ) { const a = i * 2; ix.push( a, a + 1, a + 2, a + 2, a + 1, a + 3 ); }
	g.setAttribute( 'position', new THREE.BufferAttribute( p, 3 ) ); g.setAttribute( 'normal', new THREE.BufferAttribute( new Float32Array( k * 6 ).fill( 0.577 ), 3 ) );
	g.setIndex( ix ); g.instanceCount = count; g.boundingSphere = new THREE.Sphere( new THREE.Vector3(), 2 );
	return g;

}

function hairMaterial( look, tail, uniforms ) {

	const m = new THREE.MeshPhysicalMaterial( { color: 0xffffff, roughness: 0.5, metalness: 0, side: THREE.DoubleSide } );
	const u = m.userData.uniforms = { cRoot: { value: new THREE.Color( look.root ) }, cTip: { value: new THREE.Color( look.tip ) }, uSpec: { value: look.spec }, uLoose: { value: 0 }, uHang: { value: new THREE.Vector3() }, uPx: { value: 0.001 }, uWidth: { value: look.width ?? 0.00016 }, cEnd: { value: new THREE.Color( 0xb98a5e ) }, uEnd: { value: new THREE.Vector2( 0, 0 ) }, uHat: { value: new THREE.Vector4() }, uHatC: { value: new THREE.Vector4() }, uHatE: { value: new THREE.Vector4( 1, 1, 1, 0 ) }, ...uniforms };
	m.customProgramCacheKey = () => `hair-${ tail }`;
	m.onBeforeCompile = ( s ) => {

		Object.assign( s.uniforms, u );
		s.vertexShader = ( tail ? '#define TAIL\n' : '' ) + s.vertexShader
			.replace( '#include <common>', /* glsl */`#include <common>
				uniform highp usampler2D tStrand; uniform vec3 uMin, uMax; uniform float uPx, uWidth, uK, uCols, uLoose; uniform vec3 uHang;
				varying vec3 vT, vOut; varying vec3 vInfo;
				#ifndef TAIL
					uniform vec4 uHat, uHatC, uHatE; // plane; middle of the skull and what is worn (1 hat, 2 band); half axes and half width of the band
					void press( inout vec3 p ) { if ( uHatC.w < 0.5 ) return; float d = dot( uHat.xyz, p ) - uHat.w, k = uHatC.w < 1.5 ? smoothstep( -0.050, -0.002, d ) : 1.0 - smoothstep( uHatE.w, uHatE.w + 0.030, abs( d ) ); if ( uHatC.w < 1.5 && d > 0.004 ) { p = uHatC.xyz; return; } vec3 q = p - uHatC.xyz; p = uHatC.xyz + q * mix( 1.0, min( 1.0, 1.0 / length( q / uHatE.xyz ) ), k ); }
				#endif
				#ifdef TAIL
					uniform vec3 uNode[ ${ NODES } ]; uniform vec3 uSide[ ${ NODES } ]; uniform float uLen, uMode;
					void tailPoint( float s, vec4 d, out vec3 p, out vec3 o ) {
						float f = clamp( s * d.z, 0.0, 0.9999 ) * ${ ( NODES - 1 ).toFixed( 1 ) }; int i = int( f ); float t = f - float( i );
						vec3 a = uNode[ max( i - 1, 0 ) ], b = uNode[ i ], c = uNode[ i + 1 ], e = uNode[ min( i + 2, ${ NODES - 1 } ) ];
						vec3 q = 0.5 * ( 2.0 * b + ( c - a ) * t + ( 2.0 * a - 5.0 * b + 4.0 * c - e ) * t * t + ( 3.0 * b - a - 3.0 * c + e ) * t * t * t );
						vec3 T = normalize( c - b ), S = normalize( mix( uSide[ i ], uSide[ i + 1 ], t ) ); S = normalize( S - T * dot( S, T ) ); vec3 B = cross( T, S );
						float g = s * d.z, R = mix( 0.010, 0.029, smoothstep( 0.0, 0.28, g ) ) * ( 1.0 - 0.86 * smoothstep( 0.45, 1.0, g ) );
						float an = d.y * 6.2832, wv = 0.0045 * smoothstep( 0.1, 0.5, g );
						if ( uMode > 1.5 ) { R = 0.0128 * smoothstep( -0.05, 0.10, g ); wv = 0.0012; } // a bun: one thick rope wound round the tie
						vec2 wk = vec2( 0.0 ); if ( uMode > 0.5 && uMode < 1.5 ) { // three locks, over and under, tied off above a short tuft
							float ph = g * 26.0 + floor( d.y * 3.0 ) * 2.0944, tied = 1.0 - smoothstep( 0.80, 0.86, g ), in0 = smoothstep( 0.0, 0.08, g );
							wk = vec2( sin( ph ) * 0.0118, sin( 2.0 * ph ) * 0.0062 ) * tied * in0 * ( 1.0 - 0.35 * g ); R = mix( mix( 0.010, 0.0078 * ( 1.0 - 0.35 * g ), in0 ), 0.0035 + 0.010 * smoothstep( 0.86, 0.93, g ) * ( 1.0 - smoothstep( 0.94, 1.0, g ) ), 1.0 - tied ); wv = 0.0; an = fract( d.y * 3.0 ) * 6.2832;
						}
						o = S * cos( an ) + B * sin( an );
						p = q + S * wk.x + B * wk.y + o * d.x * R + ( S * sin( g * 13.0 + floor( d.y * 14.0 ) * 1.7 + d.w ) + B * cos( g * 11.0 + floor( d.y * 14.0 ) * 2.3 + d.w ) ) * wv;
					}
				#endif
				vec4 strandAt( float k ) { int n = gl_InstanceID * int( uK ) + int( k ); int w = int( uCols ); return vec4( texelFetch( tStrand, ivec2( n % w, n / w ), 0 ) ) / 65535.0; }
			` )
			.replace( '#include <beginnormal_vertex>', /* glsl */`
				float k = position.x; vec3 P, Pa, Pb, O; float seed, along = k / ${ tail ? '15.0' : '( uK - 1.0 )' };
				#ifdef TAIL
					vec4 d = strandAt( 0.0 ); vec3 oo;
					tailPoint( along, d, P, O ); tailPoint( max( along - 0.05, 0.0 ), d, Pa, oo ); tailPoint( min( along + 0.05, 1.0 ), d, Pb, oo );
					seed = d.w; O *= mix( 0.4, 1.0, d.x ); float depth = d.x;
				#else
					vec4 sp = strandAt( k ); P = mix( uMin, uMax, sp.xyz ); seed = sp.w;
					Pa = mix( uMin, uMax, strandAt( max( k - 1.0, 0.0 ) ).xyz ); Pb = mix( uMin, uMax, strandAt( min( k + 1.0, uK - 1.0 ) ).xyz );
					float sw = along * along * uLoose; P += uHang * sw; Pa += uHang * pow( max( along - 1.0 / ( uK - 1.0 ), 0.0 ), 2.0 ) * uLoose; Pb += uHang * pow( min( along + 1.0 / ( uK - 1.0 ), 1.0 ), 2.0 ) * uLoose; // loose ends hang towards the floor, whichever way the head is turned
					press( P ); press( Pa ); press( Pb );
					O = normalize( P - vec3( 0.0, 0.055, 0.0 ) ); float depth = 1.0;
				#endif
				vec3 tang = normalize( Pb - Pa + 1e-7 );
				vec3 objectNormal = normalize( O );
				#ifdef USE_TANGENT
					vec3 objectTangent = vec3( 1.0, 0.0, 0.0 );
				#endif
				vT = normalize( normalMatrix * tang ); vOut = normalize( normalMatrix * O ); vInfo = vec3( along, seed, depth );
			` )
			.replace( '#include <begin_vertex>', 'vec3 transformed = P;' )
			.replace( '#include <project_vertex>', /* glsl */`
				vec4 mvPosition = modelViewMatrix * vec4( transformed, 1.0 );
				vec3 sideV = normalize( cross( vT, normalize( - mvPosition.xyz ) ) );
				float wd = max( uWidth * mix( 0.75, 1.3, seed ), - mvPosition.z * uPx * 0.62 ) * ( 1.0 - 0.75 * smoothstep( 0.65, 1.0, along ) )${ tail ? '' : ' * mix( 0.06, 1.0, smoothstep( 0.0, 0.24, along ) )' };
				mvPosition.xyz += sideV * position.y * wd * 0.5;
				gl_Position = projectionMatrix * mvPosition;
			` );
		s.fragmentShader = s.fragmentShader
			.replace( '#include <common>', '#include <common>\nvarying vec3 vT, vOut, vInfo; uniform vec3 cRoot, cTip, cEnd; uniform vec2 uEnd; uniform float uSpec;' )
			.replace( '#include <map_fragment>', /* glsl */`
				float sd = fract( vInfo.y * 7.31 );
				diffuseColor.rgb = mix( cRoot, cTip, smoothstep( 0.1, 1.0, vInfo.x ) * 0.65 + sd * 0.35 ) * mix( 0.7, 1.35, fract( vInfo.y * 13.7 ) );
				diffuseColor.rgb = mix( diffuseColor.rgb, cEnd * mix( 0.8, 1.15, fract( vInfo.y * 13.7 ) ), uEnd.x * smoothstep( 0.30 + 0.25 * fract( vInfo.y * 57.3 ), 0.95, vInfo.x ) );
				if ( fract( vInfo.y * 91.7 ) < uEnd.y ) diffuseColor.rgb = vec3( 0.52, 0.51, 0.50 ) * mix( 0.75, 1.1, sd );
				float hairAO = mix( 0.45, 1.0, smoothstep( 0.0, 0.35, vInfo.x ) ) * mix( 0.35, 1.0, vInfo.z );
			` )
			.replace( '#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize( vOut - vT * dot( vOut, vT ) * 0.8 ); vec3 nonPerturbedNormal = normal;' )
			.replace( '#include <lights_physical_pars_fragment>', C.lights_physical_pars_fragment.replace( /void RE_Direct_Physical\([\s\S]*?\n}/, /* glsl */`
				float hairLobe( float s, float w ) { return exp( - s * s / ( 2.0 * w * w ) ); }
				void RE_Direct_Physical( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
					vec3 L = directLight.direction, V = geometryViewDir, T = normalize( vT );
					float tl = dot( T, L ), tv = dot( T, V ), cl = sqrt( max( 0.0, 1.0 - tl * tl ) ), th = asin( clamp( tl, -1.0, 1.0 ) ) + asin( clamp( tv, -1.0, 1.0 ) );
					float jit = ( fract( vInfo.y * 31.7 ) - 0.5 ) * 0.10, wrap = saturate( dot( vOut, L ) * 0.62 + 0.38 );
					float R = hairLobe( th + 0.07 + jit, 0.085 ), TRT = hairLobe( th - 0.14 + jit, 0.17 );
					float back = pow( saturate( dot( - L, V ) ), 6.0 ) * cl;
					vec3 c = material.diffuseContribution, tint = pow( max( c, 1e-4 ), vec3( 0.45 ) );
					reflectedLight.directSpecular += directLight.color * wrap * uSpec * ( vec3( 0.055 ) * R + tint * 0.12 * TRT ) + directLight.color * back * tint * 0.10;
					reflectedLight.directDiffuse += directLight.color * wrap * mix( 0.45, 1.0, cl ) * c * RECIPROCAL_PI * 1.2;
				}` ) )
			.replace( '#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= hairAO; reflectedLight.indirectSpecular *= hairAO * 0.35; reflectedLight.directDiffuse *= mix( 0.6, 1.0, hairAO ); reflectedLight.directSpecular *= hairAO;' );

	};

	return m;

}

export function createHair( human, gltf, look, tier ) {

	const info = gltf.parser.json.extras?.hair; if ( ! info ) return null;
	const hair = new Hair( human, look ); hair.ready = hair.load( gltf.parser, info, tier );
	return hair;

}

class Hair {

	constructor( human, look ) { this.h = human; this.look = look; this.head = human.bones[ human.pose.ix.head ]; this.mats = []; }

	async load( parser, info, tier ) {

		const { look, head } = this, V3 = ( a ) => new THREE.Vector3( ...a );
		// a power-of-two wide sheet; strands are already in random order, so any prefix is an even thinning
		const tex = async ( view, len ) => { const b = new Uint16Array( ( await parser.getDependency( 'bufferView', view ) ).slice( 0 ) ), w = 2048, h = Math.ceil( len / w ), a = new Uint16Array( w * h * 4 ); a.set( b ); const t = dataTexture( a, w, h ); t.src = b; return t; };
		this.thin = tier.hair; { const g = this.h.meshes.head.geometry; this.faceRest = { head: g.attributes.position.array.slice(), eye: this.h.pose.r( 'eye.L' ).clone() }; }
		const make = this.make = ( t, k, segs, count, tail, extra = {}, thin = tier.hair ) => {

			const m = hairMaterial( { ...look, width: ( look.width ?? 0.00016 ) / Math.sqrt( thin ) }, tail, { tStrand: { value: t }, uMin: { value: V3( info.min ) }, uMax: { value: V3( info.max ) }, uK: { value: k }, uCols: { value: 2048 }, ...extra } );
			const mesh = new THREE.Mesh( strip( segs, Math.floor( count * thin ) ), m ); mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.name = tail ? 'ponytail' : 'hair';
			const size = new THREE.Vector2(), full = mesh.geometry.instanceCount, some = t === this.partial?.tex, width = m.userData.uniforms.uWidth.value;
			mesh.onBeforeRender = ( r, s, cam ) => { r.getDrawingBufferSize( size ); const u = m.userData.uniforms, px = u.uPx.value = 2 / ( cam.projectionMatrix.elements[ 5 ] * size.y );
				if ( cam.isPerspectiveCamera ) { const e = mesh.matrixWorld.elements, c = cam.matrixWorld.elements, tall = 0.24 / ( px * Math.hypot( e[ 12 ] - c[ 12 ], e[ 13 ] - c[ 13 ], e[ 14 ] - c[ 14 ] ) ), tight = Math.min( 1, Math.max( 0.35, Math.ceil( tall / 420 * 20 ) / 20 ) ); let part = tight; if ( some && this.partial && full * part > this.partial.n ) { this.whole().catch( () => {} ); part = this.partial.n / full; } mesh.geometry.instanceCount = Math.floor( full * part ); u.uWidth.value = width * ( mesh.userData.wide ?? 1 ) / Math.sqrt( part ); } }; // a small head on screen needs fewer, slightly wider strands
			this.mats.push( m ); return mesh;

		};

		const main = await tex( info.view, info.count * info.points ); this.main = { tex: main, src: main.src.slice(), k: info.points, n: Math.floor( info.count * tier.hair ), lo: info.min, hi: info.max }; this.length = 1; { const s = main.src; if ( ! s[ s.length - 1 ] && ! s[ s.length - 2 ] && ! s[ s.length - 3 ] ) { let i = info.count - 1; while ( i > 0 && ! s[ i * info.points * 4 ] && ! s[ i * info.points * 4 + 1 ] ) i --; this.partial = { tex: main, n: i + 1 }; if ( this.main.n <= i + 1 ) this.partial = null; } } // packed: the rest of the strands is a file of its own
		head.add( this.sheet = make( main, info.points, info.points, info.count, false ) ); this.baked = { src: this.main.src, lo: info.min, hi: info.max };
		const J = this.h.pose.r( 'head' ), skin = this.h.meshes.head.geometry.attributes.position, sk = new Float32Array( skin.count * 3 ), K = info.points; for ( let i = 0; i < skin.count; i ++ ) { sk[ i * 3 ] = skin.getX( i ) - J.x; sk[ i * 3 + 1 ] = skin.getY( i ) - J.y; sk[ i * 3 + 2 ] = skin.getZ( i ) - J.z; }
		const roots = this.roots = () => { const rt = new Float32Array( this.main.n * 3 ); for ( let i = 0; i < this.main.n; i ++ ) for ( let c = 0; c < 3; c ++ ) rt[ i * 3 + c ] = info.min[ c ] + this.baked.src[ i * K * 4 + c ] / 65535 * ( info.max[ c ] - info.min[ c ] ); return rt; }; const eye = this.h.pose.r( 'eye.L' ); this.scalp = [ roots(), sk, [ eye.y - J.y, eye.z - J.z ], this.h.who === 'male' ]; this.style = styleOf( this.h.who );
		if ( info.tail ) {

			this.nodes = Array.from( { length: NODES }, () => V3( [ 0, 0, 0 ] ) ); this.prev = this.nodes.map( ( n ) => n.clone() ); this.sides = this.nodes.map( () => V3( [ 1, 0, 0 ] ) );
			this.tie = V3( info.tie ); this.out = V3( info.out ); this.high = [ this.tie.clone(), this.out.clone() ]; this.len = info.length; this.fresh = true;
			const tail = this.tail = make( await tex( info.tail.view, info.tail.count ), 1, 16, info.tail.count, true, { uNode: { value: this.nodes }, uSide: { value: this.sides }, uLen: { value: this.len }, uMode: { value: 0 } } );
			this.h.root.add( tail );
			const band = new THREE.Mesh( new THREE.TorusGeometry( 0.0125, 0.0042, 12, 32 ), new THREE.MeshStandardMaterial( { color: 0x15181d, roughness: 0.5 } ) );
			band.position.copy( this.tie ).addScaledVector( this.out, 0.002 ); band.quaternion.setFromUnitVectors( new THREE.Vector3( 0, 0, 1 ), this.out ); band.castShadow = true; head.add( band ); this.band = band;

		}

	}

	/** All the strands. Needed for a close-up, another cut or another head; asked for once. */
	whole() {

		return this.rest ??= ( async () => { await this.ready; const p = this.partial; if ( ! p ) return; const b = new Uint16Array( await fetchPack( HAIR[ this.h.who ] ) ), at = p.n * this.main.k * 4; this.baked.src.set( b, at ); p.tex.image.data.set( b, at ); p.tex.needsUpdate = true; if ( Array.isArray( this.scalp ) ) this.scalp[ 0 ] = this.roots(); this.partial = null; if ( this.last ) this.reshape(); } )().catch( ( e ) => { this.rest = null; throw e; } );

	}

	/** Put on a ready-made cut (see hairstyles.js) at a length, 1 = as the style is meant. */
	wear( key, length = this.length ) {

		key = styleOf( this.h.who, key ); const m = this.main; if ( ! m ) return; const X = STYLES[ this.h.who ][ key ]; if ( key === this.style && ( length === this.length || X.baked || X.tail ) ) { if ( length !== this.length ) this.reshape( null, null, null, length ); return; }
		const other = key !== this.style; this.style = key; let tie = this.high; if ( X.baked ) Object.assign( m, this.baked ); else {

			if ( Array.isArray( this.scalp ) ) this.scalp = new Scalp( ...this.scalp ); let P; if ( X.tie ) { const r = comb( this.scalp, m.k, X.tie ); P = r.out; tie = [ new THREE.Vector3( ...r.at ), new THREE.Vector3( ...r.dir ) ]; } else P = lay( this.scalp, key, m.k, length );
			const lo = [ 9, 9, 9 ], hi = [ - 9, - 9, - 9 ]; for ( let i = 0; i < P.length; i ++ ) { const c = i % 3; if ( P[ i ] < lo[ c ] ) lo[ c ] = P[ i ]; if ( P[ i ] > hi[ c ] ) hi[ c ] = P[ i ]; } for ( let c = 0; c < 3; c ++ ) { lo[ c ] -= 0.04; hi[ c ] += 0.04; } // room for a bigger head
			const src = this.baked.src.slice(); for ( let i = 0, j = 0; i < P.length; i += 3, j += 4 ) for ( let c = 0; c < 3; c ++ ) src[ j + c ] = ( P[ i + c ] - lo[ c ] ) / ( hi[ c ] - lo[ c ] ) * 65535; Object.assign( m, { src, lo, hi } );

		}
		const u = this.sheet.material.userData.uniforms; u.uMin.value.set( ...m.lo ); u.uMax.value.set( ...m.hi ); u.uLoose.value = X.loose ?? 0; this.sheet.visible = key !== 'bald'; this.sheet.userData.wide = X.loose > 0.05 ? 1.5 : key === 'pixie' ? 1.3 : 1;
		if ( this.tail && other ) { this.tail.visible = this.band.visible = !! X.tail; this.mode = X.tail; this.tail.material.userData.uniforms.uMode.value = { pony: 0, braid: 1, bun: 2 }[ X.tail ] ?? 0; this.out.copy( tie[ 1 ] ); this.tie0 = tie[ 0 ].clone(); this.tie.copy( tie[ 0 ] ); this.band.quaternion.setFromUnitVectors( new THREE.Vector3( 0, 0, 1 ), this.out ); this.band.position.copy( this.tie ).addScaledVector( this.out, 0.002 ); this.fresh = true; }
		this.reshape( null, null, null, length );

	}

	/** Hair under something worn on the head, or null. */
	press( o ) { for ( const m of this.mats ) if ( ! m.userData.beard ) { const u = m.userData.uniforms; u.uHatC.value.w = 0; if ( o ) { u.uHat.value.set( o.n.x, o.n.y, o.n.z, o.w ); u.uHatC.value.set( o.c.x, o.c.y, o.c.z, o.mode ); u.uHatE.value.set( o.e.x, o.e.y, o.e.z, o.half ); } } }

	/** A beard in the same strands as the hair, rooted in the face as it is now. sig: anything that means the face has moved. */
	shave( { beard = 'none', beardLength = 1 }, sig = '' ) {

		const key = beard === 'none' ? '' : `${ beard }/${ beardLength }/${ sig }`; if ( key === ( this.grown ?? '' ) || ! this.main ) return; this.grown = key; if ( this.beard ) { this.head.remove( this.beard ); this.beard.geometry.dispose(); this.beard.material.dispose(); this.beard.material.userData.uniforms.tStrand.value.dispose(); this.mats = this.mats.filter( ( m ) => m !== this.beard.material ); this.beard = null; } if ( ! key ) return;
		const g = this.h.meshes.head.geometry, rest = this.faceRest, r = growBeard( { who: this.h.who, style: beard, length: beardLength, head: { position: g.attributes.position.array, normal: g.attributes.normal.array, index: g.index.array, rest: rest.head }, eye: rest.eye, joint: this.h.pose.r( 'head' ), max: Math.round( 15000 * Math.sqrt( this.thin ) ), curl: this.h.who === 'male' ? 1 : 0.5 } ); if ( ! r || ! r.n ) return;
		const lo = [ 9, 9, 9 ], hi = [ - 9, - 9, - 9 ], P = r.points; for ( let i = 0; i < P.length; i ++ ) { const c = i % 3; if ( P[ i ] < lo[ c ] ) lo[ c ] = P[ i ]; if ( P[ i ] > hi[ c ] ) hi[ c ] = P[ i ]; } const w = 2048, rows = Math.ceil( r.n * r.K / w ), a = new Uint16Array( w * rows * 4 ); let s = 3; for ( let i = 0; i < r.n; i ++ ) { s = ( s * 16807 ) % 2147483647; for ( let k = 0; k < r.K; k ++ ) { const j = i * r.K + k; for ( let c = 0; c < 3; c ++ ) a[ j * 4 + c ] = ( P[ j * 3 + c ] - lo[ c ] ) / ( hi[ c ] - lo[ c ] ) * 65535; a[ j * 4 + 3 ] = s % 65536; } }
		this.beard = this.make( dataTexture( a, w, rows ), r.K, r.K, r.n, false, { uMin: { value: new THREE.Vector3( ...lo ) }, uMax: { value: new THREE.Vector3( ...hi ) } }, 1 ); this.beard.name = 'beard'; this.beard.material.userData.beard = true; this.head.add( this.beard );

	}

	/** Follow an edited head: every strand moves with its root; length grows it from there. map: surface row per strand, rows: deltas, hd: how far the head joint itself moved. */
	reshape( map, rows, hd, length = this.length ) {

		if ( map ) this.last = [ map, rows, hd ]; else if ( this.last ) [ map, rows, hd ] = this.last; this.length = length; const { tex, src, k, n, lo, hi } = this.main ?? {}; if ( ! tex ) return;
		const a = tex.image.data, s = [ 0, 1, 2 ].map( ( c ) => 65535 / ( hi[ c ] - lo[ c ] ) ), grow = this.tail || src !== this.baked.src ? 1 : length;
		for ( let i = 0; i < n; i ++ ) { const r = map ? map[ i ] * 3 : 0, o = i * k * 4; for ( let c = 0; c < 3; c ++ ) { const m = map ? ( rows[ r + c ] - hd[ c ] ) * s[ c ] : 0, p = src[ o + c ]; for ( let j = 0; j < k; j ++ ) { const v = p + ( src[ o + j * 4 + c ] - p ) * grow + m; a[ o + j * 4 + c ] = v < 0 ? 0 : v > 65535 ? 65535 : v; } } }
		tex.needsUpdate = true; if ( ! this.tail ) return;
		this.len0 ??= this.len; this.tie0 ??= this.tie.clone(); this.len = this.len0 * length; this.tail.material.userData.uniforms.uLen.value = this.len; this.fresh = true;
		if ( map ) { let b = 0, best = 9; for ( let i = 0; i < n; i += 7 ) { let d = 0; for ( let c = 0; c < 3; c ++ ) d += ( src[ i * k * 4 + c ] / s[ c ] + lo[ c ] - this.tie0.getComponent( c ) ) ** 2; if ( d < best ) { best = d; b = map[ i ] * 3; } } this.tie.set( ...[ 0, 1, 2 ].map( ( c ) => this.tie0.getComponent( c ) + rows[ b + c ] - hd[ c ] ) ); this.band?.position.copy( this.tie ).addScaledVector( this.out, 0.002 ); }

	}

	/** Verlet chain for the tail: stiff at the tie, collides with the back of the head, neck and shoulders. */
	update( t, dt ) {

		if ( this.sheet && STYLES[ this.h.who ][ this.style ].loose ) { // which way is down, seen from the head; it lags a little, so the ends swing

			const g = ( this.g ??= new THREE.Vector3() ).set( 0, - 1, 0 ).applyQuaternion( ( this.gq ??= new THREE.Quaternion() ).setFromRotationMatrix( this.head.matrixWorld ).invert() ); g.y += 1; if ( g.z < 0 ) g.z *= 0.15; // lying on it, hair is pressed flat
			const u = this.sheet.material.userData.uniforms.uHang.value; if ( dt > 0 && ! this.fresh ) u.lerp( g, 1 - Math.exp( - 7 * dt ) ); else u.copy( g ); if ( ! this.nodes ) this.fresh = false;

		}
		if ( ! this.nodes || ! this.tail.visible ) return;
		const inv = this.h.root.matrixWorld.clone().invert().multiply( this.head.matrixWorld ), N = this.nodes, seg = this.len / ( NODES - 1 );
		const base = this.tie.clone().applyMatrix4( inv ), dir = this.out.clone().transformDirection( inv ), right = new THREE.Vector3( 1, 0, 0 ).transformDirection( inv );
		const skull = new THREE.Vector3( 0, 0.05, 0.005 ).applyMatrix4( inv ), P = this.h.pose, neck = P.at( 'neck02' ), chest = P.at( 'spine01' );
		if ( ! dt ) this.fresh = true; const steps = this.fresh ? 240 : Math.min( 6, Math.max( 1, Math.round( dt * 120 ) ) ), h = 1 / 120;
		if ( this.fresh ) { N.forEach( ( n, i ) => { n.copy( base ).addScaledVector( dir, seg * i ); this.prev[ i ].copy( n ); } ); this.fresh = false; }
		if ( this.mode === 'bun' ) { // wound flat round the tie, one turn on another

			const e1 = right.clone().addScaledVector( dir, - right.dot( dir ) ).normalize(), e2 = new THREE.Vector3().crossVectors( dir, e1 ), k = Math.sqrt( this.length );
			N.forEach( ( n, i ) => { const t = i / ( NODES - 1 ), a = t * 11.2, r = 0.0245 * k * ( 1 - 0.62 * t ); n.copy( base ).addScaledVector( dir, 0.006 + 0.026 * k * t ).addScaledVector( e1, Math.cos( a ) * r ).addScaledVector( e2, Math.sin( a ) * r ); this.sides[ i ].copy( dir ); } ); this.fresh = false; return;

		}
		const v = new THREE.Vector3(), d = new THREE.Vector3(), push = ( n, c, r ) => { d.subVectors( n, c ); const l = d.length(); if ( l < r ) n.addScaledVector( d, ( r - l ) / l ); };
		for ( let s = 0; s < steps && dt >= 0; s ++ ) {

			for ( let i = 1; i < NODES; i ++ ) {

				v.subVectors( N[ i ], this.prev[ i ] ).multiplyScalar( 0.972 ); this.prev[ i ].copy( N[ i ] ); N[ i ].add( v ); N[ i ].y -= 9.8 * h * h;
				// root stiffness: hair leaves the band along its axis before gravity wins
				const st = Math.max( 0, 1 - i / 4.5 ); if ( st ) N[ i ].lerp( d.copy( base ).addScaledVector( dir, seg * i ), st * st * 0.20 );

			}

			for ( let k = 0; k < 6; k ++ ) {

				N[ 0 ].copy( base );
				for ( let i = 1; i < NODES; i ++ ) { d.subVectors( N[ i ], N[ i - 1 ] ); const l = d.length() || 1e-6, e = ( l - seg ) / l; if ( i === 1 ) N[ 1 ].addScaledVector( d, - e ); else { N[ i ].addScaledVector( d, - e * 0.5 ); N[ i - 1 ].addScaledVector( d, e * 0.5 ); } }
				N[ 0 ].copy( base );
				for ( let i = 2; i < NODES; i ++ ) { push( N[ i ], skull, 0.128 ); push( N[ i ], neck, 0.088 ); push( N[ i ], chest, 0.135 ); if ( this.backZ !== undefined ) N[ i ].z = Math.max( N[ i ].z, this.backZ( N[ i ].y ) ); }

			}

		}

		for ( let i = 0; i < NODES; i ++ ) this.sides[ i ].copy( right );

	}

}
