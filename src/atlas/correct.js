// Muscle, joint creases and cloth for any movement on any body, worked out in the browser when an exercise is chosen.
// Same method as the film pipeline (tools/humans/correctives.py): skin the undressed surface at eight moments ( sixteen in quick exercises ) of the movement, repair it with
// delta mush, swell the working muscles, let the clothes slide and buckle over it, and store the difference to plain skinning as morph targets.
// The arithmetic runs in a worker (shape.worker.js, spoken to by shaper.js) so that the picture never waits for it; here is the arithmetic itself.
import * as THREE from 'three';
import { moulded, carrier, even, BLUR } from '../humans/tailor.js';
import { Flesh, touchOf } from './flesh.js';

const LOOSE = { top: 0.8, base: 0.45, socks: 0.5, crew: 1.35, short: 1.2, tank: 0.55, tights: 0.4 }, KEEP = /^(head|jaw|eye|finger|metacarpal|toe)/, STEPS = 16, FINE = 4; // fingers are thin: they are smoothed over a few millimetres, not over a few centimetres
const nap = () => new Promise( ( r ) => setTimeout( r ) );

/** Unique edges and neighbour lists of a triangle list. */
function net( tri, n ) {

	const seen = new Set(), a = [], b = []; for ( let i = 0; i < tri.length; i += 3 ) for ( const [ u, v ] of [ [ tri[ i ], tri[ i + 1 ] ], [ tri[ i + 1 ], tri[ i + 2 ] ], [ tri[ i + 2 ], tri[ i ] ] ] ) { const lo = Math.min( u, v ), hi = Math.max( u, v ), k = lo * n + hi; if ( lo !== hi && ! seen.has( k ) ) { seen.add( k ); a.push( lo ); b.push( hi ); } }
	const deg = new Uint32Array( n + 1 ); for ( const x of a ) deg[ x + 1 ] ++; for ( const x of b ) deg[ x + 1 ] ++; for ( let i = 0; i < n; i ++ ) deg[ i + 1 ] += deg[ i ]; const at = deg.slice(), to = new Uint32Array( a.length * 2 ); a.forEach( ( x, i ) => { to[ at[ x ] ++ ] = b[ i ]; to[ at[ b[ i ] ] ++ ] = x; } );
	return { a: Uint32Array.from( a ), b: Uint32Array.from( b ), off: deg, to };

}
function smoothen( x, g, steps, keep = 0.4, c = 3 ) { let p = x, q = new Float32Array( x.length ); const n = x.length / c, { off, to } = g; for ( let s = 0; s < steps; s ++ ) { for ( let i = 0; i < n; i ++ ) { const e0 = off[ i ], e1 = off[ i + 1 ], d = e1 - e0; if ( ! d ) { for ( let k = 0; k < c; k ++ ) q[ i * c + k ] = p[ i * c + k ]; continue; } for ( let k = 0; k < c; k ++ ) { let t = 0; for ( let e = e0; e < e1; e ++ ) t += p[ to[ e ] * c + k ]; q[ i * c + k ] = p[ i * c + k ] * keep + t / d * ( 1 - keep ); } } const t = p === x ? new Float32Array( x.length ) : p; p = q; q = t; } return p; }
function normals( p, t ) { const n = new Float32Array( p.length ); for ( let i = 0; i < t.length; i += 3 ) { const a = t[ i ] * 3, b = t[ i + 1 ] * 3, c = t[ i + 2 ] * 3, ux = p[ b ] - p[ a ], uy = p[ b + 1 ] - p[ a + 1 ], uz = p[ b + 2 ] - p[ a + 2 ], vx = p[ c ] - p[ a ], vy = p[ c + 1 ] - p[ a + 1 ], vz = p[ c + 2 ] - p[ a + 2 ], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; n[ a ] += x; n[ a + 1 ] += y; n[ a + 2 ] += z; n[ b ] += x; n[ b + 1 ] += y; n[ b + 2 ] += z; n[ c ] += x; n[ c + 1 ] += y; n[ c + 2 ] += z; } for ( let i = 0; i < n.length; i += 3 ) { const l = Math.hypot( n[ i ], n[ i + 1 ], n[ i + 2 ] ) || 1; n[ i ] /= l; n[ i + 1 ] /= l; n[ i + 2 ] /= l; } return n; }

