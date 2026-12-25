import type { StopId } from "@/lib/sections";

export const waypoints: {id:StopId,x:number,y:number,color:string}[] = [
  {id:"experience",x:166,y:286,color:"#a57b45"},
  {id:"process",x:300,y:138,color:"#785f46"},
  {id:"menupilot",x:530,y:124,color:"#bd7135"},
  {id:"khotwa",x:686,y:268,color:"#406f71"},
  {id:"rukza",x:500,y:406,color:"#617769"},
];

const routeSegments=[
  "M78 416 C98 389 111 348 127 325 S153 302 166 286",
  "M166 286 C188 263 198 218 226 191 S274 153 300 138",
  "M300 138 C368 104 432 102 491 116 L530 124",
  "M530 124 C594 137 624 183 654 210 S674 244 686 268",
  "M686 268 C709 318 659 375 612 390 S542 403 500 406",
];

export function waypointStyle(x:number,y:number) {
  return {left:(x/840*100)+"%",top:(y/500*100)+"%"};
}

export function TrailDrawing({idPrefix,active=-1}:{idPrefix:string;active?:number}) {
  const grid=idPrefix+"-grid";
  const hatch=idPrefix+"-hatch";
  return <svg className="journey-art" viewBox="0 0 840 500" preserveAspectRatio="none" aria-hidden="true" focusable="false">
    <defs>
      <pattern id={grid} width="26" height="26" patternUnits="userSpaceOnUse"><path d="M26 0H0v26" stroke="#a8aa93" strokeWidth=".65" fill="none" opacity=".28"/><circle cx="0" cy="0" r="1" fill="#929681" opacity=".4"/></pattern>
      <pattern id={hatch} width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><path d="M0 0v8" stroke="#8caa9e" strokeWidth="1.1" opacity=".3"/></pattern>
    </defs>
    <rect width="840" height="500" fill="#e9e8dd"/>
    <rect width="840" height="500" fill={"url(#"+grid+")"}/>
    <g fill="none" stroke="#b5b6a6" strokeWidth="1" opacity=".65">
      {[0,1,2,3,4].map(i=><path key={i} d={`M${-40+i*26} 30 C100 ${-40+i*23} 150 ${12+i*26} 194 ${72+i*18} S260 ${120+i*10} 308 ${54+i*13}`} />)}
      {[0,1,2,3].map(i=><path key={"b"+i} d={`M${690+i*16} -20 C${650+i*30} 60 ${735+i*20} 112 ${780+i*14} 150 S${825+i*6} 210 875 ${220+i*17}`} />)}
      {[0,1,2,3].map(i=><path key={"c"+i} d={`M${200+i*25} 540 Q${280+i*35} ${462-i*14} ${380+i*36} 478 T${580+i*27} 514`} />)}
    </g>
    <path d="M0 370C55 355 97 377 108 426S165 475 208 500H0Z" fill="#b7c9bf" stroke="#8daea0" strokeWidth="1.5"/>
    <path d="M0 386C46 368 76 391 92 434S133 484 178 500H0Z" fill={"url(#"+hatch+")"}/>
    <g stroke="#b6b6a1" strokeWidth="1.5" fill="none">
      <path d="M58 215Q186 100 274 54T498 49 720 117 790 314"/>
      <path d="M112 460Q174 405 250 399T445 456 766 366"/>
      <path d="M238 334Q315 262 385 258T602 291"/>
      <path d="M375 218l-28 103m84-103 26 116"/>
    </g>
    <g fill="#d0d0bd" stroke="#b4b7a2" strokeWidth="1.1" opacity=".7">
      <path d="M63 74h74v35H63zM85 118h53v27H85zM742 50h54v43h-54zM713 100h35v22h-35zM313 380h45v29h-45zM369 389h42v36h-42z"/>
      <path d="M366 186h40v35h-40zM418 177h42v44h-42zM465 192h35v26h-35z"/>
    </g>
    <g fill="none" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round">
      {routeSegments.map((d,i)=><path key={i} d={d} stroke="#f9f7ef"/>)}
    </g>
    <g fill="none" strokeWidth="3.3" strokeLinecap="round" strokeLinejoin="round">
      {routeSegments.map((d,i)=><path key={i} d={d} stroke={i<=active?"#8b5031":"#a7a58f"} strokeDasharray={i<=active?undefined:"5 8"} className={i<=active?"selected-route":undefined}/>)}
    </g>
    <g fill="none" stroke="#879285" strokeWidth="1" opacity=".75">
      <circle cx="72" cy="49" r="22"/><circle cx="72" cy="49" r="16" strokeDasharray="2 5"/><path d="M72 22v13m0 28v13M45 49h13m28 0h13m-32 4 5-13 5 13-5-3z" fill="#879285"/>
      <path d="M774 444h42m-42-5v10m14-7v4m14-4v4m14-7v10"/>
    </g>
    <g fill="#a6aa96"><circle cx="250" cy="302" r="3"/><circle cx="280" cy="278" r="3"/><circle cx="579" cy="337" r="3"/><circle cx="610" cy="318" r="3"/><circle cx="610" cy="43" r="3"/></g>
  </svg>;
}
