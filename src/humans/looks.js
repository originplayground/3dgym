// Art direction in one place. One colour per world: set, machine and clothes share it, and skin is the only thing that does not.

// kit tones, light to dark: a = main cloth, b = deeper cloth, c = raised cloth and foam
export const WORLDS = {
	ultramarine: { label: 'Ultramarine', ink: '#ffffff', set: 0x1b2fc0, word: 0x1f35d2, a: 0x2239cf, b: 0x15249a, c: 0x3a55ea, lens: 0x4a63ff, label2: 0xf2f3f7, frame: 0x1c30bd, pad: 0x182aa6, dark: 0x111d78, key: 1, sky: 1, warm: 0xfff3e6 },
	chalk: { label: 'Chalk', ink: '#16181a', set: 0xc9cbcc, word: 0xd3d5d5, a: 0xcfcfcc, b: 0xb0b2b3, c: 0xe0e0dd, lens: 0x9aa0a6, label2: 0x1c1d1f, frame: 0xd0d2d2, pad: 0xbfc1c2, dark: 0x9c9fa1, key: 0.62, sky: 0.7, warm: 0xfff6ec },
	oxblood: { label: 'Oxblood', ink: '#ffffff', set: 0x6d0f1a, word: 0x7c121f, a: 0x7a1420, b: 0x4c0b14, c: 0x9a2231, lens: 0xa0202e, label2: 0xf3e9e7, frame: 0x6a101b, pad: 0x570c16, dark: 0x3a0810, key: 1, sky: 1, warm: 0xffeede },
	noir: { label: 'Noir', ink: '#ffffff', set: 0x1a1b1d, word: 0x202224, a: 0x232527, b: 0x151618, c: 0x36393c, lens: 0x2a2c30, label2: 0xe6e7e8, frame: 0x1c1d1f, pad: 0x17181a, dark: 0x101112, key: 1.12, sky: 1.1, warm: 0xfff0e0 },
};

/** Where the body without skin is looked at: a dark room with a measured floor (squares of half a metre). Not one of the colours to choose from. */
export const LAB = { label: 'Anatomy', ink: '#ffffff', set: 0x0b111c, word: 0x0e1624, a: 0x131c2c, b: 0x0a0f18, c: 0x22304a, lens: 0x22304a, label2: 0xc9d3e2, frame: 0x1a2436, pad: 0x121a28, dark: 0x0a0f17, key: 0.95, sky: 0.8, warm: 0xfff3e6, grid: 1 };

export const LOOKS = {
	cloth: [ 'tee', 'shorts', 'pants', 'top', 'base', 'socks', 'shoe', 'crew', 'tank', 'short', 'tights' ], metal: [ 'shield', 'chain', 'hoops' ],
	male: {
		label: 'Kai', face: { squint: 0.10, wide: 0.06, browUp: 0.08, press: 0.48, smileL: 0.13, smileR: 0.05 }, // resting expression
		wears: [ 'Heavyweight boxy tee', 'Nylon court short', 'Sculpted foam runner', 'Mirror shield, curb chain' ],
		fit: { upperBack: 0.0543, butt: 0.0926, thigh: 0.0789 }, // joint to dressed surface, metres: how the body meets the pads
		shades: true, hide: [ 'hoops' ],
		skin: { tone: 0xffffff, scatter: 0.75, rough: 0.47 },
		iris: [ 0x3a2314, 0x1a0f09 ],
		browColor: 0x0b0706, browGain: 1.5,
		hair: { root: 0x070504, tip: 0x17100c, spec: 0.5 },
	},
	female: {
		label: 'Nova', face: { squint: 0.16, browInner: 0.12, browUp: 0.14, press: 0.56, smileL: 0.08, smileR: 0.16 },
		wears: [ 'Mock-neck rib top', 'Parachute pant', 'Sculpted foam runner', 'Silver hoops' ],
		fit: { upperBack: 0.0452, butt: 0.1108, thigh: 0.0831 },
		shades: false, hide: [],
		skin: { tone: 0xffffff, scatter: 1, rough: 0.46, lip: [ 0.94, 0.74, 0.74 ] },
		iris: [ 0x5a432a, 0x33301f ], // hazel
		browColor: 0x1c100a, browGain: 0.9,
		hair: { root: 0x120a06, tip: 0x3b2114, spec: 0.8 },
	},
};
