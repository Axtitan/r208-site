/* Shared by every page: helpers, theme, key sounds, menu, page changes, and what the lighter pages need.
   The 3D of the home page lives in home.js and is only fetched when that page is opened. */
(()=>{'use strict';
const doc=document,root=doc.documentElement,VP=window.R208_VP,$=i=>doc.getElementById(i),all=(q,r=doc)=>[...r.querySelectorAll(q)],
calm=matchMedia('(prefers-reduced-motion:reduce)').matches,clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),mix=(a,b,t)=>a+(b-a)*t,ease=t=>t*t*(3-2*t),
keep={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}}};
/* a spring: k is stiffness, z is damping (1 stops dead, less than 1 bounces) */
const SP=(k,z=1,x=0)=>({x,v:0,k,d:2*z*Math.sqrt(k)}),to=(s,t,dt,k,z)=>{if(calm){s.v=0;return s.x=t}if(s.x===t&&!s.v)return t;const K=k||s.k,D=k?2*z*Math.sqrt(k):s.d,n=Math.ceil(dt/(K>900?.005:.0085)),h=dt/Math.max(1,n);for(let i=0;i<n;i++){s.v+=((t-s.x)*K-s.v*D)*h;s.x+=s.v*h}if(Math.abs(s.v)<1e-4&&Math.abs(t-s.x)<1e-5){s.x=t;s.v=0}return s.x};
/* headings rise word by word */
const split=el=>{if(el._cut)return el;el._cut=1;let i=0;const walk=n=>[...n.childNodes].forEach(c=>{if(c.nodeType===3){const f=doc.createDocumentFragment();c.textContent.split(/(\s+)/).forEach(t=>{if(!t)return;if(!t.trim())return f.append(' ');const w=doc.createElement('span'),s=doc.createElement('span');w.className='w';s.textContent=t;s.style.setProperty('--i',i++);w.append(s);f.append(w)});c.replaceWith(f)}else if(c.tagName!=='BR')walk(c)});if(!calm)walk(el);return el};
/* one observer for everything that waits at the same line */
const eyes={},seen=(el,cb,m='0px 0px -12% 0px')=>{const o=eyes[m]=eyes[m]||new IntersectionObserver(l=>l.forEach(e=>{if(e.isIntersecting){o.unobserve(e.target);const f=e.target._seen;e.target._seen=null;f&&f(e.target)}}),{rootMargin:m});el._seen=cb;o.observe(el)};
/* old words leave one way while the new ones arrive from the other */
const swap=(el,fn,dir=1)=>{if(calm)return fn();if(R208.lite){fn();el.animate([{opacity:0,transform:`translateY(${16*dir}px)`},{opacity:1,transform:'none'}],{duration:340,easing:'cubic-bezier(.16,1,.3,1)'});return}if(!el.offsetWidth)return fn();const p=el.offsetParent||el.parentNode;p.querySelectorAll(':scope>.ghost').forEach(g=>g.remove());const g=el.cloneNode(true);g.removeAttribute('id');g.removeAttribute('aria-live');g.setAttribute('aria-hidden','true');g.inert=true;g.querySelectorAll('[id]').forEach(x=>x.removeAttribute('id'));g.classList.add('ghost');g.style.cssText=`left:${el.offsetLeft}px;top:${el.offsetTop}px;width:${el.offsetWidth}px`;p.append(g);[...g.children].forEach((c,i)=>c.animate([{opacity:1,transform:'none'},{opacity:0,transform:`translateY(${-24*dir}px)`}],{duration:170,delay:i*12,easing:'cubic-bezier(.5,0,.9,.4)',fill:'both'}));setTimeout(()=>g.remove(),240);
 fn();[...el.children].forEach((c,i)=>c.animate([{opacity:0,transform:`translateY(${36*dir}px)`},{opacity:1,transform:'none'}],{duration:620,delay:90+i*45,easing:'cubic-bezier(.16,1,.3,1)',fill:'backwards'}))};

