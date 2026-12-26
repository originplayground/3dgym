// Cuts clothes on this very body, in the browser. Every garment is grown from the undressed surface: a pattern says how far each point of skin lies
// inside the hems (metres, + = cloth; the shader cuts the cloth where it crosses zero), and a fit says how far the cloth stands off, where it hangs from
// and where it is gathered. Cloth is therefore tied to the skin point under it, so it follows any body shape and any exercise.
const clamp = ( x, a, b ) => Math.min( b, Math.max( a, x ) ), ss = ( a, b, x ) => { const t = clamp( ( x - a ) / ( b - a ), 0, 1 ); return t * t * ( 3 - 2 * t ); }, mix = ( a, b, t ) => a + ( b - a ) * t;
const smin = ( a, b, k ) => { const h = clamp( 0.5 + 0.5 * ( b - a ) / k, 0, 1 ); return b + ( a - b ) * h - k * h * ( 1 - h ); };

/** What can be worn. sleeve / leg: where the hem is, 0 to 1 of the limb. ease: how far loose cloth stands off (m). rib: gathered ribbing at the hems (m). fab: cloth (see materials.js). who: only for this athlete. */
export const TOPS = {
	own: { label: { male: 'Fitted tee', female: 'Square-neck tank' } },
	tee: { label: 'Classic tee', sleeve: 0.36, ease: 0.012, neck: 'crew', who: 'female' },
	boxy: { label: 'Oversized tee', sleeve: 0.55, ease: 0.032, long: 0.035, neck: 'crew', fab: 'heavy' },
	muscle: { label: 'Muscle tank', cut: 'muscle', ease: 0.012, neck: 'crew' },
	tank: { label: 'Gym tank', cut: 'tank', ease: 0.010, neck: 'scoop', who: 'male' },
	fitted: { label: 'Fitted tank', cut: 'tank', ease: 0, neck: 'scoop', bind: true },
	compression: { label: 'Compression long sleeve', sleeve: 0.985, ease: 0, neck: 'crew', fab: 'slick' },
	mock: { label: 'Mock-neck base layer', sleeve: 0.985, ease: 0, neck: 'mock', fab: 'rib' },
	longtee: { label: 'Long-sleeve tee', sleeve: 0.95, ease: 0.016, neck: 'crew' },
	halfzip: { label: 'Half-zip', sleeve: 0.97, ease: 0.010, neck: 'mock', zip: 0.24, fab: 'slick' },
	crewneck: { label: 'Crewneck sweatshirt', sleeve: 0.97, ease: 0.026, neck: 'crew', rib: 0.05, fab: 'fleece' },
	hoodie: { label: 'Hoodie', sleeve: 0.97, ease: 0.030, neck: 'hood', rib: 0.055, fab: 'fleece', pocket: true },
	ziphood: { label: 'Zip hoodie', sleeve: 0.97, ease: 0.030, neck: 'hood', rib: 0.055, fab: 'fleece', pocket: true, zip: 9 },
	cutoff: { label: 'Sleeveless hoodie', cut: 'muscle', ease: 0.026, neck: 'hood', rib: 0.055, fab: 'fleece', pocket: true },
	track: { label: 'Track jacket', sleeve: 0.97, ease: 0.022, neck: 'mock', rib: 0.045, fab: 'nylon', zip: 9, stripe: true },
};
export const BOTTOMS = {
	own: { label: { male: 'Training shorts', female: 'High-waist tights' } },
	short5: { label: '5-inch shorts', leg: 0.30, ease: 0.014, fab: 'nylon', who: 'male' },
	fitshort: { label: 'Fitted short shorts', leg: 0.185, ease: 0, bind: true },
	bike: { label: 'Bike shorts', leg: 0.375, ease: 0, fab: 'slick' },
	runshort: { label: 'Running shorts', leg: 0.345, ease: 0.014, fab: 'nylon', who: 'female' },
	court: { label: 'Basketball shorts', leg: 0.475, ease: 0.036, fab: 'mesh', stripe: true },
	sweatshort: { label: 'Sweat shorts', leg: 0.40, ease: 0.026, fab: 'fleece' },
	tights: { label: 'Full-length tights', leg: 0.945, ease: 0, fab: 'slick', who: 'male' },
	capri: { label: 'Calf-length tights', leg: 0.74, ease: 0, fab: 'slick' },
	ribtights: { label: 'Ribbed tights', leg: 0.945, ease: 0, fab: 'rib', who: 'female' },
	flare: { label: 'Flared leggings', leg: 0.985, ease: 0, flare: 0.052, fab: 'slick', who: 'female' },
	jogger: { label: 'Joggers', leg: 0.965, ease: 0.026, taper: 0.55, rib: 0.05, fab: 'fleece' },
	track: { label: 'Track pants', leg: 0.975, ease: 0.022, taper: 0.35, fab: 'nylon', stripe: true },
	wide: { label: 'Wide-leg sweats', leg: 0.99, ease: 0.036, taper: - 0.25, fab: 'heavy' },
	parachute: { label: 'Parachute pants', leg: 0.965, ease: 0.044, taper: 0.1, rib: 0.03, fab: 'nylon' },
};
export const SOCKS = { own: { label: 'Crew' }, none: { label: 'No socks', up: - 0.02 }, ankle: { label: 'Ankle', up: 0.045 }, quarter: { label: 'Quarter', up: 0.075 }, tall: { label: 'Knee-high', up: 0.30 }, scrunch: { label: 'Slouch', up: 0.15, ease: 0.010 } };
export const RACKS = { topCut: TOPS, bottomCut: BOTTOMS, sockCut: SOCKS };
export const rackFor = ( slot, who ) => Object.fromEntries( Object.entries( RACKS[ slot ] ).filter( ( [ , x ] ) => ! x.who || x.who === who ).map( ( [ k, x ] ) => [ k, { ...x, label: x.label?.[ who ] ?? x.label } ] ) );
export const cutOr = ( slot, who, k ) => RACKS[ slot ][ k ] && ( ! RACKS[ slot ][ k ].who || RACKS[ slot ][ k ].who === who ) ? k : 'own';
export const SLOT = { male: { topCut: 'crew', bottomCut: 'short', sockCut: 'socks' }, female: { topCut: 'tank', bottomCut: 'tights', sockCut: 'socks' } };

function net( tri, n ) { const deg = new Uint32Array( n + 1 ), seen = new Set(), a = [], b = []; for ( let i = 0; i < tri.length; i += 3 ) for ( let e = 0; e < 3; e ++ ) { const u = tri[ i + e ], v = tri[ i + ( e + 1 ) % 3 ], k = Math.min( u, v ) * n + Math.max( u, v ); if ( u === v || seen.has( k ) ) continue; seen.add( k ); a.push( u ); b.push( v ); deg[ u + 1 ] ++; deg[ v + 1 ] ++; } for ( let i = 0; i < n; i ++ ) deg[ i + 1 ] += deg[ i ]; const at = deg.slice(), to = new Uint32Array( a.length * 2 ); a.forEach( ( u, i ) => { to[ at[ u ] ++ ] = b[ i ]; to[ at[ b[ i ] ] ++ ] = u; } ); return { off: deg, to }; }

