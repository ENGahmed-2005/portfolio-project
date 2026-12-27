import type {Object3D,Camera} from "three";
/** The fictional room is a separate rendering layer, sharing only player,
 * contact shading and existing ambient/sun/fill. No simulation or physics
 * visibility changes and no additional scene allocation. */
export const CITY_OUTDOOR_LAYER=0;
export const CITY_ROOM_LAYER=1;
export function shareRoomRenderLayer(root:Object3D){root.traverse(o=>o.layers.enable(CITY_ROOM_LAYER))}
export function markRoomRenderLayer(root:Object3D){root.traverse(o=>o.layers.set(CITY_ROOM_LAYER))}
export function setCityRoomCameraLayer(camera:Camera,inside:boolean){camera.layers.set(inside?CITY_ROOM_LAYER:CITY_OUTDOOR_LAYER);return inside?CITY_ROOM_LAYER:CITY_OUTDOOR_LAYER}
