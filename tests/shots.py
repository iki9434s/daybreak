"""Makes the README pictures, link preview and app icon from the sample data."""
import datetime,functools,http.server,shutil,threading
from pathlib import Path
from PIL import Image,ImageDraw
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parent.parent;DOCS=ROOT/'docs'
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=str(ROOT)));threading.Thread(target=srv.serve_forever,daemon=True).start()
def rounded(im,r=70):
    m=Image.new('L',im.size,0);ImageDraw.Draw(m).rounded_rectangle((0,0,im.width-1,im.height-1),r,fill=255);im.putalpha(m);return im
def strip(names,out,bg):
    ims=[rounded(Image.open(f'/tmp/{n}.png').convert('RGBA')) for n in names];w=sum(i.width for i in ims)+44*(len(ims)+1);o=Image.new('RGB',(w,ims[0].height+88),bg);x=44
    for i in ims:o.paste(i,(x,44),i);x+=i.width+44
    o=o.resize((1600,round(o.height*1600/w)),Image.LANCZOS);o.save(DOCS/out,quality=86);return o
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=shutil.which('google-chrome'),args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    def shot(name,hour,view='today',look='aurora',y=0,size=(390,844),js=''):
        c=b.new_context(viewport={'width':size[0],'height':size[1]},device_scale_factor=2,timezone_id='Europe/Berlin');g=c.new_page()
        g.clock.set_fixed_time(datetime.datetime(2026,12,28,hour,20,tzinfo=datetime.timezone(datetime.timedelta(hours=1))))
        g.add_init_script("localStorage['db.settings']=JSON.stringify({v3:1,seen:1,look:'%s'});localStorage['db.check']=JSON.stringify({'2026-12-28':{mood:4,sore:2,sleepq:4}})"%look)
        g.goto(f'http://localhost:{srv.server_port}/#{view}');g.add_style_tag(content='#note{display:none!important}');g.evaluate(js or '0');g.wait_for_timeout(500);g.evaluate(f'scrollTo(0,{y})');g.wait_for_timeout(6500);g.screenshot(path=f'/tmp/{name}.png');c.close()
    for n,h in [('dawn',6),('noon',13),('dusk',18),('night',22)]:shot(n,h)
    strip(['dawn','noon','dusk','night'],'sky.jpg','#05080f')
    shot('a',18,'stress');shot('b',18,'heart',js="zoomTo('heart',870,6)");shot('c',22,'sleep');shot('d',18,look='eclipse');strip(['a','b','c','d'],'screens.jpg','#05080f')
    shot('icon',22,look='aurora',size=(390,844),js="document.querySelectorAll('header,nav,.week,.rw,.hrs,.say,.scores,.orb *').forEach(e=>e.style.visibility='hidden')")
    g=Image.open('/tmp/icon.png').convert('RGB');cx,cy=390,2*(60+0);
    # centre on the darkest disc: the orb is always horizontally centred
    px=g.convert('L').load();rows=[y for y in range(200,1100) if px[390,y]<14];cy=(rows[0]+rows[-1])//2 if rows else 600
    ic=g.crop((390-360,cy-360,390+360,cy+360))
    for n in (180,192,512):ic.resize((n,n),Image.LANCZOS).save(ROOT/f'icon-{n}.png')
    cov=Image.open(DOCS/'sky.jpg');k=Image.new('RGB',(1200,630),'#05080f');t=cov.resize((1200,round(cov.height*1200/cov.width)));k.paste(t.crop((0,0,1200,630)),(0,0 if t.height>=630 else (630-t.height)//2));k.save(DOCS/'cover.jpg',quality=84)
