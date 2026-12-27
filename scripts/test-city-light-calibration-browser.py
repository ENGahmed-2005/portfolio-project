from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json,base64
BASE=os.environ["CITY_BASE"];OUT=Path(os.environ["CITY_QA_DIR"]);OUT.mkdir(parents=True,exist_ok=True)
ARGS=["--no-sandbox","--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--mute-audio"]
tier=os.getenv("CITY_QUALITY","hd");width=int(os.getenv("CITY_WIDTH","800"))
with sync_playwright() as p:
 b=p.chromium.launch(executable_path="/tmp/chromium",headless=True,args=ARGS)
 page=b.new_page(viewport={"width":width,"height":900},reduced_motion="reduce",device_scale_factor=1)
 errors=[];req=[];page.on("pageerror",lambda e:errors.append(str(e)));page.on("request",lambda r:req.append(r.url))
 page.goto(BASE+"/ar/",wait_until="domcontentloaded");page.locator('[data-city-start="'+tier+'"]').click()
 board=page.locator(".city-stage");cv=page.locator("canvas[data-city-canvas]");expect(board).to_have_attribute("data-city-mode","world",timeout=120000)
 if tier=="hd":
  expect(cv).to_have_attribute("data-pbr-materials","4",timeout=120000);expect(cv).to_have_attribute("data-avatar-model","animated-human",timeout=120000)
  expect(page.locator("[data-city-quality-advice-keep]")).to_be_visible(timeout=90000)
  page.locator("[data-city-quality-advice-keep]").click()
  expect(page.locator("[data-city-graphics-advice]")).to_have_count(0)
 cdp=page.context.new_cdp_session(page)
 stats=[]
 def shot(name):
  board.scroll_into_view_if_needed();page.wait_for_timeout(1200)
  cap=cdp.send("Page.captureScreenshot",{"format":"png","fromSurface":True,"captureBeyondViewport":False});(OUT/(name+".png")).write_bytes(base64.b64decode(cap["data"]))
  row=cv.evaluate("el=>({...el.dataset})");rig=json.loads(row["lightRig"]);assert rig["exposure"]==(.96 if row["lightMode"]!="night" else 1.1);stats.append({"name":name,**row});print(name,row.get("lightMode"),row.get("skySource"),row.get("renderExposure"),row.get("drawCalls"),flush=True)
 progress=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
 page.locator('[data-scenery="garden"]').click();expect(cv).to_have_attribute("data-player-x","134.20");expect(cv).to_have_attribute("data-player-z","155.30");expect(cv).to_have_attribute("data-light-mode","morning")
 # The software compositor can lag behind the player telemetry after a
 # scenic jump. Wait for the scene to settle before taking the garden shot.
 page.wait_for_timeout(9000 if tier=="hd" else 1800);shot("garden-morning")
 if os.getenv("CITY_CALIBRATION_GARDEN_ONLY")=="1":
  page.wait_for_timeout(3500);shot("garden-morning-settled")
  assert not errors,errors;assert progress==page.evaluate("localStorage.getItem('amk-city-progress-v2')")
  (OUT/"light-results.json").write_text(json.dumps(stats,indent=2,ensure_ascii=False));b.close();raise SystemExit(0)
 page.locator('[data-scenery="coast"]').click();expect(cv).to_have_attribute("data-player-x","-122.00");expect(cv).to_have_attribute("data-player-z","44.00");shot("coast-morning")
 page.locator('[data-city-light="morning"]').click();expect(cv).to_have_attribute("data-light-mode","sunset");shot("coast-sunset")
 page.locator('[data-city-light="sunset"]').click();expect(cv).to_have_attribute("data-light-mode","night");shot("coast-night")
 page.locator('[data-city-light="night"]').click();expect(cv).to_have_attribute("data-light-mode","morning")
 # Overcast and rain preserve readability while keeping the wet road surface.
 page.locator('[data-city-weather="clear"]').click();expect(cv).to_have_attribute("data-weather-mode","overcast");shot("coast-overcast")
 page.locator('[data-city-weather="overcast"]').click();expect(cv).to_have_attribute("data-weather-mode","rain");shot("coast-rain")
 # Exposure retained as a photographer's independent control. No PNG
 # capture is invoked on the software renderer.
 original=cv.evaluate("el=>[el.dataset.playerX,el.dataset.playerZ,el.dataset.travelDistance,el.dataset.travelEpoch]")
 page.locator("[data-city-photo-toggle]").click();expect(cv).to_have_attribute("data-photo-mode","yes")
 page.locator('[data-photo-axis="exposure"]').fill("-1");expect(cv).to_have_attribute("data-render-exposure","0.480")
 page.locator("[data-photo-reset]").click();expect(cv).to_have_attribute("data-render-exposure","0.960")
 page.locator("[data-photo-close]").click();expect(cv).to_have_attribute("data-photo-mode","no")
 if tier=="hd":
  old=json.loads(cv.get_attribute("data-light-rig"))
  page.locator('[data-city-quality-toggle="hd"]').click();expect(cv).to_have_attribute("data-quality-tier","lite")
  lite=json.loads(cv.get_attribute("data-light-rig"))
  assert lite["ambient"]>old["ambient"] and lite["environment"]>old["environment"]
  page.locator('[data-city-quality-toggle="lite"]').click();expect(cv).to_have_attribute("data-quality-tier","balanced")
  assert json.loads(cv.get_attribute("data-light-rig"))==lite
  page.locator('[data-city-quality-toggle="balanced"]').click();expect(cv).to_have_attribute("data-quality-tier","hd")
  assert json.loads(cv.get_attribute("data-light-rig"))==old
  page.locator('[data-city-weather="rain"]').click();expect(cv).to_have_attribute("data-weather-mode","clear")
  clear=json.loads(cv.get_attribute("data-light-rig"));assert clear["hdrBackground"]==.9 and clear["ambient"]<1.12
  stats.append({"name":"quality-recheck","lite":lite,"hdRain":old,"hdClear":clear})
 assert original==cv.evaluate("el=>[el.dataset.playerX,el.dataset.playerZ,el.dataset.travelDistance,el.dataset.travelEpoch]")
 assert not errors,errors;assert not any("/api/" in u for u in req);assert tier!="lite" or not any("/models/" in u for u in req)
 assert progress==page.evaluate("localStorage.getItem('amk-city-progress-v2')")
 (OUT/"light-results.json").write_text(json.dumps(stats,indent=2,ensure_ascii=False));b.close()
