import assert from 'node:assert/strict';
import {professionalZones, directLabs, zoneStations} from '../src/lib/cityProfessionalDistricts.ts';
const expected=['experience','khotwa','menupilot','rukza','archive','process','skills','services','contact'];
assert.equal(professionalZones.length,7);
assert.deepEqual(professionalZones.flatMap(z=>z.stations).sort(),expected.sort());
assert.equal(new Set(professionalZones.map(z=>z.id)).size,7);
for(const zone of professionalZones){
 assert(zone.ar && zone.en && zone.description.ar && zone.description.en);
 assert(zoneStations(zone.id).every(id=>expected.includes(id)));
}
assert.deepEqual(zoneStations('projects'),['khotwa','menupilot','rukza','archive']);
assert.deepEqual(zoneStations(null),[]);
assert.deepEqual(directLabs.map(l=>l.id),['menupilot','khotwa','rukza']);
console.log('Professional guide: seven areas, all nine stations exactly once, valid highlights and three direct labs.');
