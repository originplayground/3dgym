// A night training hall: graphite ribs, long linear lights, a polished floor that mirrors them.
// One shadowed key, three cheap edge lights, and a light-box environment so skin, cloth and steel share the same light.
import * as THREE from 'three';

const box = ( w, h, k, pos, c = 0xffffff ) => { const m = new THREE.Mesh( new THREE.PlaneGeometry( w, h ), new THREE.MeshBasicMaterial( { color: new THREE.Color( c ).multiplyScalar( k ), side: THREE.DoubleSide } ) ); m.position.set( ...pos ); m.lookAt( 0, 1, 0 ); return m; };

function environment( renderer ) {

	const s = new THREE.Scene();
	const room = new THREE.Mesh( new THREE.BoxGeometry( 24, 10, 24 ), [ 0.10, 0.10, 0.10, 0.035, 0.12, 0.05 ].map( ( v ) => new THREE.MeshBasicMaterial( { color: new THREE.Color( v * 0.92, v * 0.97, v * 1.08 ), side: THREE.BackSide } ) ) );
	room.position.y = 4.9; s.add( room );
	s.add( box( 4, 3, 7.5, [ - 5, 5.6, 6 ], 0xfff1e2 ), box( 5, 2.2, 1.5, [ 4.5, 3, 8.5 ], 0xe4ecff ), box( 0.9, 6, 9, [ - 8, 3.4, - 3 ], 0xdfeaff ), box( 0.9, 6, 9, [ 8, 3.4, - 3 ], 0xfff0e4 ), box( 9, 0.7, 1.1, [ 0, 0.4, 8 ] ) );
	for ( let x = - 4; x <= 4; x += 2 ) { const l = box( 0.16, 11, 9, [ x, 8, - 0.5 ] ); l.rotation.set( Math.PI / 2, 0, 0 ); s.add( l ); }
	const g = new THREE.PMREMGenerator( renderer ), t = g.fromScene( s, 0.015, 0.1, 60, { position: new THREE.Vector3( 0, 1.1, 0 ) } ).texture;
	g.dispose(); s.traverse( ( o ) => { o.geometry?.dispose(); } );
	return t;

}

