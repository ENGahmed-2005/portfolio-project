from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json
BASE=os.environ['CITY_BASE']
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 for tier in ['hd','lite']:
  page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='reduce');req=[];errs=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:errs.append(str(e)))
  page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="'+tier+'"]').click();cv=page.locator('canvas[data-city-canvas]');expect(page.locator('.city-stage')).to_have_attribute('data-city-mode','world',timeout=150000)
  page.locator('[data-scenery="market"]').click();expect(cv).to_have_attribute('data-player-x','-84.23',timeout=90000);expect(cv.locator('..')).to_have_attribute('data-city-relocating','false',timeout=90000)
  kind='hd' if tier=='hd' else 'local'
  page.wait_for_function("""kind=>{const a=JSON.parse(document.querySelector('canvas[data-city-canvas]').dataset.residentGlances||'[]');return a.length===2&&a.every(n=>n.representation===kind)&&a.some(n=>n.id==='market-west')&&a.some(n=>n.id==='market-east')}""",arg=kind,timeout=120000)
  a=json.loads(cv.get_attribute('data-resident-glances'));assert all(n['degrees']==0 for n in a),a
  page.wait_for_timeout(1100);assert json.loads(cv.get_attribute('data-resident-glances'))==a
  # User-controlled calm and system motion restrictions preserve path IDs.
  assert not errs,errs
  if tier=='lite':assert not any('/models/' in r for r in req)
  print('PASS reduced motion neutral gaze',tier,a,flush=True);page.close()
 b.close()
