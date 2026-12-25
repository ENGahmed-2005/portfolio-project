import {commonsParking} from "./cityCommonsData";
import { bounds, bridges, coastalAvenueX, collides, crossRoadSpans, cityNavDestination, ordinaryCollectibleArea, type CityNavId } from "./city";

export type CityRoutePoint = { x: number; z: number };
export type CityRouteMode = "walk" | "drive";
export type CityRoute = {
  status: "ok";
  mode: CityRouteMode;
  points: CityRoutePoint[];
  goal: CityRoutePoint;
  distance: number;
  cumulative: number[];
  destination?: CityNavId;
  parking: boolean;
};
export type CityRouteFailure = {
  status: "no-route" | "invalid-start" | "invalid-goal" | "cancelled";
  reason: string;
};
export type CityRouteResult = CityRoute | CityRouteFailure;
export type CityRouteOptions = {
  start: CityRoutePoint;
  target: CityNavId | CityRoutePoint;
  mode: CityRouteMode;
  signal?: AbortSignal;
  /** Optional snapshot of ambient vehicle centres; current live physics still governs. */
  avoid?: readonly CityRoutePoint[];
  /** Called whenever the search voluntarily yields to the browser. */
  onYield?: () => void;
  /** Optional scheduler injection for tests/other runtimes. */
  yieldTask?: () => Promise<void>;
};

const GRID = 1.5;
const SAMPLE = .25;
// Half-sample clearance buffer guards narrow tangent intersections between samples.
const CLEARANCE = SAMPLE*.5;
const EPS = 1e-7;
export const routeRadius = (mode: CityRouteMode) => mode === "walk" ? .36 : 1.02;
const distance = (a: CityRoutePoint,b: CityRoutePoint) => Math.hypot(a.x-b.x,a.z-b.z);
const valid = (p: CityRoutePoint | undefined): p is CityRoutePoint => !!p && Number.isFinite(p.x) && Number.isFinite(p.z);
const clamp=(n:number,a:number,b:number)=>Math.min(b,Math.max(a,n));

/** Frozen traffic samples are advisory. Exact circle/segment checks allow
 * the route to go around a stationary car without pretending to predict
 * future moving traffic. Real movement collision always remains authoritative. */
type FrozenTraffic=CityRoutePoint&{margin?:number};
function avoidsTraffic(a:CityRoutePoint,b:CityRoutePoint,mode:CityRouteMode,avoid:readonly FrozenTraffic[]){
 const dx=b.x-a.x,dz=b.z-a.z,len2=dx*dx+dz*dz;
 return avoid.every(p=>{if(!valid(p))return true;const r=1.4+routeRadius(mode)+(p.margin??.06);const t=len2>EPS?clamp(((p.x-a.x)*dx+(p.z-a.z)*dz)/len2,0,1):0;return Math.hypot(p.x-(a.x+dx*t),p.z-(a.z+dz*t))>=r});
}
export function cityRouteSegmentClear(a:CityRoutePoint,b:CityRoutePoint,mode:CityRouteMode,avoid:readonly FrozenTraffic[]=[]){
  if(!valid(a)||!valid(b)||!avoidsTraffic(a,b,mode,avoid))return false;
  const radius=routeRadius(mode)+CLEARANCE,steps=Math.max(1,Math.ceil(distance(a,b)/SAMPLE));
  for(let i=0;i<=steps;i++){
    const t=i/steps;
    if(collides(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t,radius))return false;
  }
  return true;
}

