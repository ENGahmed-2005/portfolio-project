import assert from "node:assert/strict";
import {apiIncidents,createApiDebug,selectIncident,respondToIncident} from "../src/lib/cityApiDebug.ts";
assert.deepEqual(apiIncidents.map(c=>c.status),[400,401,403,404,409,503]);
let s=createApiDebug();assert.equal(selectIncident(s,-1),s);assert.equal(respondToIncident(s,99),s);
for(const [i,c] of apiIncidents.entries()){
 assert.equal(c.choices.filter(a=>a.correct).length,1);
 s=selectIncident(s,i);let before=s.resolved.length;
 let wrong=c.choices.findIndex(a=>!a.correct),right=c.choices.findIndex(a=>a.correct);
 s=respondToIncident(s,wrong);assert.equal(s.resolved.length,before);assert.equal(s.last.correct,false);
 s=respondToIncident(s,right);assert.equal(s.resolved.length,before+1);assert.equal(s.last.correct,true);
 assert.equal(respondToIncident(s,right),s);
 assert(c.recoveryStatus>=200&&c.recoveryStatus<300);
}
assert.equal(s.resolved.length,6);assert.equal(s.attempts,12);
assert(!apiIncidents.some(c=>c.request.includes("https://")));
assert.deepEqual(createApiDebug(),{active:0,resolved:[],last:null,attempts:0});
console.log("Six fictional API incidents, wrong/correct decisions and unique progress passed");
