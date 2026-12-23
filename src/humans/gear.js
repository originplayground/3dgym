// What an athlete wears besides clothes: eyewear, hats, headphones, earrings, chains, a watch, and bands and sleeves on wrists and knees.
// Everything is made on the person as they are now: glasses sit on this nose, a hat on this skull, a chain is dropped round this neck and settles.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const V = ( x = 0, y = 0, z = 0 ) => new THREE.Vector3( x, y, z ), clamp = ( x, a, b ) => Math.min( b, Math.max( a, x ) ), ss = ( a, b, x ) => { const t = clamp( ( x - a ) / ( b - a ), 0, 1 ); return t * t * ( 3 - 2 * t ); }, TAU = Math.PI * 2;
export const HATS = [ 'cap', 'backcap', 'beanie' ];
/** Tied-back hair goes low under a hat. */
export const styleUnder = ( look, S ) => HATS.includes( look.headwear ) && S?.tail ? 'lowpony' : look.style;

/** A grid of points as a surface. wrap: joined to itself sideways. */
function sheet( rows, wrap = false ) {

	const h = rows.length, w = rows[ 0 ].length, g = new THREE.BufferGeometry(), p = new Float32Array( w * h * 3 ), ix = []; rows.forEach( ( r, j ) => r.forEach( ( v, i ) => v.toArray( p, ( j * w + i ) * 3 ) ) );
	for ( let j = 0; j < h - 1; j ++ ) for ( let i = 0; i < ( wrap ? w : w - 1 ); i ++ ) { const a = j * w + i, b = j * w + ( i + 1 ) % w, c = a + w, d = b + w; ix.push( a, b, c, b, d, c ); }
	g.setAttribute( 'position', new THREE.BufferAttribute( p, 3 ) ); g.setIndex( ix ); g.computeVertexNormals(); return g;

}
const bare = ( g ) => { for ( const k of Object.keys( g.attributes ) ) if ( k !== 'position' && k !== 'normal' ) g.deleteAttribute( k ); return g.index ? g : g.setIndex( Array.from( { length: g.attributes.position.count }, ( _, i ) => i ) ); };
const join = ( ...g ) => mergeGeometries( g.flat().map( bare ) );
const tube = ( pts, r, closed = false, n = 48, k = 8 ) => new THREE.TubeGeometry( new THREE.CatmullRomCurve3( pts, closed, 'centripetal' ), n, r, k, closed );
const ball = ( at, r, n = 12 ) => new THREE.SphereGeometry( r, n, Math.ceil( n * 0.7 ) ).translate( at.x, at.y, at.z );
const lathe = ( prof, n = 40 ) => new THREE.LatheGeometry( prof.map( ( [ x, y ] ) => new THREE.Vector2( x, y ) ), n );

export class Gear {

	constructor( human ) { this.h = human; this.head = human.bones[ human.pose.ix.head ]; this.parts = []; this.ear = this.lobes(); this.zones(); }

	/** Ear lobes, where the hoops of the kit hang, with the skin vertex each belongs to. */
	lobes() {

		const g = this.h.meshes.hoops?.geometry.attributes.position, p = this.h.meshes.head.geometry.attributes.position; return [ 1, - 1 ].map( ( s ) => { let top = - 9, at = V( s * 0.08, 0, 0 ); if ( g ) for ( let i = 0; i < g.count; i ++ ) if ( g.getX( i ) * s > 0 && g.getY( i ) > top ) { top = g.getY( i ); at.set( g.getX( i ), top, g.getZ( i ) ); } let b = 9, k = 0; for ( let i = 0; i < p.count; i ++ ) { const d = ( p.getX( i ) - at.x ) ** 2 + ( p.getY( i ) - at.y ) ** 2 + ( p.getZ( i ) - at.z ) ** 2; if ( d < b ) { b = d; k = i; } } return { s, k, off: at.clone().sub( V().fromBufferAttribute( p, k ) ) }; } );

	}
	lobe( i ) { const e = this.ear[ i ]; return V().fromBufferAttribute( this.h.meshes.head.geometry.attributes.position, e.k ).add( e.off ); }

	/** Bands on the skin itself: metres inside a knee sleeve, a sweatband, a wrist wrap. The skin's own shader lifts and dyes them, so they bend as it does. */
	zones() {

		const g = this.h.meshes.body.geometry, p = g.attributes.position, a = new Float32Array( p.count * 3 ), P = this.h.pose, k = P.r( 'lowerleg01.L' ), e = P.r( 'lowerarm01.L' ), w = P.r( 'wrist.L' ), d = V().subVectors( e, w ), L = d.length(); d.divideScalar( L );
		for ( let i = 0; i < p.count; i ++ ) { const x = Math.abs( p.getX( i ) ), y = p.getY( i ), z = p.getZ( i ), s = ( x - w.x ) * d.x + ( y - w.y ) * d.y + ( z - w.z ) * d.z, side = Math.hypot( x - w.x - s * d.x, y - w.y - s * d.y, z - w.z - s * d.z ) < 0.07 ? 1 : 0; a[ i * 3 ] = y < k.y + 0.2 ? Math.min( y - k.y + 0.092, k.y + 0.098 - y ) : - 1; a[ i * 3 + 1 ] = side ? Math.min( s - 0.014, 0.088 - s ) : - 1; a[ i * 3 + 2 ] = side ? Math.min( s + 0.004, 0.074 - s ) : - 1; }
		g.setAttribute( '_gear', new THREE.BufferAttribute( a, 3 ) );

	}

