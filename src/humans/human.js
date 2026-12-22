// Loads a person (GLB from tools/humans) and gives it skin, eyes, hair and clothes.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { skinMaterial, eyeMaterial, clothMaterial, fibreMaterial, corneaMaterial } from './materials.js';
import { createHair } from './hair.js';
import { Pose } from './pose.js';
import { LOOKS } from './looks.js';

const FILES = { male: new URL( './assets/male.glb', import.meta.url ).href, female: new URL( './assets/female.glb', import.meta.url ).href };

export const TIERS = {
	high: { detail: true, hair: 1, shadow: true },
	mobile: { detail: true, hair: 0.45, shadow: true },
	low: { detail: false, hair: 0.25, shadow: false },
};

/** @returns {Promise<Human>} group in metres, Y up, facing +Z, feet on y = 0 */
export async function loadHuman( who, { url = FILES[ who ], tier = 'high', look = 0, data, progress } = {} ) {

	const loader = new GLTFLoader();
	// a strict content security policy may forbid fetch( blob: ), which three's bitmap path needs; plain images still work
	const probe = URL.createObjectURL( new Blob( [ '1' ] ) );
	if ( ! await fetch( probe ).then( () => true, () => false ) ) loader.register( ( parser ) => { parser.textureLoader = new THREE.TextureLoader( parser.options.manager ); return { name: 'image-textures' }; } );
	URL.revokeObjectURL( probe );
	const gltf = data ? await loader.parseAsync( data, '' ) : await loader.loadAsync( url, progress );
	return new Human( who, gltf, TIERS[ tier ], look );

}

export class Human {

	constructor( who, gltf, tier, look ) {

		this.who = who; this.tier = tier; this.root = gltf.scene; this.root.name = who;
		this.meshes = {}; this.info = {};
		const L = LOOKS[ who ], bones = [];
		this.root.traverse( ( o ) => { if ( o.isMesh ) { o.name = o.userData.name ?? o.name; this.meshes[ o.name ] = o; } } );
		const skel = Object.values( this.meshes ).find( ( m ) => m.isSkinnedMesh ).skeleton;
		this.bones = skel.bones;
		const inv = skel.boneInverses;
		// three strips dots from node names (reserved in animation paths); keep the rig's own names
		const nm = this.bones.map( ( b ) => b.userData.name ?? b.name );
		this.pose = new Pose( this.bones.map( ( b, i ) => ( {
			name: nm[ i ], parent: this.bones.indexOf( b.parent ),
			head: new THREE.Vector3().setFromMatrixPosition( inv[ i ].clone().invert() ),
		} ) ) );
		this.morphs = {};
		for ( const [ name, m ] of Object.entries( this.meshes ) ) {

			const src = m.material; m.frustumCulled = false; m.castShadow = ! /brows|lashes|teeth|tongue|eyes/.test( name ); m.receiveShadow = true;
			if ( name === 'head' ) m.material = skinMaterial( src, { ...L.skin, head: true, hair: L.hair.root, detail: tier.detail } );
			else if ( name === 'body' ) m.material = skinMaterial( src, { ...L.skin, detail: tier.detail } );
			else if ( name === 'eyes' ) m.material = eyeMaterial( src, m.userData, L.iris );
			else if ( name === 'cornea' ) { m.material = corneaMaterial(); m.castShadow = false; }
			else if ( name === 'brows' ) m.material = fibreMaterial( src, L.browColor, L.browGain );
			else if ( name === 'lashes' ) m.material = fibreMaterial( src, 0x070504, 1.5 );
			else if ( name === 'teeth' ) { const c = m.material = src.clone(); c.roughness = 0.24; c.color.set( 0xcfc8bd ); c.envMapIntensity = 0.45; }
			else if ( name === 'tongue' ) { const c = m.material = src.clone(); c.map = null; c.color.set( 0x6e302e ); c.roughness = 0.4; c.envMapIntensity = 0.4; }
			else if ( LOOKS.cloth.includes( name ) ) m.material = clothMaterial( name, { ...L.kit[ look ], ...( L.kit[ look ][ name ] ?? {} ) }, { detail: tier.detail } );
			for ( const k of Object.keys( m.morphTargetDictionary ?? {} ) ) ( this.morphs[ k ] ??= [] ).push( [ m, m.morphTargetDictionary[ k ] ] );

		}

		if ( L.skin.lip ) this.meshes.head.material.userData.uniforms.uLipTint.value.set( ...L.skin.lip );
		this.hair = createHair( this, gltf, L.hair, tier );
		this.measure(); this.restPose();

	}

	restPose() { const P = this.pose; P.begin( P.r( 'root' ), new THREE.Quaternion() ); P.fk(); }

	setMorph( name, v ) { for ( const [ m, i ] of this.morphs[ name ] ?? [] ) m.morphTargetInfluences[ i ] = v; }

	setLook( i ) {

		const L = LOOKS[ this.who ].kit[ i ];
		for ( const n of LOOKS.cloth ) {

			const u = this.meshes[ n ]?.material.userData.uniforms; if ( ! u ) continue;
			const p = { ...L, ...( L[ n ] ?? {} ) };
			u.cA.value.set( p.a ); u.cB.value.set( p.b ); u.cTrim.value.set( p.trim ); u.cGlow.value.set( p.glow ); u.uGlow.value = p.glowPower ?? 1.6;

		}

	}

	/** Body depths the pose needs to sit on real surfaces: how far skin is behind a joint. */
	measure() {

		const P = this.pose, out = {}, v = new THREE.Vector3();
		const back = ( y, xw ) => { let z = 9; for ( const n of [ 'body', 'top', 'leggings', 'shorts' ] ) { const a = this.meshes[ n ]?.geometry.attributes.position; if ( ! a ) continue; for ( let i = 0; i < a.count; i ++ ) { v.fromBufferAttribute( a, i ); if ( Math.abs( v.y - y ) < 0.012 && Math.abs( v.x ) < xw && v.z < z ) z = v.z; } } return z; };
		const s2 = P.r( 'spine02' ), hip = P.r( 'upperleg01.L' );
		out.upperBack = s2.z - back( s2.y + 0.05, 0.12 );
		out.butt = hip.z - back( hip.y - 0.02, 0.14 );
		out.thigh = P.r( 'upperleg02.L' ).z - back( P.r( 'upperleg02.L' ).y - 0.05, 0.16 );
		out.height = P.r( 'head' ).y + 0.16;
		this.body = out;

	}

	setSkin( { sweat, flush } ) { for ( const n of [ 'head', 'body' ] ) { const u = this.meshes[ n ].material.userData.uniforms; if ( sweat !== undefined ) u.uSweat.value = sweat; if ( flush !== undefined ) u.uFlush.value = flush; } }

	/** Push the solved pose to the skeleton and advance hair and luminous seams. */
	commit( t, dt ) {

		this.pose.apply( this.bones ); this.root.updateMatrixWorld( true );
		this.hair?.update( t, dt );
		for ( const n of LOOKS.cloth ) { const u = this.meshes[ n ]?.material.userData.uniforms; if ( u ) u.uFlow.value = t; }

	}

}
