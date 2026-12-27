import assert from "node:assert/strict";
import * as T from "three";
import {harborBoats} from "../src/lib/cityHarborBoatsData.ts";
import {createHarborContact} from "../src/components/cityHarborContact.ts";
const original=JSON.stringify(harborBoats),scene=new T.Scene(),contact=createHarborContact(scene,harborBoats),m=contact.mesh;
assert.equal(scene.children.length,1);assert.equal(m.count,18);assert.equal(contact.triangles,36);
assert.equal(m.geometry.index.count/3,2);assert.equal(m.geometry.getAttribute("boatPhase").count,18);
assert.equal(m.material.transparent,true);assert.equal(m.material.depthWrite,false);
const matrix=new T.Matrix4(),pos=new T.Vector3(),scale=new T.Vector3(),q=new T.Quaternion();
for(const [i,b] of harborBoats.entries()){
 m.getMatrixAt(i,matrix);matrix.decompose(pos,q,scale);
 assert.ok(Math.abs(pos.x-b.x)<1e-5&&Math.abs(pos.z-b.z)<1e-5&&Math.abs(pos.y+.104)<1e-6);
 assert.ok(Math.abs(scale.x-b.beam*1.58)<1e-6&&Math.abs(scale.z-b.length*1.28)<1e-6);
}
assert.deepEqual(contact.update(17.2,true,false),{visible:true,count:18,phase:17.2});
assert.deepEqual(contact.update(17.2,true,true),{visible:true,count:18,phase:17.2});
assert.equal(m.material.uniforms.uNight.value,1);
assert.deepEqual(contact.update(17.2,false,false),{visible:false,count:0,phase:17.2});
assert.equal(JSON.stringify(harborBoats),original);
m.geometry.dispose();m.material.dispose();
console.log("PASS one original 36-triangle water contact batch, boat transforms and physical specs unchanged, night/freeze/visibility");
