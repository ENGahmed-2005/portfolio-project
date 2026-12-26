import {canals,crossStreets,heightAt} from "./city";
export type WetPatch={x:number;z:number;y:number;w:number;d:number;angle:number};
/** Original deterministic wet patches on flat/graded ordinary road surfaces; decorative only. */
export const wetRoadPatches:readonly WetPatch[]=(()=>{
 let seed=4881;const r=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const patches:WetPatch[]=[];
 for(const lane of [0,-25.5,25.5,45,-45])for(let z=-185;z<193;z+=14){
  const zz=z+(r()-.5)*3.5;
  if(canals.some(c=>Math.abs(c.z-zz)<c.width/2+4)||crossStreets.some(v=>Math.abs(v-zz)<4))continue;
  const x=lane+(r()>.5?1:-1)*(lane===0?2.2+r()*1.9:.6+r()*.75);
  const y=heightAt(x,zz);
  if(y>.8||y<-.02||!Number.isFinite(y))continue;
  patches.push({x,z:zz,y:y+.143,w:.56+r()*.65,d:1.2+r()*2.5,angle:(r()-.5)*.32});
 }
 return patches;
})();
