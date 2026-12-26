from pathlib import Path
import os,shutil,sys
from PIL import Image
import numpy as np
src=Path(sys.argv[1]).resolve()
work=Path(sys.argv[2]).resolve()
here=Path(__file__).resolve().parent
work.mkdir(parents=True,exist_ok=True)
for name in ['makehuman','system']:
 p=work/name
 if not p.exists():p.symlink_to(src/name,target_is_directory=True)
for name in ['clothing-normal.jpg','brow-game.png']:
 shutil.copy2(src/name,work/name)
# Preserve the official UV map; no personal reference or custom beard texture.
im=Image.open(src/'system/skins/young_caucasian_male2/young_lightskinned_male_diffuse2.png').convert('RGB').resize((1024,1024),Image.Resampling.LANCZOS)
rgb=np.asarray(im).astype(np.float32)*np.array([.91,.91,.87]);Image.fromarray(np.clip(rgb,0,255).astype('uint8')).save(work/'skin-game.jpg',quality=89,optimize=True)
hair=Image.open(src/'system/hair/short01/short01_diffuse.png').convert('RGBA').resize((512,512),Image.Resampling.LANCZOS)
r,g,b,a=hair.split();Image.merge('RGBA',(r.point(lambda v:v*.59),g.point(lambda v:v*.54),b.point(lambda v:v*.47),a)).save(work/'hair-game.png',optimize=True)
cloth=Image.open(src/'clothing-game.jpg').convert('RGB');rgb=np.asarray(cloth).astype(np.float32);h,w,_=rgb.shape;y,x=np.mgrid[:h,:w];mask=((x<365)&(y>325))|((x>730)&(y>200));lum=rgb.mean(axis=2);tinted=np.stack((lum*1.38+14,lum*1.17+12,lum*.96+9),axis=-1);rgb[mask]=tinted[mask];Image.fromarray(np.clip(rgb,0,255).astype('uint8')).save(work/'clothing-game.jpg',quality=86,optimize=True)
# Build on the same authorized CC0 rig inputs but distinct generic facial weights.
head=(here/'build_head_refined.py').read_text()
a=head.index('weights={');b=head.index('\nfor name,w',a)
head=head[:a]+'''weights={"head/head-oval":-.18,"head/head-scale-horiz-decr":-.18,"chin/chin-width-decr":-.22,"chin/chin-height-incr":-.12,"chin/chin-prominent-incr":.04,"nose/nose-width2-decr":-.12,"nose/nose-scale-vert-incr":-.08,"nose/nose-point-width-decr":-.05,"nose/nose-hump-decr":-.04,"mouth/mouth-upperlip-volume-incr":.05,"mouth/mouth-lowerlip-volume-incr":.10,"eyebrows/eyebrows-trans-down":-.10,"eyes/l-eye-scale-decr":.08,"eyes/r-eye-scale-decr":.08}'''+head[b:]
a=head.index(' # trimmed moustache and jaw line');b=head.index('# Export only',a)
head=head[:a]+head[b:]
(work/'build_head_refined.py').write_text(head)
full=(here/'build_full_character.py').read_text();full=full.replace('CC0 navy collared shirt and jeans','CC0 sand collared shirt and jeans').replace('scene.cycles.samples=32','scene.cycles.samples=16').replace('resolution_x=900','resolution_x=600').replace('resolution_y=1100','resolution_y=760');(work/'build_full_character.py').write_text(full)
print(work)