	mat( kind, look ) {

		const c = kind === 'metal' ? look.metal : look.gear, m = kind === 'metal' ? new THREE.MeshPhysicalMaterial( { color: c, metalness: 1, roughness: 0.18, envMapIntensity: 1.0 } ) : kind === 'cloth' ? new THREE.MeshPhysicalMaterial( { color: c, roughness: 0.92, sheen: 0.5, sheenRoughness: 0.6, sheenColor: new THREE.Color( c ).multiplyScalar( 1.4 ).addScalar( 0.05 ), side: THREE.DoubleSide } ) : kind === 'lens' ? new THREE.MeshPhysicalMaterial( { color: 0xffffff, roughness: 0.03, transparent: true, opacity: 0.10, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.4 } ) : kind === 'dark' ? new THREE.MeshPhysicalMaterial( { color: 0x14161a, roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.88, side: THREE.DoubleSide, envMapIntensity: 1.3 } ) : kind === 'clear' ? new THREE.MeshPhysicalMaterial( { color: 0xe9ecee, roughness: 0.12, transparent: true, opacity: 0.42, envMapIntensity: 1.2 } ) : kind === 'screen' ? new THREE.MeshPhysicalMaterial( { color: 0x050607, roughness: 0.04, clearcoat: 1 } ) : new THREE.MeshPhysicalMaterial( { color: c, roughness: 0.28, clearcoat: 0.5, clearcoatRoughness: 0.2 } );
		m.userData.kind = kind; return m;

	}
	/** Add a part. to: 'head' (moves with the skull; built in rest coordinates), or skin weights { index, weight } per vertex. */
	put( name, g, kind, look, skin ) {

		g = bare( g ); const m = this.mat( kind, look ); let o; if ( skin ) { g.setAttribute( 'skinIndex', new THREE.BufferAttribute( skin.index, 4 ) ); g.setAttribute( 'skinWeight', new THREE.BufferAttribute( skin.weight, 4 ) ); const b = this.h.meshes.body; o = new THREE.SkinnedMesh( g, m ); o.bind( b.skeleton, b.bindMatrix ); b.parent.add( o ); } else { const j = this.h.pose.r( 'head' ); g.translate( - j.x, - j.y, - j.z ); o = new THREE.Mesh( g, m ); this.head.add( o ); }
		o.name = `gear-${ name }`; o.frustumCulled = false; o.castShadow = kind !== 'lens'; o.receiveShadow = true; this.parts.push( o ); return o;

	}

	/** Dress for a look. sig: anything that says the body has changed. */
	wear( look, sig = '' ) {

		const H = this.h, key = JSON.stringify( [ look.eyewear, look.headwear, look.ears, look.neck, look.wrist, sig, look.neck === 'none' && look.wrist !== 'watch' && look.wrist !== 'cuff' ? 0 : [ look.topCut, look.topFit ] ] ); H.shades( look.eyewear === 'sport' ); if ( H.meshes.hoops ) H.meshes.hoops.visible = look.ears === 'hoops';
		const u = H.meshes.body.material.userData.uniforms; u.uGear.value.set( look.knees === 'sleeves' ? 1 : 0, look.wrist === 'bands' ? 1 : 0, look.wrist === 'wraps' ? 1 : 0 ); u.cGear.value.set( look.gear ); if ( H.meshes.hoops ) H.meshes.hoops.material.color.set( look.metal );
		if ( key !== this.key ) {

			this.key = key; for ( const o of this.parts ) { o.removeFromParent(); o.geometry.dispose(); o.material.dispose(); } this.parts = []; const g = H.meshes.head.geometry.attributes.position; this.P = g; this.eye = this.eyes(); if ( look.headwear !== 'none' ) this.skull(); H.hair?.press?.( null );
			if ( look.eyewear !== 'none' && look.eyewear !== 'sport' ) this.glasses( look ); this[ look.headwear ]?.( look ); if ( look.ears !== 'none' && look.ears !== 'hoops' ) this.earrings( look ); if ( look.neck !== 'none' ) this.chain( look ); if ( look.wrist === 'watch' || look.wrist === 'cuff' ) this.wristwear( look );

		}
		for ( const o of this.parts ) { const k = o.material.userData.kind; if ( k === 'metal' ) o.material.color.set( look.metal ); else if ( k === 'cloth' || k === 'solid' ) { o.material.color.set( look.gear ); if ( k === 'cloth' ) o.material.sheenColor.set( look.gear ).multiplyScalar( 1.4 ).addScalar( 0.05 ); } }

	}

	/** The left eye joint as it is now. */
	eyes() { return this.h.pose.r( 'eye.L' ).clone(); }

