import assert from "node:assert/strict";
import {createInitialRukzaLab,simulateRukza,events,sessionDuration} from "../src/lib/rukzaLab.ts";
let state=createInitialRukzaLab();
function act(action) {const before=structuredClone(state);const original=state;state=simulateRukza(state,action);assert.deepEqual(original,before);return state;}
function advanceToEvent(){for(let i=0;i<sessionDuration&&state.phase==="running";i++)act({type:"tick",seconds:1});}
act({type:"resume"});assert.equal(state.feedback,"invalid_phase");
act({type:"start"});assert.equal(state.phase,"running");
act({type:"work",step:"bogus"});assert.equal(state.feedback,"invalid_step");
act({type:"work",step:"review"});assert.equal(state.feedback,"step_unavailable");
act({type:"work",step:"outline"});assert.deepEqual(state.completedSteps,["outline"]);
act({type:"work",step:"outline"});assert.deepEqual(state.completedSteps,["outline"]);
act({type:"tick",seconds:NaN});assert.equal(state.elapsed,0);
act({type:"tick",seconds:Infinity});assert.equal(state.elapsed,0);
act({type:"tick",seconds:100});assert.equal(state.elapsed,1);
act({type:"pause"});act({type:"tick",seconds:1});assert.equal(state.elapsed,1);
act({type:"resume"});advanceToEvent();assert.equal(state.activeEvent,"message");assert.equal(state.elapsed,4);
act({type:"choose",event:"fake",decision:"dismiss"});assert.equal(state.feedback,"invalid_event");
act({type:"choose",event:"message",decision:"fake"});assert.equal(state.feedback,"invalid_decision");
act({type:"choose",event:"message",decision:"dismiss"});assert.equal(state.phase,"running");
advanceToEvent();assert.equal(state.activeEvent,"unrelated-tab");
act({type:"choose",event:"unrelated-tab",decision:"break"});assert.equal(state.phase,"break");
act({type:"tick",seconds:1});assert.equal(state.elapsed,9);assert.equal(state.decisions[1].returned,false);
act({type:"return"});assert.equal(state.decisions[1].returned,true);
act({type:"work",step:"example"});
advanceToEvent();assert.equal(state.activeEvent,"fatigue");
act({type:"choose",event:"fatigue",decision:"recovery"});
act({type:"return"});assert.equal(state.feedback,"recovery_needed");
act({type:"recoveryTask",task:"bogus"});assert.equal(state.feedback,"invalid_recovery");
act({type:"recoveryTask",task:"one-line"});act({type:"return"});assert.equal(state.decisions[2].recoveryTask,"one-line");
advanceToEvent();assert.equal(state.activeEvent,"curiosity");
act({type:"choose",event:"curiosity",decision:"dismiss"});
advanceToEvent();assert.equal(state.phase,"reflection");assert.equal(state.elapsed,sessionDuration);
act({type:"finish",reflection:"bogus"});assert.equal(state.feedback,"reflection_needed");
act({type:"finish",reflection:"rest"});assert.equal(state.completed,true);assert.equal(state.completedSteps.length,2);assert.equal(state.reflection,"rest");assert.equal(state.decisions.length,events.length);
act({type:"reset"});assert.deepEqual(state,createInitialRukzaLab());act({type:"start"});
for(const event of events){advanceToEvent();act({type:"choose",event:event.id,decision:"dismiss"});}
advanceToEvent();act({type:"finish",reflection:"smaller-goal"});assert.equal(state.completed,true);assert.equal(state.completedSteps.length,0,"completion does not impose productivity target");
console.log("Rukza focus lab: pause, return, recovery, all event decisions, malformed state actions, reflection and replay PASS.");
