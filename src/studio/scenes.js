// The places an athlete can stand in front of. Every scene is built for one pair of eyes: the camera looks along -z at the origin, the subject and the
// machine take the first two metres, and the scene begins behind them. A portrait card sees about three metres of width back there, a wide one six.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { coat } from '../atlas/coat.js';

const col = ( c, k = 1 ) => new THREE.Color( c ).multiplyScalar( k ), mat = ( c, o = {} ) => new THREE.MeshStandardMaterial( { color: c, roughness: 0.86, envMapIntensity: 0.8, ...o } ), glow = ( c, k = 1 ) => new THREE.MeshBasicMaterial( { color: col( c, k ) } );
const mesh = ( geo, m, x = 0, y = 0, z = 0, shade = true ) => { const o = new THREE.Mesh( geo, m ); o.position.set( x, y, z ); o.castShadow = o.receiveShadow = shade; return o; }, box = ( w, h, d, r = 0.012 ) => new RoundedBoxGeometry( w, h, d, 3, r );
const flat = ( w, l, m, x, y, z ) => { const o = mesh( new THREE.PlaneGeometry( w, l ), m, x, y, z ); o.rotation.x = - Math.PI / 2; o.castShadow = false; return o; };
/** The same numbers every time, so a place looks the same tomorrow. */
const dice = ( s ) => () => { s = s * 16807 % 2147483647; return s / 2147483647; };
const painted = ( w, h, draw, repeat ) => { const c = document.createElement( 'canvas' ); c.width = w; c.height = h; draw( c.getContext( '2d' ), w, h ); const t = new THREE.CanvasTexture( c ); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if ( repeat ) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set( ...repeat ); } return t; };
const hex = ( c ) => `#${ new THREE.Color( c ).getHexString() }`;

