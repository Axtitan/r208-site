/* Room 208: the kitchenette in the front corner. A counter with a two-burner table stove, a back counter with the sink,
   cupboards on the wall, and Dewan cooking: stirring, tossing, chopping, salting, tasting. Ask what's in the pan and the answer
   is sometimes a meal and sometimes a kraken. */

// what's for dinner: n is the name on the menu board, c the colour in the pan, b the bits in it
const PLAIN = [
  { n:'Jollof rice', c:0xd2602a, b:[0xb83a1c, 0xe8a04a, 0x6f9a3a], say:['Jollof. The smoky kind, bottom pot and all.', 'Jollof rice. Party rules apply.'] },
  { n:'Fried plantain', c:0xe2a83c, b:[0xf0c25a, 0xc97f2a, 0xe8b24a], say:['Dodo. Hands off until it’s golden.', 'Plantain. You can have two. Two.'] },
  { n:'Indomie and eggs', c:0xf0d27a, b:[0xf6ead0, 0xf2c230, 0x6f9a3a], say:['Indomie, two eggs, no shame.', 'Noodles. Midnight classics.'] },
  { n:'Egusi soup', c:0xc99a35, b:[0x3f7a2f, 0xe3c873, 0x8a4a22], say:['Egusi. My mum’s recipe. Mostly.', 'Egusi. Somebody find the swallow.'] },
  { n:'Yam and egg sauce', c:0xe8b84a, b:[0xd8402a, 0x5d9b3f, 0xf4e6b8], say:['Yam and egg sauce. Breakfast, at any hour.'] },
  { n:'Vegetable stir-fry', c:0x9fb54a, b:[0xd8402a, 0x3f7a2f, 0xf2913a], say:['Stir-fry. Vegetables. For once.'] },
  { n:'Beans porridge', c:0x8a4a2a, b:[0x6a3218, 0xd8402a, 0xe8a04a], say:['Beans. Low heat, plenty of patience.'] },
  { n:'Suya', c:0x7a3b22, b:[0x5a2a18, 0xc8502a, 0xe9dcc8], say:['Suya. The pepper is the point.', 'Suya. Yes, it’s supposed to hurt.'] },
  { n:'Pancakes', c:0xe6b566, b:[0xf2cf8a, 0xd09a4a, 0xf0c078], say:['Pancakes. The first one is always ugly.'] },
];
const WILD = [
  { n:'Kraken tentacles', c:0x3b1d4e, fx:'kraken', say:['Kraken tentacles. They stop wriggling after an hour.', 'Kraken. Fresh. A bit too fresh.'] },
  { n:'Dragon egg', c:0x5a1f16, fx:'egg', say:['Dragon egg omelette. One egg feeds the whole hostel.'] },
  { n:'Phoenix wings', c:0x8a2a12, fx:'fire', say:['Phoenix wings. You can’t burn them. I’ve tried.'] },
  { n:'The moon', c:0x2a3350, fx:'moon', say:['The moon, medium rare. Don’t tell the astronauts.'] },
  { n:'Thundercloud', c:0x2d4a63, fx:'cloud', say:['Thundercloud, lightly toasted. Don’t lick the pan.'] },
  { n:'T. rex drumstick', c:0x6a2f18, fx:'bone', say:['T. rex drumstick. Sixty-six million years of marinade.'] },
  { n:'Fried Wi-Fi', c:0x1d2a12, fx:'wifi', say:['Deep-fried Wi-Fi. Four bars. Very crispy.'] },
  { n:'Yesterday’s deadline', c:0x4a3a2a, fx:'clock', say:['Yesterday’s deadline. It’s overdone, sorry.'] },
  { n:'The porter’s notice', c:0x6a4a2a, fx:'paper', say:['The porter’s “no cooking” notice. Needs salt.'] },
  { n:'A black hole', c:0x0a0a10, fx:'hole', say:['A small black hole. Careful, it already ate the spoon.'] },
];
const AFTER = ['…it got away. Back to normal food.', 'Okay, that one’s done. Who’s hungry?', 'Scratch that. Regular menu.', 'We don’t talk about what was in the pan.'];

