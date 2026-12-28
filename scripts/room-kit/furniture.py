from lib import *
import os
HERE = os.path.dirname(os.path.abspath(__file__))
TEAK, TEAKD, PINE, WALN = 0xcf8a50, 0xb06a38, 0xdca066, 0x7a4c2c
IRON, STEEL, BLACK, WHITE, CREAM, LIME, GOLD, RED = 0x3a3e46, 0xb4b8bd, 0x222225, 0xf3eee4, 0xe9e0d2, 0xd6ff4b, 0xd9aa45, 0xa8262f

def renorm(ps, k=60):                            # smooth normals again after bending a rounded box
    P = np.concatenate([p.P for p in ps]); o = np.cumsum([0] + [len(p.P) for p in ps]); F = np.concatenate([p.F + a for p, a in zip(ps, o)]); key = np.round(P/2e-5).astype(np.int64); _, inv = np.unique(key, axis=0, return_inverse=True); inv = inv.ravel()
    n = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); N = np.zeros((inv.max() + 1, 3))
    for j in range(3): np.add.at(N, inv[F[:, j]], n)
    N = unit(N)[inv]
    for p, a in zip(ps, o): p.N = N[a:a + len(p.P)]
    return ps
def bend(ps, fn): [setattr(p, 'P', fn(p.P)) for p in ps]; return renorm(ps)
def loop_rect(w, d, r, y, n=5):                  # a rounded rectangle in plan, as a closed path
    out = []
    for sx, sz, a0 in ((1, 1, 0), (-1, 1, 1), (-1, -1, 2), (1, -1, 3)):
        for t in np.linspace(0, math.pi/2, n): a = a0*math.pi/2 + t; out.append((sx*(w/2 - r) + r*math.cos(a), y, sz*(d/2 - r) + r*math.sin(a)))
    return np.array(out)
def slab(outline, y0, y1, r=.004, col=WHITE, mat='paint'):   # an outline (n,2 as x,z) given thickness, with a softened edge
    o = np.array(outline, float); c = o.mean(0); k = lambda s: c + (o - c)*(1 - s/np.linalg.norm(o - c, axis=1).mean()); R = [np.stack([q[:, 0], np.full(len(q), y), q[:, 1]], -1) for q, y in ((k(r), y0), (o, y0 + r), (o, y1 - r), (k(r), y1))]; return loft(R, col, mat)

# ---------- cloth, solved once and kept ----------
CACHE = os.path.join(HERE, 'cache'); os.makedirs(CACHE, exist_ok=True)
def cached(name, fn):
    f = os.path.join(CACHE, name + '.npy')
    if os.path.exists(f): return np.load(f)
    a = fn(); np.save(f, a); return a
def twosheet(w, d, nu, nv):                      # two grids joined round the edge: a pillow case, flat
    u, v = np.meshgrid(np.linspace(-1, 1, nu), np.linspace(-1, 1, nv), indexing='ij'); T = np.stack([u*w/2, 0*u + .004, v*d/2], -1).reshape(-1, 3); B = T.copy(); B[:, 1] = -.004; n = nu*nv; q = quads(nu, nv); e = np.zeros((nu, nv), bool); e[[0, -1]] = 1; e[:, [0, -1]] = 1; e = e.ravel()
    ix = np.where(e, np.arange(n), np.arange(n) + n); P = np.concatenate([T, B]); P[:n][e, 1] = 0; F = np.concatenate([q, ix[q][:, ::-1]]); used = np.unique(F); m = np.zeros(2*n, int); m[used] = np.arange(len(used)); return P[used], m[F]
def soft(P, F, col, mat='cloth', n=1): P = relax(P, F, n, .4); t = np.concatenate([F[:, [0, 1, 2]], F[:, [0, 2, 3]]]); return Part(P, vnormals(P, F), t, col, None, mat)
def pillow(col=0xf4f0e8):
    P, F = twosheet(.5, .3, 26, 16); Q = cached('pillow', lambda: cloth(P, F, frames=45, pressure=5, gravity=0, stiff=12, bend=.05, shrink=-.02, mass=.2)); Q = Q - Q.mean(0); Q[:, 1] *= .075/np.ptp(Q[:, 1])
    if np.sum((Q[F[0, 1]] - Q[F[0, 0]])*0) != 0: pass
    p = soft(Q, F, col, 'paint'); c = p.P.mean(0)
    if ((p.P - c)*p.N).sum() < 0: p.N = -p.N; p.F = p.F[:, ::-1]
    return G(p)
def sheet(P, nu, nv, rowcol, thick=.007):        # a cloth grid as crisp colour bands along its rows, with a hem
    N = vnormals(P, quads(nu, nv)).reshape(nu, nv, 3)
    if N[..., 1].mean() < 0: N = -N
    P = P.reshape(nu, nv, 3); out = Group(); i = 0
    while i < nu - 1:
        j = i + 1
        while j < nu - 1 and rowcol(j/(nu - 1)) == rowcol(i/(nu - 1)): j += 1
        out.add(Part(P[i:j + 1], N[i:j + 1], grid_faces(j + 1 - i, nv, flip=(np.cross(P[1, 0] - P[0, 0], P[0, 1] - P[0, 0])@N[0, 0]) < 0), rowcol(i/(nu - 1)), None, 'cloth')); i = j
    return out
def stripes(base, line): return lambda u: line if .10 < u < .15 or .19 < u < .24 else base

def noise2(x, y, seed=0, oct=3):                  # smooth value noise, -1..1
    r = np.random.default_rng(seed); out = 0; amp = 1; tot = 0
    for o in range(oct):
        g = r.random((64, 64))*2 - 1; i, j = np.floor(x).astype(int), np.floor(y).astype(int); u, v = x - i, y - j; u, v = u*u*(3 - 2*u), v*v*(3 - 2*v); q = lambda a, b: g[a % 64, b % 64]
        out = out + amp*((q(i, j)*(1 - u) + q(i + 1, j)*u)*(1 - v) + (q(i, j + 1)*(1 - u) + q(i + 1, j + 1)*u)*v); tot += amp; amp *= .5; x, y = x*2.03 + 7.1, y*2.03 + 3.7
    return out/tot
