/* 208 Words, the rules: the board, the tiles, what a play scores, and every play a rack can make. Nothing in here draws anything.
   A board is 225 entries, null or { l, by, b }; a play is a list of { i, l, b } (b: it's a blank standing in for that letter). */

export const N = 15, RACK = 7, MID = 112, BINGO = 50, BAG_MIN = 7;
export const VALUE = { '?':0 }; for (const [v, ls] of [[1,'AEIOULNSTR'],[2,'DG'],[3,'BCMP'],[4,'FHVWY'],[5,'K'],[8,'JX'],[10,'QZ']]) for (const l of ls) VALUE[l] = v;
const COUNT = { A:9, B:2, C:2, D:4, E:12, F:2, G:3, H:2, I:9, J:1, K:1, L:4, M:2, N:6, O:8, P:2, Q:1, R:6, S:4, T:6, U:4, V:2, W:2, X:1, Y:2, Z:1, '?':2 };
export const BAG = Object.entries(COUNT).flatMap(([l, n]) => Array(n).fill(l));
// the special squares, read off one corner and mirrored: 1 double letter, 2 triple letter, 3 double word, 4 triple word
export const DL = 1, TL = 2, DW = 3, TW = 4;
export const PREM = new Uint8Array(N*N);
for (const [p, ats] of [[TW, ['00','07','70']], [DW, ['11','22','33','44','77']], [TL, ['15','51','55']], [DL, ['03','30','26','62','66','37','73']]])
  for (const s of ats){ const r = +s[0], c = +s[1]; for (const y of [r, N - 1 - r]) for (const x of [c, N - 1 - c]) PREM[y*N + x] = p; }
const LM = p => p === DL ? 2 : p === TL ? 3 : 1, WM = p => p === DW ? 2 : p === TW ? 3 : 1;

/* ---------- word lists ----------
   A list is a graph of letters: edges in a row are the letters that can come next, each one `child<<7 | last<<6 | end<<5 | letter` (A is 1). The first letters start at 1. */
const num = (l, i = 0) => l.charCodeAt(i) - 64, chr = c => String.fromCharCode(64 + c), VAL = Array.from({ length:27 }, (_, c) => c ? VALUE[chr(c)] : 0);
const list = edges => ({ edges,
  has(w){ let at = 1, v = 0; for (let k = 0; k < w.length; k++){ if (!at) return false; const c = num(w, k); for (;; at++){ v = edges[at]; if ((v & 31) === c) break; if (v & 64) return false; } at = v >>> 7; } return !!(v & 32); } });
// a list from words in A to Z order
export function makeList(words){
  const kids = [[]], end = [false], let_ = [0];
  for (const w of words){ let n = 0; const W = w.toUpperCase(); for (let k = 0; k < W.length; k++){ const c = num(W, k), ks = kids[n]; let m = ks.find(x => let_[x] === c); if (m === undefined){ m = kids.length; kids.push([]); end.push(false); let_.push(c); ks.push(m); } n = m; } end[n] = true; }
  const start = new Uint32Array(kids.length); let at = 1; kids.forEach((ks, n) => { if (ks.length){ start[n] = at; at += ks.length; } });
  const E = new Uint32Array(at); at = 1; for (const ks of kids) ks.forEach((m, k) => { E[at++] = (start[m] << 7 | (k === ks.length - 1) << 6 | end[m] << 5 | let_[m]) >>> 0; });
  return list(E); }
