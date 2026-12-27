/** Procedural, periodic original interior finish. Generated only on room entry.
 * No source photographs, third-party texture files, or network requests. */
export type RoomSurfaceKind="wood"|"ceramic"|"concrete"|"limestone";
export function roomSurfaceKind(layout:string):RoomSurfaceKind{
 switch(layout){
  case "home":case "library":case "studio":case "contact":return "wood";
  case "school":case "shop":case "cafe":return "ceramic";
  case "workshop":return "concrete";
  default:return "limestone";
 }
}
const fract=(n:number)=>n-Math.floor(n);
const edge=(v:number)=>{const f=fract(v);return Math.min(f,1-f)};
const tau=Math.PI*2;
function hash(x:number,y:number,n:number){
 x=((x%n)+n)%n;y=((y%n)+n)%n;
 let h=(Math.imul(x+91,73856093)^Math.imul(y+33,19349663)^Math.imul(n,83492791))>>>0;
 h=Math.imul(h^(h>>>16),2246822507)>>>0;return ((h^(h>>>13))>>>0)/4294967295;
}
function noise(u:number,v:number,n:number){
 const x=u*n,y=v*n,ix=Math.floor(x),iy=Math.floor(y),dx=fract(x),dy=fract(y),a=dx*dx*(3-2*dx),b=dy*dy*(3-2*dy);
 const a0=hash(ix,iy,n),a1=hash(ix+1,iy,n),b0=hash(ix,iy+1,n),b1=hash(ix+1,iy+1,n);
 return (a0+(a1-a0)*a)*(1-b)+(b0+(b1-b0)*a)*b;
}
const clamp=(v:number)=>Math.round(Math.max(0,Math.min(255,v)));
export function roomSurfaceSample(kind:RoomSurfaceKind,u:number,v:number){
 u=fract(u);v=fract(v);
 const coarse=noise(u,v,5)-.5,grain=noise(u,v,32)-.5;
 if(kind==="wood"){
  const row=Math.floor(u*8),stagger=(row%2)*.5,end=v*2+stagger;
  const seam=Math.min(edge(u*8)*.5,edge(end)*.5);
  const tone=(hash(row,Math.floor(end)%2,8)-.5)*14;
  const streak=Math.sin(tau*(u*41+.48*Math.sin(tau*v)+.20*Math.sin(tau*v*3)))+Math.sin(tau*(u*73+.23*Math.sin(tau*v*2)));
  const gap=seam<.026?Math.max(0,seam/.026):1;
  return clamp((242+tone+coarse*16+grain*5+streak*3.8)*(.67+.33*gap));
 }
 if(kind==="ceramic"){
  const seam=Math.min(edge(u*4),edge(v*4));
  const tone=(hash(Math.floor(u*4),Math.floor(v*4),4)-.5)*12;
  return clamp((245+tone+coarse*8+grain*7)*(.64+.36*Math.min(1,seam/.035)));
 }
 if(kind==="concrete"){
  const seam=Math.min(edge(u),edge(v));
  return clamp((235+coarse*30+grain*17)*(.83+.17*Math.min(1,seam/.018)));
 }
 const seam=Math.min(edge(u*2),edge(v*2));
 return clamp((240+coarse*23+grain*10+Math.sin(tau*(u*5+v*3+.5*coarse))*4)*(.73+.27*Math.min(1,seam/.025)));
}
export function roomSurfacePixels(kind:RoomSurfaceKind,size=128){
 if(!Number.isInteger(size)||size<32||size>256)throw Error("Invalid room surface size");
 const data=new Uint8Array(size*size*4);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const q=roomSurfaceSample(kind,x/size,y/size),i=(y*size+x)*4;
  data[i]=q;data[i+1]=q;data[i+2]=q;data[i+3]=255;
 }
 return data;
}
export function roomRunnerPixels(size=128){
 if(!Number.isInteger(size)||size<32||size>256)throw Error("Invalid room runner size");
 const data=new Uint8Array(size*size*4);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=x/size,v=y/size;
  const line=(Math.sin(tau*u*32)*Math.sin(tau*v*32)),weave=(noise(u,v,35)-.5);
  const q=clamp(235+line*9+weave*16+(x%2===y%2?4:-4));
  const i=(y*size+x)*4;data[i]=q;data[i+1]=q;data[i+2]=q;data[i+3]=255;
 }
 return data;
}