def ridges(x, y, seed=0): return 1 - np.abs(noise2(x + .7*noise2(x*.6, y*.6, seed + 9, 1), y, seed, 2))*2.2 # long soft creases
def laid(z0, z1, top, over=.17, half=.402, hm=None, nu=40, seed=1, rip=.006, side=(1, 1), skew=0):
    """a blanket lying over a bed: flat across, rounding over both sides, following hm(x, z) where something is under it"""
    dn = over; L = half + dn; nv = 41; s = np.linspace(-L*side[0] if side[0] else -half + .03, L*side[1] if side[1] else half - .03, nv); u = np.linspace(0, 1, nu); S_, U = np.meshgrid(s, u, indexing='xy'); Z = z0 + (z1 - z0)*U + skew*S_; r = .03; flat = half - r*.4; ov = np.clip(np.abs(S_) - flat, 0, None); arc = r*math.pi/2
    X = np.sign(S_)*(np.minimum(np.abs(S_), flat) + r*np.sin(np.clip(ov/r, 0, math.pi/2))); Y = top - r*(1 - np.cos(np.clip(ov/r, 0, math.pi/2))) - np.clip(ov - arc, 0, None); hang = np.clip(ov - arc, 0, None)/max(dn, 1e-6)
    if hm is not None: Y = Y + hm(X, Z)*(1 - np.clip(ov/arc, 0, 1))
    X = X + np.sign(S_)*(.006 + .014*hang*np.sin(Z*23 + seed + 2*np.sin(Z*9)) + .012*hang); Y = Y + .008 + rip*(ridges(X*3.2 + seed, Z*2.1, seed)*.9 + .5*np.sin(Z*9 + X*3 + seed))*(1 - np.clip(ov/arc, 0, 1)); e = np.minimum(U, 1 - U)*(z1 - z0); Y = Y - .006*np.exp(-e/.012)
    return np.stack([X, Y, Z], -1)
def under(Pb, zmin, top, r=.045):                # height map of a posed body lying on the bed
    q = Pb[(Pb[:, 2] > zmin) & (Pb[:, 1] > top - .02)]; g = 64; xs = np.linspace(-.5, .5, g); zs = np.linspace(zmin - .1, .95, 100); X, Z = np.meshgrid(xs, zs, indexing='ij'); H = np.zeros_like(X)
    for p in q[::2]: d = (X - p[0])**2 + (Z - p[2])**2; H = np.maximum(H, (p[1] - top + .012)*np.clip(1.25 - d/r**2, 0, 1)**.5)
    H0 = H.copy()
    for _ in range(9): K = (np.roll(H, 1, 0) + np.roll(H, -1, 0) + np.roll(H, 1, 1) + np.roll(H, -1, 1))/4; H = np.maximum(H*.98, K*.92 + H*.08)
    top_ = np.max([np.roll(np.roll(H0, i, 0), j, 1) for i in (-1, 0, 1) for j in (-1, 0, 1)], 0); H = np.maximum(H, top_)
    for _ in range(3): H = (H + np.roll(H, 1, 0) + np.roll(H, -1, 0) + np.roll(H, 1, 1) + np.roll(H, -1, 1))/5
    H = np.maximum(H, H0 + .006*(H0 > .01))
    def f(x, z): a = np.clip((x + .5)*(g - 1), 0, g - 1.001); b = np.clip((z - zs[0])/(zs[-1] - zs[0])*99, 0, 98.999); i, j = a.astype(int), b.astype(int); u, v = a - i, b - j; return (H[i, j]*(1 - u) + H[i + 1, j]*u)*(1 - v) + (H[i, j + 1]*(1 - u) + H[i + 1, j + 1]*u)*v
    return f
def blanketed(P, base, line, bands=((.1, .15), (.19, .24)), fold=.0):
    nu, nv = P.shape[:2]; N = grid_normals(P); N = N if N[..., 1].mean() > 0 else -N; u = np.linspace(0, 1, nu); g = Group(); cut = sorted({0, nu - 1} | {int(round(x*(nu - 1))) for b in bands for x in b})
    for i, j in zip(cut, cut[1:]): m = (u[i] + u[j])/2; c = line if any(a < m < b for a, b in bands) else base; g.add(Part(P[i:j + 1], N[i:j + 1], grid_faces(j + 1 - i, nv), c, None, 'cloth'))
    rim = np.concatenate([P[0], P[1:, -1], P[-1, ::-1][1:], P[::-1, 0][1:-1]]); g.add(tube(rim - V(0, .003, 0), .0052, 5, tint(base, .88), closed=True)); return g
def heap(rx, rz, h, col, seed, sleeves=(), nr=15, na=44):
    """a dropped shirt: a low mound with creases running out from the middle, its edge lying on the floor"""
    a = np.linspace(0, 2*math.pi, na + 1); r = np.linspace(0, 1, nr)**.85; R, A = np.meshgrid(r, a, indexing='ij'); q = np.random.default_rng(seed); ph = q.random(5)*6.3; e = 1 + .16*np.sin(2*A + ph[0]) + .1*np.sin(3*A + ph[1]) + .06*np.sin(5*A + ph[2]) + .035*np.sin(9*A + ph[3]); x, z = rx*R*e*np.sin(A), rz*R*e*np.cos(A); f = ridges(x*9 + ph[0], z*9 + ph[1], seed); f[:, -1] = f[:, 0]
    fl = np.sin(7*A + ph[4] + 2.2*R)*R*(1 - R**3); y = h*(1 - R**2.4)**.75*(.72 + .34*f) + h*.16*fl + .006 + .006*(1 - R); P = np.stack([x, y, z], -1); N = grid_normals(np.concatenate([P[:, -2:-1], P, P[:, 1:2]], 1))[:, 1:-1]; N = N if N[..., 1].mean() > 0 else -N; N[0] = [0, 1, 0]; g = G(Part(P, N, grid_faces(nr, na + 1), col, None, 'cloth'), tube(P[-1, :-1] + V(0, .001, 0), .0055, 5, tint(col, .86), closed=True))
    for pts, w in sleeves: c = spline(pts, 12); g.add(tube(c, np.linspace(w, w*.8, 12)*(1 + .12*np.sin(np.arange(12)*2.1)), 9, col, flat=.55, up=(0, 1, 0)), tube(c[-2:] + V(0, 0, 0), w*.86, 9, tint(col, .82), flat=.55, up=(0, 1, 0)))
    return g

