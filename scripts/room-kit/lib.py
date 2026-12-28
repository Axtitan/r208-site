"""Room 208 model kit: small numpy modelling helpers, cloth simulation through Blender, and a GLB writer.
Everything is in the room's own axes (x right, y up, z toward the front wall), in metres. Blender only sees a converted copy."""
import math, json, struct, zlib
import numpy as np

def srgb(h):                                    # 0xrrggbb -> 0..1 sRGB triple
    if not isinstance(h, int): return np.array(h, float)
    return np.array([(h >> 16) & 255, (h >> 8) & 255, h & 255], float)/255
def tint(h, k): return np.clip(srgb(h)*k, 0, 1)
def mixc(a, b, t): return srgb(a)*(1 - t) + srgb(b)*t
rng = np.random.default_rng(208)
def V(*a): return np.array(a, float)
def unit(v): n = np.linalg.norm(v, axis=-1, keepdims=True); return v/np.where(n < 1e-12, 1, n)
def smooth(a, b, x): x = np.clip((x - a)/(b - a), 0, 1); return x*x*(3 - 2*x)
def lerp(a, b, t): return a + (b - a)*t

class Part:
    """positions, normals, uvs, colours, triangles, one material"""
    def __init__(s, P, N, F, C=None, U=None, mat='paint'):
        s.P = np.asarray(P, float).reshape(-1, 3); s.N = unit(np.asarray(N, float).reshape(-1, 3)); s.F = np.asarray(F, int).reshape(-1, 3); n = len(s.P)
        C = np.array([1., 1, 1]) if C is None else C if not isinstance(C, int) else srgb(C)
        s.C = np.broadcast_to(np.asarray(C, float), (n, 3)).copy(); s.U = np.zeros((n, 2)) if U is None else np.asarray(U, float).reshape(-1, 2); s.mat = mat
    def copy(s): return Part(s.P.copy(), s.N.copy(), s.F.copy(), s.C.copy(), s.U.copy(), s.mat)
    def at(s, x=0, y=0, z=0): s.P = s.P + V(x, y, z); return s
    def scale(s, x, y=None, z=None):
        k = V(x, x if y is None else y, x if z is None else z); s.P = s.P*k; s.N = unit(s.N/k)
        if k.prod() < 0: s.F = s.F[:, ::-1]
        return s
    def rot(s, x=0, y=0, z=0):                  # three.js Euler XYZ
        m = euler(x, y, z); s.P = s.P@m.T; s.N = s.N@m.T; return s
    def mat3(s, m): s.P = s.P@m.T; s.N = s.N@m.T; return s
    def col(s, c): s.C[:] = srgb(c); return s
    def paint(s, fn): s.C = np.clip(fn(s.P, s.C), 0, 1); return s

def euler(x, y, z):
    cx, sx, cy, sy, cz, sz = math.cos(x), math.sin(x), math.cos(y), math.sin(y), math.cos(z), math.sin(z)
    return np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])@np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])@np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
def align(a, b):                                # rotation taking direction a to b
    a, b = unit(V(*a)), unit(V(*b)); v = np.cross(a, b); c = a@b
    if c < -.9999: p = unit(np.cross(a, [1, 0, 0] if abs(a[0]) < .9 else [0, 1, 0])); return 2*np.outer(p, p) - np.eye(3)
    k = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + k + k@k/(1 + c)

class Group(list):
    """a named node: a list of parts"""
    def add(s, *ps):
        for p in ps:
            if isinstance(p, Part): s.append(p)
            elif p is not None: s.add(*p)
        return s
    def each(s, f): [f(p) for p in s]; return s
    def at(s, *a): return s.each(lambda p: p.at(*a))
    def rot(s, *a, **k): return s.each(lambda p: p.rot(*a, **k))
    def scale(s, *a): return s.each(lambda p: p.scale(*a))
    def mat3(s, m): return s.each(lambda p: p.mat3(m))
    def copy(s): return Group(p.copy() for p in s)
def G(*ps): return Group().add(*ps)

def grid_faces(nu, nv, off=0, flip=False):
    i, j = np.meshgrid(np.arange(nu - 1), np.arange(nv - 1), indexing='ij'); a = (i*nv + j).ravel() + off; b, c, d = a + nv, a + nv + 1, a + 1
    f = np.concatenate([np.stack([a, b, c], 1), np.stack([a, c, d], 1)]); return f[:, ::-1] if flip else f