// Cost favors actual available road ribbons, not invented edges through rows
// of buildings. Parking approaches and plazas remain usable when collision-safe.
function roadOffset(x:number,z:number){
  let best=Infinity;
  for(const road of bridges){
    const center=road===-106?coastalAvenueX(z):road;
    best=Math.min(best,Math.max(0,Math.abs(x-center)-(road===0?5:1.9)));
  }
  for(const road of crossRoadSpans){
    if(x>=road.start&&x<=road.end)best=Math.min(best,Math.max(0,Math.abs(z-road.z)-2.6));
  }
  return best;
}
function roadFactor(x:number,z:number){return 1+Math.min(1.15,roadOffset(x,z)*.16)}
function segmentCost(a:CityRoutePoint,b:CityRoutePoint,mode:CityRouteMode){
  const length=distance(a,b);
  if(mode==="walk"||length<EPS)return length;
  const steps=Math.max(1,Math.ceil(length/1.25));let cost=0;
  for(let i=0;i<steps;i++){
    const t=(i+.5)/steps;cost+=roadFactor(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t);
  }
  return length*cost/steps;
}

type HeapEntry={id:number;g:number;f:number};
class Queue {
  private data:HeapEntry[]=[];
  get length(){return this.data.length}
  private less(a:HeapEntry,b:HeapEntry){return a.f<b.f||(a.f===b.f&&(a.g>b.g||(a.g===b.g&&a.id<b.id)))}
  push(v:HeapEntry){
    const d=this.data;let i=d.length;d.push(v);
    while(i){const p=(i-1)>>1;if(!this.less(d[i],d[p]))break;[d[i],d[p]]=[d[p],d[i]];i=p}
  }
  pop(){
    const d=this.data,out=d[0],end=d.pop();
    if(!end||!d.length)return out;
    d[0]=end;let i=0;
    for(;;){const l=i*2+1,r=l+1;if(l>=d.length)break;const best=r<d.length&&this.less(d[r],d[l])?r:l;if(!this.less(d[best],d[i]))break;[d[i],d[best]]=[d[best],d[i]];i=best}
    return out;
  }
}
const NEIGHBORS=[[-1,0],[0,-1],[1,0],[0,1],[-1,-1],[1,-1],[-1,1],[1,1]] as const;

function parkingCandidates(goal:CityRoutePoint,avoid:readonly FrozenTraffic[],scenic=false,preferred?:CityRoutePoint){
  const points:CityRoutePoint[]=scenic?(preferred?[preferred]:[]):[goal];
  // Stay close enough to the destination to continue on foot. Prefer a
  // nearby safe road-side parking spot over steering directly toward a desk.
  for(const r of [2.6,4.2,6.0]){
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      points.push({x:goal.x+Math.cos(a)*r,z:goal.z+Math.sin(a)*r});
    }
  }
  return points.filter(p=>!collides(p.x,p.z,routeRadius("drive")+CLEARANCE)&&avoidsTraffic(p,p,"drive",avoid)&&cityRouteSegmentClear(p,goal,"walk",avoid));
}
const cancelled=():CityRouteFailure=>({status:"cancelled",reason:"Route calculation was cancelled."});
const fail=(status:CityRouteFailure["status"],reason:string):CityRouteFailure=>({status,reason});

/**
 * Cooperative A* over a sparse local lattice. Uses the exact current point
 * and exact destination connection, never snaps through an obstacle. Routes
 * are advisory, do not move the avatar/vehicle and can be cancelled.
 */
