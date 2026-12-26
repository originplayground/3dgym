// The set: a seamless cove poured in one colour, with a word standing in it like architecture. Lit as a photograph is, by one
// large soft key, light from the whole ceiling, a rim from behind, and whatever the coloured walls throw back.
import * as THREE from 'three';
import GLYPHS from './assets/letters.json';

const V = ( ...a ) => new THREE.Vector3( ...a ), ease = ( t ) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow( - 2 * t + 2, 3 ) / 2;
const KEY = V( - 2.7, 4.3, 4.7 ), SKY = V( 0.5, 6, 0.9 ), DEPTH = 0.42, BACK = 2.7;

/** What metal and wet skin reflect: softboxes in a room painted the colour of the world. */
function environment( renderer, w ) {

	const s = new THREE.Scene(), tint = new THREE.Color( w.set ), mat = ( k, grey ) => new THREE.MeshBasicMaterial( { color: tint.clone().lerp( new THREE.Color( 1, 1, 1 ).multiplyScalar( ( tint.r + tint.g + tint.b ) / 3 ), grey ).multiplyScalar( k ).addScalar( 0.012 ), side: THREE.BackSide } );
	const room = new THREE.Mesh( new THREE.BoxGeometry( 22, 9, 22 ), [ mat( 0.9, 0.1 ), mat( 0.9, 0.1 ), mat( 0.75, 0.3 ), mat( 0.8, 0.05 ), mat( 0.6, 0.15 ), mat( 1.1, 0.05 ) ] ); room.position.y = 4.4; s.add( room );
	const box = ( W, H, k, p ) => { const m = new THREE.Mesh( new THREE.PlaneGeometry( W, H ), new THREE.MeshBasicMaterial( { color: new THREE.Color( k, k * 0.985, k * 0.965 ), side: THREE.DoubleSide } ) ); m.position.set( ...p ); m.lookAt( 0, 1, 0 ); s.add( m ); };
	box( 4.6, 4.6, 6.5, [ - 5, 5.4, 6 ] ); box( 1.1, 6.5, 6, [ 7.5, 3.6, - 2.5 ] ); box( 0.7, 6, 4.5, [ - 8, 3.4, - 3.5 ] ); box( 6, 6, 1.7, [ 0, 8.6, 0.5 ] ); box( 2.4, 3.4, 1.1, [ 7, 2.6, 6 ] );
	const g = new THREE.PMREMGenerator( renderer ), rt = g.fromScene( s, 0.012, 0.1, 60, { position: V( 0, 1.1, 0 ) } ); g.dispose(); s.traverse( ( o ) => { o.geometry?.dispose(); } );
	return rt;

}

function wordGeometry( text ) {

	const shapes = []; let x = 0;
	for ( const ch of text ) {

		if ( ! GLYPHS[ ch ] ) { x += 0.3; continue; }
		const g = GLYPHS[ ch ], p = new THREE.ShapePath();
		for ( const [ o, ...a ] of g.c ) { const q = a.map( ( v, i ) => i % 2 ? v : v + x ); if ( o === 'M' ) p.moveTo( ...q ); else if ( o === 'L' ) p.lineTo( ...q ); else if ( o === 'Q' ) p.quadraticCurveTo( ...q ); else p.bezierCurveTo( ...q ); }
		shapes.push( ...p.toShapes( true ) ); x += g.w - 0.012;

	}

	const geo = new THREE.ExtrudeGeometry( shapes, { depth: 1, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.007, bevelOffset: - 0.007, bevelSegments: 4, curveSegments: 20 } );
	geo.translate( - x / 2, 0, - 1 ); return { geo, width: x };

}

