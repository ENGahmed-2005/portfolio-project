from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from PIL import Image
import math,os,json
BASE=os.environ['CITY_BASE']; OUT=Path(os.environ['CITY_QA_DIR']); OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def state(cv):
 return cv.evaluate("""c=>{const d=c.dataset;return {x:+d.playerX,z:+d.playerZ,heading:+d.playerHeading,travel:+d.travelDistance,speed:+d.playerSpeed,epoch:d.travelEpoch,mode:d.playerMode,arm:+d.photoArm,yaw:+d.photoYaw,height:+d.photoHeight,fov:+d.photoFov,framing:d.photoFraming,confirmed:d.photoConfirmed,triangles:+d.triangles,calls:+d.drawCalls,avatar:d.avatarModel,rig:d.localAvatarRig,pose:d.localAvatarPose,motion:d.playerMotion,jump:+d.jumpHeight}}""")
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
def move(page,board,cv):
 board.focus();page.keyboard.down("a")
 try:page.wait_for_function("""()=>Number(document.querySelector('canvas[data-city-canvas]').dataset.playerX)<-85.07""",timeout=30000)
 finally:page.keyboard.up("a")
 expect(cv).to_have_attribute("data-player-speed","0.000",timeout=30000)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path="/tmp/chromium",headless=True,args=ARGS);report={}
 page,board,cv,req,errs=start(b,"lite","reduce")
 wait_residents(page,"local",2);expect(cv).to_have_attribute("data-pedestrian-clones","0");expect(cv).to_have_attribute("data-local-resident-slots","2")
 progress=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
 page.locator('[data-scenery="coast"]').click();expect(cv).to_have_attribute("data-player-x","-122.00",timeout=90000);expect(cv).to_have_attribute("data-player-z","44.00",timeout=90000);expect(cv.locator("..")).to_have_attribute("data-city-relocating","false",timeout=90000);wait_residents(page,"local",1)
 still=residents(cv);page.wait_for_timeout(1300);assert residents(cv)==still
 report["liteCoast"]=photo(page,cv,"lite-coast-front.png",180,4,2,35);report["liteResidents"]=still
 assert not any("/models/" in u for u in req),req
 page.locator('[data-city-quality-toggle="lite"]').click();expect(cv).to_have_attribute("data-avatar-model","animated-human",timeout=120000);wait_residents(page,"local",1);assert residents(cv)==still
 report["balancedCoast"]=photo(page,cv,"balanced-coast-front.png",180,4,2,35)
 page.locator('[data-city-quality-toggle="balanced"]').click();expect(cv).to_have_attribute("data-quality-tier","hd");wait_residents(page,"hd",1)
 hd=residents(cv)
 # The V109 independent generic HD resident intentionally has a visual
 # variant; representation metadata differs, the physical state must not.
 physical=lambda rows:[{k:n[k] for k in ['id','x','z','speed','yielding','motion']} for n in rows]
 assert physical(hd)==physical(still),(hd,still)
 assert all(n['variant'] in range(4) for n in hd) and all(n['variant'] is None for n in still),(hd,still)
 expect(cv).to_have_attribute("data-pbr-materials","4",timeout=120000)
 report["hdCoast"]=photo(page,cv,"hd-coast-front.png",180,4,2,35)
 page.locator('[data-city-quality-toggle="hd"]').click();wait_residents(page,"local",1);assert residents(cv)==still
 report["downgrade"]=photo(page,cv,"downgrade-coast-front.png",180,4,2,35)
 assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==progress and not errs,errs
 page.close()
 page,board,cv,req,errs=start(b,"lite","no-preference");wait_residents(page,"local",2)
 page.locator('[data-scenery="market"]').click();expect(cv).to_have_attribute("data-player-x","-84.23",timeout=90000);expect(cv).to_have_attribute("data-player-z","38.85",timeout=90000);expect(cv.locator("..")).to_have_attribute("data-city-relocating","false",timeout=90000);wait_residents(page,"local",2)
 page.wait_for_function("""()=>{const p=JSON.parse(document.querySelector('canvas[data-city-canvas]').dataset.pedestrians||'[]').find(n=>n.id==='market-west');return p&&p.yielding&&p.speed<=.08&&p.motion==='Idle'}""",timeout=90000)
 yielded=next(n for n in residents(cv) if n["id"]=="market-west")
 assert 36.7<yielded["z"]<38.1,yielded
 progress=page.evaluate("localStorage.getItem('amk-city-progress-v2')");epoch=cv.get_attribute("data-travel-epoch")
 page.screenshot(path=OUT/"lite-market-yield.png")
 move(page,board,cv)
 page.wait_for_function("""before=>{const p=JSON.parse(document.querySelector('canvas[data-city-canvas]').dataset.pedestrians||'[]').find(n=>n.id==='market-west');return p&&!p.yielding&&p.motion==='Walk'&&p.speed>.35&&Math.abs(p.z-before)>.15}""",arg=yielded["z"],timeout=60000)
 resumed=next(n for n in residents(cv) if n["id"]=="market-west");page.screenshot(path=OUT/"lite-market-resume.png")
 page.locator('[data-city-photo-toggle]').click();expect(cv).to_have_attribute("data-photo-mode","yes");frozen=residents(cv);page.wait_for_timeout(1600);assert residents(cv)==frozen
 page.locator('[data-photo-close]').click();expect(cv).to_have_attribute("data-photo-mode","no")
 camera=page.get_by_role("button",name="منظر جوي من الأعلى",exact=True);camera.click();wait_residents(page,"local",0);camera.click();wait_residents(page,"local",2)
 assert cv.get_attribute("data-travel-epoch")==epoch and page.evaluate("localStorage.getItem('amk-city-progress-v2')")==progress
 assert not any("/models/" in u for u in req) and not errs,(req,errs)
 page.locator('[data-scenery="memory"]').click();expect(cv).to_have_attribute("data-player-x","116.00",timeout=90000);expect(cv.locator("..")).to_have_attribute("data-city-relocating","false",timeout=90000);wait_residents(page,"local",0)
 assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==progress
 report["yielded"]=yielded;report["resumed"]=resumed;report["photoFrozen"]=frozen
 print("Actual Lite yield/resume, no model fetch:",yielded,resumed,flush=True)
 page.close();b.close()
 (OUT/"local-residents.json").write_text(json.dumps(report,indent=2));print("PASS actual Lite/Balanced/HD resident swaps, shared state, quiet photo and reduced motion",flush=True)
