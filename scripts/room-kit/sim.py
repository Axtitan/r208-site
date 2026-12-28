"""solve one soft thing by itself, so several can run side by side: blender -b -P sim.py -- log name"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.dont_write_bytecode = True
import traceback, time
a = sys.argv[sys.argv.index('--') + 1:]; t = time.time()
try:
    import bpy; from kit import *
    bpy.ops.wm.read_factory_settings(use_empty=True); g = globals()[a[1]](); log = f'{a[1]} ok {time.time() - t:.1f}s'
except Exception: log = traceback.format_exc()
open(a[0] + '.txt', 'w').write(log)
