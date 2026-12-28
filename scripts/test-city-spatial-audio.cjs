const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-audio-'));
try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/lib/citySpatialAudio.ts','--module','commonjs','--target','es2020','--outDir',dir,'--skipLibCheck']);
 const {cityAudioField,neutralAudioField,soundFalloff,soundPan}=require(path.join(dir,'citySpatialAudio.js'));
 const {places,kioskPosition,coastalShoreX,canals}=require(path.join(dir,'city.js'));
 assert.equal(soundFalloff(0,2,18),1);assert.equal(soundFalloff(2,2,18),1);
 assert.equal(soundFalloff(10,2,18),.5);assert.equal(soundFalloff(18,2,18),0);
 assert.equal(soundFalloff(Infinity,2,18),0);
 assert.equal(soundPan(-3,0,0,.72),-.72);assert.equal(soundPan(3,0,0,.72),.72);
 assert(Math.abs(soundPan(-3,0,Math.PI,.72)-.72)<1e-9);
 assert.equal(soundPan(0,0,0,.85),0);assert.equal(soundPan(1,1,undefined,.85),0);
 const coast=cityAudioField(-122,44,0,true),far=cityAudioField(53,-56,0,true);
 assert(coast.waterLevel>.9&&coast.waterPan<-.65);assert.equal(far.waterLevel,0);
 assert.equal(cityAudioField(-122,44,Math.PI,true).waterPan,-coast.waterPan);
 const headingUnknown=cityAudioField(-122,44,undefined,true);assert.equal(headingUnknown.waterPan,0);assert.equal(headingUnknown.waterLevel,coast.waterLevel);
 assert.deepEqual(cityAudioField(-122,44,0,false),neutralAudioField);assert.deepEqual(cityAudioField(NaN,44,0,true),neutralAudioField);
 const sea=coastalShoreX(44);
 let last=1;
 for(let d=20;d<=75;d+=.25){
  const f=cityAudioField(sea+d,44,0,true);assert(f.waterLevel<=last+.001);last=f.waterLevel;
 }
 const canal=canals[0];
 const left=cityAudioField(72,canal.z-3,Math.PI/2,true),right=cityAudioField(72,canal.z+3,Math.PI/2,true);
 assert.equal(left.waterLevel,right.waterLevel);assert(Math.abs(left.waterPan+right.waterPan)<1e-8);assert.equal(cityAudioField(72,canal.z,Math.PI/2,true).waterPan,0);
 assert(left.waterLevel>.6&&left.waterPan<0&&right.waterPan>0);
 for(const p of places){const [x,z]=kioskPosition(p),f=cityAudioField(x,z,0,true);assert.equal(f.typingSource,p.id);assert.equal(f.typingLevel,1);assert.equal(f.typingPan,0);}
 const exp=places.find(p=>p.id==='experience'),[x,z]=kioskPosition(exp);
 const near=cityAudioField(x+2.5,z,0,true),away=cityAudioField(x-9,z,0,true);
 assert.equal(near.typingSource,'experience');assert.equal(away.typingSource,'experience');assert(near.typingLevel>.98&&away.typingLevel<.7&&away.typingLevel>.4);assert(near.typingPan<-.65);
 assert.equal(cityAudioField(x-9,z,Math.PI,true).typingPan,-away.typingPan);assert(away.typingPan>.65);
 // East of the original exhibit, the relocated Khotwa console now has
 // the strongest physical signal. Verify the blend rather than freezing
 // the former source ID at a point whose surroundings have changed.
 const east=cityAudioField(x+9,z,0,true),k=places.find(p=>p.id==='khotwa'),[kx,kz]=kioskPosition(k);
 assert.equal(east.typingSource,'khotwa');assert(Math.abs(east.typingLevel-soundFalloff(Math.hypot(kx-x-9,kz-z),2,18))<.001);
 assert(Math.abs(east.typingPan)<.1);assert.equal(cityAudioField(x+9,z,Math.PI,true).typingPan,-east.typingPan);
 let prev=null;
 for(let ix=-126;ix<=169;ix++)for(let iz=-211;iz<=211;iz+=3){
  const a=cityAudioField(ix,iz,.2,true);assert(a.waterLevel>=0&&a.waterLevel<=1&&a.typingLevel>=0&&a.typingLevel<=1&&Math.abs(a.waterPan)<=.72&&Math.abs(a.typingPan)<=.85);
  if(iz===-211){if(prev){assert(Math.abs(a.waterLevel-prev.waterLevel)<.07);assert(Math.abs(a.typingLevel-prev.typingLevel)<.1);}prev=a;}
 }
 console.log('PASS actual coastline/canal/kiosk distance and pan fields, map/invalid/unknown heading, bounded falloff and overlap', {coast,far,left,right,near,away});
}finally{fs.rmSync(dir,{recursive:true,force:true});}
