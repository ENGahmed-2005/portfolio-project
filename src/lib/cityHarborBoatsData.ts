/** Fictional fishing vessels in clear water, not a claim of real harbour layout.
 * Keep the three existing licensed HD replacement slots and leave the dock and
 * playable pedestrian corridor unchanged. */
export type HarborBoatKind="cabin"|"open"|"workboat";
export type HarborBoat={id:number;x:number;z:number;yaw:number;length:number;beam:number;kind:HarborBoatKind;hull:string;hd:boolean};
const columns=[-149.5,-153.8,-164.1,-169,-173.7];
const colors=["#365d79","#b06646","#6b8d82","#d4b981","#567d95","#92724f"];
export const harborBoats:HarborBoat[]=Array.from({length:18},(_,i)=>({
 id:i,x:columns[i%5],z:40+Math.floor(i/5)*6.7,yaw:(i%4)*.14-.2,
 length:3.75+(i%3)*.30,beam:1.45+(i%4)*.10,kind:i%4===2?"open":i%4===3?"workboat":"cabin",
 hull:colors[i%colors.length],hd:[1,5,12].includes(i),
}));
export function harborBoatFootprint(p:HarborBoat){
 const c=Math.abs(Math.cos(p.yaw)),s=Math.abs(Math.sin(p.yaw));
 return {x:p.x,z:p.z,w:p.beam*c+p.length*s,d:p.beam*s+p.length*c};
}
