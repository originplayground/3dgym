// One editable athlete: a recipe (plain JSON) in, a person performing an exercise out. The studio, the film dump and the checks all use this.
import * as THREE from 'three';
import { loadHuman } from './human.js';
import { Editor } from './editor.js';
import { styleOf } from './hairstyles.js';
import { Performance } from './performance.js';
import { EXERCISES, assess, defaults, limits, tempoOf } from './library.js';
import { Shaper } from '../atlas/shaper.js';
import { namesOf } from '../atlas/work.js';

export const LOOK = {
	male: { skin: 0, iris: '#5a3520', hair: '#17100c', style: 'crop', length: 1, top: '#24272b', bottom: '#16181a', shoe: '#d8d8d4', socks: '#e6e4de' },
	female: { skin: 0, iris: '#7a5a38', hair: '#3b2114', style: 'ponytail', length: 1, top: '#2b3036', bottom: '#17191c', shoe: '#dcdcd8', socks: '#e6e4de' },
};

/** A complete recipe from a partial one. Unknown keys are dropped, numbers are clamped where they are used. */
export function complete( r = {} ) {

	const who = r.who === 'female' ? 'female' : 'male', exercise = EXERCISES[ r.exercise ] ? r.exercise : 'squat', X = EXERCISES[ exercise ], num = ( o = {} ) => Object.fromEntries( Object.entries( o ).filter( ( [ , v ] ) => Number.isFinite( v ) ) ), pick = ( d, o = {} ) => Object.fromEntries( Object.keys( d ).map( ( k ) => [ k, typeof o[ k ] === typeof d[ k ] && ( typeof d[ k ] !== 'string' || /^#[0-9a-f]{6}$/i.test( o[ k ] ) ) ? o[ k ] : d[ k ] ] ) );
	const base = defaults( exercise, who ), form = pick( base, r.form ); for ( const k in form ) form[ k ] = THREE.MathUtils.clamp( form[ k ], X.form[ k ].min, X.form[ k ].max );
	const tempo = pick( tempoOf( X ), r.tempo ), lim = limits( X ); for ( const k in tempo ) tempo[ k ] = THREE.MathUtils.clamp( tempo[ k ], ...lim[ k ] );
	const look = pick( LOOK[ who ], r.look ); look.skin = THREE.MathUtils.clamp( look.skin, - 1, 1 ); look.length = THREE.MathUtils.clamp( look.length, 0.3, 1.8 ); look.style = styleOf( who, r.look?.style );
	return { version: 1, name: String( r.name ?? ( who === 'male' ? 'Kai' : 'Nova' ) ).slice( 0, 40 ), who, exercise, shape: num( r.shape ), look, form, tempo, load: X.loads.includes( r.load ) ? r.load : X.start?.[ who ] };

}

export class Athlete {

	static async load( who, { tier = 'high', over, data, progress } = {} ) {

		const a = new Athlete(); a.human = await loadHuman( who, { kit: 'studio', tier, data, progress } ); a.human.shades( false ); if ( a.human.meshes.hoops ) a.human.meshes.hoops.visible = who === 'female';
		a.editor = await Editor.load( a.human, over ); await a.human.hair?.ready; a.group = new THREE.Group(); a.group.add( a.human.root ); a.rigs = {}; return a;

	}

	/** Take on a recipe. Cheap when only colours change; a body or technique change solves the lift again. */
	async apply( recipe ) {

		const r = this.recipe = complete( { ...recipe, who: this.human.who } ), H = this.human, X = EXERCISES[ r.exercise ], key = `${ r.exercise }-${ r.load }`, rig = this.rigs[ key ] ??= await X.rig( H, r.load ), late = () => this.recipe !== r;
		if ( late() ) return this.recipe; // a newer edit overtook this one
		if ( ! X.move ) { await this.editor.exercise( r.exercise ); H.ease = 1; this.stop?.(); if ( late() ) return this.recipe; }
		const moved = this.editor.set( r.shape ), sig = JSON.stringify( [ key, r.form ] ); H.paint( { ...r.look } ); H.hair?.wear( r.look.style, r.look.length );
		if ( moved || sig !== this.sig ) {

			if ( H.hair ) H.hair.backZ = undefined; let lift; if ( X.move ) { lift = await X.on( H, rig, r.form, r.load ); Object.assign( lift, { startsTop: lift.startsTop ?? X.startsTop, stick: lift.stick ?? X.stick, period: lift.period ?? X.period } ); } else lift = X.on( H, rig, r.form );
			if ( rig !== this.rig ) { if ( this.rig ) this.group.remove( this.rig ); this.group.add( this.rig = rig ); for ( const k of Object.keys( this.rigs ).slice( 0, - 4 ) ) if ( this.rigs[ k ] !== rig ) { this.rigs[ k ].traverse( ( o ) => o.geometry?.dispose() ); delete this.rigs[ k ]; } }
			if ( this.doing !== r.exercise ) this.perf = null; this.doing = r.exercise; this.sig = sig; this.lift = lift; this.report = assess( r.exercise, lift, 0 ); this.back = H.hair?.backZ; this.fr = X.move ? lift.frame() : null; if ( this.perf ) this.perf.press = lift; if ( X.move ) this.flesh( X, sig );

		}

		if ( ! this.perf ) this.perf = new Performance( H, this.lift, { reps: 8, rest: 6, seed: r.who === 'male' ? 1 : 4, time: r.tempo } ); Object.assign( this.perf.time, r.tempo );
		return r;

	}

	/** Muscle, creases and cloth for an atlas exercise are worked out for this body, in a worker; the picture does not wait. onflesh() when they are on. */
	flesh( X, id ) {

		this.stop?.(); let off = false; this.stop = () => { off = true; }; const H = this.human, move = this.lift; if ( ! this.shaper || this.editor.ex ) { this.shaper?.w?.terminate(); this.editor.bare(); this.shaper = new Shaper( H, this.editor ); this.shaper.edit( this.editor ); H.ease = 0; }
		this.shaped = ( async () => { await new Promise( ( f ) => setTimeout( f, 160 ) ); if ( off ) return; if ( await this.shaper.run( id, move, { muscles: X.muscles, names: namesOf( X ), stop: () => off } ) && ! off ) { H.ease = 1; this.onflesh?.(); } } )().catch( ( e ) => console.warn( e ) );

	}

	measure() { return this.editor.measure(); }
	/** Hold one point of the rep. */
	hold( p, effort = 0.4 ) { this.lift.solve( { p, effort } ); this.human.commit( 0, 0 ); }
	/** Arms at the sides, on the floor, no machine: how the reference views are taken. */
	stand( on = true ) {

		this.rig.visible = ! on; if ( ! on ) return; const P = this.human.pose; this.human.restPose();
		for ( const s of 'LR' ) { const g = s === 'L' ? 1 : - 1, q = new THREE.Quaternion().setFromAxisAngle( new THREE.Vector3( 0, 0, 1 ), - g * 0.50 ); P.world( `upperarm01.${ s }`, q ); P.world( `upperarm02.${ s }`, q ); P.world( `lowerarm01.${ s }`, q ); P.world( `lowerarm02.${ s }`, q ); P.world( `wrist.${ s }`, q ); P.fk( `upperarm01.${ s }` ); }
		for ( let k = 0; k < 6; k ++ ) this.human.setMorph( `c${ k }`, 0 ); this.human.commit( 0, 0 );

	}

	update( dt, camera ) { return this.perf.update( dt, camera ); }

}
