// Paints any equipment in the colour of the set.
import { Color } from 'three';
import { applyFinish, getFinish, hasFinish } from '../core/finish.js';

const colour = ( v ) => new Color( v );
/** Equipment takes the colour of the world, piece by piece. Bare metal stays metal; so do the numbers on a stack. */
export function coat( root, w ) {

	if ( w.set === undefined ) return; root.traverse( ( o ) => {

		if ( hasFinish( o ) ) { const patch = {}; for ( const [ slot, v ] of Object.entries( getFinish( o ) ) ) if ( v && typeof v === 'object' && ! /chrome|zinc|steel|brass/i.test( v.type ) ) patch[ slot ] = { color: colour( /number|label|text/i.test( slot ) ? w.label2 : v.type === 'vinyl' ? w.pad : /rubber|uhmw|grip|cable/i.test( v.type ) ? w.dark : w.frame ).getHex() }; applyFinish( o, patch ); }
		else if ( o.isMesh && o.userData.dye ) o.material.color.set( w[ o.userData.dye ] );

	} );

}
