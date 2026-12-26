from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
VIS="()=>{let r=document.querySelector('.city-stage').getBoundingClientRect();return Math.max(0,Math.min(innerHeight,r.bottom)-Math.max(0,r.top))/Math.min(innerHeight,r.height)>.91}"
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 for mobile in [False,True]:
  page=b.new_page(viewport={'width':390,'height':844} if mobile else {'width':1280,'height':900},is_mobile=mobile,has_touch=mobile,reduced_motion='no-preference');errs=[];req=[];page.on('pageerror',lambda e:errs.append(str(e)));page.on('request',lambda r:req.append(r.url));page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="lite"]').click();stage=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(stage).to_have_attribute('data-city-mode','world',timeout=90000)
  for dest in ['garage','coast']:
   target=page.locator('[data-scenery="'+dest+'"]');target.scroll_into_view_if_needed();page.wait_for_timeout(300)
   if mobile:target.tap()
   else:target.click()
   page.wait_for_function(VIS,timeout=30000);expect(stage).to_be_focused();page.wait_for_timeout(500)
   assert page.evaluate(VIS),dest
   if dest=='coast':expect(cv).to_have_attribute('data-player-x','-122.00')
   else:expect(page.locator('[data-city-physics-zone]')).to_be_visible();expect(page.locator('.city-next-story')).to_have_count(0)
   start=(cv.get_attribute('data-player-x'),cv.get_attribute('data-player-z'))
   if mobile:
    joy=page.locator('.city-joystick');r=joy.bounding_box();c=page.context.new_cdp_session(page);c.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':r['x']+r['width']/2,'y':r['y']+r['height']*.19}]})
   else:page.keyboard.down('w')
   try:page.wait_for_function("(s)=>{const c=document.querySelector('canvas[data-city-canvas]');return Math.hypot(+c.dataset.playerX-+s[0],+c.dataset.playerZ-+s[1])>.35}",arg=start,timeout=30000)
   finally:
    if mobile:c.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});c.detach()
    else:page.keyboard.up('w')
   assert page.evaluate(VIS),dest
   c=page.context.new_cdp_session(page);cap=c.send('Page.captureScreenshot',{'format':'png','fromSurface':True});(OUT/f'{"mobile" if mobile else "desktop"}-{dest}.png').write_bytes(base64.b64decode(cap['data']));c.detach()
  assert not errs,errs;assert not any('/models/' in u for u in req);print('mobile' if mobile else 'desktop','explicit scenic actions recenter actual viewport; movement and visibility retained',flush=True);page.close()
 b.close()
