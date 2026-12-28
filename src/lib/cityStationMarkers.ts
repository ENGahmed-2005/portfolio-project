import {places} from "./city";
export const STATION_MARKER_ATLAS={columns:3,rows:3,tileWidth:256,tileHeight:128,width:768,height:384} as const;
export const STATION_MARKER={postRadius:.08,postHeight:1.25,postY:.72,boxWidth:.65,boxHeight:.34,boxDepth:.65,boxY:1.4,faceWidth:.612,faceHeight:.306,faceOffset:.328} as const;
export const stationMarkers=places.map((p,i)=>{
 const side=p.x<0?1:-1;
 return {id:p.id,district:p.district,en:p.en,ar:p.ar,color:p.color,index:i,x:p.bay[0]-side*.6,z:p.bay[1]+(p.id==="khotwa"?-1.35:1.35),side};
});
export function stationMarkerTile(i:number){
 const a=STATION_MARKER_ATLAS,column=i%a.columns,row=Math.floor(i/a.columns);
 return {x:column*a.tileWidth,y:row*a.tileHeight,u0:(column*a.tileWidth+2)/a.width,u1:((column+1)*a.tileWidth-2)/a.width,v0:1-((row+1)*a.tileHeight-2)/a.height,v1:1-(row*a.tileHeight+2)/a.height};
}
export function stationMarkerFaces(m:typeof stationMarkers[number]){
 const f=STATION_MARKER.faceOffset;
 return [{x:m.x+m.side*f,z:m.z,yaw:m.side*Math.PI/2},{x:m.x,z:m.z+f,yaw:0},{x:m.x,z:m.z-f,yaw:Math.PI}];
}
