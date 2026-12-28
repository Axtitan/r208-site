"""the room's bare shell as light sees it: six planes, one vertex per lightmap texel, holes where the windows are"""
from lib import *
W, D, H, ZF, DL, ZC, PX = 6., 5.2, 2.4, 4.4, 7., .9, 32
WY0, WY1 = .98, 2.06; WINS = [(-.5, 1.1, 'N'), (1.33, 1.0, 'N'), (.3, 1.2, 'S')]
nx, nz, ny = round(W*PX), round(DL*PX), round(H*PX)
# name: (x0, y0, w, h) in the atlas; u runs along the first axis, v along the second
ATLAS = {'floor': (0, 0, nx, nz), 'ceil': (nx, 0, nx, nz), 'N': (0, nz, nx, ny), 'S': (nx, nz, nx, ny), 'W': (0, nz + ny, nz, ny), 'E': (nz, nz + ny, nz, ny)}; AW, AH = 2*nz, nz + 2*ny
def planes():
    xs = -W/2 + (np.arange(nx) + .5)/PX; zs = -D/2 + (np.arange(nz) + .5)/PX; ys = (np.arange(ny) + .5)*H/ny; out = {}
    peach, dado, rail = srgb(0xefbf98), srgb(0x8a9099), srgb(0xe9e0d2)
    for k in ATLAS:
        a, b = (xs, zs) if k in ('floor', 'ceil') else (xs, ys) if k in 'NS' else (zs, ys); A, B = np.meshgrid(a, b, indexing='ij'); o = np.zeros_like(A); e = .0008
        P = {'floor': (A, o + e, B), 'ceil': (A, o + H - e, B), 'N': (A, B, o - D/2 + e), 'S': (A, B, o + ZF - e), 'W': (o - W/2 + e, B, A), 'E': (o + W/2 - e, B, A)}[k]; P = np.stack(P, -1)
        n = {'floor': (0, 1, 0), 'ceil': (0, -1, 0), 'N': (0, 0, 1), 'S': (0, 0, -1), 'W': (1, 0, 0), 'E': (-1, 0, 0)}[k]; N = np.broadcast_to(V(*n), P.shape)
        col = np.broadcast_to(srgb({'floor': 0xd2b5a4, 'ceil': 0xf4efe7}.get(k, 0xefbf98)), P.shape).copy()
        if k not in ('floor', 'ceil'): col[B < .92] = dado; col[(B > .915) & (B < .95)] = rail
        F = grid_faces(*A.shape); c = P.reshape(-1, 3)[F].mean(1); keep = np.ones(len(F), bool)
        for x, w, s in WINS:
            if s == k: keep &= ~((np.abs(c[:, 0] - x) < w/2) & (c[:, 1] > WY0) & (c[:, 1] < WY1))
        q = P.reshape(-1, 3); f = F[keep]
        if (np.cross(q[f[0, 1]] - q[f[0, 0]], q[f[0, 2]] - q[f[0, 0]])@V(*n)) < 0: f = f[:, ::-1]
        out[k] = Part(P, N, f, col.reshape(-1, 3)); out[k].shape = A.shape
    return out
def reveals():                                   # the thickness of the wall round each window
    g = Group()
    for x, w, s in WINS:
        z = -D/2 - .06 if s == 'N' else ZF + .06; y = (WY0 + WY1)/2; h = WY1 - WY0
        for q in (rbox(w + .2, .1, .12, .001, 0xefbf98).at(x, WY0 - .05, z), rbox(w + .2, .1, .12, .001, 0xefbf98).at(x, WY1 + .05, z), rbox(.1, h, .12, .001, 0xefbf98).at(x - w/2 - .05, y, z), rbox(.1, h, .12, .001, 0xefbf98).at(x + w/2 + .05, y, z)): g.add(q)
    return g
