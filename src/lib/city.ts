import {pocketPlantingObstacles} from "./cityPocketPlantingData";
import {coastalOverlookObstacles,coastalOverlookBounds,coastalOverlookShadeView} from "./cityCoastalOverlookData";
import {garageScenicYaw,entryGroundObstacles} from "./cityEntryCameraData";
import {commonsGroundObstacles,commonsView} from "./cityCommonsData";
import {servicesWorkshopGroundObstacles,servicesWorkshopSite} from "./cityServicesWorkshopData";
import {projectArchiveGroundObstacles} from "./cityProjectArchiveData";
import {academyGroundObstacles,academySite} from "./citySkillsAcademyData";
import {libraryGroundObstacles,librarySightlineClear} from "./cityRukzaLibraryData";
import {studioGroundObstacles} from "./cityAMKStudioData";
import {marketBounds,marketGroundObstacles,marketView} from "./cityCoastalMarketData";
import {garageForecourtObstacles,garageForecourtView} from "./cityGarageForecourtData";
import {welcomePavilionObstacles,welcomePavilionBounds} from "./cityWelcomePavilionData";
import {canalCrossingObstacles} from "./cityCanalCrossingData";
import {coastalPlazaObstacles} from "./cityCoastalPlazaData";
import {schoolCourtyardObstacles} from "./citySchoolCourtyardData";
import {oliveGardenObstacles} from "./cityOliveGardenData";
export type CityId = "experience"|"khotwa"|"menupilot"|"rukza"|"process"|"contact"|"archive"|"skills"|"services";
export type Place = {id: CityId; x:number; z:number; w:number; d:number; h:number; color:string; en:string; ar:string; bay:[number,number]; district:string};
export const bounds={minX:-126,maxX:169,minZ:-211,maxZ:211};
export const crossStreets=[-194,-167,-135,-105,-79,-46,-20,11,43,78,108,139,171,195];
export const canals=[{z:18,width:4.8},{z:-24.5,width:4.3},{z:96,width:6.0}];
export const bridges=[-106,-79,-45,-25.5,0,25.5,45,82,116,151];
export function coastalAvenueX(z:number){const shoreBend=3.6*Math.sin(z*.047)+1.9*Math.sin(z*.093+.7);const bank=Math.min(1,...canals.map(c=>Math.max(0,(Math.abs(z-c.z)-c.width/2-2)/8)));return -106+shoreBend*bank}
export const crossRoadSpans=crossStreets.map((z,i)=>({z,start:z<-119||z>119?(i%3===0?-82:bounds.minX):bounds.minX,end:z<-119||z>119?(i%3===1?83:bounds.maxX):bounds.maxX}));
export const coastalShoreX=(z:number)=>-142+1.7*Math.sin(z*.041)+.65*Math.sin(z*.109+1.2);
export const nearWater=(x:number,z:number)=>x<-112||canals.some(c=>Math.abs(z-c.z)<8);
export const places:Place[]=[
 {id:"experience",x:-15,z:34,w:9,d:9,h:6.5,color:"#d7a564",en:"The beginning",ar:"بداية الرحلة",bay:[-7,34],district:"01"},
 {id:"khotwa",x:15,z:29,w:12,d:10,h:6.3,color:"#68998a",en:"Khotwa school",ar:"مدرسة خطوة",bay:[7,29],district:"02"},
 {id:"menupilot",x:17,z:0,w:11,d:10,h:5,color:"#c77759",en:"MenuPilot café",ar:"مطعم MenuPilot",bay:[8,0],district:"03"},
 {id:"rukza",x:-17,z:-5,w:11,d:10,h:7.4,color:"#769cae",en:"Rukza library",ar:"مكتبة رُكزة",bay:[-8,-5],district:"04"},
 {id:"process",x:-17,z:-33,w:11,d:11,h:8.4,color:"#d4b97f",en:"AMK studio",ar:"استوديو AMK",bay:[-8,-33],district:"05"},
 {id:"contact",x:18,z:-35,w:12,d:11,h:7,color:"#3f7c77",en:"Next chapter",ar:"الفصل القادم",bay:[9,-35],district:"06"},
 {id:"archive",x:-61,z:-71,w:13,d:12,h:8.2,color:"#b28770",en:"Project archive",ar:"معرض المشاريع",bay:[-51,-71],district:"07"},
 {id:"skills",x:57,z:67,w:12,d:13,h:8.7,color:"#91a9ae",en:"Skills academy",ar:"أكاديمية المهارات",bay:[49,67],district:"08"},
 {id:"services",x:59,z:-68,w:13,d:13,h:9.0,color:"#638e7c",en:"Creative workshop",ar:"ورشة الخدمات",bay:[50,-68],district:"09"},
];
export type CityBuilding={x:number;z:number;w:number;d:number;h:number;color:string;damaged?:boolean;district?:"waterfront"|"market"|"residential"|"memory";showcase?:"apartment"|"shop"};
export const secondaryBuildings:CityBuilding[]=[
 {x:-30,z:23,w:4,d:8,h:4.2,color:"#e2cfad"},{x:-30,z:5,w:4,d:7,h:3.6,color:"#c4b38d"},{x:-30,z:-13,w:4,d:8,h:5.1,color:"#d7c8a4"},{x:-30,z:-35,w:4,d:9,h:4.9,color:"#b5c6ae"},
 {x:30,z:31,w:4,d:9,h:5.7,color:"#c9b28e"},{x:30,z:0,w:4,d:9,h:5.3,color:"#a3b9b0"},{x:30,z:-35,w:4,d:7,h:6.5,color:"#b8b8a4"},
 {x:15,z:-11,w:7,d:5,h:3.8,color:"#d5c3a1"},{x:-14,z:23,w:7,d:6,h:4.3,color:"#dbc8a3"},
 {x:-33,z:-50,w:7,d:5,h:3.6,color:"#cc9d7c"},{x:33,z:-50,w:7,d:5,h:3.6,color:"#bcc6ae"},
 {x:-36,z:65,w:9,d:11,h:7.5,color:"#bdab86"},{x:-60,z:62,w:10,d:10,h:5.2,color:"#c4b89f"},{x:-36,z:98,w:8,d:9,h:4.9,color:"#b2a17f"},
 {x:15,z:67,w:11,d:12,h:8.5,color:"#c7a681"},{x:35,z:65,w:9,d:9,h:9,color:"#a4b9af"},{x:65,z:88,w:8,d:8,h:5.6,color:"#c5c3a8"},
 {x:13,z:-63,w:10,d:12,h:8.1,color:"#b3a08b"},{x:-13,z:-66,w:10,d:10,h:9.5,color:"#8da39a"},{x:34,z:-65,w:9,d:11,h:7.4,color:"#d0b6a2"},
 {x:-35,z:-91,w:10,d:10,h:10,color:"#b0a290"},{x:35,z:-94,w:10,d:10,h:11,color:"#a7b7ac"},{x:-14,z:-99,w:8,d:9,h:4.7,color:"#c1a98a"},
 {x:55,z:5,w:10,d:10,h:6,color:"#cdb8a3"},{x:-58,z:5,w:10,d:10,h:6,color:"#bfc29f"},{x:60,z:-9,w:9,d:8,h:7.2,color:"#a7aa8a"},
];
export type CityFragment={id:string;x:number;z:number};
export const fragments:CityFragment[]=[
 {id:"f01",x:0,z:47},{id:"f02",x:-7,z:40},{id:"f03",x:8,z:22},{id:"f04",x:0,z:13},
 {id:"f05",x:9,z:8},{id:"f06",x:-8,z:3},{id:"f07",x:-7,z:-14},{id:"f08",x:0,z:-21},
 {id:"f09",x:-9,z:-28},{id:"f10",x:9,z:-28},{id:"f11",x:0,z:-45},{id:"f12",x:0,z:-52},
 {id:"f13",x:0,z:85},{id:"f14",x:25.5,z:84},{id:"f15",x:45,z:72},{id:"f16",x:45,z:61},
 {id:"f17",x:-45,z:-62},{id:"f18",x:-50,z:-77},{id:"f19",x:45,z:-62},{id:"f20",x:50,z:-77},
 {id:"f21",x:0,z:-110},{id:"f22",x:-45,z:86},{id:"f23",x:0,z:104},{id:"f24",x:45,z:-105},
];
export const crates:CityFragment[]=[
 {id:"c01",x:3.8,z:87},{id:"c02",x:-8,z:65},{id:"c03",x:9,z:36},{id:"c04",x:-9,z:-14},
 {id:"c05",x:44,z:52},{id:"c06",x:-45,z:52},{id:"c07",x:49,z:-62},{id:"c08",x:-49,z:-77},
 {id:"c09",x:0,z:-83},{id:"c10",x:46,z:104},{id:"c11",x:-62,z:86},{id:"c12",x:65,z:24}
];
export const spawn={x:0,z:89,yaw:0};
export const hills=[{x:-65,z:89,rx:14,rz:14,h:5.7},{x:68,z:33,rx:13,rz:11,h:4.3},{x:-65,z:-106,rx:13,rz:11,h:6.2},{x:67,z:-106,rx:12,rz:11,h:4.8},{x:134,z:155,rx:13,rz:12,h:3.3},{x:102,z:-188,rx:22,rz:16,h:7},{x:-117,z:156,rx:7,rz:19,h:2.6}];
export function heightAt(x:number,z:number){let y=0;for(const p of hills){const d=Math.pow((x-p.x)/p.rx,2)+Math.pow((z-p.z)/p.rz,2);if(d<1)y+=p.h*Math.pow(1-d,2)}if(x<-125.26&&z>41&&z<47)y+=Math.min(.12,(-125.26-x)*.12);return y}
export function nearestCrate(x:number,z:number,destroyed:Set<string>,r=4.1){let best:CityFragment|null=null,d=r;for(const c of crates){const distance=Math.hypot(c.x-x,c.z-z);if(!destroyed.has(c.id)&&distance<d){best=c;d=distance}}return best}

