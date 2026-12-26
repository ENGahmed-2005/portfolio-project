import assert from 'node:assert/strict';import {interiorFollowRequest as f} from '../src/lib/cityFollowCamera.ts';
assert(f('near').distance<f('standard').distance&&f('standard').distance<f('wide').distance);
assert.equal(f('standard').distance,5.1);assert.equal(f('standard').fov,62);
assert(f('near',1.45).distance>f('near',.72).distance);
for(const p of ['near','standard','wide']){const q=f(p,999,999);assert(q.height>=2.55&&q.height<=3.95);assert(Number.isFinite(q.distance));}
assert.deepEqual(f('invalid',NaN,NaN),f('standard'));console.log('Bounded indoor camera requests and presets PASS');