/* ================= light and dark ================= */
/* the first choice is made in the page head, before anything is drawn. From then on this looks after it */
const theme=()=>root.dataset.theme==='dark'?'dark':'light',said=new Set();let shown=theme(),from=null;
const tell=()=>{const t=theme();all('.sun').forEach(b=>{b.setAttribute('aria-label',t==='dark'?'Switch to light mode':'Switch to dark mode');b.setAttribute('aria-pressed',t==='dark')});if(t===shown)return;shown=t;said.forEach(f=>f(t,from));from=null};
new MutationObserver(tell).observe(root,{attributes:true,attributeFilter:['data-theme']});
matchMedia('(prefers-color-scheme:dark)').addEventListener('change',e=>{if(!keep.get('r208-theme'))root.dataset.theme=e.matches?'dark':'light'});
/* how much this device can carry: 0 is strong, 4 has no graphics card to speak of */
let known=null;const power=()=>{if(known)return known;let level=1,soft=false;
try{const c=document.createElement('canvas').getContext('webgl2')||document.createElement('canvas').getContext('webgl'),x=c&&c.getExtension('WEBGL_debug_renderer_info'),n=c?String(c.getParameter(x?x.UNMASKED_RENDERER_WEBGL:c.RENDERER)):'',mem=navigator.deviceMemory||4,cpu=navigator.hardwareConcurrency||4,touch=matchMedia('(pointer:coarse)').matches;c?.getExtension('WEBGL_lose_context')?.loseContext();
 soft=/swiftshader|llvmpipe|softpipe|basic render|software/i.test(n);
 level=soft?4:mem<=2||cpu<=2||/mali-[4t]|adreno \(tm\) [2-4]\d\d|powervr (sgx|rogue g6)|intel.*(hd graphics(?! [56]\d\d)|gma)/i.test(n)?3:touch||mem<8||cpu<8||/intel|mali|adreno|powervr/i.test(n)&&!/arc|iris|xe/i.test(n)?1:0;
 const s=sessionStorage.getItem('r208-level');if(s)level=Math.max(level,+s)}catch(e){}
if(window.R208_LEVEL!=null)level=window.R208_LEVEL;
return known={level,soft}};
let next='',spread=null;all('.sun').forEach(b=>b.addEventListener('click',e=>{from=e.detail?[e.clientX,e.clientY]:null;const t=(next||theme())==='dark'?'light':'dark',set=()=>{next='';keep.set('r208-theme',t);root.dataset.theme=t};next=t;
 /* the new colours spread from the button. The wall of keys on the home page does that by itself, and the Room has its own light */
 /* a computer without a graphics card can freeze on such a picture of the whole page, and a second press shouldn't wait for the first */
 if(!doc.startViewTransition||calm||here==='room'||sheet.classList.contains('open')||doc.querySelector('.onwall,.lite')||spread||power().level>2){spread?.skipTransition();return set()}
 const r=b.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,far=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y))+20,at=`at ${x}px ${y}px`;
 const v=spread=doc.startViewTransition(set);v.finished.catch(()=>{}).then(()=>spread=null);v.ready.then(()=>root.animate({clipPath:[`circle(0px ${at})`,`circle(${far}px ${at})`]},{duration:650,easing:'cubic-bezier(.45,.05,.2,1)',pseudoElement:'::view-transition-new(root)'})).catch(()=>{})}));tell();

/* ================= key sounds ================= */
/* ---------- three switches, made from scratch: no recordings ---------- */
/* a sound is one or two knocks. m: what rings [Hz, strength, fade in ms]. n: the scrape of plastic [strength, from Hz, to Hz, fade in ms].
   at: when the knock comes, in ms. soft: how gently it starts. lead: how long before the key touches bottom the sound has to begin */
const KIT={
creamy:{down:{lead:0,g:1,k:[{at:0,g:1,soft:.3,m:[[844,.72,1.5],[1031,1,1.4],[1559,1,1.3],[1734,1.050,1.3],[1934,1.1,1.2],[2426,.86,1.050],[422,.15,6],[236,.08,11]],n:[.6,900,2700,.8]}]},
 up:{lead:0,g:.36,k:[{at:0,g:1,soft:.4,m:[[867,.72,1.7],[1078,.82,1.6],[1184,.85,1.5],[1547,1.1,1.4],[1734,1.150,1.3],[2150,.45,1.1],[586,.26,3],[422,.18,5],[316,.12,7]],n:[.5,800,2300,1]}]}},
mechanical:{down:{lead:8,g:1,k:[{at:0,g:.62,soft:.1,m:[[3350,.5,1.1],[4350,1,.9],[5700,.7,.7]],n:[.9,3000,8500,.6]},{at:8,g:1,soft:.2,m:[[640,.3,7],[1280,.5,4],[2180,1,3],[2920,.8,2.6],[3760,.5,1.8],[2960,.05,34],[4180,.03,26]],n:[.6,1500,5500,1.1]}]},
 up:{lead:5,g:.55,k:[{at:0,g:.75,soft:.1,m:[[3700,1,1],[4900,.7,.8]],n:[.8,2800,8000,.6]},{at:5,g:.8,soft:.25,m:[[960,.35,4],[1760,1,2.8],[2540,.8,2.3],[3300,.4,1.7]],n:[.5,1300,4800,1]}]}},
mushy:{down:{lead:2,g:1,k:[{at:0,g:1,soft:1.9,m:[[148,.5,15],[262,.85,11],[392,1,8.5],[561,.85,6.5],[765,.55,4.5],[1040,.26,3]],n:[1.3,250,1300,4]}]},
 up:{lead:3,g:.42,k:[{at:0,g:1,soft:2.6,m:[[205,.6,10],[334,.9,8],[486,.85,6],[690,.5,4.5]],n:[1.5,300,1500,5]}]}}};
