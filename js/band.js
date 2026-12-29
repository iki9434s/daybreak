// ---------- band protocol (service 0AF0) ----------
const u16=(b,i)=>b[i]|b[i+1]<<8,u32=(b,i)=>(b[i]|b[i+1]<<8|b[i+2]<<16|b[i+3]<<24)>>>0,hex=b=>[...b].map(x=>x.toString(16).padStart(2,'0')).join(' ');
const headDate=h=>{const y=u16(h,0),m=h[2],d=h[3];if(y<2015||y>2099||m<1||m>12||d<1||d>31)return null;return y+'-'+p2(m)+'-'+p2(d)};
const parse={ // each takes the payloads of one day, returns [date, value] or null
  act(p){if(p.length<3)return null;const k=headDate(p[0]);if(!k)return null;const off=u16(p[0],4)<1440?u16(p[0],4):0,step=p[0][6]||15,a=Array.from({length:96},()=>[0,0,0,0]);let n=0;
    for(const b of p.slice(2))for(let j=0;j+5<=b.length;j+=5,n++){const q=(off+n*step)/15|0;if(q>95)break;a[q][0]+=u16(b,j)>>2&4095;a[q][1]+=u16(b,j+1)>>6&15;a[q][2]+=u16(b,j+2)>>2&1023;a[q][3]+=u16(b,j+3)>>4}
    return[k,a]},
  sleep(p){if(p.length<3)return null;const k=headDate(p[0]);if(!k)return null;const h=p[0],end=h[4]*60+h[5],tot=u16(h,6),n=h[8],it=[];if(h[4]>23||h[5]>59||!tot||tot>1200)return null;
    for(const b of p.slice(2))for(let j=0;j+2<=b.length&&it.length<n;j+=2)if(b[j]>=1&&b[j]<=3&&b[j+1])it.push([b[j],b[j+1]]);const s=sum(it.map(x=>x[1]));return it.length&&Math.abs(s-tot)<=Math.max(20,tot*.1)?[k,{end,items:it}]:null},
  hr(p){if(p.length<3)return null;const k=headDate(p[0]);if(!k)return null;let m=u16(p[0],4);if(m>=1440)m=0;const o=[];
    for(const b of p.slice(2))for(let j=0;j+2<=b.length;j+=2){m+=b[j];if(m>=1440)break;if(b[j+1]>=30&&b[j+1]<=220)o.push([m,b[j+1]])}return o.length?[k,o]:null}};
const B={state:'idle',msg:'',log:[],info:{},live:null};
const note=t=>{B.log.push(new Date().toTimeString().slice(0,8)+' '+t);if(B.log.length>1500)B.log.shift()};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
// Bluefy (iPhone) only accepts full lowercase 128-bit UUID strings; numbers make it fail with a blank error.
const VERSION='3.0.2',uuid=n=>'0000'+n+'-0000-1000-8000-00805f9b34fb',SVC=uuid('0af0');
const why=e=>{if(e==null)return'no details given';if(typeof e!='object')return String(e);const t=[e.name,e.message].filter(Boolean).join(': ');if(t)return t;try{const j=JSON.stringify(e);return j&&j!='{}'?j:'no details given'}catch{return'no details given'}};
const step=async(name,f,ms=15000)=>{note('step: '+name);let t;try{return await Promise.race([f(),new Promise((_,no)=>t=setTimeout(()=>no(new Error('timed out')),ms))])}catch(e){const x=new Error(name+' failed ('+why(e)+')');x.name=e?.name||'Error';throw x}finally{clearTimeout(t)}};
async function send(ch,bytes){note('> '+hex(bytes));const v=new Uint8Array(bytes);if(ch.writeValueWithResponse)try{return await ch.writeValueWithResponse(v)}catch(e){note('write retry: '+why(e));if(!ch.writeValue)throw e}await ch.writeValue(v)}
const cmd=(...b)=>B.q=(B.q||Promise.resolve()).catch(()=>{}).then(()=>ask(...b)); // one command at a time
async function ask(...b){let done;const got=new Promise(r=>done=r);B.want=v=>v[0]==b[0]&&v[1]==b[1]&&done(v);await send(B.w,b.concat(Array(20-b.length).fill(0)));const v=await Promise.race([got,wait(2500)]);B.want=null;return v}
async function pull(k){const days=[];let cur=null,done,last=Date.now(),end=false;B.health=v=>{last=Date.now();if(v[0]!=8)return;if(v[1]==0xee){end=true;return}if(v[1]!=k)return;if(v[2]==1||!cur)days.push(cur=[]);cur.push(v.slice(4,4+Math.min(v[3]||0,v.length-4)))};
  await send(B.hw,[8,k,1,0,0]);while(!end&&Date.now()-last<3000)await wait(40);B.health=null;return days}
