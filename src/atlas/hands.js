// Wrist, hand and elbow rehabilitation, one joint at a time. The order of the positions, the holds and the wording follow the exercise programs of the American
// Academy of Orthopaedic Surgeons for carpal tunnel syndrome and epicondylitis and the hand therapy leaflets of the Royal Berkshire and University Hospitals Sussex
// NHS trusts; src/coach/evidence.js has the sentences. Sitting: the drills in the air on the right hand, those on the table on the left. The finger shapes come from src/humans/fingers.js.
import * as THREE from 'three';
import { V, lerp, clamp, smooth, rad, between } from './move.js';
import * as K from './kit.js';
import { deg } from './standing.js';
import { sitSetup, sitDown, seated, lap } from './rehab.js';

const GROUP = 'Wrist, hand & elbow rehab', UP = V( 0, 1, 0 ), none = [], R = 0.016, NEAR = { on: [ 'wrist.L', 'finger3-1.L' ], h: 0.62 }, AIR = { on: [ 'wrist.R', 'finger3-1.R' ], h: 0.46 };
const ease = ( x ) => { const t = clamp( x, 0, 1 ); return t * t * t * ( t * ( t * 6 - 15 ) + 10 ); };
const chairs = async () => { const c = K.chair( { r: R } ), g = K.group( c ); g.userData = { chair: c }; return g; };
const tables = ( more ) => async ( h, load ) => { const c = K.chair( { r: R } ), t = K.box( { h: 0.7, w: 0.24, l: 0.42 } ), x = await more?.( load ), g = K.group( c, t, ...( x ? [ x ] : [] ) ); g.userData = { chair: c, table: t, d: [ x ], x }; return g; };

/** Palm of hand i for a forearm along f: 0 thumb up, + turned palm up, - turned palm down. */
const palmOf = ( i, f, turn ) => { const sg = i ? - 1 : 1, m = V( - sg, 0, 0 ).addScaledVector( f, sg * f.x ).normalize(), s = m.clone().cross( f ).multiplyScalar( sg ); return m.multiplyScalar( Math.cos( turn * rad ) ).addScaledVector( s, Math.sin( turn * rad ) ); };
/** An arm bent at the elbow, elbow by the side, forearm along f. */
const bent = ( i, f, o ) => { const sg = i ? - 1 : 1, u = V( sg * ( o.side ?? 0.16 ), - 1, o.fwd ?? 0.12 ).normalize(); f = f.clone().normalize(); return { world: true, u, w: f, elbow: Math.acos( clamp( u.dot( f ), - 1, 1 ) ) / rad, palm: palmOf( i, f, o.turn ?? 0 ), palmWorld: true, ext: o.ext, dev: o.dev, rest: true, shape: o.shape }; };
const raised = ( e ) => V( - 0.02, Math.sin( e.S.rise * rad ), Math.cos( e.S.rise * rad ) );

/** A run of positions, each held and then left for the next: [ seconds held, phase, state ], the change in between lasting `move` seconds. Numbers glide, hand shapes blend finger by finger. */
function sequence( e, list, move = 1.5 ) {

	const S = e.S, n = list.length; let t = 0; S.run = list.map( ( [ hold, phase, st ] ) => { const o = { a: t, b: t + hold, phase, st }; t += hold + ( st.move ?? move ); o.c = t; return o; } ); e.period = t; e.beats = S.run.map( ( o, i ) => [ i === n - 1 ? 1.01 : ( o.c - ( o.st.move ?? move ) * 0.5 ) / t, o.phase ] );
	S.at = ( p ) => { const x = ( ( p % 1 ) + 1 ) % 1 * t, i = S.run.findIndex( ( o ) => x < o.c ), A = S.run[ i ], B = S.run[ ( i + 1 ) % n ], raw = clamp( ( x - A.b ) / ( A.c - A.b ), 0, 1 ), k = ease( raw ), o = { from: A.st, to: B.st, k }; for ( const q of new Set( [ ...Object.keys( A.st ), ...Object.keys( B.st ) ] ) ) if ( typeof A.st[ q ] === 'number' || typeof B.st[ q ] === 'number' ) o[ q ] = lerp( A.st[ q ] ?? 0, B.st[ q ] ?? 0, k );
		if ( A.st.shape ) { const cover = B.st.last, off = A.st.last; o.shape = [ A.st.shape, B.st.shape, cover ? ease( raw * 1.35 ) : off ? ease( raw * 1.35 - 0.35 ) : k, cover ? ease( raw * 1.6 - 0.6 ) : off ? ease( raw * 1.6 ) : k ]; } return o; }; // the thumb closes over a fist last and leaves it first

}
/** Muscle bursts of a run of positions: each state says what works in it ( on: { muscle: 0..1 } ). */
const works = ( e ) => { const T = e.period, out = {}, names = Object.keys( e.X.muscles ); for ( const m of names ) { const b = e.S.run.filter( ( o ) => o.st.on?.[ m ] ).map( ( o ) => [ ( o.a + o.b ) / 2 / T, ( ( o.b - o.a ) / 2 + 0.75 ) / T, o.st.on[ m ] ] ); out[ m ] = [ b, [] ]; } return out; };
const worksR = ( e ) => Object.fromEntries( Object.entries( works( e ) ).map( ( [ k, [ b ] ] ) => [ k, [ [], b ] ] ) );
const drill = { cycle: true, calm: true, grip: false, loads: none, work: works };

