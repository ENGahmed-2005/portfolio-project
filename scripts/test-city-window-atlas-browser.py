from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from PIL import Image
import math,os,json
BASE=os.environ['CITY_BASE']; OUT=Path(os.environ['CITY_QA_DIR']); OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def state(cv):
 return cv.evaluate("""c=>{const d=c.dataset;return {x:+d.playerX,z:+d.playerZ,heading:+d.playerHeading,travel:+d.travelDistance,speed:+d.playerSpeed,epoch:d.travelEpoch,mode:d.playerMode,arm:+d.photoArm,yaw:+d.photoYaw,height:+d.photoHeight,fov:+d.photoFov,framing:d.photoFraming,confirmed:d.photoConfirmed,triangles:+d.triangles,calls:+d.drawCalls,avatar:d.avatarModel,rig:d.localAvatarRig,pose:d.localAvatarPose,motion:d.playerMotion,jump:+d.jumpHeight,light:d.lightMode,atlas:d.windowAtlasTiles,styled:d.windowStyledCount,plain:d.windowPlainCount,architectureFaces:d.architectureFaces,architectureBatches:d.architectureBatches,props:d.hdProps,models:d.showcaseModels,openings:d.urbanOpeningCount}}""")
def photo(page,cv,name,yaw,dist=5,height=3.5,fov=47):
 before=state(cv)
 page.locator('[data-city-photo-toggle]').click(timeout=90000);expect(cv).to_have_attribute('data-photo-mode','yes')
 for axis,val in [('yaw',yaw),('distance',dist),('height',height),('fov',fov)]:
  page.locator('[data-photo-axis="'+axis+'"]').fill(str(val))
 expect(cv).to_have_attribute('data-photo-yaw',str(yaw),timeout=30000);expect(cv).to_have_attribute('data-photo-arm',f'{dist:.2f}',timeout=30000);expect(cv).to_have_attribute('data-photo-confirmed','true');expect(cv).to_have_attribute('data-photo-fov',str(fov));expect(cv).to_have_attribute('data-photo-height',str(height))
 with page.expect_download(timeout=120000) as e:page.locator('[data-photo-capture]').click(timeout=90000)
 e.value.save_as(OUT/name);im=Image.open(OUT/name);im.load();assert im.size==tuple(cv.evaluate('c=>[c.width,c.height]'))
 s=state(cv);print(name,s,flush=True)
 assert all(s[k]==before[k] for k in ['x','z','heading','travel','epoch','mode']), (s,before)
 page.locator('[data-photo-close]').click(timeout=90000);expect(cv).to_have_attribute('data-photo-mode','no')
 return s

def residents(cv):return json.loads(cv.get_attribute('data-pedestrians') or '[]')
def wait_residents(page,kind,count):
 page.wait_for_function("""arg=>{const c=document.querySelector('canvas[data-city-canvas]'),p=JSON.parse(c.dataset.pedestrians||'[]');return p.length===arg.count&&new Set(p.map(n=>n.id)).size===p.length&&p.every(n=>n.representation===arg.kind)}""",arg={"count":count,"kind":kind},timeout=90000)
def start(b,tier,reduce):
 page=b.new_page(viewport={"width":1280,"height":900},device_scale_factor=1,reduced_motion=reduce,accept_downloads=True)
 req=[];errs=[];page.on("request",lambda r:req.append(r.url));page.on("pageerror",lambda e:errs.append(str(e)))
 page.goto(BASE+"/ar/",wait_until="domcontentloaded");page.locator('[data-city-start="'+tier+'"]').click()
 board=page.locator(".city-stage");expect(board).to_have_attribute("data-city-mode","world",timeout=90000)
 return page,board,page.locator("canvas[data-city-canvas]"),req,errs

with sync_playwright() as p:
 b=p.chromium.launch(executable_path="/tmp/chromium",headless=True,args=ARGS);report={}
 for tier in ["lite","hd"]:
  page,board,cv,req,errs=start(b,tier,"reduce")
  if tier=="hd":
   for key,val in [("data-pbr-materials","4"),("data-avatar-model","animated-human"),("data-car-model","tesla-roadster")]:expect(cv).to_have_attribute(key,val,timeout=120000)
  progress=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
  if not os.environ.get("CITY_WINDOW_BASELINE"):
   expect(cv).to_have_attribute("data-window-atlas-tiles","8")
   assert int(cv.get_attribute("data-window-styled-count"))>600 and int(cv.get_attribute("data-window-plain-count"))>0
  page.locator('[data-scenery="coast"]').click();expect(cv).to_have_attribute("data-player-x","-122.00",timeout=90000);expect(cv).to_have_attribute("data-player-z","44.00",timeout=90000)
  wait_residents(page,"hd" if tier=="hd" else "local",1)
  if tier=="hd":
   # Wait for the nearby full art assets, not just the player's model.
   expect(cv).to_have_attribute("data-showcase-models",__import__("re").compile("apartment"),timeout=120000)
   expect(cv).to_have_attribute("data-hd-props",__import__("re").compile("palm"),timeout=120000)
  morning=photo(page,cv,tier+"-coast-morning.png",180,4,2,35)
  page.locator('[data-city-light="morning"]').click();expect(cv).to_have_attribute("data-light-mode","sunset")
  page.locator('[data-city-light="sunset"]').click();expect(cv).to_have_attribute("data-light-mode","night")
  night=photo(page,cv,tier+"-coast-night.png",180,4,2,35)
  page.locator('[data-city-light="night"]').click();expect(cv).to_have_attribute("data-light-mode","morning")
  page.locator('[data-scenery="market"]').click();expect(cv).to_have_attribute("data-player-x","-84.23",timeout=90000);expect(cv).to_have_attribute("data-player-z","38.85",timeout=90000)
  wait_residents(page,"hd" if tier=="hd" else "local",2)
  market=photo(page,cv,tier+"-market.png",0,7,4,55)
  assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==progress
  assert not errs,errs
  if tier=="lite":assert not any("/models/" in u for u in req),req
  report[tier]={"morning":morning,"night":night,"market":market}
  page.close()
 b.close();(OUT/"windows.json").write_text(json.dumps(report,indent=2));print("PASS actual morning/night coast and market matched photo exports",flush=True)
