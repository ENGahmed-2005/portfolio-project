from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,math,json,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
def shot(page,name):
 c=page.context.new_cdp_session(page);(OUT/name).write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));c.detach()
def start(page,lang='ar'):
 page.goto(BASE+('/ar/' if lang=='ar' else '/'),wait_until='domcontentloaded');page.locator('[data-city-start="lite"]').click()
 board=page.locator('.city-stage');expect(board).to_have_attribute('data-city-mode','world',timeout=90000)
 return board,page.locator('canvas[data-city-canvas]'),page.locator('.city-local-map')
def panel(page):
 page.locator('.city-mini').click();expect(page.locator('.city-map-panel')).to_be_visible()
def close(page):
 page.locator('.city-map-panel button[aria-label=\"Close map\"],.city-map-panel button[aria-label=\"أغلق الخريطة\"]').click();expect(page.locator('.city-map-panel')).to_have_count(0)
def rotation(map):return float(map.get_attribute('data-map-rotation'))
def test_bearing(page,cv,map):
 info=map.evaluate('e=>({x:Number(e.dataset.guidanceX),z:Number(e.dataset.guidanceZ),r:Number(e.dataset.mapRotation),span:Number(e.dataset.localMapSpan)})')
 assert all(math.isfinite(v) for v in info.values()),info
 x=float(cv.get_attribute('data-player-x'));z=float(cv.get_attribute('data-player-z'));dx=(info['x']-x)*100/info['span'];dy=(info['z']-z)*100/info['span'];a=math.radians(info['r'])
 xx=dx*math.cos(a)-dy*math.sin(a);yy=dx*math.sin(a)+dy*math.cos(a)
 if abs(xx)<=50 and abs(yy)<=50:
  m=map.locator('[data-guidance-marker]');expect(m).to_have_count(1);assert abs(float(m.get_attribute('cx'))-(50+xx))<.4;assert abs(float(m.get_attribute('cy'))-(50+yy))<.4
 else:
  m=map.locator('[data-local-map-edge]');expect(m).to_have_count(1)
  scale=40/max(abs(xx),abs(yy));expected=math.degrees(math.atan2(xx,-yy));transform=m.get_attribute('transform')
  import re
  vals=[float(v) for v in re.findall(r'-?\d+(?:\.\d+)?(?:e[+-]?\d+)?',transform)]
  assert len(vals)==3 and abs(vals[0]-(50+xx*scale))<.4 and abs(vals[1]-(50+yy*scale))<.4 and abs(math.atan2(math.sin(math.radians(vals[2]-expected)),math.cos(math.radians(vals[2]-expected))))<.02
 return info
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='reduce');req=[];err=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:err.append(str(e)))
 board,cv,mini=start(page);expect(mini).to_have_attribute('data-map-orientation','north')
 page.get_by_role('button',name='انتقال سريع إلى ورشة الخدمات').click();expect(cv).to_have_attribute('data-player-x','50.00')
 expect(mini.locator('[data-local-map-player]')).to_have_attribute('transform','translate(50 50) rotate(90)')
 page.wait_for_timeout(250);board.scroll_into_view_if_needed();shot(page,'north-up-before.png')
 panel(page);choice=page.locator('[data-map-orientation-choice="heading"]');expect(choice).to_be_visible();assert choice.evaluate('e=>e.getBoundingClientRect().height')>=44
 choice.click();expect(choice).to_have_attribute('aria-pressed','true');expect(mini).to_have_attribute('data-map-orientation','heading');close(page)
 assert abs(rotation(mini)+90)<.01;expect(mini.locator('[data-local-map-player]')).to_have_attribute('transform','translate(50 50) rotate(0)')
 assert mini.locator('[data-local-map-world]').get_attribute('transform').startswith('rotate(-90 50 ')
 board.scroll_into_view_if_needed();shot(page,'heading-up-after.png')
 # Actual route is already model-independent. Verify its rendered bearing
 # from the real player/canvas state rather than a scripted teleport.
 panel(page);page.locator('[data-city-map-guide="skills"]').click();expect(page.locator('.city-route-hud')).to_have_attribute('data-route-status','active',timeout=45000)
 expect(mini.locator('[data-local-route-line]')).to_be_visible();a=test_bearing(page,cv,mini);shot(page,'heading-route.png')
 start_distance=float(cv.get_attribute('data-travel-distance'));before_rotation=rotation(mini)
 board.focus();page.keyboard.down('ArrowLeft')
 try:page.wait_for_function("(d)=>Number(document.querySelector('canvas[data-city-canvas]').dataset.travelDistance)>d+1",arg=start_distance,timeout=60000)
 finally:page.keyboard.up('ArrowLeft')
 expect(cv).to_have_attribute('data-player-speed','0.000',timeout=15000)
 # Walking uses camera-relative controls; strafing should not spin the
 # map. Real horizontal look input must rotate it instead.
 assert abs(rotation(mini)-before_rotation)<.1
 pos=cv.bounding_box();page.mouse.move(pos['x']+pos['width']*.44,pos['y']+pos['height']*.44)
 page.mouse.down();page.mouse.move(pos['x']+pos['width']*.44+175,pos['y']+pos['height']*.44,steps=10);page.mouse.up()
 page.wait_for_function("(a)=>Math.abs(Number(document.querySelector('.city-local-map').dataset.mapRotation)-a)>20",arg=before_rotation,timeout=30000)
 assert abs(rotation(mini)-before_rotation)>20
 expect(mini.locator('[data-local-map-player]')).to_have_attribute('transform','translate(50 50) rotate(0)')
 b_info=test_bearing(page,cv,mini);shot(page,'heading-live-turn.png')
 assert page.evaluate("localStorage.getItem('amk-city-map-orientation-v1')")=='heading'
 page.reload(wait_until='domcontentloaded');page.locator('[data-city-start="lite"]').click();expect(mini).to_have_attribute('data-map-orientation','heading',timeout=90000)
 page.locator('[data-scenery="commons"]').click();expect(cv).to_have_attribute('data-player-x','53.00');board.focus();page.keyboard.press('f');expect(cv).to_have_attribute('data-player-mode','driving',timeout=15000);expect(mini).to_have_attribute('data-local-map-span','50');expect(mini).to_have_attribute('data-local-door-count','0')
 drive_rotation=rotation(mini);drive_start=float(cv.get_attribute('data-travel-distance'));board.focus();page.keyboard.down('ArrowUp');page.keyboard.down('ArrowRight')
 try:page.wait_for_function("([r,d])=>{const c=document.querySelector('canvas[data-city-canvas]'),m=document.querySelector('.city-local-map');return Math.abs(Number(m.dataset.mapRotation)-r)>20&&Number(c.dataset.travelDistance)>d+1}",arg=[drive_rotation,drive_start],timeout=60000)
 finally:page.keyboard.up('ArrowRight');page.keyboard.up('ArrowUp')
 expect(mini.locator('[data-local-map-player]')).to_have_attribute('transform','translate(50 50) rotate(0)');shot(page,'heading-driving.png')
 panel(page);page.locator('[data-map-orientation-choice="north"]').click();expect(mini).to_have_attribute('data-map-orientation','north');close(page);assert rotation(mini)==0
 page.locator('[data-arena-relaxed]').click();expect(page.locator('[data-arena-radar]')).to_be_visible(timeout=30000);expect(mini).to_have_count(0)
 panel(page);expect(page.locator('[data-map-orientation-choice]')).to_have_count(0);close(page)
 assert not err,err;assert not any('/models/' in u for u in req),req
 print('Desktop physical heading-up route before/after',a,b_info, 'saved and restored, arena radar independent',flush=True);page.close()
 mobile=b.new_page(viewport={'width':390,'height':844},device_scale_factor=1,has_touch=True,is_mobile=True,reduced_motion='reduce');mreq=[];mobile.on('request',lambda r:mreq.append(r.url))
 board,cv,mini=start(mobile,'en');mobile.locator('.city-mini').tap();expect(mobile.locator('.city-map-panel')).to_be_visible()
 choice=mobile.locator('[data-map-orientation-choice="heading"]');choice.tap();expect(choice).to_have_attribute('aria-pressed','true');assert mobile.evaluate('document.documentElement.scrollWidth<=innerWidth+2')
 expect(mobile.locator('[data-city-map-guide]')).to_have_count(9);assert all('↗' not in v for v in mobile.locator('[data-city-map-guide]').all_text_contents());shot(mobile,'heading-touch-settings.png');mobile.locator('.city-map-panel button[aria-label=\"Close map\"],.city-map-panel button[aria-label=\"أغلق الخريطة\"]').tap();expect(mini).to_have_attribute('data-map-orientation','heading');expect(mobile.locator('[data-city-next-guide] .city-route-glyph')).to_be_visible();shot(mobile,'heading-touch-map.png')
 assert not any('/models/' in u for u in mreq),mreq;print('English portrait touch orientation saved without model requests',flush=True);mobile.close();b.close()
