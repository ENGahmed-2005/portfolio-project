import * as T from "three";
import {stitchAvatarMonogram} from "./cityAvatarMonogram";
/** The existing licensed anatomical mesh and CC0 albedo are preserved. These
 * original generated micro-surface maps add restrained diffuse/normal detail
 * only in HD, without a new download or any photo projection. */
export const CHARACTER_DETAIL_SIZE=256;
const clamp=(v:number,min:number,max:number)=>Math.max(min,Math.min(max,v));
export function makeSkinMicroNormal(size=CHARACTER_DETAIL_SIZE){
 const noise=new Float32Array(size*size);let seed=43117;
 for(let i=0;i<noise.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;noise[i]=seed/4294967296-.5}
 const h=(x:number,y:number)=>noise[((y+size)%size)*size+(x+size)%size];
 const result=new Uint8Array(size*size*4);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const dx=(h(x+1,y)-h(x-1,y))*.16,dy=(h(x,y+1)-h(x,y-1))*.16;
  const l=Math.hypot(dx,dy,1),i=(y*size+x)*4;
  result[i]=Math.round((.5-dx/l*.5)*255);result[i+1]=Math.round((.5-dy/l*.5)*255);result[i+2]=Math.round((.5+.5/l)*255);result[i+3]=255;
 }
 return result;
}
/** The resident CC0 garment has separate shirt islands. Preserve every
 * pixel of the denim/shoes/other islands rather than tinting the whole atlas. */