# ---------- beds ----------
def bunk(which):
    g = Group(); L, W = 1.72, .88; hw, hl = W/2 - .03, L/2 - .03; T = [.445, 1.505]
    for s in (-1, 1):
        z = s*hl; g.add(tube(fillet([(-hw, 0, z), (-hw, 1.86, z), (hw, 1.86, z), (hw, 0, z)], .1, 6), .02, 10, IRON))
        for x in (-hw, hw): g.add(lathe([(.0, 0), (.027, 0), (.027, .03), (.021, .036)], 10, BLACK).at(x, 0, z))
        for y0, y1 in ((.33, .72), (1.39, 1.86)):
            if y1 < 1: g.add(bar((-hw, y1, z), (hw, y1, z), .015, IRON))
            for i in range(1, 6): x = -hw + i*2*hw/6; g.add(bar((x, y0, z), (x, y1, z), .0075, IRON, 6))
            g.add(bar((-hw, y0 + .24, z), (hw, y0 + .24, z), .0075, IRON, 6))
    for y in (.3, 1.36):
        for s in (-1, 1): g.add(rbox(.022, .045, 2*hl, .004, IRON).at(s*hw, y, 0), rbox(2*hw, .045, .022, .004, IRON).at(0, y, s*hl))
        for i in range(9): g.add(rbox(W - .09, .014, .062, .003, PINE, 'wood', grain=0).at(0, y + .015, -L/2 + .12 + i*(L - .24)/8))
    g.add(tube(fillet([(hw, 1.36, -hl + .03), (hw, 1.66, -hl + .03), (hw, 1.66, L*.2), (hw, 1.36, L*.2)], .08, 5), .012, 8, IRON))
    for i in range(1, 6): z = lerp(-hl + .03, L*.2, i/6); g.add(bar((hw, 1.37, z), (hw, 1.66, z), .0065, IRON, 6))
    x, zc = W/2 + .045, L/2 - .3
    for s in (-1, 1): g.add(tube(fillet([(x, .0, zc + s*.15), (x, 1.72, zc + s*.15), (hw - .02, 1.72, zc + s*.15), (hw - .02, 1.6, zc + s*.15)], .05, 5), .013, 8, IRON), lathe([(0, 0), (.018, 0), (.018, .022), (.013, .026)], 8, BLACK).at(x, 0, zc + s*.15))
    for i in range(5): g.add(rbox(.042, .014, .3, .004, IRON).at(x, .34 + i*.27, zc), rbox(.03, .004, .25, .001, 0x5a606b).at(x, .349 + i*.27, zc))
    sheet_ = 0xe9e2d6 if which == 'A' else 0xd9e0e4
    for k, top in enumerate(T):
        dents = {('A', 0): [(.2, -.1, .17, .2, .03)], ('B', 0): [(.02, -.4, .2, .28, .016), (.02, .1, .16, .3, .012)], ('A', 1): [(0, -.2, .2, .4, .014)]}.get((which, k), [])
        m = rbox(W - .08, .12, L - .08, .034, sheet_, div=.085, seg=4).at(0, top - .06, 0)
        def sag(P):
            y = P[:, 1].copy(); f = smooth(top - .1, top - .02, y)
            for dx, dz, rx, rz, d in dents: e = np.exp(-((P[:, 0] - dx)/rx)**2 - ((P[:, 2] - dz)/rz)**2); y -= f*d*e
            y += f*.0025*np.sin(P[:, 0]*21 + 3*np.sin(P[:, 2]*7))*np.sin(P[:, 2]*16); return np.stack([P[:, 0], y, P[:, 2]], 1)
        g.add(bend(m, sag))
        for y in (top - .018, top - .102): g.add(tube(loop_rect(W - .076, L - .076, .036, y), .0035, 5, tint(sheet_, .82), closed=True))
        pc = 0xf4f0e8 if (which, k) != ('B', 1) else 0xe7c873
        g.add(pillow(pc).rot(.1, (.05, -.08)[k], .02).at(0, top + .035, -L/2 + .22))
    return g
def bedding():
    out = {}; Pb, _ = body(HERE + '/bodies/body_sleeper.bin'); Pb = Pb - V(-2.5, 0, -1.65); hm = under(Pb, -.02, 1.505); L = ((.06, .1), (.13, .17))
    out['A'] = blanketed(laid(.0, .8, 1.505, .16, hm=hm, nu=52, seed=2), 0x2f4685, 0xf1ece0, L); out['A'].add(blanketed(laid(.3, .8, .445, .15, nu=36, seed=5, rip=.009, skew=.07), 0x8e2c3a, 0xf1ece0, ((.1, .17), (.22, .29))))
    out['B'] = blanketed(laid(-.2, .79, 1.505, .16, nu=44, seed=9), 0x5b4a72, 0xe7c873, L).add(folded(.62, .3, 4, 0x3a6350, 0xf1ece0).rot(0, math.pi/2 + .04, 0).at(0, .447, .6)); return out
def folded(w, d, n, col, band=None, t=.02):      # a neatly folded blanket or towel: one sheet running back and forth
    pts = []
    for i in range(n):
        y = t*(i + .5); xs = np.linspace(-1, 1, 9)*(d/2 - t*.5); xs = xs if i % 2 == 0 else xs[::-1]; pts += [(x, y + .0015*math.sin(x*30 + i)) for x in xs]
        if i < n - 1: s = 1 if i % 2 == 0 else -1; pts += [(s*(d/2 - t*.5 + t*.5*math.sin(a)), y + t*.5 - t*.5*math.cos(a)) for a in np.linspace(0, math.pi, 6)[1:-1]]
    c = np.array(pts); T = unit(np.gradient(c, axis=0)); n2 = np.stack([-T[:, 1], T[:, 0]], 1); h = t*.47; ring = np.concatenate([c + n2*h, (c - n2*h)[::-1]]); xs = [-w/2 + .004, -w/2 + .012] + ([-w*.32, -w*.32, -w*.27, -w*.27, -w*.23, -w*.23, -w*.18, -w*.18] if band else []) + [0, w/2 - .012, w/2 - .004]; ks = [.55, 1] + [1]*(len(xs) - 4) + [1, .55]; mid = np.concatenate([c, c[::-1]])
    R = np.array([np.stack([np.full(len(ring), x), (mid + (ring - mid)*k)[:, 1], (mid + (ring - mid)*k)[:, 0]], -1) for x, k in zip(xs, ks)]); g = loft(R, col, 'paint', caps=False); s = g[0]
    if band: m = len(ring) + 1; r = np.repeat(np.arange(len(xs)), m); s.C[(r == 3) | (r == 4) | (r == 7) | (r == 8)] = srgb(band)
    m = len(c); a = np.arange(m - 1)
    for e, sg in ((0, -1), (-1, 1)): q = R[e]; f = np.concatenate([np.stack([a, a + 1, 2*m - 2 - a], 1), np.stack([a, 2*m - 2 - a, 2*m - 1 - a], 1)]); nn = np.cross(q[f[0, 1]] - q[f[0, 0]], q[f[0, 2]] - q[f[0, 0]])[0]; g.add(Part(q, np.tile([sg, 0, 0], (2*m, 1)), f if nn*sg > 0 else f[:, ::-1], col))
    return g
def tub(w, d, col, h=.19):
    r = lambda k, y: loop_rect(w*k, d*k, .035, y, 4); g = loft([r(.86, .0), r(.88, .006), r(.97, h - .03), r(1, h - .028), r(1, h - .014)], col, caps=False); g.add(loft([r(1.03, h - .014), r(1.04, h - .008), r(1.03, h + .006), r(.93, h + .01), r(.9, h + .004)], tint(col, .82)))
    for s in (-1, 1):
        g.add(rbox(.07, .045, .012, .004, tint(col, .7)).at(0, h - .012, s*d*.52))
        for i in (-1, 0, 1): g.add(rbox(.006, h - .06, .004, .001, tint(col, .9)).at(i*w*.24, h*.45, s*d*.468))
    return g
