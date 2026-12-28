import {initialRenderScale,sampleRenderScale} from "@/lib/cityRenderScale";
import {palmWindAmplitude,palmCrownWind} from "@/lib/cityPalmWind";
import {cafeAwningWind} from "@/lib/cityCafeAwning";
import {createDatePalm} from "./cityDatePalm";
import {swimSpawn,swimStep,swimCanReturn} from "@/lib/citySwimming";
import {hosts} from "@/lib/cityHosts";
import * as T from "three";
import {addCityCanalCoping} from "./cityCanalCopingScene";
import {kioskFurnitureGeometry} from "./cityKioskFurniture";
import {createCityLocalRoadsterShell,createLocalRoadsterFrontLamp} from "./cityLocalRoadsterShell";
import {makeSurfaceTile,makePavementNormalTile,SURFACE_SIZE,type SurfaceKind} from "@/lib/citySurfaceGrain";
import {selectPedestrianPaths,startPedestrian,stepPedestrian,pedestrianFacingYaw,pedestrianPaths,parkingClearOfResidents,residentParkingGap,type ParkedCityPose,type PedestrianPath,type PedestrianState} from "@/lib/cityPedestrian";
import {cityFloatingLabel} from "@/lib/cityFloatingLabels";
import {createCityContactShadows,createTrafficContacts} from "./cityContactShadows";
import {selectCityProps,shouldRefreshCityProps,type CityPropView} from "@/lib/cityPropSelection";
import {createCityPropLoadLifecycle} from "@/lib/cityPropLoadLifecycle";
import {foliageBlocksLine,type FoliageBounds} from "@/lib/cityFoliageOcclusion";
import {cityLightProfiles,cityLightRig,normalizeCityLightMode,type CityLightMode} from "@/lib/cityLighting";
import {paintCoastalClouds} from "@/lib/citySkyClouds";
import {createCityDynamicSky} from "./cityDynamicSky";
import {addCityRain,createWeatherSky} from "./cityRain";
import {addCityWetRoad} from "./cityWetRoad";
import {addCityEntryArch} from "./cityEntryArch";
import {addCityHostRobots} from "./cityHostRobots";
import {addCityExhibit} from "./cityExhibits";
import {CITY_EXHIBIT_RANGE,isCityExhibit,type CityExhibitId} from "@/lib/cityExhibits";
import {normalizeWeather,weatherVisibility,type CityWeatherMode} from "@/lib/cityWeather";
import {CITY_PHOTO_DEFAULT,normalizeCityPhotoPose,type CityPhotoPose} from "@/lib/cityPhoto";
import {readCityPhotoAsync,type CityPhotoReadback} from "@/lib/cityPhotoReadback";
import {guardCameraBlend,chooseCityCameraFraming,type CityCameraFramingResult} from "@/lib/cityCameraFraming";
import {followCameraRequest,interiorFollowRequest,normalizeFollowCamera,advanceFollowZoom,normalizeLookSensitivity,lookSensitivityScale,type LookSensitivity,type FollowCameraPreset} from "@/lib/cityFollowCamera";
import {createCityCameraQuery,type CameraTree} from "@/lib/cityCameraQuery";
import {olivePositions} from "@/lib/cityOliveGardenData";
import {makeArenaRadar,type ArenaRadar} from "@/lib/cityArenaRadar";
import {createCityArenaScenery} from "./cityArenaScenery";
import {arenaSite,arenaRules,createArena,type ArenaSnapshot,type ArenaDifficulty} from "./cityArenaV2";
import {addCityDistantLOD} from "./cityDistantLOD";
import {outerSkyline} from "@/lib/cityOuterSkyline";
import {addCityOliveGarden} from "./cityOliveGarden";
import {addCityCommons} from "./cityCommons";
import {commonsCameraObstacles,commonsParking} from "@/lib/cityCommonsData";
import {addCityServicesWorkshop} from "./cityServicesWorkshop";
import {servicesWorkshopCameraObstacles,servicesWorkshopSite,servicesWorkshopParking} from "@/lib/cityServicesWorkshopData";
import {addCityProjectArchive} from "./cityProjectArchive";
import {addCityContactTower} from "./cityContactTower";
import {contactTowerCameraObstacles} from "@/lib/cityContactTowerData";
import {projectArchiveCameraObstacles,projectArchiveSite} from "@/lib/cityProjectArchiveData";
import {addCitySkillsAcademy} from "./citySkillsAcademy";
import {academyCameraObstacles,academySite,academyFollowFov} from "@/lib/citySkillsAcademyData";
import {addCityRukzaLibrary} from "./cityRukzaLibrary";
import {libraryCameraObstacles,librarySite,librarySightlineClear} from "@/lib/cityRukzaLibraryData";
import {addCityAMKStudio} from "./cityAMKStudio";
import {studioCameraObstacles,studioSite} from "@/lib/cityAMKStudioData";
import {addCitySchoolCourtyard} from "./citySchoolCourtyard";
import {addCityCafeTerrace} from "./cityCafeTerrace";
import {makeFacadePbr,type PbrPair} from "./cityFacadePbr";
import {canalReflectionBoxes,selectCanalReflectionBoxes} from "@/lib/cityCanalReflection";
import {addCityResidentialCorner,isResidentialCorner} from "./cityResidentialCorner";
import {addCityWelcomePavilion} from "./cityWelcomePavilion";
import {welcomePavilionObstacles} from "@/lib/cityWelcomePavilionData";
import {addCityGarageForecourt} from "./cityGarageForecourt";
import {garageForecourtObstacles,garageForecourtView} from "@/lib/cityGarageForecourtData";
import {addCityHillRoads} from "./cityHillRoads";
import {addCityHillLandscape} from "./cityHillLandscape";
import {idleCityMotion,measureCityMotion,cityWalkAnimation,stepWalkingHeading} from "@/lib/cityMotion";
import {avatarCadence,airbornePose,residentWalkCadence} from "@/lib/cityAvatarMotion";
import {RESIDENT_CACHE_LIMIT,residentCacheVictim} from "@/lib/cityResidentCache";
import {neutralAvatarPresence,stepAvatarPresence} from "@/lib/cityAvatarPresence";
import {NEUTRAL_PLAYER_ATTENTION,stepPlayerAttention,type PlayerAttention} from "@/lib/cityPlayerAttention";
import {createAvatarPresenceRig} from "@/lib/cityAvatarPresenceRig";
import {advanceResidentGreeting,initialResidentGreetingClock,residentGreetingPose,RESIDENT_GREETING_DURATION} from "@/lib/cityResidentGreeting";
import {createResidentGreetingRig} from "@/lib/cityResidentGreetingRig";
import {stepResidentGlance} from "@/lib/cityResidentGlance";
import {applyPortraitToPlayer} from "./cityPortraitAvatar";
import {makeAvatarJumpClip,makeAvatarHelmClip,makeAvatarSwimClip} from "./cityAvatarJump";
import {addCityWayfinding} from "./cityWayfinding";
import {addCityStationMarkers} from "./cityStationMarkers";
import {wayfindingCameraObstacles} from "@/lib/cityWayfinding";
import {addCityStreetFinish} from "./cityStreetFinish";
import {createCityCoastalBirds} from "./cityCoastalBirds";
import {createHarborBoat} from "./cityHarborBoats";
import {harborBoats} from "@/lib/cityHarborBoatsData";
import {harborMotionNear,harborPose,harborMotionPhase,HARBOR_MOTION_RANGE} from "@/lib/cityHarborMotion";
import {createHarborContact} from "./cityHarborContact";
import {createHarborMoorings} from "./cityHarborMoorings";
import {ARENA_BEST_KEY,LEGACY_ARENA_BEST_KEY,normalizeArenaBests,withArenaBest,overallArenaBest,arenaScore} from "@/lib/cityArenaBest";
import {addCityPocketPlanting} from "./cityPocketPlanting";
import {pocketPlantingCameraObstacles,pocketPlantingCameraTrees} from "@/lib/cityPocketPlantingData";
import {addCityRoofSolar} from "./cityRoofSolarVisual";
import {addCityFacadeLamps} from "./cityFacadeLampVisual";
import {addCityStreetLamps} from "./cityStreetLamps";
import {createStreetNearLightRig} from "./cityStreetNearLight";
import {addCityNeighbourhoodGround} from "./cityNeighbourhoodGround";
import {addCityOuterGround} from "./cityOuterGround";
import {addCityJunctionMarks} from "./cityRoadJunctions";
import {isOrdinaryJunction,skipsOldAvenueDash,avenueEdgeSpans} from "@/lib/cityRoadJunctions";
import {coastalBirdsVisible} from "@/lib/cityCoastalBirdsData";
import {addCityCanalCrossing,isCanalCrossing} from "./cityCanalCrossing";
import {addCityCoastalMarket} from "./cityCoastalMarket";
import {marketView,marketCameraObstacles} from "@/lib/cityCoastalMarketData";
import {addCityCoastalPlaza} from "./cityCoastalPlaza";
import {addCityCoastalOverlook} from "./cityCoastalOverlook";
import {coastalOverlookObstacles} from "@/lib/cityCoastalOverlookData";
import {entryCameraObstacles,garageEntryCameraObstacles,plazaEntryCameraObstacles} from "@/lib/cityEntryCameraData";
import {addCityHarborWalk} from "./cityHarborWalk";
import {batchCityVehicle} from "./cityVehicleBatch";
import {prepareRoadsterLampRig} from "./cityRoadsterLampRig";
import {idleRoadsterSignal,stepRoadsterSignal,takeRoadsterFrame,roadsterLampLevels} from "@/lib/cityRoadsterSignal";
import {roadsterDetail} from "@/lib/cityRoadsterDetail";
import {roadsterFrontBrakeNames,makeRoadsterSteeringRig,applySteering,steeringAngle,type SteeringPivot,type RoadsterSteeringRig} from "./cityVehicleSteering";
import {advanceSteering,straightSteering,wheelSpinDelta,type CitySteering} from "@/lib/citySteering";
import {createCityTraffic} from "./cityTraffic";
import {createLocalAvatar,createLocalResident} from "./cityLocalAvatar";
import {createCharacterSurface} from "./cityCharacterSurface";
import {relaxAvatarIdle} from "./cityAvatarIdleFit";
import {coastalFinishMeters} from "@/lib/cityCoastalFinish";
import {cityIdlePose} from "@/lib/cityIdlePose";
import {createLandmarkBuildings} from "./cityLandmarkBuildings";
import {addCityUrbanDetails} from "./cityUrbanDetails";
import {addGazaArchitecture} from "./cityGazaArchitecture";
import {addWallServiceDetails} from "./cityWallServiceScene";
import {addStreetTree,makeStreetTreeMaterials} from "./cityStreetTree";
import {describeStorefront} from "@/lib/cityStorefront";
import {createCityWater} from "./cityWater";
import {advanceWaterClock,initialWaterClock} from "@/lib/cityWaterClock";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
import {partitionStaticBatch,staticTriangleCount} from "./cityStaticBatchCells";
import {uniformStaticInstance} from "./cityStaticInstancing";
import {addCityFacadeContact} from "./cityFacadeContact";
import {places,spawn,collides as worldCollides,clamp,nearestPlace,bounds,crossStreets,secondaryBuildings,fragments,canals,bridges,nearWater,kioskPosition,kioskDepthScale,khotwaKioskParking,kioskParkingClear,crates,nearestCrate,heightAt as worldHeightAt,coastalAvenueX,coastalShoreX,crossRoadSpans,sceneryStops,type SceneryId,type CityId} from "@/lib/city";

export type CityQualityTier="lite"|"balanced"|"hd";
export type CityVehicleAction="entered"|"exited"|"called"|"blocked"|"unavailable";
type Keys={up:boolean;down:boolean;left:boolean;right:boolean;boost:boolean};
import {INTERIOR_ENTRY,interiorPoint,interiorCoords,interiorCollision,interiorNear,interiorCameraPoint,isLandmarkInterior,type InteriorId,type InteriorDescriptor,type OrdinaryRoomKind} from "@/lib/cityInterior";
import type {createInteriorScene} from "./cityInteriorScene";
import {shareRoomRenderLayer,markRoomRenderLayer,setCityRoomCameraLayer} from "@/lib/cityRoomRenderLayer";
import {buildingDoor,buildingDoors,nearestBuildingDoor,type BuildingRoomId} from "@/lib/cityBuildingDoors";
import {doorClearanceMap,doorFacadeOffset} from "@/lib/cityDoorClearance";
import {addBuildingEntranceMarkers} from "./cityBuildingEntranceScene";
import {boatPier,boatSpawn,boatCanBoard,boatCanDock,boatStep,boatBob,type BoatPose} from "@/lib/cityBoating";
import {addPlayerBoat} from "./cityPlayerBoat";
import {alignHelmOperator,createHelmGrip,createSkinnedHelmGrip,helmWheelStep} from "./cityBoatHelm";
import {addSwimWake} from "./citySwimWake";
import {swimVisual} from "@/lib/citySwimVisual";
import {waterCameraDistance,waterCameraResponse,waterFrameFits,waterFrameGuard,type WaterFrameBounds} from "@/lib/cityWaterCamera";
import {createPushBodies,pushAt,driftBodies,tickPracticeProps,physicsCubeStarts,physicsPracticeStarts,practiceResetClear,type PracticeProp} from "@/lib/cityPlayPhysics";
import {addPracticeProps} from "./cityPracticePropScene";
export type CitySnapshot={x:number;z:number;speed:number;blocked?:boolean;heading?:number;jumpHeight?:number;travelDistance?:number;travelEpoch?:number;traffic?:readonly {x:number;z:number;speed:number;visible:boolean}[];near:CityId|null;walking:boolean;nearCrate:string|null;canEnterCar:boolean;arena?:ArenaSnapshot;arenaRadar?:ArenaRadar|null;interior?:InteriorDescriptor;door?:{id:BuildingRoomId;kind:OrdinaryRoomKind;number:number};boating?:boolean;swimming?:boolean;boatBoard?:boolean;boatDock?:boolean;boatDockDistance?:number;physicsZone?:boolean;glitchActive?:boolean;residentNear?:string|null;renderScalePercent?:number;renderScaleTier?:CityQualityTier};
export type CityEngine={keys:Keys;startFirstFrame:()=>boolean;prepareInterior:()=>Promise<boolean>;enterInterior:(id:InteriorId)=>boolean;exitInterior:()=>boolean;interactInterior:()=>boolean;boardBoat:()=>boolean;boardSwim:()=>boolean;dockBoat:()=>boolean;returnBoat:()=>boolean;waypoint:(id:CityId)=>void;scenery:(id:SceneryId)=>void;reset:()=>void;restorePractice:()=>boolean;toggleWalk:()=>CityVehicleAction;setNight:(night:boolean)=>void;setLightMode:(mode:CityLightMode)=>void;setWeather:(mode:CityWeatherMode)=>void;toggleExhibit:(id:CityExhibitId)=>boolean;setTop:(top:boolean)=>void;setFollowPreset:(preset:FollowCameraPreset)=>void;setLookSensitivity:(value:LookSensitivity)=>void;resetFollowView:()=>void;setInspect:(inspect:boolean)=>void;setGaragePaint:(color:string)=>void;setPhotoOpen:(open:boolean)=>boolean;setPhotoPose:(pose:CityPhotoPose)=>void;capturePhoto:()=>Promise<Blob>;setPaused:(paused:boolean,publishState?:boolean)=>void;setCalmMotion:(value:boolean)=>void;setResidentConversation:(id:string|null)=>void;setActive:(active:boolean)=>void;setCollected:(ids:string[])=>void;setDestroyed:(ids:string[])=>void;breakCrate:(id?:string)=>boolean;orbit:(delta:number)=>void;jump:()=>void;moveStick:(x:number,y:number)=>void;startArena:(difficulty?:ArenaDifficulty)=>void;leaveArena:()=>void;pulse:()=>boolean;dodge:()=>boolean;setBoost:(enabled:boolean)=>void;setGuideRoute:(points:readonly {x:number;z:number}[])=>void;setSeaTourTarget:(target:{x:number;z:number;radius:number}|null)=>void;setQuality:(high:boolean)=>void;setQualityTier:(tier:CityQualityTier)=>void;dispose:()=>void};
type Callbacks={onState:(s:CitySnapshot)=>void;onError:()=>void;onPickup:(id:string)=>void;onBreak:(id:string)=>void;onVisit:(id:CityId)=>void;collected?:string[];destroyed?:string[];boost?:boolean;paintColor?:string;quality?:boolean;tier?:CityQualityTier;followPreset?:FollowCameraPreset;lookSensitivity?:LookSensitivity;calmMotion?:boolean;onArenaCue?:(kind:"burst"|"collect"|"stage"|"wrong")=>void;onPracticeCue?:(kind:"push"|"tip"|"glitch")=>void};

