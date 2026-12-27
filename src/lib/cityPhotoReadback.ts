/** Copy WebGL's bottom-left RGBA origin to the top-left orientation of PNG. */
export function flipCityPhotoRows(bytes:Uint8Array,width:number,height:number):Uint8ClampedArray<ArrayBuffer>{
 const stride=width*4,result=new Uint8ClampedArray(bytes.length);
 for(let y=0;y<height;y++)result.set(bytes.subarray(y*stride,(y+1)*stride),(height-1-y)*stride);
 return result;
}
export type CityPhotoReadback={promise:Promise<Blob>;cancel:()=>void};
/** Enqueue the exact, freshly rendered drawing buffer into a WebGL2 pixel
 * pack buffer. Poll its own fence without blocking the UI, then PNG-encode
 * CPU pixels. No preserveDrawingBuffer, second render, network or upload. */
export function readCityPhotoAsync(gl:WebGL2RenderingContext,notify:(phase:string)=>void=()=>{}):CityPhotoReadback{
 let buffer:WebGLBuffer|null=null,fence:WebGLSync|null=null,timer:ReturnType<typeof setTimeout>|null=null,settled=false;
 let fail:(error:Error)=>void=()=>{};
 const dispose=()=>{if(timer!==null){clearTimeout(timer);timer=null}if(fence){gl.deleteSync(fence);fence=null}if(buffer){gl.deleteBuffer(buffer);buffer=null}};
 const promise=new Promise<Blob>((resolve,reject)=>{
  const rejectOnce=(reason:Error)=>{if(settled)return;settled=true;dispose();notify("error");reject(reason)};fail=rejectOnce;
  const resolveOnce=(blob:Blob|null)=>{if(settled)return;if(!blob?.size){rejectOnce(new Error("PNG failed"));return}settled=true;dispose();notify("ready");resolve(blob)};
  const width=gl.drawingBufferWidth,height=gl.drawingBufferHeight,size=width*height*4;
  if(gl.isContextLost()||!Number.isSafeInteger(size)||width<1||height<1||size>64*1024*1024){rejectOnce(new Error("Photo buffer unavailable"));return}
  try{
   buffer=gl.createBuffer();if(!buffer)throw new Error("Photo buffer unavailable");
   const prior=gl.getParameter(gl.PIXEL_PACK_BUFFER_BINDING) as WebGLBuffer|null;
   try{
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER,buffer);gl.bufferData(gl.PIXEL_PACK_BUFFER,size,gl.STREAM_READ);
    notify("enqueue");gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,0);
    fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
    if(!fence)throw new Error("Photo fence unavailable");
    gl.flush();
   }finally{gl.bindBuffer(gl.PIXEL_PACK_BUFFER,prior)}
   notify("waiting");const start=performance.now();
   const poll=()=>{timer=null;if(settled)return;try{
    if(gl.isContextLost()||!fence||!buffer)throw new Error("Photo buffer unavailable");
    const status=gl.clientWaitSync(fence,0,0);
    if(status===gl.WAIT_FAILED)throw new Error("Photo read failed");
    if(status===gl.TIMEOUT_EXPIRED){if(performance.now()-start>45000)throw new Error("Photo GPU timed out");timer=setTimeout(poll,24);return}
    if(status!==gl.ALREADY_SIGNALED&&status!==gl.CONDITION_SATISFIED)throw new Error("Photo read failed");
    notify("copy");const pixels=new Uint8Array(size),previous=gl.getParameter(gl.PIXEL_PACK_BUFFER_BINDING) as WebGLBuffer|null;
    try{gl.bindBuffer(gl.PIXEL_PACK_BUFFER,buffer);gl.getBufferSubData(gl.PIXEL_PACK_BUFFER,0,pixels)}finally{gl.bindBuffer(gl.PIXEL_PACK_BUFFER,previous)}
    if(!pixels.some((value,index)=>index%4===3&&value>0))throw new Error("Photo read failed");
    dispose();const frame=document.createElement("canvas");frame.width=width;frame.height=height;
    const ctx=frame.getContext("2d",{willReadFrequently:true});if(!ctx)throw new Error("Photo PNG unavailable");
    ctx.putImageData(new ImageData(flipCityPhotoRows(pixels,width,height),width,height),0,0);notify("encoding");
    frame.toBlob(resolveOnce,"image/png");
   }catch(error){rejectOnce(error instanceof Error?error:new Error("Photo read failed"))}};
   timer=setTimeout(poll,0);
  }catch(error){rejectOnce(error instanceof Error?error:new Error("Photo read failed"))}
 });
 return{promise,cancel(){fail(new Error("Photo mode closed"))}};
}
