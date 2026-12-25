"use client";
import {memo,useId} from "react";
import {radarOffset,type ArenaRadar,type ArenaRadarBot} from "@/lib/cityArenaRadar";
import type {Language} from "@/lib/portfolio";
import "./cityArenaRadar.css";
const colors:Record<ArenaRadarBot["kind"],string>={tracker:"#eac174",runner:"#ff9e71",buffer:"#8bd2ae",orbiter:"#9dcdf4"};
export const CityArenaRadar=memo(function CityArenaRadar({radar:r,lang}:{radar:ArenaRadar;lang:Language}){
 const ar=lang==="ar",id=useId().replace(/:/g,""),p=radarOffset(r.player,r.center),size=r.maxRadius+1.5;
 return <svg className="city-arena-radar" data-arena-radar="" viewBox={[-size,-size,2*size,2*size].join(" ")}
  role="img" aria-label={ar?"رادار تحدي برمجي: "+r.bots.length+" أخطاء، "+r.pickups.length+" إمدادات":"Debug arena radar: "+r.bots.length+" glitches, "+r.pickups.length+" pickups"}
  data-radius={r.radius} data-pulse-radius={r.pulseRadius} data-center-x={r.center.x} data-center-z={r.center.z}
  data-player-x={r.player.x} data-player-z={r.player.z} data-heading={r.heading}
  data-wave={r.wave} data-phase={r.phase} data-energy={r.energy} data-stamina={r.stamina} data-pulse-ready={r.pulseReady?"yes":"no"} data-dodge-ready={r.dodgeReady?"yes":"no"}>
  <defs><clipPath id={id}><circle r={r.maxRadius+.3}/></clipPath></defs>
  <rect x={-size} y={-size} width={size*2} height={size*2} rx="2" fill="#162e26"/>
  <circle r={r.maxRadius} fill="#1e3d34" stroke="#758d77" strokeWidth=".22" strokeDasharray=".6 .35"/>
  {[5,10].map(x=><circle key={x} r={x} stroke="#527061" strokeWidth=".15" fill="none"/>)}
  <path d={`M${-r.maxRadius} 0 H${r.maxRadius} M0 ${-r.maxRadius} V${r.maxRadius}`} stroke="#648071" strokeWidth=".15"/>
  <circle r={r.radius} fill="none" stroke="#9acb9d" strokeWidth=".33"/>
  <g clipPath={`url(#${id})`}>
   <circle cx={p.x} cy={p.z} r={r.pulseRadius} fill={r.pulseReady?"#f0c87515":"#afc0aa0a"} stroke={r.pulseReady?"#ffd28b":"#839b87"} strokeWidth=".22" strokeDasharray=".40 .24" data-pulse-circle=""/>
   {r.pickups.map(k=>{const a=radarOffset(k,r.center),color=k.kind==="energy"?"#c1e5a4":k.kind==="stamina"?"#f4d18a":"#9acbfc";return <g key={k.id} data-radar-pickup={k.kind} data-x={k.x} data-z={k.z} transform={`translate(${a.x} ${a.z})`}>
    <circle r=".81" fill="#213d33" stroke={color} strokeWidth=".22"/>
    {k.kind==="energy"?<path d="M-.43 0H.43M0-.43V.43" stroke={color} strokeWidth=".25"/>:k.kind==="stamina"?<path d="M.12-.53L-.32.13H.02L-.12.53L.32-.13H-.02Z" fill={color}/>:<circle r=".36" stroke={color} strokeWidth=".25" fill="none"/>}</g>})}
   {r.bots.map(b=>{const a=radarOffset(b,r.center),to=radarOffset({x:b.targetX,z:b.targetZ},r.center),c=colors[b.kind],warning=b.intent==="warning"||b.intent==="dash";return <g key={b.id} data-radar-bot={b.id} data-kind={b.kind} data-intent={b.intent} data-hp={b.hp} data-x={b.x} data-z={b.z}>
     {warning&&<><circle cx={a.x} cy={a.z} r="1.16" stroke="#ffbf7e" strokeDasharray=".32 .22" strokeWidth=".20" fill="none"/>{b.kind==="runner"&&<path d={`M${a.x} ${a.z}L${to.x} ${to.z}`} stroke="#ffad73" strokeWidth=".18" strokeDasharray=".32 .24"/>}</>}
     {b.kind==="runner"||b.kind==="orbiter"?<path d={`M${a.x} ${a.z-.60}l 0.60 0.60 -0.60 0.60 -0.60 -0.60 Z`} fill={c} stroke="#233a30" strokeWidth=".15"/>:b.kind==="buffer"?<rect x={a.x-.57} y={a.z-.57} width="1.14" height="1.14" rx=".17" fill={c} stroke={b.hp>1?"#feebc7":"#2b483a"} strokeWidth=".22"/>:<circle cx={a.x} cy={a.z} r=".54" fill={c} stroke="#2b483a" strokeWidth=".15"/>}
    </g>})}
   <g transform={`translate(${p.x} ${p.z}) rotate(${-r.heading*180/Math.PI})`} data-arena-radar-player="">
    <circle r=".94" fill="#173129" stroke="#fff0b9" strokeWidth=".20"/><path d="M 0 -0.79 L 0.58 0.63 L 0 0.31 L -0.58 0.63 Z" fill="#fff5cc" stroke="#284536" strokeWidth=".13"/>
   </g>
  </g>
  <g aria-hidden="true"><text x={-size+1.45} y={-size+2.1} textAnchor="middle" fontSize="1.65" fontWeight="700" fill="#e2ead8">N</text><path d={`M${-size+.9} ${size-1.1}h5`} stroke="#f3d09b" strokeWidth=".23"/><text x={-size+3.4} y={size-1.6} textAnchor="middle" fontSize="1.40" fill="#f0dbb0">5m</text></g>
 </svg>
});
export default CityArenaRadar;