def grid_normals(P):                            # P (nu, nv, 3)
    du, dv = np.gradient(P, axis=0), np.gradient(P, axis=1); return unit(np.cross(du, dv))

def surf(P, col=0xffffff, uv=None, mat='paint', flip=False, N=None, wrapv=False, wrapu=False):
    P = np.asarray(P, float); nu, nv = P.shape[:2]
    if N is None:
        if wrapv: Q = np.concatenate([P[:, -2:-1], P, P[:, 1:2]], 1); N = grid_normals(Q)[:, 1:-1]
        elif wrapu: Q = np.concatenate([P[-2:-1], P, P[1:2]], 0); N = grid_normals(Q)[1:-1]
        else: N = grid_normals(P)
    if flip: N = -N
    if uv is None: u, v = np.meshgrid(np.linspace(0, 1, nu), np.linspace(0, 1, nv), indexing='ij'); uv = np.stack([u, v], -1)
    c = col if isinstance(col, int) else np.asarray(col, float); c = c.reshape(-1, 3) if not isinstance(c, int) and c.ndim > 1 else c
    return Part(P, N, grid_faces(nu, nv, flip=flip), c, uv, mat)

def _cuts(h, div): n = max(1, int(math.ceil(2*h/div))); return np.linspace(-h, h, n + 1)
def rbox(w, h, d, r=.005, col=0xffffff, mat='paint', div=.3, seg=1, faces='xXyYzZ', grain=None, us=1.0):
    """a box with rounded edges. seg=1: flat faces that shade softly into a chamfer. grain: the axis (0,1,2) the wood runs along"""
    H = V(w, h, d)/2; r = min(r, H.min()*.98); ps = Group(); off = rng.random(2)*7; g = int(np.argmax(H)) if grain is None else grain
    def uv(P, ax):
        o = [k for k in range(3) if k != ax]; a = g if g in o else o[int(np.argmax(H[o]))]; b = [k for k in o if k != a][0]; return np.stack([P[..., a]/us + off[0], P[..., b]/us + off[1]], -1)
    axes = []
    for k in range(3):
        inner = _cuts(H[k] - r, div)
        if seg > 1: t = np.sin(np.linspace(0, math.pi/2, seg + 1))[1:]; t = np.tan(np.linspace(0, math.pi/4, seg//2 + 2))[1:]; inner = np.concatenate([-(H[k] - r) - r*t[::-1], inner, (H[k] - r) + r*t])
        axes.append(inner)
    for ax in range(3):
        a, b = (ax + 1) % 3, (ax + 2) % 3
        for s in (-1, 1):
            if 'xyz'[ax] not in faces and s < 0 or 'XYZ'[ax] not in faces and s > 0: continue
            A, B = np.meshgrid(axes[a], axes[b], indexing='ij'); P = np.zeros(A.shape + (3,)); P[..., a], P[..., b], P[..., ax] = A, B, s*H[ax]
            if seg > 1:
                I = np.clip(P, -(H - r), H - r); N = unit(P - I); P = I + r*N
            else: N = np.zeros_like(P); N[..., ax] = s
            ps.add(Part(P, N, grid_faces(*A.shape, flip=s < 0), col, uv(P, ax), mat))
    if seg == 1 and faces == 'xXyYzZ':          # the chamfers, sharing the faces' own normals so they shade as a soft edge
        P, N, U, F = [], [], [], []
        for ax in range(3):                     # edges that run along ax
            a, b = (ax + 1) % 3, (ax + 2) % 3
            for sa in (-1, 1):
                for sb in (-1, 1):
                    q = np.zeros((2, len(axes[ax]), 3)); nn = np.zeros_like(q); q[..., ax] = axes[ax]
                    q[0, :, a] = sa*H[a]; q[0, :, b] = sb*(H[b] - r); nn[0, :, a] = sa; q[1, :, a] = sa*(H[a] - r); q[1, :, b] = sb*H[b]; nn[1, :, b] = sb
                    base = sum(map(len, P)); u = np.stack([q[..., ax]/us + off[0], (q[..., a] + q[..., b])/us + off[1]], -1)
                    P.append(q.reshape(-1, 3)); N.append(nn.reshape(-1, 3)); U.append(u.reshape(-1, 2)); F.append(grid_faces(2, len(axes[ax]), base, flip=sa*sb < 0))
        base = sum(map(len, P)); cs = []
        for sx in (-1, 1):
            for sy in (-1, 1):
                for sz in (-1, 1):
                    s = V(sx, sy, sz); q = np.tile(s*(H - r), (3, 1)); q[range(3), range(3)] = s*H; P.append(q); N.append(np.eye(3)*s); U.append(np.zeros((3, 2)) + off); f = [base, base + 1, base + 2]; cs.append(f if sx*sy*sz > 0 else f[::-1]); base += 3
        ps.add(Part(np.concatenate(P), np.concatenate(N), np.concatenate(F + [np.array(cs)]), col, np.concatenate(U), mat))
    return ps

def lathe(prof, seg=24, col=0xffffff, mat='paint', sharp=35, arc=2*math.pi):
    """spin (radius, height) points round y. Corners sharper than `sharp` degrees stay crisp. col may be one per segment"""
    one = not isinstance(col, (list, tuple)); pr = np.array(prof, float); d = np.diff(pr, axis=0); d = d/np.maximum(np.linalg.norm(d, axis=1, keepdims=True), 1e-9); nn = np.stack([d[:, 1], -d[:, 0]], 1); runs = [[0]]
    for i in range(1, len(d)): (runs[-1].append(i) if d[i]@d[i - 1] > math.cos(math.radians(sharp)) and (one or np.allclose(srgb(col[i]), srgb(col[i - 1]))) else runs.append([i]))
    a = np.linspace(0, arc, seg + 1); out = Group()
    for run in runs:
        idx = [run[0]] + [i + 1 for i in run]; q = pr[idx]; n = np.array([nn[run[0]]] + [nn[i] + nn[i + 1] for i in run[:-1]] + [nn[run[-1]]]); n = unit(n)
        P = np.stack([np.outer(np.sin(a), q[:, 0]), np.tile(q[:, 1], (seg + 1, 1)), np.outer(np.cos(a), q[:, 0])], -1); N = np.stack([np.outer(np.sin(a), n[:, 0]), np.tile(n[:, 1], (seg + 1, 1)), np.outer(np.cos(a), n[:, 0])], -1)
        u, v = np.meshgrid(a/(2*math.pi), np.linspace(0, 1, len(q)), indexing='ij')
        out.add(Part(P, N, grid_faces(seg + 1, len(q)), col if one else srgb(col[run[0]]), np.stack([u, v], -1), mat))
    return out

def spline(pts, n):                             # Catmull-Rom through the points, n samples
    p = np.array(pts, float); p = np.concatenate([[2*p[0] - p[1]], p, [2*p[-1] - p[-2]]]); t = np.linspace(0, len(p) - 3 - 1e-9, n); i = t.astype(int); f = (t - i)[:, None]; a, b, c, d = p[i], p[i + 1], p[i + 2], p[i + 3]
    return .5*((2*b) + (-a + c)*f + (2*a - 5*b + 4*c - d)*f**2 + (-a + 3*b - 3*c + d)*f**3)
def fillet(pts, r, n=4):                        # a polyline with its corners rounded
    p = [V(*q) for q in pts]; out = [p[0]]
    for a, b, c in zip(p, p[1:], p[2:]):
        u, w = a - b, c - b; k = min(r, np.linalg.norm(u)*.49, np.linalg.norm(w)*.49); s, e = b + unit(u)*k, b + unit(w)*k; out += [(1 - t)**2*s + 2*t*(1 - t)*b + t*t*e for t in np.linspace(0, 1, n + 1)]
    return np.array(out + [p[-1]])
def tube(pts, r, seg=8, col=0xffffff, mat='paint', closed=False, caps=True, flat=1, up=None):
    """a round bar along points; r one radius or one per point; flat < 1 squashes it into a strap"""
    p = np.array(pts, float); n = len(p); rr = np.broadcast_to(np.asarray(r, float), (n,)); t = unit(np.gradient(p, axis=0)) if not closed else unit(np.roll(p, -1, 0) - np.roll(p, 1, 0))
    u = np.cross(t[0], [0, 1, 0] if up is None else up); u = unit(u if np.linalg.norm(u) > 1e-3 else np.cross(t[0], [1, 0, 0])); us = [u]
    for i in range(1, n): u = u - t[i]*(u@t[i]); u = unit(u); us.append(u)
    U = np.array(us); W = np.cross(t, U); a = np.linspace(0, 2*math.pi, seg + 1); ca, sa = np.cos(a), np.sin(a)
    N = U[:, None]*ca[None, :, None] + W[:, None]*sa[None, :, None]/flat; P = p[:, None] + rr[:, None, None]*(U[:, None]*ca[None, :, None] + W[:, None]*sa[None, :, None]*flat); N = unit(N)
    if closed: P = np.concatenate([P, P[:1]]); N = np.concatenate([N, N[:1]])
    L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P[:, 0], axis=0), axis=1))]); uu, vv = np.meshgrid(L, a/(2*math.pi), indexing='ij')
    out = G(Part(P, N, grid_faces(len(P), seg + 1), col, np.stack([uu, vv], -1), mat))
    if caps and not closed:
        for e, s in ((0, -1), (-1, 1)):
            q = np.concatenate([P[e, :-1], p[e:e + 1] if e == 0 else p[-1:]]); f = np.array([[i, (i + 1) % seg, seg] for i in range(seg)]); out.add(Part(q, np.tile(t[e]*s, (seg + 1, 1)), f if s > 0 else f[:, ::-1], col, None, mat))
    return out
