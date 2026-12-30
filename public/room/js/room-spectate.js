/* Spectating: when two people are at something together, you can pull up a chair and watch.
   A strip at the top of the Room lists what's on; watching it flies you over, shows the score, and lists what they say to each other.
   Nobody gets up while you're watching. */

/* ---------- the cube race: two cubes, the same scramble, first one solved takes the round ---------- */
const FACE = { x:{ 1:'R', '-1':'L' }, y:{ 1:'U', '-1':'D' }, z:{ 1:'F', '-1':'B' } };
const note = m => FACE[m.axis][m.layer] + (m.layer*m.dir > 0 ? '’' : '');
export function createCubeRace({ rand, say }){
  let R = null; const pick = a => a[rand()*a.length | 0], idle = c => !c.move && !c.queue.length;
  const solve = c => { c.queue = c.history.reverse().map(m => ({ ...m, dir:-m.dir, undo:true })); c.history = []; };
  function scramble(){ const out = []; let last = ''; for (let i = 0; i < 13; i++){ let a; do a = 'xyz'[rand()*3 | 0]; while (a === last); last = a; out.push({ axis:a, layer:rand() < .5 ? -1 : 1, dir:rand() < .5 ? -1 : 1 }); } return out; }
  function phase(p){ R.phase = p; R.t = 0; }
  return {
    get state(){ return R; },
    start(ids, cubes){ R = { ids, cubes, phase:'sync', t:0, round:0, wins:[0, 0], time:[0, 0], done:[false, false], first:-1, scr:[], best:[0, 0] }; for (const c of cubes) c.hold = true; },
    stop(){ if (!R) return; for (const c of R.cubes){ c.hold = false; c.pace = 1; } R = null; },
    tick(dt){
      if (!R) return; R.t += dt; const C = R.cubes;
      if (R.phase === 'sync'){ for (const c of C) if (idle(c) && c.history.length) solve(c); if (C.every(c => idle(c) && !c.history.length) && R.t > 1){
        R.round++; R.scr = scramble(); R.first = -1; R.done = [false, false]; R.time = [0, 0]; for (const c of C){ c.queue = R.scr.map(m => ({ ...m })); c.pace = .5; c.wait = 0; } phase('scramble'); } }
      else if (R.phase === 'scramble'){ if (C.every(idle)){ phase('ready'); say(R.ids[0], pick(['Ready? Go on three.', 'Same scramble. No excuses.', 'Three, two, one…']), 1.9); } }
      else if (R.phase === 'ready'){ if (R.t > 2.3){ C.forEach((c, i) => { solve(c); c.wait = .15 + rand()*.3; c.pace = (i ? .98 : .86) + rand()*.6; }); phase('solve'); } }
      else if (R.phase === 'solve'){
        C.forEach((c, i) => { if (R.done[i]) return; R.time[i] = R.t; if (!idle(c) || c.history.length) return; R.done[i] = true; R.best[i] = Math.min(R.best[i] || 99, R.t);
          if (R.first < 0){ R.first = i; R.wins[i]++; say(R.ids[i], pick(i ? ['Done! Time?', 'Solved. Easy.', 'Wait… I did it!'] : ['Done.', 'Time.', 'And… done.']), 2.2); }
          else say(R.ids[i], pick(i ? ['Nooo. So close.', 'Again. One more.', 'My fingers slipped.'] : ['Okay. That was clean.', 'You got lucky.', 'Not bad. Not bad at all.']), 2.2); });
        if (R.done.every(Boolean)) phase('rest'); }
      else if (R.phase === 'rest' && R.t > 4.2) phase('sync');
    },
  };
}

