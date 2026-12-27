from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64,json
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def shot(page,name):
 c=page.context.new_cdp_session(page);cap=c.send('Page.captureScreenshot',{'format':'png','fromSurface':True});(OUT/name).write_bytes(base64.b64decode(cap['data']));c.detach()
def npcs(cv):return json.loads(cv.get_attribute('data-pedestrians') or '[]')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 for blocked in [False,True]:
  page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='no-preference');errs=[];req=[];page.on('pageerror',lambda e:errs.append(str(e)));page.on('request',lambda r:req.append(r.url))
  if blocked:page.route('**/models/amk-resident.glb',lambda r:r.abort())
  page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="hd"]').click();cv=page.locator('canvas[data-city-canvas]');stage=page.locator('.city-stage');expect(stage).to_have_attribute('data-city-mode','world',timeout=150000);expect(cv).to_have_attribute('data-avatar-portrait','amk-anatomical-hd',timeout=150000)
  expect(cv).to_have_attribute('data-resident-model','fallback' if blocked else 'ready',timeout=150000)
  if blocked:
   expect(page.locator('[data-city-graphics-status]')).to_have_attribute('data-city-graphics-status','partial',timeout=150000)
   assert len(npcs(cv))==2 and all(x['representation']=='local' for x in npcs(cv))
   assert not any('gaza-avatar.glb' in u for u in req);assert not errs;page.close();continue
  expect(cv).to_have_attribute('data-resident-anatomy','generic-cc0')
  page.wait_for_function("()=>{const p=JSON.parse(document.querySelector('canvas[data-city-canvas]').dataset.pedestrians||'[]');return p.length===2&&p.every(n=>n.representation==='hd'&&n.variant!==null)}",timeout=120000)
  central=npcs(cv);print('central',central,flush=True);shot(page,'central-residents.png')
  page.locator('[data-scenery="market"]').click();expect(cv).to_have_attribute('data-player-x','-84.23')
  page.wait_for_function("()=>{const p=JSON.parse(document.querySelector('canvas[data-city-canvas]').dataset.pedestrians||'[]');return p.length===2&&p.every(n=>n.representation==='hd')&&p.some(n=>n.id==='market-west')}",timeout=120000)
  page.wait_for_function("()=>{const p=JSON.parse(document.querySelector('canvas[data-city-canvas]').dataset.pedestrians||'[]').find(n=>n.id==='market-west');return p&&p.yielding&&p.speed<=.08&&p.motion==='Idle'}",timeout=120000)
  old=next(n for n in npcs(cv) if n['id']=='market-west');shot(page,'market-resident-yield.png')
  # Walk away from the yielding path; animation resumes.
  stage.focus();page.keyboard.down('a')
  try:page.wait_for_function("()=>+document.querySelector('canvas[data-city-canvas]').dataset.playerX<-85.07",timeout=90000)
  finally:page.keyboard.up('a')
  page.wait_for_function("(z)=>{const p=JSON.parse(document.querySelector('canvas[data-city-canvas]').dataset.pedestrians||'[]').find(n=>n.id==='market-west');return p&&!p.yielding&&p.motion==='Walk'&&p.speed>.35&&Math.abs(p.z-z)>.15}",arg=old['z'],timeout=90000)
  shot(page,'market-resident-walk.png')
  variants={x['variant'] for x in central+npcs(cv)};assert len(variants)>=2,variants
  assert not any('gaza-avatar.glb' in u for u in req),req
  page.locator('[data-city-quality-toggle="hd"]').click();expect(cv).to_have_attribute('data-quality-tier','lite',timeout=40000);page.wait_for_function("()=>JSON.parse(document.querySelector('canvas[data-city-canvas]').dataset.pedestrians||'[]').every(n=>n.representation==='local')",timeout=30000)
  assert not errs,errs;print('Actual generic anatomy, distinct variants, yield then walk, tier downgrade and separate player',flush=True);page.close()
 b.close()
