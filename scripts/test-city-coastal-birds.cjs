const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-birds-'));
try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/lib/cityCoastalBirdsData.ts','--module','commonjs','--target','es2020','--outDir',dir,'--skipLibCheck']);
 const m=require(path.join(dir,'cityCoastalBirdsData.js'));
 assert.equal(m.COASTAL_BIRD_COUNT,7);
 for(let i=0;i<m.COASTAL_BIRD_COUNT;i++){
  for(let t=0;t<120;t+=.25){const p=m.coastalBirdPose(i,t);assert(p.x<-135&&p.x>-180&&p.y>=4&&p.y<10&&p.z>3&&p.z<80&&Math.abs(p.flap)<.5);assert(Object.values(p).every(Number.isFinite))}
  assert.notDeepEqual(m.coastalBirdPose(i,0),m.coastalBirdPose(i,2));assert.deepEqual(m.coastalBirdPose(i,0),m.coastalBirdPose(i,0));
 }
 assert(m.coastalBirdsVisible(-122,44,false,false));
 assert(!m.coastalBirdsVisible(-122,44,true,false));assert(!m.coastalBirdsVisible(-122,44,false,true));assert(!m.coastalBirdsVisible(116,-155,false,false));assert(!m.coastalBirdsVisible(-122,-155,false,false));
 console.log('Seven deterministic seabird flight paths over sea, bounded altitude, continuous poses, night/top/inland/quiet-area guards passed.');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