/* ---------- what there is to watch ---------- */
const KIND = {
  chess:  { tag:'Chess', vs:true, head:'Ebun’s board' }, words:{ tag:'208 Words', vs:true, head:'Word tiles' }, cube:{ tag:'Cube race', vs:true, head:'Cube race' },
  game:   { tag:'Game', head:'Joseph’s game', dir:{ yaw:-.62, elv:.42 } }, beat:{ tag:'Beat', head:'Wright’s bunk' }, sketch:{ tag:'Portrait', head:'Will’s sketchbook' },
  plant:  { tag:'Plant', head:'The plant stand' }, phone:{ tag:'Phone', head:'Gbolahan’s bunk' }, kitchen:{ tag:'Kitchen', head:'The kitchenette' },
};
const GLYPH = { 1:'♟', 2:'♞', 3:'♝', 4:'♜', 5:'♛' }, WORTH = [0, 1, 3, 3, 5, 9, 0];

export function createSpectate(d){
  const { THREE, room, camera, controls, figs, modes, ui, el, visits, chess, words, race, name } = d, V3 = THREE.Vector3, UP = new V3(0, 1, 0);
  const strip = document.getElementById('live'), esc = t => t.replace(/[&<>]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;' }[c]));
  let W = null, els = {}, tick = 0, shown = '';                         // W: what you're watching { v, host, guest, view, dir }
  const live = () => [...visits.on.values()].filter(v => v.live && v.host && KIND[v.act.id]);
  const title = v => { const k = KIND[v.act.id]; return k.vs ? `${name(v.host)} vs ${name(v.id)}` : `${name(v.host)} & ${name(v.id)}`; };

  /* ---------- the strip ---------- */
  function drawStrip(){
    const L = modes.current ? [] : live(), key = L.map(v => v.n).join();
    if (key === shown) return; shown = key;
    strip.hidden = !L.length; strip.replaceChildren(...L.map(v => el('button', { className:'lv', type:'button', ariaLabel:`Watch ${title(v)}, ${KIND[v.act.id].tag}`, onclick:() => start(v),
      innerHTML:`<i></i><b>${KIND[v.act.id].tag}</b><span>${esc(title(v))}</span><em>Watch</em>` })));
  }

  /* ---------- where to watch from ---------- */
  const head = f => f.head.getWorldPosition(new V3()), face = f => new V3(0, 0, 1).applyQuaternion(f.root.getWorldQuaternion(new THREE.Quaternion()));
  function clear(){ const p = document.getElementById('play'), r = p && !p.hidden ? p.getBoundingClientRect() : null, side = !!(r && r.height && r.left > innerWidth*.45 && r.top < innerHeight*.3);
    return { top:innerWidth < 761 ? 76 : 100, bot:side ? innerHeight - 12 : r && r.height ? r.top - 8 : innerHeight, rgt:side ? r.left - 12 : innerWidth }; }
  // what has to be in the picture: how far it reaches across and up from its middle
  function scene(v, view){
    const a = head(figs[v.host]), b = head(figs[v.id]), mid = a.clone().add(b).multiplyScalar(.5), flat = Math.hypot(a.x - b.x, a.z - b.z), k = v.act.id;
    if (view === 'close'){
      if (k === 'chess') return { C:chess.board.getWorldPosition(new V3()).setY(.03), x:.235, y:.185, elv:1.0, square:true };
      if (k === 'words') return { C:words.board.getWorldPosition(new V3()), x:.215, y:.215, elv:1.35, yaw:0 };
      if (k === 'cube' && race.state){ const [p, q] = race.state.cubes.map(c => c.g.getWorldPosition(new V3())); return { C:p.clone().add(q).multiplyScalar(.5), x:p.distanceTo(q)/2 + .07, y:.13, elv:.3 }; }
      if (k === 'game') return { C:d.screen('game'), x:.3, y:.22, elv:.3 };
    }
    return { C:mid.setY((Math.max(a.y, b.y) + .14 + Math.max(0, Math.min(a.y, b.y) - .75))/2), x:flat/2 + .3, y:Math.max(.42, Math.min(.6, (Math.max(a.y, b.y) + .14)/2)), elv:.3 };
  }
  const ray = new THREE.Raycaster(), b3 = new THREE.Box3();
  // the side to watch from: in front of both of them, inside the walls, with nothing in the way
  function chooseDir(v){
    if (KIND[v.act.id].dir) return { ...KIND[v.act.id].dir };           // (over their shoulders, so the screen's in the picture)
    const A = figs[v.host], B = figs[v.id], s = scene(v, 'table'), fa = face(A), fb = face(B), ha = head(A), hb = head(B), { dist } = fit(s);
    const roots = new Set(Object.values(figs).map(f => f.root)), objs = room.children.filter(o => !roots.has(o) && !o.isSprite && !o.isLight && o !== chess.board && o !== words.board && !d.walls.has(o) && o.visible);
    let best = null, score = -1e9; const to = new V3(), p = new V3();
    for (let i = 0; i < 16; i++) for (const elv of [.26, .5]){
      const yaw = i*Math.PI/8, dir = new V3(Math.sin(yaw)*Math.cos(elv), Math.sin(elv), Math.cos(yaw)*Math.cos(elv));
      const da = fa.x*dir.x + fa.z*dir.z, db = fb.x*dir.x + fb.z*dir.z; let sc = Math.min(da, db)*1.1 + (da + db)*.15 - (elv > .4 ? .12 : 0);
      p.copy(s.C).addScaledVector(dir, dist); const q = d.bounds.clampPoint(p, to.clone()); sc -= q.distanceTo(p)/dist*6; for (const h of [ha, hb]) sc -= Math.max(0, 1.15 - q.distanceTo(h))*2.5;
      for (const h of [ha, hb]){ to.copy(h).sub(q); const l = to.length(); ray.set(q, to.divideScalar(l)); ray.far = l - .22; if (ray.intersectObjects(objs, true).some(x => x.object.isMesh && x.object.material?.visible !== false && !x.object.userData.outline)) sc -= 1.1; }
      if (sc > score){ score = sc; best = { yaw, elv }; }
    }
    ray.far = Infinity; return best;
  }
  function fit(s){ const { top, bot, rgt } = clear(), cl = THREE.MathUtils.clamp, a = innerWidth/innerHeight, tv = Math.tan(THREE.MathUtils.degToRad(camera.fov)/2), fy = cl((bot - top)/innerHeight, .25, 1), fx = cl(rgt/innerWidth, .3, 1);
    return { top, bot, rgt, a, tv, dist:Math.max(s.y/(tv*fy*.94), s.x/(tv*a*fx*.94), .45) }; }
  function frame(dur = 1.1){
    if (!W) return; const s = scene(W.v, W.view), { top, bot, rgt, a, tv, dist } = fit(s), elv = W.view === 'close' ? s.elv : W.dir.elv; let yaw = s.yaw ?? W.dir.yaw;
    // a board is seen square on, from between the two of them
    if (s.square){ const a = head(figs[W.v.host]), b = head(figs[W.v.id]), y0 = Math.atan2(b.x - a.x, b.z - a.z) + Math.PI/2, n = Math.round((yaw - y0)/Math.PI); yaw = y0 + n*Math.PI; }
    const dir = new V3(Math.sin(yaw)*Math.cos(elv), Math.sin(elv), Math.cos(yaw)*Math.cos(elv)), pos = s.C.clone().addScaledVector(dir, dist), look = dir.clone().negate(), right = look.clone().cross(UP).normalize();
    // the middle of it sits in the middle of the clear part of the screen
    pos.addScaledVector(right, -(rgt/innerWidth - 1)*dist*tv*a); look.applyAxisAngle(right, -Math.atan((1 - (top + bot)/innerHeight)*tv)).normalize();
    d.bounds.clampPoint(pos, pos);
    const t = Math.min(dist, look.y < -.05 ? (pos.y - .2)/-look.y : dist); controls.minDistance = Math.min(controls.minDistance, t*.6); controls.maxDistance = Math.max(2.2, t*2);
    d.fly(pos, pos.clone().addScaledVector(look, t), dur);
  }

  /* ---------- the panel ---------- */
  const PLAY = { chess:['Play Ebun yourself', () => chess.invite()], words:['Play Terdoo yourself', () => words.invite()], cube:['Race Michael yourself', () => d.cube.start('race')] };
  function panel(){
    const v = W.v, k = v.act.id, body = ui.open({ eyebrow:`Watching · ${KIND[k].tag}`, title:title(v), cls:'side watch' });
    els = { body, info:el('div', { className:'sinfo' }), moves:el('div', { className:'moves', ariaLabel:'Play by play' }), feed:el('div', { className:'feed', ariaLabel:'What they’re saying' }), row:el('div', { className:'prow' }), key:'', mkey:'' };
    const seg = []; if (['chess','words','cube','game'].includes(k)) for (const [id, t] of [['table', 'Both of them'], ['close', { chess:'The board', words:'The board', cube:'The cubes', game:'The screen' }[k]]])
      seg.push(el('button', { className:'pbtn', type:'button', textContent:t, ariaPressed:String(W.view === id), onclick:() => view(id) }));
    els.seg = seg; els.row.append(...seg); if (PLAY[k]) els.row.append(el('button', { className:'pbtn', type:'button', textContent:PLAY[k][0], onclick:PLAY[k][1] }));
    els.next = el('button', { className:'pbtn', type:'button', hidden:true }); els.row.append(els.next);
    body.append(els.info, els.moves, els.feed, els.row); draw(true);
  }
  function view(id){ if (!W) return; W.view = id; els.seg.forEach((b, i) => b.setAttribute('aria-pressed', String((i ? 'close' : 'table') === id))); frame(.9); }
  const set = (key, html, where) => { if (els[key] === html) return; els[key] = html; where.innerHTML = html; };
  function draw(){
    const v = W.v, k = v.act.id, H = esc(name(v.host)), G = esc(name(v.id)); let info = '', moves = '', st = '';
    if (k === 'chess'){
      const w = chess.watch(), who = w.white ? G : H, lead = WORTH_SUM(w.taken[0]) - WORTH_SUM(w.taken[1]);
      const line = (n, c, taken, up, wins, on) => `<div class="sp${on ? ' on' : ''}"><u class="${c}"></u><b>${n}</b><span class="tk ${c}">${taken.map(t => GLYPH[t]).join('')}</span>${up > 0 ? `<small>+${up}</small>` : ''}<em>${wins}</em></div>`;
      info = line(G, 'w', w.taken[0], lead, w.tally[0], !w.result && w.white) + `<div class="meter eval" role="img" aria-label="Who’s ahead"><i style="width:${(50 + 46*Math.tanh(w.score/420)).toFixed(1)}%"></i></div>` + line(H, 'b', w.taken[1], -lead, w.tally[1], !w.result && !w.white);
      for (let i = 0; i < w.sans.length; i += 2) moves += `<span><b>${i/2 + 1}.</b> ${w.sans[i]}${w.sans[i + 1] ? ' ' + w.sans[i + 1] : ''}</span> `;
      st = w.result ? (w.result === '1/2-1/2' ? `<b>Draw</b> · ${w.reason}. They’re setting up again.` : `<b>${w.result === '1-0' ? G : H} wins</b> · ${w.reason}. They’re setting up again.`) : !w.sans.length ? `${G} has white and goes first.` : `${w.check ? '<b>Check.</b> ' : ''}${who} ${w.moving ? 'is moving…' : 'to move.'}`;
    } else if (k === 'words'){
      const w = words.watch(), rack = s => `<span class="rk">${w.racks[s].map(l => `<u>${l === '?' ? '&nbsp;' : l}</u>`).join('')}</span>`, line = (n, s) => `<div class="sp${!w.over && w.turn === s ? ' on' : ''}"><b>${n}</b>${rack(s)}<strong>${w.score[s]}</strong><em>${w.wins[s]}</em></div>`;
      info = line(H, 0) + line(G, 1); moves = w.log.map(x => `<span><b>${x.who ? G : H}</b> ${x.words.join(' + ').toLowerCase()}${x.score ? ' ' + x.score : ''}${x.bingo ? ' <i>bingo</i>' : ''}</span> `).join('');
      st = w.over ? (w.score[0] === w.score[1] ? '<b>A draw.</b>' : `<b>${w.score[0] > w.score[1] ? H : G} wins</b>, ${Math.max(...w.score)} to ${Math.min(...w.score)}.`) + ' They’re dealing again.' : `${w.turn ? G : H} ${w.moving ? 'is laying a word…' : 'is thinking…'} ${w.bag ? `${w.bag} tiles left in the bag.` : 'The bag is empty.'}`;
    } else if (k === 'cube'){
      const r = race.state; if (r){ const tm = x => x ? x.toFixed(1) + 's' : '–', line = (n, i) => `<div class="sp${r.phase === 'solve' && !r.done[i] ? ' on' : ''}${r.first === i ? ' won' : ''}"><b>${n}</b><strong>${r.phase === 'solve' || r.phase === 'rest' ? tm(r.time[i]) : '–'}</strong><small>best ${tm(r.best[i])}</small><em>${r.wins[i]}</em></div>`;
        info = line(H, 0) + line(G, 1); moves = r.scr.length ? `<span><b>Scramble</b> ${r.scr.map(note).join(' ')}</span>` : '';
        st = { sync:'Getting both cubes solved first.', scramble:`Round ${r.round}. Same scramble on both cubes.`, ready:'<b>Ready…</b>', solve:'<b>Go!</b> First one solved takes the round.', rest:r.first < 0 ? '' : `<b>${r.first ? G : H}</b> takes round ${r.round}.` }[r.phase]; }
    } else st = esc(v.act.where.replace(/\.$/, '')) + '. ' + `That’s ${G}, with ${H}.`;
    if (!visits.on.has(v.id) || visits.on.get(v.id) !== v) st = `${G} had to go. <b>${H}</b> carries on alone.`;
    set('k1', info, els.info); if (els.k2 !== moves){ set('k2', moves, els.moves); els.moves.scrollTop = 1e6; } if (els.k3 !== st){ els.k3 = st; ui.status(st); }
    const o = live().filter(x => x !== v)[0]; els.next.hidden = !o; if (o && els.o !== o.n){ els.o = o.n; els.next.textContent = `Next: ${title(o)}`; els.next.onclick = () => start(o); }
  }
  const WORTH_SUM = a => a.reduce((s, t) => s + WORTH[t], 0);

  const mode = { id:'spectate', soft:true,
    enter(){ W.v.watched = true; panel(); W.dir = chooseDir(W.v); frame(1.3); },
    exit(){ if (W) W.v.watched = false; W = null; els = {}; shown = '-'; },
    key(e){ if (e.key === 'v' || e.key === 'V'){ if (els.seg?.length) view(W.view === 'close' ? 'table' : 'close'); return true; } return false; },
    resize:() => frame(.3) };
  function start(v){ if (W){ W.v.watched = false; W = { v, view:'table' }; v.watched = true; panel(); W.dir = chooseDir(v); frame(1.2); } else { W = { v, view:'table' }; modes.start(mode); } }

  const of = id => live().find(v => v.id === id || v.host === id);
  return {
    live, get watching(){ return W?.v; },
    // the two being watched, so anyone in the way can step out of the picture
    people:() => W ? [figs[W.v.host], figs[W.v.id]] : null,
    // a button for someone's card, or a label for the thing they're using
    forPerson:id => { const v = of(id); return v ? { text:`Watch ${title(v)}`, go:() => start(v) } : null; },
    label:(host, act) => { const v = live().find(x => x.host === host && x.act.id === act); return v ? `${KIND[act].head} · watch ${title(v)}` : null; },
    tryWatch(host, act){ const v = live().find(x => x.host === host && x.act.id === act); if (v) start(v); return !!v; },
    heard(id, text){ if (!W || !els.feed || (id !== W.v.host && id !== W.v.id)) return; els.feed.append(el('p', { innerHTML:`<b>${esc(name(id))}</b> ${esc(text)}` })); while (els.feed.children.length > 24) els.feed.firstChild.remove(); els.feed.scrollTop = 1e6; },
    update(dt){ if ((tick -= dt) > 0) return; tick = W && W.v.act.id === 'cube' ? .1 : .3; drawStrip(); if (W) draw(); },
  };
}