// Fill the surrounding districts with varied blocks, while preserving avenues, plazas, hills, bridges and every objective.
const districtPalette=["#b7a98d","#cbb99a","#9dac9c","#d2b396","#b3c3bd","#c7c0a9","#b8a49b"];
const candidatesX=[-72,-59,-36,-14,14,36,59,72],candidatesZ=[-111,-92,-64,-54,-35,-8,4,32,58,70,88,113];
for(let zi=0;zi<candidatesZ.length;zi++)for(let xi=0;xi<candidatesX.length;xi++){
 const x=candidatesX[xi],z=candidatesZ[zi],w=5+(xi*3+zi*7)%4,d=5+(xi*5+zi*3)%4,h=4+((xi*11+zi*5)%7);
 if((xi+2*zi)%3===0)continue;
 if(crossStreets.some(r=>Math.abs(z-r)<d/2+4)||canals.some(c=>Math.abs(z-c.z)<d/2+c.width/2+2))continue;
 if(bridges.some(r=>Math.abs(x-r)<w/2+(r===0?7:3.5)))continue;
 if(hills.some(p=>Math.pow((x-p.x)/(p.rx+w/2+1),2)+Math.pow((z-p.z)/(p.rz+d/2+1),2)<1.1))continue;
 if([...places,...secondaryBuildings].some(p=>Math.abs(p.x-x)<(p.w+w)/2+2&&Math.abs(p.z-z)<(p.d+d)/2+2))continue;
 if(places.some(p=>Math.abs(p.bay[0]-x)<w/2+5&&Math.abs(p.bay[1]-z)<d/2+4))continue;
 if([...fragments,...crates].some(p=>Math.abs(p.x-x)<w/2+2&&Math.abs(p.z-z)<d/2+2))continue;
 secondaryBuildings.push({x,z,w,d,h,color:districtPalette[(xi+zi*2)%districtPalette.length]});
}
// Fictional Mediterranean urban expansion, not a reconstruction of a specific street.
const outerAxes=[-116,-93,-63,-35,-14,14,34,63,96,133,161];
const outerRows=[-202,-181,-154,-145,-121,-88,-64,-33,-3,32,64,91,122,152,182,204];
const coastPalette=["#b9aa95","#c9baa4","#ded3bc","#bcae97","#c7c5b9","#cbb096","#d4c7b2"];
for(let j=0;j<outerRows.length;j++)for(let i=0;i<outerAxes.length;i++){
 const x=outerAxes[i]+((i*13+j*7)%5-2)*.6,z=outerRows[j]+((i*7+j*11)%5-2)*.65;
 if(Math.abs(z)<117&&x>-81&&x<81)continue;
 const w=7+(i*7+j*3)%6,d=8+(i*3+j*7)%5,h=6+((i*11+j*7)%5)*2.5;
 if(Math.abs(x-98)<19&&Math.abs(z-154)<19)continue;
 if(x+w/2>116&&x-w/2<151&&z+d/2>139&&z-d/2<171)continue;
 if(bridges.some(r=>Math.abs(x-r)<w/2+(r===0?6.6:3.15))||crossStreets.some(r=>Math.abs(z-r)<d/2+3.4)||canals.some(c=>Math.abs(z-c.z)<d/2+c.width/2+2.0))continue;
 if(hills.some(p=>Math.pow((x-p.x)/(p.rx+w/2+1),2)+Math.pow((z-p.z)/(p.rz+d/2+1),2)<1.08))continue;
 if([...places,...secondaryBuildings].some(p=>Math.abs(p.x-x)<(p.w+w)/2+1.5&&Math.abs(p.z-z)<(p.d+d)/2+1.5))continue;
 if([...fragments,...crates].some(p=>Math.abs(p.x-x)<w/2+4&&Math.abs(p.z-z)<d/2+4))continue;
 const damaged=(x>85&&z<-116&&(i+j)%5!==0)||(x<-85&&z>120&&(i+j)%3!==0);
 if(x<-85&&Math.abs(x-coastalAvenueX(z))<w/2+4)continue;
 const district=damaged?"memory":x<-85?"waterfront":Math.abs(x)<45&&Math.abs(z)<65?"market":"residential";
 const height=district==="waterfront"&&j%3!==0?h+5+(i+j)%4:h;
 secondaryBuildings.push({x,z,w,d,h:height,color:coastPalette[(i+2*j)%coastPalette.length],damaged,district});
}
// Paired low storefronts and irregular residential infill break the repetition
// of isolated towers. The map's primary routes and objectives stay walkable.
for(let j=0;j<crossStreets.length-1;j++)for(let i=0;i<bridges.length-1;i++){
 const x0=bridges[i],x1=bridges[i+1],z0=crossStreets[j],z1=crossStreets[j+1];
 if((i+j*3)%3===0||x1-x0<20||z1-z0<19)continue;
 const x=x0+(x1-x0)*(.36+.06*((i+j)%4)),z=z0+(z1-z0)*(.67-.07*(i%3));
 const w=4.8+((i+j)%4)*.64,d=5.3+((i*2+j)%3)*.78,h=3.2+((i+j)%3)*1.4;
 if(x+w/2>116&&x-w/2<151&&z+d/2>139&&z-d/2<171)continue;
 if(Math.abs(x-98)<20&&Math.abs(z-154)<20||x<-105&&Math.abs(x-coastalAvenueX(z))<w/2+4)continue;
 if(bridges.some(r=>Math.abs(x-r)<w/2+(r===0?7.2:3.4))||crossStreets.some(r=>Math.abs(z-r)<d/2+3.1)||canals.some(c=>Math.abs(z-c.z)<d/2+c.width/2+2.0))continue;
 if(hills.some(p=>Math.pow((x-p.x)/(p.rx+w/2+1),2)+Math.pow((z-p.z)/(p.rz+d/2+1),2)<1.08))continue;
 if([...places,...secondaryBuildings].some(p=>Math.abs(p.x-x)<(p.w+w)/2+2&&Math.abs(p.z-z)<(p.d+d)/2+2))continue;
 if(places.some(p=>Math.abs(p.bay[0]-x)<w/2+4.5&&Math.abs(p.bay[1]-z)<d/2+4))continue;
 if([...fragments,...crates].some(p=>Math.abs(p.x-x)<w/2+3&&Math.abs(p.z-z)<d/2+3))continue;
 secondaryBuildings.push({x,z,w,d,h,color:coastPalette[(i+j)%coastPalette.length],district:Math.abs(x)<45?"market":"residential"});
}
// Authored landmark models replace a few anonymous procedural blocks. Match
// their aspect ratios and keep the footprint in the collision map.
for(const p of secondaryBuildings){
 if(Math.hypot(p.x+14,p.z-58)<.2){Object.assign(p,{x:-15,w:9.52,d:16.63,h:12.28,showcase:"apartment"})}
 else if(Math.hypot(p.x+14,p.z-88)<.2){Object.assign(p,{w:9,d:9,h:6.64,showcase:"shop"})}
 else if(Math.hypot(p.x+93.6,p.z-31.35)<.22){Object.assign(p,{w:9.52,d:16.63,h:12.28,showcase:"apartment"})}
 else if(Math.hypot(p.x+115.4,p.z-33.3)<.22){Object.assign(p,{w:9.61,d:9.61,h:7.08,showcase:"shop"})}
}
export const harborTrail=[{x:-94,z:44,en:"Market street",ar:"شارع المحال"},{x:-109,z:44,en:"Coastal avenue",ar:"طريق الساحل"},{x:-132,z:44,en:"Fishing harbour",ar:"الميناء"}] as const;
export const sceneryStops=[
 {id:"garage",x:garageForecourtView.x,z:garageForecourtView.z,yaw:garageScenicYaw,en:"AMK Garage",ar:"مرآب AMK"},
 {id:"market",x:marketView.x,z:marketView.z,yaw:marketView.yaw,en:"Coastal market",ar:"سوق الساحل"},
 {id:"harborwalk",x:-94,z:44,yaw:Math.PI/2,en:"Harbour walk",ar:"جولة الميناء"},
 {id:"bridge",x:3.4,z:25.7,yaw:0,en:"Canal crossing",ar:"جسر القناة"},
 {id:"plaza",x:-94.1,z:49.2,yaw:Math.PI,en:"Harbour courtyard",ar:"ساحة الميناء"},
 {id:"coast",x:-122,z:44,yaw:Math.PI/2,en:"Mediterranean coast",ar:"شاطئ المتوسط"},
 {id:"overlook",x:coastalOverlookShadeView.x,z:coastalOverlookShadeView.z,yaw:coastalOverlookShadeView.yaw,en:"Quiet coast overlook",ar:"إطلالة الساحل"},
 {id:"commons",...commonsView,en:"Creative commons",ar:"ساحة الاستراحة"},
 {id:"garden",x:134.2,z:155.3,yaw:0,en:"Olive garden",ar:"حديقة الزيتون"},
 {id:"memory",x:116,z:-155,yaw:-Math.PI/2,en:"Quiet neighbourhood",ar:"حيّ الذاكرة"},
] as const;
export type SceneryId=typeof sceneryStops[number]["id"];
export type CollectibleNavId=`chip:${string}`|`cache:${string}`;
export type CityNavId=CityId|SceneryId|CollectibleNavId;
export type CollectibleKind="chip"|"cache";
export function ordinaryCollectibleArea(x:number,z:number){return Number.isFinite(x)&&Number.isFinite(z)&&Math.abs(x)<=80&&Math.abs(z)<=115}
type CollectibleDestination={kind:"collectible";id:CollectibleNavId;collectible:CollectibleKind;itemId:string;x:number;z:number;en:string;ar:string};
const collectibleDestinations=new Map<CollectibleNavId,CollectibleDestination|null>();
function collectibleNavDestination(id:CityNavId|null):CollectibleDestination|null{
 if(typeof id!=="string"||!id.includes(":"))return null;
 const [kind,key,...extra]=id.split(":");
 if(extra.length||!(kind==="chip"||kind==="cache"))return null;
 const item=(kind==="chip"?fragments:crates).find(p=>p.id===key);
 if(!item)return null;
 const navId=id as CollectibleNavId;
 if(collectibleDestinations.has(navId))return collectibleDestinations.get(navId)??null;
 const result:CollectibleDestination|null=ordinaryCollectibleArea(item.x,item.z)&&!collides(item.x,item.z,.485)?{kind:"collectible",id:navId,collectible:kind,itemId:item.id,x:item.x,z:item.z,en:kind==="chip"?"Code chip":"Code cache",ar:kind==="chip"?"شريحة كود":"صندوق كود"}:null;
 collectibleDestinations.set(navId,result);return result;
}
export function nearbyCollectible(kind:CollectibleKind,position:{x:number;z:number},already:readonly string[]){
 if(!ordinaryCollectibleArea(position.x,position.z))return null;
 let best:CollectibleDestination|null=null,bestDistance=Infinity;
 for(const item of kind==="chip"?fragments:crates){
  if(already.includes(item.id))continue;const destination=collectibleNavDestination(`${kind}:${item.id}`);if(!destination)continue;
  const d=Math.hypot(destination.x-position.x,destination.z-position.z);
  if(d<bestDistance||(d===bestDistance&&best&&destination.itemId<best.itemId)){best=destination;bestDistance=d}
 }
 return best;
}
export function cityNavDestination(id:CityNavId|null){
 const station=places.find(p=>p.id===id);
 if(station)return {kind:"story" as const,id:station.id,x:station.bay[0],z:station.bay[1],en:station.en,ar:station.ar};
 const scene=sceneryStops.find(p=>p.id===id);
 return scene?{kind:"scenic" as const,id:scene.id,x:scene.x,z:scene.z,en:scene.en,ar:scene.ar}:collectibleNavDestination(id)
}
// Khotwa's west facade lies at x=9; the old kiosk at x=9.5 buried
// its active display inside the school. A compact side console fits the
// south approach while keeping the existing station bay and car lane clear.
export const kioskPosition=(p:Place):[number,number]=>p.id==="khotwa"?[7.85,31.4]:p.id==="services"?[servicesWorkshopSite.desk.x,servicesWorkshopSite.desk.z]:p.id==="skills"?[academySite.desk.x,academySite.desk.z]:[p.bay[0]+(p.x<0?-2.5:2.5),p.bay[1]];
export const kioskDepthScale=(p:Place)=>p.id==="khotwa"?.82:1;
export const khotwaKioskParking={x:5.5,z:33.5,yaw:0} as const;
export function kioskFootprint(p:Place){const [x,z]=kioskPosition(p);return {x,z,w:p.id==="khotwa"?1.96:1.8,d:p.id==="khotwa"?3.1*kioskDepthScale(p):3.5};}
export function kioskParkingClear(p:Place,x:number,z:number){const b=kioskFootprint(p);return Math.abs(x-b.x)>=b.w/2+1.1+.08||Math.abs(z-b.z)>=b.d/2+2.25+.10;}
// Two fictional cafe table/seat footprints; leave the QR desk central opening clear.
const cafeTerraceObstacles=[{x:10.45,z:-3.57,w:2.10,d:2.47},{x:10.45,z:3.57,w:2.10,d:2.47}];
export const obstacles=[...pocketPlantingObstacles,...entryGroundObstacles,...marketGroundObstacles,...studioGroundObstacles,...libraryGroundObstacles,...academyGroundObstacles,...projectArchiveGroundObstacles,...servicesWorkshopGroundObstacles,...commonsGroundObstacles,...coastalOverlookObstacles,...garageForecourtObstacles,...canalCrossingObstacles,...coastalPlazaObstacles,...oliveGardenObstacles,...schoolCourtyardObstacles,...cafeTerraceObstacles,...welcomePavilionObstacles,...places.filter(p=>p.id!=="experience"),...secondaryBuildings.map(p=>p.damaged?{...p,w:p.w+2,d:p.d+2}:p),...places.map(kioskFootprint)].map(p=>({x:p.x,z:p.z,w:p.w,d:p.d}));
// Tree trunks are ordinary static scenery collisions, not objectives.
const vegetationTrunks:{x:number;z:number;r:number}[]=[];
for(let z=bounds.minZ+8;z<bounds.maxZ-5;z+=10)if(!canals.some(c=>Math.abs(z-c.z)<5))vegetationTrunks.push({x:-120.4,z,r:.25});
for(let z=bounds.minZ+7;z<bounds.maxZ-7;z+=10.4)if(!canals.some(c=>Math.abs(c.z-z)<5)){
 for(const [x,dz] of [[6.9,0],[-6.9,2],[31.6,2],[-32,1]]){
  if(librarySightlineClear(x,z+dz)||[...fragments,...crates].some(p=>Math.hypot(p.x-x,p.z-z-dz)<1.5)||places.some(p=>Math.hypot(p.bay[0]-x,p.bay[1]-z-dz)<1.5))continue;
  vegetationTrunks.push({x,z:z+dz,r:.19});
 }
}
export const clamp=(n:number,a:number,b:number)=>Math.max(a,Math.min(b,n));
export function collides(x:number,z:number,r=1.05){
 // The harbour viewing deck has a pedestrian-only corridor; vehicles stop
 // at the promenade entrance and the player cannot pass the seawall.
 const onViewingDeck=r<=.55&&x>=-135.1+r&&x<bounds.minX+r&&z>=41+r&&z<=47-r;
 if((x<bounds.minX+r&&!onViewingDeck)||x>bounds.maxX-r||z<bounds.minZ+r||z>bounds.maxZ-r)return true;
 if(r>.8&&x>marketBounds.minX-r&&x<marketBounds.maxX+r&&z>marketBounds.minZ-r&&z<marketBounds.maxZ+r)return true; // Walk-only market, retain the main avenue.
 if(r>.8&&x>coastalOverlookBounds.minX-r&&x<coastalOverlookBounds.maxX+r&&z>coastalOverlookBounds.minZ-r&&z<coastalOverlookBounds.maxZ+r)return true; // Coastal overlook is pedestrian-only.
 if(r>.8&&x>-101.05-r&&x<-84.30+r&&z>47.17-r&&z<57.66+r)return true; // Courtyard is pedestrian-only.
 if(r>.8&&x>welcomePavilionBounds.minX-r&&x<welcomePavilionBounds.maxX+r&&z>welcomePavilionBounds.minZ-r&&z<welcomePavilionBounds.maxZ+r)return true; // Welcome pavilion is for pedestrians.
 if(r>.8&&x>118-r&&x<149+r&&z>141-r&&z<168+r)return true; // Garden is pedestrian-only.
 if(vegetationTrunks.some(t=>Math.hypot(x-t.x,z-t.z)<r+t.r))return true;
 if(canals.some(c=>Math.abs(z-c.z)<c.width/2+r*.5)&&!bridges.some(b=>Math.abs(x-b)<(b===0?5.3:2.5)-r*.15))return true;
 return obstacles.some(b=>Math.abs(x-b.x)<b.w/2+r&&Math.abs(z-b.z)<b.d/2+r);
}
export function nearestPlace(x:number,z:number,r=8){
 let found:Place|null=null,distance=r;
 for(const p of places){const d=Math.hypot(x-p.bay[0],z-p.bay[1]);if(d<distance){found=p;distance=d}}
 return found;
}
