/* The 3D of the home page: the wall of keys, and the key that comes out of it.
   One canvas, one loop. A frame is only worked out where something moves, and only drawn when it differs from the last one.
   Without an element called "first" on the page there is no wall, and the page starts at the key. */
R208.homeStart=view=>{'use strict';
const {capGeometry,AT,$,calm,clamp,mix,ease,SP,to,split,seen,swap,hit,theme,said,VP}=R208,all=q=>R208.all(q,view),D={glyph:R208.GLYPH,...JSON.parse(view.querySelector('#data').textContent)},ENDW=Math.max(0,D.work.length-1),mob=()=>VP.m,smooth=v=>{v=clamp(v);return v*v*(3-2*v)},smoother=v=>{v=clamp(v);return v*v*v*(v*(v*6-15)+10)};
let ON=true;const on=(t,f,o)=>addEventListener(t,e=>{if(ON)f(e)},o);
const plan={};let sy=scrollY;const survey=()=>{if(!ON||!view.isConnected)return;sy=scrollY;all('main>section').forEach(s=>{const r=s.getBoundingClientRect();plan[s.dataset.s]={t:r.top+sy,h:r.height}});
 /* the last row of keys belongs in the gap between its heading and its links, however tall or wide the window is */
 const p=view.querySelector('[data-s=contact] .pin'),h=p.querySelector('h2'),l=p.querySelector('.low'),top=h.offsetTop+h.offsetHeight,gap=l.offsetTop-top,air=clamp(gap*.12,8,44),k=10/VP.h,m=VP.w<760;lastRow.w=Math.max(1,Math.min(10*VP.w/VP.h*(m?.94:.8),12,(gap-air*2)/.25*k));lastRow.y=(VP.h/2-top-gap/2)*k-.29*lastRow.w/9.4;lastRow.clear=m?VP.h*.6:(gap-lastRow.w/k*.235)/2-4;const half=VP.w*.92*.235/2;lastRow.swap=VP.h-(VP.h*.5-(.1+.0284*VP.w*k)/k+half);lastRow.below=Math.max(0,VP.h-(top+gap/2-lastRow.w/k*.1175)-lastRow.swap);
 /* and on a phone or an upright tablet the first key belongs in the gap between the heading and the intro, and between the sides of the screen */
 const a=$('key'),b1=a.querySelector('h1'),b2=a.querySelector('.low'),t1=b1.offsetTop+b1.offsetHeight,g1=b2.offsetTop-t1,big=m?1.120:2.050*clamp(VP.w*k/13,.6,1);firstKey.s=clamp(Math.min(big,(g1-28)*k/4.01,(VP.w/2-SIDE)*k/WIDE),.5,big);firstKey.y=(VP.h/2-t1-g1/2)*k-.665*firstKey.s;
 /* on a phone the loose parts, and then the whole key, belong in the gap between "How a project runs" and its card */
 const c=view.querySelector('[data-s=process] .pin'),c1=c.querySelector('h2'),t2=c1.offsetTop+c1.offsetHeight,g2=c.querySelector('.now').offsetTop-t2;bench.mid=(VP.h/2-t2-g2/2)*k;bench.lay=Math.max(.25,(g2-24)*k/7.8);bench.up=Math.max(.4,(g2-28)*k/3.87)};
/* half as wide as the board gets while it turns, at size 1, and the room it keeps to the sides of the screen, in pixels */
const WIDE=2.52,SIDE=20,firstKey={s:1,y:-1.7};const bench={mid:0,lay:1,up:1},lastRow={w:12,y:-1.1,clear:0,swap:0,below:0,here:null};survey();document.fonts?.ready.then(survey);new ResizeObserver(survey).observe(view.querySelector('main'));
const topOf=n=>plan[n].t-sy,prog=n=>clamp((sy-plan[n].t)/Math.max(1,plan[n].h-VP.h),0,1),pinned=n=>{const d=topOf(n);return d>0?d:Math.min(0,d+plan[n].h-VP.h)},spotIn=(n,p)=>plan[n].t+(plan[n].h-VP.h)*p;
/* the canvas follows the screen, but the picture keeps its framing when an address bar slides away: the extra strip is added below */
const frameTo=cam=>{if(VP.g>VP.h)cam.setViewOffset(VP.w,VP.h,0,0,VP.w,VP.g);else{cam.clearViewOffset();cam.aspect=VP.w/VP.h}cam.updateProjectionMatrix()};
/* the same key for the wall, where there are thousands: every corner is shared, so each one costs a quarter */
function capLite(w,h,r,seg){const P=[],T=[],I=[],n=4*(seg+1),a=w/2-r,ring=(y,t)=>{[[1,1,0],[-1,1,1],[-1,-1,2],[1,-1,3]].forEach(([sx,sz,q])=>{for(let i=0;i<=seg;i++){const u=(q+i/seg)*Math.PI/2;P.push(sx*a+Math.cos(u)*r,y,sz*a+Math.sin(u)*r);T.push(t)}})};
 ring(0,1);ring(0,0);ring(-h,0);for(let i=1;i<n-1;i++)I.push(0,i+1,i);for(let i=0;i<n;i++){const j=(i+1)%n;I.push(n+n+i,n+i,n+j,n+n+i,n+j,n+n+j)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('top',new THREE.Float32BufferAttribute(T,1));g.setIndex(I);return g}

let work=-1,part=-1,step=-1,kick=()=>{};const dots=all('.dots button'),bars=all('.now i b');
const setWork=i=>{if(i===work)return;const d=i<work?-1:1,p=D.work[i],first=work<0;work=i;dots.forEach((b,j)=>b.setAttribute('aria-current',i===j));$('wl').href=p[4];const w=()=>{$('wk').textContent=p[2];$('wt').textContent=p[1];$('wd').textContent=p[3]};first?w():swap($('wi'),w,d)};
const setPart=i=>{if(i===part)return;const d=i<part?-1:1,first=part<0||$('cap').classList.contains('off');part=i;const [s,l]=D.part[i],v=D.serv[s];all('#rail button').forEach((b,j)=>b.setAttribute('aria-current',i===j));const w=()=>{$('ck').textContent=v[0];$('ch').textContent=v[2];$('cp').textContent=l;$('cl').href=v[4]};first?w():swap($('ci'),w,d);kick(i,d)};
setWork(0);setPart(0);
all('h1,h2:not(#ch)').forEach(split);const enter=()=>{document.body.classList.remove('pre')};
if(!calm){document.body.classList.add('pre');$('tip').classList.add('up')}all('section:not(.hero) h2:not(#ch)').forEach(h=>{if(h.closest('.all'))h.classList.add('go');else if(!h.closest('[data-s=contact]'))seen(h,()=>h.classList.add('go'))});
if(!calm){const l=view.querySelector('.line');l.classList.add('wait');seen(l,()=>{l.classList.remove('wait');[...l.children].forEach((c,i)=>c.animate([{opacity:0,transform:'translateY(110px)'},{opacity:1,transform:'none'}],{duration:1000,delay:i*48,easing:'cubic-bezier(.16,1,.3,1)',fill:'backwards'}))})}
all('.line li').forEach(l=>{const o=()=>all('.line li').forEach(x=>x.classList.toggle('on',x===l));l.onpointerenter=e=>{if(e.pointerType==='mouse')o()};l.onclick=o;l.onfocus=o});
/* a class is only touched when it really changes */
const flags=new Map(),flag=(el,c,v)=>{const k=el.id+c;if(flags.get(k)!==v){flags.set(k,v);el.classList.toggle(c,v)}};
const labs=all('.lab'),ready=im=>im.decode().catch(()=>new Promise(r=>{if(im.complete)r();else im.onload=im.onerror=r}));

/* ================= how much this device can carry ================= */
/* fine: real light and shadow. Otherwise the light is painted into the material beforehand, which looks nearly the same and costs next to nothing.
   Then how sharp the picture is. It starts from a guess and steps down by itself if frames come late */
const LEVELS=[[1,2],[0,1.5],[0,1.25],[0,1],[0,.72]];
const canvas=$('gl');let gl=null,level=1,soft=false;
({level,soft}=R208.power());
let fine=!!LEVELS[level][0];const sharp=()=>Math.min(devicePixelRatio||1,LEVELS[level][1]);
/* a wheel is smoothed here only. A sleeping Lenis swallows every wheel and two-finger scroll, so it is taken apart when another page is opened */
const smoothing=()=>calm||!window.Lenis||level>2||matchMedia('(pointer:coarse)').matches?null:new Lenis({lerp:.14});let lenis=smoothing();
/* a jump to another part of the page. Any touch of the visitor's own ends it */
let trip=0,trips=0,aimP=[-1,0];const halt=()=>{trip++;trips=0},goto=(y,d=1.3)=>{aimP[1]=0;y=clamp(y,0,document.documentElement.scrollHeight-VP.h);if(calm)return scrollTo(0,y);trips=performance.now()+d*1000+60;if(lenis)return lenis.scrollTo(y,{duration:d});const me=++trip,a=scrollY,t0=performance.now(),go=t=>{if(me!==trip)return;const k=clamp((t-t0)/(d*1000));scrollTo({top:a+(y-a)*(1-(1-k)**4),behavior:'instant'});if(k<1)requestAnimationFrame(go)};requestAnimationFrame(go)};
for(const t of ['wheel','touchstart'])on(t,halt,{passive:true});
all('a[href^="#"]').forEach(a=>a.addEventListener('click',e=>{const t=view.querySelector('[data-s="'+a.hash.slice(1)+'"]');if(t){e.preventDefault();goto(plan[t.dataset.s].t)}}));
/* with no graphics card at all, or one that could not keep up last time, the page is told in pictures instead */
let flat=soft;try{flat=flat||sessionStorage.getItem('r208-flat')==='1'}catch(e){}if(window.R208_LEVEL!==undefined)flat=false;
if(!flat)try{gl=new THREE.WebGLRenderer({canvas,antialias:level<4,alpha:true,powerPreference:level<2?'high-performance':'default',stencil:false})}catch(e){}
R208.homeOff=()=>{ON=false;cancelAnimationFrame(raf);lenis?.destroy();lenis=null;document.body.style.background=document.body.style.cursor='';document.body.classList.remove('onwall','pre')};
let raf=0;
if(!gl){view.classList.add('nogl');level=4;const pic=$('fp');pic.src=AT+'parts/0.webp';all('.fk').forEach(i=>i.src=AT+'parts/key.webp');$('tip').hidden=true;enter();for(const i of ['cap','rail'])$(i).classList.remove('off');view.querySelector('.hero .pin').classList.add('go');view.querySelector('[data-s=contact] h2').classList.add('go');all('#rail button').forEach((b,i)=>b.onclick=()=>{setPart(i);pic.src=AT+'parts/'+i+'.webp';hit(1,.7);setTimeout(()=>hit(0,.7),90)});all('.now li').forEach(l=>l.classList.add('on'));
 view.querySelector('.meta').outerHTML='<div class="flat">'+D.work.map((p,i)=>`<a href="${p[4]}"><img src="${p[0]}" loading="lazy" alt="" width="1200" height="900"><b>${p[1].replace('&','&amp;')}</b><span>${p[2]}</span></a>`).join('')+'</div>';R208.homeOn=()=>{ON=true};return}
gl.outputEncoding=THREE.sRGBEncoding;gl.autoClear=false;gl.setPixelRatio(sharp());
/* things that happen a moment later, on the page's own clock */
let cues=[],clock=0;const cue=(t,f,k)=>cues.push([clock+t,f,k]),uncue=k=>cues=cues.filter(c=>c[2]!==k);
let force=true,draw=()=>{},S=0;
/* ================= the first screen: the wall ================= */
/* how far the visitor is from the wall (0) to the key on its switch (1). The scroll holds it; a wheel is smoothed a little */
const SW=.4;let way0=-1;const stage=dt=>{if(!WALL)return 1;const a=VP.h*.02,g=clamp((sy-a)/(plan.hero.t-VP.h*.2-a));if(way0<0||calm)way0=g;else{way0+=(g-way0)*(1-Math.exp(-dt*(lenis?22:15)));if(Math.abs(g-way0)<.0004)way0=g}return way0};
/* where the key ends up on the screen */
const heroAt=()=>mob()?{x:.2,y:-1.7,s:1.12}:(()=>{const v=10*VP.w/VP.h,f=clamp(v/13,.6,1);return{x:v*(f<1?.08:.2),y:mix(-.6,-2.9,(f-.6)/.4),s:2.05*f}})(),landing=()=>{const p=heroAt(),u=VP.h/10;return{x:VP.w/2+p.x*u,y:VP.h/2-(p.y+1.9*p.s*Math.cos(.52))*u,w:2*p.s*u}};
const WALL=!$('first')?null:(()=>{
const rgb=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255);
/* ground key, letter, the 8, and the colour of the next section. The keyboard that opens the page is dark, so the wall is too until its letters stand; then the light comes on */
const PALS=[[['#1F2933','#141b22'],['#F5F6F7','#9AA7B8'],['#FF7A59','#B8452A'],['#2B3744','#1a232c']],[['#E6ECF2','#A9B6C5'],['#1F2933','#0f151b'],['#FF7A59','#B8452A'],['#B6C2D1','#8391A3']]].map(p=>p.map(q=>q.map(rgb))),PAL=PALS[0],GND=[rgb('#1F2933'),rgb('#DCE3EB')],NEXTC=[rgb('#2B3744'),rgb('#B6C2D1')];
let look=theme()==='light'?1:0,tone=0,wave=null,CT;
let typed='',typedAt=0,boom;
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(32,1,1,400);
const U={far:{value:60},dim:{value:0},edge:{value:29},gnd:{value:new THREE.Vector3(.1216,.1608,.2)},kbm:{value:0},pt:{value:new THREE.Vector3(0,-90,0)},sw:{value:new THREE.Vector2(0,calm?0:.15)}};
/* the slow swell and the dent under the pointer are the graphics card's work, so a wall at rest costs the processor nothing */
const mat=new THREE.ShaderMaterial({uniforms:U,vertexShader:`attribute float top;attribute vec2 cell;attribute float h;attribute vec3 c1;attribute vec3 c2;attribute vec4 kb;uniform float kbm;uniform vec3 pt;uniform vec2 sw;uniform float edge;uniform float far;uniform float dim;uniform vec3 gnd;varying vec3 col;
void main(){vec3 p=position;p.y*=1.-.9*min(1.,kbm*1.3)*step(.001,dot(abs(kb),vec4(1.)));p.xz+=sign(p.xz)*kb.zw*kbm+cell+kb.xy*kbm;float live=smoothstep(-9.,-3.,h);vec2 d=cell-pt.xy;float k=max(0.,1.-dot(d,d)/30.);float y=h+live*(sin(cell.x*.19+sw.x)*cos(cell.y*.22-sw.x*.8)*sw.y-1.45*k*k*pt.z);p.y+=y;
float light=step(.5,c1.r+c1.b);vec3 c=top>.5?c1*(1.+clamp(y,-1.,1.4)*mix(.34,y<0.?.13:.05,light)):c2;vec4 q=modelViewMatrix*vec4(p,1.);
col=mix(c,gnd,max(max(max(dim,smoothstep(edge-9.,edge-1.,abs(cell.y))),smoothstep(2.5,9.,-h)),smoothstep(far*1.05,far*1.75,-q.z)));gl_Position=projectionMatrix*q;}`,
fragmentShader:`varying vec3 col;void main(){gl_FragColor=vec4(col,1.);}`});
let C,R,N,X,Z0,H,V,TH,TP,P1,P2,delay,mesh,geo,NEXT=null,nextAt=0,cache={},HH,W,WV,KV,KB,lit=4,fresh=2,awake=2,wet=false;
const stir=(s=.5)=>{awake=Math.max(awake,clock+s)};
const grid=()=>{C=mob()?34:78;R=mob()?84:VP.w<VP.h?96:58;U.edge.value=R/2;N=C*R;[X,Z0,H,V,TH,delay,HH,W,WV,KV]=[0,0,0,0,0,0,0,0,0,0].map(()=>new Float32Array(N));TP=new Uint8Array(N);CT=new Uint8Array(N);P1=new Float32Array(N*3);P2=new Float32Array(N*3);KB=new Float32Array(N*4);cache={};
 /* nearest row first: what it hides behind it does not have to be painted */
 const cell=new Float32Array(N*2);for(let i=0;i<N;i++){X[i]=i%C-C/2+.5;Z0[i]=R/2-.5-Math.floor(i/C);cell[i*2]=X[i];cell[i*2+1]=Z0[i];H[i]=TH[i]=HH[i]=-14;KV[i]=Math.random();CT[i]=look;P1.set(PALS[look][0][0],i*3);P2.set(PALS[look][0][1],i*3)}tone=look;
 if(mesh){scene.remove(mesh);geo.dispose()}const cap=capLite(.92,3.4,.17,level>2||mob()?1:2);geo=new THREE.InstancedBufferGeometry();geo.instanceCount=N;geo.setIndex(cap.index);geo.setAttribute('position',cap.attributes.position);geo.setAttribute('top',cap.attributes.top);
 const add=(n,a,s)=>{const b=new THREE.InstancedBufferAttribute(a,s);b.setUsage(THREE.DynamicDrawUsage);geo.setAttribute(n,b)};add('cell',cell,2);add('h',HH,1);add('c1',P1,3);add('c2',P2,3);add('kb',KB,4);mesh=new THREE.Mesh(geo,mat);mesh.frustumCulled=false;scene.add(mesh);awake=fresh=clock+2};
/* ---------- pictures made of keys ---------- */
const Q=4,rc=document.createElement('canvas'),rx=rc.getContext('2d',{willReadFrequently:true});
const raster=(draw,base)=>{rc.width=C*Q;rc.height=R*Q;rx.setTransform(Q,0,0,Q,C*Q/2,R*Q/2);const ink=i=>{rx.fillStyle=rx.strokeStyle='rgb('+i*40+',0,0)'};draw(rx,ink);const d=rx.getImageData(0,0,C*Q,R*Q).data,o={h:new Float32Array(N).fill(base&&base.h||0),p:new Uint8Array(N).fill(base&&base.p||0)};
 for(let i=0;i<N;i++){const c=i%C,r=R-1-Math.floor(i/C);let s=0,k=0;for(let y=0;y<Q;y++)for(let x=0;x<Q;x++){const j=((r*Q+y)*C*Q+c*Q+x)*4;if(d[j+3]>127){s++;k=Math.max(k,d[j])}}if(s>=Q*Q*.47){o.h[i]=1.5;o.p[i]=Math.round(k/40)}}return o};
const glyph=(g,c,x,y,s,ink,n)=>{g.save();g.translate(x,y);g.scale(s/34,s/34);g.translate(-50,-50.05);ink(n);g.fill(new Path2D(D.glyph[c]),c==='R'?'evenodd':'nonzero');g.restore()};
/* a small alphabet that sits exactly on the grid, for when the bold letters would have too few keys to be read */
const PX=Object.fromEntries("A010|101|111|101|101 B110|101|110|101|110 C011|100|100|100|011 D110|101|101|101|110 E111|100|110|100|111 F111|100|110|100|100 G011|100|101|101|011 H101|101|111|101|101 I1|1|1|1|1 J001|001|001|101|010 K101|101|110|101|101 L100|100|100|100|111 M10001|11011|10101|10001|10001 N1001|1101|1011|1001|1001 O111|101|101|101|111 P110|101|110|100|100 Q111|101|101|111|001 R110|101|110|101|101 S011|100|010|001|110 T111|010|010|010|010 U101|101|101|101|111 V101|101|101|101|010 W10001|10001|10101|11011|10001 X101|101|010|101|101 Y101|101|010|010|010 Z111|001|010|100|111 0111|101|101|101|111 101|11|01|01|01 2110|001|010|100|111 3110|001|010|001|110 4101|101|111|001|001 5111|100|110|001|110 6011|100|111|101|111 7111|001|010|010|010 8111|101|111|101|111 9111|101|111|001|110 &0110|1000|0101|1010|0101 .0|0|0|0|1 ,0|0|0|1|1 !1|1|1|0|1 ?110|001|010|000|010 ’1|1|0|0|0 -000|000|111|000|000 +000|010|111|010|000 /001|001|010|100|100 :0|1|0|1|0".split(" ").map(s=>[s[0],s.slice(1).split("|")]));
const wide=s=>[...s].reduce((a,c)=>a+(c===' '?2:PX[c][0].length+1),0)-1,plain=t=>t.normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/['‘]/g,'’'),drawn=t=>[...t].every(c=>c===' '||PX[c]);
const wrap=(t,w)=>{const L=[];let l='';for(let q of t.split(' ').filter(Boolean)){while(wide(q)>w){let n=q.length;while(wide(q.slice(0,n))>w)n--;if(l){L.push(l);l=''}L.push(q.slice(0,n));q=q.slice(n)}if(!q)continue;const j=l?l+' '+q:q;if(wide(j)<=w)l=j;else{L.push(l);l=q}}if(l)L.push(l);return L};
/* one or two keys per dot, on as many lines as leaves the letters biggest */
const lay=(t,w,h)=>{const o=(L,k)=>({L,k,w:Math.max(0,...L.map(wide))*k,h:(L.length*7-2)*k}),b=o(wrap(t,w>>1),2);return b.L.join('').length===t.replace(/ /g,'').length+b.L.join('').split(' ').length-1&&b.h<=h&&!t.split(' ').some(q=>wide(q)>w>>1)?b:o(wrap(t,w).slice(-Math.floor((h+2)/7)),1)};
const pixels=(g,ink,t,z,w,h,n)=>{const {L,k,h:H}=lay(t,w,h);ink(n);L.forEach((s,i)=>{let x=-Math.floor(wide(s)*k/2);const y=Math.round(z-H/2)+i*7*k;for(const c of s){if(c===' '){x+=2*k;continue}PX[c].forEach((b,r)=>[...b].forEach((v,j)=>v==='1'&&g.fillRect(x+j*k,y+r*k,k,k)));x+=(PX[c][0].length+1)*k}})};
const words=(g,ink,t,x,y,w,h,n)=>{const q=plain(t);if(mob()&&drawn(q))return pixels(g,ink,q,y-1,31,26,n);const L=t.length>9&&t.includes(' ')?[t.slice(0,t.lastIndexOf(' ',Math.max(9,Math.ceil(t.length/2)+2))),t.slice(t.lastIndexOf(' ',Math.max(9,Math.ceil(t.length/2)+2))+1)]:[t];g.textAlign='center';g.textBaseline='middle';ink(n);const lh=h/L.length;g.font='800 20px Unbounded,"Arial Black",sans-serif';if(drawn(q)&&w/Math.max(...L.map(s=>g.measureText(s).width))<.5)return pixels(g,ink,q,y-1,60,24,n);L.forEach((s,i)=>{g.font='800 20px Unbounded,"Arial Black",sans-serif';const k=Math.min(w/Math.max(1,g.measureText(s).width),lh/17);g.save();g.translate(x,y+(i-(L.length-1)/2)*lh);g.scale(k,k);g.fillText(s,0,1);g.restore()})};
const spot=i=>mob()?[i%2?6.3:-6.3,-15+(i>1?12:0)]:[-20.3+i*13.5,-6];
const shape=()=>{const m=mob(),key=lit+typed;return cache[key]=cache[key]||(typed?raster((g,ink)=>m?words(g,ink,typed,0,-12,25,18,1):words(g,ink,typed,0,-6,52,20,1)):raster((g,ink)=>[...'R208'].slice(0,lit).forEach((c,i)=>glyph(g,c,...spot(i),m?10.5:13,ink,c==='8'?2:1))))};
/* ---------- a change of picture travels across the wall as a front; crest is the ripple it pushes ahead of it ---------- */
let crest=0;
const change=(x=0,z=0,speed=62,push=1)=>{if(film)cut();NEXT=shape();nextAt=clock;crest=calm?0:push;stir();for(let i=0;i<N;i++)delay[i]=calm?0:Math.hypot(X[i]-x,Z0[i]-z)/speed+KV[i]*.07};
/* ---------- water: every key is tied to its four neighbours, so a push anywhere spreads, crosses and fades ---------- */
const splash=(x,z,a,rad=2)=>{if(calm)return;wet=true;stir();const q=rad*rad,lim=q*6;for(let i=0;i<N;i++){const dx=X[i]-x,dz=Z0[i]-z,d=dx*dx+dz*dz;if(d<lim)WV[i]-=a*Math.exp(-d/q)}};
const water=h=>{const a=420*h,b=16*h,c=2.3*h;let m=0;for(let r=0,i=0;r<R;r++){const u=r>0,d=r<R-1;for(let x=0;x<C;x++,i++){const w=W[i];WV[i]+=((x?W[i-1]:w*.6)+(x<C-1?W[i+1]:w*.6)+(u?W[i-C]:w*.6)+(d?W[i+C]:w*.6)-4*w)*a-w*b-WV[i]*c}}for(let i=0;i<N;i++){const v=WV[i];W[i]+=v*h;const q=v<0?-v:v;if(q>m)m=q}if(m<.09){W.fill(0);WV.fill(0);wet=false}};
boom=(x=0,z=-6,a=46)=>splash(x,z,a,2.2);
/* ---------- pointer ---------- */
const ray=new THREE.Raycaster(),ndc=new THREE.Vector2(),plane=new THREE.Plane(new THREE.Vector3(0,1,0),-.6),hit=new THREE.Vector3(),pt={x:0,z:-90,f:0,seen:-9,sx:0,sz:-90};
const aim=e=>{ndc.set(e.clientX/VP.w*2-1,1-e.clientY/VP.g*2);ray.setFromCamera(ndc,cam);if(ray.ray.intersectPlane(plane,hit)){pt.x=hit.x;pt.z=hit.z;if(clock-pt.seen>3){pt.sx=hit.x;pt.sz=hit.z}pt.f=1;pt.seen=clock;return true}};
const finger=e=>e.pointerType==='touch';
on('pointermove',e=>{if(S<.3)aim(e)},{passive:true});
/* a finger that scrolls is not a finger that presses: on touch the wall answers a tap, and lets go as soon as the page starts to move */
let press=null,down=false;const side=()=>clamp(pt.x/40,-.5,.5);const hitWall=e=>{if(!e.target.closest('a,button,input')&&aim(e)){boom(pt.x,pt.z);return true}};
on('pointerdown',e=>{if(S>.3||e.button||!up||film)return;if(finger(e))press=[e.clientX,e.clientY];else if(hitWall(e)){hit(1,.8,side());down=true}});on('pointerup',()=>{if(down){down=false;hit(0,.8,side())}});on('pointercancel',()=>{press=null;pt.seen=-9});
on('pointerup',e=>{if(finger(e)&&press&&Math.hypot(e.clientX-press[0],e.clientY-press[1])<10){if(hitWall(e)){hit(1,.8,side());setTimeout(()=>hit(0,.8,side()),85)}}press=null});
/* ---------- typing anywhere writes on the wall ---------- */
const write=t=>{const more=t.length>typed.length;typed=t.toUpperCase();typedAt=clock;uncue('idle');change(more?Math.min(24,typed.length*2.6):0,mob()?-12:-6,95,.4);if(more)splash(mob()?0:Math.min(22,typed.length*2.2),mob()?-12:-6,14,3)};
on('keydown',e=>{if(e.metaKey||e.ctrlKey||e.altKey||S>.015||!up||film||/INPUT|TEXTAREA/.test(e.target.tagName)||e.target.closest?.('#kit'))return;
 if(/^[a-z0-9&!?.]$/i.test(e.key)){write((typed+e.key).slice(-10));if(!e.repeat){hit(1,.8);setTimeout(()=>hit(0,.8),85)}}else if(e.key==='Backspace'&&typed)write(typed.slice(0,-1))});
/* ---------- camera: [elevation, width in keys, look x, look z, turn] ---------- */
const cam0=()=>mob()?[56,29,0,-1,0]:[50,62,0,-1,0];
let cc=null,lean=[0,0];const lx=SP(30,1),ly=SP(30,1);on('pointermove',e=>{if(e.pointerType==='mouse')lean=[e.clientX/VP.w-.5,e.clientY/VP.h-.5]},{passive:true});
const place=(c,ax,ay,back)=>{const el=(c[0]-ay*5)*Math.PI/180,tu=c[4]+ax*.09,d=c[1]*(1+back)/2/Math.tan(cam.fov*Math.PI/360)/cam.aspect;cam.position.set(c[2]+Math.sin(tu)*Math.cos(el)*d,Math.sin(el)*d,c[3]+Math.cos(tu)*Math.cos(el)*d);cam.lookAt(c[2],0,c[3]);U.far.value=d};
const shoot=dt=>{const t=cam0();cc=cc||t.map(v=>SP(17,.94,v));if(film&&film.cam<1){const q=film.cam=Math.min(1,(clock-film.at)/film.D),k=q*q*q*(q*(q*6-15)+10),f=film.from,c=t.map((v,i)=>i===1?f[1]*Math.pow(v/f[1],k):f[i]+(v-f[i])*k);cc=t.map((v,i)=>{const s=SP(17,.94,c[i]);s.v=dt?(c[i]-film.c[i])/dt:0;return s});film.c=c;return place(c,to(lx,lean[0]*k,dt),to(ly,lean[1]*k,dt),0)}
 const c=cc.map((s,i)=>to(s,t[i],dt));place(c,to(lx,lean[0],dt),to(ly,lean[1],dt),Math.min(.1,Math.abs(cc[4].v)*.09+Math.abs(cc[0].v)*.0012))};
let kind0=null;const size=()=>{frameTo(cam);const k=mob()+(VP.w<VP.h?2:0);if(kind0!==k){kind0=k;cc=null;if(film)cut();grid();plan();ready8();if(up){lit=4;change()}}};
/* ---------- the opening: the preloader's keyboard turns into the wall ----------
   1. The wall draws the keyboard itself, key for key, in the very place where the preloader shows it.
   2. The camera pulls back. The dark keys slide into the grid and the rest of the wall comes up around them.
   3. R, 2, 0 and 8 lift off and grow. Each one is made of keys: over its place it comes apart, and those keys drop in as the letter. */
const inkT=(()=>{const c=document.createElement('canvas');c.width=2048;c.height=512;const g=c.getContext('2d');[...'R208'].forEach((k,i)=>{g.save();g.translate(i*512+256,256);g.scale(6.656,6.656);g.translate(-50,-50);g.fill(new Path2D(D.glyph[k]),k==='R'?'evenodd':'nonzero');g.restore()});const x=new THREE.CanvasTexture(c);x.anisotropy=4;return x})();
const flyMat=new THREE.ShaderMaterial({uniforms:{far:U.far,dim:{value:0},gnd:U.gnd,ink:{value:inkT}},vertexShader:`attribute float top;attribute vec3 c1;attribute vec3 c2;attribute vec4 part;attribute vec4 st;varying vec3 a;varying vec3 b;varying float t;varying vec2 q;varying vec4 s;varying float n;varying float z;
void main(){t=top;a=c1;b=c2;s=st;n=part.x;q=(part.yz+position.xz*part.w-.5)/st.w+.5;vec4 v=modelViewMatrix*instanceMatrix*vec4(position,1.);z=-v.z;gl_Position=projectionMatrix*v;}`,
fragmentShader:`uniform sampler2D ink;uniform float far;uniform float dim;uniform vec3 gnd;varying vec3 a;varying vec3 b;varying float t;varying vec2 q;varying vec4 s;varying float n;varying float z;
void main(){vec3 k=b;if(t>.5){k=a*(1.+.084*s.y);k=mix(k,vec3(.1216,.1608,.2),texture2D(ink,vec2((n+clamp(q.x,.01,.99))/4.,1.-q.y)).a*s.x);}gl_FragColor=vec4(mix(k,gnd,max(max(dim,s.z),smoothstep(far*1.05,far*1.75,z))),1.);}`});
/* part: letter, and which piece of the big key this is. st: how strong the printed letter is, brightness, fade to the ground colour, size of the printed letter */
const pool=(g,n)=>{for(const [k,s] of [['c1',3],['c2',3],['part',4],['st',4]])g.setAttribute(k,new THREE.InstancedBufferAttribute(new Float32Array(n*s),s).setUsage(THREE.DynamicDrawUsage));const m=new THREE.InstancedMesh(g,flyMat,n);m.frustumCulled=false;m.visible=false;scene.add(m);return m};
const DEEP=.378,big=pool(capGeometry(1,1,[[-DEEP,0,.2],[0,0,.2]],6),4),small=pool(capLite(1,3.7,.185,2),640);let tray=null;
const M4=new THREE.Matrix4(),VA=new THREE.Vector3(),VB=new THREE.Vector3(),VS=new THREE.Vector3(),QA=new THREE.Quaternion(),QB=new THREE.Quaternion(),Q0=new THREE.Quaternion(),EU=new THREE.Euler(),AX=new THREE.Vector3();
const set=(m,i,p,q,x,y,z,s)=>{m.setMatrixAt(i,M4.compose(p,q,VS.set(x,y,z)));m.geometry.attributes.st.setXYZW(i,...s)},gone=(m,i)=>m.setMatrixAt(i,M4.makeScale(0,0,0)),tint=(m,i,p)=>{m.geometry.attributes.c1.setXYZ(i,...p[0]);m.geometry.attributes.c2.setXYZ(i,...p[1])},sent=m=>{m.instanceMatrix.needsUpdate=true;for(const k of ['c1','c2','part','st'])m.geometry.attributes[k].needsUpdate=true};
/* which key of the block becomes which key of the letter: the shortest way for all of them together. Worked out behind the preloader, once */
let film=null,flock=null,warm=0;const plan=()=>{const was=[lit,typed];lit=4;typed='';const o=shape();lit=0;shape();[lit,typed]=was;const L=[[],[],[],[]];for(let i=0;i<N;i++)if(o.p[i]){let b=0,m=1e9;for(let k=0;k<4;k++){const p=spot(k),d=Math.hypot(X[i]-p[0],Z0[i]-p[1]);if(d<m){m=d;b=k}}L[b].push(i)}
 let at=0;flock=L.map((c,k)=>{const n=Math.ceil(Math.sqrt(c.length)),[sx,sz]=spot(k),B=[];for(let j=0;j<n*n;j++)B.push([j%n-(n-1)/2,Math.floor(j/n)-(n-1)/2]);
  const to=B.map((b,j)=>c[Math.floor(j*c.length/B.length)]),cost=(b,i)=>(X[i]-sx-b[0])**2+(Z0[i]-sz-b[1])**2;
  for(let g=0,more=true;more&&g<30;g++){more=false;for(let i=0;i<B.length;i++)for(let j=i+1;j<B.length;j++)if(cost(B[i],to[j])+cost(B[j],to[i])<cost(B[i],to[i])+cost(B[j],to[j])-1e-6){const v=to[i];to[i]=to[j];to[j]=v;more=true}}
  const f={n,from:at,x:sx,z:sz,p:k===3?2:1,bits:B.map((b,j)=>({x:b[0],z:b[1],i:to[j],r:(b[0]+b[1])/(2*n)+.5,k:Math.random(),e:Math.abs(b[0])===(n-1)/2&&Math.abs(b[1])===(n-1)/2}))};
  f.bits.forEach((b,j)=>{const q=at+j;tint(small,q,PAL[f.p]);small.geometry.attributes.part.setXYZW(q,k,(b.x+.5*n)/n,(b.z+.5*n)/n,1/n);gone(small,q)});tint(big,k,PAL[f.p]);big.geometry.attributes.part.setXYZW(k,k,.5,.5,1);gone(big,k);at+=B.length;return f});small.count=Math.min(640,at);sent(small);sent(big);warm=3;big.visible=small.visible=true};
const cut=()=>{film=null;lit=4;big.visible=small.visible=false;if(tray)tray.visible=false;enter();U.kbm.value=0;relight()};
/* a spot on the screen, on the wall at height y */
const flat=new THREE.Plane(new THREE.Vector3(0,1,0),0),cast=(px,py,y=0)=>{const c=gl.domElement;ndc.set(px/c.clientWidth*2-1,1-py/c.clientHeight*2);ray.setFromCamera(ndc,cam);flat.constant=-y;ray.ray.intersectPlane(flat,hit);return[hit.x,hit.z]};
const lies=(q,y)=>{const mx=q.left+q.width/2,my=q.top+q.height/2,a=cast(q.left,my,y)[0],b=cast(q.right,my,y)[0],c=cast(mx,q.top,y)[1],d=cast(mx,q.bottom,y)[1];return{x:(a+b)/2,z:(c+d)/2,w:b-a,h:d-c}};
const begin=b=>{const end=cam0(),from=[75,gl.domElement.clientWidth/b.unit,0,end[3],0];lx.x=ly.x=lx.v=ly.v=0;place(from,0,0,0);cam.updateMatrixWorld();cc=null;
 for(let i=0;i<N;i++){H[i]=TH[i]=HH[i]=-14;V[i]=W[i]=WV[i]=0;TP[i]=CT[i]=0;P1.set(PAL[0][0],i*3);P2.set(PAL[0][1],i*3)}KB.fill(0);tone=0;wave=null;wet=false;NEXT=null;lit=0;
 const tr=lies(b.plate,-.336),free=new Uint8Array(N);NEXT=shape();nextAt=clock;crest=.5;fresh=clock+4;
 for(let i=0;i<N;i++){const d=Math.hypot(Math.max(0,Math.abs(X[i]-tr.x)-tr.w/2),Math.max(0,Math.abs(Z0[i]-tr.z)-tr.h/2));delay[i]=d?.1+d/50+KV[i]*.09:.2+KV[i]*.12}
 for(const q of b.dark){const k=lies(q,0);let m=1e9,j=0;for(let i=0;i<N;i++){if(free[i])continue;const d=(X[i]-k.x)**2+(Z0[i]-k.z)**2;if(d<m){m=d;j=i}}free[j]=1;H[j]=TH[j]=HH[j]=0;delay[j]=-1;KB.set([k.x-X[j],k.z-Z0[j],(k.w-.92)/2,(k.h-.92)/2],j*4)}
 geo.attributes.kb.needsUpdate=geo.attributes.c1.needsUpdate=geo.attributes.c2.needsUpdate=geo.attributes.h.needsUpdate=true;U.kbm.value=1;
 if(tray){scene.remove(tray);tray.geometry.dispose()}tray=pool(capGeometry(tr.w,tr.h,[[-.657,0,.36],[0,0,.36]],6),1);tint(tray,0,[rgb('#2B3744'),rgb('#151C23')]);tray.at=tr;
 stir(2);film={at:clock,D:1.350,cam:0,from,c:from,done:0,keys:b.keys.map((q,i)=>({...lies(q,0),t:.09+i*.1,f:flock[i],hits:0,done:new Set()}))};big.visible=small.visible=tray.visible=true;for(let i=0;i<small.count;i++)gone(small,i);
 play(0);draw();cue(.78,()=>film&&enter())};
/* one moment of it. Everything follows from the time alone, so a slow computer drops frames but never gets out of step */
const FLY=.74,SPLIT=.5,play=t=>{const m=mob(),w0=film.from[1],w1=cam0()[1],wide1=film.c[1],z0=film.from[3];U.kbm.value=1-smoother((t-.06)/.62);
 {const k=clamp((t-.05)/.6,0,1);tray.visible=k<1;set(tray,0,VA.set(tray.at.x,-.336-13*k*k,tray.at.z),Q0,1,1,1,[0,0,smooth(k*1.9),1]);sent(tray)}
 let open=0;film.keys.forEach((K,i)=>{const f=K.f,tt=t-K.t,u=clamp(tt/FLY,0,1),go=smooth(u),up=1-(1-u)**3,arc=Math.sin(Math.PI*u),by=(a,b,k)=>(a/w0+(b/w1-a/w0)*k)*wide1,s=by(K.w,f.n,go),side=Math.sign(f.x-K.x);
  VA.set(by(K.x,f.x,go),(up*(m?3.5:4.5)+arc*(i===3?2:i?1.5:1))*wide1/w1,by(K.z-z0,f.z-z0,go)+z0+arc*(m?[2,-4,1,9]:[4,-2.5,-3,8])[i]*wide1/w1);QA.setFromEuler(EU.set(.5*arc,0,-side*.34*arc));const print=1+.800*smooth(u),lift=clamp(tt/.2,0,1);
  if(tt<SPLIT){open++;set(big,i,VA,QA,s,s,s*(1+(K.h/K.w-1)*(1-u)),[1,lift,0,print]);return}
  gone(big,i);const c=s/f.n;
  f.bits.forEach((b,j)=>{const q=f.from+j,k=clamp((tt-SPLIT-b.r*.2-b.k*.02)/(.36+b.k*.03),0,1);
   if(k>=1){if(K.done.has(j-1e4))return;K.done.add(j-1e4);gone(small,q);if(!K.done.has(b.i)){K.done.add(b.i);const w=b.i;TH[w]=H[w]=1.5;TP[w]=f.p;V[w]=-15;delay[w]=-1;P1.set(PAL[f.p][0],w*3);P2.set(PAL[f.p][1],w*3)}stir();if(++K.hits===Math.round(f.bits.length*.5))splash(f.x,f.z,26,3.5);return}
   open++;const e=smooth(k),pop=Math.sin(Math.PI*k);VB.set(b.x*c,0,b.z*c).applyQuaternion(QA).add(VA);VB.x+=(X[b.i]-VB.x)*e;VB.z+=(Z0[b.i]-VB.z)*e;VB.y+=(1.5-VB.y)*k*k+pop*(1.1+b.k*.5);
   QB.setFromAxisAngle(AX.set(b.k-.5,0,b.r-.5).normalize(),pop*.22);QB.multiply(QA.clone().slerp(Q0,smooth(k*1.6)));const w=(c+(.92-c)*smooth((tt-SPLIT)/.12))*(b.e?.86+.14*e:1);set(small,q,VB,QB,w,.92-.48*smooth((tt-SPLIT-b.r*.12)/.16),w,[1-smooth(k*2.2),1,0,print])})});
 sent(big);sent(small);if(!open){big.visible=small.visible=false;film=null;lit=4;nextIdle=clock+6;U.kbm.value=0;cue(.12,()=>relight())}};
let up=false;const stamp=i=>{lit=i+1;const [x,z]=spot(i);change(x,z,80,0);splash(x,z,34,3.5)};
/* no preloader to take over from: the wall comes up by itself, and the letters are punched in */
const rise=()=>{if(up)return;up=true;enter();if(calm||scrollY>VP.h*.3){lit=4;change(0,10,46);return}lit=0;change(0,14,58,.5);[0,1,2,3].forEach(i=>cue(.62+i*.17,()=>stamp(i)))};
const arm=()=>{if(calm||!R208Loader.busy())return false;R208Loader.handoff=(r,b)=>{if(up||scrollY>VP.h*.3)return null;up=true;begin(b);return true};return true};
/* the light goes on or off: it spreads from where the switch was pressed, and the keys flinch as it passes */
const relight=(x=spot(3)[0],z=spot(3)[1],now)=>{look=theme()==='light'?1:0;fresh=clock+1.4;if(now||calm){CT.fill(look);tone=look;for(let i=0;i<N;i++)paint(i);wave=null}else if(CT[0]!==look||CT[N-1]!==look||tone!==look)wave={x,z,at:clock}};
said.add((t,p)=>{if(!ON||film)return;if(S>.6||calm)return relight(0,0,1);const q=p?cast(p[0],p[1]):[0,-6];relight(q[0],q[1])});
/* ---------- the way down, held by the scroll: S runs from 0 to 1, and back ----------
   The keys of the 8 come out of the wall and close up into one key that turns to face the visitor. From its empty place a wave spreads that turns
   the wall into the colour of the next section, and takes R, 2 and 0 with it. At S = SW the key is handed to the switch below. */
let FL,WD,OWN;const ready8=()=>{const f=flock[3],[x,z]=spot(3);FL=new Uint8Array(N);WD=new Float32Array(N);OWN=new Uint8Array(N);for(let i=0;i<N;i++)WD[i]=Math.hypot(X[i]-x,Z0[i]-z)+KV[i]*2;f.cells={};f.bits.forEach(b=>{OWN[b.i]=1;(f.cells[b.i]=f.cells[b.i]||[]).push(b)})};
const paint=i=>{P1.set(PALS[CT[i]][TP[i]][0],i*3);P2.set(PALS[CT[i]][TP[i]][1],i*3)},turn=(i,v,o)=>{const was=FL[i];if(was===v)return;FL[i]=v;fresh=clock+1.2;wet=true;stir();delay[i]=-1;
 if(!v){TH[i]=o.h[i];TP[i]=o.p[i];if(OWN[i]){H[i]=1.5;V[i]=-14;paint(i)}else{V[i]+=o.h[i]?7:4;WV[i]-=2.5}}
 else{TH[i]=0;TP[i]=v===2?3:0;if(!was&&OWN[i]){H[i]=-1.8;V[i]=0;paint(i)}else{V[i]+=5;WV[i]-=4}}};
/* the road of that key across the screen, in pixels: from the letter to its place on the switch */
const focal=()=>VP.h/2/Math.tan(cam.fov*Math.PI/360),road=S=>{const f=flock[3],e=smooth((S-.05)/.86),b=landing(),v=VB.set(f.x,1.5,f.z).applyMatrix4(cam.matrixWorldInverse),w0=f.n*focal()/-v.z,x0=VP.w/2-v.x*focal()/v.z,y0=VP.h/2+v.y*focal()/v.z,w=(w0+(b.w-w0)*e)*(1+.24*smooth((S-.03)/.2)*(1-smooth((S-.5)/.4))),x=x0+(b.x-x0)*e,y=y0+(b.y-y0)*e-VP.h*.05*Math.sin(Math.PI*clamp(S/SW,0,1));return{left:x-w/2,top:y-w/2,width:w,height:w}};
/* what lies behind the keys: the colour of the wall, turning into that of the next section */
const setGround=g=>{const n=U.gnd.value;for(let c=0;c<3;c++){const a=GND[0][c]+(GND[1][c]-GND[0][c])*tone,b=NEXTC[look][c];n.setComponent(c,a+(b-a)*g)}ground.setRGB(n.x,n.y,n.z);return n};
const FACE=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),Math.PI/2),ground=new THREE.Color(),leave=S=>{if(calm)return;if(film||!up){setGround(0);return}
 const g=smooth((S-.2)/.27),n=setGround(g);U.dim.value=smooth((S-.43)/.14);
 const f=flock[3],o=typed||lit<4?null:shape(),r=S<.06?-1:(S-.06)/.36*(mob()?50:80);if(!o)return;
 let all0=true;for(const b of f.bits){b.at=1-clamp((S-.02-b.r*.1-b.k*.02)/.14,0,1);if(b.at>0)all0=false}
 for(let i=0;i<N;i++)if(!OWN[i])turn(i,WD[i]<r?2:0,o);for(const i in f.cells)turn(+i,f.cells[i].every(b=>b.at>=1)?0:WD[i]<r?2:1,o);
 const on=S>.02&&S<SW;big.visible=on&&all0;small.visible=on&&!all0;if(!on)return;
 cam.updateMatrixWorld();cam.matrixWorldInverse.copy(cam.matrixWorld).invert();const q=road(S),F=focal(),z=f.n*F/q.width,turnTo=smoother((S-.05)/(SW-.08)),print=1.550-.450*smooth((S-.2)/.18),glow=1-turnTo;
 VA.set((q.left+q.width/2-VP.w/2)/F*z,(VP.h/2-q.top-q.height/2)/F*z,-z).applyMatrix4(cam.matrixWorld);QA.copy(Q0).slerp(QB.copy(cam.quaternion).multiply(FACE),turnTo);
 if(all0){for(let k=0;k<3;k++)gone(big,k);set(big,3,VA,QA,f.n,f.n,f.n,[1,glow,0,print]);sent(big);return}
 for(let k=0;k<small.count;k++)gone(small,k);f.bits.forEach((b,j)=>{const k=b.at;if(k>=1)return;const e=smooth(k),pop=Math.sin(Math.PI*k);VB.set(b.x,0,b.z).applyQuaternion(QA).add(VA);VB.x+=(X[b.i]-VB.x)*e;VB.z+=(Z0[b.i]-VB.z)*e;VB.y+=(1.5-VB.y)*e+pop*(.6+b.k*.5);
  QB.setFromAxisAngle(AX.set(b.k-.5,0,b.r-.5).normalize(),pop*.22);QB.multiply(QA.clone().slerp(Q0,smooth(k*1.3)));const w=1-.08*smooth(k*6);set(small,f.from+j,VB,QB,w*(b.e?.9+.1*e:1),.92-.48*smooth(k*4),w*(b.e?.9+.1*e:1),[1-smooth(k*2),glow+(1-glow)*k,0,print])});sent(small)};
size();let nextIdle=9,acc=0,seenS=-1,seenCam=0;
/* one moment of the wall. Says whether anything on it changed */
const step=(dt,S)=>{if(film)play(clock-film.at);shoot(dt);
 if(film&&S>.004){cut();change(0,-6,90,.2)}if(typed&&S>.012){typed='';change(0,-6,120,.2)}if(typed&&clock-typedAt>2.6){typed='';change(0,mob()?-12:-6,80,.5)}
 if(wave){const r=(clock-wave.at)*74;let left=false;for(let i=0;i<N;i++)if(CT[i]!==look){if(Math.hypot(X[i]-wave.x,Z0[i]-wave.z)+KV[i]*2.5<r){CT[i]=look;WV[i]-=4;V[i]-=3}else left=true}fresh=clock+1;wet=true;stir();if(!left)wave=null}
 tone+=(look-tone)*(film||wave&&clock-wave.at<.12?0:1-Math.exp(-dt*5));if(Math.abs(look-tone)<.003&&!film)tone=look;leave(S);
 if(NEXT){const t=clock-nextAt;let left=false;for(let i=0;i<N;i++){if(delay[i]<0)continue;if(FL[i]){delay[i]=-1;continue}if(delay[i]>t){left=true;continue}const h=NEXT.h[i],d=h-TH[i];if(Math.abs(d)>.05&&TH[i]>-9)V[i]+=d>0?7:-3;if(crest)WV[i]-=crest*3.2;TH[i]=h;TP[i]=NEXT.p[i];delay[i]=-1}fresh=clock+1.3;wet=wet||crest>0;stir();if(!left)NEXT=null}
 /* nobody touching it: a slow hand wanders over the logo, and now and then the four keys are pressed in order */
 const idle=clock-pt.seen>1.8,rich=level<1&&!soft;if(idle&&S<.02&&up&&lit===4&&!calm&&level<4){const a=clock*.55;pt.x=Math.sin(a*1.3)*(mob()?9:24);pt.z=-5+Math.sin(a*2.1)*9;pt.f+=(.8-pt.f)*.03;if(clock>nextIdle&&!typed){nextIdle=clock+(rich?7:10);[0,1,2,3].forEach(i=>cue(i*.17,()=>splash(...spot(i),30,3.2),'idle'))}}else if(idle){pt.f*=Math.exp(-dt*4);if(pt.f<.004)pt.f=0;nextIdle=Math.max(nextIdle,clock+3)}
 const ox=pt.sx,oz=pt.sz,kp=1-Math.exp(-dt*18);pt.sx+=(pt.x-pt.sx)*kp;pt.sz+=(pt.z-pt.sz)*kp;const go=Math.min(60,Math.hypot(pt.sx-ox,pt.sz-oz)/Math.max(dt,.004))*pt.f;
 if(!calm){if(go>1.5&&(rich||!idle)&&S<.3){const g=go*.11*dt*60,x0=pt.sx,z0=pt.sz;for(let i=0;i<N;i++){const dz=Z0[i]-z0;if(dz>4||dz<-4)continue;const dx=X[i]-x0,q=dx*dx+dz*dz;if(q<14)WV[i]-=g*Math.exp(-q/3)}wet=true;stir()}
  if(wet){acc=Math.min(acc+dt,.05);while(acc>=.0165&&wet){acc-=.0165;water(.0165)}stir(.1)}}
 U.pt.value.set(pt.sx,pt.sz,calm?0:pt.f);U.sw.value.x=clock*1.1;
 const run=clock<awake||film;if(run){const n=dt>.019?2:1,h=dt/n;let m=0;for(let i=0;i<N;i++){const t=TH[i],kk=150+KV[i]*70,dd=calm?30:t>.3?13.5:18;let x=H[i],v=V[i];for(let j=0;j<n;j++){v+=((t-x)*kk-v*dd)*h;x+=v*h}H[i]=x;V[i]=v;HH[i]=x+W[i];const q=(v<0?-v:v)+(t-x>0?t-x:x-t)*4;if(q>m)m=q}if(m>.03)stir(.1);geo.attributes.h.needsUpdate=true}
 const tinted=clock<fresh;if(tinted){const ec=1-Math.exp(-dt*10);for(let i=0;i<N;i++){const p=PALS[CT[i]][TP[i]],a=p[0],b=p[1],j=i*3;for(let c=0;c<3;c++){P1[j+c]+=(a[c]-P1[j+c])*ec;P2[j+c]+=(b[c]-P2[j+c])*ec}}geo.attributes.c1.needsUpdate=geo.attributes.c2.needsUpdate=true}
 if(warm&&!--warm&&!film)big.visible=small.visible=false;
 const k=cam.position.x*3+cam.position.y*5+cam.position.z*7+pt.sx*pt.f+pt.sz*pt.f+S*900,moved=Math.abs(k-seenCam)>.002;seenCam=k;return run||tinted||moved||tone!==look||S>.02||!calm&&(level<4||clock-pt.seen<6)};
const begun=()=>{if(R208Loader.busy()){arm();document.addEventListener('r208:reveal',rise,{once:true});setTimeout(rise,14000)}else rise()};begun();
if(document.fonts)document.fonts.addEventListener('loadingdone',()=>{cache={};if(ON&&up&&typed)change(0,mob()?-12:-6,95,.3)});
return{scene,cam,ground,step,size,road,film:()=>!!film,
 again:play=>{relight(0,0,1);NEXT=null;typed='';lit=4;if(play&&!calm&&R208Loader.busy()){up=false;begun()}else{up=true;change(0,10,60,.4)}},
 knock:()=>{const [x,z]=spot(3);splash(x,z,30,3.2)}}})();
