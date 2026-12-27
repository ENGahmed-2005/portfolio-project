/** Fictional time-of-day presets, not a geographic or astronomical simulation. */
export type CityLightMode="morning"|"sunset"|"night";
type RGBHex=`#${string}`;
type Mode={id:CityLightMode;en:string;ar:string;shortEn:string;shortAr:string;icon:string};
export const cityLightModes:readonly Mode[]=[
 {id:"morning",en:"Morning",ar:"صباح",shortEn:"AM",shortAr:"ص",icon:"☀"},
 {id:"sunset",en:"Golden hour",ar:"الساعة الذهبية",shortEn:"PM",shortAr:"غ",icon:"◐"},
 {id:"night",en:"Night",ar:"ليل",shortEn:"N",shortAr:"ل",icon:"☾"},
];
export type CityLightProfile={
 ambientSky:RGBHex;ambientGround:RGBHex;ambient:number;sunColor:RGBHex;sun:number;direction:readonly [number,number,number];
 fillColor:RGBHex;fill:number;fog:RGBHex;exposure:number;environment:number;windows:number;residences:number;architecture:number;streetLamps:number;
 waterSky:RGBHex;waterSun:RGBHex;night:boolean;skyStops:readonly (readonly [number,RGBHex])[];
};
export const cityLightProfiles:Record<CityLightMode,CityLightProfile>={
 morning:{ambientSky:"#d7e5f4",ambientGround:"#c3a580",ambient:1.12,sunColor:"#ffe0b4",sun:2.65,direction:[.792,.198,.577],fillColor:"#b4d5e5",fill:.53,fog:"#cbc9bd",exposure:.96,environment:.58,windows:0,residences:0,architecture:0,streetLamps:0,waterSky:"#a8c6d0",waterSun:"#ffe9c0",night:false,skyStops:[[0,"#6395c1"],[.40,"#abcfe0"],[.53,"#e1ded1"],[1,"#e8dcca"]]},
 sunset:{ambientSky:"#c3c6de",ambientGround:"#ad7654",ambient:1.04,sunColor:"#ffb16f",sun:2.55,direction:[-.949,.16,.272],fillColor:"#95adc9",fill:.47,fog:"#c6a18f",exposure:.96,environment:.54,windows:.24,residences:.12,architecture:.12,streetLamps:2.2,waterSky:"#dcae9e",waterSun:"#ffd19a",night:false,skyStops:[[0,"#4d6699"],[.23,"#889cc9"],[.40,"#d7a9b5"],[.48,"#f2b88c"],[.55,"#c89583"],[.70,"#877a85"],[1,"#4e5867"]]},
 night:{ambientSky:"#7f9fcb",ambientGround:"#353e49",ambient:.85,sunColor:"#8cb4ed",sun:.58,direction:[-.422,.697,-.580],fillColor:"#5379b0",fill:.34,fog:"#203350",exposure:1.1,environment:.30,windows:1.1,residences:.4,architecture:.5,streetLamps:13,waterSky:"#395678",waterSun:"#729acc",night:true,skyStops:[[0,"#08172d"],[.26,"#152c4d"],[.48,"#425b79"],[.55,"#31445f"],[1,"#152439"]]},
};
export function normalizeCityLightMode(value:unknown):CityLightMode{return value==="sunset"||value==="night"?value:"morning"}
export function nextCityLightMode(value:unknown):CityLightMode{const mode=normalizeCityLightMode(value);return mode==="morning"?"sunset":mode==="sunset"?"night":"morning"}

/** HD adds image-based illumination to the direct and fill lights already
 * present in Lite. Balance daylight energy instead of adding a look filter
 * or changing the photographer's exposure. Night keeps the original rig. */
export function cityLightRig(mode:CityLightMode,weather:"clear"|"overcast"|"rain",highQuality:boolean){
 const p=cityLightProfiles[mode],wet=weather!=="clear",day=highQuality&&mode!=="night";
 const morning=mode==="morning";
 const a=day?(wet?.95:morning?.84:.89):1;
 const s=day?(wet?1:morning?.98:.97):1;
 const f=day?(wet?.95:morning?.82:.90):1;
 const e=day?(wet?.87:morning?.72:.80):1;
 return {
  ambient:p.ambient*(wet?.89:1)*a,
  sun:p.sun*(wet?(weather==="rain"?.43:.65):1)*s,
  fill:p.fill*(wet?.88:1)*f,
  environment:p.environment*(wet?.66:1)*e,
  hdrBackground:day&&morning&&!wet?.90:1,
  exposure:p.exposure,
 };
}
