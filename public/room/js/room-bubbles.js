/* What people say, over their heads. Each bubble is a real element on top of the scene, so the letters stay sharp at any distance and a line is never cut:
   it wraps, and the bubble grows to hold it. Every frame, once the camera has moved, each one is put beside its speaker wherever there's room:
   above the head, or next to it when that's off the screen, clear of the page's own buttons and panels and of the other bubbles. */

export function createBubbles({ THREE, camera, figs, name, reduce, playing }){
  const layer = document.createElement('div'); layer.className = 'bubbles'; layer.setAttribute('aria-hidden', 'true'); document.body.append(layer);
  const V = THREE.Vector3, clamp = THREE.MathUtils.clamp, all = new Map(), v = new V(), TAIL = 13, GAP = 5, EDGE = 12;
  const TAILSVG = '<svg class="tail" viewBox="0 0 26 18" width="26" height="18"><path d="M1 0C7 3 10 9 9.5 16.5 16 14 22 8 25 0"/></svg>';

  function make(id){
    const el = document.createElement('div'), box = document.createElement('div'), who = document.createElement('b'), txt = document.createElement('span'); el.className = 'bubble'; box.className = 'in'; txt.className = 'txt'; who.textContent = name(id);
    box.append(who, txt); box.insertAdjacentHTML('beforeend', TAILSVG); el.append(box); layer.append(el);
    const b = { id, f:figs[id], el, box, txt, tail:box.lastChild, text:'', kind:'', on:false, shown:0, w:0, h:0, at:new V(), ox:0, oy:0, side:'top', fresh:true, since:0 }; all.set(id, b); return b; }

  // the words land one after another, quickly; the bubble has its full size from the start, so nothing shifts
  function fill(b, text, kind){
    b.text = text; b.kind = kind; b.box.dataset.kind = kind; b.txt.replaceChildren();
    text.split(' ').forEach((w, i) => { const s = document.createElement('i'); s.textContent = w; if (!reduce && kind === 'say') s.style.animationDelay = Math.min(i*42, 700) + 'ms'; b.txt.append(i ? ' ' : '', s); });
    b.w = b.el.offsetWidth; b.h = b.el.offsetHeight; }

  // the page's own controls, looked up a few times a second
  let rects = [], look = 0; const box = { l:0, t:0, r:0, b:0 };
  function around(){
    box.l = EDGE; box.t = EDGE; box.r = innerWidth - EDGE; box.b = innerHeight - EDGE; rects = [];
    for (const e of document.querySelectorAll('.top > *, .zones, .live, .card, .play, .toast, .roster, .hint')){ if (e.hidden) continue; const r = e.getBoundingClientRect(); if (r.width < 4 || r.height < 4 || getComputedStyle(e).visibility === 'hidden') continue;
      if (r.width > innerWidth*.8){ if (r.top + r.height/2 < innerHeight*.4) box.t = Math.max(box.t, r.bottom + 8); else box.b = Math.min(box.b, r.top - 8); }   // right across a phone: a new top or bottom
      else rects.push({ l:r.left - 8, t:r.top - 8, r:r.right + 8, b:r.bottom + 8 }); } }
  const over = (x, y, w, h, r) => Math.max(0, Math.min(x + w, r.r) - Math.max(x, r.l))*Math.max(0, Math.min(y + h, r.b) - Math.max(y, r.t));

  // out from under whatever it touches, the shortest way
  function clear(x, y, w, h, list, n = 6){
    for (; n--;){ x = clamp(x, box.l, Math.max(box.l, box.r - w)); y = clamp(y, box.t, Math.max(box.t, box.b - h));
      const r = list.find(r => over(x, y, w, h, r) > 1); if (!r) break;
      const go = [[r.l - w - x, 0], [r.r - x, 0], [0, r.t - h - y], [0, r.b - y]].filter(([a, c]) => x + a >= box.l - 1 && x + a + w <= box.r + 1 && y + c >= box.t - 1 && y + c + h <= box.b + 1).sort((p, q) => Math.abs(p[0] + p[1]) - Math.abs(q[0] + q[1]))[0]; if (!go) break; x += go[0]; y += go[1]; }
    return [x, y]; }

  const placed = [], faces = [];
  function place(b, dt){
    // the head in pixels: the spot over the hair, the middle of the face and how big it is
    const hy = innerHeight/2, hx = innerWidth/2; v.copy(b.at).project(camera); const behind = v.z > 1, X = hx + v.x*hx, Y = hy - v.y*hy;
    const d = camera.position.distanceTo(b.at), R = .135/(d*Math.tan(THREE.MathUtils.degToRad(camera.fov/2)))*hy, face = Y, top = Y - R*1.25;
    // somebody well out of the picture isn't heard, unless you're playing with them
    const far = behind || X < -innerWidth*.12 || X > innerWidth*1.12 || Y < -innerHeight*(playing() ? 2 : .3) || Y > innerHeight*1.15; if (far && !(playing() && !behind)) return false;
    const { w, h } = b, reach = Math.max(0, w/2 - 26), spots = { top:[clamp(X, box.l + w/2 - reach, box.r - w/2 + reach) - w/2, top - TAIL - GAP - h], right:[X + R + TAIL + GAP, face - h*.5], left:[X - R - TAIL - GAP - w, face - h*.5] };
    spots.top[0] = clamp(spots.top[0], box.l, Math.max(box.l, box.r - w));
    let best = null, bs = 1e9;
    for (const s in spots){ const [x, y] = spots[s]; let c = s === 'top' ? 0 : 60; if (b.side !== s && !b.fresh) c += 45;
      c += 3*(Math.max(0, box.l - x) + Math.max(0, x + w - box.r) + Math.max(0, box.t - y) + Math.max(0, y + h - box.b)); for (const r of rects) c += over(x, y, w, h, r)/60; for (const r of placed) c += over(x, y, w, h, r)/40; for (const r of faces) if (r.id !== b.id) c += over(x, y, w, h, r)/14;
      if (c < bs){ bs = c; best = s; } }
    b.side = best; let [x, y] = spots[best];
    [x, y] = clear(x, y, w, h, [...rects, ...placed]);
    // no room for both: whoever spoke first has been heard, and gives way
    for (const r of placed) if (over(x, y, w, h, r) > 1) r.of.gone = r.of.n;
    // it's held to the head; only the offset from it eases, so it never trails behind the camera
    const k = b.fresh ? 1 : 1 - Math.exp(-dt*11); b.ox += (x - X - b.ox)*k; b.oy += (y - Y - b.oy)*k; b.fresh = false;
    x = clamp(X + b.ox, box.l, Math.max(box.l, box.r - w)); y = clamp(Y + b.oy, box.t, Math.max(box.t, box.b - h)); if (rects.length) [x, y] = clear(x, y, w, h, rects, 2);
    placed.push({ of:b, l:x - 6, t:y - 6, r:x + w + 6, b:y + h + 6 + TAIL });
    // the tail points at the head from whichever edge faces it
    const cx = clamp(X, x, x + w), cy = clamp(face, y, y + h), side = y + h <= top + R*.6 ? 'b' : y >= face + R ? 't' : cx === X ? 'n' : X < x ? 'l' : 'r';
    const p = side === 'b' || side === 't' ? clamp(X - x, 24, w - 24) : clamp(cy - y, 18, h - 18);
    if (side !== b.ts){ b.ts = side; b.tail.dataset.side = side; } b.tail.style.setProperty('--p', p.toFixed(1) + 'px');
    b.box.style.transformOrigin = side === 'b' ? `${p}px 100%` : side === 't' ? `${p}px 0` : side === 'l' ? `0 ${p}px` : side === 'r' ? `100% ${p}px` : '50% 50%';
    b.el.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0)`; return true; }

  const fresh = new V();
  function update(t, dt, active){
    let any = false; placed.length = 0;
    for (const id in figs){ const f = figs[id], tag = ['gg','lol','solvedTag'].map(k => f[k]).find(x => x?.visible);
      const line = f.line && t < f.line.until ? f.line : null, hint = !line && active === id && f.says, text = line ? line.text : hint || tag?.text, kind = line ? 'say' : hint ? 'hint' : tag ? 'tag' : '';
      let b = all.get(id); if (!text && !b) continue; b ||= make(id);
      if (text){ const n = line ? line.n : kind; if (b.text !== text || b.kind !== kind || b.n !== n){ const was = b.on && b.shown > 0; if (b.text !== text || b.kind !== kind) fill(b, text, kind); b.n = n; b.gone = null; if (!was){ b.fresh = true; b.since = t; } else if (!reduce) b.box.animate([{ scale:.94 }, { scale:1.02, offset:.6 }, { scale:1 }], { duration:220, easing:'ease-out' }); } if (tag) b.box.style.setProperty('--bg', tag.bg); }
      b.want = !!text && b.gone !== b.n; if (b.want || b.shown > 0) any = true; }
    if (!any) return;
    if ((look -= dt) <= 0){ look = .15; around(); }
    faces.length = 0; for (const id in figs){ figs[id].head.getWorldPosition(v); v.y += .1; const d = camera.position.distanceTo(v); v.project(camera); if (v.z > 1 || Math.abs(v.x) > 1.1 || Math.abs(v.y) > 1.1) continue; const r = .12/(d*Math.tan(THREE.MathUtils.degToRad(camera.fov/2)))*innerHeight/2, X = (v.x + 1)*innerWidth/2, Y = (1 - v.y)*innerHeight/2; faces.push({ id, l:X - r, r:X + r, t:Y - r, b:Y + r }); }
    for (const b of [...all.values()].sort((a, c) => a.since - c.since)){ if (!b.want && b.shown <= 0) continue;
      b.f.root.updateWorldMatrix(true, false); b.f.head.getWorldPosition(fresh); fresh.y += .1*(b.f.scale || .76)/.76; if (b.fresh || b.at.distanceToSquared(fresh) > .25) b.at.copy(fresh); else b.at.lerp(fresh, 1 - Math.exp(-dt*14));   // steady: it doesn't nod with the head
      const ok = place(b, dt), on = b.want && ok; if (on !== b.on){ b.on = on; b.el.classList.toggle('on', on); }
      b.shown = on ? .22 : Math.max(0, b.shown - dt); if (b.shown <= 0) b.fresh = true; } }

  // how long a line needs to be read; short calls ("3…", "Go!") keep the time they were given
  const need = text => { const n = text.split(' ').length; return n > 2 ? Math.min(7, 1 + .3*n) : 0; };
  let serial = 0;
  return { update, need, say(id, text, secs, t){ figs[id].line = { text, until:t + Math.max(secs, need(text)), n:++serial }; }, layer };
}
