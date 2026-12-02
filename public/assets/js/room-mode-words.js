/* 208 Words: the word-tile game on the study desk. You lay letter tiles on a small 9x9 board against Terdoo.
   Between games Terdoo plays on alone, or against whoever has sat down across the desk. The big word list only loads when you start a game. */

const N = 9, RACK = 6, GOAL = 120, MID = 40;
const VALUE = {}; for (const [v, ls] of [[1,'AEIONRST'],[2,'LDUGM'],[3,'BCPHFWY'],[5,'KV'],[8,'JXQZ']]) for (const l of ls) VALUE[l] = v;
const BAG = 'AAAAAEEEEEEEIIIIIOOOOUUNNNNRRRRSSSTTTTLLLDDDGGMMBBCCPPFHHWYKVJXZQ';
// lime squares double the word that covers them, orange ones add five; neither counts twice
const DOUBLE = new Set([2, 6, 22, 38, 42, 58, 74, 78]), PLUS = new Set([4, 11, 15, 19, 25, 36, 44, 55, 61, 65, 69, 76]);
// the words Terdoo uses for practice, so the big list stays on the server until you play
const SMALL = `about above actor after again agent agree air alarm album all along also alone and angle animal ant apple area arm art ask atom away axis baby back ball band bank bar base bat beach bean bear beat bed bell best bike bird bit blue board boat body bolt bone book boot born box boy brain bread brick bring brown build bus cable cake call camp can cap car card care cart case cash cat chain chair chart chat chip city claw clay clean clear clock cloud club coat code coin cold cook cool copy corn cost cow crew crop cube cup cut dance dark data date day deal deep desk dish dog door dot draw dream drop drum duck dust ear early earth east easy eat echo edge egg end era even ever exit eye face fact fair fall fan far farm fast feed feel film find fire fish fit fix flag flat flow foam fold food foot form fox free frog fuel full fun game gap gate gear gift girl give glad glass goat gold good grid grow guide gym hair half hand hat head heat hen hero high hill hint hire hold home hood hook hope horn hot hour house hub ice idea ink iron jab jam jar jet job join joke jump just keen keep key kick kid kind king kite knee knot lab lake lamp land lane last late law lay lead leaf learn leg lemon lens less light lime line lion list live load loan lock log long look loop loud love low luck lunch made mail main make map mark mask mat meal meet menu mile milk mind mint mix moon more motor move mud music name near neat nest net new news next nice night noon nose note now nut oak oar ocean off oil old one open orbit order oven owl own pack page paint pair pan paper park part path pay pea pen pet phone piano pick pile pin pine pipe pit plan plane plant plate play plot plug poem poet pool pot power press print pull push quiet quiz race radio rail rain ramp rat read red rent rest rice ride ring river road robot rock roll roof room root rope rose row rug run safe sail salt sand save saw sea seat seed sell send set shape share sheet ship shoe shop shot show side sign silk sing site size skin sky sleep slow small smart smile snow soap sock soft soil solar song soup space spin spot star start stay steam step stone store storm sun swim table tail talk tall tap tape task tax tea team ten tent test text tie tile time tin tip toast toe tone tool top torch toy track train tree trip truck true tube tune turn type unit use van vast verb vest view voice vote walk wall warm wash wave way web week well west wet wheel white wide wind wine wing wire wise wolf wood wool word work yard year yell yes zero zone zoom`.split(/\s+/);
const A_ = 65, bit = c => 1 << (c - A_);
export function makeDict(words){ const list = words.map(w => w.toUpperCase()), mask = new Int32Array(list.length);
  list.forEach((w, i) => { let m = 0; for (let k = 0; k < w.length; k++) m |= bit(w.charCodeAt(k)); mask[i] = m; });
  return { list, mask, set:new Set(list) }; }
export function unpack(txt){ const out = []; let prev = ''; for (const m of txt.matchAll(/(\d)([a-z]*)/g)) out.push(prev = prev.slice(0, +m[1]) + m[2]); return out; }

/* ---------- the rules: a board is 81 entries, null or { l, by } ---------- */
const at = (dir, k, j) => dir ? j*N + k : k*N + j;        // dir 0 reads along a row, 1 down a column
function wordAt(cells, i, dir){                             // the run of tiles through i, along dir
  const k = dir ? i % N : (i/N | 0); let j = dir ? (i/N | 0) : i % N;
  while (j > 0 && cells[at(dir, k, j - 1)]) j--;
  const ids = []; while (j < N && cells[at(dir, k, j)]) ids.push(at(dir, k, j++));
  return ids; }
