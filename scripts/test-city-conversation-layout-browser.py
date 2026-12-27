"""Native modal layout, actual T/touch, bilingual, reduced motion and map."""
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
FINAL=os.environ.get('CITY_CONVERSATION_LAYOUT_FINAL','1')=='1'
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def dims(page):
 return page.evaluate("""()=>{const d=document.querySelector('.host-chat'),r=d.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom,viewport:innerWidth,viewportH:innerHeight,modal:d.matches(':modal'),scroll:d.scrollHeight> d.clientHeight,document:document.documentElement.scrollWidth,dir:d.dir,focus:d.contains(document.activeElement),centerCovered:r.left<innerWidth/2&&r.right>innerWidth/2,backdrop:getComputedStyle(d,'::backdrop').backgroundColor}}""")
def shot(page,name):
 c=page.context.new_cdp_session(page);(OUT/name).write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));c.detach()
def pos(cv):return cv.evaluate("c=>[c.dataset.playerX,c.dataset.playerZ,c.dataset.travelEpoch,c.dataset.travelDistance]")
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);report={}
 for lang,w,h,touch,mode in [('ar',1280,900,False,'world'),('en',1440,900,False,'world'),('ar',390,844,True,'world'),('ar',1280,900,False,'map')]:
  page=b.new_page(viewport={'width':w,'height':h},device_scale_factor=1,reduced_motion='reduce',has_touch=touch,is_mobile=touch);err=[];req=[];page.on('pageerror',lambda e:err.append(str(e)));page.on('request',lambda r:req.append(r.url))
  page.goto(BASE+('/ar/' if lang=='ar' else '/'),wait_until='domcontentloaded');board=page.locator('.city-stage');act=lambda e:e.tap(timeout=90000) if touch else e.click(timeout=90000)
  act(page.locator('[data-city-start="'+('lite' if mode=='world' else 'map')+'"]'));expect(board).to_have_attribute('data-city-mode',mode,timeout=120000)
  if mode=='world':
   cv=board.locator('canvas[data-city-canvas]');act(page.locator('[data-scenery="coast"]'));expect(cv).to_have_attribute('data-player-x','-122.00',timeout=90000);expect(cv).to_have_attribute('data-player-z','44.00',timeout=90000);expect(cv.locator('..')).to_have_attribute('data-city-relocating','false',timeout=90000);expect(cv).to_have_attribute('data-resident-near','harbour',timeout=90000)
   origin=pos(cv);board.scroll_into_view_if_needed();saved=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
   if touch:act(page.locator('[data-resident-talk="yes"]'))
   else:board.focus();page.keyboard.press('t')
  else:
   saved=page.evaluate("localStorage.getItem('amk-city-progress-v2')");act(page.locator('.city-host-list [data-host="wave"]'));assert board.locator('canvas[data-city-canvas]').count()==0
  dialog=page.locator('.host-chat');expect(dialog).to_be_visible(timeout=90000);expect(dialog).to_have_attribute('dir','rtl' if lang=='ar' else 'ltr')
  if mode=='world':expect(cv).to_have_attribute('data-simulation-paused','true',timeout=90000)
  d=dims(page);assert d['modal'] and d['focus'] and d['x']>=-1 and d['right']<=w+1 and d['y']>=-1 and d['bottom']<=h+1,(lang,w,d)
  assert d['document']<=w+2
  if FINAL:
   arrows=dialog.locator('.host-route-arrow');assert arrows.count()>=1
   assert all(a['hidden']=='true' and a['w']>=14 and a['h']>=14 for a in arrows.evaluate_all("es=>es.map(e=>({hidden:e.getAttribute('aria-hidden'),w:e.getBoundingClientRect().width,h:e.getBoundingClientRect().height}))"))
   if w>=1050 and mode=='world':
    assert not d['centerCovered'] and (d['right']<w/2 if lang=='ar' else d['x']>w/2),d
   else:assert d['centerCovered'],d
  else:assert d['centerCovered'],d
  shot(page,f'{lang}-{w}-{mode}.png');report[f'{lang}-{w}-{mode}']=d;print(lang,w,mode,d,flush=True)
  # Native modal focus and real topic action; no data or story credit changes.
  act(dialog.locator('[data-topic="1"]'));expect(dialog.locator('[data-topic="1"]')).to_have_attribute('aria-pressed','true')
  if not touch:
   for _ in range(3):page.keyboard.press('Tab');assert page.evaluate("document.querySelector('.host-chat').contains(document.activeElement)")
  if mode=='world':
   page.wait_for_timeout(600);assert origin==pos(cv)
  if touch:act(dialog.locator('[data-host-close]'))
  else:page.keyboard.press('Escape')
  expect(dialog).to_have_count(0,timeout=90000)
  if mode=='world':expect(cv).to_have_attribute('data-simulation-paused','false',timeout=90000);assert origin==pos(cv)
  assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==saved and not err,err
  assert not any('/models/' in u for u in req),req;page.close()
 b.close();(OUT/'layout.json').write_text(json.dumps(report,indent=2));print('PASS actual modal, focus, keyboard/touch, no story mutation, no model files',flush=True)
