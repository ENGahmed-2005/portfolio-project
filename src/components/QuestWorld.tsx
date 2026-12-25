import { levels, COLS, ROWS, TILE, equal, key, initialState, type QuestState } from "@/lib/quest";
export function QuestWorld({state,preview=false}:{state:QuestState;preview?:boolean}){
  const lv=levels[state.stage];
  const cell=(x:number,y:number)=>[x*TILE,y*TILE] as const;
  const cx=(x:number)=>x*TILE+TILE/2;
  const cy=(y:number)=>y*TILE+TILE/2;
  const abc=lv.palette;
  const interiorWall=(x:number,y:number)=>x>0&&x<COLS-1&&y>0&&y<ROWS-1;
  return <svg className="quest-world" viewBox={`0 0 ${COLS*TILE} ${ROWS*TILE}`} aria-hidden="true" focusable="false">
    <rect width={COLS*TILE} height={ROWS*TILE} fill="#192c2e"/>
    {Array.from({length:ROWS},(_,y)=>Array.from({length:COLS},(_,x)=>{
      const [a,b]=cell(x,y),wall=lv.walls.has(key([x,y]));
      return <g key={x+"-"+y}>
        <rect x={a} y={b} width={TILE} height={TILE} fill={wall?"#2d3834":(x+y)%2?"#39534d":"#364d48"} stroke="#243b37" strokeWidth=".65"/>
        {wall&&<><rect x={a+2} y={b+2} width={TILE-4} height={TILE-10} rx="3" fill={abc[0]} stroke="#60786a" strokeWidth="1"/><path d={`M${a+2} ${b+TILE-8}h${TILE-4}v6h-${TILE-4}z`} fill="#172c2a"/><path d={`M${a+7} ${b+7}h${TILE-14}`} stroke="#748779" opacity=".45" strokeWidth="1.5"/><path d={`M${a+24} ${b+10}v${TILE-25}`} stroke="#23352e" opacity=".65"/></>}
        {wall && interiorWall(x,y) && state.stage===0 && <g transform={`translate(${a+7} ${b+6})`}>
          <rect width="34" height="28" rx="3" fill="#706349" stroke="#a09470" strokeWidth="1.1"/>
          <rect x="5" y="3" width="24" height="15" rx="2" fill="#203b3a" stroke="#9ac1ab" strokeWidth="1"/>
          <path d="M8 7h13m-13 4h10m-3 7v4m-5 0h10" stroke="#a8c9a3" strokeWidth="1.2" strokeLinecap="round"/>
          <rect x="6" y="24" width="22" height="3" rx="1" fill="#d0c3a3"/>
        </g>}
        {wall && interiorWall(x,y) && state.stage===1 && <g transform={`translate(${a+7} ${b+5})`}>
          <rect width="34" height="35" rx="3" fill="#233643" stroke="#7896a1" strokeWidth="1.1"/>
          {[4,14,24].map((z,i)=><g key={z}><rect x="4" y={z} width="26" height="7" rx="1.5" fill="#46616b"/><path d={`M8 ${z+3}h12`} stroke="#afbfbc" strokeWidth="1.2"/><circle cx="26" cy={z+3.5} r="2" fill={i%2?"#e5bb7d":"#b1dda6"}/></g>)}
        </g>}
        {wall && interiorWall(x,y) && state.stage===2 && <g transform={`translate(${a+5} ${b+5})`}>
          <rect width="38" height="32" rx="3" fill="#60684b" stroke="#b1ad82" strokeWidth="1.1"/>
          <rect x="5" y="4" width="28" height="24" rx="1" fill="#2f4538" stroke="#8d9b74"/>
          <path d="M9 9h18m-18 8h18m-18 8h18" stroke="#a2bc92" strokeWidth="1.1"/>
          {[0,1,2].map(i=><path key={i} d={`M10 ${7+i*8}l3 3 5-5`} fill="none" stroke="#e3c27a" strokeWidth="1.5"/>)}
        </g>}
        {!wall&&(x+y)%4===0&&<path d={`M${a+9} ${b+24}h4m-2-2v4`} stroke="#91a99a" opacity=".22" strokeWidth=".7"/>}
      </g>;
    }))}
    <g>
      {/* Initial landing pad */}
      <rect x={lv.start[0]*TILE+7} y={lv.start[1]*TILE+7} width="34" height="34" rx="4" fill="#273d37" stroke="#8aa397" strokeDasharray="3 3"/>
      <text x={cx(lv.start[0])} y={cy(lv.start[1])+4} fill="#adc7b4" fontSize="10" fontWeight="800" textAnchor="middle">AMK</text>
      {/* Data modules */}
      {lv.tokens.map((pos,i)=>{const [x,y]=pos,found=state.collected.includes(i);return <g key={i} opacity={found ? .15 : 1}>
        <ellipse cx={cx(x)} cy={cy(y)+12} rx="13" ry="5" fill="#172f27" opacity=".75"/>
        <rect x={cx(x)-13} y={cy(y)-13} width="26" height="26" rx="6" fill={found?"#90a69b":"#e1ba78"} stroke="#f2deae" strokeWidth="1.5" transform={`rotate(45 ${cx(x)} ${cy(y)})`}/>
        <rect x={cx(x)-6} y={cy(y)-6} rx="2" width="12" height="12" fill="#755738"/>
        <path d={`M${cx(x)-4} ${cy(y)}h8m-4-4v8`} stroke="#f8e4b5" strokeWidth="1.8"/>
      </g>})}
      {lv.switches.map((pos,i)=>{const [x,y]=pos,on=state.powered.includes(i);return <g key={i}>
        <rect x={x*TILE+7} y={y*TILE+8} width="34" height="34" rx="4" fill="#22342f" stroke={on?"#b6e5b7":"#b5a58a"} strokeWidth="2"/>
        <rect x={x*TILE+13} y={y*TILE+15} width="22" height="18" rx="3" fill={on?"#9bd3a8":"#886f52"}/>
        <circle cx={on?x*TILE+28:x*TILE+20} cy={y*TILE+24} r="5" fill={on?"#244a39":"#edd5a5"}/>
        <circle cx={x*TILE+24} cy={y*TILE+11} r="2" fill={on?"#bbf4c0":"#e6bd84"}/>
      </g>})}
      {lv.gates.map((g,i)=>{const [x,y]=g.at,on=state.powered.includes(g.switchIndex);return <g key={i}>
        <rect x={x*TILE+2} y={y*TILE+2} width="44" height="44" rx="4" stroke={on?"#a8dcb3":"#dca779"} strokeWidth="2" fill={on?"#3b604c":"#704c39"}/>
        {!on&&<g stroke="#ecc890" strokeWidth="5" opacity=".7">{[12,22,32].map(v=><path key={v} d={`M${x*TILE+7} ${y*TILE+v+7}l34 -13`}/>)}</g>}
        <path d={`M${cx(x)-7} ${cy(y)+1}l5 5l10 -12`} fill="none" stroke={on?"#d2efbb":"#f3d3a5"} strokeWidth={on?3:0}/>
      </g>})}
      <g transform={`translate(${lv.terminal[0]*TILE+5} ${lv.terminal[1]*TILE+4})`}>
        <rect x="0" y="1" width="38" height="39" rx="4" fill="#172d32" stroke="#b7c7b2" strokeWidth="1.5"/>
        <rect x="5" y="6" width="28" height="21" rx="2" fill={state.solved?"#a0d6a5":"#395b67"}/>
        <path d="M9 12l4 4-4 4m7 0h11" stroke={state.solved?"#264a35":"#cbe9dc"} fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M7 33h24" stroke="#9fba9b" strokeWidth="3"/>
      </g>
      <g transform={`translate(${lv.exit[0]*TILE+2} ${lv.exit[1]*TILE+2})`}>
        <rect width="44" height="44" rx="5" fill={state.solved?"#8fb18d":"#353d36"} stroke={state.solved?"#c4edb3":"#987d5b"} strokeWidth="2"/>
        <path d="M9 36V10h20v26M29 24h7m-4-4 4 4-4 4" fill="none" stroke={state.solved?"#244639":"#c5ad85"} strokeWidth="2.5" strokeLinejoin="round"/>
        {!state.solved&&<rect x="16" y="18" width="10" height="12" rx="2" fill="#c4a77d"/>}
      </g>
    </g>
    <g className="quest-player" style={{transform:`translate(${state.pos[0]*TILE}px,${state.pos[1]*TILE}px)`}}>
      <ellipse cx="24" cy="39" rx="19" ry="7" fill="#142b26" opacity=".85"/>
      <ellipse cx="24" cy="39" rx="20" ry="8" fill="none" stroke="#f4d69d" strokeWidth="1.6"/>
      <image href="/media/ahmed-player.svg" x="7" y="-6" width="34" height="46" preserveAspectRatio="xMidYMid meet"/>
    </g>
    {preview&&<g><rect x="9" y="9" rx="2" width="119" height="25" fill="#182c29" stroke="#b9c8ac"/><text x="68" y="26" fill="#e9c38e" fontSize="11" fontWeight="800" textAnchor="middle">AMK BUILD QUEST</text></g>}
  </svg>;
}
export function QuestPreview(){const s=initialState();return <QuestWorld state={{...s,pos:[5,5],collected:[0],powered:[0]}} preview/>}
