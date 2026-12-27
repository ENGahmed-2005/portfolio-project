const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-host-progress-'));
try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/lib/cityProgress.ts','--module','commonjs','--target','es2020','--skipLibCheck','--outDir',dir],{stdio:'inherit'});
 const {normalizeProgress,emptyProgress,cityStages,stationMissionStatus,xpFor}=require(path.join(dir,'cityProgress.js'));
 assert.equal(stationMissionStatus(emptyProgress,'experience'),'available');assert.equal(stationMissionStatus(emptyProgress,'khotwa'),'available');assert.equal(stationMissionStatus(emptyProgress,'menupilot'),'later');
 let p=normalizeProgress({visited:['menupilot']});assert.equal(stationMissionStatus(p,'menupilot'),'later');
 p=normalizeProgress({...p,completed:['experience']});assert.equal(stationMissionStatus(p,'experience'),'completed');assert.equal(stationMissionStatus(p,'khotwa'),'available');assert.equal(stationMissionStatus(p,'menupilot'),'later');
 p=normalizeProgress({...p,completed:['experience','khotwa']});assert.equal(stationMissionStatus(p,'menupilot'),'available');assert.equal(stationMissionStatus(p,'rukza'),'available');assert.equal(stationMissionStatus(p,'process'),'later');
 const all=cityStages.flatMap(s=>s.ids),done=normalizeProgress({...p,completed:all}),before=xpFor(done);for(const id of all)assert.equal(stationMissionStatus(done,id),'completed');assert.equal(xpFor(done),before);
 console.log('PASS accurate story chapter state for available, later, visited without completion and all finished; no rewards or progress mutation');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
