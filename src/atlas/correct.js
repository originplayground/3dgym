// Muscle, joint creases and cloth for any movement on any body, worked out in the browser when an exercise is chosen.
// Same method as the film pipeline (tools/humans/correctives.py): skin the undressed surface at six moments of the movement, repair it with
// delta mush, swell the working muscles, let the clothes slide and buckle over it, and store the difference to plain skinning as morph targets.
// The arithmetic runs in a worker (shape.worker.js, spoken to by shaper.js) so that the picture never waits for it; here is the arithmetic itself.
import * as THREE from 'three';

const LOOSE = { top: 0.8, base: 0.45, socks: 0.5, crew: 1.35, short: 1.2, tank: 0.55, tights: 0.4 }, KEEP = /^(head|jaw|eye|finger|metacarpal|toe)/, STEPS = 6;
const nap = () => new Promise( ( r ) => setTimeout( r ) );

/** Unique edges and neighbour lists of a triangle list. */
function net( tri, n ) {

	const seen = new Set(), a = [], b = []; for ( let i = 0; i < tri.length; i += 3 ) for ( const [ u, v ] of [ [ tri[ i ], tri[ i + 1 ] ], [ tri[ i + 1 ], tri[ i + 2 ] ], [ tri[ i + 2 ], tri[ i ] ] ] ) { const lo = Math.min( u, v ), hi = Math.max( u, v ), k = lo * n + hi; if ( lo !== hi && ! seen.has( k ) ) { seen.add( k ); a.push( lo ); b.push( hi ); } }
	const deg = new Uint32Array( n + 1 ); for ( const x of a ) deg[ x + 1 ] ++; for ( const x of b ) deg[ x + 1 ] ++; for ( let i = 0; i < n; i ++ ) deg[ i + 1 ] += deg[ i ]; const at = deg.slice(), to = new Uint32Array( a.length * 2 ); a.forEach( ( x, i ) => { to[ at[ x ] ++ ] = b[ i ]; to[ at[ b[ i ] ] ++ ] = x; } );
	return { a: Uint32Array.from( a ), b: Uint32Array.from( b ), off: deg, to };

}
function smoothen( x, g, steps, keep = 0.4, c = 3 ) { let p = x, q = new Float32Array( x.length ); const n = x.length / c, { off, to } = g; for ( let s = 0; s < steps; s ++ ) { for ( let i = 0; i < n; i ++ ) { const e0 = off[ i ], e1 = off[ i + 1 ], d = e1 - e0; if ( ! d ) { for ( let k = 0; k < c; k ++ ) q[ i * c + k ] = p[ i * c + k ]; continue; } for ( let k = 0; k < c; k ++ ) { let t = 0; for ( let e = e0; e < e1; e ++ ) t += p[ to[ e ] * c + k ]; q[ i * c + k ] = p[ i * c + k ] * keep + t / d * ( 1 - keep ); } } const t = p === x ? new Float32Array( x.length ) : p; p = q; q = t; } return p; }
function normals( p, t ) { const n = new Float32Array( p.length ); for ( let i = 0; i < t.length; i += 3 ) { const a = t[ i ] * 3, b = t[ i + 1 ] * 3, c = t[ i + 2 ] * 3, ux = p[ b ] - p[ a ], uy = p[ b + 1 ] - p[ a + 1 ], uz = p[ b + 2 ] - p[ a + 2 ], vx = p[ c ] - p[ a ], vy = p[ c + 1 ] - p[ a + 1 ], vz = p[ c + 2 ] - p[ a + 2 ], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; n[ a ] += x; n[ a + 1 ] += y; n[ a + 2 ] += z; n[ b ] += x; n[ b + 1 ] += y; n[ b + 2 ] += z; n[ c ] += x; n[ c + 1 ] += y; n[ c + 2 ] += z; } for ( let i = 0; i < n.length; i += 3 ) { const l = Math.hypot( n[ i ], n[ i + 1 ], n[ i + 2 ] ) || 1; n[ i ] /= l; n[ i + 1 ] /= l; n[ i + 2 ] /= l; } return n; }