/* ================= everything after it: the key ================= */
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(26,1,1,80);cam.position.z=5/Math.tan(13*Math.PI/180);
let shade=1,cast8=true;const kit=R208.kit({gl,scene,fine,level,changed:()=>{force=true}}),{col,mat,real,studio,balls,NAMES,mesh,capG,letter,sheet,at,G,parts,sun,paintAll}=kit;
said.add(()=>{paintAll();force=true});
const sw=new THREE.Group();scene.add(sw);
parts.forEach(p=>sw.add(p));
const home=[2.5,1.360,.87,1.120,.62,.42,.17,0],away=[6.350,4.250,2.950,1.750,.05,-1.150,-2.450,-4.050],mid=[.03,.55,.34,.3,.57,.2,.35,.08];
/* ---------- the project keys and the R, 2, 0 ---------- */
/* the project pictures are unpacked away from the page's own thread, no bigger than this screen can show, and handed to the graphics card one at a time */
const queue=[],picture=async(p,t)=>{const f=mob()||level>2?p[5]:p[0],n=f.split('/').pop().replace('.webp','');try{if(!/^http/.test(location.protocol)||!f||new URL(f,location.href).origin!==location.origin)throw 0;t.image=await createImageBitmap(await(await fetch(f)).blob(),{imageOrientation:'flipY'});t.flipY=false}catch(e){/* opened straight from a folder: the pictures come along inside a script */if(!/^http/.test(location.protocol)&&!window.R208_PICS)await new Promise(r=>{const s=document.createElement('script');s.src='work/pics.js';s.onload=s.onerror=r;document.head.append(s)});if(window.R208_PICS?.[n]){const im=new Image;im.src=window.R208_PICS[n];await ready(im);t.image=im}else{/* no picture that may be drawn here: the name on a plain key */const c=document.createElement('canvas'),g=c.getContext('2d');c.width=720;c.height=540;g.fillStyle='#2B3744';g.fillRect(0,0,720,540);g.fillStyle='#F5F6F7';g.textAlign='center';let z=64;do g.font='700 '+z--+'px Unbounded,sans-serif';while(g.measureText(p[1]).width>600&&z>20);g.fillText(p[1],360,290);t.image=c}t.flipY=true}t.needsUpdate=true;queue.push(t);force=true};
const wk=new THREE.Group();scene.add(wk);/* the picture has the outline of the key's flat top, with an even edge around it */
const wg=capG(4.3,3.3,.95),photo=sheet(3.560,2.560,.21),keys=D.work.map((p,i)=>{const t=new THREE.Texture();t.encoding=THREE.sRGBEncoding;t.anisotropy=level<2?8:2;t.repeat.set(.92,.882);t.offset.set(.04,.059);picture(p,t);const f=new THREE.Mesh(photo,new THREE.MeshBasicMaterial({map:t}));f.position.y=.956;const inner=G(mesh(wg,mat.slate),f);inner.rotation.x=Math.PI/2;const g=G(inner);g.userData={i,inner,map:t};wk.add(g);return g});
const row=['R','2','0'].map(c=>{const l=letter(c);l.position.y=1.140;const k=G(mesh(capG(),mat.white),l);scene.add(k);return k});
/* the step down from real light to painted light, while the page runs */const cheapen=()=>{document.body.classList.add('lite');R208.lite=true;if(!fine)return;fine=false;kit.cheapen()};
/* ---------- weight ---------- */
const pose={x:SP(30,.95),y:SP(30,.88,-9.5),s:SP(30,.95,.9),rx:SP(34,.95,.52),ry:SP(34,1,-.62),sh:SP(26,1)};
/* is the keyboard preloader on screen? then its 8 becomes this 8 */
const hatch=!WALL&&!calm&&R208Loader.busy();let low=false,seated=true,onWall=null;
/* every part has its own springs, so the stack stretches, twists and settles like loose pieces */
const rig=parts.map((_,i)=>({ex:SP(190-i*11,.72),tw:SP(150-Math.abs(i-3.5)*26,.5,-.62),fo:SP(95,.55),hv:SP(260,.5),pop:0,drop:{x:calm||hatch||i===7?0:12,v:0,on:i===7?1:0,hit:0},hop:SP(58,.72),up:SP(74,.66,hatch&&i>1?-8:0),on:!(hatch&&i>1)}));
const P=SP(2200,.8),pullS=SP(420,.95),jolt=SP(300,.24),tx=SP(170,.3),tz=SP(170,.3),lx=SP(38,1),ly=SP(38,1),F=SP(420,1),R=SP(240,1,-.62);
row.forEach(g=>g.userData={push:SP(2200,.8),lift:SP(160,.5),fall:{x:12,v:0,on:0,hit:0},down:0});keys.forEach((g,i)=>Object.assign(g.userData,{push:SP(420,.4),lift:SP(120,.6),y:SP(70,.86,12)}));const eightFx={lift:SP(160,.5)};
kick=(i,d)=>{if(!calm){rig[i].tw.v+=d*7;rig[i].ex.v+=.5}};
/* falling pieces: gravity, one small bounce */
const fall=(d,dt,g=85)=>{if(calm){d.x=d.on?0:12;return}if(!d.on||!d.x&&!d.v)return;const n=Math.ceil(dt/.005),h=dt/Math.max(1,n);for(let i=0;i<n;i++){d.v-=g*h;d.x+=d.v*h;if(d.x<0){d.x=0;if(d.v<-5){const hard=!d.hit;d.hit=1;d.v*=-.2;if(hard)return true}else d.v=0}}};
/* ---------- pointer: press, spin, pull ---------- */
let runs=0,held=false,want=0,auto=0,spin=0,sv=0,pull=0,drag=null,wx=0,sec='hero',lean=[0,0],count=0,hov={},touched=0,moved=0;
const ray=new THREE.Raycaster(),nd=new THREE.Vector2(),over=(e,o)=>{nd.set(e.clientX/VP.w*2-1,1-e.clientY/VP.g*2);ray.setFromCamera(nd,cam);return ray.intersectObjects(o,true)[0]};
const up3=(h,l)=>{let o=h&&h.object;while(o&&!l.includes(o))o=o.parent;return l.indexOf(o)};
let was=0,tapVol=0;
/* the key is thrown hard, so it lands about 20 ms later; on the way back it takes about 30 */
const throwKey=(s,d)=>{if(d)s.x=Math.max(s.x,.6);s.v=d?70:-38},sync=vol=>{const d=want||auto?1:0;if(d===was)return;was=d;throwKey(P,d);hit(d,vol??(want?1:tapVol),pose.x.x/vis()*.7,d?.02:.03)};
const tap=(n=.09,f,vol=0)=>{auto=1;tapVol=vol;sync(vol);cue(n,()=>{auto=0;sync(vol);f&&f()},'tap')},nudge=h=>{const px=(h.point.x-pose.x.x)/pose.s.x,py=h.point.y-pose.y.x-1.5*pose.s.x;tz.v-=clamp(px,-1.5,1.5)*1.3;tx.v-=clamp(py,-1.5,1.5)*.9};
on('pointerdown',e=>{touched=clock;if(e.target.closest('a,button,.line,header,.sheet,input,textarea')||e.button||sec==='hero'&&S<.9)return;const h=sw.visible&&over(e,[sw]),w=wk.visible?up3(over(e,keys),keys):-1,r=row[0].visible?up3(over(e,row),row):-1;
 if(r>=0){dropKey(r,1);cue(.09,()=>dropKey(r,0));return}
 if(h||w>=0||sec==='work'||sec==='hero'||sec==='services'){drag={x:e.clientX,y:e.clientY,lx:e.clientX,far:0,h:!!h,w};sv=0;if(w>=0)keys[w].userData.push.v+=5;if(h){const d=drag;d.p0=held?1:0;d.press=()=>{if(d.hit)return;d.hit=1;if(loose()){const i=up3(h,parts);if(i>=0)pick(i);return}nudge(h);if(d===drag){want=1;sync(1)}else tap(.085,0,1);if(sec==='contact')cue(.22,()=>$('go').click())};if(!loose())if(e.pointerType==='touch')cue(.09,()=>{if(d===drag&&d.far<6)d.press()});else d.press()}if(e.pointerType==='mouse')document.body.style.userSelect='none'}});
