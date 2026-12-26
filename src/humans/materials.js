// Skin, eye, cloth and trim shading on top of three's physical material, so every light, shadow and
// environment in the catalogue works on people too. WebGL 2, no extra render passes.
import * as THREE from 'three';
import { detailTextures } from './detail.js';

const C = THREE.ShaderChunk;

// one hook point for "how much of this light is shadowed", so skin can let red bleed into the penumbra
const lightsBegin = ( fn ) => C.lights_fragment_begin.replace( /directLight\.color \*= (\( directLight\.visible && receiveShadow \) \? [\s\S]*? : 1\.0);/g, ( _, e ) => `directLight.color *= ${ fn }( ${ e } );` );

function patch( m, key, fn ) {

	m.onBeforeCompile = ( s ) => { fn( s ); m.userData.shader = s; };
	m.customProgramCacheKey = () => key;
	return m;

}

const VARY_V = /* glsl */`
	attribute vec4 _field; varying vec4 vField; varying vec3 vRest; varying vec3 vRestN;
	#ifdef CLOTH
		attribute vec4 _panel; attribute float _ao; varying vec4 vPanel; varying float vAO;
	#endif
	#ifdef GEAR
		attribute vec3 _gear; varying float vGear; uniform vec3 uGear;
	#endif
	#ifdef HEAD
		attribute float _scalp; varying float vScalp; attribute vec4 _face; varying vec4 vFace;
	#endif
`;
const VARY_SET = /* glsl */`#include <begin_vertex>
	vField = _field; vRest = position; vRestN = normal;
	#ifdef CLOTH
		vPanel = _panel; vAO = _ao;
	#endif
	#ifdef HEAD
		vScalp = _scalp; vFace = _face;
	#endif
	#ifdef GEAR
		{ vec3 w = mix( vec3( -1.0 ), _gear, uGear ); vGear = max( w.x, max( w.y, w.z ) ); float puff = uGear.y > 0.5 && w.y > w.x ? 0.0062 : 0.0030; transformed += normal * puff * smoothstep( -0.002, 0.008, vGear ); }
	#endif
`;

// normal perturbation from a tangent-free detail sample (surface gradient from screen derivatives)
const BUMP = /* glsl */`
	vec3 tiltNormal( vec3 N, vec3 eye, vec2 uv, vec2 g ) {
		vec3 dpx = dFdx( eye ), dpy = dFdy( eye ); vec2 dx = dFdx( uv ), dy = dFdy( uv );
		vec3 a = cross( dpy, N ), b = cross( N, dpx );
		vec3 T = a * dx.x + b * dy.x, B = a * dx.y + b * dy.y;
		float d = max( dot( T, T ), dot( B, B ) );
		return d == 0.0 ? N : normalize( N + ( T * g.x + B * g.y ) * inversesqrt( d ) * ( gl_FrontFacing ? 1.0 : - 1.0 ) );
	}
`;

