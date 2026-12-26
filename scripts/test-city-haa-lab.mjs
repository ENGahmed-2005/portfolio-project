import assert from 'node:assert/strict';
import {createHaa,answerHaa,nextHaa,tickHaa,normalizeHaaBest,haaLength,haaCategories,haaTime} from '../src/lib/cityHaaLab.ts';
for(const level of [1,2,3]){
 let s=createHaa(level,false,45);
 assert.equal(s.questions.length,haaLength[level]);assert.equal(new Set(s.questions.map(q=>q.word)).size,s.questions.length);assert.equal(new Set(s.questions.map(q=>q.category)).size,4);
 assert.equal(s.remaining,null);assert.equal(tickHaa(s),s);assert.equal(nextHaa(s),s);
 for(let i=0;i<haaLength[level];i++){let old=s;s=answerHaa(s,s.questions[s.index].category);assert.equal(s.correct,i+1);assert.equal(answerHaa(s,haaCategories[0].id),s);s=nextHaa(s);assert.notEqual(s,old);}
 assert(s.finished);assert.equal(s.wrong,0);assert.equal(nextHaa(s),s);
 s=createHaa(level,true,9);assert.equal(s.remaining,haaTime[level]);s=answerHaa(s,haaCategories.find(c=>c.id!==s.questions[0].category).id);assert.equal(s.wrong,1);assert.equal(tickHaa(s),s);s=nextHaa(s);for(let i=0;i<haaTime[level];i++)s=tickHaa(s);assert(s.finished);assert.equal(s.remaining,0);
}
assert.deepEqual(normalizeHaaBest({1:99,2:-5,3:"8"}),{1:4,2:0,3:0});
console.log('All 3 actual-source practice levels, unique words, answer/feedback/replay/timer bounds and safe local scores passed.');
