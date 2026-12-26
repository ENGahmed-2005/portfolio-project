import type {CityWeatherMode} from "./cityWeather";
/** Restrained fictional wind, metres for local frond tips, radians for model crown. */
export function palmWindAmplitude(weather:CityWeatherMode,reduced:boolean){return reduced?0:weather==="rain"?.16:weather==="overcast"?.11:.065}
export function palmCrownWind(seconds:number,x:number,z:number,amplitude:number){
 if(amplitude<=0||![seconds,x,z,amplitude].every(Number.isFinite))return {x:0,z:0};
 const phase=seconds*1.35+z*.14+x*.09,amount=Math.max(0,Math.min(.16,amplitude))*.17;
 return {x:Math.sin(phase*.83+1.2)*amount*.55,z:Math.sin(phase)*amount};
}