/** Training tops have a lined, moulded front: a smooth form, as the garment itself was cut (tools/humans/build.py). Blurred by area, not by vertex. on: rows that are drawn. */
export function moulded( { who, P, tri, n, on, s1, s3, navel } ) {

	const out = P.slice();
	const area = new Float32Array( n ); for ( let i = 0; i < tri.length; i += 3 ) { const a = tri[ i ] * 3, b = tri[ i + 1 ] * 3, c = tri[ i + 2 ] * 3, ux = P[ b ] - P[ a ], uy = P[ b + 1 ] - P[ a + 1 ], uz = P[ b + 2 ] - P[ a + 2 ], vx = P[ c ] - P[ a ], vy = P[ c + 1 ] - P[ a + 1 ], vz = P[ c + 2 ] - P[ a + 2 ], w = Math.hypot( uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx ); area[ tri[ i ] ] += w; area[ tri[ i + 1 ] ] += w; area[ tri[ i + 2 ] ] += w; }
	const at = [], flat = [], fine = ( ok ) => { let k = - 1, a = 9; for ( let i = 0; i < n; i ++ ) if ( on[ i ] && area[ i ] < a && ok( P[ i * 3 ], P[ i * 3 + 1 ], P[ i * 3 + 2 ] ) ) { a = area[ i ]; k = i; } return k; };
	for ( const side of [ 1, - 1 ] ) { if ( who === 'female' ) { let k = - 1, z = - 9; for ( let i = 0; i < n; i ++ ) { const x = P[ i * 3 ] * side, y = P[ i * 3 + 1 ]; if ( on[ i ] && x > 0.03 && x < 0.15 && y > s3.y && y < s1.y + 0.02 && P[ i * 3 + 2 ] > z ) { z = P[ i * 3 + 2 ]; k = i; } } at.push( [ k, 3 ] ); flat.push( fine( ( x, y, z ) => x * side > 0.06 && x * side < 0.15 && y > s3.y && y < s1.y + 0.02 && z > 0.05 ) ); } else at.push( [ fine( ( x, y, z ) => x * side > 0.08 && x * side < 0.16 && y > s3.y + 0.08 && y < s1.y + 0.02 && z > 0.05 ), 5 ] ); } // the finest net lies where the skin has its detail
	if ( navel ) at.push( [ fine( ( x, y, z ) => Math.abs( x ) < 0.02 && y > s3.y - 0.30 && y < s3.y + 0.02 && z > 0.05 ), 5 ] );
	if ( who !== 'female' || navel ) flat.push( ...at.filter( ( [ , t ] ) => t === 5 ).map( ( [ k ] ) => k ) );
	for ( const [ k, times ] of at ) {

		if ( k < 0 ) continue; const far = ( i ) => Math.hypot( P[ i * 3 ] - P[ k * 3 ], P[ i * 3 + 1 ] - P[ k * 3 + 1 ], P[ i * 3 + 2 ] - P[ k * 3 + 2 ] ), near = [], reg = []; for ( let i = 0; i < n; i ++ ) { const d = on[ i ] ? far( i ) : 9; if ( d < 0.12 ) near.push( i ); if ( d < 0.0743 ) reg.push( i ); }
		let q = out.slice(); for ( let it = 0; it < times; it ++ ) { const r = q.slice(); for ( const i of reg ) { let sx = 0, sy = 0, sz = 0, sw = 0; for ( const m of near ) { const d = ( q[ m * 3 ] - q[ i * 3 ] ) ** 2 + ( q[ m * 3 + 1 ] - q[ i * 3 + 1 ] ) ** 2 + ( q[ m * 3 + 2 ] - q[ i * 3 + 2 ] ) ** 2; if ( d > 0.001156 ) continue; const w = area[ m ] * Math.exp( - d / 0.00045 ); sx += q[ m * 3 ] * w; sy += q[ m * 3 + 1 ] * w; sz += q[ m * 3 + 2 ] * w; sw += w; } if ( sw ) { r[ i * 3 ] = sx / sw; r[ i * 3 + 1 ] = sy / sw; r[ i * 3 + 2 ] = sz / sw; } } q = r; }
		for ( const i of reg ) { const w = Math.min( 1, Math.max( 0, 1.35 - far( i ) / 0.055 ) ); for ( let c = 0; c < 3; c ++ ) out[ i * 3 + c ] += ( q[ i * 3 + c ] - out[ i * 3 + c ] ) * w; }

	}
	for ( const k of flat ) if ( k >= 0 ) { const wide = who === 'female' && Math.abs( P[ k * 3 ] ) > 0.03 ? 1.65 : 1.4; if ( wide > 1.5 ) even( out, P, tri, on, n, k, 2, 0.42 ); /* a training top holds: flatter than the body under it */ for ( const f of [ wide, 1 ] ) even( out, P, tri, on, n, k, f ); } out.flat = flat.filter( ( k ) => k >= 0 ); return out;

}
/** Lay the net round one point evenly over the shape its surroundings have: a cubic through the ring from 14 to 40 mm away (times f), the net inside spread like a stretched one, so that no facet folds. by: how far towards that shape. */
export function even( out, P, tri, on, n, k, f = 1, by = 1 ) {

	const far = new Float32Array( n ).fill( 9 ), near = [], K = k * 3; for ( let i = 0; i < n; i ++ ) if ( on[ i ] ) { const d = Math.hypot( P[ i * 3 ] - P[ K ], P[ i * 3 + 1 ] - P[ K + 1 ], P[ i * 3 + 2 ] - P[ K + 2 ] ); if ( d < 0.042 * f ) { far[ i ] = d; near.push( i ); } }
	const N = [ 0, 0, 0 ], to = new Map( near.map( ( i ) => [ i, new Set() ] ) ); for ( let i = 0; i < tri.length; i += 3 ) { const t = [ tri[ i ], tri[ i + 1 ], tri[ i + 2 ] ]; if ( t.some( ( v ) => far[ v ] > 1 ) ) continue; const [ a, b, c ] = t.map( ( v ) => v * 3 ), ux = out[ b ] - out[ a ], uy = out[ b + 1 ] - out[ a + 1 ], uz = out[ b + 2 ] - out[ a + 2 ], vx = out[ c ] - out[ a ], vy = out[ c + 1 ] - out[ a + 1 ], vz = out[ c + 2 ] - out[ a + 2 ]; N[ 0 ] += uy * vz - uz * vy; N[ 1 ] += uz * vx - ux * vz; N[ 2 ] += ux * vy - uy * vx; for ( let e = 0; e < 3; e ++ ) { to.get( t[ e ] ).add( t[ ( e + 1 ) % 3 ] ); to.get( t[ ( e + 1 ) % 3 ] ).add( t[ e ] ); } }
	const l = Math.hypot( ...N ) || 1, w = N.map( ( x ) => x / l ), ul = Math.hypot( w[ 2 ], w[ 0 ] ) || 1, u = [ w[ 2 ] / ul, 0, - w[ 0 ] / ul ], v = [ w[ 1 ] * u[ 2 ] - w[ 2 ] * u[ 1 ], w[ 2 ] * u[ 0 ] - w[ 0 ] * u[ 2 ], w[ 0 ] * u[ 1 ] - w[ 1 ] * u[ 0 ] ], C = [ out[ K ], out[ K + 1 ], out[ K + 2 ] ], dot = ( i, a ) => ( ( out[ i * 3 ] - C[ 0 ] ) * a[ 0 ] + ( out[ i * 3 + 1 ] - C[ 1 ] ) * a[ 1 ] + ( out[ i * 3 + 2 ] - C[ 2 ] ) * a[ 2 ] ) / 0.04;
	const q = new Map( near.map( ( i ) => [ i, [ dot( i, u ), dot( i, v ), dot( i, w ) ] ] ) ), inside = near.filter( ( i ) => far[ i ] < 0.024 * f && to.get( i ).size > 2 ); for ( let it = 0; it < ( by < 1 ? 0 : 160 ); it ++ ) for ( const i of inside ) { let a = 0, b = 0; for ( const j of to.get( i ) ) { const s = q.get( j ); a += s[ 0 ]; b += s[ 1 ]; } const m = to.get( i ).size, s = q.get( i ); s[ 0 ] = a / m; s[ 1 ] = b / m; }
	const row = ( x, y ) => [ 1, x, y, x * x, x * y, y * y, x * x * x, x * x * y, x * y * y, y * y * y ], M = Array.from( { length: 10 }, () => new Float64Array( 11 ) ); for ( const i of near ) if ( far[ i ] > 0.014 * f ) { const [ x, y, z ] = q.get( i ), r = row( x, y ); for ( let a = 0; a < 10; a ++ ) { for ( let b = 0; b < 10; b ++ ) M[ a ][ b ] += r[ a ] * r[ b ]; M[ a ][ 10 ] += r[ a ] * z; } }
	for ( let a = 0; a < 10; a ++ ) { M[ a ][ a ] += 1e-6; for ( let b = 0; b < 10; b ++ ) if ( b !== a ) { const f = M[ b ][ a ] / M[ a ][ a ]; for ( let c = a; c < 11; c ++ ) M[ b ][ c ] -= f * M[ a ][ c ]; } } const co = M.map( ( r, a ) => r[ 10 ] / r[ a ] );
	for ( const i of near ) { const [ x, y, z ] = q.get( i ), t = by * ss( 0.036 * f, 0.016 * f, far[ i ] ), h = mix( z, row( x, y ).reduce( ( s, r, a ) => s + r * co[ a ], 0 ), t ); for ( let c = 0; c < 3; c ++ ) out[ i * 3 + c ] = C[ c ] + 0.04 * ( u[ c ] * x + v[ c ] * y + w[ c ] * h ); }

}
/** What cloth on the trunk hangs from: the form without its detail. soft: per row, 0 = the skin itself. */
export function carrier( P, tri, soft, blur, normals ) { const S = blur( P ), Q = new Float32Array( P.length ); for ( let i = 0; i < Q.length; i ++ ) { const w = soft[ i / 3 | 0 ]; Q[ i ] = P[ i ] + ( S[ i ] - P[ i ] ) * w; } return { Q, M: normals( Q, tri ) }; }
export const BLUR = 30;
function blur3( x, g, steps, keep = 0.4 ) { let p = x, q = new Float32Array( x.length ); const n = x.length / 3, { off, to } = g; for ( let s = 0; s < steps; s ++ ) { for ( let i = 0; i < n; i ++ ) { const a = off[ i ], b = off[ i + 1 ]; if ( a === b ) { for ( let k = 0; k < 3; k ++ ) q[ i * 3 + k ] = p[ i * 3 + k ]; continue; } let u = 0, v = 0, w = 0; for ( let e = a; e < b; e ++ ) { const j = to[ e ] * 3; u += p[ j ]; v += p[ j + 1 ]; w += p[ j + 2 ]; } const m = ( 1 - keep ) / ( b - a ), o = i * 3; q[ o ] = p[ o ] * keep + u * m; q[ o + 1 ] = p[ o + 1 ] * keep + v * m; q[ o + 2 ] = p[ o + 2 ] * keep + w * m; } const t = p === x ? new Float32Array( x.length ) : p; p = q; q = t; } return p; }
function facing( p, t ) { const n = new Float32Array( p.length ); for ( let i = 0; i < t.length; i += 3 ) { const a = t[ i ] * 3, b = t[ i + 1 ] * 3, c = t[ i + 2 ] * 3, ux = p[ b ] - p[ a ], uy = p[ b + 1 ] - p[ a + 1 ], uz = p[ b + 2 ] - p[ a + 2 ], vx = p[ c ] - p[ a ], vy = p[ c + 1 ] - p[ a + 1 ], vz = p[ c + 2 ] - p[ a + 2 ], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for ( const q of [ a, b, c ] ) { n[ q ] += x; n[ q + 1 ] += y; n[ q + 2 ] += z; } } for ( let i = 0; i < n.length; i += 3 ) { const l = Math.hypot( n[ i ], n[ i + 1 ], n[ i + 2 ] ) || 1; n[ i ] /= l; n[ i + 1 ] /= l; n[ i + 2 ] /= l; } return n; }

