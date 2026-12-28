// ---------- helpers ----------
const $=i=>document.getElementById(i),clamp=(v,a=0,b=100)=>Math.min(b,Math.max(a,v)),avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null,sum=a=>a.reduce((x,y)=>x+y,0);
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),p2=n=>String(n).padStart(2,'0');
const key=d=>d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate()),toDate=k=>{const[a,b,c]=k.split('-').map(Number);return new Date(a,b-1,c,12)},shift=(k,n)=>{const d=toDate(k);d.setDate(d.getDate()+n);return key(d)};
const today=()=>key(new Date()),clock=m=>{m=((Math.round(m)%1440)+1440)%1440;return p2(m/60|0)+':'+p2(m%60)},dur=m=>m==null?'–':(m=Math.round(m),m/60|0)+'h '+p2(m%60)+'m',num=n=>n==null?'–':Math.round(n).toLocaleString('en-GB');
const framed=(()=>{try{return self!==top}catch{return true}})();
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}};

// ---------- settings and data ----------
const CARDS={recovery:'Recovery',vitals:'Your usual range',plan:'Tonight',sleep:'Sleep',heart:'Heart rate',stress:'Stress estimate',activity:'Movement',energy:'Calories'};
const S=Object.assign({look:'midnight',order:Object.keys(CARDS),hide:[],motion:true,tight:false,age:24,weight:70,height:175,sex:'m',steps:8000,sleep:8,wake:'07:00',alarms:[],ctl:{},face:0},load('db.settings',{}));
if(!S.v2){S.look='midnight';S.v2=1}S.order=S.order.filter(c=>CARDS[c]);for(const c in CARDS)if(!S.order.includes(c))S.order.splice(Object.keys(CARDS).indexOf(c),0,c);
let real=load('db.days',{});
let journal=load('db.journal',{}),workouts=load('db.workouts',[]);
const isReal=()=>Object.keys(real).length>0;
// A day: {act:[[steps,activeMin,kcal,metres] x96], hr:[[minute,bpm]], sleep:{end,items:[[stage,min]]}}; stage 1 awake, 2 light, 3 deep. Sleep belongs to the wake-up day.
const sample=(()=>{
  let s=7;const r=()=>(s=(s*16807)%2147483647)/2147483647,out={},now=new Date(),nowM=now.getHours()*60+now.getMinutes();
  for(let i=44;i>=0;i--){
    const k=shift(today(),-i),wd=toDate(k).getDay(),we=wd==0||wd==6,hard=wd==2||wd==5,wake=Math.round((we?520:425)+r()*35),bed=Math.round((we?25:-35)+r()*70-15),items=[];
    let left=wake-bed,c=0;while(left>0){const st=c%5==4?1:c%2?3:2,m=Math.min(left,st==1?3+r()*9|0:st==3?18+r()*(c<6?38:12)|0:28+r()*42|0)||left;items.push([st,m]);left-=m;c++}
    const base=57+Math.sin(i/6)*2+r()*1.5+(hard?0:1),act=[],hr=[];
    for(let q=0;q<96;q++){const m=q*15;let st=0;if(m>wake){const w=(m>wake+30&&m<wake+75)||(m>725&&m<780)||(m>1020&&m<1065);st=w?300+r()*700:r()<.45?r()*160:0;if(hard&&m>=1095&&m<1155)st=1500+r()*500;if(m>1330)st*=.1}st=i==0&&m>nowM?0:st|0;act.push([st,Math.min(15,st/95|0),Math.round(st*.04),Math.round(st*.72)])}
    for(let m=0;m<1440;m+=5){if(i==0&&m>nowM)break;const as=m<wake,a=act[m/15|0][0];hr.push([m,Math.round(base+(as?Math.abs(m-240)/60+r()*4:13+r()*10+(m>560&&m<680&&!we?7:0)+a*.042))])}
    out[k]={act,hr,sleep:i==0&&nowM<wake?null:{end:wake,items}}
  }return out})();
const D=()=>isReal()?real:sample,day=k=>D()[k]||{};

