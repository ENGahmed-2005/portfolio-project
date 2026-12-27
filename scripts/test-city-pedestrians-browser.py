from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from PIL import Image
import os,base64,json,re

BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']

def start(page,tier):
 page.goto(BASE+'/ar/',wait_until='domcontentloaded')
 page.locator('[data-city-start="'+tier+'"]').click(timeout=90000);board=page.locator('.city-stage');expect(board).to_have_attribute('data-city-mode','world',timeout=90000)
 cv=page.locator('canvas[data-city-canvas]');expect(cv).to_have_attribute('data-pedestrians',re.compile(r'^\['),timeout=30000);return board,cv

def shot(page,name,board):
 board.scroll_into_view_if_needed();page.wait_for_timeout(200)
 cdp=page.context.new_cdp_session(page);cap=cdp.send('Page.captureScreenshot',{'format':'png','fromSurface':True,'captureBeyondViewport':False})
 (OUT/name).write_bytes(base64.b64decode(cap['data']));cdp.detach()

def move(page,board,key,axis,test,value,timeout=30000):
 board.focus();page.keyboard.down(key)
 try:page.wait_for_function("""(arg)=>{const c=document.querySelector('canvas[data-city-canvas]'),v=Number(c.dataset[arg.axis]);return arg.test==='<'?v<arg.value:v>arg.value}""",arg={'axis':'player'+axis.upper(),'test':test,'value':value},timeout=timeout)
 finally:page.keyboard.up(key)

def pedestrians(cv):return json.loads(cv.get_attribute('data-pedestrians') or '[]')
def saved(page):return json.loads(page.evaluate("localStorage.getItem('amk-city-progress-v2')||'{}'"))
def npc(cv,id):return next(n for n in pedestrians(cv) if n['id']==id)

