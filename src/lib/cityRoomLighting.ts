/** The three visible ceiling fixtures have corresponding local light sources.
 * No extra shadow maps, downloads, outdoor lighting, or physical obstacles. */
export const roomFixturePositions=[5,0,-5] as const;
export type RoomFixtureLight={z:number;intensity:number;range:number};
export function roomFixtureLights(on:boolean):readonly RoomFixtureLight[]{
 return roomFixturePositions.map(z=>({z,intensity:z===0?(on?24:2.5):(on?18:1.25),range:16}));
}
/** Pure conservative estimate of floor illumination for comparing the old
 * central lamp with the new distributed fixtures. Not a renderer/FPS claim. */
export function estimateRoomFixtureIllumination(x:number,z:number,on:boolean){
 return roomFixtureLights(on).reduce((sum,l)=>sum+l.intensity/(x*x+(z-l.z)**2+4.2**2),0);
}
