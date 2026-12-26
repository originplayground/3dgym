// The body without its skin: the surface muscles, each in its own colour of effort, moving with the exercise. Loaded only when somebody asks for it.
// The drawing is ours (tools/humans/anatomy.py): outlines from origin to insertion, laid along the sculpted relief of a CC0 MakeHuman skin. Deep muscles are not in
// it; when one works it shines through what lies over it. Head, hands and feet keep their skin.
import * as THREE from 'three';
import MAP from '../humans/anatomy.json';
import { unpackBin } from '../humans/editor.js';
import { DEEP } from './deep.js';
import { RAMP_GLSL } from './ramp.js';

const FILE = import.meta.glob( '../humans/assets/anatomy-*.webp', { query: '?url', import: 'default', eager: true } ), KEYS = MAP.keys, N = 40, LAY = 0.0032, FAR = /^(wrist|metacarpal|finger|foot|toe|head|jaw)/;
/** What an exercise calls a muscle, in the parts the drawing has. Helpers that share the movement come along at a part of the effort. */
const PARTS = {
	delts: [ [ 'frontDelts', 1 ], [ 'sideDelts', 1 ], [ 'rearDelts', 0.7 ] ], forearms: [ [ 'wristFlexors', 1 ], [ 'wristExtensors', 1 ], [ 'brachioradialis', 1 ] ], biceps: [ [ 'biceps', 1 ], [ 'brachialis', 1 ], [ 'brachioradialis', 0.6 ] ],
	traps: [ [ 'traps', 1 ], [ 'upperTraps', 0.75 ], [ 'lowerTraps', 1 ] ], lats: [ [ 'lats', 1 ], [ 'teres', 0.8 ] ], neckFlexors: [ [ 'neckFlexors', 1 ], [ 'neckTurn', 0.6 ] ],
};
export const partsOf = ( k ) => PARTS[ k ] ?? ( KEYS.includes( k ) ? [ [ k, 1 ] ] : [] );
let sheets; const load = () => sheets ??= Promise.all( [ 'id', 'look', 'relief' ].map( ( k ) => new Promise( ( ok, no ) => new THREE.TextureLoader().load( FILE[ `../humans/assets/anatomy-${ k }.webp` ], ( t ) => { t.flipY = false; t.colorSpace = THREE.NoColorSpace; if ( k === 'id' ) { t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; } else t.anisotropy = 8; ok( t ); }, undefined, no ) ) ) ).catch( ( e ) => { sheets = null; throw e; } );

export class Anatomy {

