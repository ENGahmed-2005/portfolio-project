import assert from "node:assert/strict";
import { levels, initialState, move, key, equal, deltas, readyForPuzzle, restore, walkable, score } from "../src/lib/quest.ts";
function route(level, from, target, powered) {
  const queue = [{pos:from,path:[]}], seen = new Set([key(from)]);
  for (const item of queue) {
    if (equal(item.pos,target)) return item.path;
    for (const [direction,delta] of Object.entries(deltas)) {
      const next=[item.pos[0]+delta[0],item.pos[1]+delta[1]];
      if (!walkable(level,next,powered)||seen.has(key(next))) continue;
      seen.add(key(next)); queue.push({pos:next,path:[...item.path,direction]});
    }
  }
  return null;
}
assert.equal(restore("invalid"),null);
assert.equal(restore(JSON.stringify({...initialState(),stage:99})),null);
const start=initialState();
assert.equal(move(start,"left"),start);
for(let stage=0;stage<levels.length;stage++){
  const level=levels[stage];
  let state={...initialState(),stage,pos:level.start};
  for(const gate of level.gates) {
    assert.equal(walkable(level,gate.at,[]),false);
    assert.equal(walkable(level,gate.at,[gate.switchIndex]),true);
  }
  assert.equal(readyForPuzzle(state),false);
  const travel=(target)=>{
    const path=route(level,state.pos,target,state.powered);
    assert.ok(path,"unreachable target "+target);
    for(const direction of path){ const next=move(state,direction);assert.notEqual(next,state);state=next }
    assert.ok(equal(state.pos,target));
  };
  level.switches.forEach((point,i)=>{travel(point);state={...state,powered:[...state.powered,i]}});
  level.tokens.forEach(travel);
  assert.equal(state.collected.length,3);
  assert.equal(readyForPuzzle(state),true);
  travel(level.terminal);
  state={...state,solved:true};
  assert.deepEqual(restore(JSON.stringify(state)),state);
  travel(level.exit);
  if(stage===levels.length-1){
    state={...state,finished:true};
    assert.equal(score(state),1100);
    assert.deepEqual(restore(JSON.stringify(state)),state);
    assert.equal(move(state,"left"),state);
  }
  console.log("Passed stage",stage+1);
}
console.log("Quest movement, gates, collection, persistence and reachability passed.");
