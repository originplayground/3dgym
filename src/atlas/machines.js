// Machine exercises. Every machine is first set up for this body the way a trainer would do it: seat so that the handles meet the right
// place, pads so that the joint sits on the machine's own axis. Then the machine's real mechanism decides where hands and feet can go.
import { PALM } from '../humans/grip.js';
import * as THREE from 'three';
import { V, eul, lerp, clamp, smooth, rad, SIDES } from './move.js';
import * as K from './kit.js';

const sg = ( i ) => i ? - 1 : 1, DOWN = V( 0, - 1, 0 ), up = V( 0, 1, 0 );
const width = ( label, min, max, male, female = male ) => ( { label, min, max, step: 0.05, unit: '× shoulders', male, female } );
const deg = ( label, min, max, male, female = male ) => ( { label, min, max, step: 1, unit: '°', male, female } );
const bisect = ( f, a, b, n = 18 ) => { const s = Math.sign( f( a ) ); if ( s === Math.sign( f( b ) ) ) return Math.abs( f( a ) ) < Math.abs( f( b ) ) ? a : b; for ( let k = 0; k < n; k ++ ) { const c = ( a + b ) / 2; if ( Math.sign( f( c ) ) === s ) a = c; else b = c; } return ( a + b ) / 2; };
/** Arm pads end at the armpit. These two are deeper than Nova's upper arm is long, so hers is cut shorter (metres). */
const PAD_TRIM = { curl: { male: 0.045, female: 0.06 }, press: { male: 0.045, female: 0.068 } };
const build = ( id, o = {}, turn = 0 ) => Object.assign( async () => { const m = await K.machine( id, o ), g = K.group( m ); m.rotation.y = turn; m.userData.setHandles?.( 'released', { animate: false } ); g.userData.k = m; g.updateMatrixWorld( true ); return g; }, { id } );
/** Put a part that was moved to fit somebody back where the machine has it; gives that place. */
const home = ( o ) => o.position.copy( o.userData.home ??= o.position.clone() );
/** Horizontal distance from hip to ankle for a seated knee angle. */
const reachFoot = ( e, hy, knee, floor = 0 ) => { const D = e.D, L = Math.sqrt( D.thigh ** 2 + D.shank ** 2 + 2 * D.thigh * D.shank * Math.cos( knee * rad ) ), y = hy - floor - D.ankle; return Math.sqrt( Math.max( 0.02, L * L - y * y ) ); };
/** Two points well inside the flat part of a back pad, low and high. */
function padLine( m, cx, back, from = 3 ) { const b = new THREE.Box3(); m.traverse( ( o ) => { if ( o.isMesh && back.test( o.name ) ) b.expandByObject( o ); } ); const h = b.max.y - b.min.y; return [ 0.3, 0.75 ].map( ( k ) => K.hit( m, V( cx, b.min.y + h * k, from ), V( 0, 0, - 1 ), back ).p ); }
/** Sitting against a back pad: the pad's slope and the seat's height come from the machine by ray cast. */
function sit( e, { cx = 0, z, seat = /seat/, back = /back/ } ) {

	const D = e.D, m = e.m.userData.k, top = K.hit( m, V( cx, 3, z ), DOWN, seat ).p.y, [ a, b ] = padLine( m, cx, back ), k = ( b.z - a.z ) / ( b.y - a.y ), rec = - Math.atan( k ) / rad, tilt = Math.atan2( D.back - D.butt, D.trunk ) / rad, hy = top + D.under;
	return { top, rec, q: eul( - rec + tilt, 0, 0 ), hips: V( cx, hy, a.z + ( hy - a.y ) * k + ( D.butt - 0.014 ) / Math.cos( rec * rad ) ), lean: - rec + tilt, pad: { o: a, n: V( 0, Math.sin( rec * rad ), Math.cos( rec * rad ) ) } };

}
/** Both feet flat, thighs close to level. When the seat is high for this person they get a low step, as a trainer would give them. */
const feet = ( e, T, { knee = 92, wide = 0.19, out = 12, cx = 0, floor = 0, rise = 0 } = {} ) => { K.footstep( e.m, {} ); e.S.step = 0; const D = e.D, drop = T.hips.y - floor - D.ankle - D.shank * Math.sin( Math.min( 90, knee ) * rad ), most = Math.sin( 11 * rad ) * D.thigh; if ( rise || drop > most + 0.015 ) { floor += Math.max( rise, Math.ceil( ( drop - most ) * 100 ) / 100 ); K.footstep( e.m, { h: floor, x: cx, w: wide * 2 + 0.17, z: T.hips.z + reachFoot( e, T.hips.y, knee, floor ) + 0.06 } ); e.S.step = floor; } const z = T.hips.z + reachFoot( e, T.hips.y, knee, floor ); return SIDES.map( ( s, i ) => ( { p: V( cx + sg( i ) * wide, floor, z ), out, pole: V( sg( i ) * wide * 1.2, 1, 1.2 ) } ) ); };
const shoulderAt = ( e, T, up0 ) => up0.S.clone().setX( 0 ).applyQuaternion( T.q ).add( T.hips );

/** Lever-arm machines: the grip is read off each arm's own foam sleeve and carried along by the arm. */
function levers( e, dir, name = /foam|grip/ ) {

	const m = e.m.userData.k, ud = m.userData; ud.setArmsBoth( 0 ); m.updateMatrixWorld( true );
	const arms = ud.arms.map( ( a ) => ( { a, x: a.gripLocal.clone().applyMatrix4( a.group.matrixWorld ).x, g: K.gripNear( a.group, a.gripLocal, { name } ) } ) ).sort( ( p, q ) => q.x - p.x );
	if ( ud.long ) for ( const a of ud.arms ) a.group.scale.set( 1, ud.long, ud.long ); m.updateMatrixWorld( true ); arms.forEach( ( k, i ) => { const w = k.g.a.clone().transformDirection( k.a.group.matrixWorld ), t = dir( i ); if ( w.dot( t ) < 0 ) k.g.a.negate(); } ); { const a = arms[ 0 ].g.a, k = ud.long ?? 1, w = V( a.x, a.y, a.z ), u = V( 1, 0, 0 ).addScaledVector( w, - w.x ).normalize(), v = w.clone().cross( u ), wide = ( d ) => Math.hypot( d.x, d.y * k, d.z * k ); e.barR = arms[ 0 ].g.r * ( wide( u ) + wide( v ) ) / 2; } // an arm made longer has a thicker handle too
	{ // both handles are the same part mirrored: use the straighter reading for both

		const W = arms.map( ( k ) => ( { p: k.g.p.clone().applyMatrix4( k.a.group.matrixWorld ), a: k.g.a.clone().transformDirection( k.a.group.matrixWorld ) } ) ), b = ( arms[ 0 ].g.spread ?? 0 ) <= ( arms[ 1 ].g.spread ?? 0 ) ? 0 : 1, o = 1 - b, inv = arms[ o ].a.group.matrixWorld.clone().invert(); arms[ o ].g.p = W[ b ].p.clone().multiply( V( - 1, 1, 1 ) ).applyMatrix4( inv ); arms[ o ].g.a = W[ b ].a.clone().multiply( V( - 1, 1, 1 ) ).transformDirection( inv );

	}
	return ( u ) => { ud.setArmsBoth( u ); m.updateMatrixWorld( true ); return arms.map( ( { a, g } ) => ( { p: g.p.clone().applyMatrix4( a.group.matrixWorld ), a: g.a.clone().transformDirection( a.group.matrixWorld ) } ) ); };

}
/** Seat height at which `want( T, grips )` (a distance in metres) is smallest. */
function fitSeat( e, n, make, want ) { const ud = e.m.userData.k.userData; let best, d = 1e9; for ( let h = 0; h < n; h ++ ) { ud.setSeatHeight( h ); e.m.updateMatrixWorld( true ); const T = make(), w = Math.abs( want( T ) ); if ( w < d ) { d = w; best = h; } } ud.setSeatHeight( best ); e.m.updateMatrixWorld( true ); e.S.seatHole = best + 1; const T = make(); if ( ! T.pad ) return T; return e.rest( T, { ...T.pad, sink: 0.012, seat: { o: V( 0, T.top, 0 ), n: up }, arms: SIDES.map( ( s, i ) => ( { u: e.arm( i, 60, 55 ), elbow: 100, palm: V( 0, - 1, 0 ), scap: [ - 3, - 8 ] } ) ) } ); }
/** Last correction in the real working pose, against the real padding: buttocks and thighs on the seat, back on its pad, head clear of it. */
function sitDown( e, p = 0.5 ) {

	const S = e.S, T = S.T, seat = e.solid( /seat.*vinyl/ ); if ( ! T.pad ) return e.perch( T, seat, 0.018, p, 'seat' ); const back = e.solid( /back.*vinyl/ ); for ( let n = 0; n < 2; n ++ ) { e.rest( T, { ...T.pad, on: back, sink: 0.012, seat: { o: V( 0, T.top, 0 ), n: up, on: seat, parts: 'seat' }, at: p } ); e.solve( { p } ); if ( e.gap( 'head', back ) < - 0.006 ) S.neck = e.root( ( x ) => { S.neck = x; e.solve( { p } ); return e.gap( 'head', back ) + 0.005; }, 0, 36 ); }

}
/** Feet again once the hips have settled. Thighs that slope into the seat get the feet on a step; a seat deeper than this person's thigh is long gets the feet further forward, until the calves clear its edge. */
function plantAgain( e, o ) {

	const S = e.S, seat = e.solid( /seat.*vinyl/ ); let rise = 0;
	for ( let k = o.knee; ; k -= 6 ) { for ( let n = 0; n < 8; n ++ ) { S.feet = feet( e, S.T, { ...o, knee: k, rise } ); e.solve( { p: 0.5 } ); const g = - 0.014 - e.gap( 'thigh', seat ); if ( g < 0.003 || rise > 0.3 ) break; rise = Math.ceil( ( Math.max( rise, S.step ) + g * 1.3 ) * 200 ) / 200; } if ( k < 52 || e.gap( 'shin', seat ) > - 0.008 ) break; }

}
/** Move each foot to the nearest place where the shoe is clear of the machine: sideways first, then a little back or forward, both feet alike. */
function clearFeet( e, name, cx, a, b, want, along = [ 0 ] ) {

	const S = e.S, solid = e.solid( name ), z0 = S.feet.map( ( f ) => f.p.z ); let best, d = - 9;
	for ( const z of along ) { const at = S.feet.map( ( f, i ) => { f.p.z = z0[ i ] + z; let bx = f.p.x, m = - 9; for ( let x = a; x < b; x += 0.012 ) { f.p.x = cx + sg( i ) * x; e.solve( { p: 0 } ); const g = Math.min( e.gap( 'foot shin', solid, SIDES[ i ] ), 0.004 ) - Math.abs( x - want ) * 0.02 - Math.abs( z ) * 0.03; if ( g > m ) { m = g; bx = f.p.x; } } return [ bx, m ]; } ), m = Math.min( at[ 0 ][ 1 ], at[ 1 ][ 1 ] ); if ( m > d ) { d = m; best = at.map( ( k, i ) => [ k[ 0 ], z0[ i ] + z ] ); } if ( d > - 0.006 ) break; }
	S.feet.forEach( ( f, i ) => { [ f.p.x, f.p.z ] = best[ i ]; } );

}
/** Knee machines: the knee stays on the axis while the hips are raised about it until thighs and buttocks only press in as far as padding gives, then the trunk leans back until the shoulder blades meet the pad. */
function settleKnee( e ) {

	const S = e.S; S.y0 = S.k.y; const seat = e.solid( /^seat.*vinyl/ ), back = e.solid( /back pad.*vinyl/ ); for ( let n = 0; n < 12; n ++ ) {

		e.solve( { p: 0.5 } ); const c = - 0.018 - e.gap( 'seat', seat ), w = - 0.026 - e.gap( 'thigh', seat ), y = clamp( w - c * 0.5, - 0.006, 0.006 ); S.thigh -= clamp( c - y, - 0.01, 0.01 ) / e.D.thigh / rad; S.k.y = clamp( S.k.y + y, S.y0, S.y0 + ( e.X.ride?.[ e.h.who ] ?? 0.024 ) ); const t = S.thigh * rad; S.hips = S.k.clone().add( V( 0, Math.cos( t ), - Math.sin( t ) ).multiplyScalar( e.D.thigh ) ); // the knee may ride a little ( 'ride' ) above the axis so that the thigh lies on the cushion, not in it
		const b = e.gap( 'back', back ) + 0.010; S.q.premultiply( eul( - clamp( b / ( e.D.trunk * 0.72 ), - 0.1, 0.1 ) / rad, 0, 0 ) ); if ( Math.abs( c ) < 0.001 && Math.abs( b ) < 0.0015 ) break;

	}

}
/** Sleds and swings with shoulder pads: the body goes up under the pads until the shoulders touch them, and lies back on the back pad. part: what carries the pads. */
function underPads( e, part, pads, back ) {

	const S = e.S, all = e.S; void all; for ( let n = 0; n < 14; n ++ ) {

		e.solve( { p: 0.5 } ); const T = S.at(), up1 = V( 0, 1, 0 ).applyQuaternion( T.q ), out = V( 0, 0, 1 ).applyQuaternion( T.q ), P = e.solid( pads ), B = e.solid( back ), k = e.gap( 'upper', P ) + 0.014, a = e.gap( 'seat', B ) + 0.012, b = e.gap( 'back', B ) + 0.012;
		T.hips.addScaledVector( up1, clamp( k, - 0.03, 0.02 ) ).addScaledVector( out, - clamp( a, - 0.02, 0.02 ) ); T.q.premultiply( eul( - clamp( ( b - a ) / ( e.D.trunk * 0.72 ), - 0.05, 0.05 ) / rad, 0, 0 ) ); S.at = ride( part, T.hips, T.q ); if ( Math.abs( k ) + Math.abs( a ) + Math.abs( b ) < 0.004 ) break;

	}
	S.range(); e.solve( { p: 0.5 } );

}
/** The part of the machine's stroke this body can use: from `a` until the arms are `soft` of their full length. */
const strokeEnd = ( e, at, sh, L, soft, a = 0, b = 1 ) => bisect( ( u ) => { const g = at( u )[ 0 ].p; return Math.hypot( g.x - e.D.shX, g.y - sh.y, g.z - sh.z ) - L * soft; }, a, b );

