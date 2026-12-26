import * as T from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
import {cityWayfindingPanels,wayfindingPanelCenter,wayfindingTile,WAYFINDING_PANEL as panel,WAYFINDING_ATLAS as atlas} from "@/lib/cityWayfinding";

function paintAtlas(){
 const c=document.createElement("canvas");c.width=atlas.width;c.height=atlas.height;
 const g=c.getContext("2d");if(!g)return null;
 g.fillStyle="#304f46";g.fillRect(0,0,c.width,c.height);
 cityWayfindingPanels.forEach((p,i)=>{
  const tile=wayfindingTile(i);g.save();g.translate(tile.x,tile.y);
  g.fillStyle="#304f46";g.fillRect(0,0,atlas.tileWidth,atlas.tileHeight);
  g.strokeStyle="#dcc799";g.lineWidth=2;g.strokeRect(9,9,366,110);
  // An actual arrow drawn as a symbol, not font-dependent glyphs; the tile
  // direction is fixed for a northbound visitor regardless of page locale.
  const dir=p.arrow==="ahead-left"?-1:p.arrow==="ahead-right"?1:0;
  const ax=51,ay=64,dx=dir*.707,dy=dir===0?-1:-.707;
  const tx=ax+dx*25,ty=ay+dy*25;
  g.strokeStyle="#f4d397";g.lineWidth=7;g.lineCap="round";g.lineJoin="round";
  g.beginPath();g.moveTo(ax-dx*23,ay-dy*23);g.lineTo(tx,ty);
  g.moveTo(tx-dx*15-dy*12,ty-dy*15+dx*12);g.lineTo(tx,ty);g.lineTo(tx-dx*15+dy*12,ty-dy*15-dx*12);g.stroke();
  g.strokeStyle="#b8aa844f";g.lineWidth=1.5;g.beginPath();g.moveTo(94,20);g.lineTo(94,108);g.stroke();
  g.textAlign="center";g.textBaseline="middle";g.fillStyle="#f8ecd1";
  g.direction="rtl";g.font="bold 43px Arial,sans-serif";g.fillText(p.ar,232,43,258);
  g.direction="ltr";g.font="bold 28px Arial,sans-serif";g.fillStyle="#e8d3aa";g.fillText(p.en,232,88,258);
  g.restore();
 });
 const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=2;return texture;
}
export function addCityWayfinding(parent:T.Object3D){
 const group=new T.Group();group.name="AMK physical project wayfinding";parent.add(group);
 const material=new T.MeshStandardMaterial({color:"#495e51",roughness:.83,metalness:.1});
 const texture=paintAtlas();const signMaterial=new T.MeshStandardMaterial({map:texture,color:"#ffffff",roughness:.85});
 const boxes:T.BufferGeometry[]=[],faces:T.BufferGeometry[]=[];
 for(const [i,p] of cityWayfindingPanels.entries()){
  const c=wayfindingPanelCenter(p);
  // A short continuous upright fastened to the existing lamp post.
  const h=panel.extensionTop-panel.extensionBottom;
  boxes.push(new T.BoxGeometry(.14,h,.14).translate(p.x,panel.extensionBottom+h/2,p.z));
  boxes.push(new T.BoxGeometry(panel.width,panel.height,panel.depth).translate(c.x,c.y,c.z));
  const plane=new T.PlaneGeometry(panel.width-.027,panel.height-.027).translate(c.x,c.y,c.z+panel.depth/2+.002);
  const uv=plane.getAttribute("uv"),tile=wayfindingTile(i);
  for(let j=0;j<uv.count;j++)uv.setXY(j,tile.u0+uv.getX(j)*(tile.u1-tile.u0),tile.v0+uv.getY(j)*(tile.v1-tile.v0));
  faces.push(plane);
 }
 const geom=mergeGeometries(boxes,false)!,face=mergeGeometries(faces,false)!;
 boxes.forEach(g=>g.dispose());faces.forEach(g=>g.dispose());
 const structure=new T.Mesh(geom,material),labels=new T.Mesh(face,signMaterial);
 structure.castShadow=true;structure.receiveShadow=true;labels.receiveShadow=true;
 group.add(structure,labels);
 return {group,textures:texture?[texture]:[],count:cityWayfindingPanels.length,
  triangles:(geom.index!.count+face.index!.count)/3,batches:2};
}