def backpack(col, h=.38):
    c, d = srgb(col), tint(col, .62); w, t = .15, .085
    def sag(P): y = (P[..., 1] + h/2)/h; k = 1 + .07*np.sin(math.pi*np.clip(y, 0, 1))**.7 - .16*smooth(.7, 1, y); return np.stack([P[..., 0]*k, P[..., 1], P[..., 2]*k*(1.12 - .3*y) + .004*np.sin(P[..., 0]*50 + P[..., 1]*20)], -1)
    g = G(blob(w, h/2, t, 24, 14, .5, .42, c, fn=sag).at(0, h/2, 0)); f = blob(.112, .088, .034, 20, 10, .5, .45, tint(col, .9), fn=lambda P: P).at(0, .125, .088); g.add(f)
    arch = [(math.cos(a)*.118, .205 + math.sin(a)*.125, .083 - .024*math.sin(a)) for a in np.linspace(-.35, math.pi + .35, 18)]; g.add(tube(arch, .0035, 5, d), tube([(-.095, .175, .114), (0, .19, .123), (.095, .175, .114)], .003, 5, d), bar((.1, .172, .115), (.112, .145, .118), .003, STEEL, 5))
    g.add(tube(spline([(-.035, h - .012, -.02), (-.03, h + .035, -.02), (.03, h + .035, -.02), (.035, h - .012, -.02)], 10), .007, 6, d))
    for s in (-1, 1): g.add(tube(spline([(s*.05, h - .04, -.07), (s*.075, h - .09, -.125), (s*.085, h*.45, -.135), (s*.09, .09, -.1), (s*.085, .03, -.07)], 16), .02, 6, d, flat=.35, up=(0, 0, 1)))
    g.add(lathe([(0, 0), (.026, 0), (.027, .1), (.02, .115), (.02, .13), (0, .132)], 12, 0x8fb8c9).at(.17, .02, 0), blob(.04, .06, .05, 10, 6, .6, .6, d).at(.15, .06, 0)); return g
def suitcase(w=.5, h=.22, d=.36, col=0x43586f):
    g = rbox(w, h, d, .035, col, seg=4, div=.2)
    for i in range(5): z = -d*.34 + i*d*.17; g.add(rbox(w + .006, h*.8, .016, .003, tint(col, 1.18)).at(0, 0, z))
    g.add(tube(loop_rect(w + .008, d*.02 + .02, .008, 0, 2)*V(1, 0, 0) + V(0, 0, 0), .001, 4, BLACK)) if False else None
    g.add(tube(spline([(-.06, h/2, .02), (-.05, h/2 + .03, .02), (.05, h/2 + .03, .02), (.06, h/2, .02)], 10), .008, 6, BLACK))
    for x in (-1, 1): g.add(rbox(.03, .03, .012, .003, STEEL).at(x*w*.3, .0, d/2 + .003))
    return g.at(0, h/2, 0)

# ---------- storage ----------
def wardrobe(w=.92, h=1.95, d=.55):
    g = Group(); g.add(rbox(w, h - .07, d - .022, .006, TEAK, 'wood', div=.2, grain=1).at(0, (h - .07)/2 + .06, -.011), rbox(w - .05, .06, d - .06, .004, WALN, 'wood').at(0, .03, -.01), rbox(w + .05, .03, d + .04, .008, TEAKD, 'wood').at(0, h + .012, .005), rbox(w + .02, .018, d + .015, .004, TEAK, 'wood').at(0, h - .01, .003))
    fz = d/2 - .022
    for i in (-1, 1):
        for y0, y1, hy in ((.075, .77*h, .52*h), (.77*h + .008, h - .025, .815*h)):
            dw, dh, cx, cy = w/2 - .008, y1 - y0, i*w/4, (y0 + y1)/2; st = .055; g.add(rbox(dw - .02, dh - .02, .01, .001, tint(TEAK, .93), 'wood', div=.16, grain=1).at(cx, cy, fz + .006))
            for s in (-1, 1): g.add(rbox(st, dh, .02, .004, TEAK, 'wood', div=.25, grain=1).at(cx + s*(dw/2 - st/2), cy, fz + .012), rbox(dw - 2*st, st, .019, .004, TEAK, 'wood', div=.2, grain=0).at(cx, cy + s*(dh/2 - st/2), fz + .012))
            hx = -i*(.028) if True else 0; hx = i*.028; L = .13 if dh > .6 else .07; g.add(tube(fillet([(hx, hy - L/2, fz + .02), (hx, hy - L/2, fz + .045), (hx, hy + L/2, fz + .045), (hx, hy + L/2, fz + .02)], .012, 3), .0055, 7, 0x4a4038))
    return g
SPINE = [0x35588f, 0x8e3138, 0xdccfae, 0x3b7049, 0x2b2c30, 0xc07a40, 0x76569f, 0xd2ab35, 0xece6da, 0x44788a, 0xd8613c, 0x5a86a8]
def book(t, h, d, col, lying=False):             # spine toward +z, standing on y=0, thickness along x
    c = srgb(col); g = Group(); b = .0022; pr = [(-t/2, -d/2), (-t/2, d/2 - t*.15), (-t*.3, d/2 + t*.06), (0, d/2 + t*.13), (t*.3, d/2 + t*.06), (t/2, d/2 - t*.15), (t/2, -d/2)]
    q = np.array(pr); R = np.array([[(x, y, z) for x, z in q] for y in (0, h)]); s = surf(R, c, flip=True); s.N[:] = np.tile(unit(np.array([(-1, 0, 0), (-1, 0, .1), (-.5, 0, .85), (0, 0, 1), (.5, 0, .85), (1, 0, .1), (1, 0, 0)])), (2, 1)); g.add(s)
    g.add(rbox(t - 2*b, h - .008, d - .008, .001, 0xf0e8d2, div=1).at(0, h/2, -.003))
    for y in (.003, h - .003): p = Part([(x, y, z) for x, z in q], np.tile([0, 1 if y > h/2 else -1, 0], (7, 1)), [[0, 1, 5], [0, 5, 6], [1, 2, 3], [1, 3, 5], [3, 4, 5]], tint(col, .85)); p.F = p.F if (np.cross(p.P[1] - p.P[0], p.P[5] - p.P[0])[1] > 0) == (y > h/2) else p.F[:, ::-1]; g.add(p)
    lum = c.mean(); ink = 0xe9c766 if lum < .55 else 0x3a3330; f = lambda y, hh, k: surf(np.array([[(x*k, yy, d/2 + t*(.13 - .3*abs(x/t)**1.5) + .0008) for x in np.linspace(-t*.34, t*.34, 4)] for yy in (y, y + hh)]), srgb(ink), N=np.tile(V(0, 0, 1), (2, 4, 1)))
    if t > .02: q1 = f(h*.66, h*.13, .9); q2 = f(h*.12, h*.03, .8); [setattr(z, 'F', z.F if np.cross(z.P[z.F[0, 1]] - z.P[z.F[0, 0]], z.P[z.F[0, 2]] - z.P[z.F[0, 0]])[2] > 0 else z.F[:, ::-1]) for z in (q1, q2)]; g.add(q1, q2)
    return g
