/* 208 Words: the word-tile game on the study desk. You lay letter tiles on a full 15x15 board against Terdoo.
   Between games Terdoo plays on alone, or against whoever has sat down across the desk. The word lists only load when you start a game or watch one.
   The rules live in room-words.js. */
import { N, RACK, MID, BINGO, BAG_MIN, VALUE, BAG, PREM, DL, TL, DW, TW, makeList, unpack, openGraph, judge, plays } from './room-words.js';

// the words Terdoo uses for practice, so the lists stay on the server until you play
const SMALL = `about above actor after again agent agree air alarm album all along also alone and angle animal ant apple area arm art ask atom away axis baby back ball band bank bar base bat beach bean bear beat bed bell best bike bird bit blue board boat body bolt bone book boot born box boy brain bread brick bring brown build bus cable cake call camp can cap car card care cart case cash cat chain chair chart chat chip city claw clay clean clear clock cloud club coat code coin cold cook cool copy corn cost cow crew crop cube cup cut dance dark data date day deal deep desk dish dog door dot draw dream drop drum duck dust ear early earth east easy eat echo edge egg end era even ever exit eye face fact fair fall fan far farm fast feed feel film find fire fish fit fix flag flat flow foam fold food foot form fox free frog fuel full fun game gap gate gear gift girl give glad glass goat gold good grid grow guide gym hair half hand hat head heat hen hero high hill hint hire hold home hood hook hope horn hot hour house hub ice idea ink iron jab jam jar jet job join joke jump just keen keep key kick kid kind king kite knee knot lab lake lamp land lane last late law lay lead leaf learn leg lemon lens less light lime line lion list live load loan lock log long look loop loud love low luck lunch made mail main make map mark mask mat meal meet menu mile milk mind mint mix moon more motor move mud music name near neat nest net new news next nice night noon nose note now nut oak oar ocean off oil old one open orbit order oven owl own pack page paint pair pan paper park part path pay pea pen pet phone piano pick pile pin pine pipe pit plan plane plant plate play plot plug poem poet pool pot power press print pull push quiet quiz race radio rail rain ramp rat read red rent rest rice ride ring river road robot rock roll roof room root rope rose row rug run safe sail salt sand save saw sea seat seed sell send set shape share sheet ship shoe shop shot show side sign silk sing site size skin sky sleep slow small smart smile snow soap sock soft soil solar song soup space spin spot star start stay steam step stone store storm sun swim table tail talk tall tap tape task tax tea team ten tent test text tie tile time tin tip toast toe tone tool top torch toy track train tree trip truck true tube tune turn type unit use van vast verb vest view voice vote walk wall warm wash wave way web week well west wet wheel white wide wind wine wing wire wise wolf wood wool word work yard year yell yes zero zone zoom`.split(/\s+/);

const worth = ls => ls.reduce((s, l) => s + VALUE[l], 0);
// a file that's fetched once; after a failure the next try asks at a fresh address, because browsers can remember that an import failed
const once = f => { let p = null, fails = 0; return () => p ||= import(f + (fails ? `?try=${fails}` : '')).then(m => m.default).catch(e => { p = null; fails++; throw e; }); };
const getDict = once('./room-words-dict.js'), getList = once('./room-words-list.js');