export const isPiece = ( k ) => /^(body|head)$/.test( k ) || !! LOOSE[ k ];

export class Correctives {

	/** editor: the loaded Editor of this human (it knows the undressed surface and which vertex of each garment lies on it). */
	constructor( editor ) {

		this.e = editor; const H = this.h = editor.h, n = this.n = editor.n; this.tri = editor.tri; this.g = net( this.tri, n ); this.names = H.pose.names;
		this.si = new Uint16Array( n * 4 ); this.sw = new Float32Array( n * 4 ); const done = new Uint8Array( n );
		for ( const k of [ 'body', 'head', ...Object.keys( editor.map ).filter( ( k ) => LOOSE[ k ] ) ] ) { const m = H.meshes[ k ], map = editor.map[ k ]; if ( ! m || ! map ) continue; const { skinIndex: a, skinWeight: b } = m.geometry.attributes; for ( let i = 0; i < map.length; i ++ ) { const r = map[ i ]; if ( done[ r ] ) continue; done[ r ] = 1; let s = 0; for ( let c = 0; c < 4; c ++ ) { this.si[ r * 4 + c ] = a.getComponent( i, c ); s += this.sw[ r * 4 + c ] = b.getComponent( i, c ); } for ( let c = 0; c < 4; c ++ ) this.sw[ r * 4 + c ] /= s || 1; } }
		this.arm = new Float32Array( n ); this.leg = new Float32Array( n ); let keep = new Float32Array( n );
		for ( let r = 0; r < n; r ++ ) { let f = 0; for ( let c = 0; c < 4; c ++ ) { const nm = this.names[ this.si[ r * 4 + c ] ], w = this.sw[ r * 4 + c ]; if ( KEEP.test( nm ) ) f += w; if ( /^(upper|lower)arm/.test( nm ) ) this.arm[ r ] += w; if ( /^(upperleg|pelvis)/.test( nm ) ) this.leg[ r ] += w; } keep[ r ] = Math.min( 1, Math.max( 0, 1 - 1.6 * f ) ) * ( done[ r ] ? 1 : 0 ); } keep = smoothen( keep, this.g, 10, 0.5, 1 ); let top = new Float32Array( n ); for ( const r of editor.map.head ) top[ r ] = 1; top = smoothen( top, this.g, 10, 0.5, 1 ); this.keep = keep.map( ( x, i ) => x * Math.min( 1, Math.max( 0, 1 - 2.4 * top[ i ] ) ) ); this.done = done; // the head keeps plain skinning, so the neck fades to it before the seam
		this.nb = new Uint32Array( n ); for ( let i = 0; i < n; i ++ ) this.nb[ i ] = this.g.to[ this.g.off[ i ] ] ?? i;
		// what is drawn: skin directly on the surface; clothes a measured distance above it
		this.pieces = Object.entries( editor.map ).filter( ( [ k ] ) => H.meshes[ k ] && k !== 'head' && isPiece( k ) ).map( ( [ k, map ] ) => {

			const m = H.meshes[ k ], g = m.geometry, cloth = !! LOOSE[ k ], pos = g.attributes.position.array, p = { k, m, g, map, cloth, count: map.length }; if ( ! cloth ) return p;
			const key = new Map(), weld = new Uint32Array( map.length ), rep = []; for ( let i = 0; i < map.length; i ++ ) { const s = `${ Math.round( pos[ i * 3 ] * 2e4 ) },${ Math.round( pos[ i * 3 + 1 ] * 2e4 ) },${ Math.round( pos[ i * 3 + 2 ] * 2e4 ) },${ map[ i ] }`; let j = key.get( s ); if ( j === undefined ) { j = rep.length; key.set( s, j ); rep.push( i ); } weld[ i ] = j; }
			p.weld = weld; p.rep = Uint32Array.from( rep ); p.tri = Uint32Array.from( g.index.array, ( i ) => weld[ i ] ); p.net = net( p.tri, rep.length ); let s = 7; const rnd = () => { s = ( s * 16807 ) % 2147483647; return s / 2147483647; }; let seed = Float32Array.from( { length: rep.length }, () => Math.sqrt( - 2 * Math.log( rnd() ) ) * Math.cos( 6.2832 * rnd() ) ); seed = smoothen( seed, p.net, 9, 0.4, 1 ); let sd = 0; for ( const x of seed ) sd += x * x; sd = Math.sqrt( sd / seed.length ) || 1; p.seed = seed.map( ( x ) => x / sd ); return p;

		} );

	}

