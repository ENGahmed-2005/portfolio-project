/** Seamless original neutral multiplier tiles; no downloaded textures.
 * UV u is the transverse direction for wood and v runs along its grain. */
export const HARBOR_TILE_SIZE=128;
export type HarborFinishKind="limestone"|"cedar";
const wrap=(n:number,m:number)=>(n%m+m)%m;
const fade=(a:number)=>a*a*(3-2*a);
const clamp=(n:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,n));
function hash(x:number,y:number,seed:number){
 let h=(Math.imul(x+97,0x45d9f3b)^Math.imul(y+137,0x27d4eb2d)^Math.imul(seed,0x9e3779b1))>>>0;
 h=Math.imul(h^(h>>>16),0x45d9f3b);h=Math.imul(h^(h>>>16),0x45d9f3b);return ((h^(h>>>16))>>>0)/4294967295;
}
function noise(u:number,v:number,nx:number,ny:number,seed:number){
 const x=u*nx,y=v*ny,i=Math.floor(x),j=Math.floor(y),a=fade(x-i),b=fade(y-j);
 const h=(xx:number,yy:number)=>hash(wrap(xx,nx),wrap(yy,ny),seed);
 return (h(i,j)*(1-a)+h(i+1,j)*a)*(1-b)+(h(i,j+1)*(1-a)+h(i+1,j+1)*a)*b;
}
export function harborFinishSample(kind:HarborFinishKind,u:number,v:number){
 const grain=hash(wrap(Math.floor(u*HARBOR_TILE_SIZE+1e-8),HARBOR_TILE_SIZE),wrap(Math.floor(v*HARBOR_TILE_SIZE+1e-8),HARBOR_TILE_SIZE),39);
 let value:number;
 if(kind==="limestone"){
  const broad=noise(u,v,4,5,11),mottle=noise(u,v,18,19,23),fine=noise(u,v,49,44,71);
  const vein=Math.pow(Math.abs(Math.sin(Math.PI*2*(v*3+u+noise(u,v,4,5,19)*.43))),18);
  value=.91+(broad-.5)*.13+(mottle-.5)*.16+(fine-.5)*.11+(grain-.5)*.08-vein*.035-(grain<.022?.09:0);
 }else{
  const warp=noise(u,v,5,3,91),grainLine=Math.sin(Math.PI*2*(u*11+warp*.42)),grainFine=noise(u,v,45,4,8),broad=noise(u,v,7,2,53);
  value=.89+(broad-.5)*.17+(grainFine-.5)*.15+grainLine*.055+(grain-.5)*.038;
 }
 return Math.round(clamp(value,.57,1)*255);
}
export function makeHarborFinishTile(kind:HarborFinishKind){
 const rgba=new Uint8Array(HARBOR_TILE_SIZE*HARBOR_TILE_SIZE*4);
 for(let y=0;y<HARBOR_TILE_SIZE;y++)for(let x=0;x<HARBOR_TILE_SIZE;x++){
  const c=harborFinishSample(kind,(x+.5)/HARBOR_TILE_SIZE,(y+.5)/HARBOR_TILE_SIZE),i=(y*HARBOR_TILE_SIZE+x)*4;
  rgba[i]=c;rgba[i+1]=c;rgba[i+2]=c;rgba[i+3]=255;
 }
 return rgba;
}