/** Sitting with the forearm on a table and the hand over its edge. The table is as high as the arm needs it. */
function atTable( e, at = 0, edge = 0.035 ) { const t = e.m.userData.table; sitDown( e, [ 1 ] ); e.solve( { p: at } ); const P = e.h.pose, E = P.at( 'lowerarm01.L' ), W = P.at( 'wrist.L' ), y = e.low( 'fore', UP, V(), 'L' ) + 0.004, l = W.z - E.z + 0.02; t.scale.set( 1, y / 0.7, l / 0.42 ); t.position.set( ( E.x + W.x ) / 2 + 0.03, y / 2, W.z - edge - l / 2 ); }
const onTable = ( e, o ) => { const u = V( 0.42, - 1, 0 ).normalize(), f = V( 0.04, 0, 1 ).normalize(); return { world: true, u, w: f, elbow: Math.acos( clamp( u.dot( f ), - 1, 1 ) ) / rad, palm: palmOf( 0, f, o.turn ), palmWorld: true, ext: o.ext, dev: o.dev, rest: ! o.hold, shape: o.shape }; };
const sit = ( e, left, more ) => ( { ...seated( e ), neck: [ 14, 13 ], free: 0.1, hand: () => [ left, lap( e, 1 ) ], ...more } ), show = ( e, right, more ) => ( { ...seated( e ), neck: [ 12, - 14 ], free: 0.1, hand: () => [ lap( e, 0 ), right ], ...more } );
/** A light dumbbell in the left hand only. */
const held = ( e ) => () => { e.carry( e.m.userData.d[ 0 ], 0 ); e.openHand( 'R', 0.6 ); e.gripping[ 1 ] = false; };

/** A point of the resting hand as it now lies on the left hand. */
const onHand = ( e, v ) => v.clone().sub( e.hands.w ).applyQuaternion( e.h.pose.rot( 'wrist.L' ) ).add( e.h.pose.at( 'wrist.L' ) );
/** A soft ball for the palm. Squeezed, it gives between fingers and palm and swells a little toward the open sides. */
function stressBall() { const m = new THREE.Mesh( new THREE.SphereGeometry( 1, 48, 32 ), new THREE.MeshStandardMaterial( { color: 0xb8ff2e, roughness: 0.62 } ) ); m.name = 'stress ball'; m.castShadow = m.receiveShadow = true; m.userData.dye = 'pad'; return m; }
/** A thin rubber band: one closed loop, drawn anew round the fingers at every moment. */
function rubberBand( r = 0.0016, N = 72, M = 8 ) {

	const g = new THREE.BufferGeometry(), pos = new Float32Array( N * M * 3 ), nor = new Float32Array( N * M * 3 ), ix = []; for ( let i = 0; i < N; i ++ ) for ( let j = 0; j < M; j ++ ) { const a = i * M + j, b = i * M + ( j + 1 ) % M, c = ( i + 1 ) % N * M + j, d = ( i + 1 ) % N * M + ( j + 1 ) % M; ix.push( a, c, b, b, c, d ); } g.setIndex( ix ); g.setAttribute( 'position', new THREE.BufferAttribute( pos, 3 ) ); g.setAttribute( 'normal', new THREE.BufferAttribute( nor, 3 ) );
	const m = new THREE.Mesh( g, new THREE.MeshStandardMaterial( { color: 0xb8ff2e, roughness: 0.6, side: THREE.DoubleSide } ) ); m.name = 'rubber band'; m.castShadow = true; m.frustumCulled = false; m.userData.dye = 'pad';
	m.userData.draw = ( pts, axis ) => { const c = new THREE.CatmullRomCurve3( pts, true, 'centripetal' ), p = V(), t = V(), n = V(), b = V(); for ( let i = 0; i < N; i ++ ) { c.getPoint( i / N, p ); c.getTangent( i / N, t ); b.copy( axis ).addScaledVector( t, - axis.dot( t ) ).normalize(); n.crossVectors( b, t ); for ( let j = 0; j < M; j ++ ) { const a = j / M * Math.PI * 2, o = ( i * M + j ) * 3, x = Math.cos( a ), y = Math.sin( a ); for ( const [ q, k ] of [ [ 'x', 0 ], [ 'y', 1 ], [ 'z', 2 ] ] ) { const v = n[ q ] * x + b[ q ] * y; nor[ o + k ] = v; pos[ o + k ] = p[ q ] + v * r; } } } g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; g.computeBoundingSphere(); g.computeBoundingBox(); }; return m;

}

