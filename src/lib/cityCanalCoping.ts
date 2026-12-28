/** Visual-only coping intervals. Keep the original deck width and water
 * geometry clear of decorative bank stone at every existing road crossing. */
export type CopingInterval={x0:number;x1:number};
export function canalCopingSegments(
 channel:{z:number;width:number},
 limits:{minX:number;maxX:number},
 bridges:readonly number[],
 coastX:(z:number)=>number,
 edge:-1|1,
):CopingInterval[]{
 const z=channel.z+edge*channel.width/2, margin=.23;
 const openings=bridges.map(x=>{
  const half=x===0?6:2.75;
  const coast=x===-106?coastX(z):x,coastHalf=x===-106?2.85:half;
  return {x0:Math.max(limits.minX,Math.min(x-half,coast-coastHalf)-margin),x1:Math.min(limits.maxX,Math.max(x+half,coast+coastHalf)+margin)};
 }).filter(g=>g.x1>g.x0).sort((a,b)=>a.x0-b.x0);
 const result:CopingInterval[]=[];let cursor=limits.minX;
 for(const gap of openings){
  if(gap.x0>cursor+.001)result.push({x0:cursor,x1:gap.x0});
  cursor=Math.max(cursor,gap.x1);
 }
 if(limits.maxX>cursor+.001)result.push({x0:cursor,x1:limits.maxX});
 return result;
}
export const COPING_TEXTURE_WIDTH=256,COPING_TEXTURE_HEIGHT=64;
/** Original tiny limestone atlas: damp side at the bottom, dry textured top.
 * The repeating mortar seams meet at the UV wrap; no remote asset. */
export function canalCopingPixels(){
 const w=COPING_TEXTURE_WIDTH,h=COPING_TEXTURE_HEIGHT,rgba=new Uint8Array(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const grain=((Math.imul(x+17,73856093)^Math.imul(y+51,19349663))>>>0)%13-6;
  const seam=Math.min(x%128,127-x%128);
  const mortar=seam<2;
  const damp=y<32?Math.max(0,1-y/27):0;
  const base=y<32?[191,176,149]:[214,201,175];
  const shift=(x<128?3:-3)+grain+(mortar?-27:0);
  const i=(y*w+x)*4;rgba[i]=base[0]+shift-damp*47;rgba[i+1]=base[1]+shift-damp*31;rgba[i+2]=base[2]+shift-damp*12;rgba[i+3]=255;
 }
 return rgba;
}