	frames( x, nm, P, D, out ) { // tangent frames: D in the local frame at rest, or back out of it

		const { nb, n } = this; for ( let i = 0; i < n; i ++ ) { const a = i * 3, b = nb[ i ] * 3, nx = nm[ a ], ny = nm[ a + 1 ], nz = nm[ a + 2 ]; let tx = x[ b ] - x[ a ], ty = x[ b + 1 ] - x[ a + 1 ], tz = x[ b + 2 ] - x[ a + 2 ]; const d = tx * nx + ty * ny + tz * nz; tx -= nx * d; ty -= ny * d; tz -= nz * d; const l = Math.hypot( tx, ty, tz ) || 1; tx /= l; ty /= l; tz /= l; const bx = ny * tz - nz * ty, by = nz * tx - nx * tz, bz = nx * ty - ny * tx;
			if ( P ) { const ux = P[ a ] - x[ a ], uy = P[ a + 1 ] - x[ a + 1 ], uz = P[ a + 2 ] - x[ a + 2 ]; out[ a ] = ux * tx + uy * ty + uz * tz; out[ a + 1 ] = ux * bx + uy * by + uz * bz; out[ a + 2 ] = ux * nx + uy * ny + uz * nz; } else for ( let c = 0; c < 3; c ++ ) out[ a + c ] = x[ a + c ] + [ tx, ty, tz ][ c ] * D[ a ] + [ bx, by, bz ][ c ] * D[ a + 1 ] + [ nx, ny, nz ][ c ] * D[ a + 2 ]; } return out;

	}

	/** Rest surface for the body as edited now. */
	rest() {

		const e = this.e, sig = JSON.stringify( e.values ); if ( this.sig === sig ) return; this.sig = sig; const n = this.n, P = this.P = e.r0.slice(); if ( Object.keys( e.values ).length ) for ( let i = 0; i < P.length; i ++ ) P[ i ] += e.rows[ i ];
		P.set( this.support( P ) ); const R = smoothen( P, this.g, 26 ); this.D = this.frames( R, normals( R, this.tri ), P, null, new Float32Array( n * 3 ) ); this.N = normals( P, this.tri );
		for ( const p of this.pieces ) if ( p.cloth ) { const q = p.g.attributes.position.array, m = p.rep.length; p.P = new Float32Array( m * 3 ); p.off = new Float32Array( m ); p.thick = new Float32Array( m ); p.fold = new Float32Array( m ).fill( 1 ); for ( let j = 0; j < m; j ++ ) { const i = p.rep[ j ], r = p.map[ i ] * 3; let h = 0; for ( let c = 0; c < 3; c ++ ) { p.P[ j * 3 + c ] = q[ i * 3 + c ]; h += ( q[ i * 3 + c ] - P[ r + c ] ) * this.N[ r + c ]; } p.off[ j ] = h; p.thick[ j ] = Math.min( h, 0.0022 ); } p.N = normals( p.P, p.tri ); const { a, b } = p.net; p.L = Float32Array.from( a, ( u, i ) => Math.hypot( p.P[ u * 3 ] - p.P[ b[ i ] * 3 ], p.P[ u * 3 + 1 ] - p.P[ b[ i ] * 3 + 1 ], p.P[ u * 3 + 2 ] - p.P[ b[ i ] * 3 + 2 ] ) ); }

	}

