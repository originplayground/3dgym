<h1 align="center">GYM3D Movement Atlas</h1>

<p align="center"><img src="docs/images/atlas.jpg" width="100%" alt="The movement atlas with an athlete mid-exercise, the exercise list on the left and the measured form on the right"></p>

<p align="center">Lifelike athletes show each exercise in 3D, posed to published technique standards. Every claim links to its source.</p>

<p align="center"><a href="#what-it-covers">What it covers</a>&nbsp;· <a href="#every-exercise">Every exercise</a>&nbsp;· <a href="#run-it">Run it</a>&nbsp;· <a href="#how-accuracy-is-checked">How accuracy is checked</a>&nbsp;· <a href="#limits">Limits</a>&nbsp;· <a href="#the-equipment-catalogue">Equipment catalogue</a></p>

GYM3D is a website for looking up how an exercise is done, seeing it from any side, and reading why. It is made mainly for trainers and clinicians who explain movement to people, and also for content creators and app designers who need a correct picture of it.

It has three parts:

- **The atlas.** Two athletes, Kai and Nova, perform every exercise on real-size equipment. Change the load, grip, stance or depth and the body is solved again.
- **The studio.** Shape your own athlete (build, face, hair, clothes, shoes, background), pick any exercise from the atlas, and film it.
- **The coach.** Ask a question and get an answer from checked sources only, or build a training week that adapts to health conditions.

It is an education tool. It does not diagnose, treat or clear anyone to exercise, and no clinician has reviewed it.

## What it covers

<!-- made:numbers -->
| What | How many |
|---|---|
| Exercises | **278**, 47 of them stretches |
| Sections | 23 |
| Cited claims | **803**, from 433 sources |
| Technique lines measured on the athlete | 322 |
| Health conditions the coach adapts to | 28 |
| Training goals for the week builder | 13 |
| Ready-made builds, faces, outfits | 17, 7, 20 |
| Hairstyles | 14 for Kai, 14 for Nova |
| Tops, bottoms, kinds of footwear | 15, 15, 9 |
| Studio backgrounds | 18 |
| Pieces of gym equipment | 66 |
<!-- /made -->

These numbers are counted from the code by `npm run readme`, and `npm run check:readme` fails when they are out of date.

| In the atlas | What you see |
|---|---|
| **Form** | Load, thumb position, sliders for grip, stance or depth, live joint angles, and what was measured on the athlete against the cited standard |
| **Progressions** | Easier and harder versions of the same exercise, each with its level, why it stands there and when to move up. The list shows the level next to the name, such as 3/5 |
| **Why** | The muscles at work, step-by-step technique, and the evidence behind it |
| **Close-up** | Hand and wrist exercises open near the working hand, so finger and thumb positions are easy to see |
| **Coach** | Questions and answers, conditions to watch for, a week builder |
| **Muscles / Stretch button** | Two views: **on the skin**, or **whole body** with the skin taken away. Working muscles go from deep red through orange to yellow as they work harder, with a bar for each. In a stretch, the muscle being lengthened lights ice blue |
| **Feet** | Which part of the sole touches the ground and when, barefoot, in a shoe or in a see-through shoe |

## Every exercise

Some exercises appear in more than one section.

<details>
<summary><b>Show the full list by section</b></summary>