on('pointermove',e=>{if(e.pointerType==='mouse')lean=[e.clientX/VP.w-.5,e.clientY/VP.h-.5];if(!drag){if(e.pointerType==='mouse'){const free=!e.target.closest('a,button')&&!(sec==='hero'&&S<.9);const on=free&&sw.visible&&over(e,[sw]),l=e.target.closest('.lab');hov={sw:!!on,p:l?+l.dataset.i:on&&loose()?up3(on,parts):-1,w:free&&wk.visible?up3(over(e,keys),keys):-1,r:free&&row[0].visible?up3(over(e,row),row):-1};document.body.style.cursor=hov.p>=0?'pointer':hov.sw||hov.w>=0||hov.r>=0?'grab':''}return}
 const dx=e.clientX-drag.lx,dtm=Math.max(4,e.timeStamp-moved);moved=e.timeStamp;drag.lx=e.clientX;drag.far=Math.max(drag.far,Math.hypot(e.clientX-drag.x,e.clientY-drag.y));document.body.style.cursor='grabbing';
 if(sec==='work'){pullWork(e,dx,dtm);return}if(drag.far>6&&want){want=0;sync(.7)}spin+=dx*.0085;sv=mix(sv,dx*.0085/dtm*1000,.35);if(drag.h&&sec==='hero'&&e.pointerType==='mouse')pull=clamp(drag.p0+(drag.y-e.clientY)/VP.h*2.3,0,1)},{passive:true});
