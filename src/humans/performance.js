// The performance: turns time into a set of shoulder presses that breathes, strains and tires.
// Primary motion is an analytic rep (so it can be scrubbed, slowed and synced); everything secondary runs
// through springs, which is what makes parts overlap instead of moving in lockstep.
import * as THREE from 'three';
import { HandLife } from './handlife.js';
import { LOOKS } from './looks.js';

const clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp, ss = THREE.MathUtils.smoothstep;
const jerk = ( t ) => t * t * t * ( 10 - 15 * t + 6 * t * t ); // minimum-jerk, how trained limbs actually move
const noise = ( t, s ) => Math.sin( t * 1.13 + s ) * 0.5 + Math.sin( t * 2.31 + s * 2.7 ) * 0.3 + Math.sin( t * 3.97 + s * 5.1 ) * 0.2;

/** Critically damped spring: smooth, never overshoots, frame-rate independent. */
class Spring {

	constructor( x = 0, w = 6 ) { this.x = x; this.v = 0; this.w = w; }
	to( g, dt ) { const w = this.w, e = Math.exp( - w * dt ), d = this.x - g, k = ( this.v + w * d ) * dt; this.v = ( this.v - w * k ) * e; this.x = g + ( d + k ) * e; return this.x; }

}

export class Performance {

	/** onRep( n, set ), onSet( set ), onPhase( name ) */
	constructor( human, press, { reps = 10, rest = 9, offset = 0, seed = 1, time = {}, on = {} } = {} ) {

		Object.assign( this, { h: human, press, reps, rest, on, cyc: !! press.cycle, slow: !! press.X?.calm } ); this.time = { up: 1.15, hold: 0.32, down: 2.05, pause: 0.38, ...time }; // seconds
		this.s = { effort: new Spring( 0, 7 ), breath: new Spring( 0, 4 ), drive: new Spring( 0, 5 ), hy: new Spring( 0, 3.2 ), hp: new Spring( 0, 3.2 ), ex: new Spring( 0, 6 ), gx: new Spring( 0, 30 ), gy: new Spring( 0, 30 ), sweat: new Spring( 0.12, 0.35 ), tired: new Spring( 0, 1.6 ), calm: new Spring( 0, 3 ), glance: new Spring( 0, 7 ), first: new Spring( 0, 5 ), then: new Spring( 0, 3.2 ), brow: new Spring( 0, 9 ), pleased: new Spring( 0, 2.2 ) }; this.lead = human.who === 'female' ? 'R' : 'L'; this.swing = 0; this.swingV = 0; this.mood = 0; this.moodT = 2; this.browT = 4; this.browGo = 0;
		this.seed = seed; this.t = 0; this.clock = offset; this.rep = 0; this.set = 1; this.resting = 0; this.phase = 'pause'; this.nextBlink = 1.5; this.blinkT = 9; this.gazeT = 0; this.gaze = [ 0, 0 ]; this.eye = new THREE.Vector3( 0, 1.4, 5 ); this.p = 0; this.speed = 1;

	}

	tempo() { const f = Math.min( 1, this.rep / this.reps ) ** 2 * ( this.tires ?? 1 ), T = this.time; return { up: T.up + 0.75 * f, hold: T.hold, down: T.down - 0.2 * f, pause: T.pause + 0.35 * f, f }; }

	/** Rep position from the clock inside the current rep. */
	at( c ) {

		const T = this.tempo(), top = this.press.startsTop, over = T.up + T.hold + T.down + T.pause; let done = false;
		if ( top ) { done = c >= over; c = ( c + T.up + T.hold ) % over; } // lifts that begin standing: down first
		if ( c < T.up ) { const x = c / T.up; return { name: 'press', p: jerk( Math.pow( x, 1 + 0.18 * T.f ) ), x, end: done }; }
		c -= T.up; if ( c < T.hold ) return { name: 'hold', p: 1, x: c / T.hold, end: done };
		c -= T.hold; if ( c < T.down ) { const x = c / T.down; return { name: 'lower', p: 1 - jerk( x ) * 0.86 - x * x * ( 3 - 2 * x ) * 0.14, x, end: done }; }
		c -= T.down; return { name: 'pause', p: 0, x: c / T.pause, end: top ? done : c >= T.pause };

	}

