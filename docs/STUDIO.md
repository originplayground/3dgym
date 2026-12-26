# Athlete studio

Build a person step by step, check their lift against exercise science, and film it. It opens from the [movement atlas](ATLAS.md), or on its own: `npm run dev`, then `/studio.html`. The finished athlete can train every exercise in the atlas.

| Stage | What you do |
|---|---|
| Ideation | Pick Kai or Nova and any exercise in the atlas (search, or browse by section), or a whole look in one tap; add reference photos, write a brief |
| Preview assets | Approve ten matched views, or ask for changes |
| Body, Head, Hair, Clothing, Movement | Review side by side with the approved view. Adjust with sliders or by message. In any order |
| Final fitting | Everything together on the machine, with a live form checklist |
| Final result | Live 3D and film, recipe download, still frame, film command |

Editing an approved stage reopens that stage and the final fitting, nothing else. Undo, redo, save and open work on the whole project.

A message such as "waist 80 cm and bigger arms" is applied and then measured on the mesh with a virtual tape. Inside Claude the message goes to Claude; elsewhere a built-in phrase reader handles it. Either way only known settings, within their limits, can change.

## Ready-made styles

Every card opens with one-tap starting points. Each one only moves the same sliders and colours you can move by hand, so all of it stays adjustable and one undo takes it back.

| Card | Choices |
|---|---|
| New person | A different, complete person at each tap: build, face, skin, hair and outfit |
| Hair | 14 styles for each athlete, from shaved head, buzz cut and locs to braid, big curls and long and straight. Ten colours, tip colour, grey strands |
| Beard | Eight, clean to long, with stubble and length |
| Body | 17 builds, runner to powerlifter |
| Head | Seven outlines, sliders for features, and freckles, moles, vitiligo, blush, brows and make-up |
| Skin | Seven complexions per athlete, then tone and undertone |
| Tops | 13: tees, tanks, compression, mock-neck, half-zip, sweatshirt, three hoodies, track jacket |
| Bottoms | Kai 11, Nova 12: five kinds of shorts, tights, joggers, track, wide-leg and parachute pants |
| Cloth | Nine patterns, four print sizes, two colours a piece, fit from close to loose |
| Extras | Eyewear, caps, beanie, headphones, earrings, chains, watch, wristbands and wraps, knee sleeves, sock heights |
| Outfits | 19 complete ones |
| Movement | Four rhythms |

Choosing one from every list already gives over a trillion combinations for each athlete, before any slider moves. Clothes never change the technique: the body is always measured in its close-fitting kit.