export class Tailor {

	constructor( ed ) {

		this.ed = ed; const h = this.h = ed.h, n = this.n = ed.n, P = this.P = ed.r0, names = h.pose.names; this.male = h.who === 'male'; this.N = ed.nr0; this.tri = ed.tri; this.g = net( ed.tri, n );
		// bones, weights and occlusion of the bare surface, gathered from everything the athlete came dressed in
		this.si = new Uint16Array( n * 4 ); this.sw = new Float32Array( n * 4 ); this.ao = new Float32Array( n ).fill( 1 ); this.on = new Uint8Array( n ); this.skinField = {};
		for ( const k of [ 'body', 'head', ...Object.values( SLOT[ h.who ] ) ] ) { const m = h.meshes[ k ], map = ed.map[ k ], a = m.geometry.attributes, f = a._field, o = a._ao; if ( k === 'body' || k === 'head' ) this.skinField[ k ] = f.array.slice(); for ( let i = 0; i < map.length; i ++ ) { const r = map[ i ]; if ( this.on[ r ] ) continue; this.on[ r ] = 1; let s = 0; for ( let c = 0; c < 4; c ++ ) { this.si[ r * 4 + c ] = a.skinIndex.getComponent( i, c ); s += this.sw[ r * 4 + c ] = a.skinWeight.getComponent( i, c ); } for ( let c = 0; c < 4; c ++ ) this.sw[ r * 4 + c ] /= s || 1; this.ao[ r ] = o ? o.getX( i ) : f.getW( i ); } }
		const w = ( re ) => { const o = new Float32Array( n ); for ( let r = 0; r < n; r ++ ) for ( let c = 0; c < 4; c ++ ) if ( re.test( names[ this.si[ r * 4 + c ] ] ) ) o[ r ] += this.sw[ r * 4 + c ]; return o; }, J = ( k ) => { const v = ed.rest0[ h.pose.ix[ k ] ]; return [ v.x, v.y, v.z ]; };
		this.arm = w( /^(upperarm|lowerarm|wrist|metacarpal|finger)/ ); this.head = w( /^(head|jaw)/ ); this.foot = w( /^(foot|toe|lowerleg)/ ); this.j = J;
		const limb = ( bones ) => { const p = bones.map( J ), t = new Float32Array( n ), ang = new Float32Array( n ), rad = new Float32Array( n ), dir = new Float32Array( n * 3 ); let len = 0; const seg = p.slice( 0, - 1 ).map( ( a, i ) => { const b = p[ i + 1 ], d = b.map( ( v, c ) => v - a[ c ] ), L = Math.hypot( ...d ), s = { a, d: d.map( ( v ) => v / L ), L, at: len }; len += L; return s; } );
			for ( let r = 0; r < n; r ++ ) { const x = Math.abs( P[ r * 3 ] ), y = P[ r * 3 + 1 ], z = P[ r * 3 + 2 ]; const got = seg.map( ( s, i ) => { const q = ( x - s.a[ 0 ] ) * s.d[ 0 ] + ( y - s.a[ 1 ] ) * s.d[ 1 ] + ( z - s.a[ 2 ] ) * s.d[ 2 ], f = clamp( q, i ? 0 : - 0.12, i === seg.length - 1 ? s.L + 0.1 : s.L ), k = clamp( q, 0, s.L ), far = Math.hypot( x - s.a[ 0 ] - s.d[ 0 ] * k, y - s.a[ 1 ] - s.d[ 1 ] * k, z - s.a[ 2 ] - s.d[ 2 ] * k ); return [ far, s.at + f, x - s.a[ 0 ] - s.d[ 0 ] * f, y - s.a[ 1 ] - s.d[ 1 ] * f, z - s.a[ 2 ] - s.d[ 2 ] * f ]; } ), best = Math.min( ...got.map( ( g ) => g[ 0 ] ) ); let W = 0, T = 0, wx = 0, wy = 0, wz = 0; for ( const g of got ) { const w = Math.exp( - ( g[ 0 ] - best ) / 0.006 ); W += w; T += g[ 1 ] * w; wx += g[ 2 ] * w; wy += g[ 3 ] * w; wz += g[ 4 ] * w; } wx /= W; wy /= W; wz /= W; const m = Math.hypot( wx, wy, wz ) || 1; t[ r ] = T / W; rad[ r ] = m; ang[ r ] = Math.atan2( wx, wz ); dir[ r * 3 ] = wx / m; dir[ r * 3 + 1 ] = wy / m; dir[ r * 3 + 2 ] = wz / m; } return { t, ang, rad, dir, len }; };
		this.A = limb( [ 'upperarm01.L', 'lowerarm01.L', 'wrist.L' ] ); this.L = limb( [ 'upperleg01.L', 'lowerleg01.L', 'foot.L' ] );
		const s1 = J( 'spine01' ), s5 = J( 'spine05' ); this.waist = s5[ 1 ] + ( this.male ? 0.030 : 0.048 );
		this.armS = this.smooth( this.arm, 6 ); const cr = J( 'upperleg01.L' )[ 1 ] - 0.075, nk = J( 'neck01' )[ 1 ], s3 = J( 'spine03' ); let soft = new Float32Array( n ); for ( let r = 0; r < n; r ++ ) soft[ r ] = this.on[ r ] ? ss( 0.75, 0.25, this.arm[ r ] ) * ss( cr - 0.05, cr + 0.03, P[ r * 3 + 1 ] ) * ss( nk + 0.02, nk - 0.05, P[ r * 3 + 1 ] ) : 0; this.soft = this.smooth( soft, 8 );
		const form = moulded( { who: h.who, P, tri: ed.tri, n, on: this.on, s1: { y: s1[ 1 ] }, s3: { y: s3[ 1 ] }, navel: true } ); this.form = form; this.shade = this.ao.slice(); for ( const k of form.flat ) { const d = ( r ) => Math.hypot( P[ r * 3 ] - P[ k * 3 ], P[ r * 3 + 1 ] - P[ k * 3 + 1 ], P[ r * 3 + 2 ] - P[ k * 3 + 2 ] ), at = []; let s = 0, m = 0; for ( let r = 0; r < n; r ++ ) { if ( ! this.on[ r ] ) continue; const x = d( r ); if ( x > 0.04 ) continue; at.push( [ r, x ] ); if ( x > 0.022 ) { s += this.ao[ r ]; m ++; } } if ( m ) for ( const [ r, x ] of at ) this.shade[ r ] = mix( this.ao[ r ], s / m, ss( 0.040, 0.020, x ) ); } /* nor its little shadows */ this.hangs( this.soft );
		this.axis = ( y ) => mix( s5[ 2 ], s1[ 2 ], clamp( ( y - s5[ 1 ] ) / ( s1[ 1 ] - s5[ 1 ] ), 0, 1 ) ) + 0.015;

	}
	/** What cloth hangs from: the form without its detail where soft is 1, the skin itself where it is 0. */
	hangs( soft ) {

		const { n, form } = this, C = carrier( form, this.tri, soft, ( x ) => blur3( x, this.g, BLUR ), facing ); this.soft = soft; this.eased = {}; this.Q = C.Q; this.M = C.M; this.proud = new Float32Array( n ); for ( let r = 0; r < n; r ++ ) { const o = r * 3; this.proud[ r ] = Math.max( 0, ( form[ o ] - C.Q[ o ] ) * C.M[ o ] + ( form[ o + 1 ] - C.Q[ o + 1 ] ) * C.M[ o + 1 ] + ( form[ o + 2 ] - C.Q[ o + 2 ] ) * C.M[ o + 2 ] ); }
		let e = this.proud; for ( let k = 0; k < 6; k ++ ) { e = this.smooth( e, 3 ); for ( let r = 0; r < n; r ++ ) e[ r ] = Math.max( e[ r ], this.proud[ r ] - 0.0012 ); } this.proud = this.smooth( e, 2 ); this.proudest = this.smooth( e, 24 );

	}
	smooth( x, steps, keep = 0.5 ) { let p = x, q = new Float32Array( x.length ); const { off, to } = this.g; for ( let s = 0; s < steps; s ++ ) { for ( let i = 0; i < this.n; i ++ ) { const a = off[ i ], b = off[ i + 1 ]; if ( a === b ) { q[ i ] = p[ i ]; continue; } let t = 0; for ( let e = a; e < b; e ++ ) t += p[ to[ e ] ]; q[ i ] = p[ i ] * keep + t / ( b - a ) * ( 1 - keep ); } const t = p === x ? new Float32Array( x.length ) : p; p = q; q = t; } return p; }
	/** The same zero line as F, but every value near it is the real distance to it along the cloth, so that hems and ribbing are as wide everywhere. */
	true( F, far = 0.075, skip ) {

		const { P, tri, n } = this, S = [], out = F.slice(), near = []; for ( let i = 0; i < tri.length; i += 3 ) { const q = [ tri[ i ], tri[ i + 1 ], tri[ i + 2 ] ]; if ( ! this.on[ q[ 0 ] ] || skip && q.some( skip ) ) continue; const pt = []; for ( let e = 0; e < 3; e ++ ) { const a = q[ e ], b = q[ ( e + 1 ) % 3 ]; if ( F[ a ] < 0 === F[ b ] < 0 ) continue; const t = F[ a ] / ( F[ a ] - F[ b ] ); for ( let c = 0; c < 3; c ++ ) pt.push( P[ a * 3 + c ] + ( P[ b * 3 + c ] - P[ a * 3 + c ] ) * t ); } if ( pt.length === 6 ) S.push( pt ); }
		for ( let r = 0; r < n; r ++ ) if ( this.on[ r ] && F[ r ] > - 0.045 && F[ r ] < far * 1.4 ) near.push( r ); if ( ! S.length ) return out; const G = new Map(), cs = 0.025, key = ( x, y, z ) => `${ Math.floor( x / cs ) },${ Math.floor( y / cs ) },${ Math.floor( z / cs ) }`; for ( const s of S ) { const k = key( s[ 0 ], s[ 1 ], s[ 2 ] ); G.has( k ) ? G.get( k ).push( s ) : G.set( k, [ s ] ); }
		for ( const r of near ) { const x = P[ r * 3 ], y = P[ r * 3 + 1 ], z = P[ r * 3 + 2 ], R = Math.ceil( far / cs ); let best = far * far; for ( let i = - R; i <= R; i ++ ) for ( let j = - R; j <= R; j ++ ) for ( let k = - R; k <= R; k ++ ) for ( const s of G.get( key( x + i * cs, y + j * cs, z + k * cs ) ) ?? [] ) { const ax = s[ 3 ] - s[ 0 ], ay = s[ 4 ] - s[ 1 ], az = s[ 5 ] - s[ 2 ], t = clamp( ( ( x - s[ 0 ] ) * ax + ( y - s[ 1 ] ) * ay + ( z - s[ 2 ] ) * az ) / ( ax * ax + ay * ay + az * az || 1 ), 0, 1 ), d = ( x - s[ 0 ] - ax * t ) ** 2 + ( y - s[ 1 ] - ay * t ) ** 2 + ( z - s[ 2 ] - az * t ) ** 2; if ( d < best ) best = d; } const d = Math.sqrt( best ); out[ r ] = F[ r ] < 0 ? - Math.min( d, Math.max( 0.045, - F[ r ] ) ) : best < far * far * 0.999 ? d : Math.max( far, F[ r ] ); }
		return out;

	}
	/** How far the skin stands out from what the cloth hangs from. Asked for along a bound edge only: further in, the cloth is lined and shows nothing of what lies under it. */
	clear( r ) { const { P: F, Q, M } = this, o = r * 3; return ( F[ o ] - Q[ o ] ) * M[ o ] + ( F[ o + 1 ] - Q[ o + 1 ] ) * M[ o + 1 ] + ( F[ o + 2 ] - Q[ o + 2 ] ) * M[ o + 2 ]; }
	/** How far taut cloth stands off because it bridges the hollows. */
	bridge( steps ) { return ( this.eased ??= {} )[ steps ] ??= this.gaps( steps ).map( ( v, r ) => mix( v, steps > 30 ? this.proudest[ r ] + 0.0015 : this.proud[ r ], this.soft[ r ] ) ); }
	gaps( steps ) { return ( this.taut ??= {} )[ steps ] ??= ( () => { const { P, N, n } = this, c = [ 0, 1, 2 ].map( ( k ) => this.smooth( Float32Array.from( { length: n }, ( _, i ) => P[ i * 3 + k ] ), steps ) ), o = new Float32Array( n ); for ( let i = 0; i < n; i ++ ) o[ i ] = Math.max( 0, ( c[ 0 ][ i ] - P[ i * 3 ] ) * N[ i * 3 ] + ( c[ 1 ][ i ] - P[ i * 3 + 1 ] ) * N[ i * 3 + 1 ] + ( c[ 2 ][ i ] - P[ i * 3 + 2 ] ) * N[ i * 3 + 2 ] ); return o; } )(); }
	/** Widest skin round an axis, by angle and height, then hung downwards: below its widest point loose cloth falls straight. */
	hang( use, u, ang, rad, u0, u1, down, drop = 0.10 ) {

		const B = 40, S = Math.max( 4, Math.ceil( ( u1 - u0 ) / 0.012 ) ), R = new Float32Array( B * S ); for ( let r = 0; r < this.n; r ++ ) if ( use( r ) ) { const b = Math.floor( ( ang[ r ] / 6.28319 + 1 ) * B ) % B, s = Math.floor( ( u[ r ] - u0 ) / ( u1 - u0 ) * S ); if ( s >= 0 && s < S && rad[ r ] > R[ s * B + b ] ) R[ s * B + b ] = rad[ r ]; }
		for ( let k = 0; k < 6; k ++ ) for ( let s = 0; s < S; s ++ ) for ( let b = 0; b < B; b ++ ) if ( ! R[ s * B + b ] ) { let t = 0, m = 0; for ( const [ i, j ] of [ [ 0, 1 ], [ 0, - 1 ], [ 1, 0 ], [ - 1, 0 ] ] ) { const v = R[ clamp( s + i, 0, S - 1 ) * B + ( b + j + B ) % B ]; if ( v ) { t += v; m ++; } } if ( m ) R[ s * B + b ] = t / m; }
		for ( let k = 1; k < S; k ++ ) { const s = down ? S - 1 - k : k, q = down ? s + 1 : s - 1; for ( let b = 0; b < B; b ++ ) R[ s * B + b ] = Math.max( R[ s * B + b ], R[ q * B + b ] - drop * ( u1 - u0 ) / S ); }
		for ( let k = 0; k < 5; k ++ ) { const q = R.slice(); for ( let s = 0; s < S; s ++ ) for ( let b = 0; b < B; b ++ ) R[ s * B + b ] = q[ s * B + b ] * 0.4 + ( q[ s * B + ( b + 1 ) % B ] + q[ s * B + ( b + B - 1 ) % B ] ) * 0.2 + ( q[ Math.min( S - 1, s + 1 ) * B + b ] + q[ Math.max( 0, s - 1 ) * B + b ] ) * 0.1; }
		return ( v, a ) => { const x = ( a / 6.28319 + 1 ) * B - 0.5, y = clamp( ( v - u0 ) / ( u1 - u0 ) * S - 0.5, 0, S - 1.001 ), i = Math.floor( x ), j = Math.floor( y ), f = x - i, g = y - j, q = ( p, o ) => R[ p * B + ( o % B + B ) % B ]; return mix( mix( q( j, i ), q( j, i + 1 ), f ), mix( q( j + 1, i ), q( j + 1, i + 1 ), f ), g ); };

	}
	/** Distance along the skin's normal to a surface at radius R round an axis. c: from the axis to the skin, w: how much each direction counts. */
	reach( r, cx, cy, cz, R ) { const { M: N } = this, a = N[ r * 3 ], b = N[ r * 3 + 1 ], c = N[ r * 3 + 2 ], A = a * a + b * b + c * c || 1, q = cx * a + cy * b + cz * c, d = cx * cx + cy * cy + cz * cz - R * R, D = q * q - A * d; if ( d > 0 ) return 0; return D > 0 ? Math.min( ( - q + Math.sqrt( D ) ) / A, ( R - Math.hypot( cx, cy, cz ) ) * 2.4 ) : 0; }

