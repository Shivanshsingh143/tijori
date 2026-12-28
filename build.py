"""Joins src/ into one index.html, and makes the install files. Run: python3 build.py"""
import pathlib,hashlib,json,base64,math
VERSION='1.9'  # shown in Settings; raise it for each release
R=pathlib.Path(__file__).parent;s=lambda n:(R/'src'/n).read_text(encoding='utf-8')
js='\n'.join(s(n).replace("if (typeof module !== 'undefined')","if (false)") for n in ['hi.js','lessons.js','engine.js','files.js','store.js','ops.js','voice.js','paper.js','ui.js','actions.js'])
assert '</script' not in js
face=lambda name,file,rng:"@font-face{font-family:'%s';font-weight:100 800;font-display:swap;src:url(data:font/woff2;base64,%s) format('woff2');unicode-range:%s}\n"%(name,base64.b64encode((R/'src/fonts'/file).read_bytes()).decode(),rng)
fonts=face('Anek Latin','latin.woff2','U+0000-00FF,U+2000-206F,U+2190-2193,U+2212')+face('Anek Devanagari','devanagari.woff2','U+0900-097F,U+200C-200D,U+20B9,U+25CC,U+A8E0-A8FF')
css=s('style.css').replace('art/jewel.webp','data:image/webp;base64,'+base64.b64encode((R/'src/art/jewel.webp').read_bytes()).decode())
html=f'''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>Tijori</title>
<meta name="claude:search" content="Tijori (earlier called GirviPro) is an offline jewellery girvi (pawn loan) register for Indian shops. A shop owner sets up a shop, adds customers and pledged jewellery, works out simple or compound interest, takes payments, releases items and makes receipts and reports. Emerald and gold screens with pledge-slip cards, in English and Hindi. Also called a gold loan app, pawn shop software or digital bahi-khata.">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#0a3329"><!--PWA-->
<style>
{fonts}{css}</style></head><body><div id="app"></div><dialog id="dlg"></dialog><div id="toast" role="status" hidden></div><div id="upd" role="status" hidden></div><div id="tip" hidden></div><div id="print"></div>
<script>(() => {{ 'use strict'; const VERSION = '{VERSION}';
{js}
}})();</script></body></html>'''
D=R/'dist';(D/'app').mkdir(parents=True,exist_ok=True);(D/'trial').mkdir(exist_ok=True)
(D/'trial/index.html').write_text(html,encoding='utf-8')
CSP="<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self' data: blob:; font-src data:; manifest-src 'self'; worker-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'\">"
app=html.replace('<!--PWA-->',CSP+'<link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="icon-192.png"><link rel="apple-touch-icon" href="icon-192.png">')
(D/'app/index.html').write_text(app,encoding='utf-8')
(D/'app/manifest.webmanifest').write_text(json.dumps(dict(name='Tijori',short_name='Tijori',description='Jewellery girvi management',start_url='./index.html',scope='./',display='standalone',background_color='#0a3329',theme_color='#0a3329',icons=[dict(src=f'icon-{n}.png',sizes=f'{n}x{n}',type='image/png',purpose='any maskable') for n in(192,512)]),indent=1))
v=hashlib.sha256(app.encode()).hexdigest()[:10]
(D/'app/sw.js').write_text(f'''const V='girvipro-{v}',F=['./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(F.map(f=>new Request(f,{{cache:'reload'}}))))));
self.addEventListener('message',e=>{{if(e.data==='update')self.skipWaiting()}});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('girvipro-')&&x!==V).map(x=>caches.delete(x))))));
self.addEventListener('fetch',e=>{{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;e.respondWith(caches.open(V).then(async c=>(await c.match(e.request.mode==='navigate'?'./index.html':e.request,{{ignoreSearch:true}}))||fetch(e.request)))}});
''')
from PIL import Image,ImageDraw
K=2048/48;im=Image.new('RGB',(2048,2048),'#0a3329');d=ImageDraw.Draw(im);q=lambda *p:[(x*K,y*K) for x,y in p]
d.ellipse(q((11.5,17),(36.5,42)),fill='#e6b850');d.ellipse(q((15.3,20.8),(32.7,38.2)),fill='#0a3329')
d.polygon(q((18.2,6),(29.8,6),(33.6,10.6),(24,20.4),(14.4,10.6)),fill='#0a3329');d.polygon(q((19,7.2),(29,7.2),(32,10.8),(24,18.8),(16,10.8)),fill='#fff3cf');d.polygon(q((21,10.8),(27,10.8),(24,18.8)),fill='#e6b850')
d.ellipse(q((21,24.6),(27,30.6)),fill='#e6b850');d.polygon(q((23,29),(25,29),(26.6,35),(21.4,35)),fill='#e6b850')
for k in(192,512):im.resize((k,k),Image.LANCZOS).save(D/f'app/icon-{k}.png')
print('built',v,len(html)//1024,'KB')
