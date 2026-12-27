from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from PIL import Image
import os,json
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
FINAL=os.environ.get('CITY_CANOPY_FINAL')=='1'
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def pos(cv):return cv.evaluate("e=>[e.dataset.playerX,e.dataset.playerZ,e.dataset.travelEpoch,e.dataset.travelDistance]")
def progress(page):return page.evaluate("localStorage.getItem('amk-city-progress-v2')")
def photo(page,cv,name,settings):
 before=pos(cv);saved=progress(page)
 page.locator('[data-city-photo-toggle]').click(timeout=120000);expect(cv).to_have_attribute('data-photo-mode','yes',timeout=120000)
 for axis,value in settings:
  page.locator('[data-photo-axis="'+axis+'"]').fill(str(value));expect(page.locator('[data-photo-axis="'+axis+'"]')).to_have_value(str(value))
 expect(cv).to_have_attribute('data-photo-confirmed','true',timeout=120000)
 with page.expect_download(timeout=150000) as d:page.locator('[data-photo-capture]').click(timeout=120000)
 d.value.save_as(OUT/(name+'.png'));im=Image.open(OUT/(name+'.png'));im.load();assert im.size==tuple(cv.evaluate('c=>[c.width,c.height]'))
 page.locator('[data-photo-close]').click(timeout=120000);expect(cv).to_have_attribute('data-photo-mode','no',timeout=120000)
 assert pos(cv)==before and progress(page)==saved,(before,pos(cv))
def setup(b,tier):
 page=b.new_page(viewport={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce',accept_downloads=True)
 req=[];errors=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda e:errors.append(e.text) if e.type=='error' and ('Shader Error' in e.text or 'VALIDATE_STATUS' in e.text) else None)
 page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="'+tier+'"]').click(timeout=120000)
 board=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(board).to_have_attribute('data-city-mode','world',timeout=150000)
 if tier=='hd':expect(cv).to_have_attribute('data-coastal-finish','world-scaled-pbr',timeout=150000);expect(cv).to_have_attribute('data-real-avatar-model','ready',timeout=150000)
 page.locator('[data-scenery="plaza"]').click(timeout=120000);expect(cv).to_have_attribute('data-player-x','-94.10',timeout=120000);expect(cv).to_have_attribute('data-player-z','49.20')
 expect(cv).to_have_attribute('data-plaza-sail-triangles','432')
 counts=cv.evaluate("e=>({triangles:+e.dataset.plazaTriangles,base:+e.dataset.plazaSailTriangles,bindings:+e.dataset.plazaSailBindingTriangles||0,batches:+e.dataset.plazaBatches||0})")
 if FINAL:assert 500<counts['bindings']<1400 and 6000<counts['triangles']<18000 and 8<=counts['batches']<=11,counts
 else:assert counts['bindings']==0,counts
 return page,board,cv,counts,req,errors
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);report={}
 for tier in ['lite','hd']:
  page,board,cv,counts,req,errors=setup(b,tier);saved=progress(page);start=pos(cv)
  photo(page,cv,tier+'-wide',[('distance',12),('height',5),('fov',53),('yaw',-27)])
  photo(page,cv,tier+'-fabric',[('distance',9),('height',5.5),('fov',39),('yaw',0)])
  assert pos(cv)==start and progress(page)==saved and not errors,(pos(cv),start,errors)
  if tier=='lite':
   board.focus();page.keyboard.down('w')
   try:page.wait_for_function("()=>+document.querySelector('canvas[data-city-canvas]').dataset.playerZ>51.2",timeout=45000)
   finally:page.keyboard.up('w')
   assert not any('/models/' in u for u in req),req
   assert progress(page)==saved
  report[tier]={**counts,'position':start,'progress':True,'modelRequests':sum('/models/' in u for u in req)}
  print('PASS',tier,report[tier],flush=True);page.close()
 (OUT/'canopy.json').write_text(json.dumps(report,indent=2));b.close()
