from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from PIL import Image,ImageStat
import os,base64,json,re
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
def shot(page,name,board):
 board.scroll_into_view_if_needed();page.wait_for_timeout(450)
 cdp=page.context.new_cdp_session(page);cap=cdp.send('Page.captureScreenshot',{'format':'png','fromSurface':True,'captureBeyondViewport':False});(OUT/name).write_bytes(base64.b64decode(cap['data']));cdp.detach()
def begin(page,quality):
 page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="'+quality+'"]').click(timeout=90000);board=page.locator('.city-stage');expect(board).to_have_attribute('data-city-mode','world',timeout=90000);return board,page.locator('canvas[data-city-canvas]')
def export_photo(page,cv,name):
 page.locator('[data-city-photo-toggle]').click();expect(cv).to_have_attribute('data-photo-mode','yes')
 page.locator('[data-photo-axis="yaw"]').fill('0');page.locator('[data-photo-axis="distance"]').fill('14');page.locator('[data-photo-axis="height"]').fill('5');page.locator('[data-photo-axis="fov"]').fill('55')
 with page.expect_download(timeout=30000) as e:page.locator('[data-photo-capture]').click()
 e.value.save_as(OUT/name);im=Image.open(OUT/name);im.load();assert im.size==tuple(cv.evaluate('(c)=>[c.width,c.height]'));assert len(set(im.convert('RGB').resize((64,64)).getdata()))>70
 page.locator('[data-photo-close]').click();expect(cv).to_have_attribute('data-photo-mode','no')
def contact_count(page,base):
 page.wait_for_function("""base=>{const d=document.querySelector('canvas[data-city-canvas]').dataset;return +d.contactShadowCount===base+JSON.parse(d.pedestrians||'[]').length}""",arg=base,timeout=30000)
def number(cv,name):return float(cv.get_attribute('data-'+name))
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 page=b.new_page(viewport={'width':1280,'height':900},screen={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce');req=[];errors=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:errors.append(str(e)))
 board,cv=begin(page,'lite');contact_count(page,2);assert number(cv,'contact-player-opacity')>.5
 page.get_by_role('button',name='انتقال سريع إلى استوديو AMK').click();expect(cv).to_have_attribute('data-player-x','-8.00')
 expect(cv).to_have_attribute('data-camera-confirmed','true')
 shot(page,'studio-lite-contact.png',board);ground=number(cv,'contact-player-opacity')
 board.focus();page.keyboard.press('Space');page.wait_for_function("""g=>{const c=document.querySelector('canvas[data-city-canvas]');return Number(c.dataset.jumpHeight)>.35&&Number(c.dataset.contactPlayerOpacity)<g-.1}""",arg=ground,timeout=15000)
 airborne=number(cv,'contact-player-opacity');shot(page,'jump-contact.png',board);expect(cv).to_have_attribute('data-jump-height','0.00',timeout=20000)
 page.wait_for_function("(g)=>Math.abs(Number(document.querySelector('canvas[data-city-canvas]').dataset.contactPlayerOpacity)-g)<.01",arg=ground,timeout=15000)
 board.focus();page.keyboard.press('f');expect(cv).to_have_attribute('data-player-mode','driving');contact_count(page,1);expect(cv).to_have_attribute('data-contact-player-opacity','0.000')
 start=number(cv,'player-z');board.focus();page.keyboard.down('w')
 try:page.wait_for_function("(z)=>Math.abs(Number(document.querySelector('canvas[data-city-canvas]').dataset.playerZ)-z)>1",arg=start,timeout=20000)
 finally:page.keyboard.up('w')
 # State/HUD coordinates publish at 150 ms while the contact is rendered
 # each frame. Read both after stopping, not across different moving frames.
 print('Driving samples at key release',cv.evaluate("e=>({contact:e.dataset.contactCarZ,player:e.dataset.playerZ,speed:e.dataset.playerSpeed})"),flush=True)
 expect(cv).to_have_attribute('data-player-speed','0.000',timeout=45000)
 page.wait_for_function("()=>{const d=document.querySelector('canvas[data-city-canvas]').dataset;return +d.playerSpeed===0&&Math.abs(+d.contactCarZ-+d.playerZ)<.05}",timeout=45000)
 print('Settled actual car contact',cv.evaluate("e=>({contact:e.dataset.contactCarZ,player:e.dataset.playerZ,speed:e.dataset.playerSpeed})"),flush=True)
 assert abs(number(cv,'player-z')-start)>1
 shot(page,'car-contact-driving.png',board);page.keyboard.press('f');expect(cv).to_have_attribute('data-player-mode','walking');contact_count(page,2)
 cam=page.get_by_role('button',name='منظر جوي من الأعلى',exact=True);cam.click();expect(cv).to_have_attribute('data-contact-shadow-count','0');cam.click();contact_count(page,2)
 assert not errors,errors;assert not any('/models/' in u for u in req)
 print('Lite actual player/car ground decals plus nearby resident decals, jump opacity',ground,airborne,'car shadow follows driving and top view hides decals; no model fetch.',flush=True);page.close()
 hd=b.new_page(viewport={'width':1280,'height':900},screen={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce',accept_downloads=True);he=[];hd.on('pageerror',lambda e:he.append(str(e)))
 hb,hc=begin(hd,'hd');expect(hc).to_have_attribute('data-avatar-model','animated-human',timeout=120000);expect(hc).to_have_attribute('data-pbr-materials','4',timeout=120000)
 hd.get_by_role('button',name='انتقال سريع إلى استوديو AMK').click();expect(hc).to_have_attribute('data-player-x','-8.00');contact_count(hd,2);export_photo(hd,hc,'studio-hd-contact.png')
 hd.locator('[data-scenery="market"]').click();expect(hc).to_have_attribute('data-player-x','-84.23')
 hd.wait_for_function("JSON.parse(document.querySelector('canvas[data-city-canvas]').dataset.pedestrians||'[]').length===2",timeout=90000);expect(hc).to_have_attribute('data-contact-shadow-count','4')
 shot(hd,'market-hd-contact.png',hb);assert number(hc,'contact-player-opacity')<ground
 hd.locator('[data-city-light="morning"]').click();expect(hc).to_have_attribute('data-light-mode','sunset');shot(hd,'market-contact-golden.png',hb)
 assert not he,he;print('HD actual contact under person/car and two visible locals; original decoded photo and golden capture.',flush=True);hd.close()
 mobile=b.new_page(viewport={'width':390,'height':844},device_scale_factor=1,has_touch=True,is_mobile=True,reduced_motion='reduce');mr=[];mobile.on('request',lambda r:mr.append(r.url))
 mb,mc=begin(mobile,'lite');contact_count(mobile,2)
 mobile.locator('.city-mobile-actions button').first.tap();expect(mc).not_to_have_attribute('data-jump-height','0.00',timeout=15000)
 assert not any('/models/' in u for u in mr);shot(mobile,'mobile-contact.png',mb)
 print('Portrait Lite contact and actual touch jump, no models.',flush=True);b.close()
 (OUT/'contact-tests.json').write_text(json.dumps({'liteStandingOpacity':ground,'liteJumpOpacity':airborne,'maxContactTriangles':8,'note':'Original translucent artistic contact decals; not ray-traced shadows or FPS claim.'},indent=2))