/* every press is a little different, the way a real board is */
const knock=(kind,way,seed,sr=48000)=>{let s=seed*7919+13;const rnd=()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296},K=KIT[kind][way],out=new Float32Array(Math.round(sr*.13)),tune=1+(rnd()-.5)*.045;
 for(const k of K.k){const from=Math.round(k.at/1000*sr),n=out.length-from,ms=1000/sr;
  for(const [f,a,d] of k.m){const w=2*Math.PI*f*tune*(1+(rnd()-.5)*.02)/sr,ph=rnd()*6.283,A=a*k.g*(.86+rnd()*.28);for(let i=0;i<n;i++){const t=i*ms,e=Math.exp(-t/d);if(e<.0004)break;out[from+i]+=A*e*Math.min(1,t/k.soft)*Math.sin(w*i+ph)}}
  const [a,lo,hi,d]=k.n,pl=1-Math.exp(-2*Math.PI*hi/sr),ph=1-Math.exp(-2*Math.PI*lo/sr);let l1=0,l2=0,l3=0,h=0;for(let i=0;i<n;i++){const t=i*ms,e=Math.exp(-t/d);if(e<.0004)break;const x=rnd()*2-1;l1+=(x-l1)*pl;l2+=(l1-l2)*pl;l3+=(l2-l3)*pl;h+=(l3-h)*ph;out[from+i]+=a*k.g*3.2*e*Math.min(1,t/k.soft)*(l3-h)}}
 let p=0;for(const v of out)p=Math.max(p,Math.abs(v));const q=K.g*LOUD[kind]*(.93+rnd()*.14)/p;for(let i=0;i<out.length;i++)out[i]*=q;return out};

const LOUD={creamy:.62,mechanical:.5,mushy:.56},TAKES=6,shelf={};let kind='creamy',ac=null,heard=0;try{const k=keep.get('r208-sound');if(k==='off'||KIT[k])kind=k}catch(e){}
/* all takes are made ahead of time, while nothing else is going on, so a press only has to play one */
const take=(k,w,i)=>{const id=k+w+i;if(!shelf[id]){const x=knock(k,w,i+1),b=new AudioBuffer({length:x.length,numberOfChannels:1,sampleRate:48000});b.copyToChannel(x,0);shelf[id]=b}return shelf[id]};
/* the browser only allows sound after a real press, so the speaker is opened on the first one */
const wakeSound=()=>{if(kind==='off')return;try{ac=ac||new AudioContext({latencyHint:'interactive'});if(ac.state!=='running')ac.resume().catch(()=>{})}catch(e){}};/* opening it takes a moment, so a finger that only scrolls never does: that ends in a cancel, not an up */
for(const n of ['pointerdown','pointerup','keydown'])addEventListener(n,e=>{if(n!=='pointerdown'||e.pointerType==='mouse')wakeSound()},{capture:true,passive:true});
/* down or up. contact: seconds until the key touches; what the speaker itself needs, and what the sound needs to build up, is taken off that */
const hit=(down,vol=1,pan=0,contact=0)=>{if(kind==='off'||!ac||vol<=0||!navigator.userActivation?.hasBeenActive&&navigator.userActivation)return;try{const w=down?'down':'up',s=ac.createBufferSource(),g=ac.createGain();let i=Math.floor(Math.random()*(TAKES-1));if(i>=heard%TAKES)i++;heard=i;s.buffer=take(kind,w,i%TAKES);g.gain.value=vol;s.connect(g);let o=g;if(pan&&ac.createStereoPanner){o=ac.createStereoPanner();o.pan.value=clamp(pan,-.6,.6);g.connect(o)}o.connect(ac.destination);const wait=Math.max(0,contact-KIT[kind][w].lead/1000-(ac.outputLatency||ac.baseLatency||0));s.start(ac.currentTime+wait);}catch(e){}};

