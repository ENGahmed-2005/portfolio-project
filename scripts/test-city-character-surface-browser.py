from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json,base64
base=os.environ['CITY_BASE'];out=Path(os.environ['CITY_QA_DIR']);out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio'])
 page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='reduce');errors=[];page.on('pageerror',lambda e:errors.append(str(e)));req=[];page.on('console',lambda e:errors.append(e.text) if e.type=='error' and ('Shader Error' in e.text or 'VALIDATE_STATUS' in e.text) else None);page.on('request',lambda r:req.append(r.url))
 page.goto(base+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="hd"]').click();cv=page.locator('canvas[data-city-canvas]')
 expect(cv).to_have_attribute('data-real-avatar-model','ready',timeout=150000)
 expect(cv).to_have_attribute('data-resident-model','ready',timeout=150000)
 page.wait_for_function("()=>JSON.parse(document.querySelector('canvas[data-city-canvas]').dataset.pedestrians||'[]').some(n=>n.representation==='hd')",timeout=120000)
 def shot(name):
  c=page.context.new_cdp_session(page);d=c.send('Page.captureScreenshot',{'format':'png','fromSurface':True});(out/(name+'.png')).write_bytes(base64.b64decode(d['data']));c.detach()
 if os.environ.get('CITY_EXPECT_V200'):
  expect(cv).to_have_attribute('data-character-micro-surface','ready',timeout=40000)
  page.wait_for_function("()=>+document.querySelector('canvas[data-city-canvas]').dataset.residentWardrobes>=1",timeout=40000)
  page.wait_for_function("()=>{const c=document.querySelector('canvas[data-city-canvas]');return +c.dataset.characterShadowCount >= (c.dataset.renderProfile==='software-adaptive'?1:2)}",timeout=40000)
 shot('arrival')
 page.locator('[data-scenery="coast"]').click();expect(cv).to_have_attribute('data-player-x','-122.00',timeout=40000)
 page.locator('[data-city-photo-toggle]').click();expect(cv).to_have_attribute('data-photo-mode','yes',timeout=40000)
 for k,v in [('yaw','180'),('distance','4'),('height','2'),('fov','35')]:
  page.locator('[data-photo-axis="'+k+'"]').fill(v)
 expect(cv).to_have_attribute('data-photo-confirmed','true',timeout=40000);shot('player-front')
 page.locator('[data-photo-axis="yaw"]').fill('135');expect(cv).to_have_attribute('data-photo-yaw','135',timeout=40000);shot('player-quarter')
 page.locator('[data-photo-close]').click();expect(cv).to_have_attribute('data-photo-mode','no',timeout=40000)
 print('actual HD',cv.get_attribute('data-avatar-portrait'),cv.get_attribute('data-pedestrians'), 'errors',errors,flush=True)
 if os.environ.get('CITY_EXPECT_V200'):
  page.locator('[data-city-quality-toggle="hd"]').click();expect(cv).to_have_attribute('data-quality-tier','lite',timeout=40000)
  expect(cv).to_have_attribute('data-character-micro-surface','off');expect(cv).to_have_attribute('data-shadow-resolution','off',timeout=40000);expect(cv).to_have_attribute('data-character-shadow-count','0')
  page.locator('[data-city-quality-toggle="lite"]').click();expect(cv).to_have_attribute('data-quality-tier','balanced',timeout=40000)
  expect(cv).to_have_attribute('data-character-micro-surface','off')
  page.locator('[data-city-quality-toggle="balanced"]').click();expect(cv).to_have_attribute('data-character-micro-surface','ready',timeout=40000)
  print('PASS HD detail, actual wardrobe, character silhouettes, downgrade and restore',flush=True)
 assert not errors,errors
 b.close()
