/** A fictional civic learning pavilion at the existing skills station.
 * Its actual desk opens the local REST-auth exercise, not a real institution. */
export const academySite={x:57,z:67,w:12,d:13,h:8.7,front:51,bay:{x:49,z:67},desk:{x:50.43,z:67}} as const;
export const academyForecourt={minX:47.88,maxX:51.0,minZ:60.52,maxZ:73.48};
export const academyNiches=[
 {x:50.04,z:62.03,w:1.30,d:2.22},
 {x:50.04,z:71.97,w:1.30,d:2.22}
] as const;
export const academyGroundObstacles=[
 {x:50.90,z:63.16,w:.28,d:5.18},
 {x:50.90,z:70.84,w:.28,d:5.18},
 ...academyNiches.map(p=>({...p,w:p.w+.08,d:p.d+.08}))
];
export const academyCameraObstacles=[
 {x:49.89,z:67,w:2.20,d:5.6,bottom:3.12,h:.36},
 {x:57,z:67,w:12.14,d:13.14,bottom:8.57,h:.65},
 {x:59.02,z:66.92,w:5.10,d:5.88,bottom:9.18,h:1.56},
 ...academyNiches.map(p=>({...p,bottom:.12,h:1.20}))
];
// The opposite block constrains the safe follow camera at this station.
// Widen the lens smoothly in the immediate forecourt, rather than moving
// the camera through a building. Manual photography is independent.
export function academyFollowFov(arm:number,focus:number){
 if(!Number.isFinite(arm)||!Number.isFinite(focus))return 54;
 const local=Math.min(1,Math.max(0,focus)),extra=Math.min(20,Math.max(0,10.8-arm)*5.2);
 return Math.round((54+extra*local)*2)/2;
}
