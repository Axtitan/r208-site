from furniture import *

# ---------- soft ----------
def beanbag():                                   # origin on the floor at the bag's middle, in the room's directions, sunk under Will as posed
    Pb, Fb = body(HERE + '/bodies/body_artist.bin'); Nb = vnormals(Pb, Fb); Pb = Pb - V(1.95, 0, 1.5); yaw = .5; f = V(math.sin(yaw), 0, math.cos(yaw)); s = V(math.cos(yaw), 0, -math.sin(yaw)); c0 = V(1.892 - 1.95, 0, 1.395 - 1.5)
    loc = np.stack([(Pb - c0)@s, Pb[:, 1], (Pb - c0)@f], 1); nl = np.stack([Nb@s, Nb[:, 1], Nb@f], 1)
    if nl[loc[:, 1] > np.percentile(loc[:, 1], 99)][:, 1].mean() < 0: nl = -nl
    k = (loc[:, 1] < .8) & (np.abs(loc[:, 0]) < .27) & (loc[:, 2] < .42) & ((nl[:, 1] < -.15) | (nl[:, 2] < -.35)); Q, M = loc[k], nl[k]; nu, nv = 48, 24; P = []
    for i in range(nv):                          # a fat drop: a low seat, and a plump back that stands up right behind him
        ph = math.pi*i/(nv - 1); r = math.sin(ph)**.6; up = max(0, -math.cos(ph))
        for j in range(nu):
            a = j/nu*2*math.pi; x, z = math.sin(a)*r*.41, math.cos(a)*r*(.36 if math.cos(a) > 0 else .43) - .09; top = .29 + .27*math.exp(-((z + .27)/.15)**2)*math.exp(-(x/.30)**2) + .03*smooth(.12, .34, abs(x))
            P.append((x, .13 + (top - .13)*up**.62 if ph > math.pi/2 else .006 + .124*(1 - math.cos(ph)**.55), z))
    P = np.array(P); F = np.array([[i*nu + j, i*nu + (j + 1) % nu, (i + 1)*nu + (j + 1) % nu, (i + 1)*nu + j] for i in range(nv - 1) for j in range(nu)]); R = P.copy()
    for it in range(60):
        P = relax(P, F, 1, .35); P += (R - P)*.12; P[:nu] = P[:nu].mean(0); P[-nu:] = P[-nu:].mean(0); d = ((P[:, None] - Q[None])**2).sum(2); i = d.argmin(1); g = ((P - Q[i])*M[i]).sum(1); near = np.sqrt(d.min(1)); hit = (g < .012) & (near < .16); P[hit] += M[i][hit]*(.012 - g[hit])[:, None]*.9; P[:, 1] = np.maximum(P[:, 1], .006)
    P[:nu] = P[:nu].mean(0); P[-nu:] = P[-nu:].mean(0); N = vnormals(P, F); N[-nu:] = unit(N[-2*nu:-nu].mean(0)); N[:nu] = V(0, -N[-nu, 1] or -1, 0); N = N if ((P - P.mean(0))*N).sum() > 0 else -N; m = np.stack([s, V(0, 1, 0), f], 0); P = P@m + c0; N = N@m; q, n = P.reshape(nv, nu, 3), N.reshape(nv, nu, 3); g = G()
    for k in range(6): j = [(k*8 + e) % nu for e in range(9)]; g.add(surf(q[:, j], 0x5a7391 if k % 2 else 0x4f667e, N=n[:, j]), tube(q[1:-1, k*8] + n[1:-1, k*8]*.002, .0045, 5, 0x3c4f63, caps=False))
    return g
def curtain(s=1):                                # hangs from its rod at y=0
    nu, nv = 64, 9; u = np.linspace(0, 1, nu); t = np.array([0, .12, .28, .46, .64, .8, .925, .93, 1]); W, H = .42, 1.34; r = np.random.default_rng(3); ph = np.cumsum(.7 + .6*r.random(nu)); ph = ph/ph[-1]*2*math.pi*6.5; am = .55 + .45*np.sin(u*9 + 1)**2; P = np.zeros((nu, nv, 3))
    for j, v in enumerate(t):
        g_ = 1 + .10*v**1.4; P[:, j, 0] = s*((u - .5)*W*g_ + .012*np.sin(ph + .9)*v**.5); P[:, j, 1] = -.02 - H*v - .006*np.sin(ph)*v; P[:, j, 2] = (.016 + .018*smooth(0, .5, v))*am*np.sin(ph + .35*math.sin(v*5)*np.sin(u*6)) + .006*np.sin(u*5 + v*4)
    p = surf(P, 0xffffff, mat='cloth'); q = P.reshape(-1, 3); v = np.tile(t, nu); fold = np.repeat(np.sin(ph), nv); p.C[:] = srgb(0xc06a42)*(1 + .1*fold[:, None]); p.C[(v > .928)] = srgb(0xe6c79a); g = G(p)
    top = np.stack([s*(u - .5)*W, 0*u - .004, .016*am*np.sin(ph)], 1); g.add(surf(np.stack([top + V(0, .03, 0), top + V(0, -.03, 0)], 1), tint(0xc06a42, .8), mat='cloth'))
    for i in range(7): x = s*(-.5 + (i + .5)/7)*W; g.add(tube([(x, .02 + .017*math.cos(a), .017*math.sin(a)) for a in np.linspace(0, 2*math.pi, 11)[:-1]], .0028, 4, GOLD, closed=True))
    return g
def rug():                                       # 2.1 x 1.55, a centimetre thick, with a fringe on the short ends
    W, D, h = 2.1, 1.55, .008; nx, nz = 22, 16; u, v = np.meshgrid(np.linspace(0, 1, nx), np.linspace(0, 1, nz), indexing='ij'); e = np.minimum(np.minimum(u, 1 - u)*W, np.minimum(v, 1 - v)*D); P = np.stack([(u - .5)*W, h*smooth(-.002, .03, e) + .0006, (v - .5)*D], -1); p = surf(P, 0xffffff, np.stack([u, 1 - v], -1), 'rug', flip=True)
    if p.N[:, 1].mean() < 0: p.N = -p.N
    if np.cross(p.P[p.F[0, 1]] - p.P[p.F[0, 0]], p.P[p.F[0, 2]] - p.P[p.F[0, 0]])[1] < 0: p.F = p.F[:, ::-1]
    g = G(p); r = np.random.default_rng(2)
    for s in (-1, 1):
        for i in range(46): z = (i/45 - .5)*(D - .03); a = (r.random() - .5)*.5; g.add(tube([(s*W/2, .004, z), (s*(W/2 + .025), .005, z + .01*a), (s*(W/2 + .052), .003, z + .035*a)], [.0045, .0055, .003], 4, 0xe9e0cc, caps=False))
    return g
