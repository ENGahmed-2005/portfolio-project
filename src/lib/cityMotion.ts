/** Measure achieved planar motion, not the requested input speed. Units are
 * fictional world metres and simulation seconds, not GPS or real-time FPS. */
export type CityMotion={speed:number;blockedSeconds:number;blocked:boolean};
export const idleCityMotion:CityMotion={speed:0,blockedSeconds:0,blocked:false};
export function measureCityMotion(previous:CityMotion,dx:number,dz:number,dt:number,hasIntent:boolean,reverse=false):CityMotion{
 if(!Number.isFinite(dt)||dt<=0||!Number.isFinite(dx)||!Number.isFinite(dz))return idleCityMotion;
 const magnitude=Math.hypot(dx,dz)/dt,speed=magnitude<.025?0:magnitude*(reverse?-1:1);
 // Debounce stationary held-input feedback so turns and ordinary acceleration don't flash warnings.
 const blockedSeconds=hasIntent&&magnitude<.12?Math.min(.65,previous.blockedSeconds+dt):0;
 return {speed,blockedSeconds,blocked:blockedSeconds>=.4};
}
export const citySpeedKmh=(metresPerSecond:number)=>Math.round(Math.abs(metresPerSecond)*3.6);
export const cityWalkAnimation=(speed:number,jumpHeight:number)=>jumpHeight>0?"Jump":Math.abs(speed)<.12?"Idle":speed>4.1?"Run":"Walk";
/** Route recovery must still recognize a held direction when collision makes measured speed zero. */
export const hasCityMotionIntent=(speed:number,blocked?:boolean)=>Boolean(blocked)||Math.abs(speed)>=.3;