const kit=all('#kit button'),box=$('snd'),shutKit=()=>{box.classList.remove('open');$('sb').setAttribute('aria-expanded',false)};
const setKind=(k,play)=>{const was=kit.find(b=>b.dataset.k===kind);kind=k;keep.set('r208-sound',k);$('sn').textContent=k==='off'?'Off':k[0].toUpperCase()+k.slice(1);box.classList.toggle('mute',k==='off');kit.forEach(b=>{const on=b.dataset.k===k;b.setAttribute('aria-checked',on);b.tabIndex=on?0:-1;if(on){$('sd').textContent=b.querySelector('small').textContent;if(play&&VP.m&&!calm){if(was!==b)b.animate([{transform:`translateX(${was.offsetLeft-b.offsetLeft}px) scaleX(${was.offsetWidth/b.offsetWidth})`},{transform:'none'}],{duration:480,easing:'cubic-bezier(.25,1.15,.4,1)',pseudoElement:'::before'});b.querySelector('.wv').animate([{transform:'scaleY(.35)'},{transform:'scaleY(1.4)',offset:.3},{transform:'scaleY(.8)',offset:.6},{transform:'none'}],{duration:460,easing:'ease-out'})}}});if(play){wakeSound();if(k!=='off')R208.demo()}};
$('sb').onclick=()=>{const o=box.classList.toggle('open');$('sb').setAttribute('aria-expanded',o);if(o)kit.find(b=>b.tabIndex===0).focus({preventScroll:true,focusVisible:false})};
kit.forEach((b,i)=>{b.onclick=()=>setKind(b.dataset.k,1);b.onkeydown=e=>{const d={ArrowDown:1,ArrowRight:1,ArrowUp:-1,ArrowLeft:-1}[e.key];if(d){e.preventDefault();const n=kit[(i+d+4)%4];n.focus();setKind(n.dataset.k,1)}}});
addEventListener('pointerdown',e=>{if(!e.target.closest('#snd'))shutKit()});
/* the takes are made one by one while the page has nothing better to do */
{const todo=[kind,'creamy','mechanical','mushy'].filter((k,i,a)=>KIT[k]&&a.indexOf(k)===i).flatMap(k=>['down','up'].flatMap(w=>Array.from({length:TAKES},(_,i)=>[k,w,i]))),idle=window.requestIdleCallback||(f=>setTimeout(f,60)),n=()=>{const j=todo.shift();if(j){take(...j);idle(n)}};setTimeout(()=>idle(n),1800)}
/* every small keycap on a page clicks like the big one */
const CAPS='.btn,.key,.dots button,.rail button,.tile,.pick label';
addEventListener('pointerdown',e=>{if(!e.button&&e.target.closest(CAPS)&&e.pointerType==='mouse')hit(1,.45)});addEventListener('pointerup',e=>{if(!e.button&&e.target.closest(CAPS))e.pointerType==='mouse'?hit(0,.45):(hit(1,.45),setTimeout(()=>hit(0,.45),70))});

/* ================= menu ================= */
/* the movement comes first: everything that makes the browser look at the whole page again waits until the cover is in place, and the 3D under it rests */
const sheet=$('sheet'),mb=$('mb');let menuT=0;const openMenu=(o,now)=>{if(o===sheet.classList.contains('open'))return;clearTimeout(menuT);const hush=q=>{R208.quiet=q;frame()?.contentWindow.postMessage({r208quiet:q},'*')};if(o)hush(true);
 sheet.classList.remove('set');sheet.classList.toggle('open',o);mb.setAttribute('aria-expanded',o);
 const rest=()=>{root.classList.toggle('still',o);all('#view,.foot').forEach(x=>x.inert=o);sheet.classList.toggle('set',o);if(!o)hush(false)};if(now||calm)rest();else menuT=setTimeout(rest,o?820:440);
 if(o)sheet.querySelector('a').focus({preventScroll:true,focusVisible:false})};
mb.onclick=()=>openMenu(!sheet.classList.contains('open'));
addEventListener('keydown',e=>{if(e.key!=='Escape')return;if(box.classList.contains('open')){shutKit();$('sb').focus()}if(sheet.classList.contains('open')){openMenu(false);mb.focus()}});
/* the sound choice sits in the bar on a wide screen and in the menu on a phone */
const dock=()=>{const p=VP.m?sheet.querySelector('.extra'):doc.querySelector('.bar');if(box.parentNode!==p){p.prepend(box);if(!VP.m)openMenu(false)}};dock();addEventListener('resize',dock);

/* ================= from page to page ================= */
/* The next page is fetched and put in place behind the keyboard. The home page is kept, asleep, so coming back to it is instant.
   Opened straight from a folder, where nothing can be fetched, the links simply work as links. */
