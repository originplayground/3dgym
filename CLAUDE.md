# Working on GYM3D

Standing wishes from the owner:

- Accuracy comes first. Every exercise needs a real, readable source; never invent one. Do not loosen a check to make it pass.
- Never delete anything vital without telling the owner first.
- Keep `README.md` current. After adding or changing exercises, claims, studio options or equipment, run `npm run readme`, then read the page and fix any sentence that no longer holds.

Adding an exercise: see "Add an exercise" in `docs/ATLAS.md`, then run the checks listed there.

Rules for hands and repetitions (`src/atlas/rules.js`, run by `npm run check:moves`):

- Look at every new or changed exercise from the side as well as the front and top, and close up on both hands.
- A hand that lies on something lies on it with all five digits. An open hand keeps its thumb level with the fingers. No thumb bends back behind the hand.
- A closed hand fits the bar that is really there: right thickness, on its middle line. Read the bar from the model; do not type a radius from memory. A free weight or towel that turns with the hand is `loose: true`.
- A hand on an edge closes over the edge (`edge` in `move.js`). No digit lies on air. If a hand hangs off a mat, use a wider mat.
- No hand, bar or weight sinks into the athlete's own body (`FLESH`), and a back on a pad lies on it with the shoulder blades (`bladesWrong`).
- After changing the skin, the outfit or the feet, run `npm run fits` first: every contact is measured on the skin that shows.
- After changing hands, bars or poses run `npm run fits`, `npm run check:moves` and `npm run check:hands`, then the studio's own `hands` check: the atlas and the studio must show the same hands.
- Arms the source calls straight are straight: add the exercise to `LONG` in `rules.js`.
- An exercise that is an easier or harder version of another goes on its ladder in `src/coach/ladders.js`, with the claim that puts it there.
- An exercise done in repetitions states in its own `time` how long its source holds the top. Only positions, balances and stretches may use the long default hold.
- When the owner finds a mistake, fix it at its root, search every exercise and both athletes for it, and add a measured rule that would have caught it.