def bar(a, b, r, col=0xffffff, seg=8, mat='paint'): return tube([a, b], r, seg, col, mat)

def sup(c, p): return np.sign(c)*np.abs(c)**p
def blob(rx, ry, rz, nu=16, nv=10, p=1.0, q=1.0, col=0xffffff, mat='paint', fn=None):
    """a sphere, or with p, q < 1 a soft box (superellipsoid)"""
    v = np.linspace(-math.pi/2, math.pi/2, nv + 1); u = np.linspace(0, 2*math.pi, nu + 1); U, W = np.meshgrid(u, v, indexing='ij')
    P = np.stack([rx*sup(np.cos(W), q)*sup(np.sin(U), p), ry*sup(np.sin(W), q), rz*sup(np.cos(W), q)*sup(np.cos(U), p)], -1)
    if fn is not None: P = fn(P)
    N = np.stack([sup(np.cos(W), 2 - q)*sup(np.sin(U), 2 - p)/rx, sup(np.sin(W), 2 - q)/ry, sup(np.cos(W), 2 - q)*sup(np.cos(U), 2 - p)/rz], -1) if fn is None else None
    if N is None:
        Q = np.concatenate([P[-2:-1], P, P[1:2]], 0); N = grid_normals(Q)[1:-1]; N[:, 0] = [0, -1, 0]; N[:, -1] = [0, 1, 0]
    s = surf(P, col, mat=mat, N=N); a, b, c = s.P[s.F[:, 0]], s.P[s.F[:, 1]], s.P[s.F[:, 2]]; s.F = s.F[np.linalg.norm(np.cross(b - a, c - a), axis=1) > 1e-10]; return s
