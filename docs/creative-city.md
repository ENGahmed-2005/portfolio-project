# AMK Creative City — development preview
An original stylized coastal town inspired by Gaza and Ahmed's journey. A freely driven, bilingual portfolio, not a replica of Bruno Simon's assets. Direct project links remain available to every visitor. The original Build Quest remains at /quest/ and /ar/quest/.

## Preview
- Three.js: procedurally modelled landmarks, original roadster mesh, keyboard/touch driving, walking, camera, night/day, destination directory, six destination case-study cards and saved visits.
- Renderer loads only on /explore/. Static architecture is merged by material to reduce draw calls and layout state snapshots are throttled. Inputs are held as booleans; audio cues reuse deferred Web Audio effects from Build Quest. No external game model, music track or textures.
- Arcade acceleration/steering, bounding-box collision, and roadster model inspired by the sleek electric sports-car concept. This is not a licensed Tesla model or a model from VoltRodstar.
- Where WebGL is unavailable, an accessible map directory and all case-study links are provided. No backend/login is required.
- The six stations are the career journey, Khotwa, MenuPilot, Rukza, interface lab and contact. Destination cards use actual portfolio case studies, not fictional client work. City architecture is fictional, not a map of Gaza.
- Run npm run dev; open /explore/ or /ar/explore/. WIP preview intended for review before replacing production.

## V2: Creative City — Story mode, detailed roadster, soundscape
- Playable footprint enlarged from approximately 40 × 55 to 66 × 112 world units, about 3.36× the area. Three parallel avenues, four transverse streets, waterfront promenade, lighthouse, parks, additional buildings and optional city-wide camera.
- Three chapters (Foundations, Product Builder, Launch), six mission challenges, twelve world-space code chips, XP, six levels and turbo unlock at level 2. Local progress uses a separate V2 key and migrates previous visits. Direct portfolio links remain available at every stage.
- Independent original procedural sound layers: quiet ambient tones, surf/wind and birds, typing near landmarks, speed-sensitive motor, optional effects. Sound starts by explicit opt-in. Music is an original Web Audio arrangement; no third-party recording.
- Source model: **Tesla Roadster 2020 | www.vecarz.com** by vecarz/heynic (https://sketchfab.com/3d-models/tesla-roadster-2020-wwwvecarzcom-fac3d813620f4c4a95da1933c2592069), based on metarex.4d's model (https://sketchfab.com/3d-models/tesla-roadster-2020-1fbf29e297bd4a17ac39a00a378441d8). Both pages and embedded asset metadata provide CC BY 4.0: https://creativecommons.org/licenses/by/4.0/. Attributed redistributed source: https://github.com/RidaNaz/Tesla-3D-Scroll-Animation#credits--licenses. Asset downloaded from that repository's public scene.glb. Changes: mesh simplification, WebP texture resizing to 768px, Meshopt geometry compression, paint tone changed in runtime; 608850 → 103260 triangles, 6.37 → 1.2 MB. Fan-made, not manufacturer-endorsed.
- Model loaded asynchronously with GLTFLoader + MeshoptDecoder; compact original roadster fallback if loading fails or low graphics selected.
- PBR environment gradient, warm lighting, soft directional shadows, night mode, procedural asphalt/paving, normal camera, aerial overview and car inspection. Keyboard handlers only change control flags and never create audio graph. Rendering runs on movement/camera changes; static scene baked in material batches.