// ---------- analysis: plain formulas on what the band records ----------
const maxHR=()=>208-.7*S.age;
const slp=k=>{const s=day(k).sleep;if(!s)return null;const t=n=>sum(s.items.filter(x=>x[0]==n).map(x=>x[1])),aw=t(1),li=t(2),de=t(3),all=aw+li+de;return all?{aw,li,de,all,asleep:li+de,end:s.end,start:s.end-all,items:s.items}:null};
const rhr=k=>{const d=day(k),s=slp(k);if(!d.hr)return null;let h=d.hr;if(s){const n=h.filter(x=>x[0]>=s.start&&x[0]<=s.end);if(n.length>=12)h=n}if(h.length<12)return null;let b=999;for(let i=0;i+6<=h.length;i++)b=Math.min(b,avg(h.slice(i,i+6).map(x=>x[1])));return b};
const base=k=>{const a=[];for(let i=1;i<=14;i++){const v=rhr(shift(k,-i));if(v)a.push(v)}return a.length>=4?avg(a):null};
const nights=k=>{let n=0;for(let i=1;i<=14;i++)if(rhr(shift(k,-i)))n++;return n};
const steps=k=>day(k).act?sum(day(k).act.map(x=>x[0])):null;
const loadOf=k=>{const h=day(k).hr;if(!h||h.length<12)return null;const r=rhr(k)||60,c=S.sex=='f'?[.86,1.67]:[.64,1.92];let t=0;h.forEach((x,i)=>{const dt=i?Math.min(10,x[0]-h[i-1][0]):0,f=clamp((x[1]-r)/(maxHR()-r),0,1);if(f>.3)t+=dt*f*c[0]*Math.exp(c[1]*f)});return 100*(1-Math.exp(-t/80))};
const stressPts=k=>{const d=day(k),s=slp(k),r=base(k)||rhr(k);if(!d.hr||!r)return[];return d.hr.filter(([m])=>{if(s&&m<=s.end)return false;const q=m/15|0;return!d.act||((d.act[q]||[0])[0]<60&&(d.act[q-1]||[0])[0]<60)}).map(([m,b])=>[m,clamp((b-r)/(maxHR()-r)/.35*100)])};
const stress=k=>{const p=stressPts(k);return p.length>=6?avg(p.map(x=>x[1])):null};
const sleepScore=k=>{const s=slp(k);if(!s)return null;const near=[];for(let i=1;i<=7;i++){const o=slp(shift(k,-i));if(o)near.push(o.start)}
  const parts=[['Time asleep',50*clamp(s.asleep/(S.sleep*60),0,1),50],['Few wake-ups',20*clamp(1-(s.aw/s.all-.03)/.17,0,1),20],['Deep sleep share',15*clamp(s.de/s.asleep/.2,0,1),15]];
  if(near.length>=3)parts.push(['Steady bedtime',15*clamp(1-(Math.abs(s.start-avg(near))-15)/90,0,1),15]);
  return{v:Math.round(sum(parts.map(p=>p[1]))/sum(parts.map(p=>p[2]))*100),parts}};
const recovery=k=>{const r=rhr(k),b=base(k),s=sleepScore(k),l=loadOf(shift(k,-1)),p=[];if(r&&b)p.push(['Resting heart rate vs your normal',clamp(75-(r-b)*8),45]);if(s)p.push(['Last night’s sleep',s.v,40]);if(l!=null)p.push(['Easy day before',100-l*.7,15]);
  return p.length>1&&p.some(x=>x[2]>15)?{v:Math.round(sum(p.map(x=>x[1]*x[2]))/sum(p.map(x=>x[2]))),p}:null};
const word=v=>v==null?'No score yet':v>=80?'Ready for a hard day':v>=60?'Good for a normal day':v>=40?'Take it a bit easier':'Rest if you can';
const energy=k=>{const d=day(k);if(!d.act)return null;const bmr=10*S.weight+6.25*S.height-5*S.age+(S.sex=='f'?-161:5),now=new Date(),part=k==today()?(now.getHours()*60+now.getMinutes())/1440:1,r=rhr(k)||60;let a=0;
  d.act.forEach((x,q)=>{const h=(d.hr||[]).filter(y=>(y[0]/15|0)==q).map(y=>y[1]),b=avg(h),walk=.5*S.weight*x[3]/1000;let e=walk;if(b&&(b-r)/(maxHR()-r)>.4&&x[0]>60){const kj=S.sex=='f'?-20.4022+.4472*b-.1263*S.weight+.074*S.age:-55.0969+.6309*b+.1988*S.weight+.2017*S.age;e=Math.max(walk,kj/4.184*15-bmr/96)}a+=e});
  return{rest:bmr*part,act:a,all:bmr*part+a,band:sum(d.act.map(x=>x[2]))}};


