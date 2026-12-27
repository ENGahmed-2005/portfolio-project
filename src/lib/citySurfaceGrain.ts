/** Original small, seamless material tiles for a fictional coastal world.
 * No external asset or world-coordinate identification. The tiles provide
 * tonal detail only; geometry, road markings and collision never change.
 */
export const SURFACE_SIZE=128;
export type SurfaceKind="asphalt"|"sand"|"pavement";
const wrap=(n:number,m:number)=>(n%m+m)%m;
const clamp=(v:number,lo:number,hi:number)=>Math.min(hi,Math.max(lo,v));
function hash(x:number,y:number,seed:number){
 let h=(Math.imul(x+137,0x45d9f3b)^Math.imul(y+89,0x27d4eb2d)^Math.imul(seed,0x9e3779b1))>>>0;
 h=Math.imul(h^(h>>>16),0x45d9f3b);
 h=Math.imul(h^(h>>>16),0x45d9f3b);
 return ((h^(h>>>16))>>>0)/4294967295;
}
const fade=(v:number)=>v*v*(3-2*v);
function noise(u:number,v:number,nx:number,ny:number,seed:number){
 const x=u*nx,y=v*ny,ix=Math.floor(x),iy=Math.floor(y),a=fade(x-ix),b=fade(y-iy);
 const h=(xx:number,yy:number)=>hash(wrap(xx,nx),wrap(yy,ny),seed);
 return (h(ix,iy)*(1-a)+h(ix+1,iy)*a)*(1-b)+(h(ix,iy+1)*(1-a)+h(ix+1,iy+1)*a)*b;
}
/** RGB byte values. Asphalt is sRGB; sand is a linear neutral multiplier
 * on the existing wet/dry vertex colours, not a replacement for them. */
export function surfaceSample(kind:SurfaceKind,u:number,v:number):readonly[number,number,number]{
 const grain=hash(wrap(Math.floor(u*SURFACE_SIZE+1e-8),SURFACE_SIZE),wrap(Math.floor(v*SURFACE_SIZE+1e-8),SURFACE_SIZE),kind==="sand"?79:kind==="pavement"?311:77);
 const broad=noise(u,v,4,4,7),coarse=noise(u,v,9,10,19),medium=noise(u,v,27,29,31);
 if(kind==="asphalt"){
   const fleck=grain>.95?10:grain<.045?-8:0;
   const tone=83+(broad-.5)*17+(coarse-.5)*25+(medium-.5)*34+(grain-.5)*34+fleck;
   return [Math.round(clamp(tone-3,43,130)),Math.round(clamp(tone+1,43,130)),Math.round(clamp(tone,43,130))];
 }
 if(kind==="pavement"){
   // Broad weathered pale concrete variations, micro aggregate and fine
   // dust spots. A linear neutral multiplier retains the existing sand-coloured ground.
   const stain=noise(u,v,6,7,287),aggregate=grain>.93?5:grain<.055?-13:0;
   const multiplier=clamp(.935+(broad-.5)*.075+(coarse-.5)*.071+(medium-.5)*.105+(grain-.5)*.064-(Math.max(0,.38-stain))*.12+aggregate/255,.77,1);
   const c=Math.round(multiplier*255);return [c,c,c];
 }
 // Wind ripples break gently into smaller patches; periodic integer wave
 // counts and wrapped warping avoid prominent straight repeating seams.
 const warp=noise(u,v,5,6,53),ripple=Math.sin(2*Math.PI*(u*9+v*2+.8*warp));
 const multiplier=clamp(.86+(broad-.5)*.15+(coarse-.5)*.16+(medium-.5)*.12+(grain-.5)*.14+ripple*(.013+.025*warp),.61,1);
 const c=Math.round(multiplier*255);
 return [c,c,c];
}
export function makeSurfaceTile(kind:SurfaceKind){
 const rgba=new Uint8Array(SURFACE_SIZE*SURFACE_SIZE*4);
 for(let y=0;y<SURFACE_SIZE;y++)for(let x=0;x<SURFACE_SIZE;x++){
   const c=surfaceSample(kind,(x+.5)/SURFACE_SIZE,(y+.5)/SURFACE_SIZE),i=(y*SURFACE_SIZE+x)*4;
   rgba[i]=c[0];rgba[i+1]=c[1];rgba[i+2]=c[2];rgba[i+3]=255;
 }
 return rgba;
}

/** Finite periodic height gradients make a very restrained HD normal map,
 * not a new terrain height or collision field. */
export function makePavementNormalTile(){
 const colour=makeSurfaceTile("pavement"),rgba=new Uint8Array(colour.length);
 const h=(x:number,y:number)=>colour[(wrap(y,SURFACE_SIZE)*SURFACE_SIZE+wrap(x,SURFACE_SIZE))*4]/255;
 for(let y=0;y<SURFACE_SIZE;y++)for(let x=0;x<SURFACE_SIZE;x++){
  const dx=(h(x+1,y)-h(x-1,y))*1.75,dy=(h(x,y+1)-h(x,y-1))*1.75,l=Math.hypot(dx,dy,1),i=(y*SURFACE_SIZE+x)*4;
  rgba[i]=Math.round((.5-dx/l*.5)*255);rgba[i+1]=Math.round((.5-dy/l*.5)*255);rgba[i+2]=Math.round((.5+.5/l)*255);rgba[i+3]=255;
 }
 return rgba;
}
