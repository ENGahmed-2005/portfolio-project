import {commonsPlanters} from "./cityCommonsData";
import {streetTreeRandom} from "./cityStreetTree";
export type CommonsPlantSpray={x:number;y:number;z:number;w:number;h:number;rx:number;ry:number;rz:number;tile:0|1;tint:number;bed:number;plant:number};
/** Local visual-only olive/rosemary sprays. Card bounding spheres stay
 * inside the already solid planter and its existing camera height.
 * No real-world site/plant identification or new collision geometry. */
export function commonsPlantSprays():CommonsPlantSpray[]{
 const cards:CommonsPlantSpray[]=[];
 for(const [i,r] of commonsPlanters.entries()){
  const inner=i===0?1:-1;
  for(let j=0;j<4;j++){
   const tall=i===1&&j===2,tx=r.x-1.46+j*.97,tz=r.z-inner*.18,th=tall?1.08:.43+(j%3)*.15;
   const random=streetTreeRandom(80321+i*313+j*17),n=tall?64:48;
   for(let k=0;k<n;k++){
    const a=k*2.399963+(random()-.5)*.56;
    const w=(tall?.44:.33)+random()*.07,h=(tall?.35:.28)+random()*.07,edge=Math.hypot(w,h)/2;
    const radius=(tall?.30:.20)*(k%3===0?.65:1),zRadius=Math.min(.16,r.d/2-.18-edge-.025);
    const x=tx+Math.cos(a)*radius,z=tz+Math.sin(a)*zRadius;
    const y=Math.min(.75+th+.08+(random()-.40)*(tall?.36:.25),.11+(i===1?2.42:1.78)-edge-.025);
    // Margin is checked against the original camera/collision envelope.
    if(Math.abs(x-r.x)+edge>r.w/2-.015||Math.abs(z-r.z)+edge>r.d/2-.015||y+edge>.11+(i===1?2.42:1.78))continue;
    cards.push({x,y,z,w,h,rx:(random()-.5)*1.7,ry:a+Math.PI/2,rz:(random()-.5)*1.35,tile:k%2 as 0|1,tint:.89+random()*.15,bed:i,plant:j});
   }
  }
 }
 return cards;
}