<!-- made:exercises -->
| Section | Count | Exercises |
|---|---|---|
| **Bodyweight** | 62 | Bodyweight squat, Squat with toe raise, Wall press-up, Push-up from the knees, Prone row, Abdominal crunch, Side plank from the knees, Side plank with hip raise, Side plank with leg lift, Plank from the knees, Plank with forward tap, Plank with alternating leg lift, High plank with shoulder taps, Reverse lunge, Side lunge, Single-leg squat to box, Crossover lunge, Step-up, Sit to stand, Wall sit, Heel raise, Single-leg stance, Push-up, Close-grip push-up, Feet-elevated push-up, Bench dip, Parallel-bar dip, Pull-up, Chin-up, Inverted row, Inverted row, knees bent, Hanging leg raise, Incline push-up, hands raised, Pike push-up, Single-leg calf raise, Bent-knee hip extension on all fours, Curl-up, Reverse crunch, High plank, Plank with arm and leg lift, Forearm plank, Side plank, Copenhagen side plank, Mountain climber, Bicycle crunch, Bird dog, Bird dog, arm only, Bird dog, leg only, Bird dog, drawing squares, Dead bug, Dead bug, arms only, Dead bug, one leg at a time, Superman, Superman, arms only, Glute bridge, Marching bridge, Single-leg bridge, Nordic hamstring curl, Side-lying clam, Reverse clam, Clam, top leg level, Clam, hip straight |
| **Functional** | 25 | Overhead squat, Kettlebell swing, Goblet squat, Front squat, Trap-bar deadlift, Rear-foot-elevated split squat, Split squat, Single-leg deadlift, Step-up, Farmer’s hold and march, Suitcase hold and march, Forward lunge, Barbell reverse lunge, Crossover lunge, Dumbbell lateral squat, Thruster, Dumbbell Romanian deadlift, Renegade row, Half-kneeling landmine press, One-arm kettlebell press, One-arm dumbbell row, Standing one-arm cable row, Cable chop, Pallof press, Sit to stand |
| **Stretching** | 47 | Lying hamstring stretch, Seated hamstring stretch, Seated straddle stretch, Seated straddle side bend, Seated butterfly stretch, Standing hamstring stretch, Single-leg seated hamstring stretch, Standing forward bend, Side-lunge groin stretch, Standing outer-hip stretch, Standing quad stretch, Side-lying quad stretch, Half-kneeling hip-flexor stretch, Figure-four glute stretch, Seated twist glute stretch, Pigeon stretch, Lying crossover stretch, Knee to chest, Double knee to chest, Standing calf stretch, Bent-knee calf stretch, Towel calf stretch, Step calf stretch, Doorway chest stretch, Hands-behind-back chest stretch, Upper-back reach, Overhead triceps stretch, Seated biceps stretch, Kneeling lat stretch, Table lat stretch, Cross-body shoulder stretch, Sleeper stretch, Wrist flexor stretch, Wrist extensor stretch, Side neck stretch, Levator scapulae stretch, Neck turn, Standing side bend, Seated trunk rotation, Open book, Thread the needle, Cat-cow, Kneeling rock-back, Prone press-up, Upward-facing dog, Knee rolls, Downward-facing dog |
| **Mobility** | 9 | Cat-cow, Open book, Knee rolls, Kneeling rock-back, Prone press-up, Upward-facing dog, Downward-facing dog, Forearm wall slide, Ankle pump |
| **Plyometrics** | 17 | Two-leg hops, Quarter-turn jump, Countermovement jump, Tuck jump, Star jump, Split squat jump, Box jump, Broad jump, Side-to-side jump, Lateral hurdle hops, Lateral bound, Single-leg hop in place, Single-leg box jump-off, Depth jump, Plyometric push-up, Medicine-ball chest pass, Medicine-ball slam |
| **Speed & agility** | 11 | High knees, Butt kicks, Lateral shuffle, Side slide with arm swing, Lateral skip, Carioca, Crossover, Half-squat laterals, Side straddle hop, Lateral bound, Quarter-turn jump |
| **Power** | 7 | Countermovement jump, Box jump, Lateral bound, Medicine-ball slam, Push press, Dumbbell hang power clean, Two-leg hops |
| **Balance** | 5 | Heel-to-toe stand, Toe raise, Standing side leg raise, Standing leg curl, Single-leg reach |
| **Mind-body** | 13 | Pilates hundred, Pilates one-leg stretch, Downward-facing dog, Warrior II, Tree pose, Chair pose, Warrior I, Crescent lunge, Warrior III, Triangle pose, Boat pose, Pilates back support, Pilates kneeling side kick |
| **Squat** | 4 | Goblet squat, Bodyweight squat, Split squat, Overhead squat |
| **Hinge** | 6 | Deadlift, Sumo deadlift, Romanian deadlift, Barbell hip thrust, Barbell good morning, Dumbbell Romanian deadlift |
| **Legs** | 14 | Back squat, Leg extension, Seated leg curl, Lying leg curl, 45° leg press, Hack squat, Pendulum squat, Hip abduction machine, Hip adduction machine, Seated calf raise, Cable glute kickback, Single-leg press, Barbell reverse lunge, Dumbbell lateral squat |
| **Push** | 11 | Overhead press, Dumbbell shoulder press, Bench press, Incline dumbbell press, Dumbbell fly, Push-up, Machine chest press, Machine incline press, Iso-lateral shoulder press, Standing cable fly, Dumbbell bench press |
| **Pull** | 13 | Lat pulldown, Bent-over row, One-arm dumbbell row, Pull-up, Chest-supported machine row, High row, Lever pulldown, Standing one-arm cable row, Incline reverse fly, Cable face pull, Dumbbell pullover, Seated cable row, Straight-arm pulldown |
| **Shoulders** | 7 | Shoulder press, Lateral raise, Dumbbell shrug, Dumbbell front raise, Cable lateral raise, Upright row, Bent-arm lateral raise |
| **Arms** | 13 | Dumbbell curl, Barbell curl, Lying triceps extension, Machine biceps curl, Machine triceps extension, Cable triceps pushdown, Hammer curl, Close-grip bench press, Triceps kickback, Overhead cable triceps extension, Reverse curl, Incline dumbbell curl, Concentration curl |
| **Core** | 25 | Forearm plank, Side plank, Bird dog, Dead bug, Machine crunch, Pallof press, Hanging leg raise, Copenhagen side plank, Curl-up, Reverse crunch, Russian twist, Abdominal crunch, Side plank from the knees, Plank with arm and leg lift, Plank from the knees, Plank with forward tap, Plank with alternating leg lift, High plank with shoulder taps, Bird dog, arm only, Bird dog, leg only, Bird dog, drawing squares, Side plank with hip raise, Side plank with leg lift, Dead bug, arms only, Dead bug, one leg at a time |
| **Shoulder rehab** | 13 | Lying shoulder-blade punch, Prone arm raise, Cable external rotation at 90°, Pendulum swing, Cross-body shoulder stretch, Sleeper stretch, Forearm wall slide, Bent-over trapezius raise, Slow wrist lowering, Scaption, thumbs up, Side-lying external rotation, Cable external rotation, Cable internal rotation |
| **Wrist, hand & elbow rehab** | 14 | Tendon glide: hook and fist, Tendon glide: tabletop, Finger spread, Thumb to each fingertip, Median nerve glide, Ball squeeze, Finger stretch with a band, Wrist handshake, Forearm turn, Wrist extension, palm down, Wrist flexion, palm up, Slow wrist lowering, Wrist flexor stretch, Wrist extensor stretch |
| **Back & neck rehab** | 13 | Chin tuck, Neck turn, Pelvic tilt, Knee rolls, Bird dog, Bird dog, arm only, Bird dog, leg only, Bird dog, drawing squares, Dead bug, arms only, Dead bug, one leg at a time, Knee to chest, Prone press-up, Prone hip extension |
| **Hip & knee rehab** | 21 | Seated hip march, Reverse clam, Clam, top leg level, Clam, hip straight, Side-step with a band, Quad set, heel on a towel, Short-arc knee extension, Heel slide, Seated knee extension, Straight-leg raise, Standing quad stretch, Lateral step-down, Step-up, Sit to stand, Prone hip extension, Side-lying hip adduction, Side-lying hip abduction, Side-lying clam, Standing hip extension, Glute bridge, Marching bridge |
| **Ankle rehab** | 8 | Ankle pump, Towel calf stretch, Standing calf stretch, Bent-knee calf stretch, Heel raise, Heel drop off a step, Toe raise, Single-leg stance |
| **Cardio** | 5 | Treadmill walk, Treadmill run, Air bike, Rowing machine, Stair climber |
<!-- /made -->

