import assert from "node:assert/strict";
import * as T from "three";
import {harborBoats} from "../src/lib/cityHarborBoatsData.ts";
import {createHarborBoat} from "../src/components/cityHarborBoats.ts";
const original=JSON.stringify(harborBoats),material=new T.MeshStandardMaterial();let total=0,details=0,baseline=0;
for(const b of harborBoats){
 const r=createHarborBoat(b,material);
 assert.equal(r.group.children.length,1);assert.equal(r.group.position.x,b.x);assert.equal(r.group.position.z,b.z);assert.equal(r.group.rotation.y,b.yaw);
 assert.ok(r.detailTriangles>0&&r.detailTriangles<500);assert.equal(r.group.children[0].geometry.getAttribute("position").count/3,r.triangles);
 assert.equal(r.group.children[0].material,material);
 total+=r.triangles;details+=r.detailTriangles;baseline+=r.triangles-r.detailTriangles;
 const positions=r.group.children[0].geometry.getAttribute("position");
 for(let i=0;i<positions.count;i++)assert.ok(Number.isFinite(positions.getX(i))&&Number.isFinite(positions.getY(i))&&Number.isFinite(positions.getZ(i)));
 r.group.children[0].geometry.dispose();
}
assert.equal(baseline,5212);assert.ok(total<12000&&details>1500);assert.equal(JSON.stringify(harborBoats),original);material.dispose();
console.log("PASS 18 original one-mesh boats, base geometry count",baseline,"new trim triangles",details,"total",total);
