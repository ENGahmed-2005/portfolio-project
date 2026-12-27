import assert from 'node:assert/strict';
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {partitionStaticBatch,staticTriangleCount,STATIC_BATCH_CELL} from '../src/components/cityStaticBatchCells.ts';
const material=new T.MeshStandardMaterial(),items=[];
for(let x=-180;x<=180;x+=30)for(let z=-180;z<=180;z+=30){
 const g=new T.SphereGeometry(1,16,10),m=new T.Mesh(g,material);m.position.set(x,1,z);m.rotation.y=(x+z)*.005;m.scale.set(1.2,2,.8);m.updateMatrixWorld(true);items.push(m)
}
const cells=partitionStaticBatch(items);
assert(cells.length>1&&cells.length<=32);
assert.equal(new Set(cells.flatMap(c=>c.items)).size,items.length);
assert.equal(cells.flatMap(c=>c.items).length,items.length);
const merge=ms=>{const parts=ms.map(m=>m.geometry.clone().applyMatrix4(m.matrixWorld));const g=mergeGeometries(parts,false);parts.forEach(g=>g.dispose());g.computeBoundingSphere();return g};
const old=merge(items),next=cells.map(c=>merge(c.items));
assert.equal(old.index.count,next.reduce((n,g)=>n+g.index.count,0));
function faceBag(geos){const bag=[];for(const g of geos){const attrs=['position','normal','uv'].map(n=>g.attributes[n]);for(let i=0;i<g.index.count;i+=3){const face=[];for(let k=0;k<3;k++){const vi=g.index.getX(i+k);for(const a of attrs)for(let j=0;j<a.itemSize;j++)face.push(a.array[vi*a.itemSize+j]);}bag.push(face.join(','))}}return bag.sort()}
assert.deepEqual(faceBag([old]),faceBag(next));
const cam=new T.PerspectiveCamera(50,1,.1,150);cam.position.set(1,3,1);cam.lookAt(0,2,-100);cam.updateMatrixWorld(true);cam.updateProjectionMatrix();
const frustum=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
const visible=next.filter(g=>frustum.intersectsSphere(g.boundingSphere)).reduce((n,g)=>n+g.index.count/3,0);
assert(visible<old.index.count/3*.6&&visible>0,{visible,total:old.index.count/3});
assert.equal(partitionStaticBatch(items.slice(0,3)).length,1);
console.log('PASS exact world-space triangle attributes / native frustum',cells.length,visible,old.index.count/3,STATIC_BATCH_CELL);
