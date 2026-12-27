"""Actual native conversation greeting with no movement or rewards while paused."""
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
FINAL=os.environ.get('CITY_GREETING_FINAL','1')=='1'
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def shot(page,name):
 c=page.context.new_cdp_session(page);(OUT/name).write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));c.detach()
def state(cv):return cv.evaluate("""c=>({x:c.dataset.playerX,z:c.dataset.playerZ,distance:c.dataset.travelDistance,epoch:c.dataset.travelEpoch,water:c.dataset.waterPhase,birds:c.dataset.coastalBirdPhase,weather:c.dataset.weatherPhase,facing:c.dataset.residentTalkFacing,people:c.dataset.pedestrians,body:c.dataset.physicsBodies,render:Number(c.dataset.renderCount),greeting:JSON.parse(c.dataset.residentGreeting||'null')})""")
def freeze(s):return {k:v for k,v in s.items() if k not in ['render','greeting']}
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);report={}
 configs=[('lite',False,False),('hd',False,False)]+([('lite',True,False),('lite',False,True)] if FINAL else [])
 for tier,reduced,mobile in configs:
  label=tier+('-reduced' if reduced else '-mobile' if mobile else '')
  page=b.new_page(viewport={'width':390,'height':844} if mobile else {'width':1280,'height':900},is_mobile=mobile,has_touch=mobile,reduced_motion='reduce' if reduced else 'no-preference');errors=[];req=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('request',lambda r:req.append(r.url))
  page.goto(BASE+'/ar/',wait_until='domcontentloaded');board=page.locator('.city-stage');act=lambda el:el.tap(timeout=90000) if mobile else el.click(timeout=90000)
  act(page.locator(f'[data-city-start="{tier}"]'));expect(board).to_have_attribute('data-city-mode','world',timeout=150000);cv=board.locator('canvas[data-city-canvas]')
  act(page.locator('[data-scenery="coast"]'));expect(cv).to_have_attribute('data-player-x','-122.00',timeout=90000);expect(cv).to_have_attribute('data-player-z','44.00',timeout=90000);expect(cv.locator('..')).to_have_attribute('data-city-relocating','false',timeout=90000);expect(cv).to_have_attribute('data-resident-near','harbour',timeout=90000)
  if tier=='hd':
   expect(cv).to_have_attribute('data-resident-model','ready',timeout=150000)
   page.wait_for_function("""()=>JSON.parse(document.querySelector('canvas[data-city-canvas]').dataset.pedestrians||'[]').some(x=>x.id==='harbour'&&x.representation==='hd')""",timeout=120000)
  board.scroll_into_view_if_needed();saved=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
  if mobile:act(page.locator('[data-resident-talk="yes"]'))
  else:board.focus();page.keyboard.press('t')
  dialog=page.locator('.host-chat');expect(dialog).to_be_visible(timeout=90000);expect(cv).to_have_attribute('data-simulation-paused','true',timeout=90000)
  page.wait_for_function("""()=>{let c=document.querySelector('canvas[data-city-canvas]');return JSON.parse(c.dataset.residentTalkFacing||'null')?.id==='harbour'}""",timeout=90000)
  start=state(cv)
  if FINAL and not reduced and not mobile:
   page.wait_for_function("""()=>{let g=JSON.parse(document.querySelector('canvas[data-city-canvas]').dataset.residentGreeting||'null');return g&&g.upper>.62&&g.lower>1.25&&g.elapsed>=.4&&g.elapsed<1.04}""",timeout=90000)
   wave=state(cv);assert wave['greeting']['representation']==('hd' if tier=='hd' else 'local'),wave
   assert 0<wave['greeting']['elapsed']<1.5 and freeze(start)==freeze(wave),(start,wave)
   shot(page,label+'-greeting.png')
   expect(cv).to_have_attribute('data-resident-greeting','null',timeout=90000);end=state(cv)
   assert end['render']>=start['render']+3 and freeze(start)==freeze(end),(start,end)
   shot(page,label+'-rest.png');report[label]={'start':start,'wave':wave,'end':end}
  else:
   page.wait_for_timeout(1500);end=state(cv);assert end['greeting'] is None and freeze(start)==freeze(end),(start,end)
   if FINAL:assert start['render']==end['render'],(start,end)
   shot(page,label+'-rest.png');report[label]={'start':start,'end':end}
  if mobile:act(dialog.locator('[data-host-close]'))
  else:page.keyboard.press('Escape')
  expect(dialog).to_have_count(0,timeout=90000);expect(cv).to_have_attribute('data-simulation-paused','false',timeout=90000)
  if FINAL:expect(cv).to_have_attribute('data-resident-greeting','null',timeout=90000)
  if FINAL and tier=='lite' and not reduced and not mobile:
   # Cancel an actual second greeting by changing system preference while talking.
   board.focus();page.keyboard.press('t');expect(dialog).to_be_visible(timeout=90000)
   page.wait_for_function("()=>{let g=JSON.parse(document.querySelector('canvas[data-city-canvas]').dataset.residentGreeting||'null');return g&&g.upper>.3}",timeout=90000)
   page.emulate_media(reduced_motion='reduce');expect(cv).to_have_attribute('data-resident-greeting','null',timeout=90000);expect(cv).to_have_attribute('data-simulation-paused','true')
   page.keyboard.press('Escape');expect(dialog).to_have_count(0,timeout=90000);expect(cv).to_have_attribute('data-simulation-paused','false',timeout=90000)
   print('Lite mid-gesture preference change cancels without changing pause',flush=True)
  assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==saved and not errors,errors
  if tier=='lite':assert not any('/models/' in u for u in req),req
  print(label,'actual pause and render state',json.dumps(report[label]),flush=True);page.close()
 b.close();(OUT/'greeting.json').write_text(json.dumps(report,indent=2));print('PASS native greeting / pause / no story mutation / Lite no model files',flush=True)
