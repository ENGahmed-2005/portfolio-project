type Obstacle={x:number;z:number;w:number;d:number};
export const arcadeZ=56.65;
export const piers=[-100.0,-96.35,-92.10,-88.35,-85.10];
export const islands=[
 {x:-98.25,z:49.42,rx:1.22,rz:.94,theta:.15},
 {x:-88.60,z:49.70,rx:1.35,rz:1.00,theta:-.18},
 {x:-86.05,z:55.05,rx:.94,rz:.80,theta:.45},
];
/** Fictional harbour-facing civic courtyard. Pure collision values may be
 * copied to city.ts (no need to load Three into lightweight map data). */
export const coastalPlazaObstacles:readonly Obstacle[]=[
 ...piers.map(x=>({x,z:arcadeZ,w:.64,d:.76})),
 {x:-92.55,z:57.38,w:15.28,d:.43},
 ...islands.map(p=>({x:p.x,z:p.z,w:p.rx*2+.28,d:p.rz*2+.28})),
 {x:-100.02,z:54.28,w:.30,d:.31},
 {x:-92.15,z:54.35,w:.30,d:.31},
 {x:-88.28,z:54.22,w:.30,d:.31},
 {x:-96.42,z:55.85,w:1.78,d:.62},
];
export const coastalPlazaBounds={minX:-101.05,maxX:-84.30,minZ:47.17,maxZ:57.66};