def stack(n, w=.17, d=.23, seed=0, cols=None):
    r = np.random.default_rng(seed); g = Group(); y = 0
    for i in range(n): t = .022 + r.random()*.014; k = 1 - .05*i; g.add(book(t, d*k, w*k, int((cols or SPINE)[r.integers(len(cols or SPINE))])).at(0, -d*k/2, 0).rot(0, 0, math.pi/2).at(0, t/2, 0).rot(0, (r.random() - .5)*.35 + math.pi/2, 0).at(0, y, 0)); y += t
    return g
def pothos(origin, vines):
    r = np.random.default_rng(5); g = Group()
    for pts, n in vines:
        c = spline(pts, 40); g.add(tube(c[::2], .0026, 4, 0x5c8a3a, caps=False))
        for i in range(n):
            f = (i + .6)/n; p = c[int(f*39)]; s = lerp(.085, .045, f)*(.8 + .4*r.random()); col = mixc(0x57a340, 0x8cc455, r.random()*.7) if r.random() > .2 else srgb(0xb9d67a); a = r.random()*6.3; out = V(math.sin(a), 0, math.cos(a)); out = unit(out + V(0, 0, .75))
            l = leaf(s, s*.82, col, bend=.35, fold=.16, nu=5, nv=2, heart=.5, tip=1.25).rot(.75 + r.random()*.5, 0, 0).rot(0, math.atan2(out[0], out[2]), 0).at(*(p + out*.02)); g.add(l, tube([p, p + out*.02], .0014, 3, 0x5c8a3a, caps=False))
    return g
def shelf():
    W, H, D = .62, 1.72, .3; r = np.random.default_rng(12); g = Group()
    for s in (-1, 1): g.add(rbox(.028, H, D, .004, TEAK, 'wood', div=.2, grain=1).at(s*W/2, H/2, 0))
    g.add(rbox(W, H - .02, .01, .001, tint(TEAK, .84), 'wood', div=.12, grain=1).at(0, H/2, -D/2 + .006)); ys = [.05, .43, .83, 1.23, H - .012]
    for y in ys: g.add(rbox(W - .024, .026, D, .004, TEAK, 'wood', div=.12, grain=0).at(0, y, 0))
    g.add(rbox(W - .03, .05, .02, .003, TEAKD, 'wood').at(0, .025, D/2 - .03), rbox(W + .05, .026, D + .03, .006, TEAK, 'wood', grain=0).at(0, H + .008, .005))
    def row(y, x0, x1, lean=None):
        x = x0
        while x < x1 - .02:
            t = min(.019 + r.random()*.026, x1 - x); h = .19 + r.random()*.095; b = book(t, h, .19 + r.random()*.03, int(SPINE[r.integers(len(SPINE))]))
            if x + t + .06 > x1: g.add(b.rot(0, 0, .13).at(x1 - t/2 - .004, y + .015, .02)); break
            g.add(b.at(x + t/2, y + .013, .02)); x += t + .0015
    row(ys[1], -.29, .02); g.add(stack(4, seed=3).at(.16, ys[1] + .013, .01)); g.add(stack(3, seed=6).at(-.2, ys[2] + .013, .01)); row(ys[2], -.09, .29); row(ys[3], -.29, .1)
    # a globe, a trophy and a framed photo between the books
    g.add(lathe([(0, 0), (.045, 0), (.045, .008), (.012, .016), (.008, .05), (0, .05)], 16, GOLD).at(.2, ys[3] + .013, .03), blob(.052, .052, .052, 20, 12, col=0x4a86b8).paint(lambda P, C: np.where((np.sin(P[:, 0]*70 + 2*np.sin(P[:, 1]*60)) + np.cos(P[:, 2]*64 + P[:, 1]*40) > .55)[:, None], srgb(0x79a85a), C)).at(.2, ys[3] + .115, .03), tube([(.2 + .062*math.cos(a), ys[3] + .115 + .062*math.sin(a), .03) for a in np.linspace(-1.3, 1.9, 14)], .003, 5, GOLD))
    g.add(lathe([(0, 0), (.026, 0), (.026, .012), (.008, .02), (.007, .045), (.026, .062), (.032, .1), (.029, .1), (.0, .07)], 16, GOLD).at(-.05, ys[1] + .013 + 0, .1)) if False else None
    for x, c in ((-.152, 0xe7dcc6), (.152, 0x6d8791)): # woven storage cubes with a hole for a handle
        g.add(rbox(.275, .26, .26, .012, c, div=.1, seg=2).at(x, .198, .012), rbox(.08, .024, .004, .0015, tint(c, .35)).at(x, .27, .143))
        for i in range(5): g.add(rbox(.278, .004, .262, .001, tint(c, .86)).at(x, .1 + i*.045, .012))
    # the pot on top and the vines down the front and side
    g.add(lathe([(0, 0), (.058, 0), (.062, .006), (.078, .1), (.082, .104), (.082, .124), (.074, .124), (.072, .105), (0, .1)], 24, 0xf1ece0).at(.12, H + .021, .02), lathe([(.0635, .02), (.0665, .04)], 24, 0x35588f).at(.12, H + .021, .0205))
    o = V(.12, H + .13, .02); vs = []
    for dx, dz, L, n in ((-.14, .17, .62, 11), (-.03, .19, .42, 8), (.08, .185, .8, 14), (.2, .16, 1.18, 19), (.25, .06, .95, 15)): vs.append(([o, o + V(dx*.45, .035, dz*.5), o + V(dx*.9, -.02, dz*.95), o + V(dx, -.12, dz), o + V(dx + .02*math.sin(L*9), -.12 - L*.45, dz + .008), o + V(dx - .015*math.sin(L*7), -.12 - L, dz + .004)], n))
    g.add(pothos(o, vs))
    for i in range(9): a = i*2.4; g.add(leaf(.085, .07, mixc(0x57a340, 0x8cc455, (i % 4)/4), bend=.5, nu=5, nv=2, heart=.5, tip=1.25).rot(-.5, a, 0).at(*(o + V(.03*math.sin(a), .0 + .01*(i % 3), .03*math.cos(a)))))
    return g
def basket():
    g = Group(); r = lambda y: lerp(.125, .158, y/.33); B = 0x3f74c4
    for y in (.012, .1, .19, .28): g.add(tube([(r(y)*math.sin(a), y, r(y)*math.cos(a)) for a in np.linspace(0, 2*math.pi, 25)[:-1]], .0075, 5, B, closed=True))
    for i in range(26): a = i*2*math.pi/26; g.add(tube([(r(y)*math.sin(a), y, r(y)*math.cos(a)) for y in (.01, .17, .33)], .0062, 5, B, caps=False, flat=.6, up=(math.sin(a), 0, math.cos(a))))
    g.add(tube([(.162*math.sin(a), .335, .162*math.cos(a)) for a in np.linspace(0, 2*math.pi, 29)[:-1]], .0115, 8, tint(B, 1.12), closed=True), lathe([(0, .004), (.125, .004), (.125, .012), (0, .012)], 20, tint(B, .8)))
    g.add(heap(.128, .128, .11, 0xece6da, 3).at(0, .2, 0), heap(.115, .1, .1, 0x5b7590, 8).rot(.1, .8, .12).at(-.02, .245, .015), heap(.1, .085, .085, 0xc8613f, 14, [([(.05, .03, .02), (.11, .075, .05), (.165, .065, .075), (.185, -.02, .09)], .026)]).rot(-.1, 0, -.1).at(.015, .285, -.01), lathe([(0, .26), (.14, .26)], 20, 0xd5cdbf)); return g
