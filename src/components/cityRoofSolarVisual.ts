import * as T from "three";
import {roofSolar} from "@/lib/cityRoofSolar";
/** Distinct original fixed rooftop PV details, with low profile brackets.
 * No made-up power meter, interaction or change to building footprint. */
export function addCityRoofSolar(scene:T.Object3D){
 const c=document.createElement("canvas");c.width=64;c.height=96;const g=c.getContext("2d")!;
 g.fillStyle="#aeb8b8";g.fillRect(0,0,64,96);
 g.fillStyle="#21374c";g.fillRect(2,2,60,92);
 const grad=g.createLinearGradient(0,0,64,96);grad.addColorStop(0,"#3e6277");grad.addColorStop(.5,"#263d55");grad.addColorStop(1,"#40566b");
 g.fillStyle=grad;g.fillRect(4,4,56,88);g.strokeStyle="#879ba6";g.lineWidth=.65;
 for(let x=4;x<=60;x+=9.33){g.beginPath();g.moveTo(x,4);g.lineTo(x,92);g.stroke()}
 for(let y=4;y<=92;y+=8.8){g.beginPath();g.moveTo(4,y);g.lineTo(60,y);g.stroke()}
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;map.anisotropy=2;
 const count=roofSolar.reduce((n,p)=>n+p.panelCount,0),unit=new T.BoxGeometry(1,1,1),plane=new T.PlaneGeometry(1,1);
 const frames=new T.InstancedMesh(unit,new T.MeshStandardMaterial({color:"#9dadaf",roughness:.67,metalness:.25}),count+roofSolar.length*4);
 const surfaces=new T.InstancedMesh(plane,new T.MeshStandardMaterial({map,roughness:.42,metalness:.12}),count);
 const dummy=new T.Object3D();
 const put=(o:T.InstancedMesh,i:number,x:number,y:number,z:number,sx:number,sy:number,sz:number,rx=0)=>{dummy.position.set(x,y,z);dummy.scale.set(sx,sy,sz);dummy.rotation.set(rx,0,0);dummy.updateMatrix();o.setMatrixAt(i,dummy.matrix)};
 let i=0,j=count;
 for(const p of roofSolar){
  const panelW=p.w/p.panelCount-.045,d=p.d,roof=.115+p.building.h+.18;
  for(let k=0;k<p.panelCount;k++,i++){
   const x=p.x-p.w/2+(k+.5)*p.w/p.panelCount;
   put(frames,i,x,p.y,p.z,panelW,.05,d,p.tilt);
   put(surfaces,i,x,p.y+.031*Math.cos(p.tilt),p.z+.031*Math.sin(p.tilt),panelW,d,1,-Math.PI/2+p.tilt);
  }
  for(const sx of [-1,1])for(const sz of [-1,1]){
   const dz=sz*d*.34,top=p.y-Math.tan(p.tilt)*dz-.025,h=Math.max(.07,top-roof);
   put(frames,j++,p.x+sx*p.w*.34,roof+h/2,p.z+dz,.065,h,.09);
  }
 }
 frames.name="Ordinary rooftop PV support frames";surfaces.name="Original rooftop PV cell surfaces";
 for(const o of [frames,surfaces]){o.computeBoundingSphere();o.castShadow=false;o.receiveShadow=true;scene.add(o)}
 return {textures:[map],arrays:roofSolar.length,panels:count,triangles:(count+roofSolar.length*4)*12+count*2};
}