def loft(rings, col=0xffffff, mat='paint', caps=True):   # rings (n, m, 3), each a closed loop
    R = np.asarray(rings, float); R = np.concatenate([R, R[:, :1]], 1); s = surf(R, col, mat=mat, wrapv=True); c = R.mean((0, 1))
    if ((s.P - c)*s.N).sum() < 0: s.N = -s.N
    a, b, d = s.P[s.F[:, 0]], s.P[s.F[:, 1]], s.P[s.F[:, 2]]
    if (np.cross(b - a, d - a)*s.N[s.F[:, 0]]).sum() < 0: s.F = s.F[:, ::-1]
    out = G(s)
    if caps:
        for e, k in ((0, 1), (-1, -2)):
            q = R[e, :-1]; ce = q.mean(0); nn = unit(ce - R[k, :-1].mean(0)); m = len(q); f = np.array([[i, (i + 1) % m, m] for i in range(m)]); t = np.cross(q[1] - q[0], ce - q[0])
            out.add(Part(np.concatenate([q, [ce]]), np.tile(nn, (m + 1, 1)), f if t@nn > 0 else f[:, ::-1], col, None, mat))
    return out
def leaf(L, W, col=0x4f9a3a, bend=.35, fold=.25, nu=6, nv=4, mat='leaf', tip=1.6, heart=0., sway=1.):
    """a curved leaf lying along +z from the stalk, folded along the midrib; uv.x is how much it sways"""
    u = np.linspace(0, 1, nu + 1); v = np.linspace(-1, 1, nv + 1); U, S = np.meshgrid(u, v, indexing='ij'); w = W/2*np.sin(math.pi*np.clip(U, 0, 1)**(1/tip))**.8; w[0] = W*.02 + heart*W*.4; w[-1] = 0
    z = L*U - heart*L*.12*np.abs(S)*(1 - U)**3; y = -bend*L*U**2 + fold*np.abs(S)*w; P = np.stack([S*w, y, z], -1); c = srgb(col)[None, None]*(1.0 + .16*(np.abs(S) < .01)[..., None] - .1*(U[..., None]))
    p = surf(P, np.clip(c, 0, 1), np.stack([U*sway, S*.5 + .5], -1), mat); p.N[p.N[:, 1] < 0] *= -1; p.N[-(nv + 1):] = p.N[-2*(nv + 1):-(nv + 1)]; return p  # (the tip is one point: it faces the way the leaf does)

