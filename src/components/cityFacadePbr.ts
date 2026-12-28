import * as T from "three";
/** Original, local PBR relief: the café masks follow the painted 48 × 51.2 px
 * staggered brick layout exactly, and the glazing stays smooth. No downloads. */
const clamp=(n:number,a=0,b=1)=>Math.max(a,Math.min(b,n));
const unit=(x:number,y:number)=>{const v=Math.imul(x+173,0x45d9f3b)^Math.imul(y+971,0x119de1f3);return ((v^v>>>15)>>>0)/4294967295};
const wrap=(n:number,w:number)=>(n%w+w)%w;
export function cafeBrickMask(x:number,y:number){
 const row=Math.min(4,Math.floor(clamp(y,0,255.999)/51.2)),u=wrap(x-(row%2?24:0),48),v=y-row*51.2;
 // The original color atlas has 1.4/1.6px mortar edges and 45.8 × 48.4 faces.
 return clamp(Math.min(u-1.4,47.2-u,v-1.6,50-v)/2);
}
export type PbrPair={normal:T.DataTexture;roughness:T.DataTexture;bytes:number};
type Mode="cafe"|"stone";
export function facadePbrPixels(mode:Mode){
 const w=mode==="cafe"?512:128,h=128,normal=new Uint8Array(w*h*4),roughness=new Uint8Array(w*h*4),height=new Float32Array(w*h),rough=new Float32Array(w*h);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=y*w+x,n=unit(x,y);
  if(mode==="cafe"){
   if(x>=384){height[i]=0;rough[i]=.23+.07*y/h;continue}
   const m=cafeBrickMask(x*2+1,y*2+1),grain=.16*(n-.5)+.10*Math.sin(x*.43+y*.19);
   height[i]=m*(1+grain);rough[i]=clamp(.97-.13*m+.055*(n-.5),.77,1);
  }else{
   const u=2*Math.PI*x/w,v=2*Math.PI*y/h;
   // Integer-frequency grain is tileable at both seams; small pits soften the stone.
   const grain=.23*Math.sin(11*u+7*v)+.12*Math.cos(19*u-13*v)+.08*Math.sin(31*u+23*v)+.09*(n-.5);
   height[i]=grain;rough[i]=clamp(.89+.14*grain,.78,.98);
  }
 }
 const at=(x:number,y:number)=>mode==="stone"?height[wrap(y,h)*w+wrap(x,w)]:height[clamp(y,0,h-1)*w+clamp(x,0,383)];
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  // DataTexture starts at bottom-left; canvas color atlas starts at top-left.
  const i=((h-1-y)*w+x)*4,flat=mode==="cafe"&&x>=384;
  const nx=flat?0:-(at(x+1,y)-at(x-1,y))*.66,ny=flat?0:(at(x,y+1)-at(x,y-1))*.66;
  const len=Math.hypot(nx,ny,1),g=Math.round(rough[y*w+x]*255);
  normal.set([Math.round((nx/len*.5+.5)*255),Math.round((ny/len*.5+.5)*255),Math.round((.5/len+.5)*255),255],i);
  roughness.set([g,g,g,255],i);
 }
 return {w,h,normal,roughness};
}
export function makeFacadePbr(mode:Mode):PbrPair{
 const data=facadePbrPixels(mode);
 const make=(pixels:Uint8Array,label:string)=>{const t=new T.DataTexture(pixels,data.w,data.h,T.RGBAFormat);t.name=`AMK original ${mode} ${label}`;t.colorSpace=T.NoColorSpace;t.flipY=false;t.wrapS=t.wrapT=mode==="stone"?T.RepeatWrapping:T.ClampToEdgeWrapping;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.anisotropy=2;t.needsUpdate=true;return t};
 return {normal:make(data.normal,"normal"),roughness:make(data.roughness,"roughness"),bytes:data.normal.byteLength+data.roughness.byteLength};
}
/** Map untextured bevel/stone faces in world units. No geometry change. */
export function projectStoneUV(g:T.BufferGeometry){
 const p=g.getAttribute("position"),n=g.getAttribute("normal"),uv=new Float32Array(p.count*2),tile=.82;
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.abs(n.getX(i)),b=Math.abs(n.getY(i)),c=Math.abs(n.getZ(i));
  // Stable face-local tangent and orientation for opposite sides.
  if(a>=b&&a>=c){uv[i*2]=z*(n.getX(i)<0?1:-1)/tile;uv[i*2+1]=y/tile}
  else if(b>=c){uv[i*2]=x/tile;uv[i*2+1]=-z*(n.getY(i)>0?1:-1)/tile}
  else{uv[i*2]=x*(n.getZ(i)>0?1:-1)/tile;uv[i*2+1]=y/tile}
 }
 g.setAttribute("uv",new T.BufferAttribute(uv,2));
}
export function setFacadePbr(m:T.MeshStandardMaterial,p:PbrPair|null,baseRoughness:number,strength:number){
 const normal=p?.normal??null,roughness=p?.roughness??null;if(m.normalMap===normal&&m.roughnessMap===roughness)return;
 m.normalMap=normal;m.roughnessMap=roughness;m.roughness=p?1:baseRoughness;m.normalScale.set(strength,strength);m.needsUpdate=true;
}
