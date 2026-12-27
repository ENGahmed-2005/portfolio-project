"""Rebuild original fictional coastal PBR textures from source (Node + Pillow)."""
import tempfile,subprocess,os
from pathlib import Path
from PIL import Image
root=Path(__file__).resolve().parents[1]
with tempfile.TemporaryDirectory() as tmp:
 code="""import {makeCoastalFinish} from './src/lib/cityCoastalFinish.ts';
 import fs from 'node:fs';import path from 'node:path';
 for(const kind of ['pavers','pier']){const a=makeCoastalFinish(kind);for(const k of ['color','normal'])fs.writeFileSync(path.join(process.env.COAST_OUT,kind+'-'+k+'.rgba'),a[k])}"""
 subprocess.run(['node','--experimental-strip-types','--input-type=module','-'],input=code,text=True,cwd=root,env={**os.environ,'COAST_OUT':tmp},check=True)
 for kind in ['pavers','pier']:
  for key in ['color','normal']:
   image=Image.frombytes('RGBA',(256,256),(Path(tmp)/f'{kind}-{key}.rgba').read_bytes()).convert('RGB')
   suffix='albedo' if key=='color' else 'normal'
   path=root/'public/models/environment'/f'coastal-{kind}-{suffix}.webp'
   image.save(path,'WEBP',lossless=key=='normal',quality=88,method=6)
   print(path.name,path.stat().st_size)
