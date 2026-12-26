import * as T from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
/** New local sandstone and bronze entry gate, within the original camera/ground envelope. */
type Batch="stone"|"solid"|"sign"|"warm";
function signAtlas(){
 const c=document.createElement("canvas");c.width=2048;c.height=192;const g=c.getContext("2d")!;
 g.fillStyle="#214139";g.fillRect(0,0,2048,192);g.fillStyle="#e0bf80";g.fillRect(12,9,2024,4);g.fillRect(12,179,2024,4);
 g.fillStyle="#d5b77e";g.fillRect(23,23,303,145);g.fillStyle="#253e35";g.fillRect(29,29,291,133);
 g.textAlign="center";g.textBaseline="middle";g.direction="ltr";g.fillStyle="#f9e9c8";g.font="bold 91px Arial,sans-serif";g.fillText("AMK",174,88,270);
 g.font="bold 21px Arial";g.fillStyle="#d6c494";g.fillText("CREATIVE CITY",174,139,270);
 g.fillStyle="#f5e6c8";g.direction="rtl";g.font="bold 85px Arial,sans-serif";g.fillText("من غزة إلى العالم",1092,56,1400);
 g.direction="ltr";g.fillStyle="#e7d6ad";g.font="bold 67px Arial,sans-serif";g.fillText("FROM GAZA TO THE WORLD",1092,138,1400);
 g.fillStyle="#b79b64";g.fillRect(1875,28,4,136);g.fillStyle="#d6c89f";g.font="bold 23px Arial";g.fillText("AMK",1954,68,123);g.font="bold 44px Arial";g.fillText("01",1954,122,127);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
}
function stoneTile(){
 const c=document.createElement("canvas");c.width=c.height=128;const g=c.getContext("2d")!;g.fillStyle="#d7c4a2";g.fillRect(0,0,128,128);
 let seed=763;const r=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 for(let i=0;i<1000;i++){g.fillStyle=i%2?"#f5e5c825":"#7d705814";g.fillRect(r()*128,r()*128,.6+r()*2.4,.5+r()*1.1)}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;return t;
}
export function addCityEntryArch(scene:T.Object3D){
 const root=new T.Group();root.name="AMK original bilingual limestone city gateway";scene.add(root);
 const atlas=signAtlas(),stone=stoneTile();
 const mats:Record<Batch,T.MeshStandardMaterial>={
  stone:new T.MeshStandardMaterial({vertexColors:true,map:stone,roughness:.9}),
  solid:new T.MeshStandardMaterial({vertexColors:true,roughness:.74}),
  sign:new T.MeshStandardMaterial({map:atlas,roughness:.8,emissive:"#ffffff",emissiveMap:atlas,emissiveIntensity:.23}),
  warm:new T.MeshStandardMaterial({vertexColors:true,roughness:.5,emissive:"#b6a16c",emissiveIntensity:.2}),
 };
 const parts:Record<Batch,T.BufferGeometry[]>={stone:[],solid:[],sign:[],warm:[]};
 const raw=[new T.BoxGeometry(1,1,1),new T.PlaneGeometry(1,1)];
 const [cube,plane]=raw.map(g=>g.toNonIndexed());
 const m=new T.Matrix4(),v=new T.Vector3(),s=new T.Vector3(),q=new T.Quaternion(),e=new T.Euler(),color=new T.Color();
 function add(geometry:T.BufferGeometry,b:Batch,hex:string,x:number,y:number,z:number,w:number,h:number,d:number,ry=0){
  const g=geometry.clone().applyMatrix4(m.compose(v.set(x,y,z),q.setFromEuler(e.set(0,ry,0)),s.set(w,h,d)));
  const n=g.getAttribute("position").count,arr=new Float32Array(n*3);color.set(hex);for(let i=0;i<n;i++)arr.set([color.r,color.g,color.b],i*3);g.setAttribute("color",new T.BufferAttribute(arr,3));parts[b].push(g)
 }
 const box=(b:Batch,hex:string,x:number,y:number,z:number,w:number,h:number,d:number)=>add(cube,b,hex,x,y,z,w,h,d);
 const dark="#253f37",bronze="#ae8b51",cream="#e5d1af",sand="#c8b28c";
 for(const x of [-4.1,4.1]){
  // Exact .65 × .66 footprint, 3.7m high; no bridge or new collision.
  box("stone",cream,x,.11,83,.65,.22,.66);
  box("solid",dark,x,.27,83,.62,.10,.63);
  box("stone","#f4e6c9",x,1.78,83,.56,2.92,.58);
  box("stone",cream,x,3.42,83,.65,.56,.66);
  box("solid",bronze,x,3.13,83,.63,.075,.64);
  // Natural horizontal panel joints and recessed vertical brass tones.
  for(let i=0;i<6;i++){
   const y=.42+i*.45;
   for(const z of [82.704,83.296])box("solid",sand,x,y,z,.545,.018,.008);
   for(const dx of [-1,1])box("solid",sand,x+dx*.284,y,83,.008,.018,.55);
  }
  for(const z of [82.696,83.304]){
   box("solid",dark,x,1.84,z,.115,2.74,.012);
   box("warm",bronze,x,1.84,z<83?z-.01:z+.01,.027,2.64,.013);
  }
  box("solid",bronze,x,3.63,83,.64,.075,.65);
 }
 // Keep original 8.9m × .80m overhead beam within 3.30–4.10m.
 box("solid",dark,0,3.70,83,8.9,.80,.80);
 box("stone",cream,0,4.025,83,8.86,.12,.78);
 box("stone",cream,0,3.375,83,8.86,.12,.78);
 for(const z of [82.592,83.408]){
  box("solid",bronze,0,3.455,z,8.67,.032,.013);box("solid",bronze,0,3.945,z,8.67,.032,.013);
  box("warm","#d8bb80",0,3.49,z,8.54,.023,.014);
 }
 add(plane,"sign","#fff",0,3.70,83.42,8.48,.58,1,0);
 add(plane,"sign","#fff",0,3.70,82.59,8.48,.58,1,Math.PI);
 let triangles=0,batches=0;for(const b of Object.keys(parts) as Batch[]){const g=mergeGeometries(parts[b],false);parts[b].forEach(x=>x.dispose());if(!g)continue;triangles+=g.getAttribute("position").count/3;const mesh=new T.Mesh(g,mats[b]);mesh.castShadow=b==="solid"||b==="stone";mesh.receiveShadow=true;root.add(mesh);batches++}
 [...raw,cube,plane].forEach(x=>x.dispose());
 return {textures:[atlas,stone],signMaterial:mats.sign,warmMaterial:mats.warm,stats:{triangles,batches}};
}