export function tintResidentWardrobe(source:Uint8ClampedArray,width:number,height:number,shirt:readonly [number,number,number]){
 if(source.length!==width*height*4)throw Error("Invalid resident garment atlas");
 const out=new Uint8ClampedArray(source);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const u=(x+.5)/width,v=(y+.5)/height;
  if(!((u<.356&&v>.318)||(u>.713&&v>.196)))continue;
  const i=(y*width+x)*4,l=.2126*source[i]+.7152*source[i+1]+.0722*source[i+2];
  // Retain folds, buttons, seams and fiber variations from the CC0 map.
  // Palette luminance is adjusted against the original cloth midtone.
  const shade=clamp(l/116,.32,1.75);
  for(let c=0;c<3;c++)out[i+c]=clamp(shirt[c]*shade,0,255);
 }
 return out;
}
export function createCharacterSurface(){
 let skin:T.DataTexture|null=null;
 const wardrobes=new Map<string,T.CanvasTexture>();
 function apply(root:T.Object3D,enabled=true){
  root.traverse(o=>{
   if(!(o instanceof T.Mesh))return;
   for(const mat of Array.isArray(o.material)?o.material:[o.material]){
    if(!(mat instanceof T.MeshStandardMaterial))continue;
    if(mat.name==="Original layered dark hair"){
     // The Blender RGB multiply on the sculpted ribbon locks is not exported
     // by glTF; the asset only contains pale vertex shade factors. Restore
     // the authored linear dark-pigment multiplier instead of white flecks.
     mat.color.setRGB(.031,.021,.015);mat.roughness=.94;
    }else if(mat.name==="CC0 textured short hair"&&enabled){
     mat.roughness=.90;if(mat instanceof T.MeshPhysicalMaterial)mat.specularIntensity=.13;
    }else if(mat.name==="AMK sculpt skin"){
     if(!enabled){if(mat.normalMap===skin){mat.normalMap=null;mat.normalScale.set(1,1);mat.roughness=.61;mat.needsUpdate=true}continue}
     if(!skin){
      skin=new T.DataTexture(makeSkinMicroNormal(),CHARACTER_DETAIL_SIZE,CHARACTER_DETAIL_SIZE,T.RGBAFormat);
      skin.name="AMK original HD skin micro-normal";skin.colorSpace=T.NoColorSpace;
      skin.flipY=false;skin.magFilter=T.LinearFilter;skin.minFilter=T.LinearMipmapLinearFilter;skin.generateMipmaps=true;skin.needsUpdate=true;
     }
     mat.normalMap=skin;mat.normalScale.set(.52,.52);mat.roughness=.68;mat.needsUpdate=true;
    }else if(mat.name.startsWith("CC0 ")&&mat.name.endsWith("collared shirt and jeans")&&mat.normalMap){
     mat.normalScale.setScalar(enabled?.76:.50);mat.roughness=enabled?.88:.82;mat.needsUpdate=true;
    }
   }
  });
 }
 /** Called only for the real player, never resident wardrobe clones. */
 function brandPlayer(root:T.Object3D){
  let applied=false;
  root.traverse(o=>{
   if(!(o instanceof T.Mesh))return;
   for(const mat of Array.isArray(o.material)?o.material:[o.material]){
    if(!(mat instanceof T.MeshStandardMaterial)||mat.name!=="CC0 navy collared shirt and jeans"||!mat.map?.image)continue;
    const tex=mat.map;if(tex.name==="AMK original garment embroidery"){applied=true;continue}
    try{
     const img=tex.image as CanvasImageSource & {width:number;height:number};if(img.width!==1024||img.height!==1024)return;
     const canvas=document.createElement("canvas");canvas.width=img.width;canvas.height=img.height;
     const ctx=canvas.getContext("2d",{willReadFrequently:true});if(!ctx)return;
     ctx.drawImage(img,0,0);const pixels=ctx.getImageData(0,0,img.width,img.height);
     pixels.data.set(stitchAvatarMonogram(pixels.data,img.width,img.height));ctx.putImageData(pixels,0,0);
     const next:T.Texture=new T.CanvasTexture(canvas);next.copy(tex);next.source=new T.Source(canvas);next.name="AMK original garment embroidery";next.needsUpdate=true;
     mat.map=next;mat.needsUpdate=true;tex.dispose();applied=true;
    }catch{/* Original licensed garment remains available if canvas fails. */}
   }
  });
  return applied;
 }
 function wardrobe(mat:T.MeshStandardMaterial,shirt:string){
  const tex=mat.map;if(!tex||!tex.image)return false;
  const key=shirt;const cached=wardrobes.get(key);
  if(cached){mat.map=cached;mat.color.set("white");mat.needsUpdate=true;return true}
  try{
   const img=tex.image as CanvasImageSource & {width:number;height:number};const w=img.width,h=img.height;
   if(!w||!h||w>1024||h>1024)return false;
   const canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;
   const ctx=canvas.getContext("2d",{willReadFrequently:true});if(!ctx)return false;
   ctx.drawImage(img,0,0,w,h);const pixels=ctx.getImageData(0,0,w,h);
   const rgb=new T.Color(shirt).getHexString();const channel=(i:number)=>parseInt(rgb.slice(i,i+2),16);
   pixels.data.set(tintResidentWardrobe(pixels.data,w,h,[channel(0),channel(2),channel(4)]));ctx.putImageData(pixels,0,0);
   const next=new T.CanvasTexture(canvas);next.name="Resident garment / "+shirt;next.colorSpace=tex.colorSpace;next.flipY=tex.flipY;
   next.wrapS=tex.wrapS;next.wrapT=tex.wrapT;next.magFilter=tex.magFilter;next.minFilter=tex.minFilter;next.anisotropy=tex.anisotropy;
   next.offset.copy(tex.offset);next.repeat.copy(tex.repeat);next.rotation=tex.rotation;next.center.copy(tex.center);
   wardrobes.set(key,next);mat.map=next;mat.color.set("white");mat.needsUpdate=true;return true;
  }catch{return false}
 }
 function releaseWardrobe(shirt:string){const texture=wardrobes.get(shirt);if(texture){texture.dispose();wardrobes.delete(shirt)}}
 function dispose(){skin?.dispose();for(const tex of wardrobes.values())tex.dispose();wardrobes.clear()}
 return {apply,brandPlayer,wardrobe,releaseWardrobe,dispose,stats:()=>({skin:skin!==null,wardrobes:wardrobes.size})};
}
