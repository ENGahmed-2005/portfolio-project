import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export const roadsterWheelNames = [
  "TR.DEF-Wheel.Ft.R", "TR.DEF-Wheel.Ft.L",
  "TR.DEF-Wheel.Bk.R", "TR.DEF-Wheel.Bk.L",
] as const;

type Geometry = T.BufferGeometry;
type Mesh = T.Mesh<Geometry, T.Material>;

export type CityVehicleBatchResult = {
  wheels: T.Object3D[];
  beforeMeshes: number;
  afterMeshes: number;
  beforeTriangles: number;
  afterTriangles: number;
  mergedMeshes: number;
  disposedGeometries: number;
};

const triangleCount = (geo: Geometry) =>
  Math.floor((geo.index?.count ?? geo.getAttribute("position")?.count ?? 0) / 3);

function meshStats(root: T.Object3D) {
  let meshes = 0;
  let triangles = 0;
  root.traverse(o => {
    if (o instanceof T.Mesh) {
      meshes++;
      triangles += triangleCount(o.geometry);
    }
  });
  return { meshes, triangles };
}

/**
 * Material-preserving merge of a static imported vehicle. Keep complete wheel
 * subtrees and transparent meshes untouched, including their original pivots.
 * Reuses the actual material objects and their texture/color/roughness settings.
 * Assumes ownership of unused geometries inside this vehicle only; use
 * disposeUnused:false if the imported asset shares geometry with another root.
 */
