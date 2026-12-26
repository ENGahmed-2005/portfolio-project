/** Fictional visual weather, independent of real-world weather and progress. */
export type CityWeatherMode="clear"|"overcast"|"rain";
export const cityWeatherModes=[
 {id:"clear",en:"Clear",ar:"صافٍ",icon:"☀"},
 {id:"overcast",en:"Overcast",ar:"غائم",icon:"☁"},
 {id:"rain",en:"Light rain",ar:"مطر خفيف",icon:"☂"},
] as const;
export function normalizeWeather(value:unknown):CityWeatherMode{return value==="rain"||value==="overcast"?value:"clear"}
export function nextWeather(value:unknown):CityWeatherMode{const v=normalizeWeather(value);return v==="clear"?"overcast":v==="overcast"?"rain":"clear"}
export function weatherVisibility(value:CityWeatherMode){return value==="clear"?1:value==="overcast"?.76:.58}
