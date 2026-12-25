// The hand on a bar. Fingers lie side by side and close joint by joint until their own flesh meets the bar; the thumb is then placed
// against the bar and the fingers. Everything is worked out in the hand's rest frame (a: index to little finger, d: wrist to knuckles,
// n: out of the palm, k: the axis the fingers flex about) for the left hand and mirrored to the right.
import * as THREE from 'three';
import { axisQ } from './pose.js';

const V = ( x = 0, y = 0, z = 0 ) => new THREE.Vector3( x, y, z ), Q = () => new THREE.Quaternion(), rad = Math.PI / 180, clamp = THREE.MathUtils.clamp;

export const PALM = 0.125; // how far the bar's surface sits from the bones of the palm, as a share of hand length

/** Where the thumb goes. Definitions: US Army ATP 7-22.02, paragraphs 2-14, 2-15 and 2-19. */
export const THUMBS = {
	around: { label: 'Around (closed)', note: 'Thumb wraps the bar opposite to the fingers and overlaps them. The default on every lift.' },
	hook: { label: 'Hook', note: 'Thumb wraps first and the fingers hold it down. For heavy pulls from the floor.' },
	same: { label: 'Same side (open)', note: 'Thumb rests beside the index finger. Only where the bar cannot roll out of the hand; not for free weights overhead or above the body.' },
};

const LIMIT = [ 90, 105, 75 ]; // finger joint flexion that is comfortable under load: knuckle, middle, end joint

/** Half thickness and width of every finger segment, read off the skin as edited. Metres. */
export function fingerSizes( human ) {

	const P = human.pose, g = human.meshes.body.geometry, pos = g.attributes.position, H = {};
	const list = human.fingerVerts ??= ( () => { const si = g.attributes.skinIndex, sw = g.attributes.skinWeight, by = {}; for ( let k = 1; k <= 5; k ++ ) for ( let j = 1; j <= 3; j ++ ) by[ P.ix[ `finger${ k }-${ j }.L` ] ] = `${ k }-${ j }`; const o = {}; for ( let i = 0; i < pos.count; i ++ ) for ( let c = 0; c < 4; c ++ ) { const n = by[ si.getComponent( i, c ) ]; if ( n && sw.getComponent( i, c ) > 0.5 ) ( o[ n ] ??= [] ).push( i ); } return o; } )();
	const a = P.r( 'finger5-1.L' ).clone().sub( P.r( 'finger2-1.L' ) ).normalize(), v = V();
	for ( const [ n, ids ] of Object.entries( list ) ) {

		const [ k, j ] = n.split( '-' ).map( Number ), A = P.r( `finger${ k }-${ j }.L` ), d = j < 3 ? P.r( `finger${ k }-${ j + 1 }.L` ).clone().sub( A ) : A.clone().sub( P.r( `finger${ k }-2.L` ) ).multiplyScalar( 0.85 ), L = d.length(); d.normalize();
		const s = a.clone().addScaledVector( d, - a.dot( d ) ).normalize(), t = d.clone().cross( s ); let x0 = 1, x1 = - 1, y0 = 1, y1 = - 1;
		for ( const i of ids ) { v.fromBufferAttribute( pos, i ).sub( A ); const q = v.dot( d ) / L; if ( q < 0.25 || q > 0.75 ) continue; const x = v.dot( s ), y = v.dot( t ); x0 = Math.min( x0, x ); x1 = Math.max( x1, x ); y0 = Math.min( y0, y ); y1 = Math.max( y1, y ); }
		H[ n ] = { w: x1 - x0, t: y1 - y0 };

	}
	return H;

}

const segPoint = ( p, a, b, out ) => { const d = V().subVectors( b, a ), t = clamp( V().subVectors( p, a ).dot( d ) / d.lengthSq(), 0, 1 ); return out.copy( a ).addScaledVector( d, t ); };

/**
 * @param H hand frame { w: wrist, a, d, n, k, len } (left, rest pose), S fingerSizes(), bar radius, where the bar crosses the palm, thumb style, slant: degrees the bar turns from straight across the palm, towards the fingers at the little finger's end
 * @returns { fingers: { 1..5: [ q1, q2, q3 ] }, meta: { 1..4: q }, flex, report }
 */
