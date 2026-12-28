/** Original labels for the fictional portfolio city; no real street names.
 * All panels face northbound visitors (+Z face, so +X is right on the panel).
 * Their arrows point toward actual bay approach coordinates, not shortcuts. */
export type WayfindingArrow="ahead"|"ahead-left"|"ahead-right";
export type WayfindingPanel={
 id:string; x:number; z:number; ar:string; en:string; arrow:WayfindingArrow;
 target:{x:number;z:number}; station?:string;
};
export const cityWayfindingPanels:readonly WayfindingPanel[]=[
 {id:"trail",x:-6,z:76,ar:"مسار المشاريع",en:"Project trail",arrow:"ahead",target:{x:0,z:43}},
 {id:"beginning",x:-6,z:48,ar:"بداية الرحلة",en:"The beginning",arrow:"ahead-left",target:{x:-7,z:34},station:"experience"},
 {id:"school",x:6,z:48,ar:"خطوة",en:"Khotwa",arrow:"ahead-right",target:{x:7,z:29},station:"khotwa"},
 {id:"library",x:-6,z:6,ar:"مكتبة رُكزة",en:"Rukza library",arrow:"ahead-left",target:{x:-8,z:-5},station:"rukza"},
 {id:"cafe",x:6,z:6,ar:"مطعم منيو بايلوت",en:"MenuPilot café",arrow:"ahead-right",target:{x:8,z:0},station:"menupilot"},
 // The remaining destinations now have their own approach boards. Pole
 // locations are existing street fixtures; only signage has been extended.
 {id:"academy",x:6,z:76,ar:"أكاديمية المهارات",en:"Skills academy",arrow:"ahead-right",target:{x:49,z:67},station:"skills"},
 {id:"studio",x:-6,z:-8,ar:"استوديو AMK",en:"AMK studio",arrow:"ahead-left",target:{x:-8,z:-33},station:"process"},
 {id:"contact",x:6,z:-8,ar:"برج التواصل",en:"Contact tower",arrow:"ahead-right",target:{x:9,z:-35},station:"contact"},
 {id:"archive",x:-6,z:-50,ar:"معرض المشاريع",en:"Project archive",arrow:"ahead-left",target:{x:-51,z:-71},station:"archive"},
 {id:"services",x:6,z:-50,ar:"ورشة الخدمات",en:"Creative workshop",arrow:"ahead-right",target:{x:50,z:-68},station:"services"},

];
export const WAYFINDING_PANEL={width:2.7,height:.9,depth:.18,y:3.88,offset:.52,extensionBottom:3.16,extensionTop:4.26} as const;
export const WAYFINDING_ATLAS={width:768,height:640,tileWidth:384,tileHeight:128,padding:5} as const;
export function wayfindingPanelCenter(p:WayfindingPanel){return {x:p.x+Math.sign(p.x)*WAYFINDING_PANEL.offset,z:p.z,y:WAYFINDING_PANEL.y}}
export function wayfindingTile(i:number){
 const {width,height,tileWidth,tileHeight,padding}=WAYFINDING_ATLAS;
 const x=(i%2)*tileWidth,y=Math.floor(i/2)*tileHeight;
 return {x,y,u0:(x+padding)/width,u1:(x+tileWidth-padding)/width,v0:1-(y+tileHeight-padding)/height,v1:1-(y+padding)/height};
}
/** Camera-only obstruction; underside is clear even for jumping pedestrians.
 * Existing ground motion and lamp footprints are unchanged. */
export const wayfindingCameraObstacles=cityWayfindingPanels.flatMap(p=>{
 const c=wayfindingPanelCenter(p),g=WAYFINDING_PANEL;
 return [{x:c.x,z:c.z,w:g.width,d:g.depth+.025,h:g.height,bottom:g.y-g.height/2},
 {x:p.x,z:p.z,w:.14,d:.14,h:g.extensionTop-g.extensionBottom,bottom:g.extensionBottom}];
});