// the everyday words come front-coded: a digit for how many letters each shares with the one before
export function unpack(txt){ const out = []; let prev = ''; for (const m of txt.matchAll(/(\d)([a-z]*)/g)) out.push(prev = prev.slice(0, +m[1]) + m[2]); return out; }
// the international list comes as its graph. One half is the letters, a group to a step, capital where a word can end, a space after each group;
// the other says where each letter goes: a space for nowhere, '!' the next group not seen yet, or three characters for one already seen
export function openGraph({ letters, links }){
  const n = letters.length, first = [0], E = []; E.push(0); let g = 0;
  for (let k = 0, open = true; k < n; k++){ const c = letters.charCodeAt(k); if (c === 32){ E[E.length - 1] |= 64; open = true; continue; } if (open){ first[++g] = E.length; open = false; } E.push(c < 97 ? c - 64 | 32 : c - 96); }
  const out = new Uint32Array(E.length); let p = 0, seen = 1; const d = () => { const c = links.charCodeAt(p++); return c - (c > 92 ? 36 : 35); };
  // groups are written in the order they're first met, so a link to a new one is always to the next number
  for (let e = 1; e < E.length; e++){ const c = links[p]; let to = 0; if (c === ' ') p++; else if (c === '!'){ p++; to = ++seen; } else to = d()*8100 + d()*90 + d(); out[e] = (first[to] << 7 | E[e]) >>> 0; }
  return list(out); }

/* ---------- judging a play ---------- */
const at = (dir, k, j) => dir ? j*N + k : k*N + j;        // dir 0 reads along a row, 1 down a column
function wordAt(cells, i, dir){                             // the run of tiles through i, along dir
  const k = dir ? i % N : (i/N | 0); let j = dir ? (i/N | 0) : i % N;
  while (j > 0 && cells[at(dir, k, j - 1)]) j--;
  const ids = []; while (j < N && cells[at(dir, k, j)]) ids.push(at(dir, k, j++));
  return ids; }
// what a set of new tiles makes: the words, their score, or why it can't be played
export function judge(cells, placed, dict){
  if (!placed.length) return { err:'Put some tiles down first.' };
  const empty = cells.every(c => !c), b = cells.slice(), fresh = new Set(placed.map(p => p.i)); for (const p of placed) b[p.i] = p;
  const rows = new Set(placed.map(p => p.i/N | 0)), cols = new Set(placed.map(p => p.i % N));
  if (rows.size > 1 && cols.size > 1) return { err:'Keep your tiles in one line.' };
  const dir = placed.length > 1 ? (rows.size === 1 ? 0 : 1) : wordAt(b, placed[0].i, 0).length >= wordAt(b, placed[0].i, 1).length ? 0 : 1;
  const main = wordAt(b, placed[0].i, dir);
  if (placed.some(p => !main.includes(p.i))) return { err:'No gaps: the tiles have to join up.' };
  if (empty ? !fresh.has(MID) : !placed.some(({ i }) => (i % N && cells[i - 1]) || (i % N < N - 1 && cells[i + 1]) || cells[i - N] || cells[i + N]))
    return { err:empty ? 'The first word crosses the star.' : 'Join on to a word that’s already there.' };
  const runs = [main, ...placed.map(p => wordAt(b, p.i, 1 - dir))].filter(r => r.length > 1);
  if (!runs.length) return { err:'A word needs at least two letters.' };
  const words = runs.map(r => r.map(i => b[i].l).join('')), bad = dict && words.find(w => !dict.has(w));
  if (bad) return { err:`“${bad}” isn’t in the international dictionary.`, bad };
  let score = 0; const bingo = placed.length === RACK;
  for (const r of runs){ let s = 0, x = 1; for (const i of r){ const v = b[i].b ? 0 : VALUE[b[i].l], p = fresh.has(i) ? PREM[i] : 0; s += v*LM(p); x *= WM(p); } score += s*x; }
  return { words, score:score + (bingo ? BINGO : 0), runs, bingo }; }

/* ---------- every play a rack can make, best first ----------
   Along each line, words are grown out from the squares they could join on at, checking the words they'd make going the other way as they go. */
