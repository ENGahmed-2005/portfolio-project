import assert from "node:assert/strict";
import {createCityCameraQuery} from "../src/lib/cityCameraQuery.ts";
import {registerHooks} from "node:module";
// Next resolves extensionless TypeScript imports; do the same in this direct Node test.
registerHooks({resolve(specifier,context,next){
  try{return next(specifier,context)}catch(error){
    if(error.code==="ERR_MODULE_NOT_FOUND"&&specifier.startsWith("."))return next(specifier+".ts",context);
    throw error;
  }
}});
const {places,secondaryBuildings,heightAt,hills,bounds}=await import("../src/lib/city.ts");

const buildings=[...places,...secondaryBuildings].map(b=>({...b,bottom:.115}));
const trees=[
  {x:-120.5,z:45,radius:1.5,height:6.7},
  {x:3,z:67,radius:2.7,height:4.7},
  {x:-65,z:89,radius:1.2,height:3.8},
  {x:15.5,z:-16,radius:2.4,height:4.2,bottom:2},
];
const query=createCityCameraQuery({buildings,trees,terrain:heightAt});
function direct(x,y,z){
  if(y<=heightAt(x,z)+.2)return true;
  return buildings.some(b=>x>=b.x-b.w/2-.2&&x<=b.x+b.w/2+.2&&
    z>=b.z-b.d/2-.2&&z<=b.z+b.d/2+.2&&y>=b.bottom&&y<=b.bottom+b.h+1)||
    trees.some(t=>y>=(t.bottom??heightAt(t.x,t.z))&&
      y<=(t.bottom??heightAt(t.x,t.z))+t.height&&(x-t.x)**2+(z-t.z)**2<=t.radius*t.radius);
}
let seed=443;
const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32};
let total=0,peak=0;
for(let i=0;i<30000;i++){
  const x=bounds.minX-30+rnd()*(bounds.maxX-bounds.minX+60);
  const z=bounds.minZ-30+rnd()*(bounds.maxZ-bounds.minZ+60);
  const y=-2+rnd()*26;
  assert.equal(query.blocked(x,y,z),direct(x,y,z),`point parity ${x},${y},${z}`);
  const candidates=query.candidateCount(x,z);
  total+=candidates;peak=Math.max(peak,candidates);
}
for(const b of buildings){
  for(const dx of [0,b.w/2+.2,b.w/2+.201,-b.w/2-.2]){
    const x=b.x+dx;
    assert.equal(query.blocked(x,b.bottom+b.h*.5,b.z),direct(x,b.bottom+b.h*.5,b.z));
  }
}
assert.ok(query.stats.maxCandidates<20,`large static bucket: ${query.stats.maxCandidates}`);
console.log("PASS: 30,000 seeded points + building boundaries match naive predicate",
  {...query.stats,sampleMean:total/30000,samplePeak:peak});

const q=createCityCameraQuery({buildings:[{x:3,z:0,w:.2,d:4,h:3,bottom:1}],
  trees:[{x:-2,z:0,radius:.32,height:2,bottom:1}]});
const clear=(a,b,opts={})=>q.clearLine(a,b,{startFraction:0,...opts});
assert.equal(q.blocked(3,0.99,0),false,"space below raised building remains clear");
assert.equal(q.blocked(3,4.01,0),true,"camera roof margin");
assert.equal(q.blocked(3,5.01,0),false,"space above building remains clear");
assert.equal(clear({x:0,y:2,z:0},{x:8,y:2,z:0}),false,"thin wall cannot be skipped");
assert.equal(clear({x:0,y:.5,z:0},{x:8,y:.5,z:0}),true,"below raised building");
assert.equal(clear({x:-4,y:2,z:0},{x:0,y:2,z:0}),false,"cylinder intersection");
assert.equal(clear({x:-4,y:3.1,z:0},{x:0,y:3.1,z:0}),true,"clear above cylinder");
assert.equal(clear({x:-4,y:2,z:.34},{x:0,y:2,z:.34}),true,"clear beside cylinder");
assert.equal(clear({x:-2,y:0,z:0},{x:-2,y:3.2,z:0}),false,"vertical cylinder intersection");
assert.equal(q.blocked(NaN,2,0),true);
console.log("PASS: exact segment tests, finite input and vertical bounds");

const empty=createCityCameraQuery({buildings:[]});
const parked={x:0,z:3,yaw:0,bottom:.14,width:2,length:4.25,height:1.4};
const from={x:0,y:1.2,z:0},to={x:0,y:1.2,z:8};
assert.equal(empty.clearLine(from,to,{startFraction:0}),true);
assert.equal(empty.clearLine(from,to,{parked,startFraction:0}),false);
assert.equal(empty.clearLine({x:0,y:2,z:0},{x:0,y:2,z:8},{parked,startFraction:0}),true);
const rotated={...parked,yaw:Math.PI/2};
assert.equal(empty.blocked(1.9,1,3,{parked:rotated}),true);
assert.equal(empty.blocked(0,1,5,{parked:rotated}),false);
assert.equal(empty.clearLine({x:-4,y:1,z:3},{x:4,y:1,z:3},{parked:rotated,startFraction:0}),false);
console.log("PASS: optional oriented parked-car obstruction and overhead clearance");

const hill= hills[0];
const land=createCityCameraQuery({buildings:[],terrain:heightAt});
const left={x:hill.x-hill.rx-1,y:1.7,z:hill.z},
  right={x:hill.x+hill.rx+1,y:1.7,z:hill.z};
assert.equal(land.clearLine(left,right,{startFraction:0}),false);
assert.equal(land.clearLine({...left,y:hill.h+1},{...right,y:hill.h+1},{startFraction:0}),true);
assert.equal(land.blocked(hill.x,hill.h+.1,hill.z),true);
assert.equal(land.blocked(hill.x,hill.h+.3,hill.z),false);
console.log("PASS: terrain samples follow real city heightAt()");
