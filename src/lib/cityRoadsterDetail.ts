/** Visual LOD only: the licensed detailed model remains in memory. The
 * existing light-weight car is used for an aerial view or a distant parked
 * car, never changing collision, vehicle motion, or saved player progress. */
export type RoadsterDetailInput={tier:"lite"|"balanced"|"hd";loaded:boolean;carVisible:boolean;walking:boolean;top:boolean;photoCar:boolean;inspection:boolean;distance:number;previousDetailed:boolean};
export function roadsterDetail(s:RoadsterDetailInput){
 if(!s.carVisible)return "hidden" as const;
 if(!s.loaded||s.tier==="lite")return "local" as const;
 if(s.photoCar||s.inspection)return "detailed" as const;
 if(s.top)return "local" as const;
 if(!s.walking)return "detailed" as const;
 if(!Number.isFinite(s.distance))return "local" as const;
 return s.distance<=(s.previousDetailed?34:26)?"detailed" as const:"local" as const;
}