export function skinMaterial( src, { head = false, tone = 0xffffff, scatter = 1, rough = 0.5, detail = true, hair = 0x000000 } = {} ) {

	const tex = detailTextures();
	const m = new THREE.MeshPhysicalMaterial( { map: src.map, normalMap: src.normalMap, color: tone, roughness: rough, metalness: 0, ior: 1.4, clearcoat: 0.0001, clearcoatRoughness: 0.24, normalScale: new THREE.Vector2( 0.7, 0.7 ) } );
	const u = m.userData.uniforms = {
		tPore: { value: tex.pore }, tBead: { value: tex.bead }, tMask: { value: head ? src.emissiveMap : null },
		uScatter: { value: scatter }, uNeck: { value: new THREE.Vector2( 9, 10 ) }, uSweat: { value: 0 }, uFlush: { value: 0 }, uPump: { value: 0 }, uLipTint: { value: new THREE.Color( 1, 1, 1 ) }, uHair: { value: new THREE.Color( hair ) }, uCap: { value: 1 }, uGear: { value: new THREE.Vector3() }, cGear: { value: new THREE.Color( 0x17181a ) },
		uHand: { value: new THREE.Vector3( 9, 0, 0 ) }, uHandD: { value: new THREE.Vector3( 1, 0, 0 ) }, // where the hands begin at rest, and which way they point
		uSpots: { value: new THREE.Vector4( 0, 0, 0, 0 ) }, uMake: { value: new THREE.Vector4( 0, 0, 0, 0 ) }, uLip: { value: new THREE.Color( 0x8a4a40 ) }, uLid: { value: new THREE.Color( 0x4a3428 ) }, uStub: { value: new THREE.Vector4( 0, 0, 0, 0 ) }, // freckles, moles, vitiligo, blush; lip, lid, liner, -; beard colour and density
	};
	if ( head && src.emissiveMap ) { src.emissiveMap.colorSpace = THREE.NoColorSpace; }
	return patch( m, `skin-${ head }-${ detail }`, ( s ) => {

		Object.assign( s.uniforms, u );
		s.vertexShader = ( head ? '#define HEAD\n' : '#define GEAR\n' ) + s.vertexShader.replace( '#include <common>', '#include <common>\n' + VARY_V ).replace( '#include <begin_vertex>', VARY_SET )
			.replace( '#include <project_vertex>', '#include <project_vertex>\n{ vec4 under = projectionMatrix * vec4( mvPosition.xy, mvPosition.z - 0.009 * smoothstep( 0.005, - 0.001, _field.x ), 1.0 ); gl_Position.z = under.z / under.w * gl_Position.w; }' ); // skin that lies under cloth is drawn a little behind it, so it can never print through where the body bends
		s.fragmentShader = ( head ? '#define HEAD\n' : '#define GEAR\n' ) + ( detail ? '#define DETAIL\n' : '' ) + s.fragmentShader
			.replace( '#include <common>', /* glsl */`#include <common>
				varying vec4 vField; varying vec3 vRest, vRestN;
				uniform sampler2D tPore, tBead, tMask; uniform vec2 uNeck; uniform float uScatter, uSweat, uFlush, uPump, uCap; uniform vec3 uLipTint, uLip, uLid; uniform vec4 uSpots, uMake, uStub;
				float h21( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
				float vn( vec3 p ) { vec3 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); vec2 a = i.xy + i.z * 37.0, b = a + 37.0; return mix( mix( mix( h21( a ), h21( a + vec2( 1, 0 ) ), f.x ), mix( h21( a + vec2( 0, 1 ) ), h21( a + 1.0 ), f.x ), f.y ), mix( mix( h21( b ), h21( b + vec2( 1, 0 ) ), f.x ), mix( h21( b + vec2( 0, 1 ) ), h21( b + 1.0 ), f.x ), f.y ), f.z ); }
				// round spots, one at most in each cell: x = how likely, y = largest radius in cells
				float spots( vec2 p, float some, float r, float soft ) { vec2 c = floor( p ); float o = 0.0; for ( int j = -1; j <= 1; j ++ ) for ( int i = -1; i <= 1; i ++ ) { vec2 q = c + vec2( float( i ), float( j ) ); float h = h21( q + 3.7 ); if ( h > some ) continue; vec2 at = q + 0.15 + 0.7 * vec2( h21( q + 11.3 ), h21( q + 27.9 ) ); float R = r * ( 0.35 + 0.65 * h21( q + 51.1 ) ), d = length( ( p - at ) * vec2( 1.0, 0.85 + 0.3 * h ) ); o = max( o, ( 1.0 - smoothstep( R * ( 1.0 - soft ), R * ( 1.0 + soft ), d ) ) * ( 0.45 + 0.55 * h21( q + 71.7 ) ) ); } return o; }
				vec3 skinShadow( float s ) { return mix( vec3( s ), vec3( pow( s, 0.78 ), pow( s, 1.0 ), pow( s, 1.08 ) ), min( uScatter, 1.0 ) ); }
				
				#ifdef GEAR
					varying float vGear; uniform vec3 cGear, uGear, uHand, uHandD;
				#endif
				#ifdef HEAD
					varying float vScalp; varying vec4 vFace; uniform vec3 uHair;
				#endif
				vec3 gSkinN; float gCurv, gThin, gCav, gHand;
			` )
			.replace( 'void main() {', BUMP + 'void main() {' )
			// diffuse: per-channel softened normal + curvature-driven wrap (pre-integrated scattering, evaluated analytically)
			.replace( '#include <lights_physical_pars_fragment>', C.lights_physical_pars_fragment.replace( 'reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );', /* glsl */`
				vec3 L = directLight.direction;
				vec3 ndl = vec3( dot( normalize( mix( geometryNormal, gSkinN, 0.85 ) ), L ), dot( normalize( mix( geometryNormal, gSkinN, 0.45 ) ), L ), dot( normalize( mix( geometryNormal, gSkinN, 0.25 ) ), L ) );
				vec3 w = clamp( gCurv * uScatter * vec3( 0.0042, 0.0014, 0.0007 ) * ( 1.0 + 0.9 * gHand ), vec3( 0.0 ), vec3( 0.55, 0.25, 0.14 ) );
				vec3 wrapN = saturate( ( ndl + w ) / ( ( 1.0 + w ) * ( 1.0 + w ) ) );
				reflectedLight.directDiffuse += wrapN * directLight.color * diffuseBRDF * ( 1.0 - F );
				// light through thin parts: ears, nostrils, fingers
				float back = saturate( dot( - gSkinN, L ) * 0.8 + 0.25 ) * gThin;
				reflectedLight.directDiffuse += back * directLight.color * diffuseBRDF * vec3( 1.5, 0.32, 0.14 ) * uScatter;
			` ) )
			.replace( '#include <lights_fragment_begin>', lightsBegin( 'skinShadow' ) )
			.replace( '#include <map_fragment>', /* glsl */`#include <map_fragment>
				float cover = - vField.x; // + under cloth
				if ( cover > 0.030 ) discard;
				vec3 mask = vec3( 0.0 );
				#ifdef HEAD
					mask = texture2D( tMask, vMapUv ).rgb;
					diffuseColor.rgb *= mix( vec3( 1.0 ), uLipTint, mask.r );
				#endif
				#ifdef HEAD
					vec2 sk = vMapUv * vec2( 0.62, 1.2 ); float zone = 0.30 + 0.70 * vFace.w;
				#else
					vec2 sk = vMapUv * 1.62; float zone = 0.55;
				#endif
				#ifndef HEAD
					{ // soles: thick, paler skin of one even tone, a little pink; the painted sheets have them blotched and yellow
						float so = smoothstep( 0.115, 0.075, vRest.y ) * smoothstep( 0.45, -0.25, vRestN.y ); vec3 wide = texture2D( map, vMapUv, 5.0 ).rgb, c = diffuseColor.rgb; float l = mix( dot( wide, vec3( 0.3, 0.6, 0.1 ) ), dot( c, vec3( 0.3, 0.6, 0.1 ) ), 0.45 );
						l = l / ( 1.0 + 0.55 * l ); diffuseColor.rgb = mix( c, l * vec3( 1.55, 0.80, 0.55 ), so * smoothstep( 0.02, 0.12, l ) );
					}
				#endif
				{ // pigment: freckles, moles, paler patches the same on both sides
					vec3 own = diffuseColor.rgb; float fk = clamp( spots( sk * 190.0, uSpots.x * zone * 0.85, 0.34, 0.6 ) + 0.75 * spots( sk * 120.0 + 5.0, uSpots.x * zone * 0.45, 0.28, 0.55 ), 0.0, 1.0 ); diffuseColor.rgb *= mix( vec3( 1.0 ), vec3( 0.62, 0.43, 0.32 ), fk * min( 1.0, uSpots.x * 1.6 ) * 0.85 );
					if ( uSpots.y > 0.0 ) { float ml = spots( sk * 19.0 + 2.0, uSpots.y * 0.42, 0.062, 0.22 ); diffuseColor.rgb = mix( diffuseColor.rgb, own * vec3( 0.26, 0.17, 0.13 ), ml ); }
					if ( uSpots.z > 0.0 ) { vec3 q = vec3( abs( vRest.x ), vRest.yz ) * 17.0; float v = vn( q ) * 0.52 + vn( q * 2.3 + 4.0 ) * 0.30 + vn( q * 5.7 + 9.0 ) * 0.18, cut = 0.80 - 0.36 * uSpots.z; v = smoothstep( cut - 0.012, cut + 0.012, v ); float lum = dot( own, vec3( 0.35, 0.5, 0.15 ) ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.72, 0.47, 0.38 ) * mix( 0.85, 1.12, clamp( lum * 3.0, 0.0, 1.0 ) ), v ); }
				}
				float worn = 0.0;
				#ifdef GEAR
					worn = smoothstep( 0.0, 0.0012, vGear ); { float edge = 1.0 - smoothstep( 0.0035, 0.0050, vGear ), line = 0.5 + 0.5 * sin( vRest.y * 5200.0 ); diffuseColor.rgb = mix( diffuseColor.rgb, cGear * mix( 0.90 + 0.12 * line, 0.72, edge ) + 0.004, worn ); }
				#endif
				#ifdef HEAD
					diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * vec3( 1.22, 0.66, 0.66 ), vFace.y * uSpots.w * 0.55 );
					diffuseColor.rgb = mix( diffuseColor.rgb, uLid * mix( 0.8, 1.2, vn( vRest * 900.0 ) ), clamp( vFace.z * uMake.y * 0.85, 0.0, 1.0 ) );
					diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.012, 0.010, 0.010 ), mask.b * uMake.z * 0.92 );
					{ float k = mask.r * uMake.x; vec3 c = uLip * mix( 0.72, 1.18, smoothstep( 0.02, 0.35, dot( diffuseColor.rgb, vec3( 0.333 ) ) ) ); diffuseColor.rgb = mix( diffuseColor.rgb, c, k * 0.82 ); }
					if ( uStub.w > 0.0 ) { float grain = spots( sk * 330.0, 0.92, 0.55, 0.6 ), far = smoothstep( 0.25, 0.9, fwidth( sk.x ) * 330.0 ), beard = vFace.x * uStub.w; diffuseColor.rgb = mix( diffuseColor.rgb, uStub.rgb, beard * mix( 0.20 + 0.62 * grain, 0.52, far ) ); }
					diffuseColor.rgb = mix( diffuseColor.rgb, uHair, smoothstep( 0.10, 0.85, vScalp ) * 0.94 * uCap );
				#endif
				gHand = 0.0;
				#ifdef GEAR
					gHand = smoothstep( -0.02, 0.025, dot( vec3( abs( vRest.x ), vRest.yz ) - uHand, uHandD ) ); // thicker, softer skin with no oil of its own: light goes in deeper and shines less
				#endif
				gCurv = max( vField.y, 0.0 ); gThin = exp( - max( vField.z, 0.0 ) * 170.0 );
				#ifdef HEAD
					gThin *= mask.g * 0.7; // only the ears glow; the mouth cavity is not a thin wall
				#endif
				#ifdef HEAD
					vec2 duv = vMapUv * vec2( 0.62, 1.2 ) * 21.0;
				#else
					vec2 duv = vMapUv * 34.0;
				#endif
				vec4 pore = texture2D( tPore, duv );
				gCav = pore.b;
				#ifdef DETAIL
					diffuseColor.rgb *= mix( 0.90, 1.05, gCav );
				#endif
				diffuseColor.rgb *= mix( vec3( 1.0 ), vec3( 1.10, 0.90, 0.88 ), uFlush );
			` )
			.replace( '#include <roughnessmap_fragment>', /* glsl */`
				float roughnessFactor = roughness + ( 0.5 - gCav ) * 0.16 + gHand * 0.13;
				roughnessFactor = mix( roughnessFactor, 0.36, mask.r * 0.8 );
				
				#ifdef HEAD
					roughnessFactor = mix( roughnessFactor, 0.85, smoothstep( 0.05, 0.5, vScalp ) * uCap );
				#endif
				
				#ifdef HEAD
					float nape = smoothstep( uNeck.y + 0.07, uNeck.y + 0.01, vRest.y );
				#else
					float nape = smoothstep( uNeck.x, uNeck.y, vRest.y );
				#endif
				// towards the line where the two skin sheets meet both shine the same
				roughnessFactor = mix( roughnessFactor, 0.56, nape * 0.8 );
				float wet = uSweat * ( 1.0 - 0.9 * nape ) * smoothstep( 0.25, 0.9, vField.w ) * ( 1.0 - 0.6 * gHand );
				roughnessFactor = mix( mix( roughnessFactor, 0.30, wet * 0.7 ), 0.92, worn );
			` )
			.replace( '#include <normal_fragment_maps>', /* glsl */`#include <normal_fragment_maps>
				gSkinN = nonPerturbedNormal;
				#ifdef DETAIL
					normal = tiltNormal( normal, - vViewPosition, duv, ( pore.rg * 2.0 - 1.0 ) * ( mask.r > 0.3 ? 0.10 : 0.17 ) );
				#endif
			` )
			.replace( '#include <clearcoat_normal_fragment_begin>', /* glsl */`#include <clearcoat_normal_fragment_begin>
				vec4 bead = texture2D( tBead, duv * 0.33 );
				float beads = bead.b * smoothstep( 0.35, 1.0, uSweat );
				clearcoatNormal = tiltNormal( normalize( mix( nonPerturbedNormal, normal, 0.6 ) ), - vViewPosition, duv, ( bead.rg * 2.0 - 1.0 ) * smoothstep( 0.35, 1.0, uSweat ) );
			` )
			.replace( '#include <lights_physical_fragment>', C.lights_physical_fragment + /* glsl */`
				material.clearcoat = saturate( 0.05 * ( 1.0 - gHand ) + wet * 0.42 + beads * 0.7 + mask.r * 0.25 ) * ( 1.0 - worn );
				#ifdef HEAD
					material.clearcoat *= 1.0 - smoothstep( 0.05, 0.5, vScalp ) * uCap;
					{ float cap = 1.0 - 0.92 * smoothstep( 0.0, 0.22, vScalp ) * uCap; material.specularColor *= cap; material.specularF90 *= cap; material.clearcoat *= cap; } // scalp under hair is matte
				#endif
				material.clearcoatRoughness = mix( 0.34, 0.12, saturate( beads * 2.0 ) );
			` )
			// baked occlusion, tinted: light that reaches a crease has bounced off skin and is redder
			.replace( '#include <aomap_fragment>', /* glsl */`
				float ao = vField.w * smoothstep( - 0.004, 0.012, - cover + 0.004 ) ;
				ao = mix( ao, vField.w, 0.35 );
				vec3 aoT = pow( vec3( ao ), vec3( 0.75, 1.05, 1.15 ) );
				reflectedLight.indirectDiffuse *= aoT; reflectedLight.directDiffuse *= mix( vec3( 1.0 ), aoT, 0.55 );
				reflectedLight.indirectSpecular *= ao * ao; reflectedLight.directSpecular *= mix( 1.0, ao, 0.7 ) * mix( 0.6, 1.0, gCav );
				clearcoatSpecularIndirect *= ao * ao; clearcoatSpecularDirect *= ao;
				#ifdef HEAD
					{ float seen = smoothstep( 0.02, 0.4, vField.w ); reflectedLight.directSpecular *= seen; clearcoatSpecularDirect *= seen; reflectedLight.directDiffuse *= mix( 0.12, 1.0, seen ); } // between closed lips
				#endif
			` );

	} );

}

