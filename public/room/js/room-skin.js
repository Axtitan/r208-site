/* The site's look, put on the room: keycaps to draw on posters and doors, and the furniture's paint.
   The models carry their colours with them, so they are repainted here as they load. The crew are left alone. */
const G = {"R": "M34.15 36.85 36.46 33.59 58.41 33.59 58.41 41.52 66.25 41.52 59.26 51.72 53.22 51.72 63.61 66.52 52.77 66.52 43.83 52.00 43.83 66.52 34.15 66.52ZM43.83 41.52 58.27 41.52 51.52 51.72 43.83 51.72Z", "2": "M33.14 45.44C33.33 42.86 34.19 40.62 35.71 38.74C37.24 36.86 39.26 35.41 41.8 34.39C44.33 33.37 47.19 32.87 50.37 32.87C53.41 32.87 56.07 33.33 58.34 34.25C60.61 35.17 62.38 36.45 63.64 38.1C64.91 39.74 65.54 41.64 65.54 43.81C65.54 45.49 65.09 47.05 64.18 48.5C63.27 49.95 61.85 51.37 59.91 52.76C57.97 54.15 55.43 55.61 52.29 57.13L43.26 61.66L42.91 59.32H66.44V66.52H33.84V60.2L47.98 52.23C50.2 50.99 51.91 49.93 53.13 49.07C54.35 48.21 55.21 47.42 55.71 46.69C56.21 45.96 56.46 45.17 56.46 44.34C56.46 43.44 56.22 42.66 55.73 42C55.25 41.34 54.53 40.82 53.58 40.44C52.62 40.06 51.44 39.88 50.04 39.88C48.28 39.88 46.85 40.13 45.73 40.63C44.61 41.13 43.78 41.81 43.22 42.65C42.67 43.49 42.33 44.42 42.22 45.44H33.14Z", "0": "M50 67.24C46.26 67.24 43 66.53 40.23 65.1C37.46 63.67 35.31 61.67 33.79 59.09C32.27 56.51 31.51 53.5 31.51 50.06C31.51 46.61 32.27 43.6 33.79 41.02C35.31 38.44 37.46 36.44 40.23 35.01C43 33.58 46.26 32.87 50 32.87C53.74 32.87 57 33.58 59.76 35.01C62.53 36.44 64.67 38.44 66.19 41.02C67.71 43.59 68.47 46.6 68.47 50.05C68.47 53.5 67.71 56.51 66.19 59.09C64.67 61.67 62.53 63.67 59.76 65.1C57 66.53 53.74 67.24 50 67.24ZM50.02 59.85C52.98 59.85 55.28 58.99 56.93 57.28C58.57 55.56 59.39 53.16 59.39 50.05C59.39 46.93 58.57 44.52 56.93 42.82C55.28 41.11 52.98 40.26 50 40.26C47.05 40.26 44.74 41.11 43.08 42.82C41.42 44.52 40.6 46.93 40.6 50.04C40.6 53.15 41.42 55.57 43.08 57.28C44.74 58.99 47.05 59.85 50.02 59.85Z", "8": "M50.01 32.87C55.42 32.87 59.57 33.7 62.43 35.36C65.3 37.02 66.73 39.33 66.73 42.29C66.73 44.93 65.48 46.92 62.99 48.25C60.5 49.59 57.03 50.18 52.58 50.02V49.15C57.37 48.78 61.09 49.3 63.75 50.71C66.41 52.12 67.74 54.34 67.74 57.37C67.74 60.57 66.23 63.01 63.2 64.7C60.17 66.4 55.78 67.24 50.01 67.24C44.25 67.24 39.86 66.4 36.83 64.7C33.79 63.01 32.28 60.57 32.28 57.37C32.28 54.34 33.61 52.12 36.28 50.7C38.94 49.29 42.66 48.77 47.43 49.15V50.02C43 50.18 39.53 49.59 37.03 48.25C34.54 46.92 33.29 44.93 33.29 42.29C33.29 39.33 34.72 37.02 37.59 35.36C40.45 33.7 44.59 32.87 50.01 32.87ZM50.01 60.3C52.79 60.3 54.9 59.98 56.35 59.35C57.8 58.72 58.53 57.8 58.53 56.59C58.53 55.35 57.8 54.43 56.35 53.83C54.9 53.23 52.79 52.93 50.01 52.93C47.23 52.93 45.11 53.23 43.66 53.83C42.21 54.43 41.49 55.35 41.49 56.59C41.49 57.8 42.21 58.72 43.66 59.35C45.11 59.98 47.23 60.3 50.01 60.3ZM50.01 46.65C51.66 46.65 53.05 46.52 54.19 46.26C55.33 46.01 56.2 45.63 56.78 45.11C57.37 44.6 57.67 43.97 57.67 43.22C57.67 42.13 57.01 41.29 55.7 40.7C54.39 40.11 52.49 39.81 50.01 39.81C47.54 39.81 45.64 40.11 44.33 40.7C43.01 41.29 42.35 42.13 42.35 43.22C42.35 43.97 42.64 44.6 43.23 45.11C43.82 45.63 44.68 46.01 45.82 46.26C46.96 46.52 48.36 46.65 50.01 46.65Z"};
// a row of the logo's keys on a canvas: the 8 is the coral one. s is the width of one key
export function caps(g, x, y, s, text = 'R208', gap = .14){
  for (const c of text){ const p = G[c]; g.save(); g.translate(x, y); g.scale(s/100, s/100);
    g.fillStyle = c === '8' ? '#B8452A' : '#9AA7B8'; g.beginPath(); g.roundRect(0, 10, 100, 100, 20); g.fill();
    g.fillStyle = c === '8' ? '#FF7A59' : '#F5F6F7'; g.beginPath(); g.roundRect(0, 0, 100, 100, 20); g.fill();
    g.fillStyle = '#1F2933'; g.fill(new Path2D(p), 'evenodd'); g.restore(); x += s*(1 + gap); } }

