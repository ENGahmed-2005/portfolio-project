from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
FINAL=os.environ.get('CITY_COMPACT_FINAL','1')=='1'
KEY='amk-city-tools-v1'
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def shot(page,name):
 page.locator('.city-topbar').scroll_into_view_if_needed(timeout=90000)
 c=page.context.new_cdp_session(page);(OUT/name).write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));c.detach()
def info(page):
 return page.evaluate("""()=>{const tools=document.querySelector('.city-tools'),r=document.querySelector('.city-topbar').getBoundingClientRect(),stage=document.querySelector('.city-stage').getBoundingClientRect(),b=[...tools.querySelectorAll('button')].filter(e=>e.offsetWidth&&e.getClientRects().length);return {mode:tools.dataset.cityTools,height:r.height,stageTop:stage.top,buttons:b.length,minWidth:Math.min(...b.map(e=>e.getBoundingClientRect().width)),minHeight:Math.min(...b.map(e=>e.getBoundingClientRect().height)),doc:document.documentElement.scrollWidth,w:innerWidth}}""")
def world(page):
 page.locator('[data-city-start="lite"]').click(timeout=90000);stage=page.locator('.city-stage');expect(stage).to_have_attribute('data-city-mode','world',timeout=120000);cv=stage.locator('canvas[data-city-canvas]');expect(cv).to_have_attribute('data-camera-confirmed','true',timeout=90000);return stage,cv
def state(page,mode):expect(page.locator('.city-tools')).to_have_attribute('data-city-tools',mode,timeout=90000)
def glyph(page,name):return page.locator(f'.city-tools button:has([data-city-tool-glyph="{name}"])')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);report={}
 for lang,w,touch in [('ar',390,True),('en',320,True),('en',1280,False)]:
  page=b.new_page(viewport={'width':w,'height':844 if touch else 900},device_scale_factor=1,has_touch=touch,is_mobile=touch,reduced_motion='reduce');errs=[];req=[];page.on('pageerror',lambda e:errs.append(str(e)));page.on('request',lambda r:req.append(r.url))
  page.goto(BASE+('/ar/' if lang=='ar' else '/'),wait_until='domcontentloaded');assert page.evaluate("(k)=>localStorage.getItem(k)",KEY) is None
  stage,cv=world(page);before=info(page);print(lang,w,'initial',before,flush=True)
  if FINAL:assert before['mode']==('compact' if touch else 'full') and before['buttons']==(8 if touch else 14),before
  shot(page,f'{lang}-{w}-initial.png')
  if not FINAL:
   if before['mode']=='full':page.locator('[data-city-tools-toggle]').click(timeout=90000);state(page,'compact');print(lang,w,'manual compact',info(page),flush=True);shot(page,f'{lang}-{w}-manual-compact.png')
   report[f'{lang}-{w}']={'initial':before,'manual':info(page)};page.close();continue
  if touch:
   toggle=page.locator('[data-city-tools-toggle]');toggle.tap(timeout=90000);state(page,'full');full=info(page)
   assert full['buttons']==14 and full['height']>before['height']+25 and full['minWidth']>=43.9 and full['minHeight']>=43.9,full
   assert page.evaluate("(k)=>localStorage.getItem(k)",KEY)=='full';shot(page,f'{lang}-{w}-full.png')
   page.reload(wait_until='domcontentloaded');stage,cv=world(page);state(page,'full');assert info(page)['buttons']==14
   toggle=page.locator('[data-city-tools-toggle]');aerial=glyph(page,'aerial');aerial.tap(timeout=90000);expect(aerial).to_have_attribute('aria-pressed','true')
   toggle.tap(timeout=90000);state(page,'compact');expect(aerial).to_be_visible();expect(aerial).to_have_attribute('aria-pressed','true')
   aerial.tap(timeout=90000);expect(aerial).to_be_hidden();assert info(page)['buttons']==8
   mapbutton=glyph(page,'map');mapbutton.tap(timeout=90000);expect(page.locator('.city-map-panel')).to_be_visible();mapbutton.tap(timeout=90000);expect(page.locator('.city-map-panel')).to_have_count(0)
   assert page.evaluate("(k)=>localStorage.getItem(k)",KEY)=='compact';page.reload(wait_until='domcontentloaded');stage,cv=world(page);state(page,'compact')
   after=info(page);assert after['buttons']==8 and after['doc']<=w+1 and after['minWidth']>=43.9 and after['minHeight']>=43.9
   shot(page,f'{lang}-{w}-compact-persisted.png');report[f'{lang}-{w}']={'initial':before,'full':full,'persisted':after}
  else:report[f'{lang}-{w}']={'initial':before}
  assert not errs and not any('/models/' in u for u in req),(errs,req);page.close()
 (OUT/'compact-default.json').write_text(json.dumps(report,indent=2));b.close();print('PASS actual initial layout, toggle and persistence, active aerial close, map and no model requests',flush=True)
