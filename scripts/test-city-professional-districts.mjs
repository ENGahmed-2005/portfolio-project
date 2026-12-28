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
assert.deepEqual(directLabs.map(l=>l.id),['menupilot','khotwa','rukza','auraspace']);
console.log('Professional guide: seven areas, all nine stations exactly once, valid highlights and four direct labs.');
const {filterProfessionalContent}=await import('../src/lib/cityProfessionalDistricts.ts');
const names=expected.map(id=>({id,ar:id==='rukza'?'رُكزة':id==='khotwa'?'مدرسة خطوة':id==='contact'?'الفصل القادم':id,en:id}));
const find=q=>filterProfessionalContent(q,names);
assert.equal(find('').count,17);assert.equal(find('').zones.length,7);assert.equal(find('   ').active,false);
for(const q of ['ركزة','رُكْزَة','RUKZA','focus']){
 const r=find(q);assert.deepEqual(r.labs.map(x=>x.id),['rukza']);assert.deepEqual(r.zones.flatMap(x=>x.stations),['rukza']);assert.equal(r.count,2);
}
assert.deepEqual(find('منيو بايلوت').labs.map(x=>x.id),['menupilot']);
for(const q of ['AuraSpace','أُورَا سبيس','destinations']){const r=find(q);assert.deepEqual(r.labs.map(x=>x.id),['auraspace']);assert.equal(r.count,1)}
assert.deepEqual(find('ReAcT').zones.flatMap(x=>x.stations),['skills']);
assert.deepEqual(find('PERN').zones.flatMap(x=>x.stations),['skills']);
assert(find('PERN').zones.some(x=>x.action==='skills')&&!find('PERN').zones.some(x=>x.haa));
assert.deepEqual(find('السيرة الذاتية').zones.flatMap(x=>x.stations),['contact']);
assert(find('شهادة').zones.some(x=>x.action==='education'));
assert(find('super haa').zones.some(x=>x.haa&&!x.action));
assert.equal(find('does-not-exist').count,0);assert.equal(find('does-not-exist').zones.length,0);
console.log('Local bilingual search: diacritics, aliases, multiple words, exact lab/area matches, no results and reset.');
