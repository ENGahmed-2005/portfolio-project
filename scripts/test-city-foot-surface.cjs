const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-foot-surface-'));
try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/lib/cityFootSurface.ts','--module','nodenext','--moduleResolution','nodenext','--target','es2022','--outDir',dir,'--skipLibCheck'],{stdio:'inherit'});
 const {cityFootSurface,footstepProfile}=require(path.join(dir,'cityFootSurface.js'));
 assert.equal(cityFootSurface(0,89),"asphalt");assert.equal(cityFootSurface(8,0),"pavement");assert.equal(cityFootSurface(-79,57),"asphalt");
 assert.equal(cityFootSurface(-137,60),"sand");assert.equal(cityFootSurface(-145,44),"pavement");assert.equal(cityFootSurface(134.2,155.3),"earth");
 for(const [id,kind,floor] of [["rukza",undefined,"wood"],["khotwa",undefined,"tile"],["skills",undefined,"pavement"],["building-89","home","wood"],["building-88","shop","tile"]]){
  const interior={id,kind,near:null};
  assert.equal(cityFootSurface(900,905.7,interior),"carpet");assert.equal(cityFootSurface(903,904,interior),floor);
 }
 const surfaces=["asphalt","pavement","sand","earth","wood","tile","carpet"];
 assert.equal(new Set(surfaces.map(s=>footstepProfile(s).grain)).size,7);
 for(const s of surfaces){const p=footstepProfile(s);assert(p.grain>=300&&p.grain<=1800&&p.life>=.08&&p.life<=.2&&p.attack>0&&p.attack<p.life&&p.peak<=.15&&p.bodyGain<=.04)}
 assert(footstepProfile("carpet").peak<footstepProfile("tile").peak);assert(footstepProfile("wood").bodyGain>footstepProfile("asphalt").bodyGain);
 console.log("Seven distinct bounded original local footstep profiles mapped to actual road and room surfaces.");
}finally{fs.rmSync(dir,{recursive:true,force:true})}
