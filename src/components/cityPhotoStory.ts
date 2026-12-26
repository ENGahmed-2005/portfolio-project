/** Original local portrait card made from the visitor's real canvas capture.
 * No generated scene, external font/image request, upload, or album mutation. */
export const STORY_WIDTH=1080,STORY_HEIGHT=1920;
export function storyFrame(w:number,h:number){const scale=Math.min(960/w,900/h),width=Math.round(w*scale),height=Math.round(h*scale);return {x:Math.round((STORY_WIDTH-width)/2),y:Math.round(965-height/2),width,height}}
async function decode(blob:Blob):Promise<{image:CanvasImageSource;width:number;height:number;release:()=>void}>{
 if(typeof createImageBitmap==="function"){try{const image=await createImageBitmap(blob);return {image,width:image.width,height:image.height,release:()=>image.close()}}catch{/* HTML image fallback */}}
 const url=URL.createObjectURL(blob),image=new Image();try{await new Promise<void>((resolve,reject)=>{image.onload=()=>resolve();image.onerror=()=>reject(new Error("story-image"));image.src=url});return {image,width:image.naturalWidth,height:image.naturalHeight,release:()=>URL.revokeObjectURL(url)}}catch(e){URL.revokeObjectURL(url);throw e}
}
export async function renderCityStoryCard(blob:Blob,lang:"ar"|"en",label:string):Promise<Blob>{
 const source=await decode(blob);try{if(source.width<1||source.height<1)throw new Error("story-image");
 const canvas=document.createElement("canvas");canvas.width=STORY_WIDTH;canvas.height=STORY_HEIGHT;const ctx=canvas.getContext("2d");if(!ctx)throw new Error("story-context");
 const w=STORY_WIDTH,h=STORY_HEIGHT;ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";ctx.fillStyle="#19382f";ctx.fillRect(0,0,w,h);
 // Dimmed same-scene backdrop and an intact, uncropped framed original.
 const cover=Math.max(w/source.width,h/source.height),cw=source.width*cover,ch=source.height*cover;ctx.save();ctx.filter="blur(24px)";ctx.drawImage(source.image,(w-cw)/2,(h-ch)/2,cw,ch);ctx.restore();
 const gradient=ctx.createLinearGradient(0,0,0,h);gradient.addColorStop(0,"#122b26f5");gradient.addColorStop(.44,"#17392cc9");gradient.addColorStop(1,"#122b26fa");ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h);
 ctx.strokeStyle="#d7b876";ctx.lineWidth=3;ctx.strokeRect(42,42,w-84,h-84);
 const ar=lang==="ar",edge=ar?w-72:72;ctx.direction=ar?"rtl":"ltr";ctx.textAlign=ar?"right":"left";ctx.textBaseline="alphabetic";
 const text=(value:string,font:string,color:string,y:number,max=936)=>{ctx.font=font;ctx.fillStyle=color;ctx.fillText(value,edge,y,max)};
 text("AMK", "bold 96px Arial, sans-serif","#edce8d",244);text(ar?"المدينة الإبداعية":"CREATIVE CITY","bold 60px Arial, sans-serif","#fff0d4",336);text(ar?"غزة · فلسطين | لقطة من عالم اللعبة":"Gaza · Palestine | In-game photograph","31px Arial, sans-serif","#dfd9bb",410);
 const frame=storyFrame(source.width,source.height);ctx.fillStyle="#10241f";ctx.fillRect(frame.x-5,frame.y-5,frame.width+10,frame.height+10);ctx.drawImage(source.image,frame.x,frame.y,frame.width,frame.height);ctx.strokeStyle="#e1c483";ctx.lineWidth=4;ctx.strokeRect(frame.x-2,frame.y-2,frame.width+4,frame.height+4);
 text(label,"bold 49px Arial, sans-serif","#fff0d4",1480);text(ar?"أحمد الكحلوت":"Ahmed Al-Kahlout","bold 38px Arial, sans-serif","#f0d49b",1580);text("PERN STACK DEVELOPER","32px Arial, sans-serif","#e0e3ce",1640);text(ar?"معرض أعمال تفاعلي · صورة فعلية من المشهد":"Interactive portfolio · actual rendered scene","26px Arial, sans-serif","#bdcdb8",1720);
 return await new Promise<Blob>((resolve,reject)=>canvas.toBlob(card=>card?resolve(card):reject(new Error("story-export")),"image/png"));
 }finally{source.release()}
}