const drop=e=>{if(!drag)return;touched=clock;if(e.type==='pointerup'&&drag.press&&!drag.hit&&drag.far<9&&!(e.button>0)){const d=drag;drag=null;d.press();drag=d}if(e.timeStamp-moved>80)sv=0;if(want){want=0;sync(1)}if(sec==='work'){if(drag.far<6&&drag.w>=0){if(drag.w===work){keys[work].userData.push.v+=9;hit(1);cue(.085,()=>hit(0));cue(.16,()=>$('wl').click())}else toWork(drag.w)}else if(e.type==='pointerup'&&drag.y0!=null){const m=cur-drag.i,f=m+sv*.2;toWork(Math.abs(m)<=.5&&Math.abs(f)>.14?drag.i+Math.sign(f):Math.round(cur+clamp(sv*.18,-1,1)),.55)}sv=0}const g=drag;drag=null;if(g.h&&sec==='hero'&&g.far>=9&&e.pointerType==='mouse'){const v=pull>(g.p0?.7:.25);if(v!==held)setOpen(v);else pull=v?1:0}else pull=held?1:0;document.body.style.userSelect=document.body.style.cursor=''};
on('pointerup',drop);on('pointercancel',drop);
const pin=n=>pinned(n)/VP.h*10;
/* ---------- the projects ----------
   There is one truth: how far the page is scrolled inside this section. A wheel, two fingers up or sideways, a swipe, a drag, the numbers and the arrow keys all move that.
   Every project has half a screen of scrolling to itself (the same numbers are in the stylesheet), and when the scrolling ends the page comes to rest on a project, the next one in the direction it was going.
   Before the first and after the last nothing holds the page, so it simply goes on */
