import * as T from "three";
import {neighbourhoodGround} from "@/lib/cityNeighbourhoodGround";

/** Ground-only surface parcels: one batched mesh, original tiny material
 * atlas, no external request, collision or route change. */
export function addCityNeighbourhoodGround(scene:T.Object3D){
 const canvas=document.createElement("canvas");canvas.width=256;canvas.height=128;
 const c=canvas.getContext("2d")!;
 // Square atlas halves: detailed paving, sandy court with stone edge.
 c.fillStyle="#cac5b9";c.fillRect(0,0,128,128);
 for(let j=0;j<5;j++)for(let i=0;i<3;i++){
  c.fillStyle=["#f9f7f0","#e9e6dd","#f0ece4","#f5f1e9"][(i*3+j)%4];
  c.fillRect(1+i*42.5,1+j*25.6,41,24);
 }
 c.fillStyle="#c8c1b2";c.fillRect(128,0,128,128);
 c.fillStyle="#e6e1d4";c.fillRect(131,3,122,122);
 let seed=127;
 for(let i=0;i<1100;i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;const x=(seed>>>16)%128;
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;const y=(seed>>>16)%128;
  c.fillStyle=i%2?"#ffffff21":"#524b3e19";c.fillRect(x,y,1,1);
  c.fillStyle=i%2?"#ffffff2b":"#524b3e25";c.fillRect(128+x,y,1,1);
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
 const pos:number[]=[],colors:number[]=[],uv:number[]=[];const tint=new T.Color();
 const pave=["#ded1bb","#d2c3ae","#dbccb6","#d8cbb7"];
 const earth=["#c5b694","#cabd9b","#c5b79a","#c3b293"];
 for(const p of neighbourhoodGround){
  const l=p.x-p.w/2,r=p.x+p.w/2,b=p.z-p.d/2,f=p.z+p.d/2,y=.117;
  pos.push(l,y,b,l,y,f,r,y,b,r,y,b,l,y,f,r,y,f);
  tint.set((p.kind==="sidewalk"?pave:earth)[p.variant]);for(let i=0;i<6;i++)colors.push(tint.r,tint.g,tint.b);
  const u0=p.kind==="sidewalk"?.003:.503,u1=p.kind==="sidewalk"?.497:.997,v0=.006,v1=.994;
  if(p.axis==="x")uv.push(u0,v0,u1,v0,u0,v1,u0,v1,u1,v0,u1,v1);
  else uv.push(u0,v0,u0,v1,u1,v0,u1,v0,u0,v1,u1,v1);
 }
 const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(pos,3));geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));geo.setAttribute("color",new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();geo.computeBoundingSphere();
 const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,map,roughness:.98}));mesh.name="Ordinary neighbourhood ground finish";mesh.receiveShadow=true;scene.add(mesh);
 return {textures:[map],triangles:pos.length/9,sidewalks:neighbourhoodGround.filter(p=>p.kind==="sidewalk").length,courts:neighbourhoodGround.filter(p=>p.kind==="court").length};
}
