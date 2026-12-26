import * as T from "three";
import type {CityLightMode} from "@/lib/cityLighting";
/** Locally drawn overcast sky; no network media or live weather request. */
export function createWeatherSky(mode:CityLightMode){
 const c=document.createElement("canvas");c.width=768;c.height=384;const g=c.getContext("2d")!;
 const colors=mode==="night"?["#1b293b","#35465b","#374b63"]:mode==="sunset"?["#7b8795","#a7a3a2","#b6a79d"]:["#859aa8","#b9c5c8","#d3d6d2"];
 const grad=g.createLinearGradient(0,0,0,c.height);grad.addColorStop(0,colors[0]);grad.addColorStop(.48,colors[1]);grad.addColorStop(1,colors[2]);g.fillStyle=grad;g.fillRect(0,0,c.width,c.height);
 let seed=484;const r=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 for(let i=0;i<25;i++){const x=r()*c.width,y=(.06+r()*.36)*c.height,rx=60+130*r(),ry=12+22*r();for(const off of [-c.width,0,c.width]){g.save();g.translate(x+off,y);g.scale(rx,ry);const a=g.createRadialGradient(0,0,0,0,0,1);a.addColorStop(0,mode==="night"?"#717d9029":"#dae2e157");a.addColorStop(1,"#ffffff00");g.fillStyle=a;g.fillRect(-1,-1,2,2);g.restore()}}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.mapping=T.EquirectangularReflectionMapping;return t;
}
/** A single tiny geometry draw for deterministic local light rain. */
export function addCityRain(scene:T.Object3D){
 const count=224,positions=new Float32Array(count*6);
 const geometry=new T.BufferGeometry();geometry.setAttribute("position",new T.BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage));
 const material=new T.LineBasicMaterial({color:"#c1d9e8",opacity:.55,transparent:true,depthWrite:false,toneMapped:false});
 const lines=new T.LineSegments(geometry,material);lines.name="AMK local weather rain";lines.frustumCulled=false;lines.visible=false;scene.add(lines);
 let seed=224,phase=0,last=0;const r=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const drops=Array.from({length:count},()=>({x:r()*25-12.5,z:r()*25-12.5,offset:r()*17,v:6+r()*4,len:.32+r()*.37}));
 function update(x:number,y:number,z:number,now:number,show:boolean,freeze:boolean,high:boolean){
  const visible=show&&!freeze;lines.visible=visible;const dt=Math.min(.12,Math.max(0,(now-(last||now))/1000));last=now;
  if(!visible)return 0;phase+=dt;
  const active=high?count:120;
  for(let i=0;i<active;i++){const d=drops[i],py=((d.offset-phase*d.v)%17+17)%17;
   const px=x+d.x+(17-py)*.065,pz=z+d.z;const j=i*6;positions[j]=px;positions[j+1]=y+py;positions[j+2]=pz;positions[j+3]=px+.055;positions[j+4]=y+py-d.len;positions[j+5]=pz+.02}
  geometry.setDrawRange(0,active*2);geometry.getAttribute("position").needsUpdate=true;return active;
 }
 return {update,phase:()=>phase};
}