	// ---- patterns: distance inside the nearest hem
	top( X ) {

		const { P, n, arm, head, A, j, male } = this, F = new Float32Array( n ), collar = new Float32Array( n ), sh = j( 'upperarm01.L' ), nA = j( 'neck01' ), nB = j( 'neck03' ), wl = this.waist; let d = [ 0, 1, 2 ].map( ( c ) => nB[ c ] - nA[ c ] - ( c === 2 ? 0.004 : 0 ) ), l = Math.hypot( ...d ); d = d.map( ( v ) => v / l );
		const [ up, tip ] = { crew: male ? [ - 0.10, 0.30 ] : [ 0.05, 0.24 ], scoop: [ - 0.62, 0.42 ], mock: [ 0.52, 0.02 ], hood: [ 0.16, 0.34 ] }[ X.neck ], e = [ d[ 0 ], d[ 1 ], d[ 2 ] + tip ], m = Math.hypot( ...e ), at = [ 0, 1, 2 ].map( ( c ) => nA[ c ] + ( nB[ c ] - nA[ c ] ) * up );
		const h = Math.max( wl - 0.058 - ( X.long ?? 0 ) + ( X.rib ? 0.004 : 0 ), this.bound && X.bind && ! X.open ? wl - 0.034 : this.j( 'upperleg01.L' )[ 1 ] - 0.030 ), lined = X.bind && ! male, na = X.cut === 'tank' && ! lined ? [ 0.95, - 0.31 ] : [ 0.985, - 0.17 ], nl = Math.hypot( ...na ), out = lined ? 0.020 : X.bind ? 0.036 : X.cut === 'tank' ? 0.036 : 0.004, pit = sh[ 1 ] - ( lined ? 0.078 : X.bind ? 0.100 : X.cut === 'tank' ? 0.120 : 0.092 ), cuff = ( X.sleeve ?? 0 ) * A.len;
		for ( let r = 0; r < n; r ++ ) {

			const x = Math.abs( P[ r * 3 ] ), y = P[ r * 3 + 1 ], z = P[ r * 3 + 2 ], a = arm[ r ], c = collar[ r ] = head[ r ] > 0.6 ? - 0.05 : ( ( at[ 0 ] - P[ r * 3 ] ) * e[ 0 ] + ( at[ 1 ] - y ) * e[ 1 ] + ( at[ 2 ] - z ) * e[ 2 ] ) / m + ( X.neck === 'scoop' ? 0.5 * ( x - 0.050 + Math.hypot( x - 0.050, 0.030 ) ) : 0 ); let f = c;
			if ( X.cut ) { const plane = ( ( sh[ 0 ] - na[ 0 ] / nl * out - x ) * na[ 0 ] + ( sh[ 1 ] - na[ 1 ] / nl * out - y ) * na[ 1 ] ) / nl, hole = Math.min( - smin( - plane, - ( pit - y ), 0.05 ), ( ( X.bind ? 0.85 : 0.5 ) - this.armS[ r ] ) * 0.12 ); f = a > 0.85 ? - 0.02 : smin( f, hole, 0.012 ); } else f = Math.min( f, a > 0.02 ? cuff - A.t[ r ] : 1 );
			F[ r ] = smin( f, a > 0.3 || X.open ? 0.2 : y - h, 0.006 );

		}
		return { F: this.true( F ), collar: this.true( collar ), hem: h, cuff };

	}
	bottom( X ) { const { P, n, arm, L, male } = this, F = new Float32Array( n ), band = new Float32Array( n ), hem = X.leg * L.len, hip = this.j( 'upperleg01.L' )[ 1 ], ky = this.j( 'lowerleg01.L' )[ 1 ], ay = this.j( 'foot.L' )[ 1 ], t0 = hip - ky, y0 = hem < t0 ? hip - hem : ky - ( hem - t0 ) / ( L.len - t0 ) * ( ky - ay ); for ( let r = 0; r < n; r ++ ) { const y = P[ r * 3 + 1 ]; band[ r ] = arm[ r ] > 0.3 ? - 0.05 : this.waist - ( male ? 0 : 0.010 * Math.cos( Math.atan2( P[ r * 3 ], P[ r * 3 + 2 ] ) ) ) - y; F[ r ] = Math.min( band[ r ], y - y0 ); } return { F, collar: band, hem: y0 }; }
	socks( X ) { const { P, n } = this, F = new Float32Array( n ), y0 = this.j( 'foot.L' )[ 1 ] + X.up; for ( let r = 0; r < n; r ++ ) F[ r ] = this.foot[ r ] > 0.4 ? Math.min( y0 - P[ r * 3 + 1 ], this.over ? 0.008 - this.over[ r ] : 1 ) : - 0.05; return { F, collar: new Float32Array( n ).fill( 0.2 ), hem: y0 }; }