	/** ed: the editor of this athlete, already dressed once (its tailor knows the bones of every point of the surface). glow: the over-skin light, whose layout of deep muscles is used here too. */
	static async open( ed, glow ) {

		const h = ed.h, [ b, tex ] = await Promise.all( [ ed.flesh ??= unpackBin( `${ h.who }-flesh` ), load() ] ), A = new Anatomy(); A.h = h; A.glow = glow; const T = ed.cutter(), map0 = b.get( b.h.map ), uv0 = b.get( b.h.uv ), ix0 = b.get( b.h.index ), names = h.pose.names;
		const end = ( r ) => { let w = T.on[ r ] ? 0 : 9; for ( let c = 0; c < 4; c ++ ) if ( FAR.test( names[ T.si[ r * 4 + c ] ] ) ) w += T.sw[ r * 4 + c ]; return w; }, far = Float32Array.from( map0, end ), use = new Int32Array( map0.length ).fill( - 1 ), keep = [], ix = [];
		for ( let i = 0; i < ix0.length; i += 3 ) { const t = [ ix0[ i ], ix0[ i + 1 ], ix0[ i + 2 ] ]; if ( t.every( ( v ) => far[ v ] > 0.75 ) || t.some( ( v ) => far[ v ] > 5 ) ) continue; for ( const v of t ) { if ( use[ v ] < 0 ) { use[ v ] = keep.length; keep.push( v ); } ix.push( use[ v ] ); } }
		const n = keep.length, map = Uint32Array.from( keep, ( v ) => map0[ v ] ), g = new THREE.BufferGeometry(), p0 = new Float32Array( n * 3 ), n0 = new Float32Array( n * 3 ), uv = new Float32Array( n * 2 ), si = new Uint16Array( n * 4 ), sw = new Float32Array( n * 4 ), fade = new Float32Array( n ), ao = new Float32Array( n );
		const inner = ed.lay( LAY ); for ( let i = 0; i < n; i ++ ) { const r = map[ i ], v = keep[ i ]; for ( let c = 0; c < 3; c ++ ) { p0[ i * 3 + c ] = inner[ r * 3 + c ]; n0[ i * 3 + c ] = ed.nr0[ r * 3 + c ]; } uv[ i * 2 ] = uv0[ v * 2 ] / 65535 / MAP.size[ 0 ]; uv[ i * 2 + 1 ] = ( 1 - uv0[ v * 2 + 1 ] / 65535 ) / MAP.size[ 1 ]; for ( let c = 0; c < 4; c ++ ) { si[ i * 4 + c ] = T.si[ r * 4 + c ]; sw[ i * 4 + c ] = T.sw[ r * 4 + c ]; } fade[ i ] = Math.min( 1, far[ v ] ); ao[ i ] = T.ao[ r ]; }
		const set = ( k, a, s ) => g.setAttribute( k, new THREE.BufferAttribute( a, s ) ); g.setIndex( ix ); set( 'position', p0.slice(), 3 ); set( 'normal', n0.slice(), 3 ); set( 'uv', uv, 2 ); set( 'skinIndex', si, 4 ); set( 'skinWeight', sw, 4 ); set( 'aFade', fade, 1 ); set( 'aAO', ao, 1 );
		const body = h.meshes.body, m = A.mesh = new THREE.SkinnedMesh( g, A.material( tex ) ); m.name = 'flesh'; m.bind( body.skeleton, body.bindMatrix ); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.visible = false; body.parent.add( m );
		ed.add( 'flesh', { mesh: m, map, p0, n0 } ); glow.room( g, n );
		const s = A.shell = new THREE.SkinnedMesh( g, A.glass() ); s.name = 'glass'; s.bind( body.skeleton, body.bindMatrix ); s.frustumCulled = false; s.renderOrder = 6; s.visible = false; body.parent.add( s ); // the outline of the skin that was there
		A.show = 0; A.want = 0; return A;

	}

