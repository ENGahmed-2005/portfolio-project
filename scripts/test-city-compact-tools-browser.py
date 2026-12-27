"""Real fullscreen toolbar disclosure, active close controls, and keyboard/touch play."""
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64,json,re
BASE=os.environ["CITY_BASE"];OUT=Path(os.environ["CITY_QA_DIR"]);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio','--window-size=1280,900']
def shot(page,name):
 c=page.context.new_cdp_session(page);(OUT/name).write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));c.detach()
def state(page,cv):
 return (cv.get_attribute('data-player-x'),cv.get_attribute('data-player-z'),cv.get_attribute('data-travel-epoch'),page.evaluate("localStorage.getItem('amk-city-progress-v2')"))
def dims(page):
 return page.evaluate("""()=>{const h=s=>document.querySelector(s).getBoundingClientRect().height;return {toolbar:h('.city-topbar'),stage:h('.city-stage'),visible:[...document.querySelectorAll('.city-tools button')].filter(b=>b.getClientRects().length).length,overflow:document.documentElement.scrollWidth-innerWidth}}""")
results=[]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 for w,h,lang in [(1280,900,'ar'),(390,844,'en'),(320,700,'ar')]:
  mobile=w<500;page=b.new_page(viewport={'width':w,'height':h},screen={'width':w,'height':h},has_touch=mobile,is_mobile=mobile,device_scale_factor=1,reduced_motion='reduce')
  errs=[];requests=[];page.on('pageerror',lambda e:errs.append(str(e)));page.on('request',lambda r:requests.append(r.url))
  if mobile:page.add_init_script("HTMLElement.prototype.requestFullscreen=function(){return Promise.reject(new Error('test denial'))}")
  page.goto(BASE+('/ar/' if lang=='ar' else '/'),wait_until='domcontentloaded')
  control=lambda sel:page.locator(sel)
  click=lambda l:l.tap() if mobile else l.click()
  expect(control('[data-city-tools-toggle]')).to_have_count(0)
  click(control('[data-city-start="lite"]'));stage=control('.city-stage');expect(stage).to_have_attribute('data-city-mode','world',timeout=90000)
  if mobile:expect(control('.city-tools')).to_have_attribute('data-city-tools','compact');click(control('[data-city-tools-toggle]'))
  cv=control('canvas[data-city-canvas]');click(control('[data-city-fullscreen-toggle]'))
  expect(control('.city-experience')).to_have_attribute('data-city-fullscreen-mode',re.compile('native|expanded'))
  toggle=control('[data-city-tools-toggle]');expect(toggle).to_have_attribute('aria-expanded','true')
  expect(toggle).to_contain_text('أدوات أقل' if lang=='ar' else 'Less tools')
  page.wait_for_timeout(700);before=dims(page);origin=state(page,cv)
  shot(page,f'{w}-full.png')
  click(toggle);expect(toggle).to_have_attribute('aria-expanded','false');expect(toggle).to_contain_text('أدوات أكثر' if lang=='ar' else 'More tools')
  expect(control('[data-city-light]')).to_be_hidden();expect(control('[data-city-weather]')).to_be_hidden();expect(control('[data-city-training-toggle]')).to_be_hidden()
  for sel in ['[data-city-quality-toggle]','[data-city-pause-toggle]','[data-city-photo-toggle]','[data-city-fullscreen-toggle]','[data-city-follow-toggle]','.city-tools a[href$="recruiter/"]','[data-city-vehicle-toggle]']:
   expect(control(sel)).to_be_visible()
  page.wait_for_timeout(700);after=dims(page);shot(page,f'{w}-compact.png')
  assert after['visible']==before['visible']-6,(before,after)
  if mobile:
   bad=page.evaluate("""()=>[...document.querySelectorAll('.city-tools[data-city-tools=compact] > button')].filter(b=>b.getClientRects().length).flatMap(b=>{const box=b.getBoundingClientRect(),children=[...b.querySelectorAll('svg,small,b')].map(x=>x.getBoundingClientRect());return box.width<43.5||box.height<43.5||children.some(c=>c.width&& (c.left<box.left-1||c.right>box.right+1))?[b.getAttribute('aria-label')||b.textContent]:[]})""")
   assert not bad,bad
  assert after['toolbar']<=before['toolbar'] and after['stage']>=before['stage'] and after['overflow']<=2,(before,after)
  assert origin==state(page,cv),(origin,state(page,cv))
  # Pause and native resume still accessible without changing position.
  click(control('[data-city-pause-toggle]'));expect(control('dialog[data-city-pause-open]')).to_be_visible();click(control('[data-city-pause-resume]'));expect(control('dialog[data-city-pause-open]')).to_be_hidden()
  # Open more controls, start an advanced mode, then collapse: preserve its close control.
  click(toggle);expect(control('[data-city-weather]')).to_be_visible()
  mixer=control('[data-city-extra-tool]').first;click(mixer);expect(mixer).to_have_attribute('aria-pressed','true')
  click(toggle);expect(mixer).to_be_visible();click(mixer);expect(mixer).to_be_hidden()
  # Movement through the ordinary user entry points, no model fetch.
  if mobile:
   click(control('[data-city-vehicle-toggle]'));expect(cv).to_have_attribute('data-player-mode','driving');click(control('[data-city-vehicle-toggle]'));expect(cv).to_have_attribute('data-player-mode','walking')
  else:
   stage.focus();page.keyboard.press('F');expect(cv).to_have_attribute('data-player-mode','driving');page.keyboard.press('F');expect(cv).to_have_attribute('data-player-mode','walking')
   z=float(cv.get_attribute('data-player-z'));page.keyboard.down('w');page.wait_for_timeout(1400);page.keyboard.up('w');page.wait_for_function("z=>Math.abs(+document.querySelector('canvas[data-city-canvas]').dataset.playerZ-z)>.3",arg=z,timeout=30000)
  click(toggle);expect(toggle).to_have_attribute('aria-expanded','true');expect(control('[data-city-light]')).to_be_visible()
  click(control('[data-city-fullscreen-toggle]'));expect(control('.city-experience')).to_have_attribute('data-city-fullscreen-mode','none')
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2')
  assert not errs,errs;assert not any('/models/' in u for u in requests),requests
  results.append({'width':w,'lang':lang,'before':before,'after':after,'gained':round(after['stage']-before['stage'],1),'errorCount':len(errs)})
  print(results[-1],flush=True);page.close()
 b.close()
(OUT/'compact-tools.json').write_text(json.dumps(results,indent=2))
print('PASS compact toolbar controls, active tool recovery, position, fullscreen, physical F/W and real touch controls',flush=True)