export async function planCityRoute(options:CityRouteOptions):Promise<CityRouteResult>{
  const {start,target,mode,signal}=options;
  if(signal?.aborted)return cancelled();
  if(!valid(start)||collides(start.x,start.z,routeRadius(mode)))return fail("invalid-start","The current location is outside the accessible route area.");
  const avoid=(options.avoid??[]).filter(valid).slice(0,12).map(p=>({...p,margin:Math.max(0,Math.min(.06,distance(start,p)-1.4-routeRadius(mode)-.01))}));
  const destination=typeof target==="string"?cityNavDestination(target):undefined;
  const requested=destination?{x:destination.x,z:destination.z}:typeof target==="string"?undefined:target;
  if(!valid(requested))return fail("invalid-goal","The destination does not exist.");
  const collectible=destination?.kind==="collectible";
  if(collectible&&!ordinaryCollectibleArea(start.x,start.z))return fail("invalid-start","Collectible guidance starts inside the ordinary city.");
  if((mode==="walk"||!destination)&&collides(requested.x,requested.z,routeRadius(mode)))return fail("invalid-goal","The destination is not accessible in this travel mode.");

  const yieldTask=options.yieldTask??(()=>new Promise<void>(resolve=>setTimeout(resolve,0)));
  let sliceStart=0;
  async function yieldNow(){options.onYield?.();await yieldTask();sliceStart=performance.now()}
  function checkpoint(){return performance.now()-sliceStart>=5?yieldNow():undefined}
  async function clearLong(a:CityRoutePoint,b:CityRoutePoint){
    if(!avoidsTraffic(a,b,mode,avoid))return false;
    const radius=routeRadius(mode)+CLEARANCE,steps=Math.max(1,Math.ceil(distance(a,b)/SAMPLE));
    for(let i=0;i<=steps;i++){
      const t=i/steps;
      if(collides(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t,radius))return false;
      if(i%32===31){const pause=checkpoint();if(pause)await pause;if(signal?.aborted)return false}
    }
    return true;
  }
  // Always give the UI an opportunity to paint loading state first.
  await yieldNow();
  if(signal?.aborted)return cancelled();

  const scenic=destination?.kind==="scenic";
  const preferred=scenic&&destination?.id==="commons"?commonsParking:undefined;
  const goals=(mode==="drive"&&destination?parkingCandidates(requested,avoid,scenic||collectible,preferred):[requested]).filter(p=>!collectible||ordinaryCollectibleArea(p.x,p.z));
  if(!goals.length)return fail("no-route","There is no safe parking point near this destination.");

  // Integer grid indices, including the pedestrian-only harbour spur.
  const ix0=Math.floor(-136/GRID),ix1=Math.ceil(bounds.maxX/GRID),
    iz0=Math.floor(bounds.minZ/GRID),iz1=Math.ceil(bounds.maxZ/GRID);
  const width=ix1-ix0+1,height=iz1-iz0+1,count=width*height;
  const inside=(ix:number,iz:number)=>ix>=ix0&&ix<=ix1&&iz>=iz0&&iz<=iz1;
  const idOf=(ix:number,iz:number)=>(iz-iz0)*width+ix-ix0;
  const pointOf=(id:number):CityRoutePoint=>({x:(id%width+ix0)*GRID,z:(Math.floor(id/width)+iz0)*GRID});
  const ixOf=(id:number)=>id%width+ix0,izOf=(id:number)=>Math.floor(id/width)+iz0;
  const occupancy=new Uint8Array(count);
  function free(id:number){if(!occupancy[id]){const p=pointOf(id);occupancy[id]=collides(p.x,p.z,routeRadius(mode))||!avoidsTraffic(p,p,mode,avoid)||collectible&&!ordinaryCollectibleArea(p.x,p.z)?2:1}return occupancy[id]===1}
  const scores=new Float64Array(count);scores.fill(Infinity);
  const parents=new Int32Array(count);parents.fill(-2);
  const closed=new Uint8Array(count);
  const open=new Queue();
  const terminal=new Map<number,{point:CityRoutePoint;cost:number}>();
  // Keep parking close to the actual desk while modestly preferring a road.
  const parkingPenalty=(p:CityRoutePoint)=>mode==="drive"&&destination?
    distance(p,requested)*1.1+Math.min(4,roadOffset(p.x,p.z))*.7+(preferred&&distance(p,preferred)>.1?4:0):0;
  const heuristic=(p:CityRoutePoint)=>Math.max(0,distance(p,requested)-(mode==="drive"&&destination?6:0));

  function nearby(p:CityRoutePoint){
    const nodes:number[]=[];
    const ix=Math.round(p.x/GRID),iz=Math.round(p.z/GRID);
    for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){
      const x=ix+a,z=iz+b;
      if(inside(x,z)&&Math.hypot(x*GRID-p.x,z*GRID-p.z)<=GRID*2.1)nodes.push(idOf(x,z));
    }
    return nodes;
  }

  // Real-point terminal links: invalid links are discarded even if their
  // lattice endpoint is safe. Goal points themselves are never relocated
  // except the explicit car parking alternatives.
  let directGoal:CityRoutePoint|undefined, best=Infinity;
  for(const goal of goals){
    const direct=await clearLong(start,goal);
    if(signal?.aborted)return cancelled();
    if(direct){
      const cost=segmentCost(start,goal,mode)+parkingPenalty(goal);
      if(cost<best){best=cost;directGoal=goal}
      // For walkers a clear direct segment is mathematically shortest.
      if(mode==="walk")return makeRoute([start,goal],mode,destination?.id,requested);
    }
    for(const id of nearby(goal)){
      if(!free(id))continue;
      const p=pointOf(id);
      if(!cityRouteSegmentClear(p,goal,mode,avoid))continue;
      const cost=segmentCost(p,goal,mode)+parkingPenalty(goal);
      const old=terminal.get(id);
      if(!old||cost<old.cost)terminal.set(id,{point:goal,cost});
    }
    const pause=checkpoint();if(pause)await pause;
    if(signal?.aborted)return cancelled();
  }

  for(const id of nearby(start)){
    if(!free(id))continue;
    const p=pointOf(id);
    if(!cityRouteSegmentClear(start,p,mode,avoid))continue;
    const g=segmentCost(start,p,mode);
    scores[id]=g;parents[id]=-1;open.push({id,g,f:g+heuristic(p)});
  }
  let bestNode=-1,bestGoal=directGoal;
  while(open.length){
    const current=open.pop();
    if(current.g>scores[current.id]+EPS||closed[current.id])continue;
    // A* lower bound includes non-negative off-road and parking penalties.
    if(current.f>=best-EPS)break;
    closed[current.id]=1;
    const at=pointOf(current.id),end=terminal.get(current.id);
    if(end&&current.g+end.cost<best){
      best=current.g+end.cost;bestNode=current.id;bestGoal=end.point;
    }
    const ix=ixOf(current.id),iz=izOf(current.id);
    for(const [dx,dz] of NEIGHBORS){
      const nx=ix+dx,nz=iz+dz;
      if(!inside(nx,nz))continue;
      const id=idOf(nx,nz);
      if(closed[id]||!free(id))continue;
      const next=pointOf(id),g=current.g+segmentCost(at,next,mode);
      if(g>=scores[id]-EPS||!cityRouteSegmentClear(at,next,mode,avoid))continue;
      scores[id]=g;parents[id]=current.id;open.push({id,g,f:g+heuristic(next)});
    }
    const pause=checkpoint();if(pause)await pause;
    if(signal?.aborted)return cancelled();
  }
  if(!bestGoal)return fail("no-route","No collision-safe route was found. Try approaching a clear avenue or switching travel mode.");
  if(bestNode<0)return makeRoute([start,bestGoal],mode,destination?.id,requested);
  const reversed:CityRoutePoint[]=[];
  for(let id=bestNode;id>=0;id=parents[id])reversed.push(pointOf(id));
  reversed.reverse();
  const raw=[start,...reversed,bestGoal].filter((p,i,a)=>i===0||distance(p,a[i-1])>EPS);
  const simple:CityRoutePoint[]=[raw[0]];
  // Bounded look-ahead avoids an exhaustive quadratic shortcut search on
  // long routes. Drive shortcuts must also preserve road preference.
  const costs=[0];
  for(let i=1;i<raw.length;i++)costs.push(costs[i-1]+segmentCost(raw[i-1],raw[i],mode));
  for(let i=0;i<raw.length-1;){
    let next=i+1;
    for(let j=Math.min(raw.length-1,i+18);j>i+1;j--){
      if((mode==="walk"||segmentCost(raw[i],raw[j],mode)<=(costs[j]-costs[i])*1.025+EPS)&&cityRouteSegmentClear(raw[i],raw[j],mode,avoid)){
        next=j;break;
      }
      const pause=checkpoint();if(pause)await pause;
      if(signal?.aborted)return cancelled();
    }
    simple.push(raw[next]);i=next;
    const pause=checkpoint();if(pause)await pause;
    if(signal?.aborted)return cancelled();
  }
  return makeRoute(simple,mode,destination?.id,requested);
}

