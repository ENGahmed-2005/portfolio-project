const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-arena-tip-'));
try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/lib/cityArenaPracticeTip.ts','--module','commonjs','--target','es2020','--outDir',dir,'--skipLibCheck']);
 const {arenaPracticeTip}=require(path.join(dir,'cityArenaPracticeTip.js'));
 const empty={pulses:0,effectivePulses:0,damageEvents:0,pickups:0,clearedWaves:0};
 for(const [data,id] of [[{},'first-pulse'],[{pulses:5,effectivePulses:2},'timing'],[{pulses:4,effectivePulses:2},'review'],[{pulses:4,effectivePulses:3,damageEvents:2},'recharge'],[{pulses:8,effectivePulses:5,pickups:1,damageEvents:2,clearedWaves:3},'complete'],[{pulses:8,effectivePulses:5,pickups:1,damageEvents:2,clearedWaves:2},'review']]){
  const input=Object.freeze({...empty,...data});const result=arenaPracticeTip(input);assert.equal(result.id,id);assert.ok(result.en.length>20&&result.ar.length>20);assert.match(result.ar,/[\u0600-\u06ff]/)
 }
 console.log('All five fictional practice tips and exact half-threshold passed.');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
