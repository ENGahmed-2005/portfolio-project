const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-motion-'));
try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/lib/cityMotion.ts','--module','commonjs','--target','es2020','--outDir',dir,'--skipLibCheck']);
 const m=require(path.join(dir,'cityMotion.js'));let s=m.idleCityMotion;
 for(let i=0;i<3;i++){s=m.measureCityMotion(s,0,0,.1,true);assert(!s.blocked)}
 s=m.measureCityMotion(s,0,0,.1,true);assert(s.blocked&&s.speed===0);assert.equal(m.cityWalkAnimation(s.speed,0),'Idle');
 s=m.measureCityMotion(s,.3,.4,.1,true);assert.equal(s.speed,5);assert(!s.blocked);assert.equal(m.cityWalkAnimation(s.speed,0),'Run');assert.equal(m.citySpeedKmh(s.speed),18);
 s=m.measureCityMotion(s,0,.24,.1,true,true);assert(Math.abs(s.speed+2.4)<1e-9);assert.equal(m.citySpeedKmh(s.speed),9);
 let gait='Walk';for(const v of [4.12,4.23,4.05,4.28]){gait=m.cityWalkAnimation(v,0,gait);assert.equal(gait,'Walk')}
 gait=m.cityWalkAnimation(4.5,0,gait);assert.equal(gait,'Run');
 for(const v of [4.23,4.02,3.91,4.28]){gait=m.cityWalkAnimation(v,0,gait);assert.equal(gait,'Run')}
 assert.equal(m.cityWalkAnimation(3.3,0,gait),'Walk');assert.equal(m.cityWalkAnimation(0,0,gait),'Idle');assert.equal(m.cityWalkAnimation(4.5,.1,gait),'Jump');
 assert.equal(m.cityWalkAnimation(3.3,0),'Walk');assert.equal(m.cityWalkAnimation(5,1),'Jump');assert.equal(m.citySpeedKmh(6.8),24);
 s=m.measureCityMotion(s,0,0,.18,false);assert.deepEqual(s,m.idleCityMotion);assert.deepEqual(m.measureCityMotion(s,2,2,0,true),m.idleCityMotion);
 assert(m.hasCityMotionIntent(0,true));assert(m.hasCityMotionIntent(-3.5,false));assert(!m.hasCityMotionIntent(0,false));
 // Diagonal input against a wall produces horizontal travel, not a diagonal gait.
 const angular=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));
 assert(angular(m.stepWalkingHeading(-Math.PI,.707,.707,.35,0,.18),-Math.PI/2)<1e-9);
 assert(angular(m.stepWalkingHeading(0,.707,.707,0,.35,.18),-Math.PI)<1e-9);
 assert(angular(m.stepWalkingHeading(0,.707,.707,.1,.1,.18),-3*Math.PI/4)<1e-9);
 assert(angular(m.stepWalkingHeading(0,.707,.707,0,0,.18),-3*Math.PI/4)<1e-9);
 assert(angular(m.stepWalkingHeading(0,1,0,.0001,.0001,.18),-Math.PI/2)<1e-9);
 assert.equal(m.stepWalkingHeading(.4,0,0,0,0,.18),.4);
 assert.equal(m.stepWalkingHeading(.4,1,1,NaN,0,.18),.4);
 assert.equal(m.stepWalkingHeading(.4,1,1,1,0,0),.4);
 let body=-Math.PI;for(let i=0;i<16;i++)body=m.stepWalkingHeading(body,.7,.7,.04,0,.016);assert(angular(body,-Math.PI/2)<.06);
 console.log('Achieved planar speed, debounced blocked input, signed reverse, release, invalid dt, animation and correct km/h conversion passed.');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
