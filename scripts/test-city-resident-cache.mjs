import assert from 'node:assert/strict';
import {RESIDENT_CACHE_LIMIT,residentCacheVictim} from '../src/lib/cityResidentCache.ts';
let entries=[],tick=0,evictions=0;
for(const ids of [['a','b'],['c','d'],['e'],['f'],['g'],['h'],['i'],['j'],['a','b'],['e'],['j'],['c','d']]){
 const wanted=new Set(ids);tick++;
 for(const e of entries)if(wanted.has(e.id))e.lastUsed=tick;
 for(const id of ids)if(!entries.some(e=>e.id===id)){
  const victim=residentCacheVictim(entries,wanted);
  if(victim){assert.ok(!wanted.has(victim));entries=entries.filter(e=>e.id!==victim);evictions++}
  entries.push({id,lastUsed:tick});
  assert.ok(entries.length<=RESIDENT_CACHE_LIMIT)
 }
 assert.ok(ids.every(id=>entries.some(e=>e.id===id)));
}
assert.ok(evictions>=10);
assert.equal(residentCacheVictim([{id:'z',lastUsed:1},{id:'a',lastUsed:1}],new Set(),2),'a');
assert.equal(residentCacheVictim([{id:'a',lastUsed:1},{id:'b',lastUsed:2}],new Set(['a','b']),2),null);
console.log('PASS resident cache limit protects selected identities, LRU eviction deterministic',evictions);