	/** Walking, running, pedalling: one unbroken cycle, no rest and no lockout. */
	turn() { const T = this.press.period ?? 1; let end = false; if ( this.clock >= T ) { this.clock %= T; end = true; } const p = this.clock / T; return { name: this.press.beats?.find( ( b ) => p < b[ 0 ] )?.[ 1 ] ?? 'press', p, x: p, end }; }

	update( dt, camera ) {

		dt = Math.min( dt, 0.1 ); this.t += dt; const { s, h } = this, t = this.t;
		let r;
		if ( this.resting > 0 ) {

			this.resting -= dt; r = { name: 'rest', p: this.press.startsTop ? 1 : 0, x: 0 };
			if ( this.resting <= 0 ) { this.rep = 0; this.set ++; this.clock = 0; this.on.set?.( this.set ); }

		} else {

			this.clock += dt * this.speed; r = this.cyc ? this.turn() : this.at( this.clock );
			if ( r.end && this.cyc ) this.on.rep?.( ++ this.rep, this.set ); else if ( r.end ) { this.clock = 0; this.rep ++; this.proud = this.rep >= this.reps ? 2.6 : 0; this.on.rep?.( this.rep, this.set ); if ( this.rep >= this.reps ) { this.resting = this.rest; } }

		}

		this.left = r.name === 'hold' ? ( 1 - r.x ) * this.time.hold : 0; // seconds of the hold still to go
		if ( r.name !== this.phase ) { this.phase = r.name; this.on.phase?.( r.name ); }
		const f = s.tired.to( this.tempo().f, dt ), up = r.name === 'press', down = r.name === 'lower', rest = r.name === 'rest', calm = s.calm.to( rest ? 1 : 0, dt );
		// effort peaks just below eye level, where the lift is hardest, and grows with fatigue
		const stick = Math.exp( - ( ( ( r.p - ( this.press.stick ?? 0.36 ) ) / 0.3 ) ** 2 ) );
		const cyc = this.cyc, long = this.time.hold > 3 && r.name === 'hold', want = this.slow ? 0.08 : cyc ? 0.32 : up ? 0.45 + 0.4 * stick + 0.25 * f : r.name === 'hold' ? 0.5 + 0.2 * f : down ? 0.34 + 0.15 * f : rest ? 0.02 : 0.18;
		const effort = s.effort.to( want, dt );
		// breathe out on the press, in on the way down; pant between sets
		const easy = Math.sin( t * ( cyc && ! this.slow ? 3.1 : 1.7 ) ), pant = Math.sin( t * ( 2.9 - 0.9 * clamp( 1 - this.resting / this.rest, 0, 1 ) ) );
		const breath = s.breath.to( rest ? pant * 0.9 : cyc || long ? easy * 0.7 : up ? - 0.8 : r.name === 'hold' ? - 0.6 : down ? 1.0 : 0.5, dt );
		const exhale = s.ex.to( cyc || long ? 0.35 * Math.max( 0, - easy ) : up ? ss( r.x, 0.18, 0.5 ) : r.name === 'hold' ? 0.5 : rest ? 0.45 + 0.35 * Math.max( 0, - pant ) : 0, dt );
		const drive = s.drive.to( up && ! cyc ? stick : 0, dt );
		// gaze: a fixed point ahead while lifting; at rest it wanders and finds the viewer
		if ( ( this.gazeT -= dt ) < 0 ) {

			this.gazeT = rest ? 1.2 + 1.6 * Math.abs( noise( t * 9, 3 ) ) : 0.7 + 1.8 * Math.abs( noise( t * 7, 1 ) );
			this.look = rest ? Math.abs( noise( t * 5, this.seed ) ) < 0.42 : false; this.meet = ! rest && ! this.cyc && Math.abs( noise( t * 6.1, this.seed + 2 ) ) < 0.22; // now and then a glance at whoever is watching, with the eyes, between two efforts
			this.gaze = rest ? [ noise( t * 11, 2 ) * 26, noise( t * 13, 4 ) * 9 - 6 ] : [ noise( t * 11, 2 ) * 3.5, noise( t * 13, 4 ) * 2 ];

		}

		const head = h.pose.at( 'head' ); let [ gx, gy ] = this.gaze;
		if ( ( this.look || this.watch ) && camera ) { const d = h.root.worldToLocal( this.eye.copy( camera.position ) ).sub( head ); const a = Math.atan2( d.x, d.z ) * 57.3, b = - Math.atan2( d.y - 0.05, Math.hypot( d.x, d.z ) ) * 57.3; if ( Math.abs( a ) < 62 ) { gx = a; gy = clamp( b, - 22, 18 ); } }
		const met = s.glance.to( this.meet && effort < 0.42 && camera ? 1 : 0, dt ); let ex = 0, ey = 0; if ( met > 0.01 && ! this.look && ! this.watch && camera ) { const d = h.root.worldToLocal( this.eye.copy( camera.position ) ).sub( head ), a = Math.atan2( d.x, d.z ) * 57.3, b = - Math.atan2( d.y - 0.05, Math.hypot( d.x, d.z ) ) * 57.3; if ( Math.abs( a ) < 34 ) { ex = ( a - gx ) * met; ey = ( clamp( b, - 16, 14 ) - gy ) * met; } this.seen = Math.abs( a ) < 34; } else this.seen = !! ( this.look || this.watch );
		s.gx.to( gx, dt ); s.gy.to( gy, dt ); // eyes jump first, the head follows late and only part of the way
		const hy = s.hy.to( gx * 0.62, dt ), hp = s.hp.to( gy * 0.55 - effort * 1.5, dt );
		const shake = ( f * effort ) * 0.0035 * ( Math.sin( t * 47 ) * Math.sin( t * 31 + 1 ) - 1 ); // only ever below the target, so lockout never clips it
		const p = this.p = cyc ? r.p : clamp( r.p + shake * ss( r.p, 0.05, 0.2 ), 0, 1 );
		{ // Arms and weights hang from a body that speeds up and slows down: a damped pendulum, pushed by how fast the movement goes. It lags, swings past and settles by itself. + on the way up
			const vel = cyc || this.was === undefined || dt < 1e-4 ? 0 : ( p - this.was ) / dt, push = clamp( vel / 1.6, - 1, 1 ); this.was = p; for ( let left = dt; left > 1e-5; left -= 0.02 ) { const q = Math.min( 0.02, left ); this.swingV += ( 17.6 * ( push - this.swing ) - 3.5 * this.swingV ) * q; this.swing += this.swingV * q; } }
		this.press.life = ( this.life ??= new HandLife( this.seed ) ).step( dt, t, { name: r.name, x: r.x, effort }, this.press ); this.info = this.press.solve( { p, effort, breath, drive, swing: this.swing, sway: noise( t * 0.8, this.seed ) * ( 0.6 + f ), look: [ hy, hp ] } );
		this.eyes( s.gx.x - hy + ex, s.gy.x - hp + ey );
		this.face( dt, { effort, exhale, breath, f, calm } );
		// skin over the set: flush comes quickly, sweat builds and stays
		h.setSkin( { sweat: s.sweat.to( clamp( 0.15 + ( ( this.set - 1 ) * 0.25 ) + 0.55 * Math.min( 1, this.rep / this.reps ), 0, 0.92 ), dt ), flush: 0.25 * effort + 0.35 * f } );
		h.commit( t, dt );
		return r;

	}