export function createWords(ctx, { desk }){
  const { THREE, mat, canvasTex, RoundedBoxGeometry, ui, el, say, rand, modes } = ctx, V3 = THREE.Vector3;
  const CELL = .0225, TH = .0062, BW = CELL*N, FR = BW + .022, TOP = .014, small = makeList(SMALL);
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--){ const j = rand()*(i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

  /* ---------- the board on the desk ---------- */
  const board = new THREE.Group(); board.position.copy(desk); ctx.room.add(board);
  const slab = new THREE.Mesh(new RoundedBoxGeometry(FR, TOP, FR, 2, .006), mat(0x1f2933)); slab.position.y = TOP/2; slab.castShadow = slab.receiveShadow = true; board.add(slab);
  const PX = 64, LOOK = { 0:['#374656'], [DL]:['#b6c2d1', '#1f2933', 'DL'], [TL]:['#5f7690', '#ffffff', 'TL'], [DW]:['#ffc9bb', '#7a2a17', 'DW'], [TW]:['#ff7a59', '#ffffff', 'TW'] };
  const bt = canvasTex(N*PX, N*PX, g => { g.fillStyle = '#2b3744'; g.fillRect(0, 0, N*PX, N*PX);
    for (let i = 0; i < N*N; i++){ const x = (i % N)*PX, y = (i/N | 0)*PX, [bg, ink, txt] = LOOK[PREM[i]];
      g.fillStyle = bg; g.beginPath(); g.roundRect(x + 2, y + 2, PX - 4, PX - 4, 6); g.fill(); if (!txt) continue;
      g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle';
      if (i === MID){ g.beginPath(); for (let k = 0; k < 10; k++){ const r = k % 2 ? 9.5 : 23, t = k*Math.PI/5 - Math.PI/2; g.lineTo(x + PX/2 + r*Math.cos(t), y + PX/2 + 2 + r*Math.sin(t)); } g.closePath(); g.fill(); }
      else { g.font = '700 19px Unbounded, sans-serif'; g.fillText(txt, x + PX/2, y + PX/2 + 2); } } });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(BW, BW), new THREE.MeshBasicMaterial({ map:bt.tex, toneMapped:false })); face.rotation.x = -Math.PI/2; face.position.y = TOP + .0004; board.add(face);
  // tiles: one instanced mesh for the bodies, one see-through sheet of letters lying on top of them
  const tileGeo = new RoundedBoxGeometry(CELL*.92, TH, CELL*.92, 1, .0022), tileM = mat(0xeef1f4);
  const tiles = new THREE.InstancedMesh(tileGeo, tileM, BAG.length + 2); tiles.castShadow = true; tiles.receiveShadow = true; tiles.frustumCulled = false; board.add(tiles);
  const lt = canvasTex(N*PX, N*PX), sheet = new THREE.Mesh(new THREE.PlaneGeometry(BW, BW), new THREE.MeshBasicMaterial({ map:lt.tex, transparent:true, depthWrite:false, toneMapped:false }));
  sheet.rotation.x = -Math.PI/2; sheet.position.y = TOP + TH + .0006; sheet.renderOrder = 3; board.add(sheet);
  // the tile in someone's hand
  const ht = canvasTex(PX, PX), inHand = new THREE.Group(); { const b = new THREE.Mesh(tileGeo, tileM); b.castShadow = true;
    const f = new THREE.Mesh(new THREE.PlaneGeometry(CELL*.9, CELL*.9), new THREE.MeshBasicMaterial({ map:ht.tex, transparent:true, toneMapped:false })); f.rotation.x = -Math.PI/2; f.position.y = TH/2 + .0006; inHand.add(b, f); inHand.visible = false; inHand.userData.top = TH/2; board.add(inHand); }
  const posOf = (i, o = new V3()) => o.set((i % N - 7)*CELL, TOP + TH/2 + .0004, ((i/N | 0) - 7)*CELL);
  const rackPos = (s, k, o = new V3()) => o.set((k - 3)*CELL*1.04*(s ? 1 : -1), TH/2 + .001, (s ? 1 : -1)*(FR/2 + .017));
  function tileFace(g, x, y, l, style, b){
    g.fillStyle = style === 'mine' ? '#ffd9cd' : style === 'new' ? '#ff7a59' : style === 'his' ? '#d3dde8' : '#f5f6f7'; g.beginPath(); g.roundRect(x + 4, y + 4, PX - 8, PX - 8, 9); g.fill();
    if (style === 'last'){ g.strokeStyle = '#b8452a'; g.lineWidth = 4; g.stroke(); }
    // a blank shows the letter it stands for, in another colour and worth nothing
    g.fillStyle = b ? '#b8452a' : '#1f2933'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 28px Unbounded, sans-serif'; g.fillText(l, x + PX/2 - (b ? 0 : 4), y + PX/2 + 1); if (b) return;
    g.font = '600 15px Manrope, monospace'; g.fillText(VALUE[l], x + PX - (VALUE[l] > 9 ? 16 : 14), y + PX - 14); }

  /* ---------- the game ---------- */
  let G, dict = null, every = null, asked = false;             // the international list, and the everyday words out of it
  const A = { piece:null, who:0, from:new V3(), to:new V3(), rp:0, landed:false, onLand:null, lookUntil:0 };      // the hand: room-208.js reads this to reach
  const M = { on:false, id:0, level:'normal', pend:[], sel:-1, cur:-1, dir:0, over:false, swap:null, blank:null, pass:false, drop:-1, sort:0 };
  function deal(){ G = { cells:Array(N*N).fill(null), bag:shuffle([...BAG]), racks:[[], []], score:[0, 0], turn:0, dull:0, last:[] }; fill(0); fill(1); }
  function fill(s){ while (G.racks[s].length < RACK && G.bag.length) G.racks[s].push(G.bag.pop()); }
  const m4 = new THREE.Matrix4(), p3 = new V3();
  function draw(){
    const g = lt.ctx; g.clearRect(0, 0, N*PX, N*PX); let n = 0;
    const tile = (i, p, style) => { tiles.setMatrixAt(n++, m4.makeTranslation(posOf(i, p3))); tileFace(g, (i % N)*PX, (i/N | 0)*PX, p.l, style, p.b); };
    for (let i = 0; i < N*N; i++) if (G.cells[i]) tile(i, G.cells[i], M.on || idle.guest ? (G.last.includes(i) ? 'last' : G.cells[i].by ? 'mine' : 'his') : '');
    for (const p of M.pend) tile(p.i, p, 'new');
    const ring = (i, arrow) => { g.save(); g.translate((i % N)*PX + PX/2, (i/N | 0)*PX + PX/2); g.strokeStyle = '#ff7a59'; g.lineWidth = 5; g.beginPath(); g.roundRect(-28, -28, 56, 56, 9); g.stroke();
      if (arrow){ if (M.dir) g.rotate(Math.PI/2); g.fillStyle = 'rgba(31,41,51,.72)'; g.fillRect(-24, -24, 48, 48); g.fillStyle = '#ff7a59'; g.beginPath(); g.moveTo(-9, -11); g.lineTo(14, 0); g.lineTo(-9, 11); g.fill(); } g.restore(); };
    if (M.on && G.turn === 1 && !M.over){ if (M.cur >= 0 && M.drop < 0) ring(M.cur, true); if (M.drop >= 0) ring(M.drop, false); }
    for (const s of [0, 1]){ const left = G.racks[s].length - (A.piece && A.who === s ? A.out : s && M.on ? M.pend.length : 0); for (let k = 0; k < left; k++) tiles.setMatrixAt(n++, m4.makeTranslation(rackPos(s, k, p3))); }
    tiles.count = n; tiles.instanceMatrix.needsUpdate = true; lt.tex.needsUpdate = true; }
  // it ends when someone is out of tiles with the bag empty, or after six turns in a row that score nothing
  const over = () => (!G.bag.length && (!G.racks[0].length || !G.racks[1].length)) || G.dull >= 6;
  // tiles left over count against you, and go to whoever went out
  function settle(){ const left = G.racks.map(worth), out = G.racks.findIndex(r => !r.length); for (const s of [0, 1]) G.score[s] -= left[s]; if (out >= 0) G.score[out] += left[1 - out]; return { left, out }; }
  // lay a play down by hand, tile by tile, then score it
  function lay(who, play, speed, done){
    const q = [...play.placed].sort((a, b) => a.i - b.i), all = q.map(p => p.i), id = M.id; let k = 0;
    const next = () => {
      if (id !== M.id){ A.piece = null; inHand.visible = false; return; }
      const p = q[k]; if (!p){ A.piece = null; inHand.visible = false; G.racks[who] = without(G.racks[who], play.placed); fill(who); G.score[who] += play.score; G.dull = 0; G.last = all; draw(); done(); return; }
      ht.ctx.clearRect(0, 0, PX, PX); tileFace(ht.ctx, 0, 0, p.l, M.on || idle.guest ? (who ? 'mine' : 'his') : '', p.b); ht.tex.needsUpdate = true;
      Object.assign(A, { piece:inHand, who, rp:0, landed:false, out:k + 1, speed, onLand(){ G.cells[p.i] = { l:p.l, by:who, b:!!p.b }; inHand.visible = false; draw(); }, next }); k++;
      rackPos(who, Math.max(0, G.racks[who].length - k), A.from); posOf(p.i, A.to); inHand.position.copy(A.from); inHand.visible = true; draw(); };
    next(); }
  const without = (rack, placed) => { const r = [...rack]; for (const p of placed) r.splice(r.indexOf(p.b ? '?' : p.l), 1); return r; };
  // nothing to play: swap the whole rack if the bag still has seven, or pass
  function trade(who){ G.dull++; if (G.bag.length < BAG_MIN) return false; const back = G.racks[who].splice(0); fill(who); G.bag.push(...back); shuffle(G.bag); return true; }

  /* ---------- playing Terdoo ---------- */
  let body = null, els = {};
  const status = h => ui.status(h), chat = (t, secs = 2.6) => { say('terdoo', t, secs); A.lookUntil = ctx.now() + Math.min(2.2, secs); }, one = a => a[rand()*a.length | 0];
  const loadList = () => getList().then(t => every ||= makeList(unpack(t))), loadAll = () => Promise.all([getDict().then(t => dict ||= openGraph(t)), loadList()]);
  const coarse = () => matchMedia('(pointer: coarse)').matches;
  function reset(){ Object.assign(M, { pend:[], sel:-1, cur:-1, swap:null, blank:null, pass:false, drop:-1 }); }
  function invite(){
    M.on = false; M.id++; M.over = false; reset(); A.piece = null; inHand.visible = false; deal(); draw();
    body = ui.open({ eyebrow:'208 Words · Terdoo', title:'Play Terdoo at words', cls:'side words' }); status('Terdoo slides the tile bag over. <b>“Saturday rules.”</b>');
    const row = el('div', { className:'prow' }, [el('span', { className:'plabel', textContent:'Level' })]);
    for (const [val, txt, hint] of [['easy','Easy','Short everyday words'],['normal','Normal','Everyday words, good scores, the odd bingo'],['sharp','Sharp','The whole international dictionary, always the best play']]) row.append(el('button', { className:'pbtn', type:'button', textContent:txt, title:hint, ariaPressed:String(M.level === val),
      onclick:e => { M.level = val; row.querySelectorAll('.pbtn').forEach(x => x.setAttribute('aria-pressed', String(x === e.currentTarget))); } }));
    body.append(row, el('p', { className:'wrules', innerHTML:`Seven tiles each, a hundred in the bag, two of them blank. Start across the star, then join on to words already there. <i class="dl">DL</i> and <i class="tl">TL</i> double and triple a letter, <i class="dw">DW</i> and <i class="tw">TW</i> a whole word. Use all seven at once for a <b>bingo</b>: ${BINGO} extra. Words are checked against the international dictionary.` }),
      el('div', { className:'prow' }, [el('button', { className:'pbtn primary', type:'button', textContent:'Play', onclick:begin }), el('button', { className:'pbtn', type:'button', textContent:'Not now', onclick:() => modes.stop() })]));
    chat('Fancy a game of words?', 3); frame(); loadAll().catch(() => {}); }
  async function begin(){
    const id = ++M.id; status('Getting the dictionary…');
    try { await loadAll().catch(loadAll); } catch { if (id === M.id) status('The dictionary didn’t load. Check your connection, then press Play again.'); return; }
    if (id !== M.id || modes.current !== mode) return;
    Object.assign(M, { on:true, over:false, dir:0, sort:0 }); reset(); deal(); G.turn = 1; build(); draw(); frame(.9); turn(); chat(one(['You go first.', 'After you.', 'Show me something.'])); }
  function build(){
    body.replaceChildren(); const btn = (t, fn, cls = '') => el('button', { className:'pbtn ' + cls, type:'button', textContent:t, onclick:fn });
    els = { score:el('div', { className:'wscore' }), rack:el('div', { className:'wrack', role:'group', ariaLabel:'Your tiles. Drag them to put them in order.' }), pick:el('div', { className:'wpick', role:'group', ariaLabel:'What letter is the blank?', hidden:true }),
      go:btn('Play word', commit, 'primary'), back:btn('Take back', () => { reset(); touch(); }), dir:btn('→', () => { M.dir ^= 1; touch(); }, 'sm'), hint:btn('Hint', hint),
      sort:btn('Sort A–Z', sort), mix:btn('Shuffle', () => arrange(shuffle(G.racks[1].map((_, k) => k)))), swap:btn('Swap', swap), pass:btn('Pass', pass), log:el('div', { className:'moves', ariaLabel:'Words played' }) };
    els.dir.title = 'Which way typing goes'; els.dir.setAttribute('aria-label', 'Direction'); els.swap.title = 'Swap some tiles for new ones. It uses your turn.';
    els.pick.append(...[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map(l => el('button', { type:'button', textContent:l, ariaLabel:`Make the blank ${l}`, onclick:() => name(l) })));
    body.append(els.score, els.rack, els.pick, el('div', { className:'prow' }, [els.go, els.back, els.dir, els.hint]), el('div', { className:'prow' }, [els.sort, els.mix, els.swap, els.pass]), els.log); }
  // after anything changes on your side: the rack, the buttons, the running score of what you've laid
  function touch(keep){
    if (!keep) M.pass = false;
    const mine = G.turn === 1 && !M.over, used = M.pend.map(p => p.k), j = M.pend.length && !M.blank ? judge(G.cells, M.pend, dict) : null;
    els.rack.replaceChildren(...G.racks[1].map((l, k) => { const b = el('button', { className:'wtile' + (M.sel === k ? ' on' : '') + (M.swap?.has(k) ? ' out' : ''), type:'button', innerHTML:l === '?' ? '' : `${l}<small>${VALUE[l]}</small>`, disabled:used.includes(k) || M.over });
      b.setAttribute('aria-label', l === '?' ? 'Blank, any letter' : `${l}, ${VALUE[l]} point${VALUE[l] > 1 ? 's' : ''}`); b.setAttribute('aria-pressed', String(M.sel === k)); drag(b, k); b.onclick = () => pickTile(k); return b; }));
    els.score.innerHTML = `You <b>${G.score[1]}</b> · Terdoo <b>${G.score[0]}</b> <span>${G.bag.length} in the bag</span>`; els.dir.textContent = M.dir ? '↓' : '→'; els.pick.hidden = !M.blank;
    els.go.disabled = !mine || !M.pend.length || !!M.swap || !!M.blank; els.back.disabled = !mine || (!M.pend.length && !M.swap); els.hint.disabled = !mine || !!M.swap; els.sort.disabled = els.mix.disabled = M.over || !!M.swap;
    els.swap.disabled = !mine || G.bag.length < BAG_MIN; els.pass.disabled = !mine || !!M.swap; els.pass.textContent = M.pass ? 'Sure?' : 'Pass'; els.sort.textContent = M.sort ? 'Sort points' : 'Sort A–Z';
    els.swap.textContent = M.swap ? (M.swap.size ? `Swap ${M.swap.size}` : 'Cancel') : 'Swap';
    els.go.textContent = j?.bingo ? `Bingo! · ${j.score}` : j?.score ? `Play · ${j.score}` : 'Play word';
    if (mine && !M.swap) status(M.pass ? 'Press it again to skip your turn.' : M.blank ? 'What letter is the blank? Pick one, or type it.' : !M.pend.length ? (M.sel >= 0 ? 'Now tap a square.' : coarse() ? 'Your turn. Tap a tile, then a square, or drag it there.' : 'Your turn. Click a square and type, or drag tiles onto the board.') : j.err ? j.err : `<b>${j.words.join(' + ')}</b> for ${j.score}${j.bingo ? `, with ${BINGO} for the bingo` : ''}.`);
    draw(); }
  function turn(){ if (over()) return finish(); touch(); if (G.turn === 0) think(); }
  function pickTile(k){
    if (dragged){ dragged = false; return; } if (G.turn !== 1 || M.over || M.blank) return;
    if (M.swap){ M.swap.has(k) ? M.swap.delete(k) : M.swap.add(k); status('Pick the tiles to put back, then press Swap. It uses your turn.'); return touch(); }
    if (M.cur >= 0 && free(M.cur)) return put(k, M.cur, true);
    M.sel = M.sel === k ? -1 : k; touch(); }
  const free = i => !G.cells[i] && !M.pend.some(p => p.i === i);
  // tile k of the rack goes on square i; as: the letter a blank stands for, when it's already known
  function put(k, i, step, as){
    if (!free(i)) return; const l = G.racks[1][k], p = l === '?' ? { i, l:as || '', k, b:true } : { i, l, k }; M.pend.push(p); M.sel = -1;
    // two tiles in a line say which way the word is going, so the next tile you tap can follow on
    if (M.pend.length > 1){ const q = M.pend[0]; if ((q.i/N | 0) === (i/N | 0)){ M.dir = 0; step = true; } else if (q.i % N === i % N){ M.dir = 1; step = true; } }
    if (step) M.cur = ahead(i); if (p.b && !p.l) M.blank = p; touch(); }
  function name(l){ if (!M.blank) return; M.blank.l = l; M.blank = null; touch(); }
  // the next empty square from i, the way you're typing
  function ahead(i){ for (;;){ const c = i % N, r = i/N | 0; if (M.dir ? r === N - 1 : c === N - 1) return -1; i += M.dir ? N : 1; if (free(i)) return i; } }
  function lift(own){ const [p] = M.pend.splice(own, 1); if (M.blank === p) M.blank = null; return p; }
  function cell(i){
    if (G.turn !== 1 || M.over || M.swap) return; const own = M.pend.findIndex(p => p.i === i);
    if (own >= 0){ lift(own); M.cur = i; return touch(); }
    if (G.cells[i] || M.blank) return;
    if (M.sel >= 0) return put(M.sel, i);
    if (M.cur === i) M.dir ^= 1; M.cur = i; touch(); }
  // your tiles in a new order: ord says which old place each one comes from
  function arrange(ord){ if (M.over || M.swap) return; const R = G.racks[1], to = k => ord.indexOf(k); G.racks[1] = ord.map(k => R[k]); for (const p of M.pend) p.k = to(p.k); if (M.sel >= 0) M.sel = to(M.sel); touch(true); }
  function sort(){ const R = G.racks[1], pts = M.sort, key = l => l === '?' ? '~' : l; M.sort ^= 1; arrange(R.map((_, k) => k).sort((a, b) => (pts ? VALUE[R[b]] - VALUE[R[a]] : 0) || (key(R[a]) < key(R[b]) ? -1 : key(R[a]) > key(R[b]) ? 1 : 0))); }
  function commit(){
    if (G.turn !== 1 || M.over || !M.pend.length || M.blank) return; const j = judge(G.cells, M.pend, dict); if (j.err){ status(j.err); if (j.bad && rand() < .5) chat(one(['Is that a word?', 'Not in my book.', 'Nice try.'])); return; }
    for (const p of M.pend) G.cells[p.i] = { l:p.l, by:1, b:!!p.b };
    G.racks[1] = without(G.racks[1], M.pend); fill(1); G.score[1] += j.score; G.dull = 0; G.last = M.pend.map(p => p.i); log('You', j.words, j.score, j.bingo); reset(); M.sort = 0; G.turn = 0;
    if (j.bingo) chat(one(['A bingo. Okay. Okay.', 'All seven? On me?', 'Fifty extra. I felt that.']), 3); else if (j.score >= 28) chat(one(['Ooh, that hurts.', 'Good one.', 'You’ve done this before.'])); if (j.bingo) cheer('Bingo!'); turn(); }
  function swap(){
    if (G.turn !== 1 || M.over || G.bag.length < BAG_MIN) return;
    if (!M.swap){ reset(); M.swap = new Set(); status('Pick the tiles to put back, then press Swap. It uses your turn.'); return touch(); }
    const ks = [...M.swap]; M.swap = null; if (!ks.length) return touch();
    const out = ks.map(k => G.racks[1][k]); G.racks[1] = G.racks[1].filter((_, k) => !ks.includes(k)); fill(1); G.bag.push(...out); shuffle(G.bag); G.dull++; M.sort = 0; log('You', [`swap ${ks.length}`], 0); G.turn = 0; turn(); }
  function pass(){ if (G.turn !== 1 || M.over || M.swap) return; if (!M.pass){ reset(); M.pass = true; return touch(true); } reset(); G.dull++; log('You', ['pass'], 0); G.turn = 0; turn(); }
  // a word you could make: an everyday one if there is one
  function hint(){ let p = plays(G.cells, G.racks[1], every); if (!p.length) p = plays(G.cells, G.racks[1], dict); const m = p.find(x => x.placed.length === RACK) || p[Math.min(p.length - 1, p.length*.06 | 0)]; status(m ? `You could make <b>${m.word}</b> for ${m.score}${m.placed.length === RACK ? ', a bingo' : ''}.` : G.bag.length < BAG_MIN ? 'Nothing there. You’ll have to pass.' : 'Nothing there. Swap some tiles.'); }
  function log(who, words, score, bingo){ els.log.append(el('span', { innerHTML:`<b>${who}</b> ${words.join(' + ').toLowerCase()}${score ? ' ' + score : ''}${bingo ? ' <i>bingo</i>' : ''}` }), ' '); els.log.scrollTop = 1e6; }
  function cheer(t){ body.querySelector('.wbingo')?.remove(); const b = el('div', { className:'wbingo', innerHTML:`${t} <b>+${BINGO}</b>` }); body.prepend(b); setTimeout(() => b.remove(), 3200); }
  // which play: a bingo if there's one to be had (most of the time), otherwise somewhere near the top of the list
  function choose(all, top, bingo){ const bs = all.filter(p => p.placed.length === RACK); if (bs.length && rand() < bingo) return bs[rand()*Math.min(3, bs.length) | 0]; let rest = all.filter(p => p.placed.length < RACK && (p.score >= 30 || !p.placed.some(x => x.b))); if (!rest.length) rest = all; return rest[rand()*Math.max(1, rest.length*top) | 0]; }
  function think(){
    const id = M.id; status('Terdoo is thinking…');
    setTimeout(() => { if (id !== M.id || !M.on) return; const lv = M.level; let m = null, all = plays(G.cells, G.racks[0], lv === 'sharp' ? dict : every); if (!all.length && lv === 'normal') all = plays(G.cells, G.racks[0], dict);
      if (all.length){ if (lv === 'sharp'){ const cost = p => p.score - (G.bag.length ? 16*p.placed.filter(x => x.b).length : 0); m = all.reduce((b, p) => cost(p) > cost(b) ? p : b); }
        else if (lv === 'normal') m = choose(all, .07, .6);
        else { const cap = all.filter(p => p.score <= 13 && p.word.length <= 5 && !p.placed.some(x => x.b)); m = cap.length ? cap[rand()*Math.min(cap.length, 40) | 0] : all.at(-1); } }
      if (!m){ const did = trade(0); chat(did ? 'Swapping these.' : 'Pass.'); log('Terdoo', [did ? 'swap' : 'pass'], 0); G.turn = 1; return turn(); }
      const j = judge(G.cells, m.placed, null);
      lay(0, m, 1.5, () => { log('Terdoo', j.words, m.score, j.bingo); G.turn = 1; M.cur = M.sel = -1; if (j.bingo) cheer('Terdoo’s bingo!');
        if (j.bingo) chat('Bingo. All seven tiles. Saturdays pay off.', 3); else if (m.score >= 28) chat(one([`${m.word}. ${m.score}, please.`, 'That’ll do.', 'Put that on the board.'])); else if (rand() < .3) chat(one([`“${m.word}.”`, 'Your move.', 'Hmm, it’ll do.'])); turn(); }); }, 700 + rand()*700); }
  function finish(){
    const { left, out } = settle(), [t, y] = G.score; M.over = true; reset(); touch();
    status(`${y > t ? '<b>You win.</b>' : y < t ? '<b>Terdoo wins.</b>' : '<b>A draw.</b>'} ${y} to ${t}${out === 1 && left[0] ? `, with ${left[0]} for the tiles Terdoo had left` : out === 0 && left[1] ? `, with ${left[1]} off for the tiles you had left` : ''}.`);
    chat(y > t ? 'Well played. Same time Saturday?' : y < t ? 'Good game. Your words were nice, mine were longer.' : 'A draw. We go again.', 3.6);
    body.append(el('div', { className:'prow' }, [el('button', { className:'pbtn primary', type:'button', textContent:'Play again', onclick:begin }), el('button', { className:'pbtn', type:'button', textContent:'Done', onclick:() => modes.stop() })])); }
  // drag a tile from the rack straight onto a square, or along the rack to put your tiles in order. A finger covers what's under it, so the tile rides above
  let dragged = false; const lead = e => e.pointerType === 'mouse' ? 0 : 34;
  function slot(e){ const r = els.rack.getBoundingClientRect(); if (e.clientX < r.left - 12 || e.clientX > r.right + 12 || e.clientY < r.top - 14 || e.clientY > r.bottom + 14) return -1; const bs = [...els.rack.children]; let k = bs.findIndex(b => { const q = b.getBoundingClientRect(); return e.clientX < q.left + q.width/2; }); return k < 0 ? bs.length : k; }
  function over_(e){ const y = e.clientY - lead(e), c = ctx.renderer.domElement; return document.elementFromPoint(e.clientX, y) === c ? cellAt(ctx.ray({ clientX:e.clientX, clientY:y })) : -1; }
  function drag(b, k){ let d = null; const mark = at => { [...els.rack.children].forEach((x, q) => { x.classList.toggle('before', q === at); x.classList.toggle('after', at === els.rack.children.length && q === at - 1); }); };
    const end = () => { d?.g?.remove(); d = null; mark(-1); if (M.drop >= 0){ M.drop = -1; draw(); } };
    b.onpointerdown = e => { if (M.swap || b.disabled || M.blank) return; d = { x:e.clientX, y:e.clientY, g:null }; b.setPointerCapture(e.pointerId); };
    b.onpointermove = e => { if (!d) return; if (!d.g && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 9){ d.g = b.cloneNode(true); d.g.classList.add('ghost'); document.body.append(d.g); }
      if (!d.g) return; d.g.style.left = e.clientX + 'px'; d.g.style.top = e.clientY - lead(e) + 'px';
      const s = slot(e); mark(s); let i = s < 0 && G.turn === 1 ? over_(e) : -1; if (i >= 0 && !free(i)) i = -1; if (i !== M.drop){ M.drop = i; draw(); } };
    b.onpointerup = e => { if (!d) return; if (!d.g){ d = null; return; } const s = slot(e), i = s < 0 && G.turn === 1 ? over_(e) : -1; end(); dragged = true; setTimeout(() => dragged = false, 60);
      if (s >= 0){ const ord = G.racks[1].map((_, q) => q); ord.splice(k, 1); ord.splice(s > k ? s - 1 : s, 0, k); arrange(ord); }
      else if (i >= 0 && !M.pend.some(p => p.k === k)) put(k, i); };
    b.onpointercancel = end; }
  const plane = new THREE.Plane(), hit = new V3(), UP = new V3(0, 1, 0);
  function cellAt(ray){ plane.setFromNormalAndCoplanarPoint(UP, hit.set(0, board.position.y + TOP + TH, 0)); if (!ray.ray.intersectPlane(plane, hit)) return -1; board.worldToLocal(hit);
    const c = Math.floor(hit.x/CELL + N/2), r = Math.floor(hit.z/CELL + N/2); return c >= 0 && c < N && r >= 0 && r < N ? r*N + c : -1; }

  // look down at the board from the near side, in the part of the screen the panel leaves free
  const playEl = document.getElementById('play');
  function frame(dur = 1.2){
    const C = board.getWorldPosition(new V3()), pr = playEl && !playEl.hidden ? playEl.getBoundingClientRect() : null, side = !!(pr && pr.height && pr.left > innerWidth*.45 && pr.top < innerHeight*.3);
    const top = side ? 100 : innerWidth < 761 ? 96 : 116, bot = side ? innerHeight - 12 : pr && pr.height ? pr.top - 8 : innerHeight, rgt = side ? pr.left - 12 : innerWidth, cl = THREE.MathUtils.clamp, play = M.on;
    const free = cl((bot - top)/innerHeight, .25, 1), freeX = cl(rgt/innerWidth, .3, 1), a = innerWidth/innerHeight, vf = THREE.MathUtils.degToRad(ctx.camera.fov), hf = 2*Math.atan(Math.tan(vf/2)*a*freeX), elv = THREE.MathUtils.degToRad(a < 1 ? 66 : play ? 66 : 52);
    const tgt = C.clone().add(new V3(0, a < 1 || play ? .015 : .05, a < 1 ? .035 : play ? .012 : -.07)), dist = Math.max((a < 1 ? FR/2 + .006 : play ? FR/2 + .03 : .3)/Math.tan(hf/2), (FR*Math.sin(elv)/2 + (a < 1 ? .03 : play ? .032 : .155))/(Math.tan(vf/2)*free*.95));
    const pos = tgt.clone().add(new V3(0, Math.sin(elv)*dist, Math.cos(elv)*dist)), yc = 1 - (top + bot)/innerHeight, xc = rgt/innerWidth - 1, d = tgt.clone().sub(pos), right = d.clone().cross(UP).normalize();
    pos.addScaledVector(right, -xc*d.length()*Math.tan(vf/2)*a); d.applyAxisAngle(right, -Math.atan(yc*Math.tan(vf/2))).normalize();
    const t = Math.min(dist, (pos.y - .2)/Math.max(.05, -d.y)); ctx.controls.minDistance = Math.min(ctx.controls.minDistance, t*.9); ctx.fly(pos, pos.clone().addScaledVector(d, t), dur); }
  const mode = { id:'words', lockCamera:true, enter:invite,
    exit(){ M.id++; M.on = false; M.over = false; reset(); A.piece = null; inHand.visible = false; body = null; deal(); draw(); idle.wait = 3; },
    pointer(type, e, ray){ if (type === 'tap' && M.on){ const i = cellAt(ray); if (i >= 0) cell(i); return true; }
      if (type === 'move' && M.on && e.pointerType === 'mouse') ctx.renderer.domElement.style.cursor = G.turn === 1 && !M.over && cellAt(ray) >= 0 ? 'pointer' : '';
      return false; },
    key(e){ if (!M.on || M.over || e.ctrlKey || e.metaKey || e.altKey) return false; const K = e.key, onBtn = e.target.closest?.('button');
      if (K === 'Escape' && (M.pend.length || M.swap || M.cur >= 0)){ if (M.blank) lift(M.pend.indexOf(M.blank)); else reset(); touch(); return true; }
      if (G.turn !== 1 || M.swap) return false;
      if (M.blank && /^[a-z]$/i.test(K)){ name(K.toUpperCase()); return true; }
      if (/^[a-z]$/i.test(K)){ if (M.cur < 0) M.cur = !G.cells[MID] && !M.pend.length ? MID : -1; if (M.cur < 0){ status('Tap a square to start from.'); return true; }
        const l = K.toUpperCase(), have = x => G.racks[1].findIndex((y, i) => y === x && !M.pend.some(p => p.k === i)); let k = have(l); const bl = k < 0; if (bl) k = have('?'); if (k < 0) status(`You don’t have ${'AEFHILMNORSX'.includes(l) ? 'an' : 'a'} ${l} left.`); else put(k, M.cur, true, bl ? l : ''); return true; }
      if (K === 'Backspace'){ if (M.pend.length){ M.cur = lift(M.pend.length - 1).i; } touch(); return true; }
      if (onBtn && (K === 'Enter' || K === ' ')) return false;
      if (K === 'Enter'){ commit(); return true; }
      if (K === ' '){ M.dir ^= 1; touch(); return true; }
      const st = { ArrowLeft:[-1, 0], ArrowRight:[1, 0], ArrowUp:[0, -1], ArrowDown:[0, 1] }[K];
      if (st){ const i = M.cur < 0 ? MID : M.cur, c = Math.min(N - 1, Math.max(0, i % N + st[0])), r = Math.min(N - 1, Math.max(0, (i/N | 0) + st[1])); M.cur = r*N + c; M.dir = st[1] ? 1 : 0; touch(); return true; }
      return false; },
    resize:() => frame(.3) };

  /* ---------- while nobody is playing you ---------- */
  const idle = { wait:2, guest:null, played:0, fresh:false, over:false, log:[], wins:[0, 0] };
  // two at the board: what they say about the word that just went down
  function remark(who, word, score, bingo){ const g = idle.guest, me = who ? g : 'terdoo', them = who ? 'terdoo' : g;
    if (bingo || score >= 28){ say(me, bingo ? one([`${word}. That’s a bingo.`, 'All seven. Count them.', 'Bingo. Fifty, thank you.']) : one([`${word}. ${score}, please.`, 'Write that one down.', 'Look at that.']), 2.4); if (bingo || rand() < .6) setTimeout(() => { if (idle.guest === g && !M.on) say(them, bingo ? one(['No. No way.', 'Who taught you that?', 'I need a minute.']) : one(['Lucky tiles.', 'Okay, that’s nice.', 'Spell it again. Slowly.']), 2.2); }, 1700); }
    else if (rand() < .25) say(me, one([`“${word}.”`, 'Your go.', `${score}. I’ll take it.`]), 2); }
  function ended(){ settle(); const [t, y] = G.score, g = idle.guest; idle.over = true; if (t !== y) idle.wins[y > t ? 1 : 0]++;
    say(y > t ? g : 'terdoo', t === y ? 'A draw. Unbelievable.' : 'And that’s game.', 2.8); setTimeout(() => { if (idle.guest === g && !M.on) say(y > t ? 'terdoo' : g, one(['Deal again.', 'My tiles were terrible.', 'One more.']), 2.4); }, 2200); }
  deal(); draw();
  return { board, anim:A, mode, idle, get playing(){ return M.on; }, invite:() => modes.start(mode),
    // who's across the desk (an id), or nobody
    sit(id){ idle.guest = id; idle.over = false; idle.fresh = !!id; if (id){ idle.log = []; idle.wins = [0, 0]; } else if (!A.piece) draw(); },
    watch(){ if (!asked){ asked = true; loadList().catch(() => {}); } return { score:G.score, racks:G.racks, turn:A.piece ? A.who : G.turn, bag:G.bag.length, log:idle.log, wins:idle.wins, over:idle.over, moving:!!A.piece }; },
    update(dt, paused){
      if (A.piece){ if (paused && !M.on) return;
        A.rp = Math.min(1, A.rp + dt*(A.speed || 1)/1.7); const u = Math.min(1, Math.max(0, (A.rp - .3)/.34)), e = u*u*(3 - 2*u);
        if (!A.landed){ inHand.position.lerpVectors(A.from, A.to, e); inHand.position.y += .05*Math.sin(e*Math.PI); }
        if (!A.landed && A.rp >= .66){ A.landed = true; A.onLand(); }
        if (A.rp >= 1){ const n = A.next; A.piece = null; n && n(); } return; }
      if (M.on || modes.current === mode || paused) return;
      if (idle.fresh){ idle.fresh = false; deal(); draw(); idle.wait = 2.5; return; }
      if ((idle.wait -= dt) > 0) return; idle.wait = 2.2 + rand()*3;
      if (idle.over || (!idle.guest && (G.bag.length < 24 || G.dull >= 4 || G.cells.filter(Boolean).length > 56))){ idle.over = false; idle.log = []; deal(); draw(); idle.wait = 2.5; return; }
      // (with someone across the desk it's a real game, to the last tile)
      if (idle.guest && over()){ ended(); idle.wait = 7; return; }
      const who = idle.guest ? G.turn : 0, g = idle.guest, ok = x => x.placed.length > 1 || rand() < .3; let p = plays(G.cells, G.racks[who], (g && every) || small); if (!g) p = p.filter(ok); G.turn = 1 - who;
      // stuck on the practice words: look in the bigger list, if it's here
      if (g && !p.length && (dict || every)) p = plays(G.cells, G.racks[who], dict || every);
      if (!p.length){ const did = trade(who); if (g) idle.log.push({ who, words:[did ? 'swap' : 'pass'], score:0 }); draw(); return; }
      const m = choose(p, g ? (every ? .08 : .18) : .3, g ? .6 : 1), j = judge(G.cells, m.placed, null);
      lay(who, m, g ? 1.25 : 1, () => { idle.played++; if (g && g === idle.guest){ idle.log.push({ who, words:j.words, score:m.score, bingo:j.bingo }); remark(who, m.word, m.score, j.bingo); } }); } };
}
