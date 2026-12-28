const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-water-rain-'));
try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/components/cityWater.ts','--module','nodenext','--moduleResolution','nodenext','--target','es2022','--outDir',dir,'--skipLibCheck'],{stdio:'inherit'});
 fs.symlinkSync(path.resolve('node_modules'),path.join(dir,'node_modules'),'dir');
 const {createCityWater}=require(path.join(dir,'components','cityWater.js'));
 const waters=[createCityWater({shoreX:-142}),createCityWater({channel:{z:25,width:5}}),createCityWater({foam:false})];
 for(const w of waters){
  const u=w.material.uniforms;assert.equal(u.uRain.value,0);assert.equal(u.uTime.value,0);
  w.update(3.14);w.setRain(true);assert.equal(u.uRain.value,1);assert.equal(u.uTime.value,3.14);
  w.setQuality(true);w.setNight(true);assert.equal(u.uRain.value,1);assert.equal(u.uQuality.value,1);assert.equal(u.uNight.value,1);
  w.update(4.5);assert.equal(u.uTime.value,4.5);w.update(NaN);assert.equal(u.uTime.value,4.5);
  w.setRain(false);assert.equal(u.uRain.value,0);assert.equal(u.uTime.value,4.5);
  w.setNight(false);w.setQuality(false);assert.equal(u.uRain.value,0);w.dispose();
 }
 console.log('Sea, canal and basin rain uniforms independently default off, weather on/off without resetting the shared clock, night/quality independent.');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
