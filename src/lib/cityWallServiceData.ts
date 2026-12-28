import type {CityBuilding} from "./city";
export type WallServiceUnit={building:CityBuilding;index:number;face:number;level:number;x:number;y:number;z:number;yaw:number;unitWidth:number;unitHeight:number;cell:string;tint:string};
const near=(v:number,rows:readonly number[])=>rows.reduce((best,row)=>Math.abs(row-v)<Math.abs(best-v)?row:best,rows[0]);
const anchors=new Set(["35:-94","59:-92","34:-65","36:-35","30:31","-30:23","-14:23","13:-63","-13:-66"]);
export function planWallServiceUnits(buildings:readonly CityBuilding[],xRoads:readonly number[],zRoads:readonly number[]):WallServiceUnit[]{
 const plans:WallServiceUnit[]=[];
 if(!xRoads.length||!zRoads.length)return plans;
 for(const [index,b] of buildings.entries()){
  if(b.damaged||b.showcase||b.district==="memory"||b.h<4.8||Math.min(b.w,b.d)<4.2)continue;
  const levels=Math.max(1,Math.round(b.h/2.65)),floorH=b.h/levels;
  if(levels<2||floorH<2.1)continue;
  const xNear=near(b.x,xRoads),zNear=near(b.z,zRoads);
  const xFace=b.x>xNear?2:3,zFace=b.z>zNear?0:1;
  const preferred=anchors.has(b.x+":"+b.z)||Math.abs(b.x-xNear)<Math.abs(b.z-zNear)?[xFace,zFace,2,0]:[zFace,xFace,2,0];
  for(const face of [...new Set(preferred)]){
   const alongX=face<2,side=face%2?1:-1,span=alongX?b.w:b.d,depth=alongX?b.d:b.w;
   const balcony=(levels>=2&&span>=6&&(face===1||face===3&&index%3===0))?(levels>2?1+index%(levels-1):1):-1;
   const level=Array.from({length:levels-1},(_,i)=>i+1).find(i=>i!==balcony);
   if(level===undefined)continue;
   const y=.115+floorH*(level+.16),width=.9,height=.43;
   const u=((index+face)%2?1:-1)*(span/2-.88),windowBottom=.115+floorH*(level+.58)-Math.min(1.38,floorH*.51)/2;
   if(y+height/2+.02>=windowBottom||y-.34<2.2)continue;
   plans.push({building:b,index,face,level,x:alongX?b.x+u:b.x+side*depth/2,y,z:alongX?b.z+side*depth/2:b.z+u,yaw:alongX?(side===1?0:Math.PI):side*Math.PI/2,unitWidth:width,unitHeight:height,cell:Math.floor(b.x/72)+":"+Math.floor(b.z/72),tint:["#d9d7cb","#c4c5bc","#e4ddcb"][index%3]});
   break;
  }
 }
 // Spread accessories through the existing districts; no fixture on a damaged
 // building, no pile of costly instances on a single block or distant skyline.
 plans.sort((a,b)=>Number(anchors.has(b.building.x+":"+b.building.z))-Number(anchors.has(a.building.x+":"+a.building.z))||a.index%3-b.index%3||a.index-b.index);
 const counts=new Map<string,number>(),result:WallServiceUnit[]=[];
 for(const plan of plans){const n=counts.get(plan.cell)??0;if(n>=4||result.length>=32)continue;counts.set(plan.cell,n+1);result.push(plan)}
 return result;
}
export const WALL_SERVICE_FACE_WIDTH=128,WALL_SERVICE_FACE_HEIGHT=64;
/** Original condenser face: painted enclosure, fan guard, fins and screws.
 * A small generated albedo is shared by every unit, not a fetched image. */
export function wallServiceFacePixels(){
 const width=WALL_SERVICE_FACE_WIDTH,height=WALL_SERVICE_FACE_HEIGHT,data=new Uint8Array(width*height*4);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const dx=x-33.5,dy=y-31.5,r=Math.hypot(dx,dy),theta=Math.atan2(dy,dx);
  const noise=((Math.imul(x+1,73471)^Math.imul(y+3,42853))>>>4)%7-3;
  let v=225+noise;
  if(x<3||x>124||y<3||y>60)v=174+noise;
  else if(r<25){
   v=r>22.5?91+noise:r<4.5?125:47+noise;
   if(r>5&&r<22&&(Math.sin(theta*5+.105*r)>.45))v=76+noise;
   if(r>6&&r<22&&Math.abs(r/4-Math.round(r/4))<.15)v=156+noise;
   if(r<22&&(Math.abs(dx)<.75||Math.abs(dy)<.75))v=145+noise;
  }else if(x>=69&&x<=118&&y>=10&&y<=53){
   v=x===69||x===118||y===10||y===53?142:y%4===0?94:y%4===1?179:208+noise;
  }
  if((Math.abs(x-8)<1||Math.abs(x-119)<1)&&(Math.abs(y-7)<1||Math.abs(y-56)<1))v=83;
  const k=(y*width+x)*4;data[k]=Math.max(0,Math.min(255,v+3));data[k+1]=v;data[k+2]=Math.max(0,v-7);data[k+3]=255;
 }
 return {data,width,height};
}
