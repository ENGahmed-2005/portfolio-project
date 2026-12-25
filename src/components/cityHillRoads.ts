import * as T from "three";
import {gradedRoadPatches,gradedRoadHeight,gradedPaintHeight,type GradePatch} from "@/lib/cityRoadGrade";
import {bounds,heightAt,bridges} from "@/lib/city";

type Batch={p:number[];uv:number[];idx:number[]};
const empty=():Batch=>({p:[],uv:[],idx:[]});
function patch(b:Batch,r:GradePatch|{minX:number;maxX:number;minZ:number;maxZ:number},height:(x:number,z:number)=>number,step=.65){
 const w=r.maxX-r.minX,d=r.maxZ-r.minZ;if(w<.001||d<.001)return;
 const nx=Math.max(1,Math.ceil(w/step)),nz=Math.max(1,Math.ceil(d/step)),base=b.p.length/3;
 for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
  const x=r.minX+i*w/nx,z=r.minZ+j*d/nz;b.p.push(x,height(x,z),z);b.uv.push(x/5,z/5);
  if(i<nx&&j<nz){const a=base+j*(nx+1)+i,c=a+nx+1;b.idx.push(a,c,a+1,a+1,c,c+1)}
 }
}
function mesh(scene:T.Object3D,b:Batch,material:T.Material,name:string){
 const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(b.p,3));g.setAttribute("uv",new T.Float32BufferAttribute(b.uv,2));g.setIndex(b.idx);g.computeVertexNormals();const m=new T.Mesh(g,material);m.name=name;m.receiveShadow=true;scene.add(m);return b.idx.length/3
}
/** Terrain-conforming surface on the exact original straight road footprint.
 * No new collision, paths, textures or change to the shared height sampler. */
export function addCityHillRoads(scene:T.Object3D,asphalt:T.Material,dash:T.Material,edge:T.Material){
 const road=empty(),center=empty(),edges=empty();
 for(const r of gradedRoadPatches){
  patch(road,r,gradedRoadHeight);
  if(r.axis==="avenue"){
   const half=r.center===0?5.6:2.55;
   for(const sign of [-1,1]){
    const x=r.center+sign*half;
    patch(edges,{minX:x-.055,maxX:x+.055,minZ:r.minZ,maxZ:r.maxZ},gradedPaintHeight,.5)
   }
   for(let z=bounds.minZ;z<bounds.maxZ;z+=5.4){
    const h=r.center===0?.775:.6,a=Math.max(r.minZ,z-h),c=Math.min(r.maxZ,z+h),x=r.center;
    if(c>a&&heightAt(x,z)>.03)patch(center,{minX:x-.065,maxX:x+.065,minZ:a,maxZ:c},gradedPaintHeight,.5)
   }
  }else{
   // Short faint stripes only on the actual elevated crossroad, away from junctions.
   for(let x=Math.ceil(r.minX/5.4)*5.4;x<r.maxX;x+=5.4){
    if(bridges.some(b=>Math.abs(b-x)<5)||heightAt(x,r.center)<.15)continue;
    const a=Math.max(r.minX,x-.7),c=Math.min(r.maxX,x+.7);
    if(c>a)patch(center,{minX:a,maxX:c,minZ:r.center-.055,maxZ:r.center+.055},gradedPaintHeight,.5)
   }
  }
 }
 const triangles=mesh(scene,road,asphalt,"Terrain-following asphalt")+mesh(scene,center,dash,"Terrain-following center marks")+mesh(scene,edges,edge,"Terrain-following edge marks");
 return {triangles,patches:gradedRoadPatches.length}
}