def pizza():
    c, d = 0xc39a68, 0xa67f50; g = G(rbox(.42, .004, .42, .001, c).at(0, .002, 0))
    for s in (-1, 1): g.add(rbox(.004, .036, .42, .001, c).at(s*.209, .018, 0), rbox(.42, .036, .004, .001, c).at(0, .018, s*.209))
    lid = G(rbox(.42, .004, .42, .001, c, div=.14).at(0, 0, .21), rbox(.4, .03, .003, .001, d).at(0, -.015, .418)); [lid.add(rbox(.003, .03, .4, .001, d).at(s*.208, -.015, .21)) for s in (-1, 1)]; lid.add(rbox(.17, .0008, .17, .0003, 0xb8402c).rot(0, .785, 0).at(0, .0026, .21)) # printed diamond
    arc = 2*math.pi*6/8; n = 40; rr = np.random.default_rng(4); a = np.linspace(0, arc, n); prof = [(0, .012), (.05, .0125), (.1, .0125), (.143, .013), (.15, .017), (.162, .024), (.176, .02), (.18, .01), (.176, .004)]; P = np.array([[(r*math.sin(t)*(1 + .012*math.sin(t*9)*(r > .14)), y + .0016*math.sin(t*23 + r*60) + .001*math.sin(r*160), r*math.cos(t)*(1 + .012*math.sin(t*9)*(r > .14))) for r, y in prof] for t in a]); p = surf(P, 0xffffff)
    if p.N[:, 1].mean() < 0: p.N = -p.N; p.F = p.F[:, ::-1]
    r = np.hypot(p.P[:, 0], p.P[:, 2]); br = .5 + .5*np.sin(p.P[:, 0]*90 + 3*np.sin(p.P[:, 2]*70)); p.C[:] = np.where((r > .146)[:, None], srgb(0xd9984e)*(1 - .16*br[:, None]), np.where((r > .138)[:, None], srgb(0xb8452a), mixc(0xf4c95c, 0xe59a3a, 0)*(1 - .12*br[:, None]))); pz = G(p)
    for t in (0, arc): q = np.array([(r_*math.sin(t), y, r_*math.cos(t)) for r_, y in prof] + [(0, .004, 0)]); f = np.array([[i, i + 1, 9] for i in range(8)]); nn = V(math.cos(t), 0, -math.sin(t))*(1 if t else -1); w = np.cross(q[1] - q[9], q[4] - q[9]); pz.add(Part(q, np.tile(nn, (10, 1)), f if w@nn > 0 else f[:, ::-1], 0xe8bd7a))
    for i in range(13):
        t, q = (i + .5)/13*arc, (.05, .11, .085)[i % 3] + .012*rr.random(); pz.add(lathe([(0, .0035), (.014, .003), (.0185, .0042), (.0195, 0)], 12, 0xa8301f).rot(rr.random()*.2 - .1, 0, 0).at(q*math.sin(t), .0125, q*math.cos(t)))
    for i in range(16): t, q = rr.random()*arc, .03 + .1*rr.random(); pz.add(leaf(.018, .011, 0x4d8a35, bend=.3, nu=2, nv=2, mat='paint').rot(0, rr.random()*6, 0).at(q*math.sin(t), .0165, q*math.cos(t)))
    g.add(pz.at(0, .004, 0), lathe([(0, 0), (.02, 0), (.026, .02), (.0235, .02), (.021, .014), (0, .014)], 14, [WHITE]*4 + [0xc8432c]).at(.14, .004, .15)); return g, lid
def popcorn():
    g = G(lathe([(0, 0), (.062, 0), (.066, .006), (.108, .07), (.112, .074), (.107, .075), (.1, .064), (0, .05)], 28, [LIME]*5 + [tint(LIME, .9)]*2)); r = np.random.default_rng(1)
    def pop(x, y, z):
        c = mixc(0xfff6df, 0xf6d98a, r.random()*.6)
        for k in range(3): o = r.normal(size=3)*.0085; g.add(blob(.0125, .0105, .0125, 7, 5, col=c).at(x + o[0], y + o[1]*.6, z + o[2]))
    for i in range(34): a = i*2.4; q = .088*math.sqrt((i + .5)/34); pop(q*math.sin(a), .074 + .026*(1 - (q/.09)**2) + r.random()*.006, q*math.cos(a))
    for x, z in ((.15, .05), (.13, -.09), (-.02, .16)): pop(x, .011, z)
    return g
def foot_out(L, W, heel=.72, n=26):              # a sole's outline, toe at +z
    a = np.linspace(0, 2*math.pi, n + 1)[:-1]; z = np.cos(a); w = np.where(z > 0, 1, heel + (1 - heel)*smooth(-.9, .3, z)); return np.stack([W/2*np.sign(np.sin(a))*np.abs(np.sin(a))**.82*w + .06*W*smooth(0, 1, z), L/2*z], 1)
def sneaker(col, sole=0xf7f4ee, L=.235, side=1, lod=0):
    o = foot_out(L, .088, n=18 if lod else 26); g = G(slab(o*1.03, 0, .021, .004, sole), slab(o*1.045, .008, .012, .001, tint(col, .55) if col != 0xf4f1ea else 0xc9c4b8)); zs = np.linspace(-1, 1, 8 if lod else 13); H = np.interp(zs, [-1, -.85, -.6, -.3, 0, .35, .7, .92, 1], [.044, .062, .062, .06, .056, .044, .036, .028, .018]); wd = np.interp(zs, [-1, -.85, -.5, -.1, .3, .65, .9, 1], [.018, .028, .031, .032, .038, .04, .03, .012]); m = 10 if lod else 16; a = np.linspace(0, math.pi, m); R = []
    for z, h, w in zip(zs, H, wd):
        top = .55 if z < -.05 else .8; x = w*sup(np.cos(a), .75)*(1 - .28*(np.sin(a)**2)*(z < .1)) + .06*.088*smooth(0, 1, z); y = .019 + h*sup(np.sin(a), top); R.append(np.stack([x, y, np.full(m, z*L/2*.985)], -1))
    up = loft(np.array(R), col, caps=True); g.add(up)
    g.add(tube([(.021*math.sin(t), .08 - .004*math.cos(t) + .003*abs(math.sin(t)), -.062 + .04*math.cos(t)) for t in np.linspace(0, 2*math.pi, 11 if lod else 17)[:-1]], .006, 5, tint(col, .8), closed=True), blob(.019, .005, .036, 10, 4, col=0x26262a).at(0, .0805, -.062))
    for i in range(3 if lod else 4): z = -.012 + i*.017; y = .019 + float(np.interp(z/(L/2), zs, H)); g.add(tube(spline([(-.017, y - .007, z), (0, y + .0035, z + .002), (.017, y - .007, z)], 6), .0026, 4, 0xfbf9f4))
    g.add(rbox(.0015, .012, .05, .0005, tint(col, .55) if srgb(col).mean() > .5 else 0xf4f1ea).rot(.35, 0, 0).at(side*.0365, .041, .012)); return g
