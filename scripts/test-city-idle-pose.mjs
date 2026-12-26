import assert from 'node:assert/strict'
import ts from 'typescript'
import {readFileSync} from 'node:fs'
const {outputText}=ts.transpileModule(readFileSync(new URL('../src/lib/cityIdlePose.ts',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}})
const {cityIdlePose}=await import('data:text/javascript;base64,'+Buffer.from(outputText).toString('base64'))
assert.deepEqual(cityIdlePose(7,false),{breath:0,look:0,tilt:0})
assert.deepEqual(cityIdlePose(NaN,true),{breath:0,look:0,tilt:0})
const p=Array.from({length:500},(_,i)=>cityIdlePose(i/17,true))
assert(p.every(v=>v.breath>=0&&v.breath<=.02600001&&Math.abs(v.look)<=.11500001&&Math.abs(v.tilt)<=.02200001))
assert(p.some(v=>v.breath>.025)&&p.some(v=>v.look>.11)&&p.some(v=>v.look<-.11))
assert.deepEqual(cityIdlePose(12,true),cityIdlePose(12,true))
console.log('bounded non-physical idle pose passed')
