/** Original fictional olive merchant display, sized to the existing four
 * crates and counter. No real brands, claims, texture downloads or obstacles. */
const palettes=[
 ["#879451","#a3a45a","#687944","#b2a56a"],
 ["#4b3f39","#554b49","#2d3334","#68554c"],
 ["#74905c","#8da667","#4e7448","#9aab73"],
 ["#8d6551","#79594e","#a6815d","#61514e"],
] as const;
function seeded(seed:number){let s=seed>>>0;return()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}}
export function oliveCrateStock(x:number,z:number,crate:number){
 const r=seeded(73161+crate*193),color=palettes[crate%palettes.length];
 const olives:{x:number;y:number;z:number;w:number;h:number;d:number;rx:number;ry:number;rz:number;color:string}[]=[];
 for(let j=0;j<16;j++){
  const top=j>=12,n=top?j-12:j;
  const px=top?(n%2-.5)*.21:(n%3-1)*.183,pz=top?(Math.floor(n/2)-.5)*.27:(Math.floor(n/3)-1.5)*.143;
  olives.push({x:x+px+(r()-.5)*.022,y:(top?1.340:1.250)+(r()-.5)*.024,z:z+pz+(r()-.5)*.018,
   w:.155+r()*.035,h:.135+r()*.028,d:.182+r()*.023,rx:(r()-.5)*.46,ry:(r()-.5)*2.4,rz:(r()-.5)*.37,color:color[Math.floor(r()*color.length)]});
 }
 return olives;
}
export const oliveOilBottleProfile=[[0,0],[.38,0],[.40,.09],[.40,.27],[.40,.54],[.40,.65],[.20,.77],[.145,.86],[.19,.89],[.19,1],[0,1]] as const;
export function oliveOilBottles(x:number,z:number){
 return Array.from({length:5},(_,i)=>({x:x+.78,y:1.041,z:z-1.27+i*.635,w:.25+(i%3)*.03,h:.29+(i%3)*.054,
  color:["#6b633a","#575b36","#a48038","#50583b","#826c3c"][i],rotation:i*.34}));
}
/** Tiny bent olive leaf garnish mesh in normalized coordinates. */
export function oliveLeafMesh(){
 const p=[[-.5,0,0],[0,.045,-.24],[.5,0,0],[0,.045,.24],[0,.10,0]];const idx=[0,4,1,1,4,2,2,4,3,3,4,0];
 return {position:new Float32Array(idx.flatMap(i=>p[i])),uv:new Float32Array(idx.flatMap(i=>[p[i][0]+.5,p[i][2]+.5]))};
}
