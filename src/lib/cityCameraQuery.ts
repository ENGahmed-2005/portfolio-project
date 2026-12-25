export type CameraPoint = { x: number; y: number; z: number };
export type CameraBuilding = {
  x: number; z: number; w: number; d: number; h: number;
  /** World-space base elevation (buildings sit at ground level by default). */
  bottom?: number;
};
export type CameraTree = {
  x: number; z: number; radius: number; height: number;
  /** Defaults to terrain height at the centre. */
  bottom?: number;
};
export type CameraParkedVehicle = {
  x: number; z: number; yaw?: number; width?: number; length?: number;
  height?: number; bottom?: number;
};
export type CameraQueryOptions = {
  buildings: readonly CameraBuilding[];
  trees?: readonly CameraTree[];
  terrain?: (x: number,z: number) => number;
  cellSize?: number;
  buildingPadding?: number;
  buildingRoofPadding?: number;
  treePadding?: number;
  terrainClearance?: number;
};
export type CameraLineOptions = {
  parked?: CameraParkedVehicle;
  /** Small initial fraction may ignore the player's immediate surroundings. */
  startFraction?: number;
};
type Box = { kind: "box"; x0:number; x1:number; z0:number; z1:number; y0:number; y1:number };
type Cylinder = { kind:"cylinder"; x:number; z:number; r:number; y0:number; y1:number };
type Collider = Box | Cylinder;
const clamp=(x:number,lo:number,hi:number)=>Math.min(hi,Math.max(lo,x));
const finite=(...values:number[])=>values.every(Number.isFinite);

function pointBox(x:number,y:number,z:number,b:Box) {
  return x>=b.x0&&x<=b.x1&&y>=b.y0&&y<=b.y1&&z>=b.z0&&z<=b.z1;
}
function pointCylinder(x:number,y:number,z:number,c:Cylinder) {
  return y>=c.y0&&y<=c.y1&&(x-c.x)**2+(z-c.z)**2<=c.r*c.r;
}

// Segment/slab intersection, without Three.js vectors or per-axis arrays.
function lineBox(ax:number,ay:number,az:number,bx:number,by:number,bz:number,b:Box) {
  let lo=0,hi=1;
  for(let axis=0;axis<3;axis++){
    const a=axis===0?ax:axis===1?ay:az;
    const d=(axis===0?bx:axis===1?by:bz)-a;
    const min=axis===0?b.x0:axis===1?b.y0:b.z0;
    const max=axis===0?b.x1:axis===1?b.y1:b.z1;
    if(Math.abs(d)<1e-10){if(a<min||a>max)return false;continue}
    const t0=(min-a)/d,t1=(max-a)/d;
    lo=Math.max(lo,Math.min(t0,t1));hi=Math.min(hi,Math.max(t0,t1));
    if(lo>hi)return false;
  }
  return true;
}

function lineCylinder(ax:number,ay:number,az:number,bx:number,by:number,bz:number,c:Cylinder) {
  let lo=0,hi=1;
  const dy=by-ay;
  if(Math.abs(dy)<1e-10){if(ay<c.y0||ay>c.y1)return false}
  else {
    const t0=(c.y0-ay)/dy,t1=(c.y1-ay)/dy;
    lo=Math.max(lo,Math.min(t0,t1));hi=Math.min(hi,Math.max(t0,t1));
    if(lo>hi)return false;
  }
  const dx=bx-ax,dz=bz-az,len2=dx*dx+dz*dz;
  const t=len2<1e-14?lo:clamp(((c.x-ax)*dx+(c.z-az)*dz)/len2,lo,hi);
  return (ax+t*dx-c.x)**2+(az+t*dz-c.z)**2<=c.r*c.r;
}

/**
 * Immutable spatial hash built once after world furniture is prepared.
 * Each static piece is registered in every touched horizontal cell. Ready
 * for camera-arm retries without rebuilding scene lists on every sample.
 * Exact segment tests avoid tunnelling through a thin facade between samples;
 * terrain remains sampled since the height function is supplied externally.
 */
