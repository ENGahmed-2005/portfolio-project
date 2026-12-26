"use client";

import {memo} from "react";
import {INTERIOR_ORIGIN,INTERIOR_WIDTH,INTERIOR_LENGTH,INTERIOR_EXHIBIT,INTERIOR_EXIT,interiorObstacles,type InteriorZone} from "@/lib/cityInterior";
import type {Language} from "@/lib/portfolio";
import "./cityRoomMap.css";

/** Read-only plan of the actual shared room collision layout, not a real building map. */
export default memo(function CityRoomMap({x,z,near,lang}:{x:number;z:number;near:InteriorZone;lang:Language}){
 const px=x-INTERIOR_ORIGIN.x,pz=z-INTERIOR_ORIGIN.z;
 if(!Number.isFinite(px)||!Number.isFinite(pz))return null;
 const t=(en:string,ar:string)=>lang==="ar"?ar:en;
 const desk=Math.round(Math.hypot(px-INTERIOR_EXHIBIT.x,pz-INTERIOR_EXHIBIT.z));
 const exit=Math.round(Math.hypot(px-INTERIOR_EXIT.x,pz-INTERIOR_EXIT.z));
 return <aside className="city-room-map" dir={lang==="ar"?"rtl":"ltr"} data-room-map="" aria-label={t("Room plan","مخطط الغرفة")} data-room-desk-distance={desk} data-room-exit-distance={exit}>
  <strong>{t("Room plan","مخطط الغرفة")}</strong>
  <svg viewBox="-9 -11 18 22" role="img" aria-label={t("Room, desks, exit and your position","الغرفة والأثاث والمخرج وموقعك")}>
   <rect x={-INTERIOR_WIDTH/2} y={-INTERIOR_LENGTH/2} width={INTERIOR_WIDTH} height={INTERIOR_LENGTH} rx=".4" fill="#e8d8b9" stroke="#6f785e" strokeWidth=".26"/>
   <path d="M-2.1 7.6V-5.7H2.1V7.6" fill="#b8c3a0" opacity=".35"/>
   {interiorObstacles.map((o,i)=><rect key={i} x={o.x-o.w/2} y={o.z-o.d/2} width={o.w} height={o.d} rx=".15" fill={i===0?"#a47c4d":"#827961"} stroke="#494638" strokeWidth=".13"/>)}
   <rect x="-1.1" y="9.53" width="2.2" height=".5" rx=".1" fill="#387d66" stroke="#285442" strokeWidth=".13"/>
   <g transform={`translate(${INTERIOR_EXHIBIT.x} ${INTERIOR_EXHIBIT.z})`} data-room-desk-marker=""><circle r={near==="exhibit"?1.15:.85} fill="#ac7832" stroke="#fff1cf" strokeWidth=".2"/><path d="M-.44 -.18H.44M-.34 -.18V.40M.34 -.18V.40M-.35 -.39H.35" stroke="#fff4d6" strokeWidth=".15" fill="none" strokeLinecap="round"/></g>
   <g transform={`translate(${INTERIOR_EXIT.x} ${INTERIOR_EXIT.z})`} data-room-exit-marker=""><circle r={near==="exit"?1.15:.85} fill="#367659" stroke="#fff1cf" strokeWidth=".2"/><path d="M-.36 .47V-.47H.28V.47M0 0H.57M.35 -.19.57 0 .35 .19" fill="none" stroke="#fff4d6" strokeWidth=".15" strokeLinecap="round" strokeLinejoin="round"/></g>
   <g transform={`translate(${px} ${pz})`} data-room-player="" data-room-player-x={px.toFixed(2)} data-room-player-z={pz.toFixed(2)}><circle r=".85" fill="#1d3b35" opacity=".72"/><circle r=".58" fill="#ffdc89" stroke="#1e3029" strokeWidth=".18"/><circle r=".19" fill="#1e3029"/></g>
  </svg>
  <div className="city-room-map-legend"><span><i className="room-desk-key"/>{t("Desk","الطاولة")} · {desk}{t(" m","م")}</span><span><i className="room-exit-key"/>{t("Exit","المخرج")} · {exit}{t(" m","م")}</span></div>
 </aside>
});
