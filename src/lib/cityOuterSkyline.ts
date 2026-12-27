/** Original fictional non-playable background. Keep the existing skyline
 * silhouette/height. Keep a clear boundary buffer and never add these
 * buildings to movement or interaction. */
export type SkylineBuilding={x:number;z:number;w:number;d:number;h:number;color:string};
export function outerSkyline():SkylineBuilding[]{
 const maxX=169,maxZ=211,buffer=2;
 const buildings:SkylineBuilding[]=[];
 const east=["#bcb2a1","#cfc3ad","#a9a89d","#c7b6a0"];
 const ends=["#c2b39b","#cbbea8","#b8b5a6"];
 for(let iz=-10;iz<=10;iz++)for(let ix=0;ix<6;ix++){
  if((iz+ix*3)%5===0)continue;
  const x=180+ix*22+Math.sin(iz*2.1+ix)*7,z=iz*26+Math.cos(iz*1.7+ix)*5;
  const w=8+Math.abs(Math.sin(ix*5+iz))*8,d=9+Math.abs(Math.cos(ix+iz*2))*7,h=5+Math.abs(Math.cos(ix*1.4+iz*2.5))*15;
  buildings.push({x:Math.max(x,maxX+w/2+buffer),z,w,d,h,color:east[(ix+iz+20)%4]});
 }
 for(const side of [-1,1])for(let i=0;i<19;i++){
  const x=-106+i*15.7,z=side*(232+Math.sin(i*2.1)*8),w=8+(i%4)*2,h=6+((i*7)%13);
  buildings.push({x,z:side*Math.max(Math.abs(z),maxZ+6+buffer),w,h,d:12,color:ends[i%3]});
 }
 return buildings;
}