async function connect(any){
  if(!navigator.bluetooth){B.msg=framed?'This preview can’t use Bluetooth. Open the downloaded file in Chrome, as described below.':/iPhone|iPad/.test(navigator.userAgent)?'Safari can’t reach the band. Open this page in the free Bluefy browser instead.':'This browser has no Web Bluetooth. Use Chrome on Android or a computer, or Bluefy on iPhone.';return draw()}
  B.kind='';B.log=[];note('Daybreak '+VERSION+', '+navigator.userAgent);B.ready=false;
  const pick=o=>navigator.bluetooth.requestDevice(o);
  try{
    try{B.dev=await pick(any?{acceptAllDevices:true,optionalServices:[SVC]}:{filters:[{services:[SVC]},{namePrefix:'ID'}],optionalServices:[SVC]})}
    catch(e){note('picker: '+why(e));if(any||e?.name||e?.message)throw e;B.dev=await pick({filters:[{namePrefix:'ID'}],optionalServices:[SVC]})}
    note('chosen: '+(B.dev.name||'unnamed'));hook();
    await sync()}
  catch(e){failed(e)}}
const hook=()=>{B.manual=false;S.band={id:B.dev.id||'',name:B.dev.name||'',kind:B.kind||''};save('db.settings',S);if(B.dev._hooked)return;B.dev._hooked=true;
  B.dev.addEventListener?.('gattserverdisconnected',()=>{B.ready=false;note('disconnected');if(B.state=='busy')return;B.state='idle';B.msg=B.manual?'Disconnected. Another phone can use the band now.':'Connection lost.';draw(true);if(!B.manual)setTimeout(()=>again(),2500)})};
// Reconnect without the picker: after a dropout, when the page returns to view, or after a reload.
async function again(){if(B.state!='idle'||B.manual||!S.band||!navigator.bluetooth||document.hidden||B.reviving)return;B.reviving=true;
  try{if(!B.dev){if(!navigator.bluetooth.getDevices){note('no remembered bands in this browser');return}const l=await step('remembered bands',()=>navigator.bluetooth.getDevices(),5000);note('remembered: '+l.length);B.dev=l.find(d=>d.id==S.band.id)||l.find(d=>d.name==S.band.name);if(!B.dev)return;B.kind=S.band.kind||'';hook()}
    B.ready=false;await sync(3)}
  catch(e){note('reconnect: '+why(e));B.state=B.ready&&B.dev?.gatt?.connected?'on':'idle';B.msg='Band not reachable. Keep it close and tap Reconnect.'}finally{B.reviving=false;draw(true)}}
const drop=()=>{B.manual=true;B.state='idle';B.ready=false;B.msg='Disconnected. Another phone can use the band now.';try{B.dev?.gatt.disconnect()}catch{}draw(true)};
const failed=e=>{note('error: '+why(e));B.state=B.ready&&B.dev?.gatt?.connected?'on':'idle';const none=/NotFound|cancel/i.test(why(e))&&!/failed/.test(why(e));B.err=!none;
  B.msg=none?'No band chosen. If it wasn’t in the list, open iPhone Settings, Bluetooth, tap the i next to the band and choose Forget This Device. Also turn off Bluetooth on any other phone that uses it.':'Could not finish: '+why(e)+'. Copy the sync log and report it on GitHub.';draw(true)};
const say=t=>{B.msg=t;draw(true)};
// Any strap or band that broadcasts the standard Heart Rate service: live pulse only, no history.
const HRS=uuid('180d'),HRM=uuid('2a37');
async function connectHR(){if(!navigator.bluetooth)return connect(false);B.log=[];note('Daybreak '+VERSION+' heart-rate sensor, '+navigator.userAgent);
  try{B.dev=await navigator.bluetooth.requestDevice({filters:[{services:[HRS]}],optionalServices:[HRS]});B.kind='hr';B.ready=false;note('chosen: '+(B.dev.name||'unnamed'));hook();await openHR()}catch(e){failed(e)}}
async function openHR(){B.err=false;B.state='busy';say('Connecting…');const g=await step('connect',()=>B.dev.gatt.connect()),v=await step('find heart-rate service',()=>g.getPrimaryService(HRS)),c=await step('open heart rate',()=>v.getCharacteristic(HRM));B.ch=[c];
  c.addEventListener('characteristicvaluechanged',e=>{const d=e.target?.value||c.value;if(!d)return;const b=d.getUint8(0)&1?d.getUint16(1,true):d.getUint8(1);B.now={t:Date.now(),bpm:b>=30&&b<=230?b:0,steps:0};B.hear.forEach(f=>f(B.now))});
  await step('listen',()=>c.startNotifications());B.ready=true;B.state='on';B.info={};say('Connected. Live pulse works in workouts, breathing and Heart. This sensor has no history to sync.')}
