# Working on GYM3D

Standing wishes from the owner:

- Accuracy comes first. Every exercise needs a real, readable source; never invent one. Do not loosen a check to make it pass.
- Never delete anything vital without telling the owner first.
- Keep `README.md` current. After adding or changing exercises, claims, studio options or equipment, run `npm run readme`, then read the page and fix any sentence that no longer holds.

Adding an exercise: see "Add an exercise" in `docs/ATLAS.md`, then run the checks listed there.

Rules for hands and repetitions (`src/atlas/rules.js`, run by `npm run check:moves`):

- Look at every new or changed exercise from the side as well as the front and top, and close up on both hands.
- A hand that lies on something lies on it with all five digits. An open hand keeps its thumb level with the fingers. No thumb bends back behind the hand.
- Arms the source calls straight are straight: add the exercise to `LONG` in `rules.js`.
- An exercise that is an easier or harder version of another goes on its ladder in `src/coach/ladders.js`, with the claim that puts it there.
- An exercise done in repetitions states in its own `time` how long its source holds the top. Only positions, balances and stretches may use the long default hold.
- When the owner finds a mistake, fix it at its root, search every exercise and both athletes for it, and add a measured rule that would have caught it.