const LEAD=.12,STEP=.5,workY=i=>plan.work.t+(LEAD+i*STEP)*VP.h,workAt=y=>clamp(((y-plan.work.t)/VP.h-LEAD)/STEP,0,ENDW);let aimW=0,wheelAt=-9e9,movedAt=0,movedY=-1,fingers=0,wax=0,way_=0,rested=false;
const toWork=(i,d)=>{i=clamp(i,0,ENDW);aimW=i;goto(workY(i),d||clamp(.5+Math.abs(workAt(sy)-i)*.13,.5,1.1))},shift=y=>{if(lenis)lenis.scrollTo(y,{immediate:true,force:true});else scrollTo({top:y,behavior:'instant'});sy=y};
const pullWork=(e,dx,dtm)=>{const go=-vis()/(mob()?3.5:5.7)/VP.w;if(drag.y0==null){if(drag.far<5)return;halt();drag.y0=scrollY;drag.x=e.clientX;drag.i=Math.round(workAt(scrollY));return}
 const want=drag.y0+(e.clientX-drag.x)*go*STEP*VP.h,y=clamp(want,Math.min(drag.y0,workY(0)),Math.max(drag.y0,workY(ENDW)));wx=(want-y)/VP.h/STEP*.3;shift(y);sv=mix(sv,dx*go/dtm*1000,.35)};
