// ---------- running the app ----------
const X={w:load('db.active',null),b:null,msg:''}; // active workout, active breathing session
const NAV={today:['Today','clock'],sleep:['Sleep','moon'],heart:['Heart','pulse'],train:['Train','run'],band:['Band','band']};
const SUB={recovery:['Recovery','today'],move:['Activity','today'],week:['Weekly plan','today'],trends:['Trends','today'],breathe:['Breathe','today'],journal:['Journal','today'],report:['Report','today'],faces:['Watch faces','band'],alarms:['Alarms','band'],wrist:['Wrist','band'],care:['Reminders','band'],looks:['Look','band'],cards:['Today cards','band'],you:['You','band'],data:['Data and backup','band']};
let toastT;const toast=t=>{const n=$('toast');n.textContent=t;n.style.opacity=1;clearTimeout(toastT);toastT=setTimeout(()=>n.style.opacity=0,2800)};
// draw(true): something changed in the background, so keep the current screen still and never wipe a field in use.
function draw(quiet){fresh();document.documentElement.dataset.look=S.look;$('app').className='app'+(S.tight?' tight':'')+(S.motion?'':' still')+(SUB[V]?' sub':'');
  const c=$('chip');c.className=B.state;c.innerHTML='<i></i>'+(B.state=='on'?(B.info.bat!=null?B.info.bat+'%':'On'):B.state=='busy'?'Syncing':'Band');c.hidden=V=='band';
  if(quiet===true&&/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName))return;
  if(quiet===true&&(X.b&&V=='breathe'||X.w&&V=='train'))return;
  const id=V+K+span,same=built==id;if(same)$('app').classList.add('still');
  $('view').innerHTML=views[V]();if(!same){$('view').style.animation='none';void $('view').offsetWidth;$('view').style.animation=''}built=id;
  const sub=SUB[V],dated=/^(today|sleep|heart|report|journal|recovery|move)$/.test(V);$('ttl').textContent=sub?sub[0]:V=='today'&&K!=today()?dl(K):NAV[V][0];$('sub').textContent=dated&&!(V=='today'&&K!=today())?dl(K):'';
  $('back').hidden=!sub;$('prev').hidden=$('next').hidden=!dated;$('next').disabled=K>=today();$('note').hidden=isReal()||V=='band'||sub?.[1]=='band';
  $('nav').innerHTML=Object.entries(NAV).map(([k,[t,p]])=>`<a href="#${k}" ${k==(sub?sub[1]:V)?'aria-current="page"':''}>${ic(p)}${t}</a>`).join('');
  SKY.aim();if(!same)countUp();$('app').dataset.v=V;document.querySelector('meta[name=theme-color]').content=getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();if(X.w)wkShow()}
const go=()=>{const h=location.hash.slice(1);const was=V;V=views[h]?h:'today';if(was!=V){X.msg='';listen('live',false);if(was=='breathe')brStop()}if(V=='journal'&&K>today())K=today();scrollTo(0,0);draw()};
const countUp=()=>{if(!S.motion||matchMedia('(prefers-reduced-motion:reduce)').matches)return;const n=[...$('view').querySelectorAll('[data-up]')].filter(e=>+e.dataset.up>0),t0=performance.now();const f=t=>{const p=clamp((t-t0)/900,0,1),q=1-(1-p)**3;n.forEach(e=>e.textContent=Math.round(e.dataset.up*q));if(p<1)requestAnimationFrame(f)};if(n.length)f(t0)};
const copy=async(t,b)=>{const o=b.textContent;try{await navigator.clipboard.writeText(t);b.textContent='Copied';return true}catch{b.textContent='Copy was blocked';return false}finally{setTimeout(()=>b.textContent=o,1600)}};
const setS=()=>{save('db.settings',S);draw()};
const backup=()=>JSON.stringify({app:'daybreak',settings:S,days:real,journal,workouts,checks,breaths});
const fin=Number.isFinite,okDay=d=>d&&(!d.act||d.act.length==96&&d.act.every(x=>x.length==4&&x.every(fin)))&&(!d.hr||d.hr.every(x=>x.length==2&&x.every(fin)))&&(!d.sleep||fin(d.sleep.end)&&d.sleep.items.every(x=>x.length==2&&x.every(fin)));
const isKey=k=>/^\d{4}-\d\d-\d\d$/.test(k),okWork=w=>w&&TYPES[w.type]&&[w.start,w.sec,w.kcal].every(fin)&&(!w.avg||fin(w.avg));
const restore=t=>{try{const j=JSON.parse(t);if(j.app!='daybreak'||!j.days||typeof j.days!='object')throw 0;for(const[k,d]of Object.entries(j.days))if(isKey(k)&&okDay(d))real[k]=d;
  for(const[k,a]of Object.entries(j.journal||{}))if(isKey(k)&&Array.isArray(a))journal[k]=a.filter(x=>TAGS[x]);for(const[k,c]of Object.entries(j.checks||{}))if(isKey(k)&&ASK.every(([q])=>c?.[q]>=1&&c[q]<=5))checks[k]={mood:+c.mood,sore:+c.sore,sleepq:+c.sleepq};breaths=[...new Set([...breaths,...(Array.isArray(j.breaths)?j.breaths:[]).filter(fin)])];save('db.check',checks);save('db.breaths',breaths);const have=new Set(workouts.map(w=>w.start));for(const w of j.workouts||[])if(okWork(w)&&!have.has(w.start))workouts.push(w);workouts.sort((a,b)=>b.start-a.start);
  save('db.days',real);save('db.journal',journal);save('db.workouts',workouts);X.msg='Backup restored.'}catch{X.msg='That is not a Daybreak backup.'}document.activeElement?.blur();draw()};