	/** Training tops have a lined, moulded front: a smooth form, as the garment itself was cut (tools/humans/build.py). Blurred by area, not by vertex. */
	support( P ) {

		const s1 = this.h.pose.r( 'spine01' ), s3 = this.h.pose.r( 'spine03' ), out = P.slice(); if ( this.h.who !== 'female' ) return out;
		const { tri, n } = this, area = new Float32Array( n ); for ( let i = 0; i < tri.length; i += 3 ) { const a = tri[ i ] * 3, b = tri[ i + 1 ] * 3, c = tri[ i + 2 ] * 3, ux = P[ b ] - P[ a ], uy = P[ b + 1 ] - P[ a + 1 ], uz = P[ b + 2 ] - P[ a + 2 ], vx = P[ c ] - P[ a ], vy = P[ c + 1 ] - P[ a + 1 ], vz = P[ c + 2 ] - P[ a + 2 ], w = Math.hypot( uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx ); area[ tri[ i ] ] += w; area[ tri[ i + 1 ] ] += w; area[ tri[ i + 2 ] ] += w; }
		for ( const side of [ 1, - 1 ] ) {

			let k = - 1, z = - 9; for ( let i = 0; i < n; i ++ ) { const x = P[ i * 3 ] * side, y = P[ i * 3 + 1 ]; if ( this.done[ i ] && x > 0.03 && x < 0.15 && y > s3.y && y < s1.y + 0.02 && P[ i * 3 + 2 ] > z ) { z = P[ i * 3 + 2 ]; k = i; } } if ( k < 0 ) continue;
			const far = ( i ) => Math.hypot( P[ i * 3 ] - P[ k * 3 ], P[ i * 3 + 1 ] - P[ k * 3 + 1 ], P[ i * 3 + 2 ] - P[ k * 3 + 2 ] ), near = [], reg = []; for ( let i = 0; i < n; i ++ ) { const d = this.done[ i ] ? far( i ) : 9; if ( d < 0.12 ) near.push( i ); if ( d < 0.0743 ) reg.push( i ); }
			let q = out.slice(); for ( let it = 0; it < 3; it ++ ) { const r = q.slice(); for ( const i of reg ) { let sx = 0, sy = 0, sz = 0, sw = 0; for ( const m of near ) { const d = ( q[ m * 3 ] - q[ i * 3 ] ) ** 2 + ( q[ m * 3 + 1 ] - q[ i * 3 + 1 ] ) ** 2 + ( q[ m * 3 + 2 ] - q[ i * 3 + 2 ] ) ** 2; if ( d > 0.001156 ) continue; const w = area[ m ] * Math.exp( - d / 0.00045 ); sx += q[ m * 3 ] * w; sy += q[ m * 3 + 1 ] * w; sz += q[ m * 3 + 2 ] * w; sw += w; } if ( sw ) { r[ i * 3 ] = sx / sw; r[ i * 3 + 1 ] = sy / sw; r[ i * 3 + 2 ] = sz / sw; } } q = r; }
			for ( const i of reg ) { const w = Math.min( 1, Math.max( 0, 1.35 - far( i ) / 0.055 ) ); for ( let c = 0; c < 3; c ++ ) out[ i * 3 + c ] = P[ i * 3 + c ] + ( q[ i * 3 + c ] - P[ i * 3 + c ] ) * w; }

		} return out;

	}