def clothes():                                   # what's on the floor by bunk B
    return heap(.24, .19, .075, 0x4b5f78, 2, [([(-.16, .03, .03), (-.25, .035, .09), (-.3, .022, .17)], .036)]).add(heap(.17, .14, .06, 0xc8613f, 7, [([(.1, .03, -.03), (.18, .03, -.09), (.2, .02, -.16)], .032)]).at(.09, .045, .05), heap(.1, .085, .05, 0xece6da, 11).at(-.06, .06, -.04))
def throw(): c = 0xc9ee4a; return heap(.17, .15, .075, c, 21, [([(.1, .03, .05), (.18, .035, .1), (.2, .022, .19)], .034), ([(-.1, .03, .02), (-.18, .03, .06), (-.15, .02, .15)], .034)]).add(heap(.075, .07, .05, tint(c, .93), 24).at(.0, .055, -.09)).at(-.1, 1.513, .48)
def fridge():
    c = 0xeeeae1; w, h, d = .46, .62, .44; t = .025; body_ = Group(); f = lambda W_, H_, D_, x, y, z: body_.add(rbox(W_, H_, D_, .008, c, div=.15).at(x, y, z))
    [f(t, h - .012, d - .006, s*(w/2 - t/2 - .002), h/2, 0) for s in (-1, 1)]; f(w, t, d, 0, h - t/2, 0); f(w - .01, .05, d - .01, 0, .035, 0); f(w - .02, h - .02, .02, 0, h/2, -d/2 + .012); ins = 0xf7f8f6
    body_.add(rbox(w - 2*t, .006, d - .06, .001, 0xcfdde2).at(0, .33, .01), rbox(w - 2*t, .006, d - .06, .001, 0xcfdde2).at(0, .19, .01), rbox(w - 2*t - .02, .085, d - .1, .008, 0xdfe9ec).at(0, .107, .02), rbox(w - 2*t, .1, d - .14, .008, ins).at(0, .535, -.03), rbox(.12, .02, .01, .003, 0xb9c4c8).at(0, .53, .14))
    can = lambda k: lathe([(0, 0), (.02, 0), (.0235, .006), (.0235, .078), (.019, .088), (.018, .086), (0, .085)], 12, [STEEL, k, k, k, STEEL, STEEL][0:6])
    for i, k in enumerate((LIME, 0xd84a36, LIME, 0x3b74d8, LIME)): body_.add(can(k).at(-.15 + i*.052, .334, .1 - (i % 2)*.05))
    body_.add(rbox(.2, .035, .2, .003, 0xb98d5c).at(-.08, .212, .05), lathe([(0, 0), (.028, 0), (.028, .09), (.012, .115), (.012, .13), (0, .13)], 14, [0xf5f3ec]*3 + [0x3b74d8]*2).at(.12, .194, .08), lathe([(0, 0), (.026, 0), (.028, .05), (.02, .06), (0, .06)], 14, [0xc8432c, 0xc8432c, 0xf1ece0, 0xf1ece0]).at(.06, .334, -.02))
    for x in (-.18, .18):
        for z in (-.16, .16): body_.add(lathe([(0, 0), (.016, 0), (.016, .014), (0, .014)], 8, BLACK).at(x, 0, z))
    D = G(rbox(w, h - .025, .045, .014, c, seg=3, div=.15).at(-w/2, h/2 + .008, .026), rbox(w - .03, h - .06, .006, .002, 0x9aa3a6).at(-w/2, h/2 + .008, .002)) # hinge at x=0, door runs to -x
    D.add(tube(fillet([(-.42, .3, .046), (-.42, .3, .076), (-.42, .5, .076), (-.42, .5, .046)], .02, 4), .008, 8, 0xa4a8ab), rbox(.05, .012, .002, .0005, 0x8a9196).at(-.06, .58, .05), rbox(w - .1, .05, .05, .006, ins).at(-w/2, .16, -.026), rbox(w - .1, .05, .05, .006, ins).at(-w/2, .36, -.026)); return body_, D

# ---------- desks and chairs ----------
def desk(open_=False, W=.95, D=.5, H=.6):
    g = G(rbox(W, .032, D, .007, TEAK, 'wood', div=.09, grain=0).at(0, H - .016, 0))
    for sx in (-1, 1):
        for sz in (-1, 1): q = rbox(.044, H - .03, .044, .005, TEAKD, 'wood', div=.2, grain=1); q = bend(q, lambda P: np.stack([P[:, 0]*lerp(1, .72, smooth(.1, -.28, P[:, 1])), P[:, 1], P[:, 2]*lerp(1, .72, smooth(.1, -.28, P[:, 1]))], 1)) if False else q; g.add(q.at(sx*(W/2 - .042), (H - .03)/2, sz*(D/2 - .042)))
        g.add(rbox(.02, .06, D - .12, .003, TEAK, 'wood').at(sx*(W/2 - .045), H - .062, 0))
    g.add(rbox(W - .12, .06, .02, .003, TEAK, 'wood').at(0, H - .062, -D/2 + .045))
    if not open_:
        g.add(rbox(W - .1, .018, D - .1, .004, TEAK, 'wood', div=.12, grain=0).at(0, .2, 0), rbox(W - .12, .062, .02, .003, TEAK, 'wood').at(0, H - .062, D/2 - .045), rbox(.34, .05, .014, .004, tint(TEAK, 1.06), 'wood').at(-.2, H - .062, D/2 - .034), blob(.012, .012, .012, 10, 6, col=GOLD).at(-.2, H - .062, D/2 - .018), rbox(.34, .05, .014, .004, tint(TEAK, 1.06), 'wood').at(.2, H - .062, D/2 - .034), blob(.012, .012, .012, 10, 6, col=GOLD).at(.2, H - .062, D/2 - .018))
    return g
def bottle(): return lathe([(0, 0), (.021, 0), (.024, .004), (.024, .135), (.017, .155), (.017, .158), (.019, .158), (.019, .185), (.015, .19), (0, .19)], 16, [0x3a4450]*4 + [0x2a2d33]*5)
def cactus():
    g = lathe([(0, 0), (.03, 0), (.04, .055), (.043, .057), (.043, .068), (.036, .068), (0, .062)], 16, 0xf1ece0)
    for i in range(12): a = i*2.4; g.add(leaf(.075, .024, mixc(0x5fa84a, 0xa6cf6a, (i % 3)/3), bend=-.15 if i > 7 else .1, fold=.5, nu=4, nv=2, tip=1.1).rot(-1.35 + .09*(11 - i)*.8, a, 0).at(.012*math.sin(a), .063, .012*math.cos(a)))
    return g