export function createCityCameraQuery(options:CameraQueryOptions) {
  const cellSize=finite(options.cellSize??16)?Math.max(2,options.cellSize??16):16;
  const padding=Math.max(0,options.buildingPadding??.2);
  const roof=Math.max(0,options.buildingRoofPadding??1);
  const treePadding=Math.max(0,options.treePadding??0);
  const terrainClearance=Math.max(0,options.terrainClearance??.20);
  const terrain=options.terrain;
  const colliders:Collider[]=[];
  // Two numeric Map levels avoid temporary string keys or per-query arrays.
  const cells=new Map<number,Map<number,number[]>>();
  const cell=(value:number)=>Math.floor(value/cellSize);
  function bucket(cx:number,cz:number){return cells.get(cx)?.get(cz)}
  function insert(c:Collider,x0:number,x1:number,z0:number,z1:number){
    const id=colliders.length;colliders.push(c);
    for(let i=cell(x0);i<=cell(x1);i++){
      let row=cells.get(i);if(!row){row=new Map();cells.set(i,row)}
      for(let j=cell(z0);j<=cell(z1);j++){
        let list=row.get(j);if(!list){list=[];row.set(j,list)}
        list.push(id);
      }
    }
  }
  for(const b of options.buildings){
    const base=b.bottom??0;
    if(!finite(b.x,b.z,b.w,b.d,b.h,base)||Math.min(b.w,b.d,b.h)<=0)continue;
    const c:Box={kind:"box",x0:b.x-b.w/2-padding,x1:b.x+b.w/2+padding,z0:b.z-b.d/2-padding,z1:b.z+b.d/2+padding,y0:base,y1:base+b.h+roof};
    insert(c,c.x0,c.x1,c.z0,c.z1);
  }
  for(const t of options.trees??[]){
    const base=t.bottom??terrain?.(t.x,t.z)??0;
    const r=t.radius+treePadding;
    if(!finite(t.x,t.z,t.height,base,r)||t.height<=0||r<=0)continue;
    const c:Cylinder={kind:"cylinder",x:t.x,z:t.z,r,y0:base,y1:base+t.height};
    insert(c,t.x-r,t.x+r,t.z-r,t.z+r);
  }

  function vehicleBox(vehicle:CameraParkedVehicle){
    const base=vehicle.bottom??terrain?.(vehicle.x,vehicle.z)??0;
    const w=(vehicle.width??2.0)/2+.2,d=(vehicle.length??4.25)/2+.2;
    return {kind:"box",x0:-w,x1:w,z0:-d,z1:d,y0:base,y1:base+(vehicle.height??1.48)+.15} as const;
  }
  function carPoint(x:number,y:number,z:number,car:CameraParkedVehicle) {
    const dx=x-car.x,dz=z-car.z,a=car.yaw??0,s=Math.sin(a),c=Math.cos(a);
    return pointBox(dx*c-dz*s,y,dx*s+dz*c,vehicleBox(car));
  }
  function carLine(ax:number,ay:number,az:number,bx:number,by:number,bz:number,car:CameraParkedVehicle) {
    const x=ax-car.x,z=az-car.z,X=bx-car.x,Z=bz-car.z,a=car.yaw??0,s=Math.sin(a),c=Math.cos(a);
    return lineBox(x*c-z*s,ay,x*s+z*c,X*c-Z*s,by,X*s+Z*c,vehicleBox(car));
  }

  function blocked(x:number,y:number,z:number,opts:CameraLineOptions={}) {
    if(!finite(x,y,z))return true;
    if(terrain&&y<=terrain(x,z)+terrainClearance)return true;
    if(opts.parked&&carPoint(x,y,z,opts.parked))return true;
    const contents=bucket(cell(x),cell(z));
    if(contents)for(const id of contents){
      const c=colliders[id];
      if(c.kind==="box"?pointBox(x,y,z,c):pointCylinder(x,y,z,c))return true;
    }
    return false;
  }

  const visited=new Uint32Array(colliders.length);
  let stamp=0;
  function clearLine(from:CameraPoint,to:CameraPoint,opts:CameraLineOptions={}){
    if(!finite(from.x,from.y,from.z,to.x,to.y,to.z))return false;
    const start=clamp(finite(opts.startFraction??.08)?opts.startFraction??.08:.08,0,1);
    const ax=from.x+(to.x-from.x)*start,ay=from.y+(to.y-from.y)*start,az=from.z+(to.z-from.z)*start;
    const bx=to.x,by=to.y,bz=to.z;
    if(opts.parked&&carLine(ax,ay,az,bx,by,bz,opts.parked))return false;
    if(terrain){
      // Terrain height is a procedural function, sampled at no more than
      // half-metre spacing along a camera arm.
      const steps=Math.max(1,Math.ceil(Math.hypot(bx-ax,bz-az)/.5));
      for(let i=0;i<=steps;i++){
        const t=i/steps,x=ax+(bx-ax)*t,y=ay+(by-ay)*t,z=az+(bz-az)*t;
        if(y<=terrain(x,z)+terrainClearance)return false;
      }
    }
    stamp=(stamp+1)>>>0;if(stamp===0){visited.fill(0);stamp=1}
    // A normal 7–15m camera arm touches only a few 16m cells. Query
    // its enclosing rectangle, testing multiply-registered objects once.
    for(let i=cell(Math.min(ax,bx));i<=cell(Math.max(ax,bx));i++){
      for(let j=cell(Math.min(az,bz));j<=cell(Math.max(az,bz));j++){
        const contents=bucket(i,j);
        if(!contents)continue;
        for(const id of contents){
          if(visited[id]===stamp)continue;visited[id]=stamp;
          const c=colliders[id];
          if(c.kind==="box"?lineBox(ax,ay,az,bx,by,bz,c):lineCylinder(ax,ay,az,bx,by,bz,c))return false;
        }
      }
    }
    return true;
  }
  function candidateCount(x:number,z:number){return bucket(cell(x),cell(z))?.length??0}
  let maxCandidates=0,cellCount=0;
  for(const row of cells.values())for(const list of row.values()){maxCandidates=Math.max(maxCandidates,list.length);cellCount++;}
  return {blocked,clearLine,candidateCount,stats:{colliders:colliders.length,cells:cellCount,maxCandidates,cellSize}};
}
