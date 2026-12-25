from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from PIL import Image
import os,base64,math,json

base=os.environ['CITY_BASE'];out=Path(os.environ['CITY_QA_DIR']);out.mkdir(parents=True,exist_ok=True)
args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']

def shot(page,name,board):
 board.scroll_into_view_if_needed();page.wait_for_timeout(350)
 cdp=page.context.new_cdp_session(page);cap=cdp.send('Page.captureScreenshot',{'format':'png','fromSurface':True,'captureBeyondViewport':False})
 (out/name).write_bytes(base64.b64decode(cap['data']));cdp.detach()

def state(cv):
 return {'x':float(cv.get_attribute('data-player-x')),'z':float(cv.get_attribute('data-player-z')),'distance':float(cv.get_attribute('data-travel-distance')),'epoch':cv.get_attribute('data-travel-epoch'),'triangles':int(cv.get_attribute('data-market-triangles'))}

def move(page,board,key,axis,test,value,timeout=30000):
 board.focus();page.keyboard.down(key)
 try:
  page.wait_for_function("""(arg)=>{const c=document.querySelector('canvas[data-city-canvas]'),v=Number(c.dataset[arg.axis]);return arg.test==='<'?v<arg.value:v>arg.value}""",arg={'axis':'player'+axis.upper(),'test':test,'value':value},timeout=timeout)
 finally:page.keyboard.up(key)

def start(page,tier):
 page.goto(base+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="'+tier+'"]').click(timeout=90000)
 board=page.locator('.city-stage');expect(board).to_have_attribute('data-city-mode','world',timeout=90000);cv=page.locator('canvas[data-city-canvas]')
 expect(cv).to_have_attribute('data-market-stalls','3');assert 1000<int(cv.get_attribute('data-market-triangles'))<7500
 return board,cv

def save_png(page,cv,name):
 with page.expect_download(timeout=30000) as e:page.locator('[data-photo-capture]').click()
 e.value.save_as(out/name);im=Image.open(out/name);im.load();assert im.format=='PNG' and im.size==tuple(cv.evaluate('(c)=>[c.width,c.height]'));assert len(set(im.convert('RGB').resize((64,64)).getdata()))>70
 return {'name':name,'size':im.size,'bytes':(out/name).stat().st_size}