async function sync(tries=3){
  if(B.kind=='hr')return openHR();
  B.err=false;B.state='busy';say('Connecting…');
  if(!B.ready||!B.dev.gatt.connected){let g,s;
    for(let t=1;;t++)try{g=await step('connect',()=>B.dev.gatt.connect());s=await step('find band service',()=>g.getPrimaryService(SVC));break}catch(e){note(why(e));if(t>=tries)throw e;say('Connecting, try '+(t+1)+' of '+tries+'…');try{B.dev.gatt.disconnect()}catch{}await wait(800)}
    const ch=id=>step('open channel '+id,()=>s.getCharacteristic(uuid(id)));
    B.w=await ch('0af6');B.hw=await ch('0af1');
    B.ch=[];for(const id of['0af7','0af2']){const c=await ch(id);B.ch.push(c);c.addEventListener('characteristicvaluechanged',e=>{const d=e.target?.value||c.value;if(!d)return;const v=[...new Uint8Array(d.buffer||d,d.byteOffset||0,d.byteLength)];note('< '+hex(v));B.want?.(v);B.health?.(v)});await step('listen on '+id,()=>c.startNotifications())}
    B.ready=true}
  const i=await step('read band info',()=>cmd(2,1));if(!i)note('no reply to band info');if(i){B.info.fw=i[4];B.info.id=u16(i,2);B.info.bat=i[7]}
  const b=await cmd(2,5);if(b&&b[6]<=100&&b[6]){B.info.bat=b[6]}
  const n=new Date();await cmd(3,1,n.getFullYear()&255,n.getFullYear()>>8,n.getMonth()+1,n.getDate(),n.getHours(),n.getMinutes(),n.getSeconds(),(n.getDay()+6)%7);
  const got={act:0,sleep:0,hr:0},names={act:'movement',sleep:'sleep',hr:'heart rate'};let odd=0;
  const next=JSON.parse(JSON.stringify(real));let stop=null;
  try{for(const[kind,now,old]of[['act',3,5],['sleep',4,6],['hr',7,8]])for(const k of[now,old]){say('Reading '+names[kind]+(k==old?' history…':'…'));const seen=new Set;
    for(let t=0;t<(k==old?8:1);t++){let fresh=false;for(const p of await pull(k)){const r=parse[kind](p);if(!r){if(p.length>2)odd++;continue}if(r[0]>today()||seen.has(r[0]))continue;seen.add(r[0]);fresh=true;(next[r[0]]??={})[kind]=r[1];got[kind]++}if(!fresh)break}}}catch(e){stop=e}
  if(sum(Object.values(got))){real=next;S.last=Date.now();save('db.settings',S)}const kept=save('db.days',real);navigator.storage?.persist?.().catch(()=>{});if(stop)throw stop;B.state='on';B.info.when=new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});K=today();
  const total=sum(Object.values(got));say(!total?'Connected, but the band sent no days I could read. Copy the sync log and report it on GitHub.':'Synced: '+Object.keys(got).map(x=>names[x]+' '+got[x]+(got[x]==1?' day':' days')).join(', ')+'.'+(odd?' '+odd+' block(s) could not be decoded; copy the sync log.':'')+(kept?'':' Storage is blocked here, so copy a backup now.'))}
// Live readings: one shared loop, running only while a screen needs it.
B.need=new Set;B.hear=[];
async function poll(){if(B.polling||B.kind=='hr')return;B.polling=true;let miss=0;try{while(B.need.size){if(B.state=='on'){const v=await cmd(2,0xa0).catch(()=>null);if(v&&v.length>=19){miss=0;B.now={t:Date.now(),bpm:v[18]>=30&&v[18]<=220?v[18]:0,steps:u32(v,2),kcal:u32(v,6),m:u32(v,10)};B.hear.forEach(f=>f(B.now))}else miss++}await wait(miss>3?4000:1500)}}finally{B.polling=false}}
const listen=(id,on)=>{on?B.need.add(id):B.need.delete(id);if(on)poll()};
const ctlOK=()=>{if(B.state=='on'&&B.kind!='hr')return true;toast(B.kind=='hr'?'This sensor has no settings to change':'Connect your band first');return false};
async function push(label,...b){if(!ctlOK())return false;let v=null;try{v=await cmd(...b)}catch(e){note(why(e))}note(label+(v?': answered':': no reply'));toast(v?label+' sent to your band':'No reply. Your band may not support this.');return!!v}
const text=s=>[...new TextEncoder().encode(s)];
// Rings like an incoming call, then as a message, then as find-my-band: models differ in which one vibrates.
async function buzz(){if(!ctlOK())return;toast('Buzzing your band…');const n=text('Daybreak');
  try{await cmd(5,1,1,1,0,n.length,...n);await wait(4000);await cmd(5,2,1);await cmd(5,3,1,1,1,n.length,0,4,...n.slice(0,8),...text('Buzz').slice(0,4));await wait(1500);await cmd(6,4,0);await wait(4000);await cmd(6,4,1);B.asked=true;draw(true)}catch(e){failed(e)}}
const setAlarms=async()=>{let ok=true;for(let i=0;i<10;i++){const a=S.alarms[i];if(!a&&i>=(S.sentAlarms||0))break;const v=await cmd(3,2,i+1,a?.on?0x55:0xaa,0,a?.h||0,a?.m||0,a?.on?a.days|1:0,0).catch(()=>null);note('alarm '+(i+1)+(v?': answered':': no reply'));if(!v)ok=false}if(ok)S.sentAlarms=S.alarms.length;save('db.settings',S);toast(ok?'Alarms saved on your band':'No reply. Your band may not support alarms this way.');draw(true)};