	eyes( yaw, pitch ) {

		const P = this.h.pose, y = clamp( yaw, - 30, 30 ) * Math.PI / 180, x = clamp( pitch, - 20, 20 ) * Math.PI / 180, q = new THREE.Quaternion().setFromEuler( new THREE.Euler( x, y, 0, 'YXZ' ) );
		for ( const s of 'LR' ) P.world( `eye.${ s }`, P.rot( 'head' ).clone().multiply( q ) );
		this.lid = clamp( pitch / 60, - 0.12, 0.3 );

	}

	face( dt, { effort, exhale, breath, f, calm } ) {

		const h = this.h, F = LOOKS[ h.who ].face, m = ( k, v ) => h.setMorph( k, clamp( ( F[ k ] ?? 0 ) + v, 0, 1 ) );
		if ( this.t > this.nextBlink ) { this.blinkT = 0; this.nextBlink = this.t + 1.6 + 3.4 * Math.abs( noise( this.t * 17, this.seed + 6 ) ); }
		this.blinkT += dt; const b = this.blinkT, blink = b < 0.075 ? ss( b, 0, 0.075 ) : 1 - ss( b, 0.1, 0.26 );
		const e = Math.max( 0, effort - 0.3 ) * 1.4, w = 0.75 + 0.5 * f;
		for ( const s of 'LR' ) m( `blink${ s }`, Math.max( blink, Math.max( 0, this.lid ) * 0.6 ) );
		// composed: the work shows around the eyes and jaw, the mouth stays shut
		m( 'squint', e * 0.42 * w ); m( 'browDown', e * 0.40 * w ); m( 'browInner', - e * 0.3 + 0.06 * calm ); m( 'browUp', - e * 0.3 );
		m( 'sneer', e * 0.07 * w ); m( 'flare', Math.max( 0, breath ) * 0.4 + e * 0.2 ); m( 'press', e * 0.22 - exhale * 0.18 );
		m( 'platysma', e * 0.32 * w );
		// a small smile lives in the face: one corner leads, the other follows late and less. It warms when eyes meet, and once the set is done; hard work wipes it away
		if ( ( this.moodT -= dt ) < 0 ) { this.moodT = 2.4 + 3 * Math.abs( noise( this.t * 3.3, this.seed + 9 ) ); this.mood = 0.04 + 0.08 * Math.abs( noise( this.t * 5.7, this.seed + 4 ) ); } this.proud = Math.max( 0, ( this.proud ?? 0 ) - dt );
		const s = this.s, warm = ( 1 - Math.min( 1, e * 1.7 ) ) * ( this.mood * ( 0.55 + 0.45 * calm ) + ( this.seen ? 0.08 : 0 ) ) + ( s.pleased.to( this.proud > 0 ? 1 : 0, dt ) ) * 0.07, a = s.first.to( warm, dt ), b2 = s.then.to( warm * 0.62, dt ), tight = 1 - Math.min( 1, e * 1.3 ), L = this.lead === 'L';
		for ( const [ x, v ] of [ [ 'L', L ? a : b2 ], [ 'R', L ? b2 : a ] ] ) h.setMorph( `smile${ x }`, clamp( ( F[ `smile${ x }` ] ?? 0 ) * tight + v, 0, 0.42 ) );
		// brows greet and wonder, one a little more than the other, for a moment
		if ( ( this.browT -= dt ) < 0 ) { this.browT = 3.5 + 5 * Math.abs( noise( this.t * 2.9, this.seed + 12 ) ); this.browGo = 0.55; } this.browGo = Math.max( 0, this.browGo - dt ); const up = s.brow.to( this.browGo > 0 ? 0.30 * tight : 0, dt );
		m( `browOut${ this.lead }`, up ); m( `browOut${ L ? 'R' : 'L' }`, up * 0.35 ); m( 'squint', e * 0.42 * w + ( a + b2 ) * 0.22 ); // a real smile reaches the eyes

	}

}
