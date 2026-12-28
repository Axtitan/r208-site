"""stage 3: mix the light passes into day and night, clean them up, and pack the models. python assemble.py   (no Blender needed)"""
import pickle, gzip, sys, os, math
from shell import *
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); C_ = HERE + '/cache/'; OUT = os.path.join(HERE, '../../public/assets/models/'); os.makedirs(OUT, exist_ok=True)
K = pickle.load(open(C_ + 'kit.pkl', 'rb')); S = pickle.load(open(C_ + 'slots_A.pkl', 'rb')); L = {k: np.load(C_ + f'pass_{k}.npy').astype(float) for k in 'ABCD'}
fl = next(s for s in S if s[0] == ('shell', 'floor')); norm = {k: L[k][fl[1]:fl[2]].mean() for k in 'ABCD'}
lum = lambda c: c@V(.3, .55, .15)
# how strong each pass is (1 = as bright as the open floor under the soft light), and its colour
MIX = {'day': (('A', .30, (1.0, .985, .96)), ('B', .16, (.86, .96, 1.10)), ('D', .11, (1.16, 1.0, .80))),
       'night': (('A', .042, (.62, .80, 1.55)), ('B', .06, (.50, .74, 1.7)), ('C', .085, (1.40, .95, .50)))}
SCALE = 1.6                                      # what 1.0 in the stored light means (room-kit.js multiplies it back)
def desat(c, k): return lum(c)[..., None]*(1 - k) + c*k # a little less of the walls' own orange in the bounce
mix = {t: sum(desat(L[p], .5)/norm[p]*w*V(*c) for p, w, c in m) for t, m in MIX.items()}
def nice(c, lo):                                 # nothing falls to black, and hot spots by the windows roll off
    l = lum(c)[..., None]; k = lo + (1 - lo)*l; h = np.maximum(k - 1.0, 0); k = np.minimum(k, 1.0) + .45*(1 - np.exp(-h/.45)); return c/np.maximum(l, 1e-4)*k*(l > 1e-4) + (l <= 1e-4)*lo
def blur(im, m, s):                              # gaussian that ignores texels hidden under something
    r = int(3*s + .5); w = np.exp(-np.arange(-r, r + 1)**2/(2*s*s)); a, b = im*m[..., None], m.astype(float)
    for ax in (0, 1):
        pa = [(r, r) if i == ax else (0, 0) for i in range(3)]; a = sum(wi*np.take(np.pad(a, pa, 'edge'), np.arange(im.shape[ax]) + i, ax) for i, wi in enumerate(w)); b = sum(wi*np.take(np.pad(b, pa[:2], 'edge'), np.arange(im.shape[ax]) + i, ax) for i, wi in enumerate(w))
    return a, b
def calm(im, m, s):                              # average with neighbours that are about as bright (compared on a pre-smoothed copy)
    a, b = blur(im, m, 1.6); g = lum(a/np.maximum(b, 1e-6)[..., None]); g = np.log(np.maximum(g, 1e-5)); r = int(min(2.2*s, 11)); out, tot = np.zeros_like(im), np.zeros(im.shape[:2]); P = lambda x, i, j: np.take(np.take(x, np.clip(np.arange(x.shape[0]) + i, 0, x.shape[0] - 1), 0), np.clip(np.arange(x.shape[1]) + j, 0, x.shape[1] - 1), 1)
    for i in range(-r, r + 1):
        for j in range(-r, r + 1):
            w = math.exp(-(i*i + j*j)/(2*s*s))*np.exp(-((P(g, i, j) - g)/.16)**2)*P(m, i, j); out += P(im, i, j)*w[..., None]; tot += w
    return np.where((tot > 1e-3)[..., None], out/np.maximum(tot, 1e-6)[..., None], im)
