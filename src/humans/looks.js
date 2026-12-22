// Art direction in one place: skin response, hair and kit colourways.
export const LOOKS = {
	cloth: [ 'top', 'leggings', 'shorts', 'sleeve', 'upper', 'sole' ],
	male: {
		label: 'Kai', face: { squint: 0.25, browUp: 0.1 }, // resting expression

		skin: { tone: 0xffffff, scatter: 0.75, rough: 0.47 },
		iris: [ 0x3a2314, 0x1a0f09 ],
		browColor: 0x0b0706, browGain: 1.5,
		hair: { root: 0x070504, tip: 0x17100c, spec: 0.5 },
		kit: [
			{ name: 'Graphite / Volt', a: 0x15181c, b: 0x2a3037, trim: 0x9aa6b2, glow: 0xb6ff3a, shorts: { a: 0x0b0d10, b: 0x1c2127 }, upper: { a: 0x14171b, b: 0xd9dee2 }, sole: { a: 0xe4e8ea, b: 0x14171b } },
			{ name: 'Bone / Ember', a: 0xc9c5bb, b: 0x8e8a80, trim: 0x2a2a2a, glow: 0xff5a1f, shorts: { a: 0x1a1a1b, b: 0x2c2c2e }, leggings: { a: 0x232324, b: 0x39393b }, upper: { a: 0xd8d4ca, b: 0x222222 }, sole: { a: 0xf0ece2, b: 0xff5a1f } },
		],
	},
	female: {
		label: 'Nova', face: { squint: 0.32, browInner: 0.3, browUp: 0.25, smile: 0.12 },

		skin: { tone: 0xffffff, scatter: 1, rough: 0.46, lip: [ 0.94, 0.74, 0.74 ] },
		iris: [ 0x5a432a, 0x33301f ], // hazel
		browColor: 0x1c100a, browGain: 0.9,
		hair: { root: 0x120a06, tip: 0x3b2114, spec: 0.8 },
		kit: [
			{ name: 'Pearl / Ion', a: 0xb9c0c9, b: 0x2b3340, trim: 0xe8eef5, glow: 0x39d5ff, leggings: { a: 0x1d2430, b: 0x5d6a7d }, sleeve: { a: 0x1d2430, b: 0x1d2430 }, upper: { a: 0xdfe4ea, b: 0x1d2430 }, sole: { a: 0xf2f5f8, b: 0x9fb2c6 } },
			{ name: 'Oxblood / Rose', a: 0x4a1320, b: 0x1c0a10, trim: 0xd9a6a0, glow: 0xff4d7a, upper: { a: 0x4a1320, b: 0xe6d6d2 }, sole: { a: 0xeee3df, b: 0x4a1320 } },
		],
	},
};
