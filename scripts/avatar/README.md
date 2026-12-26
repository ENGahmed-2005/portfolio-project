# AMK anatomical avatar build

This player is an independently modeled 3D character, not an image cutout or photo projection. The reference was used visually. No user photograph or reference is packaged. The body has anatomical mesh geometry, generic licensed UV skin, real hair/eyebrow/lash meshes, a collared shirt and jeans, official MakeHuman skin weights mapped to the existing 17-bone licensed AMK rig, and the original Idle/Walk/Run animations and sneakers. The separately credited runtime jump animation is retained.

## Inputs
- MakeHuman project commit `a8bc2d54ff0ac92e78ff71431b1023eda42bf482`, bundled graphical assets CC0 as declared in [LICENSE.md](https://github.com/makehumancommunity/makehuman/blob/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/LICENSE.md). The script names exact base mesh, target and rig files. They are data, not MakeHuman program source.
- Official system CC0 asset pack directory layout from [MakeHuman system assets](https://files2.makehumancommunity.org/asset_packs/makehuman_system_assets/makehuman_system_assets_cc0.zip). Selected paths: `skins/young_caucasian_male2` (generic material catalog name; not a classification of the user), `hair/short01`, `eyebrows/eyebrow001`, `eyelashes/eyelashes01`, `clothes/male_casualsuit01`. Each is marked CC0 in the official pack catalog. Place them below `system/` in the asset workspace.
- Original `public/models/gaza-avatar.glb`, CC-BY attribution in `public/models/AVATAR-LICENSE.txt`.

All sources stay local to the asset workspace. The only runtime data packaged is the derived, compressed GLB. Blender 4.3.2 used. The texture preparation script uses Pillow and NumPy on the generic asset textures only.

## Reproduction
From your asset workspace containing `makehuman/data/` and `system/`:

```bash
python /path/to/repo/scripts/avatar/prepare_textures.py
AMK_ASSET_DIR="$PWD" blender -b --threads 4 --python-exit-code 1 \
  --python /path/to/repo/scripts/avatar/build_full_character.py -- "$PWD/output"
gltf-transform optimize output/amk-real-avatar.glb \
  output/amk-real-avatar-optimized.glb --compress meshopt --flatten false \
  --join false --instance false --simplify false --palette false \
  --texture-compress webp --texture-size 1024
```

The script emits actual neutral-light front, three-quarter, side and clay renders and an animated GLB. It does not infer unseen facial details from a single reference, and the result is an approximated character, not a scan. Verify foot placement and clean animation/pose transitions in the real game before releasing a new avatar.


For the Balanced tier, regenerate from the same unoptimized animated GLB with identical options except `--texture-size 384` and output `amk-real-avatar-balanced.glb`. The 16 meshes, 34 nodes, 25,711 vertices, 17 skin joints and Idle/Run/Walk clips are unchanged. This texture-only lower-resolution variant is 557456 bytes, SHA256 `222e4ea341d9d76c82400e657e38b9092357e9e9627c38b94555fda0a8dbd3e2`. HD retains its original 1024px asset; the higher-resolution replacement is loaded only when requested. No user photograph is included in either variant.

## Generic resident model (not the AMK player)
Use the authorized asset workspace prepared above. This variation rebuilds
from the same CC0 base and original generic skin, with alternate generic
facial weights, no personal reference, removed custom facial-hair geometry,
and a neutral recolored shirt. It is a fictional resident, not a portrait.
The same CC-BY rig/sneakers/motion attribution applies.

```bash
python scripts/avatar/prepare_resident.py /path/to/asset-workspace /path/to/resident-workspace
AMK_ASSET_DIR=/path/to/resident-workspace AMK_BASE_RIG="$PWD/public/models/gaza-avatar.glb" blender -b --threads 2 --python-exit-code 1 --python /path/to/resident-workspace/build_full_character.py -- /path/to/resident-workspace/output
gltf-transform optimize /path/to/resident-workspace/output/amk-real-avatar.glb /path/to/resident-workspace/output/amk-resident-optimized.glb --compress meshopt --flatten false --join false --instance false --simplify false --palette false --texture-compress webp --texture-size 384
```

Output 542084 B; SHA256 `4df60eb88e9cf9be5e74916fb9506e4f283146f771bca837cebdec870ef5468a`. Runtime uses deterministic stature, shirt, skin and hair colors for generic variants, not copies of Ahmed's player. Only HD requests this model; no extra model in Balanced/Lite.

## V116 separate refined player generator
The earlier sources remain untouched to reproduce V103/V106 and V109 independently. V116 uses `refined-v116/prepare_textures.py` in the same asset-workspace layout and `refined-v116/build_full_character.py` with `AMK_ASSET_DIR` and explicit `AMK_BASE_RIG` pointing to the existing licensed game rig. These scripts generate all details from anatomical geometry and generic CC0 maps, with no input photograph. Compress outputs as above at 1024px HD or 256px Balanced; both preserve the same 17 skin joints and Idle/Run/Walk clips, plus runtime Jump/Swimming. See `asset-sources.json` for exact current binary checksums. This is a visual approximation, not a scan or exact resemblance claim.

## V120 polish generator
Separate `refined-v120/` reproduces the second player-only refinement from the same inputs: original hair material gloss reduction, denser official eyebrow proxy with no detached individual brow fibers, extended neck geometry and soft rig blending. Run in asset-workspace, set explicit `AMK_BASE_RIG`, compress HD1024/Balanced256 as above. The resident generator and prior source revisions remain unchanged.

## V122 continuous collar boundary
Separate `refined-v122/` reproduces a UV-preserving bmesh bisect of the lower anatomical neck so the neutral neckline is continuous rather than a jagged cut along whole faces. Same prior source materials and same explicit `AMK_BASE_RIG`. Optimize HD1024 and Balanced256 as above; test actual in-game portrait and animation.
