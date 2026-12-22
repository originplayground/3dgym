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
	#ifdef HEAD
		attribute float _scalp; varying float vScalp;
	#endif
`;
const VARY_SET = /* glsl */`#include <begin_vertex>
	vField = _field; vRest = position; vRestN = normal;
	#ifdef CLOTH
		vPanel = _panel; vAO = _ao;
	#endif
	#ifdef HEAD
		vScalp = _scalp;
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
		uScatter: { value: scatter }, uSweat: { value: 0 }, uFlush: { value: 0 }, uPump: { value: 0 }, uLipTint: { value: new THREE.Color( 1, 1, 1 ) }, uHair: { value: new THREE.Color( hair ) },
	};
	if ( head && src.emissiveMap ) { src.emissiveMap.colorSpace = THREE.NoColorSpace; }
	return patch( m, `skin-${ head }-${ detail }`, ( s ) => {

		Object.assign( s.uniforms, u );
		s.vertexShader = ( head ? '#define HEAD\n' : '' ) + s.vertexShader.replace( '#include <common>', '#include <common>\n' + VARY_V ).replace( '#include <begin_vertex>', VARY_SET );
		s.fragmentShader = ( head ? '#define HEAD\n' : '' ) + ( detail ? '#define DETAIL\n' : '' ) + s.fragmentShader
			.replace( '#include <common>', /* glsl */`#include <common>
				varying vec4 vField; varying vec3 vRest, vRestN;
				uniform sampler2D tPore, tBead, tMask; uniform float uScatter, uSweat, uFlush, uPump; uniform vec3 uLipTint;
				vec3 skinShadow( float s ) { return mix( vec3( s ), vec3( pow( s, 0.78 ), pow( s, 1.0 ), pow( s, 1.08 ) ), min( uScatter, 1.0 ) ); }
				
				#ifdef HEAD
					varying float vScalp; uniform vec3 uHair;
				#endif
				vec3 gSkinN; float gCurv, gThin, gCav;
			` )
			.replace( 'void main() {', BUMP + 'void main() {' )
			// diffuse: per-channel softened normal + curvature-driven wrap (pre-integrated scattering, evaluated analytically)
			.replace( '#include <lights_physical_pars_fragment>', C.lights_physical_pars_fragment.replace( 'reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );', /* glsl */`
				vec3 L = directLight.direction;
				vec3 ndl = vec3( dot( normalize( mix( geometryNormal, gSkinN, 0.85 ) ), L ), dot( normalize( mix( geometryNormal, gSkinN, 0.45 ) ), L ), dot( normalize( mix( geometryNormal, gSkinN, 0.25 ) ), L ) );
				vec3 w = clamp( gCurv * uScatter * vec3( 0.0042, 0.0014, 0.0007 ), vec3( 0.0 ), vec3( 0.55, 0.25, 0.14 ) );
				vec3 wrapN = saturate( ( ndl + w ) / ( ( 1.0 + w ) * ( 1.0 + w ) ) );
				reflectedLight.directDiffuse += wrapN * directLight.color * diffuseBRDF * ( 1.0 - F );
				// light through thin parts: ears, nostrils, fingers
				float back = saturate( dot( - gSkinN, L ) * 0.8 + 0.25 ) * gThin;
				reflectedLight.directDiffuse += back * directLight.color * diffuseBRDF * vec3( 1.5, 0.32, 0.14 ) * uScatter;
			` ) )
			.replace( '#include <lights_fragment_begin>', lightsBegin( 'skinShadow' ) )
			.replace( '#include <map_fragment>', /* glsl */`#include <map_fragment>
				float cover = - vField.x; // + under cloth
				if ( cover > 0.010 ) discard;
				vec3 mask = vec3( 0.0 );
				#ifdef HEAD
					mask = texture2D( tMask, vMapUv ).rgb;
					diffuseColor.rgb *= mix( vec3( 1.0 ), uLipTint, mask.r );
					diffuseColor.rgb = mix( diffuseColor.rgb, uHair, smoothstep( 0.10, 0.85, vScalp ) * 0.94 );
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
				float roughnessFactor = roughness + ( 0.5 - gCav ) * 0.16;
				roughnessFactor = mix( roughnessFactor, 0.36, mask.r * 0.8 );
				
				#ifdef HEAD
					roughnessFactor = mix( roughnessFactor, 0.85, smoothstep( 0.05, 0.5, vScalp ) );
				#endif
				float wet = uSweat * smoothstep( 0.25, 0.9, vField.w );
				roughnessFactor = mix( roughnessFactor, 0.30, wet * 0.7 );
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
				material.clearcoat = saturate( 0.05 + wet * 0.42 + beads * 0.7 + mask.r * 0.25 );
				#ifdef HEAD
					material.clearcoat *= 1.0 - smoothstep( 0.05, 0.5, vScalp );
					{ float cap = 1.0 - 0.92 * smoothstep( 0.0, 0.22, vScalp ); material.specularColor *= cap; material.specularF90 *= cap; material.clearcoat *= cap; } // scalp under hair is matte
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

	return patch( new THREE.MeshPhysicalMaterial( { color: 0x000000, roughness: 0.035, metalness: 0, ior: 1.38, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, envMapIntensity: 0.34 } ), 'cornea', () => {} );

}

// Sportswear. zone colour A/B, reflective piping, luminous seams, technical knit and contact shading at hems.
export function clothMaterial( name, P, { detail = true } = {} ) {

	const tex = detailTextures(), kind = { top: 0, leggings: 1, shorts: 2, sleeve: 3, upper: 4, sole: 5 }[ name ];
	const m = new THREE.MeshPhysicalMaterial( { color: 0xffffff, roughness: 0.62, metalness: 0, sheen: kind === 5 ? 0 : 0.35, sheenRoughness: 0.45, sheenColor: new THREE.Color( 0x8fa3b8 ), side: kind === 5 || kind === 4 ? THREE.DoubleSide : THREE.DoubleSide } );
	const c = ( x ) => ( { value: new THREE.Color( x ) } );
	const u = m.userData.uniforms = { tKnit: { value: tex.knit }, cA: c( P.a ), cB: c( P.b ), cTrim: c( P.trim ), cGlow: c( P.glow ), uGlow: { value: P.glowPower ?? 1.6 }, uPulse: { value: 0 }, uFlow: { value: 0 }, uFold: { value: 0 } };
	return patch( m, `cloth-${ kind }-${ detail }`, ( s ) => {

		Object.assign( s.uniforms, u );
		s.vertexShader = '#define CLOTH\n' + s.vertexShader.replace( '#include <common>', '#include <common>\n' + VARY_V ).replace( '#include <begin_vertex>', VARY_SET );
		s.fragmentShader = `#define KIND ${ kind }\n` + ( detail ? '#define DETAIL\n' : '' ) + s.fragmentShader
			.replace( '#include <common>', /* glsl */`#include <common>
				varying vec4 vField, vPanel; varying vec3 vRest, vRestN; varying float vAO;
				uniform sampler2D tKnit; uniform vec3 cA, cB, cTrim, cGlow; uniform float uGlow, uPulse, uFlow, uFold;
				float aaw( float x ) { return max( fwidth( x ), 1e-5 ); }
				float under( float x, float w ) { float a = aaw( x ); return 1.0 - smoothstep( w - a, w + a, abs( x ) ); }
				float wrapOK( float f, vec3 p ) { return 1.0 - smoothstep( 2.0, 4.0, length( vec2( dFdx( f ), dFdy( f ) ) ) / max( length( vec2( length( dFdx( p ) ), length( dFdy( p ) ) ) ), 1e-7 ) ); }
				float pos( float x ) { float a = aaw( x ); return smoothstep( - a, a, x ); }
				float gRough, gGlow, gMetal; vec2 gG; vec2 gUv; float gEdge;
			` )
			.replace( 'void main() {', BUMP + 'void main() {' )
			.replace( '#include <map_fragment>', /* glsl */`
				float hem = vField.x;
				if ( hem < 0.0 ) discard;
				vec3 an = abs( normalize( vRestN ) );
				vec2 kuv = ( an.x > an.z ? vRest.zy : vRest.xy );
				gRough = 0.62; gGlow = 0.0; gMetal = 0.0; gG = vec2( 0.0 ); gEdge = 0.0;
				float zone = vField.w, seamOn = 1.0;
				#if KIND == 0
					zone = pos( vField.y );
				#elif KIND == 1
					seamOn = pos( vField.z ); zone = pos( vField.y ) * seamOn; seamOn *= wrapOK( vField.y, vRest );
				#elif KIND == 2
					seamOn = pos( vField.z ); zone = pos( - vField.y ) * seamOn;
				#endif
				vec3 col = mix( cA, cB, zone );
				float rib = 0.0; gUv = kuv * 38.0;
				float flow = 0.72 + 0.28 * sin( uFlow * 2.2 - vPanel.x * 26.0 );
				#if KIND == 0
					// engineered zones: open mesh over the flanks, chevron ribs under the V
					float flank = pos( vField.z );
					float ch = abs( fract( ( vRest.y - abs( vRest.x ) * 0.62 ) * 62.0 ) - 0.5 ) * 2.0;
					col *= mix( 1.0, mix( 0.72, 1.12, smoothstep( 0.25, 0.75, ch ) ), ( 1.0 - zone ) * ( 1.0 - flank ) );
					col = mix( col, col * 0.5, flank );
					float seamA = under( vField.y, 0.0016 ), seamB = under( vField.z, 0.0012 );
					gGlow = max( gGlow, seamA * flow );
					col = mix( col, cTrim, seamB ); gRough = mix( gRough, 0.28, seamB ); gMetal = seamB * 0.6;
					float band = under( hem, 0.017 ); col = mix( col, cA * 0.7, band ); gEdge = band;
				#elif KIND == 1
					float seamA = under( vField.y, 0.0016 ) * seamOn, seamB = under( vField.z, 0.0011 );
					gGlow = max( gGlow, seamA * flow );
					col = mix( col, cTrim, seamB ); gRough = mix( gRough, 0.3, seamB );
					// articulated knee: laser-cut ribs
					float kn = fract( vPanel.x * 95.0 ), kr = vPanel.z * smoothstep( 0.2, 0.9, cos( vPanel.y ) );
					col *= mix( 1.0, mix( 0.55, 1.25, smoothstep( 0.3, 0.7, abs( kn * 2.0 - 1.0 ) ) ), smoothstep( 0.1, 0.4, kr ) );
				#elif KIND == 2
					float seamA = under( vField.y, 0.0014 ) * seamOn, seamB = under( vField.z, 0.001 );
					col = mix( col, cTrim, seamB * 0.8 ); gGlow = max( gGlow, seamA * flow * 0.9 );
					float perf = length( fract( vRest.yz * 170.0 ) - 0.5 );
					col *= mix( 1.0, 0.35, zone * ( 1.0 - smoothstep( 0.2, 0.3, perf ) ) );
				#elif KIND == 3
					float seamA = under( vField.y, 0.0013 ) * wrapOK( vField.y, vRest ), seamB = under( vField.z, 0.001 );
					// readout ticks along the forearm
					float tick = under( abs( fract( vPanel.x * 60.0 ) - 0.5 ) / 60.0, 0.0011 ) * under( ( vField.y - 0.009 ), 0.003 );
					gGlow = max( gGlow, max( seamA, tick * step( vField.w, 0.12 + 0.8 * uPulse ) ) * flow );
					col = mix( col, cTrim, seamB );
				#elif KIND == 4
					float t = vField.y, v = vField.z;
					float wave = v - 0.30 - 0.16 * sin( t * 5.0 + 0.4 );
					col = mix( cB, cA, step( 0.0, wave ) );
					float cage = abs( fract( ( t * 1.0 + v * 0.42 ) * 9.0 ) - 0.5 );
					float cg = ( 1.0 - smoothstep( 0.10, 0.14, cage ) ) * step( 0.30, t ) * step( t, 0.80 ) * step( v, 0.72 );
					col = mix( col, cTrim, cg * 0.85 ); gRough = mix( gRough, 0.3, cg );
					gGlow = max( gGlow, under( wave, 0.012 ) * step( v, 0.95 ) * flow );
					// toe guard, lace panel and heel tab
					float a = abs( vPanel.y ), guard = pos( t - 0.90 - 0.10 * v ) * step( v, 0.5 ); col = mix( col, cB * 0.55, guard ); gRough = mix( gRough, 0.42, guard );
					float open = pos( 0.62 - 0.16 * v - a ) * pos( v - 0.40 ) * step( v, 0.985 ); col = mix( col, cA * 0.45, open );
					float lf = fract( v * 13.0 + a * 0.35 ), lace = smoothstep( 0.16, 0.24, lf ) * smoothstep( 0.80, 0.72, lf ) * pos( 0.70 - 0.16 * v - a ) * pos( v - 0.42 ) * step( v, 0.93 );
					col = mix( col, mix( cTrim, vec3( 0.75 ), 0.4 ) * ( 0.55 + 0.45 * sin( lf * 3.1416 ) ), lace ); gG.y += lace * ( lf - 0.5 ) * 2.2;
					float eyelet = under( a - ( 0.70 - 0.16 * v ), 0.035 ) * pos( v - 0.38 ) * step( v, 0.95 ); col = mix( col, cB * 0.8, eyelet * ( 1.0 - lace * 0.7 ) );
					col = mix( col, cTrim * 0.8, pos( a - 2.93 ) * pos( v - 0.35 ) );
					gUv = vec2( vPanel.x, v * 0.16 ) * 60.0 + vec2( 0.0, vPanel.y );
				#else
					float vv = vField.z;
					col = mix( cB, cA, smoothstep( 0.60, 0.64, vv ) );
					gGlow = ( smoothstep( 0.44, 0.47, vv ) - smoothstep( 0.55, 0.58, vv ) ) * flow; gRough = 0.5;
				#endif
				#if KIND != 5
					vec4 kn4 = texture2D( tKnit, gUv );
					#ifdef DETAIL
						gG += ( kn4.rg * 2.0 - 1.0 ) * 0.55;
					#endif
					col *= mix( 0.72, 1.08, kn4.b );
				#endif
				#if KIND < 4
					// hem: bonded edge
					float edge = under( hem, 0.0045 ); col = mix( col, cTrim * 0.5, edge * 0.7 ); gEdge = max( gEdge, edge );
				#endif
				diffuseColor.rgb = col;
			` )
			.replace( '#include <roughnessmap_fragment>', 'float roughnessFactor = gRough;' )
			.replace( '#include <metalnessmap_fragment>', 'float metalnessFactor = gMetal;' )
			.replace( '#include <normal_fragment_maps>', /* glsl */`
				normal = tiltNormal( normal, - vViewPosition, gUv, gG );
			` )
			.replace( '#include <emissivemap_fragment>', 'totalEmissiveRadiance += cGlow * gGlow * uGlow; diffuseColor.rgb *= 1.0 - gGlow * 0.9;' )
			.replace( '#include <aomap_fragment>', /* glsl */`
				float ao = vAO; reflectedLight.indirectDiffuse *= ao; reflectedLight.directDiffuse *= mix( 1.0, ao, 0.4 ); reflectedLight.indirectSpecular *= ao;
				#ifdef USE_SHEEN
					sheenSpecularIndirect *= ao;
				#endif
			` );

	} );

}


/** Brows and lashes: the texture's alpha is the shape, colour follows the hair. */
export function fibreMaterial( src, color, gain = 1.3 ) {

	const m = new THREE.MeshStandardMaterial( { map: src.map, color, roughness: 0.55, transparent: true, depthWrite: false, side: THREE.DoubleSide } );
	return patch( m, `fibre-${ gain }`, ( s ) => {

		s.fragmentShader = s.fragmentShader.replace( '#include <map_fragment>', `diffuseColor.a *= min( 1.0, texture2D( map, vMapUv ).a * ${ gain.toFixed( 2 ) } );` );

	} );

}