	material( [ id, look, relief ] ) {

		const u = this.u = { tId: { value: id }, tLook: { value: look }, tRelief: { value: relief }, uWork: { value: new Float32Array( N * 2 ) }, uDraw: { value: new Float32Array( N * 2 ) }, uScan: { value: - 1 }, uSoft: { value: 0 }, ...Object.fromEntries( [ 'uL', 'uR', 'uPull' ].map( ( k ) => [ k, this.glow.u[ k ] ] ) ), uDeep: { value: new Float32Array( 8 ) } };
		const m = new THREE.MeshPhysicalMaterial( { roughness: 0.5, metalness: 0, clearcoat: 0.28, clearcoatRoughness: 0.34, envMapIntensity: 0.75, side: THREE.DoubleSide } ); m.customProgramCacheKey = () => 'flesh';
		m.onBeforeCompile = ( s ) => {

			Object.assign( s.uniforms, u );
			s.vertexShader = s.vertexShader.replace( '#include <common>', `#include <common>
				attribute float aFade, aAO; attribute vec4 aWork0, aWork1; varying float vFade, vAO; varying vec2 vPic, vDeep; varying vec3 vRest; uniform float uL[ 8 ], uR[ 8 ], uPull[ 8 ], uDeep[ 8 ];` ).replace( '#include <begin_vertex>', `#include <begin_vertex>
				vFade = aFade; vAO = aAO; vPic = uv; vRest = position; vDeep = vec2( 0.0 );
				for ( int i = 0; i < 4; i ++ ) { float a = position.x > 0.0 ? uL[ i ] : uR[ i ], b = position.x > 0.0 ? uL[ i + 4 ] : uR[ i + 4 ]; vDeep = max( vDeep, max( aWork0[ i ] * a * uDeep[ i ] * vec2( 1.0 - uPull[ i ], uPull[ i ] ), aWork1[ i ] * b * uDeep[ i + 4 ] * vec2( 1.0 - uPull[ i + 4 ], uPull[ i + 4 ] ) ) ); }` );
			s.fragmentShader = s.fragmentShader.replace( '#include <common>', `#include <common>
				varying float vFade, vAO; varying vec2 vPic, vDeep; varying vec3 vRest; uniform sampler2D tId, tLook, tRelief; uniform float uWork[ ${ N * 2 } ], uDraw[ ${ N * 2 } ], uScan; ${ RAMP_GLSL }
				vec3 gFlesh; float gTend;` )
				.replace( '#include <map_fragment>', `
				if ( vRest.y > uScan ) discard;
				vec3 look = texture2D( tLook, vPic ).rgb; float tend = look.r, fib = look.g, shade = look.b; int k = int( texture2D( tId, vPic ).r * 51.0 + 0.5 ) - 1, side = vRest.x > 0.0 ? 0 : ${ N }; float level = k < 0 ? 0.0 : uWork[ k + side ], pull = k < 0 ? 0.0 : uDraw[ k + side ];
				if ( k < 0 ) tend = 1.0; tend = max( tend, smoothstep( 0.25, 0.7, vFade ) ); gTend = tend; float strand = 0.62 + 0.76 * fib;
				vec3 rest = ramp( 0.0 ) * 1.25, burn = ramp( level ), ice = mix( vec3( 0.02, 0.10, 0.16 ), vec3( 0.03, 0.55, 0.95 ), pull ); float heat = smoothstep( 0.02, 0.30, level );
				vec3 meat = mix( rest, burn, heat ); meat = mix( meat, ice, smoothstep( 0.02, 0.20, pull ) );
				float under = max( vDeep.x, vDeep.y ), dots = smoothstep( 0.18, 0.40, abs( fract( ( vRest.y + vRest.x * 0.6 ) * 95.0 ) - 0.5 ) ); meat = mix( meat, mix( ramp( vDeep.x * 0.9 ), vec3( 0.03, 0.55, 0.95 ) * vDeep.y, step( vDeep.x, vDeep.y ) ), smoothstep( 0.05, 0.5, under ) * dots * 0.7 );
				vec3 sinew = vec3( 0.56, 0.47, 0.37 ) * ( 0.80 + 0.32 * fib ); sinew = mix( sinew, sinew * ( ramp( level ) * 0.8 + 0.35 ), heat * 0.35 );
				diffuseColor.rgb = mix( meat * strand, sinew, tend * 0.94 ) * mix( 0.30, 1.0, shade ); float lit = max( max( heat * level, pull * 0.8 ), under * dots * 0.6 ); gFlesh = meat * strand * shade * ( 1.0 - tend ) * lit * 0.36;` )
				.replace( '#include <roughnessmap_fragment>', 'float roughnessFactor = roughness + 0.12 * ( 0.5 - fib ) + 0.10 * tend;' )
				.replace( '#include <normal_fragment_maps>', `{ vec3 t = texture2D( tRelief, vPic ).xyz * 2.0 - 1.0; t.xy *= 1.15; vec3 q0 = dFdx( - vViewPosition ), q1 = dFdy( - vViewPosition ); vec2 s0 = dFdx( vec2( vPic.x, - vPic.y ) ), s1 = dFdy( vec2( vPic.x, - vPic.y ) ); vec3 T1 = q0 * s1.t - q1 * s0.t, B1 = - q0 * s1.s + q1 * s0.s; float dt = max( dot( T1, T1 ), dot( B1, B1 ) ), sg = s0.s * s1.t - s0.t * s1.s < 0.0 ? - 1.0 : 1.0; if ( dt > 0.0 ) { float k1 = inversesqrt( dt ) * sg; normal = normalize( T1 * t.x * k1 + B1 * t.y * k1 + normal * t.z ); } }` )
				.replace( '#include <emissivemap_fragment>', 'totalEmissiveRadiance += gFlesh; if ( vRest.y > uScan - 0.012 && uScan < 2.2 ) totalEmissiveRadiance += vec3( 0.25, 0.65, 1.0 ) * smoothstep( 0.012, 0.0, uScan - vRest.y );' )
				.replace( '#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= vAO; reflectedLight.indirectSpecular *= vAO * vAO * mix( 0.5, 1.0, shade ); reflectedLight.directDiffuse *= mix( 0.6, 1.0, vAO );' );

		}; return m;

	}
	glass() {

		const u = this.u, m = new THREE.MeshBasicMaterial( { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending } ); m.customProgramCacheKey = () => 'skinglass';
		m.onBeforeCompile = ( s ) => { s.uniforms.uScan = u.uScan; s.vertexShader = s.vertexShader.replace( '#include <common>', '#include <common>\nattribute float aFade; varying vec3 vNo, vEye; varying float vY, vFade;' ).replace( '#include <beginnormal_vertex>', '#include <beginnormal_vertex>' ).replace( '#include <begin_vertex>', `#include <begin_vertex>\nvY = position.y; vFade = aFade; transformed += normal * ${ ( LAY + 0.0022 ).toFixed( 4 ) };` ).replace( '#include <project_vertex>', `#include <project_vertex>
			vec3 nn = normal; { mat4 bx = getBoneMatrix( skinIndex.x ), by = getBoneMatrix( skinIndex.y ), bz = getBoneMatrix( skinIndex.z ), bw = getBoneMatrix( skinIndex.w ); mat4 sk = skinWeight.x * bx + skinWeight.y * by + skinWeight.z * bz + skinWeight.w * bw; nn = ( bindMatrixInverse * sk * bindMatrix * vec4( nn, 0.0 ) ).xyz; } vNo = normalMatrix * nn; vEye = - mvPosition.xyz;` );
		s.fragmentShader = s.fragmentShader.replace( '#include <common>', '#include <common>\nuniform float uScan; varying vec3 vNo, vEye; varying float vY, vFade;' ).replace( '#include <map_fragment>', 'if ( vY > uScan ) discard; float f = 1.0 - abs( dot( normalize( vNo ), normalize( vEye ) ) ); diffuseColor.rgb = vec3( 0.42, 0.60, 0.86 ) * ( pow( f, 3.2 ) * 0.75 + 0.012 ) * smoothstep( 0.8, 0.2, vFade );' ); }; return m;

	}