const APART = [ - 15, 0, 13, 27 ];
const flex = 'wristFlexors', ext = 'wristExtensors';

export const HANDS = {
	tendonglide: {
		label: 'Tendon glide: hook and fist', group: GROUP, kit: 'Chair', view: { az: 0.85, el: 0.1 }, close: AIR, ...drill, work: worksR, phases: { straight: 'Wrist and fingers straight', hook: 'Hook: only the fingertips bend', fist: 'Tight fist, thumb over the fingers' }, muscles: { [ flex ]: 1, [ ext ]: 0.6 }, form: { hold: { label: 'Hold each position', min: 3, max: 6, step: 1, unit: 's', male: 3, female: 3 } }, rig: chairs,
		setup( e, f ) { sitSetup( e ); const H = e.hands; e.S.rise = 66; sequence( e, [ [ f.hold, 'straight', { shape: H.shape( 'straight' ), on: { [ ext ]: 0.8 } } ], [ f.hold, 'hook', { shape: H.shape( 'hook' ), on: { [ flex ]: 0.7, [ ext ]: 0.5 } } ], [ f.hold, 'fist', { shape: H.shape( 'fist', { thumb: 'over' } ), last: true, on: { [ flex ]: 1, [ ext ]: 0.4 } } ] ] ); },
		ready( e ) { sitDown( e, [ 0 ] ); }, pose( e, p ) { const o = e.S.at( p ); return show( e, bent( 1, raised( e ), { turn: - 78, shape: o.shape } ) ); },
	},
	tabletop: {
		label: 'Tendon glide: tabletop', group: GROUP, kit: 'Chair', view: { az: 0.85, el: 0.1 }, close: AIR, ...drill, work: worksR, phases: { straight: 'Wrist and fingers straight', table: 'Tabletop: bend only the big knuckles', fist: 'Bend the middle joints, fingers to the palm' }, muscles: { [ flex ]: 0.9, interossei: 1, [ ext ]: 0.6 }, form: { hold: { label: 'Hold each position', min: 3, max: 6, step: 1, unit: 's', male: 3, female: 3 } }, rig: chairs,
		setup( e, f ) { sitSetup( e ); const H = e.hands; e.S.rise = 66; sequence( e, [ [ f.hold, 'straight', { shape: H.shape( 'straight' ), on: { [ ext ]: 0.8 } } ], [ f.hold, 'table', { shape: H.shape( 'table' ), on: { interossei: 1, [ ext ]: 0.4 } } ], [ f.hold, 'fist', { shape: H.shape( 'flatfist' ), on: { [ flex ]: 1, interossei: 0.6 } } ] ] ); },
		ready( e ) { sitDown( e, [ 0 ] ); }, pose( e, p ) { const o = e.S.at( p ); return show( e, bent( 1, raised( e ), { turn: - 78, shape: o.shape } ) ); },
	},
	fingerspread: {
		label: 'Finger spread', group: GROUP, kit: 'Chair', view: { az: 0.2, el: 0.1 }, close: AIR, ...drill, work: worksR, phases: { together: 'Hand straight, fingers together', apart: 'Spread the fingers and hold' }, muscles: { interossei: 1, thenar: 0.5, [ ext ]: 0.5 }, form: { hold: { label: 'Hold', min: 3, max: 6, step: 1, unit: 's', male: 3, female: 3 } }, rig: chairs,
		setup( e, f ) { sitSetup( e ); const H = e.hands; e.S.rise = 66; sequence( e, [ [ 0.8, 'together', { shape: H.shape( 'straight' ), on: { [ ext ]: 0.6 } } ], [ f.hold, 'apart', { shape: H.shape( 'straight', { spread: APART, thumb: 'out' } ), on: { interossei: 1, thenar: 0.7, [ ext ]: 0.8 } } ] ], 1.2 ); },
		ready( e ) { sitDown( e, [ 0 ] ); }, pose( e, p ) { const o = e.S.at( p ); return show( e, bent( 1, raised( e ), { turn: - 78, shape: o.shape } ) ); },
	},
	thumbtouch: {
		label: 'Thumb to each fingertip', group: GROUP, kit: 'Chair', view: { az: 0.45, el: 0.1 }, close: AIR, ...drill, work: worksR, phases: { open: 'Open the hand between touches', f2: 'Thumb to the index finger: a round O', f3: 'To the middle finger', f4: 'To the ring finger', f5: 'To the little finger', base: 'Slide down to the base of the little finger' }, muscles: { thenar: 1, [ flex ]: 0.6, interossei: 0.4 }, form: { hold: { label: 'Hold each touch', min: 1, max: 4, step: 0.5, unit: 's', male: 1.5, female: 1.5 } }, rig: chairs,
		setup( e, f ) { sitSetup( e ); const H = e.hands, open = H.shape( 'loose', { thumb: 'front' } ), on = { thenar: 1, [ flex ]: 0.6, interossei: 0.4 }; e.S.rise = 66; sequence( e, [ ...[ 2, 3, 4, 5 ].flatMap( ( k ) => [ [ 0.15, 'open', { shape: open, on: { thenar: 0.4 } } ], [ f.hold, `f${ k }`, { shape: H.shape( 'tip', { thumb: k } ), on } ] ] ), [ f.hold, 'base', { shape: H.shape( 'straight', { bends: [ [ 4, 6, 3 ], [ 6, 7, 3 ], [ 10, 9, 4 ], [ 16, 12, 5 ] ], thumb: 'base' } ), on } ] ], 0.85 ); },
		ready( e ) { sitDown( e, [ 0 ] ); }, pose( e, p ) { const o = e.S.at( p ); return show( e, bent( 1, raised( e ), { turn: - 70, shape: o.shape } ) ); },
	},
	nerveglide: {
		label: 'Median nerve glide', group: GROUP, kit: 'Chair', view: { az: 0.75, el: 0.12 }, close: { ...AIR, h: 0.56 }, ...drill, work: worksR, phases: { fist: '1. Fist, thumb outside the fingers', straight: '2. Fingers straight, thumb beside the hand', back: '3. Bend the wrist back', thumb: '4. Thumb out to the side', up: '5. Turn the forearm palm up', stretch: '6. Other hand eases the thumb back', free: 'Let go, then start again' }, muscles: { [ ext ]: 1, [ flex ]: 0.5, thenar: 0.4 }, form: { hold: { label: 'Hold each position', min: 3, max: 7, step: 1, unit: 's', male: 3, female: 3 }, wrist: deg( 'Wrist back', 30, 60, 50 ) }, rig: chairs,
		setup( e, f ) { sitSetup( e ); const H = e.hands, S = e.S, flat = H.shape( 'straight' ), out = H.shape( 'straight', { thumb: 'out' } ), w = f.wrist, on = { [ ext ]: 1 }; S.rise = 52; S.aid = [ H.shape( 'rest', { bends: [ [ 4, 8, 4 ], [ 5, 9, 5 ], [ 6, 10, 5 ], [ 8, 11, 6 ] ] } ), H.shape( 'tip', { thumb: 2 } ) ];
			sequence( e, [ [ f.hold, 'fist', { shape: H.shape( 'fist', { thumb: 'over' } ), last: true, ext: 0, turn: 0, on: { [ flex ]: 1 } } ], [ f.hold, 'straight', { shape: flat, ext: 0, turn: 0, on: { [ ext ]: 0.6 } } ], [ f.hold, 'back', { shape: flat, ext: w, turn: 0, on } ], [ f.hold, 'thumb', { shape: out, ext: w, turn: 0, on: { ...on, thenar: 0.7 } } ], [ f.hold, 'up', { shape: out, ext: w, turn: 82, on: { [ ext ]: 0.9, thenar: 0.5 } } ], [ f.hold, 'stretch', { shape: H.shape( 'straight', { thumb: 'back' } ), ext: w, turn: 82, help: 1, on: { [ ext ]: 0.7 } } ], [ 0.15, 'free', { shape: out, ext: w * 0.8, turn: 82, on: {} } ] ], 1.9 ); },
		ready( e ) { sitDown( e, [ 0 ] ); e.solve( { p: 0 } ); const P = e.h.pose; e.S.lap = { p: P.at( 'wrist.L' ).clone(), q: P.rot( 'wrist.L' ).clone(), pole: P.at( 'lowerarm01.L' ).clone().sub( P.at( 'upperarm01.L' ) ) }; }, pose( e, p ) { const o = e.S.at( p ); return helped( e, bent( 1, raised( e ), { turn: o.turn, ext: o.ext, shape: o.shape } ), o.help ); },
	},
	wristup: {
		label: 'Wrist extension, palm down', group: GROUP, kit: 'Chair, table, light dumbbell', loads: [ 1, 2 ], unit: 'kg', start: { male: 1, female: 1 }, view: { az: 0.85, el: 0.16 }, close: { ...NEAR, h: 0.7 }, barR: R, time: { up: 1.2, hold: 1, down: 3, pause: 0.5 }, phases: { press: 'Palm down: bend the wrist up', hold: 'As far as it goes, 1 count', lower: 'Lower slowly, 3 counts', pause: 'Forearm stays on the table' }, muscles: { [ ext ]: 1 }, form: { up: deg( 'Wrist up', 30, 60, 48 ) }, rig: tables( ( kg ) => K.dumbbell( kg ) ),
		setup( e, f ) { sitSetup( e ); e.S.a = f.up; }, ready( e ) { atTable( e, 1 ); }, pose( e, p ) { return sit( e, onTable( e, { turn: - 90, ext: lerp( - 38, e.S.a, p ), hold: true } ), { after: held( e ) } ); },
	},
	wristcurl: {
		label: 'Wrist flexion, palm up', group: GROUP, kit: 'Chair, table, light dumbbell', loads: [ 1, 2 ], unit: 'kg', start: { male: 1, female: 1 }, view: { az: 0.85, el: 0.16 }, close: { ...NEAR, h: 0.7 }, barR: R, time: { up: 1.2, hold: 1, down: 3, pause: 0.5 }, phases: { press: 'Palm up: bend the wrist up', hold: 'As far as it goes, 1 count', lower: 'Lower slowly, 3 counts', pause: 'Forearm stays on the table' }, muscles: { [ flex ]: 1 }, form: { up: deg( 'Wrist up', 30, 65, 52 ) }, rig: tables( ( kg ) => K.dumbbell( kg ) ),
		setup( e, f ) { sitSetup( e ); e.S.a = f.up; }, ready( e ) { atTable( e, 1 ); }, pose( e, p ) { return sit( e, onTable( e, { turn: 84, ext: lerp( 30, - e.S.a, p ), hold: true } ), { after: held( e ) } ); },
	},
	forearmturn: {
		label: 'Forearm turn', group: GROUP, kit: 'Chair, table, light dumbbell', unit: 'kg', start: { male: 1, female: 1 }, view: { az: 0.7, el: 0.2 }, close: { ...NEAR, h: 0.7 }, barR: R, ...drill, grip: undefined, loads: [ 1, 2 ], phases: { side: 'Start with the palm facing the side', up: 'Slowly turn the palm up', down: 'Then slowly turn the palm down' }, muscles: { biceps: 0.8, [ flex ]: 0.8, [ ext ]: 0.8 }, form: { turn: deg( 'Turn each way', 45, 80, 74 ) }, rig: tables( ( kg ) => K.dumbbell( kg ) ),
		setup( e, f ) { sitSetup( e ); const t = f.turn, grip = { [ flex ]: 0.4, [ ext ]: 0.4 }; sequence( e, [ [ 0.5, 'side', { turn: 0, on: grip } ], [ 1, 'up', { turn: t, on: { biceps: 1, [ ext ]: 0.7, [ flex ]: 0.4 } } ], [ 0.5, 'side', { turn: 0, on: grip } ], [ 1, 'down', { turn: - t, on: { [ flex ]: 1, [ ext ]: 0.4 } } ] ], 2.2 ); },
		ready( e ) { atTable( e, 0.25 ); }, pose( e, p ) { const o = e.S.at( p ); return sit( e, onTable( e, { turn: o.turn, ext: 0, hold: true } ), { after: held( e ) } ); },
	},
	ballsqueeze: {
		label: 'Ball squeeze', group: GROUP, kit: 'Chair, table, soft ball', view: { az: 0.55, el: 0.42 }, close: { ...NEAR, h: 0.55 }, grip: false, loads: none, time: { up: 1.2, hold: 3, down: 1.4, pause: 0.8 }, phases: { press: 'Squeeze the ball', hold: 'Wrist straight, hold', lower: 'Let go slowly', pause: 'Open the hand' }, muscles: { [ flex ]: 1, interossei: 0.7, thenar: 0.7, [ ext ]: 0.5 }, form: { squeeze: { label: 'Squeeze', min: 10, max: 30, step: 5, unit: '%', male: 22, female: 22 } }, rig: tables( async () => stressBall() ),
		setup( e, f ) { sitSetup( e ); const r = e.D.hand * 0.355, k = 1 - f.squeeze / 100, open = [ [ 70, 80, 60 ], [ 70, 80, 60 ], [ 70, 80, 60 ], [ 70, 80, 60 ] ]; e.S.r = [ r, r * k ]; e.S.lie = between( V( 1, 0, 0 ), V( 0, 0, 1 ), e.hand[ 0 ].a, e.hand[ 0 ].n ); e.S.sh = e.S.r.map( ( x ) => e.hands.shape( 'ball', { bends: open, spread: [ - 7, 0, 6, 12 ], thumb: 'ball', ball: { r: x, at: 0.86, side: - 0.004 } } ) ); },
		ready( e ) { atTable( e, 0 ); }, pose( e, p ) { const [ a, b ] = e.S.sh; return sit( e, onTable( e, { turn: 84, ext: 12, shape: [ a, b, p ] } ), { after: () => { const m = e.m.userData.x, r = lerp( a.ball.r, b.ball.r, p ); m.position.copy( onHand( e, a.ball.c.clone().lerp( b.ball.c, p ) ) ); m.quaternion.copy( e.h.pose.rot( 'wrist.L' ) ).multiply( e.S.lie ); m.scale.set( a.ball.r * ( 1 + 0.03 * p ), r, r ); m.updateMatrixWorld( true ); } } ); },
	},
	bandopen: {
		label: 'Finger stretch with a band', group: GROUP, kit: 'Chair, table, rubber band', view: { az: 0.25, el: 0.75 }, close: { ...NEAR, h: 0.55 }, grip: false, loads: none, time: { up: 1.2, hold: 1.5, down: 2, pause: 0.6 }, phases: { press: 'Open the fingers against the band', hold: 'Wide and straight', lower: 'Close slowly, do not let it snap back', pause: 'Fingers together' }, muscles: { interossei: 1, [ ext ]: 0.8 }, form: { wide: deg( 'Spread', 14, 30, 24 ) }, rig: tables( async () => rubberBand() ),
		setup( e, f ) { sitSetup( e ); const w = f.wide / 24; e.S.sh = [ e.hands.shape( 'straight', { bends: [ [ 8, 14, 8 ], [ 8, 14, 8 ], [ 8, 14, 8 ], [ 8, 14, 8 ] ], thumb: 'out' } ), e.hands.shape( 'straight', { spread: APART.map( ( x ) => x * w * 0.9 ), thumb: 'out' } ) ]; },
		ready( e ) { atTable( e, 0 ); }, pose( e, p ) { return sit( e, onTable( e, { turn: - 90, ext: 0, shape: [ ...e.S.sh, p ] } ), { after: () => band( e ) } ); },
	},
	handshake: {
		label: 'Wrist handshake', group: GROUP, kit: 'Chair, table', view: { az: 1.1, el: 0.14 }, close: { ...NEAR, h: 0.62 }, grip: false, loads: none, ...drill, phases: { straight: 'Forearm on its side, wrist straight', up: 'Handshake up, thumb side, and hold', down: 'Handshake down and hold' }, muscles: { [ ext ]: 0.9, [ flex ]: 0.9 }, form: { hold: { label: 'Hold', min: 3, max: 5, step: 1, unit: 's', male: 3, female: 3 } }, rig: tables(),
		setup( e, f ) { sitSetup( e ); const on = { [ ext ]: 0.9, [ flex ]: 0.9 }; e.S.sh = e.hands.shape( 'loose' ); sequence( e, [ [ 0.6, 'straight', { dev: 0 } ], [ f.hold, 'up', { dev: - 18, on } ], [ 0.6, 'straight', { dev: 0 } ], [ f.hold, 'down', { dev: 30, on } ] ], 1.3 ); },
		ready( e ) { atTable( e, 0 ); }, pose( e, p ) { const o = e.S.at( p ); return sit( e, onTable( e, { turn: 0, dev: o.dev, ext: 0, shape: [ e.S.sh ] } ) ); },
	},
};

