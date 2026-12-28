"""quick look at a pass: the shell's atlas as a picture. python lookat.py pass out.png gain"""
import sys, pickle, numpy as np; from PIL import Image; from shell import *
k, out, g = sys.argv[1], sys.argv[2], float(sys.argv[3]); r = np.load(f'cache/pass_{k}.npy'); S = pickle.load(open(f'cache/slots_{k}.pkl', 'rb')); im = np.zeros((AH, AW, 3))
sh = {'floor': (nx, nz), 'ceil': (nx, nz), 'N': (nx, ny), 'S': (nx, ny), 'W': (nz, ny), 'E': (nz, ny)}
for key, a, b in S:
    if key and key[0] == 'shell': x, y, w, h = ATLAS[key[1]]; q = r[a:b].reshape(*sh[key[1]], 3).transpose(1, 0, 2); im[y:y + h, x:x + w] = q if key[1] in ('floor', 'ceil') else q[::-1]
Image.fromarray((np.clip(im*g, 0, 1)**(1/2.2)*255).astype(np.uint8)).save(out)