const PRESS = { press: 'Press', hold: 'Elbows soft, not locked', lower: 'Return with control', pause: 'Stop before the stack or arm rests' };
const pressing = ( o ) => ( {
	group: 'Push', loads: [], view: { az: 0.75, el: 0.08 }, stick: 0.3, phases: { ...PRESS, ...o.phases }, muscles: o.muscles, form: {}, label: o.label, kit: o.kit, touch: o.touch, rig: o.long ? async ( h ) => { const m = await build( o.id )( h ); m.userData.k.userData.long = o.long; return m; } : build( o.id ),
	setup( e ) { const S = e.S, at = S.at = levers( e, ( i ) => V( sg( i ), - 0.2, 0 ) ), up0 = S.up0 = e.probe( o.elev ?? 80, 75, { scap: [ - 3, - 8 ] } ), T = S.T = fitSeat( e, 9, () => sit( e, o.sit ), ( t ) => at( 0 )[ 0 ].p.y - shoulderAt( e, t, up0 ).y - o.start * e.D.trunk ), sh = shoulderAt( e, T, up0 ); S.u0 = o.u0 ?? 0; S.u1 = strokeEnd( e, at, sh, up0.L, o.soft ?? 0.96, S.u0 ); S.feet = feet( e, T, { knee: o.knee ?? 82 } ); e.wrap(); },
	ready( e ) { const S = e.S; for ( let n = 0; n < 2; n ++ ) { sitDown( e ); plantAgain( e, { knee: o.knee ?? 82 } ); } S.u1 = strokeEnd( e, S.at, e.h.pose.at( 'upperarm01.L' ).clone(), S.up0.L, o.soft ?? 0.96, S.u0 ); for ( let n = 0; n < 60; n ++ ) { e.solve( { p: 0 } ); if ( e.angles().L.elbow < ( o.open ?? 140 ) ) break; S.u0 += 0.01; } for ( let n = 0; n < 30; n ++ ) { e.solve( { p: 1 } ); if ( e.slack < 0.002 ) break; S.u1 -= 0.006; } for ( let n = 0; n < 40 && S.u1 < 1; n ++ ) { S.u1 = Math.min( 1, S.u1 + 0.01 ); e.solve( { p: 1 } ); if ( e.slack > 0.002 || e.angles().L.elbow < 16 ) { S.u1 -= 0.01; break; } } },
	pose( e, p ) { const S = e.S, g = S.at( lerp( S.u0, S.u1, p ) ); return { hips: S.T.hips, q: S.T.q, spine: [ - 4 ], neck: [ S.neck ?? clamp( - S.T.lean * 0.6, 0, 24 ) ], foot: S.feet, hand: () => SIDES.map( ( s, i ) => ( { p: g[ i ].p, a: g[ i ].a, pole: V( sg( i ) * ( o.side ?? 0.62 ), o.drop ?? - 0.9, o.fwd ?? - 0.1 ), scap: [ o.elev > 120 ? 2 : - 3, lerp( - 12, - 5, p ) ], fit: 1, reach: 0.998 } ) ) }; },
} );