/** The other hand comes over the wrist, takes the tip of the thumb between its own thumb and index finger and eases it back. k: 0 in the lap, 1 there. */
function helped( e, right, k = 0 ) {

	const S = e.S, H = e.hand[ 0 ], P = e.h.pose, [ flat, pinch ] = S.aid; if ( ! ( k > 0.0005 ) || ! S.lap ) return show( e, right, { hand: () => [ { ...lap( e, 0 ), shape: [ flat ] }, right ] } );
	const other = () => { // worked out after the working hand has found its place

		const tip = P.at( 'finger1-3.R' ), b = P.at( 'finger1-2.R' ), t = tip.clone().addScaledVector( tip.clone().sub( b ), 0.3 ), d = V( - 0.74, - 0.62, 0.16 ).normalize(), n = V( 0.55, - 0.7, - 0.1 ); n.addScaledVector( d, - n.dot( d ) ).normalize(); const a = n.clone().cross( d ).multiplyScalar( Math.sign( H.d.clone().cross( H.a ).dot( H.n ) ) ), q = between( H.a, H.d, a, d );
		const hold = pinch.pads[ 2 ].clone().lerp( pinch.thumb.pad, 0.5 ).sub( e.hands.w ), w = t.sub( hold.applyQuaternion( q ) ), p = S.lap.p.clone().lerp( w, k ).add( V( 0.06, 0.13, - 0.03 ).multiplyScalar( Math.sin( Math.PI * Math.sqrt( k ) ) ) );
		return { put: { p, q: S.lap.q.clone().slerp( q, k ) }, pole: S.lap.pole.clone().lerp( V( 0.75, - 0.55, 0.05 ), k ), world: true, shape: [ flat, pinch, smooth( k, 0.55, 1 ) ] };

	};
	return show( e, right, { first: 1, hand: () => [ other, right ] } );

}
/** The band lies round the four fingers just past the middle joints: over their backs, round the little finger, under the pads and back. */
function band( e ) {

	const P = e.h.pose, H = e.hand[ 0 ], q = P.rot( 'wrist.L' ), v = ( x ) => x.clone().applyQuaternion( q ), n = v( H.n ), a = v( H.a ), d = v( H.d ), S = e.hands.S, r = 0.0016, top = [], low = [], F = [ 2, 3, 4, 5 ], J = F.map( ( k ) => [ P.at( `finger${ k }-1.L` ), P.at( `finger${ k }-2.L` ), P.at( `finger${ k }-3.L` ) ] );
	const A = J[ 0 ][ 1 ].clone().lerp( J[ 0 ][ 2 ], 0.35 ), B = J[ 3 ][ 1 ].clone().lerp( J[ 3 ][ 2 ], 0.75 ), xa = A.dot( a ), xb = B.dot( a ), across = d.clone().multiplyScalar( xb - xa ).addScaledVector( a, A.dot( d ) - B.dot( d ) ).normalize(), c0 = A.dot( across ); // the straight line it takes over the hand
	F.forEach( ( k, i ) => { const s = J[ i ][ 1 ].dot( across ) < c0 ? 1 : 0, p = J[ i ][ s ], z = J[ i ][ s + 1 ], u = ( c0 - p.dot( across ) ) / ( z.dot( across ) - p.dot( across ) ), c = p.clone().lerp( z, u ), t = S[ `${ k }-2` ].t / 2 * 0.98 + r, w = S[ `${ k }-2` ].w / 2 * 0.98 + r; if ( ! i ) top.push( c.clone().addScaledVector( a, - w ) ); top.push( c.clone().addScaledVector( n, - t ) ); low.unshift( c.clone().addScaledVector( n, t ) ); if ( i === 3 ) top.push( c.clone().addScaledVector( a, w ) ); } );
	e.m.userData.x.userData.draw( [ ...top, ...low ], d );

}
