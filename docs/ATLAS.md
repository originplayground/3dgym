# Movement atlas

278 exercises shown by two lifelike athletes on the machines in this catalogue, on the floor and with free weights, each posed to published technique standards, with the source one click away. `npm run dev`, then open `/app.html`. The [athlete studio](STUDIO.md) opens inside the same app.

| Tab | What it holds |
|---|---|
| Form | Load, thumb position where there is a real choice, sliders for grip, stance, depth or lean, what was measured on the athlete, live joint angles |
| Why | Muscles at work, how to do the exercise, the evidence behind it |
| Coach | A question box, health conditions that change warnings and programme, a week builder |

It is an education tool. It does not diagnose, treat or clear anyone to exercise, and no clinician has reviewed it.

## Where the facts come from

`src/coach/evidence.js` holds every claim as one row: what the app says, the source, and the exact words it rests on. `src/coach/sources.json` holds the sources: guidelines and position statements, systematic reviews and original studies, the US Army's training manual (ATP 7-22.02), NHS pages, StatPearls, and the AO and University of Oklahoma pages on the hand.

- `npm run check:evidence` fetches each source and fails if the quote is not in it word for word.
- The coach can only return rows from that file. With no matching row it says it has no checked source.
- Emergency signs are answered before anything else.

A quote shows that a source says something. It does not show that the source is right, or that the row sums up the whole field. Rows say so where evidence is weak or mixed.

The **Bodyweight** and **Functional** sections draw on excerpts that Human Kinetics publishes openly from its own books, along with studies of the same exercises. Only those excerpts were read, not the whole books, and a book is cited only for what its excerpt says.

The four **rehab** sections (shoulder, back and neck, hip and knee, ankle) follow the American Academy of Orthopaedic Surgeons' conditioning programs and joint-replacement guides, and leaflets from NHS physiotherapy services. Trials that disagree are listed beside them. They are starting positions to learn from, not a treatment plan: after an injury or surgery the timing belongs to the clinician. When the coach is told about a condition it lists what to avoid first.

The **Stretching** section holds 47 stretches. Their button reads **Stretch** and lights the muscle being lengthened in ice blue, dull at the start and bright, with fine bands, at the full stretch. The working muscles of an exercise stay orange. The blue follows the joints: `src/atlas/stretch.js` reads how far the joints a muscle crosses have moved in the direction that lengthens it. It is a picture of where the stretch goes, not a measurement of the muscle.

One common rehab exercise is left out: gaze stabilisation needs eyes that stay on a target while the head turns, which these athletes cannot show correctly yet.

`src/atlas/strength.js` adds 21 exercises for gaps in the list: the dumbbell and close-grip bench press, incline and pike push-ups, thruster, cable lateral raise, triceps kickback and overhead extension, reverse and incline curls, seated cable row, straight-arm pulldown, renegade row, dumbbell Romanian deadlift, forward lunge, cable kickback, bent-knee hip extension, single-leg calf raise, curl-up, reverse crunch and Russian twist. Eighteen follow a published technique page (American Council on Exercise, National Academy of Sports Medicine, Human Kinetics, University of Nebraska Medical Center, UMass Memorial Health, MyHealth Alberta). The reverse curl, the incline curl and the seated cable row had no open technique page, so they rest on study abstracts and, for the row, on the advice for the machine version.

`src/atlas/essentials.js` adds 16 everyday and rehab exercises: crunch, side plank from the knees, upright row, bent-arm lateral raise, prone arm raise, external rotation at 90°, lying shoulder-blade punch, wall press-up, push-up from the knees, prone row, overhead squat, single-leg press, reverse clam, seated hip march, side-step with a band and two-leg hops. They follow the American Academy of Orthopaedic Surgeons' conditioning programs, the NHS exercise pages, the US Army manual and studies on PubMed. Three things to know. In the side plank the Academy's version keeps the top leg straight; here both knees are bent. In the wall press-up the hands sit about level with the shoulders, a little higher than the NHS's "chest level", because lower hands would fold the wrists past their limit. The two-leg hops follow the double-leg hop in the US Army manual: knees softly bent, never falling together, trunk upright.

