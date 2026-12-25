import assert from "node:assert/strict";
import {initialArchive,viewArchiveEvidence,evaluateArchive,archiveComplete,archiveProjects,archiveEvidence} from "../src/lib/cityArchiveLab.ts";
let a=initialArchive();assert(!archiveComplete(a));
assert.equal(evaluateArchive(a,"menupilot",1).result,"unseen");assert.equal(viewArchiveEvidence(a,"incorrect",0),a);assert.equal(viewArchiveEvidence(a,"menupilot",2),a);assert.equal(evaluateArchive(a,"menupilot",NaN).result,"invalid");
for(const id of archiveProjects){
 a=viewArchiveEvidence(a,id,0);assert.equal(a.seen[id],1);assert.equal(evaluateArchive(a,id,archiveEvidence[id].correct).result,"unseen");
 a=viewArchiveEvidence(a,id,1);assert.equal(a.seen[id],3);assert.equal(viewArchiveEvidence(a,id,1),a);
 const wrong=evaluateArchive(a,id,(archiveEvidence[id].correct+1)%3);assert.equal(wrong.result,"wrong");assert.equal(wrong.state,a);
 const ok=evaluateArchive(a,id,archiveEvidence[id].correct);assert.equal(ok.result,"correct");a=ok.state;
 assert.equal(evaluateArchive(a,id,archiveEvidence[id].correct).state,a);
}
assert(archiveComplete(a));assert.equal(a.cleared.length,3);assert(!archiveComplete(initialArchive()));console.log("Archive evidence: both actual view states, incorrect/invalid guards, three distinct checks, duplicate ignored, reset.");
