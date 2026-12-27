import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { CityBuilding } from "@/lib/city";

export const CITY_LOD_CELL_SIZE = 72;

function facadeAtlas() {
  const size = 128;
  const pixels = new Uint8Array(size * size * 4);
  // One repeating metre-scaled façade bay/floor. Neutral masonry lets the
  // per-building vertex color provide local tonal variation. Mipmapping
  // softens distant mullions instead of rendering geometry for every pane.
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = (y * size + x) * 4;
    const grit = ((Math.imul(x + 13, 73856093) ^ Math.imul(y + 7, 19349663)) >>> 4) % 9;
    const wall = 236 + grit;
    let r = wall, g = wall, b = wall;
    // Window in the central two-thirds of one floor tile.
    if (x >= 29 && x <= 98 && y >= 35 && y <= 96) {
      r = 154; g = 151; b = 137;
      if (x >= 35 && x <= 92 && y >= 40 && y <= 91) {
        r = 82 + Math.floor(y / 12);
        g = 105 + Math.floor(y / 12);
        b = 109 + Math.floor(y / 12);
        if (Math.abs(x - 64) < 2 || Math.abs(y - 66) < 2) {
          r = 128; g = 130; b = 118;
        }
      }
    } else if (y >= 29 && y <= 34 && x >= 25 && x <= 102) {
      r = 222; g = 219; b = 210;
    } else if (y >= 6 && y <= 9) {
      r = 220; g = 217; b = 207;
    }
    pixels[i] = r; pixels[i + 1] = g; pixels[i + 2] = b; pixels[i + 3] = 255;
  }
  const map = new T.DataTexture(pixels, size, size, T.RGBAFormat);
  map.name = "AMK distant façade tiles";
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}

/**
 * Very low-detail replacement for distant procedural architecture. Uses the
 * same world-coordinate 72m cells as the detailed architecture. each cell
 * has a single merged mesh and material. Far tiles start hidden so adding
 * independently cannot cause duplicate detailed and simplified surfaces.
 *
 * In the scene's LOD controller reveal a tile iff its matching detailed tile
 * is hidden. Top view can use only these shells. No detached effects,
 * characters or gameplay interactions; collision remains owned by city.ts.
 */
