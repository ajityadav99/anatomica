# Anatomica: Interactive 3D Human Anatomy Platform

### 👉 Try it live: **[https://anatomica-three.vercel.app](https://anatomica-three.vercel.app)**

Runs in any modern desktop browser, nothing to install. The first load downloads the 3D models, so allow 10-20 seconds.

Anatomica is a browser-based 3D human anatomy atlas. Learners can rotate, isolate and explore the whole body one system at a time. All 13 organ systems are placed in a single shared coordinate frame, so they fit together like the real body: bones sit inside muscles, vessels run along bones, organs sit in their cavities. The goal is to make anatomy understandable for students (NEET / pre-med level) with no special software, just a web browser.

## Demo

Short clips recorded from the running app (5 seconds each, looping).

| Cross-section | Explode view | Rotate the body | Skin fades in over the muscles |
|:---:|:---:|:---:|:---:|
| ![A cut moving through the whole body from front to back, showing the muscles, ribs, organs and spine](docs/demos/cross-section.gif) | ![The bones of the skull moving apart and back together](docs/demos/explode-skull.gif) | ![The body rotating with translucent skin and boxer briefs over the skeleton](docs/demos/turntable.gif) | ![Skin opacity slider raised from 0 to 100 % over the muscular system](docs/demos/skin-layers.gif) |
| **Heartbeat and blood flow** | **Breathing** | **Peristalsis** | |
| ![Cardiovascular system with the heart beating and blood flowing](docs/demos/heartbeat.gif) | ![Lungs inflating and deflating](docs/demos/breathing.gif) | ![Digestive tract with peristalsis](docs/demos/peristalsis.gif) | **[Open the live app →](https://anatomica-three.vercel.app)** |

## Screenshots

| Skeletal | Muscular | Cardiovascular | Nervous |
|:---:|:---:|:---:|:---:|
| ![Skeletal system](docs/screenshots/skeletal.jpg) | ![Muscular system](docs/screenshots/muscular.jpg) | ![Cardiovascular system with arteries and veins](docs/screenshots/cardiovascular.jpg) | ![Nervous system](docs/screenshots/nervous.jpg) |
| **Respiratory** | **Digestive** | **Male skin** | **Female skin** |
| ![Respiratory system](docs/screenshots/respiratory.jpg) | ![Digestive system](docs/screenshots/digestive.jpg) | ![Translucent male skin with sports boxer briefs over the skeleton](docs/screenshots/skin-male.jpg) | ![Translucent female skin with a sports bra and briefs over the skeleton](docs/screenshots/skin-female.jpg) |
| **Transverse cut** | **Sagittal cut** | **Muscles spread apart** | **Whole body spread apart** |
| ![The body cut across the chest, showing the lungs, the heart and the muscles around them](docs/screenshots/cut-transverse.jpg) | ![The body cut from front to back, showing the brain, spine, liver and intestines](docs/screenshots/cut-sagittal.jpg) | ![The muscles moved away from the skeleton and organs](docs/screenshots/explode-muscles.jpg) | ![Every part of the body moved away from its neighbours](docs/screenshots/explode-body.jpg) |

Each system can be shown alone or combined with others. The screenshots with skin have the optional sports underwear turned on.

## Features

- **13 body systems:** skeletal, muscular, cardiovascular, respiratory, digestive, nervous, endocrine, lymphatic, urinary, reproductive (male and female), integumentary, articular and fascia.
- **Click any structure** to get its name, Latin term, region and a short description, plus exam-oriented notes.
- **Search every structure:** about 2,900 names in all 13 systems, from whole organs to single vessels. Everyday words work too, such as "kneecap" or "voice box". Pick a result, and the app switches on the system it belongs to, flies to it and lets it glow through whatever is in front.
- **Hover tooltips, hide, isolate:** browse each system as a grouped list and show only the parts you want.
- **Cross-section view (`C`):** cut the body along a transverse, sagittal or coronal plane, and move the cut with a slider or by dragging its arrow handle. Every system that is switched on is cut cleanly and looks solid: muscle shows its bundles, bone a dense shell around a spongy core, and a hollow organ its wall. Cut faces can be pointed at and clicked like any other part, and the cut can be flipped to see the other side.
- **Explode view (`V`):** slide the parts away from each other, from 0 % (in place) to 100 % (fully spread). Works for the whole body, for one system, or for one group of bones such as the skull, alone or with the rest of the body around it.
- **White or dark background (`B`):** a button in the toolbar switches the area behind the body between black and white. The body is lit to stand out on either, and the app remembers the choice for the next visit.
- **Physiology animations:** heartbeat with oxygenated and deoxygenated blood flow, breathing, peristalsis that moves a food bolus through the gut, and sweat-gland activity.
- **Microscopic insets:** nephron, neuron and synapse, and alveolar gas exchange.
- **Skin toggle, opacity slider and X-ray mode** to see inside the body. The skin opacity slider runs from 0 % (invisible) to 100 %, where 100 % is capped at half-opaque, so the anatomy underneath always shows through. The skin starts at 60 % on the slider, a translucent layer with the anatomy visible straight away.
- **Anatomically fitted male and female skin** built from the same body scan as the skeleton and muscles (the female form is shaped from it), with an optional **Underwear** toggle, off by default: see-through sports underwear fitted to the body. The male body gets boxer briefs (elastic waistband, mid-thigh legs, pouch seam); the female body gets a racerback sports bra and high-cut briefs.
- **Learn mode:** guided lessons that move the camera and highlight structures, plus quizzes.
- **Male / female body** toggle, camera presets, and keyboard shortcuts.

## Tech stack

| Layer | Tools |
|---|---|
| Framework | Next.js 16 (App Router), React 19, TypeScript |
| 3D rendering | Three.js, React Three Fiber, @react-three/drei |
| State | Zustand |
| Styling | Tailwind CSS v4, lucide-react icons |
| Asset pipeline | Node scripts using glTF-Transform and Draco compression; FBX2glTF or the three.js FBX loader for FBX to glTF conversion |
| Hosting | Vercel (fully static, prerendered) |

## How it works

1. **Asset preprocessing (`tools/preprocess-*.mjs`).** Raw open-source anatomy models (FBX / glTF) are converted, split into clickable named parts, pruned, deduplicated and Draco-compressed into small `.glb` files in `public/models/`. Each system has its own preprocessor.
2. **One world frame.** Every system comes from the same Z-Anatomy source body, so a single transform (`src/components/anatomicaTransforms.ts`) puts all systems in place without per-system offset hacks.
3. **Metadata layer (`src/data/`).** Around 27k lines of curated descriptions map each mesh name to an info-panel entry. A fallback classifier keeps the UI working for parts that are not yet curated.
4. **Rendering (`src/components/`).** Each system is a React Three Fiber component that loads its models lazily, so the page only downloads the systems you turn on.
5. **Solid cross-sections (`src/lib/meshSection.ts`, `src/lib/bodyCut.ts`).** The models are surfaces with nothing inside, so clipping alone would leave empty shells. For every part the plane meets, the app works out the outline of the cut, links it into closed loops, sorts outer edges from holes, and fills the area with triangles. A shader then gives each tissue its own texture. Triangles are sorted into thin slabs along the cut, so moving the plane only visits the ones it passes through.
6. **Search (`src/lib/structures.ts`, `src/lib/search.ts`).** The names of all parts are read from the models once, into `src/data/modelParts.json`, so a structure can be found before its model has been downloaded. Run `npm run list-parts` after changing a model.

## Run locally

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production build
npm test           # checks for the search (needs Node 22.18+)
```

Node 20+ is recommended.

## Project structure

```
src/
  app/            Next.js entry (layout, page)
  components/     3D systems, info panels, toolbar, learn mode
  data/           anatomical metadata per system
  store/          Zustand global state
  lib/            search, cross-section and explode geometry, cardiac and respiratory cycle timing
public/models/    preprocessed, Draco-compressed .glb models (+ ATTRIBUTION.md per system)
tests/            automated checks
tools/            asset preprocessing and verification scripts
scripts/          helper scripts
```

## Credits and licenses

The **source code** is released under the [MIT License](LICENSE).

The **3D models** come from open datasets and keep their original licenses. See the `ATTRIBUTION.md` file in each `public/models/<system>/` folder for details.

| Models | Source | License |
|---|---|---|
| Skeletal, cardiovascular, respiratory, digestive, nervous, lymphatic, urinary, endocrine and others | [Z-Anatomy](https://www.z-anatomy.com/) | CC BY-SA 4.0 |
| Muscles, articular (joints) | [AnatomyTOOL Open3Dmodel](https://anatomytool.org/open3dmodel-about) (LUMC and partners) | CC BY-SA 4.0 |
| Female pelvis / reproductive | University of Maastricht 3D Female Pelvis ([paper](https://doi.org/10.1002/ca.23508)) | CC BY-NC-SA 4.0 |
| Male and female skin (incl. derived female shape and underwear) | [Z-Anatomy](https://www.z-anatomy.com/) "Regions of human body" | CC BY-SA 4.0 |
| Environment lighting (HDRI) | [Poly Haven](https://polyhaven.com/) via pmndrs/drei-assets | CC0 |
| Nephron | Novsred on [Sketchfab](https://sketchfab.com/3d-models/free-nephron-3d-model-c945a7258923402ea1d10fe9463840cc) | CC BY 4.0 |
| Neuron | Versal on [Sketchfab](https://sketchfab.com/3d-models/neuron-d40557a1e4154267b78117433bc51296) | CC BY 4.0 |

Because the female reproductive models are licensed NonCommercial, this project is for education only and is not for commercial use.

## Author

**Ajit Yadav** · [GitHub](https://github.com/ajityadav99)