// what a set of new tiles makes: the words, their score, or why it can't be played
export function judge(cells, placed, set){
  if (!placed.length) return { err:'Put some tiles down first.' };
  const empty = cells.every(c => !c), b = cells.slice(), fresh = new Set(placed.map(p => p.i)); for (const p of placed) b[p.i] = { l:p.l };
  const rows = new Set(placed.map(p => p.i/N | 0)), cols = new Set(placed.map(p => p.i % N));
  if (rows.size > 1 && cols.size > 1) return { err:'Keep your tiles in one line.' };
  const dir = placed.length > 1 ? (rows.size === 1 ? 0 : 1) : wordAt(b, placed[0].i, 0).length >= wordAt(b, placed[0].i, 1).length ? 0 : 1;
  const main = wordAt(b, placed[0].i, dir);
  if (placed.some(p => !main.includes(p.i))) return { err:'No gaps: the tiles have to join up.' };
  if (empty ? !fresh.has(MID) : !placed.some(({ i }) => (i % N && cells[i - 1]) || (i % N < N - 1 && cells[i + 1]) || cells[i - N] || cells[i + N]))
    return { err:empty ? 'The first word crosses the middle square.' : 'Join on to a word that’s already there.' };
  const runs = [main, ...placed.map(p => wordAt(b, p.i, 1 - dir))].filter(r => r.length > 1);
  if (!runs.length) return { err:'A word needs at least two letters.' };
  const words = runs.map(r => r.map(i => b[i].l).join('')), bad = set && words.find(w => !set.has(w));
  if (bad) return { err:`“${bad}” isn’t in Terdoo’s dictionary.`, bad };
  let score = 0;
  for (const r of runs){ let s = 0, x = 1, plus = 0; for (const i of r){ s += VALUE[b[i].l]; if (fresh.has(i)){ if (DOUBLE.has(i)) x *= 2; if (PLUS.has(i)) plus += 5; } } score += s*x + plus; }
  score += (runs.length - 1)*4 + (placed.length === RACK ? 20 : 0);
  return { words, score, runs }; }
// every play a rack can make
export function plays(cells, rack, dict){
  const out = [], empty = cells.every(c => !c), cnt = new Int8Array(26); let rackM = 0;
  for (const l of rack){ const c = l.charCodeAt(0); cnt[c - A_]++; rackM |= bit(c); }
  for (let dir = 0; dir < 2; dir++) for (let k = 0; k < N; k++){
    const line = new Int32Array(N), cross = new Int32Array(N).fill(-1), anchor = new Uint8Array(N); let lineM = 0, any = false;
    for (let j = 0; j < N; j++){ const i = at(dir, k, j), c = cells[i]; if (c){ line[j] = c.l.charCodeAt(0); lineM |= bit(line[j]); } }
    for (let j = 0; j < N; j++){ if (line[j]) continue; const i = at(dir, k, j);
      let pre = '', suf = ''; for (let q = k - 1; q >= 0 && cells[at(dir, q, j)]; q--) pre = cells[at(dir, q, j)].l + pre; for (let q = k + 1; q < N && cells[at(dir, q, j)]; q++) suf += cells[at(dir, q, j)].l;
      if (pre || suf){ let m = 0; for (let a = 0; a < 26; a++) if (cnt[a] && dict.set.has(pre + String.fromCharCode(A_ + a) + suf)) m |= 1 << a; cross[j] = m; }
      if (empty ? i === MID : pre || suf || (j > 0 && line[j - 1]) || (j < N - 1 && line[j + 1])){ anchor[j] = 1; any = true; } }
    if (!any) continue;
    const okM = rackM | lineM;
    for (let w = 0; w < dict.list.length; w++){
      if (dict.mask[w] & ~okM) continue; const word = dict.list[w], n = word.length; if (n > N) continue;
      next: for (let s = 0; s + n <= N; s++){
        if ((s > 0 && line[s - 1]) || (s + n < N && line[s + n])) continue;
        const left = cnt.slice(), placed = []; let touch = false;
        for (let q = 0; q < n; q++){ const c = word.charCodeAt(q), j = s + q;
          if (line[j]){ if (line[j] !== c) continue next; continue; }
          if (!(cross[j] & bit(c)) || --left[c - A_] < 0) continue next;
          if (anchor[j]) touch = true; placed.push({ i:at(dir, k, j), l:word[q] }); }
        if (!placed.length || !touch) continue;
        const r = judge(cells, placed, null); if (!r.err) out.push({ placed, score:r.score, word }); } } }
  return out.sort((a, b) => b.score - a.score); }