export function createKitchen(d){
  const { THREE, room, WALL, ZF, rand, mat, glow, box, cyl, sph, at, bar, canvasTex, bake, woodM, woodVM, metalM, LITE } = d;
  const V = (x, y, z) => new THREE.Vector3(x, y, z), sst = THREE.MathUtils.smoothstep, pick = a => a[rand()*a.length | 0];
  const CH = .7, X0 = -2.96, X1 = -.86, Z0 = 2.8, Z1 = 3.2, TOP = CH;                       // the counter: along x, with the cook behind it
  const STAND = { x:-1.85, z:3.44, yaw:Math.PI }, PAN = V(-1.63, TOP + .075, 3.05), POT = V(-1.36, TOP + .075, 3.0), BOARD = V(-2.03, TOP + .012, 3.05);
  const PLATE = V(-1.1, TOP, 2.92), GUEST = V(-1.1, 0, 2.5);

  /* ---------- the fittings ---------- */
  const bodyM = mat(0x2f5f57), doorM = mat(0x3a7268), topM = mat(0xd9cbb4), steelM = mat(0xb9bcc0, { metalness:.6, roughness:.3 }), darkM = mat(0x1d1d1f), whiteM = mat(0xf1ece2), trimM = mat(0xe9e0d2);
  // blue and cream tiles, like the rug
  const tileT = canvasTex(512, 256, (g,w,h)=>{ const s = 64; for (let j=0;j<h/s;j++) for (let i=0;i<w/s;i++){ const x = i*s, y = j*s, k = (i + j)%2;
    g.fillStyle = k ? '#f2ead9' : '#2d4474'; g.fillRect(x, y, s, s); g.strokeStyle = k ? '#2d4474' : '#f2ead9'; g.lineWidth = 4; const cx = x + s/2, cy = y + s/2;
    if (k) for (const r of [8, 17]){ g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke(); } else for (let a=0;a<4;a++){ g.beginPath(); g.moveTo(cx - Math.cos(a*Math.PI/4)*19, cy - Math.sin(a*Math.PI/4)*19); g.lineTo(cx + Math.cos(a*Math.PI/4)*19, cy + Math.sin(a*Math.PI/4)*19); g.stroke(); }
    g.strokeStyle = 'rgba(70,60,50,.55)'; g.lineWidth = 3; g.strokeRect(x, y, s, s); } });
  tileT.tex.wrapS = tileT.tex.wrapT = THREE.RepeatWrapping;
  const tiles = (w, h) => { const t = tileT.tex.clone(); t.repeat.set(w/1.28, h/.64); t.needsUpdate = true; return new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat(0xffffff, { map:t })); };

  // the counter the cook stands behind
  { const g = new THREE.Group(), L = X1 - X0, cx = (X0 + X1)/2, cz = (Z0 + Z1)/2; room.add(g);
    g.add(at(box(L, CH - .1, Z1 - Z0 - .06, bodyM), cx, .06 + (CH - .1)/2, cz), at(box(L - .04, .06, Z1 - Z0 - .12, darkM), cx, .03, cz), at(box(L + .06, .04, Z1 - Z0 + .04, woodM, .012), cx + .02, CH - .02, cz));
    const f = tiles(L - .06, CH - .16); f.rotation.y = Math.PI; f.position.set(cx, .06 + (CH - .1)/2, Z0 + .024); f.receiveShadow = true; g.add(f);
    g.add(at(box(L, .025, .012, trimM), cx, .075, Z0 + .022), at(box(L, .025, .012, trimM), cx, CH - .06, Z0 + .022));
    for (let i=0;i<4;i++){ const x = X0 + .28 + i*.52; g.add(at(box(.46, .5, .014, doorM, .006), x, .34, Z1 - .026), at(box(.1, .016, .02, metalM), x, .55, Z1 - .012)); }
    bake(g); }
  // the back counter: sink, tap, microwave, kettle, a rack of plates
  { const g = new THREE.Group(), x0 = X0, x1 = -1.15, L = x1 - x0, cx = (x0 + x1)/2, zc = ZF - .225; room.add(g);
    g.add(at(box(L, CH - .1, .4, bodyM), cx, .06 + (CH - .1)/2, zc + .01), at(box(L - .04, .06, .34, darkM), cx, .03, zc), at(box(L + .03, .04, .45, topM, .01), cx + .01, CH - .02, zc));
    for (let i=0;i<4;i++){ const x = x0 + .23 + i*.45; g.add(at(box(.4, .5, .014, doorM, .006), x, .34, zc - .196), at(box(.09, .016, .02, metalM), x, .55, zc - .208)); }
    g.add(at(box(.42, .012, .3, steelM, .004), -1.95, CH + .003, zc), at(box(.34, .01, .22, darkM), -1.95, CH + .007, zc + .01));                // sink
    g.add(bar(V(-1.95, CH, ZF - .07), V(-1.95, CH + .2, ZF - .07), .012, steelM), bar(V(-1.95, CH + .2, ZF - .07), V(-1.95, CH + .2, ZF - .2), .011, steelM), bar(V(-1.95, CH + .2, ZF - .2), V(-1.95, CH + .15, ZF - .2), .011, steelM));
    g.add(at(box(.42, .25, .3, darkM, .012), -2.68, CH + .125, zc + .04), at(box(.27, .18, .008, mat(0x2c3338)), -2.74, CH + .125, zc - .114), at(box(.08, .2, .008, steelM), -2.53, CH + .125, zc - .114));  // microwave
    g.add(at(box(.06, .026, .004, glow(0xd6ff4b)), -2.53, CH + .19, zc - .12));
    g.add(at(cyl(.06, .075, .15, mat(0xc0392b), 18), -2.3, CH + .075, zc), at(cyl(.02, .045, .03, darkM, 14), -2.3, CH + .165, zc), bar(V(-2.23, CH + .05, zc), V(-2.23, CH + .14, zc), .012, darkM));          // kettle
    for (let i=0;i<5;i++){ const p = at(cyl(.1, .1, .009, i%2 ? whiteM : trimM, 22), -1.5 + i*.032, CH + .11, zc + .02); p.rotation.z = Math.PI/2 - .12; g.add(p); }
    g.add(at(box(.24, .02, .22, woodVM), -1.43, CH + .01, zc + .02));
    bake(g); }
  // on the front wall: tiles behind the counter, cupboards, a rail of ladles (they go when the wall does)
  { const g = new THREE.Group(), x0 = X0, x1 = -1.15, L = x1 - x0, cx = (x0 + x1)/2; WALL.S.add(g);
    const bs = tiles(L, .42); bs.rotation.y = Math.PI; bs.position.set(cx, CH + .22, ZF - .034); bs.receiveShadow = true; g.add(bs);
    g.add(at(box(L, .5, .26, bodyM), cx, 1.58, ZF - .13), at(box(L + .04, .03, .3, woodM), cx + .01, 1.84, ZF - .145));
    for (let i=0;i<4;i++){ const x = x0 + .23 + i*.45; g.add(at(box(.41, .44, .014, doorM, .006), x, 1.58, ZF - .268), at(box(.014, .1, .02, metalM), x + (i%2 ? -.16 : .16), 1.44, ZF - .28)); }
    g.add(bar(V(x0 + .5, 1.22, ZF - .06), V(x1 - .1, 1.22, ZF - .06), .008, steelM));
    for (const [x, k] of [[-2.3, 0], [-2.12, 1], [-1.8, 0], [-1.62, 1], [-1.44, 2]]){ g.add(bar(V(x, 1.21, ZF - .06), V(x, 1.03, ZF - .055), .006, k ? steelM : woodM));
      if (k === 0){ const s = at(sph(.028, woodM, 12, 8), x, 1.02, ZF - .055); s.scale.set(1, 1.3, .4); g.add(s); } else if (k === 1){ const s = at(sph(.034, steelM, 12, 8), x, 1.01, ZF - .06); s.scale.set(1, .8, .9); g.add(s); } else g.add(at(box(.05, .07, .006, steelM), x, 1.0, ZF - .055)); }
    for (let i=0;i<3;i++) g.add(at(cyl(.05, .05, .13, mat([0xc0392b, 0xe0a63a, 0x3f7a2f][i]), 16), -2.7 + i*.13, 1.92, ZF - .14), at(cyl(.052, .052, .014, trimM, 16), -2.7 + i*.13, 1.99, ZF - .14));
    bake(g); }
  // bits on the counter: rice cooker, spice jars, an oil bottle, a basket of plantain and tomatoes
  { const g = new THREE.Group(); room.add(g);
    g.add(at(cyl(.11, .1, .17, whiteM, 24), -2.72, TOP + .085, 3.0), at(cyl(.1, .112, .03, steelM, 24), -2.72, TOP + .185, 3.0), at(sph(.02, darkM, 10, 8), -2.72, TOP + .21, 3.0), at(box(.06, .04, .02, mat(0xc0392b)), -2.72, TOP + .06, 3.1));
    for (let i=0;i<4;i++) g.add(at(cyl(.022, .022, .06, mat([0xb83a1c, 0xe0a63a, 0x5d9b3f, 0x4a2a18][i]), 12), -2.5 + i*.06, TOP + .03, 2.88), at(cyl(.023, .023, .012, darkM, 12), -2.5 + i*.06, TOP + .066, 2.88));
    g.add(at(cyl(.03, .03, .15, mat(0xe2b23c), 14), -2.48, TOP + .075, 3.06), at(cyl(.012, .022, .05, mat(0xd8402a), 10), -2.48, TOP + .17, 3.06));
    g.add(at(cyl(.12, .09, .07, mat(0xb8875a), 20), -2.24, TOP + .035, 2.93)); for (let i=0;i<4;i++) g.add(at(sph(.032, mat(0xd8402a), 12, 10), -2.28 + (i%2)*.07, TOP + .085, 2.9 + (i>>1)*.055));
    for (let i=0;i<2;i++){ const p = at(cyl(.02, .02, .17, mat(i ? 0xe6bd45 : 0x8fae3a), 10), -2.2 + i*.03, TOP + .1, 2.94); p.rotation.set(0, .4 + i*.5, Math.PI/2 - .2); g.add(p); }
    g.add(at(box(.26, .024, .2, woodVM, .008), BOARD.x, TOP + .012, BOARD.z));
    for (let i=0;i<3;i++) g.add(at(cyl(.08, .062, .012, whiteM, 24), -.95, TOP + .008 + i*.012, 3.03));
    g.add(at(cyl(.032, .028, .09, mat(0xd6ff4b), 14), -.92, TOP + .045, 2.87));
    bake(g); }
  // the table stove: two burners, the hose, and the green gas cylinder at the end of the counter
  const flames = [];
  { const g = new THREE.Group(); room.add(g); const sx = (PAN.x + POT.x)/2, sz = 3.02;
    g.add(at(box(.58, .035, .3, steelM, .01), sx, TOP + .03, sz), at(box(.56, .02, .28, darkM), sx, TOP + .008, sz));
    for (const P of [PAN, POT]){ g.add(at(cyl(.055, .06, .014, darkM, 18), P.x, TOP + .053, P.z)); for (let i=0;i<4;i++){ const b = at(box(.15, .008, .01, darkM), P.x, TOP + .068, P.z); b.rotation.y = i*Math.PI/4; g.add(b); }
      const k = at(cyl(.018, .018, .02, darkM, 12), P.x, TOP + .03, sz + .155); k.rotation.x = Math.PI/2; g.add(k); }
    bake(g);
    for (const P of [PAN, POT]){ const fl = at(new THREE.Mesh(new THREE.CylinderGeometry(.062, .05, .018, 18, 1, true), new THREE.MeshBasicMaterial({ color:0x59b4ff, transparent:true, opacity:.75, side:THREE.DoubleSide, depthWrite:false, toneMapped:false })), P.x, TOP + .064, P.z); room.add(fl); flames.push(fl); }
    const c = new THREE.Group(); c.position.set(-.64, 0, 3.02); room.add(c); const gm = mat(0x3f8a4a);
    c.add(at(cyl(.12, .12, .3, gm, 24), 0, .19, 0), at(sph(.12, gm, 24, 12), 0, .34, 0), at(cyl(.1, .11, .05, metalM, 20), 0, .03, 0), at(cyl(.03, .03, .06, steelM, 12), 0, .48, 0), at(new THREE.Mesh(new THREE.TorusGeometry(.075, .01, 8, 24), metalM), 0, .5, 0));
    c.children.at(-1).rotation.x = Math.PI/2; bake(c);
    const hose = new THREE.CatmullRomCurve3([V(-.64, .5, 3.02), V(-.66, .77, 3.08), V(-.84, .765, 3.16), V(-1.05, .735, 3.165), V(-1.22, .73, 3.12)]);
    const h = new THREE.Mesh(new THREE.TubeGeometry(hose, 24, .011, 8), mat(0xd9702a)); h.castShadow = true; room.add(h); }
  // a lamp over the counter (it hangs from the ceiling, so it goes with it), brighter at night
  const shadeM = mat(0xd6ff4b, { side:THREE.DoubleSide, emissive:new THREE.Color(0xffd28a), emissiveIntensity:0 });
  { const g = new THREE.Group(); g.position.set(-1.8, 0, 3.0); WALL.roof.add(g); g.add(at(cyl(.005, .005, .72, darkM, 6), 0, 2.04, 0)); const s = at(new THREE.Mesh(new THREE.ConeGeometry(.17, .14, 24, 1, true), shadeM), 0, 1.66, 0); s.userData.noInk = true; g.add(s); g.add(at(sph(.035, glow(0xffe1b0)), 0, 1.62, 0)); }
  const light = new THREE.PointLight(0xffc07a, 0, 3.4, 2); light.position.set(-1.7, 1.5, 2.6); if (!LITE) room.add(light);

  // the menu board on the left wall
  const menuT = canvasTex(320, 240);
  function menu(name){ const g = menuT.ctx, w = 320, h = 240; g.fillStyle = '#22261f'; g.fillRect(0,0,w,h); for (let i=0;i<60;i++){ g.fillStyle = `rgba(255,255,255,${Math.random()*.03})`; g.fillRect(Math.random()*w, Math.random()*h, 40, 2); }
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#d6ff4b'; g.font = '700 30px "Space Grotesk",sans-serif'; g.fillText('TODAY', w/2, 44); g.fillRect(w/2 - 52, 66, 104, 3);
    g.fillStyle = '#f4f2ee'; g.font = '700 36px "Space Grotesk",sans-serif'; const ws = name.split(' '), L = ['']; for (const x of ws){ if (g.measureText(L.at(-1) + ' ' + x).width > w - 40 && L.at(-1)) L.push(x); else L[L.length - 1] = (L.at(-1) + ' ' + x).trim(); }
    L.forEach((l, i) => g.fillText(l, w/2, 124 + (i - (L.length - 1)/2)*42)); g.fillStyle = '#9aa08f'; g.font = '500 18px "JetBrains Mono",monospace'; g.fillText('chef: Dewan', w/2, 212); menuT.tex.needsUpdate = true; }
  { const g = new THREE.Group(); g.position.set(-2.99, 1.38, 3.1); g.rotation.y = Math.PI/2; WALL.W.add(g); g.add(box(.62, .48, .02, woodM)); g.add(at(new THREE.Mesh(new THREE.PlaneGeometry(.56, .42), new THREE.MeshBasicMaterial({ map:menuT.tex, toneMapped:false })), 0, 0, .0115)); }

  /* ---------- what's cooking ---------- */
  // the pan (it lifts and tips when Dewan tosses it) and the pot with its rattling lid
  const pan = new THREE.Group(); pan.position.copy(PAN); room.add(pan); const HD = V(-.6, 0, .8), GRIP = HD.clone().multiplyScalar(.21).setY(.034);
  { const s = new THREE.Mesh(new THREE.CylinderGeometry(.125, .1, .045, 28, 1, true), mat(0x26262a, { side:THREE.DoubleSide })); s.position.y = .024; s.castShadow = true; pan.add(s, at(cyl(.1, .1, .008, darkM, 28), 0, .005, 0), bar(HD.clone().multiplyScalar(.11).setY(.034), HD.clone().multiplyScalar(.27).setY(.034), .013, darkM)); }
  const pot = new THREE.Group(); pot.position.copy(POT); room.add(pot); const potM = mat(0xb4532e); pot.add(at(cyl(.095, .085, .095, potM, 26), 0, .049, 0), bar(V(-.12, .07, 0), V(.12, .07, 0), .01, darkM));
  const lid = new THREE.Group(); lid.position.y = .098; pot.add(lid); lid.add(at(cyl(.055, .1, .02, potM, 26), 0, .01, 0), at(sph(.018, darkM, 10, 8), 0, .03, 0));
  const foodM = mat(0xd2602a), food = at(cyl(.098, .092, .014, foodM, 28), 0, .016, 0); food.userData.noInk = true; food.castShadow = false; pan.add(food);
  const bitM = [0,1,2].map(() => mat(0xffffff)), bits = [...Array(15)].map((_, i) => { const m = at(box(.026, .014, .02, bitM[i%3], .005), Math.sin(i*2.4)*.07*Math.sqrt((i + 1)/15), .028, Math.cos(i*2.4)*.07*Math.sqrt((i + 1)/15)); m.rotation.set(i, i*1.7, i*.6); m.userData = { noInk:true, p:m.position.clone(), h:0, s:rand()*6 }; m.castShadow = false; pan.add(m); return m; });

  // the things that aren't food
  const fx = {}, fxG = (id, tick) => { const g = new THREE.Group(); g.visible = false; g.position.y = .02; pan.add(g); fx[id] = { g, tick }; return g; };
  { const m = mat(0x7a3f9a), m2 = mat(0xd98ad0), arms = []; const g = fxG('kraken', t => arms.forEach((a, k) => a.forEach((s, i) => { const u = i/6, w = Math.sin(t*2.6 + k*1.3 - i*.55)*.05*u, an = k*Math.PI*2/6; s.position.set(Math.cos(an)*(.035 + .075*u*(1 - .5*u)) + Math.cos(an + 1.57)*w, .012 + .21*u - .05*u*u + Math.abs(w)*.4, Math.sin(an)*(.035 + .075*u*(1 - .5*u)) + Math.sin(an + 1.57)*w); })));
    for (let k=0;k<6;k++){ const a = []; for (let i=0;i<7;i++){ const s = sph(.026*(1 - i*.115), i%2 ? m : m2, 12, 8); s.userData.noInk = true; g.add(s); a.push(s); } arms.push(a); } }
  { const m = mat(0xc0392b), m2 = mat(0xe0a63a), g = fxG('egg', t => { g.rotation.z = Math.sin(t*9)*.05*(Math.sin(t*.9) > .3 ? 1 : 0); }); const e = at(sph(.085, m, 22, 16), 0, .09, 0); e.scale.y = 1.25; g.add(e); for (let i=0;i<14;i++){ const a = i*2.4, y = .03 + (i/14)*.13, r = .085*Math.sqrt(Math.max(0, 1 - ((y - .09)/.106)**2)); const s = at(sph(.013, m2, 8, 6), Math.cos(a)*r, y, Math.sin(a)*r); s.userData.noInk = true; g.add(s); } }
  { const fl = [], g = fxG('fire', t => fl.forEach((c, i) => { c.scale.set(1, .8 + .4*Math.abs(Math.sin(t*7 + i*1.9)), 1); })); for (let i=0;i<7;i++){ const c = at(new THREE.Mesh(new THREE.ConeGeometry(.03, .16, 10), glow(i%2 ? 0xffb02e : 0xff5a1f)), Math.sin(i*2.4)*.06, .09, Math.cos(i*2.4)*.06); g.add(c); fl.push(c); } const wm = mat(0xd9802a); for (const s of [-1,1]){ const w = at(sph(.05, wm, 14, 10), s*.045, .05, .01); w.scale.set(.6, .45, 1.2); w.rotation.y = s*.5; g.add(w); } }
  { const m = mat(0xd9d6cc), m2 = mat(0xa9a69c), g = fxG('moon', t => { g.rotation.y = t*.5; g.position.y = .05 + Math.sin(t*1.6)*.012; }); g.add(at(sph(.085, m, 24, 18), 0, .08, 0)); for (const [a, y, r] of [[.2,.1,.02],[1.5,.06,.026],[2.7,.12,.015],[3.8,.07,.022],[5,.11,.018]]){ const q = Math.sqrt(Math.max(0, .085**2 - (y - .08)**2)), s = at(sph(r, m2, 12, 8), Math.cos(a)*q*.93, y, Math.sin(a)*q*.93); s.userData.noInk = true; g.add(s); } }
  { const m = mat(0xc9d2dc), g = fxG('cloud', t => { bolt.visible = Math.sin(t*5) > .86 || Math.sin(t*13) > .95; g.position.y = .05 + Math.sin(t*1.4)*.01; }); for (const [x, y, z, r] of [[0,.1,0,.06],[.06,.09,.01,.045],[-.06,.09,0,.045],[.02,.11,.04,.04],[-.02,.12,-.03,.042]]){ const s = at(sph(r, m, 16, 12), x, y, z); s.userData.noInk = true; g.add(s); } const sh = new THREE.Shape(); [[0,.06],[.025,.02],[.006,.02],[.02,-.03],[-.02,.012],[0,.012],[-.012,.06]].forEach(([x, y], i) => i ? sh.lineTo(x, y) : sh.moveTo(x, y)); const bolt = at(new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshBasicMaterial({ color:0xf2e23a, side:THREE.DoubleSide, toneMapped:false })), 0, .02, .04); g.add(bolt); }
  { const g = fxG('bone', t => { g.rotation.y = Math.sin(t*.7)*.3; }); const meat = at(sph(.075, mat(0x9a4a22), 18, 14), -.02, .06, 0); meat.scale.set(1.15, .85, .85); g.add(meat, bar(V(.04, .065, 0), V(.17, .1, 0), .017, whiteM), at(sph(.024, whiteM, 10, 8), .175, .115, 0), at(sph(.024, whiteM, 10, 8), .185, .09, 0)); }
  { const ar = [], g = fxG('wifi', t => ar.forEach((a, i) => { a.visible = (t*2.5 % 4) > i; })); g.add(at(new THREE.Mesh(new THREE.SphereGeometry(.016, 12, 8), glow(0xd6ff4b)), 0, .03, 0)); for (let i=0;i<3;i++){ const a = at(new THREE.Mesh(new THREE.TorusGeometry(.045 + i*.036, .009, 8, 20, Math.PI/2), glow(0xd6ff4b)), 0, .03, 0); a.rotation.z = Math.PI/4; g.add(a); ar.push(a); } }
  { const g = fxG('clock', t => { hnd.rotation.z = -t*6; hn2.rotation.z = -t*.8; g.rotation.y = Math.sin(t)*.25; }); const f = cyl(.075, .075, .02, mat(0xc0392b), 26); f.rotation.x = Math.PI/2; f.position.y = .09; g.add(f, at(new THREE.Mesh(new THREE.CircleGeometry(.063, 28), new THREE.MeshBasicMaterial({ color:0xf4f2ee, toneMapped:false })), 0, .09, .0105)); const mk = (l, w) => { const q = new THREE.PlaneGeometry(w, l); q.translate(0, l/2, 0); return at(new THREE.Mesh(q, new THREE.MeshBasicMaterial({ color:0x1b1b19 })), 0, .09, .0125); }; const hnd = mk(.052, .005), hn2 = mk(.034, .008); g.add(hnd, hn2); }
  { const t = canvasTex(128, 128, g=>{ g.fillStyle = '#ff8a7a'; g.fillRect(0,0,128,128); g.fillStyle = '#1b1b1a'; g.textAlign = 'center'; g.font = '700 30px "Space Grotesk",sans-serif'; g.fillText('NO', 64, 50); g.fillText('COOKING', 64, 86, 112); }); const g = fxG('paper', u => { p.rotation.z = Math.sin(u*3)*.05; }); const p = at(new THREE.Mesh(new THREE.PlaneGeometry(.15, .15), new THREE.MeshBasicMaterial({ map:t.tex, side:THREE.DoubleSide, toneMapped:false })), 0, .085, 0); p.rotation.set(-.5, .5, 0); g.add(p); }
  { const g = fxG('hole', t => { ring.rotation.z = t*1.4; g.position.y = .07 + Math.sin(t*2)*.008; }); g.add(at(new THREE.Mesh(new THREE.SphereGeometry(.05, 20, 14), new THREE.MeshBasicMaterial({ color:0x000000 })), 0, .06, 0)); const ring = at(new THREE.Mesh(new THREE.RingGeometry(.062, .105, 40, 1), new THREE.MeshBasicMaterial({ color:0xff9a3a, side:THREE.DoubleSide, transparent:true, opacity:.85, toneMapped:false })), 0, .06, 0); ring.rotation.x = -1.1; g.add(ring); }

  // a plate for whoever is at the counter
  const plate = new THREE.Group(); plate.position.copy(PLATE); plate.visible = false; room.add(plate); plate.add(at(cyl(.1, .075, .014, whiteM, 26), 0, .008, 0)); const onPlate = at(sph(.06, foodM, 18, 12), 0, .016, 0); onPlate.scale.y = .42; plate.add(onPlate);
  // steam off the pan and the pot
  const puffT = canvasTex(64, 64, (g,w,h)=>{ const r = g.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2); r.addColorStop(0,'rgba(255,255,255,.85)'); r.addColorStop(1,'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0,0,w,h); }).tex;
  const puffs = [...Array(LITE ? 5 : 9)].map((_, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map:puffT, transparent:true, opacity:0, depthWrite:false, toneMapped:false })); s.userData.o = i/(LITE ? 5 : 9); s.raycast = () => {}; room.add(s); return s; });

  // the tools: each is built along +z from where the fingers hold it, and lies somewhere when nobody has it
  const tool = (build, p, r) => { const g = new THREE.Group(); build(g); g.position.copy(p); g.rotation.set(...r); g.userData.rest = { p:p.clone(), q:g.quaternion.clone() }; room.add(g); return g; };
  const zbar = (z0, z1, r, m) => bar(V(0, 0, z0), V(0, 0, z1), r, m, 8);
  const T = {
    spoon: tool(g => g.add(zbar(-.07, .14, .008, woodM), at(box(.05, .008, .07, woodM, .004), 0, 0, .165)), V(-1.83, TOP + .012, 3.0), [0, .25, 0]),
    knife: tool(g => g.add(zbar(-.06, .02, .011, darkM), at(box(.005, .034, .14, steelM), 0, -.006, .09)), V(-1.9, TOP + .03, 3.12), [0, -2.8, Math.PI/2]),
    salt: tool(g => g.add(at(cyl(.022, .024, .07, whiteM, 14), 0, 0, 0), at(cyl(.02, .022, .016, steelM, 14), 0, .042, 0)), V(-1.83, TOP + .036, 2.9), [0, 0, 0]),
  };
  const veg = new THREE.Group(); veg.position.set(BOARD.x, TOP + .03, BOARD.z); room.add(veg); { const r = cyl(.021, .017, .13, mat(0xf0812e), 14); r.rotation.z = Math.PI/2; veg.add(r); for (let i=0;i<6;i++){ const s = at(cyl(.02, .02, .006, mat(0xf2913a), 14), .075 + (i%3)*.014, -.004, .03 - i*.013); s.rotation.x = .2*i; veg.add(s); } }

  /* ---------- cooking ---------- */
  const C = { meal:pick(PLAIN), wild:null, wildUntil:0, pop:1, task:'stir', tt:0, len:9, next:0, n:0, last:null, lookUp:0, a:0, steam:1 };
  const LEN = { stir:9, toss:2.6, chop:8, salt:3.4, taste:3.2 }, TOOL = { stir:'spoon', toss:null, chop:'knife', salt:'salt', taste:'spoon' };
  const now = () => d.now(), dish = () => C.wild || C.meal;
  function show(){ const m = dish(); foodM.color.setHex(m.c); bitM.forEach((b, i) => b.color.setHex(m.b ? m.b[i] : m.c)); bits.forEach(b => b.visible = !m.fx); for (const k in fx) fx[k].g.visible = k === m.fx; menu(m.n); C.pop = 0; }
  show();
  function go(wild, secs = 20){ C.wild = wild; C.wildUntil = now() + secs; C.last = wild; show(); }
  // the answer, and what it does to the pan
  function answer(){
    if (C.wild) return pick(C.wild.say);
    if (rand() < .58){ let w; do w = pick(WILD); while (w === C.last); go(w); return pick(w.say); }
    return pick(C.meal.say); }
  const ask = () => { if (C.leaving) return; d.say('shooter', answer(), 4); C.lookUp = now() + 2.5; };
  function nextTask(){ const l = C.task; let k; do k = ['stir','stir','toss','chop','salt','taste'][rand()*6 | 0]; while (k === l); C.task = k; C.tt = 0; C.len = LEN[k]*(.85 + rand()*.4); }

  const P = V(0,0,0), Q = V(0,0,0), LP = V(0,0,0), M = V(0,0,0), up = V(0,1,0), zero = V(0,0,0);
  // Dewan's arms, spoon and all. k: 1 at the stove, 0 with everything put down (on the way out to see someone)
  function cook(f, dt, k = 1){
    const q = f.root.quaternion, D3 = (x, y, z) => V(x, y, z).applyQuaternion(q), b = f.t.bones, t = now();
    if (k < 1){ if (k < .05){ if (C.tool) putBack(); } }
    if (k >= 1 && (C.tt += dt) > C.len) { putBack(); nextTask(); }
    const tt = C.tt, e = sst(tt, 0, .4)*(1 - sst(tt, C.len - .4, C.len)), w = e*k, tn = TOOL[C.task], tl = tn && T[tn], work = sst(tt, .4, .85)*(1 - sst(tt, C.len - .85, C.len - .4))*(k < 1 ? k : 1), held = tl && tt > .4 && tt < C.len - .4 && k > .5;
    b.spine.rotateX((.13 + (C.task === 'chop' ? .06 : 0))*k*(C.task === 'taste' ? 1 - work : 1));
    if (tl){ P.copy(tl.userData.rest.p); P.y += .03; }
    C.a += dt*(C.task === 'stir' ? 3.4 : 1);
    pan.position.copy(PAN); pan.rotation.set(0, 0, 0); let lift = 0;
    if (C.task === 'stir'){ Q.set(Math.cos(C.a)*.045, .03, Math.sin(C.a)*.045).add(pan.position); M.copy(Q).add(V(.035, .14, .11)); }
    else if (C.task === 'toss'){ const c = Math.max(0, tt - .5)/.85, s = c % 1; lift = tt > .5 && tt < C.len - .4 ? Math.sin(Math.min(1, s*1.7)*Math.PI) : 0; pan.position.y += .06*lift*k; pan.position.z += .03*lift*k; pan.rotation.x = -.3*lift*k; bits.forEach(m => { m.userData.h = lift > .05 ? .16*Math.sin(Math.min(1, s*1.25 + .05)*Math.PI)*(.6 + .4*Math.sin(m.userData.s)) : 0; }); }
    else if (C.task === 'chop'){ const c = Math.abs(Math.sin(tt*9)), x = .05 - .09*(tt/C.len); Q.set(BOARD.x + x - .01, TOP + .03 + c*.035, BOARD.z - .06); M.set(BOARD.x + x + .03, TOP + .06 + c*.045, BOARD.z + .06); }
    else if (C.task === 'salt'){ M.copy(pan.position).add(V(.01 + Math.sin(tt*17)*.012, .2, .06)); Q.copy(M).setY(M.y - 1); }
    else { const m = sst(tt, 1, 1.5)*(1 - sst(tt, 2.1, 2.6)); Q.copy(pan.position).setY(pan.position.y + .04); f.head.getWorldPosition(LP); LP.addScaledVector(D3(0, 0, 1), .15).addScaledVector(up, -.02); M.copy(Q).add(V(.035, .14, .11)); P.copy(LP).add(D3(-.13, -.1, .1)); M.lerp(P, m); Q.lerp(LP, m); P.copy(tl.userData.rest.p).setY(tl.userData.rest.p.y + .03); }
    // right hand: to the tool, with it to the work, and back
    if (tl && w > .002){ P.lerp(M, work); f.t.reach('R', P, w, D3(-1, -.5, -.4), D3(.15, -.45, 1), D3(.3, -1, .1), 'pinch');
      if (held){ if (C.tool !== tl){ C.tool = tl; } tl.position.copy(P); if (C.task === 'salt'){ tl.rotation.set(Math.PI*.8*work, 0, Math.sin(tt*17)*.12*work); } else { Q.lerp(LP.copy(P).add(V(0, -.2, -.4)), 1 - work); tl.lookAt(Q); } }
      else if (C.tool === tl) putBack(); }
    if (f.kh !== !!held){ f.kh = !!held; f.t.hand('R', held ? 'pinch' : 'relax'); }
    // left hand: on the pan's handle, or steadying what's being chopped
    const chopK = C.task === 'chop' ? e : 0, hk = k*(1 - chopK)*(C.task === 'chop' ? 0 : 1);
    if (C.task === 'chop'){ LP.set(BOARD.x - .075, TOP + .07, BOARD.z + .02); f.t.reach('L', LP, chopK*k, D3(1, -.4, -.4), D3(-.35, -.3, 1), D3(0, -1, 0)); }
    else { LP.copy(GRIP).applyEuler(pan.rotation).add(pan.position).addScaledVector(up, .035); f.t.reach('L', LP, hk*sst(tt, 0, .5)*(1 - sst(tt, C.len - .3, C.len)), D3(1, -.6, -.3), D3(-.5, -.35, 1), D3(-.2, -1, -.1), 'grip'); }
    const lg = C.task !== 'chop' && k > .5; if (f.lg !== lg){ f.lg = lg; f.t.hand('L', lg ? 'grip' : 'relax'); } }
  function putBack(){ for (const n in T){ const g = T[n]; g.position.copy(g.userData.rest.p); g.quaternion.copy(g.userData.rest.q); } C.tool = null; bits.forEach(m => m.userData.h = 0); pan.position.copy(PAN); pan.rotation.set(0, 0, 0); }
  // what Dewan looks at: the pan, the board, now and then the room
  const at2 = V(0,0,0); const look = () => C.task === 'chop' ? at2.set(BOARD.x, TOP + .05, BOARD.z) : C.task === 'stir' && C.tt > 5 && C.tt < 7.2 ? at2.set(-.2, 1, .4) : at2.copy(PAN);

  function update(dt, t, day){
    C.pop = Math.min(1, C.pop + dt*2.2); const p = 1 + Math.sin(C.pop*Math.PI)*.35*(1 - C.pop), m = dish(); if (m.fx){ fx[m.fx].g.scale.setScalar(Math.max(.01, sst(C.pop, 0, .7)*p)*1.3); fx[m.fx].tick(t); }
    bits.forEach(b => { const u = b.userData; b.position.y += (u.p.y + u.h - b.position.y)*Math.min(1, dt*16); });
    lid.position.y = .098 + Math.max(0, Math.sin(t*19))*.006*(Math.sin(t*.8) > 0 ? 1 : 0); lid.rotation.z = Math.sin(t*23)*.02*(Math.sin(t*.8) > 0 ? 1 : 0);
    flames.forEach((f, i) => { f.scale.y = .8 + .35*Math.abs(Math.sin(t*11 + i*2)); });
    puffs.forEach((s, i) => { const u = (t*.28 + s.userData.o) % 1, A = i % 3 === 2 ? POT : PAN; s.position.set(A.x + Math.sin(t*.9 + i*2)*.03*u*2, A.y + .06 + u*.5, A.z + Math.cos(t*.7 + i)*.02); s.scale.setScalar(.07 + u*.16); s.material.opacity = .25*Math.sin(u*Math.PI)*(m.fx === 'hole' ? .2 : 1); });
    const li = day ? .5 : 2; light.intensity += (li - light.intensity)*Math.min(1, dt*4); shadeM.emissiveIntensity = day ? .2 : .7;
    if (C.wild && t > C.wildUntil){ C.wild = null; show(); C.next = t + 50 + rand()*30; if (rand() < .6 && d.quiet()) d.say('shooter', pick(AFTER), 3); }
    else if (!C.wild && t > C.next){ if (C.next){ if (rand() < .22) go(pick(WILD), 30); else { let x; do x = pick(PLAIN); while (x === C.meal); C.meal = x; show(); } } C.next = t + 55 + rand()*40; } }

  // someone at the counter, eating: fork to the plate, fork to the mouth
  function eat(f, s, dt, k){ const q = f.root.quaternion, D3 = (x, y, z) => V(x, y, z).applyQuaternion(q), c = (s*.42) % 1, m = sst(c, .25, .5)*(1 - sst(c, .72, .95)); P.copy(PLATE).add(V(.02, .07, -.02)); f.head.getWorldPosition(LP); LP.addScaledVector(D3(0, 0, 1), .13).addScaledVector(up, -.03).add(D3(-.04, 0, 0)); P.lerp(LP, m); f.t.reach('R', P, k, D3(-1, -.6, -.2), D3(.4*m + .1, -.4 + .7*m, 1 - .6*m), D3(.3, -1 + m, -m), 'pinch'); onPlate.scale.set(Math.max(.3, 1 - s/22), .42*Math.max(.3, 1 - s/22), Math.max(.3, 1 - s/22)); }
  const serve = on => { plate.visible = on; onPlate.scale.set(1, .42, 1); };

  return { STAND, GUEST, PAN, stove:[pan, pot, plate], cook, update, look, ask, answer, eat, serve, putBack, get dish(){ return dish().n; }, get wild(){ return !!C.wild; }, get lookUp(){ return now() < C.lookUp; }, state:C, WILD, go, show };
}
