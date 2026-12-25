import assert from "node:assert/strict";
import {briefScenarios,validateBrief,completeBrief,briefText} from "../src/lib/cityServiceBrief.ts";
let done=[];
for(const s of briefScenarios){
 assert.equal(validateBrief(s.id,null,s.required),"service");
 assert.equal(validateBrief(s.id,s.service,[]),"count");
 assert.equal(validateBrief(s.id,s.service,[s.required[0],s.required[0],s.required[1]]),"count");
 const wrong=s.criteria.find(c=>!s.required.includes(c.id)).id;
 assert.equal(validateBrief(s.id,s.service,[wrong,...s.required.slice(1)]),"criteria");
 assert.equal(briefText(s.id,s.service,[wrong,...s.required.slice(1)],"ar"),null);
 assert.equal(validateBrief(s.id,s.service,s.required),"ready");
 const ar=briefText(s.id,s.service,s.required,"ar"),en=briefText(s.id,s.service,s.required,"en");
 assert(ar.includes("ليس عرض سعر")&&en.includes("Not a quote"));
 const next=completeBrief(done,s.id,s.service,s.required);assert.equal(next.length,done.length+1);
 assert.equal(completeBrief(next,s.id,s.service,s.required),next);
 done=next;
}
assert.deepEqual(done,["restaurant","education","study"]);
console.log("Three fictional service scopes: wrong service, duplicate, invalid criteria, valid Arabic/English brief, once-only completion all pass.");