// ---------- workouts ----------
let lock=null;const awake=async on=>{try{if(on)lock=await navigator.wakeLock?.request('screen');else{await lock?.release();lock=null}}catch{}};
const wkStart=t=>{X.w={type:t,start:Date.now(),z:[0,0,0,0,0],n:0,s:0,max:0,k:0,last:0,s0:null,steps:0};save('db.active',X.w);listen('wk',true);awake(true);draw()};
const wkHear=r=>{const w=X.w;if(!w)return;if(w.s0==null||r.steps<w.s0)w.s0=r.steps-w.steps;w.steps=r.steps-w.s0;const dt=w.last?Math.min(15,(r.t-w.last)/1000):0;w.last=r.t;
  if(r.bpm){w.bpm=r.bpm;w.n+=dt||1;w.s+=r.bpm*(dt||1);w.max=Math.max(w.max,r.bpm);const q=zone(r.bpm);if(q>=0)w.z[q]+=dt;w.k+=burn(r.bpm,dt/60,w.type);w.kt=(w.kt||0)+dt}else w.bpm=0;if(!(++w.c%6))save('db.active',w);w.c||=1;wkShow();if($('wkZones'))$('wkZones').innerHTML=zoneRows(w.z.map(x=>x/60))};
const wkSec=()=>(Date.now()-X.w.start)/1000,wkKcal=()=>X.w.k+burn(0,Math.max(0,wkSec()-(X.w.kt||0))/60,X.w.type);
const wkShow=()=>{const w=X.w;if(!w||!$('wkT'))return;$('wkT').textContent=hms(wkSec());$('wkH').textContent=w.bpm||'–';const q=w.bpm?zone(w.bpm):-1;$('wkZ').textContent=B.state!='on'?'Band not connected: timing only':w.bpm?(q<0?'Resting':ZN[q]+' zone'):'Waiting for a reading. Open the heart-rate screen on the band.';$('wkK').textContent=num(wkKcal());$('wkS').textContent=w.last?num(w.steps):'–'};
const wkEnd=keep=>{const w=X.w;if(keep){workouts.unshift({type:w.type,start:w.start,sec:Math.round(wkSec()),avg:w.n?Math.round(w.s/w.n):0,max:w.max,kcal:Math.round(wkKcal()),steps:w.steps,z:w.z.map(Math.round)});save('db.workouts',workouts)}X.w=null;try{localStorage.removeItem('db.active')}catch{}listen('wk',false);awake(false);toast(keep?'Workout saved':'Workout discarded');draw()};

// ---------- breathing ----------
const brStart=()=>{const n=S.breath||3;X.b={end:Date.now()+n*6e4,t0:Date.now(),hr:[]};listen('br',true);awake(true);draw();brTick()};
const brTick=()=>{const b=X.b;if(!b||!$('orb'))return;const e=(Date.now()-b.t0)/1000,left=(b.end-Date.now())/1000,p=e%10;if(left<=0){breaths.push(b.t0);save('db.breaths',breaths);const a=b.hr.slice(0,8),z=b.hr.slice(-8);brStop();draw();if(a.length>3&&z.length>3)$('brH').textContent=`Pulse went from ${num(avg(a))} to ${num(avg(z))} bpm`;else toast('Well done');return}
  const inh=p<4;if(b.inh!==inh){b.inh=inh;const o=$('orb');o.style.transitionDuration=inh?'4s':'6s';o.style.transform=inh?'scale(1)':'scale(.6)';o.textContent=inh?'Breathe in':'Breathe out'}$('brT').textContent=hms(Math.ceil(left));$('brH').textContent=b.bpm?b.bpm+' bpm':'';setTimeout(brTick,200)};
