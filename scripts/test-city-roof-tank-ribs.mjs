import assert from 'node:assert/strict';
import {roofTankRibGeometry} from '../src/components/cityRoofTankRibs.ts';
const g=roofTankRibGeometry();
const n=g.index.count/3;assert.ok(n<300&&n>150,n);
assert.ok(g.attributes.position.array.every(Number.isFinite));assert.ok(g.attributes.normal.array.every(Number.isFinite));
assert.ok(g.boundingBox.min.x>=-.531&&g.boundingBox.max.x<=.531&&g.boundingBox.min.y>=-.5&&g.boundingBox.max.y<.7);
console.log('PASS original shared normalized rib and cap geometry',n,'triangles');
g.dispose();