/* two fingers sideways (or a wheel with shift): the same road, and it stops at the first and the last project. Up and down is left alone */
on('wheel',e=>{const t=e.timeStamp;if(t-wheelAt>180)wax=way_=0;wheelAt=t;if(!ON||e.ctrlKey||sec!=='work'||Math.abs(pin('work'))>4||document.documentElement.classList.contains('still'))return;
 const u=e.deltaMode===1?33:e.deltaMode===2?VP.h:1;wax=wax*.75+Math.abs(e.deltaX);way_=way_*.75+Math.abs(e.deltaY);if(wax<=way_*1.1)return;e.preventDefault();e.stopImmediatePropagation();halt();
 const from=lenis?lenis.targetScroll:scrollY,y=clamp(from+e.deltaX*u,workY(0),workY(ENDW));if(Math.abs(y-from)<.5)return;if(lenis)lenis.scrollTo(y,{programmatic:false,lerp:.14});else shift(y)},{passive:false,capture:true});
for(const t of ['touchstart','touchend','touchcancel'])on(t,e=>{fingers=e.touches.length},{passive:true});
/* coming to rest */
const rest=()=>{const now=performance.now();if(Math.abs(sy-movedY)>.6){movedY=sy;movedAt=now;rested=false}if(calm||rested||drag||fingers||sec!=='work'||now<trips||now-wheelAt<110||!lenis&&now-movedAt<110)return;
 const y=lenis?lenis.targetScroll:sy,a=workY(0),b=workY(ENDW);if(y<=a+2||y>=b-2)return;const h=STEP*VP.h,r=(y-a)/h,i=Math.round(r),n=way>0?Math.ceil(r-30/h):Math.floor(r+30/h);rested=true;if(Math.abs(y-workY(i))<=3)return;aimW=n;trips=now+700;
 if(lenis)lenis.scrollTo(workY(n),{programmatic:false,lerp:.11});else goto(workY(n),.5)};
const P0=.22,PS=.096,toPart=i=>{const y=spotIn('services',P0+(i+.5)*PS),d=clamp(.9+Math.abs(y-scrollY)/VP.h*.16,1.1,2.1);goto(y,d);aimP=[i,performance.now()+d*1000]},
/* Enter opens the service that is shown. On the way to one it is the one that was asked for, and before any is picked it is the list of all eight */
allServ=$('cl').getAttribute('href'),going=()=>trips&&performance.now()<aimP[1],openPart=()=>{const i=going()?aimP[0]:$('cap').classList.contains('off')?-1:part,l=$('cl'),to=i<0?allServ:D.serv[D.part[i][0]][4];hit(1,.8);l.classList.add('down');if(i>=0)rig[i].hv.v+=9;cue(.1,()=>{hit(0,.8);l.classList.remove('down')});cue(.17,()=>{l.href=to;l.click()})},pick=i=>{hit(1,.8);cue(.085,()=>hit(0,.8));rig[i].hv.v+=9;toPart(i)};
all('#rail button').forEach(b=>b.onclick=()=>toPart(+b.dataset.i));labs.forEach((b,i)=>{b.onclick=()=>pick(i);b.onfocus=()=>hov={...hov,p:i};b.onblur=()=>hov={...hov,p:-1}});dots.forEach((b,i)=>b.onclick=()=>toWork(i));
on('keydown',e=>{if(/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))return;if(sec==='work'&&/Arrow(Left|Right)/.test(e.key))toWork((performance.now()<trips?aimW:work)+(e.key==='ArrowRight'?1:-1))});
/* a key on a real keyboard: a service by its letter from anywhere on the page, a project by its number, and R, 2, 0 and 8 where those keys stand */
R208.goto=goto;R208.homeKey=k=>{touched=clock;const i=D.part.findIndex(p=>D.serv[p[0]][0].toLowerCase()===k),r='r20'.indexOf(k);
 if(sec==='work'&&/^[1-9]$/.test(k)&&+k<=ENDW+1){const b=dots[k-1];b.classList.add('down');hit(1,.7);cue(.1,()=>{b.classList.remove('down');hit(0,.7)});toWork(k-1);return true}
 if(k==='enter'&&sec==='work'&&wk.visible){keys[work].userData.push.v+=9;hit(1);cue(.085,()=>hit(0));cue(.16,()=>$('wl').click());return true}
 if(k==='enter'&&(sec==='services'||going())){openPart();return true}
 if(k==='8'&&sw.visible){if(held){setOpen(false);return true}want=1;sync(1);cue(.09,()=>{want=0;sync(1)});if(sec==='contact')cue(.22,()=>$('go').click());return true}
 if(r>=0&&row[r].visible){dropKey(r,1);cue(.09,()=>dropKey(r,0));return true}
 if(i>=0){pick(i);return true}return false};
/* ---------- where everything goes ---------- */
let cur=0,stepAt=0,shipped=0,way=1,lastY=0,hid=false,nextPart=[0,0],nextWork=[0,0];const vis=()=>10*VP.w/VP.h,fit=()=>mob()?1:clamp(vis()/13,.6,1);
const settle=(mem,i,f)=>{if(mem[0]!==i){mem[0]=i;mem[1]=clock}else if(clock-mem[1]>.07)f(i)};
const list=['hero','services','work','team','process','contact'];
/* where the letter buttons begin, in the scene's own units */
let gut=0;const edge=()=>(VP.w/2-gut-54)*10/VP.h,gauge=()=>gut=parseFloat(getComputedStyle($('rail')).right)||0;gauge();
/* are the parts far enough from each other to be picked one by one? */
const loose=()=>sec==='hero'?pullS.x>.6:sec==='services'&&rig[0].ex.x>.6;
const tipText=$('tip');let tipShut='';const setOpen=(v,quiet)=>{if(v===held&&pull===(v?1:0))return;held=v;pull=v?1:0;touched=clock;tipShut=tipShut||tipText.textContent;tipText.textContent=v?(matchMedia('(pointer:coarse)').matches?D.say.openTouch:D.say.open):tipShut;$('shut').hidden=!v;if(!quiet&&!v)hit(1,.5)};$('shut').onclick=()=>setOpen(false);
on('keydown',e=>{if(e.key==='Escape'&&held)setOpen(false)});for(const n of ['wheel','touchmove'])on(n,()=>aimP[1]=0,{passive:true});
/* where the stack stands when it is open: the same place in the hero and in the services, so one runs into the other */
const openAt=m=>{const ov=m?.54:.67*clamp(VP.h/880,.84,1);return{s:ov,x:m?-.8:vis()*(fit()<1?.07:.14),y:-1.350*ov+(m?.95:-.25),rx:.36}};
/* how far the page has gone from the hero (0: it lets go) to the services (1: they take hold), and how far that has opened the key. It gets smaller a little ahead of opening, so there is room for the parts */
const leaving=()=>1-topOf('services')/VP.h,opening=(v=1)=>ease(clamp((leaving()-.42)/.95*v)),AHEAD=1.4;
/* never over the edge of the screen: as wide as it is, it gets exactly the room that is left */
const roomy=s=>Math.min(s,(vis()/2-SIDE*10/VP.h)/WIDE),within=(x,s)=>{const r=Math.max(0,vis()/2-SIDE*10/VP.h-WIDE*s);return clamp(x,-r,r)};
/* the closed key from the first screen to the services: one road, and only the scroll moves it along. On a wide screen it stands between the bar at the top and the bottom edge */
const upright=()=>mob()||fit()<1,closed=m=>{const k=smooth(prog('hero')),up=smooth(leaving()/.55),n=upright(),top=5-800/VP.h,low=200/VP.h-5,s=n?firstKey.s:roomy(Math.min(2.050,(top-low)/4.440));return{s,x:within(m?.03:vis()*(n?.08:.2),s),y:n?mix(firstKey.y,m?-.3:-1.3,up):mix(low+1.740*s,Math.min(-1.3,top-2.7*s),smooth(prog('hero')*.6+clamp(leaving())*.8)),rx:.52,ry:-.62+k*.2}};
const hopAt=()=>.9*glide((S-.46)/.22)*(1-glide((S-.8)/.15)),glide=v=>{v=clamp(v);return v*v*v*(v*(v*6-15)+10)};
/* ---------- the switch goes back together ----------
   The board lies in the middle and the other seven parts wait around it like the hours on a clock. One after the other, from the bottom of the switch to the top,
   each is lifted clear of everything, carried over the board, and set straight down. Its place follows from the scroll alone, so no two can ever meet. */
