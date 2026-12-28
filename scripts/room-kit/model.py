"""stage 1: model everything and keep it (kit.pkl). blender -b -P model.py -- log"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.dont_write_bytecode = True
import traceback, pickle, time
a = sys.argv[sys.argv.index('--') + 1:]; t = time.time()
try:
    import bpy; from kit import *
    bpy.ops.wm.read_factory_settings(use_empty=True); N = nodes(); out = {k: ({m: (p.P, p.N, p.F, p.C, p.U) for m, p in merge(g).items()}, pl, kind) for k, (g, pl, kind) in N.items()}
    pickle.dump(out, open(HERE + '/cache/kit.pkl', 'wb')); log = f"{len(out)} nodes, {sum(len(p[0]) for g, _, _ in out.values() for p in g.values())} verts, {sum(len(p[2]) for g, _, _ in out.values() for p in g.values())} tris, {time.time() - t:.0f}s"
except Exception: log = traceback.format_exc()
open(a[0] + '.txt', 'w').write(log)
