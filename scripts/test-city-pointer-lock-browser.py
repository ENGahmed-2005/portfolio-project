from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64
base=os.environ['CITY_BASE']; out=Path(os.environ['CITY_QA_DIR']);out.mkdir(parents=True,exist_ok=True)
args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',args=args)
 page=b.new_page(viewport=dict(width=1366,height=900),reduced_motion='reduce')
 page.set_default_timeout(30000)
 errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(base+'/',wait_until='networkidle')
 page.locator('[data-city-start=lite]').click()
 stage=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]')
 expect(stage).to_have_attribute('data-city-mode','world',timeout=90000)
 stage.scroll_into_view_if_needed()
 def shot(name):
  cd=page.context.new_cdp_session(page)
  (out/('AMK-V81-'+name+'.png')).write_bytes(base64.b64decode(cd.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']))
  cd.detach()
 def lock():
  button=page.locator('[data-look-capture]')
  button.click()
  page.wait_for_function('document.pointerLockElement===document.querySelector("canvas[data-city-canvas]")',timeout=10000)
  expect(stage).to_be_focused()
  expect(page.locator('[data-look-locked]')).to_be_visible()
  print('LOCK',cv.get_attribute('data-player-mode'))
 def unlocked():
  page.wait_for_function('document.pointerLockElement===null',timeout=7000)
  expect(page.locator('[data-look-locked]')).to_have_count(0)
 def pose():return cv.evaluate('c=>[c.dataset.cameraYaw,c.dataset.cameraPitch,c.dataset.playerX,c.dataset.playerZ,c.dataset.travelDistance,c.dataset.followZoom]')
 def rotate(x,y):
  before=pose();xp=page.locator('.city-level').text_content()
  # Playwright's headless input reports zero trusted delta after pointer
  # lock in this environment. Real lock/keys are checked separately; this
  # explicitly synthetic MouseEvent tests the relative-delta handler wiring.
  page.wait_for_timeout(180)
  cv.evaluate('(c,arg)=>c.dispatchEvent(new MouseEvent("mousemove",{bubbles:true,movementX:arg[0],movementY:arg[1]}))',[72,22 if float(before[1])<3 else -22])
  page.wait_for_function("before=>{const d=document.querySelector('canvas[data-city-canvas]').dataset;return d.cameraYaw!==before[0]&&d.cameraPitch!==before[1]}",arg=before,timeout=30000)
  after=pose();print('synthetic delta UNDER REAL LOCK',before,after,flush=True)
  assert before[0]!=after[0] and before[1]!=after[1] and before[2:]==after[2:]
  assert xp==page.locator('.city-level').text_content()
 shot('button')
 lock();rotate(380,344);shot('locked')
 page.keyboard.press('ControlLeft');unlocked();print('Ctrl released')
 lock();page.keyboard.press('f');expect(cv).to_have_attribute('data-player-mode','driving')
 rotate(295,170)
 page.keyboard.press('f');expect(cv).to_have_attribute('data-player-mode','walking')
 page.keyboard.press('Escape');unlocked();print('F both, Esc released')
 lock();page.keyboard.press('m');unlocked();expect(page.locator('.city-map-panel')).to_be_visible()
 page.locator('.city-map-panel button[aria-label=\"Close map\"],.city-map-panel button[aria-label=\"أغلق الخريطة\"]').first.click()
 lock();page.keyboard.press('p');unlocked();expect(stage).to_have_attribute('data-city-photo','yes')
 page.locator('[data-city-photo-toggle]').click()
 page.locator('[title="Aerial overview"]').click();expect(page.locator('[data-look-capture]')).to_have_count(0);unlocked()
 page.locator('[title="Aerial overview"]').click()
 page.locator('.city-directory button').filter(has_text='MenuPilot').first.click()
 expect(cv).to_have_attribute('data-player-x','8.00')
 lock();page.keyboard.press('e');unlocked();expect(page.locator('.order-lab')).to_be_visible()
 page.locator('.city-detail .city-panel-head button').click()
 print('M P aerial E passed')
 lock();page.keyboard.press('ControlRight');unlocked()
 # After close and native lock release, use the actual visible canvas
 # rather than relying on viewport coordinates from the old layout.
 expect(page.locator('.city-detail')).to_have_count(0)
 stage.scroll_into_view_if_needed();expect(stage).to_be_focused();page.wait_for_timeout(400)
 r=cv.bounding_box();point=page.evaluate("""r=>{const c=document.querySelector('canvas[data-city-canvas]');for(const yf of [.47,.60,.37,.70])for(const xf of [.50,.38,.62,.28]){const x=r.x+r.width*xf,y=r.y+r.height*yf;if(document.elementFromPoint(x,y)===c&&document.elementFromPoint(x+60,y+20)===c)return [x,y]}return null}""",r)
 assert point,"No unobstructed canvas drag path"
 cx,cy=point
 old=pose();page.mouse.move(cx,cy);page.mouse.down();page.mouse.move(cx+60,cy+20,steps=6);page.mouse.up()
 page.wait_for_function("yaw=>Math.abs(+document.querySelector('canvas[data-city-canvas]').dataset.cameraYaw-yaw)>.04",arg=float(old[0]),timeout=30000)
 assert not errors,errors
 print('PASS: real browser lock, Ctrl, E, F, Escape, modal, drag; relative delta handler synthetic only');page.close()
 b.close()
