import assert from 'node:assert/strict';
import {cityWeatherModes,nextWeather,normalizeWeather,weatherVisibility} from '../src/lib/cityWeather.ts';
assert.deepEqual(cityWeatherModes.map(v=>v.id),['clear','overcast','rain']);
assert.deepEqual(['clear','overcast','rain','unknown'].map(nextWeather),['overcast','rain','clear','overcast']);
assert.equal(normalizeWeather(null),'clear');
assert(weatherVisibility('rain')<weatherVisibility('overcast')&&weatherVisibility('overcast')<weatherVisibility('clear'));
for(const v of cityWeatherModes)assert(v.en&&v.ar&&v.icon);
console.log('Weather modes, normalization and visibility factors verified.');
