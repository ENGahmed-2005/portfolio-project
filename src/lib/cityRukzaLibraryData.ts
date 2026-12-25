/** Fictional learning pavilion, at the existing Rukza station.
 * The architecture illustrates a study workspace, not a real institution. */
export const librarySite={x:-17,z:-5,w:11,d:10,h:7.4,front:-11.5,bay:{x:-8,z:-5}} as const;
export const libraryForecourt={minX:-11.48,maxX:-7.08,minZ:-10.0,maxZ:0.0};
export const libraryNiches=[
 {x:-10.51,z:-8.36,w:1.15,d:1.83},
 {x:-10.51,z:-1.64,w:1.15,d:1.83}
] as const;
export const libraryGroundObstacles=[
 {x:-11.34,z:-5,w:.43,d:9.56},
 ...libraryNiches.map(p=>({...p,w:p.w+.08,d:p.d+.08})),
];
export const libraryCameraObstacles=[
 {x:-10.25,z:-5,w:2.6,d:5.50,bottom:3.17,h:.30},
 {x:-17,z:-5,w:11.15,d:10.15,bottom:7.26,h:.48},
 {x:-18.6,z:-5.7,w:5.42,d:5.35,bottom:7.59,h:1.88},
 ...libraryNiches.map(p=>({...p,bottom:.12,h:1.15}))
];
// A single previously visual-only tree sat directly between visitor and
// reading desk. Keep the actual entrance sightline clear; leave the rest
// of the ordinary streetscape in place. Shared by renderer and collision.
export const librarySightlineClear=(x:number,z:number)=>Math.abs(x+6.9)<.2&&Math.abs(z+4.4)<.25;