`src/atlas/flow.js` and `src/atlas/extras.js` add 12 exercises. Standing and floor poses: warrior I, crescent lunge, warrior III, triangle, boat, Pilates back support and Pilates kneeling side kick. Strength: barbell reverse lunge, crossover lunge, dumbbell lateral squat, concentration curl and a plank with one arm and the opposite leg lifted. The poses follow excerpts that Human Kinetics publishes from its yoga and Pilates books and the American Council on Exercise's page on warrior I. The three lunges and squats follow US Marine Corps demonstration films with their written steps, compared by eye. The concentration curl follows the International Sports Sciences Association's page and the American Council on Exercise's biceps study. The sources name the shapes, seldom the angles, so the front knee bend, the tilt of the triangle and the lean of the boat are working values. The inchworm was left out: it travels forward, and the set is too small to show that honestly. In the boat pose the hands stay behind the thighs, as the source starts it.

`src/atlas/progress.js` adds 17 easier and harder steps of exercises already in the list: plank from the knees, with a forward tap, with alternating leg lifts and with shoulder taps; bird dog with the arm only, the leg only and drawing squares; side plank with a hip raise and with a leg lift; bridge marching; dead bug with the arms only and with one leg at a time; two harder clams; squat with a toe raise; inverted row with bent knees; superman with the arms only.

### Progressions

`src/coach/ladders.js` puts exercises on 11 ladders: plank, side plank, bird dog, dead bug, bridge, clam, bodyweight squat, push-up, inverted row, dip and superman. The Form tab lists every step of the ladder the exercise belongs to, the exercise list shows its level, and the coach answers "easier", "harder" and "progress" questions from it.

- The level is a place **within one ladder**. A level 3 plank is not as hard as a level 3 squat.
- Every step names the claim that puts it there. Steps with no source for their place were left out, and `npm run check:coach` fails if a claim does not name the exercise.
- Two exercises may share a level when no source ranks one above the other.
- Some orders come from a programme or a trial that used them in that sequence, others from measured muscle activity. The cited claim says which.

The **Speed & agility** section holds 11 drills. `src/atlas/agility.js` adds 9: high knees, butt kicks, lateral shuffle, side slide with arm swing, lateral skip, carioca, crossover, half-squat laterals and side straddle hop. The first six and the last follow US Marine Corps warm-up films with their written steps; the crossover and the half-squat laterals follow the US Army's ATP 7-22.02. Each drill is written as a list of foot contacts for its first half, and the second half is its mirror, so it travels a few steps and comes back while facing the same way. Between contacts the hips fall under gravity. The US Army runs its drills over about 25 metres. Sprinting, cutting, braking and backpedalling are left out: they need running room.

The **Wrist, hand & elbow rehab** section holds 14 exercises. `src/atlas/hands.js` adds 11: two tendon glides, median nerve glide, finger spread, thumb to each fingertip, ball squeeze, finger stretch with a band, wrist handshake, forearm turn, wrist extension and wrist flexion. They follow the American Academy of Orthopaedic Surgeons' 2022 programs for carpal tunnel syndrome and epicondylitis and two NHS hand leaflets. Four things to know:

- `src/humans/fingers.js` places every finger joint on this body's own finger lengths and thicknesses, then searches for the thumb position that meets its target without entering a finger. The sources name the positions, not the angles: the angles are working values.
- The main camera goes close to the working hand ( `close` in the exercise ). The other views show the whole body.
- The wrist handshake rests one forearm on a table. The NHS leaflet rests both on the arms of a chair.
- Slow drills are checked for jumps every 1/30 of a second with a 13° limit per step, because one sixtieth of a 25-second cycle would hide a jerk.

Loads under 2.5 kg are drawn as small hexagonal hand weights.

The **Plyometrics** section holds 17 jumps, hops and throws. `src/atlas/plyo.js` adds 12 of them: tuck jump, star jump, split squat jump, broad jump, side-to-side jump, lateral hurdle hops, single-leg hop, quarter-turn jump, depth jump, single-leg box jump-off, plyometric push-up and medicine-ball chest pass. How they were made:

