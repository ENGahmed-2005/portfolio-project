/** Original procedural facade glazing, shared by every ordinary facade tile.
 * No photography, addresses, real occupants, geometry, or network assets. */
export const WINDOW_ATLAS_TILE=64;
export const WINDOW_ATLAS_PAD=8;
export const WINDOW_ATLAS_COLS=4;
export const WINDOW_ATLAS_ROWS=2;
export const WINDOW_ATLAS_WIDTH=WINDOW_ATLAS_COLS*WINDOW_ATLAS_TILE;
export const WINDOW_ATLAS_HEIGHT=WINDOW_ATLAS_ROWS*WINDOW_ATLAS_TILE;
export const WINDOW_ATLAS_COUNT=WINDOW_ATLAS_COLS*WINDOW_ATLAS_ROWS;
const inner=WINDOW_ATLAS_TILE-WINDOW_ATLAS_PAD*2;
type RGB=readonly [number,number,number];
type WindowBuilding={x:number;z:number;damaged?:boolean;district?:string};
/** Style choice is independent of the building RNG so that all existing
 * geometry, storefront slots, damage and architecture remain unchanged. */
export function windowStyle(p:WindowBuilding,face:number,bay:number,level:number){
 // Preserve the quiet neighbourhood and every damaged shell exactly.
 if(p.damaged||p.district==="memory"||Math.hypot(p.x-116,p.z+155)<48)return 0;
 let h=(Math.imul(Math.round(p.x*100),73856093)^Math.imul(Math.round(p.z*100),19349663)^Math.imul(face+1,83492791)^Math.imul(bay+1,2654435761)^Math.imul(level+1,1597334677))>>>0;
 h=Math.imul(h^(h>>>16),2246822507)>>>0;h=Math.imul(h^(h>>>13),3266489909)>>>0;h=(h^(h>>>16))>>>0;
 return [1,1,2,3,4,5,6,7][h%8];
}
/** Sample inside the replicated 8-pixel pad; standard plane UV orientation
 * matches bottom-origin DataTexture pixels. */
export function windowAtlasUv(tile:number,u:number,v:number):[number,number]{
 const col=tile%WINDOW_ATLAS_COLS,row=Math.floor(tile/WINDOW_ATLAS_COLS);
 const edge=WINDOW_ATLAS_PAD+.5,range=inner-1;
 return [(col*WINDOW_ATLAS_TILE+edge+u*range)/WINDOW_ATLAS_WIDTH,(row*WINDOW_ATLAS_TILE+edge+v*range)/WINDOW_ATLAS_HEIGHT];
}
const clamp=(v:number,lo:number,hi:number)=>Math.min(hi,Math.max(lo,v));
const byte=(v:number)=>Math.round(clamp(v,0,255));
const mix=(a:RGB,b:RGB,t:number):RGB=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
const glass:readonly RGB[]=[[255,255,255],[101,132,137],[116,143,144],[107,136,147],[122,142,141],[104,131,129],[113,137,140],[121,142,144]];
const fabric:readonly RGB[]=[[255,255,255],[0,0,0],[180,164,140],[167,155,137],[194,182,158],[140,151,139],[167,150,123],[167,171,156]];
/** Atlas is 256x128 per map, two local RGBA byte arrays (base + warm
 * emission mask). A white tile preserves unchanged glass and emission. */
export function createWindowAtlasPixels(){
 const rgba=new Uint8Array(WINDOW_ATLAS_WIDTH*WINDOW_ATLAS_HEIGHT*4),emission=new Uint8Array(rgba.length),roughness=new Uint8Array(rgba.length);
 for(let tile=0;tile<WINDOW_ATLAS_COUNT;tile++){
  const col=tile%WINDOW_ATLAS_COLS,row=Math.floor(tile/WINDOW_ATLAS_COLS);
  for(let yy=0;yy<WINDOW_ATLAS_TILE;yy++)for(let xx=0;xx<WINDOW_ATLAS_TILE;xx++){
   const u=clamp(xx-WINDOW_ATLAS_PAD,0,inner-1)/(inner-1),v=clamp(yy-WINDOW_ATLAS_PAD,0,inner-1)/(inner-1);
   const i=((row*WINDOW_ATLAS_TILE+yy)*WINDOW_ATLAS_WIDTH+col*WINDOW_ATLAS_TILE+xx)*4;
   let c:RGB=[255,255,255],e=255,r=140;
   if(tile!==0){
    // Broad sky reflection, subtly different tint and density in each pane.
    const reflection=Math.max(0,1-Math.abs(v-(.24+u*.75))/.21)*13;
    const shade=(v-.5)*19+reflection+Math.sin(u*12.4+v*4.5)*2;
    c=glass[tile].map(n=>n+shade) as unknown as RGB;
    e=tile===1?226:tile===7?164:195;r=53+tile*2+Math.sin(u*14+v*9)*3;
    // The cloth lives behind the pane: fine folds instead of painted flat blocks.
    const left=tile===2&&u<.44+.035*Math.sin(v*7);
    const right=tile===3&&u>.55+.04*Math.sin(v*6);
    const paired=tile===4&&(u<.25+.02*Math.sin(v*6)||u>.75-.025*Math.sin(v*6));
    const blind=tile===5&&v>.40;
    const lowered=tile===6&&v>.17;
    const sheer=tile===7&&u>.11&&u<.91;
    if(left||right||paired||blind||lowered||sheer){
     const folds=blind||lowered?Math.sin(v*68)*5.5:Math.sin(u*44+Math.sin(v*6)*.65)*8;
     const textile=fabric[tile].map(n=>n+folds+(v-.5)*11) as unknown as RGB;
     c=mix(c,textile,sheer?.64:.88);
     e=blind?146:lowered?105:sheer?179:204;r=sheer?142:196+folds*.55;
    }
    // Narrow window mullion, shared with existing HD modelled centre bar.
    if(Math.abs(u-.5)<.025){c=[79,91,90];e=70;r=190}
    if(v<.026||v>.974){c=mix(c,[83,96,94],.55);e*=.55;r=174}
   }
   rgba[i]=byte(c[0]);rgba[i+1]=byte(c[1]);rgba[i+2]=byte(c[2]);rgba[i+3]=255;
   emission[i]=emission[i+1]=emission[i+2]=byte(e);emission[i+3]=255;
   roughness[i]=roughness[i+1]=roughness[i+2]=byte(r);roughness[i+3]=255;
  }
 }
 return {rgba,emission,roughness,width:WINDOW_ATLAS_WIDTH,height:WINDOW_ATLAS_HEIGHT};
}
