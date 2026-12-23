// The safety bars of the power rack follow the lifter. NSCA-style set-up: just below the bar at the bottom of the lift, never in its path.
export const CLEAR = 0.025;
/** Re-hang both safeties at the highest hole that leaves `clear` metres under the bar. low: height of the bar's underside at the bottom of the lift, in the rack's own frame. Returns the hole. */
export function setSafeties( rack, low, clear = CLEAR ) {

	const L = rack.userData.anchors.barRests, cups = L.filter( ( r ) => r.kind === 'jcup' ), s = L.find( ( r ) => r.kind === 'safety' ), pitch = cups[ 0 ].left.y - cups[ 1 ].left.y, from = s.from ??= { hole: s.hole, y: s.left.y };
	let hole = from.hole; while ( from.y - ( hole - from.hole ) * pitch > low - clear && hole < cups.length ) hole ++; while ( hole > 1 && from.y - ( hole - 1 - from.hole ) * pitch <= low - clear ) hole --;
	const dy = - ( hole - from.hole ) * pitch; for ( const n of [ 'safety-left', 'safety-right' ] ) { const g = rack.getObjectByName( n ); g.position.y = ( g.userData.y0 ??= g.position.y ) + dy; g.updateMatrixWorld( true ); } return s.set = { hole, top: from.y + dy };

}
