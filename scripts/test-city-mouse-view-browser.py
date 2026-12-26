from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json,math,base64
BASE=os.environ["CITY_BASE"];OUT=Path(os.environ["CITY_QA_DIR"]);OUT.mkdir(parents=True,exist_ok=True)
ARGS=["--no-sandbox","--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--mute-audio"]
def state(cv):
 return cv.evaluate("""e=>{const d=e.dataset;return {x:+d.playerX,z:+d.playerZ,travel:+d.travelDistance,epoch:d.travelEpoch,mode:d.playerMode,preset:d.followPreset,zoom:+d.followZoom,pitch:+d.cameraPitch,yaw:+d.cameraYaw,arm:+d.cameraArm,requested:+d.followRequestedArm,height:+d.followRequestedHeight,confirmed:d.cameraConfirmed,framing:d.cameraFraming,cameraMode:d.cameraMode}}""")
def wait_change(page,key,before):
 page.wait_for_function("""arg=>Math.abs(+document.querySelector('canvas[data-city-canvas]').dataset[arg.key]-arg.before)>.03""",arg={"key":key,"before":before},timeout=40000)
def snapshot(page,name):
 c=page.context.new_cdp_session(page)
 try:
  frame=c.send("Page.captureScreenshot",{"format":"png","fromSurface":True})
  (OUT/name).write_bytes(base64.b64decode(frame["data"]))
 finally:c.detach()
def position(page,cv):
 box=cv.bounding_box();assert box
 # Avoid HUD buttons and overlays using the center of the actual scene.
 x=box["x"]+box["width"]*.50;y=box["y"]+box["height"]*.52
 page.mouse.move(x,y);return x,y
def drag(page,cv,dx,dy,button):
 x,y=position(page,cv);page.mouse.down(button=button);page.mouse.move(x+dx,y+dy,steps=8);page.mouse.up(button=button)
def same_place(a,b):
 assert all(a[k]==b[k] for k in ["x","z","travel","epoch","mode"]),(a,b)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path="/tmp/chromium",headless=True,args=ARGS);report={}
 for tier in os.environ.get("CITY_MOUSE_TIERS","lite,hd").split(","):
  page=b.new_page(viewport={"width":1280,"height":900},device_scale_factor=1,reduced_motion="reduce");page.set_default_timeout(90000);req=[];errors=[];page.on("request",lambda r:req.append(r.url));page.on("pageerror",lambda e:errors.append(str(e)))
  page.goto(BASE+"/ar/",wait_until="domcontentloaded");page.locator('[data-city-start="'+tier+'"]').click();board=page.locator(".city-stage");expect(board).to_have_attribute("data-city-mode","world",timeout=120000)
  cv=page.locator("canvas[data-city-canvas]");expect(cv).to_have_attribute("data-follow-zoom","1.000")
  if tier=="hd":
   expect(cv).to_have_attribute("data-avatar-model","animated-human",timeout=120000)
  progress=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
  # Choose the actual bridge forecourt; camera safely follows in the open.
  page.locator('[data-scenery="coast"]').click();expect(cv).to_have_attribute("data-player-x","-122.00")
  board.focus();original=state(cv);assert original["zoom"]==1 and original["confirmed"]=="true";snapshot(page,tier+"-before.png")
  drag(page,cv,65,31,"left");wait_change(page,"cameraPitch",original["pitch"]);turned=state(cv)
  assert abs(turned["yaw"]-original["yaw"])>.1 and turned["pitch"]>original["pitch"];same_place(original,turned);snapshot(page,tier+"-mouse-orbit.png")
  drag(page,cv,-30,-12,"right");wait_change(page,"cameraYaw",turned["yaw"]);right=state(cv);assert right["pitch"]<turned["pitch"];same_place(original,right)
  position(page,cv);page.mouse.wheel(0,-220);wait_change(page,"followZoom",right["zoom"]);near=state(cv);assert near["zoom"]<right["zoom"] and near["requested"]<right["requested"];same_place(original,near);snapshot(page,tier+"-mouse-near.png")
  position(page,cv);page.mouse.wheel(0,500);wait_change(page,"followZoom",near["zoom"]);wide=state(cv);assert wide["zoom"]>near["zoom"] and wide["requested"]>near["requested"];same_place(original,wide);snapshot(page,tier+"-mouse-far.png")
  # Ctrl + wheel is a browser gesture; game does not intercept.
  page.keyboard.down("Control");position(page,cv);page.mouse.wheel(0,-100);page.keyboard.up("Control");page.wait_for_timeout(150);assert state(cv)["zoom"]==wide["zoom"]
  # User selects the accessible reset in the existing camera controls.
  page.locator("[data-city-follow-toggle]").click();page.locator("[data-city-follow-reset]").click();expect(cv).to_have_attribute("data-follow-zoom","1.000");expect(cv).to_have_attribute("data-camera-pitch","0.000");reset=state(cv);same_place(original,reset)
  page.locator("[data-city-follow-close]").click()
  # Photo mode remains distinct: mouse wheel must not modify follow zoom.
  page.locator("[data-city-photo-toggle]").click();expect(cv).to_have_attribute("data-camera-mode","photo");position(page,cv);page.mouse.wheel(0,100);assert state(cv)["zoom"]==1
  page.locator("[data-photo-close]").click();expect(cv).to_have_attribute("data-camera-mode","follow")
  # Drive camera independently, with the player's location/heading untouched.
  page.locator('[data-scenery="commons"]').click();board.focus();page.keyboard.press("f");expect(cv).to_have_attribute("data-player-mode","driving")
  car=state(cv);drag(page,cv,58,22,"left");wait_change(page,"cameraYaw",car["yaw"]);carTurned=state(cv);same_place(car,carTurned)
  position(page,cv);page.mouse.wheel(0,200);wait_change(page,"followZoom",carTurned["zoom"]);carZoom=state(cv);same_place(car,carZoom);assert carZoom["zoom"]>carTurned["zoom"]
  snapshot(page,tier+"-drive-mouse.png")
  assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==progress
  assert not errors,errors
  if tier=="lite":assert not any("/models/" in u for u in req)
  report[tier]={"origin":original,"drag":turned,"right":right,"near":near,"far":wide,"reset":reset,"driving":carZoom}
  print(tier,json.dumps(report[tier]),flush=True);(OUT/"mouse-view.json").write_text(json.dumps(report,indent=2))
  page.close()
 b.close();(OUT/"mouse-view.json").write_text(json.dumps(report,indent=2));print(json.dumps(report),flush=True)
