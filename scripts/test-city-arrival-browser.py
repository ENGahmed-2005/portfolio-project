from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json
BASE=os.environ["CITY_BASE"];OUT=Path(os.environ["CITY_QA_DIR"]);OUT.mkdir(parents=True,exist_ok=True)
ARGS=["--no-sandbox","--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--mute-audio"]
def state(page):
 return page.locator("[data-arrival-model]").evaluate("e=>({yaw:+e.dataset.arrivalYaw,pitch:+e.dataset.arrivalPitch})")
def drag(page,selector,dx,dy,button="left"):
 r=page.locator(selector).bounding_box();assert r
 x=r["x"]+r["width"]*.5;y=r["y"]+r["height"]*.5
 page.mouse.move(x,y);page.mouse.down(button=button);page.mouse.move(x+dx,y+dy,steps=7);page.mouse.up(button=button)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path="/tmp/chromium",headless=True,args=ARGS);report={}
 for lang in ["ar","en"]:
  page=b.new_page(viewport={"width":1440,"height":900},device_scale_factor=1,reduced_motion="reduce");req=[];errs=[];page.on("request",lambda r:req.append(r.url));page.on("pageerror",lambda e:errs.append(str(e)))
  page.goto(BASE+("/ar/" if lang=="ar" else "/"),wait_until="networkidle")
  stage=page.locator(".city-stage");expect(stage).to_have_attribute("data-city-mode","ready")
  expect(page.locator("[data-arrival-mode=ready]")).to_be_visible();assert not any("/models/" in u for u in req)
  assert page.locator("canvas[data-city-canvas]").count()==0;assert page.evaluate("() => document.documentElement.scrollWidth <= innerWidth+2")
  original=state(page);page.screenshot(path=str(OUT/(lang+"-entry.png")))
  drag(page,"[data-arrival-viewport]",85,-35);turned=state(page);assert turned["yaw"]!=original["yaw"] and turned["pitch"]!=original["pitch"],(original,turned)
  page.locator("[data-arrival-turn=left]").focus();page.keyboard.press("Enter");assert state(page)["yaw"]<turned["yaw"]
  page.locator("[data-arrival-reset]").click();assert state(page)==original
  if lang=="ar":
   # Delay only real newly requested JS chunks to exercise in-flight download.
   pending=[];page.route("**/_next/static/chunks/*.js",lambda route:pending.append(route))
   page.locator('[data-city-start="lite"]').click();expect(stage).to_have_attribute("data-city-mode","loading")
   expect(page.locator("[data-loading-stage=engine]")).to_be_visible()
   page.wait_for_timeout(250);assert pending,"expected deferred engine chunks"
   drag(page,"[data-arrival-viewport]",-95,28);loading=state(page);assert loading!=original
   page.screenshot(path=str(OUT/"ar-loading.png"));page.locator(".city-cancel-load").click();expect(stage).to_have_attribute("data-city-mode","map")
   for r in pending:r.continue_()
   page.unroute("**/_next/static/chunks/*.js");page.wait_for_timeout(1200)
   assert page.locator("canvas[data-city-canvas]").count()==0
   expect(page.locator(".city-map-panel")).to_be_visible()
   # Close map, reopen graphics choices, then load the real world.
   page.locator(".city-map-panel button[aria-label=\"Close map\"],.city-map-panel button[aria-label=\"أغلق الخريطة\"]").click();expect(page.locator("[data-city-retry-3d]")).to_be_visible();page.locator("[data-city-retry-3d]").click();expect(stage).to_have_attribute("data-city-mode","ready")
   page.locator('[data-city-start="lite"]').click();expect(stage).to_have_attribute("data-city-mode","world",timeout=120000)
   cv=page.locator("canvas[data-city-canvas]");assert int(cv.get_attribute("data-render-count") or 0)>0
   page.screenshot(path=str(OUT/"ar-playable.png"));assert not any("/models/" in u for u in req)
   report["loading"]={"heldChunks":len(pending),"drag":loading,"cancelledNoCanvas":True,"worldRendered":True}
  else:
   page.locator('[data-city-start="map"]').click();expect(stage).to_have_attribute("data-city-mode","map");assert not any("/models/" in u for u in req) and page.locator("canvas[data-city-canvas]").count()==0
  assert not errs,errs
  report[lang]={"initial":original,"drag":turned,"errors":errs}
  page.close()
 # Narrow portrait: real touch and controls remain reachable; no WebGL request.
 for w,h in [(390,844),(320,740)]:
  m=b.new_page(viewport={"width":w,"height":h},has_touch=True,is_mobile=True,device_scale_factor=1,reduced_motion="reduce");req=[];m.on("request",lambda r:req.append(r.url))
  m.goto(BASE+"/ar/",wait_until="networkidle");expect(m.locator(".city-stage")).to_have_attribute("data-city-mode","ready")
  assert m.evaluate("document.documentElement.scrollWidth<=innerWidth+2")
  before=state(m);m.locator("[data-arrival-turn=right]").tap();assert state(m)["yaw"]>before["yaw"]
  m.locator("[data-arrival-reset]").tap();assert state(m)==before
  m.screenshot(path=str(OUT/f"mobile-{w}-entry.png"));m.locator('[data-city-start="map"]').tap();expect(m.locator(".city-map-panel")).to_be_visible();assert not any("/models/" in u for u in req)
  report[f"mobile-{w}"]={"noOverflow":True,"map":True};m.close()
 b.close();(OUT/"arrival.json").write_text(json.dumps(report,indent=2));print(json.dumps(report),flush=True)
