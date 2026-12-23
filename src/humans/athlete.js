// One editable athlete: a recipe (plain JSON) in, a person performing an exercise out. The studio, the film dump and the checks all use this.
import * as THREE from 'three';
import { loadHuman } from './human.js';
import { Editor } from './editor.js';
import { Performance } from './performance.js';
import { EXERCISES, assess, defaults } from './exercises.js';

export const LOOK = {
	male: { skin: 0, iris: '#5a3520', hair: '#17100c', length: 1, top: '#24272b', bottom: '#16181a', shoe: '#d8d8d4', socks: '#e6e4de' },
	female: { skin: 0, iris: '#7a5a38', hair: '#3b2114', length: 1, top: '#2b3036', bottom: '#17191c', shoe: '#dcdcd8', socks: '#e6e4de' },
};
export const TEMPO = { up: 1.2, hold: 0.4, down: 2.4, pause: 0.4 };

/** A complete recipe from a partial one. Unknown keys are dropped, numbers are clamped where they are used. */
export function complete( r = {} ) {

	const who = r.who === 'female' ? 'female' : 'male', exercise = EXERCISES[ r.exercise ] ? r.exercise : 'squat', X = EXERCISES[ exercise ], num = ( o = {} ) => Object.fromEntries( Object.entries( o ).filter( ( [ , v ] ) => Number.isFinite( v ) ) ), pick = ( d, o = {} ) => Object.fromEntries( Object.keys( d ).map( ( k ) => [ k, typeof o[ k ] === typeof d[ k ] && ( typeof d[ k ] !== 'string' || /^#[0-9a-f]{6}$/i.test( o[ k ] ) ) ? o[ k ] : d[ k ] ] ) );
	const base = defaults( exercise, who ), form = pick( base, r.form ); for ( const k in form ) form[ k ] = THREE.MathUtils.clamp( form[ k ], X.form[ k ].min, X.form[ k ].max );
	const tempo = pick( TEMPO, r.tempo ), lim = { up: [ 0.6, 4 ], hold: [ 0, 2 ], down: [ 1, 6 ], pause: [ 0, 3 ] }; for ( const k in tempo ) tempo[ k ] = THREE.MathUtils.clamp( tempo[ k ], ...lim[ k ] );
	const look = pick( LOOK[ who ], r.look ); look.skin = THREE.MathUtils.clamp( look.skin, - 1, 1 ); look.length = THREE.MathUtils.clamp( look.length, 0.3, 1.8 );
	return { version: 1, name: String( r.name ?? ( who === 'male' ? 'Kai' : 'Nova' ) ).slice( 0, 40 ), who, exercise, shape: num( r.shape ), look, form, tempo, load: X.loads.includes( r.load ) ? r.load : X.start[ who ] };

}

export class Athlete {

	static async load( who, { tier = 'high', over, data, progress } = {} ) {

		const a = new Athlete(); a.human = await loadHuman( who, { kit: 'studio', tier, data, progress } ); a.human.shades( false ); if ( a.human.meshes.hoops ) a.human.meshes.hoops.visible = who === 'female';
		a.editor = await Editor.load( a.human, over ); await a.human.hair?.ready; a.group = new THREE.Group(); a.group.add( a.human.root ); a.rigs = {}; return a;

	}

	/** Take on a recipe. Cheap when only colours change; a body or technique change solves the lift again. */
	async apply( recipe ) {

		const r = this.recipe = complete( { ...recipe, who: this.human.who } ), H = this.human, key = `${ r.exercise }-${ r.load }`, rig = this.rigs[ key ] ??= await EXERCISES[ r.exercise ].rig( H, r.load ); await this.editor.exercise( r.exercise );
		if ( this.recipe !== r ) return this.recipe; // a newer edit overtook this one
		const moved = this.editor.set( r.shape ), sig = JSON.stringify( [ key, r.form ] ); H.paint( { ...r.look } ); if ( this.long !== r.look.length ) { this.long = r.look.length; H.hair?.reshape( null, null, null, r.look.length ); }
		if ( rig !== this.rig ) { if ( this.rig ) this.group.remove( this.rig ); this.group.add( this.rig = rig ); }
		if ( moved || sig !== this.sig ) {

			this.sig = sig; if ( H.hair ) H.hair.backZ = undefined; this.lift = EXERCISES[ r.exercise ].on( H, rig, r.form ); this.report = assess( r.exercise, this.lift, 0 );
			if ( this.perf ) { this.perf.press = this.lift; }

		}

		if ( ! this.perf ) this.perf = new Performance( H, this.lift, { reps: 8, rest: 6, seed: r.who === 'male' ? 1 : 4, time: r.tempo } ); Object.assign( this.perf.time, r.tempo );
		return r;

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
