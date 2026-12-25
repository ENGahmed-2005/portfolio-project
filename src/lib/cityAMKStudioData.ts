/** Original fictional AMK design-studio building, same existing process
 * station footprint and interaction bay. No real-site or client claim. */
export const studioSite={x:-17,z:-33,w:11,d:11,h:8.4,front:-11.5,bay:{x:-8,z:-33}};
export const studioForecourt={minX:-11.48,maxX:-6.75,minZ:-38.42,maxZ:-27.58};
export const studioPlanters=[
 {x:-9.97,z:-37.72,w:1.08,d:1.18},
 {x:-9.97,z:-28.17,w:1.08,d:1.05},
] as const;
export const studioGroundObstacles=[
 {x:-11.35,z:-33,w:.30,d:8.88}, // flush front frame relief
 ...studioPlanters.map(p=>({...p,w:p.w+.06,d:p.d+.06})),
];
export const studioCameraObstacles=[
 {x:-10.37,z:-33,w:2.30,d:5.20,bottom:3.48,h:.32}, // cantilever roof, camera only
 {x:-17.8,z:-34.7,w:4.3,d:3.5,bottom:8.3,h:1.62}, // rooftop lantern
 {x:-17,z:-33,w:11.2,d:11.2,bottom:8.13,h:.66},
 ...studioPlanters.map(p=>({...p,bottom:.12,h:1.40})),
];