	// ---- eyewear
	glasses( look ) {

		const { eye: e, P } = this, kind = look.eyewear, x0 = e.x + 0.0015, W = kind === 'aviator' ? 0.0275 : kind === 'round' ? 0.0225 : 0.0255, y0 = e.y - ( kind === 'aviator' ? 0.0055 : 0.002 );
		const at = ( t ) => { const c = Math.cos( t ), s = Math.sin( t ); if ( kind === 'round' ) return [ c * W, s * W ]; if ( kind === 'aviator' ) return [ Math.sign( c ) * Math.abs( c ) ** 0.86 * W + ( s < 0 ? 0.0025 * s * s : 0 ), s > 0 ? Math.abs( s ) ** 0.7 * 0.0165 : - ( Math.abs( s ) ** 0.92 ) * 0.0245 * ( 1 - 0.18 * Math.max( 0, - c ) ) ]; return [ Math.sign( c ) * Math.abs( c ) ** 0.55 * W * ( 1 + 0.05 * s ), Math.sign( s ) * Math.abs( s ) ** 0.62 * 0.0185 ]; };
		let z = e.z + 0.026, nose = 0; const side = new Float32Array( 30 ).fill( 0 ), z1 = e.z - 0.10; for ( let i = 0; i < P.count; i ++ ) { const x = Math.abs( P.getX( i ) ), y = P.getY( i ), q = P.getZ( i ); if ( Math.abs( y - y0 ) < 0.021 && Math.abs( x - x0 ) < W && x > 0.012 ) z = Math.max( z, q + 0.0025 ); if ( x < 0.005 && Math.abs( y - y0 - 0.004 ) < 0.004 ) nose = Math.max( nose, q ); if ( Math.abs( y - e.y - 0.002 ) < 0.010 ) { const b = Math.floor( ( q - z1 ) / 0.130 * 30 ); if ( b >= 0 && b < 30 && ( b > 7 || x < 0.08 ) ) side[ b ] = Math.max( side[ b ], x ); } } nose += 0.0022; z = Math.max( z, nose - 0.001 );
		const thin = kind === 'aviator' ? 0.00085 : kind === 'round' ? 0.0013 : 0.0021, frames = [], lens = [], n = 56, bend = ( x ) => z - 0.10 * Math.max( 0, x - 0.012 ) - 1.1 * Math.max( 0, x - 0.02 ) ** 2;
		for ( const s of [ 1, - 1 ] ) {

			const ring = Array.from( { length: n }, ( _, i ) => { const [ a, b ] = at( i / n * TAU ); return V( s * ( x0 + a ), y0 + b, bend( x0 + a ) ); } ); frames.push( tube( ring, thin, true, 96, 8 ) ); const c = V( s * x0, y0, bend( x0 ) + 0.0004 ), rows = [ 0.02, 0.35, 0.7, 1 ].map( ( k ) => ring.map( ( p ) => p.clone().lerp( c, 1 - k ) ) ); lens.push( sheet( rows, true ) );
			const hx = x0 + W, hy = y0 + ( kind === 'aviator' ? 0.012 : 0.010 ), back = z1 + 0.012, pts = [ V( s * ( hx - 0.001 ), hy, bend( hx ) - 0.0005 ), V( s * ( hx + 0.0035 ), hy + 0.0004, bend( hx ) - 0.003 ) ]; for ( let i = 1; i <= 6; i ++ ) { const q = bend( hx ) - 0.003 + ( back - bend( hx ) + 0.003 ) * i / 6, b = clamp( Math.floor( ( q - z1 ) / 0.130 * 30 ), 0, 29 ), wide = Math.max( side[ b ], side[ Math.min( 29, b + 1 ) ], side[ Math.max( 0, b - 1 ) ] ); pts.push( V( s * Math.max( wide + 0.0022, hx + 0.0035 + ( 0.074 - hx ) * i / 6 ), hy - 0.002 * i / 6, q ) ); }
			const end = pts.at( - 1 ); pts.push( V( end.x - s * 0.001, end.y - 0.010, end.z - 0.016 ) ); frames.push( tube( pts, thin * 0.95, false, 60, 8 ) );
			if ( kind === 'aviator' || kind === 'round' ) frames.push( ball( V( s * 0.0095, y0 - 0.006, nose - 0.0035 ), 0.0024, 8 ) );

		}
		const a = x0 - W, up = kind === 'aviator' ? 0.009 : 0.005; frames.push( tube( [ V( a, y0 + up, bend( a ) ), V( a * 0.5, y0 + up + 0.0026, Math.max( z, nose ) + 0.001 ), V( - a * 0.5, y0 + up + 0.0026, Math.max( z, nose ) + 0.001 ), V( - a, y0 + up, bend( a ) ) ], thin * 1.05, false, 20, 8 ) ); if ( kind === 'aviator' ) frames.push( tube( [ V( a + 0.006, y0 + 0.0162, bend( a ) ), V( 0, y0 + 0.0175, z + 0.0012 ), V( - a - 0.006, y0 + 0.0162, bend( a ) ) ], thin, false, 20, 8 ) );
		this.put( 'frame', join( frames ), kind === 'aviator' || kind === 'round' ? 'metal' : kind === 'clear' ? 'clear' : 'solid', look ); this.put( 'lens', join( lens ), kind === 'aviator' ? 'dark' : 'lens', look ).renderOrder = 3;

	}

