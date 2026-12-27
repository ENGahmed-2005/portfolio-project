"""Real stalled engine loading: bilingual, input-aware guidance, no blocked
cancel or portfolio escape. The CSS model remains interactive without WebGL."""
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def shot(page,name):
 c=page.context.new_cdp_session(page);(OUT/name).write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));c.detach()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 for lang,w,h,touch in [('ar',1280,900,False),('en',1280,900,False),('ar',390,844,True),('en',320,720,True),('ar',320,720,False)]:
  label=f'{lang}-{w}-'+('touch' if touch else 'keyboard')
  page=b.new_page(viewport={'width':w,'height':h},has_touch=touch,is_mobile=touch,reduced_motion='reduce');errors=[];req=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('request',lambda r:req.append(r.url))
  page.goto(BASE+('/ar/' if lang=='ar' else '/'),wait_until='networkidle')
  expect(page.locator('[data-arrival-control-guide]')).to_have_count(0)
  held=[];page.route('**/_next/static/chunks/*.js',lambda r:held.append(r))
  page.locator('[data-city-start="lite"]').click()
  loader=page.locator('[data-arrival-mode="loading"]');guide=page.locator('[data-arrival-control-guide]')
  expect(loader).to_be_visible(timeout=20000);expect(guide).to_be_visible();page.wait_for_timeout(500);assert held
  expect(guide.locator('[data-arrival-input-hint="'+('touch' if touch else 'keyboard')+'"]')).to_be_visible()
  expect(guide.locator('[data-arrival-input-hint="'+('keyboard' if touch else 'touch')+'"]')).to_be_hidden()
  assert guide.locator('li:visible').count()==3
  assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+2')
  assert loader.evaluate('e=>e.scrollWidth<=e.clientWidth+2')
  cancel=loader.locator('.arrival-cancel');expect(cancel).to_be_visible();expect(loader.locator('.arrival-profile')).to_be_visible()
  assert cancel.bounding_box()['y']+cancel.bounding_box()['height']<=h
  assert not any('/models/' in u for u in req)
  def contrast():
   return cancel.evaluate(r"""e=>{const s=getComputedStyle(e),lum=rgb=>{const x=rgb.match(/\d+/g).slice(0,3).map(v=>{v=+v/255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4});return x[0]*.2126+x[1]*.7152+x[2]*.0722},a=lum(s.color),b=lum(s.backgroundColor);return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)}""")
  assert contrast()>=4.5
  if not touch:
   cancel.hover();assert contrast()>=4.5
   page.mouse.move(0,0)
  shot(page,label+'.png')
  page.locator('[data-arrival-turn="right"]').click();expect(page.locator('[data-arrival-model]')).to_have_attribute('data-arrival-yaw','-10')
  cancel.click()
  for route in held:route.continue_()
  page.unroute('**/_next/static/chunks/*.js')
  expect(page.locator('.city-stage')).to_have_attribute('data-city-mode','map',timeout=90000)
  expect(guide).to_have_count(0);assert not any('/models/' in u for u in req);assert not errors,errors
  print('PASS real loading guide, input capability, rotate, cancel/map',label,flush=True);page.close()
 b.close()
