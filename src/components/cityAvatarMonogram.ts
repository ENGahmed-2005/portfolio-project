/** Original AMK monogram, derived from public/icon.svg. A tiny garment
 * embroidery rather than projected portrait: no face or model change.
 * The affine frame below was measured on the common left-chest shirt UV island
 * of both local anatomical player meshes (x .055..185, y .61..69 in
 * normalized rest-space). It deliberately avoids the centre UV seam. */
export const AVATAR_STITCH_ORIGIN=[.16292,.72111] as const;
export const AVATAR_STITCH_ACROSS=[.02701,.03773] as const;
export const AVATAR_STITCH_DOWN=[-.0204,.0175] as const;
const strokes:readonly (readonly [number,number,number,number])[]=[
 [8,42,15.5,21],[15.5,21,23,42],[11.5,33,19.5,33],
 [26,42,26,21],[26,21,34,35],[34,35,42,21],[42,21,42,42],
 [45,21,45,42],[45,31,56,21],[45,31,56,42]
];
const clamp=(x:number)=>Math.max(0,Math.min(1,x));
function segmentDistance(x:number,y:number,a:readonly [number,number,number,number]){
 const dx=a[2]-a[0],dy=a[3]-a[1],t=clamp(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy));
 return Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy);
}
export function stitchAvatarMonogram(source:Uint8ClampedArray,width:number,height:number){
 if(width!==1024||height!==1024||source.length!==width*height*4)throw Error("Unexpected player garment atlas");
 const out=new Uint8ClampedArray(source),[ox,oy]=AVATAR_STITCH_ORIGIN,[ax,ay]=AVATAR_STITCH_ACROSS,[bx,by]=AVATAR_STITCH_DOWN,det=ax*by-ay*bx;
 // Match the UV frame, not a rectangular decal. Keep all other texels exact.
 for(let y=Math.floor((oy-.001)*height);y<Math.ceil((oy+ay+by+.001)*height);y++)
 for(let x=Math.floor((ox+bx-.001)*width);x<Math.ceil((ox+ax+.001)*width);x++){
  const du=(x+.5)/width-ox,dv=(y+.5)/height-oy;
  const s=(du*by-dv*bx)/det,t=(ax*dv-ay*du)/det;
  if(s<0||s>1||t<0||t>1)continue;
  const gx=5+s*54,gy=16+t*31;
  const d=Math.min(...strokes.map(a=>segmentDistance(gx,gy,a)));
  if(d>2.7)continue;
  const i=(y*width+x)*4;
  // Minute dark thread edge, warm muted yarn and alternating stitch variation.
  const coverage=clamp((2.7-d)/1.4),thread=clamp((1.7-d)/.8),weave=(x+y)%3===0?.87:1;
  const lum=(source[i]+source[i+1]+source[i+2])/3;
  const tint=[178,151,108];for(let c=0;c<3;c++){
   const yarn=(tint[c]*(.74+lum/340)*weave)*thread+source[i+c]*.52*(1-thread);
   out[i+c]=source[i+c]*(1-coverage*.86)+yarn*coverage*.86;
  }
 }
 return out;
}
