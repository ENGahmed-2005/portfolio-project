import * as T from "three";

/** Prefer one shared geometry + matrices when an existing static cell is
 * homogeneous. Heterogeneous, owned, hidden or reflected meshes stay on the
 * existing merged-geometry path. No additional draw per cell. */
export type StaticInstanceResult={mesh:T.InstancedMesh;objects:number;triangles:number;savedBytes:number};
function geometryBytes(g:T.BufferGeometry){
 let n=g.index?.array.byteLength??0;
 for(const a of Object.values(g.attributes)){
  if(a instanceof T.InterleavedBufferAttribute)return 0;
  n+=a.array.byteLength;
 }
 return n;
}
export function uniformStaticInstance(items:readonly T.Mesh[]):StaticInstanceResult|null{
 if(items.length<8)return null;
 const first=items[0],geo=first.geometry,mat=first.material;
 if(!(mat instanceof T.MeshStandardMaterial)||first instanceof T.InstancedMesh||first instanceof T.BatchedMesh||first instanceof T.SkinnedMesh||geo.morphAttributes.position?.length)return null;
 const bytes=geometryBytes(geo),savedBytes=bytes*(items.length-1)-items.length*16*4;
 if(bytes<=0||savedBytes<1024)return null;
 for(const o of items){
  if(o instanceof T.InstancedMesh||o instanceof T.BatchedMesh||o instanceof T.SkinnedMesh||
   o.geometry!==geo||o.material!==mat||o.castShadow!==first.castShadow||o.receiveShadow!==first.receiveShadow||
   o.layers.mask!==first.layers.mask||!o.visible||o.renderOrder!==first.renderOrder||
   o.userData.ownedStreetTreeGeometry||!o.matrixWorld.elements.every(Number.isFinite)||o.matrixWorld.determinant()<=0)return null;
 }
 const instance=new T.InstancedMesh(geo.clone(),mat,items.length);
 instance.castShadow=first.castShadow;instance.receiveShadow=first.receiveShadow;
 instance.renderOrder=first.renderOrder;instance.layers.mask=first.layers.mask;
 items.forEach((o,i)=>instance.setMatrixAt(i,o.matrixWorld));
 instance.instanceMatrix.needsUpdate=true;instance.computeBoundingSphere();
 return {mesh:instance,objects:items.length,triangles:(geo.index?.count??geo.getAttribute("position").count)*items.length/3,savedBytes};
}
