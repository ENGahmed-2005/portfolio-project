const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),cp=require('node:child_process');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-courier-progress-'));
try{
 cp.execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/lib/cityProgress.ts','--module','commonjs','--target','es2020','--skipLibCheck','--outDir',dir],{stdio:'inherit'});
 const {normalizeProgress,emptyProgress,xpFor,CITY_COURIER_XP}=require(path.join(dir,'cityProgress.js'));
 const p=normalizeProgress({visited:['experience'],completed:['khotwa'],collected:['f01'],destroyed:['c01']});
 assert.equal(p.courierCompleted,false);
 const withBadge=normalizeProgress({...p,courierCompleted:true});
 assert.equal(xpFor(withBadge)-xpFor(p),CITY_COURIER_XP);
 assert.equal(xpFor(normalizeProgress(JSON.parse(JSON.stringify(withBadge)))),xpFor(withBadge));
 for(const x of [1,'true',[],{},null])assert.equal(normalizeProgress({...p,courierCompleted:x}).courierCompleted,false);
 assert.equal(xpFor(emptyProgress),0);assert.equal(emptyProgress.courierCompleted,false);
 assert.equal(p.garagePaint,'crimson');
 assert.equal(normalizeProgress({...p,garagePaint:'bronze'}).garagePaint,'crimson');
 assert.equal(normalizeProgress({...p,garagePaint:'teal'}).garagePaint,'crimson');
 assert.equal(normalizeProgress({...withBadge,garagePaint:'teal'}).garagePaint,'teal');
 assert.equal(xpFor(normalizeProgress({...withBadge,garagePaint:'teal'})),xpFor(withBadge));
 assert.equal(emptyProgress.garagePaint,'crimson');
 console.log('PASS legacy progress compatibility, strict persisted badge, one reward, empty reset');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
