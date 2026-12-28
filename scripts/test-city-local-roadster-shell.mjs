import assert from 'node:assert/strict';
import * as T from 'three';
import {localRoadsterBodyProfiles,createCityLocalRoadsterShell} from '../src/components/cityLocalRoadsterShell.ts';
const profiles=localRoadsterBodyProfiles();
assert(profiles.length>=45&&profiles.every((p,i)=>Object.values(p).every(Number.isFinite)&&p.inner<.49&&p.arch>p.floor&&p.arch<p.shoulder&&(!i||p.z>profiles[i-1].z)),profiles);
let minClearance=Infinity;
const swept=Math.hypot(.381,.15);
for(const axle of [-1.05,1.05])for(let i=0;i<=1000;i++){
 const dz=-swept+2*swept*i/1000,z=axle+dz,k=profiles.findIndex(p=>p.z>=z),a=profiles[k-1],b=profiles[k],t=(z-a.z)/(b.z-a.z);
 const lip=a.arch+(b.arch-a.arch)*t,y=.38+Math.sqrt(Math.max(0,swept*swept-dz*dz));
 minClearance=Math.min(minClearance,lip-y);
}
assert(minClearance>.024,minClearance);
const paint=new T.MeshStandardMaterial({color:'#9b2535'}),glass=new T.MeshStandardMaterial({color:'#182127'}),trim=new T.MeshStandardMaterial({color:'#283435'});
const shell=createCityLocalRoadsterShell(paint,glass,trim),bounds=new T.Box3().setFromObject(shell);
let triangles=0,meshes=0;
shell.traverse(o=>{if(o.isMesh){meshes++;const g=o.geometry;assert(g.attributes.position.array.every(Number.isFinite));assert(g.attributes.normal.array.every(Number.isFinite));triangles+=(g.index?.count??g.attributes.position.count)/3;assert(g.index.array.every(i=>i<g.attributes.position.count));g.dispose();}});
assert.equal(meshes,4);assert(triangles>=1100&&triangles<1600,{triangles,meshes});
assert(bounds.min.x>=-1.03&&bounds.max.x<=1.03&&bounds.min.y>=.33&&bounds.max.y<1.40&&bounds.min.z>=-1.80&&bounds.max.z<=1.71,bounds);
assert(shell.children.filter(m=>m.material===paint).length===2);assert(shell.children.filter(m=>m.material===glass).length===1);
console.log('Original local roadster',triangles,'triangles',meshes,'meshes, conservative swept-wheel clearance',minClearance.toFixed(5),'m.');
