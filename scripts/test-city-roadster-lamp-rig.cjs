const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process'),T=require('three');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-roadster-lamp-'));
try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/components/cityRoadsterLampRig.ts','src/lib/cityRoadsterSignal.ts','--rootDir','src','--module','nodenext','--moduleResolution','nodenext','--target','es2020','--outDir',dir,'--skipLibCheck']);
 fs.symlinkSync(path.resolve('node_modules'),path.join(dir,'node_modules'),'dir');
 const {prepareRoadsterLampRig}=require(path.join(dir,'components/cityRoadsterLampRig.js'));
 const {roadsterLampLevels}=require(path.join(dir,'lib/cityRoadsterSignal.js'));
 // Inspect actual local licensed GLB names and material assignments, then
 // exercise isolated material ownership without relying on a mock renderer.
 const buf=fs.readFileSync('public/models/amk-roadster.glb'),data=JSON.parse(buf.subarray(20,20+buf.readUInt32LE(12)));
 const originals=data.materials.map(x=>new T.MeshStandardMaterial({name:x.name,emissive:"#000000"}));
 const root=new T.Group(),g=new T.BoxGeometry(1,1,1),nodes=[];
 for(const n of data.nodes){if(n.mesh===undefined)continue;
  const prim=data.meshes[n.mesh].primitives[0];if(prim.material===undefined)continue;
  const mesh=new T.Mesh(g,originals[prim.material]);mesh.name=n.name;mesh.userData.name=n.name;root.add(mesh);nodes.push(mesh)
 }
 const indicator=nodes.find(o=>o.name==='roadster.026_indicator left_0'),old=indicator.material;
 const rearNodes=nodes.filter(o=>/Glass rear lights main/.test(o.name));assert.equal(rearNodes.length,3);assert(rearNodes.every(o=>o.material===old));
 const rig=prepareRoadsterLampRig(root);assert.equal(rig.frontMeshes,3);assert.equal(rig.rearMeshes,3);assert.equal(rig.tailMeshes,1);
 assert.equal(rig.rearMaterials,1);assert.equal(rig.tailMaterials,1);assert.equal(rig.frontMaterials,2);
 assert(rearNodes.every(o=>o.material!==old&&o.material===rearNodes[0].material));assert.equal(indicator.material,old);
 const levels=roadsterLampLevels('night',true);rig.apply(levels);
 assert.equal(rearNodes[0].material.emissiveIntensity,levels.rear);assert.deepEqual(rig.snapshot(),{front:levels.front,rear:levels.rear,tail:levels.tail});assert.equal(indicator.material.emissiveIntensity,1);assert.equal(old.emissive.getHex(),0);
 assert.equal(g.attributes.position.count,24);console.log('PASS actual roadster GLB lamp names, isolated rear material, preserved shared indicator and geometry');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
