from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64
base=os.environ['CITY_BASE'];out=Path(os.environ['CITY_QA_DIR']);out.mkdir(parents=True,exist_ok=True)
args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',args=args)
 errors=[]
 m=b.new_page(viewport=dict(width=390,height=844),is_mobile=True,has_touch=True,device_scale_factor=1)
 m.on('pageerror',lambda e:errors.append(str(e)))
 m.goto(base+'/ar/',wait_until='networkidle');m.locator('[data-city-start=lite]').tap()
 expect(m.locator('.city-stage')).to_have_attribute('data-city-mode','world',timeout=90000)
 expect(m.locator('[data-look-capture]')).not_to_be_visible()
 j=m.locator('.city-joystick');j.scroll_into_view_if_needed();expect(j).to_be_visible();r=j.bounding_box()
 cd=m.context.new_cdp_session(m);cv=m.locator('canvas[data-city-canvas]')
 cd.send('Input.dispatchTouchEvent',dict(type='touchStart',touchPoints=[dict(x=r['x']+r['width']/2,y=r['y']+r['height']/2-32)]))
 m.wait_for_function("Number(document.querySelector('canvas[data-city-canvas]').dataset.playerZ)<88.5",timeout=45000)
 cd.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))
 print('Joystick',cv.get_attribute('data-player-z'));assert m.evaluate('document.pointerLockElement===null')
 m.locator('.city-mobile-actions button').first.tap()
 assert not errors,errors;m.close()
 page=b.new_page(viewport=dict(width=1366,height=960),reduced_motion='reduce')
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content(f'<iframe sandbox="allow-scripts allow-same-origin" width="1330" height="920" src="{base}/ar/"></iframe>')
 f=page.frames[-1];f.locator('[data-city-start=lite]').click()
 expect(f.locator('.city-stage')).to_have_attribute('data-city-mode','world',timeout=90000)
 button=f.locator('[data-look-capture]');button.click()
 expect(f.locator('[data-look-fallback]')).to_be_visible(timeout=15000)
 assert f.evaluate('document.pointerLockElement===null')
 cv=f.locator('canvas[data-city-canvas]');old=cv.get_attribute('data-camera-yaw')
 page.screenshot(path=str(out/'AMK-V81-fallback.png'),timeout=60000)
 r=cv.bounding_box();x=r['x']+r['width']*.52;y=r['y']+r['height']*.53
 page.mouse.move(x,y);page.mouse.down();page.mouse.move(x+85,y+30,steps=4);page.mouse.up()
 expect(cv).not_to_have_attribute('data-camera-yaw',old,timeout=12000)
 print('Sandbox denial and Arabic drag fallback PASS');assert not errors,errors
 b.close()
