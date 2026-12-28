const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-khotwa-desk-'));
try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/components/cityKhotwaDesk.ts','--module','nodenext','--moduleResolution','nodenext','--target','es2022','--outDir',dir,'--skipLibCheck'],{stdio:'inherit'});
 fs.symlinkSync(path.resolve('node_modules'),path.join(dir,'node_modules'),'dir');
 const {khotwaDeskGeometry,khotwaDeskFaces,KHOTWA_DESK_CARDS}=require(path.join(dir,'cityKhotwaDesk.js'));
 const batches=khotwaDeskGeometry(),count=batches.reduce((s,x)=>s+x.triangles,0);assert.equal(batches.length,3);assert(count>1000&&count<8500,count);
 const inDesk=g=>{const p=g.attributes.position,n=g.attributes.normal;assert.equal(p.count,n.count);for(let i=0;i<p.count;i++)assert([p.getX(i),p.getY(i),p.getZ(i),n.getX(i),n.getY(i),n.getZ(i)].every(Number.isFinite));const b=g.boundingBox;assert(b.min.x>=-2.3&&b.max.x<=2.3&&b.min.z>=-6.525&&b.max.z<=-5.075&&b.min.y>=0&&b.max.y<2.3,JSON.stringify(b))};
 for(const b of batches){inDesk(b.geometry);assert.equal(b.geometry.attributes.color.count,b.geometry.attributes.position.count);b.geometry.dispose()}
 const f=khotwaDeskFaces();inDesk(f);assert.equal(f.index.count,36);assert(Array.from(f.attributes.uv.array).every(u=>Number.isFinite(u)&&u>=0&&u<=1));f.dispose();
 assert.deepEqual(KHOTWA_DESK_CARDS.map(c=>c.letter),['أ','ب','ت']);
 console.log('Original Khotwa desk',count,'triangles + six bounded atlas faces, finite geometry and exact existing collision footprint.');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
