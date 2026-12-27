"""Capture real, UI-free compositor frames of the current city (no native HD readback)."""
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
import os,json,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio','--window-size=1440,1000']
def pose(page,cv,values):
 for key,v in values.items(): page.locator(f'[data-photo-axis="{key}"]').fill(str(v))
 expect(cv).to_have_attribute('data-photo-confirmed','true',timeout=30000)
 page.wait_for_timeout(900)
def capture(page,cv,name):
 # Only hide the photo HUD for the compositor screenshot. The actual canvas
 # and its camera/render state are untouched. No image generation.
 style=page.add_style_tag(content='.city-photo-hud {visibility:hidden!important}')
 try:
  clip=cv.evaluate("""e=>{const r=e.getBoundingClientRect();return {x:r.x+scrollX,y:r.y+scrollY,width:r.width,height:r.height,scale:1}}""")
  c=page.context.new_cdp_session(page);cap=c.send('Page.captureScreenshot',{'format':'png','fromSurface':True,'captureBeyondViewport':True,'clip':clip});c.detach()
  (OUT/(name+'.png')).write_bytes(base64.b64decode(cap['data']))
 finally:style.evaluate('e=>e.remove()')
 return clip
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);page=b.new_page(viewport={'width':1440,'height':1000},screen={'width':1440,'height':1000},device_scale_factor=1,reduced_motion='reduce');errs=[]
 page.on('pageerror',lambda e:errs.append(str(e)));page.on('console',lambda e:errs.append(e.text) if e.type=='error' and any(x in e.text for x in ['Shader','GL_INVALID','VALIDATE_STATUS']) else None)
 page.goto(BASE+'/',wait_until='domcontentloaded');page.locator('[data-city-start="hd"]').click();stage=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(stage).to_have_attribute('data-city-mode','world',timeout=150000)
 expect(cv).to_have_attribute('data-pbr-materials','4',timeout=150000);expect(cv).to_have_attribute('data-avatar-model','animated-human',timeout=150000);expect(cv).to_have_attribute('data-car-model','tesla-roadster',timeout=150000)
 keep=page.locator('[data-city-quality-advice-keep]')
 if keep.is_visible():keep.click()
 page.locator('[data-city-fullscreen-toggle]').click();expect(page.locator('.city-experience')).not_to_have_attribute('data-city-fullscreen-mode','none')
 report={}
 for scene in ['arrival','coast','market']:
  if scene!='arrival':
   # Leave native fullscreen to reach the ordinary scenic links, then reenter.
   page.locator('[data-city-fullscreen-toggle]').click();page.locator(f'[data-scenery="{scene}"]').click();page.locator('[data-city-fullscreen-toggle]').click()
  before=cv.evaluate('c=>[c.dataset.playerX,c.dataset.playerZ,c.dataset.travelEpoch,c.dataset.travelDistance]');progress=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
  page.locator('[data-city-photo-toggle]').click();expect(cv).to_have_attribute('data-photo-mode','yes')
  pose(page,cv,{'yaw':0,'distance':10 if scene=='arrival' else 12,'height':4 if scene=='arrival' else 5,'fov':53 if scene=='arrival' else 61})
  clip=capture(page,cv,scene)
  assert before==cv.evaluate('c=>[c.dataset.playerX,c.dataset.playerZ,c.dataset.travelEpoch,c.dataset.travelDistance]') and progress==page.evaluate("localStorage.getItem('amk-city-progress-v2')")
  report[scene]={'clip':clip,'position':before,'quality':cv.get_attribute('data-quality-tier'),'light':cv.get_attribute('data-light-mode'),'model':cv.get_attribute('data-avatar-model'),'view':cv.get_attribute('data-photo-framing'),'confirmed':cv.get_attribute('data-photo-confirmed')}
  print(scene,report[scene],flush=True)
  page.locator('[data-photo-close]').click();expect(cv).to_have_attribute('data-photo-mode','no')
 assert not errs,errs;b.close()
 (OUT/'capture.json').write_text(json.dumps(report,indent=2))