with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 page=b.new_page(viewport={'width':1280,'height':900},screen={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce')
 requests=[];errors=[];page.on('request',lambda r:requests.append(r.url));page.on('pageerror',lambda e:errors.append(str(e)))
 board,cv=start(page,'lite');expect(cv).to_have_attribute('data-pedestrian-clones','0');assert len(pedestrians(cv))==2 and all(n['representation']=='local' for n in pedestrians(cv))
 assert int(cv.get_attribute('data-floating-labels-visible'))>0
 # Match V26 physical obstruction, same Lite tier, viewport and same column.
 move(page,board,'d','x','>',3.72);move(page,board,'w','z','<',84.10)
 board.focus();page.keyboard.down('w');page.wait_for_timeout(1000);page.keyboard.up('w')
 # The newer collision-aware camera can choose a lateral view; acquire the
 # actual occluding angle through normal keyboard orbit rather than relying on
 # the precise old V26 camera pose or sampling a stale submitted frame.
 for _ in range(26):
  if 'c01:subject-occluded' in (cv.get_attribute('data-floating-labels-hidden') or ''):break
  yaw=cv.get_attribute('data-camera-yaw');board.focus();page.keyboard.press('r');page.wait_for_function("old=>document.querySelector('canvas[data-city-canvas]').dataset.cameraYaw!==old",arg=yaw,timeout=30000);page.wait_for_timeout(350)
 expect(cv).to_have_attribute('data-floating-labels-hidden',re.compile('c01:subject-occluded'),timeout=30000)
 assert 82.9<float(cv.get_attribute('data-player-z'))<84.3
 shot(page,'entry-cleared-billboard.png',board);marker_hidden=cv.get_attribute('data-floating-labels-hidden')
 before=saved(page)
 page.locator('[data-city-photo-toggle]').click();expect(cv).to_have_attribute('data-photo-mode','yes');expect(cv).to_have_attribute('data-floating-labels-visible','0');expect(cv).to_have_attribute('data-floating-labels-hidden',re.compile('c01:photo'))
 shot(page,'photo-clean-entry.png',board);page.locator('[data-photo-close]').click();expect(cv).to_have_attribute('data-photo-mode','no');expect(cv).to_have_attribute('data-floating-labels-hidden',re.compile('c01:subject-occluded'))
 assert saved(page)==before
 # Aerial view still shows all billboard markers; third person returns.
 camera=page.get_by_role('button',name='منظر جوي من الأعلى',exact=True);camera.click();expect(camera).to_have_attribute('aria-pressed','true');expect(cv).to_have_attribute('data-camera-mode','aerial',timeout=30000)
 expect(cv).not_to_have_attribute('data-floating-labels-hidden',re.compile('c01:'),timeout=30000)
 camera.click();expect(camera).to_have_attribute('aria-pressed','false');expect(cv).to_have_attribute('data-camera-mode','follow',timeout=30000)
 # The invisible billboard did not remove actual cache hit/keyboard action.
 board.focus();page.keyboard.press('e');page.wait_for_function("(JSON.parse(localStorage.getItem('amk-city-progress-v2')||'{}').destroyed||[]).includes('c01')",timeout=20000)
 assert not saved(page).get('completed') and not any('/models/' in u for u in requests)
 assert not errors,errors
 print('Lite: camera corridor hides c01, Photo hides all labels, aerial restores; E still collects real cache, no models.',marker_hidden,flush=True)
 page.close()
 # HD moving passers-by: actual avatar model and market scene.
 hd=b.new_page(viewport={'width':1280,'height':900},screen={'width':1280,'height':900},device_scale_factor=1,reduced_motion='no-preference',accept_downloads=True)
 hd_errors=[];hd_req=[];hd.on('pageerror',lambda e:hd_errors.append(str(e)));hd.on('request',lambda r:hd_req.append(r.url))
 hb,hc=start(hd,'hd');expect(hc).to_have_attribute('data-avatar-model','animated-human',timeout=120000)
 hd.wait_for_function("""()=>{const p=JSON.parse(document.querySelector('canvas[data-city-canvas]').dataset.pedestrians||'[]');return p.length===2&&p.every(n=>n.representation==='hd')}""",timeout=40000)
 central=pedestrians(hc);assert set(x['id'] for x in central)=={'central-west','central-east'}
 hd.locator('[data-scenery="market"]').click();expect(hc).to_have_attribute('data-player-x','-84.23',timeout=90000);expect(hc).to_have_attribute('data-player-z','38.85',timeout=90000);expect(hc.locator('..')).to_have_attribute('data-city-relocating','false',timeout=90000)
 hd.wait_for_function("""()=>{const p=JSON.parse(document.querySelector('canvas[data-city-canvas]').dataset.pedestrians||'[]');return p.length===2&&p.some(n=>n.id==='market-west')&&p.some(n=>n.id==='market-east')}""",timeout=90000)
 market=pedestrians(hc);expect(hc).to_have_attribute('data-pedestrian-clones','4')
 hd.wait_for_function("""()=>{const p=JSON.parse(document.querySelector('canvas[data-city-canvas]').dataset.pedestrians||'[]').find(n=>n.id==='market-west');return p&&p.representation==='hd'&&p.yielding&&p.speed<=.08&&p.motion==='Idle'}""",timeout=90000)
 yielded=npc(hc,'market-west');assert 36.7<yielded['z']<38.1
 progress_before=saved(hd);epoch=hc.get_attribute('data-travel-epoch')
 shot(hd,'market-pedestrian-yield.png',hb)
 # The player steps west, leaving the scripted side-lane. The visible NPC
 # resumes its actual animation/movement, without issuing any reward.
 move(hd,hb,'a','x','<',-85.07)
 hd.wait_for_function("""(before)=>{const p=JSON.parse(document.querySelector('canvas[data-city-canvas]').dataset.pedestrians||'[]').find(n=>n.id==='market-west');return p&&!p.yielding&&p.motion==='Walk'&&p.speed>.35&&Math.abs(p.z-before)>.15}""",arg=yielded['z'],timeout=60000)
 resumed=npc(hc,'market-west');assert hc.get_attribute('data-travel-epoch')==epoch and saved(hd)==progress_before
 shot(hd,'market-pedestrian-resume.png',hb)
 # Actual frame export has no floating labels and freezes the scene.
 hd.locator('[data-city-photo-toggle]').click();expect(hc).to_have_attribute('data-photo-mode','yes')
 hd.locator('[data-photo-axis="yaw"]').fill('75');hd.locator('[data-photo-axis="distance"]').fill('10');hd.locator('[data-photo-axis="height"]').fill('3')
 frozen=pedestrians(hc);hd.wait_for_timeout(1400);assert pedestrians(hc)==frozen
 with hd.expect_download(timeout=30000) as e:hd.locator('[data-photo-capture]').click()
 e.value.save_as(OUT/'market-pedestrians-photo.png');im=Image.open(OUT/'market-pedestrians-photo.png');im.load();assert im.size==tuple(hc.evaluate('(c)=>[c.width,c.height]'));assert len(set(im.convert('RGB').resize((64,64)).getdata()))>70
 hd.locator('[data-photo-close]').click();expect(hc).to_have_attribute('data-photo-mode','no')
 hd.locator('[data-city-quality-toggle="hd"]').click();expect(hc).to_have_attribute('data-quality-tier','lite');hd.wait_for_function("""()=>{const p=JSON.parse(document.querySelector('canvas[data-city-canvas]').dataset.pedestrians||'[]');return p.length===2&&p.every(n=>n.representation==='local')}""",timeout=30000)
 assert int(hc.get_attribute('data-pedestrian-clones'))==4
 hd.locator('[data-city-quality-toggle="lite"]').click();expect(hc).to_have_attribute('data-quality-tier','balanced');hd.wait_for_function("""()=>{const p=JSON.parse(document.querySelector('canvas[data-city-canvas]').dataset.pedestrians||'[]');return p.length===2&&p.every(n=>n.representation==='local')}""")
 hd.locator('[data-city-quality-toggle="balanced"]').click();expect(hc).to_have_attribute('data-quality-tier','hd')
 hd.wait_for_function("""()=>{const p=JSON.parse(document.querySelector('canvas[data-city-canvas]').dataset.pedestrians||'[]');return p.length===2&&p.every(n=>n.representation==='hd')}""",timeout=30000)
 assert int(hc.get_attribute('data-pedestrian-clones'))==4 and not hd_errors,hd_errors
 print('HD actual yielded then resumed:',yielded,resumed,'photo froze scene; quality downgrade used local residents and reupgrade reused four clones, only two visible',flush=True)
 # New engine is constructed with reduced-motion preference. Same browser
 # origin and warm assets, but no animation steps should advance the NPC.
 hd.emulate_media(reduced_motion='reduce');hd.reload(wait_until='domcontentloaded');hd.locator('[data-city-start="hd"]').click(timeout=90000)
 expect(hc).to_have_attribute('data-avatar-model','animated-human',timeout=120000)
 hd.wait_for_function("""()=>{const p=JSON.parse(document.querySelector('canvas[data-city-canvas]').dataset.pedestrians||'[]');return p.length===2&&p.every(n=>n.representation==='hd')}""",timeout=40000)
 still=pedestrians(hc);hd.wait_for_timeout(1300);assert pedestrians(hc)==still
 shot(hd,'reduced-motion-neighbours.png',hb);hd.close()
 # Mobile Lite no clone/model fetch; normal UI remains available after photo.
 mobile=b.new_page(viewport={'width':390,'height':844},device_scale_factor=1,has_touch=True,is_mobile=True,reduced_motion='reduce')
 mr=[];mobile.on('request',lambda r:mr.append(r.url));mb,mc=start(mobile,'lite')
 assert len(pedestrians(mc))==2 and all(n['representation']=='local' for n in pedestrians(mc)) and int(mc.get_attribute('data-pedestrian-clones'))==0
 mobile.locator('[data-city-photo-toggle]').tap();expect(mc).to_have_attribute('data-floating-labels-visible','0')
 mobile.locator('[data-photo-close]').tap();expect(mobile.locator('.city-joystick')).to_be_visible()
 assert mobile.evaluate('document.documentElement.scrollWidth<=innerWidth+2') and not any('/models/' in u for u in mr)
 shot(mobile,'mobile-clean-labels.png',mb)
 (OUT/'pedestrian-tests.json').write_text(json.dumps({'central':central,'initialMarket':market,'yielded':yielded,'resumed':resumed,'reduced':still,'hidden':marker_hidden},indent=2))
 print('Reduced motion freeze and mobile Lite no models/overflow passed.',flush=True);b.close()
