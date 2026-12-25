from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import math,json,os
qa=Path(os.environ.get('CITY_QA_DIR','/tmp/amk-city-release'));qa.mkdir(parents=True,exist_ok=True)
base=os.environ.get('CITY_BASE','http://127.0.0.1:4424')
def unit(v):
 n=math.sqrt(sum(x*x for x in v));return tuple(x/n for x in v)
def sub(a,b):return tuple(x-y for x,y in zip(a,b))
def dot(a,b):return sum(x*y for x,y in zip(a,b))
def cross(a,b):return (a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def project(world,position,target,w,h):
 forward=unit(sub(target,position));right=unit(cross(forward,(0,1,0)));up=cross(right,forward);d=sub(world,position);z=dot(d,forward);t=math.tan(math.radians(49)/2)
 return ((dot(d,right)/(z*t*w/h)+1)*w/2,(1-dot(d,up)/(z*t))*h/2)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 page=b.new_page(viewport={'width':1440,'height':940},device_scale_factor=1)
 requests=[];errors=[];page.on('request',lambda r:requests.append(r.url));page.on('pageerror',lambda e:errors.append(str(e)))
 page.add_init_script("""window.__tones=0;window.__noise=0;const o=OscillatorNode.prototype.start;OscillatorNode.prototype.start=function(...args){window.__tones++;return o.apply(this,args)};const n=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(...args){window.__noise++;return n.apply(this,args)};""")
 page.goto(base+'/explore/',wait_until='domcontentloaded');board=page.locator('.city-stage');expect(board).to_have_attribute('data-city-mode','ready');assert not any('/models/' in u for u in requests)
 # story level 1, first mission with instant map.
 page.locator('.city-directory button').filter(has_text='The beginning').click();page.locator('.city-answers button').nth(1).click();expect(page.locator('.city-success')).to_be_visible();page.locator('.city-detail .city-panel-head button').click()
 page.locator('[data-city-start="lite"]').click();expect(board).to_have_attribute('data-city-mode','world',timeout=90000);canvas=board.locator('canvas[data-car-model]');expect(canvas).to_have_attribute('data-car-model','lite');assert not any('/models/' in u for u in requests)
 board.focus();page.keyboard.down('ArrowUp')
 try:expect(page.locator('.city-progression .city-chips').first).not_to_contain_text('0/12',timeout=20000)
 finally:page.keyboard.up('ArrowUp')
 print('map mission / actual lite pickup',flush=True)
 page.locator('.city-tools button').filter(has_text='Sound').click();page.wait_for_timeout(1200);assert page.evaluate('window.__tones')>0 and page.evaluate('window.__noise')>0
 page.locator('.city-tools button').filter(has_text='HD').click();expect(canvas).to_have_attribute('data-car-model','tesla-roadster',timeout=90000);expect(canvas).to_have_attribute('data-model-wheels','4')
 page.locator('.city-tools button').filter(has_text='Camera').click();board.screenshot(path=str(qa/'canals-aerial.png'));page.locator('.city-tools button').filter(has_text='Camera').click()
 # Fast travel to Khotwa and then use the actual desk's clickable mesh rather than the generic visit button.
 page.locator('.city-directory button').filter(has_text='Khotwa school').click();expect(page.locator('.city-location strong')).to_have_text('Khotwa school')
 expect(canvas).to_have_attribute('data-last-desk-asset','khotwa',timeout=30000)
 assert any('/media/project-logos/khotwa.png' in u for u in requests)
 board.screenshot(path=str(qa/'khotwa-kiosk.png'))
 bb=canvas.bounding_box()
 # Khotwa bay (7,29), far follow camera at (-3,24,51), look at (5,1.15,23), monitor at (9.79,1.66,29).
 sx,sy=project((9.79,1.66,29),(-3,24,51),(5,1.15,23),bb['width'],bb['height'])
 page.mouse.click(bb['x']+sx,bb['y']+sy)
 expect(page.locator('.city-detail h2')).to_have_text('Learning, one step at a time',timeout=8000)
 page.locator('.city-answers button').nth(0).click();expect(page.locator('.city-success')).to_be_visible();page.locator('.city-detail .city-panel-head button').click()
 print('real canvas desk raycast and Khotwa logo, second mission; stage advanced',flush=True)
 for name,answer in [('MenuPilot café',2),('Rukza library',0),('AMK studio',1),('Next chapter',2)]:
  page.locator('.city-directory button').filter(has_text=name).click()
  if name=='MenuPilot café':
   expect(canvas).to_have_attribute('data-last-desk-asset','menupilot',timeout=30000);assert any('/media/project-logos/menupilot.svg' in u for u in requests);board.screenshot(path=str(qa/'menupilot-kiosk.png'))
  page.locator('.city-action button').first.click();page.locator('.city-answers button').nth(answer).click();expect(page.locator('.city-success')).to_be_visible();page.locator('.city-detail .city-panel-head button').click()
 expect(page.locator('.city-mission-current')).to_contain_text('all stages complete');expect(page.locator('.city-turbo')).to_be_visible()
 page.get_by_role('button',name='Inspect car').click();board.screenshot(path=str(qa/'roadster-final.png'));page.get_by_role('button',name='Inspect car').click()
 # Persist and no accidental HD data when opening again.
 page.wait_for_timeout(500);page.reload(wait_until='domcontentloaded');expect(board).to_have_attribute('data-city-mode','ready');expect(page.locator('.city-mission-current')).to_contain_text('all stages complete')
 assert not errors,errors
 print('all three story stages, saved progress, HD roadster and water sound graph',flush=True)
 page.close()
 m=b.new_page(viewport={'width':390,'height':844},device_scale_factor=1,has_touch=True,is_mobile=True)
 m.goto(base+'/ar/explore/',wait_until='domcontentloaded');expect(m.locator('.city-stage')).to_have_attribute('data-city-mode','ready');assert m.evaluate('document.documentElement.scrollWidth<=innerWidth+1');m.screenshot(path=str(qa/'mobile-ready-ar.png'),full_page=True)
 print('RTL mobile no overflow',flush=True)
 b.close()