// ---------- longer-view analysis ----------
const sd=a=>{const m=avg(a);return Math.sqrt(avg(a.map(x=>(x-m)**2)))},mins=t=>{const[a,b]=String(t).split(':').map(Number);return a*60+b};
const VIT=[['Resting heart rate',rhr,2,v=>num(v)+' bpm'],['Time asleep',k=>slp(k)?.asleep,25,v=>dur(v)],['Stress estimate',stress,5,v=>num(v)],['Training load',k=>k==today()?null:loadOf(k),8,v=>num(v)]];
const vitals=k=>VIT.map(([n,f,floor,fmt])=>{const v=f(k),h=[];for(let i=1;i<=21;i++){const x=f(shift(k,-i));if(x!=null)h.push(x)}if(v==null)return null;if(h.length<5)return{n,v,fmt,need:5-h.length};const m=avg(h),w=1.5*Math.max(floor,sd(h));return{n,v,fmt,lo:m-w,hi:m+w,out:v<m-w?-1:v>m+w?1:0}}).filter(Boolean);
const debt=k=>{let t=0,n=0;for(let i=0;i<7;i++){const s=slp(shift(k,-i));if(s){t+=S.sleep*60-s.asleep;n++}}return n>=3?Math.max(0,t):null};
const plan=k=>{const d=debt(k)||0,extra=Math.min(60,d/4),w=mins(S.wake),need=S.sleep*60+extra+15;return{d:debt(k),extra,wake:w,bed:w-need}};
const ZN=['Very light','Light','Steady','Hard','Maximum'],zone=b=>{const f=b/maxHR();return f<.5?-1:Math.min(4,Math.floor((f-.5)*10+1e-9))};
const zones=k=>{const z=[0,0,0,0,0],h=day(k).hr||[];h.forEach((x,i)=>{const q=zone(x[1]);if(i&&q>=0)z[q]+=Math.min(10,x[0]-h[i-1][0])});return z};
const cardio=k=>{const b=base(k);return b?15.3*maxHR()/b:null};
const streak=k=>{let n=0,i=(steps(k)||0)>=S.steps?0:1;while((steps(shift(k,-i))||0)>=S.steps){n++;i++}return n};
const TAGS={coffee:'Late coffee',alcohol:'Alcohol',meal:'Late meal',screen:'Screen in bed',stress:'Stressful day',ill:'Felt ill',nap:'Nap',stretch:'Stretched'};
// Recovery on the morning after a tagged day, against mornings after untagged days that were also logged.
const impact=()=>Object.keys(TAGS).map(t=>{const a=[],b=[];for(const k in journal){const v=recovery(shift(k,1))?.v;if(v==null)continue;(journal[k].includes(t)?a:b).push(v)}return a.length>=3&&b.length>=3?[t,avg(a)-avg(b),a.length]:null}).filter(Boolean).sort((x,y)=>Math.abs(y[1])-Math.abs(x[1]));
const insight=k=>{const r=recovery(k),v=vitals(k),h=v.find(x=>x.n[0]=='R'),d=debt(k),l=loadOf(shift(k,-1)),n=streak(k);
  if(h?.out==1)return['Your resting pulse is up',`${num(h.v)} bpm is above your usual range. An easy day and an early night are a good answer; see a doctor if you feel unwell.`];
  if(d>=180)return['You are short on sleep',`You are ${dur(d)} behind over the past week. Tonight, aim for bed around ${clock(plan(k).bed)}.`];
  if(r&&r.v>=80&&(l==null||l<55))return['Good day to push','You are recovered and yesterday was light. A hard workout fits today.'];
  if(l>=75)return['Yesterday was hard','Your training load was high. Walk, stretch and let it settle.'];
  if(n>=3)return[`${n} days on your step goal`,'Keep the streak going with a walk today.'];
  return r?['Steady as you go','Nothing stands out today. A normal day suits you.']:['Wear your band to bed','One night of sleep and heart rate unlocks your recovery score.']};
const TYPES={run:['Run',9.5],walk:['Walk',3.8],bike:['Cycle',7],gym:['Strength',5],hiit:['HIIT',8.5],yoga:['Yoga',2.8],sport:['Sport',7],other:['Other',5]};
const burn=(bpm,min,type)=>{if(bpm>=90){const kj=S.sex=='f'?-20.4022+.4472*bpm-.1263*S.weight+.074*S.age:-55.0969+.6309*bpm+.1988*S.weight+.2017*S.age;return Math.max(0,kj/4.184*min)}return TYPES[type][1]*S.weight*min/60};