function makeRoute(points:CityRoutePoint[],mode:CityRouteMode,destination:CityNavId|undefined,requested:CityRoutePoint):CityRoute{
  const clean=points.filter((p,i)=>i===0||distance(points[i-1],p)>EPS).map(p=>({...p}));
  const cumulative=[0];
  for(let i=1;i<clean.length;i++)cumulative.push(cumulative[i-1]+distance(clean[i-1],clean[i]));
  const goal=clean[clean.length-1];
  return {status:"ok",mode,points:clean,goal,distance:cumulative[cumulative.length-1],cumulative,destination,
    parking:mode==="drive"&&!!destination&&distance(goal,requested)>.25};
}

/** Project a current position onto the advisory route. Prefer earlier steps
 * at equally close crossings rather than falsely skipping a turn. */
export function routeProgress(route:CityRoute,position:CityRoutePoint){
  let best=Infinity,along=0,index=0,nearest=route.points[0];
  for(let i=1;i<route.points.length;i++){
    const a=route.points[i-1],b=route.points[i],dx=b.x-a.x,dz=b.z-a.z;
    const len2=dx*dx+dz*dz,t=len2>EPS?clamp(((position.x-a.x)*dx+(position.z-a.z)*dz)/len2,0,1):0;
    const p={x:a.x+dx*t,z:a.z+dz*t},gap=distance(position,p);
    if(gap<best-EPS){best=gap;along=route.cumulative[i-1]+Math.sqrt(len2)*t;index=i-1;nearest=p}
  }
  if(route.points.length===1)best=distance(position,nearest);
  const remaining=Math.max(0,route.distance-along);
  if(best<EPS)best=0;
  return {remaining:remaining<EPS?0:remaining,fraction:remaining<EPS||route.distance<=EPS?1:clamp(along/route.distance,0,1),
    offRoute:best,distanceToRoute:best,index,nearest,nextIndex:Math.min(index+1,route.points.length-1),nextPoint:route.points[Math.min(index+1,route.points.length-1)]};
}

