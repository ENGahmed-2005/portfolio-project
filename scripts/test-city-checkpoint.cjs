const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-checkpoint-'));
try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/lib/cityCheckpoint.ts','--module','commonjs','--target','es2020','--outDir',dir,'--skipLibCheck']);
 const {normalizeCityCheckpoint}=require(path.join(dir,'cityCheckpoint.js'));
 for(const id of ['experience','khotwa','menupilot','rukza','process','contact','archive','skills','services'])assert.equal(normalizeCityCheckpoint(id),id);
 for(const v of [null,undefined,'bad-coordinates','__proto__',{x:366,z:3},['archive'],0,'Archive'])assert.equal(normalizeCityCheckpoint(v),null);
 console.log('Nine safe station IDs only; invalid state and coordinates rejected.');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