	/** Which of the eight channels hold a muscle that lies too deep to be drawn. */
	lay( names ) { this.names = names; for ( let i = 0; i < 8; i ++ ) this.u.uDeep.value[ i ] = names[ i ] && ( DEEP[ names[ i ] ] || ! partsOf( names[ i ] ).length ) ? 1 : 0; }

	/** levels: { muscle: [ left, right ] }; pulled: those shown as stretched. Eased like the glow. Returns true while something still changes. */
	set( levels, dt, pulled = [] ) {

		const { uWork: { value: W }, uDraw: { value: D } } = this.u, k = 1 - Math.exp( - dt / 0.07 ), w = new Float32Array( N * 2 ), d = new Float32Array( N * 2 );
		for ( const [ name, v ] of Object.entries( levels ) ) if ( v ) for ( const [ part, share ] of partsOf( name ) ) { const i = KEYS.indexOf( part ), o = pulled.includes( name ) ? d : w; o[ i ] = Math.max( o[ i ], v[ 0 ] * share ); o[ i + N ] = Math.max( o[ i + N ], v[ 1 ] * share ); }
		for ( let i = 0; i < N * 2; i ++ ) { W[ i ] += ( w[ i ] - W[ i ] ) * k; D[ i ] += ( d[ i ] - D[ i ] ) * k; }
		// the skin gives way from the feet up, and comes back the same way
		this.show += Math.sign( this.want - this.show ) * Math.min( Math.abs( this.want - this.show ), dt / 0.9 ); const e = this.show * this.show * ( 3 - 2 * this.show ), top = this.h.body.height + 0.25; this.scan = this.show === 0 ? - 1 : this.show === 1 ? 9 : e * top; this.u.uScan.value = this.scan; this.glow.u.uScan.value = this.scan;
		this.shell.morphTargetInfluences = this.mesh.morphTargetInfluences; this.shell.morphTargetDictionary = this.mesh.morphTargetDictionary; this.mesh.visible = this.shell.visible = this.show > 0 && !! this.mesh.morphTargetInfluences; return this.show !== this.want;

	}

}