- **Text and film.** Six follow US Marine Corps demonstration films with their written steps, four follow the US Army's ATP 7-22.02 with its step-by-step photographs, and the push-up follows a movement study, with a film watched for its shape. The hurdle hops rest on a watched film, the Human Kinetics excerpt on hurdles and the Army's landing notes. The films were compared with the athletes by eye, frame by frame. Nothing was motion-captured, and no film is copied here.
- **Real flight.** Once the feet leave the floor the hips follow gravity. The jump height sets the take-off speed, the time in the air, and how long the push and the landing last.
- **Push-off and landing.** Hip, knee and ankle open together (`drive()` in `src/atlas/power.js`). The knee follows one smooth curve and is still opening when the toes leave; the heel lift is solved from what is left.
- **Skin at speed.** The repaired skin is solved at 8 poses of a movement, 16 of a quick one. They are chosen where the body changes shape, not evenly in time, so a slam gets as many as it needs.
- **Walking and running** stay near the laboratory joint curves (`gait.json`). The pelvis drops a little on the side that leaves the belt; how much, and the running tilt, are working values.
- **Getting back to the start.** The broad jump and the depth jump end somewhere else than they begin, so the athlete walks back, or turns and steps up onto the box. No source describes that part. It is there so the movement can repeat.
- **What was left out.** The power skip needs about 25 metres of running room, more than the set has.

The heights and distances the sliders start at are working values for a trained adult. Start lower.

Stretches and the newer gym exercises follow the open exercise pages of the American Council on Exercise and the National Academy of Sports Medicine, two teaching sheets of the University of Nebraska Medical Center, an NHS stretching leaflet, and published studies. ACSM, NSCA and ExRx pages refused automated reading, so nothing here is quoted from them. Human Kinetics' excerpt pages open on some days and refuse on others, so a fresh check may not reach all of them. Each excerpt quoted here was read and checked.

`check:evidence` also fails on a paper that has been retracted. It caught one while these exercises were being added.

## How a movement is held to its standard

1. `src/atlas/catalogue.js` and its neighbours describe each exercise as contacts and joint angles: hands on the bar, feet on the plate, back on the pad.
2. The solver poses the skeleton to meet them, inside the limits of every joint.
3. `src/atlas/standards.js` reads the posed skeleton and compares it with the cited standard. The app shows the same readings under **Measured on the athlete**.

Hands close joint by joint until each finger rests on the bar and its neighbour. The thumb wraps the bar by default. The open thumb is offered only on pin-loaded machines, and the hook grip only on pulls from the floor, as the Army manual sets out.

`npm run check:moves` solves every exercise on both athletes, at both ends of every slider, the lightest and heaviest load and every thumb position. It fails on a joint past its limit, a limb through a machine or the body, a hand off the bar, fingers apart, a jump between frames, a joint turning faster than a person's can (working limits in `FAST`, `src/atlas/review.js`), skin of a quick exercise drawn more than 8 mm from where that pose should have it, or a missed standard.

Five house rules in `src/atlas/rules.js` run with it on every exercise, because each mistake once got past the eye:

- **Hands.** All five digits of a hand that lies on something touch it (3 mm off to 4 mm in). An open hand keeps its thumb level with the fingers. No thumb bends back behind the hand. A closed hand matches the real bar: its thickness is measured with rays and has to agree within 1.2 mm, and the hand has to sit on the bar's middle line. A hand on an edge closes over that edge. No digit lies on air. From the front or from above a raised thumb looks right, so look from the side too.
- **Straight arms.** Where the source says straight or extended, the elbow keeps no more than 28° of bend at that moment (a relaxed arm on this skeleton already measures about 10°). The rule covers the push-ups, planks, dips, bird dogs and others listed in `LONG`.
- **Repetitions.** An exercise done in repetitions states in its own `time` how long its source holds the top, and the time matches the words on screen. Only positions, balances and stretches use the long default hold. The app counts a hold down, and says "demo hold" when it shows less than the real one.
- **Hands, bars and weights against the athlete's own body.** No hand, bar or dumbbell may be more than 12 mm inside the athlete's own trunk, hips or legs, or inside the other hand or arm (`FLESH`; a working value for how far flesh gives, chosen by eye, not a published one). Repetitions are measured at 5 moments, running and other fast movements at 13.
- **Shoulder blades on the pad.** Who lies or sits with the back on a pad has the shoulder blades on it (3 mm at most), not only the lower back. The rule was added after Kai was found leaning forward off the pad of the chest press machine while his lower back still touched it.

No arm may pass through the body: from the middle of the upper arm to the wrist, the bone has to stay outside the shirt.

It also looks inside the trunk: rays run from the spine out to the shirt at 40 points, and equipment that reaches more than 25 mm under the skin fails. Up to 25 mm is what skin and padding give together (a working limit, not a published one).

