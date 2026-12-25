/** Deterministic longitude-wrapped local cloud field. No remote media, no
 * simulation or animation. A small image is drawn once per daylight preset. */
const smooth=(a:number,b:number,x:number)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
function hash(x:number,y:number){let i=Math.imul(x+157,0x45d9f3b)^Math.imul(y+171,0x27d4eb2d);i=Math.imul(i^(i>>>16),0x45d9f3b);return ((i^(i>>>16))>>>0)/4294967295}
function value(u:number,v:number,cols:number,rows:number){const xx=u*cols,yy=v*rows,x=Math.floor(xx),y=Math.floor(yy),tx=smooth(0,1,xx-x),ty=smooth(0,1,yy-y),mod=(i:number)=>(i%cols+cols)%cols;
 const a=hash(mod(x),y),b=hash(mod(x+1),y),c=hash(mod(x),y+1),d=hash(mod(x+1),y+1);
 return (a*(1-tx)+b*tx)*(1-ty)+(c*(1-tx)+d*tx)*ty;
}
/** Broad stratocumulus and thin seaward wisps, fading at the pole/horizon.
 * Input longitude is periodic, with no seam at the equirectangular edge. */
export function coastalCloud(u:number,v:number){
 if(v<.13||v>.495)return {opacity:0,light:0};
 const a=value(u,v,12,31),b=value(u+.21,v+.07,32,67),c=value(u+.32,v-.03,80,123),d=value(u-.17,v+.04,160,251);
 const noise=.53*a+.27*b+.14*c+.06*d;
 const belt=smooth(.16,.28,v)*(1-smooth(.44,.495,v));
 const wisps=smooth(.28,.37,v)*(1-smooth(.45,.49,v))*.075;
 const opacity=smooth(.48,.68,noise)*belt*.84+smooth(.62,.79,.72*b+.28*c)*wisps;
 return {opacity:Math.min(.86,opacity),light:smooth(.49,.74,noise)};
}
export function paintCoastalClouds(ctx:CanvasRenderingContext2D,width:number,height:number,mode:"morning"|"sunset"){
 const cloud=document.createElement("canvas");cloud.width=384;cloud.height=192;const g=cloud.getContext("2d")!,image=g.createImageData(cloud.width,cloud.height);
 const hi=mode==="morning"?[251,250,241]:[255,220,186],lo=mode==="morning"?[176,192,200]:[174,146,160];
 for(let y=0;y<cloud.height;y++)for(let x=0;x<cloud.width;x++){
  const {opacity,light}=coastalCloud(x/cloud.width,y/cloud.height),i=(y*cloud.width+x)*4;const tint=.28+.72*light;
  for(let k=0;k<3;k++)image.data[i+k]=Math.round(lo[k]+(hi[k]-lo[k])*tint);
  image.data[i+3]=Math.round(opacity*255);
 }
 g.putImageData(image,0,0);ctx.drawImage(cloud,0,0,width,height);
}