def pencup():
    g = lathe([(0, 0), (.028, 0), (.031, .003), (.031, .08), (.028, .08), (.027, .006), (0, .006)], 16, BLACK)
    for k, c in enumerate((0xf2c230, LIME, 0xe04a2f, 0x2f6fe0)):
        a = k*1.7; b = V(.012*math.sin(a), .01, .012*math.cos(a)); t = V(.03*math.sin(a), .15 + .012*(k % 2), .03*math.cos(a)); g.add(bar(b, t, .0038, c, 6), bar(t, t + unit(t - b)*.012, .0036, 0xe8c9a0, 6), bar(t + unit(t - b)*.01, t + unit(t - b)*.016, .0014, BLACK, 5))
    return g
def closedlaptop(): return G(rbox(.3, .008, .21, .003, 0xb9bdc2).at(0, .004, 0), rbox(.3, .007, .21, .003, 0xc6cace).at(0, .013, 0), rbox(.026, .001, .026, .0003, LIME).at(0, .0172, 0))
def desk1(): return desk().add(stack(3, seed=21).at(-.3, .6, -.05), cactus().at(.32, .6, -.12), bottle().at(.15, .6, -.15), closedlaptop().rot(0, .2, 0).at(-.02, .6, .05))
def desk2(): return desk(True).add(stack(4, .19, .25, seed=33).at(.355, .6, .05), pencup().at(-.36, .6, -.12))
def deskJ():
    g = G(rbox(1.2, .045, .58, .008, TEAK, 'wood', div=.08, grain=0).at(0, .6025, 0), rbox(1.08, .16, .018, .003, TEAK, 'wood').at(0, .47, -.25))
    for s in (-1, 1): g.add(rbox(.045, .58, .52, .006, TEAKD, 'wood', div=.15, grain=1).at(s*.56, .29, 0))
    g.add(rbox(.27, .003, .2, .001, 0x2b2d33).at(.06, .6265, .17), mug(0xe9e6de).at(-.44, .625, .1), stack(3, seed=8).at(-.38, .625, -.15)); return g
def mug(c): return lathe([(0, 0), (.028, 0), (.031, .004), (.032, .078), (.029, .078), (.028, .06), (0, .06)], 18, [c]*5 + [0x4a2c18]).add(tube([(.031 + .02*math.sin(a), .042 + .021*math.cos(a), 0) for a in np.linspace(.15, math.pi - .15, 9)], .004, 6, c))
def banquet():                                   # the red hall chair with a gold frame
    g = Group(); r = .0105
    for s in (-1, 1):
        g.add(tube(fillet([(s*.165, 0, .17), (s*.16, .33, .155), (s*.16, .335, -.155)], .03, 4), r, 8, GOLD)); g.add(bar((s*.163, .15, .163), (s*.166, .15, -.188), .006, GOLD, 6))
        for z in (.17, -.215): g.add(lathe([(0, 0), (.015, 0), (.015, .014), (.011, .018)], 8, BLACK).at(s*(.165 if z > 0 else .17), 0, z))
    g.add(tube(spline([(s*a, b, c) for s, q in ((-1, 1), (1, -1)) for a, b, c in [(.17, 0, -.215), (.162, .33, -.16), (.158, .56, -.185), (.146, .74, -.21), (.112, .795, -.219), (.05, .815, -.223)][::q]], 46), r, 8, GOLD), bar((-.16, .333, .155), (.16, .333, .155), r*.9, GOLD), bar((-.16, .333, -.155), (.16, .333, -.155), r*.9, GOLD))
    seat = rbox(.37, .055, .37, .024, RED, div=.06, seg=4); g.add(bend(seat, lambda P: np.stack([P[:, 0], P[:, 1] + .012*np.maximum(P[:, 1] > 0, 0)*np.cos(P[:, 0]/.37*math.pi)*np.cos(P[:, 2]/.37*math.pi), P[:, 2]], 1)).at(0, .366, 0), tube(loop_rect(.366, .366, .026, .345), .004, 5, tint(RED, .72), closed=True))
    u, v = np.meshgrid(np.linspace(0, 1, 11), np.linspace(-1, 1, 11), indexing='ij'); w = .148 - .012*u; top = .405 - .04*np.abs(v)**2.4*smooth(.6, 1, u); y = .4 + top*u; edge = (1 - np.abs(v)**5)*(1 - np.abs(2*u - 1)**6); zc = -.168 - .055*u**1.3
    F_ = np.stack([v*w, y, zc + .012 + .02*edge**.5], -1); Bk = np.stack([v*w, y, zc - .008 - .008*edge**.5], -1); a, b = surf(F_, RED), surf(Bk, tint(RED, .9))
    for p, s in ((a, 1), (b, -1)):
        if p.N[:, 2].mean()*s < 0: p.N = -p.N
        if np.cross(p.P[p.F[0, 1]] - p.P[p.F[0, 0]], p.P[p.F[0, 2]] - p.P[p.F[0, 0]])[2]*s < 0: p.F = p.F[:, ::-1]
    rim = np.concatenate([F_[0], F_[1:, -1], F_[-1, ::-1][1:], F_[::-1, 0][1:-1]]); g.add(a, b, tube(rim - V(0, 0, .01), .009, 6, tint(RED, .78), closed=True))
    for i in (-1, 0, 1): g.add(blob(.007, .007, .004, 8, 4, col=GOLD).at(i*.06, .6, -.145))
    return g
