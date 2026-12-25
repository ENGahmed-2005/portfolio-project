import assert from "node:assert/strict";
import {startTraining,advanceTraining,trainingChanged} from "../src/lib/cityTraining.ts";
let sample={epoch:1,distance:0,walking:true,speed:0,jumpHeight:0};
let state=startTraining(sample);assert(state);const step=(patch={})=>{sample={...sample,...patch};state=advanceTraining(state,sample);return state.stage};
assert.equal(step({distance:1,speed:0}),"walk"); // no key/teleport credit when stationary
assert.equal(step({distance:3,speed:3.3}),"walk");assert.equal(step({distance:5,speed:3.3}),"run");
assert.equal(step({distance:9,speed:3.3}),"run"); // running needs actual speed
assert.equal(step({distance:10,speed:6.8}),"run");assert.equal(step({distance:14,speed:6.8}),"jump");
assert.equal(step({speed:0,jumpHeight:0}),"jump");assert.equal(step({jumpHeight:.8}),"jump");assert.equal(step({jumpHeight:.2}),"jump");assert.equal(step({jumpHeight:0}),"enter");
assert.equal(step({distance:15,walking:true}),"enter");
assert.equal(step({walking:false,speed:0}),"drive");
assert.equal(step({distance:18,speed:5}),"drive");assert.equal(step({distance:19,walking:true,speed:0}),"enter"); // premature exit resets drive
assert.equal(step({walking:false}),"drive");assert.equal(step({distance:24,speed:5}),"exit");assert.equal(step({walking:true,speed:0}),"complete");
assert.equal(step({epoch:2,distance:0}),"complete"); // completed stays complete until user restarts
const other=startTraining(sample);assert(other);const interrupted=advanceTraining(other,{...sample,epoch:3,distance:0});assert.equal(interrupted.stage,"interrupted");assert(trainingChanged(other,interrupted));
const negative=advanceTraining(startTraining({...sample,distance:10}),{...sample,distance:5});assert.equal(negative.stage,"interrupted");
assert.equal(startTraining({...sample,distance:NaN}),null);
console.log("Six actual-motion conditions, no stationary/running/airborne/mode shortcut, interrupted epoch and non-monotonic distance, safe restart.");