def pair(col, gap=.052, a=.06, lod=0): return G(sneaker(col, side=-1, lod=lod).rot(0, a, 0).at(-gap, 0, 0), sneaker(col, lod=lod).rot(0, -a, 0).at(gap, 0, .008))
def slides(col):
    g = Group()
    for s in (-1, 1):
        o = foot_out(.25, .092, .78); q = slab(o, 0, .022, .005, 0x26282e); [setattr(p, 'P', p.P + np.stack([0*p.P[:, 0], .008*smooth(.0, -.12, p.P[:, 2])*(p.P[:, 1] > .015), 0*p.P[:, 0]], 1)) for p in q]; q.add(slab(o*.88, .021, .0245, .001, 0x383b43)); th = np.linspace(-1, 1, 13); st = np.array([[(x*.049 + .003, .014 + .05*(1 - abs(x)**2.6), .035 + zz - .012*x*x) for zz in (-.036, -.03, .03, .036)] for x in th]); p = surf(st, col, mat='cloth'); p.N[p.N[:, 1] < 0] *= -1
        g.add(q.add(p).rot(0, s*.09, 0).at(s*.066, 0, s*.02))
    return g
def football(r=.105):
    ph = (1 + 5**.5)/2; ico = unit(np.array([(a, b*ph, 0) for a in (-1, 1) for b in (-1, 1)] + [(0, a, b*ph) for a in (-1, 1) for b in (-1, 1)] + [(b*ph, 0, a) for a in (-1, 1) for b in (-1, 1)], float)); g = Group(); tri = [(i, j, k) for i in range(12) for j in range(i) for k in range(j) if all(np.linalg.norm(ico[a] - ico[b]) < 1.1 for a, b in ((i, j), (j, k), (i, k)))]
    def panel(c, ring, col):
        ring = np.array(ring); ax = unit(np.cross(c, [.3, .9, .2])); ay = np.cross(c, ax); ring = ring[np.argsort(np.arctan2(ring@ay, ring@ax))]; m = []; [m.extend([a, unit(a*.5 + b*.5)]) for a, b in zip(ring, np.roll(ring, -1, 0))]; m = np.array(m); n = len(m); L = [unit(c*(1 - k) + m*k) for k in (.5, .93)]; P = np.concatenate([[c], L[0], L[1], unit(c*.0 + m)]); rad = np.concatenate([np.full(1 + 2*n, 1), np.full(n, .972)]); f = [[0, 1 + i, 1 + (i + 1) % n] for i in range(n)]
        for k in (0, 1):
            for i in range(n): a, b = 1 + k*n + i, 1 + k*n + (i + 1) % n; f += [[a, a + n, b + n], [a, b + n, b]]
        f = np.array(f); Q = P*rad[:, None]*r; e = np.cross(Q[f[:, 1]] - Q[f[:, 0]], Q[f[:, 2]] - Q[f[:, 0]]); f[(e*P[f[:, 0]]).sum(1) < 0] = f[(e*P[f[:, 0]]).sum(1) < 0][:, ::-1]; g.add(Part(Q, P, f, col))
    for i in range(12): panel(ico[i], [unit(ico[i]*2 + ico[j]) for j in range(12) if j != i and np.linalg.norm(ico[i] - ico[j]) < 1.1], 0x26272b)
    for i, j, k in tri: panel(unit(ico[i] + ico[j] + ico[k]), [unit(ico[a]*2 + ico[b]) for a in (i, j, k) for b in (i, j, k) if a != b], 0xf6f3ec)
    return g

# ---------- plants ----------
def terracotta(r0, r1, h, col=0xc06238, seg=26): return lathe([(0, 0), (r0*.96, 0), (r0, .004), (lerp(r0, r1, .82), h*.8), (r1*1.07, h*.8 + .002), (r1*1.09, h*.84), (r1*1.09, h*.985), (r1*1.05, h), (r1*.97, h), (r1*.93, h*.9)], seg, col)
def floorplant():
    g = terracotta(.12, .165, .3).add(lathe([(0, 0), (.15, 0), (.165, .02), (.155, .022), (.14, .01)], 26, 0xa9532e), blob(.15, .02, .15, 16, 6, col=0x3c2a1d).at(0, .27, 0)); r = np.random.default_rng(6)
    for i in range(13):
        a = i*2.4 + .2; h = .52 + .085*(i % 5) + .02*i/2; o = .1 + .15*(1 - i/13) + .05*(i % 3); d = V(math.sin(a), 0, math.cos(a)); b = V(0, .28, 0) + d*.03; t = V(0, h, 0) + d*o; c = spline([b, b*.4 + t*.6 + V(0, .05, 0) - d*.03, t], 8); g.add(tube(c, np.linspace(.008, .0045, 8), 5, 0x4c8a3f, caps=False)); L = .27 + .05*(i % 3); g.add(leaf(L, L*.62, mixc(0x3a8548, 0x6db85a, (i % 4)/4.), bend=.55, fold=.14, nu=9, nv=6, tip=1.2, heart=.35).rot(.1 + .35*r.random() - .4*(i/13), a, 0).at(*t))
    return g
def plantstand():                                # Joshua's stool and pot: soil line stays at .648
    g = G(lathe([(0, .398), (.165, .398), (.172, .404), (.172, .428), (.168, .4375), (0, .4375)], 28, WALN, 'wood'))
    for i in range(3): a = i/3*2*math.pi; d = V(math.sin(a), 0, math.cos(a)); g.add(tube([d*.17 + V(0, 0, 0), d*.135 + V(0, .2, 0), d*.1 + V(0, .4, 0)], [.012, .015, .018], 8, tint(WALN, .92))); 
    g.add(tube([(.142*math.sin(a), .155, .142*math.cos(a)) for a in np.linspace(0, 2*math.pi, 25)[:-1]], .006, 6, tint(WALN, .9), closed=True), lathe([(0, 0), (.115, 0), (.128, .016), (.122, .017), (.108, .007)], 26, 0xa9532e).at(0, .4375, 0), terracotta(.088, .119, .205).at(0, .447, 0)); return g