const BUILD = {
	open: () => [],
	/** Paper on a roll between two stands, and two softboxes at the edge of the picture. */
	studio( w ) {

		const out = [], metal = mat( 0x1b1c1e, { roughness: 0.5, metalness: 0.4 } ), paper = mat( w.c, { side: THREE.DoubleSide, roughness: 0.95 } ), pts = [], W = 2.75, z = - 2.7;
		pts.push( [ 2.72, z ] ); for ( let i = 0; i <= 14; i ++ ) { const a = i / 14 * Math.PI / 2; pts.push( [ 0.75 - 0.747 * Math.sin( a ), z + 0.75 - 0.75 * Math.cos( a ) ] ); } pts.push( [ 0.003, 1.5 ] );
		const g = new THREE.PlaneGeometry( W, 1, 1, pts.length - 1 ), p = g.attributes.position; for ( let i = 0; i < pts.length; i ++ ) for ( const s of [ 0, 1 ] ) p.setXYZ( i * 2 + s, ( s - 0.5 ) * W, pts[ i ][ 0 ], pts[ i ][ 1 ] ); g.computeVertexNormals(); const sheet = mesh( g, paper ); sheet.castShadow = false; out.push( sheet );
		out.push( mesh( new THREE.CylinderGeometry( 0.055, 0.055, W + 0.1, 32 ).rotateZ( Math.PI / 2 ), paper, 0, 2.77, z - 0.03 ), mesh( new THREE.CylinderGeometry( 0.018, 0.018, W + 0.7, 16 ).rotateZ( Math.PI / 2 ), metal, 0, 2.77, z - 0.03 ) );
		const stand = ( x, y, zz ) => { out.push( mesh( new THREE.CylinderGeometry( 0.016, 0.02, y, 14 ), metal, x, y / 2, zz ) ); for ( let i = 0; i < 3; i ++ ) { const a = i * 2.094 + 0.5, l = mesh( new THREE.CylinderGeometry( 0.011, 0.011, 0.62, 10 ), metal, x + Math.sin( a ) * 0.22, 0.2, zz + Math.cos( a ) * 0.22 ); l.rotation.set( - Math.cos( a ) * 0.86, 0, Math.sin( a ) * 0.86 ); out.push( l ); } };
		for ( const s of [ - 1, 1 ] ) { stand( s * ( W / 2 + 0.28 ), 2.8, z - 0.03 ); const x = s * 1.78, y = 2.05, zz = - 1.75, soft = new THREE.Group(); stand( x, y, zz ); soft.position.set( x, y, zz ); soft.add( mesh( box( 0.74, 1.02, 0.14, 0.03 ), metal, 0, 0, - 0.08 ), mesh( new THREE.PlaneGeometry( 0.68, 0.96 ), glow( 0xfff6ea, 1.25 ), 0, 0, 0, false ) ); soft.lookAt( 0, 1.1, 0.6 ); out.push( soft ); }
		return out;

	},
	/** Three doorways cut one behind the other. */
	arches( w ) {

		return [ [ 0.82, 1.62, - 2.55, w.c ], [ 0.66, 1.36, - 3.35, w.a ], [ 0.5, 1.1, - 4.15, w.frame ] ].map( ( [ r, h, z, c ], i ) => {

			const s = new THREE.Shape(), W = 4.6, H = 4.2; s.moveTo( - W, 0 ); s.lineTo( - r, 0 ); s.lineTo( - r, h ); s.absarc( 0, h, r, Math.PI, 0, true ); s.lineTo( r, 0 ); s.lineTo( W, 0 ); s.lineTo( W, H ); s.lineTo( - W, H ); s.closePath();
			return mesh( new THREE.ExtrudeGeometry( s, { depth: 0.34, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 56 } ), mat( c ), 0, 0, z - i * 0.02 );

		} ).concat( mesh( new THREE.CircleGeometry( 0.44, 64 ), glow( w.warm, 1.1 ), 0, 1.42, - 5.0, false ) );

	},
	/** A ring of light as tall as a person. */
	halo( w ) { return [ mesh( new THREE.TorusGeometry( 1.16, 0.035, 24, 160 ), glow( 0xfff1df, 1.6 ), 0, 1.42, - 2.72, false ), mesh( new THREE.TorusGeometry( 1.16, 0.075, 20, 160 ), mat( w.dark, { roughness: 0.4, metalness: 0.5 } ), 0, 1.42, - 2.80 ), mesh( new THREE.CylinderGeometry( 1.5, 1.5, 0.05, 96 ), mat( w.a, { roughness: 0.35 } ), 0, 0.025, - 3.1 ), ( () => { const o = new THREE.PointLight( 0xffe9cf, 14, 7, 2 ); o.position.set( 0, 1.42, - 2.35 ); return o; } )() ]; },
	/** Broad steps and two standing slabs. */
	steps( w ) {

		const out = [], d = 0.42, h = 0.24; for ( let i = 0; i < 7; i ++ ) out.push( mesh( box( 3.1, h * ( i + 1 ), d, 0.01 ), mat( i % 2 ? w.a : w.word ), 0.9, h * ( i + 1 ) / 2, - 2.55 - i * d ) );
		out.push( mesh( box( 0.86, 2.65, 0.5, 0.012 ), mat( w.c ), - 1.18, 1.325, - 2.85 ), mesh( box( 0.7, 1.62, 0.5, 0.012 ), mat( w.frame ), - 1.95, 0.81, - 2.5 ), mesh( new THREE.SphereGeometry( 0.3, 64, 40 ), mat( w.c, { roughness: 0.5 } ), - 1.92, 1.92, - 2.5 ) ); return out;

	},
	/** Upright fins on a curve, every one turned a little further. */
	fins( w ) { const g = box( 0.055, 3.5, 0.46, 0.012 ), a = mat( w.c ), b = mat( w.frame ), out = []; for ( let i = - 15; i <= 15; i ++ ) { const t = i * 0.075, o = mesh( g, i % 2 ? a : b, Math.sin( t ) * 4.3, 1.75, 1.35 - Math.cos( t ) * 4.3 ); o.rotation.y = - t + 0.62; out.push( o ); } return out; },
	/** A heavy curtain, floor to ceiling. */
	drape( w ) {

		const W = 9, N = 1100, R = 30, g = new THREE.PlaneGeometry( W, 4.3, N, R ), p = g.attributes.position, r = dice( 71 ), k = Array.from( { length: 5 }, () => r() * 6.28 );
		for ( let i = 0; i < p.count; i ++ ) { const x = p.getX( i ), v = 0.5 - p.getY( i ) / 4.3, u = x + 0.05 * Math.sin( x * 1.3 + k[ 0 ] ) + 0.022 * v * Math.sin( x * 5 + v * 2.2 + k[ 1 ] ), q = u * 6.28 / 0.235, deep = 0.050 + 0.035 * v + 0.012 * Math.sin( x * 2.7 + k[ 2 ] ); p.setZ( i, deep * ( Math.sin( q ) + 0.24 * Math.sin( 2 * q + k[ 3 ] ) ) + 0.03 * v * Math.sin( x * 1.9 + k[ 4 ] ) + 0.05 * v ** 6 ); } g.computeVertexNormals();
		const m = new THREE.MeshPhysicalMaterial( { color: w.c, roughness: 0.78, sheen: 1, sheenRoughness: 0.42, sheenColor: col( w.lens ), side: THREE.DoubleSide, envMapIntensity: 0.7 } ); return [ mesh( g, m, 0, 2.155, - 2.85 ) ];

	},
	/** Rubber tiles, a wall with a strip of light, and the free weights. */
	async gym( w, { low } ) {

		const [ D, K, P ] = await Promise.all( [ import( '../assets/dumbbell-rack/index.js' ), import( '../assets/kettlebell-rack/index.js' ), import( '../assets/plate-tree/index.js' ) ] ), detail = 'low', out = [];
		const rubber = painted( 512, 512, ( c ) => { c.fillStyle = '#8c8c8c'; c.fillRect( 0, 0, 512, 512 ); const r = dice( 9 ); for ( let i = 0; i < 2600; i ++ ) { const v = 90 + r() * 150 | 0; c.fillStyle = `rgba(${ v },${ v },${ v },.5)`; c.fillRect( r() * 512, r() * 512, 1 + r() * 3, 1 + r() * 3 ); } c.strokeStyle = '#1c1c1c'; c.lineWidth = 5; c.strokeRect( 0, 0, 512, 512 ); }, [ 10, 10 ] );
		out.push( flat( 10, 10, mat( col( w.dark, 1.5 ), { map: rubber, roughness: 0.95 } ), 0, 0.0015, 0 ) );
		for ( let i = - 3; i <= 3; i ++ ) out.push( mesh( box( 1.36, 3.6, 0.09, 0.008 ), mat( i % 2 ? w.a : w.c, { roughness: 0.93, emissive: w.c, emissiveIntensity: 0.3 } ), i * 1.375, 1.8, - 3.95 ) );
		out.push( mesh( box( 9.6, 0.045, 0.05, 0.01 ), glow( 0xfff2e2, 1.5 ), 0, 2.42, - 3.87, false ), mesh( box( 9.6, 0.11, 0.05, 0.01 ), mat( w.dark ), 0, 2.42, - 3.885 ) );
		const put = ( o, x, z, a = 0 ) => { o.position.set( x, 0, z ); o.rotation.y = a; o.traverse( ( m ) => { if ( m.isMesh ) m.castShadow = m.receiveShadow = true; } ); out.push( o ); };
		put( D.build( { detail } ), - 0.15, - 3.42 ); put( K.build( { detail, style: 'black' } ), 2.3, - 3.3, - 0.12 ); put( P.build( { load: null } ), - 2.05, - 3.2, 0.5 ); if ( ! low ) put( D.build( { detail, load: 'lb-55-100' } ), - 3.6, - 3.0, 0.4 ); return out;

	},
	/** Lockers wall to wall and a bench. */
	async lockers( w ) {

		const L = await import( '../assets/lockers/index.js' ), out = [], one = L.build( { keys: false } ), tile = painted( 256, 256, ( c ) => { c.fillStyle = '#c9c9c9'; c.fillRect( 0, 0, 256, 256 ); c.strokeStyle = '#6f6f6f'; c.lineWidth = 3; c.strokeRect( 0, 0, 256, 256 ); }, [ 24, 24 ] );
		for ( let i = - 2; i <= 2; i ++ ) { const o = i ? one.clone() : one; o.position.set( i * 1.235, 0.09, - 3.15 ); o.traverse( ( m ) => { if ( m.isMesh ) m.castShadow = m.receiveShadow = true; } ); out.push( o ); }
		out.push( mesh( box( 7, 0.09, 0.6, 0.006 ), mat( w.dark ), 0, 0.045, - 3.15 ), mesh( box( 9, 1.75, 0.3, 0.01 ), mat( w.a ), 0, 2.9, - 3.32 ), flat( 11, 11, mat( w.c, { map: tile, roughness: 0.3 } ), 0, 0.0015, 0 ), mesh( box( 6.6, 0.05, 0.12, 0.01 ), glow( 0xfff4e6, 1.3 ), 0, 2.1, - 2.98, false ) );
		const wood = mat( 0x9a6b40, { roughness: 0.6 } ); for ( const z of [ - 0.09, 0.09 ] ) out.push( mesh( box( 3.4, 0.045, 0.165, 0.012 ), wood, 0, 0.44, - 2.2 + z ) ); for ( const x of [ - 1.35, 1.35 ] ) out.push( mesh( box( 0.06, 0.42, 0.3, 0.008 ), mat( w.dark, { metalness: 0.3 } ), x, 0.21, - 2.2 ) ); return out;

	},
	/** Eight lanes, the grass behind them and the rail. */
	track( w ) {

		const out = [], line = mat( 0xf0ece4, { roughness: 0.8 } ), grit = painted( 512, 512, ( c ) => { c.fillStyle = '#c4c4c4'; c.fillRect( 0, 0, 512, 512 ); const r = dice( 23 ); for ( let i = 0; i < 9000; i ++ ) { const v = 120 + r() * 135 | 0; c.fillStyle = `rgba(${ v },${ v },${ v },.6)`; c.fillRect( r() * 512, r() * 512, 2, 2 ); } }, [ 12, 12 ] );
		out.push( flat( 15.6, 10.8, mat( w.c, { map: grit, roughness: 0.97 } ), 0, 0.001, 2.2 ) ); for ( let i = 0; i < 6; i ++ ) out.push( flat( 15.4, 0.05, line, 0, 0.003, 0.61 - i * 0.72 + 0 ) );
		out.push( mesh( box( 15, 0.05, 0.06, 0.012 ), line, 0, 0.035, - 3.12 ), flat( 15, 2.8, mat( 0x4c7a3a, { roughness: 1 } ), 0, 0.004, - 4.6 ) );
		const rail = mat( 0xe9e7e2, { roughness: 0.45 } ); for ( const y of [ 0.55, 1.02 ] ) out.push( mesh( new THREE.CylinderGeometry( 0.026, 0.026, 13, 16 ).rotateZ( Math.PI / 2 ), rail, 0, y, - 4.7 ) ); for ( let i = - 4; i <= 4; i ++ ) out.push( mesh( new THREE.CylinderGeometry( 0.026, 0.026, 1.04, 16 ), rail, i * 1.45 + 0.4, 0.52, - 4.7 ) );
		// the stand: five tiers of seats
		const seat = box( 0.40, 0.30, 0.05, 0.02 ), a = mat( w.c, { roughness: 0.6 } ), b = mat( 0xe9e7e2, { roughness: 0.6 } ), step = mat( 0xb9b7b2, { roughness: 0.95 } ), N = 27, X = new THREE.Matrix4(), r = dice( 5 );
		for ( let t = 0; t < 6; t ++ ) { const y = 0.62 + t * 0.34, z = - 6.1 - t * 0.52; out.push( mesh( new THREE.BoxGeometry( 16, y, 0.54 ), step, 0, y / 2, z, false ) ); for ( const [ m, on ] of [ [ a, false ], [ b, true ] ] ) { const l = []; for ( let i = 0; i < N; i ++ ) if ( ( ( i + t * 2 ) % 9 < 1 ) === on ) l.push( i ); const o = new THREE.InstancedMesh( seat, m, l.length ); l.forEach( ( i, n ) => o.setMatrixAt( n, X.makeTranslation( ( i - ( N - 1 ) / 2 ) * 0.47, y + 0.17, z - 0.1 + r() * 0.004 ) ) ); out.push( o ); } }
		return out;

	},
	/** A parapet, a string of bulbs and a city with its lights on. */
	roof( w ) {

		const out = [], r = dice( 417 ), lit = Array.from( { length: 5 }, () => painted( 128, 256, ( c ) => { c.fillStyle = '#000'; c.fillRect( 0, 0, 128, 256 ); for ( let y = 6; y < 250; y += 14 ) for ( let x = 6; x < 122; x += 12 ) if ( r() < 0.34 ) { const k = 0.35 + r() * 0.65; c.fillStyle = r() < 0.8 ? `rgba(255,${ 190 + r() * 40 | 0 },${ 110 + r() * 60 | 0 },${ k })` : `rgba(190,215,255,${ k })`; c.fillRect( x, y, 7, 8 ); } } ) );
		for ( const [ z, n, lo, hi, tint ] of [ [ - 7.1, 17, 2.1, 4.6, 0.62 ], [ - 5.9, 14, 1.1, 2.9, 0.4 ] ] ) for ( let i = 0; i < n; i ++ ) { const W = 0.62 + r() * 0.42, h = lo + r() ** 1.5 * ( hi - lo ), m = mat( col( w.dark, tint ), { emissive: 0xffffff, emissiveMap: lit[ r() * 5 | 0 ].clone(), emissiveIntensity: 1.15 } ); m.emissiveMap.wrapS = m.emissiveMap.wrapT = THREE.RepeatWrapping; m.emissiveMap.repeat.set( W / 0.62, h / 1.24 ); m.emissiveMap.offset.set( Math.floor( r() * 8 ) * 12 / 128, 0 ); out.push( mesh( new THREE.BoxGeometry( W, h, 0.5 ), m, ( i - ( n - 1 ) / 2 ) * 0.78 + ( r() - 0.5 ) * 0.2, h / 2, z + r() * 0.3, false ) ); }
		out.push( mesh( box( 13, 0.9, 0.22, 0.01 ), mat( w.a ), 0, 0.45, - 3.3 ), mesh( box( 13, 0.07, 0.34, 0.012 ), mat( w.c ), 0, 0.93, - 3.3 ) );
		const wire = mat( 0x08090b ), bulb = new THREE.SphereGeometry( 0.034, 20, 14 ), warm = glow( 0xffd39a, 1.7 ); for ( const [ z, y0 ] of [ [ - 2.9, 2.36 ], [ - 3.2, 2.7 ] ] ) { const y = ( x ) => y0 - 0.42 * Math.cos( ( ( x + 9 ) % 3 - 1.5 ) / 3 * Math.PI ), pts = []; for ( let x = - 6; x <= 6; x += 0.1 ) pts.push( new THREE.Vector3( x, y( x + ( z < - 3 ? 1.2 : 0 ) ), z ) ); out.push( mesh( new THREE.TubeGeometry( new THREE.CatmullRomCurve3( pts ), 240, 0.006, 6 ), wire, 0, 0, 0, false ) ); for ( let i = 2; i < pts.length; i += 5 ) out.push( mesh( bulb, warm, pts[ i ].x, pts[ i ].y - 0.045, z, false ) ); }
		return out;

	},
	/** Dunes in front of a low sun. */
	dunes( w ) {

		const out = [ mesh( new THREE.CircleGeometry( 1.18, 128 ), glow( w.warm, 1.12 ), 0.55, 1.72, - 7.0, false ) ], r = dice( 88 );
		[ [ - 6.6, 1.15, w.lens ], [ - 5.5, 0.72, w.c ], [ - 4.3, 0.40, w.frame ] ].forEach( ( [ z, h, c ] ) => { const g = new THREE.PlaneGeometry( 15, 1.7, 160, 26 ).rotateX( - Math.PI / 2 ), p = g.attributes.position, a = r() * 6.28, b = r() * 6.28; for ( let i = 0; i < p.count; i ++ ) { const x = p.getX( i ), t = p.getZ( i ) / 1.7 + 0.5, crest = h * ( 0.72 + 0.28 * Math.sin( x * 0.62 + a ) + 0.12 * Math.sin( x * 1.7 + b ) ), up = t < 0.36 ? Math.sin( t / 0.36 * Math.PI / 2 ) : Math.cos( ( t - 0.36 ) / 0.64 * Math.PI / 2 ); p.setY( i, crest * Math.max( 0, up ) ** 1.25 - 0.012 + 0.006 * Math.sin( x * 3 + p.getZ( i ) * 26 ) * up ); } g.computeVertexNormals(); out.push( mesh( g, mat( c, { roughness: 1 } ), 0, 0, z ) ); } ); return out;

	},
};