	/** Which muscle bellies rise. use: the exercise's muscle list. */
	belly( use = {} ) {

		const H = this.h.pose, f = new Float32Array( this.n ), P = this.P, v = ( n ) => H.r( n ), add = ( A, B, t0, w, side, amt, mask, width ) => { if ( ! amt ) return; const ax = B.clone().sub( A ), L = ax.length(); ax.normalize(); const s = new THREE.Vector3( ...side ); for ( let i = 0; i < this.n; i ++ ) { if ( ! mask[ i ] ) continue; const qx = P[ i * 3 ] - A.x, qy = P[ i * 3 + 1 ] - A.y, qz = P[ i * 3 + 2 ] - A.z, d = qx * ax.x + qy * ax.y + qz * ax.z, rx = qx - ax.x * d, ry = qy - ax.y * d, rz = qz - ax.z * d, r = Math.hypot( rx, ry, rz ) || 1, t = d / L; f[ i ] += Math.exp( - ( ( r / width ) ** 4 ) ) * mask[ i ] * Math.exp( - ( ( ( t - t0 ) / w ) ** 2 ) ) * Math.min( 1, Math.max( 0, ( rx * s.x + ry * s.y + rz * s.z ) / r ) ) * amt; } }, u = ( ...k ) => Math.max( 0, ...k.map( ( x ) => use[ x ] ?? 0 ) );
		for ( const s of 'LR' ) { const o = s === 'L' ? 1 : - 1, a = v( `upperarm01.${ s }` ), b = v( `lowerarm01.${ s }` ), h = v( `upperleg01.${ s }` ), k = v( `lowerleg01.${ s }` ), ft = v( `foot.${ s }` ); add( a, b, 0.18, 0.2, [ o, 0.6, 0 ], u( 'delts', 'sideDelts', 'frontDelts' ), this.arm, 0.11 ); add( a, b, 0.52, 0.22, [ 0, 0, - 1 ], u( 'triceps' ) * 0.85, this.arm, 0.11 ); add( a, b, 0.55, 0.2, [ 0, 0, 1 ], u( 'biceps' ), this.arm, 0.11 ); add( a, b, 0.15, 0.16, [ o * 0.3, 0, - 1 ], u( 'rearDelts' ) * 0.6, this.arm, 0.11 ); add( h, k, 0.55, 0.26, [ o * 0.25, 0, 1 ], u( 'quads' ) * 1.1, this.leg, 0.16 ); add( h, k, 0.55, 0.26, [ 0, 0, - 1 ], u( 'hams' ) * 0.8, this.leg, 0.16 ); this.calf ??= Float32Array.from( { length: this.n }, ( _, r ) => { let w = 0; for ( let c = 0; c < 4; c ++ ) if ( /^lowerleg/.test( this.names[ this.si[ r * 4 + c ] ] ) ) w += this.sw[ r * 4 + c ]; return w; } ); add( k, ft, 0.3, 0.2, [ 0, 0, - 1 ], u( 'calves' ), this.calf, 0.11 ); } return f;

	}

	/** Bone matrices (3 x 4) of the pose as it stands. */
	static bones( pose ) { const m = new Float32Array( pose.names.length * 12 ), R = new THREE.Matrix4(), t = new THREE.Vector3(); pose.names.forEach( ( _, i ) => { const q = pose.q[ i ], r = pose.rest[ i ], e = R.makeRotationFromQuaternion( q ).elements; t.copy( r ).applyQuaternion( q ); const p = pose.p[ i ]; m.set( [ e[ 0 ], e[ 4 ], e[ 8 ], p.x - t.x, e[ 1 ], e[ 5 ], e[ 9 ], p.y - t.y, e[ 2 ], e[ 6 ], e[ 10 ], p.z - t.z ], i * 12 ); } ); return m; }
	/** Six moments of a movement, and what else the arithmetic needs to know about it. */
	static task( move, muscles = {} ) { const cyc = !! move.cycle || !! move.X?.cycle, at = Array.from( { length: STEPS }, ( _, s ) => cyc ? s / STEPS : s / ( STEPS - 1 ) ); return { cyc, muscles, startsTop: !! move.startsTop, frames: at.map( ( p ) => { move.solve( { p } ); return Correctives.bones( move.h.pose ); } ) }; }

