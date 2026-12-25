# Build Quest — keyboard interaction performance

## Investigation
The keyboard handler is `onKey` in `src/components/BuildQuest.tsx`, attached to the play-panel ancestor of `div.quest-board`. Movement called `audio.play()` synchronously, which could initialize a Web Audio context and create oscillator/gain nodes before updating the game state. Storage writes also ran from the state effect after movement. Independently, continuous scene draws, particularly full Canvas CPU projection, could occupy the rendering frame.

Changes:
- Commit the movement state immediately. Queue optional sound cues after a paint opportunity; the first cold AudioContext creation gets an additional animation frame. Existing suspended audio may resume during user activation. Track readiness and mute; bound/coalesce queued sounds.
- Coalesce progress writes; flush dirty progress on page hide/unmount so navigating or refreshing immediately still preserves the latest state.
- Render the software world on demand. Precompute the static scene into depth slices, keep a flattened static room, and recomposite only the moving avatar's small footprint. Rebuild the cache on a camera, state/progression, or size change. Preserve object occlusion using depth bands.
- Reduce render load automatically on a slow WebGL path; honor reduced motion.

## Local reproducible measurement
Playwright-controlled Chromium, production Next.js build, 1100 × 800 viewport, CPU throttling 4×, normal motion, three fresh browser contexts per renderer. Each context performed ten real alternating ArrowUp/ArrowDown interactions on the game board: first interaction with sound not yet initialized, followed by warm movements. Event Timing API processing and total duration sampled with durationThreshold 16 ms; browser duration quantization applies. Results are local synthetic measurements, not a Vercel field INP percentile or a claim for every physical device.

| Renderer | Version | n | First processing median | Overall total median | Total p90 (sample) | Largest total | Total >=200 ms |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| CPU Canvas 3D | Before | 30 | 26.7 ms | 192 ms | 304 ms | 392 ms | 13 |
| CPU Canvas 3D | Optimized | 30 | 10.3 ms | 48 ms | 72 ms | 168 ms | 0 |
| WebGL via SwiftShader | Before | 30 | 25.2 ms | 88 ms | 264 ms | 408 ms | 6 |
| WebGL via SwiftShader | Optimized | 30 | 10.9 ms | 36 ms | 80 ms | 96 ms | 0 |

The cold AudioContext constructor alone measured up to 53.9 ms before the fix. The worst observed optimized processing sample was 101.4 ms on the CPU path (a warm outlier), and 20.7 ms on WebGL. The previously reported device-specific interaction was not independently reproduced at the identical timing. Full end-to-end local regression passed across three levels in both renderer modes, camera, ray picking, sound/mute, persistence, and 320/390 mobile browser widths.

References: [Optimize INP](https://web.dev/articles/optimize-inp/), [Three.js rendering on demand](https://threejs.org/manual/pages/rendering-on-demand.html).