const Q = new THREE.Vector3(), I = new THREE.Matrix4();
/** Every nth corner of what is drawn, in world space. */
export const corners = ( o, step, f ) => o.traverseVisible( ( m ) => { const a = m.isMesh && m.geometry?.attributes.position; if ( ! a ) return; for ( let k = 0; k < ( m.isInstancedMesh ? m.count : 1 ); k ++ ) { if ( m.isInstancedMesh ) m.getMatrixAt( k, I ); for ( let i = 0; i < a.count; i += step ) { Q.fromBufferAttribute( a, i ); if ( m.isInstancedMesh ) Q.applyMatrix4( I ); f( Q.applyMatrix4( m.matrixWorld ) ); } } } );

/** Build a scene in the colours of w. userData.front: how far behind the subject it begins (what lies flat on the floor does not count). The group carries its own dispose(). */
export async function buildScene( name, w, { low = false } = {} ) {

	const g = new THREE.Group(), kit = /gym|lockers/.test( name ); g.name = `scene ${ name }`; const parts = await ( BUILD[ name ] ?? BUILD.open )( w, { low } ); for ( const o of parts ) { if ( kit && o.isGroup ) coat( o, w ); g.add( o ); }
	g.updateMatrixWorld( true ); g.userData.front = 99; corners( g, 1, ( q ) => { if ( q.y > 0.06 && Math.abs( q.x ) < 2 ) g.userData.front = Math.min( g.userData.front, - q.z ); } );
	g.userData.dispose = () => g.traverse( ( o ) => { o.geometry?.dispose(); for ( const m of [ o.material ].flat() ) if ( m ) { for ( const k of [ 'map', 'emissiveMap' ] ) m[ k ]?.dispose(); m.dispose(); } } ); return g;

}
