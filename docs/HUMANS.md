# Athletes

Kai (male, 1.83 m) and Nova (female, 1.64 m), training on the catalogue's shoulder press. They run in real time in a browser and, through a web view, in an iOS app.

![Kai and Nova in Ultramarine](humans/both.jpg)

| Kai | Nova |
|---|---|
| ![Kai](humans/kai.jpg) | ![Nova](humans/nova.jpg) |

**Art direction: one colour per world.** Set, machine and clothes share a single colour, and skin is the only thing that does not. There are four worlds: Ultramarine, Chalk, Oxblood and Noir.

| Chalk | Oxblood | Noir |
|---|---|---|
| ![Chalk](humans/chalk.jpg) | ![Oxblood](humans/oxblood.jpg) | ![Noir](humans/noir.jpg) |

- **Kai wears** a heavyweight boxy tee, nylon court shorts over a compression layer, foam runners, a mirror shield and a curb chain.
- **Nova wears** a mock-neck rib top, parachute pants, foam runners and silver hoops.
- **Film** cuts between long-lens shots by itself. Touch the picture and the camera is yours.
- **Pause** and the frame develops into a photograph: soft shadows, depth of field and clean edges. The pictures on this page were made that way.

```bash
npm run dev              # then open http://localhost:5173/humans.html
npm run build:humans     # dist-humans/: host it, or put it in an iOS app
npm run check:humans     # 62 s of motion at 60 Hz, measured
```

## How this compares with GTA 6

It does not match GTA 6, and nothing that ships to a phone browser today will. Digital Foundry's reading of the trailers is strand hair, layered skin and visible sweat ([summary](https://gtaintel.com/news/gta-6-strand-hair-and-detail-tech), [hair and character detail](https://en.gamegpu.com/news/igry/grand-theft-auto-vi-udivila-realistichnoj-fizikoj-volos-i-detalizatsiej-personazhej)). Those are analysts' observations, not Rockstar's documentation. This project uses the same categories of technique at a phone's budget:

| | Here | Still missing |
|---|---|---|
| Skin | Photographic colour, curvature-based scattering, light through the ears, pores, flush, sweat that builds over the set | Scanned faces, wrinkle maps that follow expression |
| Hair | Real strands: 42,000 on Kai, 24,000 plus a simulated 9,000-strand ponytail on Nova | Strand shadows on the face, per-strand physics |
| Eyes | Fibre iris, pupil, limbal ring, separate wet cornea | True refraction, tear line |
| Clothing | Garments draped by a cloth solver over the pressing body, played back from six moments of the rep; jersey, ripstop, rib and foam, with stitching that stays sharp up close | Cloth simulated live, so it could react to anything unplanned |
| Motion | Solved onto the machine's real grips, with breath, effort, fatigue, gaze and blinks | Motion capture of a real lifter |
| Light | One large key and an overhead light, both shadowed, plus reflections of the coloured set. Paused frames average up to 96 exposures | Ray-traced global illumination while moving |

The largest remaining gains, in order: **scanned faces**, **captured motion**, then **better lighting**.

## Which human to build on

