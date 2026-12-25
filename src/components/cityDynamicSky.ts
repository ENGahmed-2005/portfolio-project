import * as T from "three";
import {paintCoastalClouds} from "@/lib/citySkyClouds";
import {cityLightProfiles,type CityLightMode} from "@/lib/cityLighting";
/** Original low-resolution, local equirectangular sky. No photography,
 * downloaded texture, image generator, or post-process is involved. */
export function createCityDynamicSky(mode:Exclude<CityLightMode,"morning">){
 const profile=cityLightProfiles[mode],c=document.createElement("canvas");c.width=768;c.height=384;const g=c.getContext("2d")!;
 const grad=g.createLinearGradient(0,0,0,c.height);for(const [at,color] of profile.skyStops)grad.addColorStop(at,color);
 g.fillStyle=grad;g.fillRect(0,0,c.width,c.height);
 if(mode==="sunset")paintCoastalClouds(g,c.width,c.height,"sunset");
 const dir=new T.Vector3(...profile.direction).normalize();
 const u=(Math.atan2(dir.z,dir.x)/(2*Math.PI)+.5)*c.width,v=(.5-Math.asin(dir.y)/Math.PI)*c.height;
 // Broad low horizon haze, stylized thin wisps. Deterministic, not a real sky photo.
 let seed=691;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 for(let j=0;j<11;j++){
  const y=c.height*(.31+rand()*.19),x=rand()*c.width,r=45+rand()*120,h=2+rand()*5;
  for(const shift of [-c.width,0,c.width]){
   g.save();g.translate(x+shift,y);g.scale(r,h);const haze=g.createRadialGradient(0,0,0,0,0,1);haze.addColorStop(0,mode==="sunset"?"#ffe0bc24":"#c2d7ff0b");haze.addColorStop(1,"#00000000");g.fillStyle=haze;g.fillRect(-1,-1,2,2);g.restore()
  }
 }
 for(const shift of [-c.width,0,c.width]){
  const x=u+shift,r=mode==="sunset"?104:43,halo=g.createRadialGradient(x,v,0,x,v,r);
  halo.addColorStop(0,mode==="sunset"?"#fff2c7e8":"#e2edff8c");halo.addColorStop(.12,mode==="sunset"?"#ffd5a0a0":"#b8d3ff65");halo.addColorStop(1,"#ffffff00");g.fillStyle=halo;g.fillRect(x-r,v-r,r*2,r*2);
  g.beginPath();g.arc(x,v,mode==="sunset"?5.7:4.2,0,2*Math.PI);g.fillStyle=mode==="sunset"?"#fff1c5":"#e8efff";g.fill()
 }
 if(mode==="night")for(let i=0;i<100;i++){const x=rand()*c.width,y=rand()*c.height*.37;if(Math.hypot(x-u,y-v)<18)continue;g.fillStyle=i%5?"#dce5f85c":"#eef2ffe0";g.fillRect(x,y,i%5?1:1.5,i%5?1:1.5)}
 const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;texture.mapping=T.EquirectangularReflectionMapping;
 return texture
}