	/** Solve six moments of this movement and install them as morphs c0..c5. */
	async run( move, { muscles = {}, stop = () => false } = {} ) { const t = Correctives.task( move, muscles ), out = await this.work( t, stop ); if ( ! out || stop() ) return false; this.install( out ); return true; }

	/** task: what task() returned. Gives [ position, normal ] offsets per piece and moment. */
	async work( { frames, muscles, cyc, startsTop }, stop = () => false ) {

		this.rest(); const { n, tri, g, keep, D, P, N, si, sw } = this, f = this.belly( muscles ), out = this.pieces.map( () => [] );
		for ( let s = 0; s < STEPS; s ++ ) {

			await nap(); if ( stop() ) return null; const u = cyc ? s / STEPS : s / ( STEPS - 1 ), M = frames[ s ];
			const B = new Float32Array( n * 12 ), X = new Float32Array( n * 3 ); for ( let i = 0; i < n; i ++ ) { const o = i * 12; for ( let c = 0; c < 4; c ++ ) { const w = sw[ i * 4 + c ]; if ( ! w ) continue; const m = si[ i * 4 + c ] * 12; for ( let k = 0; k < 12; k ++ ) B[ o + k ] += M[ m + k ] * w; } const a = i * 3, x = P[ a ], y = P[ a + 1 ], z = P[ a + 2 ]; for ( let r = 0; r < 3; r ++ ) X[ a + r ] = B[ o + r * 4 ] * x + B[ o + r * 4 + 1 ] * y + B[ o + r * 4 + 2 ] * z + B[ o + r * 4 + 3 ]; }
			const S = smoothen( X, g, 26 ), Y = this.frames( S, normals( S, tri ), null, D, new Float32Array( n * 3 ) ); for ( let i = 0; i < n; i ++ ) for ( let c = 0; c < 3; c ++ ) Y[ i * 3 + c ] = X[ i * 3 + c ] + ( Y[ i * 3 + c ] - X[ i * 3 + c ] ) * keep[ i ];
			let Z = normals( Y, tri ); const load = 0.0045 * ( cyc ? 0.7 : 0.4 + 0.6 * ( startsTop ? 1 - u : u ) ); for ( let i = 0; i < n; i ++ ) if ( f[ i ] ) for ( let c = 0; c < 3; c ++ ) Y[ i * 3 + c ] += Z[ i * 3 + c ] * f[ i ] * load; Z = normals( Y, tri );
			this.pieces.forEach( ( p, k ) => out[ k ].push( p.cloth ? this.cloth( p, B, Y, Z ) : this.skin( p, B, Y, Z ) ) );

		}
		return out;

	}

	/** From the posed surface back to rest space, as an offset from rest. */
	back( B, r, x, y, z, nx, ny, nz, P0, N0, i, dp, dn ) {

		const o = r * 12, a = B[ o ], b = B[ o + 1 ], c = B[ o + 2 ], d = B[ o + 4 ], e = B[ o + 5 ], f = B[ o + 6 ], g = B[ o + 8 ], h = B[ o + 9 ], k = B[ o + 10 ], A = e * k - f * h, Q = f * g - d * k, C = d * h - e * g, det = a * A + b * Q + c * C, s = Math.abs( det ) > 1e-6 ? 1 / det : 0; x -= B[ o + 3 ]; y -= B[ o + 7 ]; z -= B[ o + 11 ];
		const I = [ A * s, ( c * h - b * k ) * s, ( b * f - c * e ) * s, Q * s, ( a * k - c * g ) * s, ( c * d - a * f ) * s, C * s, ( b * g - a * h ) * s, ( a * e - b * d ) * s ]; let u = I[ 0 ] * x + I[ 1 ] * y + I[ 2 ] * z - P0[ i * 3 ], v = I[ 3 ] * x + I[ 4 ] * y + I[ 5 ] * z - P0[ i * 3 + 1 ], w = I[ 6 ] * x + I[ 7 ] * y + I[ 8 ] * z - P0[ i * 3 + 2 ]; const l = Math.hypot( u, v, w ); if ( ! s || l > 0.09 ) { const t = s ? 0.09 / l : 0; u *= t; v *= t; w *= t; } dp[ i * 3 ] = u; dp[ i * 3 + 1 ] = v; dp[ i * 3 + 2 ] = w;
		let q = I[ 0 ] * nx + I[ 1 ] * ny + I[ 2 ] * nz, t = I[ 3 ] * nx + I[ 4 ] * ny + I[ 5 ] * nz, j = I[ 6 ] * nx + I[ 7 ] * ny + I[ 8 ] * nz; const L = Math.hypot( q, t, j ) || 1; dn[ i * 3 ] = q / L - N0[ i * 3 ]; dn[ i * 3 + 1 ] = t / L - N0[ i * 3 + 1 ]; dn[ i * 3 + 2 ] = j / L - N0[ i * 3 + 2 ];

	}