def gamingchair():                               # base at the floor, seat top .455, faces +z
    B, D_, L = 0x2a2b30, 0x1c1d20, LIME; g = Group()
    for i in range(5): a = i*2*math.pi/5; d = V(math.sin(a), 0, math.cos(a)); g.add(tube([d*.03 + V(0, .075, 0), d*.15 + V(0, .06, 0), d*.25 + V(0, .05, 0)], [.022, .017, .013], 7, D_), blob(.013, .024, .024, 8, 6, col=D_).rot(0, a + .8, 0).at(*(d*.25 + V(0, .024, 0))))
    g.add(lathe([(.036, .05), (.036, .1), (.026, .11), (.026, .24), (.016, .245), (.016, .38)], 14, [D_, D_, D_, D_, STEEL]), rbox(.2, .03, .22, .006, D_).at(0, .39, 0)); s = rbox(.45, .075, .46, .034, B, div=.07, seg=4)
    g.add(bend(s, lambda P: np.stack([P[:, 0], P[:, 1] + (P[:, 1] > 0)*(.03*smooth(.12, .225, np.abs(P[:, 0])) - .012*smooth(.1, .23, P[:, 2])), P[:, 2]], 1)).at(0, .418, 0))
    for k in (-1, 1): g.add(tube(spline([(k*.135, .457, -.2), (k*.14, .457, 0), (k*.135, .447, .19)], 8), .004, 5, L), tube(fillet([(k*.2, .39, -.04), (k*.262, .4, -.04), (k*.262, .555, -.04)], .03, 4), .012, 7, D_), rbox(.05, .022, .2, .009, D_, seg=2).at(k*.262, .565, 0))
    # the back: a shell that narrows at the waist, wraps at the shoulders, with a headrest
    n = 18; t = np.linspace(0, 1, n); hw = np.interp(t, [0, .18, .4, .68, .85, 1], [.19, .205, .215, .235, .175, .12]); hw = np.convolve(np.pad(hw, 2, 'edge'), [.1, .2, .4, .2, .1], 'valid'); y = .44 + .63*t; z = -.215 - .1*t - .02*np.sin(t*math.pi); m = 24; a = np.linspace(0, 2*math.pi, m + 1)[:-1]; R = []
    for i in range(n):
        k = .5 if 0 < i < n - 1 else .3; x = hw[i]*sup(np.sin(a), .62)*(1 if 0 < i < n - 1 else .93); f = np.cos(a); zz = z[i] + np.where(f > 0, .034*sup(f, k) + .05*smooth(.5, 1, np.abs(x)/hw.max())*(f > 0), -.04*np.abs(f)**.5); R.append(np.stack([x, np.full(m, y[i]), zz], -1))
    g.add(loft(R, B))
    for k in (-1, 1): g.add(tube([(k*hw[i]*.62, y[i], z[i] + .042) for i in range(1, n - 2)], .0045, 5, L), tube([(k*(hw[i] - .004), y[i], z[i] - .004) for i in range(0, n)], .005, 5, L), blob(.022, .034, .012, 10, 6, col=D_).at(k*.075, .975, -.262))
    g.add(blob(.11, .045, .03, 16, 8, .5, .6, tint(L, .97)).rot(-.12, 0, 0).at(0, .93, -.255), blob(.13, .06, .03, 16, 8, .5, .6, D_).rot(-.05, 0, 0).at(0, .57, -.19)); return g

# ---------- tech ----------
def laptop():
    c = 0x3a3d43; base = G(rbox(.38, .016, .26, .005, c, div=.13).at(0, .008, 0), rbox(.335, .001, .115, .0004, 0x17181a).at(0, .0162, -.045), rbox(.11, .001, .065, .0004, 0x2f3237).at(0, .0162, .072))
    for r_ in range(5):
        n = [14, 14, 13, 12, 8][r_]; w = .325/n
        for i in range(n):
            if r_ == 4 and i in (3, 4): continue
            ww = w if not (r_ == 4 and i == 2) else w*3; x = -.1625 + w*i + ww/2; q = rbox(ww - .004, .003, .0185, .0008, 0x4a4e56 if not (r_ == 0 and i in (0, 13)) else LIME, faces='xXYzZ', div=1); base.add(*[p for p in q if len(p.P) == 4 and p.N[0, 1] > .9 or len(p.P) == 4 and abs(p.N[0, 1]) < .1 and p.N[0, 2] > .5]) ; base[-1].at(x, .0178, -.09 + r_*.0225); base[-2].at(x, .0178, -.09 + r_*.0225)
    for x in (-.12, .12): base.add(bar((x - .03, .017, -.127), (x + .03, .017, -.127), .006, BLACK, 7))
    lid = G(rbox(.38, .25, .01, .004, c, div=.13).at(0, .125, 0), rbox(.366, .236, .002, .0006, 0x0e0f10).at(0, .126, .0052), rbox(.03, .03, .001, .0003, LIME).at(0, .14, -.0055)); return base, lid
def lamp():
    b = G(lathe([(0, 0), (.075, 0), (.078, .005), (.074, .014), (.02, .022), (.012, .03), (0, .03)], 24, 0x2a2b2e)); e = V(.075, .2, 0); t = V(-.045, .385, 0)
    for z in (-.008, .008): b.add(bar((0, .026, z), e + V(0, 0, z), .0042, 0x2a2b2e, 6), bar(e + V(0, 0, z), t + V(0, 0, z), .0042, 0x2a2b2e, 6))
    for q in (e, t, V(0, .028, 0)): b.add(tube([q + V(0, 0, -.014), q + V(0, 0, .014)], .0095, 10, GOLD))
    b.add(tube(spline([(.012, .05, 0), (.05, .12, .012), (.062, .19, .01), (.02, .27, .01), (-.03, .36, .008)], 14), .0016, 4, 0x77797d, caps=False)); s = lathe([(.017, .062), (.02, .058), (.026, .03), (.05, .0), (.088, -.052), (.092, -.056), (.089, -.057), (.047, -.004), (.022, .026), (0, .03)], 24, [0xd6ff4b]*5 + [0xfff6dc]*4, 'shade').rot(0, 0, -.5); return b, s
def can(): return lathe([(0, 0), (.026, 0), (.032, .008), (.032, .108), (.027, .118), (.025, .1165), (0, .1155)], 20, [STEEL, 0x1d1e20, 0x1d1e20, 0x1d1e20, STEEL, STEEL]).add(lathe([(.0324, .034), (.0324, .08)], 20, LIME), rbox(.018, .0015, .01, .0005, STEEL).at(0, .1175, .006))
def camera():
    g = G(rbox(.13, .076, .046, .011, 0x26272b, seg=3, div=.1), rbox(.132, .03, .0475, .006, 0x34363c).at(0, -.012, 0), rbox(.134, .006, .049, .002, LIME).at(0, .006, 0), rbox(.042, .02, .034, .006, 0x26272b).at(-.002, .044, 0), lathe([(0, 0), (.011, 0), (.011, .009), (.009, .011), (0, .011)], 14, STEEL).at(.044, .038, 0), lathe([(0, 0), (.008, 0), (.008, .007), (0, .007)], 12, 0xc8432c).at(-.045, .038, .004))
    l = lathe([(0, 0), (.034, 0), (.034, .012), (.03, .014), (.03, .03), (.032, .031), (.032, .046), (.028, .049), (.025, .042), (.0, .04)], 24, [0x1b1c1f]*8 + [0x33414f]).rot(math.pi/2, 0, 0).at(.015, 0, .022); g.add(l, blob(.02, .02, .006, 14, 6, col=0x4a6f92).at(.015, 0, .062), blob(.006, .006, .003, 8, 4, col=0xdfeeff).at(.008, .008, .068)); g.add(tube(spline([(-.066, .02, 0), (-.1, -.01, .01), (-.09, -.036, .05), (-.03, -.037, .09), (.05, -.037, .085), (.1, -.03, .04), (.066, .02, 0)], 26), .0055, 6, 0x3a3d43, flat=.3, up=(0, 0, 1))); return g
