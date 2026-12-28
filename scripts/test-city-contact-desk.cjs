const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-contact-desk-'));
try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/components/cityContactDesk.ts','--module','nodenext','--moduleResolution','nodenext','--target','es2022','--outDir',dir,'--skipLibCheck'],{stdio:'inherit'});
 fs.symlinkSync(path.resolve('node_modules'),path.join(dir,'node_modules'),'dir');
 const {contactDeskGeometry,contactDeskFaces}=require(path.join(dir,'cityContactDesk.js'));
 const rows=contactDeskGeometry(),count=rows.reduce((sum,r)=>sum+r.triangles,0);assert.equal(rows.length,4);assert(count>1500&&count<8492,count);
 const check=g=>{const b=g.boundingBox;assert(b.min.x>=-2.3&&b.max.x<=2.3&&b.min.z>=-6.525&&b.max.z<=-5.075&&b.min.y>=0&&b.max.y<2.3,JSON.stringify(b));for(const k of ['position','normal'])assert(Array.from(g.attributes[k].array).every(Number.isFinite))};
 for(const r of rows){check(r.geometry);assert.equal(r.geometry.attributes.color.count,r.geometry.attributes.position.count);r.geometry.dispose()}
 const f=contactDeskFaces();check(f);assert.equal(f.index.count,24);assert(Array.from(f.attributes.uv.array).every(x=>x>=0&&x<=1&&Number.isFinite(x)));f.dispose();
 console.log('PASS original contact reception',count+8,'triangles, four geometry batches + one atlas, unchanged desk bounds');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