	skin( p, B, Y, Z ) { const dp = new Float32Array( p.count * 3 ), dn = new Float32Array( p.count * 3 ), a = new Float32Array( 3 ), b = new Float32Array( 3 ); for ( let i = 0; i < p.count; i ++ ) { const r = p.map[ i ], o = r * 3; this.back( B, r, Y[ o ], Y[ o + 1 ], Y[ o + 2 ], Z[ o ], Z[ o + 1 ], Z[ o + 2 ], this.P.subarray( o, o + 3 ), this.N.subarray( o, o + 3 ), 0, a, b ); for ( let c = 0; c < 3; c ++ ) { dp[ i * 3 + c ] = a[ c ]; dn[ i * 3 + c ] = b[ c ]; } } return [ dp, dn ]; }

	cloth( p, B, Y, Z ) {

		const loose = LOOSE[ p.k ], m = p.rep.length, y = new Float32Array( m * 3 ), u = new Float32Array( m * 3 ), { a, b, off } = p.net; let x = new Float32Array( m * 3 );
		for ( let j = 0; j < m; j ++ ) { const r = p.map[ p.rep[ j ] ] * 3, h = p.off[ j ] + Math.abs( p.seed[ j ] ) * 0.001 * loose; for ( let c = 0; c < 3; c ++ ) { y[ j * 3 + c ] = Y[ r + c ]; u[ j * 3 + c ] = Z[ r + c ]; x[ j * 3 + c ] = Y[ r + c ] + Z[ r + c ] * h; } }
		const q = new Float32Array( m * 3 ); for ( let it = 0; it < 46; it ++ ) {

			q.fill( 0 ); for ( let e = 0; e < a.length; e ++ ) { const i = a[ e ] * 3, j = b[ e ] * 3, dx = x[ j ] - x[ i ], dy = x[ j + 1 ] - x[ i + 1 ], dz = x[ j + 2 ] - x[ i + 2 ], l = Math.max( 1e-9, Math.sqrt( dx * dx + dy * dy + dz * dz ) ); let s = ( l - p.L[ e ] ) / l; s = ( s > 0 ? s * 0.3 : s * 0.6 * loose ) * 0.5; q[ i ] += dx * s; q[ i + 1 ] += dy * s; q[ i + 2 ] += dz * s; q[ j ] -= dx * s; q[ j + 1 ] -= dy * s; q[ j + 2 ] -= dz * s; }
			for ( let j = 0; j < m; j ++ ) { const k = 2.2 / Math.max( 1, off[ j + 1 ] - off[ j ] ); x[ j * 3 ] += q[ j * 3 ] * k; x[ j * 3 + 1 ] += q[ j * 3 + 1 ] * k; x[ j * 3 + 2 ] += q[ j * 3 + 2 ] * k; }
			if ( it % 3 === 2 ) x = smoothen( x, p.net, 1, 0.6 );
			for ( let j = 0; j < m; j ++ ) { const o = j * 3, dx = x[ o ] - y[ o ], dy = x[ o + 1 ] - y[ o + 1 ], dz = x[ o + 2 ] - y[ o + 2 ], h = dx * u[ o ] + dy * u[ o + 1 ] + dz * u[ o + 2 ], hc = Math.min( Math.max( h, p.thick[ j ] ), p.off[ j ] + 0.013 * loose ) - h * 0.9; x[ o ] = y[ o ] + dx * 0.9 + u[ o ] * hc; x[ o + 1 ] = y[ o + 1 ] + dy * 0.9 + u[ o + 1 ] * hc; x[ o + 2 ] = y[ o + 2 ] + dz * 0.9 + u[ o + 2 ] * hc; }

		}
		const nn = normals( x, p.tri ), a3 = new Float32Array( m * 3 ), b3 = new Float32Array( m * 3 ); for ( let j = 0; j < m; j ++ ) { const o = j * 3; this.back( B, p.map[ p.rep[ j ] ], x[ o ], x[ o + 1 ], x[ o + 2 ], nn[ o ], nn[ o + 1 ], nn[ o + 2 ], p.P, p.N, j, a3, b3 ); }
		const dp = new Float32Array( p.count * 3 ), dn = new Float32Array( p.count * 3 ); for ( let i = 0; i < p.count; i ++ ) for ( let c = 0; c < 3; c ++ ) { dp[ i * 3 + c ] = a3[ p.weld[ i ] * 3 + c ]; dn[ i * 3 + c ] = b3[ p.weld[ i ] * 3 + c ]; } return [ dp, dn ];

	}

