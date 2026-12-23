// Strand hair: instanced camera-facing ribbons, positions fetched from a texture, shaded with a
// two-lobe hair model (white primary, tinted secondary) inside three's own light loop.
import * as THREE from 'three';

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
	const u = m.userData.uniforms = { cRoot: { value: new THREE.Color( look.root ) }, cTip: { value: new THREE.Color( look.tip ) }, uSpec: { value: look.spec }, uPx: { value: 0.001 }, uWidth: { value: look.width ?? 0.00016 }, ...uniforms };
	m.customProgramCacheKey = () => `hair-${ tail }`;
	m.onBeforeCompile = ( s ) => {

		Object.assign( s.uniforms, u );
		s.vertexShader = ( tail ? '#define TAIL\n' : '' ) + s.vertexShader
			.replace( '#include <common>', /* glsl */`#include <common>
				uniform highp usampler2D tStrand; uniform vec3 uMin, uMax; uniform float uPx, uWidth, uK, uCols;
				varying vec3 vT, vOut; varying vec3 vInfo;
				#ifdef TAIL
					uniform vec3 uNode[ ${ NODES } ]; uniform vec3 uSide[ ${ NODES } ]; uniform float uLen;
					void tailPoint( float s, vec4 d, out vec3 p, out vec3 o ) {
						float f = clamp( s * d.z, 0.0, 0.9999 ) * ${ ( NODES - 1 ).toFixed( 1 ) }; int i = int( f ); float t = f - float( i );
						vec3 a = uNode[ max( i - 1, 0 ) ], b = uNode[ i ], c = uNode[ i + 1 ], e = uNode[ min( i + 2, ${ NODES - 1 } ) ];
						vec3 q = 0.5 * ( 2.0 * b + ( c - a ) * t + ( 2.0 * a - 5.0 * b + 4.0 * c - e ) * t * t + ( 3.0 * b - a - 3.0 * c + e ) * t * t * t );
						vec3 T = normalize( c - b ), S = normalize( mix( uSide[ i ], uSide[ i + 1 ], t ) ); S = normalize( S - T * dot( S, T ) ); vec3 B = cross( T, S );
						float g = s * d.z, R = mix( 0.010, 0.029, smoothstep( 0.0, 0.28, g ) ) * ( 1.0 - 0.86 * smoothstep( 0.45, 1.0, g ) );
						float an = d.y * 6.2832, wv = 0.0045 * smoothstep( 0.1, 0.5, g );
						o = S * cos( an ) + B * sin( an );
						p = q + o * d.x * R + ( S * sin( g * 13.0 + floor( d.y * 14.0 ) * 1.7 + d.w ) + B * cos( g * 11.0 + floor( d.y * 14.0 ) * 2.3 + d.w ) ) * wv;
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
			.replace( '#include <common>', '#include <common>\nvarying vec3 vT, vOut, vInfo; uniform vec3 cRoot, cTip; uniform float uSpec;' )
			.replace( '#include <map_fragment>', /* glsl */`
				float sd = fract( vInfo.y * 7.31 );
				diffuseColor.rgb = mix( cRoot, cTip, smoothstep( 0.1, 1.0, vInfo.x ) * 0.65 + sd * 0.35 ) * mix( 0.7, 1.35, fract( vInfo.y * 13.7 ) );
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
		const make = ( t, k, segs, count, tail, extra = {} ) => {

			const thin = tier.hair, m = hairMaterial( { ...look, width: ( look.width ?? 0.00016 ) / Math.sqrt( thin ) }, tail, { tStrand: { value: t }, uMin: { value: V3( info.min ) }, uMax: { value: V3( info.max ) }, uK: { value: k }, uCols: { value: 2048 }, ...extra } );
			const mesh = new THREE.Mesh( strip( segs, Math.floor( count * thin ) ), m ); mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.name = tail ? 'ponytail' : 'hair';
			const size = new THREE.Vector2(), full = mesh.geometry.instanceCount, width = m.userData.uniforms.uWidth.value;
			mesh.onBeforeRender = ( r, s, cam ) => { r.getDrawingBufferSize( size ); const u = m.userData.uniforms, px = u.uPx.value = 2 / ( cam.projectionMatrix.elements[ 5 ] * size.y );
				if ( cam.isPerspectiveCamera ) { const e = mesh.matrixWorld.elements, c = cam.matrixWorld.elements, tall = 0.24 / ( px * Math.hypot( e[ 12 ] - c[ 12 ], e[ 13 ] - c[ 13 ], e[ 14 ] - c[ 14 ] ) ), part = Math.min( 1, Math.max( 0.35, Math.ceil( tall / 420 * 20 ) / 20 ) ); mesh.geometry.instanceCount = Math.floor( full * part ); u.uWidth.value = width / Math.sqrt( part ); } }; // a small head on screen needs fewer, slightly wider strands
			this.mats.push( m ); return mesh;

		};

		const main = await tex( info.view, info.count * info.points ); this.main = { tex: main, src: main.src.slice(), k: info.points, n: Math.floor( info.count * tier.hair ), lo: info.min, hi: info.max }; this.length = 1;
		head.add( make( main, info.points, info.points, info.count, false ) );
		if ( info.tail ) {

			this.nodes = Array.from( { length: NODES }, () => V3( [ 0, 0, 0 ] ) ); this.prev = this.nodes.map( ( n ) => n.clone() ); this.sides = this.nodes.map( () => V3( [ 1, 0, 0 ] ) );
			this.tie = V3( info.tie ); this.out = V3( info.out ); this.len = info.length; this.fresh = true;
			const tail = this.tail = make( await tex( info.tail.view, info.tail.count ), 1, 16, info.tail.count, true, { uNode: { value: this.nodes }, uSide: { value: this.sides }, uLen: { value: this.len } } );
			this.h.root.add( tail );
			const band = new THREE.Mesh( new THREE.TorusGeometry( 0.0125, 0.0042, 12, 32 ), new THREE.MeshStandardMaterial( { color: 0x15181d, roughness: 0.5 } ) );
			band.position.copy( this.tie ).addScaledVector( this.out, 0.002 ); band.quaternion.setFromUnitVectors( new THREE.Vector3( 0, 0, 1 ), this.out ); band.castShadow = true; head.add( band ); this.band = band;

		}

	}

	/** Follow an edited head: every strand moves with its root; length grows it from there. map: surface row per strand, rows: deltas, hd: how far the head joint itself moved. */
	reshape( map, rows, hd, length = this.length ) {

		if ( map ) this.last = [ map, rows, hd ]; else if ( this.last ) [ map, rows, hd ] = this.last; this.length = length; const { tex, src, k, n, lo, hi } = this.main ?? {}; if ( ! tex ) return;
		const a = tex.image.data, s = [ 0, 1, 2 ].map( ( c ) => 65535 / ( hi[ c ] - lo[ c ] ) ), grow = this.tail ? 1 : length;
		for ( let i = 0; i < n; i ++ ) { const r = map ? map[ i ] * 3 : 0, o = i * k * 4; for ( let c = 0; c < 3; c ++ ) { const m = map ? ( rows[ r + c ] - hd[ c ] ) * s[ c ] : 0, p = src[ o + c ]; for ( let j = 0; j < k; j ++ ) { const v = p + ( src[ o + j * 4 + c ] - p ) * grow + m; a[ o + j * 4 + c ] = v < 0 ? 0 : v > 65535 ? 65535 : v; } } }
		tex.needsUpdate = true; if ( ! this.tail ) return;
		this.len0 ??= this.len; this.tie0 ??= this.tie.clone(); this.len = this.len0 * length; this.tail.material.userData.uniforms.uLen.value = this.len; this.fresh = true;
		if ( map ) { let b = 0, best = 9; for ( let i = 0; i < n; i += 7 ) { let d = 0; for ( let c = 0; c < 3; c ++ ) d += ( src[ i * k * 4 + c ] / s[ c ] + lo[ c ] - this.tie0.getComponent( c ) ) ** 2; if ( d < best ) { best = d; b = map[ i ] * 3; } } this.tie.set( ...[ 0, 1, 2 ].map( ( c ) => this.tie0.getComponent( c ) + rows[ b + c ] - hd[ c ] ) ); this.band?.position.copy( this.tie ).addScaledVector( this.out, 0.002 ); }

	}

	/** Verlet chain for the tail: stiff at the tie, collides with the back of the head, neck and shoulders. */
	update( t, dt ) {

		if ( ! this.nodes ) return;
		const inv = this.h.root.matrixWorld.clone().invert().multiply( this.head.matrixWorld ), N = this.nodes, seg = this.len / ( NODES - 1 );
		const base = this.tie.clone().applyMatrix4( inv ), dir = this.out.clone().transformDirection( inv ), right = new THREE.Vector3( 1, 0, 0 ).transformDirection( inv );
		const skull = new THREE.Vector3( 0, 0.05, 0.005 ).applyMatrix4( inv ), P = this.h.pose, neck = P.at( 'neck02' ), chest = P.at( 'spine01' );
		if ( ! dt ) this.fresh = true; const steps = this.fresh ? 240 : Math.min( 6, Math.max( 1, Math.round( dt * 120 ) ) ), h = 1 / 120;
		if ( this.fresh ) { N.forEach( ( n, i ) => { n.copy( base ).addScaledVector( dir, seg * i ); this.prev[ i ].copy( n ); } ); this.fresh = false; }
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
