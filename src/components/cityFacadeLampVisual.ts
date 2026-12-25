import * as T from "three";
import {facadeLamps,facadeLampLevel} from "@/lib/cityFacadeLamps";
import type {CityLightMode} from "@/lib/cityLighting";
/** Warm baked-look local glow, not real point lights or a path obstacle. */
export function addCityFacadeLamps(scene:T.Object3D){
 const unit=new T.BoxGeometry(1,1,1),pane=new T.PlaneGeometry(1,1);
 const housingMaterial=new T.MeshStandardMaterial({color:"#535b55",roughness:.78,metalness:.12});
 const lensMaterial=new T.MeshStandardMaterial({color:"#b7ab92",roughness:.8,emissive:"#ffd091",emissiveIntensity:0});
 const housing=new T.InstancedMesh(unit,housingMaterial,facadeLamps.length*3);
 const lens=new T.InstancedMesh(unit,lensMaterial,facadeLamps.length);
 const c=document.createElement("canvas");c.width=64;c.height=64;const g=c.getContext("2d")!;
 const gradient=g.createRadialGradient(32,32,0,32,32,32);gradient.addColorStop(0,"#ffe4adcf");gradient.addColorStop(.25,"#ffd38b95");gradient.addColorStop(.63,"#ffb86b36");gradient.addColorStop(1,"#ffb86b00");g.fillStyle=gradient;g.fillRect(0,0,64,64);
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.minFilter=T.LinearFilter;map.magFilter=T.LinearFilter;map.generateMipmaps=false;
 const wallMaterial=new T.MeshBasicMaterial({map,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false});
 const poolMaterial=wallMaterial.clone();
 const wall=new T.InstancedMesh(pane,wallMaterial,facadeLamps.length),pool=new T.InstancedMesh(pane,poolMaterial,facadeLamps.length);
 const dummy=new T.Object3D();
 function instance(o:T.InstancedMesh,i:number,x:number,y:number,z:number,w:number,h:number,d:number,rx=0){dummy.position.set(x,y,z);dummy.rotation.set(rx,0,0);dummy.scale.set(w,h,d);dummy.updateMatrix();o.setMatrixAt(i,dummy.matrix)}
 for(const [i,p] of facadeLamps.entries()){
  instance(housing,i*3,p.x,p.y,p.z+.047,.225,.34,.085);
  instance(housing,i*3+1,p.x,p.y+.17,p.z+.115,.30,.065,.22);
  instance(housing,i*3+2,p.x,p.y-.17,p.z+.115,.27,.05,.20);
  instance(lens,i,p.x,p.y,p.z+.117,.16,.22,.13);
  instance(wall,i,p.x,p.y-.42,p.z+.19,1.85,2.3,1);
  instance(pool,i,p.poolX,.139,p.poolZ,p.poolW,p.poolD,1,-Math.PI/2);
 }
 housing.name="Ordinary entry lantern housings";lens.name="Ordinary entry lantern glass";wall.name="Soft wall glow";pool.name="Warm ground pool";
 for(const obj of [housing,lens,wall,pool]){obj.computeBoundingSphere();obj.castShadow=false;scene.add(obj)}
 wall.renderOrder=2;pool.renderOrder=2;
 function setLightMode(mode:CityLightMode){
  const level=facadeLampLevel(mode);wall.visible=pool.visible=level>0;
  wallMaterial.opacity=level*.76;poolMaterial.opacity=level*.72;
  lensMaterial.emissiveIntensity=level*2.75;
 }
 setLightMode("morning");
 return {textures:[map],count:facadeLamps.length,fixtureTriangles:facadeLamps.length*4*12,glowTriangles:facadeLamps.length*4,setLightMode};
}