const brStop=()=>{if(!X.b)return;X.b=null;listen('br',false);if(!X.w)awake(false)};
B.hear.push(wkHear,r=>{if(X.b&&r.bpm){X.b.hr.push(r.bpm);X.b.bpm=r.bpm}},r=>{if($('live')&&B.need.has('live')){$('live').textContent=r.bpm||'–';$('live').className=r.bpm?'beat':'';$('liveMsg').textContent=r.bpm?'Live from your band':'No reading yet. Open the heart-rate screen on the band.'}});

// ---------- touch ----------
const read=(e,svg)=>{const r=svg.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;let m=(Math.atan2(y,x)*180/Math.PI+90+360)%360*4;const d=day(K),h=(d.hr||[]).reduce((b,c)=>Math.abs(c[0]-m)<Math.abs((b?.[0]??1e9)-m)?c:b,null),q=d.act?.[m/15|0],s=slp(K);let st='';if(s)for(const off of[m,m-1440]){let t=s.start;for(const[a,n]of s.items){if(off>=t&&off<t+n)st=['','awake','light sleep','deep sleep'][a];t+=n}}
  $('hand').setAttribute('d','M'+pol(56,m)+'L'+pol(160,m));$('c1').textContent=h&&Math.abs(h[0]-m)<15?h[1]:'–';$('c2').textContent='bpm at '+clock(m);tip([st,q&&q[0]?num(q[0])+' steps':''].filter(Boolean).join(', '),e)};
let tipT;const tip=(t,e)=>{const n=$('tip');if(!t){n.style.opacity=0;return}n.textContent=t;n.style.opacity=1;const w=n.offsetWidth;n.style.left=clamp(e.clientX-w/2,8,innerWidth-w-8)+'px';n.style.top=Math.max(8,e.clientY-52)+'px';clearTimeout(tipT);tipT=setTimeout(()=>n.style.opacity=0,2200)};
document.addEventListener('pointermove',e=>{const d=e.target.closest?.('#dial');if(d)return read(e,d);const g=e.target.closest?.('#ridge');if(g)return peek(e,g);const t=e.target.closest?.('[data-tip]');if(t)tip(t.dataset.tip,e)});
// The ridge spans midnight to midnight, so a tap's x position is a time.
const peek=(e,n)=>{const b=n.getBoundingClientRect(),m=clamp((e.clientX-b.left)/b.width,0,1)*1440,h=(day(K).hr||[]).filter(x=>Math.abs(x[0]-m)<20),s=(day(K).act||[])[Math.min(95,m/15|0)]?.[0];tip(clock(m)+(h.length?', '+num(avg(h.map(x=>x[1])))+' bpm':', no reading')+(s?', '+num(s)+' steps':''),e)};
const ctl=(k,v)=>{S.ctl[k]=+v;setS()};
const sheet=h=>{const n=$('sheet');n.innerHTML=h?`<div class="in">${h}</div>`:'';n.hidden=!h;if(h)n.querySelector('button.go')?.focus({preventScroll:true})};
const intro=(i=0)=>{X.i=i;const bt=!!navigator.bluetooth,ios=/iPhone|iPad/.test(navigator.userAgent);sheet([
 `<div class="mark"></div><h2>Your band, as a living sky</h2><p>Daybreak reads your fitness band over Bluetooth and turns it into sleep, recovery and energy you can understand at a glance.</p><p class="m">Free, no account. Your data never leaves this browser.</p>`,
 `<h2>${bt?'This browser is ready':ios?'You need the Bluefy browser':'This browser can’t use Bluetooth'}</h2><p>${bt?'It can talk to your band directly.':ios?'Safari and Chrome on iPhone have no Bluetooth for websites. Install the free Bluefy app from the App Store, then open this address in it.':'Use Chrome or Edge on Android, Windows or Mac, or Bluefy on iPhone.'}</p>${bt?'':'<button id="copyUrl">Copy this address</button>'}<p class="m">Works with ID115-family bands that used the VeryFitPro app. Other heart-rate straps give live pulse only.</p>`,
 `<h2>A little about you</h2><p class="m">Calories, heart zones and load depend on these.</p>${[['age','Age',14,99],['weight','Weight, kg',30,250],['height','Height, cm',120,230]].map(num1).join('')}<label class="f">Formula for<select id="s-sex"><option value="m" ${S.sex=='m'?'selected':''}>Men</option><option value="f" ${S.sex=='f'?'selected':''}>Women</option></select></label>`,
 `<h2>Before you connect</h2><ul><li>Close the band’s old app, and turn off Bluetooth on any other phone that uses it.</li><li>On iPhone, forget the band under Settings, Bluetooth.</li><li>Wake the band and keep it close.</li></ul><p class="m">Until you sync, Daybreak shows sample data.</p>`][i]+`<div class="nx"><div class="pg">${[0,1,2,3].map(j=>`<i class="${j==i?'on':''}"></i>`).join('')}</div>${i<3?'<button data-act="skip">Skip</button><button class="go" data-act="nx">Next</button>':'<button data-act="skip">Look around</button><button class="go" data-act="begin">Connect</button>'}</div>`)};
