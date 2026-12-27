/** A fictional ordinary neighbourhood pocket garden beside the services workshop.
 * Chosen by scanning the existing collision and terrain model, not a real site. */
export const commonsBounds={minX:51.5,maxX:60.5,minZ:-60.5,maxZ:-51.5};
// Along the west edge beside (not on) the workshop pedestrian lane at x=49.
// The whole vehicle stays south of the central footpath and remains within
// ordinary F-entry range from the scenic arrival. Nose faces the clear
// northbound practice stretch, away from the workshop steps.
export const commonsParking={x:50.9,z:-59.65,yaw:Math.PI} as const;
export const commonsParkingBay={halfWidth:1.20,halfLength:2.36} as const;
export const commonsView={x:53.0,z:-56,yaw:-Math.PI/2} as const;
export const commonsPlanters=[
 {x:56.7,z:-58.55,w:4.3,d:1.25},
 {x:56.7,z:-53.45,w:4.3,d:1.25},
] as const;
export const commonsBasin={x:59.15,z:-56,w:1.80,d:2.65};
export const commonsGroundObstacles=[...commonsPlanters,commonsBasin];
export const commonsCameraObstacles=[
 ...commonsPlanters.map((p,i)=>({...p,bottom:.11,h:i===1?2.42:1.78})),
 {...commonsBasin,bottom:.11,h:.53},
 ...[-1.98,1.98].flatMap(dx=>[-.47,.47].map(dz=>({x:56.7+dx,z:-58.55+dz,w:.13,d:.13,bottom:.11,h:2.68}))),
 {x:54.64,z:-58.64,w:.12,d:1.14,bottom:1.45,h:.46},
 {x:56.7,z:-58.55,w:4.5,d:1.72,bottom:2.63,h:.17}
];