def wateringcan():
    c = 0x4a90ae; g = G(lathe([(0, -.065), (.072, -.065), (.075, -.06), (.072, .045), (.066, .06), (.058, .064), (.05, .064)], 24, c), lathe([(.0755, -.05), (.0755, -.043)], 24, tint(c, .75)), tube(spline([(0, -.02, .062), (0, .02, .12), (0, .066, .21)], 10), np.linspace(.0165, .0085, 10), 9, c), lathe([(.009, -.016), (.013, -.01), (.029, .012), (.03, .016), (0, .019)], 16, [c, c, tint(c, .8), tint(c, .7)]).rot(1.05, 0, 0).at(0, .079, .233)); k = np.linspace(0, math.pi, 13); g.add(tube([(0, .062 + .058*math.sin(t), -.02 + .058*math.cos(t)) for t in k], .0088, 8, tint(c, .85)), tube([(0, -.035 + .06*(1 - math.cos(t))/1.35, -.066 - .034*math.sin(t)) for t in np.linspace(0, math.pi, 11)], .007, 7, tint(c, .85))); return g
def oneleaf(): return G(leaf(.145, .078, 0x4f9a44, bend=.3, fold=.18, nu=8, nv=4, tip=1.3).at(0, 0, -.06))

# ---------- the shell's fittings ----------
WY0, WY1, ZN = .98, 2.06, -2.6
def window(x, w):                                # in the back wall's frame
    x0, x1, ym, hh, z = x - w/2, x + w/2, (WY0 + WY1)/2, WY1 - WY0, ZN - .06; A, B = 0xd9dcdf, 0x4d4842; g = Group()
    for y in (WY0 + .012, WY1 - .012): g.add(rbox(w, .035, .12, .005, A, div=.2).at(x, y, z))
    for k in (x0 + .014, x1 - .014): g.add(rbox(.035, hh, .12, .005, A, div=.2).at(k, ym, z))
    for k in (0, 1):
        sx, sz, sw = x + (.25 if k else -.25)*w, z + (-.025 if k else .015), w/2 + .02
        for y in (WY0 + .045, WY1 - .045): g.add(rbox(sw, .032, .022, .004, A).at(sx, y, sz))
        for s in (-1, 1): g.add(rbox(.032, hh - .07, .022, .004, A).at(sx + s*(sw/2 - .016), ym, sz))
    g.add(rbox(.012, .07, .014, .003, STEEL).at(x + .012, ym, z + .03)); n = round(w/.125); zb = ZN + .022
    for i in range(1, n): g.add(bar((x0 + i*w/n, WY0 + .02, zb), (x0 + i*w/n, WY1 - .02, zb), .0058, B, 7))
    for y in (WY0 + hh*.3, WY0 + hh*.7): g.add(rbox(w, .02, .007, .0015, B).at(x, y, zb + .006))
    for i in range(n): c = x0 + (i + .5)*w/n; q = w/n*.36; g.add(tube([(c, ym - q*1.5, zb + .004), (c + q, ym, zb + .004), (c, ym + q*1.5, zb + .004), (c - q, ym, zb + .004)], .0042, 5, B, closed=True), blob(.008, .008, .005, 8, 4, col=GOLD).at(c, ym, zb + .006))
    for y in (WY0 + .012, WY1 - .012): g.add(rbox(w + .06, .022, .02, .003, B).at(x, y, zb))
    g.add(rbox(w + .2, .03, .15, .008, WHITE, div=.12).at(x, WY0 - .018, ZN + .07), rbox(w + .14, .028, .03, .005, CREAM).at(x, WY0 - .045, ZN + .016)); return g
def rod(x, w):
    y, z = 2.2, ZN + .1; g = G(bar((x - w/2 - .32, y, z), (x + w/2 + .32, y, z), .0095, 0x6b5136, 10))
    for s in (-1, 1): g.add(blob(.021, .021, .021, 12, 8, col=GOLD).at(x + s*(w/2 + .335), y, z), lathe([(0, 0), (.014, 0), (.014, .006), (0, .006)], 10, GOLD).rot(0, 0, math.pi/2).at(x + s*(w/2 + .318), y, z), tube([(x + s*(w/2 + .28), y - .01, z), (x + s*(w/2 + .28), y - .02, ZN + .05), (x + s*(w/2 + .28), y - .03, ZN)], .005, 6, 0x6b5136))
    return g
def doorleaf():                                  # .76 wide, hinge side at -x, room side +z
    g = G(rbox(.79, 1.935, .04, .004, TEAK, 'wood', div=.2, grain=1).at(0, .972, .012))
    for y, h in ((1.44, .74), (.55, .78)):
        for x in (-.18, .18): g.add(rbox(.27, h, .008, .002, TEAKD, 'wood', div=.2, grain=1).at(x, y, .0325), rbox(.215, h - .055, .012, .005, tint(TEAK, 1.05), 'wood', div=.2, grain=1).at(x, y, .037))
    for z, s in ((.033, 1), (-.009, -1)): g.add(rbox(.045, .17, .007, .003, GOLD).at(.335, .93, z + s*.002), tube(fillet([(.335, .95, z), (.335, .95, z + s*.042), (.24, .948, z + s*.044)], .014, 4), .0075, 8, GOLD), blob(.006, .008, .003, 8, 4, col=BLACK).at(.335, .885, z + s*.006))
    return g
def doorframe():                                 # in doorG's frame: opening .86 wide, 1.95 high
    g = Group()
    for s in (-1, 1): g.add(rbox(.05, 1.98, .17, .006, CREAM, div=.25).at(s*.43, .99, -.075), rbox(.075, 2.03, .02, .006, WHITE, div=.25).at(s*.455, 1.015, .02))
    g.add(rbox(.9, .05, .17, .006, CREAM, div=.25).at(0, 1.972, -.075), rbox(1.0, .08, .024, .007, WHITE, div=.25).at(0, 2.03, .022), rbox(.8, .012, .16, .003, 0x9a8f80).at(0, .006, -.07))
    for y in (.3, 1.0, 1.7): g.add(bar((-.405, y - .045, .036), (-.405, y + .045, .036), .007, GOLD, 8))
    return g
