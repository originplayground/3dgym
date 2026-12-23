// The three lifts, each on catalogue equipment, with the technique targets they are held to.
import * as THREE from 'three';
import { ShoulderPress } from './press.js';
import { LatPulldown } from './pulldown.js';
import { BackSquat } from './squat.js';
import { setSafeties } from './rack.js';

const near = ( v, a, b ) => v >= a && v <= b;
/** Each check: label, live value, target in words, pass. e = exercise, a = measure() at the bottom (p 0), b = at the top (p 1). */
export const EXERCISES = {
	squat: {
		label: 'Back squat', kit: 'Power rack, 20 kg bar', load: '100 kg', views: { az: 0.72, el: 0.06, dist: 4.6, at: [ 0, 0.86, - 0.16 ] }, breathe: 'in',
		phases: { lower: 'Sit down between the hips', pause: 'Hip level with knee', press: 'Drive the floor away', hold: 'Stand tall' },
		muscles: { quads: 1, glutes: 0.95, adductors: 0.7, erectors: 0.65, hams: 0.45, calves: 0.3 },
		loads: [ 20, 60, 80, 100, 120, 140, 180 ], unit: 'kg', start: { male: 100, female: 60 },
		form: { stance: { label: 'Stance', min: 0.85, max: 1.5, step: 0.05, unit: '× shoulders', male: 1.05, female: 1.05 }, toes: { label: 'Toes out', min: 5, max: 30, step: 1, unit: '°', male: 18, female: 18 } },
		async rig( human, load ) {

			const [ rack, bp ] = await Promise.all( [ import( '../assets/power-rack/index.js' ), import( '../assets/bumper-plates/index.js' ) ] ), plates = []; let left = ( load - 20 ) / 2; for ( const k of [ 20, 15, 10, 5 ] ) while ( left >= k ) { plates.push( k ); left -= k; }
			const group = new THREE.Group(), r = rack.build( { finish: 'Stealth Black', jcupHole: 5, safetyHole: 11 } ), bar = new THREE.Group(), full = bp.loadedBarScene( { perSide: plates, material: 'bumper-black' } ), axis = new THREE.Box3().setFromObject( full ).getCenter( new THREE.Vector3() );
			full.position.sub( axis ); bar.add( full ); group.add( r, bar ); bar.userData.free = true; group.userData.bar = bar; group.userData.rack = r; return group;

		},
		on: ( human, m, form ) => { const e = new BackSquat( human, { group: m, bar: m.userData.bar }, form ); e.solve( { p: 0 } ); e.safety = setSafeties( m.userData.rack, m.userData.bar.position.y - e.barR ); return e; }, // deeper or shallower, the safeties follow
		checks: ( e, a, b ) => [
			[ 'Hip to knee depth', a.thighDrop > 0.5 ? `${ a.thighDrop.toFixed( 0 ) }° high` : `${ ( - a.thighDrop ).toFixed( 0 ) }° below level`, 'thigh parallel or lower', a.thighDrop <= 0.6 && a.thighDrop > - 12 ],
			[ 'Trunk against shin', `${ Math.abs( a.trunk - a.shank ).toFixed( 0 ) }° apart`, 'parallel, within 10°', Math.abs( a.trunk - a.shank ) <= 10 ],
			[ 'Bar over mid-foot', `${ ( Math.abs( a.barOff ) * 100 ).toFixed( 1 ) } cm off`, 'within 2 cm', Math.abs( a.barOff ) < 0.02 ],
			[ 'Knee over toes', `${ ( Math.abs( a.kneeOut ) * 100 ).toFixed( 1 ) } cm off line`, 'within 4 cm', Math.abs( a.kneeOut ) < 0.04 ],
			[ 'Knee flexion', `${ a.knee.toFixed( 0 ) }°`, '105 to 135°', near( a.knee, 105, 135 ) ],
			[ 'Heels', `${ ( Math.max( a.heel, b.heel ) * 1000 ).toFixed( 0 ) } mm lift`, 'flat throughout', Math.max( a.heel, b.heel ) < 0.004 ],
		],
	},
	pulldown: {
		label: 'Lat pulldown', kit: 'Selectorized lat pulldown', load: 'Plate 9', views: { az: - 2.35, el: 0.10, dist: 4.7, at: [ 0, 1.05, - 0.25 ] },
		phases: { press: 'Elbows drive to the ribs', hold: 'Bar to upper chest', lower: 'Let it rise, slowly', pause: 'Long arms, full stretch' },
		muscles: { lats: 1, biceps: 0.6, rhomboids: 0.65, traps: 0.55, rearDelts: 0.5, forearms: 0.4 },
		loads: [ 3, 5, 7, 9, 11, 13 ], unit: 'plates', start: { male: 9, female: 5 },
		form: { width: { label: 'Grip width', min: 1.1, max: 1.9, step: 0.05, unit: '× shoulders', male: 1.7, female: 1.6 }, lean: { label: 'Lean back', min: 4, max: 28, step: 1, unit: '°', male: 17, female: 17 } },
		async rig( human, load ) { const { build } = await import( '../assets/lat-pulldown/index.js' ); return build( { finish: 'Stealth Black', selectedPlate: load, thighPad: 2, seatHeight: 0 } ); },
		on: ( human, m, { width, lean } ) => new LatPulldown( human, m, { width, lean: [ lean - 6, lean ] } ),
		checks: ( e, a, b ) => [
			[ 'Grip width', `${ ( e.width ).toFixed( 2 ) } × shoulders`, '1 to 2 × shoulder width', near( e.width, 0.98, 2.02 ) ],
			[ 'Trunk lean', `${ ( - b.trunk ).toFixed( 0 ) }° back`, '10 to 20°, steady', near( - b.trunk, 8, 20 ) && Math.abs( a.trunk - b.trunk ) < 10 ],
			[ 'Upper arms at the bottom', `${ ( 90 - b.humerus ).toFixed( 0 ) }° below level`, 'level with the floor or lower', b.humerus <= 91 ],
			[ 'Wrist in line', `${ Math.max( Math.abs( a.wristSide ), Math.abs( b.wristSide ) ).toFixed( 0 ) }° sideways`, 'within 30°', Math.max( Math.abs( a.wristSide ), Math.abs( b.wristSide ) ) <= 30 ],
			[ 'Bar past the face', e.clear > 0 ? `${ ( e.clear * 100 ).toFixed( 1 ) } cm clear` : 'touches the face', e.clear > 0.005 ? 'clears it' : 'clears it. Lean back a little more', e.clear > 0.005 ],
			[ 'Arm at the top', `${ a.elbow.toFixed( 0 ) }° bend`, a.elbow < 20 ? 'under 20°' : 'under 20°. The seat is on its lowest pin: widen the grip or use a machine with a longer cable', a.elbow < 20 ],
			[ 'Shoulder blade', `${ Math.abs( a.scapula - b.scapula ).toFixed( 0 ) }° of travel`, 'moves before the arm', Math.abs( a.scapula - b.scapula ) > 8 ],
			[ 'Wrist over elbow', `${ b.forearmFront.toFixed( 0 ) }° off, from the front`, 'within 30°', b.forearmFront < 30 ],
		],
	},
	press: {
		label: 'Shoulder press', kit: 'Selectorized shoulder press', load: 'Plate 8', views: { az: 0.62, el: 0.05, dist: 4.6, at: [ 0.12, 0.88, 0.1 ] },
		phases: { press: 'Press overhead', hold: 'Tall, not locked', lower: 'Lower under control', pause: 'Reset the blades' },
		muscles: { delts: 1, triceps: 0.8, traps: 0.5, pecs: 0.4, abs: 0.35 },
		loads: [ 2, 4, 6, 8, 10, 12 ], unit: 'plates', start: { male: 8, female: 4 },
		form: { grip: { label: 'Hands inward', min: 0.46, max: 0.68, step: 0.02, unit: '', male: 0.46, female: 0.68 } },
		async rig( human, load ) { const { build } = await import( '../assets/shoulder-press/index.js' ); return build( { finish: 'Stealth Black', selectedPlate: load } ); },
		// set the seat as a coach would: the pin whose bottom, top and forearm line are closest to the standard
		on: ( human, m, { grip } ) => {

			let best, score = 1e9; for ( let seat = 1; seat <= 7; seat ++ ) { const e = new ShoulderPress( human, m, { seat, grip, guard: true } ), at = ( p ) => { e.solve( { p } ); return e.measure(); }, a = at( 0 ), b = at( 1 ), over = ( v, lo, hi ) => Math.max( 0, lo - v, v - hi ), q = over( a.elbow, 95, 119 ) + 2 * over( b.elbow, 8, 22 ) + 2 * over( a.forearmFront, 0, 11 ) + seat * 0.01; if ( q < score ) { score = q; best = seat; } if ( q < 0.1 ) break; }
			return new ShoulderPress( human, m, { seat: best, grip, guard: true } );

		},
		async campaign( human ) { return new ShoulderPress( human, await this.rig( human, 8 ), { seat: human.who === 'male' ? 1 : 5 } ); },
		checks: ( e, a, b ) => [
			[ 'Elbow at the bottom', `${ a.elbow.toFixed( 0 ) }° bend`, '90 to 125°', near( a.elbow, 88, 126 ) ],
			[ 'Elbow at the top', `${ b.elbow.toFixed( 0 ) }° bend`, b.elbow > 26 ? 'long, 5 to 25° soft. The handles run out of travel for these arms' : 'long, 5 to 25° soft', near( b.elbow, 4, 26 ) ],
			[ 'Wrist over elbow', `${ a.forearmFront.toFixed( 0 ) }° off, from the front`, a.forearmFront >= 15 && e.seat === 1 && e.inmost ? 'within 15°. The seat is on its lowest pin and the hands are as far in as they go' : 'within 15°', a.forearmFront < 15 ],
			[ 'Shoulder blade', `${ Math.abs( b.scapula - a.scapula ).toFixed( 0 ) }° upward`, 'rises with the arm', Math.abs( b.scapula - a.scapula ) > 12 ],
			[ 'Back on the pad', `${ ( Math.hypot( a.back.y - b.back.y, a.back.z - b.back.z ) * 1000 ).toFixed( 0 ) } mm of drift`, 'held throughout', a.back.distanceTo( b.back ) < 0.02 ],
			[ 'Left and right', `${ Math.max( a.asym, b.asym ).toFixed( 1 ) }° apart`, 'under 3°', Math.max( a.asym, b.asym ) < 3 ],
		],
	},
};

export const defaults = ( key, who ) => Object.fromEntries( Object.entries( EXERCISES[ key ].form ).map( ( [ k, f ] ) => [ k, f[ who ] ] ) );
/** Machine and lifter together. form: technique values, load: one of the exercise's loads. */
export async function make( key, human, { form = {}, load } = {} ) { const X = EXERCISES[ key ]; return X.on( human, await X.rig( human, load ?? X.start[ human.who ] ), { ...defaults( key, human.who ), ...form } ); }

/** Measure the bottom and the top of the lift and hold them to the targets. Leaves the pose at p. */
export function assess( key, e, p = 0 ) {

	const X = EXERCISES[ key ], at = ( u ) => { const r = e.solve( { p: u } ); return Object.assign( e.measure(), { barOff: r.barOff, slack: r.slack } ); };
	const a = at( 0 ), b = at( 1 ); if ( key === 'pulldown' ) e.barGap = e.barAt( e.u1 ).distanceTo( e.chest() ); const list = X.checks( e, a, b ).map( ( [ name, value, target, ok ] ) => ( { name, value, target, ok } ) ); e.solve( { p } ); return { list, a, b };

}
