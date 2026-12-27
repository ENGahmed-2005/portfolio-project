"""Verify metadata-only share cards: exact image route, JPEG bytes, no visitor asset fetch."""
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
from PIL import Image
from html.parser import HTMLParser
from io import BytesIO
from urllib.request import urlopen
import os,json
BASE=os.environ['CITY_BASE'].rstrip('/');OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
PUBLIC='https://ahmed-kahlout-portfolio.vercel.app'
class Head(HTMLParser):
 def __init__(self):super().__init__();self.meta={};self.links={}
 def handle_starttag(self,t,attrs):
  a=dict(attrs)
  if t=='meta':
   key=a.get('property') or a.get('name')
   if key:self.meta[key]=a.get('content','')
  if t=='link' and a.get('rel')=='canonical':self.links['canonical']=a.get('href')
  if t=='link' and a.get('rel')=='alternate' and a.get('hreflang'):self.links[a['hreflang']]=a.get('href')
 def handle_startendtag(self,t,attrs):self.handle_starttag(t,attrs)
report={'routes':[],'assets':{},'browser':[]}
for lang in ['en','ar']:
 root='/' if lang=='en' else '/ar/'
 for route,canonical,prefix in [(root,root,'city-share-v196'),(root+'explore/',root,'city-share-v196'),(root+'profile/',root+'profile/','profile-pern-v196'),(root+'recruiter/',root+'recruiter/','profile-pern-v196')]:
  with urlopen(BASE+route,timeout=30) as res:assert res.status==200;(raw,mime)=(res.read(),res.headers.get('Content-Type'))
  h=Head();h.feed(raw.decode());filename=f'{prefix}-{lang}.jpg';path='/social/'+filename;url=PUBLIC+path
  assert h.meta.get('og:image')==h.meta.get('twitter:image')==url,(route,h.meta)
  assert h.meta.get('og:image:width')=='1200' and h.meta.get('og:image:height')=='630' and h.meta.get('og:image:type')=='image/jpeg'
  alt=h.meta.get('og:image:alt');assert alt and h.meta.get('twitter:image:alt')==alt,(route,alt)
  assert ('PERN Stack Developer' in alt if prefix.startswith('profile') else 'AMK' in alt),(route,alt)
  assert h.links['canonical']==PUBLIC+canonical,(route,h.links,canonical)
  en=canonical.removeprefix('/ar') if lang=='ar' else canonical;ar='/ar'+en
  assert h.links.get('en')==PUBLIC+en and h.links.get('ar')==PUBLIC+ar and h.links.get('x-default')==PUBLIC+en
  report['routes'].append({'route':route,'canonical':canonical,'ogAndTwitter':url,'alt':alt})
  if filename not in report['assets']:
   with urlopen(BASE+path,timeout=30) as res:
    assert res.status==200 and res.headers.get('Content-Type').startswith('image/jpeg');data=res.read()
   with Image.open(BytesIO(data)) as im:assert im.format=='JPEG' and im.size==(1200,630)
   assert len(data)<=70000 and data==(Path('public/social')/filename).read_bytes()
   report['assets'][filename]={'bytes':len(data),'size':[1200,630]}
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 for route,mode in [('/ar/','map'),('/recruiter/','recruiter')]:
  page=b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=1);req=[];errs=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:errs.append(str(e)));page.goto(BASE+route,wait_until='domcontentloaded')
  if mode=='map':
   page.locator('[data-city-start="map"]').tap();expect(page.locator('.city-stage')).to_have_attribute('data-city-mode','map')
  else:expect(page.get_by_role('heading',level=1)).to_be_visible()
  page.wait_for_timeout(1000)
  assert not any('/social/' in u or '/models/' in u for u in req),req
  assert not errs,errs
  report['browser'].append({'route':route,'mode':mode,'requests':len(req),'socialDownloads':0,'models':0})
  page.close()
 b.close()
(OUT/'social-cards.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
print(json.dumps(report,ensure_ascii=False,indent=2),flush=True)
