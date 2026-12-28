"""contact sheet of the kit: blender -b -P preview.py -- out.png name name ..."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.dont_write_bytecode = True
import traceback
out, log = sys.argv[sys.argv.index('--') + 1], None
try:
    import bpy; from kit import *
    bpy.ops.wm.read_factory_settings(use_empty=True); names = sys.argv[sys.argv.index('--') + 2:]; N = nodes(); N = {k: (Group(merge(g).values()), a, b) for k, (g, a, b) in N.items()}; tot = {k: sum(len(p.P) for p in g) for k, (g, _, _) in N.items()}; log = ' '.join(f'{k}:{v}' for k, v in tot.items()) + f'\ntotal verts {sum(tot.values())} tris {sum(len(p.F) for g, _, _ in N.values() for p in g)}'
    sc = bpy.context.scene; cols = math.ceil(math.sqrt(len(names)*1.5)); rows = math.ceil(len(names)/cols)
    mt = bpy.data.materials.new('m'); mt.use_nodes = True; nt = mt.node_tree; bs = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); a = nt.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'Col'; nt.links.new(a.outputs[0], bs.inputs['Base Color']); bs.inputs['Roughness'].default_value = .7
    for i, nm in enumerate(names):
        g = N[nm][0]; P = np.concatenate([p.P for p in g]); lo, hi = P.min(0), P.max(0); s = .82/max((hi - lo).max(), 1e-6); m = merge(g)
        for k, p in m.items():
            Q = (p.P - (lo + hi)/2)*s; R_ = euler(.42, 0, 0)@euler(0, -.6, 0); o = bl_mesh(nm + k, Q@R_.T + V((i % cols), -(i//cols), 0), p.F); c = o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); c.data.foreach_set('color', np.concatenate([p.C**2.2, np.ones((len(p.P), 1))], 1).astype(np.float32).ravel()); o.data.materials.append(mt); o.data.shade_smooth(); o.data.normals_split_custom_set_from_vertices(to_bl(p.N@R_.T).tolist())
    cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.type = 'ORTHO'; cam.data.ortho_scale = max(cols, rows*1.0); cx, cy = (cols - 1)/2, -(rows - 1)/2; cam.location = (cx, -10, cy); cam.rotation_euler = (math.pi/2, 0, 0)
    su = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN')); sc.collection.objects.link(su); su.rotation_euler = (.9, .2, .5); su.data.energy = 3; w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.55, .6, .68, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .9
    sc.render.engine = 'CYCLES'; sc.cycles.samples = 24; sc.cycles.use_denoising = True; k = 1800/max(cols, rows); sc.render.resolution_x, sc.render.resolution_y = int(cols*k), int(rows*k); sc.view_settings.view_transform = 'Standard'; sc.render.filepath = out; sc.render.image_settings.file_format = 'PNG'; bpy.ops.render.render(write_still=True)
except Exception: log = (log or '') + traceback.format_exc()
open(out + '.txt', 'w').write(log or '')
