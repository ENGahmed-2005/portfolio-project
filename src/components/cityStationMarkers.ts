import * as T from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
import {stationMarkers,stationMarkerFaces,stationMarkerTile,STATION_MARKER as m,STATION_MARKER_ATLAS as a} from "@/lib/cityStationMarkers";

function markerAtlas(){
 const c=document.createElement("canvas");c.width=a.width;c.height=a.height;
 const g=c.getContext("2d");if(!g)return null;
 stationMarkers.forEach((station,i)=>{
  const tile=stationMarkerTile(i);g.save();g.translate(tile.x,tile.y);
  g.fillStyle="#283f37";g.fillRect(0,0,a.tileWidth,a.tileHeight);
  g.strokeStyle="#c9bd96";g.lineWidth=2;g.strokeRect(6,6,244,116);
  g.fillStyle=station.color;g.fillRect(7,7,242,12);
  g.fillStyle="#dfc88f";g.fillRect(14,31,42,76);
  g.fillStyle="#243d35";g.font="bold 24px Arial,sans-serif";g.textAlign="center";g.textBaseline="middle";
  g.direction="ltr";g.fillText(station.district,35,69);
  g.strokeStyle="#b5b7a075";g.lineWidth=1;g.beginPath();g.moveTo(65,29);g.lineTo(65,109);g.stroke();
  g.direction="rtl";g.font="bold 34px Arial,sans-serif";g.fillStyle="#f8f1de";g.fillText(station.ar,157,51,176);
  g.direction="ltr";g.font="bold 25px Arial,sans-serif";g.fillStyle="#d9d5b8";g.fillText(station.en,157,91,176);
  g.restore();
 });
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=2;return t;
}

/** Original bilingual labels for all nine existing station marker posts.
 * Transform and dimensions are unchanged. Two batches, no model requests. */
export function addCityStationMarkers(parent:T.Object3D){
 const group=new T.Group();group.name="AMK original station pedestal plaques";parent.add(group);
 const structure:T.BufferGeometry[]=[],labels:T.BufferGeometry[]=[];
 const color=new T.Color();
 function painted(g:T.BufferGeometry,hex:string){
  color.set(hex);const p=g.attributes.position,values=new Float32Array(p.count*3);
  for(let i=0;i<p.count;i++)values.set([color.r,color.g,color.b],i*3);
  g.setAttribute("color",new T.BufferAttribute(values,3));structure.push(g);
 }
 for(const station of stationMarkers){
  painted(new T.CylinderGeometry(m.postRadius,m.postRadius,m.postHeight,12).translate(station.x,m.postY,station.z),"#857a61");
  painted(new T.BoxGeometry(m.boxWidth,m.boxHeight,m.boxDepth).translate(station.x,m.boxY,station.z),station.color);
  const tile=stationMarkerTile(station.index);
  for(const p of stationMarkerFaces(station)){
   const g=new T.PlaneGeometry(m.faceWidth,m.faceHeight).rotateY(p.yaw).translate(p.x,m.boxY,p.z);
   const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,tile.u0+uv.getX(i)*(tile.u1-tile.u0),tile.v0+uv.getY(i)*(tile.v1-tile.v0));
   labels.push(g);
  }
 }
 const postGeom=mergeGeometries(structure,false)!,labelGeom=mergeGeometries(labels,false)!;structure.forEach(g=>g.dispose());labels.forEach(g=>g.dispose());
 const texture=markerAtlas();
 const post=new T.Mesh(postGeom,new T.MeshStandardMaterial({vertexColors:true,roughness:.82}));
 const face=new T.Mesh(labelGeom,new T.MeshStandardMaterial({map:texture,color:"#ffffff",roughness:.88}));
 post.castShadow=true;post.receiveShadow=true;face.receiveShadow=true;group.add(post,face);
 return {group,textures:texture?[texture]:[],count:stationMarkers.length,faces:labelGeom.index!.count/6,triangles:(postGeom.index!.count+labelGeom.index!.count)/3,batches:2};
}
