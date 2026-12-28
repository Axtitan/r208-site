"""stage 2: one lighting pass, per vertex, in Cycles. blender -b -P bake.py -- log pass samples threads [shell]   ('shell': only the floor, walls and ceiling again, with more samples)
   A soft light from above, B daylight through the windows, D sunlight bounced off what it lands on, C the string lights and the kitchen lamp, M shade for things that move"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.dont_write_bytecode = True
import traceback, pickle, time
a = sys.argv[sys.argv.index('--') + 1:]; t0 = time.time()
try:
    import bpy, mathutils; from shell import *
    HERE = os.path.dirname(os.path.abspath(__file__)); K = pickle.load(open(HERE + '/cache/kit.pkl', 'rb')); which, spp = a[1], int(a[2]); bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
    P, N, F, C, slots, n = [], [], [], [], [], 0
    def put(p, key):
        global n
        P.append(p.P); N.append(p.N); F.append(p.F + n); C.append(p.C); slots.append((key, n, n + len(p.P))); n += len(p.P)
    if which == 'M':
        i = 0
        for k, (g, pl, kind) in K.items():
            if kind == 'static': continue
            for m, p in g.items(): put(Part(*p[:4]).at((i % 8)*3, 0, (i//8)*3), (k, m))
            i += 1
        if True: g = Part([(-3, -.001, -3), (30, -.001, -3), (30, -.001, 30), (-3, -.001, 30)], np.tile([0, 1, 0], (4, 1)), [[0, 2, 1], [0, 3, 2]], 0xb09a8c); put(g, None)
    else:
        for k, (g, pl, kind) in K.items():
            if kind != 'static' and k not in ('pan', 'pot', 'pendantshade', 'lamp'): continue
            for j, q in enumerate(pl if kind == 'static' else pl[:1]):
                for m, p in g.items():
                    pp = Part(*p[:4]).rot(0, q[3], 0).at(*q[:3])
                    if k == 'curtain' and j >= 4: continue
                    put(pp, (k, m, j) if kind == 'static' else None)
        for k, p in planes().items(): put(p, ('shell', k))
        for p in reveals(): put(p, None)
    shell = len(a) > 4 and a[4] == 'shell'; six = [i for i, s in enumerate(slots) if s[0] and s[0][0] == 'shell']; s0, s1 = (slots[six[0]][1], slots[six[-1]][2]) if shell else (0, n)
    mt = bpy.data.materials.new('m'); mt.use_nodes = True; nt = mt.node_tree; nt.nodes.clear(); d = nt.nodes.new('ShaderNodeBsdfDiffuse'); v = nt.nodes.new('ShaderNodeVertexColor'); v.layer_name = 'Col'; o = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(v.outputs[0], d.inputs[0]); nt.links.new(d.outputs[0], o.inputs[0])
    def mesh(name, ids):
        k = np.cumsum([0] + [len(P[i]) for i in ids]); off = [slots[i][1] for i in ids]; p, nn, c = (np.concatenate([X[i] for i in ids]) for X in (P, N, C)); f = np.concatenate([F[i] - o + kk for i, o, kk in zip(ids, off, k)]); ob = bl_mesh(name, p, f); me = ob.data
        if len(me.vertices) != len(p) or len(me.polygons) != len(f): raise RuntimeError(f'mesh changed: {len(me.vertices)}/{len(p)} verts {len(me.polygons)}/{len(f)} faces')
        me.shade_smooth(); me.normals_split_custom_set_from_vertices(to_bl(nn).tolist()); q = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); q.data.foreach_set('color', np.concatenate([np.clip(c**2.2, .015, .86), np.ones((len(p), 1))], 1).astype(np.float32).ravel())
        me.color_attributes.active_color = me.color_attributes.new('Bake', 'FLOAT_COLOR', 'POINT'); me.materials.append(mt); return ob
    every = list(range(len(slots))); ob = mesh('all', six if shell else every); me = ob.data
    if shell: mesh('rest', [i for i in every if i not in six])
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1) if which == 'M' else (0, 0, 0, 1)
    def lamp(kind, pos, power, toward=None, size=None):
        l = bpy.data.lights.new('l', kind); l.energy = power; q = bpy.data.objects.new('l', l); sc.collection.objects.link(q); q.location = to_bl(V(*pos))
        if toward is not None: q.rotation_mode = 'QUATERNION'; q.rotation_quaternion = mathutils.Vector(to_bl(-V(*toward))).to_track_quat('Z', 'Y')
        if kind == 'AREA': l.shape = 'RECTANGLE'; l.size, l.size_y = size
        if kind == 'POINT': l.shadow_soft_size = size
        return l
    # an area light of radiance 1 has power pi*area (watts, one-sided)
    if which == 'A': lamp('AREA', (0, H - .004, ZC), math.pi*W*DL, (0, -1, 0), (W, DL))
    if which == 'B':
        for x, wd, s in WINS: sg = 1 if s == 'N' else -1; lamp('AREA', (x, (WY0 + WY1)/2, (-D/2 - .1 if s == 'N' else ZF + .1)), math.pi*wd*(WY1 - WY0)*(1 if s == 'N' else .8), (0, -.12, sg), (wd, WY1 - WY0))
    if which == 'D': l = lamp('SUN', (0, 0, 0), 1., -unit(V(.42, .66, -1))); l.angle = .02
    if which == 'C':
        for p0, p1, nn, in (((-W/2 + .05, 2.33, -D/2 + .05), (W/2 - .05, 2.33, -D/2 + .05), 64), ((-W/2 + .05, 2.33, -D/2 + .05), (-W/2 + .05, 2.33, ZF - .05), 68)):
            for i in range(2, nn, 4): f = i/nn; q = V(*p0)*(1 - f) + V(*p1)*f; q[1] -= .12*abs(math.sin(f*math.pi*4)) + .02; q += V(.03 if p1[0] < 0 else 0, 0, .03 if p1[0] > 0 else 0); lamp('POINT', q, 1., size=.03)
        lamp('POINT', (-1.8, 1.6, 3.0), 9., size=.04)
    sc.render.engine = 'CYCLES'; cy = sc.cycles; cy.device = 'CPU'; cy.samples = spp; cy.use_adaptive_sampling = False; cy.max_bounces = 4; cy.diffuse_bounces = 3; cy.sample_clamp_indirect = 1; cy.use_light_tree = True; sc.render.threads_mode = 'FIXED'; sc.render.threads = int(a[3]) if len(a) > 3 else 5
    bk = sc.render.bake; bk.target = 'VERTEX_COLORS'; bk.use_pass_direct = which != 'D'; bk.use_pass_indirect = True; bk.use_pass_color = False; bk.margin = 0; [o.select_set(False) for o in sc.objects]; bpy.context.view_layer.objects.active = ob; ob.select_set(True); t1 = time.time(); bpy.ops.object.bake(type='DIFFUSE')
    r = np.zeros((s1 - s0)*4, np.float32); me.color_attributes['Bake'].data.foreach_get('color', r); r = r.reshape(-1, 4)[:, :3]
    if shell: old = np.load(HERE + f'/cache/pass_{which}.npy'); old[s0:s1] = r; r = old
    np.save(HERE + f'/cache/pass_{which}.npy', r); pickle.dump(slots, open(HERE + f'/cache/slots_{which}.pkl', 'wb'))
    fl = [s for s in slots if s[0] == ('shell', 'floor')]; log = f'{which}: {s1 - s0} verts, {spp} spp, bake {time.time() - t1:.0f}s total {time.time() - t0:.0f}s mean {r.mean(0)}' + (f' floor {r[fl[0][1]:fl[0][2]].mean(0)}' if fl else '')
except Exception: log = traceback.format_exc()
open(a[0] + '.txt', 'w').write(log)
