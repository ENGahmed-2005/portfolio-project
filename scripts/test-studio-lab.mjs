import assert from "node:assert/strict";
import {createInitialStudioLab,simulateStudio,studioChecks,deriveStudioLayout,viewports,directions} from "../src/lib/studioLab.ts";
let state=createInitialStudioLab();
function act(action){const copy=structuredClone(state),original=state;state=simulateStudio(state,action);assert.deepEqual(original,copy);}
assert.equal(deriveStudioLayout(state).columns,3);
assert.equal(studioChecks(state).columns,false);
act({type:"viewport",viewport:800});assert.equal(state.feedback,"invalid_viewport");
act({type:"direction",direction:"invalid"});assert.equal(state.feedback,"invalid_direction");
act({type:"fix",fix:"bogus",value:true});assert.equal(state.feedback,"invalid_action");
act({type:"fix",fix:"focusCue",value:1});assert.equal(state.feedback,"invalid_action");
act({type:"direction",direction:"rtl"});assert.equal(studioChecks(state).spacing,false);
act({type:"test"});assert.equal(state.feedback,"check_failed");assert.equal(state.completed,false);
for(const fix of ["logicalSpacing","responsiveGrid","visibleLabel","focusCue"])act({type:"fix",fix,value:true});
assert.deepEqual(state.tests,{});
for(const viewport of viewports){act({type:"viewport",viewport});for(const direction of directions){act({type:"direction",direction});assert.ok(Object.values(studioChecks(state)).every(Boolean));act({type:"test"});}}
assert.equal(state.completed,true);assert.equal(Object.keys(state.tests).length,6);
act({type:"fix",fix:"visibleLabel",value:false});assert.deepEqual(state.tests,{});assert.equal(state.completed,false);
act({type:"reset"});assert.deepEqual(state,createInitialStudioLab());
console.log("Studio lab: invalid edits, responsive dimensions, RTL, six checks, invalidation and replay PASS");
