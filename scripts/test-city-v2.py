from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os
qa=Path(os.environ.get('CITY_QA_DIR','/tmp/amk-city-v2-qa'));qa.mkdir(parents=True,exist_ok=True)
base='http://127.0.0.1:'+os.environ.get('CITY_PORT','4418')
args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),headless=True,args=args)
 page=b.new_page(viewport={'width':1440,'height':940},device_scale_factor=1)
 errors=[]; page.on('pageerror',lambda e: errors.append(str(e)))
 page.on('console',lambda m: print('console error',m.text[:230],flush=True) if m.type=='error' else None)
 page.add_init_script("""window.__osc=0;window.__noise=0;const o=OscillatorNode.prototype.start;OscillatorNode.prototype.start=function(...args){window.__osc++;return o.apply(this,args)};const n=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(...args){window.__noise++;return n.apply(this,args)};""")
 page.goto(base+'/explore/',wait_until='domcontentloaded',timeout=90000)
 board=page.locator('.city-stage');page.locator('[data-city-start="hd"]').click();expect(board).to_have_attribute('data-city-mode','world',timeout=90000);board.scroll_into_view_if_needed()
 canvas=board.locator('canvas[data-car-model]')
 expect(canvas).to_have_attribute('data-car-model','tesla-roadster',timeout=90000)
 page.wait_for_timeout(300);board.screenshot(path=str(qa/'world-roadster.png'))
 print('optimized GLB rendered',flush=True)
 # activate sound explicitly; no sound before opting in
 assert page.evaluate('window.__osc')==0
 page.locator('.city-tools button').filter(has_text='Sound').click()
 expect(page.locator('.city-tools button').filter(has_text='Sound')).to_have_attribute('aria-pressed','true')
 page.wait_for_timeout(1000);assert page.evaluate('window.__osc')>0;assert page.evaluate('window.__noise')>0
 print('sound graph sources started',page.evaluate('window.__osc'),page.evaluate('window.__noise'),flush=True)
 # keyboard movement and fragment pickup; fast motion primarily independent of React.
 dot=page.locator('.city-mini svg circle');old=float(dot.get_attribute('cy'))
 board.focus();page.keyboard.down('ArrowUp');page.wait_for_timeout(2600);page.keyboard.up('ArrowUp');page.wait_for_timeout(500)
 new=float(dot.get_attribute('cy'));assert new<old-2,(old,new)
 print('keyboard drive',old,new,'chips',page.locator('.city-progression .city-chips').first.inner_text(),flush=True)
 # overview / night
 page.locator('.city-tools button').filter(has_text='Camera').click();board.screenshot(path=str(qa/'map-overview.png'))
 page.locator('.city-tools button').filter(has_text='Night').click();board.screenshot(path=str(qa/'cinematic-night.png'))
 page.locator('.city-tools button').filter(has_text='Day').click();page.locator('.city-tools button').filter(has_text='Camera').click()
 # travel into a locked future mission to verify access without progression
 def go(name):
  page.locator('.city-directory button').filter(has_text=name).click()
  expect(page.locator('.city-location strong')).to_have_text(name)
  page.locator('.city-action button').first.click()
  expect(page.locator('.city-detail h2')).to_be_visible()
  assert page.locator('.city-detail a.city-primary').get_attribute('href')
 def close():
  page.locator('.city-detail .city-panel-head button').click()
 go('MenuPilot café');expect(page.locator('.city-challenge')).to_contain_text('Complete the current chapter');close()
 # 6 missions, intentionally wrong first before right
 tests=[('The beginning',1),('Khotwa school',0),('MenuPilot café',2),('Rukza library',0),('AMK studio',1),('Next chapter',2)]
 for i,(name,correct) in enumerate(tests):
  go(name)
  if i==0:
   page.locator('.city-answers button').nth(0).click();expect(page.locator('.city-incorrect')).to_be_visible()
  page.locator('.city-answers button').nth(correct).click()
  expect(page.locator('.city-success')).to_be_visible()
  if i==1:page.screenshot(path=str(qa/'mission-complete.png'),full_page=True)
  close()
 expect(page.locator('.city-mission-current')).to_contain_text('all stages complete')
 expect(page.locator('.city-count b')).to_have_text('6/6')
 expect(page.locator('.city-turbo')).to_be_visible()
 print('all six missions, three stages, turbo unlocked',flush=True)
 page.wait_for_timeout(350);page.reload(wait_until='domcontentloaded')
 page.locator('[data-city-start="hd"]').click();expect(page.locator('.city-mission-current')).to_contain_text('all stages complete');expect(board).to_have_attribute('data-city-mode','world',timeout=90000)
 expect(canvas).to_have_attribute('data-car-model','tesla-roadster',timeout=90000)
 # quality switch uses lightweight model when selected
 page.locator('.city-tools button').filter(has_text='HD').click();expect(canvas).to_have_attribute('data-car-model','lite')
 page.locator('.city-tools button').filter(has_text='HD').click();expect(canvas).to_have_attribute('data-car-model','tesla-roadster')
 page.locator('.city-action button').last.click();expect(page.locator('.city-location small')).to_contain_text('On foot')
 page.locator('.city-action button').last.click();expect(page.locator('.city-location small')).to_contain_text('Driving')
 assert not errors,errors
 page.close()
 mobile=b.new_page(viewport={'width':390,'height':844},device_scale_factor=1,has_touch=True,is_mobile=True)
 mobile.goto(base+'/ar/explore/',wait_until='domcontentloaded');mobile.locator('[data-city-start="hd"]').click();expect(mobile.locator('.city-stage')).to_have_attribute('data-city-mode','world',timeout=90000)
 expect(mobile.locator('canvas[data-car-model]')).to_have_attribute('data-car-model','tesla-roadster',timeout=90000)
 assert mobile.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
 mobile.locator('.city-directory button').filter(has_text='بداية الرحلة').click();mobile.locator('.city-action button').first.click();expect(mobile.locator('.city-detail h2')).to_be_visible()
 mobile.locator('.city-answers button').nth(1).click();expect(mobile.locator('.city-success')).to_be_visible()
 mobile.screenshot(path=str(qa/'mobile-ar.png'),full_page=True)
 print('mobile RTL mission passed',flush=True)
 b.close()
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),headless=True,args=['--no-sandbox','--disable-webgl','--disable-webgl2'])
 page=b.new_page(viewport={'width':390,'height':844})
 page.goto(base+'/explore/',wait_until='domcontentloaded');page.locator('[data-city-start="lite"]').click();expect(page.locator('.city-stage')).to_have_attribute('data-city-mode','map',timeout=90000)
 page.locator('.city-directory button').filter(has_text='The beginning').click();expect(page.locator('.city-detail h2')).to_be_visible()
 page.locator('.city-answers button').nth(1).click();expect(page.locator('.city-success')).to_be_visible()
 print('no-WebGL accessible mission fallback passed',flush=True)
 b.close()