sh = {'floor': (nx, nz), 'ceil': (nx, nz), 'N': (nx, ny), 'S': (nx, ny), 'W': (nz, ny), 'E': (nz, ny)}; atlas = {t: np.zeros((AH, AW, 3)) for t in MIX}
for key, a, b in S:
    if not key or key[0] != 'shell': continue
    x, y, w, h = ATLAS[key[1]]; dim = sh[key[1]]; ref = lum(L['A'][a:b]).reshape(dim); m = ref > .035*np.median(ref)
    for t in MIX:
        im = mix[t][a:b].reshape(*dim, 3); im = calm(im, m, {'floor': 2.2, 'ceil': 7}.get(key[1], 2.4)); p, q = blur(im, m, .8); far, fq = blur(im, m, 5); out = np.where((q > .12)[..., None], p/np.maximum(q, 1e-6)[..., None], far/np.maximum(fq, 1e-6)[..., None]); atlas[t][y:y + h, x:x + w] = np.nan_to_num(nice(out, .09 if t == 'day' else .025)).transpose(1, 0, 2)
r = np.random.default_rng(1); sizes = []
for t in MIX: im = np.sqrt(np.clip(atlas[t]/SCALE, 0, 1))*255; Image.fromarray(np.clip(im + r.random(im.shape) - .5, 0, 255).round().astype(np.uint8)).save(OUT + f'room-{t}.webp', quality=94, method=6); sizes.append(os.path.getsize(OUT + f'room-{t}.webp'))
def settle(P, N, F, v, n):                       # even out the noise between neighbours that face the same way
    e = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); e = np.concatenate([e, e[:, ::-1]]); e = e[(N[e[:, 0]]*N[e[:, 1]]).sum(1) > .8]; w = 1/(1 + (np.linalg.norm(P[e[:, 0]] - P[e[:, 1]], axis=1)/.05)**2)
    for _ in range(n):
        s, c = np.zeros_like(v), np.zeros(len(v)); np.add.at(s, e[:, 0], v[e[:, 1]]*w[:, None]); np.add.at(c, e[:, 0], w); v = (v + s)/(1 + c)[:, None]
    return v
where = {}
for key, a, b in S:
    if key and key[0] != 'shell': where.setdefault(key[:2], []).append((a, b))
M = np.load(C_ + 'pass_M.npy').astype(float); SM = {k: (a, b) for k, a, b in pickle.load(open(C_ + 'slots_M.pkl', 'rb')) if k}; nodes = {}
for name, (g, pl, kind) in K.items():
    nodes[name] = {}
    for m, p in g.items():
        q = Part(p[0], p[1], p[2], p[3], p[4], m); q.N = p[1]
        if kind == 'static':
            for t in MIX: v = np.mean([mix[t][a:b] for a, b in where[(name, m)]], 0); v = nice(settle(p[0], p[1], p[2], v, 3), .11 if t == 'day' else .035); setattr(q, t, v/SCALE)
        else: a, b = SM[(name, m)]; v = settle(p[0], p[1], p[2], M[a:b], 2); v = lum(v)[:, None]*.6 + v*.4; q.day = np.clip(.22 + .95*v, 0, 1)
        nodes[name][m] = q
X = {'lightmap': {'w': AW, 'h': AH, 'nx': nx, 'ny': ny, 'nz': nz}}; n = write_glb(C_ + 'kit.glb', nodes, X) # (open this one to look at the models)
write_glb(C_ + 'kit.pack', nodes, {**X, 'packed': 1}, packed=True); z = gzip.compress(open(C_ + 'kit.pack', 'rb').read(), 9, mtime=0); open(OUT + 'room-kit.bin', 'wb').write(z)
f = atlas['day'][:nz, :nx]; c = atlas['day'][:nz, nx:2*nx]; print(f'kit {n/1e6:.2f} MB, packed {len(z)/1e6:.2f} MB, lightmaps {sizes}, day floor {f.mean((0,1)).round(2)} ceiling {c.mean((0,1)).round(2)} | night floor {atlas["night"][:nz,:nx].mean((0,1)).round(2)}', norm)
