import assert from "node:assert/strict";
import {garagePaints,GARAGE_PAINTS,GARAGE_DEFAULT_PAINT,DEFAULT_GARAGE_PAINT,GARAGE_MAX_LEVEL,getGarageOptions,canSelectGaragePaint,normalizeGaragePaint} from "../src/lib/cityGarage.ts";

assert.equal(GARAGE_DEFAULT_PAINT,"crimson");
assert.equal(DEFAULT_GARAGE_PAINT,GARAGE_DEFAULT_PAINT);
assert.equal(GARAGE_PAINTS,garagePaints);
assert.equal(garagePaints.length,5);
assert.equal(new Set(garagePaints.map(p=>p.id)).size,5);
assert(garagePaints.every(p=>/^#[0-9a-f]{6}$/i.test(p.color)&&p.en&&p.ar&&p.requirement.en&&p.requirement.ar));
assert(Object.isFrozen(garagePaints));
assert(garagePaints.every(p=>Object.isFrozen(p)&&Object.isFrozen(p.requirement)));

const ids=(level,badge)=>getGarageOptions(level,badge).filter(p=>p.unlocked).map(p=>p.id);
assert.deepEqual(ids(1,false),["crimson"]);
assert.deepEqual(ids(2,false),["crimson","olive"]);
assert.deepEqual(ids(3,false),["crimson","olive","navy"]);
assert.deepEqual(ids(4,false),["crimson","olive","navy","bronze"]);
assert.deepEqual(ids(GARAGE_MAX_LEVEL,false),ids(4,false));
assert.deepEqual(ids(1,true),["crimson","teal"]);
assert.deepEqual(ids(GARAGE_MAX_LEVEL,true),["crimson","olive","navy","bronze","teal"]);
for(const badge of [false,true]){
 let previous=new Set();
 for(let level=1;level<=GARAGE_MAX_LEVEL;level++){
  const next=new Set(ids(level,badge));
  for(const id of previous)assert(next.has(id),id+" should never relock at higher valid level");
  previous=next;
  for(const p of getGarageOptions(level,badge)){
   assert.equal(canSelectGaragePaint(p.id,level,badge),p.unlocked);
   assert.equal(normalizeGaragePaint(p.id,level,badge),p.unlocked?p.id:GARAGE_DEFAULT_PAINT);
  }
 }
}
console.log("PASS stable palette, localized requirements and monotonic unlocks");

for(const level of [null,undefined,NaN,Infinity,-Infinity,-1,0,1.5,GARAGE_MAX_LEVEL+1,"4",{},[],true]){
 assert.deepEqual(ids(level,true),["crimson"]);
 for(const id of ["olive","navy","bronze","teal"])assert.equal(normalizeGaragePaint(id,level,true),GARAGE_DEFAULT_PAINT);
}
for(const badBadge of [null,undefined,1,"true",{},[],NaN]){
 assert.equal(canSelectGaragePaint("teal",10,badBadge),false);
 assert.equal(normalizeGaragePaint("teal",10,badBadge),GARAGE_DEFAULT_PAINT);
}
for(const bad of [null,undefined,"","unknown","Olive"," olive","bronze ","#248986",{id:"teal"},["navy"],4,true]){
 assert.equal(canSelectGaragePaint(bad,10,true),false);
 assert.equal(normalizeGaragePaint(bad,10,true),GARAGE_DEFAULT_PAINT);
}
assert.equal(normalizeGaragePaint("bronze",3,false),"crimson");
assert.equal(normalizeGaragePaint("teal",10,false),"crimson");
assert.equal(normalizeGaragePaint("olive",2,false),"olive");
console.log("PASS malformed values/levels/badges and locked or stale selection fallback");

// Cosmetic selection is pure: it neither mutates progression nor generates XP.
const progress=Object.freeze({level:4,courierCompleted:true,xp:600});
const result=Array.from({length:30},()=>normalizeGaragePaint("teal",progress.level,progress.courierCompleted));
assert(result.every(id=>id==="teal"));
const options=getGarageOptions(progress.level,progress.courierCompleted);
options[0].unlocked=false;
assert.equal(getGarageOptions(progress.level,progress.courierCompleted)[0].unlocked,true);
assert.deepEqual(progress,{level:4,courierCompleted:true,xp:600});
console.log("PASS replay/option mutation cannot affect XP or shared unlock state");
