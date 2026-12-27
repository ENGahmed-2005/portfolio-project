import assert from "node:assert/strict";
import {normalizeCityPhotoPose,CITY_PHOTO_DEFAULT,CITY_PHOTO_PORTRAIT,PHOTO_LIMITS,photoFilename,cityPhotoPresets,applyCityPhotoPreset,matchesCityPhotoPreset} from "../src/lib/cityPhoto.ts";
assert.deepEqual(normalizeCityPhotoPose(null),CITY_PHOTO_DEFAULT);
assert.deepEqual(normalizeCityPhotoPose({yaw:999,distance:-4,height:999,fov:100,subject:"invalid"}),{yaw:180,distance:4,height:12,fov:75,exposure:0,subject:"player"});
assert.deepEqual(normalizeCityPhotoPose({yaw:"x",distance:NaN,height:Infinity,fov:"50",subject:"car"}),{...CITY_PHOTO_DEFAULT,subject:"car"});
for(const [key,lim] of Object.entries(PHOTO_LIMITS)){
 assert.equal(normalizeCityPhotoPose({...CITY_PHOTO_DEFAULT,[key]:lim.min-12})[key],lim.min);
 assert.equal(normalizeCityPhotoPose({...CITY_PHOTO_DEFAULT,[key]:lim.max+12})[key],lim.max);
}
assert.match(photoFilename(new Date("2026-12-25T15:07:00Z")),/^AMK-Creative-City-2026-12-25T15-07-00-000Z\.png$/);
console.log("PASS photo mode finite bounded camera parameters and deterministic PNG filename");

assert.deepEqual(normalizeCityPhotoPose(CITY_PHOTO_PORTRAIT),CITY_PHOTO_PORTRAIT);

for(const preset of cityPhotoPresets){
 const current={...CITY_PHOTO_DEFAULT,exposure:.75};
 const next=applyCityPhotoPreset(preset.id,current);
 assert.deepEqual(next,{...preset.pose,exposure:.75});
 assert.deepEqual(normalizeCityPhotoPose(next),next);
 assert(matchesCityPhotoPreset(preset.id,next));
 assert(matchesCityPhotoPreset(preset.id,{...next,exposure:-.5}));
 assert(!matchesCityPhotoPreset(preset.id,{...next,yaw:next.yaw+3}));
 assert.equal(current.exposure,.75);
}
assert.deepEqual(applyCityPhotoPreset("unknown",CITY_PHOTO_DEFAULT),CITY_PHOTO_DEFAULT);
console.log("PASS photographer compositions preserve exposure, exact bounded poses and custom edits");
