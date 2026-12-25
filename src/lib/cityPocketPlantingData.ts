/** Hand selected fictional ordinary inner-city planting pockets; all have
 * room behind the existing footway and outside protected sites. */
export type PocketPlanting={x:number;z:number;w:number;d:number;scale:number;turn:number};
export const pocketPlantings:readonly PocketPlanting[]=[
 [54.5,-86],[63.5,-86],[-67,-55],[-67,-8],[-69,51],[-37,-38],[-37,27],
 [37.5,-38],[35.5,25],[75,-71],[63,4],[69,51]
].map(([x,z],i)=>({x,z,w:2.7,d:1.9,scale:.83+(i%3)*.11,turn:i*2.4}));
export const pocketPlantingObstacles=pocketPlantings.map(p=>({x:p.x,z:p.z,w:p.w,d:p.d}));
export const pocketPlantingCameraObstacles=pocketPlantings.map(p=>({x:p.x,z:p.z,w:p.w,d:p.d,h:.30,bottom:.115}));
export const pocketPlantingCameraTrees=pocketPlantings.map(p=>({x:p.x,z:p.z,radius:1.4*p.scale,height:3.2*p.scale,bottom:.30}));