const enc = c => c <= .0031308 ? c*12.92 : 1.055*c**(1/2.4) - .055, dec = c => c <= .04045 ? c/12.92 : ((c + .055)/1.055)**2.4;
function hsl(r, g, b){ const M = Math.max(r, g, b), m = Math.min(r, g, b), l = (M + m)/2, d = M - m; if (d < 1e-4) return [0, 0, l];
  const h = M === r ? ((g - b)/d + 6) % 6 : M === g ? (b - r)/d + 2 : (r - g)/d + 4; return [h*60, d/(1 - Math.abs(2*l - 1)), l]; }
function rgb(h, s, l){ const f = n => { const k = (n + h/30) % 12; return l - s*Math.min(l, 1 - l)*Math.max(-1, Math.min(k - 3, 9 - k, 1)); }; return [f(0), f(8), f(4)]; }
const cl = (v, a, b) => Math.min(b, Math.max(a, v));
const slate = l => [211, .2, l], coral = l => { l = cl(l, .42, .7); return [12, cl(.63 + (l - .44)*1.6, .6, 1), l]; }, white = l => [211, .16, cl(l, .8, .97)];
const KEEP = new Set(['pizza', 'pizzaLid', 'football', 'shoes', 'slidesA', 'slidesB']);

// one colour of one model: what it is now, and what it becomes
function paint(name, m, h, s, l){
  if (m === 'leaf' || KEEP.has(name)) return;
  const plant = name === 'floorplant' || name === 'shelf' || name === 'plantstand';
  if (name === 'counterbits') return h >= 58 && h < 80 && s > .5 && l > .5 ? white(.9) : undefined;      // the food and the tins keep their colours
  if (name.startsWith('curtain') && m === 'cloth') return [211, .22, cl(.62 + (l - .6)*.9, .4, .86)];
  if (name === 'gas') return s < .15 ? slate(l) : h > 80 ? coral(l*1.25) : white(.9);
  if (name === 'bag') return slate(l*1.1 + .08);
  if (m === 'wood') return [29, s*.6, cl(l*1.13, 0, .8)];
  if (s < .13) return [211, .13, l];                                                  // greys lean to slate
  if (l > .78 && h > 15 && h < 75 && s < .75) return [211, .12, l];                    // creams go white
  if (h >= 58 && h < 78) return plant ? undefined : name === 'bunkB' ? white(l*1.3) : coral(l*1.05);   // the old lime
  if (h >= 78 && h < 190) return plant ? undefined : slate(l);                         // green paint
  if (h >= 190 && h < 325) return slate(l);                                            // blues and violets
  if (h >= 325 || h < 9) return coral(.4 + l*.6);                                      // reds
  if (h < 21) return plant ? slate(l*.95) : coral(l*1.05);                             // terracotta
  if (h >= 36) return white(l + .22);                                                  // brass
  return [29, s*.6, cl(l*1.13, 0, .8)];                                                // painted wood
}
export function recolour(name, m, attr){
  const a = attr.array, n = attr.itemSize, max = a instanceof Uint8Array ? 255 : a instanceof Uint16Array ? 65535 : 1, seen = new Map();
  for (let i = 0; i < a.length; i += n){ const k = a[i] + ',' + a[i + 1] + ',' + a[i + 2]; let q = seen.get(k);
    if (!q){ const c = [a[i], a[i + 1], a[i + 2]].map(v => enc((v/max)**2)), t = paint(name, m, ...hsl(...c));   // (stored as square roots)
      q = t ? rgb(...t).map(v => Math.sqrt(dec(cl(v, 0, 1)))*max) : [a[i], a[i + 1], a[i + 2]]; if (max > 1) q = q.map(Math.round); seen.set(k, q); }
    a[i] = q[0]; a[i + 1] = q[1]; a[i + 2] = q[2]; }
}