export function eyeMaterial( src, info, iris = [ 0x9a5a26, 0x4a2611 ] ) {

	const m = new THREE.MeshPhysicalMaterial( { map: src.map, roughness: 0.42, metalness: 0, envMapIntensity: 0.55 } );
	const u = m.userData.uniforms = { uL: { value: new THREE.Vector3( ...info.centre.L ) }, uR: { value: new THREE.Vector3( ...info.centre.R ) }, uRad: { value: info.radius }, uLid: { value: 0 }, uIrisIn: { value: new THREE.Color( iris[ 0 ] ) }, uIrisOut: { value: new THREE.Color( iris[ 1 ] ) } };
	return patch( m, 'eye', ( s ) => {

		Object.assign( s.uniforms, u );
		s.vertexShader = s.vertexShader.replace( '#include <common>', '#include <common>\nvarying vec3 vRest;' ).replace( '#include <begin_vertex>', '#include <begin_vertex>\nvRest = position;' );
		s.fragmentShader = s.fragmentShader
			.replace( '#include <common>', '#include <common>\nvarying vec3 vRest; uniform vec3 uL, uR; uniform float uRad, uLid; uniform vec3 uIrisIn, uIrisOut;' )
			.replace( '#include <map_fragment>', /* glsl */`#include <map_fragment>
				vec3 e = ( vRest - ( vRest.x > 0.0 ? uL : uR ) ) / uRad;
				float r = length( e.xy );
				float iris = 1.0 - smoothstep( 0.46, 0.53, r ), ang = atan( e.y, e.x );
				// iris built from radial fibres: dark rim, amber collarette, true black pupil
				float fib = 0.5 + 0.22 * sin( ang * 41.0 + sin( ang * 7.0 ) * 3.0 + r * 9.0 ) + 0.18 * sin( ang * 73.0 + 1.7 + r * 21.0 ) + 0.10 * sin( ang * 127.0 );
				float ri = saturate( ( r - 0.185 ) / 0.30 );
				vec3 irisC = mix( uIrisIn, uIrisOut, smoothstep( 0.05, 0.75, ri ) ) * mix( 0.55, 1.35, fib ) * mix( 1.0, 0.18, smoothstep( 0.62, 1.0, ri ) );
				irisC *= 0.8 + 0.6 * smoothstep( 0.25, - 0.45, e.y ); // light pools opposite the source
				irisC *= smoothstep( 0.175, 0.205, r );
				diffuseColor.rgb = mix( diffuseColor.rgb * vec3( 0.66, 0.61, 0.59 ), irisC, iris ); // sclera is never white
				float eyeAO = smoothstep( 0.62, 0.05, e.y - 0.05 ) * smoothstep( - 1.0, - 0.35, e.y ) * smoothstep( 1.0, 0.55, abs( e.x ) );
				diffuseColor.rgb *= mix( 0.22, 1.0, eyeAO );
			` )
			.replace( '#include <aomap_fragment>', 'reflectedLight.indirectSpecular *= eyeAO * ( 1.0 - iris ); reflectedLight.directSpecular *= 1.0 - iris;' ) // the cornea owns the iris highlight;

	} );

}

