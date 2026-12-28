import assert from "node:assert/strict";
import * as T from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
import {uniformStaticInstance} from "../src/components/cityStaticInstancing.ts";
const geo=new T.BoxGeometry(1,1,1),mat=new T.MeshStandardMaterial({color:"#abcabc"}),items=[];
for(let n=0;n<48;n++){
 const m=new T.Mesh(geo,mat);m.position.set(n%8*3,1+n%3,Math.floor(n/8)*4);m.rotation.set(.03*n,.04*n,0);m.scale.set(1+n%3,.8+(n%5)*.2,1.1);m.castShadow=true;m.receiveShadow=true;m.updateMatrixWorld(true);items.push(m)
}
const v=uniformStaticInstance(items);assert(v);
assert.equal(v.mesh.count,items.length);assert.equal(v.triangles,items.length*12);assert(v.savedBytes>10000);
assert.equal(v.mesh.castShadow,true);assert.equal(v.mesh.receiveShadow,true);assert.equal(v.mesh.material,mat);assert.notEqual(v.mesh.geometry,geo);
const matrix=new T.Matrix4(),world=new T.Vector3();
for(let i=0;i<items.length;i++){
 v.mesh.getMatrixAt(i,matrix);
 matrix.elements.forEach((a,j)=>assert(Math.abs(a-items[i].matrixWorld.elements[j])<1e-5));
 for(let k=0;k<geo.attributes.position.count;k++){
  const p=new T.Vector3().fromBufferAttribute(geo.attributes.position,k);
  assert(world.copy(p).applyMatrix4(matrix).distanceTo(p.applyMatrix4(items[i].matrixWorld))<2e-5);
 }
}
const oldParts=items.map(m=>m.geometry.clone().applyMatrix4(m.matrixWorld));const merged=mergeGeometries(oldParts,false);
assert(merged);oldParts.forEach(g=>g.dispose());merged.computeBoundingBox();v.mesh.computeBoundingBox();
assert(v.mesh.boundingBox.min.distanceTo(merged.boundingBox.min)<1e-4&&v.mesh.boundingBox.max.distanceTo(merged.boundingBox.max)<1e-4);
assert.equal(uniformStaticInstance(items.slice(0,7)),null);
const different=new T.Mesh(new T.BoxGeometry(1,1,1),mat);different.updateMatrixWorld();
assert.equal(uniformStaticInstance([...items.slice(1),different]),null);
items[0].visible=false;assert.equal(uniformStaticInstance(items),null);items[0].visible=true;
items[0].scale.x=-1;items[0].updateMatrixWorld();assert.equal(uniformStaticInstance(items),null);
v.mesh.dispose();v.mesh.geometry.dispose();merged.dispose();geo.dispose();mat.dispose();
console.log("PASS 48 original transforms/triangles/bounds and fallback checks; saved bytes",v.savedBytes);
