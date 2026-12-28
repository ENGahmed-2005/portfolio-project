"""Actual diagonal keyboard movement along the archive room wall, compare body heading to achieved step."""
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json,math,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
FINAL=os.environ.get('CITY_WALK_HEADING_FINAL','1')=='1';TIERS=os.environ.get('CITY_WALK_HEADING_TIERS','lite,hd').split(',')
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def shot(page,name):
 c=page.context.new_cdp_session(page);(OUT/name).write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));c.detach()
def read(cv):return json.loads(cv.get_attribute('data-walk-sample') or 'null')
def step(page,cv,keys,condition):
 for key in keys:page.keyboard.down(key)
 try:page.wait_for_function("()=>{const d=document.querySelector('canvas[data-city-canvas]').dataset,s=JSON.parse(d.walkSample||'null');return s&&("+condition+")}",timeout=90000)
 finally:
  for key in keys:page.keyboard.up(key)
 expect(cv).to_have_attribute('data-player-speed','0.000',timeout=90000)
def err(a,b):return abs(math.atan2(math.sin(a-b),math.cos(a-b)))
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);report={}
 for tier in TIERS:
  page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='reduce');errors=[];req=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('request',lambda r:req.append(r.url))
  page.goto(BASE+'/ar/',wait_until='domcontentloaded');board=page.locator('.city-stage');cv=board.locator('canvas[data-city-canvas]')
  page.locator(f'[data-city-start="{tier}"]').click(timeout=90000);expect(board).to_have_attribute('data-city-mode','world',timeout=150000)
  if tier=='hd':expect(cv).to_have_attribute('data-avatar-model','animated-human',timeout=150000)
  # Enter the real project gallery. Its rear wall has a long clear span,
  # unlike the workshop frontage with niches that limit diagonal sliding.
  page.get_by_role('button',name='انتقال سريع إلى معرض المشاريع').click(timeout=90000);expect(cv).to_have_attribute('data-player-x','-51.00',timeout=90000);expect(cv).to_have_attribute('data-player-z','-71.00',timeout=90000);expect(cv.locator('..')).to_have_attribute('data-city-relocating','false',timeout=90000)
  page.locator('[data-city-enter-interior]').click(timeout=90000);expect(cv).to_have_attribute('data-interior-id','archive',timeout=90000);expect(cv).to_have_attribute('data-camera-mode','interior',timeout=90000)
  expect(cv).to_have_attribute('data-player-x','900.00',timeout=90000);expect(cv).to_have_attribute('data-player-z','905.70',timeout=90000)
  page.wait_for_function("()=>JSON.parse(document.querySelector('canvas[data-city-canvas]').dataset.walkSample||'null')?.z===905.7",timeout=90000)
  board.scroll_into_view_if_needed();board.focus();origin=read(cv);saved=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
  step(page,cv,['s'],"d.pathBlocked==='true'&&s.z>909&&Number(d.playerZ)>909");blocked=read(cv);print(tier,'blocked at rear wall',blocked,flush=True)
  assert blocked['z']>909 and blocked['z']<909.5 and abs(blocked['x']-900)<.01,blocked
  assert err(blocked['view'],origin['view'])<.001
  board.focus();page.keyboard.down('s');page.keyboard.down('d')
  try:
   raw=page.wait_for_function("""()=>{const c=document.querySelector('canvas[data-city-canvas]'),s=JSON.parse(c.dataset.walkSample||'null');if(!(s&&Math.abs(s.dz)<.005&&s.dx>.02&&s.speed>.12&&s.x<905&&s.z>909))return false;const target=Math.atan2(-s.dx,-s.dz),e=Math.abs(Math.atan2(Math.sin(s.yaw-target),Math.cos(s.yaw-target)));return e""" + ('<.20' if FINAL else '>.52') + """?s:false}""",timeout=90000).json_value()
   travel=math.atan2(-raw['dx'],-raw['dz']);angle=err(raw['yaw'],travel)
   print(tier,'actual slide',raw,'error degrees',angle*180/math.pi,flush=True)
   if FINAL:assert angle<.20,raw
   else:assert angle>.52,raw
   assert err(raw['view'],origin['view'])<.001
   shot(page,tier+'-wall-slide.png')
  finally:page.keyboard.up('s');page.keyboard.up('d')
  expect(cv).to_have_attribute('data-player-speed','0.000',timeout=90000)
  board.focus();page.keyboard.press('b');expect(cv).to_have_attribute('data-interior-id','',timeout=90000);expect(cv).to_have_attribute('data-player-x','-51.00',timeout=90000);expect(cv).to_have_attribute('data-player-z','-71.00',timeout=90000)
  assert not errors,errors
  if tier=='lite':assert not any('/models/' in u for u in req),req
  # If a collectible is legitimately reached by the actual movement, record it.
  after=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
  assert saved==after,(saved,after)
  report[tier]={'origin':origin,'blocked':blocked,'slide':raw,'errorDegrees':angle*180/math.pi,'progressPreserved':saved==after};page.close()
 b.close();(OUT/'heading.json').write_text(json.dumps(report,indent=2));print('PASS actual achieved collision slide heading, camera unchanged, real controls',flush=True)
