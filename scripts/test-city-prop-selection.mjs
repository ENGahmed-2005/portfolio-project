import assert from "node:assert/strict";
import {selectCityProps,shouldRefreshCityProps,CITY_HD_PROP_LIMITS,CITY_HD_PROP_RANGE} from "../src/lib/cityPropSelection.ts";

const view={playerX:0,playerZ:0,cameraX:0,cameraZ:-8,lookX:0,lookZ:3,highQuality:true,top:false};
const slot=(id,kind,x,z,scale=1)=>({id,kind,x,z,scale});
const front=slot("front","palm",0,30),back=slot("behind","palm",0,-10);
const palms=[
 front,...Array.from({length:7},(_,i)=>slot("back"+i,"palm",i*.2,-10-i)),
 slot("other front","palm",4,40),
];
let selected=selectCityProps(palms,view);
assert(selected.has(front),"visible palm in front must beat closer palms behind camera");
assert(selected.has(palms.at(-1)));
assert.equal(selected.size,5);
const reversed={...view,lookX:0,lookZ:-20};
selected=selectCityProps(palms,reversed,selected);
assert(!selected.has(front),"rotation must move stale rear palm out of limited HD slots");
console.log("PASS front-visible palms outrank nearer rear palms; orbit updates selection");

const allKinds=[];
for(const kind of ["palm","olive","boat"]){
 for(let i=0;i<10;i++)allKinds.push(slot(kind+i,kind,i-5,20+i));
 allKinds.push(slot(kind+"boundary",kind,0,CITY_HD_PROP_RANGE),slot(kind+"far",kind,0,CITY_HD_PROP_RANGE+5));
}
const capped=selectCityProps(allKinds,view);
for(const kind of ["palm","olive","boat"]){
 assert.equal([...capped].filter(p=>p.kind===kind).length,CITY_HD_PROP_LIMITS[kind]);
}
assert([...capped].every(p=>Math.hypot(p.x,p.z)<74));
const exact=slot("exact","boat",0,74),inside=slot("inside","boat",0,73.999);
assert.deepEqual([...selectCityProps([exact,inside],view)],[inside]);
console.log("PASS caps by kind and strict player-distance range");

const a=slot("A","boat",-1,20),b=slot("B","boat",1,20),c=slot("C","boat",0,20.5);
assert.deepEqual([...selectCityProps([a,b,c],view)],[a,b],"equal candidates use input order");
assert(selectCityProps([a,b,c],view,new Set([c])).has(c),"prior near-tie retained");
const distant=slot("distant","boat",0,65);
assert(!selectCityProps([a,b,distant],view,new Set([distant])).has(distant),"hysteresis cannot retain inferior distant prop");
const nearerRear=slot("rear","boat",0,-12);
assert(!selectCityProps([a,b,nearerRear],view,new Set([nearerRear])).has(nearerRear));
console.log("PASS deterministic ties and mild, bounded hysteresis");

const malformed=[slot("nan","palm",NaN,0),slot("scale","boat",0,0,0),slot("kind","other",0,20),null];
assert.equal(selectCityProps(malformed,view).size,0);
assert.equal(selectCityProps(allKinds,{...view,cameraX:Infinity}).size,0);
assert.equal(selectCityProps(allKinds,{...view,lookX:view.cameraX,lookZ:view.cameraZ}).size,0);
assert.equal(selectCityProps(allKinds,{...view,highQuality:false},capped).size,0);
assert.equal(selectCityProps(allKinds,{...view,top:true},capped).size,0);
console.log("PASS malformed/degenerate inputs and no HD selection in lite/top");

assert.equal(shouldRefreshCityProps(null,view),true);
assert.equal(shouldRefreshCityProps(view,{...view}),false);
assert.equal(shouldRefreshCityProps(view,{...view,playerX:2}),true);
assert.equal(shouldRefreshCityProps(view,{...view,cameraX:1.5}),true);
assert.equal(shouldRefreshCityProps(view,{...view,lookX:.1}),false);
assert.equal(shouldRefreshCityProps(view,{...view,lookX:2}),true);
assert.equal(shouldRefreshCityProps({...view,horizontalFov:1.2},{...view,horizontalFov:1.4}),true);
assert.equal(shouldRefreshCityProps({...view,horizontalFov:1.2},{...view,horizontalFov:1.23}),false);
const retainedAll=selectCityProps(allKinds,view,new Set(allKinds));
for(const kind of ["palm","olive","boat"])assert.equal([...retainedAll].filter(p=>p.kind===kind).length,CITY_HD_PROP_LIMITS[kind]);
assert.equal(shouldRefreshCityProps(view,{...view,highQuality:false}),true);
assert.equal(shouldRefreshCityProps(view,{...view,top:true}),true);
assert.equal(shouldRefreshCityProps({...view,highQuality:false},{...view,highQuality:false,playerX:10}),false);
console.log("PASS stationary camera orbit trigger, tier/top transition and smoothing jitter suppression");