def ceilingfan():
    c, m = 0xf1ece2, GOLD; A = G(lathe([(0, 0), (.07, 0), (.072, -.008), (.05, -.045), (.018, -.055), (0, -.055)], 24, c), bar((0, 0, 0), (0, -.29, 0), .0115, c, 10)); B = G(lathe([(0, .055), (.03, .055), (.045, .045), (.108, .03), (.118, .012), (.118, -.012), (.1, -.03), (.06, -.04), (0, -.04)], 30, [c]*3 + [m] + [c]*4), blob(.045, .03, .045, 18, 8, col=0xfff3d6).at(0, -.045, 0))
    for i in range(4):
        n = 12; t = np.linspace(0, 1, n); w = np.interp(t, [0, .08, .3, .75, .93, 1], [.03, .048, .058, .066, .055, .02]); v = np.linspace(-1, 1, 5); P = np.array([[(.17 + .5*a, -.004 + .012*b*math.cos(a*1.2) - .006*a, ww*b) for b in v] for a, ww in zip(t, w)]); hi, lo = surf(P + V(0, .0035, 0), 0x9a6a42, np.stack(np.meshgrid(t*.5, v*.06, indexing='ij'), -1), 'wood'), surf(P - V(0, .0035, 0), 0x9a6a42, np.stack(np.meshgrid(t*.5, v*.06, indexing='ij'), -1), 'wood')
        for p, s in ((hi, 1), (lo, -1)):
            if p.N[:, 1].mean()*s < 0: p.N = -p.N
            if np.cross(p.P[p.F[8, 1]] - p.P[p.F[8, 0]], p.P[p.F[8, 2]] - p.P[p.F[8, 0]])[1]*s < 0: p.F = p.F[:, ::-1]
        e = np.concatenate([P[:, -1], P[::-1, 0]]); arm = G(hi, lo, tube(e, .0038, 5, 0x8a5c38, closed=True), rbox(.15, .008, .034, .003, m).at(.15, .002, 0), blob(.008, .004, .008, 8, 4, col=m).at(.2, .009, .0), blob(.008, .004, .008, 8, 4, col=m).at(.225, .009, 0)); B.add(arm.rot(.06, 0, 0).rot(0, i*math.pi/2, 0))
    return A, B
def wallclock(): return lathe([(0, -.012), (.128, -.012), (.136, 0), (.136, .012), (.128, .022), (.119, .02), (.118, .01), (0, .01)], 40, [0x2b2d33]*5 + [GOLD, 0xf6f2e8]).rot(math.pi/2, 0, 0)
def tubelight(): return G(rbox(1.02, .042, .06, .01, 0xf4f1ea, seg=2).at(0, .022, .0), *[rbox(.03, .05, .05, .008, 0xe3e0d8, seg=2).at(s*.485, -.008, .016) for s in (-1, 1)], rbox(.98, .012, .07, .004, 0xffffff).at(0, .0, -.0))
def switchplate(): return G(rbox(.09, .13, .012, .005, 0xf4f1ea, seg=2), rbox(.05, .075, .004, .002, 0xdedad0).at(0, 0, .007), blob(.004, .004, .002, 8, 4, col=STEEL).at(0, .052, .006), blob(.004, .004, .002, 8, 4, col=STEEL).at(0, -.052, .006))
def corkframe(w=.8, h=.55): return G(*[rbox(w, .032, .026, .006, TEAKD, 'wood', grain=0).at(0, s*(h/2 - .016), .002) for s in (-1, 1)], *[rbox(.032, h - .05, .026, .006, TEAKD, 'wood', grain=1).at(s*(w/2 - .016), 0, .002) for s in (-1, 1)], rbox(w - .04, h - .04, .01, .001, 0x8a5c38).at(0, 0, -.004))
def shoerack():
    g = Group()
    for y in (.06, .26):
        for z in (-.085, -.03, .03, .085): g.add(rbox(.68, .014, .036, .003, TEAK, 'wood', grain=0).at(0, y, z))
    for s in (-1, 1): g.add(rbox(.024, .34, .26, .006, TEAKD, 'wood', grain=1).at(s*.35, .17, 0))
    for i, c in enumerate((0xf4f1ea, 0x3f74c4, 0x2b2c30, 0xb8323b, 0xb8d83c)): g.add(pair(c, .046, 0, 1).scale(.9).at(-.23 + (i % 3)*.23, .068 + .2*(i > 2), 0))
    g.add(folded(.17, .14, 3, 0xece6da).at(.22, .268, 0)); return g

# ---------- the kitchenette, in the room's frame ----------
CH, X0, X1, Z0, Z1, ZF = .7, -2.96, -.86, 2.8, 3.2, 4.4
BODY, DOOR, TOPC = 0x35695f, 0x437f73, 0xe4d8c2
def cab(w, h, col=DOOR):                         # a panelled cupboard door facing +z
    st = .04; g = G(rbox(w - .02, h - .02, .008, .001, tint(col, .9), div=.2).at(0, 0, .004)); [g.add(rbox(st, h, .016, .003, col, div=.25).at(s*(w/2 - st/2), 0, .008), rbox(w - 2*st, st, .0155, .003, col).at(0, s*(h/2 - st/2), .008)) for s in (-1, 1)]; return g
def pull(L=.09, vertical=False): p = tube(fillet([(-L/2, 0, 0), (-L/2, 0, .022), (L/2, 0, .022), (L/2, 0, 0)], .01, 3), .0048, 7, GOLD); return p.rot(0, 0, math.pi/2) if vertical else p
def tilequad(w, h): return Part([(-w/2, -h/2, 0), (w/2, -h/2, 0), (w/2, h/2, 0), (-w/2, h/2, 0)], np.tile([0, 0, 1], (4, 1)), [[0, 1, 2], [0, 2, 3]], None, [(0, 0), (w/1.28, 0), (w/1.28, h/.64), (0, h/.64)], 'tile')
def tiles(w, h, k=.16):
    g = Group(); nx, ny = math.ceil(w/k), math.ceil(h/k)
    for i in range(nx):
        for j in range(ny):
            a, b, c, d = -w/2 + i*w/nx, -w/2 + (i + 1)*w/nx, -h/2 + j*h/ny, -h/2 + (j + 1)*h/ny; g.add(Part([(a, c, 0), (b, c, 0), (b, d, 0), (a, d, 0)], np.tile([0, 0, 1], (4, 1)), [[0, 1, 2], [0, 2, 3]], None, [((x + w/2)/1.28, (y + h/2)/.64) for x, y in ((a, c), (b, c), (b, d), (a, d))], 'tile'))
    return g