export function createWords(ctx, { desk }){
  const { THREE, mat, canvasTex, RoundedBoxGeometry, ui, el, say, rand, modes } = ctx, V3 = THREE.Vector3;
  const CELL = .0305, TH = .0075, BW = CELL*N, FR = BW + .03, TOP = .014, small = makeDict(SMALL);
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--){ const j = rand()*(i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

  /* ---------- the board on the desk ---------- */
  const board = new THREE.Group(); board.position.copy(desk); ctx.room.add(board);
  const slab = new THREE.Mesh(new RoundedBoxGeometry(FR, TOP, FR, 2, .006), mat(0x1b1b19)); slab.position.y = TOP/2; slab.castShadow = slab.receiveShadow = true; board.add(slab);
  const PX = 64, bt = canvasTex(N*PX, N*PX, g => { g.fillStyle = '#1b1b19'; g.fillRect(0, 0, N*PX, N*PX);
    for (let i = 0; i < N*N; i++){ const x = (i % N)*PX, y = (i/N | 0)*PX, d = DOUBLE.has(i), p = PLUS.has(i);
      g.fillStyle = d ? '#b9dc3c' : p ? '#ef8a4a' : i === MID ? '#93479f' : '#34342f'; g.beginPath(); g.roundRect(x + 3, y + 3, PX - 6, PX - 6, 12); g.fill();
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 24px "Space Grotesk", sans-serif'; g.fillStyle = d ? '#26300a' : '#3d1a06';
      if (d) g.fillText('×2', x + PX/2, y + PX/2 + 2); if (p) g.fillText('+5', x + PX/2, y + PX/2 + 2);
      if (i === MID){ g.fillStyle = '#f4f2ee'; g.font = '700 20px "Space Grotesk", sans-serif'; g.fillText('208', x + PX/2, y + PX/2 + 2); } } });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(BW, BW), new THREE.MeshBasicMaterial({ map:bt.tex, toneMapped:false })); face.rotation.x = -Math.PI/2; face.position.y = TOP + .0004; board.add(face);
  // tiles: one instanced mesh for the bodies, one see-through sheet of letters lying on top of them
  const tileGeo = new RoundedBoxGeometry(CELL*.9, TH, CELL*.9, 1, .0028), tileM = mat(0xf2ead8);
  const tiles = new THREE.InstancedMesh(tileGeo, tileM, N*N + RACK*2); tiles.castShadow = true; tiles.receiveShadow = true; tiles.frustumCulled = false; board.add(tiles);
  const lt = canvasTex(N*PX, N*PX), sheet = new THREE.Mesh(new THREE.PlaneGeometry(BW, BW), new THREE.MeshBasicMaterial({ map:lt.tex, transparent:true, depthWrite:false, toneMapped:false }));
  sheet.rotation.x = -Math.PI/2; sheet.position.y = TOP + TH + .0006; sheet.renderOrder = 3; board.add(sheet);
  // the tile in someone's hand
  const ht = canvasTex(PX, PX), inHand = new THREE.Group(); { const b = new THREE.Mesh(tileGeo, tileM); b.castShadow = true;
    const f = new THREE.Mesh(new THREE.PlaneGeometry(CELL*.88, CELL*.88), new THREE.MeshBasicMaterial({ map:ht.tex, transparent:true, toneMapped:false })); f.rotation.x = -Math.PI/2; f.position.y = TH/2 + .0006; inHand.add(b, f); inHand.visible = false; inHand.userData.top = TH/2; board.add(inHand); }
  const posOf = (i, o = new V3()) => o.set((i % N - 4)*CELL, TOP + TH/2 + .0004, ((i/N | 0) - 4)*CELL);
  const rackPos = (s, k, o = new V3()) => o.set((k - 2.5)*CELL*1.02*(s ? 1 : -1), TH/2 + .001, (s ? 1 : -1)*(FR/2 + .028));
  function tileFace(g, x, y, l, style){
    g.fillStyle = style === 'mine' ? '#eafab0' : style === 'new' ? '#d6ff4b' : style === 'his' ? '#ead9ef' : '#f6efdf'; g.beginPath(); g.roundRect(x + 4, y + 4, PX - 8, PX - 8, 10); g.fill();
    if (style === 'last'){ g.strokeStyle = '#ef8a4a'; g.lineWidth = 3; g.stroke(); }
    g.fillStyle = '#1b1b19'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 36px "Space Grotesk", sans-serif'; g.fillText(l, x + PX/2 - 3, y + PX/2 + 1);
    g.font = '500 14px "JetBrains Mono", monospace'; g.fillText(VALUE[l], x + PX - 14, y + PX - 14); }

  /* ---------- the game ---------- */
  let G, dict = null, loading = null;
  const A = { piece:null, who:0, from:new V3(), to:new V3(), rp:0, landed:false, onLand:null, lookUntil:0 };      // the hand: room-208.js reads this to reach
  const M = { on:false, id:0, level:'normal', pend:[], sel:-1, cur:-1, dir:0, over:false, swap:null };
  function deal(){ G = { cells:Array(N*N).fill(null), bag:shuffle([...BAG]), racks:[[], []], score:[0, 0], turn:0, dull:0, last:[] }; fill(0); fill(1); }
  function fill(s){ while (G.racks[s].length < RACK && G.bag.length) G.racks[s].push(G.bag.pop()); }
  const m4 = new THREE.Matrix4(), hid = new THREE.Matrix4().makeScale(0, 0, 0), p3 = new V3();
  function draw(){
    const g = lt.ctx; g.clearRect(0, 0, N*PX, N*PX); let n = 0;
    const tile = (i, l, style) => { tiles.setMatrixAt(n++, m4.makeTranslation(posOf(i, p3))); tileFace(g, (i % N)*PX, (i/N | 0)*PX, l, style); };
    for (let i = 0; i < N*N; i++) if (G.cells[i]) tile(i, G.cells[i].l, M.on || idle.guest ? (G.last.includes(i) ? 'last' : G.cells[i].by ? 'mine' : 'his') : '');
    for (const p of M.pend) tile(p.i, p.l, 'new');
    if (M.on && M.cur >= 0 && G.turn === 1 && !M.over){ const x = (M.cur % N)*PX + PX/2, y = (M.cur/N | 0)*PX + PX/2; g.save(); g.translate(x, y); g.strokeStyle = '#f4f2ee'; g.lineWidth = 4; g.beginPath(); g.roundRect(-28, -28, 56, 56, 10); g.stroke();
      if (M.dir) g.rotate(Math.PI/2); g.fillStyle = '#f4f2ee'; g.beginPath(); g.moveTo(-9, -10); g.lineTo(13, 0); g.lineTo(-9, 10); g.fill(); g.restore(); }
    for (const s of [0, 1]) for (let k = 0; k < RACK; k++){ const left = G.racks[s].length - (A.piece && A.who === s ? A.out : 0); if (k < left) tiles.setMatrixAt(n++, m4.makeTranslation(rackPos(s, k, p3))); }
    tiles.count = n; tiles.instanceMatrix.needsUpdate = true; lt.tex.needsUpdate = true; }
  function over(){ return G.score[0] >= GOAL || G.score[1] >= GOAL || G.dull >= 4; }
  // lay a play down by hand, tile by tile, then score it
  function lay(who, play, speed, done){
    const q = [...play.placed].sort((a, b) => a.i - b.i), all = q.map(p => p.i), id = M.id; let k = 0;
    const next = () => {
      if (id !== M.id){ A.piece = null; inHand.visible = false; return; }
      const p = q[k]; if (!p){ A.piece = null; inHand.visible = false; G.racks[who] = without(G.racks[who], play.placed.map(x => x.l)); fill(who); G.score[who] += play.score; G.dull = 0; G.last = all; draw(); done(); return; }
      ht.ctx.clearRect(0, 0, PX, PX); tileFace(ht.ctx, 0, 0, p.l, M.on || idle.guest ? (who ? 'mine' : 'his') : ''); ht.tex.needsUpdate = true;
      Object.assign(A, { piece:inHand, who, rp:0, landed:false, out:k + 1, speed, onLand(){ G.cells[p.i] = { l:p.l, by:who }; inHand.visible = false; draw(); }, next }); k++;
      rackPos(who, Math.max(0, G.racks[who].length - k), A.from); posOf(p.i, A.to); inHand.position.copy(A.from); inHand.visible = true; draw(); };
    next(); }
  const without = (rack, ls) => { const r = [...rack]; for (const l of ls) r.splice(r.indexOf(l), 1); return r; };
  function swapRack(who, n = RACK){ if (G.bag.length < n){ G.dull++; return false; } const back = G.racks[who].splice(0, n); fill(who); G.bag.push(...back); shuffle(G.bag); G.dull++; return true; }

  /* ---------- playing Terdoo ---------- */
  let body = null, els = {};
  const status = h => ui.status(h), chat = (t, secs = 2.6) => { say('terdoo', t, secs); A.lookUntil = ctx.now() + Math.min(2.2, secs); };
  const scoreLine = () => `You <b>${G.score[1]}</b> · Terdoo <b>${G.score[0]}</b> · first to ${GOAL}`;
  // fetched once; after a failure the next try asks at a fresh address, because browsers can remember that an import failed
  let fails = 0;
  const load = () => loading ||= import('./room-words-list.js' + (fails ? `?try=${fails}` : '')).then(m => dict ||= makeDict(unpack(m.default))).catch(e => { loading = null; fails++; throw e; });
  function invite(){
    M.on = false; M.id++; M.over = false; M.pend = []; A.piece = null; inHand.visible = false; deal(); draw();
    body = ui.open({ eyebrow:'208 Words · Terdoo', title:'Play Terdoo at words', cls:'side' }); status('Terdoo slides the tile bag over. <b>“Saturday rules.”</b>');
    const row = el('div', { className:'prow' }, [el('span', { className:'plabel', textContent:'Level' })]);
    for (const [val, txt, hint] of [['easy','Easy','Short words, gentle scores'],['normal','Normal','A good Saturday player'],['sharp','Sharp','Always finds the best play']]) row.append(el('button', { className:'pbtn', type:'button', textContent:txt, title:hint, ariaPressed:String(M.level === val),
      onclick:e => { M.level = val; row.querySelectorAll('.pbtn').forEach(x => x.setAttribute('aria-pressed', String(x === e.currentTarget))); } }));
    body.append(row, el('p', { className:'wrules', innerHTML:`Make words on the board, joined to the ones already there. <i class="w2">×2</i> doubles the word, <i class="p5">+5</i> adds five, each extra word made at once adds 4, and using all six tiles adds 20. First to ${GOAL} wins.` }),
      el('div', { className:'prow' }, [el('button', { className:'pbtn primary', type:'button', textContent:'Play', onclick:begin }), el('button', { className:'pbtn', type:'button', textContent:'Not now', onclick:() => modes.stop() })]));
    chat('Fancy a game of words?', 3); frame(); load().catch(() => {}); }
  async function begin(){
    const id = ++M.id; status('Getting the dictionary…');
    try { await load().catch(load); } catch { if (id === M.id) status('The dictionary didn’t load. Check your connection, then press Play again.'); return; }
    if (id !== M.id || modes.current !== mode) return;
    Object.assign(M, { on:true, over:false, pend:[], sel:-1, cur:-1, dir:0, swap:null }); deal(); G.turn = 1; build(); draw(); frame(.9); turn(); chat(['You go first.', 'After you.', 'Show me something.'][rand()*3 | 0]); }
  function build(){
    body.replaceChildren(); const btn = (t, fn, cls = '') => el('button', { className:'pbtn ' + cls, type:'button', textContent:t, onclick:fn });
    els = { score:el('div', { className:'wscore' }), rack:el('div', { className:'wrack', role:'group', ariaLabel:'Your tiles' }), go:btn('Play word', commit, 'primary'), back:btn('Take back', () => { M.pend = []; touch(); }),
      dir:btn('→', () => { M.dir ^= 1; touch(); }, 'sm'), mix:btn('Shuffle', () => { shuffle(G.racks[1]); M.pend = []; touch(); }), swap:btn('Swap', swap), hint:btn('Hint', hint), log:el('div', { className:'moves', ariaLabel:'Words played' }) };
    els.dir.title = 'Which way typing goes'; els.dir.setAttribute('aria-label', 'Direction');
    body.append(els.score, els.rack, el('div', { className:'prow' }, [els.go, els.back, els.dir]), el('div', { className:'prow' }, [els.mix, els.swap, els.hint]), els.log); }
  // after anything changes on your side: the rack, the buttons, the running score of what you've laid
  function touch(){
    const mine = G.turn === 1 && !M.over, used = M.pend.map(p => p.k), r = els.rack, j = M.pend.length ? judge(G.cells, M.pend, dict.set) : null;
    r.replaceChildren(...G.racks[1].map((l, k) => { const b = el('button', { className:'wtile' + (M.sel === k ? ' on' : '') + (M.swap?.has(k) ? ' out' : ''), type:'button', innerHTML:`${l}<small>${VALUE[l]}</small>`, disabled:used.includes(k) || !mine });
      b.setAttribute('aria-label', `${l}, ${VALUE[l]} point${VALUE[l] > 1 ? 's' : ''}`); b.setAttribute('aria-pressed', String(M.sel === k)); drag(b, k); b.onclick = () => pickTile(k); return b; }));
    els.score.innerHTML = scoreLine() + ` <span>${G.bag.length} in the bag</span>`; els.dir.textContent = M.dir ? '↓' : '→';
    els.go.disabled = !mine || !M.pend.length || !!M.swap; els.back.disabled = !mine || (!M.pend.length && !M.swap); els.mix.disabled = els.hint.disabled = !mine; els.swap.disabled = !mine;
    els.swap.textContent = M.swap ? (M.swap.size ? `Swap ${M.swap.size}` : 'Cancel') : G.bag.length ? 'Swap' : 'Pass';
    els.go.textContent = j?.score ? `Play · ${j.score}` : 'Play word';
    if (mine && !M.swap) status(!M.pend.length ? (M.sel >= 0 ? 'Now tap a square.' : matchMedia('(pointer: coarse)').matches ? 'Your turn. Tap a tile, then a square, or drag it there.' : 'Your turn. Click a square and type, or drag tiles onto the board.') : j.err ? j.err : `<b>${j.words.join(' + ')}</b> for ${j.score}.`);
    draw(); }
  function turn(){ if (over()) return finish(); touch(); if (G.turn === 0) think(); }
  function pickTile(k){
    if (dragged){ dragged = false; return; }
    if (M.swap){ M.swap.has(k) ? M.swap.delete(k) : M.swap.add(k); status('Pick the tiles to put back, then press Swap. It uses your turn.'); return touch(); }
    if (M.cur >= 0 && !G.cells[M.cur] && !M.pend.some(p => p.i === M.cur)) return put(k, M.cur, true);
    M.sel = M.sel === k ? -1 : k; touch(); }
  function put(k, i, step){ if (G.cells[i] || M.pend.some(p => p.i === i)) return; M.pend.push({ i, l:G.racks[1][k], k }); M.sel = -1; if (step) M.cur = ahead(i); touch(); }
  // the next empty square from i, the way you're typing
  function ahead(i){ for (;;){ const c = i % N, r = i/N | 0; if (M.dir ? r === N - 1 : c === N - 1) return -1; i += M.dir ? N : 1; if (!G.cells[i] && !M.pend.some(p => p.i === i)) return i; } }
  function cell(i){
    if (G.turn !== 1 || M.over || M.swap) return; const own = M.pend.findIndex(p => p.i === i);
    if (own >= 0){ M.pend.splice(own, 1); M.cur = i; return touch(); }
    if (G.cells[i]) return;
    if (M.sel >= 0) return put(M.sel, i);
    if (M.cur === i) M.dir ^= 1; M.cur = i; touch(); }
  function commit(){
    if (G.turn !== 1 || M.over || !M.pend.length) return; const j = judge(G.cells, M.pend, dict.set); if (j.err){ status(j.err); if (j.bad && rand() < .5) chat(['Is that a word?', 'Not in my book.', 'Nice try.'][rand()*3 | 0]); return; }
    for (const p of M.pend) G.cells[p.i] = { l:p.l, by:1 };
    G.racks[1] = without(G.racks[1], M.pend.map(p => p.l)); fill(1); G.score[1] += j.score; G.dull = 0; G.last = M.pend.map(p => p.i); log('You', j.words, j.score);
    const six = M.pend.length === RACK; M.pend = []; M.cur = M.sel = -1; G.turn = 0;
    if (six) chat('All six? Okay. Okay.'); else if (j.score >= 18) chat(['Ooh, that hurts.', 'Good one.', 'You’ve done this before.'][rand()*3 | 0]); turn(); }
  function swap(){
    if (G.turn !== 1 || M.over) return;
    if (!G.bag.length){ G.dull++; log('You', ['pass'], 0); G.turn = 0; M.pend = []; return turn(); }
    if (!M.swap){ M.pend = []; M.sel = M.cur = -1; M.swap = new Set(); status('Pick the tiles to put back, then press Swap. It uses your turn.'); return touch(); }
    const ks = [...M.swap]; M.swap = null; if (!ks.length) return touch();
    const n = Math.min(ks.length, G.bag.length), out = ks.slice(0, n).map(k => G.racks[1][k]); G.racks[1] = without(G.racks[1], out); fill(1); G.bag.push(...out); shuffle(G.bag); G.dull++; log('You', [`swap ${n}`], 0); G.turn = 0; turn(); }
  function hint(){ const p = plays(G.cells, G.racks[1], dict), m = p[Math.min(p.length - 1, p.length*.12 | 0)]; status(m ? `You could make <b>${m.word}</b> for ${m.score}.` : 'Nothing there. Swap some tiles.'); }
  function log(who, words, score){ els.log.append(el('span', { innerHTML:`<b>${who}</b> ${words.join(' + ').toLowerCase()}${score ? ' ' + score : ''}` })); els.log.scrollTop = 1e6; }
  function think(){
    const id = M.id; status('Terdoo is thinking…');
    setTimeout(() => { if (id !== M.id || !M.on) return;
      const all = plays(G.cells, G.racks[0], dict), lv = M.level; let m = null;
      if (all.length){ if (lv === 'sharp') m = all[0]; else if (lv === 'normal') m = all[Math.min(all.length - 1, rand()*Math.max(1, all.length*.12) | 0)];
        else { const cap = all.filter(p => p.score <= 9 && p.word.length <= 5); m = cap.length ? cap[rand()*Math.min(cap.length, 40) | 0] : all.at(-1); } }
      if (!m){ const did = G.bag.length >= RACK && swapRack(0); if (!did) G.dull++; chat(did ? 'Swapping these.' : 'Pass.'); log('Terdoo', [did ? 'swap' : 'pass'], 0); G.turn = 1; return turn(); }
      const j = judge(G.cells, m.placed, null);
      lay(0, m, 1.5, () => { log('Terdoo', j.words, m.score); G.turn = 1; M.cur = -1;
        if (m.placed.length === RACK) chat('All six tiles. Saturdays pay off.'); else if (m.score >= 18) chat([`${m.word}. ${m.score}, please.`, 'That’ll do.', 'Put that on the board.'][rand()*3 | 0]); else if (rand() < .3) chat([`“${m.word}.”`, 'Your move.', 'Hmm, it’ll do.'][rand()*3 | 0]); turn(); }); }, 700 + rand()*700); }
  function finish(){
    M.over = true; const [t, y] = G.score; touch(); status(`${y > t ? '<b>You win.</b>' : y < t ? '<b>Terdoo wins.</b>' : '<b>A draw.</b>'} ${y} to ${t}.`);
    chat(y > t ? 'Well played. Same time Saturday?' : y < t ? 'Good game. Your words were nice, mine were longer.' : 'A draw. We go again.', 3.6);
    body.append(el('div', { className:'prow' }, [el('button', { className:'pbtn primary', type:'button', textContent:'Play again', onclick:begin }), el('button', { className:'pbtn', type:'button', textContent:'Done', onclick:() => modes.stop() })])); }
  // drag a tile from the rack straight onto a square
  let dragged = false;
  function drag(b, k){ let d = null;
    b.onpointerdown = e => { if (M.swap || b.disabled) return; d = { x:e.clientX, y:e.clientY, g:null }; b.setPointerCapture(e.pointerId); };
    b.onpointermove = e => { if (!d) return; if (!d.g && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 9){ d.g = b.cloneNode(true); d.g.classList.add('ghost'); document.body.append(d.g); }
      if (d.g){ d.g.style.left = e.clientX + 'px'; d.g.style.top = e.clientY + 'px'; } };
    b.onpointerup = e => { if (!d) return; const g = d.g; d = null; if (!g) return; g.remove(); dragged = true; setTimeout(() => dragged = false, 60);
      const under = document.elementFromPoint(e.clientX, e.clientY), i = under === ctx.renderer.domElement ? cellAt(ctx.ray(e)) : -1; if (i >= 0 && !M.pend.some(p => p.k === k)) put(k, i); };
    b.onpointercancel = () => { d?.g?.remove(); d = null; }; }
  const plane = new THREE.Plane(), hit = new V3(), UP = new V3(0, 1, 0);
  function cellAt(ray){ plane.setFromNormalAndCoplanarPoint(UP, hit.set(0, board.position.y + TOP + TH, 0)); if (!ray.ray.intersectPlane(plane, hit)) return -1; board.worldToLocal(hit);
    const c = Math.floor(hit.x/CELL + N/2), r = Math.floor(hit.z/CELL + N/2); return c >= 0 && c < N && r >= 0 && r < N ? r*N + c : -1; }

  // look down at the board from the near side, in the part of the screen the panel leaves free
  const playEl = document.getElementById('play');
  function frame(dur = 1.2){
    const C = board.getWorldPosition(new V3()), pr = playEl && !playEl.hidden ? playEl.getBoundingClientRect() : null, side = !!(pr && pr.height && pr.left > innerWidth*.45 && pr.top < innerHeight*.3);
    const top = 64, bot = side ? innerHeight - 12 : pr && pr.height ? pr.top - 8 : innerHeight, rgt = side ? pr.left - 12 : innerWidth, cl = THREE.MathUtils.clamp;
    const free = cl((bot - top)/innerHeight, .25, 1), freeX = cl(rgt/innerWidth, .3, 1), a = innerWidth/innerHeight, vf = THREE.MathUtils.degToRad(ctx.camera.fov), hf = 2*Math.atan(Math.tan(vf/2)*a*freeX), elv = THREE.MathUtils.degToRad(a < 1 ? 66 : 51);
    const tgt = C.clone().add(new V3(0, a < 1 ? .03 : .05, a < 1 ? 0 : -.07)), dist = Math.max(a < 1 ? .18/Math.tan(hf/2) : .3/Math.tan(hf/2), (FR*Math.sin(elv)/2 + (a < 1 ? .05 : .155))/(Math.tan(vf/2)*free*.95));
    const pos = tgt.clone().add(new V3(0, Math.sin(elv)*dist, Math.cos(elv)*dist)), yc = 1 - (top + bot)/innerHeight, xc = rgt/innerWidth - 1, d = tgt.clone().sub(pos), right = d.clone().cross(UP).normalize();
    pos.addScaledVector(right, -xc*d.length()*Math.tan(vf/2)*a); d.applyAxisAngle(right, -Math.atan(yc*Math.tan(vf/2))).normalize();
    const t = Math.min(dist, (pos.y - .2)/Math.max(.05, -d.y)); ctx.controls.minDistance = Math.min(ctx.controls.minDistance, t*.9); ctx.fly(pos, pos.clone().addScaledVector(d, t), dur); }
  const mode = { id:'words', lockCamera:true, enter:invite,
    exit(){ M.id++; M.on = false; M.over = false; M.pend = []; M.swap = null; M.cur = M.sel = -1; A.piece = null; inHand.visible = false; body = null; deal(); draw(); idle.wait = 3; },
    pointer(type, e, ray){ if (type === 'tap' && M.on){ const i = cellAt(ray); if (i >= 0) cell(i); return true; }
      if (type === 'move' && M.on && e.pointerType === 'mouse') ctx.renderer.domElement.style.cursor = G.turn === 1 && !M.over && cellAt(ray) >= 0 ? 'pointer' : '';
      return false; },
    key(e){ if (!M.on || M.over || e.ctrlKey || e.metaKey || e.altKey) return false; const K = e.key, onBtn = e.target.closest?.('button');
      if (K === 'Escape' && (M.pend.length || M.swap || M.cur >= 0)){ M.pend = []; M.swap = null; M.cur = -1; touch(); return true; }
      if (G.turn !== 1 || M.swap) return false;
      if (/^[a-z]$/i.test(K)){ if (M.cur < 0) M.cur = !G.cells[MID] && !M.pend.length ? MID : -1; if (M.cur < 0){ status('Tap a square to start from.'); return true; }
        const l = K.toUpperCase(), k = G.racks[1].findIndex((x, i) => x === l && !M.pend.some(p => p.k === i)); if (k < 0) status(`You don’t have ${l === 'A' || 'EFHILMNORSX'.includes(l) ? 'an' : 'a'} ${l} left.`); else put(k, M.cur, true); return true; }
      if (K === 'Backspace'){ const p = M.pend.pop(); if (p) M.cur = p.i; touch(); return true; }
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
  function remark(who, word, score){ const g = idle.guest, me = who ? g : 'terdoo', them = who ? 'terdoo' : g, one = a => a[rand()*a.length | 0];
    if (score >= 18){ say(me, one([`${word}. ${score}, please.`, 'Write that one down.', 'Look at that.']), 2.4); if (rand() < .6) setTimeout(() => { if (idle.guest === g && !M.on) say(them, one(['Lucky tiles.', 'Okay, that’s nice.', 'Spell it again. Slowly.']), 2.2); }, 1700); }
    else if (rand() < .25) say(me, one([`“${word}.”`, 'Your go.', `${score}. I’ll take it.`]), 2); }
  function ended(){ const [t, y] = G.score, g = idle.guest; idle.over = true; if (t !== y) idle.wins[y > t ? 1 : 0]++;
    say(y > t ? g : 'terdoo', t === y ? 'A draw. Unbelievable.' : 'And that’s game.', 2.8); setTimeout(() => { if (idle.guest === g && !M.on) say(y > t ? 'terdoo' : g, ['Deal again.', 'My tiles were terrible.', 'One more.'][rand()*3 | 0], 2.4); }, 2200); }
  deal(); draw();
  return { board, anim:A, mode, idle, get playing(){ return M.on; }, invite:() => modes.start(mode),
    // who's across the desk (an id), or nobody
    sit(id){ idle.guest = id; idle.over = false; idle.fresh = !!id; if (id){ idle.log = []; idle.wins = [0, 0]; } else if (!A.piece) draw(); },
    watch(){ if (!fails) load().catch(() => {}); return { score:G.score, racks:G.racks, turn:A.piece ? A.who : G.turn, bag:G.bag.length, goal:GOAL, log:idle.log, wins:idle.wins, over:idle.over, moving:!!A.piece }; },
    update(dt, paused){
      if (A.piece){ if (paused && !M.on) return;
        A.rp = Math.min(1, A.rp + dt*(A.speed || 1)/1.7); const u = Math.min(1, Math.max(0, (A.rp - .3)/.34)), e = u*u*(3 - 2*u);
        if (!A.landed){ inHand.position.lerpVectors(A.from, A.to, e); inHand.position.y += .05*Math.sin(e*Math.PI); }
        if (!A.landed && A.rp >= .66){ A.landed = true; A.onLand(); }
        if (A.rp >= 1){ const n = A.next; A.piece = null; n && n(); } return; }
      if (M.on || modes.current === mode || paused) return;
      if (idle.fresh){ idle.fresh = false; deal(); draw(); idle.wait = 2.5; return; }
      if ((idle.wait -= dt) > 0) return; idle.wait = 2.2 + rand()*3;
      if (idle.over || (!idle.guest && (G.bag.length < 8 || G.dull >= 4 || G.cells.filter(Boolean).length > 40))){ idle.over = false; idle.log = []; deal(); draw(); idle.wait = 2.5; return; }
      // (with someone across the desk it's a real game: first to the goal, or whoever's ahead when the tiles or the space run out)
      if (idle.guest && (over() || !G.racks[0].length || !G.racks[1].length)){ ended(); idle.wait = 7; return; }
      const who = idle.guest ? G.turn : 0, g = idle.guest, ok = x => x.placed.length > 1 || rand() < .3; let p = plays(G.cells, G.racks[who], small); if (!g) p = p.filter(ok); G.turn = 1 - who;
      // stuck on the everyday words: look in the big list (it loads when you start watching)
      if (g && dict && !p.length) p = plays(G.cells, G.racks[who], dict).filter(x => x.word.length < 6);
      if (!p.length){ const did = swapRack(who); if (g) idle.log.push({ who, words:[did ? 'swap' : 'pass'], score:0 }); draw(); return; }
      const m = p[rand()*Math.max(1, p.length*(g ? .18 : .3)) | 0], j = judge(G.cells, m.placed, null);
      lay(who, m, g ? 1.25 : 1, () => { idle.played++; if (g && g === idle.guest){ idle.log.push({ who, words:j.words, score:m.score }); remark(who, m.word, m.score); } }); } };
}
