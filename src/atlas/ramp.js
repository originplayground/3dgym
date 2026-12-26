// One scale of colour for effort: the glow on the skin, the body without skin, and the bars beside it.
import * as THREE from 'three';

/** From rest to full effort: dark muscle, red, orange, amber, yellow. */
export const RAMP = [ [ 0, 0x3a0c10 ], [ 0.22, 0x8c1014 ], [ 0.48, 0xe0240f ], [ 0.70, 0xff6a12 ], [ 0.86, 0xffa31f ], [ 1, 0xffdc45 ] ];
export const rampAt = ( v ) => { const x = Math.min( 1, Math.max( 0, v ) ), i = Math.max( 1, RAMP.findIndex( ( r ) => r[ 0 ] >= x ) ), [ a, p ] = RAMP[ i - 1 ], [ b, q ] = RAMP[ i ]; return new THREE.Color( p ).lerp( new THREE.Color( q ), ( x - a ) / ( b - a ) ); };
const vec = ( h ) => { const c = new THREE.Color( h ); return `vec3( ${ [ c.r, c.g, c.b ].map( ( v ) => v.toFixed( 4 ) ).join( ', ' ) } )`; };
export const RAMP_GLSL = `vec3 ramp( float v ) { vec3 c = ${ vec( RAMP[ 0 ][ 1 ] ) }; ${ RAMP.slice( 1 ).map( ( [ b, h ], i ) => `c = mix( c, ${ vec( h ) }, smoothstep( ${ RAMP[ i ][ 0 ].toFixed( 2 ) }, ${ b.toFixed( 2 ) }, v ) );` ).join( ' ' ) } return c; }`;

