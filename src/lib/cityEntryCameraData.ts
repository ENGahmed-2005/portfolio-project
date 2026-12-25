import type {CameraBuilding} from "./cityCameraQuery";

/**
 * Camera-only geometry matching the rendered AMK starting arch
 * in cityWorld.ts. Pillars are also ground obstacles; do not add the overhead beam:
 * the road and the opening beneath it are meant to remain traversable.
 */
export const entryCameraObstacles:readonly CameraBuilding[]=[
 {x:-4.1,z:83,w:.65,d:.66,bottom:0,h:3.7},
 {x:4.1,z:83,w:.65,d:.66,bottom:0,h:3.7},
 // Include the sign plate at z=83.42 with the underlying timber beam.
 {x:0,z:83.01,w:8.9,d:.82,bottom:3.30,h:.80},
] as const;

/**
 * The previous west-facing garage camera (yaw -π/2) is pushed toward
 * the arch by the olive-tree canopy. This angle gives the same third-person
 * view a diagonally unobstructed approach, preserving the actual player
 * and parking positions at the forecourt.
 */
export const entryGroundObstacles=entryCameraObstacles.slice(0,2).map(({x,z,w,d})=>({x,z,w,d}));

export const garageScenicYaw=-Math.PI/2+1.00;

/** Additional camera-only tall entry props at the nearby harbour courtyard.
 * Match the masonry piers and elevated lintels rather than treating the
 * whole entry as a floor-to-ceiling wall. Integrate separately if desired:
 * the camera query has a conservative roof margin. */
export const plazaEntryCameraObstacles:readonly CameraBuilding[]=[
 ...[-100,-96.35,-92.10,-88.35,-85.10].map(x=>({x,z:56.65,w:.64,d:.76,bottom:.12,h:2.18})),
 ...[-100,-96.35,-92.10,-88.35].map((x,i)=>{
  const next=[-96.35,-92.10,-88.35,-85.10][i];
  return {x:(x+next)/2,z:56.65,w:next-x-.08,d:.65,bottom:3.54+(i%2)*.07,h:.18};
 }),
 {x:-94.22,z:56.26,w:3.0,d:.26,bottom:3.295,h:.89},
];

/** Additional garage canopy/fascia extents are elevated, not hard ground
 * obstacles. Existing wall/post camera boxes do not cover these slabs. */
export const garageEntryCameraObstacles:readonly CameraBuilding[]=[
 {x:17.43,z:87,w:2.11,d:8.67,bottom:3.09,h:.32},
 {x:18.17,z:87,w:.25,d:5.68,bottom:3.255,h:.83},
] as const;
