// Shows which muscles work. Each muscle is laid out on the undressed body from its attachments, relative to the joints, so it follows any body shape;
// clothes take the value of the skin beneath them. Prime movers glow most.
import * as THREE from 'three';

const ss = THREE.MathUtils.smoothstep, SIDE = { front: [ 0, 0, 1 ], back: [ 0, 0.25, - 1 ], side: [ 1, 0, 0 ] };

export class MuscleMap {

	/** fix: a Correctives instance (it knows the bare surface and what lies on it). */
	constructor( fix ) { this.fix = fix; this.h = fix.h; this.u = { uShow: { value: 0 }, uEffort: { value: 0.6 }, uHot: { value: new THREE.Color( 0xff4a12 ) } }; for ( const p of fix.pieces ) this.patch( p ); }

	patch( { m, g, count } ) {

		g.setAttribute( 'aWork', new THREE.BufferAttribute( new Float32Array( count ), 1 ) ); const mat = m.material, was = mat.onBeforeCompile, key = mat.customProgramCacheKey.bind( mat )(); mat.customProgramCacheKey = () => key + 'work';
		mat.onBeforeCompile = ( s, r ) => {

			was.call( mat, s, r ); Object.assign( s.uniforms, this.u ); s.vertexShader = s.vertexShader.replace( 'void main() {', 'attribute float aWork; varying float vWork;\nvoid main() {\n\tvWork = aWork;' );
			s.fragmentShader = s.fragmentShader.replace( 'void main() {', 'varying float vWork; uniform float uShow, uEffort; uniform vec3 uHot;\nvoid main() {' ).replace( /#include <lights_physical_fragment>|PhysicalMaterial material;/, ( at ) => /* glsl */` // skin has this chunk written out already
				float work = smoothstep( 0.06, 0.9, vWork ), lum = dot( diffuseColor.rgb, vec3( 0.3, 0.6, 0.1 ) );
				diffuseColor.rgb = mix( diffuseColor.rgb, mix( vec3( lum ) * 0.55 + 0.02, uHot, work ), uShow * ( 0.35 + 0.65 * work ) ); totalEmissiveRadiance += uHot * work * work * uShow * ( 0.10 + 0.38 * uEffort );
				${ at }` );

		}; mat.needsUpdate = true;

	}

	/** Where each muscle lies on this body: 0 to 1 per surface point. */
	region( name ) {

		const { P, N, n, arm, leg } = this.fix; if ( this.of !== P ) { this.of = P; this.memo = {}; } if ( this.memo[ name ] ) return this.memo[ name ]; const f = this.memo[ name ] = new Float32Array( n ), J = this.h.pose, r = ( k ) => J.r( k ), hip = r( 'upperleg01.L' ), sh = r( 'upperarm01.L' ), top = r( 'clavicle.L' ).y, H = this.h.body.height / 1.8;
		const Y = ( t ) => hip.y + ( top - hip.y ) * t, X = sh.x, HX = hip.x, limbs = this.fix.belly( {} ) && this.fix.calf;
		// a strip of muscle on the trunk, seen from `face`: from [ x, y ] to [ x, y ], width w (metres on a 1.8 m body)
		const strip = ( face, a, b, w, limb = 0.45 ) => { const d = Array.isArray( face ) ? face : SIDE[ face ], L = Math.hypot( ...d ), flat = Math.abs( d[ 2 ] ) >= Math.abs( d[ 0 ] ); w *= H; for ( let i = 0; i < n; i ++ ) { if ( arm[ i ] > limb ) continue; const sg = P[ i * 3 ] < 0 ? - 1 : 1, u = flat ? P[ i * 3 ] * sg : P[ i * 3 + 2 ], v = P[ i * 3 + 1 ], bx = b[ 0 ] - a[ 0 ], by = b[ 1 ] - a[ 1 ], t = Math.min( 1, Math.max( 0, ( ( u - a[ 0 ] ) * bx + ( v - a[ 1 ] ) * by ) / ( bx * bx + by * by || 1 ) ) ), q = Math.hypot( u - a[ 0 ] - bx * t, v - a[ 1 ] - by * t ) / w; if ( q > 1.5 ) continue; const nn = ( N[ i * 3 ] * sg * d[ 0 ] + N[ i * 3 + 1 ] * d[ 1 ] + N[ i * 3 + 2 ] * d[ 2 ] ) / L; f[ i ] = Math.max( f[ i ], ( 1 - ss( q, 0.7, 1.4 ) ) * ss( nn, 0.05, 0.45 ) ); } };
		// a belly along a limb bone: t0 to t1 of its length, on the side `dir`, spreading `cone` (cosine) round it
		const belly = ( bone, end, t0, t1, dir, cone, mask ) => { for ( const s of 'LR' ) { const A = r( `${ bone }.${ s }` ), B = r( `${ end }.${ s }` ), ax = B.clone().sub( A ), len = ax.length(), sg = s === 'L' ? 1 : - 1; ax.normalize(); const d = new THREE.Vector3( dir[ 0 ] * sg, dir[ 1 ], dir[ 2 ] ); d.addScaledVector( ax, - d.dot( ax ) ).normalize(); for ( let i = 0; i < n; i ++ ) { if ( mask && mask[ i ] < 0.25 ) continue; const x = P[ i * 3 ] - A.x, y = P[ i * 3 + 1 ] - A.y, z = P[ i * 3 + 2 ] - A.z; if ( ( P[ i * 3 ] > 0 ) !== ( sg > 0 ) ) continue; const h = x * ax.x + y * ax.y + z * ax.z, t = h / len; if ( t < t0 - 0.08 || t > t1 + 0.08 ) continue; const rx = x - ax.x * h, ry = y - ax.y * h, rz = z - ax.z * h, q = Math.hypot( rx, ry, rz ) || 1; if ( q > 0.17 * H ) continue; const c = cone <= - 1 ? 1 : ss( ( rx * d.x + ry * d.y + rz * d.z ) / q, cone - 0.18, cone + 0.22 ); f[ i ] = Math.max( f[ i ], c * ss( t, t0 - 0.06, t0 + 0.08 ) * ( 1 - ss( t, t1 - 0.1, t1 + 0.06 ) ) ); } } };
		const A = 'upperarm01', E = 'lowerarm01', W = 'wrist', T = 'upperleg01', K = 'lowerleg01', F = 'foot';
		( {
			pecs() { for ( const t of [ 0.62, 0.7, 0.8 ] ) strip( 'front', [ X * 0.16, Y( t ) ], [ X * 0.92, Y( 0.86 ) ], 0.034 ); strip( 'front', [ X * 0.4, Y( 0.93 ) ], [ X * 0.95, Y( 0.88 ) ], 0.03 ); },
			lats() { strip( 'back', [ X * 0.3, Y( 0.22 ) ], [ X * 0.88, Y( 0.7 ) ], 0.045 ); strip( 'back', [ X * 0.35, Y( 0.45 ) ], [ X * 0.9, Y( 0.72 ) ], 0.05 ); strip( [ 1, 0, - 0.6 ], [ sh.z - 0.05 * H, Y( 0.35 ) ], [ sh.z - 0.03 * H, Y( 0.7 ) ], 0.045 ); },
			traps() { strip( [ 0, 0.8, - 1 ], [ X * 0.1, r( 'neck01' ).y + 0.03 ], [ X * 0.78, Y( 1.0 ) ], 0.034 ); strip( 'back', [ X * 0.08, Y( 0.9 ) ], [ X * 0.62, Y( 0.94 ) ], 0.045 ); strip( 'back', [ X * 0.08, Y( 0.62 ) ], [ X * 0.12, r( 'neck01' ).y ], 0.036 ); strip( [ 0, 0.5, - 1 ], [ X * 0.1, Y( 1.02 ) ], [ X * 0.5, Y( 1.0 ) ], 0.04 ); strip( 'back', [ X * 0.06, Y( 0.5 ) ], [ X * 0.35, Y( 0.82 ) ], 0.03 ); },
			rhomboids() { strip( 'back', [ X * 0.12, Y( 0.88 ) ], [ X * 0.4, Y( 0.7 ) ], 0.036 ); strip( 'back', [ X * 0.12, Y( 0.78 ) ], [ X * 0.38, Y( 0.64 ) ], 0.03 ); },
			erectors() { strip( 'back', [ X * 0.17, Y( 0.0 ) ], [ X * 0.17, Y( 0.72 ) ], 0.027 ); },
			quadratus() { strip( 'back', [ X * 0.34, Y( 0.08 ) ], [ X * 0.32, Y( 0.34 ) ], 0.03 ); },
			abs() { strip( 'front', [ X * 0.13, Y( - 0.08 ) ], [ X * 0.2, Y( 0.5 ) ], 0.034 ); },
			obliques() { strip( [ 1, 0, 0.45 ], [ hip.z + 0.03 * H, Y( 0.1 ) ], [ hip.z + 0.05 * H, Y( 0.42 ) ], 0.055 ); },
			serratus() { strip( [ 1, 0, 0.35 ], [ sh.z + 0.045 * H, Y( 0.5 ) ], [ sh.z + 0.01 * H, Y( 0.72 ) ], 0.04 ); },
			glutes() { strip( 'back', [ HX * 0.55, hip.y + 0.045 * H ], [ HX * 1.15, hip.y - 0.04 * H ], 0.07 ); },
			gluteMed() { strip( [ 1, 0, - 0.35 ], [ hip.z - 0.025 * H, hip.y + 0.095 * H ], [ hip.z - 0.005 * H, hip.y + 0.03 * H ], 0.045 ); },
			tfl() { strip( [ 1, 0, 0.7 ], [ hip.z + 0.05 * H, hip.y + 0.07 * H ], [ hip.z + 0.04 * H, hip.y - 0.04 * H ], 0.03 ); },
			hipFlexors() { strip( 'front', [ HX * 0.75, hip.y + 0.07 * H ], [ HX * 0.85, hip.y - 0.04 * H ], 0.035 ); },
			rotatorCuff() { strip( 'back', [ X * 0.42, Y( 0.74 ) ], [ X * 0.95, Y( 0.88 ) ], 0.036 ); strip( [ 0, 0.8, - 1 ], [ X * 0.45, Y( 0.97 ) ], [ X * 0.95, Y( 0.95 ) ], 0.025 ); },
			frontDelts() { belly( A, E, - 0.1, 0.38, [ 0, 0.35, 1 ], 0.45, arm ); }, sideDelts() { belly( A, E, - 0.12, 0.42, [ 1, 0.9, 0 ], 0.5, arm ); }, rearDelts() { belly( A, E, - 0.1, 0.36, [ 0, 0.35, - 1 ], 0.45, arm ); }, delts() { belly( A, E, - 0.12, 0.4, [ 1, 1, 0 ], - 0.05, arm ); },
			biceps() { belly( A, E, 0.3, 0.92, [ 0, 0, 1 ], 0.3, arm ); }, triceps() { belly( A, E, 0.15, 0.92, [ 0, 0, - 1 ], 0.15, arm ); }, forearms() { belly( E, W, 0.02, 0.62, [ 0, 0, 1 ], - 1, arm ); },
			quads() { belly( T, K, 0.1, 0.93, [ 0.25, 0, 1 ], 0.05, leg ); }, hams() { belly( T, K, 0.16, 0.93, [ 0, 0, - 1 ], 0.35, leg ); }, adductors() { belly( T, K, 0.08, 0.6, [ - 1, 0, 0.1 ], 0.45, leg ); },
			calves() { belly( K, F, 0.06, 0.48, [ 0, 0, - 1 ], 0.2, limbs ); }, soleus() { belly( K, F, 0.36, 0.76, [ 0, 0, - 1 ], - 0.1, limbs ); }, shins() { belly( K, F, 0.1, 0.62, [ 0.35, 0, 1 ], 0.45, limbs ); },
		} )[ name ]?.(); return f;

	}

	/** use: { muscle: 0 to 1 }. */
	paint( use ) { this.fix.rest(); const w = new Float32Array( this.fix.n ); for ( const [ k, v ] of Object.entries( use ) ) { const f = this.region( k ); for ( let i = 0; i < w.length; i ++ ) w[ i ] = Math.max( w[ i ], f[ i ] * v ); } for ( const p of this.fix.pieces ) { const a = p.g.attributes.aWork; for ( let i = 0; i < p.count; i ++ ) a.array[ i ] = w[ p.map[ i ] ]; a.needsUpdate = true; } }

	set show( v ) { this.u.uShow.value = v; } get show() { return this.u.uShow.value; }
	set effort( v ) { this.u.uEffort.value = v; }

}