const seen=()=>{S.seen=1;save('db.settings',S);sheet('');draw()};
const ACT={
 nx:()=>intro(X.i+1),skip:seen,begin:()=>{seen();location.hash='band';return connect(false)},shut:()=>sheet(''),strap:()=>connectHR(),
 legend:()=>sheet(`<h2>Reading your sky</h2><div class="lg"><p><b>The eclipse</b> is your energy. The brighter and fuller its ring of light, the more you have left.</p><p><b>The stars</b> are last night’s sleep. A long night fills the sky.</p><p><b>The mountains</b> are your heart rate from midnight to now, with yesterday’s behind them. Tap a peak to read it.</p><p><b>The colours</b> follow the real time of day in the Living sky theme.</p></div><button class="go" data-act="shut">Got it</button>`),
 ask:v=>{const[q,n]=v.split(',');X.ask={...X.ask,[q]:+n};if(ASK.every(([a])=>X.ask[a])){checks[today()]=X.ask;X.ask=null;save('db.check',checks);toast('Added to today’s energy')}draw()},uncheck:()=>{delete checks[K];save('db.check',checks);draw()},
 goal:v=>{const[g,n]=v.split(',');S.goals[g]=clamp(S.goals[g]+ +n,0,GOALS[g][1]);setS()},tr:v=>{X.tr=+v;draw()},
 day:v=>{K=v;draw()},calDay:v=>{K=v;location.hash='today'},span:v=>{span=+v;draw()},look:v=>{S.look=v;setS()},mv:v=>{const[i,n]=v.split(',').map(Number);[S.order[i],S.order[i+n]]=[S.order[i+n],S.order[i]];setS()},
 live:()=>{if(B.state!='on')return toast('Connect your band first');listen('live',!B.need.has('live'));draw()},drop,buzzed:v=>{note('buzz worked: '+v);B.asked=false;draw();toast(v=='yes'?'Good':'Copy the sync log under Data and backup, and report it on GitHub')},
 face:async v=>{if(await push('Face '+v,3,0x12,+v)){S.face=+v;setS()}},vert:async v=>{if(await push('Orientation',3,0x2b,+v))ctl('vert',v)},raise:async v=>{if(await push('Raise to wake',3,0x28,+v?0xaa:0x55,5))ctl('raise',v)},auto:async v=>{if(await push('Automatic heart rate',3,0x25,+v?0x88:0x55))ctl('auto',v)},hand:async v=>{if(await push('Wrist',3,0x22,+v))ctl('hand',v)},
 mi:v=>ctl('mi',v),move:v=>{const c=S.ctl,i=c.mi??60;return push('Move reminder',3,0x20,c.ms??9,0,c.me??18,0,i&255,i>>8,+v?0xff:0,0)},quiet:v=>push('Do not disturb',3,0x29,+v?0xaa:0x55,S.ctl.qs??23,0,S.ctl.qe??7,0),
 goals:async()=>{if(await push('Step goal',3,3,0,S.steps&255,S.steps>>8&255,S.steps>>16,0,0,0))await push('Sleep goal',3,4,S.sleep|0,S.sleep%1*60)},
 alAdd:()=>{S.alarms.push({h:7,m:0,days:0b00111110,on:true});setS()},alDel:v=>{S.alarms.splice(+v,1);setS()},alDay:v=>{const[i,j]=v.split(',').map(Number);S.alarms[i].days^=1<<j+1;setS()},alSave:()=>{if(!ctlOK())return;if(S.alarms.some(a=>a.on&&!(a.days&254)))return toast('Pick at least one day for each alarm');return setAlarms()},
 tag:v=>{const a=journal[K]||=[];a.includes(v)?a.splice(a.indexOf(v),1):a.push(v);save('db.journal',journal);draw()},noTag:()=>{journal[K]=[];save('db.journal',journal);draw()},
 wk:wkStart,wkEnd:()=>wkEnd(true),wkDrop:(v,b)=>{if(b.dataset.sure)return wkEnd(false);b.dataset.sure=1;b.textContent='Tap again to discard'},br:brStart,brEnd:()=>{brStop();draw()},brMin:v=>{S.breath=+v;setS()}};
