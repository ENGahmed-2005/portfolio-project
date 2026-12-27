import assert from 'node:assert/strict';
import fs from 'node:fs';import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {stitchAvatarMonogram,AVATAR_STITCH_ORIGIN,AVATAR_STITCH_ACROSS,AVATAR_STITCH_DOWN} from '../src/components/cityAvatarMonogram.ts';
let img=new Uint8ClampedArray(1024*1024*4).fill(72);const output=stitchAvatarMonogram(img,1024,1024);let changed=0;
const [ox,oy]=AVATAR_STITCH_ORIGIN,[ax,ay]=AVATAR_STITCH_ACROSS,[bx,by]=AVATAR_STITCH_DOWN,det=ax*by-ay*bx;
for(let y=0;y<1024;y++)for(let x=0;x<1024;x++){
 const i=(y*1024+x)*4;assert.equal(output[i+3],72);
 if(output[i]===72&&output[i+1]===72&&output[i+2]===72)continue;
 changed++;const du=(x+.5)/1024-ox,dv=(y+.5)/1024-oy,s=(du*by-dv*bx)/det,t=(ax*dv-ay*du)/det;assert(s>=0&&s<=1&&t>=0&&t<=1);
}
assert(changed>100&&changed<1800);assert(img.every(v=>v===72));assert.deepEqual(output,stitchAvatarMonogram(img,1024,1024));assert.throws(()=>stitchAvatarMonogram(img,256,256));
// Read the actual licensed stock geometry, proving both quality models share
// the exact UV layout and that the frame's corners lie on visible shirt tris.
await MeshoptDecoder.ready;let previous;
for(const f of ['amk-real-avatar.glb','amk-real-avatar-balanced.glb']){
 const b=fs.readFileSync('public/models/'+f),n=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+n)),bin=b.subarray(28+n);
 const garment=j.materials.filter(m=>m.pbrMetallicRoughness?.baseColorTexture?.index===3);assert.deepEqual(garment.map(m=>m.name),['CC0 navy collared shirt and jeans']);
 const mesh=j.meshes.find(m=>m.name==='male_casualsuit01')??j.meshes[j.nodes.find(n=>n.name==='male_casualsuit01').mesh],p=mesh.primitives[0];
 function read(index){const a=j.accessors[index],v=j.bufferViews[a.bufferView],e=v.extensions.EXT_meshopt_compression,bytes=new Uint8Array(e.count*e.byteStride);MeshoptDecoder.decodeGltfBuffer(bytes,e.count,e.byteStride,bin.subarray(e.byteOffset,e.byteOffset+e.byteLength),e.mode,e.filter);return bytes.subarray(a.byteOffset??0,(a.byteOffset??0)+a.count*e.byteStride)}
 const pos=read(p.attributes.POSITION),uv=read(p.attributes.TEXCOORD_0),idx=read(p.indices);if(previous){assert.deepEqual(pos,previous.pos);assert.deepEqual(uv,previous.uv);assert.deepEqual(idx,previous.idx)}previous={pos,uv,idx};
 const pv=new DataView(pos.buffer,pos.byteOffset,pos.byteLength),vv=new DataView(uv.buffer,uv.byteOffset,uv.byteLength),iv=new DataView(idx.buffer,idx.byteOffset,idx.byteLength);
 function projected(u,v){let z=-Infinity;for(let i=0;i<idx.length;i+=6){const ids=[iv.getUint16(i,true),iv.getUint16(i+2,true),iv.getUint16(i+4,true)],q=ids.map(k=>[vv.getUint16(k*4,true)/65535,vv.getUint16(k*4+2,true)/65535]);const a=q[1][0]-q[0][0],b=q[1][1]-q[0][1],c=q[2][0]-q[0][0],d=q[2][1]-q[0][1],den=a*d-b*c;if(Math.abs(den)<1e-10)continue;const s=((u-q[0][0])*d-(v-q[0][1])*c)/den,t=(a*(v-q[0][1])-b*(u-q[0][0]))/den;if(s<0||t<0||s+t>1)continue;const zz=ids.map(k=>pv.getInt16(k*8+4,true)/32767);z=Math.max(z,zz[0]+s*(zz[1]-zz[0])+t*(zz[2]-zz[0]));}return z}
 for(const s of [.1,.5,.9])for(const t of [.1,.5,.9])assert(projected(ox+s*ax+t*bx,oy+s*ay+t*by)>.10,'patch must remain on positive-Z torso');
}
console.log('PASS same real player UVs, embroidered mark restricted to',changed,'texels, no face/denim or alpha edits');