with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=args)
 page=b.new_page(viewport={'width':1280,'height':900},screen={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce')
 req=[];err=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:err.append(str(e)))
 board,cv=start(page,'lite');expect(cv).to_have_attribute('data-market-visible','no')
 # Start at real spawn and run into the visible east column. The beam stays
 # overhead; the column stops the player but a lateral detour must succeed.
 initial=state(cv);move(page,board,'d','x','>',3.72)
 stop=state(cv);assert 3.72<stop['x']<4.76,stop
 move(page,board,'w','z','<',84.10)
 board.focus();page.keyboard.down('w');page.wait_for_timeout(1450);page.keyboard.up('w')
 blocked=state(cv);assert 83.64<blocked['z']<84.10 and blocked['epoch']==initial['epoch'],blocked
 shot(page,'entry-column-blocked.png',board)
 move(page,board,'a','x','<',2.30)
 move(page,board,'w','z','<',81.85);passed=state(cv);assert passed['epoch']==initial['epoch']
 shot(page,'entry-centre-passed.png',board)
 print('Actual column stopped east approach; lateral detour crossed portal without teleport',blocked,passed,flush=True)
 # Separate explicit free sightseeing entry (not a fake completed walk).
 page.locator('[data-scenery="market"]').click();expect(cv).to_have_attribute('data-player-x','-84.23');expect(cv).to_have_attribute('data-player-z','38.85');expect(cv).to_have_attribute('data-market-visible','yes');expect(page.locator('[data-local-market]')).to_have_count(1)
 origin=state(cv);progress=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
 shot(page,'market-lite-entry.png',board)
 move(page,board,'w','z','<',31.6);mid=state(cv);assert mid['epoch']==origin['epoch'] and mid['distance']>origin['distance']+6 and abs(mid['x']-origin['x'])<.1
 shot(page,'market-lite-middle.png',board)
 move(page,board,'w','z','<',23.1);end=state(cv);assert end['epoch']==origin['epoch'] and end['distance']-origin['distance']>15
 assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==progress
 shot(page,'market-lite-north-exit.png',board)
 # Physical return to the road by the original harbor entry.
 move(page,board,'s','z','>',43.9);return_pos=state(cv)
 assert return_pos['epoch']==origin['epoch'] and return_pos['distance']-origin['distance']>35
 assert not any('/models/' in u for u in req) and not err,err
 print('Market actual 15m walk north and return, no reward, no teleport during walk or Lite model fetch',end,return_pos,flush=True)
 page.close()
 # Full HD actual asset loading, different lighting; photo is the renderer's
 # own PNG, no fabricated screenshot or new network image.
 hd=b.new_page(viewport={'width':1440,'height':940},screen={'width':1440,'height':940},device_scale_factor=1,reduced_motion='reduce',accept_downloads=True);errors=[];hd.on('pageerror',lambda e:errors.append(str(e)))
 hb,hc=start(hd,'hd')
 expect(hc).to_have_attribute('data-pbr-materials','4',timeout=120000);expect(hc).to_have_attribute('data-avatar-model','animated-human',timeout=120000)
 hd.locator('[data-scenery="market"]').click();expect(hc).to_have_attribute('data-player-x','-84.23');expect(hc).to_have_attribute('data-market-visible','yes')
 expect(hc).to_have_attribute('data-showcase-models',__import__('re').compile('apartment'),timeout=120000)
 shot(hd,'market-hd-entry.png',hb)
 move(hd,hb,'w','z','<',31.45)
 shot(hd,'market-hd-middle.png',hb)
 hd.locator('[data-city-photo-toggle]').click();expect(hc).to_have_attribute('data-photo-mode','yes')
 hd.locator('[data-photo-axis="yaw"]').fill('75');hd.locator('[data-photo-axis="distance"]').fill('10');hd.locator('[data-photo-axis="height"]').fill('3');hd.locator('[data-photo-axis="fov"]').fill('55')
 shot(hd,'market-hd-photo-controls.png',hb);saved=[save_png(hd,hc,'market-morning-photo.png')]
 hp=state(hc);hd.locator('[data-photo-light]').click();expect(hc).to_have_attribute('data-light-mode','sunset');saved.append(save_png(hd,hc,'market-golden-photo.png'))
 assert state(hc)==hp
 assert (out/'market-morning-photo.png').read_bytes()!=(out/'market-golden-photo.png').read_bytes()
 hd.locator('[data-photo-close]').click();assert not errors,errors
 print('Market HD real model/PBR and two actual PNG exports',saved,flush=True)
 hd.close()
 # Mobile touch, same real scene, movement and map without overflow/model assets.
 mobile=b.new_page(viewport={'width':390,'height':844},screen={'width':390,'height':844},device_scale_factor=1,reduced_motion='reduce',has_touch=True,is_mobile=True)
 mr=[];mobile.on('request',lambda r:mr.append(r.url));mb,mc=start(mobile,'lite');mobile.locator('[data-scenery="market"]').tap()
 expect(mc).to_have_attribute('data-player-x','-84.23');assert mobile.evaluate('document.documentElement.scrollWidth<=innerWidth+2')
 mo=state(mc);jo=mobile.locator('.city-joystick');j=jo.bounding_box();cdp=mobile.context.new_cdp_session(mobile);x=j['x']+j['width']/2;y=j['y']+j['height']/2-34
 cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
 try:mobile.wait_for_function("(z)=>Number(document.querySelector('canvas[data-city-canvas]').dataset.playerZ)<z-1",arg=mo['z'],timeout=20000)
 finally:cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
 assert state(mc)['epoch']==mo['epoch'];shot(mobile,'market-mobile.png',mb);assert not any('/models/' in u for u in mr)
 print('Mobile touch market walk, no overflow or models.',flush=True)
 (out/'market-tests.json').write_text(json.dumps({'archBlocked':blocked,'archPassed':passed,'marketStart':origin,'walkNorth':end,'walkReturn':return_pos,'hdPhotos':saved},indent=2))
 b.close()