def tidy(p):
    """face every triangle the way its normals point, drop slivers, and share vertices that match"""
    p.P = np.nan_to_num(p.P); p.N = np.nan_to_num(p.N); k = np.concatenate([np.round(p.P*2e4), np.round(p.N*40), np.round(p.C*200)] + ([np.round(p.U*50)] if p.mat in ('leaf', 'rug', 'tile') else []), 1).astype(np.int64)
    _, i, inv = np.unique(k, axis=0, return_index=True, return_inverse=True); o = np.argsort(np.argsort(i)); s = np.sort(i); f = o[inv.ravel()][p.F]; p.P, p.N, p.C, p.U = p.P[s], p.N[s], p.C[s], p.U[s]
    a, b, c = p.P[f[:, 0]], p.P[f[:, 1]], p.P[f[:, 2]]; n = np.cross(b - a, c - a); m = p.N[f].sum(1); w = (n*m).sum(1) < 0; f[w] = f[w][:, ::-1]; p.F = f[(np.linalg.norm(n, axis=1) > 1e-9)]; return p
def merge(parts):                                # by material -> {mat: Part}
    out = {}
    for m in dict.fromkeys(p.mat for p in parts):
        ps = [p for p in parts if p.mat == m]; o = np.cumsum([0] + [len(p.P) for p in ps]); out[m] = tidy(Part(np.concatenate([p.P for p in ps]), np.concatenate([p.N for p in ps]), np.concatenate([p.F + k for p, k in zip(ps, o)]), np.concatenate([p.C for p in ps]), np.concatenate([p.U for p in ps]), m))
    return out

# ---------- Blender ----------
def to_bl(P): P = np.asarray(P, float); return np.stack([P[..., 0], -P[..., 2], P[..., 1]], -1)
def from_bl(P): P = np.asarray(P, float); return np.stack([P[..., 0], P[..., 2], -P[..., 1]], -1)
def bl_mesh(name, P, F, link=True):
    import bpy
    me = bpy.data.meshes.new(name); P = to_bl(P); F = np.asarray(F, int); me.vertices.add(len(P)); me.vertices.foreach_set('co', P.astype(np.float32).ravel()); k = F.shape[1]
    me.loops.add(F.size); me.loops.foreach_set('vertex_index', F.astype(np.int32).ravel()); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start', np.arange(0, F.size, k, dtype=np.int32)); me.update(calc_edges=True); me.validate()
    ob = bpy.data.objects.new(name, me)
    if link: bpy.context.scene.collection.objects.link(ob)
    return ob
def weld(P, F, tol=1e-4):
    k = np.round(np.asarray(P)/tol).astype(np.int64); _, i, inv = np.unique(k, axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); f = inv[F]; f = f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2])]; return np.asarray(P)[i], f
def body(path):
    b = open(path, 'rb').read(); n, m = struct.unpack('<II', b[:8]); P = np.frombuffer(b, np.float32, n*3, 8).reshape(-1, 3); return weld(P, np.frombuffer(b, np.uint32, m, 8 + n*12).reshape(-1, 3).astype(int), 1e-3)

def decimate(P, F, ratio):                       # a lighter stand-in for a posed body, for the cloth to rest on
    import bpy
    ob = bl_mesh('dec', P, F); m = ob.modifiers.new('d', 'DECIMATE'); m.ratio = ratio; e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); e.calc_loop_triangles()
    q = np.zeros(len(e.vertices)*3, np.float32); e.vertices.foreach_get('co', q); f = np.zeros(len(e.loop_triangles)*3, np.int32); e.loop_triangles.foreach_get('vertices', f); bpy.data.objects.remove(ob, do_unlink=True); return from_bl(q.reshape(-1, 3)), f.reshape(-1, 3)