export const isPiece = ( k ) => /^(body|head|flesh)$/.test( k ) || !! LOOSE[ k ];

export class Correctives {

	/** editor: the loaded Editor of this human (it knows the undressed surface and which vertex of each garment lies on it). */
	constructor( editor ) {

		this.e = editor; const H = this.h = editor.h, n = this.n = editor.n; this.tri = editor.tri; this.g = net( this.tri, n ); this.names = H.pose.names;
		this.si = new Uint16Array( n * 4 ); this.sw = new Float32Array( n * 4 ); const done = new Uint8Array( n );
		for ( const k of [ 'body', 'head', ...Object.keys( editor.map ).filter( ( k ) => LOOSE[ k ] ) ] ) { const m = H.meshes[ k ], map = editor.map[ k ]; if ( ! m || ! map ) continue; const { skinIndex: a, skinWeight: b } = m.geometry.attributes; for ( let i = 0; i < map.length; i ++ ) { const r = map[ i ]; if ( done[ r ] ) continue; done[ r ] = 1; let s = 0; for ( let c = 0; c < 4; c ++ ) { this.si[ r * 4 + c ] = a.getComponent( i, c ); s += this.sw[ r * 4 + c ] = b.getComponent( i, c ); } for ( let c = 0; c < 4; c ++ ) this.sw[ r * 4 + c ] /= s || 1; } }
		this.arm = new Float32Array( n ); this.leg = new Float32Array( n ); let keep = new Float32Array( n );
		for ( let r = 0; r < n; r ++ ) { let f = 0; for ( let c = 0; c < 4; c ++ ) { const nm = this.names[ this.si[ r * 4 + c ] ], w = this.sw[ r * 4 + c ]; if ( KEEP.test( nm ) ) f += w; if ( /^(upper|lower)arm/.test( nm ) ) this.arm[ r ] += w; if ( /^(upperleg|pelvis)/.test( nm ) ) this.leg[ r ] += w; } keep[ r ] = Math.min( 1, Math.max( 0, 1 - 1.6 * f ) ) * ( done[ r ] ? 1 : 0 ); } keep = smoothen( keep, this.g, 10, 0.5, 1 ); let top = new Float32Array( n ); for ( const r of editor.map.head ) top[ r ] = 1; top = smoothen( top, this.g, 10, 0.5, 1 ); this.keep = keep.map( ( x, i ) => x * Math.min( 1, Math.max( 0, 1 - 2.4 * top[ i ] ) ) ); this.done = done; // the head keeps plain skinning, so the neck fades to it before the seam
		this.nb = new Uint32Array( n ); for ( let i = 0; i < n; i ++ ) this.nb[ i ] = this.g.to[ this.g.off[ i ] ] ?? i; this.flesh = new Flesh( this, smoothen );
		// what is drawn: skin directly on the surface; clothes a measured distance above it
		this.pieces = Object.entries( editor.map ).filter( ( [ k ] ) => H.meshes[ k ] && k !== 'head' && isPiece( k ) ).map( ( [ k, map ] ) => {

			const m = H.meshes[ k ], g = m.geometry, cloth = !! LOOSE[ k ], pos = g.attributes.position.array, p = { k, m, g, map, cloth, count: map.length }; if ( ! cloth ) return p;
			const key = new Map(), weld = new Uint32Array( map.length ), rep = []; for ( let i = 0; i < map.length; i ++ ) { const s = `${ Math.round( pos[ i * 3 ] * 2e4 ) },${ Math.round( pos[ i * 3 + 1 ] * 2e4 ) },${ Math.round( pos[ i * 3 + 2 ] * 2e4 ) },${ map[ i ] }`; let j = key.get( s ); if ( j === undefined ) { j = rep.length; key.set( s, j ); rep.push( i ); } weld[ i ] = j; }
			p.weld = weld; p.rep = Uint32Array.from( rep ); p.tri = Uint32Array.from( g.index.array, ( i ) => weld[ i ] ); p.net = net( p.tri, rep.length ); let s = 7; const rnd = () => { s = ( s * 16807 ) % 2147483647; return s / 2147483647; }; let seed = Float32Array.from( { length: rep.length }, () => Math.sqrt( - 2 * Math.log( rnd() ) ) * Math.cos( 6.2832 * rnd() ) ); seed = g.userData?.soft ? seed.map( ( _, j ) => { const o = rep[ j ] * 3, x = pos[ o ] * 90, y = pos[ o + 1 ] * 90, z = pos[ o + 2 ] * 90; return Math.sin( x + 1.7 * Math.sin( y * 0.7 ) ) * Math.sin( y * 1.1 + z * 0.6 + 2 ); } ) /* a close garment ripples by place: by point, it would crumple where the net is finest */ : smoothen( seed, p.net, 9, 0.4, 1 ); let sd = 0; for ( const x of seed ) sd += x * x; sd = Math.sqrt( sd / seed.length ) || 1; p.seed = seed.map( ( x ) => x / sd ); return p;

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
		{ const F = smoothen( P, this.g, FINE ); this.Df = this.frames( F, normals( F, this.tri ), P, null, new Float32Array( n * 3 ) ); } this.flesh.rest();
		this.softs = [ ...new Set( this.pieces.map( ( p ) => p.g.userData?.soft ).filter( Boolean ) ) ]; const C = this.hung( P ); // each garment hangs from the body in its own way
		for ( const p of this.pieces ) if ( p.cloth ) { const own = C.get( p.g.userData?.soft ), B = own ? own.Q : P, F = own ? own.M : this.N, q = p.g.attributes.position.array, m = p.rep.length; p.P = new Float32Array( m * 3 ); p.off = new Float32Array( m ); p.thick = new Float32Array( m ); p.fold = new Float32Array( m ).fill( 1 ); for ( let j = 0; j < m; j ++ ) { const i = p.rep[ j ], r = p.map[ i ] * 3; let h = 0; for ( let c = 0; c < 3; c ++ ) { p.P[ j * 3 + c ] = q[ i * 3 + c ]; h += ( q[ i * 3 + c ] - B[ r + c ] ) * F[ r + c ]; } p.off[ j ] = h; p.thick[ j ] = Math.min( h, 0.0022 ); } p.N = normals( p.P, p.tri ); const { a, b } = p.net; p.L = Float32Array.from( a, ( u, i ) => Math.hypot( p.P[ u * 3 ] - p.P[ b[ i ] * 3 ], p.P[ u * 3 + 1 ] - p.P[ b[ i ] * 3 + 1 ], p.P[ u * 3 + 2 ] - p.P[ b[ i ] * 3 + 2 ] ) ); }

	}

	hung( P ) { return new Map( this.softs.map( ( s ) => [ s, carrier( P, this.tri, s, ( x ) => smoothen( x, this.g, BLUR ), normals ) ] ) ); }
	support( P ) { const s = moulded( { who: this.h.who, P, tri: this.tri, n: this.n, on: this.done, s1: this.h.pose.r( 'spine01' ), s3: this.h.pose.r( 'spine03' ), navel: true } ); this.flat = s.flat; return s; }

	/** Which muscle bellies rise. use: the exercise's muscle list. */
	belly( use = {} ) {

		const H = this.h.pose, f = new Float32Array( this.n ), P = this.P, v = ( n ) => H.r( n ), add = ( A, B, t0, w, side, amt, mask, width ) => { if ( ! amt ) return; const ax = B.clone().sub( A ), L = ax.length(); ax.normalize(); const s = new THREE.Vector3( ...side ); for ( let i = 0; i < this.n; i ++ ) { if ( ! mask[ i ] ) continue; const qx = P[ i * 3 ] - A.x, qy = P[ i * 3 + 1 ] - A.y, qz = P[ i * 3 + 2 ] - A.z, d = qx * ax.x + qy * ax.y + qz * ax.z, rx = qx - ax.x * d, ry = qy - ax.y * d, rz = qz - ax.z * d, r = Math.hypot( rx, ry, rz ) || 1, t = d / L; f[ i ] += Math.exp( - ( ( r / width ) ** 4 ) ) * mask[ i ] * Math.exp( - ( ( ( t - t0 ) / w ) ** 2 ) ) * Math.min( 1, Math.max( 0, ( rx * s.x + ry * s.y + rz * s.z ) / r ) ) * amt; } }, u = ( ...k ) => Math.max( 0, ...k.map( ( x ) => use[ x ] ?? 0 ) );
		for ( const s of 'LR' ) { const o = s === 'L' ? 1 : - 1, a = v( `upperarm01.${ s }` ), b = v( `lowerarm01.${ s }` ), h = v( `upperleg01.${ s }` ), k = v( `lowerleg01.${ s }` ), ft = v( `foot.${ s }` ); add( a, b, 0.18, 0.2, [ o, 0.6, 0 ], u( 'delts', 'sideDelts', 'frontDelts' ), this.arm, 0.11 ); add( a, b, 0.52, 0.22, [ 0, 0, - 1 ], u( 'triceps' ) * 0.85, this.arm, 0.11 ); add( a, b, 0.55, 0.2, [ 0, 0, 1 ], u( 'biceps' ), this.arm, 0.11 ); add( a, b, 0.15, 0.16, [ o * 0.3, 0, - 1 ], u( 'rearDelts' ) * 0.6, this.arm, 0.11 ); add( h, k, 0.55, 0.26, [ o * 0.25, 0, 1 ], u( 'quads' ) * 1.1, this.leg, 0.16 ); add( h, k, 0.55, 0.26, [ 0, 0, - 1 ], u( 'hams' ) * 0.8, this.leg, 0.16 ); this.calf ??= Float32Array.from( { length: this.n }, ( _, r ) => { let w = 0; for ( let c = 0; c < 4; c ++ ) if ( /^lowerleg/.test( this.names[ this.si[ r * 4 + c ] ] ) ) w += this.sw[ r * 4 + c ]; return w; } ); add( k, ft, 0.3, 0.2, [ 0, 0, - 1 ], u( 'calves' ), this.calf, 0.11 ); } return f;

	}

	/** Bone matrices (3 x 4) of the pose as it stands. */
	static bones( pose ) { const m = new Float32Array( pose.names.length * 12 ), R = new THREE.Matrix4(), t = new THREE.Vector3(); pose.names.forEach( ( _, i ) => { const q = pose.q[ i ], r = pose.rest[ i ], e = R.makeRotationFromQuaternion( q ).elements; t.copy( r ).applyQuaternion( q ); const p = pose.p[ i ]; m.set( [ e[ 0 ], e[ 4 ], e[ 8 ], p.x - t.x, e[ 1 ], e[ 5 ], e[ 9 ], p.y - t.y, e[ 2 ], e[ 6 ], e[ 10 ], p.z - t.z ], i * 12 ); } ); return m; }
	/** Eight moments of a movement ( sixteen of a quick one ), and what else the arithmetic needs to know about it. The moments are not even in time: they are the poses between which
	 *  the body moves most nearly straight, so a throw that takes a tenth of the cycle gets as many of them as it needs. marks: what Human.shapes() reads. */
	static task( move, muscles = {} ) { const r = Correctives.raw( move, muscles ); for ( let i = 0; i <= r.n; i ++ ) Correctives.look( move, r, i ); return Correctives.pick( r ); }
	/** The same, a few moments at a time so that the picture keeps moving; the choosing is left to whoever solves the shapes. */
	static async gather( move, muscles, stop, nap ) {

		const r = Correctives.raw( move, muscles ); for ( let i = 0; i <= r.n; ) { if ( stop() ) return null; const was = move.now; for ( let k = 0; k < 10 && i <= r.n; k ++, i ++ ) Correctives.look( move, r, i ); if ( was ) move.solve( was ); await nap(); } return r;

	}
	/** How finely a movement is looked through: every 45 ms of a quick one. */
	static raw( move, muscles = {} ) { const quick = !! move.X?.quick; return { cyc: !! move.cycle || !! move.X?.cycle, muscles, startsTop: !! move.startsTop, many: quick ? STEPS : 8, n: quick ? Math.round( Math.min( 176, Math.max( 96, ( move.period ?? 0 ) / 0.045 ) ) ) : 48, all: [], F: [], T: [] }; }
	static look( move, r, i ) { const life = move.life; move.life = null; /* the shapes belong to the pose, not to a passing twitch */ move.solve( { p: r.cyc && i === r.n ? 0 : i / r.n } ); r.all.push( Correctives.bones( move.h.pose ) ); r.F.push( Correctives.shape( move.h.pose ) ); r.T.push( touchOf( move ) ); move.life = life; }
	static pick( { cyc, muscles, startsTop, many, n, all, F, T } ) { const { keys, table } = Correctives.choose( F, cyc, many ); return { cyc, muscles, startsTop, at: keys.map( ( i ) => i / n ), frames: keys.map( ( i ) => all[ i ] ), touch: keys.map( ( i ) => T[ i ] ), marks: { cyc, table, n: keys.length } }; }
	/** A pose as the skin feels it: every joint's turn against its parent, weighed by how much flesh and cloth hangs on it, and more the deeper it is bent: a joint well closed folds more flesh with every further degree. */
	static shape( pose ) {

		const out = [], c = new THREE.Quaternion(); pose.names.forEach( ( n, i ) => { const w = /^(upperarm01|shoulder01|clavicle)/.test( n ) ? 2.2 : /^(upperleg01|pelvis)/.test( n ) ? 2.2 : /^(spine|upperarm|upperleg|lowerarm|lowerleg|neck01)/.test( n ) ? 1 : /^(wrist|foot)/.test( n ) ? 0.35 : 0, u = pose.parent[ i ]; if ( ! w || u < 0 ) return; c.copy( pose.q[ u ] ).conjugate().multiply( pose.q[ i ] ); const { x, y, z, w: r } = c, s = w * ( 1 + 5 * ( 1 - r * r ) ); out.push( - 2 * ( y * y + z * z ) * s, 2 * ( x * y + z * r ) * s, 2 * ( x * z - y * r ) * s, 2 * ( x * y - z * r ) * s, - 2 * ( x * x + z * z ) * s, 2 * ( y * z + x * r ) * s ); /* two axes of the turned bone, less where they rest: unlike a quaternion they never change sign near half a turn */ } ); return Float32Array.from( out );

	}
	/** Which of the fine moments to keep, so that what lies in between is, at its worst moment, as little off as it can be; and for every fine moment, how far it lies between which two. */
	static choose( F, cyc, many ) {

		const n = F.length, d = F[ 0 ].length, sub = ( a, b ) => { const o = new Float32Array( d ); for ( let k = 0; k < d; k ++ ) o[ k ] = F[ b ][ k ] - F[ a ][ k ]; return o; };
		const along = ( a, b, i, v, L ) => { let s = 0; for ( let k = 0; k < d; k ++ ) s += ( F[ i ][ k ] - F[ a ][ k ] ) * v[ k ]; return L > 1e-9 ? Math.min( 1, Math.max( 0, s / L ) ) : 0; };
		let enough = Infinity; const cost = ( a, b ) => { const v = sub( a, b ); let L = 0, worst = 0; for ( const x of v ) L += x * x; for ( let j = 1, m = ( a + b ) >> 1; j < b - a; j ++ ) { const i = m + ( j & 1 ? - ( j >> 1 ) : j >> 1 ), t = along( a, b, i, v, L ); let e = 0; /* from the middle outwards: that is where a stretch goes wrong first */ for ( let k = 0; k < d; k ++ ) e += ( F[ i ][ k ] - F[ a ][ k ] - v[ k ] * t ) ** 2; if ( e > worst ) { worst = e; if ( e > enough ) break; } } return worst + 1e-7 * ( b - a ) ** 2; };
		{ const N = cyc ? many : many - 1; let w = 0; for ( let k = 0; k < N; k ++ ) w = Math.max( w, cost( Math.round( k * ( n - 1 ) / N ), Math.round( ( k + 1 ) * ( n - 1 ) / N ) ) ); enough = w; } // evenly spaced is the least to expect: a stretch already worse than that need not be measured further
		const C = Array.from( { length: n }, ( _, a ) => { const row = new Array( n ).fill( 1e9 ); for ( let b = a + 1, over = 0; b < n && over < 8; b ++ ) { row[ b ] = cost( a, b ); over = row[ b ] > enough ? over + 1 : 0; } return row; } ), legs = cyc ? many : many - 1; // a cycle ends where it began: its last fine moment is moment 0
		let best = C[ 0 ].slice(); const from = []; for ( let l = 1; l < legs; l ++ ) { const next = new Array( n ).fill( Infinity ), f = new Array( n ).fill( 0 ); for ( let b = l + 1; b < n; b ++ ) for ( let a = l; a < b; a ++ ) { const c = Math.max( best[ a ], C[ a ][ b ] ) + 1e-3 * C[ a ][ b ]; if ( c < next[ b ] ) { next[ b ] = c; f[ b ] = a; } } best = next; from.push( f ); }
		const keys = [ n - 1 ]; for ( let l = legs - 2; l >= 0; l -- ) keys.unshift( from[ l ][ keys[ 0 ] ] ); keys.unshift( 0 ); const table = new Float32Array( n );
		for ( let s = 0; s < legs; s ++ ) { const a = keys[ s ], b = keys[ s + 1 ], v = sub( a, b ); let L = 0; for ( const x of v ) L += x * x; for ( let i = a; i <= b; i ++ ) table[ i ] = s + ( i === a ? 0 : i === b ? 1 : along( a, b, i, v, L ) ); }
		if ( cyc ) keys.pop(); return { keys, table };

	}

	/** Solve the moments of this movement and install them as morphs c0..c15. */
	async run( move, { muscles = {}, stop = () => false } = {} ) { const t = Correctives.task( move, muscles ), out = await this.work( t, stop ); if ( ! out || stop() ) return false; this.h.marks = t.marks; this.install( out ); return true; }

	/** task: what task() returned. Gives [ position, normal ] offsets per piece and moment. */
	async work( { frames, touch, at, muscles, cyc, startsTop }, stop = () => false ) {

		this.rest(); const { n, tri, g, keep, D, P, N, si, sw } = this, f = this.belly( muscles ), out = this.pieces.map( () => [] );
		for ( let s = 0; s < frames.length; s ++ ) {

			await nap(); if ( stop() ) return null; const u = at[ s ], M = frames[ s ];
			const B = new Float32Array( n * 12 ), X = new Float32Array( n * 3 ); for ( let i = 0; i < n; i ++ ) { const o = i * 12; for ( let c = 0; c < 4; c ++ ) { const w = sw[ i * 4 + c ]; if ( ! w ) continue; const m = si[ i * 4 + c ] * 12; for ( let k = 0; k < 12; k ++ ) B[ o + k ] += M[ m + k ] * w; } const a = i * 3, x = P[ a ], y = P[ a + 1 ], z = P[ a + 2 ]; for ( let r = 0; r < 3; r ++ ) X[ a + r ] = B[ o + r * 4 ] * x + B[ o + r * 4 + 1 ] * y + B[ o + r * 4 + 2 ] * z + B[ o + r * 4 + 3 ]; }
			const S = smoothen( X, g, 26 ), Y = this.frames( S, normals( S, tri ), null, D, new Float32Array( n * 3 ) ); for ( let i = 0; i < n; i ++ ) for ( let c = 0; c < 3; c ++ ) Y[ i * 3 + c ] = X[ i * 3 + c ] + ( Y[ i * 3 + c ] - X[ i * 3 + c ] ) * keep[ i ];
			{ const w = this.flesh.fine, S = smoothen( X, g, FINE ), H = this.frames( S, normals( S, tri ), null, this.Df, new Float32Array( n * 3 ) ); for ( let i = 0; i < n; i ++ ) if ( w[ i ] ) for ( let c = 0; c < 3; c ++ ) Y[ i * 3 + c ] += ( H[ i * 3 + c ] - X[ i * 3 + c ] ) * w[ i ]; }
			let Z = normals( Y, tri ); this.flesh.fill( Y, Z, M ); this.felt = this.flesh.press( Y, Z, touch?.[ s ] ); const load = 0.0045 * ( cyc ? 0.7 : 0.4 + 0.6 * ( startsTop ? 1 - u : u ) ); for ( let i = 0; i < n; i ++ ) if ( f[ i ] ) for ( let c = 0; c < 3; c ++ ) Y[ i * 3 + c ] += Z[ i * 3 + c ] * f[ i ] * load; Z = normals( Y, tri ); const C = this.hung( Y );
			this.pieces.forEach( ( p, k ) => out[ k ].push( p.cloth ? C.has( p.g.userData?.soft ) ? this.cloth( p, B, C.get( p.g.userData.soft ).Q, C.get( p.g.userData.soft ).M ) : this.cloth( p, B, Y, Z ) : this.skin( p, B, Y, Z ) ) );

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

		const loose = p.g.userData?.loose ?? LOOSE[ p.k ], m = p.rep.length, y = new Float32Array( m * 3 ), u = new Float32Array( m * 3 ), { a, b, off } = p.net; let x = new Float32Array( m * 3 );
		for ( let j = 0; j < m; j ++ ) { const r = p.map[ p.rep[ j ] ] * 3, h = p.off[ j ] + Math.abs( p.seed[ j ] ) * 0.001 * loose; for ( let c = 0; c < 3; c ++ ) { y[ j * 3 + c ] = Y[ r + c ]; u[ j * 3 + c ] = Z[ r + c ]; x[ j * 3 + c ] = Y[ r + c ] + Z[ r + c ] * h; } }
		const q = new Float32Array( m * 3 ); for ( let it = 0; it < 46; it ++ ) {

			q.fill( 0 ); for ( let e = 0; e < a.length; e ++ ) { const i = a[ e ] * 3, j = b[ e ] * 3, dx = x[ j ] - x[ i ], dy = x[ j + 1 ] - x[ i + 1 ], dz = x[ j + 2 ] - x[ i + 2 ], l = Math.max( 1e-9, Math.sqrt( dx * dx + dy * dy + dz * dz ) ); let s = ( l - p.L[ e ] ) / l; s = ( s > 0 ? s * 0.3 : s * 0.6 * loose ) * 0.5; q[ i ] += dx * s; q[ i + 1 ] += dy * s; q[ i + 2 ] += dz * s; q[ j ] -= dx * s; q[ j + 1 ] -= dy * s; q[ j + 2 ] -= dz * s; }
			for ( let j = 0; j < m; j ++ ) { const k = 2.2 / Math.max( 1, off[ j + 1 ] - off[ j ] ); x[ j * 3 ] += q[ j * 3 ] * k; x[ j * 3 + 1 ] += q[ j * 3 + 1 ] * k; x[ j * 3 + 2 ] += q[ j * 3 + 2 ] * k; }
			if ( it % 3 === 2 ) x = smoothen( x, p.net, 1, 0.6 );
			for ( let j = 0; j < m; j ++ ) { const o = j * 3, dx = x[ o ] - y[ o ], dy = x[ o + 1 ] - y[ o + 1 ], dz = x[ o + 2 ] - y[ o + 2 ], h = dx * u[ o ] + dy * u[ o + 1 ] + dz * u[ o + 2 ], hc = Math.min( Math.max( h, p.thick[ j ] ), p.off[ j ] + ( p.g.userData?.soft ? 0.002 : 0.013 * loose ) ) - h * 0.9; x[ o ] = y[ o ] + dx * 0.9 + u[ o ] * hc; x[ o + 1 ] = y[ o + 1 ] + dy * 0.9 + u[ o + 1 ] * hc; x[ o + 2 ] = y[ o + 2 ] + dz * 0.9 + u[ o + 2 ] * hc; }

		}
		if ( p.g.userData?.soft && this.flat ) for ( const k of p.lie ??= this.flat.map( ( r ) => { let q = - 1, d = 0.01; for ( let j = 0; j < m; j ++ ) { const o = p.map[ p.rep[ j ] ] * 3, l = Math.hypot( this.P[ o ] - this.P[ r * 3 ], this.P[ o + 1 ] - this.P[ r * 3 + 1 ], this.P[ o + 2 ] - this.P[ r * 3 + 2 ] ); if ( l < d ) { d = l; q = j; } } return q; } ).filter( ( j ) => j >= 0 ) ) even( x, x.slice(), p.tri, p.all ??= new Uint8Array( m ).fill( 1 ), m, k );
		const nn = normals( x, p.tri ), a3 = new Float32Array( m * 3 ), b3 = new Float32Array( m * 3 ); for ( let j = 0; j < m; j ++ ) { const o = j * 3; this.back( B, p.map[ p.rep[ j ] ], x[ o ], x[ o + 1 ], x[ o + 2 ], nn[ o ], nn[ o + 1 ], nn[ o + 2 ], p.P, p.N, j, a3, b3 ); }
		const dp = new Float32Array( p.count * 3 ), dn = new Float32Array( p.count * 3 ); for ( let i = 0; i < p.count; i ++ ) for ( let c = 0; c < 3; c ++ ) { dp[ i * 3 + c ] = a3[ p.weld[ i ] * 3 + c ]; dn[ i * 3 + c ] = b3[ p.weld[ i ] * 3 + c ]; } return [ dp, dn ];

	}

	install( out ) { Correctives.install( this.e, this.pieces, out ); }
	/** Room for the moments on every piece from the start, so that no shader has to be built again when they arrive. */
	static blank( pieces ) { return pieces.map( ( p ) => { const z = p.nil ??= new Float32Array( p.count * 3 ); return Array.from( { length: STEPS }, () => [ z, z ] ); } ); }
	/** pieces: [ { k, m: mesh, g: geometry, count } ] */
	static install( E, pieces, out ) {

		const H = E.h; E.ex = null; for ( let k = 0; k < STEPS; k ++ ) H.morphs[ `c${ k }` ] = ( H.morphs[ `c${ k }` ] ?? [] ).filter( ( [ m ] ) => ! pieces.some( ( p, i ) => out[ i ] && p.m === m ) );
		pieces.forEach( ( p, i ) => { if ( ! out[ i ] ) return; const { m, g } = p, own = E[ `own-${ p.k }` ] ??= { p: g.morphAttributes.position ?? [], n: g.morphAttributes.normal ?? [], d: { ...m.morphTargetDictionary }, i: m.morphTargetInfluences?.length ?? 0 }, dict = { ...own.d }, P = own.p.slice(), N = own.n.slice(), old = m.morphTargetInfluences ?? [], all = out[ i ].slice(); while ( all.length < STEPS ) { const z = p.nil ??= new Float32Array( p.count * 3 ); all.push( [ z, z ] ); /* always the same number, or the shaders are built again */ } all.forEach( ( [ dp, dn ], k ) => { dict[ `c${ k }` ] = P.length; H.morphs[ `c${ k }` ].push( [ m, P.length ] ); P.push( new THREE.BufferAttribute( dp, 3 ) ); N.push( new THREE.BufferAttribute( dn, 3 ) ); } ); g.dispose(); g.morphAttributes.position = P; g.morphAttributes.normal = N; g.morphTargetsRelative = true; m.morphTargetDictionary = dict; m.morphTargetInfluences = P.map( ( _, j ) => j < own.i ? old[ j ] ?? 0 : 0 ); } );

	}

}