export function batchCityVehicle(
  root: T.Object3D,
  opts: { wheelNames?: readonly string[]; protectedNames?: readonly string[]; disposeUnused?: boolean } = {},
): CityVehicleBatchResult {
  const names = new Set(opts.wheelNames ?? roadsterWheelNames);
  const wheels: T.Object3D[] = [];
  root.traverse(o => {
    if (names.has(o.userData.name ?? o.name) || names.has(o.name)) wheels.push(o);
  });
  const before = meshStats(root);
  // If the expected wheel hierarchy is unavailable, prefer the original
  // asset instead of inadvertently flattening its animated suspension.
  if (wheels.length !== names.size || new Set(wheels.map(w => w.userData.name ?? w.name)).size !== names.size) {
    return { wheels, beforeMeshes: before.meshes, afterMeshes: before.meshes,
      beforeTriangles: before.triangles, afterTriangles: before.triangles,
      mergedMeshes: 0, disposedGeometries: 0 };
  }
  root.updateWorldMatrix(true, true);
  const inverse = root.matrixWorld.clone().invert();
  const protectedWheels = new Set(wheels);
  const extra=new Set(opts.protectedNames??[]);
  root.traverse(o=>{if(extra.has(o.userData.name??o.name)||extra.has(o.name))protectedWheels.add(o)});
  const batches = new Map<string, Mesh[]>();

  function visit(o: T.Object3D) {
    if (protectedWheels.has(o) || !o.visible) return;
    if (
      o instanceof T.Mesh && !(o instanceof T.SkinnedMesh) &&
      !(o instanceof T.InstancedMesh) && !(o instanceof T.BatchedMesh) &&
      o.children.length === 0 && !Array.isArray(o.material) &&
      !o.material.transparent && o.material.opacity === 1 &&
      !(o.material instanceof T.MeshPhysicalMaterial && o.material.transmission > 0) &&
      !o.customDepthMaterial && !o.customDistanceMaterial &&
      !o.morphTargetInfluences && Object.keys(o.geometry.morphAttributes).length === 0 &&
      o.geometry.groups.length === 0 && o.geometry.drawRange.start === 0 &&
      o.geometry.drawRange.count === Infinity
    ) {
      const attrs = Object.keys(o.geometry.attributes).sort();
      // Preserve custom attributes rather than guessing their interpretation.
      if (attrs.includes("position") &&
          attrs.every(name => /^(position|normal|tangent|uv\d*|color)$/.test(name))) {
        const signature = attrs.map(name => name + "/" + o.geometry.attributes[name].itemSize).join(",");
        const key = [o.material.uuid, o.castShadow, o.receiveShadow, o.frustumCulled,
          o.renderOrder, o.layers.mask, Boolean(o.geometry.index), signature].join("|");
        const group = batches.get(key) ?? [];
        group.push(o as Mesh);
        batches.set(key, group);
      }
    }
    for (const child of o.children) visit(child);
  }
  visit(root);

  function bake(mesh: Mesh) {
    const source = mesh.geometry;
    const geo = new T.BufferGeometry();
    for (const [name, attr] of Object.entries(source.attributes)) {
      const values = new Float32Array(attr.count * attr.itemSize);
      // getComponent decodes normalized integer arrays AND respects
      // interleaved stride/offset, unlike copying an attribute's raw array.
      if (!(attr instanceof T.BufferAttribute || attr instanceof T.InterleavedBufferAttribute)) {
        geo.dispose();
        throw new Error("Unsupported vehicle buffer attribute");
      }
      for (let i = 0; i < attr.count; i++) {
        for (let j = 0; j < attr.itemSize; j++) {
          values[i * attr.itemSize + j] = attr.getComponent(i, j);
        }
      }
      geo.setAttribute(name, new T.BufferAttribute(values, attr.itemSize));
    }
    if (source.index) geo.setIndex(source.index.clone());

    const relative = new T.Matrix4().multiplyMatrices(inverse, mesh.matrixWorld);
    geo.applyMatrix4(relative);
    // Negative scale is normally handled by renderer winding selection.
    // Once baked into a positive root-space transform, reverse winding and
    // tangent handedness manually so mirrored pieces remain correctly lit.
    if (relative.determinant() < 0) {
      if (geo.index) {
        const a = geo.index;
        for (let i = 0; i + 2 < a.count; i += 3) {
          const previous = a.getX(i + 1);
          a.setX(i + 1, a.getX(i + 2));
          a.setX(i + 2, previous);
        }
      } else {
        for (const a of Object.values(geo.attributes)) {
          for (let i = 0; i + 2 < a.count; i += 3) {
            for (let c = 0; c < a.itemSize; c++) {
              const previous = a.getComponent(i + 1, c);
              a.setComponent(i + 1, c, a.getComponent(i + 2, c));
              a.setComponent(i + 2, c, previous);
            }
          }
        }
      }
      const tangents = geo.getAttribute("tangent");
      if (tangents?.itemSize === 4) {
        for (let i = 0; i < tangents.count; i++) tangents.setW(i, -tangents.getW(i));
      }
    }
    return geo;
  }

  const cleanup = new Set<Geometry>();
  let mergedMeshes = 0;
  for (const items of batches.values()) {
    if (items.length < 2) continue;
    const baked: Geometry[] = [];
    let merged: Geometry | null = null;
    try {
      for (const mesh of items) baked.push(bake(mesh));
      merged = mergeGeometries(baked);
      if (!merged) continue;
      merged.computeBoundingBox();
      merged.computeBoundingSphere();
      const original = items[0];
      const result = new T.Mesh(merged, original.material);
      result.name = "Roadster batch · " + original.material.name;
      result.castShadow = original.castShadow;
      result.receiveShadow = original.receiveShadow;
      result.frustumCulled = original.frustumCulled;
      result.renderOrder = original.renderOrder;
      result.layers.mask = original.layers.mask;
      // Commit only after conversion/merge succeeded.
      root.add(result);
      for (const mesh of items) {
        cleanup.add(mesh.geometry);
        mesh.removeFromParent();
      }
      mergedMeshes += items.length - 1;
    } catch {
      // An unsupported primitive stays in its original hierarchy.
      merged?.dispose();
    } finally {
      for (const geo of baked) geo.dispose();
    }
  }

  let disposedGeometries = 0;
  if (opts.disposeUnused !== false) {
    root.traverse(o => {
      if (o instanceof T.Mesh) cleanup.delete(o.geometry);
    });
    for (const geo of cleanup) {
      geo.dispose();
      disposedGeometries++;
    }
  }
  root.updateWorldMatrix(true, true);
  const after = meshStats(root);
  return { wheels, beforeMeshes: before.meshes, afterMeshes: after.meshes,
    beforeTriangles: before.triangles, afterTriangles: after.triangles,
    mergedMeshes, disposedGeometries };
}
