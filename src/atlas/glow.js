// Lights up the working muscles in orange, and muscles being stretched in ice blue with tension lines drawn along the limb, which spread as the muscle lengthens. Up to eight muscles at a time, each with its own level for the left and the right side, set every frame (see work.js).
import * as THREE from 'three';
import { piecesOf } from './shaper.js';

export class Glow {

	/** Made before the first picture, so that the shaders are built once. */
	constructor( h ) {

		this.h = h; this.u = { uShow: { value: 0 }, uL: { value: new Float32Array( 8 ) }, uR: { value: new Float32Array( 8 ) }, uPull: { value: new Float32Array( 8 ) }, uHot: { value: new THREE.Color( 0xff3d0a ) }, uIce: { value: new THREE.Color( 0x12c4ff ) }, uWhite: { value: new THREE.Color( 0xffb066 ) } }; this.pieces = piecesOf( h ); this.show = 0; this.want = 0; this.names = [];
		for ( const { m, g, count } of [ ...this.pieces, ...[ 'head', 'shoe' ].filter( ( k ) => h.meshes[ k ] ).map( ( k ) => ( { m: h.meshes[ k ], g: h.meshes[ k ].geometry, count: h.meshes[ k ].geometry.attributes.position.count, bare: true } ) ) ] ) this.patch( m, g, count );

	}

	room( g, count ) { for ( const k of [ 'aWork0', 'aWork1' ] ) if ( ! g.attributes[ k ] ) g.setAttribute( k, new THREE.BufferAttribute( new Uint8Array( count * 4 ), 4, true ) ); }
	/** New clothes: the same materials on other geometry. */
	refit() { this.pieces = piecesOf( this.h ); for ( const { g, count } of this.pieces ) this.room( g, count ); { const g = this.h.meshes.shoe.geometry; this.room( g, g.attributes.position.count ); } this.clear(); }
	patch( m, g, count ) {

		this.room( g, count ); const mat = m.material, was = mat.onBeforeCompile, key = mat.customProgramCacheKey.bind( mat )(); mat.customProgramCacheKey = () => key + 'work';
		mat.onBeforeCompile = ( s, r ) => {

			was.call( mat, s, r ); Object.assign( s.uniforms, this.u );
			s.vertexShader = s.vertexShader.replace( 'void main() {', /* glsl */`attribute vec4 aWork0, aWork1; uniform float uShow, uL[ 8 ], uR[ 8 ], uPull[ 8 ]; varying vec2 vWork, vPull; varying vec3 vLay;
void main() {
	vWork = vPull = vec2( 0.0 ); vLay = position;
	if ( uShow > 0.0 ) { // x: how brightly it burns now; y: whether a working muscle lies here at all
		bool left = position.x > 0.0;
		for ( int i = 0; i < 4; i ++ ) { float a = left ? uL[ i ] : uR[ i ], b = left ? uL[ i + 4 ] : uR[ i + 4 ]; vec2 u = vec2( aWork0[ i ] * a, aWork0[ i ] * step( 0.001, a ) ), v = vec2( aWork1[ i ] * b, aWork1[ i ] * step( 0.001, b ) ); vPull = max( vPull, max( u * uPull[ i ], v * uPull[ i + 4 ] ) ); vWork = max( vWork, max( u * ( 1.0 - uPull[ i ] ), v * ( 1.0 - uPull[ i + 4 ] ) ) ); }
	}` );
			s.fragmentShader = s.fragmentShader.replace( 'void main() {', 'varying vec2 vWork, vPull; varying vec3 vLay; uniform float uShow; uniform vec3 uHot, uWhite, uIce;\nvoid main() {' ).replace( /#include <lights_physical_fragment>|PhysicalMaterial material;/, ( at ) => /* glsl */` // skin has this chunk written out already
				if ( uShow > 0.0 ) {
					float level = smoothstep( 0.02, 1.0, vWork.x ), lum = dot( diffuseColor.rgb, vec3( 0.3, 0.6, 0.1 ) ); vec3 calm = mix( vec3( lum ) * 0.42 + 0.015, uHot * 0.16, smoothstep( 0.25, 0.75, vWork.y ) * 0.55 );
					diffuseColor.rgb = mix( diffuseColor.rgb, mix( calm, uHot, level ), uShow * mix( 0.72, 1.0, level ) ); totalEmissiveRadiance += ( uHot * level * 0.42 + uWhite * pow( level, 4.0 ) * 0.16 ) * uShow;
					if ( vPull.y > 0.01 ) { // lines run round the limb and move apart as it lengthens
						float on = smoothstep( 0.18, 0.62, vPull.y ), far = smoothstep( 0.05, 1.0, vPull.x ), along = abs( vLay.x ) > 0.21 ? dot( vLay, normalize( vec3( sign( vLay.x ) * 0.72, - 0.69, 0.0 ) ) ) : vLay.y, w = along / mix( 0.013, 0.021, far ), line = smoothstep( 0.30, 0.42, abs( fract( w ) - 0.5 ) ), soft = clamp( fwidth( w ) * 2.0, 0.0, 1.0 ); line = mix( line, 0.35, soft );
						vec3 ice = mix( uIce * 0.30, uIce, far ); ice = mix( ice, mix( ice * 0.42, vec3( 0.80, 0.97, 1.0 ), far * 0.85 ), line * ( 0.35 + 0.3 * far ) ); diffuseColor.rgb = mix( diffuseColor.rgb, ice, uShow * on ); totalEmissiveRadiance = mix( totalEmissiveRadiance, ice * ( 0.07 + 0.27 * far ), uShow * on );
					}
				}
				${ at }` );

		}; mat.needsUpdate = true;

	}

	/** names: the muscles of this exercise, at most eight; channels: from Shaper.run, piece by piece. */
	lay( names, channels, pulled = [] ) { this.names = names; for ( let i = 0; i < 8; i ++ ) this.u.uPull.value[ i ] = pulled.includes( names[ i ] ) ? 1 : 0; this.pieces.forEach( ( { g }, i ) => channels[ i ].forEach( ( a, k ) => { const t = g.attributes[ `aWork${ k }` ]; t.array.set( a ); t.needsUpdate = true; } ) ); }
	/** Nothing laid out yet for the exercise on show. */
	clear() { this.names = []; this.u.uL.value.fill( 0 ); this.u.uR.value.fill( 0 ); }

	/** levels: { muscle: [ left, right ] }, 0 to 1. Eased, so that a muscle swells into light and fades out of it. */
	set( levels, dt = 1 ) {

		const k = 1 - Math.exp( - dt / 0.07 ), { uL, uR } = this.u; for ( let i = 0; i < 8; i ++ ) { const v = levels[ this.names[ i ] ]; uL.value[ i ] += ( ( v?.[ 0 ] ?? 0 ) - uL.value[ i ] ) * k; uR.value[ i ] += ( ( v?.[ 1 ] ?? 0 ) - uR.value[ i ] ) * k; }
		this.show += ( this.want - this.show ) * ( 1 - Math.exp( - dt / 0.12 ) ); if ( Math.abs( this.want - this.show ) < 0.004 ) this.show = this.want; this.u.uShow.value = this.show; return this.show !== this.want;

	}

}