	// ---- hats
	/** The skull as distances from its middle, smoothed; and the line a hat sits on, above the brow and the ears. */
	skull() {

		const { P, eye: e } = this, A = 48, B = 20, R = new Float32Array( A * B ), front = V( 0, e.y + 0.052, e.z + 0.022 ), back = V( 0, e.y - 0.012, e.z - 0.180 ), d = V().subVectors( front, back ), n = V( 0, d.z, - d.y ).normalize(), c = V().addVectors( front, back ).multiplyScalar( 0.5 ), f = V().crossVectors( V( 1, 0, 0 ), n ).normalize(); if ( f.z < 0 ) f.negate();
		const q = V(); for ( let i = 0; i < P.count; i ++ ) { q.fromBufferAttribute( P, i ).sub( c ); const h = q.dot( n ); if ( h < - 0.012 ) continue; const x = q.x, z = q.dot( f ), r = q.length(), a = ( Math.floor( ( Math.atan2( x, z ) / TAU + 1 ) * A ) ) % A, b = Math.min( B - 1, Math.floor( Math.max( 0, Math.asin( h / r ) ) / ( Math.PI / 2 ) * B ) ); if ( h < 0.012 && Math.abs( x ) > 0.0795 ) continue; R[ b * A + a ] = Math.max( R[ b * A + a ], r ); }
		for ( let k = 0; k < 10; k ++ ) for ( let b = 0; b < B; b ++ ) for ( let a = 0; a < A; a ++ ) if ( ! R[ b * A + a ] ) { let t = 0, m = 0; for ( const [ i, j ] of [ [ 1, 0 ], [ - 1, 0 ], [ 0, 1 ], [ 0, - 1 ] ] ) { const v = R[ clamp( b + i, 0, B - 1 ) * A + ( a + j + A ) % A ]; if ( v ) { t += v; m ++; } } if ( m ) R[ b * A + a ] = t / m; }
		for ( let k = 0; k < 5; k ++ ) { const o = R.slice(); for ( let b = 0; b < B; b ++ ) for ( let a = 0; a < A; a ++ ) { const up = b === B - 1 ? b * A + ( a + A / 2 ) % A : ( b + 1 ) * A + a; R[ b * A + a ] = o[ b * A + a ] * 0.4 + ( o[ b * A + ( a + 1 ) % A ] + o[ b * A + ( a + A - 1 ) % A ] ) * 0.18 + ( o[ up ] + o[ Math.max( 0, b - 1 ) * A + a ] ) * 0.12; } }
		const rad = ( az, el ) => { const x = ( az / TAU + 1 ) * A - 0.5, y = clamp( el / ( Math.PI / 2 ) * B - 0.5, 0, B - 1.001 ), i = Math.floor( x ), j = Math.floor( y ), u = x - i, v = y - j, g = ( p, o ) => R[ p * A + ( o % A + A ) % A ]; return ( g( j, i ) * ( 1 - u ) + g( j, i + 1 ) * u ) * ( 1 - v ) + ( g( j + 1, i ) * ( 1 - u ) + g( j + 1, i + 1 ) * u ) * v; };
		const dir = ( az, el ) => V( Math.sin( az ) * Math.cos( el ), 0, 0 ).addScaledVector( f, Math.cos( az ) * Math.cos( el ) ).addScaledVector( n, Math.sin( el ) ); this.S = { c, n, f, rad, dir, at: ( az, el, off ) => dir( az, el ).multiplyScalar( rad( az, el ) + off ).add( c ) }; return this.S;

	}
	/** Hair under a hat (mode 1: gone above the line, pressed below it) or under a band (mode 2). lift: how far the fabric is from the skin. */
	squash( mode, n, at, lift, half = 0 ) { const { S } = this, j = this.h.pose.r( 'head' ), e = V( ( S.rad( Math.PI / 2, 0.2 ) + S.rad( - Math.PI / 2, 0.2 ) ) / 2, S.rad( 0, 1.5 ), ( S.rad( 0, 0.2 ) + S.rad( Math.PI, 0.2 ) ) / 2 ).addScalar( lift ); this.h.hair?.press?.( { mode, n, w: n.dot( V().subVectors( at, j ) ), c: V().subVectors( S.c, j ), e, half } ); }
	/** Fabric over the skull. off( az, el ) in metres; el from lo up to the crown. */
	crown( off, lo = 0, hi = Math.PI / 2, U = 144, H = 26 ) { const { S } = this; return sheet( Array.from( { length: H }, ( _, j ) => Array.from( { length: U }, ( _, i ) => { const el = lo + ( hi - lo ) * j / ( H - 1 ), az = i / U * TAU; return S.at( az, Math.min( el, Math.PI / 2 - 1e-3 ), off( az, el ) ); } ) ), true ); }

