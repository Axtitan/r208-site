"""builds every node. python-in-Blender: blender -b -P build.py -- <out.glb>"""
from props import *
import time
def P_(x=0, y=0, z=0, yaw=0): return (x, y, z, yaw)
def nodes():                                     # name -> (group, [placements], 'static' | 'move' | 'loose')
    N = {}; t = time.time()
    def n(name, g, *pl, kind='static'): N[name] = (g if isinstance(g, Group) else G(g), list(pl) or [P_()], kind)
    bd = bedding(); A, B = P_(-2.5, 0, -1.65), P_(-2.5, 0, 1.55); a, b = bunk('A'), bunk('B')
    a.add(bd['A'], tub(.5, .36, 0xa9b3bd).at(-.08, 0, -.35), tub(.42, .34, 0x4a7cc9).at(.05, 0, .25)); b.add(bd['B'], tub(.46, .36, 0x4a7cc9).at(-.05, 0, -.2), tub(.5, .34, 0xa9b3bd).at(.02, 0, .4), backpack(0x2f4456).rot(-.12, .2, 0).at(.12, 1.512, -.42), throw())
    n('bunkA', a, A); n('bunkB', b, B)
    n('wardrobeL', wardrobe().add(suitcase().at(-.05, 1.985, 0), folded(.3, .24, 3, 0xe7c873, .03).at(-.05, 2.2, 0)), P_(-2.7, 0, -.12, math.pi/2)); n('wardrobeB', wardrobe(.82).add(backpack(0x3b3d45).at(-.17, 1.975, 0), tub(.32, .3, 0x4a7cc9, .17).at(.2, 1.975, 0)), P_(-1.6, 0, -2.3))
    n('shelf', shelf(), P_(.42, 0, -2.43)); n('basket', basket(), P_(.92, 0, -2.3)); f, fd = fridge(); n('fridge', f, P_(1.33, 0, -2.31)); n('fridgeDoor', fd, P_(1.56, 0, -2.075))
    n('desk1', desk1(), P_(.2, 0, -1.0)); n('desk2', desk2(), P_(1.25, 0, -1.0)); n('deskJ', deskJ(), P_(-.5, 0, -2.28)); n('crate', desk(), P_(2.27, 0, .45, math.pi/2))
    n('beanbag', beanbag(), P_(1.95, 0, 1.5)); n('clothes', clothes(), P_(-1.67, 0, .34)); n('slidesA', slides(0x3f74c4), P_(-1.9, 0, -.72, .3)); n('slidesB', slides(0xf4f1ea), P_(-1.9, 0, .98, -.2)); n('shoes', pair(0xf4f1ea, .085, -.12), P_(2.235, 0, -2.03, -.1))
    n('rug', rug(), P_(.25, 0, .55, .08)); z, zl = pizza(); n('pizza', z, P_(.42, .008, .78, .5)); n('pizzaLid', zl, kind='loose'); n('popcorn', popcorn(), P_(1.45, 0, 1.25)); n('bag', backpack(0x9a3340).rot(-.1, 0, 0), P_(.78, 0, -.62, -.5)); n('floorplant', floorplant(), P_(2.62, 0, 4.0)); n('shoerack', shoerack(), P_(1.85, 0, 4.22)); n('plantstand', plantstand(), P_(2.56, 0, -.5))
    n('winN', G(window(-.5, 1.1), window(1.33, 1.0), rod(-.5, 1.1), rod(1.33, 1.0))); n('winS', G(window(-.3, 1.2), rod(-.3, 1.2)), P_(0, 0, 1.8, math.pi))
    cs = [P_(x + s*(w/2 + .1), 2.18, -2.5) for x, w in ((-.5, 1.1), (1.33, 1.0)) for s in (-1, 1)]; n('curtain', curtain(), *cs)
    n('doorframe', doorframe(), P_(2.97, 0, -1.82, -math.pi/2)); n('doorleaf', doorleaf(), P_(2.97, 0, -1.82, -math.pi/2)); fa, fb = ceilingfan(); n('fan', fa, P_(.3, 2.4, .25)); n('fanrotor', fb, kind='loose'); n('clock', wallclock(), P_(2.97, 2.17, -1.82, -math.pi/2)); n('tube', tubelight(), P_(.9, 2.24, -2.54)); n('switch', switchplate(), P_(2.992, 1.05, -2.45, -math.pi/2)); n('corkframe', corkframe(), P_(2.988, 1.27, -.775, -math.pi/2)); n('menuframe', corkframe(.64, .5), P_(-2.99, 1.38, 3.1, math.pi/2))
    n('counter', frontcounter()); n('counterback', backcounter()); n('kitchenwall', wallkitchen()); n('counterbits', counterbits()); n('stove', stove()); n('gas', cylinder(), P_(-.64, 0, 3.02)); n('hose', hose())
    s, w = pendant(); n('pendantshade', s, P_(-1.8, 1.66, 3.0), kind='loose'); n('pendant', w, P_(-1.8, 1.66, 3.0)); n('pan', pan(), P_(-1.63, .775, 3.05), kind='loose'); q, ql = pot(); n('pot', q, P_(-1.36, .775, 3.0), kind='loose'); n('potlid', ql, kind='loose')
    n('chair', banquet(), P_(.12, 0, -.58, math.pi - .25), kind='move'); n('gamingchair', gamingchair(), P_(-.45, 0, -1.6, math.pi - .1), kind='move'); lb, ll = laptop(); n('laptop', lb, kind='loose'); n('laptoplid', ll, kind='loose'); la, ls = lamp(); n('lamp', la, P_(-.08, .625, -2.48), kind='loose'); n('lampshade', ls, kind='loose'); n('can', can(), kind='loose'); n('camera', camera(), kind='loose'); n('football', football(), kind='loose'); n('wateringcan', wateringcan(), kind='loose'); n('leaf', oneleaf(), kind='loose')
    print('modelled in', round(time.time() - t, 1), 's', flush=True); return N
def placed(g, pl): return g.copy().rot(0, pl[3], 0).at(*pl[:3])
