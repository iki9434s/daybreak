import functools,http.server,json,os,shutil,threading
from pathlib import Path
from playwright.sync_api import sync_playwright
# Simulated band: real packet layout for 02/03/08 03; assumed layout for sleep + HR
MOCK = r"""
{const n=new Date(),Y=n.getFullYear(),M=n.getMonth()+1,D=n.getDate();const cbs={};
const mk=id=>({addEventListener:(t,f)=>cbs[id]=f,startNotifications:async()=>{},writeValueWithResponse:async v=>reply(id,[...v])});
const out=(id,b)=>setTimeout(()=>cbs[id]({target:{value:new DataView(new Uint8Array(b).buffer)}}),5);
const lo=x=>x&255,hi=x=>x>>8;
function stream(k,ps){ps.forEach((p,i)=>out(0xaf2,[8,k,i+1,p.length,...p]));out(0xaf2,[8,0xee,k,0,0,0])}
window.__w=[];
function reply(id,v){__w.push([id,v]);
 if(id==0xaf6){if(v[0]==2&&v[1]==1)out(0xaf7,[2,1,0xbe,2,23,1,1,58]);else if(v[0]==2&&v[1]==5)out(0xaf7,[2,5,0,0x22,0x0f,0,58]);else if(v[0]==2&&v[1]==0xa0)out(0xaf7,[2,0xa0,16,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,71,0]);else out(0xaf7,[v[0],v[1]]);return}
 const k=v[1],day=k<5||k==7?D:D-1;const h=[lo(Y),hi(Y),M,day];
 if(k==3||k==5){const s=[];for(let i=0;i<60;i++){const st=i==40?1000:i==41?4095:0,ac=i==40?10:0,ca=i==40?40:0,di=i==40?720:0;
   // bits: 2 mode,12 steps,4? -> pack same as decoder: steps@2(12) active@14(4) cal@18(10) dist@28(12)
   let x=BigInt(st)<<2n|BigInt(ac)<<14n|BigInt(ca)<<18n|BigInt(di)<<28n;const b=[];for(let j=0;j<5;j++){b.push(Number(x&255n));x>>=8n}s.push(...b)}
  const ps=[[...h,0,0,15,60,22],Array(16).fill(0)];for(let i=0;i<s.length;i+=15)ps.push(s.slice(i,i+15));stream(k,ps)}
 else if(k==4||k==6){const it=[2,60,3,40,2,90,1,5,2,120,3,30,2,75];const tot=420;stream(k,[[...h,7,10,lo(tot),hi(tot),7,3],[4,2,1,0,0,0,0],it])}
 else if(k==7||k==8){const it=[];for(let i=0;i<100;i++)it.push(5,55+i%20);const ps=[[...h,0,0,55,100,0,15],Array(9).fill(0)];for(let i=0;i<it.length;i+=16)ps.push(it.slice(i,i+16));stream(k,ps)}}
// Like Bluefy: anything but a full lowercase UUID string rejects with an empty error
const num=u=>{if(typeof u!='string'||!/^0000[0-9a-f]{4}-0000-1000-8000-00805f9b34fb$/.test(u))throw{};return parseInt(u.slice(4,8),16)};
const ch={};for(const i of[0xaf6,0xaf7,0xaf1,0xaf2])ch[i]=mk(i);let tries=0;
const gatt={connected:false,disconnect(){gatt.connected=false},connect:async()=>{if(window.__down)throw{};if(++tries==1)throw 'busy';gatt.connected=true;return{getPrimaryService:async u=>(num(u),{getCharacteristic:async i=>ch[num(i)]})}}};
Object.defineProperty(navigator,'bluetooth',{value:{requestDevice:async o=>(o.optionalServices.concat(...(o.filters||[]).map(f=>f.services||[])).forEach(num),{name:'ID115Plus HR',gatt,addEventListener(){}})}});}
"""
ROOT=Path(__file__).resolve().parent.parent;SHOTS=ROOT/'tests/shots';SHOTS.mkdir(exist_ok=True)
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=str(ROOT)));threading.Thread(target=srv.serve_forever,daemon=True).start()
URL=f'http://localhost:{srv.server_port}/'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=shutil.which('google-chrome') or shutil.which('chrome'),channel=None if shutil.which('google-chrome') or shutil.which('chrome') else 'chrome',args=['--no-sandbox'])
    c=b.new_context(viewport={'width':390,'height':844},device_scale_factor=1.5,timezone_id='Europe/Berlin')
    pg=c.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.route('**/fonts.g*/**',lambda r:r.abort())
    pg.goto(URL);pg.wait_for_timeout(1700)
    assert pg.evaluate('isSecureContext')
    for v in ['today','sleep','heart','report','band']:
        pg.evaluate(f"location.hash='{v}'");pg.wait_for_timeout(1700)
        print(v,'overflow',pg.evaluate("document.documentElement.scrollWidth-innerWidth"),'NaN',pg.evaluate("/NaN|undefined|Infinity/.test(document.getElementById('view').innerHTML)"))
        pg.screenshot(path=SHOTS/f'{v}.png',full_page=True)
    pg.click('[data-look=apricot][data-set]');pg.evaluate("location.hash='today'");pg.wait_for_timeout(1600);pg.screenshot(path=SHOTS/'apricot.png')
    pg.set_viewport_size({'width':1280,'height':850});pg.wait_for_timeout(1500);pg.screenshot(path=SHOTS/'wide.png')
    c2=b.new_context(viewport={'width':390,'height':844});c2.add_init_script(MOCK);q=c2.new_page();q.on('pageerror',lambda e:errs.append(str(e)))
    q.route('**/fonts.g*/**',lambda r:r.abort());q.goto(URL+'#band');q.click('#con');q.wait_for_function("document.body.innerText.includes('Synced')",timeout=60000)
    print(q.inner_text('[role=status]:not(#tip)'))
    d=json.loads(q.evaluate("localStorage.getItem('db.days')"))
    for k,x in d.items(): print(k,x['act'][40:42],x['sleep'],len(x['hr']),x['hr'][:2])
    print('time cmd',[w for w in q.evaluate('__w') if w[1][0]==3])
    q.click('#live');q.wait_for_timeout(2500);print('live',q.inner_text('.beat'));
    q.evaluate("location.hash='today'");q.wait_for_timeout(1500);q.screenshot(path=SHOTS/'synced.png')
    assert all(x['act'][40]==[1000,10,40,720] and x['sleep']['end']==430 and len(x['hr'])==100 for x in d.values()) and len(d)==2
    # a band that never connects gives a readable reason and opens the log
    e=c2.new_page();e.goto(URL+'#band');e.evaluate('window.__down=1');e.click('#con');e.wait_for_function("document.body.innerText.includes('connect failed')",timeout=20000)
    t=e.inner_text('[role=status]:not(#tip)');print(t);assert 'undefined' not in t and e.evaluate("document.getElementById('log').open");e.close()
    # a pasted backup restores the same days
    bk=json.dumps({'app':'daybreak','days':d});q.evaluate("localStorage.removeItem('db.days')");q.goto(URL+'?r#band');q.wait_for_timeout(500)
    q.click('text=Restore a backup');q.fill('#paste',bk);q.click('#imt');q.wait_for_function("document.body.innerText.includes('Backup restored')")
    assert json.loads(q.evaluate("localStorage.getItem('db.days')"))==d
    if not q.is_visible('#paste'):q.click('text=Restore a backup')
    q.fill('#paste','{bad');q.click('#imt');q.wait_for_function("document.body.innerText.includes('not a Daybreak backup')")
    q.screenshot(path=SHOTS/'restore.png',full_page=True)
    # opens offline
    q.evaluate("navigator.serviceWorker.ready.then(()=>1)");q.wait_for_timeout(500);c2.set_offline(True);srv.shutdown();srv.server_close();q.goto(URL);assert q.is_visible('#dial');print('offline ok')
    assert not errs,errs;print('ALL PASS')