export function plays(cells, rack, dict){
  const E = dict.edges, out = [], cnt = new Int8Array(27), empty = cells.every(c => !c); for (const l of rack) cnt[l === '?' ? 0 : num(l)]++;
  const L = new Uint8Array(N), V = new Uint8Array(N), X = new Int32Array(N), S = new Int16Array(N), anchor = new Uint8Array(N), buf = new Uint8Array(N), blank = new Uint8Array(N), pre = [], preB = [];
  for (let dir = 0; dir < 2; dir++) for (let k = 0; k < N; k++){
    let any = false;
    for (let j = 0; j < N; j++){ const c = cells[at(dir, k, j)]; L[j] = c ? num(c.l) : 0; V[j] = c && !c.b ? VALUE[c.l] : 0; }
    for (let j = 0; j < N; j++){ X[j] = -1; S[j] = -1; anchor[j] = 0; if (L[j]) continue;
      let a = '', z = '', sum = 0; for (let q = k - 1; q >= 0; q--){ const c = cells[at(dir, q, j)]; if (!c) break; a = c.l + a; sum += c.b ? 0 : VALUE[c.l]; } for (let q = k + 1; q < N; q++){ const c = cells[at(dir, q, j)]; if (!c) break; z += c.l; sum += c.b ? 0 : VALUE[c.l]; }
      if (a || z){ let m = 0; for (let c = 1; c < 27; c++) if ((cnt[c] || cnt[0]) && dict.has(a + chr(c) + z)) m |= 1 << c; X[j] = m; S[j] = sum; }
      if (empty ? at(dir, k, j) === MID : a || z || (j && L[j - 1]) || (j < N - 1 && L[j + 1])) anchor[j] = any = true; }
    if (!any) continue;
    for (let a = 0, free = 0; a < N; a++){
      if (!anchor[a]){ free = L[a] ? 0 : free + 1; continue; }
      let used = 0;
      const record = (s, e) => {                             // s up to e is a word, with `used` new tiles in it
        if (dir && used === 1){ for (let j = s; j < e; j++) if (!L[j] && S[j] >= 0) return; }      // (one tile making two words comes up both ways round; keep the first)
        let sum = 0, x = 1, cross = 0, word = ''; const placed = [];
        for (let j = s; j < e; j++){ if (L[j]){ sum += V[j]; word += chr(L[j]); continue; }
          const i = at(dir, k, j), p = PREM[i], v = (blank[j] ? 0 : VAL[buf[j]])*LM(p); sum += v; x *= WM(p); if (S[j] >= 0) cross += (S[j] + v)*WM(p); word += chr(buf[j]); placed.push(blank[j] ? { i, l:chr(buf[j]), b:true } : { i, l:chr(buf[j]) }); }
        out.push({ placed, score:sum*x + cross + (used === RACK ? BINGO : 0), word }); };
      const right = (g, j, end, s) => {
        if (j < N && L[j]){ for (let e = g; e; e++){ const v = E[e]; if ((v & 31) === L[j]){ right(v >>> 7, j + 1, v & 32, s); return; } if (v & 64) return; } return; }
        if (end && j > a && used) record(s, j);
        if (j === N) return;
        for (let e = g; e; e++){ const v = E[e], c = v & 31;
          if (X[j] >> c & 1){ if (cnt[c]){ cnt[c]--; used++; buf[j] = c; blank[j] = 0; right(v >>> 7, j + 1, v & 32, s); used--; cnt[c]++; }
            if (cnt[0]){ cnt[0]--; used++; buf[j] = c; blank[j] = 1; right(v >>> 7, j + 1, v & 32, s); used--; cnt[0]++; } }
          if (v & 64) return; } };
      const left = (g, limit) => { const d = pre.length; for (let q = 0; q < d; q++){ buf[a - d + q] = pre[q]; blank[a - d + q] = preB[q]; } right(g, a, 0, a - d); if (!limit) return;
        for (let e = g; e; e++){ const v = E[e], c = v & 31;
          for (const b of [0, 1]) if (cnt[b ? 0 : c]){ cnt[b ? 0 : c]--; used++; pre.push(c); preB.push(b); left(v >>> 7, limit - 1); pre.pop(); preB.pop(); used--; cnt[b ? 0 : c]++; }
          if (v & 64) return; } };
      if (a && L[a - 1]){ let s = a; while (s && L[s - 1]) s--; let g = 1; for (let j = s; j < a && g; j++) for (let e = g;; e++){ const v = E[e]; if ((v & 31) === L[j]){ g = v >>> 7; break; } if (v & 64){ g = 0; break; } } if (g) right(g, a, 0, s); }
      else left(1, free);
      free = 0; } }
  return out.sort((p, q) => q.score - p.score); }
