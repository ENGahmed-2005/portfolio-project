import * as T from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
import type {CityBuilding} from "../lib/city";
import {planWallServiceUnits,wallServiceFacePixels} from "../lib/cityWallServiceData";
/** Original building service details. Mounted above the walkable area, using
 * the architecture's existing tile visibility and no additional colliders. */
export function addWallServiceDetails(tiles:readonly T.Group[],buildings:readonly CityBuilding[],xRoads:readonly number[],zRoads:readonly number[]){
 const plans=planWallServiceUnits(buildings,xRoads,zRoads),byKey=new Map(tiles.map(t=>[t.name.split(" / ")[1],t]));
 const raw=wallServiceFacePixels(),texture=new T.DataTexture(raw.data,raw.width,raw.height);texture.colorSpace=T.SRGBColorSpace;texture.minFilter=T.LinearMipmapLinearFilter;texture.magFilter=T.LinearFilter;texture.generateMipmaps=true;texture.needsUpdate=true;
 const solid=new T.MeshStandardMaterial({vertexColors:true,roughness:.84,metalness:.12}),panel=new T.MeshStandardMaterial({map:texture,roughness:.77,metalness:.06});
 const cubeRaw=new T.BoxGeometry(1,1,1),planeRaw=new T.PlaneGeometry(1,1),cube=cubeRaw.toNonIndexed(),plane=planeRaw.toNonIndexed();
 const cells=new Map<string,{holder:T.Group;solids:T.BufferGeometry[];faces:T.BufferGeometry[];count:number}>();
 const base=new T.Matrix4(),local=new T.Matrix4(),world=new T.Matrix4(),v=new T.Vector3(),s=new T.Vector3(),q=new T.Quaternion(),e=new T.Euler(),color=new T.Color();
 for(const u of plans){
  const holder=byKey.get(u.cell);if(!holder)continue;
  let cell=cells.get(u.cell);if(!cell){cell={holder,solids:[],faces:[],count:0};cells.set(u.cell,cell)}cell.count++;
  base.compose(v.set(u.x,u.y,u.z),q.setFromEuler(e.set(0,u.yaw,0)),s.set(1,1,1));
  const add=(src:T.BufferGeometry,x:number,y:number,z:number,w:number,h:number,d:number,tint?:string,rz=0)=>{
   local.compose(v.set(x,y,z),q.setFromEuler(e.set(0,0,rz)),s.set(w,h,d));world.multiplyMatrices(base,local);const g=src.clone().applyMatrix4(world);
   if(tint){color.set(tint);const a=new Float32Array(g.attributes.position.count*3);for(let j=0;j<a.length;j+=3){a[j]=color.r;a[j+1]=color.g;a[j+2]=color.b;}g.setAttribute("color",new T.BufferAttribute(a,3));cell!.solids.push(g)}
   else cell!.faces.push(g);
  };
  // A small contact backing, casing, edge seam, two steel straps and a
  // compact conduit. Nothing reaches the ground or crosses a balcony.
  add(cube,0,-.01,.014,.94,.48,.018,"#a19a87");
  add(cube,0,0,.164,.90,.43,.286,u.tint);
  add(cube,0,.207,.172,.92,.029,.302,"#bdbdb0");
  add(cube,0,-.207,.172,.91,.035,.302,"#928e80");
  for(const side of [-1,1]){
   add(cube,side*.29,-.25,.153,.048,.065,.27,"#74776f");
   add(cube,side*.29,-.286,.052,.045,.095,.055,"#74776f");
  }
  const side=u.index%2?1:-1;
  add(cube,side*.51,.05,.045,.17,.033,.04,"#adab96");
  add(cube,side*.585,.12,.045,.030,.17,.04,"#adab96");
  add(plane,0,0,.313,.865,.398,1);
 }
 let count=0,triangles=0,batches=0;
 const visible:{holder:T.Group;count:number}[]=[];
 for(const c of cells.values()){
  count+=c.count;visible.push({holder:c.holder,count:c.count});
  for(const [geometries,material,name] of [[c.solids,solid,"Original condenser brackets and housing"],[c.faces,panel,"Original condenser face atlas"]] as const){
   const g=mergeGeometries(geometries,false);geometries.forEach(v=>v.dispose());if(!g)continue;
   const m=new T.Mesh(g,material);m.name=name;m.castShadow=false;m.receiveShadow=true;m.frustumCulled=true;c.holder.add(m);triangles+=g.attributes.position.count/3;batches++;
  }
 }
 [cubeRaw,planeRaw,cube,plane].forEach(g=>g.dispose());if(!count){solid.dispose();panel.dispose()}
 return {textures:[texture],count,triangles,batches,visibleCount:()=>visible.reduce((n,c)=>n+(c.holder.visible?c.count:0),0)};
}
