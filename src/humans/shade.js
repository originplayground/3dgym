// The soft dark line where a hand meets what it holds or leans on. Without it a hand hovers. A thin skin over the floor, bench or bar, dark only next to the fingers and the palm as they are at this moment.
// ( handcraft darkens its props where pads touch, from fixed points; this reads the distance to the hand itself. )
import * as THREE from 'three';
import { touchOf } from '../atlas/flesh.js';
import { fingerSizes } from './grip.js';

const N = 18, V = ( ...a ) => new THREE.Vector3( ...a ), UP = V( 0, 1, 0 );
const material = () => new THREE.ShaderMaterial( { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: - 1, uniforms: { a: { value: Array.from( { length: N }, () => new THREE.Vector4() ) }, b: { value: Array.from( { length: N }, () => new THREE.Vector4() ) }, k: { value: 0 } },
	vertexShader: /* glsl */`varying vec3 vP; void main() { vec4 w = modelMatrix * vec4( position, 1.0 ); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
	fragmentShader: /* glsl */`varying vec3 vP; uniform vec4 a[ ${ N } ], b[ ${ N } ]; uniform float k;
		void main() { float d = 1.0; for ( int i = 0; i < ${ N }; i ++ ) { vec3 s = b[ i ].xyz - a[ i ].xyz, p = vP - a[ i ].xyz; float t = clamp( dot( p, s ) / max( dot( s, s ), 1e-9 ), 0.0, 1.0 ); d = min( d, length( p - s * t ) - mix( a[ i ].w, b[ i ].w, t ) ); }
			d = max( d, 0.0 ); float o = k * ( 0.55 * exp( - d * d / 0.000025 ) + 0.18 * exp( - d * d / 0.00025 ) ); if ( o < 0.004 ) discard; gl_FragColor = vec4( 0.012, 0.010, 0.010, o ); }` } );

const ROD = 12; // rings along a handle
export class HandShade {

	constructor( human ) {

		this.h = human; this.ray = new THREE.Raycaster(); this.f = new THREE.Matrix4(); this.on = [ null, null ]; this.g = new THREE.Group(); this.g.name = 'handshade'; const flat = new THREE.PlaneGeometry( 0.34, 0.34 ).rotateX( - Math.PI / 2 ), rod = new THREE.CylinderGeometry( 1, 1, 0.17, 40, ROD, true );
		this.m = [ 0, 1 ].map( () => { const mt = material(), o = { flat: new THREE.Mesh( flat, mt ), rod: new THREE.Mesh( rod.clone(), mt ), mt }; for ( const m of [ o.flat, o.rod ] ) { m.visible = false; m.frustumCulled = false; m.renderOrder = 2; m.raycast = () => {}; this.g.add( m ); } return o; } ); human.root.add( this.g );

	}
	/** Is there really something under this hand? A palm on a thigh, or a hand held out flat, throws nothing. */
	solid( move, T, i ) {

		const P = this.h.pose, s = i ? 'R' : 'L', at = V(), n = V(), hit = ( o, d, far, want ) => { this.ray.set( o, d ); this.ray.near = 0; this.ray.far = far; const h = this.ray.intersectObject( move.m, true ).find( ( x ) => x.object.visible && ! x.object.isLine ); if ( ! h || Math.abs( h.distance - want ) >= 0.005 ) return false; this.over = Math.max( this.over, want - h.distance ); return true; }; this.over = 0; /* how far the real surface stands above the plane the hand was laid on: parts of a millimetre */
		move.m.updateMatrixWorld( true );
		if ( T.n ) { n.fromArray( T.n ); if ( ! T.f ) for ( const b of [ 2, 3, 4, 5 ].flatMap( ( f ) => [ `finger${ f }-1.${ s }`, `finger${ f }-2.${ s }` ] ) ) { at.copy( P.at( b ) ); at.addScaledVector( n, 0.03 - ( at.dot( n ) - V( ...T.o ).dot( n ) ) ); hit( at, n.clone().negate(), 0.05, 0.03 ); } /* a pad is a little higher in the middle */ return ( T.f ? [ `finger1-3.${ s }`, `wrist.${ s }` ] : [ `finger3-1.${ s }`, `finger2-3.${ s }`, `finger5-3.${ s }`, `finger1-3.${ s }`, `wrist.${ s }` ] ).every( ( b ) => { at.copy( P.at( b ) ); at.addScaledVector( n, 0.03 - ( at.dot( n ) - V( ...T.o ).dot( n ) ) ); return hit( at, n.clone().negate(), 0.05, 0.03 ) || n.y > 0.98 && Math.abs( at.y - 0.03 ) < 0.006; } ); }
		const a = V( ...T.a ), out = V( ...T.p ).sub( P.at( `wrist.${ s }` ) ); out.addScaledVector( a, - out.dot( a ) ).normalize(); const on = ( x, off ) => { this.ray.set( V( ...T.p ).addScaledVector( a, x ).addScaledVector( out, T.r + 0.02 ), out.clone().negate() ); this.ray.near = 0; this.ray.far = 0.05; const h = this.ray.intersectObject( move.m, true ).find( ( y ) => y.object.visible && ! y.object.isLine ); return !! h && Math.abs( h.distance - 0.02 ) < off; }; this.bend( move, T, i, out, [ - 0.08, 0.08 ].every( ( x ) => on( x, 0.0008 ) ) ); return on( 0, 0.004 ) && [ - 0.025, 0.025 ].some( ( x ) => on( x, 0.005 ) ); /* a short or curved handle: bend() ends the shade where the handle ends */

	}
	/** The shade lies on the bar as it really runs: at each ring the middle of the bar is found from four sides. Where the bar ends or changes thickness the shade stops. out: from the wrist to the bar, square to it. */
	bend( move, T, i, out, straight ) {

		const o = this.m[ i ].rod.geometry.attributes.position, a = V( ...T.a ), w = out.clone().cross( a ), at = [], look = ( x, d ) => { this.ray.set( V( ...T.p ).addScaledVector( a, x ).addScaledVector( d, 0.05 ), d.clone().negate() ); this.ray.near = 0; this.ray.far = 0.05; const h = this.ray.intersectObject( move.m, true ).find( ( y ) => y.object.visible && ! y.object.isLine ); return h ? 0.05 - h.distance : null; };
		for ( let k = 0; k <= ROD; k ++ ) { const x = ( 0.5 - k / ROD ) * 0.17; if ( straight ) { at.push( { x, u: 0, v: 0 } ); continue; } const [ p, q, r, t ] = [ out, out.clone().negate(), w, w.clone().negate() ].map( ( d ) => look( x, d ) ), wide = [ [ p, q ], [ r, t ] ].map( ( [ m, n ] ) => m !== null && n !== null ? ( m + n ) / 2 : T.r ); at.push( wide.some( ( m ) => Math.abs( m - T.r ) > 0.002 ) || p === null && q === null ? null : { x, u: p !== null && q !== null ? ( p - q ) / 2 : 0, v: r !== null && t !== null ? ( r - t ) / 2 : 0 } ); }
		const mid = ROD / 2; for ( const s of [ - 1, 1 ] ) for ( let k = mid, last = at[ mid ] ??= { x: 0, u: 0, v: 0 }, off = false; k >= 0 && k <= ROD; k += s ) { if ( ! at[ k ] || off ) { off = true; at[ k ] = last; } else last = at[ k ]; }
		const R = T.r + 0.0003; for ( let q = 0; q < o.count; q ++ ) { const k = Math.floor( q / 41 ), g = q % 41 / 40 * Math.PI * 2, c = at[ k ]; o.setXYZ( q, Math.sin( g ) + c.u / R, c.x, Math.cos( g ) + c.v / R ); } o.needsUpdate = true;

	}
	/** After a pose is on the bones. move: what was solved, or null. */
	follow( move ) {

		const P = this.h.pose, all = move ? touchOf( move ) : [ null, null ]; all.forEach( ( T, i ) => {

			const o = this.m[ i ], kind = T ? T.n ? 'flat' : 'rod' : null, was = this.on[ i ]; if ( ! T ) { o.flat.visible = o.rod.visible = false; this.on[ i ] = null; return; }
			if ( was?.move !== move || was.kind !== kind || ( T.n ? Math.hypot( ...T.o.map( ( x, c ) => x - was.o[ c ] ) ) > 0.02 : ! was.ok && was.n < 4 && ++ was.wait > 12 ) ) this.on[ i ] = { move, kind, o: T.o, n: ( was?.move === move ? was.n : 0 ) + 1, wait: 0, ok: this.solid( move, T, i ), over: this.over }; /* a hand put down somewhere new is looked at again; a bar may still have been on its way */ const ok = this.on[ i ].ok; o.flat.visible = ok && kind === 'flat'; o.rod.visible = ok && kind === 'rod'; if ( ! ok ) return; const s = i ? 'R' : 'L', at = ( n ) => P.at( `${ n }.${ s }` );
			if ( T.n ) { const n = V( ...T.n ), c = at( 'finger3-1' ).clone(); c.addScaledVector( n, V( ...T.o ).sub( c ).dot( n ) + this.on[ i ].over + 0.0006 ); if ( T.f ) { const f = V( ...T.f ); c.addScaledVector( f, V( ...T.at ).sub( c ).dot( f ) - T.r - 0.17 ); } /* the shade ends where the top does */ o.flat.position.copy( c ); o.flat.quaternion.setFromUnitVectors( UP, n ); } else { o.rod.position.fromArray( T.p ); const a = V( ...T.a ), u = V( ...T.p ).sub( at( 'wrist' ) ); u.addScaledVector( a, - u.dot( a ) ).normalize(); o.rod.quaternion.setFromRotationMatrix( this.f.makeBasis( u, a, u.clone().cross( a ) ) ); o.rod.scale.set( T.r + 0.0003, 1, T.r + 0.0003 ); }
			const { a, b } = o.mt.uniforms, M = this.h.root.matrixWorld, S = move.sizes ??= fingerSizes( this.h ); o.mt.uniforms.k.value = T.n ? 1 : 0.72; let k = 0; const put = ( p, q, r0, r1 ) => { const x = p.clone().applyMatrix4( M ), y = q.clone().applyMatrix4( M ); a.value[ k ].set( x.x, x.y, x.z, r0 ); b.value[ k ++ ].set( y.x, y.y, y.z, r1 ); };
			for ( let f = 1; f <= 5; f ++ ) { const j = [ 1, 2, 3 ].map( ( n ) => at( `finger${ f }-${ n }` ) ), r3 = P.r( `finger${ f }-3.${ s }` ), e = r3.clone().sub( P.r( `finger${ f }-2.${ s }` ) ).multiplyScalar( f > 1 ? 0.6 : 0.35 ).applyQuaternion( P.rot( `finger${ f }-3.${ s }` ) ).add( j[ 2 ] ), r = ( n ) => ( S[ `${ f }-${ n }` ]?.t ?? 0.016 ) / 2; put( j[ 0 ], j[ 1 ], r( 2 ) * 1.1, r( 2 ) ); put( j[ 1 ], j[ 2 ], r( 2 ), r( 3 ) ); put( j[ 2 ], e, r( 3 ), r( 3 ) * 0.9 ); }
			const w = at( 'wrist' ), palm = 0.014; put( w, at( 'finger2-1' ), palm, palm * 0.9 ); put( w, at( 'finger4-1' ), palm, palm * 0.9 ); put( w, at( 'finger5-1' ), palm, palm * 0.9 );

		} );

	}

}