def frontcounter():
    L, cx, cz = X1 - X0, (X0 + X1)/2, (Z0 + Z1)/2; g = G(rbox(L, CH - .1, Z1 - Z0 - .06, .005, BODY, div=.18).at(cx, .06 + (CH - .1)/2, cz), rbox(L - .04, .06, Z1 - Z0 - .12, .003, BLACK).at(cx, .03, cz), rbox(L + .06, .04, Z1 - Z0 + .05, .009, TEAK, 'wood', div=.09, grain=0).at(cx + .02, CH - .02, cz)); g.add(tiles(L - .06, CH - .16).rot(0, math.pi, 0).at(cx, .06 + (CH - .1)/2, Z0 + .024))
    for y in (.075, CH - .055): g.add(rbox(L, .026, .016, .004, CREAM).at(cx, y, Z0 + .021))
    for s in (-1, 1): g.add(rbox(.03, CH - .12, .016, .004, CREAM).at(cx + s*(L/2 - .015), CH/2, Z0 + .021))
    for i in range(4): x = X0 + .28 + i*.515; g.add(cab(.48, .36).at(x, .255, Z1 - .031), cab(.48, .13).at(x, .515, Z1 - .031), pull().at(x, .515, Z1 - .017), pull(.07).at(x, .4, Z1 - .017))
    return g
def backcounter():
    x1 = -1.15; L, cx, zc = x1 - X0, (X0 + x1)/2, ZF - .225; g = G(rbox(L, CH - .1, .4, .005, BODY, div=.18).at(cx, .06 + (CH - .1)/2, zc + .01), rbox(L - .04, .06, .34, .003, BLACK).at(cx, .03, zc)); sx0, sx1, sz0, sz1 = -2.13, -1.77, zc - .12, zc + .11 # the top is cut for the sink
    for a, b, c, d in ((X0 - .0, sx0, zc - .225, zc + .225), (sx1, x1 + .02, zc - .225, zc + .225), (sx0, sx1, zc - .225, sz0), (sx0, sx1, sz1, zc + .225)): g.add(rbox(b - a, .04, d - c, .004, TOPC, div=.12).at((a + b)/2, CH - .02, (c + d)/2))
    sk = 0xc3c8cc; w, d = sx1 - sx0, sz1 - sz0; c = ((sx0 + sx1)/2, (sz0 + sz1)/2); g.add(rbox(w, .004, d, .001, tint(sk, .8)).at(c[0], CH - .13, c[1])); [g.add(rbox(.004, .13, d, .001, sk, div=.06).at(c[0] + s*w/2, CH - .065, c[1]), rbox(w, .13, .004, .001, sk, div=.06).at(c[0], CH - .065, c[1] + s*d/2)) for s in (-1, 1)]; g.add(tube([p*V(1, 1, 1) + V(c[0], CH + .001, c[1]) for p in loop_rect(w + .014, d + .014, .02, 0, 4)], .0055, 6, 0xd5d9dc, closed=True), lathe([(0, 0), (.018, 0), (.016, .003), (0, .002)], 14, 0x6d7276).at(c[0], CH - .128, c[1]))
    g.add(tube(fillet([(-1.95, CH, ZF - .07), (-1.95, CH + .24, ZF - .07), (-1.95, CH + .24, ZF - .22), (-1.95, CH + .16, ZF - .22)], .065, 7), .0105, 10, 0xd5d9dc), lathe([(0, 0), (.022, 0), (.022, .012), (.014, .02), (0, .02)], 14, 0xd5d9dc).at(-1.95, CH, ZF - .07)); [g.add(lathe([(0, 0), (.012, 0), (.01, .03), (.014, .034), (.014, .042), (0, .044)], 10, 0xd5d9dc).at(-1.95 + s*.07, CH, ZF - .07), bar((-1.95 + s*.05, CH + .038, ZF - .07), (-1.95 + s*.09, CH + .038, ZF - .07), .004, 0xd5d9dc, 6)) for s in (-1, 1)]
    for i in range(4): x = X0 + .235 + i*.445; g.add(cab(.42, .5).rot(0, math.pi, 0).at(x, .34, zc - .186), pull(.08).rot(0, math.pi, 0).at(x, .55, zc - .2))
    mw = Group(); mw.add(rbox(.42, .25, .28, .014, 0x33353b, seg=3, div=.12).at(0, .131, .02), rbox(.28, .19, .008, .004, 0x16181b).at(-.055, .131, -.122), rbox(.23, .13, .003, .001, 0x2d3a40).at(-.055, .131, -.127), rbox(.088, .19, .006, .003, 0x44474e).at(.15, .131, -.121), rbox(.062, .024, .003, .001, LIME).at(.15, .2, -.125)); [mw.add(rbox(.015, .012, .004, .001, 0x8b9097).at(.13 + .02*i, .16 - .02*j, -.125)) for i in range(3) for j in range(4)]; mw.add(tube(fillet([(.092, .06, -.126), (.092, .06, -.15), (.092, .2, -.15), (.092, .2, -.126)], .01, 3), .005, 7, STEEL)); g.add(mw.at(-2.68, CH, zc + .02)) # (door faces the cook)
    k = 0xc8432c; g.add(G(lathe([(0, 0), (.072, 0), (.078, .01), (.074, .07), (.056, .125), (.042, .138), (.04, .142), (.018, .15), (0, .15)], 24, [BLACK] + [k]*5 + [0x2b2c30]*2), blob(.012, .011, .012, 10, 6, col=BLACK).at(0, .158, 0), tube(spline([(.06, .075, 0), (.095, .1, 0), (.108, .142, 0)], 8), np.linspace(.015, .008, 8), 9, k), tube(spline([(-.045, .13, 0), (-.085, .135, 0), (-.098, .085, 0), (-.072, .035, 0)], 12), .0085, 7, BLACK)).rot(0, .5, 0).at(-2.3, CH, zc))
    r = G(rbox(.25, .014, .2, .004, TEAK, 'wood').at(0, .02, 0)); [r.add(rbox(.02, .014, .2, .003, TEAKD, 'wood').at(s*.1, .007, 0)) for s in (-1, 1)]
    for i in range(7): [r.add(bar((-.1 + i*.032, .025, z), (-.1 + i*.032, .085, z), .0035, TEAK, 6)) for z in (-.045, .045)]
    for i in range(5): r.add(plate(.095, (WHITE, 0xbfd3da)[i % 2]).rot(0, 0, math.pi/2 - .1).at(-.078 + i*.032, .118, 0))
    g.add(r.at(-1.42, CH, zc + .02)); return g
