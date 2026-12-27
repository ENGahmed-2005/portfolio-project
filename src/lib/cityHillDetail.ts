/** Original tileable dry-soil microrelief and bounded olive foliage layout.
 * All coordinates are fictional world-local; no image/model downloads. */
const tau=Math.PI*2;
const clamp=(v:number,min:number,max:number)=>Math.max(min,Math.min(max,v));
function hash(x:number,y:number,n:number){
 x=((x%n)+n)%n;y=((y%n)+n)%n;
 let h=(Math.imul(x+71,73856093)^Math.imul(y+31,19349663)^Math.imul(n,83492791))>>>0;
 h=Math.imul(h^(h>>>16),2246822507)>>>0;return ((h^(h>>>13))>>>0)/4294967295;
}
function valueNoise(u:number,v:number,n:number){
 const x=u*n,y=v*n,ix=Math.floor(x),iy=Math.floor(y),dx=x-ix,dy=y-iy,sx=dx*dx*(3-2*dx),sy=dy*dy*(3-2*dy);
 const a=hash(ix,iy,n),b=hash(ix+1,iy,n),c=hash(ix,iy+1,n),d=hash(ix+1,iy+1,n);
 return (a+(b-a)*sx)*(1-sy)+(c+(d-c)*sx)*sy;
}
export function hillSoilHeight(u:number,v:number){
 // Broad packed ground, finer stone/grass microrelief; exact wrap.
 return .43*valueNoise(u,v,4)+.30*valueNoise(u,v,9)+.18*valueNoise(u,v,21)+.09*valueNoise(u,v,44);
}
export function createHillSoilPixels(size=128){
 if(!Number.isInteger(size)||size<16||size>256)throw Error("Invalid tile size");
 const albedo=new Uint8Array(size*size*4),normal=new Uint8Array(albedo.length);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=x/size,v=y/size,h=hillSoilHeight(u,v),micro=valueNoise(u,v,62);
  const shade=clamp(222+(h-.5)*40+(micro-.5)*14,175,253),i=(y*size+x)*4;
  albedo[i]=Math.round(shade);albedo[i+1]=Math.round(shade*.992);albedo[i+2]=Math.round(shade*.972);albedo[i+3]=255;
  const dx=(hillSoilHeight(u+1/size,v)-hillSoilHeight(u-1/size,v))*3.4;
  const dy=(hillSoilHeight(u,v+1/size)-hillSoilHeight(u,v-1/size))*3.4;
  const len=Math.hypot(dx,dy,1);normal[i]=Math.round((.5-.5*dx/len)*255);normal[i+1]=Math.round((.5-.5*dy/len)*255);normal[i+2]=Math.round((.5+.5/len)*255);normal[i+3]=255;
 }
 return {albedo,normal,size};
}
export const HILL_LEAF_CARDS_PER_TREE=34;
export function hillOliveSprays(scale:number,turn:number){
 if(!Number.isFinite(scale)||scale<=0||!Number.isFinite(turn))return [];
 return Array.from({length:HILL_LEAF_CARDS_PER_TREE},(_,i)=>{
  const tier=i%3,a=turn+i*2.399963229728653,r=(tier===2?.23+(i%3)*.063:.43+(i%5)*.044)*scale;
  const y=(tier===2?2.31+(i%4)*.038:1.84+tier*.26+(i%4)*.042)*scale;
  return {x:Math.cos(a)*r,y,z:Math.sin(a)*r,rx:tier===2?-.67+Math.sin(a)*.36:-.31+Math.sin(a*2)*.44,ry:a+tau*.25,rz:Math.cos(a*3)*.27,
   width:(1.00+.08*(i%4))*scale,height:(.86+.09*(i%4))*scale,tint:["#f7f2e4","#e8f1d9","#ffffff","#dce6d1"][i%4]};
 });
}
