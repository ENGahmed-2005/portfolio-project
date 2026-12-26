/** Decorative avatar flotation for game rendering only: independent of travel/collision. */
export function swimVisual(speed:number,bob:number,reduced:boolean){
 const u=Number.isFinite(speed)?Math.min(1,Math.max(0,(Math.abs(speed)-.12)/1.5)):0;
 const blend=u*u*(3-2*u), pitch=-.12-.98*blend;
 const anchor=1.43-.12*blend,waterline=-.115;
 const lift=!reduced&&Number.isFinite(bob)?Math.max(-.025,Math.min(.025,bob*.17)):0;
 return {blend,pitch,y:waterline+.018-Math.cos(pitch)*anchor+lift,offset:-Math.sin(pitch)*anchor};
}
