// One editable athlete: a recipe (plain JSON) in, a person performing an exercise out. The studio, the film dump and the checks all use this.
import * as THREE from 'three';
import { loadHuman } from './human.js';
import { Editor } from './editor.js';
import { LOOK, lookOf } from './wardrobe.js';
import { Performance } from './performance.js';
import { EXERCISES, assess, defaults, limits, tempoOf } from './library.js';
import { Shaper } from '../atlas/shaper.js';
import { namesOf, workOf } from '../atlas/work.js';
import { Glow } from '../atlas/glow.js';
import { MOVES } from '../atlas/catalogue.js';
import { setOf } from './sets.js';

export { LOOK };

/** A complete recipe from a partial one. Unknown keys are dropped, numbers are clamped where they are used. */
export function complete( r = {} ) {

	const who = r.who === 'female' ? 'female' : 'male', exercise = EXERCISES[ r.exercise ] ? r.exercise : 'squat', X = EXERCISES[ exercise ], num = ( o = {} ) => Object.fromEntries( Object.entries( o ).filter( ( [ , v ] ) => Number.isFinite( v ) ) ), pick = ( d, o = {} ) => Object.fromEntries( Object.keys( d ).map( ( k ) => [ k, typeof o[ k ] === typeof d[ k ] ? o[ k ] : d[ k ] ] ) );
	const base = defaults( exercise, who ), form = pick( base, r.form ); for ( const k in form ) form[ k ] = THREE.MathUtils.clamp( form[ k ], X.form[ k ].min, X.form[ k ].max );
	const tempo = pick( tempoOf( X ), r.tempo ), lim = limits( X ); for ( const k in tempo ) tempo[ k ] = THREE.MathUtils.clamp( tempo[ k ], ...lim[ k ] );
	const look = lookOf( who, r.look );
	return { version: 1, name: String( r.name ?? ( who === 'male' ? 'Kai' : 'Nova' ) ).slice( 0, 40 ), who, exercise, shape: num( r.shape ), look, form, tempo, load: X.loads.includes( r.load ) ? r.load : X.start?.[ who ], set: setOf( r.set ) };

}

export class Athlete {

	static async load( who, { tier = 'high', over, data, progress } = {} ) {

		const a = new Athlete(); a.human = await loadHuman( who, { kit: 'studio', tier, data, progress } ); a.human.shades( false ); if ( a.human.meshes.hoops ) a.human.meshes.hoops.visible = who === 'female';
		[ a.editor ] = await Promise.all( [ Editor.load( a.human, over ), a.human.hair?.whole() ] ); a.group = new THREE.Group(); a.group.add( a.human.root ); a.rigs = {}; return a;

	}

	/** Take on a recipe. Cheap when only colours change; a body or technique change solves the lift again. */
	async apply( recipe ) {

		const r = this.recipe = complete( { ...recipe, who: this.human.who } ), H = this.human, X = EXERCISES[ r.exercise ], key = `${ r.exercise }-${ r.load }`, rig = this.rigs[ key ] ??= await X.rig( H, r.load ), late = () => this.recipe !== r;
		if ( late() ) return this.recipe; // a newer edit overtook this one
		this.human.see( this.glass ); const shod = await this.editor.wear( r.look.shoeCut ); if ( late() ) return this.recipe; const dressed = this.editor.dress( r.look ) || shod; if ( dressed ) { this.stop?.(); this.shaper?.w?.terminate(); this.shaper = null; this.sig = null; this.glow?.refit(); this.ch = this.laid = null; }
		const moved = this.editor.set( r.shape ), sig = JSON.stringify( [ key, r.form, r.look.shoeCut ] ); H.adorn( r.look, JSON.stringify( this.editor.values ) );
		if ( moved || shod || sig !== this.sig ) {

			if ( H.hair ) H.hair.backZ = undefined; let lift; if ( X.move ) { lift = await X.on( H, rig, r.form, r.load ); Object.assign( lift, { startsTop: lift.startsTop ?? X.startsTop, stick: lift.stick ?? X.stick, period: lift.period ?? X.period } ); } else lift = X.on( H, rig, r.form );
			if ( rig !== this.rig ) { if ( this.rig ) this.group.remove( this.rig ); this.group.add( this.rig = rig ); for ( const k of Object.keys( this.rigs ).slice( 0, - 4 ) ) if ( this.rigs[ k ] !== rig ) { this.rigs[ k ].traverse( ( o ) => o.geometry?.dispose() ); delete this.rigs[ k ]; } }
			if ( this.doing !== r.exercise ) this.perf = null; this.doing = r.exercise; this.sig = sig; this.lift = lift; this.report = assess( r.exercise, lift, 0 ); this.back = H.hair?.backZ; this.fr = X.move ? lift.frame() : null; if ( this.perf ) this.perf.press = lift; this.flesh( X, sig );

		}

		if ( ! this.perf ) this.perf = new Performance( H, this.lift, { reps: 8, rest: 6, seed: r.who === 'male' ? 1 : 4, time: r.tempo } ); Object.assign( this.perf.time, r.tempo );
		return r;

	}