export function createStage( renderer, scene, tier ) {

	const env = environment( renderer ), hall = new THREE.Group(); hall.name = 'hall';
	scene.environment = env; scene.environmentIntensity = 0.95;
	const bg = new THREE.Color( 0x0c0e11 ); scene.background = bg; scene.fog = new THREE.Fog( bg, 9, 27 );

	// floor: sealed concrete with inlaid joints and a reflection of the ceiling lights faked analytically
	const fm = new THREE.MeshStandardMaterial( { color: 0x1b1e22, roughness: 0.46, metalness: 0, envMapIntensity: 0.22 } );
	const feet = Array.from( { length: 4 }, () => new THREE.Vector4( 0, 99, 0, 1 ) );
	fm.onBeforeCompile = ( s ) => {

		s.uniforms.uFeet = { value: feet };
		s.vertexShader = s.vertexShader.replace( '#include <common>', '#include <common>\nvarying vec3 vW;' ).replace( '#include <project_vertex>', '#include <project_vertex>\nvW = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;' );
		s.fragmentShader = s.fragmentShader.replace( '#include <common>', /* glsl */`#include <common>
			varying vec3 vW; uniform vec4 uFeet[ 4 ]; float contact;
			float h2( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
			float vn( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( h2( i ), h2( i + vec2( 1, 0 ) ), f.x ), mix( h2( i + vec2( 0, 1 ) ), h2( i + 1.0 ), f.x ), f.y ); }
			float cloud( vec2 p ) { return vn( p ) * 0.55 + vn( p * 2.3 + 7.0 ) * 0.3 + vn( p * 5.7 + 3.0 ) * 0.15; }
		` ).replace( '#include <map_fragment>', /* glsl */`
			float cl = cloud( vW.xz * 1.3 ), sp = vn( vW.xz * 240.0 );
			diffuseColor.rgb *= 0.72 + 0.5 * cl + ( sp - 0.5 ) * 0.12 * exp( - length( vViewPosition ) * 0.25 );
			vec2 j = abs( fract( vW.xz / 2.4 + 0.5 ) - 0.5 ) * 2.4; float jw = min( j.x, j.y ), fw = fwidth( vW.x ) + fwidth( vW.z );
			diffuseColor.rgb *= mix( 0.35, 1.0, smoothstep( 0.002, 0.004 + fw, jw ) );
			// contact shade under each shoe: shadow maps are too coarse for the last centimetre
			contact = 1.0; for ( int i = 0; i < 4; i ++ ) { vec2 d = vW.xz - uFeet[ i ].xy, f = uFeet[ i ].zw; d = vec2( dot( d, f ) / 0.165, dot( d, vec2( - f.y, f.x ) ) / 0.075 ); contact *= 1.0 - 0.92 * exp( - dot( d, d ) * dot( d, d ) * 0.9 ) - 0.0; }
			diffuseColor.rgb *= contact;
		` ).replace( '#include <roughnessmap_fragment>', 'float roughnessFactor = roughness * ( 0.7 + 0.6 * cl );' )
			.replace( '#include <aomap_fragment>', 'reflectedLight.directSpecular *= 0.22;' )
			.replace( '#include <opaque_fragment>', /* glsl */`
				// ceiling lines mirrored in the sealer, broken up by its roughness
				vec3 rd = reflect( normalize( vW - cameraPosition ), vec3( 0.0, 1.0, 0.0 ) ); float th = 4.4 / max( rd.y, 0.02 ); vec2 hit = vW.xz + rd.xz * th;
				float blur = 0.10 + 0.05 * th * ( 0.6 + cl ), lane = abs( fract( hit.x / 1.9 + 0.5 ) - 0.5 ) * 1.9;
				float line = exp( - ( lane * lane ) / ( blur * blur ) ) * ( 0.08 / blur ) * smoothstep( 8.5, 6.0, abs( hit.x ) ) * smoothstep( - 11.0, - 9.0, hit.y ) * smoothstep( 7.0, 5.0, hit.y );
				float fr = 0.035 + 0.965 * pow( 1.0 - max( rd.y, 0.0 ), 5.0 );
				outgoingLight += vec3( 0.93, 0.97, 1.0 ) * line * fr * 7.0; outgoingLight *= mix( 0.35, 1.0, contact );
				#include <opaque_fragment>` );

	};
	const floor = new THREE.Mesh( new THREE.PlaneGeometry( 44, 44 ), fm ); floor.rotation.x = - Math.PI / 2; floor.receiveShadow = true; hall.add( floor );

	// ribbed back and side walls, washed from below by a recessed line
	const rib = new THREE.BoxGeometry( 0.10, 4.6, 0.16 ), wall = new THREE.MeshStandardMaterial( { color: 0x1b1e23, roughness: 0.62, metalness: 0.15, envMapIntensity: 0.5 } );
	wall.onBeforeCompile = ( s ) => {

		s.vertexShader = s.vertexShader.replace( '#include <common>', '#include <common>\nvarying float vY;' ).replace( '#include <begin_vertex>', '#include <begin_vertex>\nvY = position.y + 2.3;' );
		s.fragmentShader = s.fragmentShader.replace( '#include <common>', '#include <common>\nvarying float vY;' ).replace( '#include <emissivemap_fragment>', 'totalEmissiveRadiance += vColor.rgb * vec3( 0.62, 0.74, 0.90 ) * 0.17 * exp( - vY * 1.25 ) + vColor.rgb * vec3( 0.9, 0.95, 1.0 ) * 0.045 * exp( ( vY - 4.6 ) * 1.6 );' );

	};
	const n = 262, ribs = new THREE.InstancedMesh( rib, wall, n * 2 ), m4 = new THREE.Matrix4(), tint = new THREE.Color();
	for ( let i = 0; i < n; i ++ ) { const a = ( i / n - 0.5 ) * Math.PI * 2; m4.makeRotationY( - a ).setPosition( Math.sin( a ) * 12, 2.3, - Math.cos( a ) * 11 + 1.2 ); ribs.setMatrixAt( i, m4 ); m4.makeRotationY( - a ).scale( new THREE.Vector3( 3.2, 1, 0.3 ) ).setPosition( Math.sin( a ) * 12.15, 2.3, - Math.cos( a ) * 11.15 + 1.2 ); ribs.setMatrixAt( n + i, m4 ); ribs.setColorAt( i, tint.setScalar( 1.5 ) ); ribs.setColorAt( n + i, tint.setScalar( 0.28 ) ); }
	hall.add( ribs );
	const lit = ( k, c = 0xeaf3ff ) => new THREE.MeshBasicMaterial( { color: new THREE.Color( c ).multiplyScalar( k ), fog: true } );
	const cove = new THREE.Mesh( new THREE.CylinderGeometry( 1, 1, 0.03, 128, 1, true ), lit( 2.2 ) ); cove.material.side = THREE.DoubleSide; cove.scale.set( 11.85, 1, 10.85 ); cove.position.set( 0, 0.05, 1.2 ); hall.add( cove );
	const bars = new THREE.InstancedMesh( new THREE.BoxGeometry( 0.05, 0.03, 16 ), lit( 3.2 ), 7 );
	for ( let i = 0; i < 7; i ++ ) bars.setMatrixAt( i, m4.identity().setPosition( ( i - 3 ) * 1.9, 4.4, - 2 ) ); hall.add( bars );
	const ceiling = new THREE.Mesh( new THREE.PlaneGeometry( 44, 44 ), new THREE.MeshBasicMaterial( { color: 0x090a0c } ) ); ceiling.rotation.x = Math.PI / 2; ceiling.position.y = 4.62; hall.add( ceiling );
	scene.add( hall );

	const key = new THREE.SpotLight( 0xffeedd, 150, 0, 0.36, 0.85, 2 ); key.position.set( - 3.1, 5.4, 5.6 ); key.target.position.set( 0, 0.95, 0.1 );
	key.castShadow = tier.shadow; key.shadow.mapSize.set( tier.map ?? 2048, tier.map ?? 2048 ); key.shadow.camera.near = 3; key.shadow.camera.far = 13; key.shadow.bias = - 0.00025; key.shadow.normalBias = 0.012; key.shadow.radius = 5;
	const dir = ( c, i, p ) => { const l = new THREE.DirectionalLight( c, i ); l.position.set( ...p ); return l; };
	scene.add( key, key.target, dir( 0xbfd8ff, 2.5, [ 4.5, 3.2, - 4.2 ] ), dir( 0xffe2c8, 1.7, [ - 4.6, 2.6, - 3.6 ] ), dir( 0xdce8ff, 0.42, [ 3.5, 1.6, 4.5 ] ) );
	return { hall, key, feet };

}
