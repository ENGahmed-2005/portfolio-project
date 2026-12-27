from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json,base64,re
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
FINAL=os.environ.get('CITY_NEAR_LAMP_FINAL')=='1'
TIERS=os.environ.get('CITY_NEAR_LAMP_TIERS','hd,lite').split(',')
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def snap(page,cv,name):
 c=page.context.new_cdp_session(page);(OUT/(name+'.png')).write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));c.detach()
def stats(cv):
 return cv.evaluate("""c=>Object.fromEntries(['playerX','playerZ','travelEpoch','travelDistance','qualityTier','lightMode','triangles','drawCalls','shadowRefresh','streetNearLightCount','streetNearLightPower','streetNearLightPositions','streetNearLightShadows'].map(k=>[k,c.dataset[k]??null]))""")
def open_photo(page,cv,yaw=180):
 page.locator('[data-city-photo-toggle]').click(timeout=120000);expect(cv).to_have_attribute('data-photo-mode','yes')
 for axis,v in [('distance',4),('height',2),('fov',35),('yaw',yaw)]:page.locator('[data-photo-axis="'+axis+'"]').fill(str(v))
 expect(cv).to_have_attribute('data-photo-yaw',str(yaw));expect(cv).to_have_attribute('data-photo-confirmed','true')
 page.locator('[data-photo-grid]').click();page.locator('[data-photo-panel]').click()
def set_photo_light(page,cv,mode):
 # The photo controls are collapsed by open_photo; reopen if needed.
 if not page.locator('[data-photo-light]').is_visible():page.locator('[data-photo-panel]').click()
 for i in range(3):
  if cv.get_attribute('data-light-mode')==mode:break
  page.locator('[data-photo-light]').click()
  page.wait_for_timeout(1000)
 expect(cv).to_have_attribute('data-light-mode',mode)
 if page.locator('[data-photo-light]').is_visible():page.locator('[data-photo-panel]').click()
 page.wait_for_timeout(1300 if cv.get_attribute('data-quality-tier')=='lite' else 3000)
def check(cv,active,mode):
 if not FINAL:return
 expect(cv).to_have_attribute('data-street-near-light-count',re.compile('[12]') if active else '0',timeout=120000)
 d=stats(cv);assert d['streetNearLightShadows']=='0',d
 if active:
  assert int(d['streetNearLightCount']) in [1,2] and float(d['streetNearLightPower'])>0,d
 else:assert int(d['streetNearLightCount'])==0 and float(d['streetNearLightPower'])==0,d
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);report=[]
 for tier in TIERS:
  page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='reduce');errs=[];req=[];page.on('pageerror',lambda e:errs.append(str(e)));page.on('request',lambda r:req.append(r.url));page.on('console',lambda e:errs.append(e.text) if e.type=='error' and ('Shader Error' in e.text or 'GL_INVALID' in e.text) else None)
  page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="'+tier+'"]').click();stage=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(stage).to_have_attribute('data-city-mode','world',timeout=150000)
  if tier=='hd':
   for attr,val in [('data-avatar-portrait','amk-anatomical-hd'),('data-pbr-materials','4'),('data-car-model','tesla-roadster')]:expect(cv).to_have_attribute(attr,val,timeout=150000)
  page.locator('[data-scenery="bridge"]').click();expect(cv).to_have_attribute('data-player-x','3.40')
  saved=page.evaluate("localStorage.getItem('amk-city-progress-v2')");stage.scroll_into_view_if_needed();open_photo(page,cv)
  for m in ['morning','sunset','night']:
   set_photo_light(page,cv,m);check(cv,tier=='hd' and m!='morning',m);snap(page,cv,tier+'-bridge-'+m);r=stats(cv);r['view']='bridge-'+m;report.append(r)
  page.locator('[data-photo-close]').click();expect(cv).to_have_attribute('data-photo-mode','no')
  if tier=='hd':
   stage.focus();page.keyboard.down('w')
   try:page.wait_for_function("()=>+document.querySelector('canvas[data-city-canvas]').dataset.playerZ<21.1",timeout=120000)
   finally:page.keyboard.up('w')
   expect(cv).to_have_attribute('data-player-speed','0.000',timeout=30000)
   open_photo(page,cv);set_photo_light(page,cv,'night');check(cv,tier=='hd','night');snap(page,cv,'hd-near-night');r=stats(cv);r['view']='near-night';report.append(r)
   set_photo_light(page,cv,'morning');check(cv,False,'morning');snap(page,cv,'hd-near-morning');r=stats(cv);r['view']='near-morning';report.append(r)
   set_photo_light(page,cv,'night');page.locator('[data-photo-close]').click();expect(cv).to_have_attribute('data-photo-mode','no')
   if FINAL:
    page.locator('[data-city-quality-toggle="hd"]').click();expect(cv).to_have_attribute('data-quality-tier','lite');check(cv,False,'night')
    page.locator('[data-city-quality-toggle="lite"]').click();expect(cv).to_have_attribute('data-quality-tier','balanced');check(cv,False,'night')
    page.locator('[data-city-quality-toggle="balanced"]').click();expect(cv).to_have_attribute('data-quality-tier','hd');check(cv,True,'night')
    top=page.get_by_role('button',name='منظر جوي من الأعلى')
    if not top.is_visible():page.locator('[data-city-tools-toggle]').click()
    top.click();expect(top).to_have_attribute('aria-pressed','true');check(cv,False,'night')
    top.click();expect(top).to_have_attribute('aria-pressed','false');check(cv,True,'night')
    page.locator('.city-destination:has([data-city-guide="khotwa"]) > button:first-child').click(timeout=90000);expect(cv).to_have_attribute('data-player-x','7.00');expect(cv).to_have_attribute('data-player-z','29.00');check(cv,True,'night')
    stage.focus();page.keyboard.press('b');expect(cv).to_have_attribute('data-interior-id','khotwa',timeout=90000);check(cv,False,'night')
    stage.focus();page.keyboard.press('b');expect(cv).to_have_attribute('data-interior-id','');expect(cv).to_have_attribute('data-player-x','7.00');check(cv,True,'night')
    page.locator('[data-scenery="commons"]').click();expect(cv).to_have_attribute('data-player-x','53.00');check(cv,False,'night')
  if tier=='lite':assert not any('/models/' in u for u in req)
  assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==saved and not errs,errs
  print('PASS actual street light test',tier,report[-1],flush=True);page.close()
 b.close();(OUT/'street-near-light.json').write_text(json.dumps(report,indent=2))
 baseline=os.environ.get('CITY_NEAR_LAMP_BASELINE')
 if baseline:
  from PIL import Image,ImageChops,ImageStat
  old=Path(baseline)
  for tier in TIERS:
   for mode in ['morning','sunset','night']:
    name=f'{tier}-bridge-{mode}.png'
    a=Image.open(old/name).convert('RGB');bim=Image.open(OUT/name).convert('RGB')
    diff=ImageChops.difference(a,bim).getbbox()
    if tier=='lite' or mode=='morning':assert diff is None,(name,diff)
    else:assert diff is not None,(name,'no visible light effect')
  if 'hd' in TIERS:
   # Real near walk may end within a few centimetres of the reference.
   # Measure only the same avatar region, not a global image identity.
   a=Image.open(old/'hd-near-night.png').convert('L');bim=Image.open(OUT/'hd-near-night.png').convert('L')
   for roi in [(616,310,661,365),(585,390,699,520)]:
    x=ImageStat.Stat(a.crop(roi)).mean[0];y=ImageStat.Stat(bim.crop(roi)).mean[0];assert y>x*1.25,(roi,x,y)