	/** Muscle, creases and cloth and soft hands are worked out for this body and every exercise, in a worker; the picture does not wait. onflesh() when they are on. */
	flesh( X, id ) {

		this.stop?.(); let off = false; this.stop = () => { off = true; }; const H = this.human, move = this.lift; if ( ! this.shaper || this.editor.ex ) { this.shaper?.w?.terminate(); this.editor.bare(); this.shaper = new Shaper( H, this.editor ); this.shaper.edit( this.editor ); H.ease = 0; }
		this.shaped = ( async () => { await new Promise( ( f ) => setTimeout( f, 160 ) ); if ( off ) return; if ( await this.shaper.run( id, move, { muscles: X.muscles, names: namesOf( X ), stop: () => off, lit: ( ch ) => { if ( ! off ) { this.ch = { of: X.key, ch }; this.onflesh?.(); } } } ) && ! off ) { H.ease = 1; this.onflesh?.(); } } )().catch( ( e ) => console.warn( e ) );

	}

	/** Muscles at work from dark red to yellow, muscles being stretched in ice blue, as in the atlas. on: false, 'skin' or 'whole' (the body without its skin). dt below 0: at once. */
	light( on, dt ) {

		if ( ! on && ! this.glow ) return; const key = this.doing, X = MOVES[ key ], g = this.glow ??= new Glow( this.human ); if ( on === 'whole' && ! this.ana ) this.strip( X, g ); const A = this.ana?.mesh ? this.ana : null;
		if ( on && this.laid !== this.sig ) {

			const ch = this.ch?.of === key ? this.ch.ch : null; if ( ! ch ) { if ( this.lay !== key ) g.clear(); if ( A ) { A.want = 0; A.show = 0; A.set( {}, 9 ); } return; }
			g.lay( namesOf( X ), ch, Object.keys( X.stretch ?? {} ) ); this.lay = key; this.laid = this.sig; this.work = workOf( key, this.lift );

		}
		const bare = on === 'whole' && A, now = on ? this.work( this.perf?.p ?? 0, this.perf?.phase ) : {}, t = dt < 0 ? 9 : dt; g.want = on && ! bare ? 1 : 0; if ( A ) { A.want = bare ? 1 : 0; if ( A.want || A.show ) { A.lay( g.names ); A.set( now, t, Object.keys( X.stretch ?? {} ) ); } } g.set( now, t );

	}

	/** Lay out the muscles of this body, once: from then on they follow every change of shape and every exercise. */
	async strip( X, glow ) {

		this.ana = {}; try { const { Anatomy } = await import( '../atlas/anatomy.js' ), A = await Anatomy.open( this.editor, glow ); this.stop?.(); this.shaper?.w?.terminate(); this.shaper = null; glow.refit(); this.ch = this.laid = null; this.ana = A; this.flesh( EXERCISES[ this.doing ], this.sig ); this.onflesh?.(); } catch ( e ) { this.ana = null; console.warn( e ); }

	}

	measure() { return this.editor.measure(); }
	/** Hold one point of the rep. */
	hold( p, effort = 0.4 ) { this.lift.life = null; this.lift.solve( { p, effort } ); this.human.commit( 0, 0 ); }
	/** Arms at the sides, on the floor, no machine: how the reference views are taken. */
	stand( on = true ) {

		this.rig.visible = ! on; if ( ! on ) return; const P = this.human.pose; this.human.restPose();
		for ( const s of 'LR' ) { const g = s === 'L' ? 1 : - 1, q = new THREE.Quaternion().setFromAxisAngle( new THREE.Vector3( 0, 0, 1 ), - g * 0.50 ); P.world( `upperarm01.${ s }`, q ); P.world( `upperarm02.${ s }`, q ); P.world( `lowerarm01.${ s }`, q ); P.world( `lowerarm02.${ s }`, q ); P.world( `wrist.${ s }`, q ); P.fk( `upperarm01.${ s }` ); }
		for ( let k = 0; k < 16; k ++ ) this.human.setMorph( `c${ k }`, 0 ); this.human.commit( 0, 0 );

	}

	update( dt, camera ) { return this.perf.update( dt, camera ); }

}