/* on the real site every address starts at the root and the journal has folders of its own; a preview is plain files next to each other */
const LIVE='live'in root.dataset,AT=root.dataset.at||'',V=root.dataset.v||'',BASE=LIVE?location.origin+'/':location.href.replace(/[#?].*$/,'').replace(/[^/]*$/,''),framed=window!==window.top,got={},
nameOf=u=>{const p=new URL(u,BASE).pathname,j=LIVE&&p.match(/^\/journal(?:\/([^/]+))?\/?$/);if(j)return j[1]?'journal-'+j[1]:'journal';const s=p.split('/').pop().replace(/\.html$/,'');return s&&s!=='index'?s:'home'},
fileOf=n=>LIVE?BASE+(n==='home'?'':n.startsWith('journal-')?'journal/'+n.slice(8):n):BASE+(n==='home'?'index':n)+'.html';
let here=nameOf(framed&&location.hash.length>1?location.hash.slice(1)+'.html':location.href),home=null,at=$('view');
const get=n=>got[n]||(got[n]=fetch(fileOf(n)).then(r=>{if(!r.ok)throw new Error(r.status);return r.text()}).then(t=>new DOMParser().parseFromString(t,'text/html')).then(d=>{if(!d.getElementById('view'))throw new Error('not a page');return d})),
script=s=>new Promise((ok,no)=>{const e=doc.createElement('script');e.src=(LIVE?AT:BASE)+s+V;e.onload=ok;e.onerror=no;doc.head.append(e)});
const mark=()=>all('header nav a,.sheet nav a').forEach(a=>{const n=nameOf(a.href),on=n===here||n!=='home'&&(here.startsWith('project-')&&n==='projects'||here.startsWith('service-')&&n==='services'||here.startsWith('journal-')&&n==='journal');a.toggleAttribute('aria-current',on);if(on)a.setAttribute('aria-current',n===here?'page':'true')});
const places={};
const show=(n,d,y)=>{places[here]=scrollY;openMenu(false,1);
 if(at.dataset.page==='home'){home=at;R208.homeOff?.();home.remove()}else at.remove();
 at=n==='home'&&home?home:doc.importNode(d.getElementById('view'),true);doc.querySelector('.foot').before(at);
 here=n;about(d||home._d);root.dataset.page=n;mark();scrollTo({top:y||0,behavior:'instant'});
 if(n==='home'){home=at;home._d=home._d||d;if(home._on)R208.homeOn(!y);else{home._on=1;R208.homeStart(at);forms(at)}}else dress(at);at.querySelector('h1')?.setAttribute('tabindex','-1')};
const fetchPage=async n=>{if(n==='home'&&home)return null;/* a phone gives the Room a page to itself, so nothing else is kept in memory beside it */if(n==='room'&&!framed&&VP.m)throw 0;const d=await get(n);if(n==='home'){if(!window.Lenis)await script('lenis.min.js');await three();if(!R208.homeStart)await script('home.js')}return d};
R208Loader.here=()=>new URL(fileOf(here)).pathname;
/* asked by the keyboard once a link is pressed: get the page, and hand back the function that puts it there */
R208Loader.turn=url=>{const n=nameOf(url);return fetchPage(n).then(d=>()=>{if(framed)history.pushState({n},'','#'+(n==='home'?'home':n));else history.pushState({n},'',n==='home'&&!LIVE?BASE+(/index\.html$/.test(location.pathname)?'index.html':''):fileOf(n));show(n,d);at.querySelector('h1')?.focus({preventScroll:true})})};
const back=()=>{const n=framed?(location.hash.slice(1)||'home'):nameOf(location.href);if(n===here)return;fetchPage(n).then(d=>show(n,d,places[n]),()=>{if(!framed)location.reload()})};
addEventListener('popstate',back);if('scrollRestoration'in history&&/^http/.test(location.protocol)){history.scrollRestoration='manual';addEventListener('pagehide',()=>{try{sessionStorage.setItem('r208-y',here+' '+Math.round(scrollY))}catch(e){}})}
/* pointing at a link, or reaching it with Tab, fetches its page ahead */
const ahead=e=>{const a=e.target.closest?.('a[href]');if(a&&!a.target&&/^http/.test(a.protocol)&&a.origin===location.origin&&(LIVE?!/\.|^\/(admin|api|try|open)(\/|$)/.test(a.pathname):/\.html$|\/$/.test(a.pathname))&&nameOf(a.href)!==here&&a.href.startsWith(BASE))get(nameOf(a.href)).catch(()=>{delete got[nameOf(a.href)]})};addEventListener('pointerover',ahead,{passive:true});addEventListener('focusin',ahead);

/* ================= what the lighter pages do ================= */
/* the title, address and description that belong to the page on screen */
const HEAD=[['link[rel=canonical]','href'],['meta[name=description]','content']],about=d=>{if(!d)return;doc.title=d.title;for(const[q,k]of HEAD){const a=doc.querySelector(q),b=d.querySelector(q);if(a&&b)a.setAttribute(k,b.getAttribute(k))}};
const forms=v=>all('form.write',v).forEach(f=>{if(!f._on){f._on=1;form(f)}});
const dress=v=>{
 all('h1',v).forEach(h=>{split(h);requestAnimationFrame(()=>requestAnimationFrame(()=>h.classList.add('go')))});all('h2:not(.plain)',v).forEach(h=>{split(h);seen(h,()=>h.classList.add('go'))});
 if(!calm)all('.up',v).forEach(e=>seen(e,()=>e.classList.add('go'),'0px 0px -6% 0px'));else all('.up',v).forEach(e=>e.classList.add('go'));
 all('.room3d',v).forEach(room);all('.spin',v).forEach(spin);all('.stack',v).forEach(stack);all('.crew',v).forEach(crew);forms(v);all('.reel',v).forEach(reel);all('.health',v).forEach(health)};
/* the status page asks the server how it is doing */
const health=async box=>{const say=(ok,t)=>all('[data-h=db] span',box).forEach(s=>{s.textContent=t;s.className=ok?'good':'bad'}),first=box.querySelector('span');first.className='good';
 if(!LIVE)return say(true,'Working');let j=null;try{j=await(await fetch('/api/health',{signal:AbortSignal.timeout?.(12000)})).json()}catch(e){}
 say(j&&j.ok,j?j.ok?'Working':'Not working. Please email us.':'Could not check. Try again in a minute.');box.parentNode.querySelector('[data-h=at]').textContent='Checked at '+new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit',timeZoneName:'short'})+'.'};
/* visits are counted without cookies, once that is switched on (SITE_ANALYTICS) */
if(LIVE&&'analytics' in root.dataset&&!framed)addEventListener('load',()=>{const s=doc.createElement('script');s.defer=true;s.src='/_vercel/insights/script.js';doc.head.append(s)});
/* the Room is a page inside this one. It says when it is ready, which keys were pressed in it and where its links go; it is told when the theme changes */
const room=f=>R208Loader.wait(new Promise(r=>{f._up=r;if(f._ok)r();setTimeout(r,14000)})),frame=()=>doc.querySelector('.room3d');
addEventListener('message',e=>{const f=frame(),m=e.data&&e.data.r208room;if(!m||!f||e.source!==f.contentWindow)return;
 if(m.hello)f.contentWindow.postMessage({r208theme:theme()},'*');if(m.ready){f._ok=1;f._up?.()}
 if('down'in m){shutKit();if(m.down){wakeSound();hit(1,.45)}}if(m.up)hit(0,.45);if(m.tap){wakeSound();hit(1,.45);setTimeout(()=>hit(0,.45),70)}
 if(m.theme==='dark'||m.theme==='light'){keep.set('r208-theme',m.theme);root.dataset.theme=m.theme}
 if(/^[a-z0-9-]+(\.html)?$/.test(m.go||''))R208Loader.go(fileOf(nameOf(BASE+m.go)))});
said.add(t=>frame()?.contentWindow.postMessage({r208theme:t},'*'));doc.addEventListener('r208:open',()=>{if(!sheet.classList.contains('open'))frame()?.focus({preventScroll:true})});
/* one part of the key, in real 3D. The 3D is fetched when a page needs it; until then, and where there is none, a picture stands in */
const three=async()=>{if(!window.THREE)await script('three.min.js');if(!R208.kit)await script('parts.js')};
const spin=el=>{const got=three().then(()=>{if(el.isConnected)R208.part(el,+el.dataset.part)}).catch(()=>{});if(R208Loader.busy())R208Loader.wait(Promise.race([got,new Promise(r=>setTimeout(r,2500))]))};
/* the services page: a row and its part belong together */
const stack=el=>{const parts=all('.st img',el),rows=all('.row',el);let now=-1;const pick=i=>{if(i===now)return;now=i;parts.forEach((p,j)=>p.classList.toggle('out',j===i));rows.forEach((r,j)=>r.classList.toggle('on',j===i));el.classList.toggle('some',i>=0)};
 rows.forEach((r,i)=>{r.addEventListener('pointerenter',e=>e.pointerType==='mouse'&&pick(i));r.addEventListener('focus',()=>pick(i))});parts.forEach((p,i)=>{p.addEventListener('pointerenter',()=>pick(i));p.addEventListener('click',()=>rows[i].click())});
 if(matchMedia('(hover:none)').matches){const o=new IntersectionObserver(l=>l.forEach(e=>{if(e.isIntersecting)pick(rows.indexOf(e.target))}),{rootMargin:'-46% 0px -46% 0px'});rows.forEach(r=>o.observe(r))}else pick(0)};
/* the team: one card open at a time */
/* one card open at a time. The others glide to their new places, and the opened one unfolds from where it stood */
const crew=el=>{const cards=all('details',el),OUT='cubic-bezier(.16,1,.3,1)',near=r=>r.bottom>-300&&r.top<innerHeight+300;cards.forEach(c=>c.querySelector('summary').addEventListener('click',e=>{e.preventDefault();const o=!c.open,was=cards.map(x=>x.getBoundingClientRect());hit(o?1:0,.4);cards.forEach(x=>x.open=o&&x===c);
 const top=c.getBoundingClientRect().top;if(top<84||top>innerHeight-220)scrollBy({top:top-Math.max(96,Math.min(was[cards.indexOf(c)].top,innerHeight*.3)),behavior:'instant'});if(calm)return;
 cards.forEach((x,i)=>{const a=was[i],r=x.getBoundingClientRect(),w=r.width-a.width,h=r.height-a.height;if(!near(a)&&!near(r))return;const big=x===c&&o,from={transform:`translate(${a.left-r.left}px,${a.top-r.top}px)`},to={transform:'none'};if(big){from.clipPath=`inset(0 ${Math.max(0,w)}px ${Math.max(0,h)-12}px 0 round 20px)`;to.clipPath='inset(0 0 -12px 0 round 20px)'}
  x.animate([from,to],{duration:big?560:480,easing:OUT});if(big){[x.querySelector('.nm'),...x.querySelectorAll('.more>*')].forEach((m,j)=>m.animate([{opacity:0,transform:'translateY(18px)'},{opacity:1,transform:'none'}],{duration:520,delay:90+j*45,easing:OUT,fill:'backwards'}))}})}))};
/* films only load when they are asked for */
const reel=el=>{const v=el.querySelector('video'),b=el.querySelector('button');if(v)b.onclick=()=>{b.remove();v.controls=true;v.play().catch(()=>{})}};
/* the message: pick what it is about, write it, send it. Only the real site has somewhere to send it to */
const slug=t=>t.toLowerCase().replace(/[^a-z0-9]+/g,'-');
const form=f=>{const out=f.querySelector('.said'),live=LIVE&&!framed,q=n=>f.elements[n];
 const about=new URLSearchParams(location.search).get('about')||R208.about;if(about&&f.closest('main'))R208.about=null;if(about)all('[name=service]',f).forEach(c=>c.checked=slug(c.value)===slug(about));
 const text=()=>['Name: '+q('name').value,'Email: '+q('email').value,!!q('company')?.value&&'Company: '+q('company').value,'For: '+(all('[name=service]:checked',f).map(c=>c.value).join(', ')||'Not sure yet'),'Budget: '+(f.querySelector('[name=budget]:checked')?.value||'Not sure yet'),'',q('message').value].filter(x=>x!==false).join('\n');
 const note=(h,cls)=>{out.className='said '+(cls||'');out.innerHTML=h;out.hidden=false;out.focus()};
 f.addEventListener('submit',async e=>{e.preventDefault();if(f._busy)return;const bad=['name','email','message'].map(q).find(i=>!i.value.trim()||!i.checkValidity());all('[aria-invalid]',f).forEach(i=>i.removeAttribute('aria-invalid'));if(bad){bad.setAttribute('aria-invalid','true');bad.focus();return note(bad.name==='email'?'Check your email address. It looks incomplete.':bad.name==='name'?'Add your name so we know who to reply to.':'Tell us a little about the project first.','bad')}
  if(live){const b=f.querySelector('.btn');f._busy=b.disabled=true;note('Sending your message.');try{const r=await fetch('/api/contact',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({name:q('name').value,email:q('email').value,company:q('company')?.value||'',service:all('[name=service]:checked',f).map(c=>c.value).join(', '),budget:f.querySelector('[name=budget]:checked')?.value||'',message:q('message').value,website:q('website').value}),signal:AbortSignal.timeout?.(25000)});const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(r.status===429||r.status===400?j.error||'':'');f.reset();hit(1);setTimeout(()=>hit(0),90);note('<b>Message sent.</b> We will reply within one business day.','ok')}catch(x){const why=/^[\w ,.'\u2019]+$/.test(x.message||'')&&!/fetch|network|time|abort/i.test(x.name+x.message)?x.message+' ':'Your message did not send. ';note(why+'You can also email <a href="mailto:r208technologies@gmail.com">r208technologies@gmail.com</a>.','bad')}f._busy=b.disabled=false;return}
  const t=text(),m='mailto:r208technologies@gmail.com?subject='+encodeURIComponent('Start a project')+'&body='+encodeURIComponent(t);note('<b>This is a preview, so nothing was sent.</b> You can still <a href="'+m+'" target="_blank" rel="noopener">open your message in your email app</a> or <button type="button" class="link">copy it</button>.');out.querySelector('.link').onclick=e=>navigator.clipboard?.writeText(t).then(()=>e.target.textContent='copied',()=>{})})};

const R208=window.R208={power,forms,AT,$,all,calm,clamp,mix,ease,SP,to,split,seen,swap,hit,theme,said,dress,keep,VP,page:()=>here,lite:VP.m,demo:()=>{hit(1);setTimeout(()=>hit(0),85)}};
/* ================= the visitor's own keyboard ================= */
/* A key that is printed on the screen can be pressed on a real keyboard: it goes down, sounds, and does what a click on it does.
   When the same letter is on screen twice, the one nearest the middle is meant. The Room has games of its own and looks after itself. */
const typing=e=>{const t=e.target;return e.metaKey||e.ctrlKey||e.altKey||e.isComposing||t.isContentEditable||/^(TEXTAREA|SELECT)$/.test(t.tagName)||t.tagName==='INPUT'&&!/checkbox|radio/.test(t.type)};
const onScreen=el=>{const r=el.getBoundingClientRect(),s=getComputedStyle(el);return r.width>0&&r.bottom>70&&r.top<innerHeight-10&&s.visibility!=='hidden'&&!el.closest('.off,[hidden],[inert]')?Math.abs(r.top+r.height/2-innerHeight/2)+1:0};
const push=(el,quiet)=>{wakeSound();el.classList.add('down');if(!quiet)hit(1,.7);setTimeout(()=>{el.classList.remove('down');if(!quiet)hit(0,.7)},110);setTimeout(()=>{const i=el.querySelector('input');(i||el).click()},60)};
/* a button that was clicked with the mouse lets go of the keyboard again, so that Enter and the space bar mean the page and not that button once more */
doc.addEventListener('click',e=>{if(e.detail)e.target.closest?.('.rail button,.dots button,.lab,.sun,#shut')?.blur()});
const word='r208';let spelt='';
addEventListener('keydown',e=>{if(e.repeat||here==='room'||typing(e)||sheet.classList.contains('open')||box.contains(e.target))return;
 const k=e.key.toLowerCase();let busy=e.target.closest?.('a,button,summary,input');
 /* Tab, then Enter: a letter that is already chosen opens its service instead of being chosen again */
 if(k==='enter'&&here==='home'&&busy?.matches('.rail [aria-current=true]')&&R208.homeKey){e.preventDefault();busy=null}
 if(k==='enter'||k===' '){if(busy){if(busy.matches('.btn,.key,.dots button,.rail button')){wakeSound();hit(1,.6);setTimeout(()=>hit(0,.6),90)}return}if(k===' ')return}
 if(k.length>1&&k!=='enter'||R208Loader.busy())return;
 /* R, 2, 0, 8 press the four keys of the logo, and spelling the name goes home */
 if(word.includes(k)&&k.length===1){const c=doc.querySelector('.chip [data-c="'+k+'"]');c.classList.add('down');setTimeout(()=>c.classList.remove('down'),130)}
 spelt=(spelt+k).slice(-4);
 const near=all('[data-key]',at).filter(x=>x.dataset.key===k).map(x=>[onScreen(x),x]).filter(x=>x[0]).sort((a,b)=>a[0]-b[0])[0]
  /* a list of links further down the page counts as well: its letter opens the page it names */
  ||(here!=='home'&&k!=='enter'?all('a[data-key]',at).filter(x=>x.dataset.key===k).map(x=>[1,x])[0]:undefined);
 if(near&&near[1].closest('.start,form')||here!=='home'){if(near){e.preventDefault();return push(near[1])}}
 if(here==='home'&&R208.homeKey?.(k)){e.preventDefault();return}
 if(at.querySelector('.spin')?._keys?.(k)){e.preventDefault();return}
 if(near){e.preventDefault();return push(near[1])}
 if(word.includes(k)&&k.length===1){hit(1,.5);setTimeout(()=>hit(0,.5),90);if(spelt===word&&here!=='home')setTimeout(()=>R208Loader.go(fileOf('home')),260)}});
/* links to the form at the foot of the page: go there, say what it is about, and be ready to type */
doc.addEventListener('click',e=>{const a=e.target.closest?.('a[href="#start"]');if(!a||e.metaKey||e.ctrlKey)return;const s=at.querySelector('.start');if(!s)return;e.preventDefault();if(a.dataset.about)all('[name=service]',s).forEach(c=>c.checked=slug(c.value)===slug(a.dataset.about));
 const y=s.getBoundingClientRect().top+scrollY-10;here==='home'&&R208.goto?R208.goto(y,1.1):scrollTo({top:y,behavior:calm?'auto':'smooth'});setTimeout(()=>s.querySelector('[name=name]').focus({preventScroll:true}),calm?0:1150)});
/* while reading downwards the bar steps aside; it returns on the way up. The home page leaves room for it, so there it stays */
let y0=0;addEventListener('scroll',()=>{if(here==='home'){if(tucked)doc.body.classList.toggle('tuck',tucked=false);return}const y=scrollY,d=y-y0;if(Math.abs(d)<9&&y>90)return;y0=y;const t=d>0&&y>220;if(t!==tucked)doc.body.classList.toggle('tuck',tucked=t)},{passive:true});let tucked=false;
setKind(kind);mark();root.dataset.page=here;
const first=n=>{let y=0;if(performance.getEntriesByType('navigation')[0]?.type!=='navigate')try{const s=(sessionStorage.getItem('r208-y')||'').split(' ');if(s[0]===n)y=+s[1]}catch(e){}if(at.dataset.page==='home'){home=at;home._on=1;home._d=doc.cloneNode(true);if(y)scrollTo({top:y,behavior:'instant'});R208.homeStart(at);forms(at)}else{dress(at);if(y)scrollTo({top:y,behavior:'instant'})}};
const boot=()=>{R208Loader.start(()=>{const file=nameOf(location.href);if(framed&&here!==file&&here!=='home'){const n=here;here=file;const p=fetchPage(n).then(d=>show(n,d)).catch(()=>first(file));R208Loader.wait(p)}else{if(framed)here=file;first(here)}});window.R208_UP?.()};
/* the 3D is a file of its own, right behind this one */
if(at.dataset.page==='home'&&!R208.homeStart)doc.addEventListener('DOMContentLoaded',boot);else boot();
})();