export function closeHand( P, H, S, { barR, palm, thumb = 'around', open = 0, slant = 0 } ) {

	const r = ( n ) => P.r( `${ n }.L` ), w = r( 'wrist' ), lat = ( p ) => p.dot( H.a ), flexQ = ( deg ) => axisQ( H.k.x, H.k.y, H.k.z, deg );
	const bar = w.clone().addScaledVector( H.d, H.len * palm ).addScaledVector( H.n, barR + H.len * PALM ), v = V();
	const axis = H.a.clone().multiplyScalar( Math.cos( slant * rad ) ).addScaledVector( H.d, Math.sin( slant * rad ) ); // a bar that crosses the palm at a slant lies nearer the wrist at one end
	const toBar = ( p ) => { v.copy( p ).sub( bar ); return v.addScaledVector( axis, - v.dot( axis ) ).length() - barR; }, barAt = ( p ) => bar.clone().addScaledVector( axis, axis.dot( p.clone().sub( bar ) ) );
	const yaw = ( seg, want ) => { const p = seg.clone().addScaledVector( H.n, - seg.dot( H.n ) ), L = p.length(), x = clamp( want / L, - 0.5, 0.5 ); return Q().setFromUnitVectors( p.normalize(), H.a.clone().multiplyScalar( x ).addScaledVector( H.d, Math.sqrt( 1 - x * x ) ) ); };

	// ---- side by side: centre lines one finger width apart, the whole row placed so that nobody has to bend sideways much
	const row = ( j ) => { const x = { 2: 0 }; for ( let k = 3; k <= 5; k ++ ) x[ k ] = x[ k - 1 ] + ( S[ `${ k - 1 }-${ j }` ].w + S[ `${ k }-${ j }` ].w ) / 2 * 0.97; return x; };
	const meta = {}, knuckle = {}, mid = row( 2 ), end = row( 3 ), F = [ 2, 3, 4, 5 ], lift = { 2: 0, 3: 0, 4: 2, 5: 5 }; // ring and little side cup round the bar
	const shift = F.reduce( ( s, k ) => s + lat( r( `finger${ k }-1` ) ) - mid[ k ], 0 ) / 4;
	for ( const k of F ) { const m = r( `metacarpal${ k - 1 }` ), seg = r( `finger${ k }-1` ).clone().sub( m ), miss = mid[ k ] + shift - lat( r( `finger${ k }-1` ) ), part = clamp( miss * 0.45, - 0.006, 0.006 ); meta[ k - 1 ] = flexQ( lift[ k ] ).multiply( yaw( seg, lat( seg ) + part ) ); knuckle[ k ] = m.clone().add( seg.applyQuaternion( meta[ k - 1 ] ) ); }
	const shift2 = shift + mid[ 3 ] + mid[ 4 ] - end[ 3 ] - end[ 4 ] - ( mid[ 3 ] + mid[ 4 ] - end[ 3 ] - end[ 4 ] ) / 2;

	const caps = [], fingers = {}, flex = {}, joints = {}; // capsules: what the thumb must not enter
	const wrapFinger = ( k, solids ) => {

		const at = knuckle[ k ].clone(), J = [ at.clone() ], ang = [], Y = []; let F0 = lift[ k ], prev = meta[ k - 1 ];
		const p = [ 1, 2, 3 ].map( ( n ) => r( `finger${ k }-${ n }` ) ); p.push( p[ 2 ].clone().addScaledVector( p[ 2 ].clone().sub( p[ 1 ] ), 0.85 ) ); const goal = [ mid[ k ] + shift, ( mid[ k ] + shift + end[ k ] + shift2 ) / 2, end[ k ] + shift2 ], q = [];
		for ( let n = 0; n < 3; n ++ ) {

			const seg = p[ n + 1 ].clone().sub( p[ n ] ), y = Y[ n ] = yaw( seg, goal[ n ] - lat( at ) ), s = seg.applyQuaternion( y ), flesh = S[ `${ k }-${ Math.min( n + 2, 3 ) }` ].t / 2 * 0.97; let best = 0, from = 0;
			const hit = ( x ) => { if ( toBar( x ) < flesh ) return true; for ( const c of solids ) if ( segPoint( x, c.a, c.b, V() ).distanceTo( x ) < c.r + flesh * 0.9 ) return true; return false; };
			if ( n === 0 ) while ( from > - 28 && hit( s.clone().applyQuaternion( flexQ( F0 + from ) ).add( at ) ) ) from -= 1; best = from; // a short finger opens at the knuckle to clear the bar
			for ( let a = from; a <= LIMIT[ n ]; a += 1 ) { const e = s.clone().applyQuaternion( flexQ( F0 + a ) ).add( at ); if ( hit( e ) ) break; best = a; }
			best *= 1 - open; ang[ n ] = best; F0 += best; const w1 = flexQ( F0 ).multiply( y ); q[ n ] = prev.clone().invert().multiply( w1 ); prev = w1; at.add( s.applyQuaternion( flexQ( F0 ) ) ); J.push( at.clone() );

		}
		fingers[ k ] = q; flex[ k ] = ang; joints[ k ] = J; for ( let n = 0; n < 3; n ++ ) caps.push( { a: J[ n ], b: J[ n + 1 ], r: S[ `${ k }-${ n + 1 }` ].t / 2 * ( n ? 0.95 : 0.85 ), k } );

	};

	// ---- thumb: three joints, five angles, found by descent on contact, reach and comfort
	const T = [ 1, 2, 3 ].map( ( n ) => r( `finger1-${ n }` ) ); T.push( T[ 2 ].clone().addScaledVector( T[ 2 ].clone().sub( T[ 1 ] ), 0.85 ) );
	const dir = T[ 3 ].clone().sub( T[ 2 ] ).normalize(), pad0 = H.a.clone().addScaledVector( dir, - H.a.dot( dir ) ).normalize(), bend = dir.clone().cross( pad0 ).normalize(), seg = [ 0, 1, 2 ].map( ( n ) => T[ n + 1 ].clone().sub( T[ n ] ) ), tr = [ S[ '1-2' ].w * 0.42, S[ '1-2' ].w * 0.40, S[ '1-3' ].w * 0.5 ];
	const palmN = bar.dot( H.n ) - barR - H.len * 0.03;
	const pose = ( x ) => { const L = Math.hypot( x[ 0 ], x[ 1 ], x[ 2 ] ), q1 = L < 1e-6 ? Q() : axisQ( H.a.x * x[ 0 ] + H.d.x * x[ 1 ] + H.n.x * x[ 2 ], H.a.y * x[ 0 ] + H.d.y * x[ 1 ] + H.n.y * x[ 2 ], H.a.z * x[ 0 ] + H.d.z * x[ 1 ] + H.n.z * x[ 2 ], L ), b = ( a ) => axisQ( bend.x, bend.y, bend.z, a ), l2 = b( x[ 3 ] ), l3 = b( x[ 4 ] ), q2 = q1.clone().multiply( l2 ), q3 = q2.clone().multiply( l3 ), p1 = T[ 0 ].clone().add( seg[ 0 ].clone().applyQuaternion( q1 ) ), p2 = p1.clone().add( seg[ 1 ].clone().applyQuaternion( q2 ) ), p3 = p2.clone().add( seg[ 2 ].clone().applyQuaternion( q3 ) ); return { q: [ q1, l2, l3 ], p: [ T[ 0 ], p1, p2, p3 ], pad: pad0.clone().applyQuaternion( q3 ) }; };
	const solveThumb = ( style, solids ) => {

		const tipLat = style === 'same' ? knuckle[ 2 ].dot( H.a ) - ( S[ '2-1' ].w * 0.45 + tr[ 2 ] ) : style === 'hook' ? ( mid[ 2 ] + mid[ 3 ] ) / 2 + shift : ( mid[ 2 ] * 0.45 + mid[ 3 ] * 0.55 ) + shift, m = V(), c = V();
		const cost = ( x ) => {

			const t = pose( x ); let e = 0, touch = 1;
			for ( let n = 0; n < 3; n ++ ) for ( const f of n ? [ 0.35, 0.7, 1 ] : [ 0.7, 1 ] ) {

				m.copy( t.p[ n ] ).lerp( t.p[ n + 1 ], f ); let g = toBar( m ) - tr[ n ];
				if ( n > 0 ) for ( const s of solids ) g = Math.min( g, segPoint( m, s.a, s.b, c ).distanceTo( m ) - s.r - tr[ n ] );
				if ( g < 0 ) e += ( g * 1000 ) ** 2 * 2; if ( n === 2 && f > 0.5 ) touch = Math.min( touch, g );

			}
			e += ( Math.max( 0, touch ) * 1000 ) ** 2 * 1.2; // the pad rests on something
			const tip = t.p[ 3 ], mid2 = m.copy( t.p[ 2 ] ).lerp( tip, 0.6 ); e += ( ( mid2.dot( H.a ) - tipLat ) * 1000 ) ** 2 * ( style === 'same' ? 1 : 0.25 );
			const up = ( mid2.dot( H.n ) - bar.dot( H.n ) ) * 1000, along = ( mid2.dot( H.d ) - barAt( mid2 ).dot( H.d ) ) * 1000;
			if ( style === 'same' ) { e += Math.max( 0, up + 2 ) ** 2 * 0.4 + Math.max( 0, 6 - along ) ** 2 * 0.4; } else e += Math.max( 0, barR * 700 - up ) ** 2 * 0.5 + ( Math.max( 0, - along - 2 ) ** 2 + Math.max( 0, along - barR * 1000 ) ** 2 ) * 0.4;
			c.copy( bar ).sub( mid2 ); c.addScaledVector( axis, - c.dot( axis ) ).normalize(); e += ( 1 - t.pad.dot( c ) ) * 160; // pad, not side or nail
			for ( const n of [ 1, 2 ] ) { const under = ( palmN * 0 + t.p[ n ].dot( H.n ) - w.dot( H.n ) ) * 1000; if ( under < - 6 ) e += ( under + 6 ) ** 2; }
			e += ( x[ 0 ] ** 2 + x[ 1 ] ** 2 + x[ 2 ] ** 2 ) * 0.012 + x[ 3 ] ** 2 * 0.004 + x[ 4 ] ** 2 * 0.002;
			e += Math.max( 0, - x[ 3 ] - 5 ) ** 2 + Math.max( 0, x[ 3 ] - 55 ) ** 2 + Math.max( 0, - x[ 4 ] - 8 ) ** 2 + Math.max( 0, x[ 4 ] - 75 ) ** 2 + Math.max( 0, Math.hypot( x[ 0 ], x[ 1 ], x[ 2 ] ) - 75 ) ** 2; return e;

		};
		let best = null, bv = 1e9; let seed = 7; const rnd = () => ( seed = ( seed * 16807 ) % 2147483647 ) / 2147483647 * 2 - 1;
		for ( const s0 of [ [ 0, 0, 0, 10, 15 ], [ 30, 20, 0, 15, 20 ], [ - 30, 20, 10, 15, 20 ], [ 0, 45, 20, 20, 25 ], [ 0, - 45, 0, 15, 25 ], [ 30, 45, 40, 15, 25 ], [ - 30, 45, 40, 15, 25 ], [ 0, 30, - 40, 15, 25 ] ] ) {

			let x = s0.slice(), f = cost( x ), step = 22; for ( let n = 0; n < 260; n ++ ) { const y = x.map( ( u ) => u + rnd() * step ), g = cost( y ); if ( g < f ) { x = y; f = g; step *= 1.15; } else step *= 0.978; step = clamp( step, 0.4, 30 ); } if ( f < bv ) { bv = f; best = x; }

		}
		for ( let n = 0, step = 6; n < 500; n ++ ) { const y = best.map( ( u ) => u + rnd() * step ), g = cost( y ); if ( g < bv ) { best = y; bv = g; } else step = Math.max( 0.12, step * 0.985 ); }
		const t = pose( best ); fingers[ 1 ] = t.q; joints[ 1 ] = t.p; flex[ 1 ] = best.slice( 3 ); return { cost: bv, tr, t };

	};
	const thumbCaps = ( t ) => [ 1, 2 ].map( ( n ) => ( { a: t.p[ n ], b: t.p[ n + 1 ], r: tr[ n ], k: 1 } ) );

	let th; if ( thumb === 'hook' ) { th = solveThumb( 'hook', [] ); const tc = thumbCaps( th.t ); for ( const k of F ) wrapFinger( k, k < 4 ? tc : [] ); } else { for ( const k of F ) wrapFinger( k, [] ); th = solveThumb( thumb, caps ); }

	// ---- what came out, in millimetres and degrees
	const lats = ( n ) => F.map( ( k ) => ( lat( joints[ k ][ n ] ) + lat( joints[ k ][ n + 1 ] ) ) / 2 ), gaps = ( n ) => { const x = lats( n ); return [ 0, 1, 2 ].map( ( i ) => ( x[ i + 1 ] - x[ i ] - ( S[ `${ i + 2 }-${ n + 1 }` ].w + S[ `${ i + 3 }-${ n + 1 }` ].w ) / 2 ) * 1000 ); };
	let thumbIn = 0, thumbGap = 1; for ( let f = 0; f <= 1; f += 0.1 ) for ( const n of [ 1, 2 ] ) { const m = th.t.p[ n ].clone().lerp( th.t.p[ n + 1 ], f ); let g = toBar( m ) - tr[ n ]; for ( const c of caps ) g = Math.min( g, segPoint( m, c.a, c.b, V() ).distanceTo( m ) - c.r - tr[ n ] ); thumbIn = Math.min( thumbIn, g ); if ( n === 2 && f > 0.4 ) thumbGap = Math.min( thumbGap, Math.max( 0, g ) ); }
	const side = th.t.p[ 2 ].clone().lerp( th.t.p[ 3 ], 0.6 ).sub( bar );
	return { fingers, meta, flex, report: { thumb, gaps: [ ...gaps( 1 ), ...gaps( 2 ) ].map( ( x ) => + x.toFixed( 1 ) ), touch: F.map( ( k ) => + ( Math.min( ...joints[ k ].slice( 1 ).map( ( p, n ) => toBar( p ) - S[ `${ k }-${ Math.min( n + 2, 3 ) }` ].t / 2 * 0.97 ) ) * 1000 ).toFixed( 1 ) ), flex, thumbIn: + ( thumbIn * 1000 ).toFixed( 1 ), thumbGap: + ( thumbGap * 1000 ).toFixed( 1 ), opposed: side.dot( H.n ) > 0 && thumb !== 'same', cost: + th.cost.toFixed( 1 ) } };

}

export const mirrorQ = ( q ) => new THREE.Quaternion( q.x, - q.y, - q.z, q.w );
