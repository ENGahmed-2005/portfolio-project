/** Locally drawn ordinary storefront display atlas. No new interaction,
 * geography, or physics. The quiet neighbourhood is excluded. */
export const STORE_DISPLAY_SIZE=1024;
export const STORE_TILE_SIZE=256;
export const STORE_TILE_GUTTER=8;
export const STORE_CATEGORY_COUNT=6;
export const STORE_SHUTTER_COUNT=3;
export function ordinaryStorefront(x:number,z:number){
 return Number.isFinite(x)&&Number.isFinite(z)&&x>=-126&&x<=169&&Math.abs(z)<=115;
}
export function storeDisplayIndex(category:number,side:number){
 const k=Number.isInteger(category)&&category>=0&&category<STORE_CATEGORY_COUNT?category:0;
 return k*2+(side>0?1:0);
}
export function storeShutterIndex(index:number){
 return STORE_CATEGORY_COUNT*2+((Math.trunc(Number.isFinite(index)?index:0)%STORE_SHUTTER_COUNT)+STORE_SHUTTER_COUNT)%STORE_SHUTTER_COUNT;
}
export function storeTileRect(index:number){
 if(!Number.isInteger(index)||index<0||index>=STORE_CATEGORY_COUNT*2+STORE_SHUTTER_COUNT)throw new RangeError("invalid display atlas tile");
 const x=index%4*STORE_TILE_SIZE,y=Math.floor(index/4)*STORE_TILE_SIZE,pad=STORE_TILE_GUTTER;
 return {x,y,innerX:x+pad,innerY:y+pad,size:STORE_TILE_SIZE-2*pad};
}
/** Three's CanvasTexture is y-flipped on upload. Keep an inset to guard mips
 * and sample within a single tile regardless of facade orientation. */
export function storeTileUv(index:number,u:number,v:number){
 const r=storeTileRect(index),s=STORE_DISPLAY_SIZE;
 return [(r.innerX+.5+(r.size-1)*u)/s,1-(r.innerY+.5+(r.size-1)*(1-v))/s] as const;
}

export type StoreBuilding={x:number;z:number;w:number;d:number;h:number;damaged?:boolean;district?:string};
export type StorePoint={x:number;z:number;radius?:number};
function storeRandom(n:number){let s=n>>>0;return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}}
function distanceToAxis(v:number,axes:readonly number[]){
 let best=Number.POSITIVE_INFINITY,target=v;
 for(const a of axes)if(Math.abs(v-a)<best){best=Math.abs(v-a);target=a}
 return {distance:best,side:target<v?-1:1};
}
/** The existing exact shop selection and random sequence, shared by the
 * architecture shell and storefront renderer so ground-floor windows never
 * pierce an existing shop. No additions or repositioning. */
export function describeStorefront(p:StoreBuilding,bridges:readonly number[],crossStreets:readonly number[],protectedPoints:readonly StorePoint[]=[]){
 const random=storeRandom(Math.round(p.x*109)^Math.round(p.z*917)^37),xx=distanceToAxis(p.x,bridges),zz=distanceToAxis(p.z,crossStreets);
 const alongX=zz.distance-p.d/2<xx.distance-p.w/2,side=alongX?zz.side:xx.side,span=alongX?p.w:p.d,depth=alongX?p.d:p.w;
 const signKind=Math.floor(random()*STORE_CATEGORY_COUNT),facadeGap=alongX?zz.distance-p.d/2-3.15:xx.distance-p.w/2-2.75;
 const pointX=alongX?p.x:p.x+side*(p.w/2+1),pointZ=alongX?p.z+side*(p.d/2+1):p.z;
 const nearProtected=protectedPoints.some(q=>Math.abs(pointX-q.x)<2.4+(q.radius??3)&&Math.abs(pointZ-q.z)<2.4+(q.radius??3));
 const retail=!p.damaged&&span>=5&&p.h>=3.8&&facadeGap<6.4&&!nearProtected&&random()<.36;
 const closed=retail&&random()<.27;
 const upgrade=retail&&ordinaryStorefront(p.x,p.z)&&p.district!=="memory";
 const face=(alongX?0:2)+(side===1?1:0),width=Math.min(5.3,span*.65);
 return {random,alongX,side,span,depth,signKind,facadeGap,retail,closed,upgrade,width,face};
}
export function storefrontOpeningOverlap(face:number,level:number,center:number,outerWidth:number,opening:{face:number;width:number}|undefined){
 return !!opening&&face===opening.face&&level===0&&Math.abs(center)<(outerWidth+opening.width)/2+.12;
}
