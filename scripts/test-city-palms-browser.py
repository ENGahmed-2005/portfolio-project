from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64,json
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 for tier in os.environ.get('CITY_PALM_TIERS','lite,hd').split(','):
  page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='reduce');errs=[];req=[];page.on('pageerror',lambda e:errs.append(str(e)));page.on('console',lambda e:errs.append(e.text) if e.type=='error' and ('Shader Error' in e.text or 'VALIDATE_STATUS' in e.text) else None);page.on('request',lambda r:req.append(r.url));page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="'+tier+'"]').click();stage=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(stage).to_have_attribute('data-city-mode','world',timeout=120000)
  if tier=='hd':expect(cv).to_have_attribute('data-real-avatar-model','ready',timeout=120000)
  n=int(cv.get_attribute('data-palm-frond-trees'));tri=int(cv.get_attribute('data-palm-frond-triangles'));assert n==38 and tri/n==1248,(n,tri)
  assert int(cv.get_attribute('data-palm-bark-triangles'))==n*500
  assert int(cv.get_attribute('data-palm-local-meshes'))==n*2
  for dest in ['coast','overlook']:
   page.locator('[data-scenery="'+dest+'"]').click();expect(stage).to_be_focused();expect(cv).to_have_attribute('data-player-x','-122.00' if dest=='coast' else '-116.15',timeout=30000)
   before=float(cv.get_attribute('data-travel-distance'));draw_before=int(cv.get_attribute('data-render-count') or 0);page.keyboard.down('w')
   try:page.wait_for_function("d=>+document.querySelector('canvas[data-city-canvas]').dataset.travelDistance>d+.5",arg=before,timeout=30000);page.wait_for_function("d=>+(document.querySelector('canvas[data-city-canvas]').dataset.renderCount||0)>d",arg=draw_before,timeout=30000)
   finally:page.keyboard.up('w')
   page.wait_for_timeout(600);stage.scroll_into_view_if_needed();c=page.context.new_cdp_session(page);cap=c.send('Page.captureScreenshot',{'format':'png','fromSurface':True});(OUT/f'{tier}-{dest}-palm.png').write_bytes(base64.b64decode(cap['data']));c.detach()

  assert not errs,errs
  if tier=='lite':assert not any('/models/' in u for u in req),req
  print(tier,n,'original two-mesh date palms',tri,'triangles; actual coastal/overlook renders and walking',flush=True);page.close()
 b.close()