document.addEventListener('click',async e=>{const d=e.target.closest('#dial');if(d)return read(e,d);const g=e.target.closest('#ridge');if(g)return peek(e,g);const q=e.target.closest('[data-tip]');if(q)return tip(q.dataset.tip,e);const b=e.target.closest('button');if(!b)return;
  if(b.dataset.act)return ACT[b.dataset.act](b.dataset.v,b);
  switch(b.id){case'back':location.hash=SUB[V][1];return;case'prev':K=shift(K,-1);return draw();case'next':K=shift(K,1);return draw();
   case'con':B.manual=false;if(B.dev&&(B.state=='on'||S.band))return sync().catch(failed);return connect(false);case'any':return connect(true);case'buzz':return buzz();
   case'copyLog':return copy(B.log.join('\n'),b);case'copyRep':{const r=report();return copy((isReal()?'':'(Sample data)\n')+r.head+'\n'+dl(r.ks[0])+' to '+dl(r.ks.at(-1))+'\n\n'+r.f.map(x=>'- '+x).join('\n'),b)}case'print':return print();case'copyUrl':return copy(location.href.split('#')[0],b);
   case'cpb':if(await copy(backup(),b)){S.backup=Date.now();save('db.settings',S)}return;case'imt':return restore($('paste').value);case'imp':return $('file').click();
   case'exp':{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([backup()],{type:'application/json'}));a.download='daybreak-backup.json';a.click();return}
   case'wipe':if(b.dataset.sure){real={};journal={};workouts=[];checks={};breaths=[];save('db.check',checks);save('db.breaths',breaths);save('db.days',real);save('db.journal',journal);save('db.workouts',workouts);K=today();return draw()}b.dataset.sure=1;b.textContent='Tap again to delete everything';return}});
document.addEventListener('change',async e=>{const t=e.target,a=t.dataset;if(t.id=='file')return t.files[0]&&restore(await t.files[0].text());
  if(a.card){S.hide=t.checked?S.hide.filter(x=>x!=a.card):[...S.hide,a.card];return setS()}
  if(a.al){const v=mins(t.value);if(fin(v)){S.alarms[a.al].h=v/60|0;S.alarms[a.al].m=v%60;save('db.settings',S)}return}if(a.alon){S.alarms[a.alon].on=t.checked;return setS()}
  if(t.id.startsWith('h-'))return ctl(t.id.slice(2),t.value);if(!t.id.startsWith('s-'))return;const k=t.id.slice(2);
  if(t.type=='checkbox')S[k]=t.checked;else if(k=='sex')S.sex=t.value;else if(k=='wake'){if(!/^\d\d:\d\d$/.test(t.value))return;S.wake=t.value}else{const v=+t.value;if(t.value===''||!fin(v)){t.value=S[k];return}S[k]=clamp(v,+t.min,+t.max)}setS()});
setInterval(()=>{wkShow();if($('bh')){const n=new Date();$('bh').textContent=p2(n.getHours());$('bm').textContent=p2(n.getMinutes())}},1000);
addEventListener('hashchange',go);let rw=innerWidth;addEventListener('resize',()=>{SKY.size();if(innerWidth!=rw){rw=innerWidth;built='';draw()}});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){again();if(X.w||X.b)awake(true)}});
if(X.w&&(!TYPES[X.w.type]||!fin(X.w.start)))X.w=null;if(X.w)listen('wk',true);
go();again();if(!S.seen&&!isReal())intro();
if(!framed&&location.protocol.startsWith('http')&&navigator.serviceWorker)navigator.serviceWorker.register('sw.js').catch(()=>{});
