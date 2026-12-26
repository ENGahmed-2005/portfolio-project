from pathlib import Path
from PIL import Image,ImageDraw,ImageFilter
import numpy as np, math,random
# Official generic albedo UV map only; all custom detail is generated from
# anatomical vertex positions, never from the user's photo.
size=1024
im=Image.open('system/skins/young_caucasian_male2/young_lightskinned_male_diffuse2.png').convert('RGB').resize((size,size),Image.Resampling.LANCZOS)
v=[];uv=[];faces=[];g=''
for line in Path('makehuman/data/3dobjs/base.obj').open():
 a=line.split()
 if not a:continue
 if a[0]=='v':v.append(list(map(float,a[1:4])))
 elif a[0]=='vt':uv.append(tuple(map(float,a[1:3])))
 elif a[0]=='g':g=a[1]
 elif a[0]=='f' and g=='body':faces.append([(int(q.split('/')[0])-1,int(q.split('/')[1])-1) for q in a[1:]])
v=np.array(v)
for f in Path('makehuman/data/targets/macrodetails').glob('*-male-young.target'):
 for line in f.open():
  q=line.split()
  if len(q)==4 and q[0].isdigit():v[int(q[0])]+=np.array(q[1:],float)/3
mask=Image.new('L',(size,size));draw=ImageDraw.Draw(mask)
def weight(x,y,z):
 front=max(0,min(1,(z-.20)/.85))
 # continuous trimmed jawline, chin and moustache; no pasted picture.
 chin=math.exp(-((y-7.03)/.18)**2-(x/.51)**4)
 jaw=math.exp(-((abs(x)-(.30+.43*max(0,min(1,(y-7.0)/.65))))/.123)**2-((y-7.30)/.37)**2)
 moust=math.exp(-((y-7.47)/.046)**2-((abs(x)-.12)/.155)**2)
 return front*max(chin*.95,jaw*.79,moust*.72)
for f in faces:
 if min(v[i,1] for i,_ in f)<6.48:continue
 w=sum(weight(*v[i]) for i,_ in f)/len(f)
 draw.polygon([(uv[t][0]*size,(1-uv[t][1])*size) for _,t in f],fill=int(255*max(0,min(1,w))))
mask=mask.filter(ImageFilter.GaussianBlur(1.4));m=np.asarray(mask).astype(np.float32)/255
rgb=np.asarray(im).astype(np.float32)
rgb*=np.array([.83,.76,.68])[None,None,:]
rgb*=1-m[:,:,None]*np.array([.42,.46,.50])[None,None,:]
rng=np.random.default_rng(816);small=(rng.random((size,size))>.56)&(m>.30);rgb[small]*=(1-m[small,None]*.12)
Image.fromarray(np.clip(rgb,0,255).astype('uint8')).save('skin-game.jpg',quality=89,optimize=True)
# Dark, neutral hair, alpha preserved; smaller texture for HD transfer.
hair=Image.open('system/hair/short01/short01_diffuse.png').convert('RGBA').resize((768,768),Image.Resampling.LANCZOS)
r,g,b,a=hair.split();Image.merge('RGBA',(r.point(lambda x:x*.45),g.point(lambda x:x*.43),b.point(lambda x:x*.40),a)).save('hair-game.png',optimize=True)
brow=Image.open('system/eyebrows/eyebrow001/eyebrow001.png').convert('RGBA');r,g,b,a=brow.split();Image.merge('RGBA',(r.point(lambda x:x*.55),g.point(lambda x:x*.52),b.point(lambda x:x*.50),a)).save('brow-game.png',optimize=True)
cloth=Image.open('system/clothes/male_casualsuit01/male_casualsuit01_diffuse.png').convert('RGB').resize((1024,1024),Image.Resampling.LANCZOS)
cloth.save('clothing-game.jpg',quality=88,optimize=True)
Image.open('system/clothes/male_casualsuit01/male_casualsuit01_normal.png').convert('RGB').resize((512,512),Image.Resampling.LANCZOS).save('clothing-normal.jpg',quality=91,optimize=True)
for f in ['skin-game.jpg','hair-game.png','brow-game.png','clothing-game.jpg','clothing-normal.jpg']:print(f,Path(f).stat().st_size)

# Thicker authentic CC0-proxy eyebrows without extra floating geometry.
im=np.asarray(Image.open("brow-game.png").convert("RGBA")).copy();im[:,:,:3]=(im[:,:,:3]*.74).astype(np.uint8);im[:,:,3]=np.clip(im[:,:,3].astype(float)*1.18,0,255).astype(np.uint8);Image.fromarray(im).save("brow-game.png",optimize=True)