/** Keep the next instruction on a clear local corridor. A geometrically near
 * corner is not necessarily safe to cut: bridge rails and bank walls separate
 * points just metres apart. Check only the first 8m of the candidate so this
 * stays bounded and outside the render loop. Current movement still owns
 * collisions. */
export function routeGuidancePoint(route:CityRoute,position:CityRoutePoint,projection=routeProgress(route,position)){
 const {points,mode}=route;
 const next=projection.nextIndex;
 const clear=(point:CityRoutePoint)=>{
   const length=distance(position,point),steps=Math.max(1,Math.ceil(Math.min(length,8)/.2));
   const fraction=Math.min(1,8/Math.max(length,EPS));
   for(let i=1;i<=steps;i++){
    const t=i/steps*fraction;
    if(collides(position.x+(point.x-position.x)*t,position.z+(point.z-position.z)*t,routeRadius(mode)))return false;
   }
   return true;
 };
 const upcoming=points[next];
 // Skip a very close corner only when the outgoing path is genuinely clear.
 if(next<points.length-1&&distance(position,upcoming)<(mode==="walk"?1.2:1.8)&&clear(points[next+1]))return points[next+1];
 if(clear(upcoming))return upcoming;
 const previous=points[Math.max(0,next-1)];
 // A player slightly outside the route should rejoin before turning.
 if(distance(position,projection.nearest)>.22&&clear(projection.nearest))return projection.nearest;
 if(distance(position,previous)>.22&&clear(previous))return previous;
 return upcoming;
}