The **Muscles** button on the Movement card has two views, on the skin and [whole body](ATLAS.md#whole-body-muscle-view). For a stretch, the button on the Movement card reads **Stretch** and lights the muscle being lengthened in blue ([how](ATLAS.md#where-the-facts-come-from)).

Hairstyles and colours follow 2026 stylist and magazine round-ups ([men](https://www.latest-hairstyles.com/galleries/trending-haircuts-for-men-in-2026.html), [most searched](https://therighthairstyles.com/the-most-searched-hairstyles-of-2026-uk-and-us/), [gym hair](https://www.gymshark.com/blog/article/best-workout-hairstyles), [hair colour](https://www.marieclaire.com/beauty/hair/spring-2026-hair-color-trends/), [activewear colour](https://www.whowhatwear.com/fashion/trends/activewear-trends-2026)). Those are editors' picks, not sales figures. The builds and rhythms are this project's own set; no source ranks them.

Hair is grown from the athlete's own scalp, so it follows the head sliders. `node tools/studio/thumbs.mjs <url>` redraws the pictures on the buttons.

## Shoes

Clothing > Shoes and socks holds nine choices. Each has its own shape, sole height, bend and note on what the research says. They are kinds of shoe, not products; the sizes are design values.

| Shoe | Heel / ball | Made for |
| --- | --- | --- |
| Bare feet (default) | 0 | Every toe in view |
| Barefoot shoe | 6 / 6 mm | Showing the foot at work |
| Toe shoe | 6 / 6 mm | A pocket for each toe |
| Cushioned trainer | 36 / 28 mm | Daily running |
| Plated racer | 39 / 31 mm | Road racing, inside the 40 mm limit |
| Lifting shoe | 30 / 10 mm | Squats: a hard, raised heel |
| Court high-top | 26 / 20 mm | Jumping and cutting |
| Cross-trainer | 14 / 10 mm | Mixed gym work |
| Trail shoe | 28 / 22 mm | Loose ground |

Shoe, sole and lace colours are separate, and the agent understands "bare feet", "lifting shoes" or "red laces". The shoes change the movement too: a stiff sole bends less at the ball, and a raised heel lifts the athlete. **Movement > Feet** shows what touches the ground and when, with a see-through shoe.

`src/humans/shoes.js` lists them, and `tools/humans/shoes.py` builds them around each athlete's own foot.

## Backgrounds

The **Background** button in the top bar changes what stands behind the athlete. The house look, the exercise's name in tall letters, is now one of 18 ready-made backgrounds:

- **Places:** gym floor, locker room, rooftop at night, running track, desert dusk, soft dawn
- **Sets:** white studio, blackout, ring light, arches, steps, curtains, fins, plain wall
- **Words:** the exercise, the athlete's name, or your own (12 letters, A to Z)

Colour (17), scene (13) and word can also be mixed by hand, or asked for in a message ("put him on a rooftop at night"). The equipment takes the colour too. A background is saved with the athlete and undone in one step, and it sends no stage back for review. The body, face and hair cards take only the colour, so nothing distracts from the shape.

The bundled films were rendered on the house sets, so choosing a background switches those cards to the live athlete. A film you render yourself keeps the background's colour, not its scene.

The list is in `src/humans/sets.js`, the scenes in `src/studio/scenes.js`. `node tools/studio/thumbs.mjs <url> <chromium> sets` redraws the pictures. `check:studio` (`backgrounds`) makes sure no scene touches the athlete or the equipment of any exercise, from both angles.

## The lifts

Atlas exercises are held to the atlas's cited standards ([how](ATLAS.md#how-a-movement-is-held-to-its-standard)). A body changed a long way can outgrow a real machine's settings; the checklist then shows which standard is missed instead of hiding it. The three original lifts:

Every number in the checklist is measured on the posed skeleton, not assumed.

| Lift | Standard held | Sources |
|---|---|---|
| Back squat | Thighs at least level, trunk parallel to shin, bar over mid-foot, knees in line with toes, heels down | [Optimizing Squat Technique, Revisited](https://journals.lww.com/nsca-scj/fulltext/2018/12000/optimizing_squat_technique_revisited.10.aspx), [Back squat assessment](https://journals.lww.com/nsca-scj/Fulltext/2014/12000/The_Back_Squat__A_Proposed_Assessment_of.2.aspx) |
| Lat pulldown | Grip 1 to 1.5 shoulder widths, slight steady lean, bar to upper chest, shoulder blades set first | [Lusk 2010](https://pubmed.ncbi.nlm.nih.gov/20543740/) |
| Shoulder press | Forearms vertical, wrists stacked, back on the pad, soft elbows at the top | [Grip and range](https://pubmed.ncbi.nlm.nih.gov/20508462/), [Scapulohumeral rhythm](https://www.physio-pedia.com/Scapulohumeral_Rhythm) |

Tempo defaults to a controlled lowering, within the range [reviewed here](https://pubmed.ncbi.nlm.nih.gov/25601394/). The muscle bars show coaching emphasis. They are not measurements.

## Films

The films are path traced on the atlas's coloured sets, from the same solved poses the page shows. The six made earlier show the athletes in their old shoes, so the Studio does not offer them and every lift plays live; put a film and its poster in `src/studio/films/now/` once it is rendered again. To film an edited one, download its recipe and run:

```bash
node tools/film/film.mjs athlete.recipe.json athlete.mp4 --blender-python .venv/bin/python --url http://localhost:5173/
```

Keep `npm run dev` running. A 4.4 second loop at 640 × 800 takes about half an hour on 4 CPU cores and about 11 GB of memory. An interrupted film resumes. `--only 0,44` renders single frames first.

## Build and test

```bash
npm run build:studio     # dist-studio/, a static folder. Paths are relative, so it can go anywhere. In an iOS app, serve it as ios/AthletesView.swift serves dist-humans/ (not yet tried on a device)
npm run dev & npm run check:studio -- http://localhost:5173/
```

`check:studio` covers plain-language edits, form after strong body edits, a full set of every lift at 60 Hz, every atlas exercise (`library`), every ready-made style (`styles`), the backgrounds (`backgrounds`, `backdrop`), typing (`typing`), and the whole wizard. `tools/humans/build.sh` rebuilds the athletes from source.
