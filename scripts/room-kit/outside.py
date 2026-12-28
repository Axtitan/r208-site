"""what you see through the windows, rendered by day and by night. blender -b -P outside.py -- log view(back|front) night(0|1) out.png"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.dont_write_bytecode = True
import traceback
a = sys.argv[sys.argv.index('--') + 1:]
try:
    import bpy, mathutils; from furniture import *
    view, night, out = a[1], a[2] == '1', a[3]; bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; r = np.random.default_rng(12 if view == 'back' else 31); g = Group(); glowing = Group(); r2 = np.random.default_rng(5)
    def tree(x, z, h, s, base=0x4f8f3a):
        g.add(tube(spline([(x, 0, z), (x + .1*s, h*.35, z), (x - .05, h*.62, z)], 7), np.linspace(.17, .09, 7)*s, 8, 0x7a5638))
        for i in range(9): q = r.normal(size=3)*V(.62, .42, .62)*s; k = r.random(); g.add(blob(.85*s, .66*s, .85*s, 14, 9, col=mixc(base, 0x9cc552, k*.75), fn=lambda P: P*(1 + .07*np.sin(P[..., 0]*6 + i)*np.sin(P[..., 1]*7)[..., :] if False else 1)).at(x + q[0], h*.78 + q[1] + .1, z + q[2]))
    def palm(x, z, h):
        c = spline([(x, 0, z), (x + .15, h*.5, z), (x + .5, h, z)], 9); g.add(tube(c, np.linspace(.13, .08, 9), 8, 0x8d6e4e))
        for i in range(11): an = i*2*math.pi/11 + .2; g.add(leaf(1.9 + .3*(i % 3), .42, mixc(0x4a8a3a, 0x86b14a, (i % 4)/4), bend=.55 + .12*(i % 3), fold=.35, nu=8, nv=4, tip=1.2).rot(-.35 + .2*(i % 3), an, 0).at(*c[-1]))
    lit = lambda p: r2.random() < p
    g.add(rbox(90, .1, 60, .01, 0x79a349 if view == 'back' else 0x8aa853, div=4).at(0, -.05, -22))
    if view == 'back':                             # the hostel across the way: three floors of balconies, washing out to dry
        g.add(rbox(90, .02, 2.2, .005, 0xc9b79c, div=5).at(0, .01, -5.2)); W_, z = 21, -13; fh = 2.9; wall, trim, dark = 0xf0dfbd, 0xfbf3e2, 0x5f7079
        g.add(rbox(W_, fh*3 + .5, 5, .03, wall, div=1.5).at(1, (fh*3 + .5)/2, z - 3.6), rbox(W_ + 1.4, .22, 7.4, .04, 0xb9523a, div=2).at(1, fh*3 + .85, z - 2.6))
        for i in range(12): g.add(rbox(W_ + 1.4 - i*.55, .16, .5, .03, mixc(0xb9523a, 0xd0704c, (i % 2)*.6)).at(1, fh*3 + 1.0 + i*.17, z + .8 - i*.42))
        for f in range(3):
            y = f*fh; g.add(rbox(W_ + .3, .2, 1.9, .03, trim, div=2).at(1, y + fh, z - .3)) if f < 3 else None
            for i in range(9):
                x = 1 - W_/2 + 1.2 + i*2.33; on = night and lit(.55); c = (0xffd48a if lit(.8) else 0xd6ff4b) if on else (0x8fb0bf if not night else 0x2b3646); (glowing if on else g).add(rbox(.95, 1.25, .06, .01, c).at(x + .45, y + 1.55, z - 1.08)); g.add(rbox(.8, 2.05, .08, .01, (0x3f7a6a, 0x9c5a34)[(i + f) % 2]).at(x - .62, y + 1.12, z - 1.08), rbox(1.1, .08, .12, .01, trim).at(x + .45, y + .9, z - 1.04))
                for k in range(5): g.add(rbox(.95, .035, .05, .004, trim).at(x + .45, y + 1.08 + k*.24, z - 1.03))
                g.add(rbox(.2, fh, .2, .02, trim).at(x - 1.16, y + fh/2, z + .5))
                if f: g.add(rbox(2.2, .06, .07, .01, 0x8a4a34).at(x, y + 1.02, z + .5)); [g.add(rbox(.035, .9, .035, .004, 0x8a4a34).at(x - .9 + k*.2, y + .55, z + .5)) for k in range(10)]
            if f:                                  # washing on the rail
                for i in range(7): x = 1 - W_/2 + .9 + r.random()*(W_ - 2); w_ = .35 + r.random()*.5; g.add(surf(np.array([[(x + u*w_, y + 1.08 - v*(.7 + .15*math.sin(x)), z + .58 + .05*math.sin(u*9 + v*3)) for v in np.linspace(0, 1, 5)] for u in np.linspace(0, 1, 7)]), int((0xe04a2f, 0xf6f1e6, 0x3f74c4, 0xf2c230, 0xd8ecf2, 0x8e2c3a, 0x5d9b3f)[i]), mat='cloth'))
        for x, zz, h, s in ((-13, -8, 5.2, 1.7), (-8.6, -6.8, 3.6, 1.15), (12.8, -8, 5.4, 1.8), (9.2, -6.6, 3.2, 1.05), (17, -10, 6, 2), (-17, -11, 6, 2)): tree(x, zz, h, s)
        palm(-4.9, -7.4, 5.6); [g.add(blob(.7, .5, .55, 12, 7, col=mixc(0x4f8f3a, 0x9cc552, r.random()*.7)).at(x, .32, -6.6 + .5*math.sin(x*3))) for x in np.arange(-15, 16, 1.05)]
    else:                                          # the compound out front: the water tank on its stand, the wall, the road to lectures
        g.add(rbox(3.2, .02, 40, .005, 0xcdbb9f, div=4).rot(0, .25, 0).at(-3.5, .01, -20)); st = 0x7d8790
        for sx in (-1, 1):
            for sz in (-1, 1): g.add(bar((4.6 + sx*1.05, 0, -9 + sz*1.05), (4.6 + sx*.9, 4.6, -9 + sz*.9), .075, st, 8))
        for y in (1.5, 3.0):
            for sz in (-1, 1): g.add(bar((3.6, y, -9 + sz), (5.6, y + 1.4, -9 + sz), .035, st, 6), bar((5.6, y, -9 + sz), (3.6, y + 1.4, -9 + sz), .035, st, 6), bar((3.6, y, -9 + sz), (5.6, y, -9 + sz), .045, st, 6))
        g.add(rbox(2.7, .14, 2.7, .02, st).at(4.6, 4.65, -9), lathe([(0, 4.72), (1.15, 4.72), (1.2, 4.85), (1.2, 5.3), (1.24, 5.34), (1.2, 5.4), (1.2, 5.95), (1.24, 6.0), (1.2, 6.06), (1.2, 6.5), (.95, 6.8), (.35, 7.0), (.35, 7.12), (0, 7.15)], 36, 0x2f6fb4).at(4.6, 0, -9), tube([(5.7, 4.8, -8.6), (5.85, 4.4, -8.5), (5.85, 0, -8.5)], .05, 7, 0xdfe5e8))
        for x in np.arange(-24, 25, 3.0): g.add(rbox(.34, 2.1, .34, .03, 0xe9d8b5).at(x, 1.05, -14), rbox(.46, .12, .46, .03, 0xc46a48).at(x, 2.14, -14), rbox(2.7, 1.55, .18, .02, 0xf0dfbd, div=1).at(x + 1.5, .78, -14), rbox(2.7, .1, .28, .02, 0xc46a48).at(x + 1.5, 1.6, -14))
        g.add(rbox(17, 3.2, 6, .05, 0xead7b2, div=1.5).at(-8, 1.6, -22), rbox(18.4, .3, 7.4, .05, 0xb9523a, div=2).at(-8, 3.35, -22)); [(glowing if night and lit(.4) else g).add(rbox(1.0, 1.1, .1, .01, 0xffd48a if night else 0x8fb0bf).at(-15 + i*2, 1.9, -18.96)) for i in range(8)]
        for x, zz, h, s in ((-11, -10, 5.4, 1.8), (-6.4, -11.5, 4.2, 1.3), (9.6, -11, 5.2, 1.7), (13.5, -9.5, 5.6, 1.9), (1.2, -16.5, 5.0, 1.6), (-15, -12, 6, 2)): tree(x, zz, h, s)
        palm(7.6, -13, 6.4); palm(-1.2, -12.6, 5.2); [g.add(blob(.7, .45, .55, 12, 7, col=mixc(0x4f8f3a, 0x9cc552, r.random()*.7)).at(x, .28, -13.2 + .3*math.sin(x*3))) for x in np.arange(-22, 23, 1.2)]
    def material(em):
        mt = bpy.data.materials.new('m'); mt.use_nodes = True; nt = mt.node_tree; nt.nodes.clear(); v = nt.nodes.new('ShaderNodeVertexColor'); v.layer_name = 'Col'; o = nt.nodes.new('ShaderNodeOutputMaterial'); d = nt.nodes.new('ShaderNodeEmission' if em else 'ShaderNodeBsdfDiffuse'); nt.links.new(v.outputs[0], d.inputs[0]); nt.links.new(d.outputs[0], o.inputs[0])
        if em: d.inputs[1].default_value = 1.15
        return mt
    for em, gg in ((0, g), (1, glowing)):
        mt = material(em)
        for k, p in (merge(gg).items() if gg else ()): o = bl_mesh(f'{em}{k}', p.P, p.F); c = o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); c.data.foreach_set('color', np.concatenate([p.C**2.2, np.ones((len(p.P), 1))], 1).astype(np.float32).ravel()); o.data.materials.append(mt); o.data.shade_smooth(); o.data.normals_split_custom_set_from_vertices(to_bl(p.N).tolist())
    su = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN')); sc.collection.objects.link(su); su.rotation_mode = 'QUATERNION'; su.rotation_quaternion = mathutils.Vector(to_bl(V(-.55, .75, .75) if not night else V(.5, .8, .5))).to_track_quat('Z', 'Y'); su.data.energy = 3.3 if not night else .22; su.data.color = (1, .92, .78) if not night else (.55, .68, 1); su.data.angle = .03
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.52, .72, 1, 1) if not night else (.03, .05, .13, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .85 if not night else .8
    cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam; cam.location = to_bl(V(.4, 4.4, 3.2)); cam.rotation_mode = 'QUATERNION'; cam.rotation_quaternion = mathutils.Vector(to_bl(V(0, .02, 1))).to_track_quat('Z', 'Y'); cam.data.angle = math.radians(78)
    sc.render.engine = 'CYCLES'; sc.cycles.samples = 40; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 3; sc.render.threads_mode = 'FIXED'; sc.render.threads = 4; sc.render.film_transparent = True; sc.render.resolution_x, sc.render.resolution_y = 1280, 640; sc.view_settings.view_transform = 'Standard'; sc.render.filepath = out; sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'; bpy.ops.render.render(write_still=True); log = 'ok'
except Exception: log = traceback.format_exc()
open(a[0] + '.txt', 'w').write(log)
