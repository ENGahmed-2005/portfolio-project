export const garageForecourtBounds={minX:10.20,maxX:22.10,minZ:82.35,maxZ:91.52};
export const garageForecourtObstacles=[
 {x:20.20,z:87,w:3.80,d:8.86}, // closed low garage shell
 {x:16.58,z:82.89,w:.40,d:.44}, // canopy post
 {x:16.58,z:91.10,w:.40,d:.44},
 {x:17.82,z:83.45,w:.82,d:.73}, // toolbox / work stand
 {x:12.35,z:83.15,w:1.42,d:.86}, // low planter
 {x:20.90,z:91.32,w:1.62,d:.37}, // ventilation footing within parcel
] as const;
export const garageForecourtView={
 x:12.15,z:86.35,yaw:-Math.PI/2,
 parking:{x:15.15,z:88.95,yaw:Math.PI/2},
};
