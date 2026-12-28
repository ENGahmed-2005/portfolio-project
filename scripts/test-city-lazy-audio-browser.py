"""Real browser graph load is deferred until a gesture, with cancel/retry coverage."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
import os,json
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
chunks=[p.name for p in Path('.next/static/chunks').rglob('*.js') if 'createStereoPanner' in p.read_text(errors='ignore') and 'createBiquadFilter' in p.read_text(errors='ignore')]
assert len(chunks)==1,chunks
pattern='**/'+chunks[0]
probe="""(()=>{const C=window.AudioContext;window.audioProbe={contexts:[],gains:0,resumes:[],read(){return {states:this.contexts.map(c=>c.state),gains:this.gains}}};window.AudioContext=class extends C{constructor(...args){super(...args);audioProbe.contexts.push(this)}resume(){audioProbe.resumes.push(navigator.userActivation.isActive);return super.resume()}createGain(){audioProbe.gains++;return super.createGain()}}})()"""
def read(page):return page.evaluate('audioProbe.read()')
def init(b):
 page=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,device_scale_factor=1)
 page.add_init_script(probe)
 requests=[];page.on('request',lambda r:requests.append(r.url))
 return page,requests
def ready(page,requests):
 page.goto(BASE+'/ar/',wait_until='networkidle')
 expect(page.locator('.city-stage')).to_have_attribute('data-city-mode','ready')
 assert read(page)=={'states':[],'gains':0}
 assert not any(chunks[0] in r for r in requests),requests
def select_map(page):
 page.locator('[data-city-start="map"]').tap()
 expect(page.locator('.city-map-panel')).to_be_visible()
def mixer(page):
 page.get_by_role('button',name='مستويات الصوت').click()
 return page.locator('[data-city-sound-state]')
def sound(page):return page.get_by_role('button',name='الصوت',exact=True)
def wait_probe(page,condition):
 page.wait_for_function('()=>{const a=audioProbe.read();return '+condition+'}',timeout=30000)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--mute-audio'])
 page,requests=init(b);held=[]
 page.route(pattern,lambda route:held.append(route))
 ready(page,requests);select_map(page);page.wait_for_function('audioProbe.contexts.length===1')
 status=mixer(page);page.locator('.city-stage').scroll_into_view_if_needed()
 expect(status).to_have_attribute('data-city-sound-state','paused')
 for _ in range(100):
  if held:break
  page.wait_for_timeout(50)
 assert len(held)==1,held
 assert read(page)["gains"]==0 and page.evaluate("audioProbe.resumes[0]===true"),read(page)
 sound(page).click();expect(status).to_have_attribute('data-city-sound-state','muted')
 wait_probe(page,"a.states[0]==='suspended'&&a.gains===0")
 held[0].continue_();page.wait_for_load_state('networkidle');page.wait_for_timeout(500)
 assert read(page)=={'states':['suspended'],'gains':0}
 sound(page).click();page.locator('.city-stage').scroll_into_view_if_needed();expect(status).to_have_attribute('data-city-sound-state','active',timeout=30000)
 wait_probe(page,"a.states[0]==='running'&&a.gains>0")
 first=read(page);assert len(first['states'])==1 and sum(chunks[0] in r for r in requests)==1
 page.screenshot(path=str(OUT/'map-sound-active.png'));page.close()
 page,requests=init(b);attempts=[]
 def fail_once(route):
  attempts.append(route.request.url)
  route.abort() if len(attempts)==1 else route.continue_()
 page.route(pattern,fail_once);ready(page,requests);select_map(page);status=mixer(page)
 expect(status).to_have_attribute('data-city-sound-state','error',timeout=30000)
 assert len(attempts)==1 and read(page)['gains']==0
 page.screenshot(path=str(OUT/'map-sound-retry.png'))
 page.get_by_role('button',name='أعد تحميل الصوت').click();page.locator('.city-stage').scroll_into_view_if_needed()
 expect(status).to_have_attribute('data-city-sound-state','active',timeout=30000)
 second=read(page);assert len(attempts)==2 and len(second['states'])==1 and second['gains']>0
 assert not any('/models/' in r for r in requests)
 page.close();page,requests=init(b);ready(page,requests)
 page.context.set_offline(True)
 page.wait_for_function('navigator.onLine===false')
 select_map(page);status=mixer(page)
 expect(status).to_have_attribute('data-city-sound-state','error',timeout=30000)
 assert read(page)['gains']==0 and not any(chunks[0] in r for r in requests)
 page.context.set_offline(False);page.locator('.city-stage').scroll_into_view_if_needed()
 expect(status).to_have_attribute('data-city-sound-state','active',timeout=30000)
 third=read(page);assert len(third['states'])==1 and third['gains']>0
 assert sum(chunks[0] in r for r in requests)==1
 result={'chunk':chunks[0],'delayedMuteResume':first,'failureRetry':second,'attempts':len(attempts),'offlineOnline':third}
 (OUT/'lazy-audio.json').write_text(json.dumps(result,indent=2));print(result,flush=True);b.close()
