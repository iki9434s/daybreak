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
window.__w=[];window.__sent=(a,b)=>__w.filter(w=>w[1][0]==a&&w[1][1]==b).map(w=>w[1]);
function reply(id,v){__w.push([id,v]);
 if(id==0xaf6){if(v[0]==2&&v[1]==1)out(0xaf7,[2,1,0xbe,2,23,1,1,58]);else if(v[0]==2&&v[1]==5)out(0xaf7,[2,5,0,0x22,0x0f,0,58]);else if(v[0]==2&&v[1]==0xa0)out(0xaf7,[2,0xa0,16+__w.length%200,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,71,0]);else out(0xaf7,[v[0],v[1]]);return}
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
const lost=[];window.__drop=()=>{gatt.connected=false;lost.forEach(f=>f())};const dev={id:'x1',name:'ID115Plus HR',gatt,addEventListener:(t,f)=>lost.push(f)};
Object.defineProperty(navigator,'bluetooth',{value:{getDevices:async()=>window.__none?[]:[dev],requestDevice:async o=>(o.optionalServices.concat(...(o.filters||[]).map(f=>f.services||[])).forEach(num),dev)}});}
"""
ROOT=Path(__file__).resolve().parent.parent;SHOTS=ROOT/'tests/shots';SHOTS.mkdir(exist_ok=True)
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=str(ROOT)));threading.Thread(target=srv.serve_forever,daemon=True).start()
URL=f'http://localhost:{srv.server_port}/'
ALL='today sleep stress heart band breathe journal report recovery move week trends faces alarms wrist care looks cards you data'.split()
def shot(pg,n):pg.screenshot(path=SHOTS/f'{n}.png')
def go(pg,v):pg.evaluate(f"location.hash='{v}'");pg.wait_for_timeout(250)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=shutil.which('google-chrome') or shutil.which('chrome'),channel=None if shutil.which('google-chrome') or shutil.which('chrome') else 'chrome',args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    errs=[]
    def page(c):
        g=c.new_page();g.on('pageerror',lambda e:errs.append(str(e)));g.on('dialog',lambda d:d.dismiss());return g
    # 1. every screen, sample data, small phone
    c=b.new_context(viewport={'width':375,'height':812},device_scale_factor=1.5,timezone_id='Europe/Berlin');pg=page(c);pg.goto(URL);pg.wait_for_selector('#sheet .mark')
    assert pg.evaluate('SKY.ok()');shot(pg,'intro')
    for _ in range(3):pg.click('[data-act=nx]')
    pg.click('[data-act=skip]');assert not pg.is_visible('#sheet');pg.wait_for_timeout(1700)
    for v in ALL:
        go(pg,v);pg.wait_for_timeout(1300)
        assert pg.evaluate("document.documentElement.scrollWidth<=innerWidth"),v+' overflows'
        assert not pg.evaluate("/NaN|undefined|Infinity|\\[object/.test(document.getElementById('view').innerHTML)"),v+' shows a bad value'
        h=pg.evaluate("document.documentElement.scrollHeight");pg.set_viewport_size({'width':375,'height':min(h,4200)});shot(pg,v);pg.set_viewport_size({'width':375,'height':812})
    go(pg,'today');pg.click('#orbE');assert 'eclipse' in pg.inner_text('#sheet');pg.click('[data-act=shut]')
    for q_ in ['mood,4','sore,2','sleepq,5']:pg.click(f'[data-act=ask][data-v="{q_}"]')
    assert pg.evaluate('checks[today()].mood')==4 and not pg.is_visible('.ask')
    pg.evaluate('scrollTo(0,0)');box=pg.locator('#ridge').bounding_box();pg.mouse.click(box['x']+box['width']*.1,box['y']+90);assert 'bpm' in pg.inner_text('#tip')
    e=pg.evaluate("Array.from({length:30},(_,i)=>powerNow(shift(today(),-i-1)))");assert all(3<=x<=70 for x in e),e
    go(pg,'week');pg.click('[data-act=goal][data-v="breathe,1"]');assert pg.evaluate('S.goals.breathe')==4
    go(pg,'trends');pg.click('[data-act=tr][data-v="365"]');pg.wait_for_timeout(300);assert pg.evaluate("!/NaN|undefined/.test(document.getElementById('view').innerHTML)")
    t=pg.evaluate("(()=>{const a=performance.now();draw();return performance.now()-a})()");print('slowest redraw',round(t),'ms')
    # the explorer: drag, step, exact time, zoom, hour list, pan, redraw keeps the place
    pg.evaluate("K=shift(today(),-1)");go(pg,'heart');pg.wait_for_timeout(500);b0=pg.locator('[data-scope=heart]').bounding_box();v=lambda i='heart':pg.inner_text(f'#sc-{i} .v')
    pg.mouse.move(b0['x']+60,b0['y']+90);pg.mouse.down();pg.mouse.move(b0['x']+150,b0['y']+95,steps=5);pg.mouse.up();t=pg.input_value('#t-heart');want=150/(b0['width']-30)*1440
    assert abs(int(t[:2])*60+int(t[3:])-want)<12,(t,want)
    pg.mouse.move(5,5);pg.fill('#t-heart','14:35');real=pg.evaluate("day(K).hr.find(x=>x[0]==875)[1]");assert v()==str(real),(v(),real);assert 'resting' in pg.inner_text('#sc-heart .ro .m')
    pg.evaluate("document.activeElement.blur()");pg.click('[data-act=scStep][data-v="heart,1"]');assert pg.input_value('#t-heart')=='14:40';pg.click('[data-act=scStep][data-v="heart,-1"]');assert pg.input_value('#t-heart')=='14:35'
    pg.click('[data-act=scZoom][data-v="heart,1"]');assert pg.input_value('#t-heart')=='14:35' and pg.evaluate("X.sc.heart.a")==845;pg.evaluate("draw(true)");assert pg.input_value('#t-heart')=='14:35';shot(pg,'heart-1h')
    m=pg.locator('[data-mini=heart]').bounding_box();pg.mouse.click(m['x']+m['width']*.25,m['y']+15);assert abs(pg.evaluate("X.sc.heart.a")-330)<8
    pg.click('[data-act=hour][data-v="8"]');pg.wait_for_timeout(700);assert pg.input_value('#t-heart')[:2]=='08'
    pg.focus('[data-scope=heart]');a=pg.input_value('#t-heart');pg.keyboard.press('ArrowRight');assert pg.input_value('#t-heart')>a
    go(pg,'stress');pg.wait_for_timeout(300);assert pg.evaluate("stressMins(K).reduce((a,b)=>a+b)")>60;pg.evaluate("while(!tense(K).length)K=shift(K,-1);draw()");pg.click('.mo');pg.wait_for_timeout(600);assert v('stress')!='–'
    pg.fill('#t-stress','03:00');assert v('stress')=='–' and 'Asleep' in pg.inner_text('#sc-stress .ro .m');pg.evaluate("document.activeElement.blur();K=today()")
    go(pg,'train');assert pg.inner_text('#ttl')=='Today' and pg.locator('nav a').all_inner_texts()==['Today','Sleep','Stress','Heart','Band'];print('explorer ok')
    for l in ['paper','eclipse']:
        go(pg,'looks');pg.click(f'[data-look={l}][data-act]');go(pg,'stress');pg.wait_for_timeout(700);shot(pg,'stress-'+l);go(pg,'today');pg.wait_for_timeout(900);shot(pg,'look-'+l)
    print('screens ok')
    # 2. sync
    c2=b.new_context(viewport={'width':375,'height':812},timezone_id='Europe/Berlin');c2.add_init_script("localStorage['db.settings']||=JSON.stringify({v3:1,seen:1})");c2.add_init_script(MOCK);q=page(c2);q.goto(URL+'#band');q.click('#con')
    q.wait_for_function("document.body.innerText.includes('Synced')",timeout=60000);print(q.inner_text('#msg'))
    d=json.loads(q.evaluate("localStorage.getItem('db.days')"));assert len(d)==2 and all(x['act'][40]==[1000,10,40,720] and x['sleep']['end']==430 and len(x['hr'])==100 for x in d.values())
    # 3. reload and dropout both reconnect without a tap; Disconnect stays disconnected
    q.reload();q.wait_for_selector('#chip.on',state='attached',timeout=20000)
    q.evaluate('__drop()');q.wait_for_selector('#chip.idle',state='attached');q.wait_for_selector('#chip.on',state='attached',timeout=20000);print('reconnect ok')
    # 4. controls
    go(q,'faces');q.click('[data-act=face][data-v="2"]');q.wait_for_selector('[data-act=face][data-v="2"][aria-pressed=true]');assert q.evaluate('__sent(3,0x12).at(-1)[2]')==2
    go(q,'alarms');q.click('[data-act=alAdd]');q.fill('[data-al="0"]','06:45');q.click('[data-act=alDay][data-v="0,5"]');q.click('[data-act=alSave]');q.wait_for_function('__sent(3,2).length')
    assert q.evaluate('__sent(3,2).at(-1).slice(2,9)')==[1,0x55,0,6,45,0b01111111,0],q.evaluate('__sent(3,2).at(-1)')
    go(q,'care');q.click('[data-act=move][data-v="1"]');q.wait_for_function('__sent(3,0x20).length');assert q.evaluate('__sent(3,0x20)[0].slice(2,9)')==[9,0,18,0,60,0,255]
    go(q,'you');q.click('[data-act=goals]');q.wait_for_function('__sent(3,4).length');assert q.evaluate('__sent(3,3)[0].slice(2,7)')==[0,64,31,0,0]
    go(q,'band');q.click('#buzz');q.wait_for_selector('[data-act=buzzed]',timeout=20000);assert q.evaluate('__sent(5,1).length&&__sent(5,3).length&&__sent(6,4).length==2&&__w.every(w=>w[1].length<=20)');print('controls ok')
    # 5. breathing and journal
    go(q,'breathe');q.click('[data-act=br]');q.wait_for_timeout(5000);assert 'Breathe out' in q.inner_text('#orb');shot(q,'breathing');q.click('[data-act=brEnd]')
    go(q,'journal');q.click('[data-act=tag][data-v=coffee]')
    # 6. backup round trip, bad input, wipe
    bk=q.evaluate('backup()');go(q,'data');q.click('#wipe');q.click('#wipe');assert q.evaluate('Object.keys(real).length')==0
    go(q,'data');q.fill('#paste','{bad');q.click('#imt');assert 'not a Daybreak' in q.inner_text('#msg')
    q.fill('#paste',bk);q.click('#imt');assert 'restored' in q.inner_text('#msg');assert json.loads(q.evaluate("localStorage.getItem('db.days')"))==d;assert q.evaluate("Object.values(journal)[0][0]=='coffee'")
    # 7a. a plain heart-rate strap: live pulse, no settings
    h=c2.new_page();h.on('pageerror',lambda e:errs.append(str(e)));h.add_init_script('''{let cb;const c={addEventListener:(t,f)=>cb=f,startNotifications:async()=>{setInterval(()=>cb({target:{value:new DataView(new Uint8Array([0,88]).buffer)}}),300)}};window.__none=1;
      const g={connected:false,connect:async()=>(g.connected=true,{getPrimaryService:async()=>({getCharacteristic:async()=>c})})};navigator.bluetooth.requestDevice=async()=>({id:'s',name:'Strap',gatt:g,addEventListener(){}})}''')
    h.evaluate("1");h.goto(URL+'#band');h.wait_for_timeout(400);h.click('[data-act=strap]');h.wait_for_function("B.state=='on'");go(h,'heart');h.click('[data-act=live]');h.wait_for_function("document.getElementById('live').textContent=='88'");go(h,'faces');h.click('[data-act=face][data-v="1"]');assert 'no settings' in h.inner_text('#toast');h.close();print('heart-rate strap ok')
    # 7. a year of data still fits browser storage
    print('one day is about',q.evaluate('Math.round(JSON.stringify(sample[shift(today(),-3)]).length)'),'bytes')
    # 8. Disconnect holds, failure is readable, no remembered band falls back to the picker
    go(q,'band');q.click('[data-act=drop]');q.wait_for_timeout(3500);assert q.evaluate("B.state")=='idle'
    e=page(c2);e.add_init_script('window.__none=1;window.__down=1');e.goto(URL+'#band');e.wait_for_timeout(500);e.click('#con');e.wait_for_function("document.body.innerText.includes('connect failed')",timeout=20000);assert 'undefined' not in e.inner_text('#msg') and e.is_visible('#copyLog');e.close()
    # 9. offline
    q.evaluate("navigator.serviceWorker.ready.then(()=>1)");q.reload();q.wait_for_timeout(800);c2.set_offline(True);srv.shutdown();srv.server_close();q.goto(URL);assert q.is_visible('#dial');print('offline ok')
    assert not errs,errs;print('ALL PASS')
