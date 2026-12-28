"""Actual mooring floats/lines: fixed harbor/boat scenes, motion freeze and no collision or model changes."""
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json,base64,math
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
FINAL=os.environ.get('CITY_MOORING_FINAL','1')=='1'
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def shot(page,name):
 c=page.context.new_cdp_session(page);(OUT/name).write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));c.detach()
def state(cv):
 return cv.evaluate("""c=>({x:c.dataset.playerX,z:c.dataset.playerZ,view:c.dataset.cameraYaw,phase:+c.dataset.harborMotionPhase,contact:+c.dataset.harborContactPhase,models:+c.dataset.hdVisibleBoats,boats:+c.dataset.harborBoatCount,boatTri:+c.dataset.harborBoatTriangles,tri:+c.dataset.triangles,calls:+c.dataset.drawCalls,mooring:JSON.parse(c.dataset.harborMoorings||'null')})""")
def setup(b,tier,reduce):
 page=b.new_page(viewport={'width':1280,'height':900},reduced_motion=reduce,accept_downloads=True);err=[];req=[];page.on('pageerror',lambda e:err.append(str(e)));page.on('request',lambda r:req.append(r.url));page.on('console',lambda e:err.append(e.text) if e.type=='error' and ('Shader Error' in e.text or 'VALIDATE_STATUS' in e.text) else None)
 page.goto(BASE+'/ar/',wait_until='domcontentloaded');board=page.locator('.city-stage');cv=board.locator('canvas[data-city-canvas]');page.locator('[data-city-start="'+tier+'"]').click(timeout=90000);expect(board).to_have_attribute('data-city-mode','world',timeout=150000)
 spawn=state(cv)
 if FINAL:assert spawn['mooring']['floats']==0 and spawn['mooring']['lines']==0,spawn
 else:assert spawn['mooring'] is None
 page.locator('[data-scenery="coast"]').click(timeout=90000);expect(cv).to_have_attribute('data-player-x','-122.00',timeout=90000);expect(cv).to_have_attribute('data-player-z','44.00',timeout=90000);expect(cv.locator('..')).to_have_attribute('data-city-relocating','false',timeout=90000)
 if tier=='hd':page.wait_for_function("()=>+document.querySelector('canvas[data-city-canvas]').dataset.hdVisibleBoats===2",timeout=150000);expect(cv).to_have_attribute('data-pbr-materials','4',timeout=150000)
 else:expect(cv).to_have_attribute('data-hd-visible-boats','0',timeout=90000)
 if FINAL:
  page.wait_for_function("""()=>{let d=document.querySelector('canvas[data-city-canvas]').dataset,m=JSON.parse(d.harborMoorings||'null');return m?.floats===18&&m.lines===18-Number(d.hdVisibleBoats)}""",timeout=90000)
  s=state(cv);assert s['mooring']['triangles']<4000 and s['mooring']['visible'] and s['boats']==18,s
 return page,board,cv,err,req
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);report={}
 for tier in ['lite','hd']:
  page,board,cv,err,req=setup(b,tier,'reduce');saved=page.evaluate("localStorage.getItem('amk-city-progress-v2')");board.focus();page.keyboard.down('w')
  try:expect(cv).to_have_attribute('data-boat-board','true',timeout=90000)
  finally:page.keyboard.up('w')
  expect(cv).to_have_attribute('data-player-speed','0.000',timeout=90000);pier=(cv.get_attribute('data-player-x'),cv.get_attribute('data-player-z'))
  board.focus();page.keyboard.press('e');expect(cv).to_have_attribute('data-boating','true',timeout=90000);expect(cv).to_have_attribute('data-camera-mode','boat',timeout=90000);expect(cv).to_have_attribute('data-player-x','-145.60',timeout=90000);expect(cv).to_have_attribute('data-player-z','43.40',timeout=90000);board.scroll_into_view_if_needed()
  base=state(cv);assert base['phase']==0 and base['contact']==0
  shot(page,tier+'-dock.png')
  board.focus()
  for _ in range(4):page.keyboard.press('q')
  page.wait_for_function("""()=>Math.abs(+document.querySelector('canvas[data-city-canvas]').dataset.cameraYaw-(Math.PI-1.2))<.002""",timeout=90000)
  after=state(cv);assert (after['x'],after['z'],after['phase'])==(base['x'],base['z'],0)
  if FINAL:assert after['mooring']['floats']==18 and after['mooring']['lines']==18-after['models'] and after['mooring']['phase']==0
  shot(page,tier+'-dock-orbit.png');board.focus();page.keyboard.press('e');expect(cv).to_have_attribute('data-boating','false',timeout=90000);expect(cv).to_have_attribute('data-player-x',pier[0],timeout=90000);expect(cv).to_have_attribute('data-player-z',pier[1],timeout=90000)
  assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==saved and not err,err
  if tier=='lite':assert not any('/models/' in u for u in req),req
  report[tier]={'dock':base,'orbit':after};print(tier,report[tier],flush=True);page.close()
 if FINAL:
  page,board,cv,err,req=setup(b,'lite','no-preference');saved=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
  page.wait_for_function("()=>{let d=document.querySelector('canvas[data-city-canvas]').dataset,m=JSON.parse(d.harborMoorings||'null');return m&&m.phase>.4&&m.transforms>2}",timeout=90000)
  first=state(cv);page.wait_for_function("m=>JSON.parse(document.querySelector('canvas[data-city-canvas]').dataset.harborMoorings).phase>m+.5",arg=first['mooring']['phase'],timeout=90000);second=state(cv);assert second['mooring']['transforms']>first['mooring']['transforms'] and abs(second['phase']-second['mooring']['phase'])<.002
  page.locator('[data-city-photo-toggle]').click(timeout=90000);expect(cv).to_have_attribute('data-photo-mode','yes',timeout=90000)
  page.wait_for_timeout(600);frozen=state(cv);page.wait_for_timeout(1000);assert state(cv)['mooring']==frozen['mooring'] and state(cv)['phase']==frozen['phase']
  page.locator('[data-photo-close]').click(timeout=90000);expect(cv).to_have_attribute('data-photo-mode','no',timeout=90000)
  page.locator('[data-scenery="commons"]').click(timeout=90000);expect(cv).to_have_attribute('data-player-x','53.00',timeout=90000);expect(cv.locator('..')).to_have_attribute('data-city-relocating','false',timeout=90000);page.wait_for_function("()=>JSON.parse(document.querySelector('canvas[data-city-canvas]').dataset.harborMoorings).floats===0",timeout=90000)
  assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==saved and not err and not any('/models/' in u for u in req),(err,req)
  report['motion']={'first':first,'second':second,'frozen':frozen,'far':state(cv)};print('PASS actual mooring phase, photo freeze and distance culling',flush=True);page.close()
 b.close();(OUT/'mooring.json').write_text(json.dumps(report,indent=2));print('PASS actual fixed boat scenes and safe boarding/dock',flush=True)
