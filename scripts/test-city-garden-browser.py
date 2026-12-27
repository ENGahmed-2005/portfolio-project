from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64,json
base=os.environ["CITY_BASE"];out=Path(os.environ["CITY_QA_DIR"]);out.mkdir(parents=True,exist_ok=True)
tier=os.getenv("CITY_QUALITY","lite");locale=os.getenv("CITY_LANG","ar");width=int(os.getenv("CITY_WIDTH","1280"));height=900 if width>=800 else 844
with sync_playwright() as p:
 b=p.chromium.launch(executable_path="/tmp/chromium",headless=True,args=["--no-sandbox","--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
 page=b.new_page(viewport={"width":width,"height":height},screen={"width":width,"height":height},device_scale_factor=1,reduced_motion="reduce",is_mobile=width<500,has_touch=width<500)
 errors=[];requests=[];page.on("pageerror",lambda e:errors.append(str(e)));page.on("request",lambda r:requests.append(r.url))
 page.goto(base+("/ar/" if locale=="ar" else "/"),wait_until="domcontentloaded")
 page.locator(f'[data-city-start="{tier}"]').click()
 stage=page.locator(".city-stage");expect(stage).to_have_attribute("data-city-mode","world",timeout=90000)
 cv=page.locator("canvas[data-city-canvas]")
 if tier=="hd":
  expect(cv).to_have_attribute("data-avatar-model","animated-human",timeout=120000)
  expect(cv).to_have_attribute("data-pbr-materials","4",timeout=120000)
 expect(cv).to_have_attribute("data-garden-detail-visible","no",timeout=90000)
 expect(cv).to_have_attribute("data-garden-leaves","1890" if tier=="hd" else "1080")
 expect(cv).to_have_attribute("data-garden-twigs","135")
 assert int(cv.get_attribute("data-garden-batches"))<=6
 assert int(cv.get_attribute("data-garden-triangles"))<31000,cv.get_attribute("data-garden-triangles")
 before=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
 page.locator('[data-scenery="garden"]').click()
 expect(cv).to_have_attribute("data-player-x","134.20",timeout=60000)
 assert float(cv.get_attribute("data-ground-y"))>3
 expect(cv).to_have_attribute("data-garden-detail-visible","yes",timeout=60000)
 stage.scroll_into_view_if_needed()
 page.wait_for_timeout(1200)
 cdp=page.context.new_cdp_session(page)
 def shot(name):
  cap=cdp.send("Page.captureScreenshot",{"format":"png","fromSurface":True,"captureBeyondViewport":False});(out/name).write_bytes(base64.b64decode(cap["data"]))
 shot("garden-start.png")
 print(json.dumps(cv.evaluate("el=>({...el.dataset})"),ensure_ascii=False),flush=True)
 stage.focus()
 if width>=800:
  page.keyboard.down("w")
  try:page.wait_for_function("Number(document.querySelector('canvas[data-city-canvas]').dataset.playerZ)<154.4",timeout=30000)
  finally:page.keyboard.up("w")
  page.wait_for_timeout(600);shot("garden-walk.png")
  stage.focus();page.keyboard.press("r");page.keyboard.press("r")
  page.wait_for_timeout(600);shot("garden-canopy.png")
  stage.focus();page.keyboard.press("f")
  expect(cv).to_have_attribute("data-player-mode","walking")
  page.locator('[data-city-light="morning"]').click()
  expect(page.locator('[data-city-light="sunset"]')).to_be_visible(timeout=30000)
  page.wait_for_timeout(500);shot("garden-golden.png")
 page.locator('[data-scenery="garage"]').click()
 expect(cv).to_have_attribute("data-garden-detail-visible","no",timeout=60000)
 assert not errors,errors
 assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==before
 if tier=="lite":assert not any("/models/" in x or "/api/" in x for x in requests)
 assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+2")
 b.close()
