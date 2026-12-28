const fs=require('fs'),os=require('os'),path=require('path'),assert=require('assert/strict'),{execFileSync}=require('child_process');
const T=require('three'),dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-moorings-'));
try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/components/cityHarborMoorings.ts','src/lib/cityBoating.ts','--module','nodenext','--moduleResolution','nodenext','--target','es2022','--outDir',dir,'--skipLibCheck']);
 fs.symlinkSync(path.resolve('node_modules'),path.join(dir,'node_modules'),'dir');
 const {harborBoats}=require(path.join(dir,'lib/cityHarborBoatsData.js')),b=require(path.join(dir,'lib/cityBoating.js')),m=require(path.join(dir,'components/cityHarborMoorings.js'));
 const scene=new T.Group(),rows=harborBoats.map(spec=>{const fallback=new T.Group();fallback.position.set(spec.x,-.07,spec.z);fallback.rotation.y=spec.yaw;scene.add(fallback);return {spec,fallback}});
 assert.equal(rows.length,18);
 for(const r of rows){const p=m.harborMooringPosition(r.spec);assert(Math.hypot(p.x-r.spec.x,p.z-r.spec.z)+m.MOORING_RADIUS<r.spec.length*.5+.75);assert(!b.boatOnWater(p.x,p.z),p)}
 const rig=m.createHarborMoorings(scene,harborBoats);
 assert(rig.totalTriangles<4000,rig.totalTriangles);
 let s=rig.update(0,true,rows);assert.equal(s.floats,18);assert.equal(s.lines,18);assert.equal(s.triangles,rig.totalTriangles);assert.equal(rig.rope.count,54);assert.equal(rig.body.count,18);assert.equal(rig.cap.count,18);
 const matrix=new T.Matrix4(),pos=new T.Vector3(),q=new T.Quaternion(),scale=new T.Vector3(),direction=new T.Vector3(),ends=(mesh,i)=>{mesh.getMatrixAt(i,matrix);matrix.decompose(pos,q,scale);direction.set(0,scale.y*.5,0).applyQuaternion(q);return [pos.clone().sub(direction),pos.clone().add(direction)]};
 const end1=ends(rig.rope,0),start2=ends(rig.rope,1),end3=ends(rig.rope,2);assert(end1[1].distanceTo(start2[0])<1e-4);
 const goal=m.harborMooringPosition(rows[0].spec);assert(end3[1].distanceTo(new T.Vector3(goal.x,.16,goal.z))<1e-4,end3[1]);
 const frozen=rig.update(0,true,rows);assert.deepEqual(frozen,s);
 rows[0].fallback.rotation.x=.05;rows[0].fallback.position.y=-.015;
 s=rig.update(0,true,rows);assert.equal(s.transforms,frozen.transforms+1);assert(ends(rig.rope,0)[0].distanceTo(end1[0])>.01);
 rows[1].fallback.visible=false;rows[5].fallback.visible=false;
 s=rig.update(.4,true,rows);assert.equal(s.lines,16);assert.equal(rig.rope.count,48);assert.equal(s.floats,18);assert(s.triangles<rig.totalTriangles);
 for(const mesh of [rig.body,rig.cap,rig.rope])assert(mesh.instanceMatrix.array.every(Number.isFinite));
 s=rig.update(.4,false,rows);assert(!s.visible&&!rig.body.visible&&!rig.cap.visible&&!rig.rope.visible);assert.equal(s.triangles,0);
 console.log('PASS 18 safe visual floats inside existing boat bounds, local cleat line alignment, shared pose changes, freeze, HD replacement and range visibility, triangles',rig.totalTriangles);
 for(const mesh of [rig.body,rig.cap,rig.rope]){mesh.geometry.dispose();mesh.material.dispose();mesh.dispose()}
}finally{fs.rmSync(dir,{recursive:true,force:true})}