def cloth(P, F, colliders=(), frames=60, pin=None, pressure=None, stiff=15, bend=.5, mass=.3, shrink=0, thick=.006, gravity=1., quality=8, selfc=False, damp=5, air=1., volume=None, rest=None, cq=2, watch=None):
    """run Blender's cloth solver on a quad mesh; returns the settled points"""
    import bpy
    sc = bpy.context.scene; made = []
    ob = bl_mesh('cloth', P, F); made.append(ob)
    for i, (cp, cf) in enumerate(colliders):
        c = bl_mesh(f'col{i}', cp, cf); made.append(c); md = c.modifiers.new('c', 'COLLISION'); c.collision.thickness_outer = thick; c.collision.cloth_friction = 12; c.collision.damping = .6
    md = ob.modifiers.new('cloth', 'CLOTH'); s = md.settings; s.quality = quality; s.mass = mass; s.air_damping = air
    s.tension_stiffness = s.compression_stiffness = stiff; s.shear_stiffness = stiff*.4; s.bending_stiffness = bend; s.tension_damping = s.compression_damping = damp; s.shear_damping = damp; s.effector_weights.gravity = gravity; s.shrink_min = shrink
    if rest is not None:
        ob.shape_key_add(name='Basis'); k = ob.shape_key_add(name='rest'); k.data.foreach_set('co', to_bl(rest).astype(np.float32).ravel()); k.value = 0; s.rest_shape_key = k
    if pressure is not None: s.use_pressure = True; s.uniform_pressure_force = pressure; s.pressure_factor = 1
    if volume is not None: s.use_pressure_volume = True; s.target_volume = volume
    if pin is not None:
        g = ob.vertex_groups.new(name='pin')
        for i, w in enumerate(pin):
            if w > 0: g.add([i], float(w), 'REPLACE')
        s.vertex_group_mass = 'pin'
    cs = md.collision_settings; cs.use_collision = bool(colliders); cs.distance_min = thick; cs.collision_quality = cq; cs.use_self_collision = selfc; cs.self_distance_min = thick
    md.point_cache.frame_start = 1; md.point_cache.frame_end = frames; sc.frame_start = 1; sc.frame_end = frames
    for f in range(1, frames + 1):
        sc.frame_set(f)
        if watch: open(watch, 'w').write(f'{f}/{frames}')
    e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); q = np.zeros(len(e.vertices)*3, np.float32); e.vertices.foreach_get('co', q); q = from_bl(q.reshape(-1, 3)); assert np.isfinite(q).all()
    for o in made: bpy.data.objects.remove(o, do_unlink=True)
    sc.frame_set(1); return q
def quads(nu, nv): i, j = np.meshgrid(np.arange(nu - 1), np.arange(nv - 1), indexing='ij'); a = (i*nv + j).ravel(); return np.stack([a, a + nv, a + nv + 1, a + 1], 1)
def vnormals(P, F):
    F = np.asarray(F); t = F if F.shape[1] == 3 else np.concatenate([F[:, [0, 1, 2]], F[:, [0, 2, 3]]]); n = np.cross(P[t[:, 1]] - P[t[:, 0]], P[t[:, 2]] - P[t[:, 0]]); N = np.zeros_like(P)
    for k in range(3): np.add.at(N, t[:, k], n)
    return unit(N)
def relax(P, F, n=1, k=.5):                      # a light Laplacian smooth
    F = np.asarray(F); e = np.concatenate([F[:, [i, (i + 1) % F.shape[1]]] for i in range(F.shape[1])]); e = np.concatenate([e, e[:, ::-1]])
    for _ in range(n):
        s = np.zeros_like(P); c = np.zeros(len(P)); np.add.at(s, e[:, 0], P[e[:, 1]]); np.add.at(c, e[:, 0], 1); P = P + k*(s/np.maximum(c, 1)[:, None] - P)
    return P