const CLOCK=3.45,START=.82,EACH=.142,LAST=.3,LIE=[0,0,0,.34,0,0,.4,0],CLEAR=[1,1.45,1.6,1.3,.9,.9,.9,0],Q=SP(190,1),spotOf=i=>{const a=-Math.PI/2+(6-i)*Math.PI*2/7;return[Math.cos(a)*CLOCK,Math.sin(a)*CLOCK]},SPOT=parts.map((_,i)=>i===7?[0,0]:spotOf(i));
const turnOf=(i,q)=>i===7?1:clamp((q-START-(6-i)*EACH)/LAST),fly=(i,q)=>{const k=turnOf(i,q),up=smooth(k/.36),go=1-smoother((k-.2)/.54),dn=clamp((k-.72)/.28),y=mix(mix(LIE[i],home[i]+CLEAR[i],up),home[i],dn*dn*(1.6-.6*dn));return[SPOT[i][0]*go,y,SPOT[i][1]*go,dn,k]};
const landed=parts.map(()=>true);
/* how far each part reaches from the middle, whichever way it is turned */
const REACH=parts.map(g=>{g.updateWorldMatrix(true,true);const inv=g.matrixWorld.clone().invert(),v=new THREE.Vector3(),at=new THREE.Matrix4();let r=0;g.traverse(o=>{if(!o.isMesh)return;at.multiplyMatrices(inv,o.matrixWorld);const p=o.geometry.attributes.position;for(let i=0;i<p.count;i+=3){v.fromBufferAttribute(p,i).applyMatrix4(at);r=Math.max(r,Math.hypot(v.x,v.z))}});return r});
const goal=()=>{const m=mob(),o={x:0,y:0,s:1,rx:.52,ry:-.62,ex:0,sh:0,fo:null,q:null,away:0};let n='hero';for(const k of list)if(topOf(k)<VP.h*.5)n=k;const fresh=n!==sec;sec=n;const away_=()=>{o.away=1;return pose.y.x<-1?-14:14};
 if(n==='hero'&&fresh)for(const k of ['cap','all','rail'])flag($(k),'off',true);
 if(n==='hero'){Object.assign(o,closed(m));o.ex=opening();const q=Math.max(ease(clamp(pullS.x)),opening(AHEAD));if(q>0){const a=openAt(m);for(const j in a)o[j]=mix(o[j],a[j],q);o.x=within(o.x,o.s)}}
 /* the switch leaves with the page, so the services keep hold of it until it is out of sight */
 const sv_=n==='services'||n==='work'&&pin('services')>-10;
 if(sv_){const p=prog('services'),f=(p-P0)/PS,e=Math.max(opening(),ease(clamp(pullS.x))),e1=Math.max(e,opening(AHEAD)),zr=clamp((f+1.2)/1.35),z=ease(zr),{s:ov,x:ox,y:oy}=openAt(m),h=closed(m);if(held&&opening()>=1)setOpen(false,1);o.ex=e;o.rx=mix(h.rx,.36,e1);o.ry=Math.max(h.ry,-.97+p*3.5);
  /* halfway between two parts the camera is halfway between them: the scroll moves it, not a timer */
  const c=clamp(f-.5,0,7),j=Math.min(6,Math.floor(c)),w=ease(clamp((c-j-.14)/.72)),foc=i=>{const s=[2.5,1.850,2.050,2.2,2.3,2.6,2.050,m?1.420:1.2][i]*(m?.62:fit()<1?fit()*.86:1);return upright()?Math.min(s,(m&&i>5?(VP.w-SIDE-gut-40)*5/VP.h:vis()*(m?.5:.315)-SIDE*10/VP.h-(m?.2:0))/Math.max(REACH[i],REACH[Math.min(7,i+1)],m&&i?REACH[i-1]:0)):s},yy=i=>-(away[i]+mid[i]*.9)*foc(i)*Math.cos(.36)+(m?1.9:0);
  o.fo=[j,w,z];/* from the whole key to one part of it: first that part comes to the middle, then it grows, so the board is out of sight before it is too wide */
  const s0=mix(h.s,ov,e1),y0=mix(h.y,oy,e1),s1=mix(foc(j),foc(j+1),j===5?ease(clamp(w*1.7)):w),y1=mix(yy(j),yy(j+1),w),C=m?1.9:0,zs=ease(clamp((zr-.32)/.68));o.s=mix(s0,s1,zs);o.x=mix(within(mix(h.x,ox,e1),s0),m?mix(-.2,(SIDE-gut-40)*5/VP.h,j===6?1:j===5?w:0):Math.min(vis()*.185,edge()-mix(foc(j),foc(j+1),w)*1.260)+(j===6?w*(upright()?.18:.5):0),zs);o.y=C-mix((C-y0)/s0,(C-y1)/s1,ease(clamp(zr/.8)))*o.s-Math.min(0,pin('services'));
  if(n==='services')settle(nextPart,clamp(Math.floor(f),0,7),setPart);/* on a phone the names and the card stand where the key is about to go, so they leave just before it moves */
  flag($('cap'),'off',z<(m?.2:.5));flag($('all'),'off',(m?f>-1.3:z>.35)||e<.75);flag($('rail'),'off',z<.5)}
 if(n==='work'){if(!sv_)o.y=away_();cur=workAt(sy);if(calm)cur=Math.round(cur);settle(nextWork,Math.round(cur),setWork)}
 /* it comes back with the page too, already laid out, before its heading has reached the middle. From here to the end of the page it is one road */
 const st=n==='process'||n==='contact'||n==='team'&&topOf('process')<VP.h*1.05;if(n==='team'&&!st)o.y=away_();
 if(st){const p=prog('process'),q=o.q=p*4,i=n==='contact'?3:Math.min(3,Math.floor(q)),w=vis(),b=m?smooth((q-1.85)/.6):smooth((q-1.5)/.75),sh=o.sh=smooth((q-2.86)/.6),c=m?+(topOf('contact')<lastRow.swap):smooth((.62-topOf('contact')/VP.h)/.57),sx=m?0:w*.215,lay=m?Math.min(w*.94/9,bench.lay):Math.min(w*.5/9,.92),up=m?Math.min(roomy(1),bench.up):roomy(1.5*fit()),rw=mix(m?w*.92:Math.min(w*.46,8.4),lastRow.w,c)/9.4;
  if(i!==step||fresh&&step<0){step=i;stepAt=clock;runs=0;uncue('tap');auto=0;sync(0);all('.now li').forEach((l,j)=>l.classList.toggle('on',j===i))}bars.forEach((b,j)=>{const v=clamp(q-j).toFixed(3);if(b._v!==v){b._v=v;b.style.transform=(m?'scaleX(':'scaleY(')+v+')'}});
  o.rx=mix(mix(1.02,.52,b),.78,sh);o.ry=mix(mix(0,-.62,b)+Math.max(0,q-1.9)*.7,0,sh);o.s=mix(mix(lay,up,b),rw,sh);o.x=mix(mix(sx,within(sx+(m?0:.2),up),b),mix(sx,0,c)+3.45*rw,sh);o.y=mix(mix(m?bench.mid-.51*lay:-.3,m?bench.mid-.76*up:-2,b),mix(m?.1:-.9,lastRow.y,c),sh)-Math.max(0,pin('process'))}
 /* between the wall and the switch the key is on its road: it starts face-on, then turns and comes down */
 if(n==='hero'&&S<1&&!calm){const k=glide((S-SW)/(.9-SW)),p=flatAt(WALL.road(S)),q=WALL.road(S),u=10/VP.h;for(const j of ['x','s','rx','ry'])o[j]=mix(p[j],o[j],k);o.y=mix(p.y,(VP.h/2-q.top-q.height/2)*u,k)-(1.9+hopAt())*o.s*Math.cos(o.rx)}
 return o};
/* the page behind follows the section */
const BG={hero:1,services:1,work:2,team:3,process:1,contact:3};let painted='';
const v3=new THREE.Vector3(),axis=new THREE.Vector3(0,1,0),tip=[.5,1,.8,.55,.36,.6,.8,2.2];labs.forEach((l,i)=>l.style.setProperty('--i',i));
let last=performance.now();const size=()=>{canvas.style.height=VP.g+'px';gl.setSize(VP.w,VP.g,false);frameTo(cam);WALL?.size();force=true};size();on('resize',()=>{const k=[VP.w,VP.h,VP.g].join();if(k!==size.k){/* a phone that is turned keeps its place in the story */const turned=size.k.split(',')[0]!==String(VP.w),was=plan[sec],at=was?(sy-was.t)/was.h:0;size.k=k;survey();size();gauge();if(turned&&was&&sy>40){scrollTo({top:plan[sec].t+at*plan[sec].h,behavior:'instant'});sy=scrollY}}});size.k=[VP.w,VP.h,VP.g].join();let grip=0;
/* ---------- the opening: the board arrives, seven parts drop onto it, then the first press ---------- */
let live=false,hopTo=0;const wake=()=>{if(live)return;live=true;touched=clock+2;enter();if(hatch){const o=goal();for(const k in pose){pose[k].x=o[k];pose[k].v=0}R.x=o.ry;R.v=0}const here=!WALL&&scrollY<VP.h*.5&&!calm;rig.forEach((r,i)=>{r.up.x=0;r.on=true;if(i===7)return;if(!here){r.drop.x=0;r.drop.on=1}else cue(.22+(6-i)*.085,()=>r.drop.on=1)});if(here)cue(1.340,()=>tap(.13))};
/* or, after the preloader: the cap lies face-on exactly over the 8 on the keyboard, comes off it, turns to face the room as it grows, and the rest of the switch rises to meet it */
const flatAt=r=>{const u=10/VP.h,a=r.width*u/2*1.005,s=a/(1+2.5*a/cam.position.z),z=1-2.5*s/cam.position.z,p={x:(r.left+r.width/2-VP.w/2)*u*z,y:(VP.h/2-r.top-r.height/2)*u*z,s,rx:Math.PI/2,ry:Math.PI*2,sh:0};return p},seat=r=>{const p=flatAt(r);for(const k in p){pose[k].x=p[k];pose[k].v=0}R.x=p.ry;R.v=lx.x=ly.x=lx.v=ly.v=0;rig.forEach(q=>{q.tw.x=p.ry;q.tw.v=0})};
if(hatch){R208Loader.handoff=r=>{if(live||scrollY>VP.h*.3)return null;seat(r);live=true;touched=clock+3;const c=canvas;c.style.zIndex=2147483001;document.addEventListener('r208:open',()=>{c.style.zIndex='';enter()},{once:true});
 hopTo=1;pose.s.v=1.6;for(let i=2;i<8;i++)cue(.44+(i-2)*.045,()=>rig[i].on=true);
 cue(1.020,()=>{hopTo=0;for(const q of [rig[0],rig[1]]){q.drop.x=q.hop.x;q.drop.v=q.hop.v;q.drop.on=1;q.drop.hit=0;q.hop.x=q.hop.v=0}});cue(1.480,()=>tap(.13));return theme()==='dark'?'#2B3744':'#B6C2D1'}}
