const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),T=require('three'),ts=require('typescript');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-street-lamps-'));
try{
 fs.symlinkSync(path.resolve('node_modules'),path.join(dir,'node_modules'),'dir');
 fs.writeFileSync(path.join(dir,'lamps.js'),ts.transpileModule(fs.readFileSync('src/components/cityStreetLamps.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText);
 const {addCityStreetLamps,streetLampPositions,streetLampIntensity,streetPoolLevel}=require(path.join(dir,'lamps.js')),bounds={minZ:-211,maxZ:211};
 const scene=new T.Scene(),ground={canals:[{z:18,width:4.8},{z:-24.5,width:4.3},{z:96,width:6}],heightAt:()=>0},s=addCityStreetLamps(scene,bounds,ground),expected=[];for(let z=-204;z<204;z+=14)for(const x of [-6,6])expected.push({x,z});
 assert.deepEqual(s.positions,expected);assert.equal(s.positions.length,60);assert.equal(s.batches,3);assert.equal(s.group.children.length,3);assert(s.pools.length>40&&s.pools.length<60);
 const m=new T.Matrix4(),v=new T.Vector3();
 for(const mesh of s.group.children.slice(0,2)){assert(mesh.isInstancedMesh);assert.equal(mesh.count,60);const g=mesh.geometry;for(const attr of ['position','normal','color'])assert([...g.attributes[attr].array].every(Number.isFinite));g.computeBoundingBox();assert(g.boundingBox.min.y>=.099&&g.boundingBox.max.y<3.4);assert(g.boundingBox.min.x>=-.325&&g.boundingBox.max.x<=.325&&g.boundingBox.min.z>=-.16&&g.boundingBox.max.z<=.16);for(let i=0;i<60;i++){mesh.getMatrixAt(i,m);v.setFromMatrixPosition(m);assert.equal(v.x,expected[i].x);assert.equal(v.y,0);assert.equal(v.z,expected[i].z)}assert(mesh.boundingSphere.radius>200);}
 const pools=s.group.children[2];assert.equal(pools.count,s.pools.length);for(const q of s.pools){assert(Math.abs(q.x)+q.w/2<6);assert(ground.canals.every(c=>Math.abs(q.z-c.z)>=c.width/2+q.d/2+.85));}assert.equal(s.textures[0].image.width,32);assert(s.triangles>4000&&s.triangles<23000,s.triangles);
 for(const mode of ['morning','sunset','night','morning']){assert.equal(s.setLightMode(mode),streetLampIntensity[mode]);assert.equal(s.lensMaterial.emissiveIntensity,streetLampIntensity[mode]);assert.equal(s.poolMaterial.opacity,streetPoolLevel[mode]);assert.equal(pools.visible,mode!=="morning");}
 assert(scene.children.every(g=>!g.isLight));console.log(s.positions.length,'existing fixtures in three instance batches',s.triangles,'triangles, exact position/envelope/time emissive');
 for(const mesh of s.group.children){mesh.geometry.dispose();mesh.material.dispose();mesh.dispose();}
 s.textures.forEach(t=>t.dispose());
}finally{fs.rmSync(dir,{recursive:true,force:true})}