	install( out ) { Correctives.install( this.e, this.pieces, out ); }
	/** Room for the six moments on every piece from the start, so that no shader has to be built again when they arrive. */
	static blank( pieces ) { return pieces.map( ( p ) => Array.from( { length: STEPS }, () => [ new Float32Array( p.count * 3 ), new Float32Array( p.count * 3 ) ] ) ); }
	/** pieces: [ { k, m: mesh, g: geometry, count } ] */
	static install( E, pieces, out ) {

		const H = E.h; E.ex = null; for ( let k = 0; k < STEPS; k ++ ) H.morphs[ `c${ k }` ] = ( H.morphs[ `c${ k }` ] ?? [] ).filter( ( [ m ] ) => ! pieces.some( ( p, i ) => out[ i ] && p.m === m ) );
		pieces.forEach( ( p, i ) => { if ( ! out[ i ] ) return; const { m, g } = p, own = E[ `own-${ p.k }` ] ??= { p: g.morphAttributes.position ?? [], n: g.morphAttributes.normal ?? [], d: { ...m.morphTargetDictionary }, i: m.morphTargetInfluences?.length ?? 0 }, dict = { ...own.d }, P = own.p.slice(), N = own.n.slice(), old = m.morphTargetInfluences ?? []; out[ i ].forEach( ( [ dp, dn ], k ) => { dict[ `c${ k }` ] = P.length; H.morphs[ `c${ k }` ].push( [ m, P.length ] ); P.push( new THREE.BufferAttribute( dp, 3 ) ); N.push( new THREE.BufferAttribute( dn, 3 ) ); } ); g.dispose(); g.morphAttributes.position = P; g.morphAttributes.normal = N; g.morphTargetsRelative = true; m.morphTargetDictionary = dict; m.morphTargetInfluences = P.map( ( _, j ) => j < own.i ? old[ j ] ?? 0 : 0 ); } );

	}

	/** Blend for a moment of the movement: straight between neighbours, wrapped round for cyclic work. */
	static blend( human, p, cyc ) { const c = cyc ? ( ( p % 1 ) + 1 ) % 1 * STEPS : Math.min( 1, Math.max( 0, p ) ) * ( STEPS - 1 ); for ( let k = 0; k < STEPS; k ++ ) { let d = Math.abs( c - k ); if ( cyc ) d = Math.min( d, STEPS - d ); human.setMorph( `c${ k }`, Math.max( 0, 1 - d ) * ( human.ease ?? 1 ) ); } }

}
