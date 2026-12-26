// Loads a person (GLB from tools/humans) and gives it skin, eyes, hair and clothes.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { skinMaterial, eyeMaterial, clothMaterial, metalMaterial, fibreMaterial, corneaMaterial } from './materials.js';
import { createHair } from './hair.js';
import { fetchPack } from './pack.js';
import { STUDIO, skinSheet } from './files.js';
import { faceMask } from './face.js';
import { Gear, styleUnder } from './gear.js';
import { STYLES } from './hairstyles.js';
import { Pose } from './pose.js';
import { HandShade } from './shade.js';
import { LOOKS, WORLDS } from './looks.js';
import { RACKS, SLOT, cutOr } from './tailor.js';
import { PATTERNS, PRINTS } from './wardrobe.js';
import { KINDS } from './shoes.js';

const FILES = { male: new URL( './assets/male.glb', import.meta.url ).href, female: new URL( './assets/female.glb', import.meta.url ).href };

export const TIERS = {
	high: { detail: true, hair: 1, shadow: true },
	mobile: { detail: true, hair: 0.45, shadow: true },
	low: { detail: false, hair: 0.25, shadow: false },
};

/** @returns {Promise<Human>} group in metres, Y up, facing +Z, feet on y = 0 */
export async function loadHuman( who, { kit = 'campaign', url = ( kit === 'studio' ? STUDIO : FILES )[ who ], tier = 'high', world = Object.keys( WORLDS )[ 0 ], data, progress } = {} ) {

	const loader = new GLTFLoader();
	// a strict content security policy may forbid fetch( blob: ), which three's bitmap path needs; plain images still work
	const probe = URL.createObjectURL( new Blob( [ '1' ] ) );
	if ( ! await fetch( probe ).then( () => true, () => false ) ) loader.register( ( parser ) => { parser.textureLoader = new THREE.TextureLoader( parser.options.manager ); return { name: 'image-textures' }; } );
	URL.revokeObjectURL( probe );
	const gltf = data || url.split( /[?#]/ )[ 0 ].endsWith( '.pk' ) ? await loader.parseAsync( data ?? await fetchPack( url, progress && ( ( loaded ) => progress( { loaded } ) ) ), '' ) : await loader.loadAsync( url, progress );
	return new Human( who, gltf, TIERS[ tier ], world );

}

export class Human {

	constructor( who, gltf, tier, world ) {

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
		const P = this.pose, male = who === 'male', at = { neck: P.r( 'neck01' ).clone(), ankle: P.r( 'foot.L' ).clone(), tag: male ? { tee: new THREE.Vector3( 0, P.r( 'neck01' ).y - 0.365, 0 ), shorts: new THREE.Vector3( 0.215, P.r( 'lowerleg01.L' ).y + 0.082, 0 ) } : { pants: new THREE.Vector3( 0.115, P.r( 'spine05' ).y - 0.135, 0 ) } };
		for ( const [ name, m ] of Object.entries( this.meshes ) ) {

			const src = m.material; m.frustumCulled = false; m.castShadow = ! /brows|lashes|teeth|tongue|eyes/.test( name ); m.receiveShadow = true;
			if ( name === 'head' ) m.material = skinMaterial( src, { ...L.skin, head: true, hair: L.hair.root, detail: tier.detail } );
			else if ( name === 'body' ) m.material = skinMaterial( src, { ...L.skin, detail: tier.detail } );
			else if ( name === 'eyes' ) m.material = eyeMaterial( src, m.userData, L.iris );
			else if ( name === 'cornea' ) { m.material = corneaMaterial(); m.castShadow = false; }
			else if ( name === 'brows' ) m.material = fibreMaterial( src, L.browColor, L.browGain );
			else if ( name === 'lashes' ) m.material = fibreMaterial( src, 0x070504, 1.5 );
			else if ( name === 'teeth' ) { const c = m.material = src.clone(); c.roughness = 0.24; c.color.set( 0xcfc8bd ); c.envMapIntensity = 0.45; m.visible = false; } // the mouth stays shut, and at a distance teeth glint through the lips
			else if ( name === 'tongue' ) { const c = m.material = src.clone(); c.map = null; c.color.set( 0x6e302e ); c.roughness = 0.4; c.envMapIntensity = 0.4; }
			else if ( LOOKS.cloth.includes( name ) ) m.material = clothMaterial( name, WORLDS[ world ], { detail: tier.detail, at: { ...at, tag: at.tag[ name ] ?? new THREE.Vector3( 0, - 9, 0 ) } } );
			else if ( LOOKS.metal.includes( name ) ) m.material = metalMaterial( name, WORLDS[ world ] );
			if ( L.hide.includes( name ) ) m.visible = false; if ( name === 'body' ) m.renderOrder = 1; // after the clothes that cover most of it
			for ( const k of Object.keys( m.morphTargetDictionary ?? {} ) ) ( this.morphs[ k ] ??= [] ).push( [ m, m.morphTargetDictionary[ k ] ] );

		}

		for ( const k of [ 'head', 'body' ] ) { const g = this.meshes[ k ].geometry, f = g.attributes._field; g.userData.bare = Float32Array.from( { length: f.count }, ( _, i ) => f.getX( i ) ); } // how deep the skin lies inside the kit it was built with
		{ const g = this.meshes.head.geometry; g.setAttribute( '_face', new THREE.BufferAttribute( faceMask( who, g.attributes.position.array, this.pose.r( 'eye.L' ) ), 4 ) ); }
		if ( L.skin.lip ) this.meshes.head.material.userData.uniforms.uLipTint.value.set( ...L.skin.lip );
		this.shoe = { key: 'barefoot', heel: 0.006, ball: 0.006, lift: 0, pitch: 0, spring: 0, flex: 1 };
		this.hair = createHair( this, gltf, L.hair, tier );
		this.body = { ...L.fit, height: this.pose.r( 'head' ).y + 0.16 }; this.shades( L.shades ); this.restPose(); this.hands();

	}

	restPose() { const P = this.pose; this.doing = null; P.begin( P.r( 'root' ), new THREE.Quaternion() ); P.fk(); }

	/** Muscle, crease, cloth and soft-hand shapes worked out for a movement, blended for this moment of it: between the two kept poses it lies between, wrapped round for cyclic work. marks says which;
	 *  every exercise in the atlas and the studio comes through here. False when there are none. */
	shapes( p ) {

		const M = this.marks; if ( ! M ) return false; const N = M.table.length - 1, x = ( M.cyc ? ( ( p % 1 ) + 1 ) % 1 : Math.min( 1, Math.max( 0, p ) ) ) * N, i = Math.min( N - 1, Math.floor( x ) ), c = M.table[ i ] + ( M.table[ i + 1 ] - M.table[ i ] ) * ( x - i ), on = this.ease ?? 1;
		for ( let k = 0; k < 16; k ++ ) { let d = Math.abs( c - k ); if ( M.cyc ) d = Math.min( d, Math.abs( M.n - d ) ); this.setMorph( `c${ k }`, Math.max( 0, 1 - d ) * on ); } return true;

	}
	setMorph( name, v ) { for ( const [ m, i ] of this.morphs[ name ] ?? [] ) m.morphTargetInfluences[ i ] = v; }

	/** Dye everything worn. w = a WORLDS entry, or any blend of two. */
	dye( w ) { for ( const n of [ ...LOOKS.cloth, ...LOOKS.metal ] ) this.meshes[ n ]?.material.userData.tone( w ); }

	/** Look through the shoe at the foot inside it. The socks come off for it (editor.js). */
	see( on ) { on = !! on; if ( !! this.glass === on ) return; this.glass = on; const m = this.meshes.shoe; Object.assign( m.material, { transparent: on, opacity: on ? 0.22 : 1, depthWrite: ! on, needsUpdate: true } ); m.renderOrder = on ? 5 : 0; }
	shades( on ) { this.meshes.shield.visible = on; }

	setSkin( { sweat, flush } ) { for ( const n of [ 'head', 'body' ] ) { const u = this.meshes[ n ].material.userData.uniforms; if ( sweat !== undefined ) u.uSweat.value = sweat; if ( flush !== undefined ) u.uFlush.value = flush; } }

	/** Tell the skin where the hands are. */
	hands() { for ( const k of [ 'head', 'body' ] ) this.meshes[ k ].material.userData.uniforms.uNeck.value.set( this.pose.r( 'neck01' ).y + 0.01, this.pose.r( 'neck02' ).y + 0.01 ); const u = this.meshes.body.material.userData.uniforms, P = this.pose, w = P.r( 'wrist.L' ); u.uHand.value.copy( w ); u.uHandD.value.copy( P.r( 'finger3-1.L' ) ).sub( w ).normalize(); }

	/** New proportions: move the bones to the edited rest pose. */
	rebind() {

		this.hands();
		const R = this.pose.rest, sk = Object.values( this.meshes ).find( ( m ) => m.isSkinnedMesh ).skeleton;
		this.bones.forEach( ( b, i ) => { const p = this.pose.parent[ i ]; if ( p >= 0 ) b.position.copy( R[ i ] ).sub( R[ p ] ); sk.boneInverses[ i ].makeTranslation( - R[ i ].x, - R[ i ].y, - R[ i ].z ); } );
		for ( const m of Object.values( this.meshes ) ) if ( m.isSkinnedMesh && m.skeleton !== sk ) m.skeleton.boneInverses = sk.boneInverses;

	}

	/** Colours that are not geometry. */
	paint( look ) {

		const { skin, iris, hair, top, bottom, shoe, socks, warmth = 0 } = look; this.fabric( look ); this.complexion( look );

		const M = this.meshes, set = ( n, hex, k = 1.35 ) => { const u = M[ n ]?.material.userData.uniforms; if ( ! u || hex === undefined ) return; u.cA.value.set( hex ); u.cC.value.set( hex ).multiplyScalar( k ).addScalar( 0.04 ); M[ n ].material.sheenColor.copy( u.cC.value ); };
		if ( skin !== undefined ) { const t = skin, c = t < 0 ? [ 1 + 0.60 * t, 1 + 0.68 * t, 1 + 0.74 * t ] : [ 1 + 0.62 * t, 1 + 0.78 * t, 1 + 0.95 * t ]; c[ 0 ] *= 1 + 0.045 * warmth; c[ 1 ] *= 1 - 0.01 * Math.abs( warmth ); c[ 2 ] *= 1 - 0.13 * warmth; for ( const n of [ 'head', 'body' ] ) M[ n ].material.color.setRGB( ...c ); }
		if ( iris !== undefined ) { const u = M.eyes.material.userData.uniforms; u.uIrisIn.value.set( iris ); u.uIrisOut.value.set( iris ).multiplyScalar( 0.4 ); }
		if ( hair !== undefined ) { const c = new THREE.Color( hair ); for ( const m of this.hair?.mats ?? [] ) { m.userData.uniforms.cRoot.value.copy( c ).multiplyScalar( 0.45 ); m.userData.uniforms.cTip.value.copy( c ); if ( look.tips ) m.userData.uniforms.cEnd.value.set( look.tips ); if ( 'tipsK' in look ) m.userData.uniforms.uEnd.value.set( m.userData.beard ? 0 : look.tipsK, look.grey ); } M.head.material.userData.uniforms.uHair.value.copy( c ).multiplyScalar( 0.4 ); }
		for ( const n of [ 'crew', 'tank' ] ) set( n, top ); for ( const n of [ 'short', 'tights' ] ) set( n, bottom ); set( 'shoe', shoe, 1.2 ); set( 'socks', socks, 1.1 );

	}

	/** Everything of a complete look that is not cut from cloth: hair, beard, accessories, colours. sig: the body's sliders, as text. */
	adorn( look, sig = '' ) { const hats = this.gear ??= new Gear( this ); this.hair?.wear( styleUnder( look, STYLES[ this.who ][ look.style ] ), look.length ); this.hair?.shave( look, sig ); this.paint( look ); hats.wear( look, sig ); }

	/** Skin sheets, pigment, make-up, brows, stubble. Untouched keys keep what is there. */
	complexion( look ) {

		const M = this.meshes, h = M.head.material, b = M.body.material, u = h.userData.uniforms, w = b.userData.uniforms;
		if ( 'complexion' in look && look.complexion !== ( this.wears ?? 'own' ) ) {

			const k = this.wears = look.complexion; this.sheets ??= { own: [ h.map, b.map ] }; const put = ( [ a, c ] ) => { if ( this.wears !== k ) return; h.map = a; b.map = c; const lip = LOOKS[ this.who ].skin.lip; u.uLipTint.value.set( ...( k === 'own' && lip ? lip : [ 1, 1, 1 ] ) ); this.onskin?.(); };
			const load = ( part, like ) => new Promise( ( ok, no ) => { const url = skinSheet( this.who, k, part ); if ( ! url ) return no( new Error( `no skin ${ k }` ) ); new THREE.TextureLoader().load( url, ( t ) => { t.flipY = like.flipY; t.colorSpace = like.colorSpace; t.wrapS = like.wrapS; t.wrapT = like.wrapT; t.anisotropy = like.anisotropy; t.channel = like.channel; ok( t ); }, undefined, no ); } );
			this.skinned = this.sheets[ k ] ? Promise.resolve( put( this.sheets[ k ] ) ) : Promise.all( [ load( 'head', this.sheets.own[ 0 ] ), load( 'body', this.sheets.own[ 1 ] ) ] ).then( ( s ) => { this.sheets[ k ] = s; put( s ); } ).catch( ( e ) => { console.warn( e ); if ( this.wears === k ) this.wears = 'own'; } );

		}
		if ( 'freckles' in look ) { u.uSpots.value.set( look.freckles, look.moles, look.vitiligo, look.blush ); w.uSpots.value.set( look.freckles, look.moles, look.vitiligo, 0 ); u.uMake.value.set( look.lipK, look.lidK, look.liner, 0 ); u.uLip.value.set( look.lip ); u.uLid.value.set( look.lid ); }
		if ( 'stubble' in look ) { const c = new THREE.Color( look.hair ).lerp( new THREE.Color( 0x8b8986 ), look.grey * 0.6 ).multiplyScalar( 0.55 ), under = { none: 0, moustache: 0, goatee: 0, circle: 0, chinstrap: 0, short: 0.55, full: 0.7, long: 0.7 }[ look.beard ] ?? 0; u.uStub.value.set( c.r, c.g, c.b, Math.max( look.stubble, under ) ); }
		if ( look.brow ) { M.brows.material.color.set( look.brow ); M.brows.material.userData.uniforms.uGain.value = LOOKS[ this.who ].browGain * Math.pow( 2.1, look.browFull ); }
		if ( look.style ) u.uCap.value = look.style === 'bald' ? 0.10 : 1;

	}

	/** Cloth, pattern, second colour, ribbing, zip and print of what is worn. Untouched keys keep what is there. */
	fabric( look ) {

		const FAB = { knit: 0, rib: 1, nylon: 2, fleece: 3, slick: 4, mesh: 5, heavy: 6 };
		for ( const [ slot, pat, alt, n ] of [ [ 'topCut', 'topPat', 'topAlt', SLOT[ this.who ].topCut ], [ 'bottomCut', 'bottomPat', 'bottomAlt', SLOT[ this.who ].bottomCut ] ] ) {

			const u = this.meshes[ n ]?.material.userData.uniforms; if ( ! u?.uFab ) continue; if ( slot in look ) { const k = cutOr( slot, this.who, look[ slot ] ), X = RACKS[ slot ][ k ], own = k === 'own'; u.uStock.value = own ? 1 : 0; u.uFab.value = FAB[ X.fab ] ?? 0; u.uTrim.value.set( X.rib ?? 0, X.neck === 'crew' ? 0.017 : X.neck === 'mock' ? 0.03 : 0 ); u.uZip.value = X.zip ?? 0; u.uBits.value.x = X.pocket ? 1 : 0; u.uBits.value.y = X.neck === 'hood' ? 1 : 0; u.uBits.value.w = X.stripe ? 1 : 0; }
			if ( pat in look ) u.uPat.value = Math.max( 0, Object.keys( PATTERNS ).indexOf( look[ pat ] ) ); if ( look[ alt ] ) u.cB.value.set( look[ alt ] ); if ( 'print' in look && slot === 'topCut' ) u.uBits.value.z = Math.max( 0, Object.keys( PRINTS ).indexOf( look.print ) );

		}
		if ( 'bottomPrint' in look ) { const u = this.meshes[ SLOT[ this.who ].bottomCut ]?.material.userData.uniforms; if ( u?.uBits ) u.uBits.value.z = look.bottomPrint ? 1 : 0; }
		const s = this.meshes.shoe?.material.userData.uniforms; if ( s?.cSole && ( look.sole || look.shoe !== undefined ) ) s.cSole.value.set( look.sole || look.shoe ); if ( s && look.lace ) s.cB.value.set( look.lace ); if ( s ) s.uShoe.value = KINDS.indexOf( this.shoe.key );

	}

	/** Push the solved pose to the skeleton and advance the hair. */
	commit( t, dt ) {

		this.pose.apply( this.bones ); this.root.updateMatrixWorld( true ); if ( this.doing || this.shade ) ( this.shade ??= new HandShade( this ) ).follow( this.doing );
		this.hair?.update( t, dt );

	}

}