R208.demo=()=>{if(sec==='hero'&&S<.9){if(low)WALL.knock();hit(1);cue(.085,()=>hit(0))}else if((sec==='hero'||sec==='contact')&&!loose())tap(.085,0,1);else{hit(1);cue(.085,()=>hit(0))}};
/* the last act: R, 2 and 0 land beside the 8 and all four are pressed in order, like the preloader */
const dropKey=(i,d,vol=1)=>{const u=row[i].userData;u.down=d;throwKey(u.push,d);hit(d,vol,(i-2)*.22,d?.02:.03)};
const ship=on=>{if(on===shipped)return;shipped=on;uncue('ship');row.forEach((g,i)=>{const d=g.userData.fall;if(on){cue(.28+i*.12,()=>{d.on=1;d.hit=0;d.v=0},'ship');cue(1.3+i*.15,()=>{dropKey(i,1,.8);cue(.09,()=>dropKey(i,0,.8))},'ship')}else{d.on=0}});if(on)cue(1.3+.45,()=>tap(.09,0,.8),'ship')};
/* what would be drawn, in one number: when it has not changed, the last picture stays */
let sig=0;const mark=()=>{let s=0,k=1;const add=g=>{k+=.37;if(!g.visible){s+=k*7.7;return}const p=g.position,r=g.rotation,c=g.scale;s+=k*(p.x*1.1+p.y*1.7+p.z*2.3+r.x*3.1+r.y*3.7+r.z*4.1+c.x*5.3+c.y*1.9)};add(sw);if(sw.visible)parts.forEach(add);row.forEach(add);if(wk.visible)keys.forEach(add);const d=Math.abs(s-sig)>.003;sig=s;return d};
const onKey=()=>calm&&WALL?S>=.45:!low;
draw=()=>{const w=WALL&&S<.62&&!(calm&&S>=.45);gl.setClearColor(w?WALL.ground:0,w?1:0);gl.clear();if(w)gl.render(WALL.scene,WALL.cam);if(onKey()){if(w)gl.clearDepth();gl.render(scene,cam)}};
/* frames that come late make the picture simpler, one step at a time; if that does not help, it was not the picture */
let avg=12,frames=0,tried=0;const watch=gap=>{if(gap>400||clock<3||WALL&&WALL.film())return;if(level>=4&&avg>75&&frames>40)try{sessionStorage.setItem('r208-flat','1')}catch(e){}avg+=(gap-avg)*.05;if(++frames<50||avg<21.5||level>=4||tried>2||level===3&&avg<34)return;const was=avg;frames=0;let l=level;do l++;while(l<4&&LEVELS[l][0]===LEVELS[level][0]&&Math.min(devicePixelRatio,LEVELS[l][1])===sharp());if(l===4&&was<34)return;level=l;if(!LEVELS[l][0])cheapen();gl.setPixelRatio(sharp());size();avg=16;if(watch.was&&was>watch.was*.92)tried++;else tried=0;watch.was=was;try{sessionStorage.setItem('r208-level',level)}catch(e){}};
const introH=$('key').querySelector('h1'),introL=$('key').querySelector('.low');
let drew=false;const frame=now=>{raf=requestAnimationFrame(frame);if(lenis&&!R208.quiet)lenis.raf(now);if(document.hidden||R208.quiet){last=now;return}const gap=now-last,dt=clamp(gap/1000,0,S<1?.036:.12)/* a slow device draws fewer pictures, but the key still keeps up with the scroll */;last=now;clock+=dt;if(drew)watch(gap);if(queue.length)gl.initTexture(queue.shift());
 if(cues.length)for(const c of cues.filter(c=>c[0]<=clock)){cues.splice(cues.indexOf(c),1);c[1]()}
 sy=scrollY;if(Math.abs(sy-lastY)>1){way=sy>lastY?1:-1;lastY=sy}
 S=stage(dt);low=!!WALL&&S<SW&&!calm;if(S<.9&&held)setOpen(false,1);if((S<.3)!==onWall){onWall=S<.3;document.body.classList.toggle('onwall',onWall)}{const v=topOf('hero')<VP.h*(mob()?.13:.5);if(v!==said_){said_=v;$('key').classList.toggle('go',v)}}
 /* on a phone or an upright tablet the texts of the first screen leave before they could cross the key or the buttons at the top */
 {const m=upright(),a=m?1-smooth((prog('hero')-.15)/.7):1,b=m?1-smooth((leaving()+.02)/.2):1;for(const[l,v]of[[introL,a],[introH,b]])if(l._o!==v){l._o=v;l.style.opacity=v===1?'':v.toFixed(3);l.style.visibility=v>.01?'':'hidden'}}
 let paintIt=force;if(WALL&&S<.62)paintIt=WALL.step(dt,S)||paintIt;
 const o=goal();rest();if(!live&&!hatch){o.y=-9.5;pose.y.x=Math.min(pose.y.x,-9.5)}if(sec!==painted){painted=sec;document.body.style.background='var(--bg'+BG[sec]+')';if(sec!=='process')uncue('tap'),auto=0,sync(0)}
 /* off screen it waits at whichever edge the visitor is scrolling from */
 const jump=live&&!hid&&(o.q!=null)!==inSteps&&!o.away&&S>=1;inSteps=o.q!=null;
 if(o.away&&Math.abs(pose.y.x)>11.5)hid=true;if(live&&!o.away&&(hid||jump)){hid=false;for(const k in pose){pose[k].x=o[k];pose[k].v=0}if(!jump&&Math.abs(o.q!=null?pin('process'):sec==='services'||sec==='work'?pin('services'):0)<3)pose.y.x+=way>0?-12:12;rig.forEach(r=>{r.ex.x=o.ex;r.ex.v=0});R.x=o.ry;R.v=0;if(o.q!=null){Q.x=o.q;Q.v=0;landed.forEach((_,i)=>landed[i]=turnOf(i,o.q)>=1)}}
 if(o.q!=null)to(Q,o.q,dt);
 /* the further into the page, the firmer the scroll holds the key */
 grip+=((live&&(S<1||topOf('hero')<-4)&&!drag&&!o.away?1:0)-grip)*(1-Math.exp(-dt*7));const kp=k=>grip>.02&&!drag?mix(pose[k].k,S<1?460:190,grip):0;
 for(const k in pose)to(pose[k],o[k],dt,kp(k),1);to(lx,lean[0],dt);to(ly,lean[1],dt);if(low)seat(WALL.road(S));ship(o.sh>.45&&live?1:0);
 if(!drag&&sec!=='work'){spin+=sv*dt;sv*=Math.exp(-dt*1.7);if(sec!=='hero'&&Math.abs(sv)<1.5)spin+=(Math.round(spin/6.2832)*6.2832-spin)*(1-Math.exp(-dt*3.2))}
 {const q=Math.round(spin/6.2832)*6.2832;if(q){spin-=q;R.x-=q;rig.forEach(r=>r.tw.x-=q)}}
 if(!drag)wx=Math.abs(wx)<1e-4?0:wx*Math.exp(-dt*5.5);
 to(pullS,pull,dt,drag?420:130,drag?.95:.6);
 if(sec==='process'&&step===2&&o.sh<.02&&!calm){beat+=dt;if(clock-stepAt>.35&&beat>Math.max(.2,.52-count%40*.02)){beat=0;$('cn').textContent=++count;jolt.v-=1.1;tap(.075,0,.5*clamp(1.4-runs++/24))}}
 if(sec==='hero'&&live&&!calm&&!drag&&!held&&S>.99&&topOf('hero')>-40&&clock-touched>5&&level<4){touched=clock;tap(.1);jolt.v-=.8}
 const down=want||auto;to(P,down,dt,down?12000:1500,down?.9:.4);if(P.x>1.05){P.x=1.05;P.v*=-.15}if(down&&P.v>8)jolt.v-=dt*26;to(jolt,0,dt);to(tx,0,dt);to(tz,0,dt);
 const ex=Math.max(o.ex,clamp(pullS.x,0,1.05)),fl=calm||level>2?0:Math.sin(clock*1.3)*.05*clamp(pose.s.x-.2)*(1-clamp(pose.sh.x))*(o.q!=null?0:1)*glide((S-SW)/.4)*clamp((touched+14-clock)/2),s=Math.max(.01,pose.s.x),sh=ease(clamp(pose.sh.x));
 to(R,pose.ry.x+spin*(1-sh)*(o.q!=null&&Q.x<2?0:1),dt,o.q!=null?200:0,1);
 /* once the last section moves on, the keys move with it, not after it */
 const T=topOf('contact'),k_=10/VP.h;let rise=-Math.min(0,pin('contact'));
 /* on a phone the card below the keys would slide over them, so they leave with their own section and come up again with the last one */
 if(mob()&&o.q!=null){const on=T<lastRow.swap;if(T>0)rise=on?-(T+lastRow.below*(T/lastRow.swap)**2)*k_:Math.max(0,VP.h-T)*k_;if(on!==lastRow.here){lastRow.here=on;for(const n of ['y','s','x']){pose[n].x=o[n];pose[n].v=0}}}
 const py=pose.y.x+rise,clear=T<lastRow.clear;if(clear!==headed){headed=clear;lastH.classList.toggle('go',clear)}
 sw.visible=!hid&&!low&&py+(parts[0].position.y+1.6)*s>-7&&py+(parts[7].position.y-2)*s<7&&!(topOf('team')<=0&&topOf('team')+plan.team.h>=VP.h);if(S<.88)seated=false;else if(S>.95&&!seated){seated=true;if(sec==='hero'&&live&&!calm){tap(.085,0,.7);jolt.v-=1.4}}sw.position.set(pose.x.x,py+fl+jolt.x*.22*s,0);sw.scale.setScalar(s);sw.rotation.set(pose.rx.x+ly.x*.14+tx.x*.12,R.x+lx.x*.28,tz.x*.12);
 /* on a phone or an upright tablet only the next part waits behind the card: the ones after it stay below the screen, so nothing shows under the card */
 const F2=o.fo,far=upright()&&F2?i=>{const d=i-F2[0],z=Math.min(1,F2[2]*1.7);return d>2?z:d===2?(1-ease(clamp((F2[1]-(i===7?.5:.2))/(i===7?.5:.8))))*z:0}:null;
 /* the strip that opens when the phone's bars slide away counts as well */
 const deep=far?(VP.g-VP.h)*k_/s:0;let open=1;const lay=o.q!=null,way1=S<1&&!calm&&live;rig.forEach((r,i)=>{const g=parts[i];
  to(r.ex,lay?0:ex,dt);to(r.hv,hov.p===i&&loose()?1:0,dt);if(sec==='hero'&&live){const far=r.ex.x>.22;if(far&&!r.pop)hit(0,i?.3:.8,.1);r.pop=far}if(r.ex.x<0){r.ex.x=0;if(r.ex.v<-1.2){jolt.v-=.35;if(sec==='hero')hit(1,.32,.1);if(i===1&&live)P.v+=6}r.ex.v*=-.24}open=Math.min(open,r.ex.x);
  if(fall(r.drop,dt)){jolt.v-=i<2?2.2:1.1;if(i===0)tx.v+=1.2}
  to(r.fo,o.fo?(i===o.fo[0]?1-o.fo[1]:i===o.fo[0]+1?o.fo[1]:0)*o.fo[2]:0,dt);to(r.tw,R.x,dt);const q1=glide((S-.53-(i-2)*.006)/.38);if(i<2)to(r.hop,way1?hopAt():0,dt,way1?460:0,1);else to(r.up,way1?-3.4*(1-q1):0,dt,way1?460:0,1);
  const a=r.ex.x,d=P.x*.27*(i<2||i===3?1:0)*(1-clamp(a));let x=0,z=0,y=mix(home[i],away[i],a)-d+r.drop.x+r.hop.x+r.up.x,squash=1;
  if(lay){const f=fly(i,Q.x);x=f[0];z=f[2];y=f[1]-(f[4]>=1?d:0);const done=f[4]>=1;if(done!==landed[i]){landed[i]=done;if(done&&!calm){jolt.v-=i<2?1.5:.8;if(sec==='process')hit(1,i<2?.4:.24,.12);if(i===0)tx.v+=.7}}if(i===4)squash=mix(1,.72,fly(3,Q.x)[3])}else{let sep=0;rig.forEach((q,j)=>{if(j!==i)sep+=q.fo.x*(i<j?.3:-.3)});y+=sep*clamp(a);if(far)y-=((i===7?7.2:6.4)+deep)*clamp(a)*far(i);if(i===4)squash=mix(.72,1,clamp(a))}
  const gone=i>1?clamp(pose.sh.x*1.3-(7-i)*.05):0;y-=gone*gone*15;if(i<2)y=mix(y,(i?0:1.14)-P.x*.3+eightFx.lift.x*.14,sh);
  g.position.set(x,y,z);g.rotation.y=lay?0:(r.tw.x-R.x)*clamp(a)*1.3;g.scale.setScalar(Math.max(.0001,(1+r.fo.x*.09+r.hv.x*.1)*(i>1&&way1?ease(clamp((S-.53-(i-2)*.006)/.2)):1)));if(i===4)g.scale.y*=squash-(squash<.99?P.x*.2+jolt.x*.05:0);g.visible=r.on&&gone<.99&&r.drop.x<11.9});
 parts[5].rotation.z=lay&&Q.x<2?0:P.x*.12*(1-clamp(rig[5].ex.x));
 to(eightFx.lift,hov.sw&&sh>.9?1:0,dt);
 row.forEach((g,i)=>{const u=g.userData,d=u.fall;to(u.push,u.down,dt,u.down?12000:1500,u.down?.9:.4);to(u.lift,hov.r===i?1:0,dt);if(d.on){if(fall(d,dt)){u.push.v+=9;tx.v+=.35;hit(1,.4,(i-2)*.22)}}else if(d.x<12){d.v=0;d.x=Math.min(12,d.x+dt*22)}g.visible=d.x<11.9&&sw.visible;if(!g.visible)return;g.position.set(pose.x.x+(-6.9+i*2.3)*s,py+d.x*s-u.push.x*.3*s+u.lift.x*.14*s,0);g.rotation.copy(sw.rotation);g.scale.setScalar(s)});
 /* ---------- project keys: carried by the page, each one a beat behind the next ---------- */
 const off=pin('work');wk.visible=off<10.5&&off>-10.5&&sec!=='hero';if(wk.visible){const f=to(F,cur+wx,dt,drag?1100:0,1),m=mob(),b=m?.72:1.180,gapx=m?3.5:5.7,v=clamp(F.v,-6,6);keys.forEach((g,i)=>{const d=i-f,a=clamp(d,-1.5,1.5),u=g.userData;to(u.push,0,dt);to(u.lift,hov.w===i?1:0,dt);to(u.y,off,dt,210-Math.min(3,Math.abs(d))*40,.9);g.position.set(d*gapx*(1-.1*Math.abs(a)),(m?.9:.25)-u.y.x+(calm||level>2?0:Math.sin(clock*1.1+i)*.05),-Math.abs(a)*2.2-u.push.x*.35+u.lift.x*.35);g.rotation.set(ly.x*.2-.16-(u.y.x-off)*.05,-a*.5+lx.x*.32+v*.07,-v*.012);g.scale.setScalar(b*(1-Math.abs(a)*.08));u.map.offset.x=.04+clamp(d,-1,1)*.04})}else{F.x=cur;F.v=0;keys.forEach(g=>{g.userData.y.x=off>0?12:-12})}
 /* names beside the parts */
 const show=(sec==='hero'||sec==='services')&&flags.get('capoff')!==false&&(sec==='hero'||!mob()||flags.get('alloff')===false)&&open>.8;if(show!==named){named=show;labs.forEach(l=>{l.classList.toggle('on',show);l.tabIndex=show?0:-1})}
 if(open>.4&&(show||clock-shownAt<.3)){if(show)shownAt=clock;labs.forEach((l,i)=>{const h=show&&hov.p===i;if(l._h!==h)l.classList.toggle('hot',l._h=h);v3.set(tip[i],mid[i],0).applyAxisAngle(axis,-sw.rotation.y).add(parts[i].position);sw.localToWorld(v3);v3.project(cam);const t=`translate(${((v3.x*.5+.5)*VP.w+8).toFixed(1)}px,${((.5-v3.y*.5)*VP.g-20).toFixed(1)}px)`;if(l._t!==t)l.style.transform=l._t=t})}
 /* a shadow needs something close to fall on: it goes as the parts leave each other, and then costs nothing either */
 if(fine){let a=0;rig.forEach(r=>{a=Math.max(a,r.ex.x)});const t=lay?1:1-clamp(a/.3);if(Math.abs(t-shade)>.004){shade=calm?t:shade+(t-shade)*Math.min(1,dt*9);force=true}else shade=t;sun.shadow.radius=shade;gl.shadowMap.autoUpdate=shade>.004;const e=!lay||landed[0];if(e!==cast8){cast8=e;parts[0].traverse(o=>{if(o.isMesh)o.castShadow=e})}}
 if(calm&&WALL){const a=S<.45?1-clamp((S-.25)/.2):clamp((S-.45)/.2);if(canvas._a!==a)canvas.style.opacity=canvas._a=a}
 if(onKey())paintIt=mark()||paintIt;drew=paintIt;if(paintIt){force=false;draw()}};
/* the last heading waits until it has passed the keys, so it never crosses them */
let headed=null;const lastH=view.querySelector('[data-s=contact] h2');let inSteps=false,said_=null,beat=0,named=null,shownAt=0;
/* draw every part once behind the cover, so nothing has to be prepared in mid-air */
{const was=[];scene.traverse(o=>{was.push([o,o.visible,o.frustumCulled]);o.visible=true;o.frustumCulled=false});gl.render(scene,cam);was.forEach(([o,v,f])=>{o.visible=v;o.frustumCulled=f});gl.clear()}
raf=requestAnimationFrame(frame);
if(R208Loader.busy()){document.addEventListener('r208:reveal',wake,{once:true});setTimeout(wake,14000)}else wake();
if(matchMedia('(pointer:coarse)').matches)$('tip').textContent=D.say.touch;
/* back from another page: everything is still here, it only has to look at the screen again */
R208.homeOn=play=>{ON=true;flags.clear();named=null;painted='';onWall=null;said_=null;way0=-1;way=1;held=false;pull=0;drag=null;hov={};lenis=lenis||smoothing();survey();size();paintAll();sy=scrollY;WALL?.again(play);hid=true;last=performance.now();raf=requestAnimationFrame(frame)};
if(window.R208_DEV)window.R208_3D={THREE,gl,scene,cam,sw,parts,row,wk,mat,real,studio,balls,NAMES,mid,frameOff:()=>cancelAnimationFrame(raf),state:()=>({level,avg,S,sec,q:Q.x,drew,REACH})};
};