Machines are set to the athlete, as they are in a gym: seat height, back pad, roller, how far the rower slides. The arm pads of the curl and triceps machines are modelled at full size and are deeper than Nova's upper arm is long, so hers are 6 cm shorter and Kai's 3 cm.

Spotter arms in the squat rack hang at least 2.5 cm below the lowest point the bar reaches, for every body and load.

Muscle bars are a coaching judgement of relative emphasis, not recordings.

## Whole-body muscle view

The **Muscles** button has two views. **On the skin** lights the working muscle over the skin and the clothes. **Whole body** takes the skin away and shows every surface muscle, each in the colour of its own effort, on a dark floor with a grid. Both use the same scale: deep red at rest, then red, orange and yellow as a muscle works harder. Bars beside the athlete give the same levels in words and numbers.

- The drawing is this project's own (`tools/humans/anatomy.py`): outlines from origin to insertion, laid over the sculpted relief of a CC0 MakeHuman skin. It is a teaching picture, not a scan or a dissection.
- Deep muscles, such as the piriformis or the rhomboids, shine through what covers them, dotted.
- Head, hands and feet keep their skin.
- The levels are the same working estimates per phase as before. They are not measured forces.

## Small movements that make it human

No one lifts like a machine. These are added while the athlete plays; stills, fits and standards are measured without them.

| What moves | Why |
| --- | --- |
| In the reverse lunge the arm opposite the front leg goes ahead with it, swings past on the way up and settles | The University of Calgary's lunge page asks for opposing arm and leg together |
| In running the arms swing against the legs | Arellano and Kram 2014: it saves energy and keeps the trunk from twisting |
| In the dumbbell and hammer curl the upper arm sits a little behind the body at the bottom and drifts forward at the top, the shoulders rise slightly and the trunk gives about 3° | Watched in film of people training. No source found measures it, so the size is a working value, kept small enough that the weight is not swung up |
| Dumbbells in the forward lunge lag and swing a little | A hanging weight does |

The swing is one damped pendulum, pushed by the speed of the movement (`src/humans/performance.js`). `npm run check:alive` holds it, the face and the clothes to measured limits.

## Feet and shoes

Both athletes train barefoot, so the toes can be seen gripping, spreading and pushing off. Each toe has its own two bones, and every foot is set down on the real underside of whatever it wears. A thin, flat barefoot shoe (6 mm of sole) is one tap away.

The **Feet** view follows the nearer foot, close up. Its card shows both soles from above, lit where they touch, and a timeline from heel to big toe. The card also puts a shoe on, or makes that shoe see-through. On the treadmill run, **Foot angle at landing** moves the strike from heel to midfoot to forefoot.

| What it shows | Where it comes from |
| --- | --- |
| Heel strike over 8°, forefoot strike under −1.6°, midfoot between | Altman and Davis 2012 |
| Heel, outer ball, inner ball, big toe, and off over the big toe | De Cock and others 2005 |
| First force peak 3.4 times greater when a drop jump lands heel first | Kovács and others 1999 |
| The big toe's joint bends less in shoes | Zhang and others 2022 |

Two limits. The lights show where the sole touches in this pose, not how hard it presses. The sideways roll of the foot (6°) is a working value, chosen to give the published order of contact.

## Add an exercise

Add an entry to the file that fits (`machines.js`, `cables.js`, `standing.js`, `floor.js`, `cardio.js`, `bodyweight.js`, `functional.js`, `rehab.js`, `stretches.js`, `gym.js`, `strength.js`, `essentials.js`, `flow.js`, `extras.js`, `progress.js`, `plyo.js`), its claims to `evidence.js`, and a row to `standards.js`. If it is an easier or harder version of another exercise and a source says so, add it to `src/coach/ladders.js`. Then run the checks.

## Loading and speed

- **Bodies in parts.** The site fetches a light body first, then the rest of the hair (`male-hair.pk`, `female-hair.pk`). Surface directions are folded to half the size and hair is stored strand by strand (`src/humans/pack.js`, `tools/humans/pack.mjs`).
- **Shaping data on demand.** The atlas does not load the studio's body and face targets until something needs them.
- **Shadows in steps.** The soft shadow under the athlete is drawn over several frames instead of all at once, so a new exercise opens without a long freeze.
- **Picture steps.** `src/atlas/pace.js` watches the time between frames. When frames come late it lowers resolution, edge smoothing and shadow size, one step at a time, and only climbs back after a long calm stretch. The step is kept in the browser (`gym3d-pace`).

