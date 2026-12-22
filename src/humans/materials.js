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

	return patch( new THREE.MeshPhysicalMaterial( { color: 0x000000, roughness: 0.035, metalness: 0, ior: 1.38, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, envMapIntensity: 0.34 } ), 'cornea', () => {} );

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
	const u = m.userData.uniforms = { tKnit: { value: tex.knit }, tMark: { value: wordmark() }, cA: c( W[ TONE[ name ] ] ), cC: c( W.c ), cL: c( W.label2 ), uNeck: { value: at.neck }, uAnkle: { value: at.ankle }, uTag: { value: at.tag } };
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
				float gRough; vec2 gG, gRib; vec2 gUv; float gRibU, gShade;
			` )
			.replace( 'void main() {', BUMP + 'void main() {' )
			.replace( '#include <map_fragment>', /* glsl */`
				float hem = vField.x; vec3 an = abs( normalize( vRestN ) ); float turned = 0.0;
				#if ( KIND >= 3 && KIND <= 5 ) || KIND == 7
					if ( hem < 0.0 ) discard;
				#endif
				vec3 col = cA; gRough = 0.86; gG = vec2( 0.0 ); gRib = vec2( 0.0, 1.0 ); gRibU = 0.0; gShade = 1.0;
				gUv = ( an.x > an.z ? vRest.zy : vRest.xy ) * 46.0; float knit = 1.0;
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
					turned = 0.0; gRough = 0.74; gUv *= 1.9; knit = 0.62; float ed = min( hem, max( vField.z, 0.0 ) + 0.0 ), seam = line( vField.y, 0.0009 ), dash = smoothstep( 0.18, 0.30, abs( fract( ( vRest.x + vRest.z ) * 360.0 ) - 0.5 ) * 2.0 );
					vec2 gh = vec2( length( dFdx( vField.xz ) ), length( dFdy( vField.xz ) ) ), gr = vec2( length( dFdx( vRest ) ), length( dFdy( vRest ) ) ); float real = smoothstep( 0.45, 0.8, max( gh.x, gh.y ) / max( max( gr.x, gr.y ), 1e-6 ) ); // stitching only where the edge distance is a true distance
					float st = real * line( hem - 0.0150, 0.0004 ) + real * line( hem - 0.0185, 0.0004 ) + line( abs( vField.y ) - 0.0032, 0.0004 ) * step( abs( vField.y ), 0.006 );
					gShade *= 1.0 - 0.30 * seam - 0.28 * real * line( hem - 0.0215, 0.0008 ) - 0.22 * st * ( 1.0 - dash ); col = mix( col, cC, st * dash * 0.5 ); gRough = mix( gRough, 0.6, step( hem, 0.02 ) );
				#else
					// moulded foam: one colour, darker where it folds away from the light
					gRough = 0.58; knit = 0.0; col = mix( cA * 0.62, cA, smoothstep( 0.35, 0.95, vAO ) );
					vec4 fo = texture2D( tKnit, ( an.y > 0.6 ? vPanel.xz : an.x > an.z ? vPanel.zy : vPanel.xy ) * 160.0 ); gG = ( fo.rg * 2.0 - 1.0 ) * 0.05;
				#endif
				#if KIND != 6
					vec4 kn4 = texture2D( tKnit, gUv );
					#ifdef DETAIL
						gG += ( kn4.rg * 2.0 - 1.0 ) * 0.42 * knit;
					#endif
					col *= mix( 1.0, mix( 0.84, 1.05, kn4.b ), knit ); col *= mix( 0.66, 1.06, gRib.y ); col *= gShade;
				#endif
				if ( ! gl_FrontFacing ) col *= 0.55; // inside of the cloth
				diffuseColor.rgb = col;
			` )
			.replace( '#include <roughnessmap_fragment>', 'float roughnessFactor = gRough;' )
			.replace( '#include <normal_fragment_maps>', /* glsl */`
				normal = tiltNormal( normal, - vViewPosition, gUv, gG );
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

	const m = new THREE.MeshStandardMaterial( { map: src.map, color, roughness: 0.55, transparent: true, depthWrite: false, side: THREE.DoubleSide } );
	return patch( m, `fibre-${ gain }`, ( s ) => {

		s.fragmentShader = s.fragmentShader.replace( '#include <map_fragment>', `diffuseColor.a *= min( 1.0, texture2D( map, vMapUv ).a * ${ gain.toFixed( 2 ) } );` );

	} );

}
