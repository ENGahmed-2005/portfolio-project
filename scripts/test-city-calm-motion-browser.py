"""Actual explicit calm-motion setting, device change and walking/touch; no progress or download effects."""
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64,json,re
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def shot(page,name):
 c=page.context.new_cdp_session(page);(OUT/name).write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));c.detach()
def state(cv):return cv.evaluate("c=>{const d=c.dataset;return [d.playerX,d.playerZ,d.travelDistance,d.travelEpoch]}")
def phase(cv):return float(cv.get_attribute('data-water-phase'))
def advancing(page,old):page.wait_for_function("v=>Number(document.querySelector('canvas[data-city-canvas]').dataset.waterPhase)>v+.42",arg=old,timeout=60000)
def move(page,stage,cv,mobile):
 before=state(cv);stage.focus()
 if mobile:
  r=page.locator('.city-joystick').bounding_box();assert r;cx=r['x']+r['width']/2;cy=r['y']+r['height']/2-34;c=page.context.new_cdp_session(page);c.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':cx,'y':cy}]})
 else:page.keyboard.down('w')
 try:page.wait_for_function("old=>Number(document.querySelector('canvas[data-city-canvas]').dataset.travelDistance)>Number(old)+.4",arg=before[2],timeout=60000)
 finally:
  if mobile:c.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});c.detach()
  else:page.keyboard.up('w')
 expect(cv).to_have_attribute('data-player-speed','0.000',timeout=30000);assert float(state(cv)[2])>float(before[2])+.4 and state(cv)[3]==before[3]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);report=[]
 for tier,width,lang,system in [('lite',1280,'ar','no-preference'),('hd',1280,'en','no-preference'),('lite',390,'en','reduce')]:
  mobile=width<500;page=b.new_page(viewport={'width':width,'height':900 if not mobile else 844},is_mobile=mobile,has_touch=mobile,device_scale_factor=1,reduced_motion=system);requests=[];errors=[];page.on('request',lambda r:requests.append(r.url));page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda m:errors.append(m.text) if m.type=='error' and ('Shader Error' in m.text or 'GL_INVALID' in m.text) else None);page.goto(BASE+('/ar/' if lang=='ar' else '/'),wait_until='domcontentloaded');page.locator('[data-city-start="'+tier+'"]').click();stage=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(stage).to_have_attribute('data-city-mode','world',timeout=120000)
  if tier=='hd':expect(cv).to_have_attribute('data-real-avatar-model','ready',timeout=120000)
  page.locator('[data-scenery="coast"]').click();expect(cv).to_have_attribute('data-player-x','-122.00');expect(cv).to_have_attribute('data-calm-motion','false');expect(cv).to_have_attribute('data-system-reduced-motion','true' if system=='reduce' else 'false');expect(cv).to_have_attribute('data-reduced-motion','true' if system=='reduce' else 'false')
  if system=='reduce':expect(cv).to_have_attribute('data-palm-wind-strength','0.000');assert phase(cv)==0
  else:advancing(page,phase(cv));expect(cv).to_have_attribute('data-palm-wind-strength','0.065')
  before=page.evaluate("localStorage.getItem('amk-city-progress-v2')");toggle=page.locator('[data-city-pause-toggle]');toggle.click();dialog=page.locator('[data-city-pause-open]');expect(dialog).to_be_visible();expect(dialog).to_have_attribute('dir','rtl' if lang=='ar' else 'ltr');expect(dialog.locator('h2')).to_have_text('توقّف الاستكشاف' if lang=='ar' else 'Exploration paused');expect(cv).to_have_attribute('data-simulation-paused','true');expect(dialog.locator('[data-city-pause-resume]')).to_be_focused();held=state(cv)
  checkbox=dialog.get_by_role('checkbox',name=re.compile('حركة هادئة' if lang=='ar' else 'Calm motion'));expect(checkbox).not_to_be_checked();checkbox.check();expect(checkbox).to_be_checked();expect(cv).to_have_attribute('data-calm-motion','true');expect(cv).to_have_attribute('data-reduced-motion','true');expect(cv).to_have_attribute('data-palm-wind-strength','0.000',timeout=60000);assert state(cv)==held;shot(page,f'calm-pause-{tier}-{width}.png');assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2');dialog.locator('[data-city-pause-resume]').click();expect(dialog).not_to_be_visible();expect(cv).to_have_attribute('data-simulation-paused','false');expect(stage).to_be_focused();frozen=phase(cv);move(page,stage,cv,mobile);assert phase(cv)==frozen,(frozen,phase(cv));expect(cv).to_have_attribute('data-palm-wind-strength','0.000');shot(page,f'calm-coast-{tier}-{width}.png')
  toggle.click();expect(checkbox).to_be_checked();hold2=state(cv);checkbox.uncheck();expect(cv).to_have_attribute('data-calm-motion','false');expect(cv).to_have_attribute('data-reduced-motion','true' if system=='reduce' else 'false');assert state(cv)==hold2;dialog.locator('[data-city-pause-resume]').click();expect(dialog).not_to_be_visible();expect(stage).to_be_focused()
  if system=='reduce':page.wait_for_timeout(500);assert phase(cv)==frozen;page.emulate_media(reduced_motion='no-preference');expect(cv).to_have_attribute('data-system-reduced-motion','false');expect(cv).to_have_attribute('data-reduced-motion','false');advancing(page,frozen)
  else:
   advancing(page,frozen);page.emulate_media(reduced_motion='reduce');expect(cv).to_have_attribute('data-system-reduced-motion','true');expect(cv).to_have_attribute('data-reduced-motion','true');expect(cv).to_have_attribute('data-palm-wind-strength','0.000',timeout=60000);osfrozen=phase(cv);page.wait_for_timeout(500);assert phase(cv)==osfrozen
   toggle.click();checkbox.check();checkbox.uncheck();expect(cv).to_have_attribute('data-reduced-motion','true');dialog.locator('[data-city-pause-resume]').click();assert phase(cv)==osfrozen;page.emulate_media(reduced_motion='no-preference');expect(cv).to_have_attribute('data-reduced-motion','false');advancing(page,osfrozen)
  expect(cv).to_have_attribute('data-palm-wind-strength','0.065',timeout=60000);assert before==page.evaluate("localStorage.getItem('amk-city-progress-v2')");assert not errors,errors;assert not any('/api/' in u for u in requests)
  if tier=='lite':assert not any('/models/' in u for u in requests),requests
  print(tier,width,lang,'explicit calm, actual movement while wave frozen, manual off and device override/resume, no XP',frozen,phase(cv),flush=True);report.append(dict(tier=tier,width=width,lang=lang,frozen=frozen,resumed=phase(cv),positionHeld=True,deviceOverride=True));page.close()
 (OUT/'calm-motion.json').write_text(json.dumps(report,indent=2));b.close()
