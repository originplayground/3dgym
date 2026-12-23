// Lights up the working muscles. Up to eight muscles at a time, each with its own level for the left and the right side, set every frame (see work.js).
import * as THREE from 'three';
import { piecesOf } from './shaper.js';

export class Glow {

	/** Made before the first picture, so that the shaders are built once. */
	constructor( h ) {

		this.h = h; this.u = { uShow: { value: 0 }, uL: { value: new Float32Array( 8 ) }, uR: { value: new Float32Array( 8 ) }, uHot: { value: new THREE.Color( 0xff3d0a ) }, uWhite: { value: new THREE.Color( 0xffb066 ) } }; this.pieces = piecesOf( h ); this.show = 0; this.want = 0; this.names = [];
		for ( const { m, g, count } of [ ...this.pieces, ...[ 'head', 'shoe' ].filter( ( k ) => h.meshes[ k ] ).map( ( k ) => ( { m: h.meshes[ k ], g: h.meshes[ k ].geometry, count: h.meshes[ k ].geometry.attributes.position.count, bare: true } ) ) ] ) this.patch( m, g, count );

	}

	room( g, count ) { for ( const k of [ 'aWork0', 'aWork1' ] ) if ( ! g.attributes[ k ] ) g.setAttribute( k, new THREE.BufferAttribute( new Uint8Array( count * 4 ), 4, true ) ); }
	/** New clothes: the same materials on other geometry. */
	refit() { this.pieces = piecesOf( this.h ); for ( const { g, count } of this.pieces ) this.room( g, count ); this.clear(); }
	patch( m, g, count ) {

		this.room( g, count ); const mat = m.material, was = mat.onBeforeCompile, key = mat.customProgramCacheKey.bind( mat )(); mat.customProgramCacheKey = () => key + 'work';
		mat.onBeforeCompile = ( s, r ) => {

			was.call( mat, s, r ); Object.assign( s.uniforms, this.u );
			s.vertexShader = s.vertexShader.replace( 'void main() {', /* glsl */`attribute vec4 aWork0, aWork1; uniform float uShow, uL[ 8 ], uR[ 8 ]; varying vec2 vWork;
void main() {
	vWork = vec2( 0.0 );
	if ( uShow > 0.0 ) { // x: how brightly it burns now; y: whether a working muscle lies here at all
		bool left = position.x > 0.0;
		for ( int i = 0; i < 4; i ++ ) { float a = left ? uL[ i ] : uR[ i ], b = left ? uL[ i + 4 ] : uR[ i + 4 ]; vWork.x = max( vWork.x, max( aWork0[ i ] * a, aWork1[ i ] * b ) ); vWork.y = max( vWork.y, max( aWork0[ i ] * step( 0.001, a ), aWork1[ i ] * step( 0.001, b ) ) ); }
	}` );
			s.fragmentShader = s.fragmentShader.replace( 'void main() {', 'varying vec2 vWork; uniform float uShow; uniform vec3 uHot, uWhite;\nvoid main() {' ).replace( /#include <lights_physical_fragment>|PhysicalMaterial material;/, ( at ) => /* glsl */` // skin has this chunk written out already
				if ( uShow > 0.0 ) {
					float level = smoothstep( 0.02, 1.0, vWork.x ), lum = dot( diffuseColor.rgb, vec3( 0.3, 0.6, 0.1 ) ); vec3 calm = mix( vec3( lum ) * 0.42 + 0.015, uHot * 0.16, smoothstep( 0.25, 0.75, vWork.y ) * 0.55 );
					diffuseColor.rgb = mix( diffuseColor.rgb, mix( calm, uHot, level ), uShow * mix( 0.72, 1.0, level ) ); totalEmissiveRadiance += ( uHot * level * 0.42 + uWhite * pow( level, 4.0 ) * 0.16 ) * uShow;
				}
				${ at }` );

		}; mat.needsUpdate = true;

	}

	/** names: the muscles of this exercise, at most eight; channels: from Shaper.run, piece by piece. */
	lay( names, channels ) { this.names = names; this.pieces.forEach( ( { g }, i ) => channels[ i ].forEach( ( a, k ) => { const t = g.attributes[ `aWork${ k }` ]; t.array.set( a ); t.needsUpdate = true; } ) ); }
	/** Nothing laid out yet for the exercise on show. */
	clear() { this.names = []; this.u.uL.value.fill( 0 ); this.u.uR.value.fill( 0 ); }

	/** levels: { muscle: [ left, right ] }, 0 to 1. Eased, so that a muscle swells into light and fades out of it. */
	set( levels, dt = 1 ) {

		const k = 1 - Math.exp( - dt / 0.07 ), { uL, uR } = this.u; for ( let i = 0; i < 8; i ++ ) { const v = levels[ this.names[ i ] ]; uL.value[ i ] += ( ( v?.[ 0 ] ?? 0 ) - uL.value[ i ] ) * k; uR.value[ i ] += ( ( v?.[ 1 ] ?? 0 ) - uR.value[ i ] ) * k; }
		this.show += ( this.want - this.show ) * ( 1 - Math.exp( - dt / 0.12 ) ); if ( Math.abs( this.want - this.show ) < 0.004 ) this.show = this.want; this.u.uShow.value = this.show; return this.show !== this.want;

	}

}