const PULL = { press: 'Pull with the elbows', hold: 'Shoulder blades back and down', lower: 'Let the arms go long', pause: 'Stay tall' };
const pulling = ( o ) => ( {
	group: 'Pull', loads: [], view: o.view ?? { az: 0.9, el: 0.08 }, phases: { ...PULL, ...o.phases }, muscles: o.muscles, form: {}, label: o.label, kit: o.kit, rig: build( o.id ),
	setup( e ) {

		e.m.traverse( ( k ) => { if ( k.isMesh && ( /thigh.*(vinyl|board|roller|sleeve)/.test( k.name ) || ( o.snug && o.pad.test( k.name ) ) ) ) home( k ); } ); const D = e.D, S = e.S, m = e.m.userData.k, at = S.at = levers( e, o.axis, o.tip ? /tip/ : undefined ), up0 = S.up0 = e.probe( o.elev, 75, { scap: [ o.elev > 120 ? 5 : 0, 8 ] } ), lean = o.lean ?? 0;
		const make = () => { const top = K.hit( m, V( 0, 3, o.seatZ ), DOWN, /seat pad/ ).p.y, hy = top + D.under, sh0 = V( 0, up0.S.y, up0.S.z ).applyQuaternion( eul( lean, 0, 0 ) ), h = o.pad ? K.hit( m, V( 0, hy + D.trunk * 0.62, o.seatZ - 0.2 ), V( 0, 0, 1 ), o.pad ) : null; const z = h && ! o.free ? h.p.z - D.chest - Math.sin( lean * rad ) * D.trunk * 0.65 : o.seatZ; void sh0; return { top, lean, q: eul( lean, 0, 0 ), hips: V( 0, hy, z ) }; };
		const T = S.T = fitSeat( e, 10, make, ( t ) => o.want( at, shoulderAt( e, t, up0 ), up0, D, t ) );
		const sh = shoulderAt( e, T, up0 ), far = ( u ) => { const g = at( u )[ 0 ].p; return Math.hypot( g.x - D.shX, g.y - sh.y, g.z - sh.z ) - up0.L * 0.992; }; S.u0 = far( 0 ) > 0 ? bisect( far, 0, 0.7 ) : 0; S.u1 = o.end;
		if ( m.userData.setThighPad ) { let b = 0, d = 9; for ( let k = 0; k < 8; k ++ ) { m.userData.setThighPad( k ); m.updateMatrixWorld( true ); const h = K.hit( m, V( 0.1, T.top + 0.02, T.hips.z + D.thigh * 0.72 ), up, /thigh/ ); if ( ! h ) continue; const gap = h.p.y - ( T.hips.y + D.under * 0.72 ); if ( gap > - 0.012 && gap < d ) { d = gap; b = k; } } m.userData.setThighPad( b ); S.pad = b + 1; }
		S.feet = o.feet ? o.feet( e, T, m ) : feet( e, T, { knee: 94, wide: o.wide ?? 0.17 } ); e.wrap();

	},
	ready( e ) { // the thigh roller comes down as far as the thighs allow, no further
		const chest = o.pad && o.snug && e.solid( o.pad ), frame = !! o.feet; for ( let n = 0; n < 2; n ++ ) { sitDown( e ); if ( chest ) e.S.T.hips.z = e.root( ( z ) => { e.S.T.hips.z = z; e.solve( { p: 0.5 } ); return e.gap( 'seat thigh back', chest ) + 0.016; }, e.S.T.hips.z - 0.06, e.S.T.hips.z + 0.03 ); else if ( o.pad ) { const front = e.solid( o.pad ); for ( let q = 0; q < 6; q ++ ) { const g = - 0.012 - Math.min( e.gap( 'thigh', front ), e.gap( 'back', front ) ); if ( g < 0.001 ) break; e.S.T.hips.z -= g; e.solve( { p: 0.5 } ); } } if ( frame ) clearFeet( e, /frame|arm/, 0, 0.07, 0.17, 0.12 ); if ( ! o.feet ) plantAgain( e, { knee: 94, wide: o.wide ?? 0.17 } ); } const S = e.S, ud = e.m.userData.k.userData; if ( chest ) { // thick thighs under the pad would hold the chest off it: the pad goes up its post until chest and thighs both have room
			const pads = []; e.m.traverse( ( k ) => { if ( k.isMesh && o.pad.test( k.name ) ) pads.push( [ k, home( k ).clone(), V( 0, 1, 0 ).applyQuaternion( k.parent.getWorldQuaternion( new THREE.Quaternion() ).invert() ) ] ); } );
			for ( let h = 0; h < 0.13; h += 0.015 ) { for ( const [ k, at, y ] of pads ) k.position.copy( at ).addScaledVector( y, h ); e.m.updateMatrixWorld( true ); const c = e.solid( o.pad ); S.T.hips.z = e.root( ( z ) => { S.T.hips.z = z; e.solve( { p: 0.5 } ); return e.gap( 'seat thigh back', c ) + 0.012; }, S.T.hips.z - 0.06, S.T.hips.z + 0.09 ); if ( e.gap( 'back', c ) < - 0.004 && [ 0, 1 ].every( ( p ) => { e.solve( { p } ); return e.gap( 'back', c ) < 0.001; } ) ) break; }

		} for ( let n = 0; n < 40; n ++ ) { e.solve( { p: 0 } ); if ( e.slack < 0.002 ) break; S.u0 += 0.008; } if ( ! ud.setThighPad ) return; const pin = Array.from( { length: 9 }, ( _, k ) => { ud.setThighPad( k ); e.m.updateMatrixWorld( true ); const b = new THREE.Box3(); e.m.traverse( ( o ) => { if ( o.isMesh && /thigh.*(vinyl|board|roller|sleeve)/.test( o.name ) ) b.expandByObject( o ); } ); return [ k, b.min.y ]; } ).sort( ( a, b ) => b[ 1 ] - a[ 1 ] ); let best = pin[ 0 ][ 0 ]; for ( const [ k ] of pin ) { ud.setThighPad( k ); e.m.updateMatrixWorld( true ); e.solve( { p: 0.5 } ); if ( e.gap( 'thigh', e.solid( /thigh.*(vinyl|board|roller|sleeve)/ ) ) < - 0.013 ) break; best = k; } /* from the highest pin down, until the next one would press too deep */ ud.setThighPad( best ); S.pad = best + 1; e.solve( { p: 0.5 } ); for ( let r = 0; r < 30; r ++ ) { const g = e.gap( 'thigh', e.solid( /thigh.*(vinyl|board|roller|sleeve)/ ) ); if ( g > - 0.013 ) break; const up = new Set(); e.m.traverse( ( o ) => { if ( o.isMesh && /thigh.*(vinyl|board|roller|sleeve)/.test( o.name ) ) up.add( o ); } ); for ( const o of up ) o.position.add( V( 0, 0.004, 0 ).applyQuaternion( o.parent.getWorldQuaternion( new THREE.Quaternion() ).invert() ) ); e.m.updateMatrixWorld( true ); } /* up in small steps: a thigh that is deep in the pad is near its far side, so one reading cannot say how far to go */ e.m.updateMatrixWorld( true ); // thicker thighs than the last hole allows for
	},
	pose( e, p ) { const S = e.S, g = S.at( lerp( S.u0, S.u1, p ) ), l = ( S.lean ?? o.lean ?? 0 ) + lerp( 0, o.back ?? 0, smooth( p, 0.1, 0.9 ) ); return { hips: S.T.hips, q: eul( l, 0, 0 ), spine: [ lerp( 2, - 6, p ) ], neck: [ o.look ? lerp( - 14, 2, p ) : - l * 0.5 ], foot: S.feet, hand: () => SIDES.map( ( s, i ) => ( { p: g[ i ].p, a: g[ i ].a, pole: V( sg( i ) * ( o.out ?? 0.5 ), - 0.8, - 0.4 ), scap: [ lerp( o.elev > 120 ? 5 : 0, - 5, p ), lerp( 8, - 14, p ) ], fit: 1, reach: 0.998 } ) ) }; },
} );

/** Sled travel that may go past the catches: pressing the sled off its rest lifts it a little further up the same rail. */
const beyond = ( ud ) => { const s = ud.parts.sled; ud.setSledTravel( 1 ); const p1 = s.position.clone(); ud.setSledTravel( 0 ); const p0 = s.position.clone(), d = p0.clone().sub( p1 ); return ( u ) => { ud.setSledTravel( Math.max( 0, u ) ); if ( u < 0 ) s.position.copy( p0 ).addScaledVector( d, - u ); s.updateMatrixWorld( true ); }; };
/** A pose fixed to a moving part (sled, swinging pad): remember it in that part's own frame. */
const ride = ( obj, hips, q ) => { obj.updateWorldMatrix( true, false ); const inv = obj.matrixWorld.clone().invert(), qi = new THREE.Quaternion().setFromRotationMatrix( inv ), h = hips.clone().applyMatrix4( inv ), r = qi.multiply( q ); return () => { obj.updateWorldMatrix( true, false ); return { hips: h.clone().applyMatrix4( obj.matrixWorld ), q: new THREE.Quaternion().setFromRotationMatrix( obj.matrixWorld ).multiply( r ) }; }; };

/** Leg extension and both curls: knee joint on the machine's axis, shin (or calf) against its roller. */
function kneeAxis( e ) { const ud = e.m.userData.k.userData; const at = V(); ud.parts.arm.updateWorldMatrix( true, false ); return at.setFromMatrixPosition( ud.parts.arm.matrixWorld ); }
/** Shank direction in the sagittal plane when the roller's centre line is at R and touches the front (+1) or the back (-1) of the shin. */
function shankOn( K0, R, gap, side ) { const v = V( 0, R.y - K0.y, R.z - K0.z ), d = v.length(), a = Math.atan2( v.z, - v.y ), b = Math.asin( clamp( gap / d, - 0.9, 0.9 ) ); return ( a - side * b ) / rad; } // degrees forward of hanging
const rollerAt = ( m ) => { const r = m.userData.parts.roller; let o; r.traverse( ( k ) => { if ( k.isMesh && /vinyl/.test( k.name ) ) o = k; } ); o.geometry.computeBoundingBox(); return () => { m.updateMatrixWorld( true ); return o.geometry.boundingBox.getCenter( V() ).applyMatrix4( o.matrixWorld ); }; };
/** Free leg from world directions: thigh and shank angle in degrees forward of hanging. */
const legFrom = ( e, q, i, thigh, shank, ankle, abd = 0 ) => { const inv = q.clone().invert(), dir = ( a ) => V( sg( i ) * Math.sin( abd * rad ), - Math.cos( a * rad ), Math.sin( a * rad ) ).normalize().applyQuaternion( inv ), k = thigh - shank; return { dir: dir( thigh ), knee: Math.max( 1.5, k ), bend: dir( thigh - 90 ), ankle }; };

