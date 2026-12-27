const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),T=require('three'),ts=require('typescript');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-palm-'));
try{
 fs.symlinkSync(path.resolve('node_modules'),path.join(dir,'node_modules'),'dir');
 fs.writeFileSync(path.join(dir,'cityDatePalm.cjs'),ts.transpileModule(fs.readFileSync('src/components/cityDatePalm.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText);
 const {createDatePalm}=require(path.join(dir,'cityDatePalm.cjs'));
 const bm=new T.MeshStandardMaterial({vertexColors:true}),fm=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide});
 for(const [x,z,s] of [[-120.4,47,.92],[-120.4,87,1.08],[-120.4,-83,.84]]){
  const t=createDatePalm(x,z,s,bm,fm),g=t.trunk.geometry,l=t.leaf.geometry;
  assert.equal(t.frondTriangles,1248);assert.equal(t.barkTriangles,500);
  assert.equal(t.trunk.material,bm);assert.equal(t.leaf.material,fm);
  for(const geo of [g,l]){for(const key of ['position','normal','color'])assert([...geo.attributes[key].array].every(Number.isFinite));assert(Math.max(...geo.index.array)<geo.attributes.position.count);geo.computeBoundingBox();}
  assert(Math.abs(g.boundingBox.min.y)<1e-5&&Math.abs(g.boundingBox.max.y-4.3*s)<1e-5);
  assert(g.boundingBox.min.x>x-.32*s&&g.boundingBox.max.x<x+.32*s);
  assert(l.boundingBox.max.y<5.65*s&&l.boundingBox.min.y>3.0*s);
  const w=l.attributes.amkWindWeight;assert.equal(w.count,l.attributes.position.count);assert([...w.array].every(v=>v>=0&&v<=1));assert(Math.max(...w.array)===1);
  // At least half of trunk per-vertex normals face outward; caps need not.
  const p=g.attributes.position,n=g.attributes.normal;let outward=0;
  for(let i=0;i<250;i++)if((p.getX(i)-x)*n.getX(i)+(p.getZ(i)-z)*n.getZ(i)>0)outward++;
  assert(outward>220,outward);
  for(const geo of [g,l])geo.dispose();
 }
 bm.dispose();fm.dispose();console.log('Original two-mesh palms: 1248 folded frond + 500 bark triangles, bounds/normals and wind weights pass');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
