// Original sculpted olive-grove foliage. Local-space dimensions are bounded
// by the existing garden's camera/ground envelope; no external textures.
export type OlivePoint={x:number;y:number;z:number};
export type OliveLeaf={center:OlivePoint;azimuth:number;tilt:number;length:number;width:number;tone:number};
export type OliveTwig={from:OlivePoint;to:OlivePoint;radius:number;leaves:OliveLeaf[]};
export type OliveLimb={from:OlivePoint;to:OlivePoint;twigs:OliveTwig[]};
export const oliveLeafColors=["#67794c","#809260","#91a477","#aab795","#536b49","#a0ad85"] as const;
const TAU=Math.PI*2;
const rad=(a:number,r:number,y:number):OlivePoint=>({x:Math.cos(a)*r,y,z:Math.sin(a)*r});
const mix=(a:OlivePoint,b:OlivePoint,t:number):OlivePoint=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t});
export function makeOliveCanopy(seed:number,detailed:boolean){
 let value=seed>>>0;const rng=()=>{value=(Math.imul(value,1664525)+1013904223)>>>0;return value/4294967296};
 const stem:OlivePoint={x:-.12,y:1.16,z:.045},kneel:OlivePoint={x:.07,y:.69,z:-.06};
 const limbs:OliveLimb[]=[];
 const angle=rng()*TAU;
 for(let i=0;i<5;i++){
  const a=angle+i*TAU/5+(rng()-.5)*.26;
  const end=rad(a,.54+rng()*.075,1.77+rng()*.17);
  const twigs:OliveTwig[]=[];
  for(let j=0;j<3;j++){
   const d=a+(j-1)*.52,r=.86+rng()*.10;
   const tip=rad(d,r,2.1+rng()*.20);
   const from=mix(stem,end,.77+.11*j);
   const leaves:OliveLeaf[]=[];
   // Paired lance-shaped leaves on terminal shoots, with silver-green
   // undersides and variation in pitch rather than identical green blobs.
   const pairs=7;
   for(let k=0;k<pairs;k++){
    const t=.42+.57*k/(pairs-1),p=mix(from,tip,t);
    for(const side of [-1,1]){
     const az=d+side*(.82+rng()*.40);
     const off=.11+rng()*.075;
     const center={x:p.x+Math.cos(az)*off,y:p.y+(rng()-.5)*.17,z:p.z+Math.sin(az)*off};
     const leaf={center,azimuth:az,tilt:(rng()-.5)*1.6,length:.18+rng()*.08,width:.065+rng()*.035,tone:Math.floor(rng()*oliveLeafColors.length)};
     if(detailed||k%2===0)leaves.push(leaf);
    }
   }
   twigs.push({from,to:tip,radius:.027+j*.003,leaves});
  }
  limbs.push({from:stem,to:end,twigs});
 }
 return {kneel,stem,limbs};
}
