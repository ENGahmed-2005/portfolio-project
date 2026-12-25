import * as T from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";

/** Original road-surface polish for the central avenue (x ±6, z 26…92).
 * No new tall props, traffic/collision edits, or overlays on existing center
 * dash/crossroads. All additions are ground- or curb-height. */
export const streetFinishZone={minX:-7.9,maxX:7.9,minZ:26,maxZ:92};
const crossings=[39.25,46.72,73.75,82.15];
const lanes=[-1,1];
const pavingSegments=[
 [-1,26.15,29.65],[-1,36.65,39.03],[-1,49.25,61.9],[-1,68.65,73.12],[-1,83.15,91.70],
 [1,33.00,39.08],[1,49.25,73.10],[1,83.15,91.70],
] as const;
type Batch="paver"|"stone"|"patch"|"paint"|"iron";
function seeded(seed:number){let s=seed>>>0;return()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296};}
function pavingTexture(){
 if(typeof document==="undefined")return null;
 const c=document.createElement("canvas");c.width=256;c.height=256;const g=c.getContext("2d");if(!g)return null;
 const rng=seeded(9613);g.fillStyle="#b3ada1";g.fillRect(0,0,256,256);
 // Offset coursed limestone pavers, each slightly varied; seamless bands at
 // canvas edges. Texture is neutral in hue, color comes from vertex tint.
 for(let row=0;row<8;row++)for(let col=-1;col<5;col++){
  const x=col*64+(row%2?32:0),y=row*32,rx=x+1.1,ry=y+1.0;
  const level=211+Math.floor(rng()*29);g.fillStyle="rgb("+level+","+level+","+level+")";
  g.fillRect(rx,ry,61.8,29.8);g.fillStyle="#ffffff38";g.fillRect(rx+1,ry+1,59.8,1.3);g.fillRect(rx+1,ry+1,1.2,27.5);
  g.fillStyle="#4b433421";g.fillRect(rx+1,ry+28.1,59,1.3);
  for(let j=0;j<14;j++){g.fillStyle=j%2?"#ffffff1d":"#61564518";g.fillRect(rx+2+rng()*58,ry+2+rng()*26,1+rng()*2,.7+rng()*.7);}
 }
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=2;return tex;
}
function wornPaintTexture(){
 if(typeof document==="undefined")return null;
 const c=document.createElement("canvas");c.width=128;c.height=128;const ctx=c.getContext("2d");if(!ctx)return null;
 ctx.fillStyle="white";ctx.fillRect(0,0,128,128);const rng=seeded(213);
 // Tiny missing flecks and irregular rubbed edges. Alpha-tested rather than
 // blended road-layer: stable depth, no translucent plane sorting issues.
 for(let j=0;j<175;j++){const x=rng()*128,y=rng()*128;ctx.clearRect(x,y,.6+rng()*1.8,.6+rng()*2);}
 for(let j=0;j<22;j++){const y=rng()*128;ctx.clearRect(0,y,1+rng()*3,.7+rng()*4);ctx.clearRect(126-rng()*3,y,3+rng()*2,1+rng()*2);}
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=2;return tex;
}
export function addCityStreetFinish(scene:T.Object3D){
 const group=new T.Group();group.name="Central avenue / street finish";scene.add(group);
 const paver=pavingTexture(),paint=wornPaintTexture(),materials:Record<Batch,T.MeshStandardMaterial>={
  paver:new T.MeshStandardMaterial({vertexColors:true,map:paver,roughness:1}),
  stone:new T.MeshStandardMaterial({vertexColors:true,roughness:.96}),
  patch:new T.MeshStandardMaterial({vertexColors:true,roughness:.99}),
  paint:new T.MeshStandardMaterial({vertexColors:true,map:paint,alphaTest:paint?.35:0,roughness:.94}),
  iron:new T.MeshStandardMaterial({vertexColors:true,roughness:.84,metalness:.21}),
 };
 const pieces:Record<Batch,T.BufferGeometry[]>={paver:[],stone:[],patch:[],paint:[],iron:[]};
 const raw=[new T.BoxGeometry(1,1,1),new T.PlaneGeometry(1,1),new T.CircleGeometry(.5,18),new T.RingGeometry(.39,.46,18)];
 const [cube,plane,disk,ring]=raw.map(g=>g.index?g.toNonIndexed():g.clone());
 const rng=seeded(128172),m=new T.Matrix4(),p=new T.Vector3(),s=new T.Vector3(),q=new T.Quaternion(),e=new T.Euler(),tint=new T.Color();
 function color(g:T.BufferGeometry,b:Batch,c:string,varn=0){tint.set(c);const n=g.getAttribute("position").count,a=new Float32Array(n*3);for(let i=0;i<n;i+=3){const b0=1+(rng()-.5)*varn;for(let k=i;k<Math.min(i+3,n);k++){a[k*3]=tint.r*b0;a[k*3+1]=tint.g*b0;a[k*3+2]=tint.b*b0;}}g.setAttribute("color",new T.BufferAttribute(a,3));pieces[b].push(g);}
 function add(g:T.BufferGeometry,b:Batch,c:string,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,ry=0,rz=0){
  const geom=g.clone();m.compose(p.set(x,y,z),q.setFromEuler(e.set(rx,ry,rz)),s.set(w,h,d));geom.applyMatrix4(m);
  if(b==="paver"){const pos=geom.getAttribute("position"),uv=geom.getAttribute("uv");for(let i=0;i<uv.count;i++)uv.setXY(i,pos.getX(i)/2.20,pos.getZ(i)/2.20);}
  color(geom,b,c);
 }
 const box=(b:Batch,c:string,x:number,y:number,z:number,w:number,h:number,d:number)=>add(cube,b,c,x,y,z,w,h,d);
 const flat=(b:Batch,c:string,x:number,y:number,z:number,w:number,d:number,rot=0)=>add(plane,b,c,x,y,z,w,d,1,-Math.PI/2,rot);
 function line(b:Batch,c:string,x1:number,z1:number,x2:number,z2:number,y:number,width:number){
  const dx=x2-x1,dz=z2-z1,len=Math.hypot(dx,dz);if(len<.012)return;
  add(cube,b,c,(x1+x2)/2,y,(z1+z2)/2,width,.004,len,0,Math.atan2(dx,dz));
 }
 // Central corridor uses warmer 1.3m sidewalk strips where there are no
 // doorsteps. Existing urban curb sections remain the original geometry:
 // these planes sit above the old sidewalk surface and behind its curb.
 for(const [side,a,b] of pavingSegments){
  flat("paver","#cdbb9e",side*7.09,.115,(a+b)/2,1.27,b-a);
  flat("stone","#d7c6a7",side*7.75,.118,(a+b)/2,.068,b-a);
  for(let z=a+.5;z<b-.32;z+=1.45)flat("stone","#b3a58a",side*7.08,.119,z,1.20,.018);
  // Discrete edging at the road-side of the new strip, not on old curb.
  flat("stone","#b6a58a",side*6.43,.117,(a+b)/2,.05,b-a);
 }
 // Painted zebra approaches outside intersections; center gap preserves old
 // center dashes and road edge line. Existing four small intersection marks
 // stay at z43/78, well apart from these new stripes.
 for(const z of crossings){
  for(const side of lanes)for(let i=0;i<6;i++){
   const x=side*(.70+i*.82),w=.43,d=1.02;
   flat("paint",i===5?"#ded7c2":"#e5ddc8",x,.172,z,w,d);
  }
  for(const side of lanes){
   // At these intersection approaches existing procedural curb sections are
   // omitted. Small low tactile landing and two side kerb returns meet at
   // road level, not a raised platform.
   const x=side*6.26;
   flat("stone","#b5a183",side*6.16,.135,z,.31,1.12);
   flat("stone","#cfaf74",side*6.67,.138,z,.82,1.10);
   for(let k=-2;k<=2;k++)for(let j=-2;j<=2;j++)flat("stone","#a78f61",side*6.67+k*.13,.141,z+j*.18,.049,.050);
   for(const off of [-.84,.84]){
    // Low beveled ends at y≤.163 stay below the ordinary sidewalk/curb.
    box("stone","#b9ad95",x,.108,z+off,.22,.105,.45);
    flat("stone","#ded0b3",x,.162,z+off,.21,.44);
    flat("stone","#a99f8d",x,.164,z+off-.19,.17,.022);
   }
  }
 }
 // A few patched rectangles, not high-contrast crack decals or random dirt.
 // Irregular polygon fan with depth distinct from asphalt. Subtle color
 // variants should survive the world tone mapping without reading as damage.
 const patches=[
 {x:2.67,z:30.80,w:1.64,d:2.10},{x:-3.32,z:35.45,w:1.20,d:1.25},
 {x:-2.75,z:51.54,w:2.02,d:1.72},{x:3.25,z:58.20,w:1.28,d:1.94},
 {x:2.25,z:67.45,w:2.22,d:1.58},{x:-3.08,z:72.03,w:1.25,d:1.05},
 {x:2.9,z:88.0,w:1.24,d:1.74},
 ];
 for(const [index,a] of patches.entries()){
  const vertices:number[]=[],uv:number[]=[],ringPts=[] as {x:number;z:number}[];
  for(let j=0;j<8;j++){const angle=j*Math.PI/4,r=.92+rng()*.13;ringPts.push({x:a.x+Math.cos(angle)*a.w*.5*r,z:a.z+Math.sin(angle)*a.d*.5*r});}
  for(let j=0;j<8;j++){
   const b=ringPts[j],c=ringPts[(j+1)%8];vertices.push(a.x,.132,a.z,c.x,.132,c.z,b.x,.132,b.z);uv.push(.5,.5,1,0,0,0);
   if((index+j)%3===0)line("patch","#505450",b.x,b.z,c.x,c.z,.137,.023);
  }
  const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(vertices,3));g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();color(g,"patch",index%2?"#545653":"#555a54",.045);
  if(index%3===0){const u=a.x-a.w*.37;line("patch","#595c55",u,a.z-a.d*.15,u+.17,a.z+.12,.138,.020);line("patch","#595c55",u+.17,a.z+.12,u+.28,a.z+.52,.138,.019);}
 }
 // Gutter catch basins offset inward from pre-existing urban drain grilles
 // (old x±5.80 vs these x±5.15) and irregularly positioned along the street.
 const drains=[[-1,31.7],[1,36.9],[-1,50.95],[1,54.70],[1,63.20],[-1,70.55],[-1,86.9],[1,90.1]] as const;
 for(const [side,z] of drains){
  const x=side*5.18;
  flat("iron","#867f6d",x,.139,z,.45,.66);
  flat("iron","#464b47",x,.142,z,.35,.55);
  for(let i=-3;i<=3;i++)flat("iron","#777b72",x,.145,z+i*.073,.30,.028);
  flat("iron","#343c37",x,.148,z,.023,.51);
  const xx=x+side*.19;flat("stone","#9c9786",xx,.138,z,.03,.66);
 }
 // Two cast-iron utility covers with recessed geometric ring and embossed
 // diagonal lattice. Each is only mm above the road surface in rendering.
 for(const [x,z] of [[-2.15,57.2],[2.85,83.9]]){
  add(disk,"iron","#706f63",x,.137,z,.74,.74,1,-Math.PI/2);
  add(disk,"iron","#50564f",x,.141,z,.63,.63,1,-Math.PI/2);
  add(ring,"iron","#7b796b",x,.144,z,.72,.72,1,-Math.PI/2);
  for(let k=-2;k<=2;k++){
   const half=Math.sqrt(Math.max(.0,.25*.25-(k*.075)**2));
   line("iron","#6c7066",x-half,z+k*.075,x+half,z+k*.075,.147,.018);
   line("iron","#686e62",x+k*.075,z-half,x+k*.075,z+half,.149,.017);
  }
 }
 // No added street lamp poles: the scene already has two rows and changing
 // their geometry would duplicate or alter camera collisions. The road
 // finish is intentionally visible at near-street camera, not a busy aerial view.
 let triangles=0,batches=0;
 for(const b of Object.keys(pieces) as Batch[]){
  const list=pieces[b];if(!list.length){materials[b].dispose();continue;}const g=mergeGeometries(list);list.forEach(k=>k.dispose());if(!g){materials[b].dispose();continue;}
  triangles+=g.getAttribute("position").count/3;
  const mesh=new T.Mesh(g,materials[b]);mesh.castShadow=false;mesh.receiveShadow=true;group.add(mesh);batches++;
 }
 [...raw,cube,plane,disk,ring].forEach(g=>g.dispose());
 return {group,textures:[paver,paint].filter((t):t is T.CanvasTexture=>Boolean(t)),stats:{triangles,batches,crosswalks:crossings.length,drains:drains.length,patches:patches.length}};
}