	cap( look, back = false ) {

		const { S } = this, turn = back ? Math.PI : 0, seam = ( az ) => { const q = ( ( az / TAU * 6 + 100.5 ) % 1 ) - 0.5; return - 0.0011 * Math.exp( - ( ( q / 0.022 ) ** 2 ) ); }, off = ( az, el ) => 0.0062 + 0.012 * Math.exp( - ( ( ( el - 0.62 ) / 0.42 ) ** 2 ) ) * ( 0.55 + 0.45 * Math.cos( az - turn ) ) + 0.0035 * ss( 0, 0.4, el ) + seam( az ) * ss( 1.55, 1.3, el );
		const shell = this.crown( off, - 0.03 ), rim = this.crown( ( az, el ) => 0.0042 + 0.0020 * Math.sin( clamp( ( el + 0.05 ) / 0.13, 0, 1 ) * Math.PI ), - 0.05, 0.10, 144, 8 ), top = S.at( 0, 1.55, 0.0098 ), button = new THREE.SphereGeometry( 0.0055, 16, 8 ).scale( 1, 0.55, 1 ).translate( top.x, top.y, top.z );
		const N = 40, M = 14, span = 1.04, brim = ( lift ) => Array.from( { length: M }, ( _, j ) => Array.from( { length: N }, ( _, i ) => { const t = i / ( N - 1 ) * 2 - 1, az = turn + t * span, k = j / ( M - 1 ), inner = S.at( az, - 0.012, 0.0045 ), reach = 0.070 * Math.pow( Math.max( 0, 1 - Math.abs( t ) ** 2.6 ), 0.55 ), F = S.f.clone().multiplyScalar( back ? - 1 : 1 ), p = inner.addScaledVector( F, reach * k ); p.x *= 1 - 0.10 * k; return p.addScaledVector( S.n, 0.012 * k * ( 1 - k * 0.6 ) - 0.022 * t * t * ( 0.35 + 0.65 * k ) - 0.004 * k + lift * ss( 1.0, 0.90, Math.max( k, Math.abs( t ) ) ) ); } ) );
		this.put( 'cap', join( shell, rim, button, sheet( brim( 0.0016 ) ), sheet( brim( - 0.0016 ).map( ( r ) => r.reverse() ) ) ), 'cloth', look ); this.squash( 1, S.n, S.c, 0.0015 );

	}
	backcap( look ) { this.cap( look, true ); }
	beanie( look ) {

		const { S } = this, U = 360, rib = ( az ) => 0.0009 * Math.cos( az * 60 ), shell = this.crown( ( az, el ) => 0.0072 + rib( az ) * ss( 1.5, 1.1, el ) + 0.018 * ss( 0.5, 1.5, el ) + 0.004 * Math.exp( - ( ( ( el - 0.55 ) / 0.2 ) ** 2 ) ), 0.0, Math.PI / 2, U, 30 ), fold = this.crown( ( az, el ) => { const t = clamp( ( el + 0.10 ) / 0.50, 0, 1 ); return 0.0045 + 0.0085 * Math.pow( Math.sin( t * Math.PI ), 0.35 ) + rib( az ) * 1.2; }, - 0.10, 0.40, U, 22 );
		this.put( 'beanie', join( shell, fold ), 'cloth', look ); this.squash( 1, S.n, S.c.clone().addScaledVector( S.n, - 0.008 ), 0.0015 );

	}
	headband( look ) {

		const { S } = this, g = this.crown( ( az, el ) => 0.0024 + 0.0030 * Math.pow( Math.sin( clamp( ( el + 0.10 ) / 0.42, 0, 1 ) * Math.PI ), 0.4 ), - 0.10, 0.32, 144, 14 ); this.put( 'headband', g, 'cloth', look ); this.squash( 2, S.n, S.c.clone().addScaledVector( S.n, 0.010 ), 0.0010, 0.018 );

	}
	headphones( look ) {

		const { S } = this, c = [ 0, 1 ].map( ( i ) => this.lobe( i ).add( V( 0, 0.026, 0.002 ) ) ), z = ( c[ 0 ].z + c[ 1 ].z ) / 2, y = ( c[ 0 ].y + c[ 1 ].y ) / 2, X = Math.abs( c[ 0 ].x ) + 0.004, rows = [], N = 60, half = 0.013, top = S.c.y + S.rad( 0, 1.5 ) + 0.011, wide = X + 0.012, band = ( r, w ) => Array.from( { length: N + 1 }, ( _, i ) => { const t = - 1.62 + 3.24 * i / N; return V( Math.sin( t ) * ( wide + r ), y + 0.012 + ( top + r - y - 0.012 ) * Math.max( - 0.05, Math.cos( t ) ), z + w ); } );
		for ( const [ r, w ] of [ [ 0, - half ], [ 0.0045, - half * 0.9 ], [ 0.0055, 0 ], [ 0.0045, half * 0.9 ], [ 0, half ], [ - 0.0025, 0 ], [ 0, - half ] ] ) rows.push( band( r, w ) ); const cups = [], pads = [], rings = []; for ( const s of [ 1, - 1 ] ) { const T = new THREE.Matrix4().makeRotationZ( - s * Math.PI / 2 ).setPosition( s * ( X - 0.010 ), y, z ); cups.push( lathe( [ [ 0, 0.030 ], [ 0.026, 0.030 ], [ 0.0315, 0.0285 ], [ 0.034, 0.024 ], [ 0.034, 0.015 ], [ 0.030, 0.012 ] ] ).scale( 0.94, 1, 1.12 ).applyMatrix4( T ) ); pads.push( lathe( [ [ 0.018, 0.004 ], [ 0.024, 0 ], [ 0.032, 0.002 ], [ 0.036, 0.008 ], [ 0.034, 0.014 ], [ 0.020, 0.014 ] ] ).scale( 0.94, 1, 1.12 ).applyMatrix4( T ) ); rings.push( lathe( [ [ 0.0225, 0.0303 ], [ 0.0235, 0.0312 ], [ 0.0245, 0.0303 ] ] ).scale( 0.94, 1, 1.12 ).applyMatrix4( T ) ); }
		this.put( 'phones', join( sheet( rows ), cups ), 'solid', look ).material.side = THREE.DoubleSide; this.put( 'cushions', join( pads ), 'cloth', look ); this.put( 'rings', join( rings ), 'metal', look ).material.side = THREE.DoubleSide; this.squash( 2, V( 0, 0, 1 ), V( 0, 0, z ), 0.008, 0.014 );

	}