	// ---- fits: how far the cloth stands off the skin
	fitTop( X, c, loose ) {

		const { Q: P, n, arm, A } = this, off = new Float32Array( n ), base = this.bridge( X.ease ? 34 : X.bind ? 40 : 18 ), ease = X.ease * loose, thick = { fleece: 0.0062, heavy: 0.0056, nylon: 0.0046 }[ X.fab ] ?? ( X.ease ? 0.0046 : 0.0026 ), sh = this.j( 'upperarm01.L' ), nk = this.j( 'neck01' ); const under = this.under;
		const rad = new Float32Array( n ), ang = new Float32Array( n ), Y = new Float32Array( n ); for ( let r = 0; r < n; r ++ ) { const x = P[ r * 3 ], y = Y[ r ] = P[ r * 3 + 1 ], z = P[ r * 3 + 2 ] - this.axis( y ); rad[ r ] = Math.hypot( x, z ); ang[ r ] = Math.atan2( x, z ); }
		const y0 = c.hem - 0.03, y1 = sh[ 1 ] - 0.06, trunk = ease && this.hang( ( r ) => this.on[ r ] && arm[ r ] < 0.3 && Y[ r ] < y1 && Y[ r ] > y0, Y, ang, rad, y0, y1, true, 0.16 ), sleeve = ease && X.sleeve && this.hang( ( r ) => arm[ r ] > 0.6 && A.t[ r ] > 0.05, A.t, A.ang, A.rad, 0.05, A.len, false, X.sleeve > 0.7 ? 0.075 : 0.05 );
		for ( let r = 0; r < n; r ++ ) {

			const o = base[ r ] + thick, x = P[ r * 3 ], y = Y[ r ], z = P[ r * 3 + 2 ]; let a = o, b = o; if ( ! ease ) { off[ r ] = o; continue; }
			if ( arm[ r ] < 0.95 ) { const down = ss( y1 + 0.075, y1 - 0.07, y ), rib = X.rib ? ss( X.rib + 0.035, X.rib - 0.012, y - c.hem ) : 0, puff = X.rib ? 0.010 * Math.exp( - ( ( ( y - c.hem - X.rib - 0.022 ) / 0.026 ) ** 2 ) ) * loose : 0; a = Math.max( o + ease * 0.16 * ss( 0, 0.08, c.collar[ r ] ), down ? mix( o, this.reach( r, x, 0, z - this.axis( y ), trunk( Math.min( y, y1 - 0.01 ), ang[ r ] ) * mix( 1, 0.985, rib ) + ease * mix( 0.62, 0.10, rib ) + puff ), down * mix( 1, 0.62, rib ) ) : 0 ); }
			if ( sleeve && arm[ r ] > 0.05 ) { const t = A.t[ r ], g = c.cuff - t, rib = X.rib || X.sleeve > 0.94 && X.fab !== 'knit' && ease > 0.014 ? ss( 0.075, 0.035, g ) : 0, lie = ss( 0.75, - 0.35, this.N[ r * 3 + 1 ] ), w = mix( ease * mix( 0.10, 1, lie ) * mix( 0.80, X.sleeve > 0.7 ? 0.58 : 1, ss( 0.05, 0.4, t ) ), 0.0015, rib ) + ( rib < 1 ? 0.007 * Math.exp( - ( ( ( g - 0.085 ) / 0.030 ) ** 2 ) ) * ( X.rib ? 1 : 0 ) * loose : 0 ), R = mix( A.rad[ r ], sleeve( Math.max( t, 0.06 ), A.ang[ r ] ), ( 1 - rib ) * mix( 0.25, 1, lie ) ); b = Math.max( o, this.reach( r, A.dir[ r * 3 ] * A.rad[ r ] * ( x < 0 ? - 1 : 1 ), A.dir[ r * 3 + 1 ] * A.rad[ r ], A.dir[ r * 3 + 2 ] * A.rad[ r ], R + w + thick ) ); }
			off[ r ] = mix( a, b, ss( 0.25, 0.85, arm[ r ] ) );
			if ( X.neck === 'hood' && arm[ r ] < 0.5 ) { // the hood lies folded on the back of the neck and shoulders

				const q = Math.abs( Math.atan2( x, z - nk[ 2 ] - 0.01 ) ), back = ss( 0.9, 2.3, q ), v = ( y - nk[ 1 ] + 0.012 ) / 0.040, low = ( y - nk[ 1 ] + 0.035 ) / 0.050; off[ r ] += back * ( 0.022 * Math.exp( - v * v ) + 0.026 * Math.exp( - low * low * ( low > 0 ? 0.6 : 1.3 ) ) * ss( 0.125, 0.045, Math.abs( x ) ) ) + ( 1 - back ) * 0.013 * Math.exp( - v * v ) * ss( 0, 0.02, c.collar[ r ] );

			}

		}
		let s = this.smooth( off, ease ? 9 : 3 ); for ( let r = 0; r < n; r ++ ) { s[ r ] = clamp( s[ r ], Math.min( thick, off[ r ] ), 0.085 ); if ( under ) s[ r ] = Math.max( s[ r ], under[ r ] + 0.0022 ); if ( X.bind ) s[ r ] = mix( s[ r ], Math.max( s[ r ], this.clear( r ) + 0.0022 ), ss( 0.034, 0.012, c.F[ r ] ) ); } return { off: s, thick };

	}
	fitBottom( X, c, loose ) {

		const { Q: P, n, L } = this, off = new Float32Array( n ), base = this.bridge( X.ease || X.bind || ! this.male ? 40 : 16 ), ease = X.ease * loose, thick = { fleece: 0.0060, heavy: 0.0060, nylon: 0.0046, mesh: 0.0050 }[ X.fab ] ?? 0.0027, hip = this.j( 'upperleg01.L' ), kn = this.j( 'lowerleg01.L' ), an = this.j( 'foot.L' ), crotch = hip[ 1 ] - 0.075, wl = this.waist;
		const Y = Float32Array.from( { length: n }, ( _, r ) => P[ r * 3 + 1 ] ), rad = new Float32Array( n ), ang = new Float32Array( n ); for ( let r = 0; r < n; r ++ ) { const x = P[ r * 3 ], z = P[ r * 3 + 2 ] - this.axis( Y[ r ] ); rad[ r ] = Math.hypot( x, z ); ang[ r ] = Math.atan2( x, z ); }
		// each leg hangs from the widest part of the seat and thigh; the axis runs down the middle of the leg
		const ax = ( y ) => { const t = y > kn[ 1 ] ? ( hip[ 1 ] - y ) / ( hip[ 1 ] - kn[ 1 ] ) : 1, u = y > kn[ 1 ] ? 0 : ( kn[ 1 ] - y ) / ( kn[ 1 ] - an[ 1 ] ); return [ mix( mix( hip[ 0 ], kn[ 0 ], t ), an[ 0 ], clamp( u, 0, 1 ) ), mix( mix( hip[ 2 ], kn[ 2 ], t ), an[ 2 ], clamp( u, 0, 1 ) ) ]; }, lr = new Float32Array( n ), la = new Float32Array( n ); for ( let r = 0; r < n; r ++ ) { const [ a, b ] = ax( Y[ r ] ), x = Math.abs( P[ r * 3 ] ) - a, z = P[ r * 3 + 2 ] - b; lr[ r ] = Math.hypot( x, z ); la[ r ] = Math.atan2( x, z ); }
		const leg = this.hang( ( r ) => this.on[ r ] && this.arm[ r ] < 0.3 && Y[ r ] < hip[ 1 ] - 0.02 && Y[ r ] > an[ 1 ], Y, la, lr, an[ 1 ], hip[ 1 ] - 0.02, true, X.taper > 0 ? 0.10 + 0.10 * X.taper : 0.06 );
		for ( let r = 0; r < n; r ++ ) {

			const o = base[ r ] + thick, y = Y[ r ]; off[ r ] = o; if ( ! ease && ! X.flare || this.arm[ r ] > 0.3 ) continue; const g = y - c.hem, x = Math.abs( P[ r * 3 ] ), [ a, b ] = ax( y ), low = ss( hip[ 1 ] + 0.01, crotch - 0.02, y ), t = clamp( ( hip[ 1 ] - y ) / ( hip[ 1 ] - an[ 1 ] ), 0, 1 );
			const seat = o + ease * 0.30 * ss( 0.02, 0.13, wl - y ), drape = mix( 0.35, 1, ss( hip[ 1 ] + 0.02, hip[ 1 ] - 0.20, y ) ); let w = 0; if ( low ) {

				if ( X.flare ) { const k = ss( kn[ 1 ] - 0.02, an[ 1 ], y ); w = Math.max( o, this.reach( r, x === 0 ? 0 : ( x - a ) * Math.sign( P[ r * 3 ] ), 0, P[ r * 3 + 2 ] - b, mix( lr[ r ], 0.058 + X.flare, k ) + thick ) * ss( 0, 0.12, k ) ); }
				else { const rib = X.rib ? ss( X.rib + 0.03, X.rib - 0.008, g ) : 0, R = mix( leg( Math.min( y, hip[ 1 ] - 0.03 ), la[ r ] ) * ( 1 - 0.18 * ( X.taper ?? 0 ) * t ), lr[ r ], rib ), e = mix( drape * ease * ( 1 - 0.45 * Math.max( 0, X.taper ?? 0 ) * t - 0.35 * Math.min( 0, X.taper ?? 0 ) * t ), 0.002, rib ) + ( X.rib ? 0.013 * Math.exp( - ( ( ( g - X.rib - 0.022 ) / 0.028 ) ** 2 ) ) * loose : 0 ); w = Math.max( o, this.reach( r, ( x - a ) * Math.sign( P[ r * 3 ] || 1 ), 0, P[ r * 3 + 2 ] - b, R + e + thick ) ); }
				const nx = this.M[ r * 3 ] * Math.sign( P[ r * 3 ] || 1 ); if ( nx < - 0.05 ) w = Math.min( w, Math.max( Math.min( o, 0.004 ), ( x - 0.0035 ) / - nx ) ); // the two legs meet in the middle, not inside each other

			} off[ r ] = mix( seat, w, low );

		}
		const s = this.smooth( off, 5 ); for ( let r = 0; r < n; r ++ ) { s[ r ] = clamp( s[ r ], Math.min( thick, off[ r ] ), 0.085 ); if ( X.bind ) s[ r ] = mix( s[ r ], Math.max( s[ r ], this.clear( r ) + 0.0022 ), ss( 0.034, 0.012, c.F[ r ] ) ); const nx = this.M[ r * 3 ] * Math.sign( P[ r * 3 ] || 1 ), x = Math.abs( P[ r * 3 ] ); if ( nx < - 0.05 && Y[ r ] < crotch ) s[ r ] = Math.min( s[ r ], Math.max( 0.0022, ( x - 0.002 ) / - nx ) ); if ( this.over && this.tuck ) s[ r ] = Math.max( s[ r ], this.over[ r ] + 0.0016 ); else if ( this.over ) s[ r ] = Math.min( s[ r ], Math.max( 0.0014, mix( 0.085, this.over[ r ] - 0.003, ss( - 0.006, 0.012, this.overF[ r ] ) ) ) ); } return { off: s, thick };

	}

