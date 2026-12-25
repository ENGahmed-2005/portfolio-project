/** North-up projection in fictional world metres: +X east, +Z south. */
export type LocalMapPoint = { x: number; z: number };
export type ScreenMapPoint = { x: number; y: number };
export type LocalMapOrientation="north"|"heading";
export const LOCAL_MAP_ORIENTATION_KEY="amk-city-map-orientation-v1";
export const normalizeMapOrientation=(value:unknown):LocalMapOrientation=>value==="heading"?"heading":"north";
export const localMapSpan = (walking: boolean) => walking ? 30 : 50;
const finitePoint = (p: LocalMapPoint | undefined | null): p is LocalMapPoint => !!p && Number.isFinite(p.x) && Number.isFinite(p.z);
export function projectLocalMap(point: LocalMapPoint, center: LocalMapPoint, span: number): ScreenMapPoint | null {
  if (!finitePoint(point) || !finitePoint(center) || !Number.isFinite(span) || span <= 0) return null;
  return { x: 50 + (point.x-center.x)*100/span, y: 50 + (point.z-center.z)*100/span };
}
export function localMapHeading(heading: number | undefined): number {
  if(typeof heading!=="number"||!Number.isFinite(heading))return 0;
  return -Math.atan2(Math.sin(heading),Math.cos(heading))*180/Math.PI;
}
export function localMapEdge(point: ScreenMapPoint|null, margin=10): (ScreenMapPoint&{angle:number})|null {
  if(!point||!Number.isFinite(point.x)||!Number.isFinite(point.y)||!Number.isFinite(margin)||margin<0||margin>=50)return null;
  const dx=point.x-50,dy=point.y-50;
  // Only show a direction indicator when the actual point is off the map.
  if(Math.abs(dx)<=50&&Math.abs(dy)<=50)return null;
  const scale=(50-margin)/Math.max(Math.abs(dx),Math.abs(dy));
  return {x:50+dx*scale,y:50+dy*scale,angle:Math.atan2(dx,-dy)*180/Math.PI};
}

/** Map rotation in screen degrees: heading-up turns the world around the
 * centered player, preserving actual north and the relative route bearing. */
export function localMapRotation(orientation:LocalMapOrientation,heading:number|undefined):number {
 return orientation==="heading"?-localMapHeading(heading):0;
}
export function rotateLocalMapPoint(point:ScreenMapPoint|null,rotation:number):ScreenMapPoint|null {
 if(!point||!Number.isFinite(point.x)||!Number.isFinite(point.y)||!Number.isFinite(rotation))return null;
 const r=rotation*Math.PI/180,c=Math.cos(r),s=Math.sin(r),dx=point.x-50,dy=point.y-50;
 return {x:50+dx*c-dy*s,y:50+dx*s+dy*c};
}