/** Clear wet shell over the iris: adds only its reflections. */
export function corneaMaterial() {

	return patch( new THREE.MeshPhysicalMaterial( { color: 0x000000, roughness: 0.035, metalness: 0, ior: 1.38, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, envMapIntensity: 0.34 } ), 'cornea', ( s ) => { // the wet eye catches the lamps: a window of light high up and a small one below, where a photographer puts them. They stay with the lamps while the eye turns under them

		s.fragmentShader = s.fragmentShader.replace( '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
			{ vec3 r = reflect( - normalize( vViewPosition ), normalize( vNormal ) ); vec2 q = r.xy / max( 0.05, 1.0 + r.z ) - vec2( - 0.15, 0.19 ), b = r.xy / max( 0.05, 1.0 + r.z ) - vec2( 0.13, - 0.16 ); float fw = max( 0.012, fwidth( q.x ) * 1.1 ), big = 0.074 + min( 0.06, fw * 0.5 );
			float key = ( 1.0 - smoothstep( big - fw, big + fw, abs( q.x + q.y * 0.12 ) ) ) * ( 1.0 - smoothstep( big * 1.25 - fw, big * 1.25 + fw, abs( q.y ) ) ), low = 1.0 - smoothstep( 0.034 - fw, 0.034 + fw, length( b ) ); totalEmissiveRadiance += vec3( 1.0, 0.985, 0.96 ) * step( 0.0, r.z + 0.35 ) * ( key * 0.95 + low * 0.34 ); }` );

	} );

}

/** GYM3D wordmark as a coverage texture: the chest print and the woven label. */
let mark; function wordmark() {

	if ( mark ) return mark; const c = document.createElement( 'canvas' ); c.width = 1024; c.height = 256; const g = c.getContext( '2d' );
	mark = new THREE.CanvasTexture( c ); mark.anisotropy = 8;
	const draw = () => { g.fillStyle = '#000'; g.fillRect( 0, 0, 1024, 256 ); g.fillStyle = '#fff'; g.font = '900 250px Archivo, "Arial Black", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; const w = g.measureText( 'GYM3D' ).width, k = 960 / w; g.setTransform( k, 0, 0, 1, 512, 218 ); g.fillText( 'GYM3D', 0, 0 ); g.setTransform( 1, 0, 0, 1, 0, 0 ); mark.needsUpdate = true; };
	draw(); document.fonts?.load( '900 250px Archivo' ).then( draw, () => {} ); return mark;

}

const KIND = { tee: 0, shorts: 1, pants: 2, top: 3, base: 4, socks: 5, shoe: 6, crew: 7, tank: 7, short: 7, tights: 7 }, TONE = { crew: 'a', tank: 'a', short: 'b', tights: 'b', tee: 'a', shorts: 'b', pants: 'a', top: 'b', base: 'b', socks: 'c', shoe: 'c' };

/** Clothes. One tone each; what separates them is cloth: jersey, crisp nylon, rib, foam. Stitching, ribbing and prints are drawn from
 *  distances stored on the mesh, so they stay sharp at any zoom. at = { neck, ankle, hem } landmarks in the rest pose. */
export function clothMaterial( name, W, { detail = true, at } = {} ) {

	const tex = detailTextures(), kind = KIND[ name ], nylon = kind === 1 || kind === 2, foam = kind === 6;
	const m = new THREE.MeshPhysicalMaterial( { color: 0xffffff, roughness: 0.8, metalness: 0, specularIntensity: nylon ? 0.75 : 0.45, sheen: foam ? 0 : nylon ? 0.25 : 0.55, sheenRoughness: nylon ? 0.35 : 0.55, side: THREE.DoubleSide } );
	const c = ( x ) => ( { value: new THREE.Color( x ) } );
	const u = m.userData.uniforms = { tKnit: { value: tex.knit }, tMark: { value: wordmark() }, cA: c( W[ TONE[ name ] ] ), cC: c( W.c ), cL: c( W.label2 ), uNeck: { value: at.neck }, uAnkle: { value: at.ankle }, uTag: { value: at.tag },
		uFab: { value: 0 }, uPat: { value: 0 }, uStock: { value: 1 }, cB: c( W.c ), cSole: c( W[ TONE[ name ] ] ), uTrim: { value: new THREE.Vector2( 0, 0 ) }, uZip: { value: 0 }, uBits: { value: new THREE.Vector4( 0, 0, 0, 0 ) }, uLower: { value: /short|tights/.test( name ) ? 1 : 0 }, uShoe: { value: 0 } };
	m.sheenColor.set( W.c ); m.userData.tone = ( w ) => { u.cA.value.set( w[ TONE[ name ] ] ); u.cC.value.set( w.c ); u.cL.value.set( w.label2 ); m.sheenColor.set( w.c ); };
	return patch( m, `cloth-${ kind }-${ detail }`, ( s ) => {

		Object.assign( s.uniforms, u );
		s.vertexShader = '#define CLOTH\n' + s.vertexShader.replace( '#include <common>', '#include <common>\n' + VARY_V ).replace( '#include <begin_vertex>', VARY_SET );
		s.fragmentShader = `#define KIND ${ kind }\n` + ( detail ? '#define DETAIL\n' : '' ) + s.fragmentShader
			.replace( '#include <common>', /* glsl */`#include <common>
				varying vec4 vField, vPanel; varying vec3 vRest, vRestN; varying float vAO;
				uniform sampler2D tKnit, tMark; uniform vec3 cA, cC, cL, uNeck, uAnkle, uTag;
				float aaw( float x ) { return max( fwidth( x ), 1e-5 ); }
				float line( float x, float w ) { float a = aaw( x ); return ( 1.0 - smoothstep( w - a, w + a, abs( x ) ) ) * min( 1.0, w / a * 1.5 ); }
				float band( float x, float lo, float hi ) { float a = aaw( x ); return smoothstep( lo - a, lo + a, x ) * ( 1.0 - smoothstep( hi - a, hi + a, x ) ); }
				// raised rib: x in ribs; returns ( slope, height ), fading out before it can shimmer
				vec2 ribs( float x ) { float k = 1.0 - smoothstep( 0.25, 0.7, fwidth( x ) ), a = fract( x ) * 6.2832; return vec2( - sin( a ), 0.5 + 0.5 * cos( a ) ) * k + vec2( 0.0, 0.5 * ( 1.0 - k ) ); }
				float gRough; vec3 gInside; vec2 gG, gRib; vec2 gUv; float gRibU, gShade, gH;
				uniform float uFab, uPat, uStock, uZip, uLower, uShoe; uniform vec3 cB, cSole; uniform vec2 uTrim; uniform vec4 uBits; // cloth, pattern, own cut or as built, zip length; second colour, sole; rib at hems and collar; pocket, cords, print, side stripe
				float h31( vec3 p ) { p = fract( p * vec3( 0.1031, 0.1030, 0.0973 ) ); p += dot( p, p.yzx + 33.33 ); return fract( ( p.x + p.y ) * p.z ); }
				float ns( vec3 p ) { vec3 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( mix( h31( i ), h31( i + vec3( 1, 0, 0 ) ), f.x ), mix( h31( i + vec3( 0, 1, 0 ) ), h31( i + vec3( 1, 1, 0 ) ), f.x ), f.y ), mix( mix( h31( i + vec3( 0, 0, 1 ) ), h31( i + vec3( 1, 0, 1 ) ), f.x ), mix( h31( i + vec3( 0, 1, 1 ) ), h31( i + 1.0 ), f.x ), f.y ), f.z ); }
				float fbm( vec3 p ) { return ns( p ) * 0.55 + ns( p * 2.1 + 5.2 ) * 0.28 + ns( p * 4.3 + 1.7 ) * 0.17; }
			` )
			.replace( 'void main() {', BUMP + 'void main() {' )
			.replace( '#include <map_fragment>', /* glsl */`
				float hem = vField.x; vec3 an = abs( normalize( vRestN ) ); float turned = 0.0;
				#if ( KIND >= 3 && KIND <= 5 ) || KIND == 7
					if ( hem < 0.0 ) discard;
				#endif
				vec3 col = cA; gRough = 0.86; gG = vec2( 0.0 ); gRib = vec2( 0.0, 1.0 ); gRibU = 0.0; gShade = 1.0; gH = 0.0; gInside = vec3( 0.0 );
				gUv = ( an.y > max( an.x, an.z ) * 1.05 ? vRest.xz : an.x > an.z ? vRest.zy : vRest.xy ) * 46.0; float knit = 1.0; // seen from the side it faces, so that no thread is drawn out over the shoulder
				#if KIND == 0
					turned = vField.w; float nk = vField.z, seam = line( vField.y, 0.0007 );
					float collar = 1.0 - smoothstep( 0.0205, 0.0215, nk );
					gRibU = atan( vRest.x - uNeck.x, vRest.z - uNeck.z ) * 34.0; gRib = ribs( gRibU ); gRib.x *= collar; gRib.y = mix( 1.0, gRib.y, collar );
					knit = 1.0 - collar;
					gShade *= 1.0 - 0.45 * line( nk - 0.0212, 0.0008 ) - 0.38 * seam;
					// twin needle: two broken lines of thread with the cloth pulled in between
					float along = ( abs( vRest.x ) > 0.26 ? vRest.z : vRest.x + vRest.z ) * 330.0, dash = smoothstep( 0.18, 0.30, abs( fract( along ) - 0.5 ) * 2.0 );
					float st = ( line( hem - 0.0235, 0.0005 ) + line( hem - 0.0300, 0.0005 ) ) * ( 1.0 - collar ) * step( 0.03, nk ) + ( line( nk - 0.0245, 0.0004 ) );
					col = mix( col, cC, st * dash * 0.55 ); gShade *= 1.0 - 0.30 * st * ( 1.0 - dash );
					// puff print, tone on tone, on the left of the chest
					vec2 pu = ( vRest.xy - uTag.xy ) / vec2( 0.112, 0.028 ) + 0.5; float inP = step( 0.0, pu.x ) * step( pu.x, 1.0 ) * step( 0.0, pu.y ) * step( pu.y, 1.0 ) * step( 0.0, vRestN.z );
					float pr = smoothstep( 0.35, 0.65, texture2D( tMark, pu ).r ) * inP; col = mix( col, cL, pr ); gRough = mix( gRough, 0.42, pr ); knit *= 1.0 - pr;
				#elif KIND == 1 || KIND == 2
					turned = vField.w; float wb = vField.z, bandW = 1.0 - smoothstep( 0.036, 0.040, wb );
					float side2 = sign( vRest.x ), cuff = 0.0; float ang = atan( vRest.x, vRest.z - 0.01 );
					#if KIND == 2
						cuff = step( 0.2, wb ) * ( 1.0 - smoothstep( 0.028, 0.032, hem ) ); ang = mix( ang, atan( vRest.x - side2 * uAnkle.x, vRest.z - uAnkle.z ), step( 0.3, wb ) );
					#endif
					float gather = max( bandW, cuff ); gRibU = ang * ( cuff > 0.5 ? 15.0 : 30.0 ) + 0.16 * sin( vRest.y * 260.0 ); gRib = ribs( gRibU ); gRib.x *= gather * 0.8; gRib.y = mix( 1.0, gRib.y, gather );
					gRough = 0.46; gUv *= 2.2; knit = 0.35;
					float seam = line( vField.y, 0.0006 ), dash = smoothstep( 0.18, 0.30, abs( fract( vRest.y * 380.0 ) - 0.5 ) * 2.0 );
					gShade *= 1.0 - 0.45 * seam - 0.35 * line( wb - 0.0385, 0.0008 );
					float st = ( line( vField.y - 0.0055, 0.0004 ) * dash + line( hem - 0.021, 0.0004 ) * step( 0.1, wb ) * smoothstep( 0.18, 0.30, abs( fract( ( vRest.x + vRest.z ) * 330.0 ) - 0.5 ) * 2.0 ) ); col = mix( col, cC, st * 0.5 );
					// ripstop grid
					vec2 rg = abs( fract( gUv * 1.55 ) - 0.5 ); float gr = smoothstep( 0.44, 0.49, max( rg.x, rg.y ) ) * ( 1.0 - smoothstep( 0.2, 0.6, fwidth( gUv.x ) * 1.55 ) ); col *= 1.0 + 0.10 * gr;
					// woven label, folded over the hem of the left leg
					vec2 pu = ( vRest.xy - uTag.xy ) / vec2( 0.052, 0.0165 ) + 0.5; float inP = band( pu.x, 0.0, 1.0 ) * band( pu.y, 0.0, 1.0 ) * step( 0.0, vRestN.z );
					float pr = smoothstep( 0.35, 0.65, texture2D( tMark, ( pu - 0.5 ) * vec2( 1.16, 1.5 ) + 0.5 ).r ) * step( abs( pu.x - 0.5 ), 0.43 ) * step( abs( pu.y - 0.5 ), 0.33 );
					col = mix( col, mix( cL, cA * 0.35, pr ), inP ); gRough = mix( gRough, 0.7, inP );
				#elif KIND == 3
					// one continuous rib from collar to hem
					gRibU = ( an.x > an.z * 1.4 ? vRest.z : vRest.x ) * 330.0; gRib = ribs( gRibU ); knit = 0.0; gRough = 0.8;
					gShade *= 1.0 - 0.35 * line( hem - 0.010, 0.0006 ); if ( hem < 0.010 ) { gRib.x *= 0.25; gRib.y = mix( 1.0, gRib.y, 0.25 ); }
				#elif KIND == 4
					gRough = 0.62; knit = 0.5; gShade *= 1.0 - 0.35 * line( hem - 0.012, 0.0006 );
				#elif KIND == 5
					gRibU = vPanel.y * 22.0; gRib = ribs( gRibU ); knit = 0.25; gShade *= 1.0 - 0.4 * line( hem - 0.028, 0.0010 );
				#elif KIND == 7
					// training kit: fine interlock knit, flatlocked seams, a folded and twice-stitched hem, bonded waist and collar
					turned = 0.0; gRough = 0.74; gUv *= 1.9; knit = 0.62; float ed = min( hem, max( vField.z, 0.0 ) + 0.0 ), seam = line( vField.y, 0.0009 ), dash = smoothstep( 0.18, 0.30, abs( fract( ( vRest.x + vRest.z ) * 360.0 ) - 0.5 ) * 2.0 ), sewn = uStock > 0.5 || uLower < 0.5 ? 1.0 : step( 1.9, vPanel.y ); seam *= sewn;
					vec2 gh = vec2( length( dFdx( vField.xz ) ), length( dFdy( vField.xz ) ) ), gr = vec2( length( dFdx( vRest ) ), length( dFdy( vRest ) ) ); float real = smoothstep( 0.45, 0.8, max( gh.x, gh.y ) / max( max( gr.x, gr.y ), 1e-6 ) ); // stitching only where the edge distance is a true distance
					float st = real * line( hem - 0.0150, 0.0004 ) + real * line( hem - 0.0185, 0.0004 ) + line( abs( vField.y ) - 0.0032, 0.0004 ) * step( abs( vField.y ), 0.006 ) * sewn;
					gShade *= 1.0 - 0.30 * seam - 0.28 * real * line( hem - 0.0215, 0.0008 ) - 0.22 * st * ( 1.0 - dash ); col = mix( col, cC, st * dash * 0.5 ); gRough = mix( gRough, 0.6, step( hem, 0.02 ) );
					vec4 pn = uStock > 0.5 ? vec4( vPanel.x, 0.0, 0.0, vPanel.y ) : vPanel; float part = pn.y, nkd = vField.z, atNeck = ( 1.0 - smoothstep( 0.002, 0.004, nkd - hem ) ) * ( 1.0 - uLower ), aw = abs( pn.w ), sideD = ( aw - 1.55 ) * mix( 0.13, 0.07, step( 0.5, part ) ); if ( part < 0.5 && pn.x > uNeck.y - 0.165 && uLower < 0.5 ) sideD = 1.0; // stripes run down the sleeve, and down the side from the armpit

					vec3 round3 = vec3( pn.x, cos( pn.w ), sin( pn.w ) ); // along the limb or the trunk, and once round it without a seam
					if ( uPat > 0.5 ) { // pattern, printed on the cloth
						vec3 q = vRest; vec3 lo = cA * 0.62, hi = mix( cA, vec3( 1.0 ), 0.22 );
						if ( uPat < 1.5 ) { float s3 = line( abs( sideD ) - 0.013, 0.0045 ) + line( sideD, 0.0045 ); col = mix( col, cB, min( s3, 1.0 ) ); }
						else if ( uPat < 2.5 ) { float a = fbm( q * vec3( 11.0, 15.0, 11.0 ) ), b = fbm( q * vec3( 13.0, 17.0, 13.0 ) + 9.0 ), w0 = aaw( a ), w1 = aaw( b ); col = mix( col, lo, smoothstep( 0.50 - w0, 0.50 + w0, a ) ); col = mix( col, cB, smoothstep( 0.56 - w1, 0.56 + w1, b ) ); col = mix( col, lo * 0.55, smoothstep( 0.60 - w0, 0.60 + w0, fbm( q * 14.0 + 21.0 ) ) ); }
						else if ( uPat < 3.5 ) { float a = fbm( q * 6.0 ), b = fbm( q * 6.0 + vec3( a * 3.2, a * 2.2, 4.0 ) ); col = mix( col, cB, smoothstep( 0.42, 0.62, b ) ); col *= 0.9 + 0.2 * a; }
						else if ( uPat < 4.5 ) { float k = uLower > 0.5 ? smoothstep( -0.0008, 0.0008, hem - 0.150 ) : part > 0.5 ? step( pn.x, 0.0 ) + smoothstep( 0.2392, 0.2408, pn.x ) : 1.0 - smoothstep( 0.1592, 0.1608, nkd + 0.22 * abs( vRest.x ) ); col = mix( col, cB, uLower > 0.5 ? 1.0 - k : k ); }
						else if ( uPat < 5.5 ) { float k = uLower > 0.5 ? smoothstep( 0.50, 0.04, hem ) : smoothstep( 0.08, 0.46, part > 0.5 ? pn.x : nkd ); col = mix( col, cB, k * k * ( 3.0 - 2.0 * k ) ); }
						else if ( uPat < 6.5 ) { float v = ( part > 0.5 ? pn.x : vRest.y ) / 0.046, a = aaw( v ), t = abs( fract( v ) - 0.5 ) * 2.0; col = mix( col, cB, smoothstep( 0.52 - a * 2.0, 0.52 + a * 2.0, t ) ); }
						else if ( uPat < 7.5 ) { float sp = ns( vec3( gUv * vec2( 27.0, 8.0 ), 1.0 ) ), kf = 1.0 - smoothstep( 0.3, 1.2, fwidth( gUv.x ) * 27.0 ), sw = ns( vec3( gUv * vec2( 5.0, 1.6 ), 4.0 ) ); col = mix( col, mix( cA, cB, 0.6 ), mix( 0.45, smoothstep( 0.30, 0.78, sp ), kf ) * ( 0.8 + 0.4 * sw ) ); }
						else { vec2 v = vec2( ( part > 0.5 ? pn.w * 0.055 : uLower > 0.5 ? pn.w * 0.085 : pn.w * 0.16 ), pn.x ) / 0.052, a = vec2( aaw( v.x ), aaw( v.y ) ), t = abs( fract( v ) - 0.5 ) * 2.0, g2 = smoothstep( 0.55 - a * 2.0, 0.55 + a * 2.0, t ); col = mix( col, cB, ( g2.x + g2.y ) * 0.36 ); col = mix( col, lo, 0.5 * max( smoothstep( 0.90, 0.94, t.x ), smoothstep( 0.90, 0.94, t.y ) ) ); }
					}
					if ( uBits.w > 0.5 ) col = mix( col, cB, line( sideD, 0.0085 ) );
					// cloth
					float folds = 0.0; if ( uFab > 1.5 && uFab < 2.5 ) { gRough = 0.44; gUv *= 1.15; knit = 0.30; vec2 rg = abs( fract( gUv * 1.55 ) - 0.5 ); col *= 1.0 + 0.09 * smoothstep( 0.44, 0.49, max( rg.x, rg.y ) ) * ( 1.0 - smoothstep( 0.2, 0.6, fwidth( gUv.x ) * 1.55 ) ); }
					else if ( uFab > 2.5 && uFab < 3.5 ) { gRough = 0.96; gUv *= 0.62; knit = 0.85; }
					else if ( uFab > 3.5 && uFab < 4.5 ) { gRough = 0.50; gUv *= 1.3; knit = 0.32; }
					else if ( uFab > 4.5 && uFab < 5.5 ) { vec2 hx = gUv * vec2( 0.9, 0.52 ); vec2 c1 = fract( hx ) - 0.5, c2 = fract( hx + 0.5 ) - 0.5; float dt = min( length( c1 ), length( c2 ) ), kf = 1.0 - smoothstep( 0.15, 0.5, fwidth( hx.x ) ); gShade *= mix( 0.90, mix( 0.45, 1.0, smoothstep( 0.17, 0.24, dt ) ), kf ); gRough = 0.7; knit = 0.2; }
					else if ( uFab > 5.5 ) { gRough = 0.90; gUv *= 0.8; knit = 0.8; }
					if ( uStock < 0.5 && uFab > 0.5 && uFab < 1.5 ) { gRibU = ( part > 0.5 ? pn.w * 26.0 : ( an.x > an.z * 1.4 ? vRest.z : vRest.x ) * 330.0 ); gRib = ribs( gRibU ); knit = 0.0; }
					if ( uStock < 0.5 ) {

						// ribbed cuffs, hem and collar
						float wd = mix( uTrim.x, uTrim.y, atNeck ), inR = step( 0.0005, wd ) * ( 1.0 - smoothstep( wd - 0.0006, wd + 0.0006, hem ) ), turns = atNeck > 0.5 ? 26.0 : part > 1.5 ? 24.0 : part > 0.5 ? 17.0 : 46.0;
						if ( wd > 0.0 ) { vec2 rb = ribs( pn.w * turns ); gRibU = mix( gRibU, pn.w * turns, inR ); gRib = mix( gRib, rb, inR ); knit *= 1.0 - 0.7 * inR; gShade *= 1.0 - 0.5 * line( hem - wd, 0.0012 ); }
						// folds: rings where a sleeve or a leg gathers, long drapes on the trunk; only where the cloth is loose
						float gath = part > 0.5 ? 0.35 + 0.9 * smoothstep( 0.24, 0.05, hem ) + 0.6 * exp( - pow( ( pn.x - ( part > 1.5 ? 0.52 : 0.29 ) ) / 0.09, 2.0 ) ) : 0.30 + 0.75 * smoothstep( 0.20, 0.05, hem );
						float n1 = ns( vec3( round3.x * 36.0 + 1.6 * round3.y, round3.yz * 1.9 + part * 7.0 ) ), n2 = ns( vec3( round3.x * 13.0, round3.yz * 3.4 + 3.0 + part * 5.0 ) ); folds = pn.z * smoothstep( wd, wd + 0.03, hem );
						gH = folds * gath * ( pow( n1, 1.6 ) * 0.0046 + n2 * 0.0060 ); gShade *= 1.0 - folds * 0.16 * gath * ( 1.0 - smoothstep( 0.15, 0.5, n1 ) );
						if ( uZip > 0.0 && vRestN.z > 0.0 && nkd < uZip ) { float zx = abs( vRest.x ), tz = step( 0.5, fract( vRest.y * 260.0 ) ); col = mix( col, mix( cB, cB * 0.45, tz ), 1.0 - smoothstep( 0.0028, 0.0036, zx ) ); gRough = mix( gRough, 0.35, 1.0 - smoothstep( 0.0028, 0.0036, zx ) ); gShade *= 1.0 - 0.42 * line( zx - 0.0075, 0.0009 ); }
						if ( uBits.x > 0.5 && vRestN.z > 0.0 && part < 0.5 ) { float px = abs( vRest.x ), py = vField.w - uTrim.x, slope = 0.152 - 0.55 * max( 0.0, py - 0.055 ); float ds = min( slope - px, 0.150 - py ), ln = line( ds, 0.0010 ) * step( 0.0, py ); gShade *= 1.0 - 0.45 * ln - 0.16 * line( ds - 0.006, 0.0005 ) * step( 0.0, py ); gH += 0.0016 * smoothstep( -0.002, 0.002, ds ) * step( 0.0, py ); }
						if ( uBits.y > 0.5 && vRestN.z > 0.0 && part < 0.5 ) { float cx = abs( abs( vRest.x ) - 0.036 - 0.03 * nkd ), ln = nkd - 0.130 + 0.012 * step( 0.0, vRest.x ), in1 = ( 1.0 - smoothstep( 0.0024, 0.0030, cx ) ) * step( ln, 0.0 ); col = mix( col, cB * ( ln > -0.012 ? 0.6 : 1.0 ), in1 ); gH += 0.0026 * sqrt( max( 0.0, 1.0 - cx * cx / 0.000008 ) ) * step( ln, 0.0 ); gShade *= 1.0 - 0.35 * ( smoothstep( 0.0028, 0.0034, cx ) - smoothstep( 0.0036, 0.0065, cx ) ) * step( ln, 0.0 ); }

					}
					if ( uBits.z > 0.5 ) { // a print: small on the left, wide across the chest, or across the back; on the thigh for trousers and shorts
						float fr = vRestN.z; vec2 c0, sz; if ( uLower > 0.5 ) { c0 = vec2( vRest.x * 1.0 - 0.098, hem - 0.045 - 0.0 ); sz = vec2( 0.066, 0.0165 ); } else if ( uBits.z < 1.5 ) { c0 = vec2( vRest.x - 0.072, 0.108 - nkd ); sz = vec2( 0.066, 0.0165 ); } else { c0 = vec2( uBits.z < 2.5 ? vRest.x : - vRest.x, ( uBits.z < 2.5 ? 0.128 : 0.170 ) - nkd ); sz = uBits.z < 2.5 ? vec2( 0.205, 0.0512 ) : vec2( 0.255, 0.064 ); }
						vec2 pu = c0 / sz + 0.5; float ok = step( 0.0, pu.x ) * step( pu.x, 1.0 ) * step( 0.0, pu.y ) * step( pu.y, 1.0 ) * step( 0.0, uBits.z > 2.5 ? - fr : fr ) * ( part > 0.5 && uLower < 0.5 ? 0.0 : 1.0 ), pr = smoothstep( 0.35, 0.65, texture2D( tMark, pu ).r ) * ok; col = mix( col, cB, pr ); gRough = mix( gRough, 0.45, pr ); knit *= 1.0 - 0.8 * pr;
					}
				#else
					// shoe: a knitted or welded upper, foam, rubber, laces. vField: along the foot 0 to 1, height ( over the ground for the sole, under the collar for the upper ), part, distance to the lacing or the top line
					float ft = vField.x, fh = vField.y, part6 = vField.z, fe = vField.w, sd = vPanel.z, al = vPanel.x; knit = 0.0; vec2 pv = an.y > 0.62 ? vPanel.xz : vPanel.xy; float lum = dot( cA, vec3( 0.33 ) ); vec3 deep = cA * ( lum > 0.35 ? 0.80 : 1.0 ) + ( lum > 0.35 ? 0.0 : 0.045 );
					if ( part6 < 0.5 || part6 > 3.5 ) { // upper, and the lining at 4
						bool inside6 = part6 > 3.5; col = cA; gRough = 0.82; gUv = pv * vec2( 92.0, 118.0 ); knit = inside6 ? 0.5 : 0.75;
						float open6 = smoothstep( 0.52, 0.66, ft ) * smoothstep( 0.97, 0.88, ft ) * smoothstep( 0.0, 0.010, fe ); // the forefoot breathes: a grid of small eyelets
						vec2 hx = pv * vec2( 235.0, 270.0 ); hx.x += 0.5 * step( 0.5, fract( hx.y * 0.5 ) ); vec2 hc = fract( hx ) - 0.5; float far6 = 1.0 - smoothstep( 0.25, 0.75, max( fwidth( hx.x ), fwidth( hx.y ) ) ), hole = 1.0 - smoothstep( 0.20, 0.32, length( hc ) );
						float heel6 = smoothstep( 0.27, 0.262, ft + 0.45 * max( 0.0, vPanel.y - 0.020 ) ), guard = smoothstep( 0.004, 0.0032, vPanel.y - 0.010 - 0.016 * smoothstep( 0.80, 1.0, ft ) ), stay = smoothstep( 0.0088, 0.0082, fe ) * step( 0.0, fe ), tong = step( fe, 0.0 ), wave = 0.0, lines = 0.0;
						if ( ! inside6 ) {
							if ( uShoe < 0.5 || uShoe > 1.5 && uShoe < 2.5 ) { // sock-like knit, tighter over the heel, one pull tab
								col = mix( col, deep, 0.55 * heel6 ); col = mix( col, col * mix( 0.55, 0.86, 1.0 - far6 ), open6 * mix( 0.4, hole, far6 ) ); col = mix( col, cB, smoothstep( 0.0058, 0.0052, abs( sd ) ) * step( ft, 0.06 ) * step( fh, 0.030 ) );
							} else if ( uShoe < 3.5 ) { // trainer: open mesh, welded toe guard, fine ribs over the midfoot in the shoe's own tone
								col = mix( col, col * mix( 0.5, 0.82, 1.0 - far6 ), open6 * mix( 0.4, hole, far6 ) ); lines = line( fract( ( al + vPanel.y * 0.9 ) * 165.0 ) - 0.5, 0.20 ) * smoothstep( 0.36, 0.40, ft ) * smoothstep( 0.62, 0.58, ft ) * step( 0.006, vPanel.y ); col = mix( col, deep, max( heel6, guard * step( 0.70, ft ) ) ); gShade *= 1.0 - 0.16 * lines;
							} else if ( uShoe < 4.5 ) { // racer: a see-through film with dots that fade out from the heel
								gRough = 0.46; knit = 0.3; float w6 = abs( fract( ( pv.x + pv.y ) * 260.0 ) - 0.5 ), w7 = abs( fract( ( pv.x - pv.y ) * 260.0 ) - 0.5 ); col *= mix( 0.90, 0.78 + 0.30 * smoothstep( 0.18, 0.30, min( w6, w7 ) ), far6 ); { vec2 dg = pv * 300.0, dc = fract( dg ) - 0.5; float grow = 0.42 * smoothstep( 0.26, 0.02, ft ); wave = ( 1.0 - smoothstep( grow - 0.06, grow + 0.02, length( dc ) ) ) * step( 0.03, grow ); wave = mix( grow, wave, 1.0 - smoothstep( 0.25, 0.7, fwidth( dg.x ) + fwidth( dg.y ) ) ); } col = mix( col, cB, wave );
							} else if ( uShoe < 5.5 ) { // lifting shoe: leather, a stitched toe cap
								gRough = 0.52; knit = 0.10; float cap = ft - 0.755 - 0.35 * sd * sd / 0.0025 * 0.10; gShade *= 1.0 - 0.45 * line( cap, 0.0040 ) - 0.30 * line( cap - 0.012, 0.0022 ) * step( 0.5, fract( sd * 330.0 ) ); col = mix( col, deep, max( heel6, step( 0.0, cap ) * 0.5 ) );
							} else if ( uShoe < 6.5 ) { // court: panels, a padded collar with a sewn line
								col = mix( col, col * mix( 0.6, 0.85, 1.0 - far6 ), open6 * 0.8 * mix( 0.4, hole, far6 ) ); float pn6 = vPanel.y - 0.030 - 0.018 * sin( ft * 9.0 + 0.4 ); col = mix( col, deep, max( heel6, smoothstep( 0.0008, -0.0008, pn6 ) ) ); gShade *= 1.0 - 0.35 * line( pn6, 0.0009 ) - 0.30 * line( fh - 0.034, 0.0009 );
							} else if ( uShoe < 7.5 ) { // cross-trainer: a cage over the midfoot
								col = mix( col, col * mix( 0.55, 0.84, 1.0 - far6 ), open6 * mix( 0.4, hole, far6 ) ); vec2 cg = vec2( al * 46.0 + vPanel.y * 26.0, al * 46.0 - vPanel.y * 40.0 ); lines = max( line( fract( cg.x ) - 0.5, 0.075 ), line( fract( cg.y ) - 0.5, 0.075 ) ) * smoothstep( 0.30, 0.33, ft ) * smoothstep( 0.68, 0.65, ft ); col = mix( col, deep * 0.9, max( lines, max( heel6, guard ) ) ); gRough = mix( gRough, 0.45, lines );
							} else { // trail: ripstop, a rubber bumper round the toe
								vec2 rp = abs( fract( pv * 210.0 ) - 0.5 ); col *= 1.0 + 0.10 * smoothstep( 0.43, 0.48, max( rp.x, rp.y ) ) * far6; float bump6 = smoothstep( 0.0008, -0.0008, vPanel.y - 0.012 - 0.022 * smoothstep( 0.82, 1.0, ft ) ); col = mix( col, mix( deep, cB, 0.35 ), bump6 * smoothstep( 0.60, 0.72, ft ) ); col = mix( col, deep, heel6 ); gRough = mix( gRough, 0.6, bump6 );
							}
							col = mix( col, deep, stay * 0.75 ); gRough = mix( gRough, 0.5, stay ); knit *= 1.0 - 0.7 * stay; gShade *= 1.0 - 0.45 * line( fe, 0.0010 ) - 0.28 * line( fe - 0.0085, 0.0005 ) - 0.12 * tong - 0.25 * line( fh - 0.0065, 0.0006 ) * step( fh, 0.02 );
						} else { col = deep * 0.75; }
					} else if ( part6 < 1.5 ) { // sole
						bool thin = uShoe < 0.5 || uShoe > 1.5 && uShoe < 2.5; float rub = thin ? 0.0018 : uShoe > 4.5 && uShoe < 5.5 ? 0.0036 : uShoe > 7.5 ? 0.0052 : 0.0030; col = cSole; gRough = 0.60; float under6 = smoothstep( -0.55, -0.75, vRestN.y );
						if ( uShoe > 3.5 && uShoe < 4.5 ) { float pl6 = fh - 0.0125 - 0.006 * smoothstep( 0.55, 0.95, ft ) + 0.004 * smoothstep( 0.35, 0.0, ft ); col = mix( col, cB, smoothstep( 0.0011, 0.0008, abs( pl6 ) ) ); col = mix( col, mix( cSole, cB, 0.35 ), smoothstep( 0.35, -0.05, ft ) * 0.6 ); }
						if ( uShoe > 4.5 && uShoe < 5.5 ) { col = mix( cSole, cB, 0.0 ); float ly = fract( fh * 260.0 ); gShade *= 1.0 - 0.14 * step( 0.004, fh ) * smoothstep( 0.42, 0.5, abs( ly - 0.5 ) ) * step( ft, 0.62 ); gRough = 0.42; }
						if ( uShoe > 2.5 && uShoe < 3.5 || uShoe > 5.5 && uShoe < 6.5 ) gShade *= 1.0 - 0.22 * line( fe - 0.0085, 0.0007 ) * step( fe, 0.02 );
						vec3 rubber = mix( cSole * 0.22, cB, 0.12 ) + 0.012; float r6 = max( under6, smoothstep( rub + 0.0003, rub - 0.0003, fh ) ); if ( thin ) r6 *= 0.85; col = mix( col, rubber, r6 ); gRough = mix( gRough, 0.74, r6 );
						if ( under6 > 0.0 ) { vec2 q = vPanel.xz; float kf = 1.0 - smoothstep( 0.2, 0.7, fwidth( q.x ) * 190.0 ), gr6 = thin ? 1.0 - smoothstep( 0.30, 0.38, length( fract( vec2( q.x + 0.5 * step( 0.5, fract( q.y * 60.0 ) ) / 120.0, q.y ) * 120.0 ) - 0.5 ) ) : uShoe > 5.5 && uShoe < 6.5 ? step( 0.5, fract( q.x * 150.0 + abs( fract( q.y * 55.0 ) - 0.5 ) * 2.6 ) ) : step( 0.32, fract( q.x * 95.0 + abs( q.y ) * 40.0 ) ); col *= mix( 1.0, mix( 0.55, 1.12, gr6 ), kf * under6 ); }
						col = mix( col * 0.62, col, smoothstep( 0.35, 0.95, vAO ) );
					} else if ( part6 < 2.5 ) { col = cB; gRough = 0.78; gUv = pv * 240.0; knit = 0.9; } // lace
					else { col = mix( cB, cA, 0.12 ); gRough = 0.66; gUv = pv * 190.0; knit = 0.5; gShade *= 1.0 - 0.35 * line( abs( fract( al * 60.0 ) - 0.5 ) - 0.40, 0.02 ); } // strap
					vec4 fo = texture2D( tKnit, gUv ); gG = ( fo.rg * 2.0 - 1.0 ) * mix( 0.05, 0.42, knit ); col *= mix( 1.0, mix( 0.80, 1.06, fo.b ), knit ) * gShade;
				#endif
				#if KIND != 6
					vec4 kn4 = texture2D( tKnit, gUv );
					#ifdef DETAIL
						gG += ( kn4.rg * 2.0 - 1.0 ) * 0.42 * knit;
					#endif
					col *= mix( 1.0, mix( 0.84, 1.05, kn4.b ), knit ); col *= mix( 0.66, 1.06, gRib.y ); col *= gShade;
				#endif
				if ( ! gl_FrontFacing ) col *= 0.68; gInside = gl_FrontFacing ? vec3( 0.0 ) : col * 0.55; // inside of the cloth, in the shade of the body it lies on: light comes through the knit, so it is never black
				diffuseColor.rgb = col;
			` )
			.replace( '#include <roughnessmap_fragment>', 'float roughnessFactor = gRough;' )
			.replace( '#include <normal_fragment_maps>', /* glsl */`
				normal = tiltNormal( normal, - vViewPosition, gUv, gG );
				#if KIND == 7
					if ( gH != 0.0 || uStock < 0.5 ) { vec3 dpx = dFdx( - vViewPosition ), dpy = dFdy( - vViewPosition ), r1 = cross( dpy, normal ), r2 = cross( normal, dpx ); float det = dot( dpx, r1 ) * ( gl_FrontFacing ? 1.0 : - 1.0 ); vec3 gr3 = sign( det ) * ( dFdx( gH ) * r1 + dFdy( gH ) * r2 ); normal = normalize( abs( det ) * normal - gr3 ); }
				#endif
				#if KIND != 6 && KIND != 4
					normal = tiltNormal( normal, - vViewPosition, vec2( gRibU, 0.0 ), vec2( - gRib.x * 0.75, 0.0 ) );
				#endif
			` )
			.replace( '#include <aomap_fragment>', /* glsl */`
				float ao = vAO; vec3 aoT = pow( vec3( ao ), 1.25 - 0.45 * diffuseColor.rgb ); // light in a fold has bounced off the same colour
				reflectedLight.indirectDiffuse *= aoT; reflectedLight.directDiffuse *= mix( vec3( 1.0 ), aoT, 0.5 ); reflectedLight.indirectSpecular *= ao * ao; reflectedLight.directSpecular *= ao;
				#ifdef USE_SHEEN
					sheenSpecularIndirect *= ao; sheenSpecularDirect *= ao;
				#endif
				totalEmissiveRadiance += gInside;
			` );

	} );

}

/** Polished silver, and the mirrored lens of the shield, which takes the colour of the world. */
export function metalMaterial( name, W ) {

	const lens = name === 'shield', m = new THREE.MeshPhysicalMaterial( { color: 0xe9eaec, metalness: 1, roughness: lens ? 0.05 : 0.14, side: lens ? THREE.DoubleSide : THREE.FrontSide, envMapIntensity: lens ? 1.15 : 0.8 } );
	if ( ! lens ) {

		m.userData.tone = () => {}; if ( name !== 'chain' ) return m;
		return patch( m, 'chain', ( s ) => { // links shade each other

			s.vertexShader = s.vertexShader.replace( '#include <common>', '#include <common>\nattribute float _ao; varying float vAO;' ).replace( '#include <begin_vertex>', '#include <begin_vertex>\nvAO = _ao;' );
			s.fragmentShader = s.fragmentShader.replace( '#include <common>', '#include <common>\nvarying float vAO;' ).replace( '#include <aomap_fragment>', 'float o = smoothstep( 0.15, 0.95, vAO ); reflectedLight.indirectSpecular *= o; reflectedLight.directSpecular *= o * 0.6;' );

		} );

	}
	const u = m.userData.uniforms = { cLens: { value: new THREE.Color( W.lens ) } }; m.userData.tone = ( w ) => u.cLens.value.set( w.lens );
	return patch( m, 'shield', ( s ) => {

		Object.assign( s.uniforms, u );
		s.vertexShader = s.vertexShader.replace( '#include <common>', '#include <common>\nattribute vec4 _field; varying vec4 vField;' ).replace( '#include <begin_vertex>', '#include <begin_vertex>\nvField = _field;' );
		s.fragmentShader = s.fragmentShader.replace( '#include <common>', '#include <common>\nvarying vec4 vField; uniform vec3 cLens;' )
			.replace( '#include <map_fragment>', 'float fr = pow( 1.0 - abs( dot( normalize( vNormal ), normalize( vViewPosition ) ) ), 2.0 ); diffuseColor.rgb = mix( mix( cLens * 0.55 + 0.16, vec3( 0.92 ), 0.25 + 0.75 * fr ), vec3( 0.86, 0.87, 0.89 ), step( 0.5, vField.x ) );' );

	} );

}

/** Brows and lashes: the texture's alpha is the shape, colour follows the hair. */
export function fibreMaterial( src, color, gain = 1.3 ) {

	const m = new THREE.MeshStandardMaterial( { map: src.map, color, roughness: 0.86, envMapIntensity: 0.35, transparent: true, depthWrite: false, side: THREE.DoubleSide } );
	const u = m.userData.uniforms = { uGain: { value: gain } };
	return patch( m, 'fibre', ( s ) => {

		Object.assign( s.uniforms, u ); s.fragmentShader = 'uniform float uGain;\n' + s.fragmentShader;
		s.fragmentShader = s.fragmentShader.replace( '#include <map_fragment>', `diffuseColor.a *= min( 1.0, texture2D( map, vMapUv ).a * uGain );` );

	} );

}