</details>

## Run it

You need Node 20.19 or newer.

```bash
npm ci
npm run dev
```

| Page | What it is |
|---|---|
| `/app.html` | The atlas, with the coach and the studio inside |
| `/studio.html` | The studio on its own |
| `/humans.html` | An earlier showcase of the two athletes on the shoulder press |
| `/` | The equipment viewer |

**Host it.** The repository is ready for Vercel: import it, choose the branch, deploy. No settings, keys or server are needed. `npm run build:app` writes the same site to `dist-app/`. [More on hosting](docs/ATLAS.md#host-it-on-vercel).

## How accuracy is checked

| Check | What fails it |
|---|---|
| `npm run check:evidence` | A quote that is not in its source word for word, a retracted paper, or an exercise with fewer than two cited claims |
| `npm run check:moves` | On either athlete: a joint past its limit, skin through equipment or floor, a hand off the bar, a grip that does not match the bar's real thickness, a finger over the end of its sleeve, fingers closed on air, a raised or bent-back thumb, a finger off the surface the hand lies on, a hand, bar or weight sunk into the athlete's own body, a back that leaves its pad at the shoulder blades, a bent arm where the source says straight, a set that freezes at the top, a jump between frames, a joint moving faster than a person's can, skin out of place in a fast movement, or a missed technique standard. Tested at both ends of every slider and load |
| `npm run check:hands` | On either athlete, in every exercise: skin of a hand left inside a bar, floor or bench, skin torn or bulging where it is pressed, or fingers that jump while they tighten or settle |
| `npm run check:alive` | Arms that do not swing with the lunge or the run, a curl that swings the weight, a grin instead of a small smile, skin or its detail showing through the clothes, or a muscle the whole-body view cannot show |
| `npm run check:lab` | An angle that no recorded person showed, in 10 exercises and in walking and running, compared with open motion-capture recordings |
| `npm run check:coach` | An answer without a source, a claim whose source the site has no record of, an emergency sign that is not answered first, or a progression level with no claim behind it |
| `npm run check:fits` | A stored body position that differs from a fresh measurement |
| `npm run check:app`, `check:studio` | A broken control in a real browser, at desktop and phone sizes; in the studio, any exercise whose hands lack the atlas's soft skin, contact shadow or movement |
| `npm run check:readme` | A number on this page that no longer matches the project |

Sources include clinical guidelines and systematic reviews, studies on PubMed, the American Academy of Orthopaedic Surgeons, the NHS, the US Army training manual, US Marine Corps demonstration films, the American Council on Exercise, the National Academy of Sports Medicine, the International Sports Sciences Association, FIFA's 11+ warm-up manual and open excerpts from Human Kinetics books. [How a movement is held to its standard](docs/ATLAS.md#how-a-movement-is-held-to-its-standard).

## How it stays quick

- The athlete arrives in pieces: a first picture needs the body and part of the hair, and the rest follows while you look.
- Body shaping data (1.4 MB) arrives beside the athlete, because the training kit is cut to the body in the browser. The maps of the whole-body muscle view (1.9 MB) load only when that view is opened.
- Each exercise carries stored contact readings, so it opens without measuring the body again.
- On a slow graphics chip the picture steps down in resolution until the movement is smooth, and remembers that for the next visit.

## Limits

- No clinician has reviewed the content.
- Ten exercises, walking and running are measured against [open motion-capture recordings](docs/ATLAS.md#real-people-to-compare-with) of 6 to 42 people. Those people are volunteers, not models of perfect form. The jumps, the medicine-ball slam, the footwork drills, the main lifts, the barbell and crossover lunges and the lateral squat were compared with demonstration films by eye. The other exercises rest on their cited text.
- The speed and agility drills are shown over a few steps each way. The US Army runs its drills over about 25 metres. Sprinting, cutting and braking are left out because they need running room.
- The hand rehab, yoga and Pilates sources name each position. Most of the exact joint angles chosen for it are working values.
- Hands flatten and bulge where they press on something, and grip a little tighter with effort. How far the skin gives is a working value chosen by eye, not a pressure reading.
- Muscle colours show timing and relative emphasis. They are not measurements of a person.
- Foot contact shows where the sole touches, not how hard it presses.
- Only open pages, abstracts and free full texts were read, not whole books.
- Technique tolerances, such as how many degrees still count as level, are working values.
- Speed has been measured on a software renderer, not on a range of phones and graphics cards.

## Where things are

```
app.html, src/atlas/       the atlas: exercises, movement solver, joint limits, standards, muscles, feet
src/coach/                 claims, sources and the coach
studio.html, src/studio/   the athlete studio
src/humans/                the athletes: bodies, hair, clothes, shoes, skin
src/assets/                the equipment, one folder per piece
tools/                     the checks, and the scripts that build the athletes
docs/                      longer notes: ATLAS.md, STUDIO.md, HUMANS.md
```

Read more: [the atlas](docs/ATLAS.md) · [the studio](docs/STUDIO.md) · [the athletes and the iOS wrapper](docs/HUMANS.md) · [equipment list](EQUIPMENT.md)

## The equipment catalogue

<p align="center"><img src="docs/images/banner.jpg" width="100%" alt="Racks, benches, machines and plates from the catalogue, loaded and ready to use"></p>

<p align="center">A growing catalogue of gym machines, racks, bars and weights, modelled in code with <a href="https://threejs.org">three.js</a> and GLSL.</p>

<p align="center"><b>66 pieces so far</b>&nbsp;· real-world sizes in metres&nbsp;· moving parts&nbsp;· recolour live&nbsp;· no model files to download&nbsp;· <a href="LICENSE">MIT licence</a></p>

<p align="center"><a href="#in-motion">In motion</a>&nbsp;· <a href="#colour-presets">Colour presets</a>&nbsp;· <a href="#gallery">All the pieces</a>&nbsp;· <a href="#equipment-viewer">Viewer</a>&nbsp;· <a href="#use-one-piece-in-your-own-threejs-scene">Use a piece in your scene</a></p>

Every piece is a function that returns a `THREE.Group`. Its geometry is generated when you call it, in metres with Y up, so it drops into your own three.js scene at the right size. A viewer, a stills renderer and check scripts are included.

### In motion

Lever arms swing, carriages slide and weight stacks follow their cables. You can set each movement from your own code, frame by frame, without rebuilding the model.

<table>
<tr>
<td align="center" width="50%"><img src="docs/motion/leg-press.webp" width="400" alt="The loaded sled of the leg press slides down its rails and back up"><br><sub><b>45 Degree Linear Leg Press</b></sub></td>
<td align="center" width="50%"><img src="docs/motion/lat-pulldown.webp" width="400" alt="The bar of the lat pulldown comes down while the weight stack rises"><br><sub><b>Lat Pulldown</b></sub></td>
</tr>
<tr>
<td align="center" width="50%"><img src="docs/motion/iso-bench-press.webp" width="400" alt="Both loaded arms of the bench press machine swing forward and back"><br><sub><b>Iso-Lateral Bench Press</b></sub></td>
<td align="center" width="50%"><img src="docs/motion/functional-trainer.webp" width="400" alt="Both cable handles of the functional trainer are pulled out and return"><br><sub><b>Functional Trainer</b></sub></td>
</tr>
<tr>
<td align="center" width="50%"><img src="docs/motion/pendulum-squat.webp" width="400" alt="The loaded arm of the pendulum squat rises and comes back down"><br><sub><b>Pendulum Squat</b></sub></td>
<td align="center" width="50%"><img src="docs/motion/seated-leg-curl.webp" width="400" alt="The roller of the seated leg curl swings down while the weight stack rises"><br><sub><b>Seated Leg Curl</b></sub></td>
</tr>
<tr>
<td align="center" width="50%"><img src="docs/motion/rower.webp" width="400" alt="The seat and handle of the rower go through one full stroke"><br><sub><b>Air Rower</b></sub></td>
<td align="center" width="50%"><img src="docs/motion/stair-climber.webp" width="400" alt="The steps of the stair climber travel down without a break"><br><sub><b>Stair Climber</b></sub></td>
</tr>
</table>

### Colour presets

Seven presets come with the catalogue. You can also set the material type and colour of the frame, pads, metal and other parts one by one. The change shows at once, with no rebuild. See [Finishes](#finishes).

<p align="center"><img src="docs/motion/finishes.webp" width="100%" alt="The same hack squat in seven colour presets, one after the other"></p>

### Gallery

66 pieces so far, with more on the way. Click a picture for the full-size still. All stills are rendered with the code in this repository, in a mix of the colour presets above; any piece can wear any of them. [EQUIPMENT.md](EQUIPMENT.md) lists every piece with its size and what moves.

**Jump to:** [Chest](#chest) · [Back](#back) · [Legs](#legs) · [Shoulders](#shoulders) · [Arms](#arms) · [Core](#core) · [Racks and cables](#racks-and-cables) · [Benches](#benches) · [Bars](#bars) · [Weights and storage](#weights-and-storage) · [Cardio](#cardio) · [Gym fit-out](#gym-fit-out)

#### Chest

Plate-loaded chest presses.

<table>
<tr>
<td align="center" valign="top" width="33%"><a href="docs/images/iso-bench-press.jpg"><img src="docs/thumbs/iso-bench-press.jpg" width="250" alt="Iso-Lateral Bench Press"></a><br><sub><b>Iso-Lateral Bench Press</b></sub></td>
<td align="center" valign="top" width="33%"><a href="docs/images/iso-incline-press.jpg"><img src="docs/thumbs/iso-incline-press.jpg" width="250" alt="Iso-Lateral Incline Press"></a><br><sub><b>Iso-Lateral Incline Press</b></sub></td>
<td align="center" valign="top" width="33%"><a href="docs/images/iso-decline-press.jpg"><img src="docs/thumbs/iso-decline-press.jpg" width="250" alt="Iso-Lateral Decline Press"></a><br><sub><b>Iso-Lateral Decline Press</b></sub></td>
</tr>
</table>

#### Back

Pulldowns and rows.

<table>
<tr>
<td align="center" valign="top" width="33%"><a href="docs/images/lat-pulldown.jpg"><img src="docs/thumbs/lat-pulldown.jpg" width="250" alt="Selectorized Lat Pulldown"></a><br><sub><b>Selectorized Lat Pulldown</b></sub></td>
<td align="center" valign="top" width="33%"><a href="docs/images/iso-front-pulldown.jpg"><img src="docs/thumbs/iso-front-pulldown.jpg" width="250" alt="Iso-Lateral Front Pulldown"></a><br><sub><b>Iso-Lateral Front Pulldown</b></sub></td>
<td align="center" valign="top" width="33%"><a href="docs/images/iso-row.jpg"><img src="docs/thumbs/iso-row.jpg" width="250" alt="Iso-Lateral Row"></a><br><sub><b>Iso-Lateral Row</b></sub></td>
</tr>
<tr>
<td align="center" valign="top" width="33%"><a href="docs/images/iso-high-row.jpg"><img src="docs/thumbs/iso-high-row.jpg" width="250" alt="Iso-Lateral High Row"></a><br><sub><b>Iso-Lateral High Row</b></sub></td>
</tr>
</table>

#### Legs

Presses, squats and leg isolation machines.

<table>
<tr>
<td align="center" valign="top" width="33%"><a href="docs/images/leg-press-45.jpg"><img src="docs/thumbs/leg-press-45.jpg" width="250" alt="45 Degree Linear Leg Press"></a><br><sub><b>45 Degree Linear Leg Press</b></sub></td>
<td align="center" valign="top" width="33%"><a href="docs/images/hack-squat.jpg"><img src="docs/thumbs/hack-squat.jpg" width="250" alt="Plate-Loaded Hack Squat"></a><br><sub><b>Plate-Loaded Hack Squat</b></sub></td>
<td align="center" valign="top" width="33%"><a href="docs/images/pendulum-squat.jpg"><img src="docs/thumbs/pendulum-squat.jpg" width="250" alt="Pendulum Squat"></a><br><sub><b>Pendulum Squat</b></sub></td>
</tr>
<tr>
<td align="center" valign="top" width="33%"><a href="docs/images/leg-extension.jpg"><img src="docs/thumbs/leg-extension.jpg" width="250" alt="Leg Extension"></a><br><sub><b>Leg Extension</b></sub></td>
<td align="center" valign="top" width="33%"><a href="docs/images/seated-leg-curl.jpg"><img src="docs/thumbs/seated-leg-curl.jpg" width="250" alt="Seated Leg Curl"></a><br><sub><b>Seated Leg Curl</b></sub></td>
<td align="center" valign="top" width="33%"><a href="docs/images/lying-leg-curl.jpg"><img src="docs/thumbs/lying-leg-curl.jpg" width="250" alt="Lying Leg Curl"></a><br><sub><b>Lying Leg Curl</b></sub></td>
</tr>
</table>

#### Shoulders

Overhead and standing presses.

<table>
<tr>
<td align="center" valign="top" width="33%"><a href="docs/images/shoulder-press.jpg"><img src="docs/thumbs/shoulder-press.jpg" width="250" alt="Shoulder Press"></a><br><sub><b>Shoulder Press</b></sub></td>
<td align="center" valign="top" width="33%"><a href="docs/images/iso-shoulder-press.jpg"><img src="docs/thumbs/iso-shoulder-press.jpg" width="250" alt="Iso-Lateral Shoulder Press"></a><br><sub><b>Iso-Lateral Shoulder Press</b></sub></td>
<td align="center" valign="top" width="33%"><a href="docs/images/ground-base-jammer.jpg"><img src="docs/thumbs/ground-base-jammer.jpg" width="250" alt="Ground Base Jammer"></a><br><sub><b>Ground Base Jammer</b></sub></td>
</tr>
</table>

#### Arms

Curl and extension stations.

<table>
<tr>
<td align="center" valign="top" width="33%"><a href="docs/images/biceps-curl.jpg"><img src="docs/thumbs/biceps-curl.jpg" width="250" alt="Biceps Curl"></a><br><sub><b>Biceps Curl</b></sub></td>
<td align="center" valign="top" width="33%"><a href="docs/images/triceps-extension.jpg"><img src="docs/thumbs/triceps-extension.jpg" width="250" alt="Triceps Extension"></a><br><sub><b>Triceps Extension</b></sub></td>
<td align="center" valign="top" width="33%"><a href="docs/images/preacher-curl-bench.jpg"><img src="docs/thumbs/preacher-curl-bench.jpg" width="250" alt="Preacher Curl Bench"></a><br><sub><b>Preacher Curl Bench</b></sub></td>
</tr>
</table>

#### Core

Abdominal stations.

<table>
<tr>
<td align="center" valign="top" width="33%"><a href="docs/images/ab-crunch.jpg"><img src="docs/thumbs/ab-crunch.jpg" width="250" alt="Abdominal Crunch"></a><br><sub><b>Abdominal Crunch</b></sub></td>
<td align="center" valign="top" width="33%"><a href="docs/images/ab-bench.jpg"><img src="docs/thumbs/ab-bench.jpg" width="250" alt="Adjustable Ab / Decline Bench"></a><br><sub><b>Adjustable Ab / Decline Bench</b></sub></td>
</tr>
</table>

#### Racks and cables

Racks, the Smith machine, platform and cable stations.

<table>
<tr>
<td align="center" valign="top" width="33%"><a href="docs/images/power-rack.jpg"><img src="docs/thumbs/power-rack.jpg" width="250" alt="Commercial Power Rack"></a><br><sub><b>Commercial Power Rack</b></sub></td>
<td align="center" valign="top" width="33%"><a href="docs/images/smith-machine.jpg"><img src="docs/thumbs/smith-machine.jpg" width="250" alt="Smith Machine"></a><br><sub><b>Smith Machine</b></sub></td>
<td align="center" valign="top" width="33%"><a href="docs/images/lifting-platform.jpg"><img src="docs/thumbs/lifting-platform.jpg" width="250" alt="Deadlift / Lifting Platform"></a><br><sub><b>Deadlift / Lifting Platform</b></sub></td>
</tr>
<tr>
<td align="center" valign="top" width="33%"><a href="docs/images/cable-crossover.jpg"><img src="docs/thumbs/cable-crossover.jpg" width="250" alt="Adjustable Cable Crossover"></a><br><sub><b>Adjustable Cable Crossover</b></sub></td>
<td align="center" valign="top" width="33%"><a href="docs/images/functional-trainer.jpg"><img src="docs/thumbs/functional-trainer.jpg" width="250" alt="Functional Trainer"></a><br><sub><b>Functional Trainer</b></sub></td>
<td align="center" valign="top" width="33%"><a href="docs/images/cable-column.jpg"><img src="docs/thumbs/cable-column.jpg" width="250" alt="Cable Column"></a><br><sub><b>Cable Column</b></sub></td>
</tr>
</table>

#### Benches

Flat, incline, decline, adjustable and military benches.

<table>
<tr>
<td align="center" valign="top" width="33%"><a href="docs/images/olympic-flat-bench.jpg"><img src="docs/thumbs/olympic-flat-bench.jpg" width="250" alt="Olympic Flat Bench"></a><br><sub><b>Olympic Flat Bench</b></sub></td>
<td align="center" valign="top" width="33%"><a href="docs/images/olympic-incline-bench.jpg"><img src="docs/thumbs/olympic-incline-bench.jpg" width="250" alt="Olympic Incline Bench"></a><br><sub><b>Olympic Incline Bench</b></sub></td>
<td align="center" valign="top" width="33%"><a href="docs/images/olympic-decline-bench.jpg"><img src="docs/thumbs/olympic-decline-bench.jpg" width="250" alt="Olympic Decline Bench"></a><br><sub><b>Olympic Decline Bench</b></sub></td>
</tr>
<tr>
<td align="center" valign="top" width="33%"><a href="docs/images/adjustable-bench.jpg"><img src="docs/thumbs/adjustable-bench.jpg" width="250" alt="Multi-Adjustable Bench"></a><br><sub><b>Multi-Adjustable Bench</b></sub></td>
<td align="center" valign="top" width="33%"><a href="docs/images/military-bench.jpg"><img src="docs/thumbs/military-bench.jpg" width="250" alt="Olympic Military Bench"></a><br><sub><b>Olympic Military Bench</b></sub></td>
</tr>
</table>

#### Bars

Barbells, specialty bars and the landmine.

<table>
<tr>
<td align="center" valign="top" width="33%"><a href="docs/images/olympic-barbell.jpg"><img src="docs/thumbs/olympic-barbell.jpg" width="250" alt="Olympic Barbell"></a><br><sub><b>Olympic Barbell</b></sub></td>
<td align="center" valign="top" width="33%"><a href="docs/images/ez-curl-bar.jpg"><img src="docs/thumbs/ez-curl-bar.jpg" width="250" alt="EZ Curl Bar"></a><br><sub><b>EZ Curl Bar</b></sub></td>
<td align="center" valign="top" width="33%"><a href="docs/images/trap-bar.jpg"><img src="docs/thumbs/trap-bar.jpg" width="250" alt="Trap / Hex Bar"></a><br><sub><b>Trap / Hex Bar</b></sub></td>
</tr>
<tr>
<td align="center" valign="top" width="33%"><a href="docs/images/safety-squat-bar.jpg"><img src="docs/thumbs/safety-squat-bar.jpg" width="250" alt="Safety Squat Bar"></a><br><sub><b>Safety Squat Bar</b></sub></td>
<td align="center" valign="top" width="33%"><a href="docs/images/multi-grip-bar.jpg"><img src="docs/thumbs/multi-grip-bar.jpg" width="250" alt="Multi-grip bar"></a><br><sub><b>Multi-grip bar</b></sub></td>
<td align="center" valign="top" width="33%"><a href="docs/images/technique-bar.jpg"><img src="docs/thumbs/technique-bar.jpg" width="250" alt="Technique bar"></a><br><sub><b>Technique bar</b></sub></td>
</tr>
<tr>
<td align="center" valign="top" width="33%"><a href="docs/images/fixed-barbells.jpg"><img src="docs/thumbs/fixed-barbells.jpg" width="250" alt="Fixed Rubber Barbells"></a><br><sub><b>Fixed Rubber Barbells</b></sub></td>
<td align="center" valign="top" width="33%"><a href="docs/images/landmine.jpg"><img src="docs/thumbs/landmine.jpg" width="250" alt="Post Landmine"></a><br><sub><b>Post Landmine</b></sub></td>
</tr>
</table>

#### Weights and storage

Dumbbells, kettlebells, plates, collars and the racks that hold them.

<table>
<tr>
<td align="center" valign="top" width="33%"><a href="docs/images/dumbbells.jpg"><img src="docs/thumbs/dumbbells.jpg" width="250" alt="Round Urethane Dumbbells"></a><br><sub><b>Round Urethane Dumbbells</b></sub></td>
<td align="center" valign="top" width="33%"><a href="docs/images/dumbbell-rack.jpg"><img src="docs/thumbs/dumbbell-rack.jpg" width="250" alt="Two-Tier Saddle Dumbbell Rack"></a><br><sub><b>Two-Tier Saddle Dumbbell Rack</b></sub></td>
<td align="center" valign="top" width="33%"><a href="docs/images/kettlebells.jpg"><img src="docs/thumbs/kettlebells.jpg" width="250" alt="Competition Kettlebells"></a><br><sub><b>Competition Kettlebells</b></sub></td>
</tr>
<tr>
<td align="center" valign="top" width="33%"><a href="docs/images/kettlebell-rack.jpg"><img src="docs/thumbs/kettlebell-rack.jpg" width="250" alt="Kettlebell Rack"></a><br><sub><b>Kettlebell Rack</b></sub></td>
<td align="center" valign="top" width="33%"><a href="docs/images/iron-plates.jpg"><img src="docs/thumbs/iron-plates.jpg" width="250" alt="Olympic Grip Plates"></a><br><sub><b>Olympic Grip Plates</b></sub></td>
<td align="center" valign="top" width="33%"><a href="docs/images/bumper-plates.jpg"><img src="docs/thumbs/bumper-plates.jpg" width="250" alt="Bumper Plates"></a><br><sub><b>Bumper Plates</b></sub></td>
</tr>
<tr>
<td align="center" valign="top" width="33%"><a href="docs/images/change-plates.jpg"><img src="docs/thumbs/change-plates.jpg" width="250" alt="Change Plates"></a><br><sub><b>Change Plates</b></sub></td>
<td align="center" valign="top" width="33%"><a href="docs/images/collars.jpg"><img src="docs/thumbs/collars.jpg" width="250" alt="Barbell Collars"></a><br><sub><b>Barbell Collars</b></sub></td>
<td align="center" valign="top" width="33%"><a href="docs/images/plate-tree.jpg"><img src="docs/thumbs/plate-tree.jpg" width="250" alt="Plate Tree"></a><br><sub><b>Plate Tree</b></sub></td>
</tr>
<tr>
<td align="center" valign="top" width="33%"><a href="docs/images/bumper-rack.jpg"><img src="docs/thumbs/bumper-rack.jpg" width="250" alt="Bumper Plate Rack"></a><br><sub><b>Bumper Plate Rack</b></sub></td>
<td align="center" valign="top" width="33%"><a href="docs/images/fixed-barbell-rack.jpg"><img src="docs/thumbs/fixed-barbell-rack.jpg" width="250" alt="Fixed Barbell Rack"></a><br><sub><b>Fixed Barbell Rack</b></sub></td>
<td align="center" valign="top" width="33%"><a href="docs/images/barbell-storage.jpg"><img src="docs/thumbs/barbell-storage.jpg" width="250" alt="Barbell Storage"></a><br><sub><b>Barbell Storage</b></sub></td>
</tr>
</table>

#### Cardio

Treadmill, rower, air bike and stair climber.

<table>
<tr>
<td align="center" valign="top" width="33%"><a href="docs/images/treadmill.jpg"><img src="docs/thumbs/treadmill.jpg" width="250" alt="Commercial Treadmill"></a><br><sub><b>Commercial Treadmill</b></sub></td>
<td align="center" valign="top" width="33%"><a href="docs/images/rower.jpg"><img src="docs/thumbs/rower.jpg" width="250" alt="Air Rower"></a><br><sub><b>Air Rower</b></sub></td>
<td align="center" valign="top" width="33%"><a href="docs/images/air-bike.jpg"><img src="docs/thumbs/air-bike.jpg" width="250" alt="Fan Air Bike"></a><br><sub><b>Fan Air Bike</b></sub></td>
</tr>
<tr>
<td align="center" valign="top" width="33%"><a href="docs/images/stair-climber.jpg"><img src="docs/thumbs/stair-climber.jpg" width="250" alt="Stair Climber"></a><br><sub><b>Stair Climber</b></sub></td>
</tr>
</table>

#### Gym fit-out

Lockers, reception, water, cleaning, air and sound, and the racks for small kit.

<table>
<tr>
<td align="center" valign="top" width="33%"><a href="docs/images/lockers.jpg"><img src="docs/thumbs/lockers.jpg" width="250" alt="Lockers"></a><br><sub><b>Lockers</b></sub></td>
<td align="center" valign="top" width="33%"><a href="docs/images/reception-desk.jpg"><img src="docs/thumbs/reception-desk.jpg" width="250" alt="Reception Desk"></a><br><sub><b>Reception Desk</b></sub></td>
<td align="center" valign="top" width="33%"><a href="docs/images/water-fountain.jpg"><img src="docs/thumbs/water-fountain.jpg" width="250" alt="Bottle-Filler Water Fountain"></a><br><sub><b>Bottle-Filler Water Fountain</b></sub></td>
</tr>
<tr>
<td align="center" valign="top" width="33%"><a href="docs/images/cleaning-station.jpg"><img src="docs/thumbs/cleaning-station.jpg" width="250" alt="Wipes and Spray Station"></a><br><sub><b>Wipes and Spray Station</b></sub></td>
<td align="center" valign="top" width="33%"><a href="docs/images/hvls-fan.jpg"><img src="docs/thumbs/hvls-fan.jpg" width="250" alt="Large Ceiling Fan"></a><br><sub><b>Large Ceiling Fan</b></sub></td>
<td align="center" valign="top" width="33%"><a href="docs/images/speakers.jpg"><img src="docs/thumbs/speakers.jpg" width="250" alt="Truss-Hung Speaker"></a><br><sub><b>Truss-Hung Speaker</b></sub></td>
</tr>
<tr>
<td align="center" valign="top" width="33%"><a href="docs/images/foam-rollers.jpg"><img src="docs/thumbs/foam-rollers.jpg" width="250" alt="Foam Rollers on a Wall Rack"></a><br><sub><b>Foam Rollers on a Wall Rack</b></sub></td>
<td align="center" valign="top" width="33%"><a href="docs/images/mats.jpg"><img src="docs/thumbs/mats.jpg" width="250" alt="Stretch Mats on a Rack"></a><br><sub><b>Stretch Mats on a Rack</b></sub></td>
<td align="center" valign="top" width="33%"><a href="docs/images/band-board.jpg"><img src="docs/thumbs/band-board.jpg" width="250" alt="Resistance Band Board"></a><br><sub><b>Resistance Band Board</b></sub></td>
</tr>
<tr>
<td align="center" valign="top" width="33%"><a href="docs/images/chalk-bowl.jpg"><img src="docs/thumbs/chalk-bowl.jpg" width="250" alt="Chalk Bowl on a Stand"></a><br><sub><b>Chalk Bowl on a Stand</b></sub></td>
</tr>
</table>

> This is an independent project. It is not affiliated with or endorsed by any equipment maker. No logos or brand names are used.

### Equipment viewer

You need Node 20.19 or newer (22.12+ also works).

```bash
npm ci
npm run dev        # live viewer at http://localhost:5173
```

Pick a piece from the menu. The viewer has Studio and Gym floor environments, named camera views, a turntable, a controls panel for every moving part and a Finish panel (presets, per-slot type and colour).

```bash
npm run build      # dist/index.html: one self-contained file that opens straight from disk
```

URL parameters: `?asset=<id>&env=studio|gym&view=front|side|three-quarter|top|closeup&turntable=0|1&ui=0&finish=<preset name>`, plus `&<control key>=<value>` for any control the piece declares, for example `?asset=lat-pulldown&pull=0.6&selectedPlate=12`.

### Use one piece in your own three.js scene

Save this as `my-scene.html` in the project root and open it through `npm run dev` (for example `http://localhost:5173/my-scene.html`):

```html
<!doctype html>
<html>
<body style="margin:0; background:#222">
<script type="module">
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createEnvironment } from './src/core/environment.js';
import { applyFinish } from './src/core/finish.js';
import { build } from './src/assets/olympic-incline-bench/index.js';

const renderer = new THREE.WebGLRenderer( { antialias: true } );
renderer.setSize( innerWidth, innerHeight );
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
document.body.append( renderer.domElement );

const scene = new THREE.Scene();
const env = createEnvironment( renderer, 'studio' );      // 'studio' or 'gym'
env.apply( scene, renderer );
scene.add( env.stage );

const piece = build( { finish: 'Platinum / Navy' } );     // metres, Y up, origin on the floor
scene.add( piece );
applyFinish( piece, { frame: '#c4471c' } );               // recolour live
piece.userData.setSeatPosition( 1 );                      // move a part, no rebuild
env.fit( new THREE.Box3().setFromObject( piece ).getBoundingSphere( new THREE.Sphere() ) );

const camera = new THREE.PerspectiveCamera( 35, innerWidth / innerHeight, 0.05, 100 );
camera.position.set( 2.6, 1.6, 3.2 );
const controls = new OrbitControls( camera, renderer.domElement );
controls.target.set( 0, 0.6, 0 );
renderer.setAnimationLoop( () => { controls.update(); renderer.render( scene, camera ); } );
</script>
</body>
</html>
```

`build( options )` takes the piece's options (see its `meta.json`) and returns the group. `createEnvironment` builds the studio (or gym) lighting and the reflection environment the metals need. Drop it if you light the scene yourself, but chrome and powder coat look flat without an environment map.

### Finishes

Every piece is tagged by slot (`frame`, `upholstery`, `metal`, `hardware`, `rubber`, `plastic`, `grip`, `accent`, plus extras such as the barbell's `shaft`). A slot is `{ type, color }`, with the general types `powderCoat paint ceramicCoat chrome zinc blackZinc bareSteel brass vinyl rubber uhmw gripTape` (a few pieces add their own, see [CONVENTIONS.md](CONVENTIONS.md)).

```js
import { build } from './src/assets/olympic-flat-bench/index.js';
import { applyFinish, getFinish } from './src/core/finish.js';

const bench = build( { finish: 'Stealth Black' } );               // preset at build time
applyFinish( bench, { frame: '#c4471c', metal: 'brass' } );       // live: colours change in place
applyFinish( bench, { preset: 'Platinum / Navy' } );              // or switch preset
getFinish( bench );                                                // { frame: { type, color }, ... }
```

Presets: Stealth Black, Platinum / Navy, Platinum / Black, Red / Black, White / Grey, Raw Steel, Competition (`src/core/finish-presets.js`).

### Moving parts

Moving parts are declared in each piece's `meta.json` under `controls`. A control marked `live` has a setter on `group.userData` that moves the part without rebuilding anything, so it is cheap enough to call every frame:

```js
const lat = build( {} );          // src/assets/lat-pulldown
lat.userData.setPull( 0.6 );      // 0 = at rest, 1 = full pull; the weight stack follows
```

Other controls are build options (units, detail level, style) and rebuild the piece. [CONVENTIONS.md](CONVENTIONS.md) documents controls, finishes, anchors for loading plates and the shared kits.

### Stills and motion

```bash
npx playwright install chromium     # once
npm run stills -- --asset power-rack --label demo
npm run stills -- --asset lat-pulldown --label pulled --opt pull=1 --views side
```

`tools/render-stills.mjs` starts its own Vite server, opens headless Chromium and writes `renders/<asset>/<label>/<env>-<view>.png`. It fails on a blank or black frame. `--opt key=value` sets build options and control values. `tools/render-motion.mjs` renders short clips of the moving parts and `tools/render-demo.mjs` renders the showreel frame by frame (both need `ffmpeg`). Their pages, `motion.html` and `demo.html`, and `scene.html` (a warehouse gym with the pieces placed in it) are development pages: open them through `npm run dev`, they are not part of the single-file build.

### Equipment checks

```bash
npm run check:geometry      # watertight, winding, volume of the geometry kit
npm run check:finish        # finish slots, types and live changes on every piece
npm run check:mechanisms    # every control of every moving machine moves the right parts; arms, stacks and cables sweep clear
npm run check:fit           # bars on rests, plates on sleeves, collars, racks
npm run check:studio -- http://localhost:5173/   # studio: edits, form, motion, the wizard (needs npm run dev)
npm run check:humans        # athletes: hands on the bar, feet still, no pops, over a set, a rest and the next set
```

The checks start their own server and headless Chromium where they need one.

### Equipment files

```
index.html, motion.html,
demo.html                  viewer, motion viewer, showreel page
src/main.js                viewer UI, URL parameters, scripting API (window.__gym)
src/core/                  viewer, environments, post chain, camera views, finish system, bar fitting
src/materials/             material factories: powder coat, paint, chrome, zinc, rubber, knurl, gym floor
src/shaders/               shader injection helpers and GLSL library
src/geometry/              tubes, plates, lathe parts, bolts, nuts, washers, weld beads
src/assets/                registry (index.js) + one folder per piece (index.js, meta.json)
src/assets/_shared/        kits shared by pieces: lever arms, weight stacks, cables, plate loading
src/motion/, src/demo/     motion rigs, showreel timeline
src/humans/, humans.html   the athletes (docs/HUMANS.md); tools/humans/ makes them, ios/ wraps them for SwiftUI
tools/                     stills, motion, demo and finish-matrix renderers, the check scripts
concepts/                  AI-generated look references (not pictures of real products), see concepts/README.md
docs/images/, docs/thumbs/   the gallery stills and their thumbnails
CONVENTIONS.md             units, axes, piece layout, controls, finishes
EQUIPMENT.md               every piece, its size and what moves
```

## Licence

[MIT](LICENSE). The code, the models, the AI-generated pictures in `concepts/` and the stills in `docs/` are all released under the same licence. Third-party parts: [THIRD-PARTY.md](THIRD-PARTY.md).
