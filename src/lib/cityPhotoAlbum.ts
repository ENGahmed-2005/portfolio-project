/** Local-only album. Never touches story progress, network, or the cache.
 * Each user-initiated save is a genuine PNG. No silent eviction: if full,
 * the visitor must explicitly remove one of their own photos. */
import type {CityLightMode} from "./cityLighting";
import type {CityPhotoPose} from "./cityPhoto";
export type CityAlbumMetadata={en:string;ar:string;light:CityLightMode;subject:CityPhotoPose["subject"]};
export type CityAlbumPhoto=CityAlbumMetadata&{id:string;createdAt:number;blob:Blob};
export const CITY_ALBUM_LIMIT=6,MAX_PHOTO_BYTES=8*1024*1024,MAX_ALBUM_BYTES=24*1024*1024;
export const CITY_ALBUM_DB="amk-city-photo-album-v1";
const STORE="photos";
function database(){return new Promise<IDBDatabase>((resolve,reject)=>{
 if(typeof indexedDB==="undefined"){reject(new Error("album-storage"));return}
 const req=indexedDB.open(CITY_ALBUM_DB,1);
 req.onupgradeneeded=()=>{const db=req.result;if(!db.objectStoreNames.contains(STORE))db.createObjectStore(STORE,{keyPath:"id"});};
 req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error??new Error("album-storage"));req.onblocked=()=>reject(new Error("album-storage"));
})}
function finish(tx:IDBTransaction){return new Promise<void>((resolve,reject)=>{tx.oncomplete=()=>resolve();tx.onabort=()=>reject(tx.error??new Error("album-storage"));tx.onerror=()=>reject(tx.error??new Error("album-storage"));})}
function request<T>(r:IDBRequest<T>){return new Promise<T>((resolve,reject)=>{r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error??new Error("album-storage"));})}
export function photoFitsAlbum(sizes:readonly number[],candidate:number){
 return Number.isFinite(candidate)&&candidate>0&&candidate<=MAX_PHOTO_BYTES&&sizes.length<CITY_ALBUM_LIMIT&&sizes.every(n=>Number.isFinite(n)&&n>=0)&&sizes.reduce((a,b)=>a+b,0)+candidate<=MAX_ALBUM_BYTES;
}
export async function readCityAlbum(){
 const db=await database();try{
  return (await request(db.transaction(STORE,"readonly").objectStore(STORE).getAll()) as CityAlbumPhoto[]).sort((a,b)=>b.createdAt-a.createdAt||b.id.localeCompare(a.id));
 }finally{db.close()}
}
export async function writeCityAlbum(blob:Blob,metadata:CityAlbumMetadata){
 if(blob.type!=="image/png"||blob.size<=0)throw new Error("album-invalid");
 if(blob.size>MAX_PHOTO_BYTES)throw new Error("album-size");
 const db=await database();
 try{
  // Read/check/write in one readwrite transaction, serial even across tabs.
  // Using IDB event callbacks ensures transaction is active when put() runs.
  const tx=db.transaction(STORE,"readwrite"),store=tx.objectStore(STORE);
  let result:CityAlbumPhoto|null=null,full=false,failed=false;
  const all=store.getAll();
  all.onsuccess=()=>{
   const rows=all.result as CityAlbumPhoto[];
   if(!photoFitsAlbum(rows.map(r=>r.blob.size),blob.size)){full=true;return}
   const id=typeof crypto.randomUUID==="function"?crypto.randomUUID():Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,"0")).join("");
   result={id,createdAt:Date.now(),...metadata,blob};
   try{const add=store.add(result);add.onerror=()=>{failed=true}}catch{failed=true;tx.abort()}
  };
  await finish(tx);
  if(full)throw new Error("album-full");if(failed||!result)throw new Error("album-storage");
  return result;
 }finally{db.close()}
}
export async function deleteCityAlbumPhoto(id:string){
 const db=await database();try{
  const tx=db.transaction(STORE,"readwrite");tx.objectStore(STORE).delete(id);await finish(tx);
 }finally{db.close()}
}
