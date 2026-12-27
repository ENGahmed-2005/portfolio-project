from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64,json
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
def shot(page,name):
 c=page.context.new_cdp_session(page);d=c.send('Page.captureScreenshot',{'format':'png','fromSurface':True});(OUT/name).write_bytes(base64.b64decode(d['data']));c.detach()
def snapshot(cv):
 return cv.evaluate("(e)=>({weather:e.dataset.weatherMode,sky:e.dataset.skySource,rain:e.dataset.weatherDrops,phase:e.dataset.weatherPhase,x:e.dataset.playerX,z:e.dataset.playerZ,draws:e.dataset.drawCalls,triangles:e.dataset.triangles,light:e.dataset.lightMode})")
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio'])
 metrics={}
 for width,height,lang,reduced in [(1366,900,'ar','no-preference'),(390,844,'en','reduce')]:
  page=b.new_page(viewport={'width':width,'height':height},device_scale_factor=1,has_touch=width<500,is_mobile=width<500,reduced_motion=reduced)
  requests=[];err=[];page.on('request',lambda r:requests.append(r.url));page.on('pageerror',lambda e:err.append(str(e)))
  page.goto(BASE+('/ar/' if lang=='ar' else '/'),wait_until='domcontentloaded')
  page.locator('[data-city-start="lite"]').click(timeout=90000);stage=page.locator('.city-stage');expect(stage).to_have_attribute('data-city-mode','world',timeout=90000);cv=page.locator('canvas[data-city-canvas]')
  expect(cv).to_have_attribute('data-weather-mode','clear')
  if width<500:
   expect(page.locator('.city-tools')).to_have_attribute('data-city-tools','compact');page.locator('[data-city-tools-toggle]').tap();expect(page.locator('.city-tools')).to_have_attribute('data-city-tools','full')
  page.wait_for_timeout(300);stage.scroll_into_view_if_needed();before=snapshot(cv);shot(page,f'{lang}-clear.png')
  page.locator('[data-city-weather="clear"]').click();expect(cv).to_have_attribute('data-weather-mode','overcast');expect(cv).to_have_attribute('data-sky-source','local-overcast');page.wait_for_timeout(300);shot(page,f'{lang}-overcast.png')
  page.locator('[data-city-weather="overcast"]').click();expect(cv).to_have_attribute('data-weather-mode','rain');expect(cv).to_have_attribute('data-weather-drops','120' if reduced=='no-preference' else '0')
  phase=float(cv.get_attribute('data-weather-phase'))
  if reduced=='no-preference':page.wait_for_function("n=>+document.querySelector('canvas[data-city-canvas]').dataset.weatherPhase>n",arg=phase,timeout=30000)
  else:page.wait_for_timeout(1200)
  after=snapshot(cv);shot(page,f'{lang}-rain.png')
  if reduced=='no-preference':assert float(after['phase'])>phase,(phase,after)
  else:assert float(after['phase'])==phase,(phase,after)
  assert before['x']==after['x'] and before['z']==after['z'],(before,after)
  assert int(after['draws'])-int(before['draws'])<20,(before,after)
  page.locator('[data-city-light="morning"]').click();expect(cv).to_have_attribute('data-light-mode','sunset');expect(cv).to_have_attribute('data-weather-mode','rain');expect(cv).to_have_attribute('data-sky-source','local-overcast')
  page.locator('[data-city-weather="rain"]').click();expect(cv).to_have_attribute('data-weather-mode','clear');expect(cv).to_have_attribute('data-weather-drops','0');expect(cv).to_have_attribute('data-sky-source','local-clouds')
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2')
  assert not any('/models/' in u or '/api/' in u or not u.startswith(BASE) for u in requests),requests
  assert not err,err
  metrics[lang]={'clear':before,'rain':after,'restored':snapshot(cv)}
  print(width,lang,'actual weather cycle, motion setting, unchanged location, light independence',flush=True);page.close()
 (OUT/'weather.json').write_text(json.dumps(metrics,indent=2));b.close()