# ---------- GLB ----------
def pack(a):                                     # per column: difference from the one before, small either way, low bytes then high bytes
    a = a.reshape(len(a), -1); n = a.dtype.itemsize; u = a.view(f'u{n}').astype(np.int64); d = np.diff(u, axis=0, prepend=np.zeros((1, u.shape[1]), np.int64)); h = 1 << (8*n - 1); d = (d + h) % (2*h) - h; z = np.where(d >= 0, 2*d, -2*d - 1)
    return b''.join(((z[:, c] >> (8*k)) & 255).astype(np.uint8).tobytes() for c in range(z.shape[1]) for k in range(n))
def write_glb(path, nodes, extras=None, packed=False):
    """nodes: {name: {mat: Part}}; a part may carry .day and .night (0..1 light per vertex). Positions are 16-bit in the node's box"""
    bin_ = bytearray(); views, acc, meshes, nds, mats = [], [], [], [], []
    def put(a, comp, typ, target, norm=False, mm=False):
        while len(bin_) % 4: bin_.append(0)
        b = pack(a) if packed else a.tobytes(); views.append({'buffer': 0, 'byteOffset': len(bin_), 'byteLength': len(b), **({'byteStride': a.strides[0], 'target': target} if target == 34962 else {'target': target})}); bin_.extend(b)
        d = {'bufferView': len(views) - 1, 'componentType': comp, 'count': len(a), 'type': typ}
        if norm: d['normalized'] = True
        if mm: d['min'] = [int(x) for x in a[:, :3].min(0)]; d['max'] = [int(x) for x in a[:, :3].max(0)]
        acc.append(d); return len(acc) - 1
    enc = lambda c: np.concatenate([np.round(np.sqrt(np.clip(c, 0, 1))*255), np.full((len(c), 1), 255)], 1).astype(np.uint8)
    for name, parts in nodes.items():
        if not parts: continue
        allp = np.concatenate([p.P for p in parts.values()]); lo, hi = allp.min(0), allp.max(0); s = max((hi - lo).max()/65535, 1e-9); prims = []
        for m, p in parts.items():
            if m not in mats: mats.append(m)
            q = np.zeros((len(p.P), 4), np.uint16); q[:, :3] = np.round((p.P - lo)/s); n = np.zeros((len(p.P), 4), np.int8); n[:, :3] = np.round(p.N*127)
            at = {'POSITION': put(q, 5123, 'VEC3', 34962, mm=True), 'NORMAL': put(n, 5120, 'VEC3', 34962, norm=True), 'COLOR_0': put(enc(p.C**2.2), 5121, 'VEC4', 34962, norm=True)}
            if m in UVMATS: at['TEXCOORD_0'] = put(np.round((p.U - p.U.min(0) + (p.U.min(0) % 1))*1024).clip(0, 65535).astype(np.uint16), 5123, 'VEC2', 34962)
            if getattr(p, 'day', None) is not None: at['_DAY'] = put(enc(p.day), 5121, 'VEC4', 34962, norm=True)
            if getattr(p, 'night', None) is not None: at['_NIGHT'] = put(enc(p.night), 5121, 'VEC4', 34962, norm=True)
            big = len(p.P) > 65535; ix = put(p.F.astype(np.uint32 if big else np.uint16).reshape(-1), 5125 if big else 5123, 'SCALAR', 34963); prims.append({'attributes': at, 'indices': ix, 'material': mats.index(m)})
        meshes.append({'name': name, 'primitives': prims}); nds.append({'name': name, 'mesh': len(meshes) - 1, 'translation': [float(x) for x in lo], 'scale': [float(s)]*3})
    while len(bin_) % 4: bin_.append(0)
    js = json.dumps({'asset': {'version': '2.0', 'generator': 'room-kit'}, 'extensionsUsed': ['KHR_mesh_quantization'], 'extensionsRequired': ['KHR_mesh_quantization'], 'scene': 0, 'scenes': [{'nodes': list(range(len(nds)))}], 'nodes': nds, 'meshes': meshes,
        'materials': [{'name': m, 'doubleSided': m in ('leaf', 'cloth')} for m in mats], 'accessors': acc, 'bufferViews': views, 'buffers': [{'byteLength': len(bin_)}], 'extras': extras or {}}, separators=(',', ':')).encode()
    js += b' '*(-len(js) % 4); open(path, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(bin_)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(bin_), 0x004E4942) + bytes(bin_)); return len(bin_) + len(js) + 28
UVMATS = {'wood', 'leaf', 'rug', 'tile', 'fabric'}
