const assert=require("node:assert/strict");
const fs=require("node:fs"),os=require("node:os"),path=require("node:path");
const {execFileSync}=require("node:child_process");
const temp=fs.mkdtempSync(path.join(os.tmpdir(),"amk-courier-"));
try{
 execFileSync(process.execPath,["node_modules/typescript/bin/tsc","src/lib/cityCourier.ts","--module","commonjs","--target","es2020","--outDir",temp,"--skipLibCheck"],{stdio:"inherit"});
 const {places}=require(path.join(temp,"city.js"));
 const {COURIER_STATIONS,COURIER_STAMP_RADIUS,startCourier,observeCourier,confirmCourier,courierTarget,courierProgress,cancelCourier,courierJustCompleted}=require(path.join(temp,"cityCourier.js"));
 const station=(id)=>{const [x,z]=places.find(p=>p.id===id).bay;return {x,z}};
 const sample=(p,travelDistance=10,travelEpoch=4,walking=true)=>({...p,travelDistance,travelEpoch,walking});
 const origin=station("experience"),school=station("khotwa"),cafe=station("menupilot");
 assert.deepEqual(COURIER_STATIONS,["experience","khotwa","menupilot"]);
 assert.equal(COURIER_STAMP_RADIUS,3);
 let run=startCourier(sample(origin));
 assert.equal(run.stamps.length,0);
 assert.equal(courierProgress(run).eligible,true);
 const first=confirmCourier(run,sample(origin));
 assert.equal(first.notice,"stamped");
 assert.equal(first.stamps.length,1);
 assert.equal(first.stamps[0].id,"experience");
 assert.equal(courierTarget(first).id,"khotwa");
 assert(!courierJustCompleted(run,first));
 assert.equal(confirmCourier(first,sample(origin)).notice,"too-far");
 assert.equal(confirmCourier(first,sample(cafe,100)).notice,"too-far");
 assert.equal(confirmCourier(first,sample(cafe,100)).stamps.length,1);
 console.log("PASS ordered first stamp, duplicate and skipped-location blocked");

 for(const malformed of [null,{},false,"string",{...sample(origin),walking:null},{...sample(origin),x:NaN},{...sample(origin),z:Infinity},{...sample(origin),travelDistance:-1},{...sample(origin),travelDistance:Infinity},{...sample(origin),travelEpoch:1.3},{...sample(origin),travelEpoch:-1}]){
   assert.equal(startCourier(malformed).status,"invalidated");
   const observed=observeCourier(first,malformed);
   assert.equal(observed.status,"invalidated");
 }
 assert.equal(observeCourier(first,sample(origin,9)).reason,"travel-distance-regressed");
 const teleported=observeCourier(first,sample(school,10,5));
 assert.equal(teleported.reason,"travel-epoch-changed");
 assert.equal(confirmCourier(teleported,sample(school,100,5)),teleported);
 assert.equal(observeCourier(first,sample(school,10,4)).reason,"unexplained-position-change");
 console.log("PASS malformed snapshots, counter regression, epoch teleport, unexplained movement");

 // Even touching the edges of both stamp radii can be insufficient travel.
 const leg=Math.hypot(school.x-origin.x,school.z-origin.z),ux=(school.x-origin.x)/leg,uz=(school.z-origin.z)/leg;
 const startEdge={x:origin.x+ux*2.95,z:origin.z+uz*2.95},endEdge={x:school.x-ux*2.95,z:school.z-uz*2.95};
 let edgeRun=confirmCourier(startCourier(sample(startEdge)),sample(startEdge));
 const distance=Math.hypot(startEdge.x-endEdge.x,startEdge.z-endEdge.z);
 const waiting=confirmCourier(edgeRun,sample(endEdge,10+distance));
 assert.equal(waiting.notice,"insufficient-travel");
 assert.equal(waiting.stamps.length,1);
 assert(courierProgress(waiting).legTravel<courierProgress(waiting).legRequired);
 const sufficient=confirmCourier(waiting,sample(endEdge,10+distance+2));
 assert.equal(sufficient.stamps.length,2);
 console.log("PASS physically nearby while under leg minimum; actual additional travel permits stamp");

 const driving=observeCourier(first,sample(school,30,4,false));
 assert.equal(driving.status,"active");
 const refused=confirmCourier(driving,sample(school,30,4,false));
 assert.equal(refused.notice,"exit-car");
 assert.equal(refused.stamps.length,1);
 const second=confirmCourier(refused,sample(school,30,4,true));
 assert.equal(second.stamps.length,2);
 assert.equal(second.stamps[1].id,"khotwa");
 const almost=observeCourier(second,sample(cafe,64,4,true));
 const final=confirmCourier(almost,sample(cafe,64,4,true));
 assert.equal(final.status,"completed");
 assert.equal(courierProgress(final).stamps,3);
 assert.equal(courierTarget(final),null);
 assert(courierJustCompleted(almost,final));
 assert.equal(confirmCourier(final,sample(cafe,90,4)),final);
 assert(!courierJustCompleted(final,confirmCourier(final,sample(cafe,90,4))));
 console.log("PASS driving cannot stamp until exiting, valid legs, terminal completion and replay");

 const cancelled=cancelCourier(second);
 assert.equal(cancelled.status,"cancelled");
 assert.equal(confirmCourier(cancelled,sample(cafe,64)),cancelled);
 assert(!courierJustCompleted(cancelled,final));
 const restarted=startCourier(sample(cafe,70,4));
 assert.equal(restarted.stamps.length,0);
 assert.equal(courierTarget(restarted).id,"experience");
 assert.equal(confirmCourier(restarted,sample(cafe,70,4)).notice,"too-far");
 console.log("PASS cancellation/restart does not restore stamps");
}finally{fs.rmSync(temp,{recursive:true,force:true})}
