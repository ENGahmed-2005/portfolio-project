from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64,json
BASE=os.environ["CITY_BASE"];OUT=Path(os.environ["CITY_QA_DIR"]);OUT.mkdir(parents=True,exist_ok=True)
ARGS=["--no-sandbox","--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--mute-audio"]
def shot(page,name):
 c=page.context.new_cdp_session(page);cap=c.send("Page.captureScreenshot",{"format":"png","fromSurface":True});(OUT/name).write_bytes(base64.b64decode(cap["data"]))
def progress(page):return page.evaluate("localStorage.getItem('amk-city-progress-v2')")
with sync_playwright() as p:
 b=p.chromium.launch(executable_path="/tmp/chromium",headless=True,args=ARGS)
 for width,lang in [(320,"ar"),(390,"en")]:
  page=b.new_page(viewport={"width":width,"height":844},has_touch=True,is_mobile=True,device_scale_factor=1,reduced_motion="reduce")
  req=[];errors=[];page.on("request",lambda r:req.append(r.url));page.on("pageerror",lambda e:errors.append(str(e)))
  page.goto(BASE+("/ar/" if lang=="ar" else "/"),wait_until="domcontentloaded")
  page.locator('[data-city-start="map"]').tap();panel=page.locator(".city-map-panel");search=panel.locator("[data-prof-search]")
  expect(panel.locator("[data-prof-zone]")).to_have_count(7);expect(panel.locator("[data-city-map-guide]")).to_have_count(9)
  before=progress(page);assert page.locator("canvas[data-city-canvas]").count()==0
  jump=panel.locator("[data-city-search-jump]");expect(jump).to_be_visible()
  if lang=="ar":
   jump.scroll_into_view_if_needed();shot(page,"map-search-shortcut.png")
  jump.tap();expect(search).to_be_focused()
  assert search.evaluate("e=>{const r=e.getBoundingClientRect();return r.top>=-2&&r.bottom<=innerHeight+2}"),search.bounding_box()
  assert "↗" not in panel.locator("[data-city-professional-guide]").inner_text()
  search.fill("مِنْيُو بايلوت" if lang=="ar" else "MenuPilot")
  expect(panel.locator("[data-prof-results]")).to_have_attribute("data-prof-results","2")
  expect(panel.locator('[data-city-try-lab="menupilot"]')).to_be_visible()
  expect(panel.locator("[data-city-map-guide]")).to_have_count(1)
  panel.locator(".city-prof-search").evaluate("e=>e.scrollIntoView({block:'center'})");page.wait_for_timeout(300);shot(page,"menu-search-"+lang+".png")
  search.fill("رُكْزَة" if lang=="ar" else "RUKZA");expect(panel.locator("[data-prof-results]")).to_have_attribute("data-prof-results","2")
  expect(panel.locator('[data-city-try-lab="rukza"]')).to_be_visible()
  # Filter works offline on the already-open Map and makes no requests.
  page.context.set_offline(True);page.wait_for_timeout(300);n=len(req)
  search.fill("React");expect(panel.locator("[data-prof-results]")).to_have_attribute("data-prof-results","1")
  expect(panel.locator('[data-city-map-guide="skills"]')).to_be_visible()
  page.wait_for_timeout(250);assert len(req)==n and not page.evaluate("navigator.onLine")
  page.context.set_offline(False);search.fill("CV")
  expect(panel.locator("[data-city-map-guide]")).to_have_count(1);expect(panel.locator('[data-city-map-guide="contact"]')).to_be_visible()
  search.fill("PERN");expect(panel.locator('[data-prof-action="skills"]')).to_be_visible();expect(panel.locator('[data-city-try-haa]')).to_have_count(0)
  search.fill("no-match-81273");expect(panel.locator("[data-prof-results]")).to_have_attribute("data-prof-results","0");expect(panel.locator("[data-prof-zone]")).to_have_count(0)
  panel.locator("[data-prof-clear]").tap();expect(search).to_have_value("");expect(search).to_be_focused();expect(panel.locator("[data-prof-zone]")).to_have_count(7)
  search.fill("خطوة" if lang=="ar" else "Khotwa");expect(panel.locator("[data-prof-results]")).to_have_attribute("data-prof-results","2")
  panel.locator('[data-city-try-lab="khotwa"]').tap();dlg=page.locator('[data-prof-lab-dialog]');expect(dlg.locator(".khotwa-lab")).to_be_visible(timeout=30000)
  dlg.locator(".city-panel-head button").tap();expect(dlg).not_to_be_visible();expect(search).to_have_value("خطوة" if lang=="ar" else "Khotwa")
  search.focus();search.press("Escape");expect(search).to_have_value("");expect(panel).to_be_visible();expect(panel.locator("[data-prof-zone]")).to_have_count(7)
  assert progress(page)==before
  assert not errors,errors;assert not any("/models/" in u or "/api/" in u or not u.startswith(BASE) for u in req)
  assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+2")
  print(lang,width,"actual search no progress, offline, lab close, clear focus",flush=True);page.close()
 # World route from a filtered station: same position and no progress before
 # walking, no teleport or hidden points, actual route HUD.
 page=b.new_page(viewport={"width":1280,"height":900},reduced_motion="reduce")
 req=[];errors=[];page.on("request",lambda r:req.append(r.url));page.on("pageerror",lambda e:errors.append(str(e)))
 page.goto(BASE+"/",wait_until="domcontentloaded");page.locator('[data-city-start="lite"]').click()
 stage=page.locator(".city-stage");cv=page.locator("canvas[data-city-canvas]");expect(stage).to_have_attribute("data-city-mode","world",timeout=90000)
 before=progress(page);pos=cv.evaluate("c=>[c.dataset.playerX,c.dataset.playerZ,c.dataset.travelEpoch]")
 page.locator(".city-mini").click();panel=page.locator(".city-map-panel");search=panel.locator("[data-prof-search]")
 panel.locator("[data-city-search-jump]").click();expect(search).to_be_focused()
 assert search.evaluate("e=>{const r=e.getBoundingClientRect();return r.top>=-2&&r.bottom<=innerHeight+2}")
 search.fill("React")
 assert "↗" not in panel.locator("[data-city-professional-guide]").inner_text()
 assert "↗" not in page.locator(".city-scenery").inner_text()
 assert page.locator(".city-directory .city-route-glyph").count()>0
 expect(panel.locator("[data-prof-results]")).to_have_attribute("data-prof-results","1")
 expect(panel.locator('[data-city-map-guide="skills"]')).to_be_visible();panel.locator(".city-prof-search").evaluate("e=>e.scrollIntoView({block:'center'})");page.wait_for_timeout(300);shot(page,"world-skill-search.png")
 panel.locator('[data-city-map-guide="skills"]').click();hud=page.locator(".city-route-hud");expect(hud).to_be_visible(timeout=90000)
 expect(hud).to_have_attribute("data-route-status","active",timeout=90000);expect(hud).to_contain_text("Skills academy")
 assert cv.evaluate("c=>[c.dataset.playerX,c.dataset.playerZ,c.dataset.travelEpoch]")==pos
 assert before==progress(page)
 shot(page,"world-skill-route.png")
 hud.get_by_role("button",name="Cancel route").click();expect(hud).to_have_count(0)
 assert not errors,errors;assert not any("/models/" in u or "/api/" in u for u in req)
 print("Actual Lite search routed to Skills academy without travel or progress",flush=True)
 b.close()
