import * as T from "three";
export type TrafficLightMode="morning"|"sunset"|"night";
/** Original bounded lighting; real behavioral state is provided by traffic.
 * Road glow is a cheap local blended patch, not a dynamic spotlight. */
export function trafficLighting(mode:TrafficLightMode,yielding:boolean,high:boolean){
 const night=mode==="night",dusk=mode==="sunset";
 return {front:night?2.4:dusk?.82:.16,rear:yielding?(night?2.4:1.55):night?.65:dusk?.32:.12,
  beam:high?(night?.46:dusk?.21:0):0};
}
/** Locally authored tapered headlamp footprint. Texture alpha fades across
 * edges and distance; no external image, no camera-specific reflection. */
export function createTrafficBeamTexture(){
 const width=64,height=128,pixels=new Uint8Array(width*height*4);
 const smooth=(a:number,b:number,x:number)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const t=1-y/(height-1),u=Math.abs((x/(width-1)-.5)*2),span=.24+.70*t;
  const edge=1-smooth(span*.52,span,u);
  const glow=smooth(0,.12,t)*(1-smooth(.26,1,t))*(.95-.31*t)*edge;
  const i=(y*width+x)*4;pixels[i]=255;pixels[i+1]=255;pixels[i+2]=255;pixels[i+3]=Math.round(glow*220);
 }
 const texture=new T.DataTexture(pixels,width,height);texture.colorSpace=T.SRGBColorSpace;texture.needsUpdate=true;
 texture.wrapS=texture.wrapT=T.ClampToEdgeWrapping;texture.minFilter=T.LinearFilter;texture.magFilter=T.LinearFilter;
 return texture;
}
