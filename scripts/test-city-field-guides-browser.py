from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64,json
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
def shot(page,name):
 c=page.context.new_cdp_session(page);cap=c.send('Page.captureScreenshot',{'format':'png','fromSurface':True});(OUT/name).write_bytes(base64.b64decode(cap['data']));c.detach()
def photo(page,cv,name):
 page.locator('[data-city-photo-toggle]').click();expect(cv).to_have_attribute('data-photo-mode','yes')
 for axis,value in [('yaw','-45'),('distance','5'),('height','3'),('fov','47')]:
  page.locator('[data-photo-axis="'+axis+'"]').fill(value);page.wait_for_timeout(160)
 with page.expect_download(timeout=60000) as e:page.locator('[data-photo-capture]').click()
 e.value.save_as(OUT/name);page.locator('[data-photo-close]').click()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio'])
 sizes=[(1366,900,'ar','no-preference'),(390,844,'en','reduce')]
 if os.getenv('GUIDE_MOBILE_ONLY')=='1':sizes=sizes[1:]
 for width,height,lang,reduced in sizes:
  page=b.new_page(viewport={'width':width,'height':height},device_scale_factor=1,has_touch=width<500,is_mobile=width<500,reduced_motion=reduced,accept_downloads=True)
  req=[];err=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:err.append(str(e)))
  page.goto(BASE+('/ar/' if lang=='ar' else '/'),wait_until='domcontentloaded');page.locator('[data-city-start="lite"]').click(timeout=90000)
  stage=page.locator('.city-stage');expect(stage).to_have_attribute('data-city-mode','world',timeout=90000);cv=page.locator('canvas[data-city-canvas]')
  expect(page.locator('[data-city-field-guide]')).to_have_count(0)
  saved=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
  names={'menupilot':('مطعم MenuPilot','MenuPilot café'),'khotwa':('مدرسة خطوة','Khotwa school'),'rukza':('مكتبة رُكزة','Rukza library')}
  def visit(id):
   name=names[id][0 if lang=='ar' else 1];page.get_by_role('button',name=('انتقال سريع إلى ' if lang=='ar' else 'Quick visit ')+name,exact=True).click()
   x,z={'menupilot':('8.00','0.00'),'khotwa':('7.00','29.00'),'rukza':('-8.00','-5.00')}[id];expect(cv).to_have_attribute('data-player-x',x,timeout=90000);expect(cv).to_have_attribute('data-player-z',z,timeout=90000);expect(cv.locator('..')).to_have_attribute('data-city-relocating','false',timeout=90000)
   return page.locator(f'[data-city-field-guide="{id}"]')
  prev=None
  for id in ('menupilot','khotwa','rukza'):
   guide=visit(id);expect(guide).to_be_visible(timeout=30000);expect(cv).to_have_attribute('data-exhibit-open','none')
   if prev:expect(cv).to_have_attribute('data-exhibit-'+prev,'0.000',timeout=60000)
   expect(cv).to_have_attribute('data-exhibit-'+id,'0.000')
   if width>500:stage.focus();page.keyboard.press('g')
   else:guide.tap()
   expect(guide).to_have_attribute('aria-pressed','true')
   expect(cv).to_have_attribute('data-exhibit-open',id);expect(cv).to_have_attribute('data-exhibit-'+id,'1.000',timeout=30000)
   stage.scroll_into_view_if_needed();shot(page,f'{lang}-{id}-open.png')
   if width>500 and id=='menupilot':photo(page,cv,'menupilot-card-photo.png');expect(guide).to_have_attribute('aria-pressed','true')
   if id=='menupilot':
    guide.click();expect(guide).to_have_attribute('aria-pressed','false');expect(cv).to_have_attribute('data-exhibit-'+id,'0.000',timeout=30000)
    if width>500:stage.focus();page.keyboard.press('g')
    else:guide.tap()
    expect(cv).to_have_attribute('data-exhibit-'+id,'1.000',timeout=30000)
   prev=id
  assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==saved,'field guide changed adventure progress'
  # Actual walking out of exhibit range closes the physical panel; no shortcut needed.
  if width>500:
   stage.focus();page.keyboard.down('s');page.wait_for_timeout(4800);page.keyboard.up('s')
   expect(page.locator('[data-city-field-guide]')).to_have_count(0,timeout=30000)
   expect(cv).to_have_attribute('data-exhibit-open','none');expect(cv).to_have_attribute('data-exhibit-rukza','0.000',timeout=30000)
   visit('rukza')
  # E remains the original visit action, including the actual Rukza simulation.
  if width>500:
   stage.focus();page.keyboard.press('e')
  else:page.locator('.city-action button').first.tap()
  expect(page.locator('.rukza-lab')).to_be_visible(timeout=30000)
  page.keyboard.press('Escape');expect(page.locator('.city-detail')).to_have_count(0)
  assert not any('/models/' in u or '/api/' in u or not u.startswith(BASE) for u in req),req
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2')
  assert not err,err
  print(width,lang,'three physical guide panels open/close, proximity only, no XP/API/model, E still works',flush=True)
  page.close()
 b.close()
