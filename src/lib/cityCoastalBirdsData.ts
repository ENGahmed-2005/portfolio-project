/** Fictional seabirds over the ordinary harbour, never above the quiet
 * neighbourhood, never objectives and no player interaction. */
export const COASTAL_BIRD_COUNT=7;
export function coastalBirdsVisible(x:number,z:number,night:boolean,top:boolean){
 return !night&&!top&&x<-102&&Math.abs(z-44)<58;
}
export type CoastalBirdPose={x:number;y:number;z:number;yaw:number;roll:number;flap:number;scale:number};
export function coastalBirdPose(i:number,seconds:number):CoastalBirdPose{
 const phase=i*2.399963229728653,t=seconds*(.145+(i%3)*.012)+phase;
 const rx=9.8+(i%3)*2.2,rz=15+(i%4)*2.5;
 const cx=-150-(i%3)*5,cz=42+(i%3-1)*8;
 const y=5.2+(i%4)*1.05+Math.sin(t*1.6+phase)*.85;
 const flap=.04+Math.sin(seconds*2.7+phase)*(.24+.08*Math.sin(t*1.2));
 return {x:cx+rx*Math.cos(t),y,z:cz+rz*Math.sin(t),yaw:Math.atan2(-rx*Math.sin(t),rz*Math.cos(t)),roll:.12*Math.sin(t+phase),flap,scale:.85+(i%3)*.10};
}