export function addCityDistantLOD(scene: T.Object3D, buildings: readonly CityBuilding[], options: { horizon?: boolean; sharedTexture?: T.Texture } = {}) {
  const group = new T.Group();
  group.name = options.horizon ? "Original non-playable skyline" : "City distant architecture LOD";
  scene.add(group);
  const texture = options.sharedTexture ?? facadeAtlas();
  const material = new T.MeshLambertMaterial({
    vertexColors: true,
    map: texture,
  });
  material.name = "City distant façade material";

  const cells = new Map<string, { cx: number; cz: number; pieces: T.BufferGeometry[] }>();
  const source = new T.BoxGeometry(1, 1, 1);
  const color = new T.Color();
  const ground = .115;
  let damagedCount = 0;

  function addBox(x: number, y: number, z: number, w: number, h: number, d: number,
    tint: T.ColorRepresentation, facade = false, bayHeight = 2.65) {
    if (![x,y,z,w,h,d,bayHeight].every(Number.isFinite) || Math.min(w,h,d,bayHeight) <= 0) return;
    const geo = source.clone();
    geo.scale(w,h,d);
    geo.translate(x,y,z);
    const uv = geo.getAttribute("uv"), normal = source.getAttribute("normal");
    const colors = new Float32Array(uv.count * 3);
    color.set(tint);
    for (let i = 0; i < uv.count; i++) {
      if (facade && Math.abs(normal.getY(i)) < 0.5) {
        const faceWidth = Math.abs(normal.getX(i)) > 0.5 ? d : w;
        const bays = Math.max(1,Math.round(faceWidth/2.2));
        const floors = Math.max(1,Math.round(h/bayHeight));
        uv.setXY(i,uv.getX(i)*bays,uv.getY(i)*floors);
      } else {
        // Sample an unmarked masonry pixel for roof and solid detail faces.
        uv.setXY(i,0.10,0.12);
      }
      colors.set([color.r,color.g,color.b],i*3);
    }
    geo.setAttribute("color",new T.BufferAttribute(colors,3));
    const cx = Math.floor(x / CITY_LOD_CELL_SIZE), cz = Math.floor(z / CITY_LOD_CELL_SIZE);
    const key = options.horizon ? "skyline" : cx + ":" + cz;
    let cell = cells.get(key);
    if (!cell) {
      cell = { cx, cz, pieces: [] };
      cells.set(key, cell);
    }
    cell.pieces.push(geo);
  }

  for (const [index,b] of buildings.entries()) {
    const {x,z,w,d,h} = b;
    if (![x,z,w,d,h].every(Number.isFinite) || Math.min(w,d,h) <= 0) continue;
    const tone = b.color;
    const roof = "#c2b8a6";
    const floors = Math.max(1,Math.round(h/2.65)), floorH = h/floors;
    if (b.damaged && floors > 1) {
      // Quiet, fixed architectural silhouettes. Retain the lower façade,
      // simplified supported upper floors and short surviving side walls.
      damagedCount++;
      const intact = Math.max(1,Math.floor(floors*.40)), lower = intact*floorH;
      addBox(x,ground+lower*.5,z,w,lower,d,tone,true,floorH);
      for (let f = intact; f < floors; f++) {
        const fy = ground + f*floorH;
        const last = f === floors - 1;
        addBox(x-w*.08,fy,z-d*.1,w*(last?.57:.90),.26,d*(last?.65:.91),roof);
        // No floating slabs: retain one full-height standing wall and a
        // short opposite wall at alternating upper storeys.
        const side=index%2===0?1:-1;
        addBox(x+side*w*.33,fy+floorH*.46,z-d*.19,.42,floorH*.92,d*.39,tone);
        if (!last) addBox(x-side*w*.28,fy+floorH*.45,z+d*.17,.5,floorH*.90,.58,tone);
      }
    } else {
      addBox(x,ground+h*.5,z,w,h,d,tone,true,floorH);
      addBox(x,ground+h+.20,z,w+.10,.40,d+.10,roof);
      // Irregular rooftop silhouettes echo the detailed stair-room/tanks.
      if (w > 4 && d > 4) {
        addBox(x-w*.23,ground+h+.76,z+d*.23,Math.min(2,w*.34),1.22,Math.min(1.8,d*.35),tone);
        if (w > 7 || index%3===0) {
          addBox(x+w*.22,ground+h+.70,z-d*.22,.75,.90,.75,index%3===0?"#b8b7a9":"#777e77");
        }
      }
    }
  }
  source.dispose();

  const tiles: T.Group[] = [];
  let triangles = 0;
  for (const [key,cell] of cells) {
    const geo = mergeGeometries(cell.pieces,false);
    for (const p of cell.pieces) p.dispose();
    if (!geo) continue;
    geo.computeBoundingBox();
    geo.computeBoundingSphere();
    const mesh = new T.Mesh(geo,material);
    mesh.name = "Distant architecture shell";
    // Beyond the detailed range there is no need for a dynamic shadow pass.
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    const tile = new T.Group();
    tile.name = "distant architecture tile / "+key;
    tile.userData.cellKey = key;
    tile.userData.centerX = (cell.cx+.5)*CITY_LOD_CELL_SIZE;
    tile.userData.centerZ = (cell.cz+.5)*CITY_LOD_CELL_SIZE;
    tile.visible = Boolean(options.horizon);
    tile.add(mesh);
    group.add(tile);
    tiles.push(tile);
    triangles += (geo.index?.count ?? geo.getAttribute("position").count)/3;
  }
  return {
    group, tiles, material, texture, textures:options.sharedTexture?[]:[texture],
    stats:{
      buildings: buildings.length, damagedCount, batches:tiles.length,
      faces: triangles, triangles,
    },
  };
}