export const MACHINES = {
	legext: {
		label: 'Leg extension', ride: { male: 0.034 }, group: 'Legs', kit: 'Selectorized leg extension', loads: [], view: { az: 1.25, el: 0.1 }, phases: { press: 'Straighten the knees', hold: 'Squeeze the thigh', lower: 'Lower for two to three seconds', pause: 'Stay in contact with the pad' }, muscles: { quads: 1, tfl: 0.2 }, form: { top: deg( 'Knee bend at the top', 0, 45, 6 ), bottom: deg( 'Knee bend at the start', 60, 100, 92 ) }, rig: build( 'leg-extension' ), barR: 0.016,
		setup( e, f ) {

			const D = e.D, S = e.S, m = e.m.userData.k, ud = m.userData, cx = S.cx = 0.263, k = kneeAxis( e ).setX( cx ), h1 = K.hit( m, V( cx - 0.12, 2, k.z - 0.10 ), DOWN, /seat/ ).p, h2 = K.hit( m, V( cx - 0.12, 2, k.z - 0.32 ), DOWN, /seat/ ).p, slope = Math.atan2( h1.y - h2.y, h1.z - h2.z ) / rad; S.thigh = 90 + slope;
			const hips = k.clone().add( V( 0, Math.cos( S.thigh * rad ), - Math.sin( S.thigh * rad ) ).multiplyScalar( D.thigh ) ); let best = 1, d = 9; for ( let n = 1; n <= 5; n ++ ) { ud.setBackPad( n ); m.updateMatrixWorld( true ); const b = K.hit( m, V( cx, hips.y + 0.12, 3 ), V( 0, 0, - 1 ), /back pad/ ); const b2 = K.hit( m, V( cx, hips.y + 0.36, 3 ), V( 0, 0, - 1 ), /back pad/ ); if ( ! b2 ) continue; const kk = ( b2.p.z - b.p.z ) / ( b2.p.y - b.p.y ); let g = ( hips.z - ( b.p.z - kk * 0.12 ) ) / Math.hypot( 1, kk ) - D.butt; if ( g < - 0.006 ) g = 1 - g; if ( g < d ) { d = g; best = n; } } ud.setBackPad( best ); S.pad = best; m.updateMatrixWorld( true );
			const a = K.hit( m, V( cx, hips.y + 0.14, 3 ), V( 0, 0, - 1 ), /back pad/ ).p, b = K.hit( m, V( cx, hips.y + 0.40, 3 ), V( 0, 0, - 1 ), /back pad/ ).p, rec = - Math.atan2( b.z - a.z, b.y - a.y ) / rad, tilt = Math.atan2( D.back - D.butt, D.trunk ) / rad; S.q = eul( - rec + tilt, 0, 0 ); S.gap = d; S.hips = hips; S.k = k; const r = rollerAt( m );
			let bp = 1; d = 9; for ( let n = 1; n <= 5; n ++ ) { ud.setAnklePad( n ); const g = Math.abs( r().distanceTo( k.clone().setX( r().x ) ) - D.shank * 0.86 ); if ( g < d ) { d = g; bp = n; } } ud.setAnklePad( bp ); S.ankle = bp; S.sh = ( u ) => { ud.setExtension( u ); return shankOn( k, r(), 0.058 + 0.043 * D.H, 1 ); }; ud.setStartPosition?.( 1 ); S.range = () => { S.u0 = bisect( ( u ) => S.thigh - S.sh( u ) - f.bottom, 0, 0.6 ); S.u1 = bisect( ( u ) => S.thigh - S.sh( u ) - Math.max( 2, f.top ), 0, 1 ); }; S.range();
			const g = [ 1, - 1 ].map( ( s ) => K.gripNear( m, V( cx + s * 0.25, 0.51, - 0.106 ).applyMatrix4( m.matrixWorld.clone().invert() ), { name: /frame \(grip/ } ) ); e.barR = g[ 0 ]?.r ?? 0.016; S.g = g.map( ( x, i ) => ( { p: x.p, a: x.a.clone().multiplyScalar( x.a.z > 0 ? - 1 : 1 ), i } ) ); e.wrap();

		},
		ready( e, f ) { settleKnee( e ); e.S.range(); void f; },
		pose( e, p ) { const S = e.S, sh = S.sh( lerp( S.u0, S.u1, p ) ); return { hips: S.hips, q: S.q, spine: [ - 2 ], neck: [ 8 ], foot: SIDES.map( ( s, i ) => legFrom( e, S.q, i, S.thigh, sh, lerp( 4, 8, p ) ) ), hand: () => SIDES.map( ( s, i ) => ( { p: S.g[ i ].p, a: S.g[ i ].a, pole: V( sg( i ) * 0.5, - 0.3, - 1 ), fit: 1, scap: [ - 6, 2 ], reach: 0.999 } ) ) }; },
	},
	seatedcurl: {
		label: 'Seated leg curl', ride: { male: 0.030 }, group: 'Legs', kit: 'Selectorized seated leg curl', loads: [], view: { az: 1.25, el: 0.1 }, phases: { press: 'Pull the heels under', hold: 'Squeeze the hamstrings', lower: 'Two seconds back up', pause: 'Almost straight' }, muscles: { hams: 1, calves: 0.35 }, form: { bottom: deg( 'Knee bend at the end', 80, 105, 95 ) }, rig: build( 'seated-leg-curl' ), barR: 0.016,
		setup( e, f ) {

			const D = e.D, S = e.S, m = e.m.userData.k, ud = m.userData, cx = S.cx = 0.262, k = kneeAxis( e ).setX( cx ), h1 = K.hit( m, V( cx - 0.12, 0.8, k.z - 0.17 ), DOWN, /seat/ ).p, h2 = K.hit( m, V( cx - 0.12, 0.8, k.z - 0.36 ), DOWN, /seat/ ).p, slope = Math.atan2( h1.y - h2.y, h1.z - h2.z ) / rad; S.thigh = 90 + slope;
			const hips = k.clone().add( V( 0, Math.cos( S.thigh * rad ), - Math.sin( S.thigh * rad ) ).multiplyScalar( D.thigh ) ); let best = 1, d = 9; for ( let n = 1; n <= 10; n ++ ) { ud.setBackPad( n ); m.updateMatrixWorld( true ); const b = K.hit( m, V( cx - 0.09, hips.y + 0.12, 0.05 ), V( 0, 0, - 1 ), /back pad/ ); if ( ! b ) continue; const b2 = K.hit( m, V( cx - 0.09, hips.y + 0.36, 0.05 ), V( 0, 0, - 1 ), /back pad/ ); if ( ! b2 ) continue; const kk = ( b2.p.z - b.p.z ) / ( b2.p.y - b.p.y ); let g = ( hips.z - ( b.p.z - kk * 0.12 ) ) / Math.hypot( 1, kk ) - D.butt; if ( g < - 0.006 ) g = 1 - g; if ( g < d ) { d = g; best = n; } } ud.setBackPad( best ); S.pad = best; m.updateMatrixWorld( true );
			const a = K.hit( m, V( cx - 0.09, hips.y + 0.14, 0.05 ), V( 0, 0, - 1 ), /back pad/ ).p, b = K.hit( m, V( cx - 0.09, hips.y + 0.36, 0.05 ), V( 0, 0, - 1 ), /back pad/ ).p, rec = - Math.atan2( b.z - a.z, b.y - a.y ) / rad, tilt = Math.atan2( D.back - D.butt, D.trunk ) / rad; S.q = eul( - rec + tilt, 0, 0 ); S.gap = d; S.hips = hips; S.k = k; const r = rollerAt( m );
			let bp = 1; d = 9; for ( let n = 1; n <= 5; n ++ ) { ud.setAnklePad( n ); const g = Math.abs( r().distanceTo( k.clone().setX( r().x ) ) - D.shank * 0.84 ); if ( g < d ) { d = g; bp = n; } } ud.setAnklePad( bp ); S.ankle = bp; S.sh = ( u ) => { ud.setCurl( u ); return shankOn( k, r(), 0.058 + 0.040 * D.H, - 1 ); }; S.range = () => { S.u0 = bisect( ( u ) => S.thigh - S.sh( u ) - 5, 0, 0.6 ); S.u1 = bisect( ( u ) => S.thigh - S.sh( u ) - f.bottom, 0.3, 1 ); }; S.range();
			let bt = 1; d = 9; for ( let n = 1; n <= 5; n ++ ) { ud.setThighPad( n ); m.updateMatrixWorld( true ); let y = 9; ud.parts.thigh.traverse( ( o ) => { if ( o.isMesh && /vinyl/.test( o.name ) ) y = new THREE.Box3().setFromObject( o ).min.y; } ); const g = y - ( k.y + 0.062 * D.H ); if ( g > - 0.01 && g < d ) { d = g; bt = n; } } ud.setThighPad( bt ); S.lap = bt; m.updateMatrixWorld( true ); const box = new THREE.Box3(); let gm; ud.parts.thigh.traverse( ( o ) => { if ( o.isMesh && /grip/.test( o.name ) ) gm = o; } ); box.setFromObject( gm ); const p = gm.geometry.attributes.position, c = [ V(), V() ], n = [ 0, 0 ], v = V(); const pts = [ [], [] ]; for ( let i = 0; i < p.count; i ++ ) { v.fromBufferAttribute( p, i ).applyMatrix4( gm.matrixWorld ); const s = v.x > cx ? 0 : 1; c[ s ].add( v ); n[ s ] ++; pts[ s ].push( v.clone() ); } c.forEach( ( x, i ) => x.divideScalar( n[ i ] ) );
			const inv = m.matrixWorld.clone().invert(); S.g = c.map( ( x ) => { const g = K.gripNear( m, x.clone().applyMatrix4( inv ), { name: /thigh pad \(grip/ } ); g.p.applyMatrix4( m.matrixWorld ); g.a.transformDirection( m.matrixWorld ); return g; } ); if ( S.g[ 0 ].a.dot( V( 1, - 0.6, 0.3 ) ) < 0 ) S.g[ 0 ].a.negate(); S.g[ 1 ] = { ...S.g[ 0 ], p: S.g[ 0 ].p.clone().setX( 2 * cx - S.g[ 0 ].p.x ), a: S.g[ 0 ].a.clone().multiply( V( - 1, 1, 1 ) ) }; e.barR = S.g[ 0 ].r; e.wrap();

		},
		ready( e, f ) { settleKnee( e ); e.S.range(); void f; },
		pose( e, p ) { const S = e.S, sh = S.sh( lerp( S.u0, S.u1, p ) ); return { hips: S.hips, q: S.q, spine: [ - 2 ], neck: [ 8 ], foot: SIDES.map( ( s, i ) => legFrom( e, S.q, i, S.thigh, sh, 4 ) ), hand: () => SIDES.map( ( s, i ) => ( { p: S.g[ i ].p, a: S.g[ i ].a, pole: V( sg( i ) * 0.6, - 0.7, - 0.4 ), fit: 1, scap: [ 2, 12 ], reach: 0.999 } ) ) }; },
	},
	lyingcurl: {
		label: 'Lying leg curl', group: 'Legs', kit: 'Selectorized prone leg curl', loads: [], view: { az: - 1.9, el: 0.14 }, phases: { press: 'Heels toward the seat', hold: 'Hips stay down', lower: 'Slowly, almost straight', pause: 'Stay in contact' }, muscles: { hams: 1, calves: 0.35 }, form: { bottom: deg( 'Knee bend at the end', 80, 100, 100 ) }, rig: build( 'lying-leg-curl', {}, Math.PI ), barR: 0.016,
		setup( e, f ) { // the machine is turned round: head towards +z

			const D = e.D, S = e.S, m = e.m.userData.k, ud = m.userData, cx = S.cx = - 0.226, k = kneeAxis( e ).setX( cx ), at = ( z ) => K.hit( m, V( cx, 2, z ), DOWN, /bench/ )?.p; const a = at( k.z + 0.12 ), b = at( k.z + 0.34 ), thighUp = Math.atan2( b.y - a.y, b.z - a.z ) / rad; S.thigh = - 90 - thighUp + 0; S.k = k; // thigh from hip down to knee
			const hipY = ( z ) => at( z ).y + 0.085 * D.H; const hz = k.z + Math.cos( thighUp * rad ) * D.thigh, hips = S.hips = V( cx, k.y + Math.sin( thighUp * rad ) * D.thigh, hz ); void hipY; const c = at( hz + 0.16 ), d2 = at( hz + 0.34 ); const tr = Math.atan2( d2.y - c.y, d2.z - c.z ) / rad; S.rise = tr; const zc = hz + D.trunk * 0.72, need = Math.atan2( at( zc ).y + D.chest * 0.93 - hips.y, D.trunk * 0.72 ) / rad; S.q = eul( 90 - Math.max( tr * 0.5, need ), 0, 0 ); S.sp = 12; const r = rollerAt( m );
			let bp = 1, d = 9; for ( let n = 1; n <= 5; n ++ ) { ud.setAnklePad( n ); const g = Math.abs( r().distanceTo( k.clone().setX( r().x ) ) - D.shank * 0.88 ); if ( g < d ) { d = g; bp = n; } } ud.setAnklePad( bp ); S.ankle = bp; const gap = 0.058 + 0.040 * D.H; S.sh = ( u ) => { ud.setCurl( u ); const R = r(), v = V( 0, R.y - k.y, R.z - k.z ), dd = v.length(); return Math.atan2( v.y, - v.z ) / rad - Math.asin( clamp( gap / dd, - 0.9, 0.9 ) ) / rad; }; // degrees the shank rises above level, feet at -z
			S.flex = ( u ) => S.sh( u ) + thighUp; S.u0 = bisect( ( u ) => S.flex( u ) - 5, 0, 0.6 ); S.u1 = bisect( ( u ) => S.flex( u ) - f.bottom, 0.3, 1 ); S.tu = S.t0 = thighUp; S.chestY = at( zc ).y;
			let gm; m.traverse( ( o ) => { if ( o.isMesh && /frame \(grip/.test( o.name ) ) gm = o; } ); const p = gm.geometry.attributes.position, cc = [ V(), V() ], n = [ 0, 0 ], v = V(); for ( let i = 0; i < p.count; i ++ ) { v.fromBufferAttribute( p, i ).applyMatrix4( gm.matrixWorld ); const s = v.x > cx ? 0 : 1; cc[ s ].add( v ); n[ s ] ++; } const inv = m.matrixWorld.clone().invert(); S.g = cc.map( ( x, i ) => { const g = K.gripNear( m, x.divideScalar( n[ i ] ).applyMatrix4( inv ), { name: /frame \(grip/ } ); g.p.applyMatrix4( m.matrixWorld ); g.a.transformDirection( m.matrixWorld ); if ( g.a.dot( V( sg( i ), - 0.8, 0 ) ) < 0 ) g.a.negate(); return g; } ); e.barR = S.g[ 0 ].r; e.wrap();

		},
		ready( e ) { // the hips rest on the ridge of the bench, not in it: raise them about the knee, trunk following the front pad, until the skin only presses in as far as padding gives
			const S = e.S, D = e.D, fl = S.flex, pad = e.solid( /bench.*vinyl/ ), low = S.chestY + D.chest * 0.93;
			for ( let n = 0; n < 14; n ++ ) { e.solve( { p: 0 } ); const h = - 0.020 - e.gap( 'seat thigh', pad ); if ( h < 0.001 ) break; S.tu += clamp( h, 0, 0.02 ) / D.thigh / rad; S.hips.y = S.k.y + Math.sin( S.tu * rad ) * D.thigh; S.hips.z = S.k.z + Math.cos( S.tu * rad ) * D.thigh; S.q = eul( 90 - 7 - Math.max( S.rise, Math.atan2( low - S.hips.y, D.trunk * 0.72 ) / rad ), 0, 0 ); }
			const add = S.tu - S.t0; S.flex = ( u ) => fl( u ) + add; S.lift = add; const F = e.form.bottom; S.u0 = bisect( ( u ) => S.flex( u ) - 5, 0, 0.6 ); S.u1 = bisect( ( u ) => S.flex( u ) - F, 0.3, 1 );
		},
		pose( e, p ) { const S = e.S, fl = S.flex( lerp( S.u0, S.u1, p ) ), inv = S.q.clone().invert(), th = V( 0, - Math.sin( S.tu * rad ), - Math.cos( S.tu * rad ) ), bn = V( 0, Math.cos( S.tu * rad ), - Math.sin( S.tu * rad ) ); return { hips: S.hips, q: S.q, spine: [ S.sp ], neck: [ - 17, 0, 0 ], foot: SIDES.map( () => ( { dir: th.clone().applyQuaternion( inv ), bend: bn.clone().applyQuaternion( inv ), knee: fl, ankle: 0 } ) ), hand: () => SIDES.map( ( s, i ) => ( { p: S.g[ i ].p, a: S.g[ i ].a, pole: V( sg( i ) * 0.55, - 0.15, - 1 ), fit: 1, scap: [ 4, 17 ], reach: 0.999 } ) ) }; },
	},
	legpress: {
		label: '45° leg press', group: 'Legs', kit: 'Plate-loaded leg press', loads: [], view: { az: 1.2, el: 0.12 }, stick: 0.3, barR: 0.016, phases: { press: 'Push through the whole foot', hold: 'Knees soft, not locked', lower: 'Lower until the knees reach your depth', pause: 'Low back stays on the pad' }, muscles: { quads: 1, glutes: 0.75, adductors: 0.45, hams: 0.3 }, form: { depth: deg( 'Knee bend', 45, 95, 90 ), stance: width( 'Stance', 0.8, 1.4, 1.0 ) }, rig: build( 'leg-press-45', {}, Math.PI ),
		setup( e, f ) {

			const D = e.D, S = e.S, m = e.m.userData.k, ud = m.userData, line = ( re, z1, z2 ) => { const a = K.hit( m, V( 0, 0.95, z1 ), DOWN, re ).p, b = K.hit( m, V( 0, 0.95, z2 ), DOWN, re ).p, t = b.clone().sub( a ).normalize(); if ( t.z < 0 ) t.negate(); return { a, t, n: V( 0, t.z, - t.y ) }; }, B = line( /back-pad/, - 0.72, - 0.98 ), C = line( /seat-pad/, - 0.44, - 0.30 ), sl = Math.atan2( - B.t.y, B.t.z ) / rad, tilt = Math.atan2( D.back - D.butt, D.trunk ) / rad; S.q = eul( - 90 + sl + tilt, 0, 0 );
			const o1 = B.a.clone().addScaledVector( B.n, D.butt - 0.012 ), o2 = C.a.clone().addScaledVector( C.n, D.butt - 0.005 ), det = B.t.y * C.t.z - B.t.z * C.t.y, k = ( ( o2.y - o1.y ) * C.t.z - ( o2.z - o1.z ) * C.t.y ) / det; S.hips = o1.addScaledVector( B.t, k ).setX( 0 ); { // buttocks, low back and shoulders on the pads: measured on the skin with the hips bent as they are at the bottom

				const T = e.rest( { hips: S.hips, q: S.q }, { o: B.a, n: B.n, sink: 0.012, sit: 0.012, seat: { o: C.a, n: C.n }, flex: 105, knee: 85, spine: [ 2 ] } ); S.hips = T.hips; S.q = T.q;

			}
			const d = V( 0, Math.SQRT1_2, Math.SQRT1_2 ), N = d.clone().negate(), t = V( 0, Math.SQRT1_2, - Math.SQRT1_2 ), slide = beyond( ud ), h = ( u ) => { slide( u ); m.updateMatrixWorld( true ); return K.hit( m, S.hips.clone().addScaledVector( t, S.high ).addScaledVector( d, - 0.9 ).setX( 0.15 ), d, /sled \(grip/ )?.p; }; for ( S.high = 0.16; S.high > - 0.4 && ! h( 0.2 ); S.high -= 0.02 ); S.high = Math.min( S.high, 0.10 );
			S.plate = h; S.N = N; S.t = t; const reach = ( u ) => { const p = h( u ); return Math.hypot( p.clone().addScaledVector( N, D.ankle ).sub( S.hips ).setX( 0 ).length(), D.shX * f.stance - D.hipX ); }, need = ( k ) => Math.sqrt( D.thigh ** 2 + D.shank ** 2 + 2 * D.thigh * D.shank * Math.cos( k * rad ) );
			S.u1 = bisect( ( u ) => reach( u ) - need( 12 ), - 0.9, 1 ); S.u0 = bisect( ( u ) => reach( u ) - need( f.depth ), 0, 1 ); S.x = D.shX * f.stance;
			S.side = ( z ) => K.sideGrips( e.m, S.grip = { x: K.hit( m, V( 0.6, C.a.y - 0.03, z ), V( - 1, 0, 0 ), /seat-pad/ ).p.x + 0.042, y: K.hit( m, V( 0, 0.95, z ), DOWN, /seat-pad/ ).p.y - 0.004, z, tilt: 32 } ); S.side( - 0.40 );

		},
		ready( e ) { for ( let z = - 0.40; z > - 0.64 && K.hit( e.m.userData.k, V( 0, 0.95, z ), DOWN, /seat-pad/ ); z -= 0.01 ) { e.S.side( z ); e.solve( { p: 0.5 } ); if ( e.slack < 0.003 && Math.abs( e.angles().L.wristDev ) < 28 ) return; } for ( e.S.at = 0.35; e.S.at < 0.98; e.S.at += 0.05 ) { e.solve( { p: 0.5 } ); if ( e.slack < 0.003 ) return; } },
		pose( e, p ) { const S = e.S, h = S.plate( lerp( S.u0, S.u1, p ) ); return { hips: S.hips, q: S.q, spine: [ 2 ], neck: [ 10 ], foot: SIDES.map( ( s, i ) => ( { p: h.clone().setX( sg( i ) * S.x ), n: S.N, t: S.t, out: 12, pole: V( sg( i ) * 0.42, 1, - 0.4 ) } ) ), hand: () => SIDES.map( ( s, i ) => ( { p: V( sg( i ) * S.grip.x, S.grip.y, S.grip.z ), a: V( 0, - Math.sin( S.grip.tilt * rad ), - Math.cos( S.grip.tilt * rad ) ), pole: V( sg( i ) * 0.9, 0.2, - 0.5 ) } ) ) }; },
	},
	hacksquat: {
		label: 'Hack squat', group: 'Legs', kit: 'Plate-loaded hack squat', loads: [], view: { az: 1.15, el: 0.1 }, stick: 0.35, barR: 0.019, phases: { press: 'Drive through the whole foot', hold: 'Knees soft', lower: 'Lower under control', pause: 'Back stays on the pad' }, muscles: { quads: 1, glutes: 0.7, adductors: 0.5 }, form: { depth: deg( 'Knee bend', 60, 115, 100 ), stance: width( 'Stance', 0.6, 1.5, 1.0 ) }, rig: build( 'hack-squat' ),
		setup( e, f ) {

			const D = e.D, S = e.S, m = e.m.userData.k, ud = m.userData; ud.setSledTravel( 0 ); m.updateMatrixWorld( true ); const a = K.hit( m, V( 0, 0.82, 2 ), V( 0, 0, - 1 ), /back-pad/ ).p, b = K.hit( m, V( 0, 1.0, 2 ), V( 0, 0, - 1 ), /back-pad/ ).p, sl = Math.atan2( b.y - a.y, a.z - b.z ) / rad, tilt = Math.atan2( D.back - D.butt, D.trunk ) / rad, n = V( 0, Math.cos( sl * rad ), Math.sin( sl * rad ) ), dn = V( 0, - Math.sin( sl * rad ), Math.cos( sl * rad ) ), q = eul( - 90 + sl + tilt, 0, 0 );
			const pad = new THREE.Box3().setFromObject( m.getObjectByName( 'shoulder-pad-right (vinyl)' ) ), under = K.hit( m, V( pad.getCenter( V() ).x, 0.5, 0 ).addScaledVector( n, 0 ).add( V( 0, 0, 0 ) ), V( 0, 0, 1 ), /none/ ); void under; const c = pad.getCenter( V() ), sh = c.clone().setX( 0 ).addScaledVector( dn, 0.145 ), along = sh.clone().sub( a ).dot( dn ), hips = a.clone().addScaledVector( dn, along + D.trunk ).addScaledVector( n, D.butt - 0.012 ); S.at = ride( ud.parts.sled, hips, q ); S.go = beyond( ud );
			const fa = 34 * rad; ud.setFootplateAngle( 34 ); S.N = V( 0, Math.cos( fa ), - Math.sin( fa ) ); S.t = V( 0, Math.sin( fa ), Math.cos( fa ) ); const F = K.hit( m, V( 0.1, 3, 0.70 ), DOWN, /footplate \(grip|footplate \(cap|footplate/ ); S.F = F.p; const nn = F.n; S.N.copy( nn ); S.t.set( 0, - nn.z, nn.y ); S.x = D.shX * f.stance;
			const L = ( u ) => { S.go( u ); const h = S.at().hips; return Math.hypot( S.F.clone().setX( 0 ).addScaledVector( S.N, D.ankle ).sub( h.setX( 0 ) ).length(), S.x - D.hipX ); }, need = ( k ) => Math.sqrt( D.thigh ** 2 + D.shank ** 2 + 2 * D.thigh * D.shank * Math.cos( k * rad ) ); S.range = () => { S.u1 = bisect( ( u ) => L( u ) - need( 10 ), - 0.35, 1 ); S.u0 = bisect( ( u ) => L( u ) - need( f.depth ), 0, 1 ); }; S.range(); ud.setSledTravel( 0 ); m.updateMatrixWorld( true );
			const inv = ud.parts.sled.matrixWorld.clone().invert(); S.g = [ 1, - 1 ].map( ( s ) => K.gripNear( ud.parts.sled, V( s * 0.45, 1.466, - 0.685 ).applyMatrix4( inv ), { name: /sled \(foam/ } ) ); e.barR = S.g[ 0 ].r; { const M = ud.parts.sled.matrixWorld, [ a, b ] = S.g, w = V( - 1, 1, 1 ); b.p.copy( a.p.clone().applyMatrix4( M ).multiply( w ).applyMatrix4( inv ) ); b.a.copy( a.a.clone().transformDirection( M ).multiply( w ).transformDirection( inv ) ); }

		},
		ready( e ) { underPads( e, e.m.userData.k.userData.parts.sled, /shoulder-pad.*vinyl/, /back-pad.*vinyl/ ); },
		pose( e, p ) { const S = e.S, sled = e.m.userData.k.userData.parts.sled; S.go( lerp( S.u0, S.u1, p ) ); const r = S.at(); sled.updateWorldMatrix( true, false ); const g = S.g.map( ( x, i ) => ( { p: x.p.clone().applyMatrix4( sled.matrixWorld ), a: x.a.clone().transformDirection( sled.matrixWorld ) } ) ); g.forEach( ( x, i ) => { if ( x.a.dot( V( sg( i ), - 0.3, 0 ) ) < 0 ) x.a.negate(); } ); return { ...r, spine: [ 2 ], neck: [ 14 ], foot: SIDES.map( ( s, i ) => ( { p: S.F.clone().setX( sg( i ) * S.x ), n: S.N, t: S.t, out: 12, pole: V( sg( i ) * 0.42, 0.7, 1 ) } ) ), hand: () => SIDES.map( ( s, i ) => ( { p: g[ i ].p, a: g[ i ].a, pole: V( sg( i ) * 0.95, - 0.6, 0.6 ), scap: [ 6, 0 ] } ) ) }; },
	},
	pendulum: {
		label: 'Pendulum squat', touch: /^upperarm01\.. through pads/, group: 'Legs', kit: 'Plate-loaded pendulum squat', loads: [], view: { az: 1.15, el: 0.1 }, stick: 0.35, barR: 0.019, phases: { press: 'Drive through the whole foot', hold: 'Knees soft', lower: 'Lower under control', pause: 'Back stays on the pad' }, muscles: { quads: 1, glutes: 0.7, adductors: 0.5 }, form: { depth: deg( 'Knee bend', 60, 105, 102 ), stance: width( 'Stance', 0.9, 1.4, 1.0 ) }, rig: build( 'pendulum-squat', {}, Math.PI ),
		setup( e, f ) {

			const D = e.D, S = e.S, m = e.m.userData.k, ud = m.userData, arm = m.getObjectByName( 'arm-pendulum' ), pads = m.getObjectByName( 'pads (vinyl)' ); ud.setSwing( 0.5 ); m.updateMatrixWorld( true );
			const y0 = 0.72, a = K.hit( m, V( 0, y0, 3 ), V( 0, 0, - 1 ), /pads/ ).p, b = K.hit( m, V( 0, y0 + 0.3, 3 ), V( 0, 0, - 1 ), /pads/ ).p, sl = Math.atan2( b.y - a.y, a.z - b.z ) / rad, tilt = Math.atan2( D.back - D.butt, D.trunk ) / rad, n = V( 0, Math.cos( sl * rad ), Math.sin( sl * rad ) ), dn = V( 0, - Math.sin( sl * rad ), Math.cos( sl * rad ) ); const q = eul( - 90 + sl + tilt, 0, 0 );
			let s = 0.3; for ( ; s < 1.2; s += 0.01 ) { const o = a.clone().addScaledVector( dn, - s ).addScaledVector( n, 0.10 ).setX( D.shX * 0.72 ), h = K.hit( m, o, dn.clone().negate(), /pads/ ); if ( h && h.p.distanceTo( o ) < 0.012 ) break; } S.dbg = [ sl, s ]; const hips = a.clone().addScaledVector( dn, - s + 0.055 * D.H + D.trunk ).addScaledVector( n, D.butt - 0.012 ); S.at = ride( arm, hips, q ); void pads;
			const F = K.hit( m, V( 0.1, 0.9, 0.42 ), DOWN, /platform/ ); S.F = F.p; S.N = F.n; S.t = V( 0, - F.n.z, F.n.y ); S.x = D.shX * f.stance; const L = ( u ) => { ud.setSwing( u ); m.updateMatrixWorld( true ); const h = S.at().hips; return Math.hypot( S.F.clone().setX( 0 ).addScaledVector( S.N, D.ankle ).sub( h.setX( 0 ) ).length(), S.x - D.hipX ); }, need = ( k ) => Math.sqrt( D.thigh ** 2 + D.shank ** 2 + 2 * D.thigh * D.shank * Math.cos( k * rad ) );
			let best = 0, d = 9; for ( let z = 0.2; z < 0.72; z += 0.04 ) { const h = K.hit( m, V( 0.1, 0.9, z ), DOWN, /platform/ ); if ( ! h ) continue; S.F = h.p; const g = Math.abs( L( 0 ) - need( 10 ) ); if ( g < d ) { d = g; best = z; } } S.F = K.hit( m, V( 0.1, 0.9, best ), DOWN, /platform/ ).p; S.range = () => { S.u1 = bisect( ( u ) => L( u ) - need( 10 ), 0, 1 ); S.u0 = bisect( ( u ) => L( u ) - need( f.depth ), 0, 1 ); }; S.range(); arm.updateWorldMatrix( true, false );
			ud.setSwing( 1 ); m.updateMatrixWorld( true ); const inv = arm.matrixWorld.clone().invert(); S.g = [ - 1, 1 ].map( ( s ) => K.gripNear( arm, V( s * 0.17, 1.239, 0.296 ).applyMatrix4( m.matrixWorld ).applyMatrix4( inv ), { name: /arm \(foam/ } ) ); S.arm = arm; e.barR = S.g[ 0 ]?.r ?? 0.016;

		},
		ready( e ) { underPads( e, e.S.arm, /pads \(vinyl/, /pads \(vinyl/ ); const beam = e.solid( /arm/ ); for ( e.S.neck = 12; e.S.neck < 30; e.S.neck += 2 ) { e.solve( { p: 0.5 } ); if ( e.gap( 'head', beam ) > 0.002 ) break; } },
		pose( e, p ) { const S = e.S; e.m.userData.k.userData.setSwing( lerp( S.u0, S.u1, p ) ); const r = S.at(), g = S.g.map( ( x ) => ( { p: x.p.clone().applyMatrix4( S.arm.matrixWorld ), a: x.a.clone().transformDirection( S.arm.matrixWorld ) } ) ); g.forEach( ( x, i ) => { if ( x.a.dot( V( sg( i ) * 0.3, - 0.3, - 1 ) ) < 0 ) x.a.negate(); } ); return { ...r, spine: [ 2 ], neck: [ S.neck ?? 12 ], foot: SIDES.map( ( s, i ) => ( { p: S.F.clone().setX( sg( i ) * S.x ), n: S.N, t: S.t, out: 12, pole: V( sg( i ) * 0.42, 0.7, 1 ) } ) ), hand: () => SIDES.map( ( s, i ) => ( { p: g[ i ].p, a: g[ i ].a, pole: V( sg( i ) * 0.8, - 0.8, 0.1 ), scap: [ 4, 0 ] } ) ) }; },
	},
	chestpress: pressing( { id: 'iso-bench-press', label: 'Machine chest press', kit: 'Iso-lateral chest press', long: 1.27, u0: 0.3, sit: { z: 0.2 }, start: - 0.30, soft: 0.97, open: 128, muscles: { pecs: 1, triceps: 0.75, frontDelts: 0.7, serratus: 0.3 }, phases: { pause: 'Handles beside the chest' } } ),
	inclinepress: pressing( { id: 'iso-incline-press', label: 'Machine incline press', kit: 'Iso-lateral incline press', sit: { z: 0.22 }, start: - 0.15, elev: 110, muscles: { pecs: 1, frontDelts: 0.85, triceps: 0.7 }, phases: { pause: 'Handles beside the upper chest' } } ),
	machinepress: pressing( { id: 'iso-shoulder-press', label: 'Iso-lateral shoulder press', kit: 'Plate-loaded shoulder press', sit: { z: 0.2 }, start: 0.12, elev: 165, open: 112, soft: 0.985, knee: 88, touch: /^lowerleg01\.. through seat pad/, side: 0.9, drop: - 0.45, fwd: 0.35, muscles: { frontDelts: 1, sideDelts: 0.85, triceps: 0.75, traps: 0.5, serratus: 0.45 }, phases: { pause: 'Elbows at about 90 degrees' } } ),
	machinerow: pulling( { id: 'iso-row', label: 'Chest-supported machine row', kit: 'Iso-lateral row', seatZ: - 0.58, pad: /chest pad/, snug: true, lean: 7, elev: 82, axis: () => V( 0, - 1, 0.2 ), end: 0.92, out: 0.35, want: ( at, sh, u, D ) => at( 0.5 )[ 0 ].p.y - ( sh.y - D.trunk * 0.12 ), muscles: { lats: 1, rhomboids: 0.9, traps: 0.75, rearDelts: 0.65, biceps: 0.55 }, feet: ( e, T, m ) => { K.footstep( m, { h: 0.09, z: 0.06, w: 0.332, l: 0.27, y: 0.330 } ); return SIDES.map( ( s, i ) => ( { p: V( sg( i ) * 0.10, 0.42, 0.03 ), out: 6, pole: V( sg( i ) * 0.6, 1, 0.8 ) } ) ); } } ),
	highrow: pulling( { id: 'iso-high-row', label: 'High row', kit: 'Iso-lateral high row', seatZ: 0.12, wide: 0.27, pad: /chest pad/, elev: 140, axis: ( i ) => V( 0, 1, - 0.9 ).multiplyScalar( - 1 ).add( V( 0, 0, 0 ) ), end: 0.95, out: 0.45, look: true, want: ( at, sh, u ) => { const g = at( 0 )[ 0 ].p; return Math.hypot( g.y - sh.y, g.z - sh.z ) - u.L * 0.99; }, muscles: { lats: 1, rhomboids: 0.8, traps: 0.6, rearDelts: 0.6, biceps: 0.6 } } ),
	frontpulldown: pulling( { id: 'iso-front-pulldown', tip: true, label: 'Lever pulldown', kit: 'Iso-lateral front pulldown', seatZ: 0.12, wide: 0.24, pad: /torso pad/, elev: 165, axis: ( i ) => V( sg( i ), - 0.1, 0 ), end: 0.95, back: - 4, out: 0.35, look: true, want: ( at, sh, u ) => { const g = at( 0 )[ 0 ].p; return Math.hypot( g.y - sh.y, g.z - sh.z ) - u.L * 0.99; }, muscles: { lats: 1, biceps: 0.7, rhomboids: 0.6, traps: 0.5 } } ),
	machinecurl: {
		label: 'Machine biceps curl', round: 7, touch: /^upperarm01\.. through arm pad/, elev: { male: 56, female: 56 }, group: 'Arms', kit: 'Selectorized biceps curl', loads: [], view: { az: 0.95, el: 0.12 }, thumbs: true, barR: 0.016, phases: { press: 'Curl, upper arms stay down', hold: 'Squeeze', lower: 'Two to three seconds down', pause: 'Almost straight' }, muscles: { biceps: 1, forearms: 0.45 }, form: {}, rig: ( h ) => build( 'biceps-curl', { armPadTrim: PAD_TRIM.curl[ h.who ] } )(),
		setup( e ) { elbowAxis( e, { cx: 0.065, elev: e.X.elev[ e.h.who ] } ); const S = e.S; S.u0 = 0; S.u1 = 1; const el = ( u ) => S.bend( u ); S.u0 = bisect( ( u ) => el( u ) - 16, 0, 0.5 ); S.u1 = bisect( ( u ) => el( u ) - 128, 0.4, 1 ); },
		ready( e ) { seatToAxis( e ); for ( let n = 0; n < 50; n ++ ) { e.solve( { p: 0 } ); if ( e.slack < 0.002 ) break; e.S.u0 += 0.01; } fitPad( e ); }, pose: ( e, p ) => elbowPose( e, p, - 1 ),
	},
	machinetriceps: {
		label: 'Machine triceps extension', sunk: 0.006, elev: { male: 66, female: 74 }, near: 0.998, knee: 100, rise: { male: 0.02, female: 0.02 }, group: 'Arms', kit: 'Selectorized triceps extension', loads: [], view: { az: 0.95, el: 0.12 }, thumbs: true, barR: 0.016, phases: { press: 'Straighten the elbows', hold: 'Long, not locked', lower: 'Let the elbows bend slowly', pause: 'Upper arms stay on the pad' }, muscles: { triceps: 1, forearms: 0.3 }, form: {}, rig: ( h ) => build( 'triceps-extension', { armPadTrim: PAD_TRIM.press[ h.who ] } )(),
		setup( e ) { elbowAxis( e, { cx: 0.102, elev: e.X.elev[ e.h.who ] } ); const S = e.S, el = ( u ) => S.bend( u ); S.u0 = bisect( ( u ) => el( u ) - 118, 0, 0.6 ); S.u1 = bisect( ( u ) => el( u ) - 10, 0.4, 1 ); },
		ready( e ) { seatToAxis( e ); for ( let n = 0; n < 25; n ++ ) { e.solve( { p: 1 } ); if ( e.slack < 0.002 ) break; e.S.u1 -= 0.01; } fitPad( e ); }, pose: ( e, p ) => elbowPose( e, p, 1 ),
	},
	machinecrunch: {
		label: 'Machine crunch', group: 'Core', kit: 'Selectorized abdominal crunch', loads: [], view: { az: 1.2, el: 0.14 }, barR: 0.016, phases: { press: 'Ribs toward the hips', hold: 'Breathe out', lower: 'Unroll slowly', pause: 'Shoulders on the pad' }, muscles: { abs: 1, obliques: 0.5 }, form: {}, rig: build( 'ab-crunch' ),
		setup( e ) { // the pad behind the shoulders leads; the spine rounds until the shoulder blades follow it

			const D = e.D, S = e.S, m = e.m.userData.k, ud = m.userData, cx = 0.225; ud.setCrunch( 0 ); m.updateMatrixWorld( true ); const top = K.hit( m, V( cx, 2, 0.05 ), DOWN, /bench/ ).p, sh = new THREE.Box3().setFromObject( m.getObjectByName( 'shoulder pad (vinyl)' ) ); const zS = ( sh.min.z + sh.max.z ) / 2, yS = sh.max.y; const hips = V( cx, top.y + D.butt - 0.012, zS + D.trunk * 0.93 ); const h2 = K.hit( m, V( cx, 2, hips.z ), DOWN, /bench/ ); if ( h2 ) hips.y = h2.p.y + D.butt - 0.012; S.hips = hips; const rise = Math.asin( clamp( ( yS + D.back - hips.y ) / D.trunk, - 0.5, 0.6 ) ) / rad; const sl = 25; S.q = eul( - 90 + sl, 0, 0 ); S.f0 = clamp( rise - sl, - 6, 14 ); { const h = K.hit( m, V( cx, 2, hips.z ), DOWN, /bench/ ); hips.copy( h.p ).addScaledVector( V( 0, Math.cos( sl * rad ), Math.sin( sl * rad ) ), D.butt - 0.012 ); } S.ft = V( cx, 0.62, 0.567 );
			const pg = ud.parts.carriage; const pad = () => { m.updateMatrixWorld( true ); return new THREE.Vector3( cx, yS, zS ).applyMatrix4( S.inv ).applyMatrix4( pg.matrixWorld ); }; pg.updateWorldMatrix( true, false ); S.inv = pg.matrixWorld.clone().invert(); S.pad = pad; S.g = SIDES.map( ( s, i ) => K.gripNear( pg, V( cx + sg( i ) * 0.184, 0.789, - 0.716 ).applyMatrix4( S.inv ), { name: /carriage \(grip/ } ) ); e.barR = S.g[ 0 ].r; e.wrap(); S.pg = pg;

		},
		ready( e ) { const S = e.S, n = V( 0, 0.45, - 0.893 ); for ( let k = 0; k < 5; k ++ ) { e.solve( { p: 0.5 } ); const g = e.gap( 'foot', e.solid( /frame \(grip/ ) ) + 0.004; S.ft.addScaledVector( n, - clamp( g, - 0.03, 0.03 ) ); if ( Math.abs( g ) < 0.001 ) break; } for ( S.f1 = - 12; S.f1 < 2; S.f1 ++ ) { e.solve( { p: 0 } ); if ( e.gap( 'back', e.solid( /shoulder pad.*vinyl/ ) ) > - 0.020 ) break; } },
		pose( e, p ) { const S = e.S, D = e.D, ud = e.m.userData.k.userData, flex = lerp( S.f1 ?? - 12, 30, p ), fold = ( ang ) => bisect( ( u ) => { ud.setCrunch( u ); return ud.state.padAngle - ang; }, 0, 1, 14 );
			if ( ! S.tab ) { S.tab = Array.from( { length: 9 }, ( _, k ) => fold( 52 * k / 8 ) ); const dn = V( 0, - Math.sin( 25 * rad ), Math.cos( 25 * rad ) ); let best = 0, d = 9; for ( let s = - 0.16; s <= 0.16; s += 0.01 ) { let g = 0; for ( const k of [ 0, 4, 8 ] ) { ud.setCrunch( S.tab[ k ] ); e.settle( { hips: S.hips.clone().addScaledVector( dn, s ), q: S.q, spine: [ lerp( - 12, 30, k / 8 ) ], foot: SIDES.map( () => ( { dir: V( 0, 0, 1 ) } ) ) } ); const t = e.h.pose.at( 'spine01' ).clone().add( V( 0, 0.02, - D.back - 0.01 ).applyQuaternion( e.h.pose.rot( 'spine01' ) ) ); g = Math.max( g, t.sub( S.pad() ).setX( 0 ).length() ); } if ( g < d ) { d = g; best = s; } } S.gap = d; S.hips.addScaledVector( dn, best + 0.115 ); }
			const x = p * 8, k = Math.min( 7, Math.floor( x ) ); ud.setCrunch( lerp( S.tab[ k ], S.tab[ k + 1 ], x - k ) ); S.pg.updateWorldMatrix( true, false ); const g = S.g.map( ( h, i ) => { const a = h.a.clone().transformDirection( S.pg.matrixWorld ); if ( a.dot( V( sg( i ), 0.4, 0 ) ) < 0 ) a.negate(); return { p: h.p.clone().applyMatrix4( S.pg.matrixWorld ), a }; } ); return { hips: S.hips, q: S.q, spine: [ flex ], neck: [ lerp( 6, 14, p ) ], foot: SIDES.map( ( s, i ) => { const n = V( 0, 0.45, - 0.893 ), t = V( 0, 0.893, 0.45 ); return { p: S.ft.clone().add( V( sg( i ) * 0.125, 0, 0 ) ).addScaledVector( n, - D.ankle ), n, t, out: 4, pole: V( sg( i ) * 0.12, 1.4, 0.2 ) }; } ), hand: () => SIDES.map( ( s, i ) => ( { p: g[ i ].p, a: g[ i ].a, pole: V( sg( i ) * 0.6, 0.8, 0.5 ), fit: 1 } ) ) }; },
	},
};
/** Preacher-type machines: the elbow joint sits on the machine's axis, the upper arm lies on the arm pad, the seat sets the shoulder. */
function elbowAxis( e, { cx, elev } ) {

	const D = e.D, S = e.S, m = e.m.userData.k, ud = m.userData; S.cx = cx; const E = kneeAxis( e ).setX( cx ), set = ud.setCurl ?? ud.setExtension, rise = e.X.rise?.[ e.h.who ] ?? 0; E.y += Math.sin( elev * rad ) * rise; E.z += Math.cos( elev * rad ) * rise + ( e.X.fwd?.[ e.h.who ] ?? 0 ); S.set = set; set( 0 ); m.updateMatrixWorld( true );
	const h = ud.parts.handle, inv = h.matrixWorld.clone().invert(), all = K.tubes( h, /handle \(grip/ ).map( ( p ) => { const c = p.reduce( ( s, v ) => s.add( v ), V() ).divideScalar( p.length ); c.long = new THREE.Box3().setFromPoints( p ).getSize( V() ).length(); return c; } ); void inv; S.g = [ 1, - 1 ].map( ( s ) => { const c = all.filter( ( v ) => v.x * s > 0.1 ).sort( ( a, b ) => b.long - a.long )[ 0 ]; return K.gripNear( h, c, { name: /handle \(grip/ } ); } ); e.barR = S.g[ 0 ].r; e.wrap();
	S.elev = elev; const up0 = e.probe( elev, 88, { scap: [ 0, 6 ] } ), top = K.hit( m, V( cx, 2, - 0.2 ), DOWN, /seat/ ).p; // the shoulder is one upper arm away from the axis, the seat goes to the hole that puts it there
	S.E = E.clone(); let best = 1, d = 9; const want = E.clone().add( V( 0, Math.cos( elev * rad ), - Math.sin( elev * rad ) ).multiplyScalar( D.upper * 0.995 ) ); for ( let n = 1; n <= 12; n ++ ) { ud.setSeatPosition( n ); m.updateMatrixWorld( true ); const t = K.hit( m, V( cx, 2, - 0.2 ), DOWN, /seat/ ).p.y + D.under + up0.S.y; if ( Math.abs( t - want.y ) < d ) { d = Math.abs( t - want.y ); best = n; } } ud.setSeatPosition( best ); S.pad = best; m.updateMatrixWorld( true ); void top;
	const hy = K.hit( m, V( cx, 2, - 0.2 ), DOWN, /seat/ ).p.y + D.under; let lean = 8; for ( let n = 0; n < 6; n ++ ) { const o = up0.S.clone().setX( 0 ).applyQuaternion( eul( lean, 0, 0 ) ); lean = clamp( lean + ( hy + o.y - want.y ) / D.trunk / Math.max( 0.15, Math.sin( lean * rad ) ) / rad * 0.5, 2, 18 ); } S.lean = lean; const o = up0.S.clone().setX( 0 ).applyQuaternion( eul( lean, 0, 0 ) ), y = hy + o.y - E.y; S.hips = V( cx, hy, E.z - Math.sqrt( Math.max( 0.001, ( D.upper * 0.995 ) ** 2 - y * y ) ) - o.z );
	const sh = S.hips.clone().add( o ), ua = E.clone().sub( sh ).setX( 0 ).normalize(); S.at = ( u ) => { set( u ); m.updateMatrixWorld( true ); return S.g.map( ( g ) => ( { p: g.p.clone().applyMatrix4( h.matrixWorld ), a: g.a.clone().transformDirection( h.matrixWorld ) } ) ); }; { // the handle swings freely on its bracket: it settles where this forearm and hand reach from the elbow
		const L = Math.hypot( D.fore + D.hand * e.palm, e.barR + D.hand * PALM ) * ( e.X.near ?? 0.998 ); let ang = 0, d = 9; for ( let k = 0; k <= 75; k += 0.5 ) { ud.setHandleAngle( k ); const g = Math.abs( S.at( 0 )[ 0 ].p.sub( E ).setX( 0 ).length() - L ); if ( g < d ) { d = g; ang = k; } } ud.setHandleAngle( ang ); S.handle = ang; S.fit = d; const g = S.at( 0 ); S.sign = g.map( ( x, i ) => { const f = x.p.clone().sub( E ).setX( 0 ).normalize(), side = ud.setExtension ? V( 0, - f.z, f.y ) : V( - sg( i ), 0, 0 ); return Math.sign( x.a.dot( side ) ) || 1; } ); } S.bend = ( u ) => { const g = S.at( u )[ 0 ].p, f = g.sub( E ).setX( 0 ).normalize(); return ua.angleTo( f ) / rad; }; S.feet = feet( e, { hips: S.hips }, { knee: e.X.knee ?? 92, wide: 0.13, out: 6, cx } );

}
/** Slide the trunk until the solved shoulder is one upper arm from the axis: the elbow then rests on the axis, not near it. */
function seatToAxis( e ) { const S = e.S, seat = e.solid( /seat.*vinyl/ ); for ( let n = 0; n < 8; n ++ ) { e.solve( { p: 0.5 } ); if ( n < 5 ) { S.hips.y -= e.gap( 'seat', seat ) + 0.018; e.solve( { p: 0.5 } ); } const sh = e.h.pose.at( 'upperarm01.L' ), el = e.h.pose.at( 'lowerarm01.L' ), dy = sh.y - S.E.y, dx = el.x - sh.x, dz = S.E.z - Math.sqrt( Math.max( 0.001, ( e.D.upper * 0.998 ) ** 2 - dy * dy - dx * dx ) ) - sh.z; S.hips.z += dz; S.feet.forEach( ( f ) => { if ( f.p ) f.p.z += dz; } ); if ( Math.abs( dz ) < 0.0005 && n > 2 ) break; } clearFeet( e, /frame/, S.cx, 0.09, 0.24, 0.13, [ 0, - 0.04, - 0.08, - 0.12, 0.05 ] ); }
/** The arm pad is set to the thickness of these arms, once the range is known. */
function fitPad( e ) {

	const S = e.S;const pad = []; e.m.traverse( ( o ) => { if ( o.isMesh && /^arm pad/.test( o.name ) ) { home( o ); pad.push( o ); } } ); for ( let n = 0; n < 3; n ++ ) { const g = [ 0, 0.5, 1 ].map( ( p ) => { e.solve( { p } ); return e.gap( 'upper', e.solid( /^arm pad/ ) ); } ), k = clamp( Math.min( - ( e.X.sunk ?? 0.010 ) - ( Math.min( ...g ) + Math.max( ...g ) ) / 2, ( e.X.sunk ? 0.001 : - 0.001 ) - Math.max( ...g ) ), - 0.02, 0.02 ); if ( Math.abs( k ) < 0.001 ) break; const t = S.elev * rad; for ( const o of pad ) o.position.add( V( 0, - Math.sin( t ), - Math.cos( t ) ).multiplyScalar( k ).applyQuaternion( o.parent.getWorldQuaternion( new THREE.Quaternion() ).invert() ) ); }


}
function elbowPose( e, p, pal ) { const S = e.S, g = S.at( lerp( S.u0, S.u1, p ) ); void pal; g.forEach( ( x, i ) => x.a.multiplyScalar( S.sign[ i ] ) ); return { hips: S.hips, q: eul( S.lean, 0, 0 ), spine: [ e.X.round ?? 4 ], neck: [ - 2 ], foot: S.feet, hand: () => SIDES.map( ( s, i ) => ( { p: g[ i ].p, a: g[ i ].a, pole: S.E.clone().setX( S.cx + sg( i ) * e.D.shX * 0.92 ).sub( e.h.pose.at( `upperarm01.${ s }` ) ).multiplyScalar( 1.4 ).add( V( 0, - 0.12, 0.05 ) ), scap: [ 0, 6 ], reach: 0.998, diag: 1 } ) ) }; }
