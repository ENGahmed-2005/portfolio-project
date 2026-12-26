"""Read-only route and SEO smoke for the portfolio local/production server."""
import os,json,urllib.request
from html.parser import HTMLParser
from xml.etree import ElementTree as ET
from pathlib import Path
BASE=os.environ['CITY_BASE'].rstrip('/');OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True);PUBLIC='https://ahmed-kahlout-portfolio.vercel.app'
class Head(HTMLParser):
 def __init__(self):super().__init__();self.links={};self.meta={};self.lang=None;self.title='';self.in_title=False
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  if tag=='html':self.lang=a.get('lang')
  elif tag=='link' and a.get('rel')=='canonical':self.links['canonical']=a.get('href')
  elif tag=='link' and a.get('rel')=='alternate' and a.get('hreflang'):self.links[a['hreflang']]=a.get('href')
  elif tag=='meta' and a.get('name'):self.meta[a['name']]=a.get('content','')
  elif tag=='title':self.in_title=True
 def handle_endtag(self,tag):
  if tag=='title':self.in_title=False
 def handle_data(self,data):
  if self.in_title:self.title+=data
 def handle_startendtag(self,tag,attrs):self.handle_starttag(tag,attrs)
def get(path):
 with urllib.request.urlopen(urllib.request.Request(BASE+path,headers={'User-Agent':'AMK route QA'}),timeout=30) as res:
  assert res.status==200,(path,res.status);return res.read(),res.headers.get('Content-Type','')
checks=[]
for en in ['/', '/profile/', '/recruiter/', '/work/menupilot/', '/work/khotwa/', '/work/rukza/']:
 ar='/ar'+en
 for path,lang in [(en,'en'),(ar,'ar')]:
  raw,mime=get(path);assert 'text/html' in mime,(path,mime);h=Head();h.feed(raw.decode('utf-8'));assert h.links.get('canonical')==PUBLIC+path,(path,h.links);assert h.links.get('en')==PUBLIC+en and h.links.get('ar')==PUBLIC+ar and h.links.get('x-default')==PUBLIC+en,(path,h.links);assert 'noindex' not in h.meta.get('robots','').lower(),(path,h.meta);assert h.title and h.lang==lang,(path,h.lang,h.title);checks.append({'path':path,'canonical':h.links['canonical'],'lang':h.lang,'title':h.title})
raw,mime=get('/ar/?station=menupilot');h=Head();h.feed(raw.decode('utf-8'));assert h.links.get('canonical')==PUBLIC+'/ar/'
raw,mime=get('/sitemap.xml');ns={'s':'http://www.sitemaps.org/schemas/sitemap/0.9','x':'http://www.w3.org/1999/xhtml'};urls=ET.fromstring(raw);locs={n.find('s:loc',ns).text:n for n in urls.findall('s:url',ns)}
for p in ['/profile/','/ar/profile/','/recruiter/','/ar/recruiter/']:
 n=locs[PUBLIC+p];links={l.attrib.get('hreflang'):l.attrib.get('href') for l in n.findall('x:link',ns)};assert set(['en','ar','x-default'])<=set(links),(p,links)
raw,_=get('/robots.txt');assert b'Allow: /' in raw and ('Sitemap: '+PUBLIC+'/sitemap.xml').encode() in raw
raw,_=get('/google2e8f63b3e27e5c6f.html');assert raw.strip()==b'google-site-verification: google2e8f63b3e27e5c6f.html'
raw,mime=get('/media/ahmed-kahlout-cv.pdf');assert raw.startswith(b'%PDF') and 'application/pdf' in mime
result={'html':checks,'stationQueryCanonical':h.links['canonical'],'sitemapUrls':len(locs),'robotsAllow':True,'ownershipExact':True,'cvPdf':True};(OUT/'route-smoke.json').write_text(json.dumps(result,ensure_ascii=False,indent=2));print('All',len(checks),'bilingual routes/canonical/hreflang, station query canonical, sitemap recruiter/profile, robots, exact verification and PDF valid.',flush=True)
