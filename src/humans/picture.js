// From scene light to picture. Moving, a frame is drawn once. Held still, the same frame is exposed again and again with the camera
// shifted across a lens and the lights across their softboxes, and the average is a photograph: true soft shadow, depth of field, no jaggies.
import * as THREE from 'three';

const quadScene = ( m ) => { const s = new THREE.Scene(), q = new THREE.Mesh( new THREE.PlaneGeometry( 2, 2 ), m ); q.frustumCulled = false; s.add( q ); return s; };
const vert = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }';

export class Picture {

	constructor( renderer, { direct = false, exposures = 96 } = {} ) {

		Object.assign( this, { r: renderer, direct, exposures, n: 0 } ); const o = { type: THREE.HalfFloatType };
		this.frame = new THREE.WebGLRenderTarget( 4, 4, { ...o, samples: 4 } ); this.sum = new THREE.WebGLRenderTarget( 4, 4, { ...o, depthBuffer: false } ); this.flat = new THREE.OrthographicCamera( - 1, 1, 1, - 1, - 1, 1 );
		this.add = new THREE.ShaderMaterial( { uniforms: { t: { value: this.frame.texture }, k: { value: 1 } }, vertexShader: vert, fragmentShader: 'uniform sampler2D t; uniform float k; varying vec2 vUv; void main() { gl_FragColor = vec4( min( texture2D( t, vUv ).rgb, vec3( 24.0 ) ), k ); }', transparent: true, depthTest: false, depthWrite: false, toneMapped: false } );
		this.out = new THREE.ShaderMaterial( { uniforms: { t: { value: null }, seed: { value: 0 }, px: { value: new THREE.Vector2() } }, vertexShader: vert, depthTest: false, depthWrite: false, fragmentShader: /* glsl */`
			uniform sampler2D t; uniform float seed; uniform vec2 px; varying vec2 vUv;
			float h( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
			void main() {
				vec3 c = texture2D( t, vUv ).rgb; vec2 e = ( vUv - 0.5 ) * vec2( min( px.x / px.y, 1.6 ), 1.0 );
				c *= 1.0 - 0.34 * smoothstep( 0.25, 1.05, length( e ) );
				gl_FragColor = vec4( c, 1.0 );
				#include <tonemapping_fragment>
				#include <colorspace_fragment>
				float g = h( floor( vUv * px ) + seed ) + h( floor( vUv * px ) + seed + 71.3 ) - 1.0, l = dot( gl_FragColor.rgb, vec3( 0.3, 0.6, 0.1 ) );
				gl_FragColor.rgb += g * mix( 0.020, 0.010, l );
			}` } );
		this.addScene = quadScene( this.add ); this.outScene = quadScene( this.out ); this.size = new THREE.Vector2();

	}

	resize() { this.r.getDrawingBufferSize( this.size ); this.frame.setSize( this.size.x, this.size.y ); this.sum.setSize( this.size.x, this.size.y ); this.out.uniforms.px.value.copy( this.size ); this.n = 0; }

	/** Samples to a pixel's edge. */
	smooth( n ) { if ( this.frame.samples === n ) return; this.frame.samples = n; this.frame.dispose(); this.n = 0; }

	develop( tex, seed ) { this.out.uniforms.t.value = tex; this.out.uniforms.seed.value = seed; this.r.setRenderTarget( null ); this.r.render( this.outScene, this.flat ); }

	live( scene, camera ) {

		this.n = 0; if ( this.direct ) { this.r.render( scene, camera ); return; }
		this.r.setRenderTarget( this.frame ); this.r.render( scene, camera ); this.develop( this.frame.texture, Math.floor( performance.now() / 42 ) % 997 );

	}

	/** One more exposure. focus: metres to the sharp plane. Returns false once the picture is finished. */
	expose( scene, camera, stage, { focus, lens } ) {

		if ( this.n >= this.exposures ) return false;
		const n = this.n, f = ( b ) => { let i = n + 1, r = 0, q = 1 / b; while ( i ) { r += q * ( i % b ); i = Math.floor( i / b ); q /= b; } return r; }, P = camera.projectionMatrix, keep = P.clone(), at = camera.position.clone();
		const a = n * 2.39996, rad = Math.sqrt( ( n + 0.5 ) / this.exposures ) * lens, x = Math.cos( a ) * rad, y = Math.sin( a ) * rad, e = P.elements;
		e[ 8 ] += - e[ 0 ] * x / focus + ( f( 11 ) - 0.5 ) * 2 / this.size.x; e[ 9 ] += - e[ 5 ] * y / focus + ( f( 13 ) - 0.5 ) * 2 / this.size.y;
		camera.projectionMatrixInverse.copy( P ).invert(); camera.translateX( x ); camera.translateY( y ); stage.sample( n );
		this.r.setRenderTarget( this.frame ); this.r.render( scene, camera ); stage.sample( - 1 );
		P.copy( keep ); camera.projectionMatrixInverse.copy( P ).invert(); camera.position.copy( at ); camera.updateMatrixWorld();
		this.add.uniforms.k.value = 1 / ( n + 1 ); this.r.setRenderTarget( this.sum ); const ac = this.r.autoClear; this.r.autoClear = false; this.r.render( this.addScene, this.flat ); this.r.autoClear = ac;
		this.n ++; this.develop( this.sum.texture, 11 ); return true;

	}

}
