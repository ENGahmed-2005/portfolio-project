# AMK Creative City — development preview
An original stylized coastal town inspired by Gaza and Ahmed's journey. A freely driven, bilingual portfolio, not a replica of Bruno Simon's assets. Direct project links remain available to every visitor. The original Build Quest remains at /quest/ and /ar/quest/.

## Preview
- Three.js: procedurally modelled landmarks, original roadster mesh, keyboard/touch driving, walking, camera, night/day, destination directory, six destination case-study cards and saved visits.
- Renderer loads only on /explore/. Static architecture is merged by material to reduce draw calls and layout state snapshots are throttled. Inputs are held as booleans; audio cues reuse deferred Web Audio effects from Build Quest. No external game model, music track or textures.
- Arcade acceleration/steering, bounding-box collision, and roadster model inspired by the sleek electric sports-car concept. This is not a licensed Tesla model or a model from VoltRodstar.
- Where WebGL is unavailable, an accessible map directory and all case-study links are provided. No backend/login is required.
- The six stations are the career journey, Khotwa, MenuPilot, Rukza, interface lab and contact. Destination cards use actual portfolio case studies, not fictional client work. City architecture is fictional, not a map of Gaza.
- Run npm run dev; open /explore/ or /ar/explore/. WIP preview intended for review before replacing production.
