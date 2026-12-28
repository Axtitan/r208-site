"""put a sky behind the outside renders. python sky.py <folder with o_back0.png ...>"""
import sys, os; import numpy as np; from PIL import Image, ImageFilter
S = sys.argv[1]; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/assets/models/'); W, H = 1280, 640
def sky(night, seed, moon):
    r = np.random.default_rng(seed); y = np.linspace(0, 1, H)[:, None, None]; a, b = (np.array(c, float) for c in (((8, 11, 30), (38, 48, 92)) if night else ((92, 164, 232), (222, 240, 250)))); im = np.broadcast_to(a + (b - a)*np.clip(y/.72, 0, 1)**.9, (H, W, 3)).copy(); Y, X = np.mgrid[0:H, 0:W]
    if night:
        for _ in range(230): x, q, k = int(r.random()*W), int(r.random()**1.3*H*.6), .3 + .7*r.random(); im[q, x] += 215*k; im[q, min(x + 1, W - 1)] += 60*k if r.random() < .15 else 0
        d = np.hypot(X - moon[0], Y - moon[1]); im += np.clip(26 - d, 0, 1)[..., None]*np.array([236, 232, 205]) + (60*np.exp(-(d/70)**2))[..., None]*np.array([.8, .85, 1]); im -= (np.clip(6 - np.hypot(X - moon[0] - 7, Y - moon[1] + 4), 0, 1)*26 + np.clip(4 - np.hypot(X - moon[0] + 9, Y - moon[1] - 6), 0, 1)*26)[..., None]
    m = np.zeros((H, W))
    for _ in range(6):
        cx, cy, s = r.random()*W, (.07 + r.random()*.36)*H, .6 + r.random()*.9
        for k in range(9): u = (k - 4)/4; m = np.maximum(m, np.clip(1.25 - ((X - cx - u*90*s)/(46*s*(1.1 - abs(u)*.6)))**2 - ((Y - cy + 12*s*(1 - abs(u))*r.random())/(17*s*(1.15 - abs(u)*.6)))**2, 0, 1)*(Y < cy + 9*s))
    m = np.asarray(Image.fromarray((m*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2.2)), float)/255*(.12 if night else .85); im = im*(1 - m[..., None]) + np.array([255, 253, 248.] if not night else [120, 135, 190.])*m[..., None]; return Image.fromarray(np.clip(im, 0, 255).astype(np.uint8)).convert('RGBA')
for v, seed, moon in (('back', 4, (900, 92)), ('front', 9, (330, 110))):
    for n in (0, 1): b = sky(n, seed, moon); b.alpha_composite(Image.open(f'{S}/o_{v}{n}.png').convert('RGBA')); f = OUT + f'out-{v}-{"night" if n else "day"}.webp'; b.convert('RGB').save(f, quality=84, method=6); print(os.path.basename(f), os.path.getsize(f)//1024, 'KB')