	/** One garment as arrays ready for the graphics card. Vertices are rows of the editor. */
	sew( X, c, { off, thick } ) {

		const { P, Q, M, n, tri } = this, F = c.F, use = new Int32Array( n ).fill( - 1 ), rows = [], turn = [], twin = new Map(), ix = [], keep = - 0.016, hipY = this.j( 'upperleg01.L' )[ 1 ], zone = [], ang = ( r, arm ) => arm ? this.A.ang[ r ] : c.kind === 'bottom' ? this.L.ang[ r ] : Math.atan2( P[ r * 3 ], P[ r * 3 + 2 ] - this.axis( P[ r * 3 + 1 ] ) ); for ( let i = 0; i < tri.length; i += 3 ) { const a = tri[ i ], b = tri[ i + 1 ], d = tri[ i + 2 ]; if ( F[ a ] < keep && F[ b ] < keep && F[ d ] < keep || F[ a ] < - 0.045 || F[ b ] < - 0.045 || F[ d ] < - 0.045 ) continue; const z = c.kind === 'top' && this.armS[ a ] + this.armS[ b ] + this.armS[ d ] > 1.5 ? 1 : c.kind === 'bottom' && P[ a * 3 + 1 ] + P[ b * 3 + 1 ] + P[ d * 3 + 1 ] < hipY * 3 ? 2 : 0, arm = z === 1, w = [ ang( a, arm ), ang( b, arm ), ang( d, arm ) ], over = Math.max( ...w ) - Math.min( ...w ) > Math.PI; [ a, b, d ].forEach( ( r, k ) => { const up = over && w[ k ] < 0, id = r * 8 + z * 2 + ( up ? 1 : 0 ); let j = twin.get( id ); if ( j === undefined ) { twin.set( id, j = rows.length ); rows.push( r ); turn.push( up ? 6.2831853 : 0 ); zone.push( z ); if ( use[ r ] < 0 ) use[ r ] = j; } ix.push( j ); } ); }
		const m = rows.length, p = new Float32Array( m * 3 ), nn = new Float32Array( m * 3 ), f = new Float32Array( m * 4 ), panel = new Float32Array( m * 4 ), ao = new Float32Array( m ), si = new Uint16Array( m * 4 ), sw = new Float32Array( m * 4 );
		rows.forEach( ( r, i ) => { for ( let k = 0; k < 3; k ++ ) p[ i * 3 + k ] = Q[ r * 3 + k ] + M[ r * 3 + k ] * off[ r ]; const y = P[ r * 3 + 1 ], arm = zone[ i ] === 1; f.set( [ F[ r ] * ( X.bind ? 1.7 : 1 ), c.seam?.( r ) ?? 1, c.collar[ r ], y - c.hem ], i * 4 ); panel.set( [ arm ? this.A.t[ r ] : y, zone[ i ], clamp( ( off[ r ] - thick ) / 0.02, 0, 1 ) * ( c.kind === 'top' ? clamp( Math.abs( this.armS[ r ] - 0.5 ) * 5 - 0.5, 0, 1 ) : clamp( Math.abs( y - hipY ) * 25 - 0.2, 0, 1 ) ), ang( r, arm ) + turn[ i ] ], i * 4 ); ao[ i ] = this.shade[ r ]; for ( let k = 0; k < 4; k ++ ) { si[ i * 4 + k ] = this.si[ r * 4 + k ]; sw[ i * 4 + k ] = this.sw[ r * 4 + k ]; } } );
		for ( let i = 0; i < ix.length; i += 3 ) { const [ a, b, d ] = [ ix[ i ] * 3, ix[ i + 1 ] * 3, ix[ i + 2 ] * 3 ], ux = p[ b ] - p[ a ], uy = p[ b + 1 ] - p[ a + 1 ], uz = p[ b + 2 ] - p[ a + 2 ], vx = p[ d ] - p[ a ], vy = p[ d + 1 ] - p[ a + 1 ], vz = p[ d + 2 ] - p[ a + 2 ], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for ( const q of [ a, b, d ].map( ( v ) => use[ rows[ v / 3 ] ] * 3 ) ) { nn[ q ] += x; nn[ q + 1 ] += y; nn[ q + 2 ] += z; } } for ( let i = 0; i < nn.length; i += 3 ) { const l = Math.hypot( nn[ i ], nn[ i + 1 ], nn[ i + 2 ] ) || 1; nn[ i ] /= l; nn[ i + 1 ] /= l; nn[ i + 2 ] /= l; } rows.forEach( ( r, j ) => { for ( let k = 0; k < 3; k ++ ) nn[ j * 3 + k ] = nn[ use[ r ] * 3 + k ]; } );
		return { map: Uint32Array.from( rows ), index: ix, position: p, normal: nn, field: f, panel, ao, skinIndex: si, skinWeight: sw, thick, off: Float32Array.from( rows, ( r ) => off[ r ] ), loose: X.ease ? 1.15 : 0.45, F, all: off, soft: this.soft };

	}
	/** A bound edge lies on the skin. The fitted top and shorts hang from the same thing, so that one never comes through the other. */
	edges( whole ) { const a = this.top( { ...TOPS.fitted, open: true } ).F, b = this.bottom( BOTTOMS.fitshort ), P = this.P; return this.smooth( whole.map( ( v, r ) => v * ss( 0.004, 0.045, a[ r ] ) * ss( 0.004, 0.045, P[ r * 3 + 1 ] - b.hem ) ), 2 ); }
	/** A garment has the holes it was cut with and no others: a few points left out in the middle of the cloth are filled. */
	whole( F ) { const { off, to } = this.g, seen = new Uint8Array( this.n ); for ( let r = 0; r < this.n; r ++ ) { if ( F[ r ] >= 0 || seen[ r ] || ! this.on[ r ] ) continue; const got = [ r ]; seen[ r ] = 1; for ( let k = 0; k < got.length; k ++ ) for ( let e = off[ got[ k ] ]; e < off[ got[ k ] + 1 ]; e ++ ) { const q = to[ e ]; if ( F[ q ] < 0 && ! seen[ q ] ) { seen[ q ] = 1; got.push( q ); } } if ( got.length < 40 ) for ( const q of got ) { F[ q ] = 0.012; this.filled = ( this.filled ?? 0 ) + 1; } } }
	/** Cut one slot. fit: 0.4 close to the body, 1 as meant, 1.6 roomy. */
	cut( slot, key, fit = 1 ) {

		const X = RACKS[ slot ][ key ], { P, A, L } = this, hip = this.j( 'upperleg01.L' )[ 1 ], ky = this.j( 'lowerleg01.L' )[ 1 ]; let c, f; const whole = this.soft, bound = () => { if ( X.bind ) this.hangs( this.closed ??= this.edges( whole ) ); };
		if ( slot === 'topCut' ) { c = this.top( X ); c.kind = 'top'; this.whole( c.F ); /* no pinholes */ c.seam = X.bind ? () => 1 : X.cut ? ( r ) => this.arm[ r ] > 0.4 ? 1 : Math.abs( P[ r * 3 + 2 ] - this.axis( P[ r * 3 + 1 ] ) ) * 0.9 + 0.0001 : ( r ) => ( this.armS[ r ] - ( X.ease > 0.02 ? 0.8 : 0.45 ) ) * 0.1; bound(); f = this.fitTop( X, c, X.ease ? fit : 1 ); }
		else if ( slot === 'bottomCut' ) { c = this.bottom( X ); c.kind = 'bottom'; c.seam = ( r ) => ( L.ang[ r ] - 1.5 + ( X.ease ? 0 : 0.6 * ss( hip, ky, P[ r * 3 + 1 ] ) ) ) * 0.08; bound(); f = this.fitBottom( X, c, X.ease ? fit : 1 ); }
		else { c = this.socks( X ); c.kind = 'socks'; const b = this.bridge( 10 ), o = Float32Array.from( b, ( v, r ) => v + 0.003 + ( X.ease ? X.ease * ( 0.55 + 0.45 * Math.sin( ( P[ r * 3 + 1 ] - c.hem ) * 260 ) ) * ss( - 0.004, 0.03, c.hem - P[ r * 3 + 1 ] ) * ss( 0.14, 0.09, c.hem - P[ r * 3 + 1 ] ) : 0 ) ); f = { off: o, thick: 0.0026 }; }
		const out = this.sew( X, c, f ); if ( X.bind ) this.hangs( whole ); return out;

	}

}