| Option | Quality | Web and iOS | Licence |
|---|---|---|---|
| **MakeHuman / MPFB** (used here) | Good, with custom shading | Yes, any engine | [Assets are CC0](https://static.makehumancommunity.org/assets/assetpacks.html): sell, change and ship freely |
| MetaHuman | Highest | Technically possible after export and heavy reduction | [Epic's terms](https://www.metahuman.com/license?lang=en-US), which [changed again in 2026](https://www.unrealengine.com/en-US/eula-change-log/unreal). Public sources did not settle whether delivering one to a browser is allowed: get Epic's written answer first |
| [Meta MHR](https://github.com/facebookresearch/MHR) | Excellent body shape and joint deformation | Yes | [Apache 2.0](https://raw.githubusercontent.com/facebookresearch/MHR/main/LICENSE). No skin textures, hair or clothes |
| [NVIDIA SOMA-X](https://huggingface.co/nvidia/SOMA-X) | Body model | Yes | Apache 2.0 |

**Recommendation:** keep this pipeline, since it is free to ship on every platform. For the next step up, commission two scanned actors and fit them to the same rig. MHR is the best candidate if the body itself needs replacing.

**Motion:** no motion-capture library was found that covers gym machines and is clearly licensed for commercial use ([RepDB](https://arxiv.org/pdf/2608.16222) and [UI-PRMD](https://webpages.uidaho.edu/ui-prmd/) were checked). The motion here is therefore computed. One capture day with a trainer would cover many machines.

**Rendering:** WebGL 2, which works in Safari and in `WKWebView`. three.js also has a [WebGPU renderer that falls back to WebGL 2](https://threejs.org/manual/en/webgpurenderer.html); moving to it means porting these shaders. For a fully native app, RealityKit is the alternative, and [Apple's 2026 session](https://developer.apple.com/videos/play/wwdc2026/279/) covers its character rendering.

## How it works

**The machine is the only source of truth.** Grip positions are read from the press arm, and the seat and back pad are found by ray cast. The body is solved onto them each frame, so hands cannot drift off the handles. Each finger closes joint by joint until it touches the bar.

**Soft hands.** Four small things make a hand look alive, all worked out in the browser on top of the solved pose:

- *Pads that give* (`src/atlas/flesh.js`). Skin that meets a bar, floor or bench lies flat against it, and the flesh beside it swells a little, 2.8 mm at most.
- *Grips that follow the handle* (`src/humans/grip.js`). When a handle crosses the palm at a slant, each finger closes on it at that slant instead of straight across.
- *Effort and rest* (`src/humans/handlife.js`). A closed hand tightens just before the lift and eases after it, by 1.2° at most. A free hand breathes and settles, outer fingers last, by 8° at most.
- *A contact shadow* (`src/humans/shade.js`) under the fingers and palm, so a hand never seems to hover. On a curved handle it bends with the bar.

The atlas and the studio share all four, for every exercise and any body shape: `Human.shapes()` blends the shapes for both, and `check:studio … hands` proves it exercise by exercise.

The ideas came from studying [handcraft](https://github.com/kevintngo/handcraft) (MIT, © 2026 Kevin Ngo): soft contact, squeezing before the load moves, a different share for each finger, outer fingers settling last. Its hands are robot shells, so there was no skin to borrow, and no code, models or animation from it are included here. One habit was left out on purpose: its wrists bend under load, and here the wrist stays where the exercise puts it. The sizes are working values chosen by eye.

**Tempo.** About 1.2 s up, 0.3 s hold, 2 s down. Reps slow as the set tires, then the athlete rests, breathes hard and looks around, sometimes at the viewer.

**Quality tiers** (`?tier=high|mobile|low`). Touch devices get `mobile`. Resolution follows the frame time.

| Tier | Triangles, one athlete and machine | |
|---|---|---|
| high | about 1,100,000 | every strand, 4x multisampling |
| mobile | about 730,000 | 45% of the strands |
| low | about 590,000 | 25% of the strands, no skin or knit micro-detail |

Shadow passes add to these counts. Download: 17 to 19 MB per athlete, most of it the six cloth shapes. A phone opens with one.

### Files

```
humans.html, src/humans/main.js     the page: cameras, controls, loop, host bridge
src/humans/stage.js                 cove, standing word, lights
src/humans/picture.js               tone and grain; develops a paused frame into a photograph
src/humans/human.js                 loads a person, assigns materials
src/humans/materials.js, hair.js    skin, eyes, cloth, strand hair
src/humans/pose.js, press.js        skeleton solver; the shoulder press exercise
src/humans/performance.js           tempo, breath, effort, fatigue, gaze, face
src/humans/looks.js                 the four worlds, names, outfits, skin response
src/humans/assets/                  the two athletes (GLB)
tools/humans/                       the pipeline that makes them
ios/AthletesView.swift              SwiftUI wrapper
humans-review.html                  development page: any pose, any close-up
```

### Adding another machine

`press.js` is the pattern: read the contact points from the machine, then place pelvis, spine, hands and feet. `pose.js`, `performance.js`, clothing and hair carry over. In the browser the creases are worked out live; a rendered film still needs its own baked ones: run `export-poses.mjs`, then `build.py`.

### Controlling it from a host page or app

```js
gym3d.show( 'male' | 'female' | 'both' );  gym3d.view( 'full' | 'face' | 'grip' | 'back' );
gym3d.world( 'ultramarine' | 'chalk' | 'oxblood' | 'noir' );  gym3d.film( true );  gym3d.shades( false );
gym3d.play( false );  gym3d.speed( 0.35 );
addEventListener( 'gym3d:rep', ( e ) => e.detail );   // { who, rep, set }; also ready, set, world, error
```

The page also reads `?show=`, `?view=`, `?world=` and `?tier=`. Without `?view=` it opens on the film.

## iOS

`ios/AthletesView.swift` is a SwiftUI view that serves `dist-humans/` from the app bundle, so it works offline, and passes reps and sets to Swift. Setup steps are at the top of the file.

**It has not been compiled or run on a device**: this was built on Linux, without Xcode. Frame rate on real iPhones has not been measured either. Check both before building on it.

## Rebuilding the athletes

```bash
python3.13 -m venv .venv && .venv/bin/pip install -r tools/humans/requirements.txt
PYTHON=.venv/bin/python tools/humans/build.sh <work dir> <unzipped MPFB add-on>
```

Change a body, face or skin in `tools/humans/people.json`, and a garment's cut in `drape.py`. The cloth solver takes about three minutes; its result is kept in the work directory until the body, the poses or the cut change. The set's letters come from `letters.py`.

## Credits and licences

- Base mesh, body targets, eyes, teeth, lashes, brows and the `young_african_*` skins: MakeHuman community, CC0.
- Kai's face, and the relief of the whole-body muscle view on both athletes: `skin_male_african_middleage` by Mindfront, CC0. The muscle outlines on it were drawn by hand for this project (`tools/humans/anatomy.py`); they are not scanned anatomy. Nova's skin: `midtoned_female` by callharvey3d, CC0.
- Nova's skin is [listed as CC0](https://static.makehumancommunity.org/assets/assetpacks/skins01.html) by the MakeHuman community, but the small material file beside it still has an old AGPL header, apparently copied from a template. That file is not used or shipped. If your lawyers want no ambiguity, change `skin` in `people.json` and rebuild.
- Lettering and interface: [Archivo](https://github.com/Omnibus-Type/Archivo), SIL Open Font License (`src/humans/assets/archivo-LICENSE.txt`).
- MPFB is GPL. It is used as a tool and none of its code is in this repository.
- Kai and Nova are generated and are not based on real people.
