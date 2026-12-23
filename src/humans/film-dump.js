// Dev page behind tools/film/dump.mjs: runs the performance and hands the path tracer plain data.
import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { Athlete } from './athlete.js';
import { LOOKS } from './looks.js';
import { EXERCISES } from './library.js';

const b64 = ( a ) => { const u = new Uint8Array( a.buffer, a.byteOffset, a.byteLength ); let t = ''; for ( let i = 0; i < u.length; i += 32768 ) t += String.fromCharCode( ...u.subarray( i, i + 32768 ) ); return btoa( t ); };

/** recipe: what the studio saves. p: hold one point of the rep; otherwise one whole rep is taken and closed into a seamless loop. */
window.dump = async ( { recipe = {}, fps = 30, p = null, effort = 0.5, skip = 2 } ) => {

	const A = await Athlete.load( recipe.who ?? 'male', { tier: 'low' } ), r = await A.apply( recipe ), human = A.human;
	await A.shaped; const perf = A.perf, who = r.who, scene = new THREE.Scene(); scene.add( A.group ); perf.tires = 0; perf.reps = 1e6;
	if ( p !== null ) for ( const [ k, v ] of Object.entries( LOOKS[ who ].face ) ) human.setMorph( k, v );
	const nodes = []; A.rig.traverse( ( o ) => { if ( o.isMesh && o.visible ) nodes.push( o ); } );
	const loose = human.hair?.sheet?.material.userData.uniforms.uLoose.value ?? 0, out = [], tail = human.hair?.nodes, mats = [];
	// cables and weight stacks move by rewriting their vertices, not by a transform. Against the first frame a stack is one shared offset [ x, y, z ]; a cable is every vertex.
	const base = nodes.map( ( o ) => o.geometry.attributes.position.array.slice() ), mask = [], soft = [];
	const bend = () => nodes.map( ( o, i ) => {

		const a = o.geometry.attributes.position.array, b = base[ i ]; let d = null, same = true; const hit = new Uint8Array( a.length / 3 );
		for ( let v = 0; v < a.length; v += 3 ) { const x = a[ v ] - b[ v ], y = a[ v + 1 ] - b[ v + 1 ], z = a[ v + 2 ] - b[ v + 2 ]; if ( Math.abs( x ) + Math.abs( y ) + Math.abs( z ) < 1e-6 ) continue; hit[ v / 3 ] = 1; if ( ! d ) d = [ x, y, z ]; else if ( Math.abs( x - d[ 0 ] ) + Math.abs( y - d[ 1 ] ) + Math.abs( z - d[ 2 ] ) > 2e-6 ) same = false; }
		if ( ! d ) return null; if ( same && ( mask[ i ] ??= hit ).every( ( h, k ) => h === hit[ k ] ) ) return d; return a.slice();

	} );
	const take = () => {

		scene.updateMatrixWorld( true );
		const w = {}; for ( const [ k, l ] of Object.entries( human.morphs ) ) { const [ o, j ] = l[ 0 ]; const v = o.morphTargetInfluences[ j ]; if ( v > 1e-4 ) w[ k ] = + v.toFixed( 4 ); }
		out.push( { q: human.pose.q.map( ( q ) => q.toArray() ), p: human.pose.p.map( ( v ) => v.toArray() ), w, hang: loose ? human.hair.sheet.material.userData.uniforms.uHang.value.toArray().map( ( v ) => v * loose ) : null, tail: tail?.map( ( n ) => n.toArray() ), sides: human.hair?.sides?.map( ( n ) => n.toArray() ) } );
		mats.push( nodes.map( ( o ) => o.matrixWorld.toArray() ) ); soft.push( bend() );

	};
	if ( p !== null ) { A.hold( p, effort ); take(); } else {

		// run until the rep counter has ticked, take from one tick to the next, and lead the last half second back into the first frame
		const pre = Math.round( fps * 0.5 ), ticks = []; let n = 0; perf.on.rep = () => ticks.push( n ); while ( ticks.length < skip + 2 ) { n ++; perf.update( 1 / fps, null ); if ( ticks.length >= skip - 1 ) take(); }
		const full = ( i, x ) => x?.length > 3 || ! x && ! mask[ i ] ? x ?? base[ i ] : base[ i ].map( ( v, k ) => v + ( x && mask[ i ][ k / 3 | 0 ] ? x[ k % 3 ] : 0 ) );
		const blend = ( i, x, y, t ) => { if ( ! x && ! y ) return null; if ( ( x?.length ?? 3 ) === 3 && ( y?.length ?? 3 ) === 3 ) return mix( x ?? [ 0, 0, 0 ], y ?? [ 0, 0, 0 ], t ); const X = full( i, x ), Y = full( i, y ); return X.map( ( v, k ) => v + ( Y[ k ] - v ) * t ); };
		const first = ticks[ skip - 2 ], a = ticks[ skip ] - first, len = ticks[ skip + 1 ] - ticks[ skip ], mix = ( x, y, t ) => Array.isArray( x ) ? x.map( ( v, i ) => mix( v, y[ i ], t ) ) : x + ( ( y ?? 0 ) - x ) * t, near = ( x, y ) => x[ 0 ] * y[ 0 ] + x[ 1 ] * y[ 1 ] + x[ 2 ] * y[ 2 ] + x[ 3 ] * y[ 3 ] < 0 ? y.map( ( v ) => - v ) : y;
		for ( let i = len - pre; i < len; i ++ ) { const t = ( ( i - len + pre + 1 ) / ( pre + 1 ) ), e = t * t * ( 3 - 2 * t ), x = out[ a + i ], y = out[ a + i - len ]; x.q = x.q.map( ( q, k ) => { const m = mix( q, near( q, y.q[ k ] ), e ), l = Math.hypot( ...m ); return m.map( ( v ) => v / l ); } ); x.p = mix( x.p, y.p, e ); if ( x.tail ) { x.tail = mix( x.tail, y.tail, e ); x.sides = mix( x.sides, y.sides, e ); } const w = {}; for ( const k of new Set( [ ...Object.keys( x.w ), ...Object.keys( y.w ) ] ) ) w[ k ] = mix( x.w[ k ] ?? 0, y.w[ k ] ?? 0, e ); x.w = w; mats[ a + i ] = mix( mats[ a + i ], mats[ a + i - len ], e ); soft[ a + i ] = soft[ a + i ].map( ( x, k ) => blend( k, x, soft[ a + i - len ][ k ], e ) ); }
		out.splice( 0, a ); mats.splice( 0, a ); soft.splice( 0, a ); out.length = mats.length = soft.length = len;

	}

	// the person as edited: rest positions, joints, strands, and the correctives of this lift
	const shape = { rest: human.pose.rest.map( ( v ) => v.toArray() ), mesh: {}, tie: human.hair?.tie?.toArray(), length: r.look.length }; if ( human.hair?.main ) shape.hair = { data: b64( human.hair.main.tex.image.data ), n: human.hair.main.n, min: [ ...human.hair.main.lo ], max: [ ...human.hair.main.hi ], tail: human.hair.tail ? human.hair.mode ?? 'pony' : null, shown: human.hair.tail?.visible ?? false, out: human.hair.out?.toArray() };
	for ( const [ n, m ] of Object.entries( human.meshes ) ) { const g = m.geometry, e = shape.mesh[ n ] = { p: b64( new Float32Array( g.attributes.position.array ) ), c: {} }; for ( const [ k, i ] of Object.entries( m.morphTargetDictionary ?? {} ) ) if ( /^c\d$/.test( k ) ) { const c = g.morphAttributes.position[ i ]; e.c[ k ] = b64( Float32Array.from( { length: c.count * 3 }, ( _, q ) => c.normalized ? c.array[ q ] / 32767 : c.array[ q ] ) ); } }

	// the machine: each visible mesh, geometry in its own space, named by index
	const g = new THREE.Scene(), cache = new Map();
	nodes.forEach( ( o, i ) => {

		const mk = ( a ) => { if ( ! cache.has( a.uuid ) ) { const c = new THREE.MeshStandardMaterial( { color: a.color ?? 0x888888, roughness: a.roughness ?? 0.5, metalness: a.metalness ?? 0, name: a.name || o.name } ); cache.set( a.uuid, c ); } return cache.get( a.uuid ); };
		const geo = new THREE.BufferGeometry(); geo.setAttribute( 'position', o.geometry.attributes.position ); geo.setAttribute( 'normal', o.geometry.attributes.normal ); if ( o.geometry.index ) geo.setIndex( o.geometry.index );
		if ( o.isInstancedMesh ) { const M = new THREE.Matrix4(), h = new THREE.Group(); for ( let k = 0; k < o.count; k ++ ) { o.getMatrixAt( k, M ); const c = new THREE.Mesh( geo, mk( [].concat( o.material )[ 0 ] ) ); c.applyMatrix4( M ); h.add( c ); } h.name = `n${ i }`; g.add( h ); return; }
		const c = new THREE.Mesh( geo, Array.isArray( o.material ) ? o.material.map( mk ) : mk( o.material ) ); if ( Array.isArray( o.material ) ) geo.groups = o.geometry.groups; c.name = `n${ i }`; g.add( c );

	} );
	nodes.forEach( ( o, i ) => o.geometry.attributes.position.array.set( base[ i ] ) ); // the GLB holds the shape the offsets are measured from
	const machine = await new GLTFExporter().parseAsync( g, { binary: true } );
	const still = mats[ 0 ].map( ( a, i ) => mats.every( ( f ) => f[ i ].every( ( x, k ) => Math.abs( x - a[ k ] ) < 1e-6 ) ) ), moving = still.flatMap( ( s, i ) => s ? [] : [ i ] ), bends = nodes.flatMap( ( o, i ) => soft.some( ( f ) => f[ i ] ) ? [ i ] : [] );
	const X = A.fr && { at: A.fr.at.toArray(), h: A.fr.h, w: A.fr.w, az: EXERCISES[ r.exercise ].view.az, el: EXERCISES[ r.exercise ].view.el ?? 0.05 };
	return { who, fps, view: X, recipe: r, shape, names: human.pose.names, base: mats[ 0 ], moving, bends, mask: bends.map( ( i ) => mask[ i ] ? b64( mask[ i ] ) : null ), frames: out.map( ( f, i ) => ( { ...f, m: moving.map( ( k ) => mats[ i ][ k ] ), b: bends.map( ( k ) => { const x = soft[ i ][ k ]; return x?.length > 3 ? b64( x ) : x; } ) } ) ), mats: nodes.map( ( o ) => [ o.name, [].concat( o.material )[ 0 ].name ] ), machine };

};
