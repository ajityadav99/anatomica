# Anatomica: Interactive 3D Human Anatomy Platform

**Live demo:** [anatomica-three.vercel.app](https://anatomica-three.vercel.app) (first load downloads the 3D models, so allow 10-20 seconds)

Anatomica is a browser-based 3D human anatomy atlas. Learners can rotate, isolate and explore the whole body one system at a time. All 13 organ systems are placed in a single shared coordinate frame, so they fit together like the real body: bones sit inside muscles, vessels run along bones, organs sit in their cavities. The goal is to make anatomy understandable for students (NEET / pre-med level) with no special software, just a web browser.

![Skeletal system](docs/screenshots/skeletal.jpg)
![Cardiovascular system with animated blood flow](docs/screenshots/cardiovascular.jpg)

## Features

- **13 body systems:** skeletal, muscular, cardiovascular, respiratory, digestive, nervous, endocrine, lymphatic, urinary, reproductive (male and female), integumentary, articular and fascia.
- **Click any structure** to get its name, Latin term, region and a short description, plus exam-oriented notes.
- **Hover tooltips, search, hide, isolate:** browse each system as a grouped list and show only the parts you want.
- **Physiology animations:** heartbeat with oxygenated and deoxygenated blood flow, breathing, peristalsis that moves a food bolus through the gut, and sweat-gland activity.
- **Microscopic insets:** nephron, neuron and synapse, and alveolar gas exchange.
- **Skin toggle, opacity slider and X-ray mode** to see inside the body. The skin starts hidden so the anatomy is visible straight away.
- **Anatomically fitted male skin** built from the same body scan as the skeleton and muscles, with a modesty **Underwear** toggle (on by default).
- **Learn mode:** guided lessons that move the camera and highlight structures, plus quizzes.
- **Male / female body** toggle, camera presets, and keyboard shortcuts.

## Tech stack

| Layer | Tools |
|---|---|
| Framework | Next.js 16 (App Router), React 19, TypeScript |
| 3D rendering | Three.js, React Three Fiber, @react-three/drei |
| State | Zustand |
| Styling | Tailwind CSS v4, lucide-react icons |
| Asset pipeline | Node scripts using glTF-Transform and Draco compression; FBX2glTF for FBX to glTF conversion |
| Hosting | Vercel (fully static, prerendered) |

## How it works

1. **Asset preprocessing (`tools/preprocess-*.mjs`).** Raw open-source anatomy models (FBX / glTF) are converted, split into clickable named parts, pruned, deduplicated and Draco-compressed into small `.glb` files in `public/models/`. Each system has its own preprocessor.
2. **One world frame.** Every system comes from the same Z-Anatomy source body, so a single transform (`src/components/anatomicaTransforms.ts`) puts all systems in place without per-system offset hacks.
3. **Metadata layer (`src/data/`).** Around 27k lines of curated descriptions map each mesh name to an info-panel entry. A fallback classifier keeps the UI working for parts that are not yet curated.
4. **Rendering (`src/components/`).** Each system is a React Three Fiber component that loads its models lazily, so the page only downloads the systems you turn on.

## Run locally

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production build
```

Node 20+ is recommended.

## Project structure

```
src/
  app/            Next.js entry (layout, page)
  components/     3D systems, info panels, toolbar, learn mode
  data/           anatomical metadata per system
  store/          Zustand global state
  lib/            cardiac and respiratory cycle timing
public/models/    preprocessed, Draco-compressed .glb models (+ ATTRIBUTION.md per system)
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
| Male skin (incl. derived underwear) | [Z-Anatomy](https://www.z-anatomy.com/) "Regions of human body" | CC BY-SA 4.0 |
| Female body skin | [HuBMAP CCF 3D Reference Library](https://hubmapconsortium.github.io/ccf/pages/ccf-3d-reference-library.html) | CC BY 4.0 |
| Environment lighting (HDRI) | [Poly Haven](https://polyhaven.com/) via pmndrs/drei-assets | CC0 |
| Nephron | Novsred on [Sketchfab](https://sketchfab.com/3d-models/free-nephron-3d-model-c945a7258923402ea1d10fe9463840cc) | CC BY 4.0 |
| Neuron | Versal on [Sketchfab](https://sketchfab.com/3d-models/neuron-d40557a1e4154267b78117433bc51296) | CC BY 4.0 |

Because the female reproductive models are licensed NonCommercial, this project is for education only and is not for commercial use.

## Author

**Ajit Yadav** · [GitHub](https://github.com/ajityadav99)