export function createStage( renderer, scene, { shadow = true, map = 2048, rays = 96 } = {} ) {

	const group = new THREE.Group(); group.name = 'set'; scene.add( group );
	// ---- cove
	const pts = [ new THREE.Vector2( 0.001, 0 ), new THREE.Vector2( 3, 0 ), new THREE.Vector2( 5.4, 0 ) ]; for ( let i = 1; i <= 24; i ++ ) { const a = i / 24 * Math.PI / 2; pts.push( new THREE.Vector2( 5.4 + 2.8 * Math.sin( a ), 2.8 - 2.8 * Math.cos( a ) ) ); } pts.push( new THREE.Vector2( 8.2, 11 ) );
	const cm = new THREE.MeshStandardMaterial( { roughness: 0.92, envMapIntensity: 0.75, side: THREE.BackSide } ), none = new THREE.DataTexture( new Uint8Array( [ 0, 0, 0, 255 ] ), 1, 1 ); none.needsUpdate = true;
	const u = { tAO: { value: [ none, none ] }, uPlace: { value: [ new THREE.Vector4( 0, 0, 0, 0 ), new THREE.Vector4( 0, 0, 0, 0 ) ] }, uGlow: { value: 0.2 }, uGrid: { value: 0 }, uTop: { value: new THREE.Vector4() } };
	cm.onBeforeCompile = ( s ) => {

		Object.assign( s.uniforms, u );
		s.vertexShader = s.vertexShader.replace( '#include <common>', '#include <common>\nvarying vec3 vW;' ).replace( '#include <project_vertex>', '#include <project_vertex>\nvW = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;' );
		s.fragmentShader = s.fragmentShader.replace( '#include <common>', /* glsl */`#include <common>
			varying vec3 vW; uniform sampler2D tAO[ 2 ]; uniform vec4 uPlace[ 2 ]; uniform float uGlow, uGrid; uniform vec4 uTop; // a sky the wall fades to, and how much of it
			float h2( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
			float vn( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( h2( i ), h2( i + vec2( 1, 0 ) ), f.x ), mix( h2( i + vec2( 0, 1 ) ), h2( i + 1.0 ), f.x ), f.y ); }
			float occl( sampler2D t, vec4 p ) { vec2 d = vW.xz - p.xy; float c = cos( p.z ), s = sin( p.z ); vec2 q = vec2( c * d.x - s * d.y, s * d.x + c * d.y ) / 4.4 + 0.5; vec2 e = smoothstep( vec2( 0.0 ), vec2( 0.06 ), q ) * smoothstep( vec2( 1.0 ), vec2( 0.94 ), q ); return 1.0 - texture2D( t, q, 1.0 ).r * p.w * e.x * e.y; }
		` ).replace( '#include <map_fragment>', /* glsl */`
			diffuseColor.rgb = mix( diffuseColor.rgb, uTop.rgb, uTop.a * smoothstep( 0.5, 4.6, vW.y ) );
			if ( uGrid > 0.0 && vW.y < 0.02 ) { vec2 q = abs( fract( vW.xz * 2.0 ) - 0.5 ), w = fwidth( vW.xz * 2.0 ) + 1e-4; float on = max( smoothstep( w.x * 1.3, 0.0, 0.5 - q.x ), smoothstep( w.y * 1.3, 0.0, 0.5 - q.y ) ); diffuseColor.rgb += vec3( 0.026, 0.055, 0.10 ) * on * uGrid * smoothstep( 4.6, 0.8, length( vW.xz ) ); }
			float open = vW.y < 0.02 ? occl( tAO[ 0 ], uPlace[ 0 ] ) * occl( tAO[ 1 ], uPlace[ 1 ] ) : 1.0;
			diffuseColor.rgb *= 0.985 + 0.03 * vn( vW.xz * 1.7 + vW.y ) + ( vn( vW.xz * 90.0 + vW.y * 70.0 ) - 0.5 ) * 0.03;
		` ).replace( '#include <aomap_fragment>', /* glsl */`
			vec3 openT = pow( vec3( open ), 1.35 - 0.5 * diffuseColor.rgb ); reflectedLight.indirectDiffuse *= openT; reflectedLight.indirectSpecular *= open; reflectedLight.directDiffuse *= mix( vec3( 1.0 ), openT, 0.45 );
			reflectedLight.indirectDiffuse += diffuseColor.rgb * uGlow * smoothstep( 0.0, 3.5, vW.y ); // the background has its own lights
		` );

	};
	const cove = new THREE.Mesh( new THREE.LatheGeometry( pts, 128 ), cm ); cove.position.z = 0.6; cove.receiveShadow = true; cove.renderOrder = 3; group.add( cove ); // last of the solid things, so that only what is seen of it is worked out
	// ---- word
	const wm = new THREE.MeshPhysicalMaterial( { roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.18, envMapIntensity: 0.9 } ), word = new THREE.Mesh( new THREE.BufferGeometry(), wm ); word.castShadow = word.receiveShadow = true; word.visible = false; word.renderOrder = 2; group.add( word );
	const cache = {}; let now = null, next = null, k = 1;
	const put = ( o ) => { now = o; if ( ! o ) { word.visible = false; return; } const g = cache[ o.text ] ??= wordGeometry( o.text ), sx = Math.min( o.tall, o.fit / g.width ), h = Math.min( o.tall, sx * ( o.stretch ?? 9 ) ), B = o.back ?? BACK; word.geometry = g.geo; word.scale.set( sx, h, DEPTH ); word.rotation.y = o.az; word.position.set( ( o.x ?? 0 ) - Math.sin( o.az ) * B, 0, ( o.z ?? 0 ) - Math.cos( o.az ) * B ); word.visible = true; now.h = h; };

	// ---- light
	const key = new THREE.SpotLight( 0xffffff, 1, 0, 0.42, 1, 2 ); key.position.copy( KEY ); key.target.position.set( 0, 0.95, 0 ); key.castShadow = shadow; key.shadow.mapSize.set( map, map ); key.shadow.camera.near = 3; key.shadow.camera.far = 13; key.shadow.bias = - 0.00025; key.shadow.normalBias = 0.010; key.shadow.radius = 4;
	const sky = new THREE.DirectionalLight( 0xffffff, 1 ); sky.position.copy( SKY ); sky.castShadow = shadow; sky.shadow.mapSize.set( map, map ); Object.assign( sky.shadow.camera, { left: - 3.6, right: 3.6, top: 3.6, bottom: - 3.6, near: 1, far: 10 } ); sky.shadow.bias = - 0.0004; sky.shadow.normalBias = 0.015; sky.shadow.radius = 5;
	const rim = new THREE.DirectionalLight( 0xffffff, 1 ), rim2 = new THREE.DirectionalLight( 0xffffff, 1 ), bounce = new THREE.HemisphereLight( 0xffffff, 0xffffff, 1 ); rim.position.set( 4.2, 3.0, - 4 ); rim2.position.set( - 4.6, 2.4, - 3.4 );
	scene.add( key, key.target, sky, sky.target, rim, rim2, bounce );

	const floors = [], black = new THREE.MeshBasicMaterial( { color: 0xffffff, side: THREE.DoubleSide, depthTest: false } ), mix = new THREE.MeshBasicMaterial( { depthTest: false, transparent: true, toneMapped: false } ), sheet = new THREE.Scene(), square = new THREE.Mesh( new THREE.PlaneGeometry( 2, 2 ), mix ), flat = new THREE.OrthographicCamera( - 1, 1, 1, - 1, - 1, 1 ); square.frustumCulled = false; sheet.add( square );
	/** Directions n to n + more of the sky over the floor, taken in a scattered order so that the average is fair at any point. */
	function shade( B, more ) {

		const { rt, acc, station } = B, S = 2.2, s = new THREE.Scene(), cam = new THREE.Camera(), parent = station.parent, hid = [], held = [], pos = station.position.clone(), yaw = station.rotation.y, was = renderer.shadowMap.enabled, col = renderer.getClearColor( new THREE.Color() ), alpha = renderer.getClearAlpha();
		s.overrideMaterial = black; cam.matrixAutoUpdate = false; station.position.set( 0, 0, 0 ); station.rotation.y = 0; s.add( station );
		station.traverse( ( o ) => { if ( ! o.isMesh ) return; if ( ( ! o.castShadow || /hair|ponytail|cornea/.test( o.name ) ) && o.visible ) { o.visible = false; hid.push( o ); } if ( o.frustumCulled ) { o.frustumCulled = false; held.push( o ); } } ); renderer.shadowMap.enabled = false; mix.map = rt.texture; renderer.setClearColor( 0x000000, 1 );
		for ( const end = Math.min( rays, B.n + more ); B.n < end; B.n ++ ) {

			const n = ( B.n * 29 + 5 ) % rays, r = Math.sqrt( ( n + 0.5 ) / rays ) * 0.985, a = n * 2.39996, y = Math.sqrt( 1 - r * r ), kx = r * Math.cos( a ) / y, kz = r * Math.sin( a ) / y;
			cam.projectionMatrix.set( 1 / S, - kx / S, 0, 0, 0, - kz / S, 1 / S, 0, 0, - 0.1, 0, 0, 0, 0, 0, 1 ); cam.projectionMatrixInverse.copy( cam.projectionMatrix ).invert(); const keep = renderer.autoClear;
			renderer.autoClear = true; renderer.setRenderTarget( rt ); renderer.render( s, cam ); mix.opacity = 1 / ( B.n + 1 ); renderer.autoClear = B.n === 0; renderer.setRenderTarget( acc ); renderer.render( sheet, flat ); renderer.autoClear = keep;

		}
		renderer.setRenderTarget( null ); renderer.setClearColor( col, alpha ); renderer.shadowMap.enabled = was; for ( const o of hid ) o.visible = true; for ( const o of held ) o.frustumCulled = true; parent.add( station ); station.position.copy( pos ); station.rotation.y = yaw;

	}
	let env = null;
	const api = {
		group, key, sky,
		/** Shadow maps at a part of their full size. */
		sharpness( k ) { const s = Math.round( map * k ); for ( const l of [ key, sky ] ) if ( l.shadow.mapSize.x !== s ) { l.shadow.mapSize.set( s, s ); l.shadow.map?.dispose(); l.shadow.map = null; } },
		/** Push the walls back so a camera this far away still stands inside. */
		room( d ) { const k = Math.max( 1, ( d + 0.6 ) / 8.0 ); cove.scale.set( k, 1, k ); },
		/** w: a WORLDS entry or a blend of two. */
		paint( w ) {

			cm.color.set( w.set ); wm.color.set( w.word ); key.color.set( w.warm ); key.intensity = 235 * w.key; sky.intensity = 1.05 * w.sky; rim.intensity = 1.7; rim2.intensity = 1.0;
			bounce.color.set( 0xffffff ); bounce.groundColor.set( w.set ); bounce.intensity = 0.42; scene.environmentIntensity = 0.62; u.uGlow.value = 0.55; u.uGrid.value = w.grid ?? 0; const t = new THREE.Color( w.top ?? w.set ); u.uTop.value.set( t.r, t.g, t.b, w.top === undefined ? 0 : 1 );

		},
		reflect( w ) { const old = env; env = environment( renderer, w ); scene.environment = env.texture; old?.dispose(); },
		/** The word stands opposite the camera. Changing it, or walking round it, sends it into the floor and up again. */
		word( o, cut = false ) { if ( now && o && o.text === now.text && Math.abs( Math.atan2( Math.sin( o.az - now.az ), Math.cos( o.az - now.az ) ) ) < 0.5 && Math.abs( ( o.x ?? 0 ) - ( now.x ?? 0 ) ) < 0.4 ) { if ( cut ) put( { ...o } ); return; } if ( cut || ! now ) { next = null; put( o && { ...o } ); k = 1; return; } if ( next && next.text === o?.text && Math.abs( next.az - o.az ) < 0.5 ) return; next = { ...o }; if ( k >= 1 ) k = 0; },
		update( dt ) {

			if ( k >= 1 && ! next ) return false; k = Math.min( 1, k + dt / 1.5 );
			if ( k >= 0.4 && next ) { put( next ); next = null; }
			const y = k < 0.4 ? ease( k / 0.4 ) : 1 - ease( ( k - 0.4 ) / 0.6 ); if ( now ) word.position.y = - y * ( now.h + 0.08 ); return true;

		},
		/** Sky visibility of the floor round a station: its silhouette from many directions, averaged. now: all at once. Otherwise a rough one at once, made finer a little with every settle(). */
		ground( i, station, now = true ) {

			const o = { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }, B = floors[ i ] ??= { rt: new THREE.WebGLRenderTarget( 512, 512, { depthBuffer: false } ), acc: new THREE.WebGLRenderTarget( 512, 512, o ) }; Object.assign( B, { station, n: 0 } );
			shade( B, now ? rays : Math.min( rays, 6 ) ); u.tAO.value[ i ] = B.acc.texture;

		},
		/** A few more directions. True while there is more to do. */
		settle( n = 3 ) { let more = false; for ( const B of floors ) if ( B && B.n < rays && B.station.parent ) { shade( B, n ); more ||= B.n < rays; } return more; },
		place( i, station ) { u.uPlace.value[ i ].set( station.position.x, station.position.z, station.rotation.y, station.visible ? 1 : 0 ); },
		/** One sample of the real, large lights. n < 0 puts them back. */
		sample( n ) {

			if ( n < 0 ) { key.position.copy( KEY ); sky.position.copy( SKY ); key.shadow.radius = 4; sky.shadow.radius = 5; return; }
			const f = ( b ) => { let i = n + 1, r = 0, q = 1 / b; while ( i ) { r += q * ( i % b ); i = Math.floor( i / b ); q /= b; } return r; }, a = f( 2 ) * 6.2832, r = Math.sqrt( f( 3 ) ), z = Math.sqrt( f( 5 ) ) * 0.94, b = f( 7 ) * 6.2832;
			const side = V( 0, 1, 0 ).cross( KEY ).normalize(), up = KEY.clone().normalize().cross( side ); key.position.copy( KEY ).addScaledVector( side, Math.cos( a ) * r * 0.62 ).addScaledVector( up, Math.sin( a ) * r * 0.62 );
			sky.position.set( Math.cos( b ) * z, Math.sqrt( 1 - z * z ), Math.sin( b ) * z ).multiplyScalar( 6 ); key.shadow.radius = sky.shadow.radius = 2;

		},
	};
	return api;

}
