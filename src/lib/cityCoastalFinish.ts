/** Original seamless, physically scaled surface maps used by the HD coastal
 * strip and pier. No photo, external resource, extra mesh or collision. */
export type CoastalFinishKind="pavers"|"pier";
export const COAST_FINISH_SIZE=256;
export const coastalFinishMeters:Record<CoastalFinishKind,number>={pavers:2.56,pier:4.8};
const wrap=(n:number,m:number)=>(n%m+m)%m;
const clamp=(v:number,lo:number,hi:number)=>Math.min(hi,Math.max(lo,v));
const smooth=(a:number)=>{a=clamp(a,0,1);return a*a*(3-2*a)};
function hash(x:number,y:number,seed:number){
 let h=(Math.imul(x+481,0x45d9f3b)^Math.imul(y+738,0x27d4eb2d)^Math.imul(seed,0x9e3779b1))>>>0;
 h=Math.imul(h^(h>>>16),0x45d9f3b);h=Math.imul(h^(h>>>16),0x45d9f3b);return ((h^(h>>>16))>>>0)/4294967295;
}
function noise(u:number,v:number,scale:number,seed:number){
 const x=u*scale,y=v*scale,i=Math.floor(x),j=Math.floor(y),a=smooth(x-i),b=smooth(y-j);
 const h=(x:number,y:number)=>hash(wrap(x,scale),wrap(y,scale),seed);
 return ((1-a)*h(i,j)+a*h(i+1,j))*(1-b)+((1-a)*h(i,j+1)+a*h(i+1,j+1))*b;
}
export function coastalFinishSample(kind:CoastalFinishKind,u:number,v:number){
 u=wrap(u,1);v=wrap(v,1);
 const rows=kind==="pavers"?4:2,columns=kind==="pavers"?4:2;
 const row=Math.floor(v*rows),s=u*columns+(kind==="pavers"&&row%2?.5:0),column=wrap(Math.floor(s),columns);
 const px=wrap(s,1),py=wrap(v*rows,1),dist=Math.min(px,1-px,py,1-py);
 const joint=kind==="pavers"?.018:.009,edge=smooth((dist-joint)/(kind==="pavers"?.024:.013));
 const variation=(hash(column,row,91)-.5)*(kind==="pavers"?.145:.075);
 const broad=(noise(u,v,7,38)-.5)*.075,grain=(noise(u,v,64,164)-.5)*.047,fine=(noise(u,v,112,181)-.5)*.028;
 const stains=Math.max(0,noise(u,v,9,43)-.65)*.19;
 const albedo=clamp((kind==="pavers"?.93:.91)+variation+broad+grain+fine-stains-(1-edge)*(kind==="pavers"?.22:.15),.55,1);
 // Height is continuous across the seam and never creates a mesh step.
 const height=edge*.058+grain*.055+broad*.035+fine*.029;
 return {albedo,height};
}
export function makeCoastalFinish(kind:CoastalFinishKind,size=COAST_FINISH_SIZE){
 if(!Number.isInteger(size)||size<64||size>512)throw Error("Invalid coastal tile size");
 const color=new Uint8Array(size*size*4),normal=new Uint8Array(color.length),height=new Float32Array(size*size);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const s=coastalFinishSample(kind,(x+.5)/size,(y+.5)/size),i=y*size+x,k=i*4;
  height[i]=s.height;const a=Math.round(s.albedo*255);color[k]=a;color[k+1]=a;color[k+2]=a;color[k+3]=255;
 }
 const h=(x:number,y:number)=>height[wrap(y,size)*size+wrap(x,size)];
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const dx=(h(x+1,y)-h(x-1,y))*9.5,dy=(h(x,y+1)-h(x,y-1))*9.5,l=Math.hypot(dx,dy,1),i=(y*size+x)*4;
  normal[i]=Math.round((.5-.5*dx/l)*255);// Image rows run downward, while TextureLoader flips them for OpenGL UV.
  normal[i+1]=Math.round((.5+.5*dy/l)*255);normal[i+2]=Math.round((.5+.5/l)*255);normal[i+3]=255;
 }
 return {color,normal};
}
