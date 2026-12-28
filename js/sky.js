// ---------- the living sky ----------
// One WebGL quad behind the whole app. Energy lights the eclipse's corona, sleep sets the stars, tension stirs the light.
const SKY=(()=>{
 const HOURS=[[0,'030713','0a2637','14565a','6ff0c8',1],[5,'0a0f2c','3a2958','d9735a','ffb38a',.45],[8,'0b2549','2b6488','e6a583','ffd9a0',.05],[13,'0a2a55','1a6298','5fb0c4','fff0c2',0],[17,'170f36','752a5b','f0764a','ffa05c',.1],[21,'060a1e','142a55','256480','8fe0ff',.8],[24,'030713','0a2637','14565a','6ff0c8',1]];
 const rgb=h=>[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255),mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
 const css=n=>{const v=getComputedStyle(document.documentElement).getPropertyValue(n).trim().replace('#','');return rgb(v.length==3?[...v].map(c=>c+c).join(''):v.slice(0,6))};
 const palette=()=>{if(S.look=='aurora'){const n=new Date(),h=n.getHours()+n.getMinutes()/60,i=HOURS.findIndex(x=>x[0]>h)-1,a=HOURS[i],b=HOURS[i+1],t=(h-a[0])/(b[0]-a[0]);return[1,2,3,4].map(j=>mix(rgb(a[j]),rgb(b[j]),t)).concat(a[5]+(b[5]-a[5])*t)}
  if(S.look=='eclipse')return[rgb('000000'),rgb('140406'),rgb('5c1410'),rgb('ff9a4a'),0];return[css('--bg'),css('--up'),mix(css('--up'),css('--act'),.35),css('--act'),S.look=='lagoon'||S.look=='midnight'?.35:0]};
 const VS='attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
 const FS=`precision highp float;uniform vec2 R,O;uniform float T,E,A,N,D,Z,L,Q;uniform vec3 a,b,c,g,k;
 float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
 float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
 float f(vec2 p){float v=0.,s=.5;for(int i=0;i<4;i++){v+=s*n(p);p=p*2.03+7.1;s*=.5;}return v;}
 void main(){vec2 u=gl_FragCoord.xy/R;float y=1.-u.y;vec2 q=vec2(u.x*R.x/R.y,y);
  float H=.62;vec3 col=mix(a,b,smoothstep(0.,H*.72,y));col=mix(col,c,smoothstep(H*.45,H,y)*.85);col=mix(col,k,smoothstep(H-.03,H+.26,y));
  float up=1.-smoothstep(H*.55,H*.95,y);
  // stars: more of them after a longer night
  for(int i=0;i<2;i++){float s=i==0?46.:90.;vec2 w=q*s,id=floor(w),v=fract(w)-.5;float r=h(id+float(i)*17.);vec2 o=(vec2(h(id+3.),h(id+9.))-.5)*.7;float t=.55+.45*sin(T*(.6+r*2.)+r*40.);col+=vec3(.9,.95,1.)*step(1.-N*(i==0?.16:.1),r)*smoothstep(i==0?.075:.11,0.,length(v-o))*t*up*(1.-L);}
  // northern lights
  if(A>.01){float w=f(vec2(q.x*2.2+T*.03,T*.05)),l=.16+w*.26,d=y-l,cur=smoothstep(-.012,.02,d)*exp(-max(d,0.)*7.)+exp(-abs(d)*60.)*.4;float ray=.55+.45*n(vec2(q.x*38.+w*9.,T*.25));col+=mix(g,vec3(.45,.35,1.),clamp(1.-d*5.,0.,1.)*.45)*cur*ray*A*.62*up;float w2=f(vec2(q.x*1.6-T*.02+5.,T*.04+3.)),d2=y-(.05+w2*.3);col+=mix(g,vec3(.2,.7,1.),.5)*smoothstep(0.,.03,d2)*exp(-max(d2,0.)*10.)*A*.28*up;}
  // drifting cloud light near the horizon
  float cl=f(vec2(q.x*2.5+T*.015,y*9.));col+=c*smoothstep(.5,.95,cl)*smoothstep(H*.35,H*.85,y)*(1.-smoothstep(H*.9,H+.05,y))*.35*(1.-L*.6);
  // the eclipse
  if(Z>1.){vec2 v=gl_FragCoord.xy-O;float d=length(v)/Z,an=atan(v.x,v.y),tn=fract(an/6.28318+1.);
   float full=step(.985,E),w=.012+.09*smoothstep(1.,1.7,d),lit=max(full,smoothstep(0.,w,tn)*(1.-smoothstep(E-w,E+w*.3,tn)));lit=mix(.16,1.,lit);vec2 ci=vec2(cos(an),sin(an));
   float st=f(ci*2.4+vec2(T*.08,-T*.05))+Q*.35*n(ci*7.+T*1.1);
   float cor=exp(-max(d-1.,0.)*(5.2-st*3.4))*smoothstep(.985,1.02,d);
   float fil=pow(max(0.,n(ci*(7.+st)+vec2(T*.09,-T*.07))),3.)*exp(-max(d-1.,0.)*2.6)*smoothstep(1.,1.06,d);
   col+=g*(cor*.95+fil*.75)*lit*(.45+.6*E);col+=g*exp(-d*1.15)*.2*(.4+E);
   vec3 core=mix(k*.75,b*.32,smoothstep(.2,1.,d)*.6);if(L>.5)core=k;float ins=1.-smoothstep(.975,.992,d);col=mix(col,core,ins);
   col+=mix(g,vec3(1.),.55)*smoothstep(.045,0.,abs(d-1.))*lit*1.1;
   float ba=E*6.28318;vec2 bp=vec2(sin(ba),cos(ba));col+=vec3(1.,.97,.9)*exp(-length(v/Z-bp)*13.)*1.3;}
  col=mix(col,k,D);col+=(h(gl_FragCoord.xy+fract(T))-.5)*.012;gl_FragColor=vec4(col,1.);}`;
 let cv,gl,U={},P=palette0(),raf=0,last=0,W=0,Hh=0,scale=1,cur=0,st={e:0,n:.5,q:0};
 function palette0(){return[[0,0,0],[0,0,0],[0,0,0],[1,1,1],0]}
 const init=()=>{cv=$('sky');gl=cv.getContext('webgl',{antialias:false,alpha:false,powerPreference:'low-power'});if(!gl)return false;const mk=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(x));return x};
  const p=gl.createProgram();gl.attachShader(p,mk(gl.VERTEX_SHADER,VS));gl.attachShader(p,mk(gl.FRAGMENT_SHADER,FS));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error('link');gl.useProgram(p);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.bindAttribLocation(p,0,'p');const l=gl.getAttribLocation(p,'p');gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,2,gl.FLOAT,false,0,0);
  for(const n of['R','O','T','E','A','N','D','Z','L','Q','a','b','c','g','k'])U[n]=gl.getUniformLocation(p,n);return true};
 let ok=false;const boot=()=>{try{ok=init()}catch(e){ok=false;note('sky off: '+why(e))}if(!ok){cv.hidden=true;document.documentElement.classList.add('nosky')}cv.addEventListener('webglcontextlost',e=>{e.preventDefault();ok=false;cancelAnimationFrame(raf)});cv.addEventListener('webglcontextrestored',()=>{try{ok=init();size()}catch{}})};
 const size=()=>{if(!ok)return;W=innerWidth;Hh=innerHeight;scale=Math.min(1,Math.min(1.25,devicePixelRatio||1)*Math.sqrt(420000/(W*Hh)));cv.width=Math.round(W*scale);cv.height=Math.round(Hh*scale);gl.viewport(0,0,cv.width,cv.height);paint(performance.now())};
 const still=()=>!S.motion||matchMedia('(prefers-reduced-motion:reduce)').matches;
 const paint=t=>{if(!ok)return;const o=$('orbE'),r=o?.getBoundingClientRect(),see=r&&r.bottom>-120;cur+=(st.e-cur)*(still()?1:.045);
  gl.uniform2f(U.R,cv.width,cv.height);gl.uniform2f(U.O,see?(r.left+r.width/2)*scale:0,see?(Hh-r.top-r.height/2)*scale:0);gl.uniform1f(U.Z,see?r.width/2*scale:0);gl.uniform1f(U.T,(still()?40:t/1000)%3000);gl.uniform1f(U.E,cur);gl.uniform1f(U.A,P[4]);gl.uniform1f(U.N,st.n);gl.uniform1f(U.Q,st.q);gl.uniform1f(U.L,S.look=='paper'||S.look=='apricot'?1:0);gl.uniform1f(U.D,o?clamp(scrollY/620,0,1)*.62:.5);
  ['a','b','c','g'].forEach((n,i)=>gl.uniform3fv(U[n],P[i]));gl.uniform3fv(U.k,css('--bg'));gl.drawArrays(gl.TRIANGLES,0,3)};
 const loop=t=>{raf=requestAnimationFrame(loop);if(t-last<($('orbE')&&scrollY<700?32:66))return;last=t;paint(t)};
 const run=()=>{cancelAnimationFrame(raf);if(!ok||document.hidden)return;if(still())paint(0);else raf=requestAnimationFrame(loop)};
 document.addEventListener('visibilitychange',run);addEventListener('scroll',()=>{if(still())paint(0)},{passive:true});setInterval(()=>{P=palette()},60000);
 return{size,ok:()=>ok,aim(){if(!cv){boot();size()}P=palette();const g=P[3].map(x=>Math.round(x*255)),b=P[2].map(x=>Math.round(x*255*.55)),d=document.documentElement.style;if(S.look=='aurora'){d.setProperty('--glow',`rgb(${g})`);d.setProperty('--r1',`rgb(${b})`)}else{d.removeProperty('--glow');d.removeProperty('--r1')}
  const e=powerNow(K),s=slp(K);st={e:(e??0)/100,n:s?clamp((s.asleep-180)/330,.08,1):.15,q:clamp((stress(K)??20)/100,0,1)};run()}}})();