let nextTravelEpoch=0;
export function createCity(host:HTMLElement, callbacks:Callbacks):CityEngine{
 let relocating:"requested"|"submitted"|null=null;
 let pushBodies=createPushBodies(physicsCubeStarts),practiceProps:PracticeProp[]=physicsPracticeStarts.map(p=>({...p})),glitchUntil=0,pushCueUntil=0;
 let boatRide:{kind:"boat"|"swim";pose:BoatPose;restore:{x:number;z:number;yaw:number;walkAngle:number;carOrbit:number}}|null=null;
 let helmSteer=0,boatClock=initialWaterClock;
 let interiorFactory:typeof createInteriorScene|null=null,interiorLoad:Promise<boolean>|null=null;
 let inside:{id:InteriorId;kind?:OrdinaryRoomKind;light:boolean;visual:ReturnType<typeof createInteriorScene>;restore:{x:number;z:number;yaw:number;walkAngle:number;carOrbit:number}}|null=null;
 const collides=(x:number,z:number,r=1.05)=>inside&&interiorCoords(x,z)?interiorCollision(x,z,r):worldCollides(x,z,r);
 const heightAt=(x:number,z:number)=>interiorCoords(x,z)?0:worldHeightAt(x,z);
 const renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:"high-performance"});
 const gl=renderer.getContext(),debug=gl.getExtension("WEBGL_debug_renderer_info"),renderName=debug?String(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL)):"";const software=/swiftshader|llvmpipe|software|softpipe/i.test(renderName);const qualityPixelRatio=(high:boolean)=>Math.min(window.devicePixelRatio,software?.82:high?1.25:1);
 renderer.setPixelRatio(qualityPixelRatio(Boolean(callbacks.quality)));renderer.shadowMap.enabled=Boolean(callbacks.quality);renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.96;
 const fenceGl="fenceSync" in gl?gl as WebGL2RenderingContext:null;let renderFence:WebGLSync|null=null,skippedGpuFrames=0,fenceIssuedAt=0,gpuFenceTimeouts=0;
 const canvas=renderer.domElement;canvas.setAttribute("aria-label","AMK Creative City 3D");canvas.setAttribute("data-city-canvas","");canvas.dataset.renderProfile=software?"software-adaptive":"hardware";canvas.style.display="block";host.appendChild(canvas);
 const regularBuildings=secondaryBuildings.filter(p=>!p.showcase&&!isResidentialCorner(p));
 const urbanProtected=[spawn,...fragments,...crates,...places.map(p=>({x:p.bay[0],z:p.bay[1]})),...sceneryStops,{x:arenaSite.x,z:arenaSite.z,radius:arenaSite.radius+3}];
 const retailDescriptions=new Map(regularBuildings.map(p=>[p,describeStorefront(p,bridges,crossStreets,urbanProtected)]));
 const storefronts=new Map([...retailDescriptions].flatMap(([p,v])=>v.upgrade?[[p,{face:v.face,width:v.width}] as const]:[]));
 const entranceOpenings=doorClearanceMap(regularBuildings,buildingDoors),entranceOffsets=new Map<string,number>();
 for(const [index,p] of regularBuildings.entries()){const door=entranceOpenings.get(p),store=retailDescriptions.get(p);if(door&&store){const offset=doorFacadeOffset(door,store,index);if(offset>0)entranceOffsets.set(door.id,offset);}}
 const scene=new T.Scene();const practiceVisual=addPracticeProps(scene);const boatVisual=addPlayerBoat(scene);canvas.dataset.playerBoatTrimTriangles=String(boatVisual.trimTriangles);const swimWake=addSwimWake(scene);const entrances=addBuildingEntranceMarkers(scene,entranceOffsets);canvas.dataset.buildingDoors=String(entrances.count);canvas.dataset.buildingDoorDetail=entrances.detail;canvas.dataset.buildingDoorNumbers=String(entrances.numberCount);canvas.dataset.buildingDoorOffsetCount=String(entrances.offsetCount);scene.background=new T.Color("#bdd6e2");scene.fog=new T.Fog("#cbc9bd",200,780);
 const camera=new T.PerspectiveCamera(54,1,.1,1100);
 const firstRig=cityLightRig("morning","clear",callbacks.tier==="hd"||!callbacks.tier&&Boolean(callbacks.quality));
 const ambient=new T.HemisphereLight("#d7e5f4","#c3a580",firstRig.ambient);scene.add(ambient);
 const lightDirection=new T.Vector3(...cityLightProfiles.morning.direction).normalize();const sun=new T.DirectionalLight("#ffe0b4",firstRig.sun);sun.position.copy(lightDirection).multiplyScalar(70);sun.castShadow=true;
 sun.shadow.mapSize.set(software?512:2048,software?512:2048);sun.shadow.camera.left=-30;sun.shadow.camera.right=30;sun.shadow.camera.top=34;sun.shadow.camera.bottom=-34;sun.shadow.camera.far=130;sun.shadow.normalBias=.027;sun.shadow.bias=-.00008;scene.add(sun);scene.add(sun.target);
 const fill=new T.DirectionalLight("#b4d5e5",firstRig.fill);fill.position.set(42,22,-25);scene.add(fill);for(const light of [ambient,sun,fill])shareRoomRenderLayer(light);
 const envCanvas=document.createElement("canvas");envCanvas.width=384;envCanvas.height=192;const ec=envCanvas.getContext("2d")!;
 const gradient=ec.createLinearGradient(0,0,0,192);gradient.addColorStop(0,"#82abc6");gradient.addColorStop(.42,"#f5d6ae");gradient.addColorStop(.53,"#b9a48b");gradient.addColorStop(1,"#535f5d");ec.fillStyle=gradient;ec.fillRect(0,0,384,192);
 const glow=ec.createRadialGradient(89,83,1,89,83,55);glow.addColorStop(0,"#fff4d6");glow.addColorStop(1,"#f7d5a500");ec.fillStyle=glow;ec.fillRect(0,0,384,192);
 const skyCanvas=document.createElement("canvas");skyCanvas.width=512;skyCanvas.height=256;const sc=skyCanvas.getContext("2d")!;const sg=sc.createLinearGradient(0,0,0,256);sg.addColorStop(0,"#6395c1");sg.addColorStop(.40,"#abcfe0");sg.addColorStop(.53,"#e1ded1");sg.addColorStop(1,"#e8dcca");sc.fillStyle=sg;sc.fillRect(0,0,512,256);paintCoastalClouds(sc,512,256,"morning");const sky=new T.CanvasTexture(skyCanvas);sky.colorSpace=T.SRGBColorSpace;sky.mapping=T.EquirectangularReflectionMapping;scene.background=sky;canvas.dataset.skySource="local-clouds";
 const environment=new T.CanvasTexture(envCanvas);environment.colorSpace=T.SRGBColorSpace;environment.mapping=T.EquirectangularReflectionMapping;scene.environment=callbacks.quality?environment:null;scene.environmentIntensity=firstRig.environment;
 canvas.dataset.lightRig=JSON.stringify(firstRig);
 const cache=new Map<string,T.MeshStandardMaterial>();
 const mats=(color:string)=>{let m=cache.get(color);if(!m){m=new T.MeshStandardMaterial({color,roughness:.82});cache.set(color,m)}return m};
 const boxG=new T.BoxGeometry(1,1,1),cylG=new T.CylinderGeometry(1,1,1,12),sphereG=new T.SphereGeometry(1,12,8),coneG=new T.ConeGeometry(1,1,5);
 function mesh(g:T.BufferGeometry,color:string,x:number,y:number,z:number,sx:number,sy:number,sz:number,parent:T.Object3D=scene,cast=true){
  if((color==="#505553"||color==="#c8b99d"||color==="#a69b88")&&g===boxG){g=g.clone();const uv=g.attributes.uv,pos=g.attributes.position,norm=g.attributes.normal;
   const tile=color==="#c8b99d"?coastalFinishMeters.pavers:color==="#a69b88"?coastalFinishMeters.pier:5;
   for(let i=0;i<uv.count;i++){const wx=x+pos.getX(i)*sx,wy=y+pos.getY(i)*sy,wz=z+pos.getZ(i)*sz;
    if(color==="#505553"||Math.abs(norm.getY(i))>.5)uv.setXY(i,wx/tile,wz/tile);
    else if(Math.abs(norm.getX(i))>.5)uv.setXY(i,wz/tile,wy/tile);else uv.setXY(i,wx/tile,wy/tile);
   }
  }const o=new T.Mesh(g,mats(color));o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=cast;o.receiveShadow=true;parent.add(o);return o}
 function box(color:string,x:number,y:number,z:number,w:number,h:number,d:number,parent:T.Object3D=scene,cast=true){return mesh(boxG,color,x,y,z,w,h,d,parent,cast)}
 function cyl(color:string,x:number,y:number,z:number,r:number,h:number,parent:T.Object3D=scene){return mesh(cylG,color,x,y,z,r,h,r,parent)}
 const grass="#a4a57a",sand="#d5ba91",walk="#c5bca9",road="#505553";
 const waterSurfaces:ReturnType<typeof createCityWater>[]=[];let waterClock=initialWaterClock;
 const canalReflectors:{water:ReturnType<typeof createCityWater>;z:number;boxes:ReturnType<typeof canalReflectionBoxes>;key:string}[]=[];let reflectX=Infinity,reflectZ=Infinity,reflectOn=false;
 type PropKind="palm"|"olive"|"boat";
 const cameraTrees:CameraTree[]=[];const streetCameraTrunks=new Map<string,number>();const localFoliage:ReturnType<typeof addStreetTree>["foliage"][]=[];
 const detailedProps:{kind:PropKind;x:number;z:number;scale:number;rotation:number;fallback:T.Group;baseY?:number;model?:T.Group;foliage?:{node:T.Object3D;trunk:T.Object3D|undefined;bounds:FoliageBounds;hidden:boolean;restX:number;restZ:number}}[]=[];
 function captureProp(start:number,kind:PropKind,x:number,z:number,scale:number,rotation:number){const children=scene.children.slice(start),fallback=new T.Group();scene.add(fallback);for(const c of children)fallback.add(c);detailedProps.push({kind,x,z,scale,rotation,fallback})}

 const worldWidth=bounds.maxX-bounds.minX, worldLength=bounds.maxZ-bounds.minZ, centerX=(bounds.maxX+bounds.minX)/2, centerZ=(bounds.maxZ+bounds.minZ)/2;
 const surfaceTextures:T.Texture[]=[...practiceVisual.textures,...entrances.textures];
 function localSurface(kind:SurfaceKind){
  const tex=new T.DataTexture(makeSurfaceTile(kind),SURFACE_SIZE,SURFACE_SIZE,T.RGBAFormat);
  tex.colorSpace=kind==="asphalt"?T.SRGBColorSpace:T.NoColorSpace;
  tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;
  tex.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),4);tex.needsUpdate=true;surfaceTextures.push(tex);return tex;
 }
 const localRoad=localSurface("asphalt");const roadMat=mats(road);roadMat.color.set("#ffffff");roadMat.map=localRoad;
 const wetRoad=addCityWetRoad(scene);surfaceTextures.push(wetRoad.texture);canvas.dataset.wetRoadPatches="0";
 canvas.dataset.roadSurface="local-asphalt";
 function texturedPavers(color:string){
  const c=document.createElement("canvas");c.width=256;c.height=256;const ctx=c.getContext("2d")!;ctx.fillStyle=color;ctx.fillRect(0,0,256,256);let seed=41;
  for(let i=0;i<1800;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const x=(seed>>>16)%256;seed=(Math.imul(seed,1664525)+1013904223)>>>0;const y=(seed>>>16)%256;ctx.fillStyle=i%2?"#ffffff0b":"#1d282516";ctx.fillRect(x,y,1,1)}
  ctx.strokeStyle="#79684930";ctx.lineWidth=.6;for(let i=0;i<=256;i+=16){ctx.beginPath();ctx.moveTo(0,i);ctx.lineTo(256,i);ctx.stroke();for(let x=(i%32?0:10);x<=256;x+=20){ctx.beginPath();ctx.moveTo(x,i);ctx.lineTo(x,i+16);ctx.stroke()}}
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(72,100);tex.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),4);surfaceTextures.push(tex);const m=mats(color);m.color.set("#ffffff");m.map=tex;
 }
 texturedPavers(walk);
 // Two connected coastal districts, an inland boulevard, parks, pier and golden-hour waterfront.
 // Open coastal strip: land continues inland to the horizon, with a sandy shore running north–south.
 // No island perimeter; the playable area is bounded inside the wider landscape.
 box("#c3b59a",291,-.32,0,835,.42,1050,scene,false);
 const seaWater=createCityWater({quality:callbacks.quality,shoreX:-142});
 waterSurfaces.push(seaWater);
 const seaMesh=new T.Mesh(new T.PlaneGeometry(1050,1700),seaWater.material);seaMesh.rotation.x=-Math.PI/2;seaMesh.position.set(-661,-.115,0);scene.add(seaMesh);
 // Optional sea-learning route marker. It is an abstract UI ring, not
 // an obstacle or real navigation aid; existing water collision is unchanged.
 const seaTourMarker=new T.Mesh(new T.RingGeometry(.84,1,48).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:"#eac879",transparent:true,opacity:.82,depthWrite:false,side:T.DoubleSide}));
 seaTourMarker.name="Educational sea waypoint";seaTourMarker.visible=false;scene.add(seaTourMarker);
 let seaTourTarget:{x:number;z:number;radius:number}|null=null;
 function setSeaTourTarget(target:{x:number;z:number;radius:number}|null){
  seaTourTarget=target&&[target.x,target.z,target.radius].every(Number.isFinite)&&target.radius>=.5&&target.radius<=8?{...target}:null;
  if(seaTourTarget){seaTourMarker.position.set(seaTourTarget.x,-.092,seaTourTarget.z);seaTourMarker.scale.setScalar(seaTourTarget.radius);}
  requestRender();
 }

 const shoreline=coastalShoreX;
 const beachPositions:number[]=[],beachColors:number[]=[],beachIndices:number[]=[],beachUV:number[]=[];
 const dry=new T.Color("#d4b78b"),wet=new T.Color("#a8957c"),dune=new T.Color("#c8aa7a");
 const strips=14,beachSegments=160;
 for(let i=0;i<=beachSegments;i++){const z=-490+i*980/beachSegments,edge=shoreline(z);for(let j=0;j<=strips;j++){const t=j/strips,x=edge-2+(17.5+(-142-edge))*t;
   const y=-.22+.29*Math.min(1,t*2.6)+.12*Math.sin(t*Math.PI)*Math.sin(z*.035)**2;
   beachPositions.push(x,y,z);beachUV.push(x/4,z/4);const c=wet.clone().lerp(dry,Math.min(1,t*3)).lerp(dune,.2*Math.sin(z*.21+t*8)**2);beachColors.push(c.r,c.g,c.b);
   if(i<beachSegments&&j<strips){const a=i*(strips+1)+j,b=a+strips+1;beachIndices.push(a,b,a+1,a+1,b,b+1)}
 }}
 const beachGeo=new T.BufferGeometry();beachGeo.setAttribute("position",new T.Float32BufferAttribute(beachPositions,3));beachGeo.setAttribute("uv",new T.Float32BufferAttribute(beachUV,2));beachGeo.setAttribute("color",new T.Float32BufferAttribute(beachColors,3));beachGeo.setIndex(beachIndices);beachGeo.computeVertexNormals();const localSand=localSurface("sand");const beachMat=new T.MeshStandardMaterial({vertexColors:true,map:localSand,roughness:.97,side:T.DoubleSide});canvas.dataset.beachSurface="local-sand";const beach=new T.Mesh(beachGeo,beachMat);beach.receiveShadow=true;scene.add(beach);

 // Give the existing unmarked, flat pavement a world-scaled local surface.
 // The original volume, road heights, pathways and collisions are untouched.
 const baseWalk=box(walk,centerX,-.02,centerZ,worldWidth+.4,.12,worldLength+4,scene,false),baseWalkGeo=baseWalk.geometry.clone(),baseUV=baseWalkGeo.attributes.uv,basePos=baseWalkGeo.attributes.position,baseNorm=baseWalkGeo.attributes.normal;
 for(let i=0;i<baseUV.count;i++){const wx=centerX+basePos.getX(i)*(worldWidth+.4),wy=-.02+basePos.getY(i)*.12,wz=centerZ+basePos.getZ(i)*(worldLength+4);
  if(Math.abs(baseNorm.getY(i))>.5)baseUV.setXY(i,wx/3.8,wz/3.8);else if(Math.abs(baseNorm.getX(i))>.5)baseUV.setXY(i,wz/3.8,wy/3.8);else baseUV.setXY(i,wx/3.8,wy/3.8)}
 baseUV.needsUpdate=true;baseWalk.geometry=baseWalkGeo;
 const baseWalkMap=localSurface("pavement"),baseWalkNormal=new T.DataTexture(makePavementNormalTile(),SURFACE_SIZE,SURFACE_SIZE,T.RGBAFormat);
 baseWalkNormal.name="AMK original micro aggregate normal";baseWalkNormal.colorSpace=T.NoColorSpace;baseWalkNormal.wrapS=baseWalkNormal.wrapT=T.RepeatWrapping;baseWalkNormal.minFilter=T.LinearMipmapLinearFilter;baseWalkNormal.magFilter=T.LinearFilter;baseWalkNormal.generateMipmaps=true;baseWalkNormal.needsUpdate=true;surfaceTextures.push(baseWalkNormal);
 const baseWalkMat=new T.MeshStandardMaterial({color:walk,map:baseWalkMap,roughness:.96,normalScale:new T.Vector2(.42,.42)});baseWalk.material=baseWalkMat;
 function setBaseWalkDetail(hd:boolean){baseWalkMat.normalMap=hd?baseWalkNormal:null;baseWalkMat.needsUpdate=true;canvas.dataset.baseGroundSurface=baseWalkMat.map===baseWalkMap?"original-pavement":"flat";canvas.dataset.baseGroundNormal=baseWalkMat.normalMap===baseWalkNormal?"micro-aggregate":"off"}
 setBaseWalkDetail(Boolean(callbacks.quality));
 function setBaseWalkWet(raining:boolean){baseWalkMat.color.set(walk).multiplyScalar(raining?.84:1);baseWalkMat.roughness=raining?.72:.96;canvas.dataset.baseGroundWet=String(raining);canvas.dataset.baseGroundRoughness=baseWalkMat.roughness.toFixed(2)}setBaseWalkWet(false);
 for(const x of bridges.filter(x=>x!==-106))box(road,x,.065,centerZ,x===0?12:5.5,.12,worldLength,scene,false);
 function coastRibbon(color:string,offset:number,width:number,y:number){const v:number[]=[],uv:number[]=[],ids:number[]=[];const segments=160;for(let i=0;i<=segments;i++){const z=bounds.minZ+worldLength*i/segments,x=coastalAvenueX(z)+offset;v.push(x-width/2,y,z,x+width/2,y,z);uv.push((x-width/2)/5,z/5,(x+width/2)/5,z/5);if(i<segments){const j=i*2;ids.push(j,j+2,j+1,j+1,j+2,j+3)}}const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(v,3));geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));geo.setIndex(ids);geo.computeVertexNormals();const mesh=new T.Mesh(geo,mats(color));mesh.receiveShadow=true;scene.add(mesh)}
 coastRibbon(road,0,5.7,.132);coastRibbon("#c9bc9d",-2.63,.15,.159);coastRibbon("#c9bc9d",2.63,.15,.159);
 for(const r of crossRoadSpans)box(road,(r.start+r.end)/2,.074,r.z,r.end-r.start,.14,6.3,scene,false);
 for(let z=bounds.minZ;z<bounds.maxZ;z+=5.4){box("#dbc79d",0,.155,z,.13,.027,1.55,scene,false);for(const x of bridges.filter(n=>n!==0))if(!skipsOldAvenueDash(x,z))box("#d5c6a5",x===-106?coastalAvenueX(z):x,.155,z,.10,.023,1.2,scene,false)}
 for(const x of [-5.6,5.6])box("#cfc4aa",x,.15,centerZ,.11,.03,worldLength,scene,false);
 for(const bx of bridges.filter(n=>n!==0&&n!==-106))for(const x of [bx-2.55,bx+2.55])for(const [a,b] of avenueEdgeSpans(bx))box("#cfc4aa",x,.15,(a+b)/2,.11,.03,b-a,scene,false);
 for(const r of crossRoadSpans)for(const b of bridges)if(!isOrdinaryJunction(b,r.z))for(const x of [b-3.2,b-2.2,b+2.2,b+3.2].filter(x=>x>r.start&&x<r.end))box("#ece3cd",x,.16,r.z,1,.03,.14,scene,false);
 const neighbourhood=addCityNeighbourhoodGround(scene);surfaceTextures.push(...neighbourhood.textures);canvas.dataset.neighbourhoodGroundTriangles=String(neighbourhood.triangles);canvas.dataset.neighbourhoodSidewalks=String(neighbourhood.sidewalks);canvas.dataset.neighbourhoodCourts=String(neighbourhood.courts);
 const outerGround=addCityOuterGround(scene);surfaceTextures.push(...outerGround.textures);canvas.dataset.outerGroundTriangles=String(outerGround.triangles);canvas.dataset.outerGroundWalks=String(outerGround.walks);canvas.dataset.outerGroundCourts=String(outerGround.courts);canvas.dataset.outerGroundDry=String(outerGround.dry);canvas.dataset.outerGroundArea=String(outerGround.area);canvas.dataset.outerGroundBatches=String(outerGround.batches);
 const junctionMarks=addCityJunctionMarks(scene);canvas.dataset.junctionMarkTriangles=String(junctionMarks.triangles);canvas.dataset.ordinaryJunctions=String(junctionMarks.junctions);canvas.dataset.markedCrossings=String(junctionMarks.crossings);
 const grades=addCityHillRoads(scene,mats(road),mats("#d5c6a5"),mats("#cfc4aa"));canvas.dataset.gradedRoadTriangles=String(grades.triangles);canvas.dataset.gradedRoadPatches=String(grades.patches);
 for(const channel of canals){
  const water=createCityWater({quality:callbacks.quality,channel:{z:channel.z,width:channel.width},deepColor:"#28616f",shallowColor:"#78ada5"});
  waterSurfaces.push(water);canalReflectors.push({water,z:channel.z,boxes:canalReflectionBoxes([...regularBuildings,...places],channel),key:""});const plane=new T.Mesh(new T.PlaneGeometry(worldWidth,channel.width),water.material);plane.rotation.x=-Math.PI/2;plane.position.set(centerX,.159,channel.z);scene.add(plane);
  for(const bx of bridges){
   const w=bx===0?12:5.5,landmarkCrossing=isCanalCrossing(bx,channel.z);box(landmarkCrossing?road:"#657072",bx,.18,channel.z,w,.1,channel.width+1.35,scene,false);
   if(landmarkCrossing){for(const dz of [-1.65,1.65])box("#dbc79d",bx,.243,channel.z+dz,.13,.023,1.35,scene,false);for(const side of [-1,1])box("#cfc4aa",bx+side*5.45,.243,channel.z,.10,.023,channel.width+1.30,scene,false);}
   if(!isCanalCrossing(bx,channel.z))for(const side of [-1,1]){box("#b8a88c",bx+side*(w/2-.2),.48,channel.z,.18,.6,channel.width+1.3);for(let oz=-channel.width/2;oz<=channel.width/2;oz+=1.15)cyl("#5d6b64",bx+side*(w/2-.2),.68,channel.z+oz,.06,.8)}
  }
 }
 const canalCoping=addCityCanalCoping(scene,canals,bounds,bridges,coastalAvenueX);surfaceTextures.push(...canalCoping.textures);canvas.dataset.canalCopingSegments=String(canalCoping.segments);canvas.dataset.canalCopingTriangles=String(canalCoping.triangles);canvas.dataset.canalCopingBatches=String(canalCoping.batches);
 box("#c8b99d",-123,.12,centerZ,4.4,.2,worldLength,scene,false);
 const canalCrossing=addCityCanalCrossing(scene);surfaceTextures.push(...canalCrossing.textures);canvas.dataset.canalCrossingTriangles=String(canalCrossing.stats.triangles);
 let palmFrondTrees=0,palmFrondTriangles=0,palmBarkTriangles=0;
 const palmBarkMaterial=new T.MeshStandardMaterial({vertexColors:true,roughness:.99});
 const palmFrondMaterial=new T.MeshStandardMaterial({vertexColors:true,roughness:.92,side:T.DoubleSide});
 const palmWindTime={value:0},palmWindStrength={value:0};
 // Local procedural frond tips bend, while their attachment to the stem remains fixed.
 // A tiny displacement keeps the original collision and shadow proxy useful.
 palmFrondMaterial.onBeforeCompile=shader=>{
  shader.uniforms.amkPalmTime=palmWindTime;shader.uniforms.amkPalmStrength=palmWindStrength;
  shader.vertexShader=shader.vertexShader.replace("#include <common>","#include <common>\nattribute float amkWindWeight; uniform float amkPalmTime; uniform float amkPalmStrength;")
   .replace("#include <begin_vertex>","#include <begin_vertex>\nfloat amkPhase=amkPalmTime*1.35+position.z*.14+position.x*.09; transformed.x+=amkWindWeight*amkPalmStrength*sin(amkPhase); transformed.z+=amkWindWeight*amkPalmStrength*.42*sin(amkPhase*.83+1.2);");
 };
 palmFrondMaterial.customProgramCacheKey=()=>"amk-palm-wind-v148";

 function palm(x:number,z:number,s=1){const start=scene.children.length;
  const tree=createDatePalm(x,z,s,palmBarkMaterial,palmFrondMaterial);scene.add(tree.trunk,tree.leaf);
  palmFrondTrees++;palmFrondTriangles+=tree.frondTriangles;palmBarkTriangles+=tree.barkTriangles;
  if(z>4&&z<105)captureProp(start,"palm",x,z,s*.53,z*.058);
 }

 for(let z=bounds.minZ+8;z<bounds.maxZ-5;z+=10)if(!canals.some(c=>Math.abs(z-c.z)<5))palm(-120.4,z,.84+(Math.abs(Math.floor(z))%4)*.08);
 canvas.dataset.palmFrondTrees=String(palmFrondTrees);canvas.dataset.palmFrondTriangles=String(palmFrondTriangles);canvas.dataset.palmBarkTriangles=String(palmBarkTriangles);canvas.dataset.palmLocalMeshes=String(palmFrondTrees*2);
 for(let z=-196;z<200;z+=17){cameraTrees.push({x:-125,z,radius:.24,height:3.4,bottom:0});cyl("#9a8267",-125,1.6,z,.10,3.2);box("#4c514c",-125,3.2,z,.34,.12,.65)}
 // Fishing boats in the water and a stone harbour, inspired by the coastal city.
 box("#a69b88",-143,.15,34,34,.55,5.5,scene,false);box("#a69b88",-159,.1,52,4,.42,35,scene,false);
 const boatMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.86,side:T.DoubleSide});let harborBoatTriangles=0,harborBoatTrimTriangles=0;
 const anchoredBoats:{spec:typeof harborBoats[number];fallback:T.Group;slot?:typeof detailedProps[number]}[]=[];
 for(const spec of harborBoats){const boat=createHarborBoat(spec,boatMat);scene.add(boat.group);harborBoatTriangles+=boat.triangles;harborBoatTrimTriangles+=boat.detailTriangles;
  const item:typeof anchoredBoats[number]={spec,fallback:boat.group};if(spec.hd){item.slot={kind:"boat",x:spec.x,z:spec.z,scale:.47,rotation:spec.yaw,fallback:boat.group};detailedProps.push(item.slot)}anchoredBoats.push(item)}
 const harborContact=createHarborContact(scene,harborBoats);canvas.dataset.harborContactTriangles=String(harborContact.triangles);const moorings=createHarborMoorings(scene,harborBoats);
 let boatPhase=0,boatLast=0;
 function updateAnchoredBoats(now:number,x:number,z:number,reduce:boolean,frozen:boolean,topView:boolean){
  const near=harborMotionNear(harborBoats,x,z),elapsed=(now-(boatLast||now))/1000;boatLast=now;
  boatPhase=harborMotionPhase(boatPhase,elapsed,near&&!reduce&&!frozen&&!topView);
  const contact=harborContact.update(boatPhase,near&&!topView,lightMode==="night");canvas.dataset.harborContactVisible=String(contact.visible);canvas.dataset.harborContactCount=String(contact.count);canvas.dataset.harborContactPhase=contact.phase.toFixed(3);
  let rocking=0,nearest=Infinity,sample={id:-1,height:0,pitch:0,roll:0};
  for(const item of anchoredBoats){const {spec,fallback,slot}=item,d=Math.hypot(spec.x-x,spec.z-z),active=d<HARBOR_MOTION_RANGE&&!reduce&&!topView;
   const pose=active?harborPose(spec,boatPhase):{height:0,pitch:0,roll:0};
   fallback.position.y=-.07+pose.height;fallback.rotation.set(pose.pitch,spec.yaw,pose.roll,"YXZ");
   if(slot?.model){slot.model.position.y=-.115-1.3*slot.scale+pose.height;slot.model.rotation.set(pose.pitch,spec.yaw,pose.roll,"YXZ")}
   if(active)rocking++;if(d<nearest){nearest=d;sample={id:spec.id,...pose}}
  }
  const mooringState=JSON.stringify(moorings.update(boatPhase,near&&!topView,anchoredBoats));if(canvas.dataset.harborMoorings!==mooringState)canvas.dataset.harborMoorings=mooringState;
  {canvas.dataset.harborMotionCount=String(rocking);canvas.dataset.harborMotionPhase=boatPhase.toFixed(3);canvas.dataset.harborMotionId=String(sample.id);canvas.dataset.harborMotionY=sample.height.toFixed(3);canvas.dataset.harborMotionRoll=sample.roll.toFixed(3)}
 }
 canvas.dataset.harborBoatCount=String(harborBoats.length);canvas.dataset.harborBoatTriangles=String(harborBoatTriangles);canvas.dataset.harborBoatTrimTriangles=String(harborBoatTrimTriangles);canvas.dataset.harborBoatMeshes=String(harborBoats.length);
 const coastalBirds=createCityCoastalBirds(scene);canvas.dataset.coastalBirdTriangles=String(coastalBirds.triangles);
  const harbor=addCityHarborWalk(scene,{quality:callbacks.quality,coastX:coastalAvenueX});surfaceTextures.push(...harbor.textures);canvas.dataset.harborDetails=String(harbor.stats.faces);canvas.dataset.harborFinish="local-limestone-cedar";canvas.dataset.harborBenchSlats=String(harbor.stats.benchSlats);canvas.dataset.harborFinishBatches=String(harbor.stats.drawCalls);
 const overlook=addCityCoastalOverlook(scene);surfaceTextures.push(...overlook.textures);canvas.dataset.overlookTriangles=String(overlook.stats.triangles);
 const streetTreeMaterials=makeStreetTreeMaterials();if(streetTreeMaterials.texture)surfaceTextures.push(streetTreeMaterials.texture);
 const plaza=addCityCoastalPlaza(scene,streetTreeMaterials,Boolean(callbacks.quality));surfaceTextures.push(...plaza.textures);
 localFoliage.push(plaza.olive.foliage);
 const plazaOliveSlot:typeof detailedProps[number]={kind:"olive",x:plaza.olive.x,z:plaza.olive.z,scale:.39,rotation:.15,baseY:plaza.olive.baseY,fallback:plaza.olive.group};detailedProps.push(plazaOliveSlot);
 canvas.dataset.plazaOlive="local-organic";canvas.dataset.plazaOliveTriangles=String(plaza.olive.triangles);canvas.dataset.plazaOliveCards=String(plaza.olive.cards);
 const coastalFinishMaterials={pavers:[mats("#c8b99d"),plaza.surfaceMaterial],pier:[mats("#a69b88")]};const coastalFinishAll=[...coastalFinishMaterials.pavers,...coastalFinishMaterials.pier];const coastBaseColors=coastalFinishAll.map(m=>m.color.clone()),coastBaseRoughness=coastalFinishAll.map(m=>m.roughness);const coastalLoads=createCityPropLoadLifecycle<"pavers"|"pier">(["pavers","pier"]);canvas.dataset.coastalFinish="flat";canvas.dataset.plazaTriangles=String(plaza.stats.triangles);canvas.dataset.plazaShrubCards=String(plaza.stats.shrubCards);canvas.dataset.plazaSailTriangles=String(plaza.stats.sailTriangles);canvas.dataset.plazaSailBindingTriangles=String(plaza.stats.sailBindingTriangles);canvas.dataset.plazaBatches=String(plaza.stats.batches);canvas.dataset.plazaLinen=plaza.stats.linen?"local-weave":"flat";
 const market=addCityCoastalMarket(scene);surfaceTextures.push(...market.textures);canvas.dataset.marketTriangles=String(market.stats.triangles);canvas.dataset.marketStalls=String(market.stats.stalls);canvas.dataset.marketGoodsAtlas=String(market.stats.goodsAtlas);canvas.dataset.marketProduce=market.stats.produce;canvas.dataset.marketDrawBatches=String(market.stats.batches);
 let streetTreeCount=0,streetTreeTriangles=0,streetTreeCards=0,streetTreeOliveSlots=0;
 function tree(x:number,z:number){if(librarySightlineClear(x,z))return;const start=scene.children.length;
  const t=addStreetTree(scene,x,z,Boolean(callbacks.quality),streetTreeMaterials);
  localFoliage.push(t.foliage);streetCameraTrunks.set(x+","+z,.40*t.scale);cameraTrees.push({x,z,radius:1.15*t.scale,height:2.9*t.scale,bottom:0});
  streetTreeCount++;streetTreeTriangles+=t.triangles;streetTreeCards+=t.cards;
  if(t.licensedSlot){streetTreeOliveSlots++;captureProp(start,"olive",x,z,.74*t.scale,z*.13)}
 }
 for(let z=bounds.minZ+7;z<bounds.maxZ-7;z+=10.4){if(!canals.some(c=>Math.abs(c.z-z)<5)){tree(6.9,z);tree(-6.9,z+2);tree(31.6,z+2);tree(-32,z+1)}}
 // Decorative coastal park, boardwalk and lighthouse beyond playable sea edge.
 box("#7f9277",-14,.11,46.5,12,.12,5,scene,false);for(let x=-19;x<-8;x+=3.2)tree(x,47)
 canvas.dataset.streetTreeCount=String(streetTreeCount);canvas.dataset.streetTreeTriangles=String(streetTreeTriangles);canvas.dataset.streetTreeCards=String(streetTreeCards);canvas.dataset.streetTreeOliveSlots=String(streetTreeOliveSlots);canvas.dataset.streetTreeLeaves=streetTreeMaterials.texture?"original-alpha-sprays":"cluster-fallback";
 
 box("#c4ab7b",-141,.2,-75,9,.4,10);
 cyl("#d7d3c0",-141,4,-75,1.45,7.7);cyl("#b76d53",-141,3.4,-75,1.48,.65);cyl("#b76d53",-141,5.8,-75,1.48,.6);cyl("#ded4b9",-141,8.1,-75,1.75,.32);cyl("#daca8d",-141,8.7,-75,1.0,1.1);mesh(coneG,"#4e665c",-141,9.55,-75,1.55,1.0,1.55);
 const streetLamps=addCityStreetLamps(scene,bounds,{canals,heightAt});surfaceTextures.push(...streetLamps.textures);for(const {x,z} of streetLamps.positions)cameraTrees.push({x,z,radius:.32,height:3.4,bottom:0});canvas.dataset.streetLampCount=String(streetLamps.positions.length);canvas.dataset.streetLampBatches=String(streetLamps.batches);canvas.dataset.streetLampTriangles=String(streetLamps.triangles);canvas.dataset.streetLampEmissive="0.00";canvas.dataset.streetLampPoolCount=String(streetLamps.pools.length);canvas.dataset.streetLampPoolOpacity="0.00";const streetNearLight=createStreetNearLightRig(scene,streetLamps.positions);
 const wayfinding=addCityWayfinding(scene);surfaceTextures.push(...wayfinding.textures);canvas.dataset.wayfindingCount=String(wayfinding.count);canvas.dataset.wayfindingTriangles=String(wayfinding.triangles);canvas.dataset.wayfindingBatches=String(wayfinding.batches);
 const hillside=addCityHillLandscape(scene,streetTreeMaterials.texture);surfaceTextures.push(...hillside.textures);canvas.dataset.hillLandscapeTriangles=String(hillside.triangles);canvas.dataset.hillTrees=String(hillside.trees);canvas.dataset.hillLeafCards=String(hillside.detailCards);canvas.dataset.hillShrubs=String(hillside.shrubs);
 const garden=addCityOliveGarden(scene,{heightAt,quality:callbacks.quality});surfaceTextures.push(...garden.textures);canvas.dataset.gardenTriangles=String(garden.stats.triangles);canvas.dataset.gardenLeaves=String(garden.stats.leafCount);canvas.dataset.gardenTwigs=String(garden.stats.twigCount);canvas.dataset.gardenBatches=String(garden.stats.batches);
  // Each smaller block breaks up the silhouette and has collision defined in city.ts.
 const residences=addCityResidentialCorner(scene,{quality:callbacks.quality});surfaceTextures.push(...residences.textures);canvas.dataset.residentialTriangles=String(residences.stats.triangles);
 const architecture=addGazaArchitecture(scene,regularBuildings,{quality:callbacks.quality,storefronts,entranceOpenings});canvas.dataset.entryWindowClears=String(architecture.stats.entryWindowClears??0);canvas.dataset.entryLegacyClears=String(architecture.stats.entryLegacyClears??0);const wallServices=addWallServiceDetails(architecture.tiles,regularBuildings,bridges,crossStreets);surfaceTextures.push(...wallServices.textures);canvas.dataset.wallServiceCount=String(wallServices.count);canvas.dataset.wallServiceTriangles=String(wallServices.triangles);canvas.dataset.wallServiceBatches=String(wallServices.batches);const distant=addCityDistantLOD(scene,regularBuildings);surfaceTextures.push(...distant.textures);canvas.dataset.distantTriangles=String(distant.stats.triangles);
 // One low-cost merged background batch with a shared original façade atlas.
 const facadeContact=addCityFacadeContact(architecture.tiles,regularBuildings);canvas.dataset.facadeContactCount=String(facadeContact.count);canvas.dataset.facadeContactTriangles=String(facadeContact.triangles);canvas.dataset.facadeContactCells=String(facadeContact.cells);
 const skyline=addCityDistantLOD(scene,outerSkyline(),{horizon:true,sharedTexture:distant.texture});canvas.dataset.skylineBuildings=String(skyline.stats.buildings);canvas.dataset.skylineTriangles=String(skyline.stats.triangles);canvas.dataset.skylineBatches=String(skyline.stats.batches);
 const landmarks=createLandmarkBuildings(scene,secondaryBuildings,Boolean(callbacks.quality),()=>{if(!disposed){shadowDirty=true;requestRender()}});
 surfaceTextures.push(...architecture.textures);canvas.dataset.windowAtlasTiles=String(architecture.stats.windowStyleCounts.length);canvas.dataset.windowFrameCount=String(architecture.stats.frameCount);canvas.dataset.windowFrameBatches=String(architecture.stats.frameBatches);canvas.dataset.windowFrameTriangles=String(architecture.stats.frameTriangles);canvas.dataset.roofTankCount=String(architecture.stats.tankCount);canvas.dataset.roofTankDetailBatches=String(architecture.stats.tankDetailBatches);canvas.dataset.roofTankDetailTriangles=String(architecture.stats.tankDetailTriangles);canvas.dataset.windowStyledCount=String(architecture.stats.windowsCount-architecture.stats.windowStyleCounts[0]);canvas.dataset.windowPlainCount=String(architecture.stats.windowStyleCounts[0]);canvas.dataset.architectureFaces=String(architecture.stats.faces);canvas.dataset.balconyPlanters=String(architecture.stats.balconyPlanters);canvas.dataset.balconyFabric=String(architecture.stats.balconyFabric);canvas.dataset.architectureBatches=String(architecture.stats.batches);const solar=addCityRoofSolar(scene);surfaceTextures.push(...solar.textures);canvas.dataset.roofSolarArrays=String(solar.arrays);canvas.dataset.roofSolarPanels=String(solar.panels);canvas.dataset.roofSolarTriangles=String(solar.triangles);
 const urban=addCityUrbanDetails(scene,regularBuildings,{quality:callbacks.quality,bounds,bridges,crossStreets,canals,heightAt,protectedPoints:urbanProtected});surfaceTextures.push(...urban.textures);canvas.dataset.urbanStores=String(urban.stats.stores);canvas.dataset.urbanStorefronts=String(urban.stats.upgradedStores);canvas.dataset.urbanDisplayPanels=String(urban.stats.displayPanels);canvas.dataset.urbanShutterPanels=String(urban.stats.shutterPanels);canvas.dataset.urbanDisplayKinds=String(urban.stats.displayKinds);canvas.dataset.urbanTriangles=String(urban.stats.faces);canvas.dataset.urbanDrawCalls=String(urban.stats.drawCalls);canvas.dataset.urbanMaterialBatches=String(urban.stats.materialBatches);canvas.dataset.urbanCurbs=String(urban.stats.curbs);canvas.dataset.urbanOpeningCount=String(architecture.stats.retailOpenings);canvas.dataset.buildings=String(secondaryBuildings.length);canvas.dataset.damagedBuildings=String(architecture.stats.damagedCount);
 const pocketGardens=addCityPocketPlanting(scene);cameraTrees.push(...pocketPlantingCameraTrees);canvas.dataset.pocketPlantings=String(pocketGardens.count);canvas.dataset.pocketPlantingTriangles=String(pocketGardens.triangles);
 const facadeLights=addCityFacadeLamps(scene);surfaceTextures.push(...facadeLights.textures);canvas.dataset.facadeLampCount=String(facadeLights.count);canvas.dataset.facadeLampFixtureTriangles=String(facadeLights.fixtureTriangles);canvas.dataset.facadeLampGlowTriangles=String(facadeLights.glowTriangles);canvas.dataset.facadeLampGlow="off";
 const streetFinish=addCityStreetFinish(scene);surfaceTextures.push(...streetFinish.textures);canvas.dataset.streetFinishTriangles=String(streetFinish.stats.triangles);
 // An abstract debugging arena: separate from the real-world-inspired memorial scenery.
 let arenaBests=normalizeArenaBests(null),arenaLegacyBest=0;try{arenaLegacyBest=arenaScore(Number(localStorage.getItem(LEGACY_ARENA_BEST_KEY)||0));arenaBests=normalizeArenaBests(JSON.parse(localStorage.getItem(ARENA_BEST_KEY)||"null"))}catch{}let arena=createArena({bestScore:arenaBests.standard});let savedArenaResult=false;const debugArt=createCityArenaScenery(scene);surfaceTextures.push(...debugArt.textures);canvas.dataset.arenaSceneryTriangles=String(debugArt.triangles);canvas.dataset.arenaFloor="original-local";
 canvas.dataset.hostCount=String(hosts.length);
 const routeDotGeometry=new T.CircleGeometry(.27,8);routeDotGeometry.rotateX(-Math.PI/2);
 const routeDotMaterial=new T.MeshBasicMaterial({color:"#f7c973",side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
 const routeDots=new T.InstancedMesh(routeDotGeometry,routeDotMaterial,128);routeDots.count=0;routeDots.visible=false;routeDots.frustumCulled=false;routeDots.renderOrder=2;scene.add(routeDots);
 const routeEnd=new T.Mesh(new T.RingGeometry(.67,.92,24),new T.MeshBasicMaterial({color:"#ffe0a1",side:T.DoubleSide,transparent:true,opacity:.92,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
 routeEnd.rotation.x=-Math.PI/2;routeEnd.visible=false;routeEnd.renderOrder=2;scene.add(routeEnd);
 const routeMatrix=new T.Matrix4();
 function clearGuide(){routeDots.count=0;routeDots.visible=false;routeEnd.visible=false;canvas.dataset.guideMarkers="0"}
 function setGuideRoute(points:readonly {x:number;z:number}[]){
  clearGuide();if(disposed||!points.length){if(!disposed)requestRender();return}
  const length=points.reduce((sum,p,i)=>i?sum+Math.hypot(p.x-points[i-1].x,p.z-points[i-1].z):sum,0);
  const spacing=Math.max(2.1,length/125);let next=spacing,already=0,n=0;
  for(let i=1;i<points.length&&n<128;i++){
   const a=points[i-1],b=points[i],len=Math.hypot(b.x-a.x,b.z-a.z);if(len<.001)continue;
   while(next<=already+len&&n<128){const f=(next-already)/len,px=T.MathUtils.lerp(a.x,b.x,f),pz=T.MathUtils.lerp(a.z,b.z,f);routeMatrix.makeTranslation(px,heightAt(px,pz)+.16,pz);routeDots.setMatrixAt(n++,routeMatrix);next+=spacing}
   already+=len;
  }
  const end=points[points.length-1];routeEnd.position.set(end.x,heightAt(end.x,end.z)+.17,end.z);routeEnd.visible=true;
  routeDots.count=n;routeDots.visible=n>0;routeDots.instanceMatrix.needsUpdate=true;canvas.dataset.guideMarkers=String(n);requestRender();
 }
 const arenaRing=new T.Mesh(new T.RingGeometry(.985,1,64),new T.MeshBasicMaterial({color:"#66dcae",side:T.DoubleSide,transparent:true,opacity:.78}));arenaRing.rotation.x=-Math.PI/2;arenaRing.position.set(arenaSite.x,.20,arenaSite.z);arenaRing.scale.setScalar(arenaSite.radius);scene.add(arenaRing);
 const glitchedBots=debugArt.glitches;
 const arenaWarnings:T.Line[]=[];for(let i=0;i<9;i++){const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute([0,0,0,0,0,0],3));const line=new T.Line(geo,new T.LineBasicMaterial({color:"#ffb76d",transparent:true,opacity:.72}));line.frustumCulled=false;line.visible=false;scene.add(line);arenaWarnings.push(line)}
 const arenaPickups:T.Group[]=[];for(let i=0;i<3;i++){const g=new T.Group();const core=new T.Mesh(new T.OctahedronGeometry(.34),new T.MeshStandardMaterial({color:"#77d9bd",emissive:"#3aa585",emissiveIntensity:.44,roughness:.36}));core.position.y=.65;g.add(core);const ring=new T.Mesh(new T.TorusGeometry(.62,.045,6,20),new T.MeshBasicMaterial({color:"#9bedd4"}));ring.rotation.x=Math.PI/2;ring.position.y=.16;g.add(ring);g.userData.core=core;g.userData.halo=ring;g.visible=false;scene.add(g);arenaPickups.push(g)}
 function texture(text:string,sub:string,color:string){const c=document.createElement("canvas");c.width=768;c.height=240;const ctx=c.getContext("2d")!;ctx.fillStyle="#253832";ctx.fillRect(0,0,768,240);ctx.fillStyle=color;ctx.fillRect(0,0,18,240);ctx.textAlign="center";ctx.fillStyle="#f9eedb";ctx.font="bold 56px sans-serif";ctx.fillText(text,384,102,714);ctx.fillStyle="#c7d0bf";ctx.font="32px sans-serif";ctx.fillText(sub,384,173,690);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}
 const textures:T.Texture[]=[];
 function sign(name:string,sub:string,color:string,x:number,y:number,z:number,side:number,scale=1){const tex=texture(name,sub,color);textures.push(tex);const g=new T.PlaneGeometry(3.7*scale,1.15*scale);const m=new T.MeshBasicMaterial({map:tex,side:T.DoubleSide});const o=new T.Mesh(g,m);o.position.set(x,y,z);o.rotation.y=side*Math.PI/2;scene.add(o);return o}
 function benches(x:number,z:number){box("#916d49",x,.48,z,1.5,.13,.46);box("#916d49",x,.72,z+.22,1.5,.4,.09);for(const dx of [-.55,.55])box("#414e49",x+dx,.25,z,.12,.5,.35)}
 const nightWindows:T.Mesh[]=[];
 for(const p of places){
  const side=p.x<0?1:-1,front=p.x+side*(p.w/2+.015);
  if(p.id!=="experience"&&p.id!=="process"&&p.id!=="rukza"&&p.id!=="skills"&&p.id!=="archive"&&p.id!=="services"&&p.id!=="contact"){
  box(grass,p.x,.11,p.z,p.w+2.2,.14,p.d+2.2,scene,false);
  box("#a18e75",p.x,.32,p.z,p.w+.35,.43,p.d+.35);
  box(p.color,p.x,p.h/2+.36,p.z,p.w,p.h,p.d);
  box("#f2e0c2",p.x,p.h+.46,p.z,p.w+.28,.22,p.d+.28);
  box(p.color,p.x,p.h+.77,p.z,p.w-.32,.47,p.d-.32);
  for(const dz of [-p.d/2+.25,p.d/2-.25])box("#e8d7b8",p.x,p.h+1.03,p.z+dz,p.w-.25,.13,.22);
  for(const dx of [-p.w/2+.18,p.w/2-.18])box("#e8d7b8",p.x+dx,p.h+1.03,p.z,.22,.13,p.d-.25);
  for(let floor=0;floor<Math.floor(p.h/2.1);floor++){
   const y=1.75+floor*2.0;
   for(let dz=-Math.floor(p.d/2)+1;dz<p.d/2;dz+=2){
    if(floor===0&&Math.abs(dz)<1.2)continue;
    box("#f0e1c4",front,y,p.z+dz,.08,1.3,1.35);
    const win=box("#52736d",front+side*.065,y,p.z+dz,.085,1.04,1.09);nightWindows.push(win);
    box("#b7b8a2",front+side*.125,y,p.z+dz,.025,1.03,.035);
   }
  }
  for(let dx=-p.w/2+1.2;dx<p.w/2;dx+=2.0){box("#e9d9be",p.x+dx,p.h*.56,p.z+p.d/2+.045,1.0,1.45,.1);nightWindows.push(box("#547c7c",p.x+dx,p.h*.56,p.z+p.d/2+.12,.78,1.22,.08))}
  box("#eee3cc",front+side*.05,1.19,p.z,.16,2.18,1.65);
  box("#293c39",front+side*.15,1.19,p.z,.12,1.95,1.35);
  box("#e1d8c2",front+side*.72,.26,p.z,1.45,.21,3.2);
  if(p.id!=="menupilot"&&p.id!=="khotwa")sign(p.en.toUpperCase(),p.ar,p.color,front+side*.21,Math.min(p.h-.38,3.75),p.z,side,1.12);
  // front awnings, balcony strips, roof details vary by project
  if(p.id==="khotwa"){box("#e9d4ad",p.x,p.h+.93,p.z,3,.2,2.3);for(let i=-1;i<=1;i++)box(["#cf8c55","#e3c872","#648c7e"][i+1],p.x+i*.72,p.h+1.35,p.z,.5,.7,1.45);}

  }
  const bay=p.bay;box("#c9a763",bay[0],.175,bay[1],1.7,.04,1.7,scene,false);
  if(p.id!=="experience"&&p.id!=="process"&&p.id!=="rukza"&&p.id!=="skills"&&p.id!=="archive"&&p.id!=="services")benches(p.x+side*1.5,p.z+p.d/2+1.1);
 }
 const stationMarkerVisual=addCityStationMarkers(scene);surfaceTextures.push(...stationMarkerVisual.textures);
 canvas.dataset.stationMarkers=JSON.stringify({count:stationMarkerVisual.count,faces:stationMarkerVisual.faces,triangles:stationMarkerVisual.triangles,batches:stationMarkerVisual.batches});
 const garage=addCityGarageForecourt(scene);surfaceTextures.push(...garage.textures);canvas.dataset.garageTriangles=String(garage.stats.triangles);
 const commons=addCityCommons(scene,Boolean(callbacks.quality),streetTreeMaterials.leaves);surfaceTextures.push(...commons.textures);waterSurfaces.push(commons.water);canvas.dataset.commonsTriangles=String(commons.stats.triangles);canvas.dataset.commonsLeafCards=String(commons.setPlantDetail(Boolean(callbacks.quality)));canvas.dataset.commonsSubdividedTriangles=String(commons.setStoneDetail(Boolean(callbacks.quality)));canvas.dataset.commonsVisible="yes";
 const workshop=addCityServicesWorkshop(scene);surfaceTextures.push(...workshop.textures);canvas.dataset.workshopTriangles=String(workshop.stats.triangles);canvas.dataset.workshopVisible="yes";
 const contactTower=addCityContactTower(scene);surfaceTextures.push(...contactTower.textures);canvas.dataset.contactTowerTriangles=String(contactTower.stats.triangles);canvas.dataset.contactTowerVisible="yes";
 const projectArchive=addCityProjectArchive(scene);surfaceTextures.push(...projectArchive.textures);canvas.dataset.archiveTriangles=String(projectArchive.stats.triangles);canvas.dataset.archiveVisible="yes";
 const academy=addCitySkillsAcademy(scene);surfaceTextures.push(...academy.textures);canvas.dataset.academyTriangles=String(academy.stats.triangles);canvas.dataset.academyVisible="yes";
 const library=addCityRukzaLibrary(scene);surfaceTextures.push(...library.textures);canvas.dataset.libraryTriangles=String(library.stats.triangles);canvas.dataset.libraryVisible="yes";
 const studio=addCityAMKStudio(scene);surfaceTextures.push(...studio.textures);canvas.dataset.studioTriangles=String(studio.stats.triangles);canvas.dataset.studioVisible="yes";
 const welcome=addCityWelcomePavilion(scene);surfaceTextures.push(...welcome.textures);canvas.dataset.welcomeTriangles=String(welcome.stats.triangles);
 const school=addCitySchoolCourtyard(scene);surfaceTextures.push(...school.textures);canvas.dataset.schoolTriangles=String(school.stats.triangles);
 const cafeTerrace=addCityCafeTerrace(scene);surfaceTextures.push(...cafeTerrace.textures);canvas.dataset.cafeTerraceTriangles=String(cafeTerrace.stats.triangles);canvas.dataset.cafeFacade=cafeTerrace.stats.facade;canvas.dataset.cafeFacadeTriangles=String(cafeTerrace.stats.facadeTriangles);canvas.dataset.cafeFacadeBatches=String(cafeTerrace.stats.facadeBatches);
 const windowsMat=new T.MeshStandardMaterial({color:"#567c77",roughness:.8,emissive:"#ffc267",emissiveIntensity:0});
 nightWindows.forEach(x=>x.material=windowsMat);
 // Original bilingual AMK gateway retains the existing traversal envelope.
 const entryArch=addCityEntryArch(scene);surfaceTextures.push(...entryArch.textures);canvas.dataset.entryArchTriangles=String(entryArch.stats.triangles);canvas.dataset.entryArchStyle="limestone-bilingual";
 // Original moving docents: two bounded local material batches per visible character.
 const docents=addCityHostRobots(scene);canvas.dataset.hostTriangles=String(docents.triangles);
 // Bake immobile architecture into material batches: avoid hundreds of draw calls per frame.
 scene.updateMatrixWorld(true);
 const groups=new Map<string,{items:T.Mesh[];mat:T.Material;cast:boolean;receive:boolean}>();
 for(const child of [...scene.children])if(child instanceof T.Mesh&&!(child instanceof T.InstancedMesh)&&!(child instanceof T.BatchedMesh)&&!(child instanceof T.SkinnedMesh)&&child.material instanceof T.MeshStandardMaterial){
   const key=child.material.uuid+":"+child.castShadow+":"+child.receiveShadow;
   const g=groups.get(key)||{items:[],mat:child.material,cast:child.castShadow,receive:child.receiveShadow};g.items.push(child);groups.set(key,g);
 }
 let tiledStaticGroups=0,tiledStaticBatches=0,tiledStaticTriangles=0,staticInstancedBatches=0,staticInstancedObjects=0,staticInstancedBytesSaved=0,staticInstancedTriangles=0;
 const staticInstancedMeshes:T.InstancedMesh[]=[];
 for(const group of groups.values()){
  if(group.items.length<2)continue;
  const parts=partitionStaticBatch(group.items),built:T.Mesh[]=[],instanced:NonNullable<ReturnType<typeof uniformStaticInstance>>[]=[];
  // Build every cell before removing any source mesh. A failed merge
  // leaves the original geometry intact; no missing partial batches.
  for(const part of parts){
   const shared=uniformStaticInstance(part.items);
   if(shared){shared.mesh.name="Instanced static city geometry / "+part.id;built.push(shared.mesh);instanced.push(shared);continue}
   const clones=part.items.map(i=>i.geometry.clone().applyMatrix4(i.matrixWorld));const geometry=mergeGeometries(clones,false);clones.forEach(g=>g.dispose());
   if(!geometry){built.forEach(m=>{if(m instanceof T.InstancedMesh)m.dispose();m.geometry.dispose()});built.length=0;break}
   geometry.computeBoundingSphere();const batched=new T.Mesh(geometry,group.mat);batched.castShadow=group.cast;batched.receiveShadow=group.receive;
   if(parts.length>1)batched.name="Static foliage and city detail / cell "+part.id;
   built.push(batched);
  }
  if(!built.length)continue;
  for(const result of instanced){staticInstancedMeshes.push(result.mesh);staticInstancedBatches++;staticInstancedObjects+=result.objects;staticInstancedBytesSaved+=result.savedBytes;staticInstancedTriangles+=result.triangles}
  if(parts.length>1){tiledStaticGroups++;tiledStaticBatches+=built.length;tiledStaticTriangles+=group.items.reduce((n,m)=>n+staticTriangleCount(m),0)}
  group.items.forEach(i=>{scene.remove(i);if(i.userData.ownedStreetTreeGeometry)i.geometry.dispose()});built.forEach(m=>scene.add(m));
 }
 canvas.dataset.staticTiledGroups=String(tiledStaticGroups);canvas.dataset.staticTiledBatches=String(tiledStaticBatches);canvas.dataset.staticTiledTriangles=String(tiledStaticTriangles);canvas.dataset.staticInstancedBatches=String(staticInstancedBatches);canvas.dataset.staticInstancedObjects=String(staticInstancedObjects);canvas.dataset.staticInstancedBytesSaved=String(staticInstancedBytesSaved);canvas.dataset.staticInstancedTriangles=String(staticInstancedTriangles);
 // Clickable desks and exhibits with project-specific objects. Screens first show a local caption;
 // actual interface images are loaded only when a visitor gets near the desk.
 let openExhibit:CityExhibitId|null=null;const exhibits=new Map<CityExhibitId,ReturnType<typeof addCityExhibit>>();
 const kioskHits:T.Object3D[]=[];const kioskGroups:T.Group[]=[];const floatingLabels:{id:string;group:T.Group;sprite:T.Sprite}[]=[];const kioskScreens=new Map<CityId,{mesh:T.Mesh;material:T.MeshBasicMaterial;attemptEpoch:number;loading:boolean;shot:HTMLImageElement|null;brand:HTMLImageElement|null;generated?:T.CanvasTexture}>();let kioskNetworkEpoch=0;
 const screenImages:Partial<Record<CityId,string>>={khotwa:"khotwa-home.webp",menupilot:"menupilot-menu.webp",rukza:"rukza-study.webp"};
 const logoImages:Partial<Record<CityId,string>>={khotwa:"/media/project-logos/khotwa.png",menupilot:"/media/project-logos/menupilot.svg",process:"/icon.svg",archive:"/icon.svg"};
 // One locally authored furniture batch per desk, sharing a single
 // vertex-color finish. Screen, hit mesh and interactive props stay separate.
 const kioskFurnitureMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.80,metalness:.045});
 let kioskFurnitureTriangles=0,kioskFurnitureBatches=0;
 for(const p of places){
  const [kx,kz]=kioskPosition(p),side=p.x<0?1:-1;
  const desk=new T.Group();desk.position.set(kx,0,kz);desk.scale.z=kioskDepthScale(p);scene.add(desk);kioskGroups.push(desk);if(p.id==="khotwa")canvas.dataset.khotwaKiosk=JSON.stringify({x:kx,z:kz,depth:desk.scale.z});
  const furnitureGeometry=kioskFurnitureGeometry(p.color,side),furniture=new T.Mesh(furnitureGeometry,kioskFurnitureMat);furniture.name="Original project kiosk furniture / "+p.id;furniture.castShadow=true;furniture.receiveShadow=true;desk.add(furniture);kioskFurnitureTriangles+=furnitureGeometry.attributes.position.count/3;kioskFurnitureBatches++;
  const defaultTex=texture(p.en.toUpperCase(),p.id==="skills"?"REST AUTH LAB · E":p.id==="archive"?"CASE STUDY GALLERY · E":p.id==="services"?"CLIENT BRIEF STUDIO · E":p.ar,p.color);textures.push(defaultTex);
  const mat=new T.MeshBasicMaterial({map:defaultTex,side:T.DoubleSide});const monitor=new T.Mesh(new T.PlaneGeometry(2.36,1.16),mat);
  monitor.rotation.y=side*Math.PI/2;monitor.position.set(-side*.29,1.66,0);monitor.userData.place=p.id;desk.add(monitor);kioskHits.push(monitor);kioskScreens.set(p.id,{mesh:monitor,material:mat,attemptEpoch:-1,loading:false,shot:null,brand:null});
  const badgeTex=texture(p.en.toUpperCase(),p.id==="menupilot"?"ORDER LAB  /  E":p.id==="khotwa"?"EVIDENCE LAB  /  E":p.id==="rukza"?"FOCUS LAB  /  E":p.id==="process"?"INTERFACE LAB  /  E":p.id==="skills"?"AUTH LAB  /  E":p.id==="archive"?"EVIDENCE  /  E":p.id==="services"?"SCOPE LAB  /  E":"PROJECT  /  E",p.color);textures.push(badgeTex);const badge=new T.Sprite(new T.SpriteMaterial({map:badgeTex,depthTest:true}));badge.position.set(0,2.8,0);badge.scale.set(3.65,1.15,1);badge.userData.place=p.id;desk.add(badge);kioskHits.push(badge);floatingLabels.push({id:"project-"+p.id,group:desk,sprite:badge});
  const hit=new T.Mesh(new T.BoxGeometry(2.0,2.15,3.1),new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}));hit.position.set(0,1.08,0);hit.userData.place=p.id;desk.add(hit);kioskHits.push(hit);
  // tactile, themed objects on each desk
  if(p.id==="khotwa"||p.id==="rukza"||p.id==="experience"){for(let i=0;i<3;i++)box(["#ca8463","#e5c477","#688c83"][i],side*.36,1.06+i*.085,1.0,.74,.08,1.06,desk)}
  if(p.id==="menupilot"){cyl("#f3e3c0",side*.24,1.03,1.13,.37,.07,desk);cyl("#9f5e41",side*.24,1.12,1.13,.17,.11,desk);cyl("#e7d7be",side*.5,1.14,-1.04,.17,.3,desk)}
  if(p.id==="rukza"){cyl("#556f67",side*.42,1.22,-1.04,.21,.40,desk);box("#e9e4cd",side*.42,1.23,-1.04,.1,.21,.2,desk)}
  if(p.id==="process"||p.id==="skills"){for(let i=0;i<5;i++)box(i%2?"#d0af6a":"#465e56",side*.38,1.04,-.94+i*.145,.65,.045,.09,desk)}
  if(p.id==="contact"||p.id==="services"||p.id==="archive"){box("#f7e5bf",side*.33,1.06,1.02,.68,.035,.9,desk);box("#eac779",side*.32,1.07,-1.02,.8,.05,.55,desk)}
  if(isCityExhibit(p.id)){const exhibit=addCityExhibit(desk,p.id,side);exhibits.set(p.id,exhibit);textures.push(exhibit.texture)}
  const signPost=cyl("#596b5e",side*.84,1.2,-1.24,.05,.4,desk);
  const marker=mesh(sphereG,p.color,side*.84,1.45,-1.24,.16,.16,.16,desk);marker.userData.place=p.id;kioskHits.push(marker);
 }
 canvas.dataset.kioskFurnitureCount=String(kioskFurnitureBatches);canvas.dataset.kioskFurnitureTriangles=String(kioskFurnitureTriangles);canvas.dataset.kioskFurnitureMaterials="1";
 function toggleExhibit(id:CityExhibitId){if(disposed||paused||photoPose||!walking||arena.state.status!=="idle"||nearestPlace(x,z,CITY_EXHIBIT_RANGE)?.id!==id||!exhibits.has(id))return false;openExhibit=openExhibit===id?null:id;requestRender();return openExhibit===id}
 // Missing optional media does not turn a locally drawn screen into a
 // permanently failed one. At most one attempt per station/online epoch;
 // never begin a request while visibly disconnected, and keep good assets.
 function loadKiosk(id:CityId){
  const slot=kioskScreens.get(id),p=places.find(x=>x.id===id),file=screenImages[id],logo=logoImages[id];
  if(disposed||!navigator.onLine||!slot||!p||slot.loading||slot.attemptEpoch===kioskNetworkEpoch||(!file&&!logo)||((!file||slot.shot)&&(!logo||slot.brand)))return;
  slot.attemptEpoch=kioskNetworkEpoch;slot.loading=true;
  const getImage=(src:string)=>new Promise<HTMLImageElement|null>(resolve=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>resolve(null);im.src=src});
  void Promise.all([file&&!slot.shot?getImage("/media/"+file):Promise.resolve(null),logo&&!slot.brand?getImage(logo):Promise.resolve(null)]).then(([newShot,newBrand])=>{
   slot.loading=false;if(disposed)return;
   if(!newShot&&!newBrand)return;
   slot.shot=slot.shot??newShot;slot.brand=slot.brand??newBrand;
   const shot=slot.shot,brand=slot.brand;
   const c=document.createElement("canvas");c.width=768;c.height=384;const g=c.getContext("2d")!;g.fillStyle="#223b33";g.fillRect(0,0,768,384);g.fillStyle=p.color;g.fillRect(0,0,14,384);
   if(brand){const r=Math.min(130/brand.width,130/brand.height);g.drawImage(brand,38,28,brand.width*r,brand.height*r)}
   g.fillStyle="#fff1d0";g.font="bold 32px sans-serif";g.fillText(p.en,37,190,270);g.font="22px sans-serif";g.fillText(p.ar,37,228,270);
   if(shot){const r=Math.min(425/shot.width,330/shot.height);g.drawImage(shot,325+(425-shot.width*r)/2,27+(330-shot.height*r)/2,shot.width*r,shot.height*r)}else if(id==="archive"){g.fillStyle="#2e5146";g.fillRect(340,46,384,280);g.fillStyle="#eac87c";g.font="bold 54px sans-serif";g.textAlign="center";g.fillText("3",532,122);g.font="bold 28px sans-serif";g.fillText("CASE STUDIES",532,170);g.fillStyle="#e8e4cd";g.font="bold 42px sans-serif";g.fillText("6",532,236);g.font="28px sans-serif";g.fillText("EVIDENCE IMAGES",532,278);}
   const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
   if(slot.generated){const previous=textures.indexOf(slot.generated);if(previous>=0)textures.splice(previous,1);slot.generated.dispose()}
   slot.generated=tex;textures.push(tex);slot.material.map=tex;slot.material.needsUpdate=true;
   if(id==="khotwa"&&brand&&inside?.id==="khotwa"&&inside.visual.setProjectBrand(brand))publish();
   canvas.dataset.lastDeskAsset=id;canvas.dataset.deskMediaLoaded=JSON.stringify([...kioskScreens].filter(([,v])=>v.shot||v.brand).map(([key,v])=>({id:key,shot:Boolean(v.shot),logo:Boolean(v.brand)})));requestRender();
  });
 }
 function kioskReconnected(){kioskNetworkEpoch++;if(!disposed&&inside?.id==="khotwa")loadKiosk("khotwa");else if(!disposed&&!inside&&!boatRide){const near=nearestPlace(x,z);if(near)loadKiosk(near.id)}
  if(!disposed&&navigator.onLine!==false){
   if(qualityTier!=="lite"){mainLoads.allowRecovery(true);recordMainLoads();void loadRealHuman();if(highQuality||!walking||inspect||photoPose?.subject==="car")void loadRealRoadster()}
   if(highQuality){environmentLoads.allowRecovery(true);loadHDMaterials();propLoads.allowRecovery(true);traffic.allowRecovery(true);landmarks.allowRecovery(true);residentLoads.allowRecovery(true);recordResidentLoads();void loadResident();coastalLoads.allowRecovery(true);recordCoastalLoads();void loadCoastalFinish();refreshHDProps(true);requestRender()}
  }
 }

 const ray=new T.Raycaster(),pointer=new T.Vector2();
 function selectKiosk(e:MouseEvent){if(boatRide||inside||document.pointerLockElement===canvas||disposed||paused||photoPose||wasDrag)return;if(arena.state.status==="playing"){pulseArena();return}const rect=canvas.getBoundingClientRect();pointer.set((e.clientX-rect.left)/rect.width*2-1,-((e.clientY-rect.top)/rect.height)*2+1);ray.setFromCamera(pointer,camera);const hit=ray.intersectObjects([...kioskHits.filter(o=>o.visible&&o.parent?.visible!==false),...crateTargets.filter(o=>o.visible&&o.parent?.visible)],false)[0];const crate=hit?.object.userData.crate as string|undefined;if(crate){destroyCrate(crate);return}const id=hit?.object.userData.place as CityId|undefined;if(id){if(nearestPlace(x,z)?.id!==id)waypoint(id);loadKiosk(id);callbacks.onVisit(id)}}
 let dragPointer:number|null=null,dragX=0,dragY=0,dragTotal=0,wasDrag=false,cameraPitch=0,followZoom=1,lookFirstDelta=true;
 function startDrag(e:PointerEvent){if(document.pointerLockElement===canvas||photoPose||paused||disposed||dragPointer!==null||(e.pointerType==="mouse"&&e.button!==0&&e.button!==2))return;dragPointer=e.pointerId;dragX=e.clientX;dragY=e.clientY;dragTotal=0;wasDrag=false;canvas.setPointerCapture(e.pointerId)}
 let lookSensitivity=normalizeLookSensitivity(callbacks.lookSensitivity);canvas.dataset.lookSensitivity=lookSensitivity;
 function rotateCamera(dx:number,dy:number){const scale=lookSensitivityScale(lookSensitivity),amount=dx*.006*scale;cameraPitch=clamp(cameraPitch+dy*.045*scale,-2.1,6);if(walking)walkAngle-=amount;else carOrbit-=amount;top=false;inspect=false;forceDraw=true;forceCameraSnap=reduced}
 function lockedLook(e:MouseEvent){
  if(document.pointerLockElement!==canvas||document.activeElement!==host.parentElement||document.hidden||!active||disposed||paused||photoPose||top||inspect||arena.state.status!=="idle")return;
  // Some Chromium builds emit a large recentering event when lock is granted.
  // Do not jump the view on acquisition; subsequent relative deltas are real.
  if(!e.movementX&&!e.movementY)return;
  const first=lookFirstDelta;lookFirstDelta=false;
  if(first&&(Math.abs(e.movementX)>120||Math.abs(e.movementY)>120))return;
  rotateCamera(e.movementX,e.movementY);
 }
 function lookChanged(){lookFirstDelta=true;if(document.pointerLockElement===canvas){dragPointer=null;wasDrag=true}}
 function releaseLook(){if(document.pointerLockElement===canvas)document.exitPointerLock()}
 canvas.addEventListener("mousemove",lockedLook);document.addEventListener("pointerlockchange",lookChanged);
 function moveDrag(e:PointerEvent){if(dragPointer!==e.pointerId||paused||photoPose||disposed)return;const dx=e.clientX-dragX,dy=e.clientY-dragY;dragX=e.clientX;dragY=e.clientY;dragTotal+=Math.abs(dx)+Math.abs(dy);if(dragTotal>5){wasDrag=true;rotateCamera(dx,dy)}}
 function endDrag(e:PointerEvent){if(dragPointer===e.pointerId)dragPointer=null}
 function wheelView(e:WheelEvent){
  // Don't capture browser zoom, scrolling over a modal, or wheel before
  // the visitor has focused the game. Only the active following camera.
  if(disposed||paused||!active||photoPose||top||inspect||e.ctrlKey||e.metaKey||!host.parentElement?.contains(document.activeElement)||Math.abs(e.deltaX)>Math.abs(e.deltaY)||!e.deltaY)return;
  e.preventDefault();const next=advanceFollowZoom(followZoom,e.deltaY,e.deltaMode);
  if(next===followZoom)return;followZoom=next;framingCache=null;requestRender(reduced);
 }
 function cameraContext(e:MouseEvent){if(!paused&&!photoPose&&active&&host.parentElement?.contains(document.activeElement))e.preventDefault()}
 function resetFollowView(){if(disposed||photoPose)return;followZoom=1;cameraPitch=0;carOrbit=0;framingCache=null;top=false;inspect=false;requestRender(true)}
 canvas.addEventListener("pointerdown",startDrag);canvas.addEventListener("pointermove",moveDrag);canvas.addEventListener("pointerup",endDrag);canvas.addEventListener("pointercancel",endDrag);canvas.addEventListener("lostpointercapture",endDrag);canvas.addEventListener("wheel",wheelView,{passive:false});canvas.addEventListener("contextmenu",cameraContext);
 canvas.addEventListener("click",selectKiosk);
 const car=new T.Group();scene.add(car);
 let garageColor=/^#[0-9a-f]{6}$/i.test(callbacks.paintColor??"")?callbacks.paintColor!.toLowerCase():"#9b2535";
 const realPaints=new Set<T.MeshStandardMaterial>();
 const paint=new T.MeshStandardMaterial({color:garageColor,roughness:.24,metalness:.53,side:T.DoubleSide});
 canvas.dataset.garagePaint=garageColor;canvas.dataset.garagePaintActual=paint.color.getHexString();
 function setGaragePaint(color:string){if(!/^#[0-9a-f]{6}$/i.test(color))return;garageColor=color.toLowerCase();paint.color.set(garageColor);realPaints.forEach(m=>m.color.set(garageColor));canvas.dataset.garagePaint=garageColor;canvas.dataset.garagePaintActual=paint.color.getHexString();if(realPaints.size)canvas.dataset.garageHDColor=[...realPaints][0].color.getHexString();forceDraw=true}
 const black=new T.MeshStandardMaterial({color:"#1a2b30",roughness:.22,metalness:.35,side:T.DoubleSide});
 const trim=new T.MeshStandardMaterial({color:"#303b3b",roughness:.34,metalness:.65});
 const gold=new T.MeshStandardMaterial({color:"#bea16d",roughness:.31,metalness:.73});
 car.add(createCityLocalRoadsterShell(paint,black,trim));
 // Side skirts stay between the open wheel wells.
 box("#263234",-.87,.39,0,.12,.10,1.13,car);box("#263234",.87,.39,0,.12,.10,1.13,car);
 box("#293638",0,.38,1.58,1.25,.13,.23,car);box("#293638",0,.36,-1.64,1.25,.09,.25,car);
 const roadsterFrontLamp=new T.MeshStandardMaterial({color:"#fff3d6",emissive:"#fff2d8",roughness:.34,emissiveIntensity:.26,side:T.DoubleSide});
 const roadsterRearLamp=new T.MeshStandardMaterial({color:"#b53432",emissive:"#e5372f",roughness:.39,emissiveIntensity:.12});
 const roadsterCenterLamp=new T.MeshStandardMaterial({color:"#9a302e",emissive:"#e5372f",roughness:.42,emissiveIntensity:.04});
 for(const side of [-1,1]){
  box("#303b3b",side*.72,.91,-.56,.18,.045,.055,car);const mirror=mesh(sphereG,"#303b3b",side*.83,.95,-.56,.13,.065,.10,car);mirror.rotation.y=side*.2;
  car.add(createLocalRoadsterFrontLamp(side,roadsterFrontLamp));
  const rear=box("#ed514b",side*.51,.66,1.63,.47,.065,.075,car);rear.rotation.y=-side*.15;rear.material=roadsterRearLamp;
  box("#394b4d",side*.88,.63,.13,.024,.052,.38,car);
 }
 box("#b93432",0,.65,1.72,.75,.045,.035,car).material=roadsterCenterLamp;
 const wheels:T.Object3D[]=[],localSteering:SteeringPivot[]=[];
 let modelWheels:T.Object3D[]=[],modelSteering:RoadsterSteeringRig|null=null,modelRoot:T.Group|null=null;
 let modelLampRig:ReturnType<typeof prepareRoadsterLampRig>|null=null,roadsterSignal=idleRoadsterSignal,roadsterLightKey="",roadsterBrakeEvents=0,roadsterLastBrakeRear=0,roadsterWasBraking=false;
 function recordRoadsterLighting(){
  const frameSignal=takeRoadsterFrame(roadsterSignal,!walking&&!inside&&!boatRide);roadsterSignal=frameSignal.next;if(frameSignal.needsReset)forceDraw=true;
  const braking=frameSignal.braking,levels=roadsterLampLevels(lightMode,braking);
  const key=[lightMode,braking,Boolean(modelRoot?.visible),modelLampRig?.rearMeshes??0].join(":");
  if(key===roadsterLightKey)return;roadsterLightKey=key;
  roadsterFrontLamp.emissiveIntensity=levels.front;roadsterRearLamp.emissiveIntensity=levels.rear;roadsterCenterLamp.emissiveIntensity=levels.center;
  modelLampRig?.apply(levels);
  const detailed=Boolean(modelRoot?.visible),actual=detailed?modelLampRig?.snapshot():{front:roadsterFrontLamp.emissiveIntensity,rear:roadsterRearLamp.emissiveIntensity,tail:roadsterRearLamp.emissiveIntensity};
  canvas.dataset.roadsterLights=JSON.stringify({...levels,braking,representation:detailed?"hd":"local",actualFront:actual?.front??null,actualRear:actual?.rear??null,actualTail:actual?.tail??null,actualCenter:detailed?null:roadsterCenterLamp.emissiveIntensity,frontMeshes:modelLampRig?.frontMeshes??0,rearMeshes:modelLampRig?.rearMeshes??0,tailMeshes:modelLampRig?.tailMeshes??0});
  if(braking&&!roadsterWasBraking&&actual?.rear!==null&&actual?.rear!==undefined){roadsterBrakeEvents++;roadsterLastBrakeRear=actual.rear}roadsterWasBraking=braking;canvas.dataset.roadsterBrakeEvents=String(roadsterBrakeEvents);canvas.dataset.roadsterLastBrakeRear=roadsterLastBrakeRear.toFixed(2);
 }

 let steering:CitySteering=straightSteering,wheelPhase=0;
 function applyPlayerSteering(next:CitySteering){steering=next;applySteering(localSteering,next);if(modelSteering)applySteering(modelSteering.front,next);}
 function resetSteering(){if(steering.left||steering.right){applyPlayerSteering(straightSteering);shadowDirty=true;forceDraw=true;}}
 function recordSteering(){
  const detailed=Boolean(modelRoot?.visible),pivots=detailed?modelSteering?.front??[]:localSteering;
  canvas.dataset.wheelRig=detailed?(modelSteering?"roadster":"unavailable"):"local";
  canvas.dataset.wheelSteeringPivots=String(pivots.length);canvas.dataset.wheelBrakePivots=String(detailed?(modelSteering?.brakes??0):0);
  for(const side of ["left","right"] as const){const pivot=pivots.find(p=>p.side===side);const a=pivot?steeringAngle(pivot)*180/Math.PI:0;canvas.dataset[side==="left"?"wheelSteerLeft":"wheelSteerRight"]=a.toFixed(2);}
  canvas.dataset.wheelSpin=wheelPhase.toFixed(4);
 }

 for(const side of [-1,1])for(const z of [-1.05,1.05]){
  const wheel=new T.Group();
  if(z<0){const pivot=new T.Group();pivot.name="AMK local front steering";pivot.position.set(side*.91,.38,z);car.add(pivot);pivot.add(wheel);localSteering.push({pivot,axis:new T.Vector3(0,1,0),side:side<0?"left":"right"});}
  else{wheel.position.set(side*.91,.38,z);car.add(wheel);}
  const tyre=cyl("#171d20",0,0,0,.381,.30,wheel);tyre.rotation.z=Math.PI/2;
  const rim=new T.Mesh(new T.CylinderGeometry(.29,.29,.31,24),trim);rim.rotation.z=Math.PI/2;wheel.add(rim);
  const hub=new T.Mesh(new T.CylinderGeometry(.10,.10,.33,16),gold);hub.rotation.z=Math.PI/2;wheel.add(hub);
  for(let i=0;i<7;i++){const a=i*Math.PI*2/7;const spoke=new T.Mesh(new T.BoxGeometry(.035,.23,.034),gold);spoke.position.set(side*.17,Math.cos(a)*.13,Math.sin(a)*.13);spoke.rotation.x=a;wheel.add(spoke)}
  wheels.push(wheel);
 }
 const plateTex=texture("AMK","01","#cda35f");textures.push(plateTex);const plate=new T.Mesh(new T.PlaneGeometry(.53,.19),new T.MeshBasicMaterial({map:plateTex,side:T.DoubleSide}));plate.position.set(0,.49,1.727);car.add(plate);
 const traffic=createCityTraffic(scene,()=>{if(!disposed){shadowDirty=true;requestRender()}});
 const collected=new Set(callbacks.collected||[]);const destroyed=new Set(callbacks.destroyed||[]);let boostUnlocked=Boolean(callbacks.boost);
 const fragmentMeshes=new Map<string,T.Group>();const crystalMat=new T.MeshStandardMaterial({color:"#f7c56e",emissive:"#e89d43",emissiveIntensity:.65,metalness:.45,roughness:.28});
 for(const item of fragments){const marker=new T.Group();marker.position.set(item.x,heightAt(item.x,item.z)+.75,item.z);const gem=new T.Mesh(new T.OctahedronGeometry(.38),crystalMat);gem.castShadow=true;marker.add(gem);const ring=new T.Mesh(new T.TorusGeometry(.51,.06,8,24),new T.MeshBasicMaterial({color:"#ebba68"}));ring.rotation.x=Math.PI/2;ring.position.y=-.43;marker.add(ring);marker.visible=!collected.has(item.id);fragmentMeshes.set(item.id,marker);scene.add(marker)}
 // Fictional code caches: collectable objects that dissolve into programming symbols, not real explosives.
 const crateMeshes=new Map<string,T.Group>();const crateTargets:T.Object3D[]=[];
 const codeLabel=texture("CODE CACHE","{ } / E","#66bbaa");textures.push(codeLabel);
 for(const c of crates){
  const object=new T.Group();object.position.set(c.x,heightAt(c.x,c.z)+.13,c.z);scene.add(object);object.visible=!destroyed.has(c.id);
  const core=box("#284e51",0,.73,0,1.3,1.35,1.3,object);core.userData.crate=c.id;crateTargets.push(core);
  for(const xx of [-.57,.57])for(const zz of [-.57,.57])box("#5ec7ac",xx,.73,zz,.15,1.43,.15,object);
  box("#204143",0,1.38,0,1.42,.1,1.42,object);
  const badge=new T.Sprite(new T.SpriteMaterial({map:codeLabel,transparent:true,depthTest:true}));badge.position.set(0,1.94,0);badge.scale.set(2.5,.78,1);badge.userData.crate=c.id;object.add(badge);crateTargets.push(badge);crateMeshes.set(c.id,object);floatingLabels.push({id:c.id,group:object,sprite:badge});
 }
 const burstGlyphs=["{ }","</>","01","JS","=>","AMK"].map((name,i)=>{const c=document.createElement("canvas");c.width=256;c.height=128;const g=c.getContext("2d")!;g.clearRect(0,0,256,128);g.shadowBlur=18;g.shadowColor=i%2?"#ffcc66":"#57ffc4";g.fillStyle=i%2?"#ffe59a":"#9affe0";g.font="bold 75px monospace";g.textAlign="center";g.textBaseline="middle";g.fillText(name,128,64,245);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;textures.push(t);return t});
 const particles:Array<{sprite:T.Sprite;v:T.Vector3;life:number;max:number}>=[];let ringLife=0;const burstRing=new T.Mesh(new T.RingGeometry(.23,.29,48),new T.MeshBasicMaterial({color:"#8fffca",transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide}));burstRing.rotation.x=-Math.PI/2;burstRing.visible=false;scene.add(burstRing);
 for(let i=0;i<30;i++){const sprite=new T.Sprite(new T.SpriteMaterial({map:burstGlyphs[i%burstGlyphs.length],transparent:true,depthWrite:false,opacity:0}));sprite.visible=false;scene.add(sprite);particles.push({sprite,v:new T.Vector3(),life:0,max:1})}
 function startBurst(c:{x:number;z:number}){
  const y=heightAt(c.x,c.z)+1.15;ringLife=1;burstRing.position.set(c.x,heightAt(c.x,c.z)+.19,c.z);burstRing.scale.setScalar(1);burstRing.visible=true;burstRing.material.opacity=.85;
  for(let i=0;i<particles.length;i++){const p=particles[i];const a=i*Math.PI*2/particles.length;const force=2.8+(i%5)*.8;p.life=p.max=1.26+(i%4)*.16;p.sprite.position.set(c.x+Math.cos(a)*.26,y+(i%3)*.18,c.z+Math.sin(a)*.26);p.sprite.scale.set(.95+(i%4)*.16,.48+(i%3)*.08,1);p.v.set(Math.cos(a)*force,2.4+(i%4)*.55,Math.sin(a)*force);p.sprite.material.opacity=1;p.sprite.visible=true}
 }
 function destroyCrate(id?:string){if(photoPose)return false;const c=id?crates.find(q=>q.id===id&&!destroyed.has(q.id)):nearestCrate(x,z,destroyed);if(!c||Math.hypot(c.x-x,c.z-z)>4.5)return false;
  destroyed.add(c.id);const group=crateMeshes.get(c.id);if(group)group.visible=false;canvas.dataset.lastBurst=c.id;callbacks.onBreak(c.id);startBurst(c);publish();return true}

 // Original local avatar: tailored low-poly geometry, same physical pivots and movement.
 const person=new T.Group();scene.add(person);person.visible=true;
 const localAvatar=createLocalAvatar();person.add(localAvatar.root);
 const arms=localAvatar.arms,legs=localAvatar.legs,elbows=localAvatar.elbows,knees=localAvatar.knees;
 const localHelmGrip=createHelmGrip(arms.map((upper,i)=>{const end=new T.Object3D();end.position.set(0,-.273,-.003);elbows[i].add(end);return {upper,lower:elbows[i],end,side:i===0?-1:1}}));
 let modelHelmGrip:ReturnType<typeof createSkinnedHelmGrip>=null,realHelmGrip:ReturnType<typeof createSkinnedHelmGrip>=null;

 const localTorso=localAvatar.root.getObjectByName("clothes-and-face")!,localPortrait=localAvatar.root.getObjectByName("amk-portrait-head")!;
 const idleTorsoDepth=localTorso.scale.z,idleHeadYaw=localPortrait.rotation.y,idleHeadTilt=localPortrait.rotation.z;
 const backTexture=texture("AMK","","#d7bb81");textures.push(backTexture);const back=new T.Mesh(new T.PlaneGeometry(.35,.135),new T.MeshBasicMaterial({map:backTexture}));back.position.set(0,1.21,.195);person.add(back);
 canvas.dataset.localAvatarRig="portrait-jointed-v99";canvas.dataset.avatarPortrait="amk-stylized-local";
 const keys={up:false,down:false,left:false,right:false,boost:false};let x=spawn.x,z=spawn.z,yaw=spawn.yaw,speed=0,walking=true,active=true,paused=false,top=false,inspect=false,frame=0,last=0,lastPublish=0,disposed=false,forceDraw=false,forceCameraSnap=false;
 let lightMode:CityLightMode="morning";
 let weatherMode:CityWeatherMode="clear";const weatherSkies=new Map<CityLightMode,T.Texture>(),rain=addCityRain(scene);
 const dynamicSkies=new Map<CityLightMode,T.Texture>();
 let photoPose:CityPhotoPose|null=null;
 let photoPending:{resolve:(blob:Blob)=>void;reject:(error:Error)=>void;reading:boolean;readback?:CityPhotoReadback}|null=null;
 function cancelPhotoCapture(){if(photoPending){const pending=photoPending;photoPending=null;pending.readback?.cancel();pending.reject(new Error("Photo mode closed"));canvas.dataset.photoCapturePhase="cancelled"}}
 function setPhotoOpen(open:boolean){
   if(open&&(relocating||boatRide||inside||disposed||paused||arena.state.status!=="idle"))return false;
   if(open&&photoPose)return true;
   if(!open&&!photoPose)return true;
   clear(open);top=false;inspect=false;framingCache=null;
   photoPose=open?normalizeCityPhotoPose(CITY_PHOTO_DEFAULT):null;
   if(!open){cancelPhotoCapture();camera.fov=54;camera.updateProjectionMatrix()}
   canvas.dataset.photoMode=open?"yes":"no";forceDraw=true;forceCameraSnap=true;publish();return true
 }
 function setPhotoPose(pose:CityPhotoPose){if(!photoPose)return;photoPose=normalizeCityPhotoPose(pose);if(photoPose.subject==="car"&&qualityTier==="balanced"&&!modelRoot&&!modelLoading)void loadRealRoadster();forceDraw=true;forceCameraSnap=true}
 function capturePhoto():Promise<Blob>{
   if(!photoPose||disposed||!active||document.hidden)return Promise.reject(new Error("Photo mode unavailable"));
   if(photoPending)return Promise.reject(new Error("Photo pending"));
   return new Promise((resolve,reject)=>{photoPending={resolve,reject,reading:false};canvas.dataset.photoCapturePhase="queued";forceDraw=true;forceCameraSnap=true})
 }
 function finishPhotoCapture(){
   const pending=photoPending;if(!pending||pending.reading)return;pending.reading=true;
   const done=(blob:Blob)=>{if(photoPending!==pending)return;photoPending=null;canvas.dataset.photoCapturePhase="ready";pending.resolve(blob)};
   const failed=(error:Error)=>{if(photoPending!==pending)return;photoPending=null;canvas.dataset.photoCapturePhase="error";pending.reject(error)};
   // Canvas.toBlob can synchronously stall a slow software WebGL GPU during
   // readback. Use a pixel pack buffer/fence on WebGL2, then CPU PNG encoding.
   // Keep the old native path only for a non-WebGL2 renderer.
   if(fenceGl){const readback=readCityPhotoAsync(fenceGl,phase=>{if(photoPending===pending)canvas.dataset.photoCapturePhase=phase});pending.readback=readback;void readback.promise.then(done,failed);return}
   try{canvas.dataset.photoCapturePhase="native";canvas.toBlob(blob=>{if(blob&&blob.size>0)done(blob);else failed(new Error("PNG failed"))},"image/png")}catch{failed(new Error("PNG failed"))}
 }

 let motion=idleCityMotion;
 let playerAttention:PlayerAttention=NEUTRAL_PLAYER_ATTENTION;
 let presence=neutralAvatarPresence(yaw),presenceRig:ReturnType<typeof createAvatarPresenceRig>=null,lastPresenceDraw=0;
 function reportAvatarPresence(active:boolean){
  const key=[presence.pitch,presence.roll,presence.headYaw].map(v=>(v*180/Math.PI).toFixed(2)).join(",");
  if(canvas.dataset.avatarPresence!==key)canvas.dataset.avatarPresence=key;
  if(canvas.dataset.avatarPresenceActive!==String(active))canvas.dataset.avatarPresenceActive=String(active);
 }
 function resetAvatarPresence(){presenceRig?.restore();presence=neutralAvatarPresence(yaw);lastPresenceDraw=0;reportAvatarPresence(false)}

 let travelDistance=0,travelEpoch=++nextTravelEpoch;
 function invalidateTravel(){travelEpoch=++nextTravelEpoch;motion=idleCityMotion;walkStepX=0;walkStepZ=0;playerAttention=NEUTRAL_PLAYER_ATTENTION;resetAvatarPresence();resetSteering()}
 let walkAngle=spawn.yaw,carOrbit=0;let personPhase=0,jumpY=0,jumpV=0,stickX=0,stickY=0;let walkStepX=0,walkStepZ=0;
 const characterSurface=createCharacterSurface();
 const personFallback=[...person.children];let avatarRoot:T.Group|null=null,avatarMixer:T.AnimationMixer|null=null,avatarLoading=false,residentLoading=false,residentLoaded=false;type ResidentVisual={root:T.Group;model:T.Object3D;mixer:T.AnimationMixer;path:PedestrianPath;state:PedestrianState;idle:T.AnimationAction|undefined;walk:T.AnimationAction|undefined;stature:number;motion:"Idle"|"Walk";materials:readonly T.Material[];lastUsed:number;gazeRig:ReturnType<typeof createAvatarPresenceRig>;greetingRig:ReturnType<typeof createResidentGreetingRig>};const neighbours:ResidentVisual[]=[];const pedestrianStates=new Map<string,PedestrianState>(),residentGlances=new Map<string,number>();let residentCacheTick=0,residentCacheEvictions=0;
 function disposeNeighbour(n:ResidentVisual){
  n.greetingRig?.restore();n.gazeRig?.restore();residentGlances.delete(n.path.id);n.mixer.stopAllAction();n.mixer.uncacheRoot(n.model);scene.remove(n.root);
  const bones=new Set<T.Skeleton>();n.model.traverse(o=>{if(o instanceof T.SkinnedMesh)bones.add(o.skeleton)});for(const skeleton of bones)skeleton.dispose();
  for(const material of n.materials)material.dispose();const index=neighbours.indexOf(n);if(index>=0)neighbours.splice(index,1);
  if(!neighbours.some(other=>other.path.shirt===n.path.shirt))characterSurface.releaseWardrobe(n.path.shirt);
 }
 const localResidents=Array.from({length:2},()=>{const visual=createLocalResident(localAvatar.root);scene.add(visual.root);return {visual,path:null as PedestrianPath|null}});
 function stateFor(path:PedestrianPath){let state=pedestrianStates.get(path.id);if(!state){state=startPedestrian(path);pedestrianStates.set(path.id,state)}return state}
 // When a scene is revisited the resident's live path state may differ
 // from the initial authored pose. Prefer another legal bay, rather than
 // teleporting, hiding or parking directly through that character.
 function parkingFitsCharacters(pose:ParkedCityPose){
  // The six fixed floating docents also have a physical pedestal and body;
  // reject a nearby alternate that would intrude into their visual space.
  return parkingClearOfResidents(pose,pedestrianPaths.map(path=>({x:path.x,z:(pedestrianStates.get(path.id)??startPedestrian(path)).z})))&&hosts.every(host=>residentParkingGap(pose,host)>=.90);
 }

 function visibleResidents(){return [
  ...neighbours.filter(n=>n.root.visible).map(n=>({root:n.root,path:n.path,state:stateFor(n.path),motion:n.motion,representation:"hd",cadence:n.motion==="Walk"?n.walk?.timeScale??null:null,stature:n.stature})),
  ...localResidents.flatMap(n=>n.path&&n.visual.root.visible?[{root:n.visual.root,path:n.path,state:stateFor(n.path),motion:stateFor(n.path).speed>.085?"Walk":"Idle",representation:"local",cadence:null,stature:null}]:[])
 ]}
 let residentConversationId:string|null=null,lastResidentConversationId:string|null=null;
 let greetingId:string|null=null,greetingClock=initialResidentGreetingClock,lastGreetingDraw=-Infinity;
 const greetingViewport=matchMedia("(min-width: 1050px)");
 function clearResidentGreeting(){if(greetingId&&neighbours.some(n=>n.path.id===greetingId&&n.root.visible))shadowDirty=true;greetingId=null;greetingClock=initialResidentGreetingClock;lastGreetingDraw=-Infinity;for(const n of neighbours)n.greetingRig?.restore();canvas.dataset.residentGreeting="null"}
 function setResidentConversation(id:string|null){
  if(id!==residentConversationId){
   clearResidentGreeting();
   if(id&&!reduced&&greetingViewport.matches){greetingId=id;}
  }
  residentConversationId=id;if(id)residentGlances.delete(id);requestRender(true)
 }
 function placeResident(root:T.Group,path:PedestrianPath,state:PedestrianState){root.position.set(path.x,heightAt(path.x,state.z)+.13,state.z);root.rotation.y=pedestrianFacingYaw(path,state,{x,z},residentConversationId===path.id)}
 function prepareLocalResidents(){
  const paths=selectPedestrianPaths({x,z},!top&&arena.state.status==="idle");
  const needed=paths.filter(p=>!neighbours.some(n=>n.path.id===p.id&&n.root.visible));
  for(const n of localResidents)if(n.path&&!needed.some(p=>p.id===n.path?.id)){n.path=null;n.visual.root.visible=false}
  for(const path of needed){
   const n=localResidents.find(r=>r.path?.id===path.id)??localResidents.find(r=>!r.path);if(!n)continue;
   if(!n.path){n.path=path;n.visual.tint(path.shirt);n.visual.reset()}
   const state=stateFor(path);placeResident(n.visual.root,path,state);n.visual.root.visible=true;n.visual.animate(0,residentConversationId===path.id?0:state.speed)
  }
 }
 const avatarActions=new Map<string,T.AnimationAction>();let realAvatarRoot:T.Group|null=null,realAvatarQuality:"balanced"|"hd"|null=null,realAvatarMixer:T.AnimationMixer|null=null,realHumanLoading=false,realCurrentAction:T.AnimationAction|null=null;const realAvatarActions=new Map<string,T.AnimationAction>();let currentAction:T.AnimationAction|null=null;let portraitRig=false;let prepareNeighbours:(()=>void)|null=null;
 function avatarMotion(name:"Idle"|"Walk"|"Run"|"Jump"|"Sail"|"Swim",dt:number,achievedSpeed=0){
  presenceRig?.restore();
  const real=Boolean(realAvatarRoot?.visible),mixer=real?realAvatarMixer:avatarMixer,actions=real?realAvatarActions:avatarActions;
  if(!mixer||(!real&&!avatarRoot?.visible)){if(canvas.dataset.avatarPresenceActive!=="false")resetAvatarPresence();return;}
  let current=real?realCurrentAction:currentAction;const action=actions.get(name);
  if(action&&action!==current){if(current){if(reduced)current.stop();else current.fadeOut(name==="Jump"?.06:.18)}if(reduced){action.reset().setEffectiveWeight(1).play();mixer.update(.22)}else action.reset().fadeIn(name==="Jump"?.06:.18).play();current=action;}
  if(real)realCurrentAction=current;else currentAction=current;
  if(current)current.timeScale=avatarCadence(name,achievedSpeed);canvas.dataset.avatarCadence=avatarCadence(name,achievedSpeed).toFixed(3);
  if(!reduced)mixer.update(dt);else mixer.update(0);
  // Only upper-body bones receive the optional natural response. No root
  // translation, physics, camera or leg/foot animation is changed.
  if(real&&presenceRig&&walking&&!boatRide&&!inside&&!photoPose&&!paused&&!top&&!reduced&&qualityTier!=="lite"&&(name==="Idle"||name==="Walk"||name==="Run")){
   const old=presence;presence=stepAvatarPresence(old,{heading:yaw,look:walkAngle,speed:achievedSpeed,dt,enabled:true});
   presenceRig.apply({...presence,headYaw:clamp(presence.headYaw+playerAttention.yaw,-.48,.48)});reportAvatarPresence(true);
   const changed=Math.abs(old.pitch-presence.pitch)+Math.abs(old.roll-presence.roll)+Math.abs(old.headYaw-presence.headYaw);
   if(changed>.004&&performance.now()-lastPresenceDraw>100){lastPresenceDraw=performance.now();forceDraw=true}
  }else if(canvas.dataset.avatarPresenceActive!=="false")resetAvatarPresence();

 }
 function chooseHumanVisibility(){
  resetAvatarPresence();
  const useReal=qualityTier!=="lite"&&Boolean(realAvatarRoot);
  if(realAvatarRoot){realAvatarRoot.visible=useReal;characterSurface.apply(realAvatarRoot,qualityTier==="hd"&&realAvatarQuality==="hd");}
  canvas.dataset.characterMicroSurface=qualityTier==="hd"&&realAvatarQuality==="hd"?"ready":"off";
  if(avatarRoot)avatarRoot.visible=qualityTier!=="lite"&&!useReal;
  const detailed=Boolean(realAvatarRoot?.visible||avatarRoot?.visible);
  personFallback.forEach(o=>o.visible=!detailed);
  if(detailed){canvas.dataset.avatarModel="animated-human";canvas.dataset.avatarPortrait=useReal?(qualityTier==="hd"&&realAvatarQuality==="hd"?"amk-anatomical-hd":"amk-anatomical-balanced"):portraitRig?"amk-stylized-rig":"generic-rig"}else if(qualityTier==="lite"){canvas.dataset.avatarModel="lite";canvas.dataset.avatarPortrait="amk-stylized-local"}
  if(useReal){avatarMixer?.stopAllAction();currentAction=null;realAvatarMixer?.stopAllAction();realCurrentAction=null;}
  else{realAvatarMixer?.stopAllAction();realCurrentAction=null;avatarMixer?.stopAllAction();currentAction=null;}
  avatarMotion(boatRide?(boatRide.kind==="swim"?"Swim":"Sail"):cityWalkAnimation(motion.speed,jumpY),.01,motion.speed);shadowDirty=true;requestRender(true)
 }
 async function loadRealHuman(){
  if(realHumanLoading||disposed||canvas.dataset.qualityTier==="lite"||navigator.onLine===false)return;
  const requested=canvas.dataset.qualityTier==="hd"?"hd":"balanced";
  if(realAvatarRoot&&(realAvatarQuality==="hd"||requested==="balanced"))return;
  const kind=requested==="hd"?"avatar-hd":"avatar-balanced";if(!mainLoads.start(kind,true))return;recordMainLoads();
  realHumanLoading=true;canvas.dataset.realAvatarModel="loading";if(!avatarRoot&&!realAvatarRoot)canvas.dataset.avatarModel="loading";
  try{
   const [{GLTFLoader},{MeshoptDecoder}]=await Promise.all([import("three/addons/loaders/GLTFLoader.js"),import("three/addons/libs/meshopt_decoder.module.js")]);
   const loader=new GLTFLoader();loader.setMeshoptDecoder(MeshoptDecoder);const gltf=await loader.loadAsync(requested==="hd"?"/models/amk-real-avatar.glb":"/models/amk-real-avatar-balanced.glb");
   if(disposed){gltf.scene.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material]){if(m instanceof T.MeshStandardMaterial)for(const tex of [m.map,m.normalMap,m.roughnessMap,m.metalnessMap,m.aoMap])tex?.dispose();m.dispose()}}});return}
   if(!["Idle","Walk","Run"].every(name=>gltf.animations.some(a=>a.name===name)))throw Error("Detailed avatar animation missing");
   const root=new T.Group();gltf.scene.rotation.y=Math.PI;root.add(gltf.scene);root.updateMatrixWorld(true);const bb=new T.Box3().setFromObject(root),size=bb.getSize(new T.Vector3());
   if(!Number.isFinite(size.y)||size.y<=0)throw Error("Invalid detailed avatar");root.scale.setScalar(1.85/size.y);root.updateMatrixWorld(true);const bounds=new T.Box3().setFromObject(root),c=bounds.getCenter(new T.Vector3());root.position.set(-c.x,-bounds.min.y,-c.z);
   canvas.dataset.avatarEmbroidery=requested==="hd"&&characterSurface.brandPlayer(root)?"ready":"off";
   gltf.scene.traverse(o=>{if(o instanceof T.Mesh){o.castShadow=true;o.receiveShadow=true;for(const m of Array.isArray(o.material)?o.material:[o.material])if(m instanceof T.MeshStandardMaterial)for(const tex of [m.map,m.normalMap,m.roughnessMap,m.metalnessMap,m.aoMap])if(tex)textures.push(tex)}});
   if(realAvatarRoot){resetAvatarPresence();presenceRig=null;realAvatarMixer?.stopAllAction();realAvatarActions.clear();realCurrentAction=null;person.remove(realAvatarRoot);realAvatarRoot.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material]){if(m instanceof T.MeshStandardMaterial)for(const tex of [m.map,m.normalMap,m.roughnessMap,m.metalnessMap,m.aoMap])tex?.dispose();m.dispose()}}})}
   realAvatarMixer=new T.AnimationMixer(gltf.scene);for(const clip of gltf.animations)realAvatarActions.set(clip.name,realAvatarMixer.clipAction(relaxAvatarIdle(clip)));
   const ja=realAvatarMixer.clipAction(makeAvatarJumpClip(gltf.animations.find(a=>a.name==="Idle")));ja.setLoop(T.LoopOnce,1);ja.clampWhenFinished=true;realAvatarActions.set("Jump",ja);realAvatarActions.set("Sail",realAvatarMixer.clipAction(makeAvatarHelmClip(gltf.animations.find(a=>a.name==="Idle"))));realAvatarActions.set("Swim",realAvatarMixer.clipAction(makeAvatarSwimClip(gltf.animations.find(a=>a.name==="Idle"))));
   realAvatarRoot=root;realHelmGrip=createSkinnedHelmGrip(root);presenceRig=createAvatarPresenceRig(root,person);realAvatarQuality=requested;canvas.dataset.realAvatarQuality=requested;person.add(root);canvas.dataset.realAvatarModel="ready";mainLoads.ready(kind);recordMainLoads();chooseHumanVisibility();publish();
  }catch{if(!disposed){mainLoads.fail(kind);recordMainLoads();canvas.dataset.realAvatarModel="fallback";if(!avatarRoot&&!realAvatarRoot&&qualityTier!=="lite"){canvas.dataset.avatarModel="fallback";if(qualityTier==="hd")void loadAvatar()}publish()}}finally{realHumanLoading=false;if(!disposed&&canvas.dataset.qualityTier==="hd"&&requested==="balanced")void loadRealHuman()}
 }
 async function loadAvatar(){
  if(avatarLoading||avatarRoot||disposed||canvas.dataset.qualityTier!=="hd"||navigator.onLine===false)return;avatarLoading=true;if(!realAvatarRoot)canvas.dataset.avatarModel="loading";
  try{const {GLTFLoader}=await import("three/addons/loaders/GLTFLoader.js");const gltf=await new GLTFLoader().loadAsync("/models/gaza-avatar.glb");
   if(disposed){gltf.scene.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose()}});return}
   const root=new T.Group();gltf.scene.rotation.y=Math.PI;root.add(gltf.scene);root.updateMatrixWorld(true);const bb=new T.Box3().setFromObject(root),size=bb.getSize(new T.Vector3());
   if(!Number.isFinite(size.y)||size.y<=0)throw Error("Invalid avatar");root.scale.setScalar(1.85/size.y);root.updateMatrixWorld(true);const bounds=new T.Box3().setFromObject(root),c=bounds.getCenter(new T.Vector3());root.position.set(-c.x,-bounds.min.y,-c.z);
   gltf.scene.traverse(o=>{if(o instanceof T.Mesh){o.castShadow=true;o.receiveShadow=true;for(const m of Array.isArray(o.material)?o.material:[o.material])if(m instanceof T.MeshStandardMaterial)for(const tex of [m.map,m.normalMap,m.roughnessMap,m.metalnessMap,m.aoMap])if(tex)textures.push(tex)}});
   avatarMixer=new T.AnimationMixer(gltf.scene);for(const clip of gltf.animations)avatarActions.set(clip.name,avatarMixer.clipAction(clip));const jumpAction=avatarMixer.clipAction(makeAvatarJumpClip(gltf.animations.find(a=>a.name==="Idle")));jumpAction.setLoop(T.LoopOnce,1);jumpAction.clampWhenFinished=true;avatarActions.set("Jump",jumpAction);avatarActions.set("Sail",avatarMixer.clipAction(makeAvatarHelmClip(gltf.animations.find(a=>a.name==="Idle"))));avatarActions.set("Swim",avatarMixer.clipAction(makeAvatarSwimClip(gltf.animations.find(a=>a.name==="Idle"))));
   avatarRoot=root;modelHelmGrip=createSkinnedHelmGrip(root);shadowDirty=true;person.add(root);
   portraitRig=applyPortraitToPlayer(gltf.scene);chooseHumanVisibility();
  }catch{if(!disposed&&!realAvatarRoot&&qualityTier!=="lite")canvas.dataset.avatarModel="fallback"}finally{avatarLoading=false}
 }
 async function loadResident(){
  if(residentLoading||residentLoaded||disposed||canvas.dataset.qualityTier!=="hd"||navigator.onLine===false||!residentLoads.start("resident",true))return;
  recordResidentLoads();residentLoading=true;canvas.dataset.residentModel="loading";
  try{
   const [{GLTFLoader},{MeshoptDecoder},{clone:cloneSkeleton}]=await Promise.all([import("three/addons/loaders/GLTFLoader.js"),import("three/addons/libs/meshopt_decoder.module.js"),import("three/addons/utils/SkeletonUtils.js")]);
   const loader=new GLTFLoader();loader.setMeshoptDecoder(MeshoptDecoder);const gltf=await loader.loadAsync("/models/amk-resident.glb");
   if(disposed){gltf.scene.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose()}});return}
   if(!["Idle","Walk","Run"].every(n=>gltf.animations.some(a=>a.name===n)))throw Error("Invalid resident animations");
   const root=new T.Group();gltf.scene.rotation.y=Math.PI;root.add(gltf.scene);root.updateMatrixWorld(true);const bb=new T.Box3().setFromObject(root),size=bb.getSize(new T.Vector3());
   if(!Number.isFinite(size.y)||size.y<=0)throw Error("Invalid resident model");root.scale.setScalar(1.85/size.y);root.updateMatrixWorld(true);const bounds=new T.Box3().setFromObject(root),c=bounds.getCenter(new T.Vector3());root.position.set(-c.x,-bounds.min.y,-c.z);root.visible=false;scene.add(root);
   gltf.scene.traverse(o=>{if(o instanceof T.Mesh){o.castShadow=false;o.receiveShadow=true;for(const m of Array.isArray(o.material)?o.material:[o.material])if(m instanceof T.MeshStandardMaterial)for(const tex of [m.map,m.normalMap,m.roughnessMap,m.metalnessMap,m.aoMap])if(tex)textures.push(tex)}});
   // Deferred skinned copies only when a local sidewalk path is selected.
   // Shared source geometry/textures, a cloned shirt material for variation.
   const residentTemplate=gltf.scene;characterSurface.apply(residentTemplate);
   let selectedKey="uninitialized";
   let wanted=new Set<string>();const queued=new Set<string>();
   const createNeighbour=(path:PedestrianPath)=>{
    if(disposed||!highQuality||!wanted.has(path.id)||neighbours.some(n=>n.path.id===path.id))return;
    if(neighbours.length>=RESIDENT_CACHE_LIMIT){const victim=residentCacheVictim(neighbours.map(n=>({id:n.path.id,lastUsed:n.lastUsed})),wanted);const previous=neighbours.find(n=>n.path.id===victim);if(!previous)return;disposeNeighbour(previous);residentCacheEvictions++}
    const neighbour=new T.Group(),copy=cloneSkeleton(residentTemplate),pivot=new T.Group();pivot.add(copy);
    const variant=Array.from(path.id).reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,7)%4;
    const stature=[.89,.96,.93,1.01][variant];pivot.scale.copy(root.scale).multiplyScalar(stature);pivot.scale.x*=[1.03,.95,1.08,.98][variant];pivot.position.copy(root.position).multiplyScalar(stature);neighbour.userData.residentVariant=variant;neighbour.add(pivot);
    const state=stateFor(path);neighbour.position.set(path.x,heightAt(path.x,state.z)+.13,state.z);
    neighbour.rotation.y=state.direction>0?Math.PI:0;scene.add(neighbour);
    const shirtMaterials=new Map<T.Material,T.Material>();
    copy.traverse(o=>{if(o instanceof T.Mesh){o.castShadow=!software;const tint=(m:T.Material)=>{
      if(!(m instanceof T.MeshStandardMaterial)||!["CC0 sand collared shirt and jeans","AMK sculpt skin","CC0 textured short hair"].includes(m.name))return m;
      const old=shirtMaterials.get(m);if(old)return old;const dyed=m.clone();
      if(m.name==="CC0 sand collared shirt and jeans"){if(!characterSurface.wardrobe(dyed,path.shirt))dyed.color.set(path.shirt).lerp(new T.Color("#ffffff"),.60);canvas.dataset.residentWardrobes=String(characterSurface.stats().wardrobes)}
      else if(m.name==="AMK sculpt skin")dyed.color.set(["#d7b49b","#a78570","#edd2bc","#c3a58e"][variant]);
      else dyed.color.set(["#b59b80","#99816f","#c9b4a0","#92735e"][variant]);
      shirtMaterials.set(m,dyed);return dyed;
     };o.material=Array.isArray(o.material)?o.material.map(tint):tint(o.material)}});
    const mixer=new T.AnimationMixer(copy),wc=gltf.animations.find(a=>a.name==="Walk"),ic=gltf.animations.find(a=>a.name==="Idle");
    const walk=wc?mixer.clipAction(wc):undefined,idle=ic?mixer.clipAction(ic):undefined;
    idle?.play();mixer.update(.22);
    neighbour.visible=false;shadowDirty=true;selectedKey="uninitialized";neighbours.push({root:neighbour,model:copy,mixer,path,state,idle,walk,stature,motion:"Idle",materials:[...shirtMaterials.values()],lastUsed:residentCacheTick,gazeRig:createAvatarPresenceRig(copy,neighbour),greetingRig:createResidentGreetingRig(copy,neighbour)});forceDraw=true;
   };
   prepareNeighbours=()=>{
    const enabled=highQuality&&!top&&arena.state.status==="idle";
    const selected=selectPedestrianPaths({x,z},enabled),key=selected.map(p=>p.id).join("|");
    if(key===selectedKey)return;
    selectedKey=key;wanted=new Set(selected.map(p=>p.id));residentCacheTick++;
    for(const n of neighbours){const show=wanted.has(n.path.id);if(n.root.visible!==show)shadowDirty=true;n.root.visible=show;if(n.root.visible){n.lastUsed=residentCacheTick;n.state=stateFor(n.path);placeResident(n.root,n.path,n.state)}}
    for(const path of selected)if(!neighbours.some(n=>n.path.id===path.id)&&!queued.has(path.id)){
     queued.add(path.id);
     // A click or key handler must never clone a skinned asset synchronously.
     setTimeout(()=>{queued.delete(path.id);createNeighbour(path)},0);
    }
   };
   residentLoaded=true;residentLoads.ready("resident");recordResidentLoads();canvas.dataset.residentModel="ready";canvas.dataset.residentAnatomy="generic-cc0";requestRender(true);publish();
  }catch{if(!disposed){residentLoads.fail("resident");recordResidentLoads();canvas.dataset.residentModel="fallback";publish()}}finally{residentLoading=false}
 }
 let parked={x:spawn.x+3.8,z:spawn.z-.4,yaw:0};
 car.position.set(parked.x,heightAt(parked.x,parked.z)+.14,parked.z);person.position.set(x,heightAt(x,z)+.13,z);
 let qualityTier:CityQualityTier=callbacks.tier??(callbacks.quality?"hd":"lite"),highQuality=qualityTier==="hd",lastWaterDraw=0,shadowX=Infinity,shadowZ=Infinity,shadowDirty=true;let hdrSky:T.Texture|null=null;const environmentLoads=createCityPropLoadLifecycle<"sky"|"road"|"sand"|"stone"|"concrete">(["sky","road","sand","stone","concrete"]);const propLoads=createCityPropLoadLifecycle<PropKind>(["palm","olive","boat"]);const mainLoads=createCityPropLoadLifecycle<"avatar-hd"|"avatar-balanced"|"roadster">(["avatar-hd","avatar-balanced","roadster"]);const residentLoads=createCityPropLoadLifecycle<"resident">(["resident"]);const propSources=new Map<PropKind,T.Group>();const camGoal=new T.Vector3();let followPreset=normalizeFollowCamera(callbacks.followPreset);let framingCache:{preset:FollowCameraPreset;x:number;y:number;z:number;view:number;pitch:number;zoom:number;jump:number;walking:boolean;parkedX:number;parkedZ:number;carVisible:boolean;result:CityCameraFramingResult}|null=null;const look=new T.Vector3(),lookSmooth=new T.Vector3();let cameraGuardSnaps=0;let scaleState=initialRenderScale,scaleAdjustments=0,renderMsAverage=0,drawSamples=0;let pendingScale:{ratio:number;reason:"slow-motion"|"recovery"}|null=null,pendingQualityReset=false;const mobileTouch=matchMedia("(pointer: coarse)").matches;
 const contacts=createCityContactShadows(scene);shareRoomRenderLayer(contacts.group);surfaceTextures.push(contacts.texture);const trafficContacts=createTrafficContacts(scene,contacts.texture);canvas.dataset.contactTriangles=String(contacts.triangles);
 const cameraBuildings=[...wayfindingCameraObstacles,...pocketPlantingCameraObstacles,...studioCameraObstacles,...libraryCameraObstacles,...academyCameraObstacles,...projectArchiveCameraObstacles,...contactTowerCameraObstacles,...servicesWorkshopCameraObstacles,...commonsCameraObstacles,...marketCameraObstacles,...entryCameraObstacles,...garageEntryCameraObstacles,...plazaEntryCameraObstacles,...coastalOverlookObstacles.map((b,i)=>({...b,h:i<4?3.1:i===4?1.1:.75,bottom:.12})),{x:-115.63,z:84.80,w:5.0,d:3.4,h:.55,bottom:3.0},{x:-113.34,z:84.80,w:.14,d:1.56,h:.67,bottom:1.905},...[...places.filter(p=>p.id!=="experience"),...secondaryBuildings].map(b=>({...b,bottom:.115})),...garageForecourtObstacles.map((b,i)=>({...b,h:i===0?4.31:i<3?3.3:1,bottom:.115})),...welcomePavilionObstacles.map((b,i)=>({...b,h:i===0?3.1:i<5?3.4:.9,bottom:.115})),{x:-15,z:34,w:8.8,d:8.6,h:.20,bottom:3.20}];
 const cameraObstacles=[...cameraTrees,...detailedProps.filter(p=>p.kind!=="boat"&&p.baseY===undefined).map(p=>({x:p.x,z:p.z,radius:(p.kind==="olive"?2.7:1.5)*p.scale,height:(p.kind==="olive"?4.7:13)*p.scale})),...olivePositions.map(p=>({x:p.x,z:p.z,radius:1.3*p.s,height:2.8*p.s}))];
 const cameraQuery=createCityCameraQuery({buildings:cameraBuildings,trees:cameraObstacles,terrain:heightAt});
 // Follow view uses solid street-tree trunks, not the conservative full canopy
 // cylinder used by the photo camera. Actual close foliage is handled by V108.
 const followCameraQuery=createCityCameraQuery({buildings:cameraBuildings,trees:cameraObstacles.map(p=>{const radius=streetCameraTrunks.get(p.x+","+p.z);return radius===undefined?p:{...p,radius}}),terrain:heightAt});canvas.dataset.cameraCells=String(cameraQuery.stats.cells);canvas.dataset.cameraMaxCandidates=String(cameraQuery.stats.maxCandidates);
 function canEnter(){return !boatRide&&!inside&&Math.hypot(x-parked.x,z-parked.z)<5.1}
 function publish(){if(relocating)return;canvas.dataset.physicsBodies=JSON.stringify(pushBodies.map(p=>({id:p.id,x:+p.x.toFixed(2),z:+p.z.toFixed(2),v:+Math.hypot(p.vx,p.vz).toFixed(2)})));canvas.dataset.practiceProps=JSON.stringify(practiceProps.map(p=>({id:p.id,active:p.activatedAt!==null})));canvas.dataset.glitchActive=String(performance.now()<glitchUntil);const ordinary=inside||boatRide||!walking?undefined:nearestBuildingDoor(x,z);canvas.dataset.boating=String(boatRide?.kind==="boat");canvas.dataset.swimming=String(boatRide?.kind==="swim");canvas.dataset.boatBoard=String(!inside&&!boatRide&&boatCanBoard(x,z,walking));canvas.dataset.boatDock=String(Boolean(boatRide&&(boatRide.kind==="swim"?swimCanReturn(boatRide.pose):boatCanDock(boatRide.pose))));entrances.highlight(ordinary);canvas.dataset.nearBuildingDoor=ordinary?.id??"";canvas.dataset.interiorLight=inside?String(inside.light):"";canvas.dataset.interiorId=inside?.id??"";canvas.dataset.interiorLayout=inside?.visual.root.userData.roomLayout??"";canvas.dataset.interiorDecor=inside?.visual.root.userData.roomDecor??"";canvas.dataset.interiorSurface=inside?.visual.root.userData.roomSurface??"";canvas.dataset.interiorProps=inside?.visual.root.userData.roomProps??"";canvas.dataset.interiorPropItems=String(inside?.visual.root.userData.roomPropItems??0);canvas.dataset.interiorPropChairs=String(inside?.visual.root.userData.roomPropChairs??0);canvas.dataset.interiorPropAtlas=inside?.visual.root.userData.roomPropAtlas??"";canvas.dataset.interiorContactCount=String(inside?.visual.root.userData.roomContactCount??0);canvas.dataset.interiorContactBatches=String(inside?.visual.root.userData.roomContactBatches??0);canvas.dataset.interiorContactLight=inside?.visual.root.userData.roomContactLight??"";canvas.dataset.interiorFixtureCount=String(inside?.visual.root.userData.roomFixtureCount??0);canvas.dataset.interiorFixtureSources=String(inside?.visual.root.userData.roomFixtureSources??0);canvas.dataset.interiorFixturePower=String(inside?.visual.root.userData.roomFixturePower??0);canvas.dataset.interiorContactDesk=inside?.visual.root.userData.roomContactDesk??"";canvas.dataset.interiorContactDeskTriangles=String(inside?.visual.root.userData.roomContactDeskTriangles??0);canvas.dataset.interiorContactDeskBatches=String(inside?.visual.root.userData.roomContactDeskBatches??0);canvas.dataset.interiorContactDeskScreen=inside?.visual.root.userData.roomContactDeskScreen??"";canvas.dataset.interiorRukza=inside?.visual.root.userData.roomRukza??"";canvas.dataset.interiorRukzaTriangles=String(inside?.visual.root.userData.roomRukzaTriangles??0);canvas.dataset.interiorRukzaBatches=String(inside?.visual.root.userData.roomRukzaBatches??0);canvas.dataset.interiorRukzaScreen=inside?.visual.root.userData.roomRukzaScreen??"";canvas.dataset.interiorKhotwa=inside?.visual.root.userData.roomKhotwa??"";canvas.dataset.interiorKhotwaTriangles=String(inside?.visual.root.userData.roomKhotwaTriangles??0);canvas.dataset.interiorKhotwaBatches=String(inside?.visual.root.userData.roomKhotwaBatches??0);canvas.dataset.interiorKhotwaLogo=inside?.visual.root.userData.roomKhotwaLogo??"";canvas.dataset.interiorCafe=inside?.visual.root.userData.roomCafe??"";canvas.dataset.interiorCafeTriangles=String(inside?.visual.root.userData.roomCafeTriangles??0);canvas.dataset.interiorCafeBatches=String(inside?.visual.root.userData.roomCafeBatches??0);canvas.dataset.interiorCafeScreen=inside?.visual.root.userData.roomCafeScreen??"";canvas.dataset.interiorNear=inside?interiorNear(x,z)??"":"";const crate=nearestCrate(x,z,destroyed);canvas.dataset.pedestrianClones=String(neighbours.length);canvas.dataset.residentCacheIds=neighbours.map(n=>n.path.id).join("|");canvas.dataset.residentCacheEvictions=String(residentCacheEvictions);canvas.dataset.residentWardrobes=String(characterSurface.stats().wardrobes);canvas.dataset.localResidentSlots=String(localResidents.length);const rows=visibleResidents();const residentNear=walking&&!inside&&!boatRide&&!arena.state.active?rows.filter(n=>Math.hypot(n.path.x-x,n.state.z-z)<3.2).sort((a,b)=>Math.hypot(a.path.x-x,a.state.z-z)-Math.hypot(b.path.x-x,b.state.z-z))[0]?.path.id??null:null;canvas.dataset.residentNear=residentNear??"";canvas.dataset.pedestrians=JSON.stringify(rows.map(n=>({id:n.path.id,x:n.path.x,z:Number(n.state.z.toFixed(2)),speed:Number(n.state.speed.toFixed(2)),yielding:n.state.yielding,motion:n.motion,representation:n.representation,variant:n.root.userData.residentVariant??null,cadence:n.cadence===null?null:Number(n.cadence.toFixed(3)),stature:n.stature})));canvas.dataset.playerMode=boatRide?(boatRide.kind==="swim"?"swimming":"boating"):walking?"walking":"driving";canvas.dataset.travelDistance=travelDistance.toFixed(3);canvas.dataset.travelEpoch=String(travelEpoch);canvas.dataset.playerX=x.toFixed(2);canvas.dataset.playerZ=z.toFixed(2);canvas.dataset.playerHeading=(walking?walkAngle:yaw).toFixed(4);canvas.dataset.groundY=heightAt(x,z).toFixed(2);canvas.dataset.jumpHeight=jumpY.toFixed(2);canvas.dataset.playerSpeed=motion.speed.toFixed(3);canvas.dataset.pathBlocked=String(motion.blocked);callbacks.onState({x,z,speed:motion.speed,renderScalePercent:pendingQualityReset?100:Math.min(100,Math.round(renderer.getPixelRatio()/qualityPixelRatio(highQuality)*100)),renderScaleTier:qualityTier,blocked:motion.blocked,heading:walking?walkAngle:yaw,jumpHeight:jumpY,travelDistance,travelEpoch,traffic:traffic.positions(reduced),near:inside||boatRide?null:nearestPlace(x,z)?.id??null,boating:Boolean(boatRide),swimming:boatRide?.kind==="swim",boatBoard:!inside&&!boatRide&&boatCanBoard(x,z,walking),boatDock:Boolean(boatRide&&(boatRide.kind==="swim"?swimCanReturn(boatRide.pose):boatCanDock(boatRide.pose))),boatDockDistance:boatRide?Math.hypot(x-(boatRide.kind==="swim"?swimSpawn.x:boatSpawn.x),z-(boatRide.kind==="swim"?swimSpawn.z:boatSpawn.z)):undefined,physicsZone:!inside&&!boatRide&&Math.hypot(x-11,z-83)<10.2,glitchActive:performance.now()<glitchUntil,residentNear,door:ordinary?{id:ordinary.id,kind:ordinary.kind,number:ordinary.number}:undefined,interior:inside?{id:inside.id,near:interiorNear(x,z),kind:inside.kind,light:inside.light}:undefined,walking,nearCrate:boatRide?null:crate?.id??null,canEnterCar:canEnter(),arena:{...arena.state},arenaRadar:makeArenaRadar({center:arenaSite,radius:arena.radius,maxRadius:arenaSite.radius,player:{x,z},heading:walking?walkAngle:yaw,pulseRadius:arenaRules.pulseRadius,state:arena.state,bots:arena.bots,pickups:arena.pickups})});}
 const waterProjection=new T.Vector3();let waterCameraSnaps=0,lastWaterCameraTime=0;
 function waterProjectionBounds(swim:boolean):WaterFrameBounds{
  camera.updateMatrixWorld(true);
  let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity,minZ=Infinity,maxZ=-Infinity;
  const c=Math.cos(yaw),s=Math.sin(yaw),width=swim?.53:1.13,length=swim?1.05:2.48;
  function project(px:number,py:number,pz:number){
   waterProjection.set(x+px*c+pz*s,py,z-px*s+pz*c).project(camera);
   minX=Math.min(minX,waterProjection.x);maxX=Math.max(maxX,waterProjection.x);minY=Math.min(minY,waterProjection.y);maxY=Math.max(maxY,waterProjection.y);minZ=Math.min(minZ,waterProjection.z);maxZ=Math.max(maxZ,waterProjection.z);
  }
  // Bounded proxy includes the entire hull/deck and the head, with margin
  // for the existing sub-15 cm wave displacement. No collision claim.
  for(const px of [-width,width])for(const pz of [-length,length]){project(px,swim?-.25:-.12,pz);project(px,swim?.45:.97,pz)}
  if(!swim)for(const px of [-.42,.42])for(const pz of [-.48,.48])project(px,2.34,pz);
  return {minX,maxX,minY,maxY,minZ,maxZ};
 }
 function setCamera(immediate=false){
  const y=heightAt(x,z),view=walking?walkAngle:yaw+carOrbit,dirX=Math.sin(view),dirZ=Math.cos(view);let followFov=54;let followRenderClear:((p:{x:number;y:number;z:number})=>boolean)|undefined;let renderWide=false;let waterArm=0;
  canvas.dataset.followPreset=followPreset;canvas.dataset.followZoom=followZoom.toFixed(3);canvas.dataset.cameraPitch=cameraPitch.toFixed(3);canvas.dataset.cameraYaw=view.toFixed(4);
  canvas.dataset.cameraMode=photoPose?"photo":inspect?"inspect":top?"aerial":"follow";
  if(boatRide){const swim=boatRide.kind==="swim",requested=(swim?(followPreset==="near"?4.6:followPreset==="wide"?10:7.2):(followPreset==="near"?6.8:followPreset==="wide"?15:10.8))*followZoom,d=waterCameraDistance(requested,camera.aspect,swim),angle=yaw+carOrbit;waterArm=d;camGoal.set(x+Math.sin(angle)*d,(swim?3.7:5.1)+cameraPitch*.25,z+Math.cos(angle)*d);look.set(x-Math.sin(angle)*1.1,swim?.18:.95,z-Math.cos(angle)*1.1);followFov=58;canvas.dataset.cameraMode=swim?"swim":"boat"}
  else if(inside){const request=interiorFollowRequest(followPreset,followZoom,cameraPitch),p=interiorCameraPoint(x+dirX*request.distance,request.height,z+dirZ*request.distance);camGoal.set(p.x,p.y,p.z);look.set(x-dirX*.7,1.35+jumpY*.45,z-dirZ*.7);followFov=request.fov;canvas.dataset.cameraMode="interior";canvas.dataset.interiorCameraRequested=request.distance.toFixed(2);canvas.dataset.interiorCameraArm=Math.hypot(p.x-x,p.z-z).toFixed(2);canvas.dataset.interiorCameraFov=String(request.fov)}
  else if(photoPose){
   const p=photoPose,carSubject=p.subject==="car"&&car.visible,tx=carSubject?parked.x:x,tz=carSubject?parked.z:z,ty=heightAt(tx,tz),angle=(carSubject?parked.yaw:view)+p.yaw*Math.PI/180;
   const anchor=carSubject?.8:walking?(p.fov<=27?1.58:1.3)+jumpY:1.05;
   const from={x:tx,y:ty+anchor+.2,z:tz},torso={x:tx,y:ty+anchor*.56,z:tz};
   const opts={parked:!carSubject&&walking&&car.visible?{...parked,bottom:heightAt(parked.x,parked.z)+.14}:undefined};
   const choice=chooseCityCameraFraming({x:tx,y:ty,z:tz,view:angle,distance:p.distance,height:p.height,walking:true,clear:(cx,cy,cz,wide)=>{
    const target={x:cx,y:cy,z:cz};return cameraQuery.clearLine(from,target,opts)&&(!wide||cameraQuery.clearLine(torso,target,opts))
   }});
   camGoal.set(choice.x,choice.y,choice.z);look.set(tx,ty+anchor,tz);
   if(camera.fov!==p.fov){camera.fov=p.fov;camera.updateProjectionMatrix()}
   canvas.dataset.photoFraming=choice.kind;canvas.dataset.photoConfirmed=String(choice.confirmed);canvas.dataset.photoArm=choice.arm.toFixed(2);
   renderer.toneMappingExposure=cityLightProfiles[lightMode].exposure*Math.pow(2,p.exposure);canvas.dataset.photoExposure=String(p.exposure);canvas.dataset.renderExposure=renderer.toneMappingExposure.toFixed(3);canvas.dataset.photoHeight=String(p.height);canvas.dataset.photoYaw=String(p.yaw);canvas.dataset.photoSubject=p.subject;canvas.dataset.photoFov=String(p.fov);
  }
  else if(inspect){const ox=walking?parked.x:x,oz=walking?parked.z:z,oy=heightAt(ox,oz),inward=ox>2?-1:ox<-2?1:1;camGoal.set(ox+inward*7.3,oy+4.6,oz+5.7);look.set(ox,oy+.85,oz)}
  else if(top){camGoal.set(centerX,430,188);look.set(centerX,0,centerZ)}
  else{
   // A gradually wider third-person framing at the atelier keeps the full
   // facade visible on arrival. No camera-mode switch or movement change.
   const studioFocus=walking?Math.max(0,1-Math.min(Math.hypot(x-studioSite.bay.x,z-studioSite.bay.z),Math.hypot(x-librarySite.bay.x,z-librarySite.bay.z),Math.hypot(x-academySite.bay.x,z-academySite.bay.z),Math.hypot(x-projectArchiveSite.bay.x,z-projectArchiveSite.bay.z),Math.hypot(x-servicesWorkshopSite.bay.x,z-servicesWorkshopSite.bay.z))/7):0;
   const constrainedFocus=walking?Math.max(0,1-Math.min(Math.hypot(x-academySite.bay.x,z-academySite.bay.z),Math.hypot(x-projectArchiveSite.bay.x,z-projectArchiveSite.bay.z),Math.hypot(x-servicesWorkshopSite.bay.x,z-servicesWorkshopSite.bay.z))/7):0;
   const requested=followCameraRequest(followPreset,walking,studioFocus,constrainedFocus,cameraPitch,jumpY,followZoom),dist=requested.distance,height=requested.height;
   look.set(x-dirX*requested.ahead,y+requested.lookHeight,z-dirZ*requested.ahead);
   canvas.dataset.followRequestedArm=dist.toFixed(2);canvas.dataset.followRequestedHeight=height.toFixed(2);
   const opts={parked:walking&&car.visible?{...parked,bottom:heightAt(parked.x,parked.z)+.14}:undefined};
   const from={x,y:y+1.65+jumpY,z},torso={x,y:y+.82+jumpY,z};
   const clear=(cx:number,cy:number,cz:number,wide:boolean)=>{
    const target={x:cx,y:cy,z:cz};
    return followCameraQuery.clearLine(from,target,opts)&&(!wide||followCameraQuery.clearLine(torso,target,opts));
   };
   const old=framingCache,canReuse=old&&old.preset===followPreset&&Math.hypot(old.x-x,old.z-z)<.10&&Math.abs(old.y-y)<.07&&Math.abs(old.view-view)<.025&&Math.abs(old.pitch-cameraPitch)<.04&&Math.abs(old.zoom-followZoom)<.003&&Math.abs(old.jump-jumpY)<.08&&old.walking===walking&&old.parkedX===parked.x&&old.parkedZ===parked.z&&old.carVisible===car.visible;
   const choice=canReuse?old.result:chooseCityCameraFraming({x,y,z,view,distance:dist,height,walking,clear});
   if(!canReuse)framingCache={preset:followPreset,x,y,z,view,pitch:cameraPitch,zoom:followZoom,jump:jumpY,walking,parkedX:parked.x,parkedZ:parked.z,carVisible:car.visible,result:choice};
   // When all candidates fail, use the last nearby verified safe pose only
   // if its ray remains clear. Otherwise accept finite unresolved fallback.
   const retained=Boolean(!choice.confirmed&&old?.result.confirmed&&Math.hypot(old.result.x-x,old.result.z-z)<dist*1.4&&clear(old.result.x,old.result.y,old.result.z,false));
   if(retained&&old)camGoal.set(old.result.x,old.result.y,old.result.z);
   else camGoal.set(choice.x,choice.y,choice.z);
   canvas.dataset.cameraRetainedSafe=String(retained);
   canvas.dataset.followActualHeight=(camGoal.y-y).toFixed(2);
   const followArm=Math.hypot(camGoal.x-x,camGoal.z-z);followFov=academyFollowFov(followArm,constrainedFocus);
   canvas.dataset.cameraFraming=choice.kind;canvas.dataset.cameraChecks=String(canReuse?0:choice.checks);canvas.dataset.cameraArm=followArm.toFixed(2);
   canvas.dataset.cameraWide=String(choice.wide);canvas.dataset.cameraConfirmed=String(choice.confirmed);
   renderWide=choice.wide&&!retained;
   followRenderClear=p=>clear(p.x,p.y,p.z,renderWide);

  }
  if(!photoPose){
   // The world has a shared ambient/sun rig. Reduce exposure only while
   // a room's real fixture is off; the outside scene and photo mode retain
   // their own settings. Keep enough ambient visibility for navigation.
   const roomExposure=inside&&!inside.light?.62:1;
   renderer.toneMappingExposure=cityLightProfiles[lightMode].exposure*roomExposure;
   canvas.dataset.renderExposure=renderer.toneMappingExposure.toFixed(3);
   canvas.dataset.interiorExposure=inside?roomExposure.toFixed(2):"";
  }if(!photoPose&&camera.fov!==followFov){camera.fov=followFov;camera.updateProjectionMatrix()}if(!photoPose)canvas.dataset.followFov=String(followFov);
  if(scene.fog instanceof T.Fog){scene.fog.near=(top?450:highQuality?125:85)*weatherVisibility(weatherMode);scene.fog.far=(top?1100:highQuality?395:240)*weatherVisibility(weatherMode)}const waterTime=boatRide?performance.now():0;
  const response=boatRide?waterCameraResponse(lastWaterCameraTime?waterTime-lastWaterCameraTime:1000/60):{camera:.19,look:.21};
  lastWaterCameraTime=waterTime;
  if(immediate){camera.position.copy(camGoal);lookSmooth.copy(look)}else{camera.position.lerp(camGoal,response.camera);lookSmooth.lerp(look,response.look)}
  if(followRenderClear){
   const guard=guardCameraBlend(camera.position,camGoal,walking?3.5:5,lookSmooth.distanceTo(look),followRenderClear);
   if(guard.kind==="snap-lag"||guard.kind==="snap-obstacle"){camera.position.copy(camGoal);lookSmooth.copy(look);cameraGuardSnaps++}
   canvas.dataset.cameraRenderGuard=guard.kind;canvas.dataset.cameraRenderClear=String(guard.safe);canvas.dataset.cameraRenderWide=String(renderWide);
   canvas.dataset.cameraRenderArm=Math.hypot(camera.position.x-x,camera.position.z-z).toFixed(2);canvas.dataset.cameraRenderHeight=(camera.position.y-y).toFixed(2);
   canvas.dataset.cameraGuardSnaps=String(cameraGuardSnaps);
  }else{canvas.dataset.cameraRenderGuard="";canvas.dataset.cameraRenderClear="";canvas.dataset.cameraRenderWide=""}
  camera.lookAt(lookSmooth);
  if(boatRide){
   const swim=boatRide.kind==="swim";
   let bounds=waterProjectionBounds(swim);
   const guard=waterFrameGuard(bounds,camera.position.distanceTo(camGoal),lookSmooth.distanceTo(look),waterArm);
   if(guard!=="smooth"){
    camera.position.copy(camGoal);lookSmooth.copy(look);camera.lookAt(lookSmooth);bounds=waterProjectionBounds(swim);waterCameraSnaps++;
   }
   canvas.dataset.waterCameraBounds=JSON.stringify(Object.fromEntries(Object.entries(bounds).map(([k,v])=>[k,+v.toFixed(4)])));
   canvas.dataset.waterCameraFit=String(waterFrameFits(bounds));canvas.dataset.waterCameraGuard=guard;canvas.dataset.waterCameraSnaps=String(waterCameraSnaps);canvas.dataset.waterCameraArm=waterArm.toFixed(2);
  }else if(canvas.dataset.waterCameraFit!==""){
   canvas.dataset.waterCameraBounds="";canvas.dataset.waterCameraFit="";canvas.dataset.waterCameraGuard="";canvas.dataset.waterCameraArm="";
  }
 }
 let visibilityX=Infinity,visibilityZ=Infinity,visibilityMode="",visibilityCount=0;
 function gpuReady(){
  // Zero-timeout fence polling is nonblocking; keep the newest simulation
  // state while a slow software GPU finishes the previous frame.
  if(!software||!fenceGl||!renderFence)return true;
  const status=fenceGl.clientWaitSync(renderFence,0,0);
  if(status===fenceGl.TIMEOUT_EXPIRED&&performance.now()-fenceIssuedAt<2000){canvas.dataset.gpuFrameSkips=String(++skippedGpuFrames);return false}
  if(status===fenceGl.TIMEOUT_EXPIRED)canvas.dataset.gpuFenceTimeouts=String(++gpuFenceTimeouts);
  fenceGl.deleteSync(renderFence);renderFence=null;return true;
 }
 let lastCharacterShadowKey="",lastCharacterShadowAt=-Infinity,lastWorldVisualTime=0;
 function updateCanalReflections(){const enabled=highQuality&&!inside&&!top&&Number.isFinite(camera.position.x)&&Number.isFinite(camera.position.z),px=camera.position.x,pz=camera.position.z;if(enabled===reflectOn&&Math.hypot(px-reflectX,pz-reflectZ)<3)return;reflectX=px;reflectZ=pz;reflectOn=enabled;let total=0;for(const layer of canalReflectors){const boxes=enabled?selectCanalReflectionBoxes(layer.boxes,{x:px,z:pz},layer.z):[];const key=boxes.map(v=>v.id).join("|");if(key!==layer.key){layer.key=key;layer.water.setReflectors(boxes)}total+=boxes.length}canvas.dataset.canalReflectionMode=total?"bounded-building-rays":"sky-only";canvas.dataset.canalReflectionBoxes=String(total);}
 function draw(){
  const prepareStart=performance.now();applyPendingViewport();
  seaTourMarker.visible=Boolean(seaTourTarget&&boatRide?.kind==="boat"&&!photoPose);
  const seaTarget=seaTourMarker.visible?JSON.stringify(seaTourTarget):"null";if(canvas.dataset.seaTourTarget!==seaTarget)canvas.dataset.seaTourTarget=seaTarget;

  // Resizing clears the drawing buffer. Apply the queued ratio only inside
  // the actual draw task immediately before repainting, not after rendering.
  // A photo or paused view can hold the last valid image until play resumes.
  if(pendingQualityReset){
   const baseline=qualityPixelRatio(highQuality);
   if(Math.abs(renderer.getPixelRatio()-baseline)>.001)renderer.setPixelRatio(baseline);
   pendingQualityReset=false;shadowDirty=true;
  }
  if(pendingScale&&!photoPose&&!paused&&!top&&!inspect){
   renderer.setPixelRatio(Math.min(qualityPixelRatio(highQuality),pendingScale.ratio));shadowDirty=true;scaleAdjustments++;canvas.dataset.renderScaleReason=pendingScale.reason;pendingScale=null;
  }
  practiceVisual.update(pushBodies,practiceProps,performance.now()/1000,reduced||Boolean(photoPose)||paused);boatClock=advanceWaterClock(boatClock,prepareStart,!reduced&&!photoPose&&!paused&&!top);
  const atHelm=boatRide?.kind==="boat";const boatFx=boatVisual.update(atHelm?boatRide!.pose:boatSpawn,boatClock.seconds,atHelm,reduced,Boolean(photoPose)||paused||top,helmSteer);
  if(atHelm)alignHelmOperator(person,boatVisual.root);
  canvas.dataset.boatHelmSteering=(atHelm?helmSteer:0).toFixed(3);canvas.dataset.boatHelmPhase=boatClock.seconds.toFixed(3);
  canvas.dataset.boatWakeVisible=String(boatFx.wakeVisible);canvas.dataset.boatWakeStatic=String(boatFx.staticWake);canvas.dataset.boatWakeReverse=String(boatFx.reverseWake);canvas.dataset.boatWakeYaw=boatFx.wakeYaw.toFixed(4);canvas.dataset.boatWakePhase=boatFx.wakePhase.toFixed(3);canvas.dataset.boatWakeOffset=boatFx.wakeOffset.toFixed(2);const wakeStrength=swimWake.update(boatRide?.kind==="swim"?boatRide.pose:null,performance.now()/1000,reduced||Boolean(photoPose)||paused);canvas.dataset.swimWakeStrength=wakeStrength.toFixed(3);setCamera();updateCanalReflections();prepareNeighbours?.();prepareLocalResidents();
  if(residentConversationId||lastResidentConversationId){
   const rows=visibleResidents();let facing:unknown=null;
   for(const row of rows)if(row.path.id===residentConversationId||row.path.id===lastResidentConversationId){const engaged=row.path.id===residentConversationId;row.root.rotation.y=pedestrianFacingYaw(row.path,row.state,{x,z},engaged);if(engaged)facing={id:row.path.id,x:row.path.x,z:row.state.z,yaw:row.root.rotation.y,playerX:x,playerZ:z}}
   if(residentConversationId&&residentConversationId!==lastResidentConversationId){const n=neighbours.find(v=>v.path.id===residentConversationId&&v.root.visible);if(n){n.gazeRig?.restore();n.walk?.stop();n.idle?.reset().play();n.mixer.update(0);n.motion="Idle"}const local=localResidents.find(v=>v.path?.id===residentConversationId);local?.visual.animate(0,0)}
   canvas.dataset.residentTalkFacing=JSON.stringify(facing);lastResidentConversationId=residentConversationId;
  }
  const activeResidentIds=new Set(visibleResidents().map(r=>r.path.id));
  for(const id of residentGlances.keys())if(!activeResidentIds.has(id))residentGlances.delete(id);
  const glances:{id:string;degrees:number;representation:string}[]=[];
  if(reduced)residentGlances.clear();
  for(const n of neighbours)if(n.root.visible){
   const angle=reduced||residentConversationId===n.path.id?0:residentGlances.get(n.path.id)??0;
   n.gazeRig?.apply({...neutralAvatarPresence(n.root.rotation.y),headYaw:angle});
   glances.push({id:n.path.id,degrees:Number((n.gazeRig?angle*180/Math.PI:0).toFixed(2)),representation:"hd"});
  }
  for(const n of localResidents)if(n.path&&n.visual.root.visible){
   const angle=reduced||residentConversationId===n.path.id?0:residentGlances.get(n.path.id)??0,applied=n.visual.look(angle);
   glances.push({id:n.path.id,degrees:Number((applied?angle*180/Math.PI:0).toFixed(2)),representation:"local"});
  }
  canvas.dataset.residentGlances=JSON.stringify(glances);
  if(walking&&!boatRide){const sample=JSON.stringify({x,z,dx:walkStepX,dz:walkStepZ,yaw:person.rotation.y,view:walkAngle,speed:motion.speed});if(canvas.dataset.walkSample!==sample)canvas.dataset.walkSample=sample}else if(canvas.dataset.walkSample)delete canvas.dataset.walkSample;
  // A short render-only greeting can animate while the modal pauses gameplay.
  // There is never an extra simulation step or an NPC position change.
  if(greetingId&&(reduced||!greetingViewport.matches||!paused||photoPose||greetingId!==residentConversationId))clearResidentGreeting();
  if(greetingId){
   lastGreetingDraw=performance.now();greetingClock=advanceResidentGreeting(greetingClock,lastGreetingDraw);
   const pose=residentGreetingPose(greetingClock.elapsed);
   const hd=neighbours.find(n=>n.path.id===greetingId&&n.root.visible);
   const local=localResidents.find(n=>n.path?.id===greetingId&&n.visual.root.visible);
   const rotation=hd?hd.greetingRig?.apply(pose):local?.visual.greet(pose);
   if(hd&&rotation&&rotation.upper>.001)shadowDirty=true;
   if(greetingClock.elapsed>=RESIDENT_GREETING_DURATION)clearResidentGreeting();
   else canvas.dataset.residentGreeting=JSON.stringify({id:greetingId,representation:hd?"hd":"local",elapsed:greetingClock.elapsed,upper:rotation?.upper??0,lower:rotation?.lower??0});
  }else if(canvas.dataset.residentGreeting!=="null")canvas.dataset.residentGreeting="null";
  refreshHDProps();updateFoliageOcclusion();refreshRoadsterVisual();recordSteering();recordRoadsterLighting();
  const residentsForFrame=visibleResidents();
  const shade=contacts.update({person:{x,z,yaw,visible:person.visible&&walking,ground:Math.hypot(x-arenaSite.x,z-arenaSite.z)<=arenaSite.radius?{y:.187,slopeX:0,slopeZ:0}:undefined},car:{x:car.position.x,z:car.position.z,yaw:car.rotation.y,visible:car.visible,ground:Math.hypot(car.position.x-arenaSite.x,car.position.z-arenaSite.z)<=arenaSite.radius?{y:.187,slopeX:0,slopeZ:0}:undefined},
   residents:residentsForFrame.map(n=>({x:n.path.x,z:n.state.z,visible:true,yaw:n.root.rotation.y})),
   jump:jumpY,high:highQuality,night:lightMode==="night",top});
  canvas.dataset.contactShadowCount=String(shade.visible);canvas.dataset.contactPlayerOpacity=shade.playerOpacity.toFixed(3);canvas.dataset.contactCarOpacity=shade.carOpacity.toFixed(3);
  canvas.dataset.contactCarX=car.position.x.toFixed(2);canvas.dataset.contactCarZ=car.position.z.toFixed(2);traffic.quality(highQuality,x,z);canvas.dataset.trafficModels=traffic.loaded();canvas.dataset.trafficModelLoads=JSON.stringify(traffic.loadState());const trafficForFrame=traffic.visuals();canvas.dataset.trafficVisuals=JSON.stringify(trafficForFrame);canvas.dataset.trafficContacts=JSON.stringify(trafficContacts.update(trafficForFrame,{x,z},highQuality,lightMode==="night",top||Boolean(inside)));canvas.dataset.localAvatarPose=[...arms,...legs].map(p=>p.rotation.x.toFixed(3)).join(",");canvas.dataset.localAvatarJoints=[...elbows,...knees].map(p=>p.rotation.x.toFixed(3)).join(",");landmarks.update(x,z,highQuality,top);canvas.dataset.showcaseModels=landmarks.loaded();canvas.dataset.showcaseModelLoads=JSON.stringify(landmarks.loadState());const time=performance.now();if(!paused||lastWorldVisualTime===0)lastWorldVisualTime=time;const ambientTime=paused?lastWorldVisualTime:time;updateAnchoredBoats(time,x,z,reduced,Boolean(photoPose)||paused,top);const docentState=docents.update(x,z,time,reduced,Boolean(photoPose)||paused,top,highQuality);canvas.dataset.hostVisible=String(docentState.visible);canvas.dataset.hostDetailVisible=String(docentState.detailVisible);canvas.dataset.hostDetailTriangles=String(docentState.detailTriangles);canvas.dataset.hostDetailBuilt=String(docentState.detailBuilt);canvas.dataset.hostAnimated=String(docentState.animated);canvas.dataset.hostMotionPhase=docentState.phase.toFixed(3);canvas.dataset.hostMotionId=docentState.nearest;canvas.dataset.hostMotionY=docentState.height.toFixed(3);canvas.dataset.hostMotionYaw=docentState.yaw.toFixed(3);
  if(openExhibit&&(!walking||nearestPlace(x,z,CITY_EXHIBIT_RANGE)?.id!==openExhibit||arena.state.status!=="idle"))openExhibit=null;
  for(const [id,exhibit] of exhibits){if(!paused)exhibit.step(openExhibit===id,reduced);canvas.dataset["exhibit"+id.charAt(0).toUpperCase()+id.slice(1)]=exhibit.fraction().toFixed(3)}canvas.dataset.exhibitOpen=openExhibit??"none";
  const rainDrops=rain.update(x,heightAt(x,z),z,ambientTime,weatherMode==="rain"&&!top&&!inside,reduced||Boolean(photoPose),highQuality);canvas.dataset.weatherDrops=String(rainDrops);canvas.dataset.weatherPhase=rain.phase().toFixed(3);const birds=coastalBirds.update({x,z,night:lightMode==="night",top,seconds:ambientTime/1000,freeze:reduced||Boolean(photoPose)||paused});canvas.dataset.coastalBirdCount=String(birds);canvas.dataset.coastalBirdPhase=coastalBirds.phase().toFixed(3);waterClock=advanceWaterClock(waterClock,time,!reduced&&!photoPose&&!paused&&!top);for(const water of waterSurfaces)water.update(waterClock.seconds);canvas.dataset.waterPhase=waterClock.seconds.toFixed(3);
  // Only sample on frames already requested by the world. The same visual
  // clock freezes during photo/pause; primary pose and movement still own limbs.
  const idle=cityIdlePose(waterClock.seconds,!reduced&&walking&&!boatRide&&!top&&person.visible&&localAvatar.root.visible&&Math.abs(motion.speed)<.12&&jumpY<=.001);
  const attentionVisible=!reduced&&walking&&!boatRide&&!inside&&!top&&person.visible;
  const gaze=attentionVisible?playerAttention:NEUTRAL_PLAYER_ATTENTION;
  localTorso.scale.z=idleTorsoDepth*(1+idle.breath);localPortrait.rotation.y=idleHeadYaw+idle.look*(1-Math.min(1,Math.abs(gaze.yaw)/.15))+gaze.yaw;localPortrait.rotation.z=idleHeadTilt+idle.tilt;
  const localGaze=localAvatar.root.visible&&person.visible;
  const appliedGaze=attentionVisible?(localGaze?localPortrait.rotation.y-idleHeadYaw:presenceRig?.headAngle()??0):0;
  const attentionState=JSON.stringify({target:gaze.target,degrees:+(gaze.yaw*180/Math.PI).toFixed(2),appliedDegrees:+(appliedGaze*180/Math.PI).toFixed(2),representation:localGaze?"local":realAvatarRoot?.visible?"hd":"fallback"});
  if(canvas.dataset.playerAttention!==attentionState)canvas.dataset.playerAttention=attentionState;
  canvas.dataset.localIdlePose=[idle.breath,idle.look,idle.tilt].map(v=>v.toFixed(4)).join(",");
  const awning=cafeTerrace.updateWind(waterClock.seconds,cafeAwningWind(weatherMode,reduced),!inside&&!top&&Math.hypot(x-11,z)<52);
  canvas.dataset.cafeAwningWind=awning.active?"active":"still";canvas.dataset.cafeAwningPhase=awning.phase.toFixed(3);canvas.dataset.cafeAwningStrength=awning.strength.toFixed(2);canvas.dataset.cafeAwningMax=awning.max.toFixed(5);canvas.dataset.cafeAwningSample=awning.sample.toFixed(5);canvas.dataset.cafeAwningMoved=String(awning.moved);canvas.dataset.cafeAwningVertices=String(awning.vertices);canvas.dataset.cafeAwningAnchor=awning.anchors.toFixed(6);
  palmWindTime.value=waterClock.seconds;palmWindStrength.value=palmWindAmplitude(weatherMode,reduced);
  let activePalms=0,maxPalmAngle=0,samplePalm="";
  for(const slot of detailedProps){const foliage=slot.foliage;if(slot.kind!=="palm"||!foliage||!slot.model?.visible)continue;
   const w=palmCrownWind(palmWindTime.value,slot.x,slot.z,palmWindStrength.value);
   foliage.node.rotation.x=foliage.restX+w.x;foliage.node.rotation.z=foliage.restZ+w.z;
   activePalms++;maxPalmAngle=Math.max(maxPalmAngle,Math.abs(w.x),Math.abs(w.z));if(!samplePalm)samplePalm=slot.z.toFixed(1)+":"+w.x.toFixed(4)+":"+w.z.toFixed(4);
  }
  canvas.dataset.palmWindTime=palmWindTime.value.toFixed(3);canvas.dataset.palmWindStrength=palmWindStrength.value.toFixed(3);canvas.dataset.palmWindCrownCount=String(activePalms);canvas.dataset.palmWindMax=maxPalmAngle.toFixed(4);canvas.dataset.palmWindSample=samplePalm;
if(!reduced){for(const marker of fragmentMeshes.values())if(marker.visible)marker.rotation.y=ambientTime*.0011}
  const detailRange=highQuality?120:80;const visibilityKey=String(highQuality)+":"+String(top);
  if(visibilityMode!==visibilityKey||Math.hypot(visibilityX-x,visibilityZ-z)>=1.5){
   visibilityX=x;visibilityZ=z;visibilityMode=visibilityKey;visibilityCount++;const urbanVisibility=urban.setVisibility(x,z,highQuality,top);canvas.dataset.urbanVisibleTriangles=String(urbanVisibility.visibleTriangles);canvas.dataset.urbanVisibleBatches=String(urbanVisibility.visibleBatches);
   const reveal=highQuality?112:82;const nearKeys=new Set<string>();for(const tile of architecture.tiles){tile.visible=!top&&Math.hypot(tile.userData.centerX-x,tile.userData.centerZ-z)<reveal;if(tile.visible)nearKeys.add(tile.name.split(" / ")[1])}
   for(const tile of distant.tiles)tile.visible=!nearKeys.has(tile.userData.cellKey);canvas.dataset.detailTiles=String(nearKeys.size);canvas.dataset.visibilityRefreshes=String(visibilityCount);canvas.dataset.wallServiceVisible=String(wallServices.visibleCount());
   market.group.visible=!top&&Math.hypot(marketView.x-x,marketView.z-z)<(highQuality?95:75);canvas.dataset.marketVisible=market.group.visible?"yes":"no";
   const gardenDetail=!top&&Math.hypot(x-134,z-155)<(highQuality?58:42);garden.showCanopy(gardenDetail);canvas.dataset.gardenDetailVisible=gardenDetail?"yes":"no";
   for(const group of kioskGroups)group.visible=top||Math.hypot(group.position.x-x,group.position.z-z)<detailRange;
  }
  const contactVisible=String(top||inside?0:facadeContact.visibleCells());if(canvas.dataset.facadeContactVisible!==contactVisible)canvas.dataset.facadeContactVisible=contactVisible;
  for(const [id,g] of fragmentMeshes)g.visible=!collected.has(id)&&(top||Math.hypot(g.position.x-x,g.position.z-z)<detailRange);
  for(const [id,g] of crateMeshes)g.visible=!destroyed.has(id)&&(top||Math.hypot(g.position.x-x,g.position.z-z)<detailRange);
  const labelSubject=inspect&&walking?parked:{x,z};let labelVisible=0;const labelHidden:string[]=[];
  const nearbyStation=walking&&!inspect&&!top&&!photoPose?nearestPlace(x,z):null;
  for(const l of floatingLabels)if(l.group.visible){
   const near=nearbyStation&&l.id==="project-"+nearbyStation.id&&Math.hypot(x-l.group.position.x,z-l.group.position.z)<5.5;
   // The landmark's physical sign/display and the interaction HUD identify
   // the station at close range; avoid duplicating them with a billboard.
   const decision=near?"near-station":cityFloatingLabel(camera.position,labelSubject,l.group.position,l.sprite.scale.x,walking&&!inspect?.72:1.85,top,Boolean(photoPose));
   l.sprite.visible=decision==="show";if(l.sprite.visible)labelVisible++;else labelHidden.push(l.id+":"+decision);
  }
  const labelKey=labelHidden.join(",");if(canvas.dataset.floatingLabelsHidden!==labelKey)canvas.dataset.floatingLabelsHidden=labelKey;
  const labelCount=String(labelVisible);if(canvas.dataset.floatingLabelsVisible!==labelCount)canvas.dataset.floatingLabelsVisible=labelCount;


  // Refresh the actual skinned silhouettes when nearby bodies move, not just
  // when the player traverses two metres. This is bounded independently of
  // input. Software rendering keeps the previous static-map cadence and
  // lightweight resident contact shading to avoid repeated slow skin passes.
  const shadowKey=highQuality?[person.visible&&walking?[(x*4).toFixed(0),(z*4).toFixed(0),(walkAngle*8).toFixed(0),(jumpY*8).toFixed(0),motion.speed>.12?Math.floor(time/220):0].join(":"):"hidden",...residentsForFrame.filter(n=>n.representation==="hd").map(n=>[n.path.id,(n.state.z*4).toFixed(0),(n.root.rotation.y*8).toFixed(0),n.state.speed>.085?Math.floor(time/220):0].join(":"))].join("|"):"";
  const animatedShadow=highQuality&&!software&&shadowKey!==lastCharacterShadowKey&&time-lastCharacterShadowAt>=180;
  let shadowRefresh=false;if(highQuality&&(shadowDirty||Math.hypot(x-shadowX,z-shadowZ)>1.9||animatedShadow)){shadowRefresh=true;shadowDirty=false;lastCharacterShadowAt=time;lastCharacterShadowKey=shadowKey;shadowX=x;shadowZ=z;sun.target.position.set(x,heightAt(x,z),z);sun.position.set(x+lightDirection.x*70,heightAt(x,z)+lightDirection.y*70,z+lightDirection.z*70);sun.target.updateMatrixWorld();renderer.shadowMap.needsUpdate=true}
  const start=performance.now();canvas.dataset.prepareMs=(start-prepareStart).toFixed(2);
  const routeWasVisible=routeDots.visible,routeEndWasVisible=routeEnd.visible;
  if(photoPose){routeDots.visible=false;routeEnd.visible=false}
  // Isolate the actual room render from distant exterior geometry without
  // modifying the scene's local simulation or existing visibility states.
  if(inside)shareRoomRenderLayer(person);
  canvas.dataset.roomRenderLayer=String(setCityRoomCameraLayer(camera,Boolean(inside)));
  const localLamp=streetNearLight.update(x,z,lightMode,highQuality&&!inside&&!top);
  canvas.dataset.streetNearLightCount=String(localLamp.count);canvas.dataset.streetNearLightPower=localLamp.power.toFixed(2);canvas.dataset.streetNearLightPositions=JSON.stringify(localLamp.positions);canvas.dataset.streetNearLightShadows=String(localLamp.shadows);
  const grip=atHelm?(realAvatarRoot?.visible?realHelmGrip:avatarRoot?.visible?modelHelmGrip:localHelmGrip):null;
  if(grip){
   const errors=grip.apply(boatVisual.wheel);
   const playerRelative=boatVisual.root.worldToLocal(person.getWorldPosition(new T.Vector3()));
   const hullRelative=boatVisual.root.quaternion.clone().invert().multiply(person.quaternion);
   canvas.dataset.boatHelmGrip=JSON.stringify({representation:realAvatarRoot?.visible?"real":avatarRoot?.visible?"model":"local",errors:errors.map(e=>+e.toFixed(4)),anchor:playerRelative.toArray().map(e=>+e.toFixed(4)),orientation:hullRelative.toArray().map(e=>+e.toFixed(4)),pitch:+boatVisual.root.rotation.x.toFixed(4),roll:+boatVisual.root.rotation.z.toFixed(4),wheel:+boatVisual.wheel.rotation.z.toFixed(4)});
  }else canvas.dataset.boatHelmGrip="null";
  try{renderer.render(scene,camera)}finally{grip?.restore()}
  if(software&&fenceGl){if(renderFence)fenceGl.deleteSync(renderFence);renderFence=fenceGl.fenceSync(fenceGl.SYNC_GPU_COMMANDS_COMPLETE,0);fenceIssuedAt=performance.now();if(renderFence)fenceGl.flush()}
  if(photoPose){routeDots.visible=routeWasVisible;routeEnd.visible=routeEndWasVisible}
  const cost=performance.now()-start;renderMsAverage=drawSamples===0?cost:renderMsAverage*.93+cost*.07;drawSamples++;
  canvas.dataset.renderCount=String(drawSamples);canvas.dataset.drawCalls=String(renderer.info.render.calls);canvas.dataset.triangles=String(renderer.info.render.triangles);canvas.dataset.shadowRefresh=shadowRefresh?"yes":"no";canvas.dataset.shadowResolution=highQuality?String(sun.shadow.mapSize.x):"off";canvas.dataset.characterShadowCount=highQuality?String((software?0:residentsForFrame.filter(n=>n.representation==="hd").length)+(person.visible&&walking?1:0)):"0";canvas.dataset.renderMs=cost.toFixed(2);canvas.dataset.renderMeanMs=renderMsAverage.toFixed(2);canvas.dataset.pixelRatio=renderer.getPixelRatio().toFixed(2);
  // Use actual consecutive movement frames, not idle gaps, for a modest
  // adaptive rendering-buffer reduction at the selected quality tier.
  const ratio=renderer.getPixelRatio(),cap=qualityPixelRatio(highQuality);
  const adaptive=sampleRenderScale(scaleState,{now:prepareStart,cpuMs:cost,moving:Math.abs(motion.speed)>.4&&!top&&!photoPose&&!inspect&&!paused,ratio,cap,floor:software?(qualityTier==="lite"?.57:.65):(highQuality?.80:.70),software});scaleState=adaptive.state;
  canvas.dataset.renderIntervalMs=adaptive.interval.toFixed(1);
  if(adaptive.reason!=="unchanged"){pendingScale={ratio:adaptive.ratio,reason:adaptive.reason};requestRender();}
  canvas.dataset.renderScaleTarget=(pendingScale?.ratio??ratio).toFixed(2);
  canvas.dataset.renderScaleAdjustments=String(scaleAdjustments);

 }
 function recordEnvironmentLoads(){
  const states=environmentLoads.snapshot(),installed=(["road","sand","stone","concrete"] as const).filter(k=>states[k].phase==="ready").length;
  canvas.dataset.hdEnvironmentLoads=JSON.stringify(states);canvas.dataset.pbrMaterials=String(installed);
  canvas.dataset.environmentAssets=Object.values(states).some(v=>v.phase==="loading")?"loading":states.sky.phase==="ready"?"ready":installed?"partial":states.sky.attempts?"fallback":"local";
  recordSurfaceSources();
 }
 function loadHDMaterials(){
  if(!highQuality||disposed||navigator.onLine===false)return;
  const load=(name:string,normal=false)=>new T.TextureLoader().loadAsync("/models/environment/"+name+".webp").then(tex=>{tex.colorSpace=normal?T.NoColorSpace:T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),8);return tex});
  // Sky and the four texture pairs are independent optional upgrades.
  // A failed HDR cannot block a successful road, sand or masonry pair.
  if(environmentLoads.start("sky",true)){
   recordEnvironmentLoads();void (async()=>{
    try{const {RGBELoader}=await import("three/addons/loaders/RGBELoader.js");const tex=await new RGBELoader().loadAsync("/models/environment/coastal-sky.hdr");
     if(disposed){tex.dispose();return}tex.mapping=T.EquirectangularReflectionMapping;hdrSky=tex;surfaceTextures.push(tex);environmentLoads.ready("sky");applyLightEnvironment();
    }catch{if(!disposed)environmentLoads.fail("sky")}finally{if(!disposed){recordEnvironmentLoads();requestRender()}}
   })();
  }
  const pairs=[["road",roadMat],["sand",beachMat],["stone",architecture.materials.stone],["concrete",architecture.materials.concrete]] as const;
  for(const [key,material] of pairs){
   if(!environmentLoads.start(key,true))continue;recordEnvironmentLoads();
   void (async()=>{
    try{
     const maps=await Promise.allSettled([load(key+"-albedo"),load(key+"-normal",true)]);
     if(disposed||maps.some(m=>m.status!=="fulfilled")){
      for(const m of maps)if(m.status==="fulfilled")m.value.dispose();
      if(!disposed)environmentLoads.fail(key);return
     }
     const [albedo,normal]=maps.map(m=>(m as PromiseFulfilledResult<T.Texture>).value);
     const previous=material.map,prevNormal=material.normalMap,repeat=previous?.repeat??new T.Vector2(1,1);albedo.repeat.copy(repeat);normal.repeat.copy(repeat);
     surfaceTextures.push(albedo,normal);material.userData.hdMap=albedo;material.userData.hdNormal=normal;material.userData.liteMap=previous;material.userData.liteNormal=prevNormal;material.normalScale.set(.56,.56);
     environmentLoads.ready(key);if(highQuality){material.map=albedo;material.normalMap=normal;material.needsUpdate=true}shadowDirty=true;
    }catch{if(!disposed)environmentLoads.fail(key)}finally{if(!disposed){recordEnvironmentLoads();requestRender()}}
   })();
  }
 }
 let lastPropView:CityPropView|null=null,previousSelected:ReadonlySet<typeof detailedProps[number]>=new Set(),propRefreshCount=0;
 function recordPropLoads(){canvas.dataset.hdPropLoads=JSON.stringify(propLoads.snapshot())}
 function recordMainLoads(){canvas.dataset.mainModelLoads=JSON.stringify(mainLoads.snapshot())}
 function recordResidentLoads(){canvas.dataset.residentModelLoad=JSON.stringify(residentLoads.snapshot())}
 function recordCoastalLoads(){canvas.dataset.coastalFinishLoads=JSON.stringify(coastalLoads.snapshot())}
 function refreshHDProps(force=false){
  if(disposed)return;
  const view:CityPropView={playerX:x,playerZ:z,cameraX:camera.position.x,cameraZ:camera.position.z,lookX:lookSmooth.x,lookZ:lookSmooth.z,highQuality,top,horizontalFov:2*Math.atan(Math.tan(camera.fov*Math.PI/360)*camera.aspect)};
  if(!force&&!shouldRefreshCityProps(lastPropView,view))return;
  lastPropView=view;propRefreshCount++;const visibleProps=selectCityProps(detailedProps,view,previousSelected);previousSelected=visibleProps;
  const visibleCounts={palm:0,olive:0,boat:0};let quietPalm=false;
  for(const slot of detailedProps){const source=propSources.get(slot.kind),near=visibleProps.has(slot);
   if(highQuality&&near&&source&&!slot.model){const model=new T.Group();const clone=source.clone(true);model.add(clone);model.position.set(slot.x,slot.kind==="boat"?-.115-1.3*slot.scale:heightAt(slot.x,slot.z)+(slot.baseY??.12),slot.z);model.scale.setScalar(slot.scale);model.rotation.y=slot.rotation;scene.add(model);slot.model=model;
    if(slot.kind!=="boat"){model.updateMatrixWorld(true);const node=clone.getObjectByName(slot.kind==="olive"?"Leaves":"Crown");if(node){const b=new T.Box3().setFromObject(node);if(!b.isEmpty())slot.foliage={node,trunk:clone.getObjectByName("Trunk"),bounds:{min:{x:b.min.x,y:b.min.y,z:b.min.z},max:{x:b.max.x,y:b.max.y,z:b.max.z}},hidden:false,restX:node.rotation.x,restZ:node.rotation.z}}}
    shadowDirty=true}
   const show=Boolean(highQuality&&near&&slot.model);
   if(slot.fallback.visible===show||(slot.model&&slot.model.visible!==show))shadowDirty=true;
   slot.fallback.visible=!show;if(slot.model)slot.model.visible=show;if(slot===plazaOliveSlot)canvas.dataset.plazaOlive=show?"licensed-hd":"local-organic";
   if(show){visibleCounts[slot.kind]++;if(slot.kind==="palm"&&Math.abs(slot.x+120.4)<.1&&Math.abs(slot.z-87)<.1)quietPalm=true}
  }
  canvas.dataset.propSelectionRefreshes=String(propRefreshCount);canvas.dataset.hdVisiblePalms=String(visibleCounts.palm);canvas.dataset.hdVisibleOlives=String(visibleCounts.olive);canvas.dataset.hdVisibleBoats=String(visibleCounts.boat);canvas.dataset.hdQuietPalm=quietPalm?"yes":"no";
  canvas.dataset.hdSelectedProps=[...visibleProps].map(p=>p.kind+":"+p.x.toFixed(1)+","+p.z.toFixed(1)).join(";");
  recordPropLoads();
  if(!highQuality||navigator.onLine===false)return;
  for(const kind of ["palm","olive","boat"] as const){
   if(propSources.has(kind)||!propLoads.start(kind,detailedProps.some(p=>p.kind===kind&&Math.hypot(p.x-x,p.z-z)<90)))continue;
   recordPropLoads();const file=kind==="palm"?"date-palm":kind==="olive"?"olive-tree":"fishing-boat";
   void import("three/addons/loaders/GLTFLoader.js").then(async({GLTFLoader})=>{const gltf=await new GLTFLoader().loadAsync("/models/environment/"+file+".glb");
    if(disposed){gltf.scene.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose()}});return}
    gltf.scene.traverse(o=>{if(o instanceof T.Mesh){o.castShadow=kind!=="boat";o.receiveShadow=true;for(const m of Array.isArray(o.material)?o.material:[o.material])if(m instanceof T.MeshStandardMaterial)for(const tex of [m.map,m.normalMap,m.roughnessMap,m.metalnessMap,m.aoMap])if(tex&&!surfaceTextures.includes(tex))surfaceTextures.push(tex)}});
    propSources.set(kind,gltf.scene);propLoads.ready(kind);recordPropLoads();canvas.dataset.hdProps=[...propSources.keys()].join(",");refreshHDProps(true);requestRender();
   }).catch(()=>{if(!disposed){propLoads.fail(kind);recordPropLoads();requestRender()} /* local procedural fallback remains playable */});
  }
 }
 function updateFoliageOcclusion(){
  const hidden:string[]=[];let trunks=0;
  const from={x:camera.position.x,y:camera.position.y,z:camera.position.z};
  const bodyY=heightAt(x,z)+(walking?jumpY:0),head={x,y:bodyY+(walking?1.65:1.15),z},torso={x,y:bodyY+.78,z};
  for(const slot of detailedProps){const leaf=slot.foliage;if(!leaf)continue;
   const next=Boolean(highQuality&&slot.model?.visible&&!top&&!inspect&&!photoPose&&(foliageBlocksLine(from,head,leaf.bounds,leaf.hidden)||foliageBlocksLine(from,torso,leaf.bounds,leaf.hidden)));
   if(next!==leaf.hidden){leaf.hidden=next;leaf.node.visible=!next;shadowDirty=true}
   if(next){hidden.push(slot.kind+":"+slot.x.toFixed(1)+","+slot.z.toFixed(1));if(leaf.trunk?.visible)trunks++}
  }
  let localHidden=0;
  for(const leaf of localFoliage){
   const next=Boolean(leaf.node.parent?.visible&&!top&&!inspect&&!photoPose&&(foliageBlocksLine(from,head,leaf.bounds,leaf.hidden)||foliageBlocksLine(from,torso,leaf.bounds,leaf.hidden)));
   if(next!==leaf.hidden){leaf.hidden=next;leaf.node.geometry=next?leaf.trunk:leaf.full;if(leaf.leafMesh)leaf.leafMesh.visible=!next;shadowDirty=true}
   if(next)localHidden++;
  }
  canvas.dataset.localFoliageOccluded=String(localHidden);
  canvas.dataset.foliageOccluded=String(hidden.length);canvas.dataset.foliageOccludedTrees=hidden.join(";");canvas.dataset.foliageOccludedTrunks=String(trunks);
 }
 function recordSurfaceSources(){canvas.dataset.roadSurface=roadMat.map===localRoad?"local-asphalt":"licensed-pbr";canvas.dataset.beachSurface=beachMat.map===localSand?"local-sand":"licensed-pbr";canvas.dataset.stoneSurface=architecture.materials.stone.map===architecture.materials.stone.userData.hdMap?"licensed-pbr":"local-masonry";canvas.dataset.concreteSurface=architecture.materials.concrete.map===architecture.materials.concrete.userData.hdMap?"licensed-pbr":"local-masonry";}
 function applyCoastalFinish(v:boolean){
  let installed=0;coastalFinishAll.forEach((m,i)=>{
   const on=v&&Boolean(m.userData.hdMap);
   const map=on?m.userData.hdMap:null,normal=on?m.userData.hdNormal:null;
   if(m.map!==map||m.normalMap!==normal){m.map=map;m.normalMap=normal;m.needsUpdate=true}
   m.color.copy(coastBaseColors[i]);m.roughness=coastBaseRoughness[i];
   if(on){installed++;m.normalScale.set(.58,.58);m.roughness=weatherMode==="rain"?.69:.93;if(weatherMode==="rain")m.color.multiplyScalar(.86);}
  });
  canvas.dataset.coastalFinish=installed===3?"world-scaled-pbr":installed>0?"partial":"flat";
  canvas.dataset.coastalFinishWet=String(installed>0&&weatherMode==="rain");canvas.dataset.coastalFinishMaterials=String(installed);
 }
 async function loadCoastalFinish(){
  if(disposed||!highQuality||navigator.onLine===false)return;
  const load=(kind:"pavers"|"pier",normal:boolean)=>new T.TextureLoader().loadAsync("/models/environment/coastal-"+kind+(normal?"-normal":"-albedo")+".webp").then(tex=>{
   tex.colorSpace=normal?T.NoColorSpace:T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),8);return tex;
  });
  await Promise.all((["pavers","pier"] as const).map(async kind=>{
   if(!coastalLoads.start(kind,true))return;
   recordCoastalLoads();
   try{
    const maps=await Promise.allSettled([load(kind,false),load(kind,true)]);
    if(disposed||maps.some(m=>m.status!=="fulfilled")){
     for(const m of maps)if(m.status==="fulfilled")m.value.dispose();
     if(!disposed)coastalLoads.fail(kind);
     return;
    }
    const [albedo,normal]=maps.map(m=>(m as PromiseFulfilledResult<T.Texture>).value);
    surfaceTextures.push(albedo,normal);
    for(const material of coastalFinishMaterials[kind]){material.userData.hdMap=albedo;material.userData.hdNormal=normal}
    coastalLoads.ready(kind);
   }catch{if(!disposed)coastalLoads.fail(kind)}
   finally{if(!disposed){recordCoastalLoads();applyCoastalFinish(highQuality);requestRender()}}
  }));
 }
 function applyWindowDetail(hd:boolean){architecture.setWindowDetail(hd);canvas.dataset.facadeContactOpacity=facadeContact.setAppearance(hd,lightMode==="night").toFixed(3);canvas.dataset.roofTankDetailEnabled=String(hd&&architecture.stats.tankCount>0);canvas.dataset.windowDetail=hd?"recessed-frames-pbr":"flat-atlas";canvas.dataset.windowRoughness=hd?"roughness-atlas":"flat"}
 function applyHillDetail(hd:boolean){hillside.setQuality(hd);canvas.dataset.hillDetail=hd?(hillside.hasLeafDetail?"soil-normal-leaf-sprays":"soil-normal-clusters"):"flat-grain-clusters"}
 let facadePbr:PbrPair|null=null,stonePbr:PbrPair|null=null;
 function applyFacadePbr(hd:boolean){if(hd&&!facadePbr){facadePbr=makeFacadePbr("cafe");stonePbr=makeFacadePbr("stone");surfaceTextures.push(facadePbr.normal,facadePbr.roughness,stonePbr.normal,stonePbr.roughness)}cafeTerrace.setPbr(hd?facadePbr:null,hd?stonePbr:null);school.setPbr(hd?stonePbr:null);canvas.dataset.landmarkPbr=hd?"brick-glass-limestone":"off";canvas.dataset.landmarkPbrBytes=String(facadePbr&&stonePbr?facadePbr.bytes+stonePbr.bytes:0)}
 function applyQualityMaterials(v:boolean){applyFacadePbr(v);applyWindowDetail(v);applyHillDetail(v);setBaseWalkDetail(v);canvas.dataset.commonsLeafCards=String(commons.setPlantDetail(v));canvas.dataset.commonsSubdividedTriangles=String(commons.setStoneDetail(v));for(const m of [roadMat,beachMat,architecture.materials.stone,architecture.materials.concrete]){if(m.userData.hdMap){m.map=v?m.userData.hdMap:m.userData.liteMap;m.normalMap=v?m.userData.hdNormal:m.userData.liteNormal;m.needsUpdate=true}}recordSurfaceSources();applyCoastalFinish(v)}
 // Frame owner: coalesce state/asset/resize changes, never submit WebGL
 // from a key handler, React commit, ResizeObserver, or loader callback.
 function requestRender(snap=false){if(disposed)return;forceDraw=true;forceCameraSnap=forceCameraSnap||snap}
 let pendingViewport:{w:number;h:number}|null=null,appliedW=0,appliedH=0;
 function applyPendingViewport(){
  if(!pendingViewport)return;const {w,h}=pendingViewport;pendingViewport=null;
  if(w===appliedW&&h===appliedH)return;
  appliedW=w;appliedH=h;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
 }
 const resize=()=>{if(disposed)return;pendingViewport={w:Math.max(1,host.clientWidth),h:Math.max(1,host.clientHeight)};requestRender(true)};
 const ro=new ResizeObserver(resize);ro.observe(host);
 const motionQuery=matchMedia("(prefers-reduced-motion: reduce)");
 let calmMotion=Boolean(callbacks.calmMotion),reduced=calmMotion||motionQuery.matches;
 function syncMotionPreference(){
  const next=calmMotion||motionQuery.matches,changed=next!==reduced;
  reduced=next;canvas.dataset.calmMotion=String(calmMotion);canvas.dataset.systemReducedMotion=String(motionQuery.matches);canvas.dataset.reducedMotion=String(reduced);
  if(!changed||disposed||photoPose)return;
  // Hold the visual clock rather than catching up after a calm interval.
  waterClock=advanceWaterClock(waterClock,performance.now(),false);
  playerAttention=NEUTRAL_PLAYER_ATTENTION;resetAvatarPresence();avatarMixer?.stopAllAction();realAvatarMixer?.stopAllAction();currentAction=null;realCurrentAction=null;
  avatarMotion(boatRide?(boatRide.kind==="swim"?"Swim":"Sail"):cityWalkAnimation(motion.speed,jumpY),.01,motion.speed);
  requestRender(true);
 }
 function setCalmMotion(value:boolean){if(disposed)return;calmMotion=value;syncMotionPreference()}
 syncMotionPreference();motionQuery.addEventListener("change",syncMotionPreference);
 function physicsWall(px:number,pz:number,r:number){return worldCollides(px,pz,r)||traffic.blocked(px,pz,r)}
 function playerStepAllowed(px:number,pz:number,r:number,dt:number){
  if(collides(px,pz,r)||traffic.blocked(px,pz,r))return false;
  if(inside||boatRide||arena.state.active||!pushBodies.some(p=>Math.hypot(p.x-px,p.z-pz)<p.radius+r))return true;
  const before=pushBodies.map(p=>[p.x,p.z]);
  const allowed=pushAt(pushBodies,{x:px,z:pz},{x:px-x,z:pz-z},r,physicsWall,dt);
  if(pushBodies.some((p,i)=>Math.hypot(p.x-before[i][0],p.z-before[i][1])>.025)&&performance.now()>pushCueUntil){
   pushCueUntil=performance.now()+850;callbacks.onPracticeCue?.("push");
  }
  return allowed;
 }
 function resetPractice(){pushBodies=createPushBodies(physicsCubeStarts);practiceProps=physicsPracticeStarts.map(p=>({...p}));glitchUntil=0;pushCueUntil=0;requestRender()}
 function restorePractice(){if(disposed||paused||inside||boatRide||photoPose||arena.state.status!=="idle"||Math.hypot(x-11,z-83)>=10.2)return false;
  const occupants=[{x,z,radius:walking?.36:1.02},...(walking&&car.visible?[{x:parked.x,z:parked.z,radius:2.5}]:[])];
  if(!practiceResetClear(occupants,physicsWall))return false;clear();resetPractice();publish();return true;
 }

 function loop(now:number){
  if(disposed)return;frame=requestAnimationFrame(loop);if(!active||document.hidden){last=now;if(photoPending)cancelPhotoCapture();return}
  const dt=Math.min(.18,(now-(last||now))/1000);last=now;
  // Keep the old HUD/coordinates until the requested view really renders.
  // The existing software GPU fence is polled without a blocking wait.
  if(relocating){
   if(relocating==="requested"){
    if(!gpuReady())return;
    setCamera(true);forceDraw=false;forceCameraSnap=false;lastWaterDraw=now;draw();relocating="submitted";
   }else if(gpuReady()){
    relocating=null;host.dataset.cityRelocating="false";host.removeAttribute("aria-busy");lastPublish=now;publish();
   }
   return;
  }
  if(photoPose){if(photoPending?.reading)return;if((forceDraw||photoPending)&&gpuReady()){forceDraw=false;forceCameraSnap=false;setCamera(true);draw();finishPhotoCapture()}return}if(paused){const greetingDue=Boolean(greetingId&&now-lastGreetingDraw>90);if((forceDraw||greetingDue)&&gpuReady()){if(forceCameraSnap)setCamera(true);forceDraw=false;forceCameraSnap=false;draw()}return}
  const beforeMoveX=x,beforeMoveZ=z;
  const turn=clamp(Number(keys.right)-Number(keys.left)+stickX,-1,1),throttle=clamp(Number(keys.up)-Number(keys.down)-stickY,-1,1);let changed=false;
  if(boatRide){
   playerAttention=NEUTRAL_PLAYER_ATTENTION;
   const swimming=boatRide.kind==="swim";const oldYaw=boatRide.pose.yaw,q=swimming?swimStep(boatRide.pose,throttle,turn,dt):boatStep(boatRide.pose,throttle,turn,dt);if(!swimming)helmSteer=helmWheelStep(helmSteer,oldYaw,q.yaw,dt);boatRide.pose=q;x=q.x;z=q.z;yaw=q.yaw;speed=q.speed;
   motion=measureCityMotion(motion,x-beforeMoveX,z-beforeMoveZ,dt,Math.abs(throttle)>.01,speed<0);
   const bob=boatBob(x,z,now/1000,reduced);person.visible=true;
   if(swimming){
    const floatPose=swimVisual(speed,bob.y,reduced);person.position.set(x+Math.sin(yaw)*floatPose.offset,floatPose.y,z+Math.cos(yaw)*floatPose.offset);person.rotation.set(floatPose.pitch,yaw,0,"YXZ");canvas.dataset.swimFloatBlend=floatPose.blend.toFixed(3);canvas.dataset.swimFloatY=floatPose.y.toFixed(3);
    personPhase+=dt*(1.8+Math.abs(speed)*2);for(let i=0;i<2;i++){const phase=personPhase+i*Math.PI;legs[i].rotation.x=reduced?.06:Math.sin(phase)*.24;knees[i].rotation.x=.18;arms[i].rotation.x=reduced?-.75:-.65+Math.sin(phase)*.85;elbows[i].rotation.x=.25+Math.abs(Math.sin(phase))*.35}
    avatarMotion("Swim",dt,speed);canvas.dataset.playerMotion="Swimming";
   }else{
    // The render aligns the avatar to the same instantaneous hull matrix.
    for(let i=0;i<2;i++){legs[i].rotation.x=0;knees[i].rotation.x=0;arms[i].rotation.x=.64;elbows[i].rotation.x=.40}avatarMotion("Sail",dt,0);canvas.dataset.playerMotion="Sailing";
   }
   changed=Math.abs(speed)>.02||Math.hypot(x-beforeMoveX,z-beforeMoveZ)>.001||(!swimming&&Math.abs(helmSteer)>.003)||Boolean(swimming&&(!reduced||Math.abs(turn)>.01));
  }else if(walking){
   let dx=turn*Math.cos(walkAngle)-throttle*Math.sin(walkAngle),dz=-turn*Math.sin(walkAngle)-throttle*Math.cos(walkAngle);const moving=Math.hypot(dx,dz);
   const max=(arena.state.active?3.75*arena.speedMultiplier(keys.boost):keys.boost?6.8:3.3)*(now<glitchUntil?.48:1);if(jumpY>0||jumpV>0){jumpY=Math.max(0,jumpY+jumpV*dt-6.75*dt*dt);jumpV-=13.5*dt;if(jumpY===0)jumpV=0;changed=true}
   if(moving){dx/=moving;dz/=moving;speed=Math.min(max,speed+18*dt);const steps=Math.max(1,Math.ceil(speed*dt/.22));for(let i=0;i<steps;i++){const nx=x+dx*speed*dt/steps,nz=z+dz*speed*dt/steps;if(playerStepAllowed(nx,z,.36,dt/steps))x=nx;if(playerStepAllowed(x,nz,.36,dt/steps))z=nz}changed=true}
   else{speed=0}
   walkStepX=x-beforeMoveX;walkStepZ=z-beforeMoveZ;if(moving)yaw=stepWalkingHeading(yaw,dx,dz,walkStepX,walkStepZ,dt);motion=measureCityMotion(motion,walkStepX,walkStepZ,dt,moving>.01);
   personPhase+=Math.abs(motion.speed)*dt*2.2;const air=airbornePose(jumpY,jumpV);for(let i=0;i<2;i++){const angle=!reduced&&motion.speed>.12?Math.sin(personPhase+i*Math.PI)*Math.min(.52,.15+motion.speed*.085):0;legs[i].rotation.x=jumpY>0?(i?air.leg*.65:-air.leg):angle;arms[i].rotation.x=jumpY>0?-air.arm:-angle*.75;elbows[i].rotation.x=jumpY>0?.40:!reduced&&motion.speed>.12?.15+Math.max(0,-angle)*.55:0;knees[i].rotation.x=jumpY>0?-air.knee:!reduced&&motion.speed>.12?-Math.max(0,-angle)*.92:0}
   const previousAttention=playerAttention;
   const attentionEnabled=!reduced&&!inside&&!top&&!arena.state.active&&jumpY<=.001;
   const attentionTargets=attentionEnabled&&!moving&&Math.abs(motion.speed)<.12?visibleResidents().map(n=>({id:n.path.id,x:n.path.x,z:n.state.z})):[];
   playerAttention=stepPlayerAttention(previousAttention,{x,z,heading:yaw,look:walkAngle,speed:moving?Math.max(.13,Math.abs(motion.speed)):motion.speed,dt,enabled:attentionEnabled,targets:attentionTargets});
   if(Math.abs(previousAttention.yaw-playerAttention.yaw)>.004||previousAttention.target!==playerAttention.target)changed=true;
   person.position.set(x,heightAt(x,z)+.13+jumpY+(motion.speed>.12&&!reduced&&!(avatarRoot?.visible||realAvatarRoot?.visible)?Math.abs(Math.sin(personPhase))*.035:0),z);person.rotation.y=yaw;const lastGait=canvas.dataset.playerMotion;const animation=cityWalkAnimation(motion.speed,jumpY,lastGait==="Walk"||lastGait==="Run"?lastGait:undefined);if(canvas.dataset.playerMotion!==animation)canvas.dataset.playerMotion=animation;avatarMotion(animation,dt,motion.speed);
  }else{
   playerAttention=NEUTRAL_PLAYER_ATTENTION;
   const max=(keys.boost&&boostUnlocked?25:16)*(now<glitchUntil?.48:1);
   if(throttle!==0){speed=clamp(speed+throttle*12*dt,-max*.55,max);changed=true}else{speed*=Math.exp(-dt*3.3);if(Math.abs(speed)<.04)speed=0}
   if(turn&&Math.abs(speed)>.03){yaw-=turn*dt*1.65*Math.sign(speed);changed=true}
   if(Math.abs(speed)>.02){const steps=Math.max(1,Math.ceil(Math.abs(speed)*dt/.40));let hit=false;for(let i=0;i<steps;i++){const nx=x-Math.sin(yaw)*speed*dt/steps,nz=z-Math.cos(yaw)*speed*dt/steps;if(playerStepAllowed(nx,z,1.02,dt/steps))x=nx;else hit=true;if(playerStepAllowed(x,nz,1.02,dt/steps))z=nz;else hit=true;if(hit)break}if(hit)speed*=.25;changed=true}
   motion=measureCityMotion(motion,x-beforeMoveX,z-beforeMoveZ,dt,Math.abs(throttle)>.01,speed<0);
   const nextRoadsterSignal=stepRoadsterSignal(roadsterSignal,motion.speed,throttle,dt,true);
   if(nextRoadsterSignal.braking!==roadsterSignal.braking)changed=true;roadsterSignal=nextRoadsterSignal;
   const spin=wheelSpinDelta(motion.speed,dt);
   if(spin){wheelPhase=(wheelPhase+spin)%(Math.PI*2);for(const w of wheels)w.rotateX(spin);if(modelSteering){for(const w of modelSteering.spin)w.wheel.rotateX(spin*w.sign)}else for(const w of modelWheels)w.rotateX(-spin)}
   const nextSteer=advanceSteering(steering,turn,motion.speed,dt);
   if(nextSteer.left!==steering.left||nextSteer.right!==steering.right){applyPlayerSteering(nextSteer);shadowDirty=true;changed=true;}
   if(canvas.dataset.playerMotion!=="Driving")canvas.dataset.playerMotion="Driving";
   car.position.set(x,heightAt(x,z)+.14,z);car.rotation.y=yaw;parked={x,z,yaw};
  }
  if(!inside&&!boatRide&&!arena.state.active){
   if(driftBodies(pushBodies,dt,physicsWall,{x,z}))changed=true;
   if(tickPracticeProps(practiceProps,{x,z},now/1000,p=>{p.angle=Math.atan2(p.z-z,p.x-x);callbacks.onPracticeCue?.(p.kind);if(p.kind==="glitch"){glitchUntil=now+950;speed*=.48;startBurst(p)}}))changed=true;
   if(practiceProps.some(p=>p.activatedAt!==null&&now/1000-p.activatedAt<.9))changed=true;
  }
  travelDistance+=Math.hypot(x-beforeMoveX,z-beforeMoveZ);
  const ambientMoving=traffic.step(reduced?0:dt,{x,z},walking||boatRide?parked:null,highQuality,top);
  let pedestriansMoving=false;
  for(const n of neighbours)if(n.root.visible&&!reduced){
   const before=stateFor(n.path);n.state=stepPedestrian(n.path,before,dt,{x,z},walking&&car.visible?parked:undefined);pedestrianStates.set(n.path.id,n.state);
   n.root.position.set(n.path.x,heightAt(n.path.x,n.state.z)+.13,n.state.z);
   if(before.direction!==n.state.direction)n.root.rotation.y=n.state.direction>0?Math.PI:0;
   const motion=n.state.speed>.085?"Walk":"Idle";
   if(motion!==n.motion){
    const old=n.motion==="Walk"?n.walk:n.idle,next=motion==="Walk"?n.walk:n.idle;
    old?.fadeOut(.18);next?.reset().fadeIn(.18).play();n.motion=motion;
   }
   if(n.walk)n.walk.timeScale=residentWalkCadence(n.state.speed,n.stature);
   n.greetingRig?.restore();n.gazeRig?.restore();n.mixer.update(dt);
   const oldGlance=residentGlances.get(n.path.id)??0,nextGlance=stepResidentGlance(oldGlance,n.path,n.state,{x,z},dt,walking&&!inside&&!boatRide&&residentConversationId!==n.path.id);
   residentGlances.set(n.path.id,nextGlance);
   if(Math.abs(n.state.z-before.z)>.001||Math.abs(nextGlance-oldGlance)>.003)pedestriansMoving=true;
  }
  for(const n of localResidents)if(n.path&&n.visual.root.visible&&!reduced){
   const path=n.path,before=stateFor(path),state=stepPedestrian(path,before,dt,{x,z},walking&&car.visible?parked:undefined);
   pedestrianStates.set(path.id,state);placeResident(n.visual.root,path,state);
   n.visual.animate(state.z-before.z,state.speed);
   const oldGlance=residentGlances.get(path.id)??0,nextGlance=stepResidentGlance(oldGlance,path,state,{x,z},dt,walking&&!inside&&!boatRide&&residentConversationId!==path.id);
   residentGlances.set(path.id,nextGlance);
   if(Math.abs(state.z-before.z)>.001||state.speed!==before.speed||Math.abs(nextGlance-oldGlance)>.003)pedestriansMoving=true;
  }
  if(arena.state.status==="playing"){const serial=arena.state.eventSerial;arena.update(dt,x,z,{sprinting:keys.boost&&(throttle!==0||turn!==0)});arenaRing.scale.setScalar(arena.radius);arenaRing.material.color.set(arena.state.ringWarning?"#ffad73":"#66dcae");changed=true;
   if(arena.state.eventSerial!==serial){const event=arena.state.lastEvent;if(event?.startsWith("pickup"))callbacks.onArenaCue?.("collect");else if(event==="wave_clear"||event==="won")callbacks.onArenaCue?.("stage");else if(event==="damage")callbacks.onArenaCue?.("wrong")}
  }
  persistArenaResult();
  debugArt.setStage(arena.state.wave,arena.state.status,arena.state.ringWarning);
  for(let i=0;i<glitchedBots.length;i++){
   const b=arena.bots[i],visual=glitchedBots[i],g=visual.root,line=arenaWarnings[i];
   g.visible=Boolean(arena.state.status==="playing"&&b?.alive);line.visible=Boolean(g.visible&&b?.intent==="warning");
   if(g.visible){visual.set(b.kind,b.intent,b.hp);g.position.set(b.x,.4+(reduced?0:Math.sin(now*.003+b.phase)*.18),b.z);g.rotation.y=Math.atan2(x-b.x,z-b.z);
    if(line.visible){const a=line.geometry.attributes.position;a.setXYZ(0,b.x,.25,b.z);a.setXYZ(1,b.targetX,.25,b.targetZ);a.needsUpdate=true}}
  }
  const arenaKinds=[...new Set(glitchedBots.filter(g=>g.root.visible).map(g=>g.kind()))].sort().join(",");
  if(canvas.dataset.arenaVisualKinds!==arenaKinds)canvas.dataset.arenaVisualKinds=arenaKinds;
  for(let i=0;i<arenaPickups.length;i++){const item=arena.pickups[i],g=arenaPickups[i];g.visible=Boolean(arena.state.status==="playing"&&item?.active);if(g.visible){const color=item.kind==="energy"?"#86d4ac":item.kind==="shield"?"#9fbfff":"#f3cf79";(g.userData.core as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>).material.color.set(color);(g.userData.halo as T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>).material.color.set(color);g.position.set(item.x,.2,item.z);if(!reduced)g.rotation.y=now*.001}}

  for(const item of fragments){if(!collected.has(item.id)&&Math.hypot(x-item.x,z-item.z)<1.35){collected.add(item.id);fragmentMeshes.get(item.id)!.visible=false;callbacks.onPickup(item.id);changed=true}}
  let burstActive=false;if(ringLife>0){ringLife-=dt*1.7;burstRing.scale.setScalar(1+(1-Math.max(0,ringLife))*13);burstRing.material.opacity=Math.max(0,ringLife)*.85;burstRing.visible=ringLife>0;burstActive=true}for(const p of particles){if(p.life<=0)continue;p.life-=dt;if(p.life<=0){p.sprite.visible=false;changed=true;continue}burstActive=true;if(!reduced){p.v.y-=5.8*dt;p.sprite.position.addScaledVector(p.v,dt)}p.sprite.material.opacity=Math.max(0,p.life/p.max);}
  const movingCam=camera.position.distanceTo(camGoal)>.045,ambientMotion=highQuality&&!reduced&&!top&&(nearWater(x,z)||walking&&(avatarRoot?.visible||realAvatarRoot?.visible))&&now-lastWaterDraw>(nearWater(x,z)?130:220);
  const shoreMotion=!reduced&&coastalBirdsVisible(x,z,lightMode==="night",top)&&now-lastWaterDraw>280;
  const localWaterMotion=!highQuality&&!reduced&&!top&&nearWater(x,z)&&now-lastWaterDraw>260;
  let exhibitMotion=false;if(!reduced)for(const [id,exhibit] of exhibits){if(Math.abs(exhibit.fraction()-(openExhibit===id?1:0))>.009){exhibitMotion=true;break}}
  const weatherMotion=weatherMode==="rain"&&!reduced&&!top&&now-lastWaterDraw>85;
  const hostMotion=!reduced&&!top&&docents.motionNear(x,z)&&now-lastWaterDraw>115;
  const boatMotion=!reduced&&!top&&harborMotionNear(harborBoats,x,z)&&now-lastWaterDraw>220;
  const palmMotion=!reduced&&!top&&!inside&&Math.abs(x+120.4)<42&&now-lastWaterDraw>240;
  const wantsFrame=forceDraw||changed||movingCam||ambientMotion||shoreMotion||localWaterMotion||weatherMotion||hostMotion||boatMotion||palmMotion||exhibitMotion||burstActive||(ambientMoving||pedestriansMoving)&&!reduced&&now-lastWaterDraw>180;
  if(wantsFrame){
   if(now-lastWaterDraw>(mobileTouch?32:software?38:13)&&gpuReady()){
    lastWaterDraw=now;if(reduced||forceCameraSnap)setCamera(true);forceDraw=false;forceCameraSnap=false;draw()
   }else{
    // Do not lose the last changed state (e.g. a jump landing) when a
    // visual frame is rate-limited and simulation is idle on the next tick.
    forceDraw=true;
   }
  }
  if(now-lastPublish>=150){lastPublish=now;const near=nearestPlace(x,z);if(near)loadKiosk(near.id);publish()}
 }
 const lost=(e:Event)=>{e.preventDefault();callbacks.onError();dispose()};canvas.addEventListener("webglcontextlost",lost);
 function applyLightEnvironment(){
  traffic.setLighting(lightMode);
  const profile=cityLightProfiles[lightMode];entryArch.signMaterial.emissiveIntensity=.23+profile.windows*.38;entryArch.warmMaterial.emissiveIntensity=.2+profile.windows*.72;facadeLights.setLightMode(lightMode);canvas.dataset.facadeLampGlow=lightMode==="morning"?"off":lightMode==="sunset"?"soft":"warm";let lightSky:T.Texture|undefined=lightMode==="morning"?(highQuality&&hdrSky?hdrSky:sky):dynamicSkies.get(lightMode);
  if(!lightSky&&lightMode!=="morning"){try{lightSky=createCityDynamicSky(lightMode);dynamicSkies.set(lightMode,lightSky);surfaceTextures.push(lightSky)}catch{/* gradient fallback */}}
  scene.background=lightSky??new T.Color(profile.fog);canvas.dataset.skySource=lightSky===hdrSky&&hdrSky?"licensed-hdr":lightSky?lightMode==="night"?"local-night":"local-clouds":"fallback";
  scene.environment=highQuality?(lightMode==="morning"?(hdrSky??environment):(lightSky??environment)):null;
  applyWeatherAtmosphere();
  waterSurfaces.forEach(w=>{const weatherSky=weatherMode!=="clear"?weatherSkies.get(lightMode):undefined;w.setSky(highQuality?(weatherSky??lightSky??null):null);w.setSunDirection(lightDirection);w.setNight(profile.night);w.setRain(weatherMode==="rain");w.setAtmosphere(weatherMode==="clear"?profile.waterSky:profile.night?"#425873":"#9caaad",weatherMode==="clear"?profile.waterSun:profile.night?"#8299b3":"#c4ced0")})
 }
 function applyWeatherAtmosphere(){applyWindowDetail(highQuality);const profile=cityLightProfiles[lightMode],wet=weatherMode!=="clear",raining=weatherMode==="rain",rig=cityLightRig(lightMode,weatherMode,highQuality);
  applyCoastalFinish(highQuality);setBaseWalkWet(raining);wetRoad.setWet(raining);roadMat.roughness=raining?.32:.82;roadMat.metalness=raining?.045:0;roadMat.color.set(raining?"#b1bfc1":"#ffffff");canvas.dataset.wetRoadPatches=String(raining?wetRoad.count:0);canvas.dataset.roadRoughness=roadMat.roughness.toFixed(2);
  ambient.color.set(wet?(lightMode==="night"?"#8195b3":"#b5c3ca"):profile.ambientSky);ambient.intensity=rig.ambient;sun.intensity=rig.sun;fill.intensity=rig.fill;scene.environmentIntensity=rig.environment;scene.backgroundIntensity=highQuality&&hdrSky&&scene.background===hdrSky?rig.hdrBackground:1;canvas.dataset.lightRig=JSON.stringify(rig);
  if(scene.fog instanceof T.Fog)scene.fog.color.set(wet?(lightMode==="night"?"#34475e":"#b3bdc1"):profile.fog);
  if(wet){let tex=weatherSkies.get(lightMode);if(!tex){tex=createWeatherSky(lightMode);weatherSkies.set(lightMode,tex);surfaceTextures.push(tex)}scene.background=tex;if(highQuality)scene.environment=tex;canvas.dataset.skySource="local-overcast";scene.backgroundIntensity=1;}
  canvas.dataset.weatherMode=weatherMode;canvas.dataset.waterRain=raining?"1":"0";
 }
 function setWeather(value:CityWeatherMode){const next=normalizeWeather(value);if(disposed||next===weatherMode)return;weatherMode=next;shadowDirty=true;applyLightEnvironment();requestRender(true)}
 function setLightMode(value:CityLightMode){
  const next=normalizeCityLightMode(value);if(disposed||next===lightMode)return;lightMode=next;const profile=cityLightProfiles[next];shadowDirty=true;
  lightDirection.set(...profile.direction).normalize();
  ambient.color.set(profile.ambientSky);ambient.groundColor.set(profile.ambientGround);ambient.intensity=profile.ambient;
  sun.color.set(profile.sunColor);sun.intensity=profile.sun;fill.color.set(profile.fillColor);fill.intensity=profile.fill;
  sun.target.position.set(x,heightAt(x,z),z);sun.position.copy(sun.target.position).addScaledVector(lightDirection,70);sun.target.updateMatrixWorld();
  scene.fog=new T.Fog(profile.fog,200,780);renderer.toneMappingExposure=profile.exposure;
  windowsMat.emissiveIntensity=profile.windows;studio.windowMaterial.emissiveIntensity=profile.windows;library.windowMaterial.emissiveIntensity=profile.windows;academy.windowMaterial.emissiveIntensity=profile.windows;projectArchive.windowMaterial.emissiveIntensity=profile.windows;contactTower.windowMaterial.emissiveIntensity=profile.windows*.52;contactTower.lanternMaterial.emissiveIntensity=.18+profile.windows*.85;contactTower.signMaterial.emissiveIntensity=.26+profile.windows*.35;workshop.windowMaterial.emissiveIntensity=profile.windows;residences.windowMaterial.emissiveIntensity=profile.residences;architecture.windowMaterial.emissiveIntensity=profile.architecture;for(const beam of beams)beam.intensity=profile.streetLamps;canvas.dataset.streetLampEmissive=streetLamps.setLightMode(next).toFixed(2);canvas.dataset.streetLampPoolOpacity=streetLamps.poolMaterial.opacity.toFixed(2);
  applyLightEnvironment();canvas.dataset.lightMode=next;canvas.dataset.sunDirectionX=lightDirection.x.toFixed(3);forceDraw=true;forceCameraSnap=true
 }
 function setNight(v:boolean){setLightMode(v?"night":"morning")}
 // The outdoor world never downloads room geometry until an actual entry request.
 // Cancelled UI requests may warm the factory, but never instantiate a room.
 canvas.dataset.interiorFactory="idle";
 function prepareInterior():Promise<boolean>{
  if(disposed)return Promise.resolve(false);
  if(interiorFactory)return Promise.resolve(true);
  if(!interiorLoad){
   canvas.dataset.interiorFactory="loading";
   interiorLoad=import("./cityInteriorScene").then(m=>{
    if(disposed)return false;
    interiorFactory=m.createInteriorScene;canvas.dataset.interiorFactory="ready";return true;
   }).catch(error=>{
    if(!disposed)canvas.dataset.interiorFactory="error";
    throw error;
   }).finally(()=>{interiorLoad=null});
  }
  return interiorLoad;
 }
 function enterInterior(id:InteriorId){
  if(!interiorFactory||relocating||disposed||boatRide||inside||!walking||photoPose||arena.state.status!=="idle")return false;
  const ordinary=isLandmarkInterior(id)?undefined:buildingDoor(id);
  if(isLandmarkInterior(id)?nearestPlace(x,z)?.id!==id:!ordinary||nearestBuildingDoor(x,z)?.id!==id)return false;
  const restore={x,z,yaw,walkAngle,carOrbit};clear();clearGuide();invalidateTravel();jumpY=0;jumpV=0;top=false;inspect=false;framingCache=null;
  const visual=interiorFactory(scene,id,ordinary?.kind,id==="khotwa"?kioskScreens.get("khotwa")?.brand:null);markRoomRenderLayer(visual.root);inside={id,kind:ordinary?.kind,light:true,visual,restore};const point=interiorPoint(INTERIOR_ENTRY);x=point.x;z=point.z;yaw=0;walkAngle=0;carOrbit=0;cameraPitch=0;
  person.visible=true;person.position.set(x,.13,z);person.rotation.y=0;car.visible=false;paused=false;requestRender(true);publish();return true;
 }
 function interactInterior(){if(!inside||isLandmarkInterior(inside.id)||interiorNear(x,z)!=="exhibit")return false;inside.light=inside.visual.toggleLight();requestRender();publish();return true}
 function exitInterior(){
  if(!inside)return false;const old=inside;inside=null;old.visual.dispose();clear();clearGuide();invalidateTravel();
  ({x,z,yaw,walkAngle,carOrbit}=old.restore);jumpY=0;jumpV=0;top=false;inspect=false;framingCache=null;cameraPitch=0;walking=true;person.visible=true;person.position.set(x,heightAt(x,z)+.13,z);person.rotation.y=yaw;car.visible=true;paused=false;requestRender(true);publish();return true;
 }
 function boardBoat(){
  if(disposed||boatRide||inside||photoPose||arena.state.status!=="idle"||!boatCanBoard(x,z,walking))return false;
  const restore={x,z,yaw,walkAngle,carOrbit};clear();clearGuide();invalidateTravel();jumpY=0;jumpV=0;top=false;inspect=false;framingCache=null;
  helmSteer=0;boatRide={kind:"boat",pose:{...boatSpawn},restore};({x,z,yaw,speed}=boatRide.pose);walking=false;carOrbit=0;cameraPitch=0;person.visible=true;person.position.set(x,.30,z);person.rotation.y=yaw;paused=false;requestRender(true);publish();return true
 }
 function boardSwim(){
  if(disposed||boatRide||inside||photoPose||arena.state.status!=="idle"||!boatCanBoard(x,z,walking))return false;
  const restore={x,z,yaw,walkAngle,carOrbit};clear();clearGuide();invalidateTravel();jumpY=0;jumpV=0;top=false;inspect=false;framingCache=null;
  boatRide={kind:"swim",pose:{...swimSpawn},restore};({x,z,yaw,speed}=boatRide.pose);walking=false;carOrbit=0;cameraPitch=0;person.visible=true;const floatPose=swimVisual(0,0,reduced);person.position.set(x+Math.sin(yaw)*floatPose.offset,floatPose.y,z+Math.cos(yaw)*floatPose.offset);person.rotation.set(floatPose.pitch,yaw,0,"YXZ");canvas.dataset.swimFloatBlend="0.000";canvas.dataset.swimFloatY=floatPose.y.toFixed(3);paused=false;requestRender(true);publish();return true;
 }
 function returnBoat(){
  if(!boatRide)return false;const old=boatRide;boatRide=null;helmSteer=0;canvas.dataset.swimFloatBlend="0.000";canvas.dataset.swimFloatY="";clear();clearGuide();invalidateTravel();({x,z,yaw,walkAngle,carOrbit}=old.restore);
  walking=true;person.visible=true;person.position.set(x,heightAt(x,z)+.13,z);person.rotation.set(0,yaw,0,"XYZ");speed=0;top=false;inspect=false;framingCache=null;cameraPitch=0;paused=false;requestRender(true);publish();return true
 }
 function dockBoat(){return Boolean(boatRide&&(boatRide.kind==="swim"?swimCanReturn(boatRide.pose):boatCanDock(boatRide.pose))&&returnBoat())}
 function beginRelocation(){
  relocating="requested";host.dataset.cityRelocating="true";host.setAttribute("aria-busy","true");clear();
 }
 function waypoint(id:CityId){const p=places.find(p=>p.id===id);if(!p||disposed)return;beginRelocation();returnBoat();exitInterior();setPhotoOpen(false);clearGuide();arena.stop();jumpY=0;jumpV=0;invalidateTravel();loadKiosk(id);x=p.bay[0];z=p.bay[1];yaw=p.x>0?-Math.PI/2:Math.PI/2;speed=0;walkAngle=yaw;carOrbit=0;inspect=false;top=false;walking=true;person.visible=true;person.position.set(x,heightAt(x,z)+.13,z);person.rotation.y=yaw;for(const [dx,dz] of [...(id==="services"?[[servicesWorkshopParking.x-x,servicesWorkshopParking.z-z]]:id==="khotwa"?[[khotwaKioskParking.x-x,khotwaKioskParking.z-z]]:[]),[0,4.8],[0,-4.8],[p.x>0?-3.8:3.8,0],[0,3],[0,-3]]){if((id!=="khotwa"||kioskParkingClear(p,x+dx,z+dz))&&!collides(x+dx,z+dz,id==="services"?1.15:1.02)&&parkingFitsCharacters({x:x+dx,z:z+dz,yaw:0})){parked={x:x+dx,z:z+dz,yaw:0};break}}car.visible=true;car.position.set(parked.x,heightAt(parked.x,parked.z)+.14,parked.z);car.rotation.y=parked.yaw;requestRender(true);publish()}
 function scenery(id:SceneryId){const p=sceneryStops.find(s=>s.id===id);if(!p||disposed||worldCollides(p.x,p.z,.36))return;beginRelocation();returnBoat();exitInterior();setPhotoOpen(false);clearGuide();arena.stop();jumpY=0;jumpV=0;invalidateTravel();
 x=p.x;z=p.z;yaw=p.yaw;walkAngle=yaw;carOrbit=0;cameraPitch=0;speed=0;top=false;inspect=false;walking=true;person.visible=true;person.position.set(x,heightAt(x,z)+.13,z);person.rotation.y=yaw;
 const candidates=id==="market"?[[marketView.parking.x-x,marketView.parking.z-z]]:id==="garage"?[[garageForecourtView.parking.x-x,garageForecourtView.parking.z-z]]:id==="bridge"?[[-6,4],[0,7],[-3,8]]:id==="plaza"?[[0,-5.2],[-8,-6],[8,-6]]:id==="commons"?[[commonsParking.x-x,commonsParking.z-z],[-3.5,3]]:id==="garden"?[[16.5,0],[0,16.8],[-18.2,0]]:id==="coast"?[[-1,-4],[-1,5],[4,0]]:id==="overlook"?[[-109.5-x,88.6-z],[-105.8-x,88.6-z],[-109.5-x,80.5-z]]:[[0,18],[-9,20],[0,-20],[0,3]];const parkingYaw=id==="garage"?garageForecourtView.parking.yaw:id==="market"?marketView.parking.yaw:id==="commons"?commonsParking.yaw:yaw;for(const [dx,dz] of candidates)if(!collides(x+dx,z+dz,1.02)&&parkingFitsCharacters({x:x+dx,z:z+dz,yaw:parkingYaw})){parked={x:x+dx,z:z+dz,yaw:parkingYaw};break}
 car.position.set(parked.x,heightAt(parked.x,parked.z)+.14,parked.z);car.rotation.y=parked.yaw;requestRender(true);publish()
 }
 function reset(){if(disposed)return;beginRelocation();returnBoat();exitInterior();resetPractice();setPhotoOpen(false);resetFollowView();clearGuide();invalidateTravel();arena.stop();jumpY=0;jumpV=0;x=spawn.x;z=spawn.z;yaw=spawn.yaw;speed=0;walking=true;walkAngle=0;carOrbit=0;inspect=false;top=false;person.visible=true;person.position.set(x,heightAt(x,z)+.13,z);person.rotation.y=yaw;parked={x:spawn.x+3.8,z:spawn.z-.4,yaw:0};car.visible=true;car.position.set(parked.x,heightAt(parked.x,parked.z)+.14,parked.z);car.rotation.y=parked.yaw;requestRender(true);publish()}
 let carExitSide=1;
 function toggleWalk():CityVehicleAction{
  if(relocating||boatRide||inside||photoPose||arena.state.status==="playing")return "unavailable";
  const spotFree=(px:number,pz:number,radius:number)=>!collides(px,pz,radius)&&!traffic.blocked(px,pz,radius);
  let outcome:CityVehicleAction;
  if(!walking){
   const sideX=Math.cos(yaw)*carExitSide,sideZ=-Math.sin(yaw)*carExitSide;
   const exitSpot=[[sideX*1.85,sideZ*1.85],[-sideX*1.85,-sideZ*1.85],[1.7,0],[-1.7,0],[0,2.2],[0,-2.2]].find(([dx,dz])=>spotFree(x+dx,z+dz,.36));
   if(!exitSpot)return "blocked";
   parked={x,z,yaw};x+=exitSpot[0];z+=exitSpot[1];walking=true;walkAngle=yaw;person.visible=true;person.position.set(x,heightAt(x,z)+.13,z);outcome="exited";
  }else if(!canEnter()){
   const offsets=[[2.8,0],[-2.8,0],[0,3],[0,-3],[3,2.5],[-3,2.5],[3,-2.5],[-3,-2.5],[4.3,0],[-4.3,0],[0,4.3],[0,-4.3]];
   const parking=offsets.find(([dx,dz])=>spotFree(x+dx,z+dz,1.02)&&parkingFitsCharacters({x:x+dx,z:z+dz,yaw}));if(!parking)return "blocked";
   car.visible=true;parked={x:x+parking[0],z:z+parking[1],yaw};car.position.set(parked.x,heightAt(parked.x,parked.z)+.14,parked.z);car.rotation.y=yaw;outcome="called";
  }else{
   if(!spotFree(parked.x,parked.z,1.02))return "blocked";
   carExitSide=(x-parked.x)*Math.cos(parked.yaw)-(z-parked.z)*Math.sin(parked.yaw)<0?-1:1;
   x=parked.x;z=parked.z;yaw=parked.yaw;carOrbit=0;walking=false;person.visible=false;outcome="entered";
  }
  jumpY=0;jumpV=0;speed=0;motion=idleCityMotion;playerAttention=NEUTRAL_PLAYER_ATTENTION;roadsterSignal=idleRoadsterSignal;resetSteering();inspect=false;top=false;
  if(!walking&&qualityTier==="balanced"&&!modelRoot&&!modelLoading)void loadRealRoadster();forceDraw=true;forceCameraSnap=true;publish();return outcome;
 }
 const fallbackParts=[...car.children];let fallbackTriangles=0,fullRoadsterTriangles=0;
 for(const part of fallbackParts)part.traverse(o=>{if(o instanceof T.Mesh)fallbackTriangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3});
 function refreshRoadsterVisual(){
  const mode=roadsterDetail({tier:qualityTier,loaded:Boolean(modelRoot),carVisible:car.visible,walking,top,photoCar:photoPose?.subject==="car",inspection:inspect,distance:Math.hypot(parked.x-x,parked.z-z),previousDetailed:Boolean(modelRoot?.visible)});
  const detailed=mode==="detailed";
  if(modelRoot&&modelRoot.visible!==detailed){modelRoot.visible=detailed;shadowDirty=true}
  for(const p of fallbackParts)if(p.visible===detailed){p.visible=!detailed;shadowDirty=true}
  canvas.dataset.carDetail=mode;canvas.dataset.carRenderTriangles=String(mode==="hidden"?0:detailed?fullRoadsterTriangles:fallbackTriangles);
 }
 const beams:T.SpotLight[]=[];
 for(const side of [-1,1]){const beam=new T.SpotLight("#eee5c5",0,14,.31,.65,1.4);beam.position.set(side*.57,.62,-1.9);beam.target.position.set(side*.45,.05,-12);car.add(beam,beam.target);beams.push(beam)}
 canvas.setAttribute("data-car-model","lite");let modelLoading=false;
 async function loadRealRoadster(){
  if(modelLoading||modelRoot||disposed||qualityTier==="lite"||navigator.onLine===false||!mainLoads.start("roadster",true))return;recordMainLoads();modelLoading=true;canvas.setAttribute("data-car-model","loading");
  try{
   const [{GLTFLoader},{MeshoptDecoder}]=await Promise.all([import("three/addons/loaders/GLTFLoader.js"),import("three/addons/libs/meshopt_decoder.module.js")]);
   const loader=new GLTFLoader();loader.setMeshoptDecoder(MeshoptDecoder);
   const gltf=await loader.loadAsync("/models/amk-roadster.glb");if(disposed){gltf.scene.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.dispose())}});return}
   const root=new T.Group();gltf.scene.rotation.y=Math.PI;root.add(gltf.scene);root.updateMatrixWorld(true);
   const b=new T.Box3().setFromObject(root);const size=b.getSize(new T.Vector3());
   if(!Number.isFinite(size.z)||size.z<=0)throw Error("Invalid vehicle bounds");
   root.scale.setScalar(4.25/size.z);root.updateMatrixWorld(true);const bb=new T.Box3().setFromObject(root),centre=bb.getCenter(new T.Vector3());
   root.position.set(-centre.x,-bb.min.y,-centre.z);
   gltf.scene.traverse(o=>{if(o instanceof T.Mesh){o.castShadow=true;o.receiveShadow=true}});
   const wheelNames=new Set(["TR.DEF-Wheel.Ft.R","TR.DEF-Wheel.Ft.L","TR.DEF-Wheel.Bk.R","TR.DEF-Wheel.Bk.L"]);
   modelWheels=[];gltf.scene.traverse(o=>{if(wheelNames.has(o.userData.name??o.name))modelWheels.push(o);if(o instanceof T.Mesh){for(const m of Array.isArray(o.material)?o.material:[o.material])if(m instanceof T.MeshStandardMaterial&&m.name.includes("car_main_paint")){m.color.set(garageColor);realPaints.add(m);m.metalness=.42;m.roughness=.25;}}});
   canvas.dataset.garagePaintMaterials=String(realPaints.size);if(realPaints.size)canvas.dataset.garageHDColor=[...realPaints][0].color.getHexString();
   modelLampRig=prepareRoadsterLampRig(root);roadsterLightKey="";
   const batch=batchCityVehicle(root,{protectedNames:roadsterFrontBrakeNames});modelWheels=batch.wheels;
   modelSteering=makeRoadsterSteeringRig(root,modelWheels);
   if(modelSteering){applySteering(modelSteering.front,steering);for(const w of modelSteering.spin)w.wheel.rotateX(wheelPhase*w.sign)}
   canvas.dataset.modelWheels=String(modelWheels.length);canvas.dataset.vehicleMeshesBefore=String(batch.beforeMeshes);canvas.dataset.vehicleMeshesAfter=String(batch.afterMeshes);canvas.dataset.vehicleTriangles=String(batch.afterTriangles);
   modelRoot=root;fullRoadsterTriangles=batch.afterTriangles;shadowDirty=true;car.add(root);const detailed=canvas.dataset.qualityTier!=="lite";canvas.setAttribute("data-car-model",detailed?"tesla-roadster":"lite");refreshRoadsterVisual();mainLoads.ready("roadster");recordMainLoads();requestRender();
  }catch{if(!disposed){mainLoads.fail("roadster");recordMainLoads();canvas.setAttribute("data-car-model","fallback");requestRender()}}finally{modelLoading=false}
 }
 function startArena(difficulty:ArenaDifficulty="standard"){returnBoat();exitInterior();setPhotoOpen(false);clearGuide();if(disposed)return;invalidateTravel();arena=createArena({bestScore:arenaBests[difficulty],difficulty});savedArenaResult=false;paused=false;clear();jumpY=0;jumpV=0;x=arenaSite.x;z=arenaSite.z;yaw=0;walkAngle=0;carOrbit=0;walking=true;top=false;inspect=false;person.visible=true;car.visible=false;person.position.set(x,.23,z);person.rotation.y=0;arena.start();arenaRing.scale.setScalar(arena.radius);arenaRing.material.color.set("#66dcae");requestRender(true);publish()}
 function leaveArena(){paused=false;arena.stop();reset()}
 // Record the final result before publishing the success HUD so leaving immediately cannot discard it.
 function persistArenaResult(){if(arena.result&&!savedArenaResult){savedArenaResult=true;arenaBests=withArenaBest(arenaBests,arena.result.difficulty,arena.result.bestScore);arenaLegacyBest=overallArenaBest(arenaBests,arenaLegacyBest);try{localStorage.setItem(ARENA_BEST_KEY,JSON.stringify(arenaBests));localStorage.setItem(LEGACY_ARENA_BEST_KEY,String(arenaLegacyBest))}catch{}}}
 function pulseArena(){if(paused)return false;const did=arena.pulse(x,z);if(did){persistArenaResult();startBurst({x,z});callbacks.onArenaCue?.("burst");publish()}return did}
 function dodgeArena(){if(paused)return false;const did=arena.dodge();if(did){callbacks.onArenaCue?.("collect");publish()}return did}
 function jump(){if(!photoPose&&walking&&jumpY===0&&!paused){jumpV=4.85;jumpY=.015}}
 function clear(preserveSteering=false){stickX=0;stickY=0;for(const k of Object.keys(keys) as (keyof Keys)[])keys[k]=false;speed=0;motion=idleCityMotion;roadsterSignal=idleRoadsterSignal;if(!preserveSteering)resetSteering()}
 function setQualityTier(tier:CityQualityTier){
  if(tier!=="lite"&&tier!=="balanced"&&tier!=="hd")return;
  const enteringHD=tier==="hd"&&qualityTier!=="hd",enteringDetailed=tier!=="lite"&&tier!==qualityTier;qualityTier=tier;if(enteringDetailed&&navigator.onLine!==false){mainLoads.allowRecovery(true);recordMainLoads()}highQuality=tier==="hd";if(enteringHD&&navigator.onLine!==false){environmentLoads.allowRecovery(true);propLoads.allowRecovery(true);traffic.allowRecovery(true);landmarks.allowRecovery(true);residentLoads.allowRecovery(true);recordResidentLoads();coastalLoads.allowRecovery(true);recordCoastalLoads()}const detailed=tier!=="lite";canvas.dataset.qualityTier=tier;shadowDirty=true;
  applyQualityMaterials(highQuality);if(highQuality){void loadHDMaterials();void loadCoastalFinish()}
  waterSurfaces.forEach(w=>w.setQuality(highQuality));
  if(highQuality&&!residentLoaded)void loadResident();
  if(avatarRoot||realAvatarRoot)chooseHumanVisibility();else if(tier==="lite"){canvas.dataset.avatarModel="lite";canvas.dataset.avatarPortrait="amk-stylized-local"}
  if(detailed)void loadRealHuman();
  applyLightEnvironment();
  if((highQuality||tier==="balanced"&&(!walking||inspect))&&!modelRoot&&!modelLoading)void loadRealRoadster();
  if(modelRoot){canvas.setAttribute("data-car-model",detailed?"tesla-roadster":"lite")}refreshRoadsterVisual();
  // Keep the previous drawing buffer until the next actual repaint.
  pendingQualityReset=true;scaleState=initialRenderScale;pendingScale=null;scaleAdjustments=0;canvas.dataset.renderScaleReason="quality-selected";renderer.shadowMap.enabled=highQuality;resize();
 }
 function dispose(){if(disposed)return;host.dataset.cityRelocating="false";host.removeAttribute("aria-busy");relocating=null;motionQuery.removeEventListener("change",syncMotionPreference);window.removeEventListener("online",kioskReconnected);if(inside){inside.visual.dispose();inside=null}disposed=true;releaseLook();canvas.removeEventListener("mousemove",lockedLook);document.removeEventListener("pointerlockchange",lookChanged);cancelPhotoCapture();cancelAnimationFrame(frame);ro.disconnect();canvas.removeEventListener("webglcontextlost",lost);canvas.removeEventListener("click",selectKiosk);canvas.removeEventListener("pointerdown",startDrag);canvas.removeEventListener("pointermove",moveDrag);canvas.removeEventListener("pointerup",endDrag);canvas.removeEventListener("pointercancel",endDrag);canvas.removeEventListener("lostpointercapture",endDrag);canvas.removeEventListener("wheel",wheelView);canvas.removeEventListener("contextmenu",cameraContext);avatarMixer?.stopAllAction();realAvatarMixer?.stopAllAction();while(neighbours.length)disposeNeighbour(neighbours[0]);characterSurface.dispose();commons.disposeStoneDetail();traffic.close();for(const tex of traffic.textures)surfaceTextures.push(tex);landmarks.close();for(const tex of landmarks.textures)surfaceTextures.push(tex);const geo=new Set<T.BufferGeometry>(),material=new Set<T.Material>();scene.traverse(o=>{if(o instanceof T.Mesh){geo.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])material.add(m)}});for(const leaf of localFoliage){geo.add(leaf.full);geo.add(leaf.trunk)}staticInstancedMeshes.forEach(m=>m.dispose());geo.forEach(g=>g.dispose());cache.forEach(m=>material.add(m));material.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());surfaceTextures.forEach(t=>t.dispose());environment.dispose();sky.dispose();if(renderFence)fenceGl?.deleteSync(renderFence);renderFence=null;renderer.dispose();canvas.remove()}
 window.addEventListener("online",kioskReconnected);recordMainLoads();recordEnvironmentLoads();recordResidentLoads();recordCoastalLoads();traffic.setLighting(lightMode);resetAvatarPresence();applyFacadePbr(highQuality);applyWindowDetail(highQuality);applyHillDetail(highQuality);canvas.dataset.qualityTier=qualityTier;canvas.dataset.photoMode="no";canvas.dataset.simulationActive="true";canvas.dataset.simulationPaused="false";canvas.dataset.lightMode=lightMode;canvas.dataset.weatherMode=weatherMode;canvas.dataset.roadRoughness=roadMat.roughness.toFixed(2);canvas.dataset.sunDirectionX=lightDirection.x.toFixed(3);
 // Geometry is now constructed, but shader compilation and the first
 // draw are explicit. Let the caller paint a cancellable real milestone.
 // No animation tick or optional HD request starts before this call.
 let started=false;
 function startFirstFrame(){
  if(disposed)return false;if(started)return true;started=true;
  resize();applyPendingViewport();setCamera(true);forceDraw=false;forceCameraSnap=false;draw();publish();frame=requestAnimationFrame(loop);
  if(highQuality){void loadRealRoadster();void loadResident();void loadRealHuman();void loadHDMaterials();void loadCoastalFinish()}else if(qualityTier==="balanced")void loadRealHuman();else canvas.dataset.avatarModel="lite";
  return true;
 }
 return {keys,startFirstFrame,prepareInterior,enterInterior,exitInterior,interactInterior,boardBoat,boardSwim,dockBoat,returnBoat,waypoint,scenery,reset,restorePractice,jump,setGuideRoute,setSeaTourTarget,setGaragePaint,setPhotoOpen,setPhotoPose,capturePhoto,setCalmMotion,moveStick(x,y){stickX=clamp(x,-1,1);stickY=clamp(y,-1,1)},startArena,leaveArena,pulse:pulseArena,dodge:dodgeArena,toggleWalk,setNight,setLightMode,setWeather,toggleExhibit,setTop(v){if(boatRide||inside)return;top=v;inspect=false;requestRender(true)},setFollowPreset(v){if(disposed||photoPose)return;followPreset=normalizeFollowCamera(v);followZoom=1;framingCache=null;top=false;inspect=false;requestRender(true)},resetFollowView,setResidentConversation,setLookSensitivity(v){lookSensitivity=normalizeLookSensitivity(v);canvas.dataset.lookSensitivity=lookSensitivity},setInspect(v){if(boatRide||inside)return;inspect=v;top=false;if(v&&qualityTier==="balanced"&&!modelRoot&&!modelLoading)void loadRealRoadster();forceDraw=true;forceCameraSnap=true},setPaused(v,publishState=false){if(v)releaseLook();paused=v;canvas.dataset.simulationPaused=String(v);clear();if(publishState)publish();if(!v)requestRender()},setActive(v){if(!v)releaseLook();if(active===v)return;active=v;canvas.dataset.simulationActive=String(v);if(!v)clear();else requestRender(true)},setCollected(ids){collected.clear();ids.forEach(id=>collected.add(id));for(const [id,o] of fragmentMeshes)o.visible=!collected.has(id);requestRender()},setDestroyed(ids){destroyed.clear();ids.forEach(id=>destroyed.add(id));for(const [id,o] of crateMeshes)o.visible=!destroyed.has(id);requestRender();publish()},breakCrate(id){return destroyCrate(id)},orbit(delta){if(photoPose)return;if(walking)walkAngle+=delta;else carOrbit+=delta;top=false;inspect=false;forceDraw=true;forceCameraSnap=reduced},setBoost(v){boostUnlocked=v},setQuality(v){setQualityTier(v?"hd":"lite")},setQualityTier,dispose};
}
