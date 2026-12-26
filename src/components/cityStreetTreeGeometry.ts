import * as T from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
import {streetTreeSpec,type TreeVector} from "../lib/cityStreetTree";
const bark="#73634e",barkLight="#8a7657",leafPalette=["#3a5140","#536944","#697e50","#7a8657"];
function vector(v:TreeVector){return new T.Vector3(...v)}
function assignColor(geometry:T.BufferGeometry,fn:(x:number,y:number,z:number,i:number)=>T.Color){
 const p=geometry.getAttribute("position"),values=new Float32Array(p.count*3);
 for(let i=0;i<p.count;i++){const c=fn(p.getX(i),p.getY(i),p.getZ(i),i);values.set([c.r,c.g,c.b],i*3)}
 geometry.setAttribute("color",new T.BufferAttribute(values,3));
}
function wobble(x:number,y:number,z:number,seed:number){return Math.sin(x*11.3+y*7.9+z*12.1+seed*.001)*.058+Math.sin(x*5.9-y*9.4+z*7.6+seed*.0007)*.047}
function normalizeOwned(g:T.BufferGeometry){if(!g.index)return g;const ng=g.toNonIndexed();g.dispose();return ng;}
export function buildStreetTreeGeometry(x:number,z:number,quality:boolean){
 const s=streetTreeSpec(x,z,quality),opaque:T.BufferGeometry[]=[],cards:T.BufferGeometry[]=[];
 const matrix=new T.Matrix4(),rotation=new T.Quaternion(),euler=new T.Euler(),up=new T.Vector3(0,1,0);
 for(const b of s.branches){
  const a=vector(b.from),t=vector(b.to),dir=t.clone().sub(a),length=dir.length();
  // Open ends lie in the connected branch or crown, never a new collider.
  const g=normalizeOwned(new T.CylinderGeometry(b.tip,b.base,length,b.sides,1,true));
  const dark=new T.Color(bark),light=new T.Color(barkLight);
  assignColor(g,(vx,_vy,vz)=>dark.clone().lerp(light,.24+.48*(Math.sin(Math.atan2(vz,vx)*3.7)+1)*.5));
  rotation.setFromUnitVectors(up,dir.normalize());matrix.compose(a.add(t).multiplyScalar(.5),rotation,new T.Vector3(1,1,1));g.applyMatrix4(matrix);opaque.push(g);
 }
 const trunk=mergeGeometries(opaque,false);const branchCount=opaque.length;
 const template=new T.IcosahedronGeometry(1,quality?1:0);
 for(const [i,cluster] of s.clusters.entries()){
  const g=template.clone(),p=g.getAttribute("position");
  for(let v=0;v<p.count;v++){const x=p.getX(v),y=p.getY(v),z=p.getZ(v),d=.92+wobble(x,y,z,cluster.seed);p.setXYZ(v,x*d,y*d,z*d)}
  p.needsUpdate=true;g.computeVertexNormals();
  const bottom=new T.Color(leafPalette[i%2]),top=new T.Color(leafPalette[2+i%2]);
  assignColor(g,(vx,vy,vz)=>bottom.clone().lerp(top,Math.max(0,Math.min(1,.43+vy*.31+wobble(vx,vy,vz,cluster.seed)*1.7))));
  rotation.setFromEuler(euler.set(...cluster.rotation));matrix.compose(vector(cluster.center),rotation,vector(cluster.axes));g.applyMatrix4(matrix);opaque.push(g);
 }
 template.dispose();
 for(const card of s.cards){
  const g=normalizeOwned(new T.PlaneGeometry(1,1));
  // Half-atlas tiles with an inset, including transparent gutter.
  const uv=g.getAttribute("uv");for(let i=0;i<uv.count;i++)uv.setXY(i,(card.tile+(3+uv.getX(i)*122)/128)/2,(3+uv.getY(i)*122)/128);
  // A light-scattering tint on leaf groups, restrained rather than neon.
  const tint=new T.Color("#ffffff").multiplyScalar(card.shade);
  assignColor(g,()=>tint);
  rotation.setFromEuler(euler.set(...card.rotation));matrix.compose(vector(card.center),rotation,new T.Vector3(card.size[0],card.size[1],1));g.applyMatrix4(matrix);cards.push(g);
 }
 const solid=mergeGeometries(opaque,false),leaves=mergeGeometries(cards,false),crown=mergeGeometries(opaque.slice(branchCount),false);
 opaque.forEach(g=>g.dispose());cards.forEach(g=>g.dispose());
 if(!solid||!leaves||!trunk||!crown)throw new Error("Invalid street tree geometry");
 for(const g of [solid,leaves,trunk,crown]){g.scale(s.scale,s.scale,s.scale);g.computeBoundingBox();g.computeBoundingSphere()}
 const canopy=crown.boundingBox!.clone().union(leaves.boundingBox!);crown.dispose();
 return {solid,leaves,trunk,canopy,scale:s.scale,licensedSlot:s.licensedSlot,cards:s.cards.length,triangles:(solid.getAttribute("position").count+leaves.getAttribute("position").count)/3};
}