	// ---- ears, neck, wrists
	earrings( look ) {

		const g = []; for ( const i of [ 0, 1 ] ) { const s = i ? - 1 : 1, p = this.lobe( i ); if ( look.ears === 'studs' ) g.push( ball( p.add( V( s * 0.0012, - 0.0012, 0 ) ), 0.0026, 14 ) ); else if ( look.ears === 'huggies' ) g.push( new THREE.TorusGeometry( 0.0062, 0.0011, 10, 32 ).rotateY( Math.PI / 2 ).translate( p.x, p.y - 0.0056, p.z ) ); else { const c = p.add( V( - s * 0.0055, 0.0185, 0.0075 ) ); g.push( ball( c, 0.0072, 18 ), new THREE.CapsuleGeometry( 0.0026, 0.017, 6, 12 ).rotateX( - 0.22 ).translate( c.x + s * 0.0045, c.y - 0.012, c.z + 0.0035 ) ); } }
		this.put( 'ears', join( g ), look.ears === 'buds' ? 'solid' : 'metal', look );

	}
	/** Skin and shirt a chain can lie on: points, normals, weights. */
	bed( lo, hi, wide ) { const out = { p: [], n: [], i: [], w: [] }, M = this.h.meshes; for ( const m of [ M.body, M.head, ...Object.values( M ).filter( ( m ) => /^(crew|tank)$/.test( m.name ) ) ] ) { const g = m.geometry.attributes; for ( let i = 0; i < g.position.count; i ++ ) { const x = g.position.getX( i ), y = g.position.getY( i ); if ( y < lo || y > hi || Math.abs( x ) > wide ) continue; if ( m === M.body && g._field && g._field.getX( i ) < - 0.03 ) continue; out.p.push( x, y, g.position.getZ( i ) ); out.n.push( g.normal.getX( i ), g.normal.getY( i ), g.normal.getZ( i ) ); for ( let k = 0; k < 4; k ++ ) { out.i.push( g.skinIndex.getComponent( i, k ) ); out.w.push( g.skinWeight.getComponent( i, k ) ); } } } return out; }
	chain( look ) {

		const J = ( n ) => this.h.pose.r( n ), nk = J( 'neck01' ), up = J( 'neck03' ), kind = look.neck, len = { chain: 0.50, curb: 0.47, tags: 0.66 }[ kind ] * ( this.h.who === 'male' ? 1 : 0.88 ), r = { chain: 0.0016, curb: 0.0030, tags: 0.0014 }[ kind ], N = 90, B = this.bed( nk.y - 0.26, up.y + 0.03, 0.17 ), nb = B.p.length / 3;
		// dropped round the neck from above, then left to settle
		const c = V( 0, up.y, ( nk.z + up.z ) / 2 + 0.012 ), R = len / TAU, p = Array.from( { length: N }, ( _, i ) => { const t = i / N * TAU; return V( Math.sin( t ) * R * 0.92, up.y - 0.012 - 0.03 * Math.cos( t ), c.z + Math.cos( t ) * R * 1.08 ); } ), q = p.map( ( v ) => v.clone() ), seg = len / N, near = new Int32Array( N ), d = V(), nr = V();
		for ( let k = 0; k < 420; k ++ ) { for ( let i = 0; i < N; i ++ ) { const o = p[ i ], x = o.x + ( o.x - q[ i ].x ) * 0.86, y = o.y + ( o.y - q[ i ].y ) * 0.86 - 0.00022, z = o.z + ( o.z - q[ i ].z ) * 0.86; q[ i ].copy( o ); o.set( x, y, z ); } for ( let g = 0; g < 14; g ++ ) for ( let i = 0; i < N; i ++ ) { const a = p[ i ], b = p[ ( i + 1 ) % N ], l = d.subVectors( b, a ).length(), f = ( l - seg ) / l * 0.5; a.addScaledVector( d, f ); b.addScaledVector( d, - f ); }
			for ( let i = 0; i < N; i ++ ) { const o = p[ i ]; if ( k % 6 === 0 ) { let best = 9, at = 0; for ( let j = 0; j < nb; j ++ ) { const x = B.p[ j * 3 ] - o.x, y = B.p[ j * 3 + 1 ] - o.y, z = B.p[ j * 3 + 2 ] - o.z, m = x * x + y * y + z * z; if ( m < best ) { best = m; at = j; } } near[ i ] = at; } const j = near[ i ] * 3, h = ( o.x - B.p[ j ] ) * B.n[ j ] + ( o.y - B.p[ j + 1 ] ) * B.n[ j + 1 ] + ( o.z - B.p[ j + 2 ] ) * B.n[ j + 2 ], lift = r + 0.0012; if ( h < lift ) { o.x += B.n[ j ] * ( lift - h ); o.y += B.n[ j + 1 ] * ( lift - h ); o.z += B.n[ j + 2 ] * ( lift - h ); q[ i ].lerp( o, 0.35 ); } } }
		for ( let i = 0; i < N / 2; i ++ ) { const a = p[ i ], b = p[ ( N - i ) % N ], x = ( a.x - b.x ) / 2, y = ( a.y + b.y ) / 2, z = ( a.z + b.z ) / 2; a.set( x, y, z ); b.set( - x, y, z ); }
		const curve = new THREE.CatmullRomCurve3( p, true ), L = curve.getLength(), pitch = { chain: 0.0042, curb: 0.0072, tags: 0.0031 }[ kind ], n = Math.round( L / pitch / 2 ) * 2, geo = [], ix = [], wt = [], unit = kind === 'tags' ? new THREE.IcosahedronGeometry( 0.00115, 1 ) : kind === 'curb' ? new THREE.TorusGeometry( 0.0043, 0.00135, 8, 14 ).scale( 1.12, 0.84, 0.86 ) : new THREE.TorusGeometry( 0.00245, 0.00055, 6, 12 ).scale( 1.15, 0.78, 1 ); curve.arcLengthDivisions = 600; curve.updateArcLengths();
		const skinAt = ( v ) => { let best = 9, j = 0; for ( let k = 0; k < nb; k ++ ) { const m = ( B.p[ k * 3 ] - v.x ) ** 2 + ( B.p[ k * 3 + 1 ] - v.y ) ** 2 + ( B.p[ k * 3 + 2 ] - v.z ) ** 2; if ( m < best ) { best = m; j = k; } } nr.fromArray( B.n, j * 3 ); return j; }, take = ( g, j ) => { const count = g.attributes.position.count; for ( let k = 0; k < count; k ++ ) { ix.push( ...B.i.slice( j * 4, j * 4 + 4 ) ); wt.push( ...B.w.slice( j * 4, j * 4 + 4 ) ); } geo.push( bare( g ) ); };
		const M = new THREE.Matrix4(), T = V(), Y = V(), Z = V(); for ( let i = 0; i < n; i ++ ) { const v = curve.getPointAt( i / n ), j = skinAt( v ); curve.getTangentAt( i / n, T ); Z.copy( nr ).addScaledVector( T, - nr.dot( T ) ).normalize(); Y.crossVectors( Z, T ); if ( kind === 'curb' ) { const a = 0.62; Z.multiplyScalar( Math.cos( a ) ).addScaledVector( Y, Math.sin( a ) ); Y.crossVectors( Z, T ); } else if ( i % 2 ) { const t = Y.clone(); Y.copy( Z ).negate(); Z.copy( t ); } M.makeBasis( T, Y, Z ).setPosition( v ); take( unit.clone().applyMatrix4( M ), j ); }
		if ( kind === 'tags' ) for ( const k of [ 0, 1 ] ) { const o = curve.getPointAt( 0 ), j = skinAt( V( o.x, o.y - 0.02, o.z ) ), v = V().fromArray( B.p, j * 3 ), s = new THREE.Shape(), a = 0.0125, b = 0.0225; s.absarc( 0, b - a, a, 0, Math.PI ); s.absarc( 0, - b + a, a, Math.PI, TAU ); const g = new THREE.ExtrudeGeometry( s, { depth: 0.0008, bevelSize: 0.0005, bevelThickness: 0.0004, bevelSegments: 2, curveSegments: 14 } ).rotateZ( k ? 0.16 : - 0.08 ); Z.copy( nr ).setX( 0 ).normalize(); T.set( 1, 0, 0 ); Y.crossVectors( Z, T ); const h = V( o.x + ( k ? 0.004 : - 0.002 ), o.y, o.z ).addScaledVector( Y, - 0.0235 ); h.addScaledVector( Z, 0.0022 + k * 0.0018 - V().subVectors( h, v ).dot( Z ) ); M.makeBasis( T, Y, Z ).setPosition( h ); take( g.applyMatrix4( M ), j ); }
		this.put( 'chain', join( geo ), 'metal', look, { index: new Uint16Array( ix ), weight: new Float32Array( wt ) } );

	}
	wristwear( look ) {

		const P = this.h.pose, w = P.r( 'wrist.L' ).clone(), e = P.r( 'lowerarm01.L' ), d = V().subVectors( e, w ).normalize(), a = P.r( 'finger2-1.L' ), b = P.r( 'finger5-1.L' ), rad = V().subVectors( a, b ), back = V().crossVectors( rad, d ).normalize(); if ( back.y < 0 ) back.negate(); const side = V().crossVectors( d, back ), c = w.clone().addScaledVector( d, look.wrist === 'watch' ? 0.020 : 0.012 );
		const N = 72, R = new Float32Array( N ), M = this.h.meshes, q = V(); for ( const m of [ M.body, ...Object.values( M ).filter( ( m ) => /^(crew|tank)$/.test( m.name ) ) ] ) { const g = m.geometry.attributes.position; for ( let i = 0; i < g.count; i ++ ) { q.fromBufferAttribute( g, i ).sub( c ); const h = q.dot( d ); if ( Math.abs( h ) > 0.013 || q.lengthSq() > 0.005 ) continue; const x = q.dot( side ), y = q.dot( back ), r = Math.hypot( x, y ), t = Math.round( ( Math.atan2( x, y ) / TAU + 1 ) * N ) % N; for ( let k = - 5; k <= 5; k ++ ) R[ ( t + k + N ) % N ] = Math.max( R[ ( t + k + N ) % N ], r * Math.cos( k / N * TAU ) ); } }
		for ( let k = 0; k < 6; k ++ ) { const o = R.slice(); for ( let i = 0; i < N; i ++ ) R[ i ] = o[ i ] * 0.5 + ( o[ ( i + 1 ) % N ] + o[ ( i + N - 1 ) % N ] ) * 0.25; }
		const at = ( i, h, up ) => { const t = i / N * TAU, r = R[ i ] + up; return c.clone().addScaledVector( d, h ).addScaledVector( side, Math.sin( t ) * r ).addScaledVector( back, Math.cos( t ) * r ); }, ring = ( prof ) => sheet( prof.map( ( [ h, up ] ) => Array.from( { length: N }, ( _, i ) => at( i, h, up ) ) ), true ), bone = P.ix[ 'lowerarm02.L' ], put = ( n, g, kind ) => { g = bare( g ); const k = g.attributes.position.count, index = new Uint16Array( k * 4 ), weight = new Float32Array( k * 4 ); for ( let i = 0; i < k; i ++ ) { index[ i * 4 ] = bone; weight[ i * 4 ] = 1; } const o = this.put( n, g, kind, look, { index, weight } ); o.material.side = THREE.DoubleSide; };
		if ( look.wrist === 'cuff' ) return put( 'cuff', ring( Array.from( { length: 13 }, ( _, i ) => { const t = i / 12 * TAU; return [ Math.cos( t ) * 0.0032, 0.0028 + Math.sin( t ) * 0.0014 ]; } ) ), 'metal' );
		put( 'strap', ring( [ [ - 0.010, 0.0006 ], [ - 0.0102, 0.0022 ], [ - 0.009, 0.0030 ], [ 0, 0.0032 ], [ 0.009, 0.0030 ], [ 0.0102, 0.0022 ], [ 0.010, 0.0006 ] ] ), 'solid' ); const T = new THREE.Matrix4().makeBasis( side, back, V().crossVectors( side, back ) ).setPosition( c.clone().addScaledVector( back, R[ 0 ] + 0.0012 ) ), round = ( w, h, r, y0, y1, bev ) => { const s = new THREE.Shape(); s.moveTo( - w + r, - h ); s.lineTo( w - r, - h ); s.absarc( w - r, - h + r, r, - Math.PI / 2, 0 ); s.lineTo( w, h - r ); s.absarc( w - r, h - r, r, 0, Math.PI / 2 ); s.lineTo( - w + r, h ); s.absarc( - w + r, h - r, r, Math.PI / 2, Math.PI ); s.lineTo( - w, - h + r ); s.absarc( - w + r, - h + r, r, Math.PI, 1.5 * Math.PI ); return new THREE.ExtrudeGeometry( s, { depth: y1 - y0 - 2 * bev, bevelSize: bev, bevelThickness: bev, bevelSegments: 4, curveSegments: 10 } ).translate( 0, 0, y0 + bev ).rotateX( - Math.PI / 2 ).applyMatrix4( T ); };
		put( 'case', round( 0.0165, 0.0195, 0.006, 0, 0.0082, 0.0022 ), 'metal' ); put( 'screen', round( 0.0150, 0.0180, 0.005, 0.0074, 0.0091, 0.0006 ), 'screen' );

	}

}
