/* Visits: people get up, cross the room and join in with what someone else is doing (or the fridge, the window, the film), then go back.
   Each visit is a little script (a generator) stepped once a frame. While someone is on one, f.visit is set and room-208.js leaves them to this file. */

export function createVisits(d){
  const { THREE, room, figs, W, D, ZF, rand, LITE, camera, modes, turnTo, dirOf, lookAt, chairs } = d, V = (x, y, z) => new THREE.Vector3(x, y, z), Vec = THREE.Vector3;
  const on = new Map();                                               // id -> the visit they're on
  const clamp = THREE.MathUtils.clamp, ease = k => k*k*(3 - 2*k), fwd = y => V(Math.sin(y), 0, Math.cos(y)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  const t1 = new Vec(), t2 = new Vec(), q1 = new THREE.Quaternion(), t3 = new THREE.Quaternion(), Y = new Vec(0, 1, 0);

  /* ---------- finding a way round the furniture: a grid, A*, then the corners pulled straight ---------- */
  const C = .1, NX = Math.round(W/C), NZ = Math.round((ZF + D/2)/C), solid = new Uint8Array(NX*NZ), INF = .17;
  const cx = x => clamp(Math.floor((x + W/2)/C), 0, NX - 1), cz = z => clamp(Math.floor((z + D/2)/C), 0, NZ - 1), px = i => (i % NX + .5)*C - W/2, pz = i => ((i/NX | 0) + .5)*C - D/2;
  function block(g, x0, x1, z0, z1){ for (let z = cz(z0); z <= cz(z1); z++) for (let x = cx(x0); x <= cx(x1); x++) g[z*NX + x] = 1; }
  { const bx = new THREE.Box3(), s = new Vec(), skip = new Set([...Object.values(figs).map(f => f.root), ...chairs.map(c => c.g), ...(d.ignore || [])]);
    room.updateMatrixWorld(true);
    for (const o of room.children){ if (skip.has(o) || o.isSprite || o.isLight || !o.visible || o.material?.visible === false) continue;
      bx.setFromObject(o); if (bx.isEmpty()) continue; bx.getSize(s);
      if (bx.max.y < .13 || bx.min.y > .5 || s.x > 2.4 || s.z > 2.4) continue;
      block(solid, bx.min.x - INF, bx.max.x + INF, bx.min.z - INF, bx.max.z + INF); }
    for (const p of d.keepOff || []) block(solid, p[0] - p[2], p[0] + p[2], p[1] - p[2], p[1] + p[2]);
    block(solid, -W/2, -W/2 + .22, -D/2, ZF); block(solid, W/2 - .22, W/2, -D/2, ZF); block(solid, -W/2, W/2, -D/2, -D/2 + .2); block(solid, -W/2, W/2, ZF - .2, ZF); }
  // pockets nobody can walk to count as solid too
  { const seen = new Uint8Array(NX*NZ), q = [cz(.1)*NX + cx(-.7)]; seen[q[0]] = 1; for (let h = 0; h < q.length; h++) for (const n of [q[h] - 1, q[h] + 1, q[h] - NX, q[h] + NX]) if (!solid[n] && !seen[n]){ seen[n] = 1; q.push(n); } for (let i = 0; i < solid.length; i++) if (!seen[i]) solid[i] = 1; }
  // what's in the way right now: the furniture, plus chairs and whoever is standing or sitting about
  function now(v, goal){
    const g = solid.slice();
    for (const c of chairs) if (c !== v.carry){ const p = c.g.position; block(g, p.x - .3, p.x + .3, p.z - .3, p.z + .3); }
    for (const f of Object.values(figs)){ if (f === v.f || f === figs.pacer || on.get(idOf(f))?.walking) continue; const p = f.root.position; if (p.y > .3) continue; block(g, p.x - .25, p.x + .25, p.z - .25, p.z + .25); }
    return g; }
  function nearest(g, i){ if (!g[i]) return i; const q = [i], seen = new Set(q); for (let h = 0; h < q.length && h < 1500; h++){ const c = q[h], x = c % NX, z = c/NX | 0;
    for (const [a, b] of [[1,0],[-1,0],[0,1],[0,-1]]){ const X = x + a, Z = z + b; if (X < 0 || Z < 0 || X >= NX || Z >= NZ) continue; const n = Z*NX + X; if (seen.has(n)) continue; if (!g[n]) return n; seen.add(n); q.push(n); } } return i; }
  function clear(g, a, b){ const x0 = px(a), z0 = pz(a), x1 = px(b), z1 = pz(b), n = Math.ceil(Math.hypot(x1 - x0, z1 - z0)/.05); for (let k = 0; k <= n; k++) if (g[cz(z0 + (z1 - z0)*k/n)*NX + cx(x0 + (x1 - x0)*k/n)]) return false; return true; }
  function plan(v, goal){
    const p = v.f.root.position, g = now(v, goal), s = nearest(g, cz(p.z)*NX + cx(p.x)), e = nearest(g, cz(goal.z)*NX + cx(goal.x));
    const G = new Float32Array(NX*NZ).fill(1e9), from = new Int32Array(NX*NZ).fill(-1), open = [[0, s]], done = new Uint8Array(NX*NZ), hx = e % NX, hz = e/NX | 0; G[s] = 0;
    while (open.length){ let bi = 0; for (let i = 1; i < open.length; i++) if (open[i][0] < open[bi][0]) bi = i; const c = open[bi][1]; open[bi] = open.at(-1); open.pop(); if (c === e) break; if (done[c]) continue; done[c] = 1;
      const x = c % NX, z = c/NX | 0;
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++){ if (!a && !b) continue; const X = x + a, Z = z + b; if (X < 0 || Z < 0 || X >= NX || Z >= NZ) continue; const n = Z*NX + X;
        if (g[n] || (a && b && (g[z*NX + X] || g[Z*NX + x]))) continue; const w = G[c] + Math.hypot(a, b); if (w < G[n]){ G[n] = w; from[n] = c; open.push([w + Math.hypot(X - hx, Z - hz), n]); } } }
    const cells = []; if (from[e] >= 0) for (let c = e; c >= 0; c = from[c]) cells.unshift(c);
    const pts = []; for (let i = 0; i < cells.length;){ pts.push(cells[i]); let j = cells.length - 1; while (j > i + 1 && !clear(g, cells[i], cells[j])) j--; i = j > i ? j : i + 1; }
    return [...pts.slice(1).map(c => V(px(c), 0, pz(c))), V(goal.x, 0, goal.z)]; }
  // corners are walked as curves where there's room to cut them
  function round(path, P){ const o = []; let a = P; for (let i = 0; i < path.length; i++){ const b = path[i], c = path[i + 1]; if (!c){ o.push(b); break; }
      const la = a.distanceTo(b), lc = b.distanceTo(c), r = Math.min(.34, la*.5, lc*.5), p = b.clone().lerp(a, r/la), q = b.clone().lerp(c, r/lc); let ok = r > .06; const arc = [];
      for (let k = 0; k <= 5 && ok; k++){ const t = k/5, m = p.clone().lerp(b, t).lerp(b.clone().lerp(q, t), t); arc.push(m); }
      if (ok) o.push(...arc); else o.push(b); a = b; } return o; }
  // turn toward a heading like something with weight: ease in, ease out
  function face(v, want, w0 = 7){ const dy = wrap(want - v.yaw); v.av = clamp((v.av || 0) + (w0*w0*dy - 2*w0*(v.av || 0))*Math.min(v.dt, .04), -4.2, 4.2); v.yaw += v.av*v.dt; return Math.abs(dy); }
  const idOf = f => { for (const k in figs) if (figs[k] === f) return k; };

  /* ---------- the moves a script is made of ---------- */
  function* wait(v, secs, until){ for (let s = 0; s < secs && !until?.(); s += v.dt) yield; }
  function* over(v, secs, fn){ for (let s = 0;;){ s = Math.min(secs, s + v.dt); fn(ease(s/secs), s/secs); if (s >= secs) return; yield; } }
  function* turn(v, yaw, rate = 5){ while (face(v, yaw, rate*1.3) > .03) yield; v.av = 0; }
  function pose(v, name, secs = .7){ v.snap = { ...v.w }; v.base = name; v.mix = 0; v.mixT = secs; }
  function* walk(v, goal, yaw){
    const P = v.f.root.position, path = round(plan(v, goal), P.clone().setY(0)); v.walking = true; let stuck = 0, free = 0;
    while (path.length){ const q = path[0]; t1.set(q.x - P.x, 0, q.z - P.z); const dist = t1.length();
      if (dist < (path.length > 1 ? .05 : .02)){ path.shift(); continue; }
      const want = Math.atan2(t1.x, t1.z), off = face(v, want), last = path.length === 1;
      // give way to anyone crossing just ahead, for a moment
      let ahead = false; if (free <= 0) for (const o of Object.values(figs)){ if (o === v.f) continue; const ov = on.get(idOf(o)); if (!(ov?.walking || (o === figs.pacer && !ov))) continue;
        t2.subVectors(o.root.position, P).setY(0); const r = t2.length(); if (r < .45 && t2.dot(fwd(v.yaw)) > .12 && !ov?.held) ahead = true; }
      v.held = ahead; if (ahead){ if ((stuck += v.dt) > 1.6){ free = 1.4; stuck = 0; } } else { stuck = 0; free -= v.dt; }
      v.want = v.paused || ahead ? 0 : .56*(last ? Math.min(1, .3 + dist/.5) : 1)*Math.max(0, Math.cos(Math.min(1.57, off*1.25)));
      P.addScaledVector(t1, Math.min(v.spd*v.dt, dist)/dist);
      // and pass people on their feet at arm's length, where the floor allows it
      if (!last) for (const o of Object.values(figs)){ if (o === v.f || o.root.position.y > .1) continue; t2.subVectors(P, o.root.position).setY(0); const r = t2.length(); if (r > .46 || r < .02) continue; t2.multiplyScalar((.46 - r)*Math.min(1, v.dt*4)/r).add(P); if (!solid[cz(t2.z)*NX + cx(t2.x)]) P.set(t2.x, P.y, t2.z); }
      yield; }
    v.want = 0; v.av = 0; v.walking = v.held = false; P.x = goal.x; P.z = goal.z; if (yaw !== undefined) yield* turn(v, yaw); }
  // straight there, for spots too tight for the grid
  function* straight(v, p){ const P = v.f.root.position; for (;;){ t1.set(p.x - P.x, 0, p.z - P.z); const l = t1.length(); if (l < .02) break; face(v, Math.atan2(t1.x, t1.z)); v.want = v.paused ? 0 : .42*Math.min(1, .3 + l/.4); P.addScaledVector(t1, Math.min(v.spd*v.dt, l)/l); yield; } v.want = 0; }
  // chairs: pulled out, pushed in, picked up by the back rail and carried
  const behind = (p, yaw, r = .42) => p.clone().addScaledVector(fwd(yaw), -r);
  function* grab(v, c, lift = 0){ v.carry = c; c.by = v; v.lift = 0; v.grip = 0; hands(v, 'grip'); yield* over(v, .45, k => v.grip = k); if (lift) yield* over(v, .35, k => v.lift = lift*k); }
  function* drop(v){ if (v.lift) { const l = v.lift; yield* over(v, .35, k => v.lift = l*(1 - k)); } yield* over(v, .35, k => v.grip = 1 - k); v.carry.g.visible = true; v.carry.by = null; v.carry = null; hands(v, 'relax'); }
  function* shove(v, by){ const P = v.f.root.position, p0 = P.clone(), f = fwd(v.yaw); yield* over(v, .7, k => { P.copy(p0).addScaledVector(f, by*k); v.want = .2; }); v.want = 0; }
  const chairYaw = c => c.g.rotation.y;
  function* carryTo(v, c, p, yaw){ yield* walk(v, behind(c.g.position, chairYaw(c)), chairYaw(c)); yield* grab(v, c, .11); yield* walk(v, behind(p, yaw), yaw); yield* drop(v); }
  // sit down: walk to where your feet will be, turn round, and settle back. seat = { p, yaw, clip, depth, chair, push }
  function* sit(v, s){
    const f = fwd(s.yaw);
    if (s.chair && s.push){ yield* walk(v, behind(s.p, s.yaw), s.yaw); yield* grab(v, s.chair); yield* shove(v, -s.push); yield* drop(v); }
    const out = s.p.clone().addScaledVector(f, -(s.push || 0)), st = out.clone().addScaledVector(f, s.depth);
    yield* walk(v, st, s.yaw); yield* settle(v, st, out, s); if (s.push) yield* slide(v, s, s.push);
    v.seat = s; }
  function feet(v, on){ if (!on){ v.feet = null; return; } v.f.root.updateMatrixWorld(true); v.feet = ['L','R'].map(S => { const b = v.f.t.bones['foot'+S]; return { S, p:b.getWorldPosition(new Vec()), q:b.getWorldQuaternion(new THREE.Quaternion()) }; }); v.hold = 1; }
  function* settle(v, st, out, s){ const P = v.f.root.position, T = s.secs || 1.1; yield* wait(v, .15); feet(v, true); pose(v, s.clip, T); v.yaw = s.yaw; v.av = 0; const end = s.clip === 'Chess' ? .4 : .8;
    yield* over(v, T, (k, x) => { P.lerpVectors(st, out, k); P.y = out.y*k; v.hold = 1 - ease(clamp((x - end + .3)/.3, 0, 1)); v.lean = .42*Math.sin(Math.PI*Math.min(1, x*1.1))**1.3; }); feet(v); v.lean = 0; }
  function* slide(v, s, by){ const P = v.f.root.position, p0 = P.clone(), c0 = s.chair?.g.position.clone(), f = fwd(s.yaw); yield* over(v, .6, k => { P.copy(p0).addScaledVector(f, by*k); if (c0) s.chair.g.position.copy(c0).addScaledVector(f, by*k); }); }
  function* rise(v){
    const s = v.seat, P = v.f.root.position, f = fwd(s.yaw); v.seat = null;
    if (s.push) yield* slide(v, s, -s.push);
    const p0 = P.clone(), st = p0.clone().addScaledVector(f, s.depth).setY(0); const T = s.secs || 1.1, cross = s.clip === 'Chess'; if (!cross) feet(v, true); pose(v, 'loco', T); let set = !cross;
    yield* over(v, T, (k, x) => { P.lerpVectors(p0, st, k); if (!set && x > .6){ set = true; } if (v.feet) v.hold = 1 - ease(clamp((x - .7)/.3, 0, 1)); v.lean = .5*Math.sin(Math.PI*clamp(x*1.15, 0, 1))**1.2; }); feet(v); v.lean = 0;
    if (s.chair && s.push && !s.own){ const b = behind(s.chair.g.position, s.yaw); yield* walk(v, b, s.yaw); yield* grab(v, s.chair); yield* shove(v, s.push); yield* drop(v); } }
  function hands(v, k, K = k){ v.f.t.hand('L', k); v.f.t.hand('R', K); }
  // stay a while; go early if told to. Lines are said a little after settling in, and again later on
  // (while you're watching them nobody gets up, and they keep talking; "fixed" is for a wait that has to end)
  function* stay(v, secs, tick, lines, fixed){ let s = 0, i = 0, at = 1.6, end = secs; v.live = true;
    while (s < end && !v.leave){ s += v.dt; if (v.watched && !fixed) end = Math.max(end, s + 9); if (lines && s > at){ if (i < lines.length){ d.chat(lines[i](v.id)); i++; at = s + 11 + rand()*6; } else if (v.watched){ i = Math.min(1, lines.length - 1); at = s + 8; } } tick?.(s); yield; } v.live = false; }

  /* ---------- how each person leaves what they were doing, and goes back to it ---------- */
  const HOME = {
    founder:{}, gardener:{}, shooter:{}, pacer:{ clip:'CubeIdle' },
    producer:{ clip:'Laptop', depth:.3 }, artist:{ clip:'Sketch', depth:.44, secs:1.1 }, chess:{ clip:'Chess', depth:.14, secs:1.1 }, terdoo:{ clip:'SitTable', depth:.29, push:.3, chair:chairs.find(c => c.id === 'terdoo'), own:true },
    gamer:{ clip:'Game', depth:.3, swivel:-.5 }, scroller:{ clip:'Scroll', lie:true, depth:.3 },
  };
  // putting things down and picking them up again: the laptop on the bed, the sketchbook on the beanbag, the pad on the desk
  const REST = { gamer:['pad', [-.76, .652, -2.08], [0, .4, 0]], producer:['lap', [-2.34, d.BUNK.lowerTop + .004, -1.72], [0, Math.PI/2, 0]], artist:['book', [1.95, .312, 1.5], [0, .5, 0]] };
  // the hand on that side does it; both, when it's right in front
  const sideOf = (v, p) => { const s = p.clone().sub(v.f.root.position).dot(dirOf(v.f.root.quaternion, 1, 0, 0)); return v.id === 'producer' && Math.abs(s) < .25 ? ['L','R'] : [s > 0 ? 'L' : 'R']; };
  function* putDown(v){
    const r = REST[v.id], f = v.f; hands(v, 'relax');
    for (const k of ['gg','lol','solvedTag']) if (f[k]) f[k].visible = false;
    if (v.id === 'scroller'){ f.phone.visible = false; f.phoneLight.intensity = 0; } if (v.id === 'artist') f.pencil.visible = false;
    if (r){ const o = f[r[0]]; o.visible = true; v.prop = { o, parent:o.parent, p:o.position.clone(), q:o.quaternion.clone(), s:o.scale.clone() }; room.attach(o); const p0 = o.position.clone(), q0 = o.quaternion.clone(), qn = new THREE.Quaternion().setFromEuler(new THREE.Euler(...r[2])), pn = V(...r[1]);
      hands(v, 'grip'); v.hand = { o, S:sideOf(v, pn), k:0 }; yield* over(v, .25, k => v.hand.k = k); yield* over(v, .8, k => { o.position.lerpVectors(p0, pn, k); o.position.y += .06*Math.sin(k*Math.PI); o.quaternion.slerpQuaternions(q0, qn, k); }); hands(v, 'relax'); yield* over(v, .3, k => v.hand.k = 1 - k); v.hand = null; }
    if (v.id === 'shooter'){ yield* over(v, .6, k => v.stow = k); d.kitchen.putBack(); } if (v.id === 'gardener') yield* over(v, .6, k => v.stow = k);
    if (v.id === 'pacer') f.cube.g.visible = false; }
  function* pickUp(v){
    const f = v.f, h = v.prop;
    if (h){ const p0 = h.o.position.clone(), q0 = h.o.quaternion.clone(), s = new Vec(), p1 = new Vec();
      v.hand = { o:h.o, S:sideOf(v, h.o.position), k:0 }; yield* over(v, .35, k => v.hand.k = k); hands(v, 'grip'); yield* over(v, .8, k => { h.parent.updateWorldMatrix(true, false); t1.copy(h.p).applyMatrix4(h.parent.matrixWorld); room.worldToLocal(t1); h.parent.getWorldQuaternion(q1).multiply(h.q); h.o.position.lerpVectors(p0, p1.copy(t1), k); h.o.position.y += .06*Math.sin(k*Math.PI); h.o.quaternion.slerpQuaternions(q0, q1, k); }); yield* over(v, .25, k => v.hand.k = 1 - k); v.hand = null; }
    if (v.id === 'gardener' || v.id === 'shooter'){ if (v.id === 'gardener') f.t.hand('R', 'grip'); yield* over(v, .6, k => v.stow = 1 - k); }
    restore(v); }
  function restore(v){ const f = v.f, h = v.prop; if (h){ h.parent.add(h.o); h.o.position.copy(h.p); h.o.quaternion.copy(h.q); h.o.scale.copy(h.s); v.prop = null; } v.stow = 0;
    if (v.id === 'scroller') f.phone.visible = true; if (v.id === 'artist') f.pencil.visible = true; if (v.id === 'pacer') f.cube.g.visible = true;
    if (v.id === 'gardener') f.can.parent.position.y = v.canY;
    const g = { producer:['type','type'], artist:['grip','pinch'], gardener:['relax','grip'], founder:['relax','open'], chess:['relax','relax'], terdoo:['relax','relax'], scroller:['relax','grip'], shooter:['grip','relax'] }[v.id] || ['grip','grip']; f.t.hand('L', g[0]); f.t.hand('R', g[1]);
    if (v.id === 'shooter'){ f.kh = false; f.lg = true; } if (v.id === 'pacer') f.handsOff = false; }
  function* leaveHome(v){
    const h = v.h, P = v.f.root.position; yield* putDown(v);
    if (h.swivel !== undefined){ const y0 = v.yaw, dy = wrap(h.swivel - y0); yield* over(v, 1, k => { v.yaw = y0 + dy*k; d.gamerChair.rotation.y = v.yaw; }); }
    if (h.lie){ const p0 = P.clone(), y0 = v.yaw, p1 = h.edge, dy = wrap(Math.PI/2 - y0); pose(v, 'SitBed', 1.3); yield* over(v, 1.3, k => { P.lerpVectors(p0, p1, k); v.yaw = y0 + dy*k; }); yield* wait(v, .4); }
    if (h.clip && h.depth){ v.seat = { ...h, p:P.clone(), yaw:v.yaw }; yield* rise(v); } else { pose(v, 'loco', .5); yield* wait(v, .4); } }
  function* goHome(v){
    const h = v.h, P = v.f.root.position; v.look = v.reach = null;
    if (h.swivel !== undefined){ const s = { p:h.p, yaw:h.swivel, clip:h.clip, depth:h.depth }; yield* sit(v, s); const y0 = v.yaw, dy = wrap(h.yaw - y0); yield* over(v, 1, k => { v.yaw = y0 + dy*k; d.gamerChair.rotation.y = v.yaw; }); }
    else if (h.lie){ yield* sit(v, { p:h.edge, yaw:Math.PI/2, clip:'SitBed', depth:h.depth }); yield* wait(v, .4); const p0 = P.clone(), y0 = v.yaw, dy = wrap(h.yaw - y0); pose(v, h.clip, 1.3); yield* over(v, 1.3, k => { P.lerpVectors(p0, h.p, k); v.yaw = y0 + dy*k; }); }
    else if (h.own){ const f = fwd(h.yaw), out = h.p.clone().addScaledVector(f, -h.push), st = out.clone().addScaledVector(f, h.depth); yield* walk(v, st, h.yaw); yield* settle(v, st, out, { ...h, yaw:h.yaw }); yield* slide(v, { ...h }, h.push); }
    else if (h.depth) yield* sit(v, { p:h.p, yaw:h.yaw, clip:h.clip, depth:h.depth, secs:h.secs });
    else { yield* walk(v, h.p, h.yaw); if (h.clip){ pose(v, h.clip, .5); yield* wait(v, .5); } }
    yield* pickUp(v); }

  /* ---------- what there is to do ---------- */
  const pick = a => a[rand()*a.length | 0], head = f => f.head.getWorldPosition(new Vec()), L = (...opts) => g => pick(opts)(g);
  const chairFree = c => c && !c.by && !c.held, spare = () => chairs.find(c => c.id === 'spare' && chairFree(c)) || chairs.find(c => c.id === 'desk1' && chairFree(c));
  const heldChair = (v, c) => { c.held = v; v.chair = c; };
  function* sitWithChair(v, c, p, yaw, clip, secs, tick, lines, set, end){
    heldChair(v, c); yield* carryTo(v, c, p, yaw); yield* sit(v, { p, yaw, clip, depth:.29 }); set?.(); yield* stay(v, secs, tick, lines); end?.(); yield* rise(v);
    yield* walk(v, behind(c.g.position, yaw), yaw); yield* grab(v, c, .11); yield* walk(v, behind(c.p, c.yaw), c.yaw); yield* drop(v); c.g.position.copy(c.p); c.g.rotation.y = c.yaw; c.held = null; v.chair = null; }
  /* the room's camera: off the movie desk, round the room on its strap, and back */
  function* takeCam(v){ const c = d.rcam, f = v.f; c.by = v; let K = 0; const at = c.g.getWorldPosition(new Vec()); v.reach = () => f.t.reach('R', at, K, dirOf(f.root.quaternion, -1, -.4, -.3), dirOf(f.root.quaternion, 0, -.5, 1), dirOf(f.root.quaternion, 0, -1, 0));
    yield* over(v, .55, k => K = k); f.t.anchor('chest', V(0, 1.18, .3), c.g); c.base = c.g.position.clone(); c.baseQ = c.g.quaternion.clone(); v.cam = c; v.hang = 1; v.camK = 0; f.grip = false; yield* over(v, .6, k => { v.camK = k; K = 1 - k; }); v.reach = null; }
  function* putCam(v){ const c = d.rcam, f = v.f; v.camAt = null; let K = 0; v.reach = () => f.t.reach('R', c.g.getWorldPosition(new Vec()), K, dirOf(f.root.quaternion, -1, -.4, -.3), dirOf(f.root.quaternion, 0, -.5, 1), dirOf(f.root.quaternion, 0, -1, 0)); yield* over(v, .6, k => { v.camK = 1 - k; K = k; }); dropCam(v); yield* over(v, .4, k => K = 1 - k); v.reach = null; hands(v, 'relax'); }
  function dropCam(v){ v.cam = null; d.rcam.home(); }
  const SHOTS = [ { p:V(.08, 0, .12), at:() => d.pizza.position.clone(), line:g => [[g,'Cold pizza. Great light, though.']] }, { p:V(1.0, 0, .9), who:'chess', line:g => [[g,'Ebun, look up. Smile.'], ['chess','I’m thinking. Later.']] },
    { p:V(1.6, 0, -.45), who:'gardener', line:g => [[g,'You and the plant. Closer.'], ['gardener','Kelechi’s good side is the left.']] }, { p:V(-.9, 0, -1.05), who:'gamer', line:g => [[g,'Kotan, game face.'], ['gamer','This is my face.']] },
    { p:V(-1.15, 0, 2.2), who:'shooter', line:g => [[g,'Chef, hold up the pan.'], ['shooter','Make the food look good.']] }, { p:V(-.85, 0, .95), who:'scroller', line:g => [[g,'Put the phone down. One second.'], ['scroller','It’s a candid. Shoot.']] },
    { p:V(.35, 0, 3.0), at:() => V(.3, 1.2, ZF + 1), line:g => [[g,'The light through this window, honestly.']] } ];
  // a trip to the board: each one off the pile, reach up, press it on, hand back down
  function* pinUp(v){ const R = d.pins.route, P = v.f.root.position; yield* walk(v, R[0]); yield* straight(v, R[1]); yield* straight(v, R[2]); yield* turn(v, Math.PI/2);
    for (let n = 0; d.pins.q.length && n < 3; n++){ const i = v.item = d.pins.take(); let k = 0; v.look = () => d.pins.look(i); v.reach = () => d.pins.reach(v.f, i, k);
      for (let z; Math.abs(z = d.pins.z(i) - P.z) > .01;){ P.z += Math.sign(z)*Math.min(Math.abs(z), .5*v.dt); v.want = .2; yield; } v.want = 0;
      yield* over(v, .7, x => k = x); d.pins.press(i); yield* wait(v, .6); yield* over(v, .6, x => k = 1 - x); }
    v.reach = v.look = v.item = null; d.chat([[v.id, pick(['Up on the wall.', 'That one’s a keeper.', 'The gallery’s looking good.'])]]); yield* straight(v, R[1]); yield* straight(v, R[0]); }
  const doing = (...ids) => [...on.values()].some(v => ids.includes(v.act.id));
  const ACTS = [
    { id:'beat', host:'producer', w:{ gamer:10, founder:2, artist:1, terdoo:1, shooter:.8, scroller:.7, chess:.7, gardener:.6, pacer:.6 }, where:'On the edge of Wright’s bunk, nodding along to a new beat.',
      *run(v){ yield* sit(v, { p:V(d.bunkA.x + .24, 0, d.bunkA.z + .27), yaw:Math.PI/2, clip:'SitNod', depth:.3 }); v.look = () => figs.producer.lap.getWorldPosition(t2).clone();
        yield* stay(v, 34 + rand()*14, () => { v.f.t.act.SitNod.time = figs.producer.t.act.Laptop.time % v.f.t.act.SitNod.getClip().duration; }, [
          L(g => g === 'gamer' ? [['producer','Kotan, I need your drums on this one.'], ['gamer','Run it back. I hear something.']] : [['producer','Sit, sit. Listen to this drop.'], [g,'Play that again.']], g => [[g,'What are we making?'], ['producer','Something for Friday.']]),
          L(g => g === 'gamer' ? [['gamer','Half-time it. Trust me.'], ['producer','Okay. Okay! Keep that.']] : [[g,'More bass.'], ['producer','There’s always more bass.']], g => [['producer','Too much log drum?'], [g,'There’s no such thing.']]) ]); yield* rise(v); } },
    { id:'words', host:'terdoo', w:{ chess:10, founder:2, producer:1.6, pacer:1.2, artist:.8, gamer:.7, scroller:.7, shooter:.7, gardener:.7 }, where:'Across the desk from Terdoo, playing words.', ok:() => chairFree(chairs.find(c => c.id === 'desk2')),
      *run(v){ const c = chairs.find(c => c.id === 'desk2'); heldChair(v, c); yield* sit(v, { p:c.p.clone(), yaw:c.yaw, clip:'SitTable', depth:.29, push:.26, chair:c });
        d.words.sit(v.id); v.look = () => null; let wide = .72; v.reach = () => d.boardArm(v.f, d.words.anim, d.words.anim.who === 1, v.dt, .8, wide);
        yield* stay(v, 50 + rand()*20, null, [ L(g => g === 'chess' ? [['chess','No two-letter nonsense today.'], ['terdoo','They’re all real words, Ebun.']] : [[g,'Is that even a word?'], ['terdoo','Look it up. I’ll wait.']], g => [['terdoo','Sit. Saturday came early.'], [g,'Best of three.']]),
          L(g => [[g,'I only have vowels.'], ['terdoo','Skill issue.']], g => g === 'chess' ? [['chess','I’m three moves ahead of you.'], ['terdoo','Wrong game.']] : [['terdoo','Nice one. Annoying, but nice.'], [g,'Thank you, thank you.']]),
          L(g => [['terdoo','Twelve points. Write it down.'], [g,'I’m writing it down.']], g => [[g,'One more round?'], ['terdoo','Always one more round.']]) ]);
        d.words.sit(null); yield* wait(v, 3, () => !(d.words.anim.piece && d.words.anim.who === 1)); wide = 0; yield* wait(v, .7); v.reach = null; v.f.wide = 0; yield* rise(v); home(c); c.held = null; v.chair = null; } },
    { id:'chess', host:'chess', w:{ scroller:10, founder:2, pacer:1.4, terdoo:1, gamer:.8, artist:.7, producer:.6, shooter:.6, gardener:.6 }, where:'On the floor opposite Ebun, playing white.',
      *run(v){ const f = fwd(d.CHESS.yaw); yield* sit(v, { p:V(d.CHESS.x + f.x*1.08, 0, d.CHESS.z + f.z*1.08), yaw:d.CHESS.yaw + Math.PI, clip:'Chess', depth:.14, secs:1.1 });
        d.chess.seat(v.id); v.reach = () => d.boardArm(v.f, d.chess.anim, d.chess.anim.white, v.dt, 1);
        yield* stay(v, 46 + rand()*20, null, [ L(g => g === 'scroller' ? [['scroller','I found an exploit in your opening.'], ['chess','Patch notes say otherwise.']] : [[g,'Move over, I’m white.'], ['chess','Your funeral.']], g => [['chess','Finally, an opponent.'], [g,'Be nice.']]),
          L(g => [[g,'Was that a blunder?'], ['chess','It was bait.']], g => [['chess','Think. Then think again.'], [g,'I’m thinking!']]), L(g => [[g,'How do you always see that?'], ['chess','I lose to myself all day.']]) ]);
        d.chess.seat(null); yield* wait(v, 3, () => !d.chess.anim.piece); v.reach = null; yield* rise(v); } },
    { id:'cube', host:'pacer', w:{ founder:2, gamer:1.2, chess:1.2, terdoo:1.2, artist:1.2, producer:1.2, scroller:1.2, shooter:1.2, gardener:1.2 }, where:'Out on the floor, solving a cube with Michael.', ok:() => !d.cube.busy,
      *run(v){ const G = V(-.41, 0, .07), M = V(-.95, 0, .28), m = figs.pacer, cb = d.cube2(); yield* walk(v, G, Math.atan2(M.x - G.x, M.z - G.z)); v.look = () => head(m);
        const near = () => m.walk.state === 'walk' && m.root.position.distanceTo(M) < .26; m.walk.expect = true; yield* wait(v, 26, () => v.leave || near()); m.walk.expect = false; if (v.leave || m.visit || !near()) return; m.walk.meet = v.f; yield* wait(v, 1);
        v.f.t.bones.chest.add(cb.g); cb.g.scale.setScalar(.8); cb.g.position.set(0, -.105, .27); cb.g.rotation.set(.35, .2, 0); cb.g.visible = true; hands(v, 'grip'); pose(v, 'CubeIdle', .6); v.look = null; d.race.start(['pacer', v.id], [m.cube, cb]);
        yield* stay(v, 34 + rand()*10, () => { const a = d.active()?.fig; if (a !== v.f) d.cubeTurn(cb, v.dt); if (a !== v.f && a !== m) d.race.tick(v.dt); },
          [ L(g => [['pacer','Grab the other one. Race you.'], [g,'Give me a head start.']], g => [[g,'Teach me that last bit.'], ['pacer','Right, up, right-back, up-back. Feel it.']], g => [['pacer','White cross first.'], [g,'I know, I know.']]) ]);
        d.race.stop(); m.walk.meet = null; pose(v, 'loco', .5); yield* wait(v, .4); cb.g.visible = false; cb.g.removeFromParent(); hands(v, 'relax'); } },
    { id:'game', host:'gamer', w:{ founder:2, producer:2, pacer:1.4, artist:1.2, shooter:1.2, chess:.8, terdoo:.8, scroller:.8, gardener:.6 }, where:'On a chair next to Joseph, second pad in hand.', ok:() => !!spare(),
      *run(v){ const p = V(-1.04, 0, -1.56), yaw = Math.atan2(-.5 - p.x, -2.2 - p.z), pad = d.pad2(); v.look = null;
        yield* sitWithChair(v, spare(), p, yaw, 'SitPad', 40 + rand()*16, null, [ L(g => [[g,'Give me the second pad.'], ['gamer','Don’t touch the sticks with pizza hands.']], g => g === 'producer' ? [['producer','Loser mixes the next track.'], ['gamer','You’ll be mixing all night.']] : [[g,'What do I press?'], ['gamer','Everything. Press everything.']]),
          L(g => [['gamer','Behind you. BEHIND you.'], [g,'I see it! I don’t see it.']], g => [[g,'How are you still alive?'], ['gamer','Practice and no sleep.']]), L(g => [['gamer','One more round.'], [g,'You said that last round.']]) ],
          () => { hands(v, 'grip'); v.f.t.anchor('handL', v.f.t.props.padC.p, pad, v.f.t.props.padC.q); pad.visible = true; v.look = () => d.screen('game'); }, () => { pad.visible = false; pad.removeFromParent(); hands(v, 'relax'); v.look = null; }); } },
    { id:'plant', host:'gardener', w:{ founder:1.6, artist:1, chess:.8, shooter:.8, terdoo:.7, producer:.5, gamer:.5, scroller:.5, pacer:.5 }, where:'By the plant stand with Joshua, admiring a leaf.',
      *run(v){ const p = V(2.08, 0, -.42), g = d.GARD.plant; yield* walk(v, p, Math.atan2(g.x - p.x, g.z - p.z)); v.look = () => V(g.x, .78, g.z);
        yield* stay(v, 18 + rand()*8, null, [ L(g => [['gardener','Look. New leaf. This morning.'], [g,'It’s… very green.']], g => [[g,'Is Kelechi okay?'], ['gardener','Thriving. Don’t breathe on it.']], g => [[g,'You’re drowning it.'], ['gardener','It’s thirsty. I can tell.']]) ]); } },
    { id:'sketch', host:'artist', w:{ founder:2, gamer:1, producer:1, terdoo:1, chess:1, scroller:.8, gardener:.8, pacer:.8 }, where:'Holding still for Will’s sketchbook. Trying to.', ok:() => !d.sketch.busy && !d.sketch.subject,
      *run(v){ const p = V(2.36, 0, 2.2), a = figs.artist.root.position; yield* walk(v, p, Math.atan2(a.x - p.x, a.z - p.z)); v.look = () => head(figs.artist); figs.artist.model = v.f;
        yield* stay(v, 22 + rand()*8, null, [ L(g => [['artist','Don’t move. Not even your eyebrows.'], [g,'My nose itches.']], g => [[g,'Make me taller.'], ['artist','I draw what I see.']]), L(g => [[g,'Can I see it yet?'], ['artist','Two more minutes.']]) ]); figs.artist.model = null; } },
    { id:'phone', host:'scroller', w:{ founder:1.6, shooter:1, gamer:1, producer:.9, artist:.9, chess:.8, pacer:.8, terdoo:.8, gardener:.6 }, where:'On the end of Gbolahan’s bunk, watching the scroll.',
      *run(v){ yield* sit(v, { p:V(d.bunkB.x + .3, 0, d.bunkB.z + .25), yaw:Math.PI/2, clip:'SitBed', depth:.3 }); v.look = () => figs.scroller.phone.getWorldPosition(t2).clone(); let n = 9;
        yield* stay(v, 28 + rand()*10, s => { if (s > n){ n = s + 10; d.laugh(); } }, [ L(g => [['scroller','Look at this one. LOOK.'], [g,'Who posts this?']], g => [[g,'What’s the damage today?'], ['scroller','Nine point eight. Critical.']]), L(g => [[g,'Go to sleep.'], ['scroller','After this one.']]) ]); yield* rise(v); } },
    { id:'kitchen', host:'shooter', w:{ founder:3, gamer:2.4, scroller:2, gardener:2, producer:1.8, pacer:1.6, artist:1.6, chess:1.6, terdoo:1.6 }, where:'At the kitchen counter, waiting on a plate.',
      *run(v){ const k = d.kitchen; yield* walk(v, k.GUEST, 0); v.look = () => head(figs.shooter); let s = 0, K = 0;
        yield* stay(v, 11, null, [ g => { const a = k.answer(); return [[g, pick(['What’s cooking?', 'What is that?', 'Is it ready?', 'That smells… like something.'])], ['shooter', a], [g, k.wild ? pick(['…is it looking at me?', 'Is that legal?', 'I’ll have a small one.', 'I’m telling the porter.']) : pick(['Plate. Now.', 'I smelled it from the bunks.', 'Extra for me.'])]]; } ], true);
        if (v.leave){ v.look = null; return; } k.serve(true); hands(v, 'relax', 'pinch'); v.reach = () => k.eat(v.f, s, v.dt, K); v.look = () => k.stove[2].getWorldPosition(t2).clone();
        yield* stay(v, 15 + rand()*5, x => { s = x; K = Math.min(1, x/.5); }, [ L(g => [[g,'Okay. That’s unreal.'], ['shooter','I know.']], g => [['shooter','Honest review?'], [g,'Seven. Nine. Nine.']], g => [[g,'Needs salt.'], ['shooter','Needs you to leave my kitchen.']]) ]);
        yield* over(v, .5, x => K = 1 - x); v.reach = v.look = null; k.serve(false); hands(v, 'relax'); } },
    { id:'camera', key:'#camera', w:{ founder:2, artist:1.6, shooter:1.2, terdoo:1.2, gamer:1, chess:1, scroller:1, producer:1, gardener:1, pacer:.8 }, where:'Out with the room’s camera, looking for a good frame.', ok:() => !d.rcam.by && !d.photo.busy && !doing('movie','pin'),
      *run(v){ const c = d.rcam, list = SHOTS.filter(s => s.who !== v.id).sort(() => rand() - .5), real = rand()*2 | 0; let n = 0; yield* walk(v, c.spot, Math.PI/2); yield* takeCam(v);
        for (const s of list){ if (n >= 2 || v.leave) break; const f = s.who && figs[s.who]; if (f && (f.visit || on.has(s.who))) continue; const at = f ? () => head(f) : s.at; let a = at();
          yield* walk(v, s.p, Math.atan2(a.x - s.p.x, a.z - s.p.z)); v.look = at; v.camAt = at; yield* over(v, .95, k => v.hang = 1 - k); let shot = 0; const mine = n === real;
          yield* stay(v, 9, x => { if (x > 2.4 + shot*2.6 && shot < 3){ shot++; c.shotAt = d.now(); if (mine && shot === 1 && !d.inGame()){ a = at(); const l = c.cam.getWorldPosition(new Vec()).add(V(0, .12, 0)); l.addScaledVector(a.clone().sub(l).normalize(), .16); d.pins.add(d.photo.shootFrom(l, a.setY(a.y - .12), 'by ' + d.name(v.id))); } } }, [s.line]);
          v.look = v.camAt = null; yield* over(v, .85, k => v.hang = k); n++; }
        if (d.pins.q.length && !v.leave && !doing('plant')) yield* pinUp(v);
        yield* walk(v, c.spot, Math.PI/2); yield* putCam(v); } },
    { id:'pin', w:{ founder:3, artist:2, scroller:1, producer:1, gamer:1, gardener:1, terdoo:1, pacer:.6, chess:.6, shooter:.4 }, where:'At the pinboard, putting something up.', ok:() => d.pins.q.length > 0 && !doing('plant','camera','pin'),
      *run(v){ d.toast(d.name(v.id) + ' is pinning it up on the wall.'); yield* pinUp(v); } },
    { id:'movie', w:{ founder:.7, gamer:.6, producer:.6, scroller:.7, chess:.5, gardener:.6, pacer:.5, terdoo:.6 }, where:'In a borrowed chair, halfway through the film.', ok:() => !!spare() && !d.rcam.by,
      *run(v){ const p = V(1.62, 0, .45); yield* sitWithChair(v, spare(), p, Math.PI/2, 'Sit', 34 + rand()*14, null, [ L(g => [[g,'No spoilers.'], ['artist','Everyone’s seen it but you.']], g => [[g,'Who paused it here?'], ['artist','Pause it? It’s been looping since Monday.']]) ], () => { v.look = () => d.screen('movie'); }, () => { v.look = null; }); } },
    { id:'study', w:{ founder:.5, gardener:.5, chess:.5, producer:.4, scroller:.4, artist:.4 }, where:'At the study desk, getting one thing done.', ok:() => chairFree(chairs.find(c => c.id === 'desk1')),
      *run(v){ const c = chairs.find(c => c.id === 'desk1'); heldChair(v, c); yield* sit(v, { p:c.p.clone(), yaw:c.yaw, clip:'SitTable', depth:.29, push:.26, chair:c }); yield* stay(v, 26 + rand()*12); yield* rise(v); home(c); c.held = null; v.chair = null; } },
    { id:'fridge', w:{ founder:.6, gamer:.6, producer:.5, artist:.5, scroller:.6, pacer:.4, gardener:.4, shooter:.5, chess:.4 }, where:'At the fridge, hoping something changed.',
      *run(v){ const p = V(.92, 0, -1.78); yield* walk(v, p, Math.atan2(1.33 - p.x, -2.3 - p.z)); d.fridge(true); v.look = () => V(1.33, .45, -2.3); yield* stay(v, 6, null, [ g => [[g, pick(['Who finished the zobo?', 'One sachet of water and a lemon. Okay.', 'Still nothing. I’ll check again in ten minutes.'])]] ]); d.fridge(false); v.look = null; yield* wait(v, .4); } },
    { id:'window', w:{ founder:.5, gardener:.4, shooter:.4, artist:.4, terdoo:.5, chess:.3, producer:.3 }, where:'At the front window, taking five.',
      *run(v){ const p = V(.25, 0, ZF - .4); yield* walk(v, p, .05); v.look = () => V(.4, 1.1, ZF + 1.4); yield* stay(v, 14 + rand()*6, null, [ g => [[g, pick(['NEPA just took light next door.', 'It’s going to rain.', 'Someone’s playing football in this heat.'])]] ]); v.look = null; } },
  ];
  function home(c){ c.g.position.copy(c.p); c.g.rotation.y = c.yaw; c.by = null; }

  /* ---------- starting, stepping and ending a visit ---------- */
  let serial = 0;
  function start(id, act){
    const f = figs[id], P = f.root.position, v = { id, f, act, host:act.host, n:serial++, dt:0, yaw:f.root.rotation.y, spd:0, want:0, w:{}, base:null, mix:1, mixT:.5, stow:0, leave:false, look:null, reach:null, grip:0, used:new Set() };
    v.h = { ...HOME[id], p:P.clone(), yaw:f.root.rotation.y }; if (v.h.lie) v.h.edge = V(d.bunkB.x + .24, 0, P.z + .12); if (id === 'gardener') v.canY = f.can.parent.position.y;
    // whatever clips are running now are where the first blend starts from
    for (const n of id === 'pacer' ? ['CubeWalk','CubeStep','CubeIdle','Idle'] : [HOME[id].clip || 'Idle']){ const w = f.t.act[n].getEffectiveWeight(); if (w > .01) v.w[n] = w; }
    v.hold = Object.keys(v.w); v.snap = { ...v.w }; v.base = HOME[id].clip || 'Idle'; if (id === 'pacer') f.walk.meet = null;
    v.gen = (function* (){ yield* leaveHome(v); yield* act.run(v); if (Object.keys(v.w).length && v.base !== 'loco'){ pose(v, 'loco', .5); yield* wait(v, .4); } yield* goHome(v); })();
    f.visit = v; on.set(id, v); if (act.id === 'cube') d.cube2(); return v; }
  function weights(v){
    // stood still for a while with nothing to do: the hands find the pockets
    const busy = v.base !== 'loco' || v.spd > .03 || Math.abs(v.av || 0) > .1 || v.reach || v.carry || v.cam || v.hand; v.still = busy ? 0 : (v.still || 0) + v.dt; v.ease = clamp((v.ease || 0) + (v.still > 1.6 ? v.dt/1.1 : -v.dt/.6), 0, 1);
    if (v.mix < 1) v.mix = Math.min(1, v.mix + v.dt/v.mixT); const k = ease(v.mix), g = clamp(v.spd/.34, 0, 1), st = (1 - g)*clamp(Math.abs(v.av || 0)/1.5, 0, 1), tgt = v.base === 'loco' ? { Walk:g, Step:st, Stand:(1 - g - st)*(1 - v.ease), Idle:(1 - g - st)*v.ease } : { [v.base]:1 }, A = v.f.t.act;
    const names = new Set([...Object.keys(tgt), ...Object.keys(v.snap || {})]); for (const n of names){ const a = A[n], w = (v.snap?.[n] || 0)*(1 - k) + (tgt[n] || 0)*k; v.w[n] = w; v.used.add(n); if (!a.isRunning()){ a.reset(); a.play(); } a.enabled = true; a.setEffectiveWeight(w); if (w < .002){ delete v.w[n]; } }
    if (v.base === 'loco') A.Walk.timeScale = Math.max(.2, v.spd/v.stride); }
  function finish(v){
    const f = v.f, A = f.t.act, h = v.h, keep = v.id === 'pacer' ? ['CubeWalk','CubeStep','CubeIdle','Idle'] : [h.clip || 'Idle'];
    restore(v); f.root.position.copy(h.p); f.root.rotation.y = h.yaw; if (h.swivel !== undefined) d.gamerChair.rotation.y = h.yaw; if (h.own) home(h.chair);
    if (v.chair){ home(v.chair); v.chair.held = null; v.chair = null; } if (v.carry){ v.carry.g.visible = true; v.carry.by = null; v.carry = null; }
    for (const n of v.used) if (!keep.includes(n) && A[n].isRunning()){ A[n].setEffectiveWeight(0); A[n].stop(); }
    for (const n of keep){ const a = A[n]; a.enabled = true; a.paused = false; if (!a.isRunning()) a.play(); a.timeScale = 1; a.setEffectiveWeight(n === (h.clip || 'Idle') ? 1 : 0); }
    if (v.id === 'pacer'){ const w = f.walk; w.yaw = h.yaw; w.state = 'turn'; w.turnT = 0; w.yaw0 = h.yaw; f.spd = 0; f.gait = 0; }
    f.visit = null; on.delete(v.id); }
  // drop everything and be home this instant (a game with them is starting)
  function snap(v){
    const id = v.act.id; v.gen.return?.(); if (id === 'words') d.words.sit(null); if (id === 'chess') d.chess.seat(null); if (id === 'sketch') figs.artist.model = null; if (id === 'kitchen') d.kitchen.serve(false); if (v.item) d.pins.drop(v.item); if (v.cam || d.rcam.by === v) dropCam(v); if (id === 'cube'){ d.race.stop(); figs.pacer.walk.expect = false; if (figs.pacer.walk.meet === v.f) figs.pacer.walk.meet = null; const c = d.cube2(); c.g.visible = false; c.g.removeFromParent(); } if (id === 'game'){ const p = d.pad2(); p.visible = false; p.removeFromParent(); } if (id === 'fridge') d.fridge(false);
    finish(v); }

  const guestOf = host => { for (const v of on.values()) if (v.host === host) return v; return null; };
  const can = id => { const f = figs[id], a = d.active(); return !on.has(id) && !guestOf(id) && a?.fig !== f && d.free(id); };
  let next = 7, pinNext = 0, lastAct = '';
  function choose(force){
    const L = [];
    for (const a of ACTS){ if (force && force[1] && a.id !== force[1]) continue; if (a.host && (on.has(a.host) || guestOf(a.host) || !d.free(a.host, true))) continue; if (!a.host && [...on.values()].some(v => v.act === a)) continue; if (a.ok && !a.ok()) continue;
      for (const g in a.w) if (g !== a.host && (!force || !force[0] || force[0] === g) && can(g)) L.push([a, g, a.w[g]*(a.id === lastAct ? .25 : 1)]); }
    let s = 0; for (const x of L) s += x[2]; let r = rand()*s; for (const x of L) if ((r -= x[2]) <= 0) return x; return L.at(-1); }

  const api = { auto:!d.reduce,
    on, plan, start:(id, act) => { const c = choose([id, act]); return c && start(c[1], c[0]); }, solid, NX, NZ,
    where:id => on.get(id)?.act.where, busy:id => on.has(id) || !!guestOf(id),
    // a game starts: whoever it's with comes home at once, and so does anyone visiting them; the rest wind up in their own time
    begin(host){ for (const v of [...on.values()]) if (v.id === host || v.host === host || (v.act.key && v.act.key === host)) snap(v); else v.leave = true; },
    update(dt, t){
      if (api.auto && t > next && !d.inGame()){ next = t + 8 + rand()*10; if (on.size < (LITE ? 2 : 3)){ const c = choose(); if (c){ lastAct = c[0].id; start(c[1], c[0]); } } }
      if (api.auto && d.pins.q.length && t > pinNext && !d.inGame()){ pinNext = t + 5; const c = choose([null, 'pin']); if (c) start(c[1], c[0]); }
      for (const v of [...on.values()]){
        const f = v.f, P = f.root.position, sel = d.active()?.fig === f; v.dt = dt; v.paused = sel; v.stride ||= f.t.stride('Walk')*f.scale;
        if (v.gen.next().done){ finish(v); continue; }
        v.spd += (v.want - v.spd)*Math.min(1, dt*(v.want > v.spd ? 3.6 : 7)); f.spd = v.spd; f.root.rotation.y = v.yaw; weights(v); f.t.mixer.update(dt); f.t.tick(dt);
        if (v.lean){ const b = f.t.bones; b.spine.rotateX(v.lean*.55); b.chest.rotateX(v.lean*.45); b.neck.rotateX(-v.lean*.5); }
        if (v.feet && v.hold > 0) for (const o of v.feet) f.t.stand(o.S, o.p, o.q, v.hold);
        const q = f.root.quaternion;
        if (v.hand){ const h = v.hand; for (const S of h.S){ const s = S === 'L' ? 1 : -1; h.o.getWorldPosition(t1).addScaledVector(dirOf(q, s, 0, 0), h.S.length > 1 ? .1 : .02).setY(t1.y + .03); f.t.reach(S, t1, h.k, dirOf(q, s*.9, -.5, -.5), dirOf(q, -s*.2, -.35, 1), dirOf(q, -s*.25, -1, 0)); } }
        if (v.carry){ const c = v.carry.g; c.position.copy(P).addScaledVector(fwd(v.yaw), .42); c.position.y = v.lift; c.rotation.y = v.yaw; c.updateMatrixWorld(true); c.visible = !f.occ;
          for (const [s, S] of [[1,'L'],[-1,'R']]){ c.localToWorld(t1.set(s*.13, .79, -.2)); f.t.reach(S, t1, v.grip, dirOf(q, s, -.5, -.5), dirOf(q, -s*.25, -.25, 1), dirOf(q, -s*.4, -1, 0)); } }
        if (v.id === 'gardener'){ const p = f.can.parent; p.position.y = v.canY + (.066 - v.canY)*v.stow; f.can.rotation.x = .05; f.drops.forEach(o => o.visible = false); f.can.updateWorldMatrix(true, false); f.can.localToWorld(t1.set(0, .1, -.02)); const k = clamp(1 - v.stow*1.4, 0, 1); if (k > .01) f.t.reach('R', t1, k, dirOf(q, -1, -.3, -.6), dirOf(q, .5, -.15, .85), dirOf(q, 0, -1, 0)); }
        if (v.id === 'shooter' && v.stow < 1) d.kitchen.cook(f, dt, 1 - v.stow);
        if (v.cam){ const c = v.cam; d.camHold(f, v.hang, v.camAt?.()); if (v.camK < 1){ const b = f.t.bones.chest; b.updateWorldMatrix(true, false); b.worldToLocal(t1.copy(c.rest.p)); c.g.position.lerp(t1, 1 - v.camK); b.getWorldQuaternion(q1).invert().multiply(t3.setFromAxisAngle(Y, c.rest.y)); c.g.quaternion.copy(c.baseQ).slerp(q1, 1 - v.camK); } else c.g.quaternion.copy(c.baseQ); }
        v.reach?.();
        const at = v.look?.(); lookAt(f, sel || !at ? camera.position : at, sel || !!at, dt); } },
  };
  return api;
}
