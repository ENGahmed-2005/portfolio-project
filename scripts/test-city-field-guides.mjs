import assert from 'node:assert/strict';
import {cityExhibits,isCityExhibit,withinExhibitRange,CITY_EXHIBIT_RANGE} from '../src/lib/cityExhibits.ts';
assert.deepEqual(Object.keys(cityExhibits),['menupilot','khotwa','rukza']);
for(const [id,g] of Object.entries(cityExhibits)){assert(isCityExhibit(id));assert(g.en&&g.ar&&g.steps.length===3);}
for(const id of ['contact','skills','experience',undefined,null])assert(!isCityExhibit(id));
assert(withinExhibitRange(8,0,[8,0]));assert(withinExhibitRange(8-CITY_EXHIBIT_RANGE+.001,0,[8,0]));assert(!withinExhibitRange(8-CITY_EXHIBIT_RANGE-.001,0,[8,0]));assert(!withinExhibitRange(NaN,0,[8,0]));
console.log('Field guide ids, bilingual facts, range and malformed input verified.');
