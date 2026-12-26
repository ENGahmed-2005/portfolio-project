import * as T from "three";
import {INTERIOR_ORIGIN,roomProfile,isLandmarkInterior,interiorObstacles,type InteriorId,type OrdinaryRoomKind} from "@/lib/cityInterior";

/** Original self-contained physical room. Only built on explicit entry. */
export function createInteriorScene(scene:T.Scene,id:InteriorId,kind?:OrdinaryRoomKind){
 const spec=roomProfile(id,kind),root=new T.Group();root.name="AMK interior / "+id;root.position.set(INTERIOR_ORIGIN.x,0,INTERIOR_ORIGIN.z);scene.add(root);
 const geo=new T.BoxGeometry(1,1,1),mats=new Map<string,T.MeshStandardMaterial>(),unique:T.Material[]=[],textures:T.Texture[]=[];
 const mat=(c:string)=>{let m=mats.get(c);if(!m){m=new T.MeshStandardMaterial({color:c,roughness:.78});mats.set(c,m)}return m};
 const box=(c:string,x:number,y:number,z:number,w:number,h:number,d:number)=>{const m=new T.Mesh(geo,mat(c));m.position.set(x,y,z);m.scale.set(w,h,d);m.receiveShadow=true;root.add(m);return m};
 // Architectural finish, plinths and a clean aisle. The invisible back of
 // the ceiling is not a camera cutaway; the camera remains physically inside.
 box("#d4c3a5",0,-.12,0,16.2,.24,20.2);
 for(let z=-9.5;z<10;z+=1)box("#b9a88e",0,.004,z,15.7,.006,.014);
 for(let x=-7.5;x<8;x+=1)box("#c2b092",x,.005,0,.014,.006,19.6);
 box("#e8dcc6",-8,2.25,0,.30,4.5,20);
 box("#e8dcc6",8,2.25,0,.30,4.5,20);
 box("#f0e6d3",0,2.25,-10,16,.30+4.2,.30);
 box("#e6dac2",-4.65,2.25,10,6.7,4.5,.30);box("#e6dac2",4.65,2.25,10,6.7,4.5,.30);
 box("#e6dac2",0,3.92,10,2.6,1.16,.3);
 box("#e2d6bf",0,4.53,0,16,.14,20);
 for(const side of [-1,1]){box(spec.accent,side*7.82,.27,0,.12,.54,19.7);box("#263b37",side*1.45,1.55,9.8,.13,3.1,.18)}
 box(spec.accent,0,.28,-9.82,15.6,.56,.14);
 box("#25473e",0,.015,.8,4.2,.022,13);
 for(const side of [-1,1])box("#d3be82",side*2.04,.029,.8,.055,.008,12.9);
 for(const [i,o] of interiorObstacles.entries()){
  const isMain=i===0,c=isMain?"#314b43":"#b99d75";
  box(c,o.x,.48,o.z,o.w*.92,.96,o.d*.88);
  box(isMain?"#d8bd89":"#d6c4a3",o.x,1.01,o.z,o.w,.09,o.d);
  if(isMain){
   for(const side of [-1,1])box(spec.accent,side*1.6,1.24,o.z,.58,.42,.13);
   if(spec.kind==="cafe"){box("#91b2a0",0,1.24,o.z,.60,.38,.40);box("#ecdfc3",.8,1.17,o.z,.23,.23,.24);}
   else {for(const side of [-1,0,1]){box("#3c5a53",side*.93,1.18,o.z-.04,.66,.31,.10);box("#c8c4a9",side*.93,1.02,o.z,.63,.035,.43)}}
  }else if(i<3){for(let j=0;j<4;j++)box(j%2?"#526f65":spec.accent,o.x,1.15+.16*(j%2),o.z-.9+j*.54,.54,.24+.19*(j%2),.32)}
 }
 // Reusable local sign atlas: true station identity, not fabricated project screenshots.
 const c=document.createElement("canvas");c.width=1024;c.height=512;const ctx=c.getContext("2d")!;
 ctx.fillStyle="#1d3931";ctx.fillRect(0,0,c.width,c.height);ctx.strokeStyle="#e8cd93";ctx.lineWidth=8;ctx.strokeRect(12,12,1000,488);
 ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle="#e3c58b";ctx.font="bold 34px Arial";ctx.fillText("AMK / INTERIOR",512,72);
 ctx.fillStyle="#fff2d0";ctx.font="bold 70px Arial";ctx.fillText(spec.en,512,174,960);ctx.direction="rtl";ctx.font="bold 74px Arial";ctx.fillText(spec.ar,512,282,960);ctx.direction="ltr";ctx.font="bold 34px Arial";ctx.fillStyle="#e3c58b";ctx.fillText(isLandmarkInterior(id)?"E · INTERACT AT DESK":"E · SWITCH ROOM LIGHT",512,420);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;textures.push(t);const signMat=new T.MeshBasicMaterial({map:t});unique.push(signMat);
 const signGeo=new T.PlaneGeometry(8.4,4.2);const sign=new T.Mesh(signGeo,signMat);sign.position.set(0,2.49,-9.82);root.add(sign);
 // Ceiling lights use emissive panels, not extra global illumination.
 for(const z of [5,0,-5]){const lamp=new T.Mesh(geo,new T.MeshBasicMaterial({color:"#fff1c7"}));unique.push(lamp.material);lamp.scale.set(3.3,.06,.32);lamp.position.set(0,4.40,z);root.add(lamp)}
 const illumination=new T.PointLight("#fff2d6",40,20,2);illumination.position.set(0,3.9,0);root.add(illumination);
 // A room fixture changes actual lighting, purely local and reversible.
 const fixture=box("#896c3e",1.92,1.22,-5.65,.18,.40,.18),shade=box("#e2c791",1.92,1.47,-5.65,.35,.19,.35);
 const lampMaterial=new T.MeshStandardMaterial({color:"#e2c791",emissive:"#f5cd84",emissiveIntensity:.75,roughness:.72});shade.material=lampMaterial;unique.push(lampMaterial);
 let lightOn=true;function toggleLight(){lightOn=!lightOn;illumination.intensity=lightOn?40:5;lampMaterial.emissiveIntensity=lightOn?.75:0;return lightOn}
 
 return {root,id,toggleLight,dispose(){scene.remove(root);geo.dispose();signGeo.dispose();for(const m of mats.values())m.dispose();unique.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());}};
}