def plate(r, c): return lathe([(0, 0), (r*.6, 0), (r*.66, .003), (r, .013), (r*.995, .0155), (r*.64, .006), (0, .005)], 26, [c]*4 + [tint(c, .97)]*2)
def wallkitchen():
    x1 = -1.15; L, cx = x1 - X0, (X0 + x1)/2; g = G(*tiles(L, .42).rot(0, math.pi, 0).at(cx, CH + .22, ZF - .034), rbox(L, .5, .25, .005, BODY, div=.16).at(cx, 1.58, ZF - .135), rbox(L + .05, .03, .3, .007, TEAK, 'wood', div=.12).at(cx + .01, 1.845, ZF - .15), rbox(L + .02, .016, .27, .004, TEAKD, 'wood').at(cx + .005, 1.324, ZF - .14), rbox(L, .02, .02, .005, CREAM).at(cx, CH + .435, ZF - .038))
    for i in range(4): x = X0 + .235 + i*.445; g.add(cab(.425, .46).rot(0, math.pi, 0).at(x, 1.58, ZF - .262), pull(.09, True).rot(0, math.pi, 0).at(x + (-.16 if i % 2 else .16), 1.45, ZF - .278))
    ry = 1.215; rz = ZF - .075; g.add(bar((X0 + .48, ry, rz), (x1 - .08, ry, rz), .0062, GOLD, 8)); [g.add(blob(.011, .011, .011, 10, 6, col=GOLD).at(x, ry, rz), bar((x, ry, rz), (x, ry, ZF - .03), .005, GOLD, 6)) for x in (X0 + .48, x1 - .08)]
    for x, k in ((-2.3, 0), (-2.12, 1), (-1.8, 0), (-1.62, 1), (-1.44, 2)):
        g.add(tube(spline([(x, ry + .008, rz + .004), (x, ry + .002, rz - .012), (x, ry - .02, rz - .008), (x, ry - .1, rz - .006), (x, ry - .17, rz - .006)], 12), .0046, 6, TEAK if not k else STEEL))
        if k == 0: g.add(blob(.026, .038, .008, 14, 8, col=TEAK).at(x, ry - .2, rz - .006))
        elif k == 1: g.add(lathe([(0, -.03), (.02, -.024), (.032, -.004), (.034, 0), (.03, -.002), (.018, -.02), (0, -.026)], 18, STEEL).at(x, ry - .185, rz - .018))
        else: [g.add(rbox(.008, .075, .003, .001, STEEL).at(x + j*.0125, ry - .205, rz - .006)) for j in (-2, -1, 0, 1, 2)]; g.add(rbox(.058, .01, .004, .001, STEEL).at(x, ry - .168, rz - .006), rbox(.058, .01, .004, .001, STEEL).at(x, ry - .243, rz - .006))
    for i, c in enumerate((0xc8432c, 0xe0a63a, 0x4d8a3f)): g.add(lathe([(0, 0), (.046, 0), (.049, .004), (.049, .115), (.051, .117), (.051, .135), (.046, .139), (0, .139)], 20, [c]*3 + [CREAM]*4).at(-2.7 + i*.125, 1.86, ZF - .15), lathe([(.0496, .035), (.0496, .085)], 20, WHITE).at(-2.7 + i*.125, 1.86, ZF - .15))
    g.add(lathe([(0, 0), (.09, 0), (.11, .05), (.13, .09), (.125, .09), (.1, .045), (0, .012)], 24, 0xb98d5c).at(-1.75, 1.86, ZF - .15)); return g
def tomato(): return G(blob(.031, .027, .031, 16, 10, col=0xd8432c, fn=lambda P: P - np.stack([0*P[..., 0], .009*np.exp(-(np.hypot(P[..., 0], P[..., 2])/.011)**2)*(P[..., 1] > 0), 0*P[..., 0]], -1)), *[leaf(.017, .006, 0x4d8a3f, bend=.2, nu=2, nv=2, mat='paint').rot(0, i*1.257, 0).at(0, .021, 0) for i in range(5)])
def plantain(c): t = np.linspace(-1, 1, 12); return tube([(.085*x, .018*(1 - x*x), 0) for x in t], .0185*np.clip(1.06 - np.abs(t)**5, .22, 1), 7, c).add(bar((.085, 0, 0), (.1, -.004, 0), .005, 0x6a5a2a, 6))
def counterbits():
    g = Group(); z = CH; rc = lathe([(0, .008), (.098, .008), (.104, .016), (.112, .14), (.11, .148), (.112, .15), (.108, .168), (.07, .186), (.03, .192), (0, .193)], 28, [0xf4f1ea]*4 + [0xc4c9cd]*2 + [0xe9e6de]*3).add(blob(.014, .013, .014, 10, 6, col=BLACK).at(0, .202, 0), rbox(.07, .045, .02, .006, 0xc8432c, seg=2).at(0, .055, .104), rbox(.014, .02, .006, .002, WHITE).at(0, .055, .116)); [rc.add(rbox(.03, .014, .03, .005, BLACK, seg=2).at(s*.118, .11, 0)) for s in (-1, 1)]; g.add(rc.at(-2.72, z, 3.0))
    for i, c in enumerate((0xb83a1c, 0xe0a63a, 0x5d9b3f, 0x4a2a18)): g.add(lathe([(0, 0), (.02, 0), (.0215, .003), (.0215, .046), (.018, .052), (.0225, .053), (.0225, .068), (.02, .07), (0, .07)], 14, [c]*3 + [0xe9f0ee] + [BLACK]*4).at(-2.505 + i*.055, z, 2.88), lathe([(.0219, .014), (.0219, .032)], 14, CREAM).at(-2.505 + i*.055, z, 2.88))
    g.add(lathe([(0, 0), (.028, 0), (.031, .004), (.031, .1), (.013, .14), (.012, .162), (.015, .163), (.015, .182), (0, .184)], 18, [0xe8b83a]*5 + [0xd8432c]*3).at(-2.48, z, 3.06), lathe([(.0315, .03), (.0315, .078)], 18, 0xfaf3df).at(-2.48, z, 3.06))
    b = lathe([(0, .004), (.085, .004), (.09, .01), (.118, .062), (.122, .066), (.112, .066), (.085, .014), (0, .012)], 24, 0xc39a68); [b.add(tube([(lerp(.092, .119, k)*math.sin(a)*(1 + .012*(i % 2)), .012 + .052*k, lerp(.092, .119, k)*math.cos(a)*(1 + .012*(i % 2))) for i, a in enumerate(np.linspace(0, 2*math.pi, 33)[:-1])], .004, 4, tint(0xc39a68, .85 + .15*j), closed=True)) for j, k in enumerate((.1, .5, .9))]
    for x, zz, y in ((-.045, -.03, .045), (.03, -.05, .047), (-.02, .04, .048), (-.075, .025, .05)): b.add(tomato().rot(.2, x*50, .1).at(x, y, zz))
    b.add(plantain(0xe9c14a).rot(0, .5, .12).at(.035, .078, .02), plantain(0xa8bf45).rot(0, .95, -.05).at(.045, .098, .0)); g.add(b.at(-2.24, z, 2.93))
    g.add(rbox(.27, .022, .2, .006, 0xdca066, 'wood', div=.08, grain=0).at(-2.03, z + .011, 3.05), *[plate(.08, c).at(-.95, z + .001 + i*.0085, 3.03) for i, c in enumerate((WHITE, 0xbfd3da, WHITE))], lathe([(0, 0), (.026, 0), (.028, .004), (.032, .09), (.0295, .09), (.026, .008), (0, .008)], 18, LIME).at(-.92, z, 2.87), folded(.13, .1, 2, 0xc8432c, 0xf4f1ea, .008).rot(0, .3, 0).at(-1.08, z, 3.13)); return g
