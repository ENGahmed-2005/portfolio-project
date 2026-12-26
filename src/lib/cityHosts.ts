// Floating guides on the east sidewalk. Keep the station bays clear.
export const hosts = [
 {id:"wave",en:"Wave",ar:"موج",x:7.5,z:83,color:"#0bbab0"},
 {id:"spark",en:"Spark",ar:"شرارة",x:7.7,z:-2.6,color:"#ff902e"}
] as const;
export type Host = typeof hosts[number];
export function nearbyHost(x:number,z:number,walking:boolean){
 return walking ? hosts.find(h=>Math.hypot(h.x-x,h.z-z)<=4.2) : undefined;
}