On a software renderer with a 20 Mbit connection, the time until the page is ready fell from 11.5 to 8.2 seconds and the freeze on opening an exercise from 5.1 to 1.4 seconds. A real graphics chip is faster; the gain there has not been measured.

## Host it on Vercel

`vercel.json` holds the settings. In Vercel choose **Add New > Project**, import this repository, pick the branch, and deploy. No environment variables or server functions are needed. Or from a terminal: `npx vercel --prod`.

`npm run build:app` writes the same site to `dist-app/`, and `node tools/serve-app.mjs` serves it with the headers Vercel will send.

## Checks

```bash
npm run check:moves         # movement and standards. Add exercise keys to narrow it: -- squat,row
npm run check:hands         # soft skin of both hands, pressed on every bar, floor and bench. SHARD=1/2 and SHARD=2/2 split it
npm run check:alive         # arms, face, cloth and whole-body muscles, as they play. SHARD=1/4 takes a quarter of the cloth
npm run check:lab           # next to real people recorded in motion laboratories
npm run check:evidence      # quotes against their sources. Needs the internet
npm run check:coach         # answers, emergencies first, honest gaps
npm run readme              # recount the exercises, claims and sources in README.md and the page text
npm run check:readme        # fails when those numbers are out of date
npm run fits               # record how each body settles on each machine (src/atlas/fits); run after changing a pose, a machine or a body
npm run check:fits         # the recordings still give the same stance as measuring afresh
npm run pack:humans        # squeeze the athletes (.glb, .bin) into the .pk files the site loads; run after tools/humans/build.py
npm run build:app && npm run check:app     # the built site in a real browser, desktop and phone sizes
```

## Real people to compare with

| Source | What it has | Use here |
|---|---|---|
| [US Marine Corps fitness films, DVIDS](https://www.dvidshub.net/video/638228/med-ball-slam) | Official demonstration films, most with written steps and common mistakes; public domain | Compared frame by frame, cited in `src/coach/pages.js` |
| [ACE Exercise Library](https://www.acefitness.org/resources/everyone/exercise-library/) | Steps and pictures or film from a certifying body | Cited for technique |
| [Fit3D](https://fit3d.imar.ro/fit3d) | Motion capture of 47 gym exercises, with instructor recordings | Not used: needs an account and a signed licence |
| [AddBiomechanics 1.0](https://addbiomechanics.org/download_data.html) | Motion capture with force plates, 273 people, CC BY 4.0 | Measured: body-weight squat, sit to stand, depth jump, yoga poses, running |
| [UCOPhyRehab++](https://doi.org/10.5281/zenodo.17935737) | Rehab exercises by 27 people, each repetition scored by physiotherapists, CC BY 4.0 | Measured: heel slide, knee extension, straight-leg raise, pendulum. Only repetitions scored 4 or more |
| [Michaud, repeated dumbbell squats](https://doi.org/10.5281/zenodo.23979972) | Motion capture of 11 people, CC BY 4.0 | Measured: goblet squat |

`npm run check:lab` compares both athletes with those recordings. `tools/lab.json` holds the lowest, median and highest person for each angle; the recordings themselves are not in the project. Angles are taken between joint centres on both sides. A measure outside the recorded range fails, unless `lab.json` gives a reason; those are printed as `known`.

- **What it does not show.** The people are ordinary volunteers, not models of perfect form, and some groups are small (6 people for the yoga poses). Being inside the range means a person moves like that, not that it is the best technique.
- **Known differences.** The body-weight and goblet squats are more upright than most people. The straight-leg raise stops level with the other knee, as its cited steps say. The downward dog is steeper than the only two people recorded, too few for a limit.
- **Not compared.** Arms overhead and jumping jacks: the shoulder tracking in the recordings is not reliable there.
- **By eye.** Squats, deadlift, Romanian deadlift, kettlebell swing, lunges, rows, presses, side plank, crunch and hanging knee raise were set next to stills from the Marine Corps films. That finds a wrong shape, not a few degrees.

Walking and running follow measured joint angles (`src/atlas/gait.json`). Running also follows the measured rise and fall of the hips of ten runners (Hamner and Delp 2013, in AddBiomechanics). The knee stays within 10° of the laboratory curve walking and 12° running at every moment, the ankle within 10° and 16°; the largest gaps are around push-off.