def stove():
    P1, P2, sx, sz, z = -1.63, -1.36, -1.495, 3.02, CH; g = G(rbox(.58, .038, .3, .008, 0xc3c8cc, div=.12).at(sx, z + .03, sz), rbox(.54, .004, .26, .001, 0x3b3e44).at(sx, z + .0495, sz)); [g.add(lathe([(0, 0), (.014, 0), (.014, .012), (0, .012)], 8, BLACK).at(sx + a*.25, z, sz + b*.12)) for a in (-1, 1) for b in (-1, 1)]
    for px, pz in ((P1, 3.05), (P2, 3.0)):
        g.add(lathe([(0, .051), (.03, .051), (.034, .058), (.05, .058), (.052, .064), (.046, .067), (0, .067)], 20, [0x2b2c30]*3 + [GOLD]*2 + [0x2b2c30]).at(px, z, pz), tube([(px + .078*math.sin(a), z + .055, pz + .078*math.cos(a)) for a in np.linspace(0, 2*math.pi, 25)[:-1]], .004, 5, 0x2b2c30, closed=True))
        for i in range(4): a = i*math.pi/2 + .785; d = V(math.sin(a), 0, math.cos(a)); g.add(tube(fillet([d*.078 + V(px, z + .054, pz), d*.074 + V(px, z + .073, pz), d*.03 + V(px, z + .073, pz)], .006, 3), .004, 5, 0x2b2c30))
        g.add(lathe([(0, 0), (.019, 0), (.0175, .016), (0, .017)], 16, BLACK).rot(math.pi/2, 0, 0).at(px, z + .03, sz + .15), rbox(.003, .014, .003, .0005, WHITE).at(px, z + .032, sz + .168))
    return g
def cylinder():                                  # the gas bottle, origin on the floor
    c = 0x3f9a55; g = G(lathe([(0, .02), (.09, .02), (.118, .05), (.122, .07), (.122, .2), (.1235, .204), (.1235, .214), (.122, .218), (.122, .32), (.108, .38), (.07, .415), (.03, .425), (0, .425)], 30, c), lathe([(.104, 0), (.108, 0), (.108, .045), (.104, .045)], 26, tint(c, .7)), lathe([(.1225, .11), (.1225, .165)], 30, WHITE)); a = np.linspace(.5, 2*math.pi - .5, 24); C = np.array([[(.075*math.sin(t), y, .075*math.cos(t)) for y in (.41, .5)] for t in a]); g.add(surf(C, tint(c, .85), mat='cloth'), tube(C[:, 1], .006, 6, tint(c, .85)))
    g.add(lathe([(0, .42), (.018, .42), (.018, .45), (.012, .455), (.012, .478), (0, .48)], 12, GOLD), lathe([(0, .478), (.022, .478), (.024, .486), (.022, .498), (0, .5)], 14, 0x2b2c30), bar((0, .46, 0), (0, .46, .045), .009, GOLD, 8)); return g
def hose(): return tube(spline([(-.64, .462, 3.065), (-.62, .5, 3.15), (-.66, .74, 3.2), (-.82, .735, 3.185), (-1.05, .728, 3.18), (-1.21, .73, 3.13)], 34), .0095, 8, 0xe07a34)
def pendant(): return lathe([(.016, .1), (.026, .098), (.03, .085), (.07, .072), (.13, .035), (.165, -.02), (.17, -.026), (.166, -.028), (.126, .028), (.066, .064), (0, .072)], 30, [0xd6ff4b]*6 + [0xfffaf0]*4, 'shade'), G(bar((0, .1, 0), (0, .72, 0), .0035, BLACK, 5), lathe([(0, .7), (.03, .7), (.03, .715), (.02, .735), (0, .74)], 14, WHITE), lathe([(0, .09), (.017, .09), (.017, .125), (.008, .135), (0, .135)], 12, GOLD))
def pan(): return lathe([(0, 0), (.098, 0), (.104, .004), (.128, .044), (.131, .046), (.126, .047), (.1, .009), (0, .007)], 30, [0x26272b]*5 + [0x3a3c42]*2).add(tube([V(-.6, 0, .8)*.12 + V(0, .034, 0), V(-.6, 0, .8)*.15 + V(0, .036, 0), V(-.6, 0, .8)*.2 + V(0, .037, 0), V(-.6, 0, .8)*.275 + V(0, .037, 0)], [.007, .009, .0125, .0115], 9, 0x33353b))
def pot():
    c = 0xc9532c; g = lathe([(0, 0), (.08, 0), (.088, .008), (.097, .09), (.1, .092), (.1, .097), (.094, .097), (.086, .012), (0, .01)], 28, [c]*6 + [0xeae2d2]*2); [g.add(tube(fillet([(s*.092, .072, -.026), (s*.122, .074, -.026), (s*.122, .074, .026), (s*.092, .072, .026)], .015, 4), .0058, 7, 0x2b2c30)) for s in (-1, 1)]
    return g, lathe([(.1, 0), (.101, .004), (.096, .01), (.05, .026), (0, .03)], 28, tint(c, 1.05)).add(lathe([(0, .028), (.008, .03), (.008, .038), (.018, .042), (.018, .05), (0, .054)], 14, 0x2b2c30))
