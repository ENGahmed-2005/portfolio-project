import {interiorObstacles,INTERIOR_WIDTH,INTERIOR_LENGTH} from "./cityInterior";
export type RoomContactPatch={x:number;z:number;width:number;depth:number;kind:"soft"|"foot"};
/** Original local, static ambient contact shading. No extra colliders,
 * live shadow maps, physics state or network assets. */
export function roomContactPlan(layout:string):RoomContactPatch[]{
 const out:RoomContactPatch[]=[];
 function add(x:number,z:number,width:number,depth:number,kind:RoomContactPatch["kind"]){
  if(Math.abs(x)+width/2<INTERIOR_WIDTH/2-.15&&Math.abs(z)+depth/2<INTERIOR_LENGTH/2-.15)out.push({x,z,width,depth,kind});
 }
 for(const [i,o] of interiorObstacles.entries()){
  const desk=i>0&&(layout==="school"||layout==="studio"||layout==="workshop");
  add(o.x,o.z,o.w*(desk?1.18:1.12),o.d*1.12,"soft");
  if(desk){
   for(const x of [-1,1])for(const z of [-1,1])add(o.x+x*o.w*.36,o.z+z*o.d*.38,.34,.34,"foot");
   const side=Math.sign(o.x)||1,cx=o.x-side*.43;
   for(const x of [-.17,.17])for(const z of [-.17,.17])add(cx+x,o.z+z,.24,.24,"foot");
  }else if(layout==="home"&&i>0){
   for(const x of [-.32,.32])for(const z of [-.34,.34])add(o.x+x*o.w,o.z+z*o.d,.26,.26,"foot");
  }
 }
 return out;
}
const smooth=(x:number)=>{const t=Math.max(0,Math.min(1,x));return t*t*(3-2*t)};
export function roomContactPixels(size=64){
 if(!Number.isInteger(size)||size<16||size>128)throw new Error("Invalid contact shading size");
 const values=new Uint8Array(size*size*4);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=Math.abs(2*x/(size-1)-1),v=Math.abs(2*y/(size-1)-1);
  // Rounded rectangle with a broad soft interior and an exact transparent border.
  const corner=Math.hypot(Math.max(0,u-.61),Math.max(0,v-.61));
  const edge=Math.max(u,v,corner/.52);
  const alpha=1-smooth((edge-.30)/.70);
  const i=(y*size+x)*4;values[i]=24;values[i+1]=28;values[i+2]=23;values[i+3]=Math.round(224*alpha);
 }
 return values;
}
export function roomContactOpacity(kind:RoomContactPatch["kind"],lightOn:boolean){
 return kind==="soft"?(lightOn?.32:.22):(lightOn?.48:.32);
}
