from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json,base64
BASE=os.environ["CITY_BASE"];OUT=Path(os.environ["CITY_QA_DIR"]);OUT.mkdir(parents=True,exist_ok=True)
ARGS=["--no-sandbox","--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--mute-audio"]
quality=os.getenv("CITY_QUALITY","lite");width=int(os.getenv("CITY_WIDTH","1280"));mobile=width<500;lang=os.getenv("CITY_LANG","ar")
with sync_playwright() as p:
 b=p.chromium.launch(executable_path="/tmp/chromium",headless=True,args=ARGS)
 page=b.new_page(viewport={"width":width,"height":844 if mobile else 900},reduced_motion="reduce",has_touch=mobile,is_mobile=mobile,device_scale_factor=1)
 req=[];errors=[];page.on("request",lambda r:req.append(r.url));page.on("pageerror",lambda e:errors.append(str(e)))
 page.goto(BASE+("/ar/" if lang=="ar" else "/"),wait_until="domcontentloaded")
 action=lambda sel:page.locator(sel).tap() if mobile else page.locator(sel).click()
 action('[data-city-start="'+quality+'"]')
 board=page.locator(".city-stage");cv=page.locator("canvas[data-city-canvas]")
 expect(board).to_have_attribute("data-city-mode","world",timeout=120000)
 if quality=="hd":
  expect(cv).to_have_attribute("data-pbr-materials","4",timeout=120000);expect(cv).to_have_attribute("data-avatar-model","animated-human",timeout=120000)
 for k,v in {"outer-ground-walks":640,"outer-ground-courts":49,"outer-ground-dry":26,"outer-ground-triangles":3080,"outer-ground-area":5218,"outer-ground-batches":1,"neighbourhood-sidewalks":517,"neighbourhood-courts":6,"neighbourhood-ground-triangles":1046,"graded-road-patches":15}.items():
  expect(cv).to_have_attribute("data-"+k,str(v))
 progress=lambda:page.evaluate("localStorage.getItem('amk-city-progress-v2')")
 state=lambda:cv.evaluate("(el)=>[el.dataset.playerX,el.dataset.playerZ,el.dataset.travelDistance,el.dataset.travelEpoch,el.dataset.playerMode]")
 old=progress()
 action('[data-scenery="garden"]');expect(cv).to_have_attribute("data-player-x","134.20",timeout=60000);expect(cv).to_have_attribute("data-player-z","155.30")
 assert float(cv.get_attribute("data-ground-y"))>3
 expect(cv).to_have_attribute("data-garden-detail-visible","yes")
 cdp=page.context.new_cdp_session(page)
 def shot(name):
  board.scroll_into_view_if_needed();page.wait_for_timeout(1200)
  image=cdp.send("Page.captureScreenshot",{"format":"png","fromSurface":True,"captureBeyondViewport":False});(OUT/name).write_bytes(base64.b64decode(image["data"]))
 shot("garden-north.png")
 stats=cv.evaluate("el=>({...el.dataset})")
 if not mobile and quality=="lite":
  # Render the city at a raised angle using the actual photo camera; just
  # inspect the live viewport. Do not invoke the native/WebGL photo export.
  before=state();action('[data-city-photo-toggle]');expect(cv).to_have_attribute("data-photo-mode","yes")
  for axis,value in [("yaw","0"),("distance","20"),("height","12"),("fov","65")]:
   slider=page.locator('[data-photo-axis="'+axis+'"]');slider.fill(value);expect(slider).to_have_value(value)
  expect(cv).to_have_attribute("data-photo-confirmed","true",timeout=90000)
  page.locator("[data-photo-grid]").click();page.locator("[data-photo-panel]").click()
  shot("elevated-courts.png")
  assert before==state() and old==progress()
  page.locator("[data-photo-close]").click();expect(cv).to_have_attribute("data-photo-mode","no")
  # Physical walking to the south across a road, then onto a verified dry
  # courtyard. The new visual mesh must never become a collision or warp.
  epoch=cv.get_attribute("data-travel-epoch");distance=float(cv.get_attribute("data-travel-distance"))
  def walk(key,axis,value):
   board.focus();page.keyboard.down(key)
   try:page.wait_for_function(f"Number(document.querySelector('canvas[data-city-canvas]').dataset.player{axis})>={value}",timeout=90000)
   finally:page.keyboard.up(key)
   expect(cv).to_have_attribute("data-player-speed","0.000",timeout=20000)
  walk("s","Z",177.3);walk("d","X",141.5);walk("s","Z",182.5)
  x,z=map(float,state()[:2]);assert 139<x<144 and 178.3<z<187.7,(x,z)
  assert cv.get_attribute("data-travel-epoch")==epoch
  assert float(cv.get_attribute("data-travel-distance"))-distance>28
  assert float(cv.get_attribute("data-ground-y"))<.15
  shot("walking-courtyard.png")
  stats.update({"walkedX":x,"walkedZ":z,"walkedDistance":cv.get_attribute("data-travel-distance")})
 assert old==progress()
 assert not errors,errors
 assert not any("/api/" in u for u in req)
 if quality=="lite":assert not any("/models/" in u for u in req)
 assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+2")
 (OUT/"outer-ground-results.json").write_text(json.dumps(stats,indent=2,ensure_ascii=False))
 print(quality,width,"real local outer ground and protected garden",stats["outerGroundTriangles"],stats["outerGroundArea"],stats["drawCalls"],stats.get("walkedDistance"),flush=True)
 b.close()
