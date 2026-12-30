/* The room's one shadow picture, drawn cheaply. Furniture and walls never move, so their shadows are drawn once and kept; each update starts
   from a copy of that and adds only the people and whatever else is moving. Anything that starts to move is noticed and taken out of the kept picture. */
import * as THREE from '../vendor/three-0.160/three.module.min.js';

// a depth material each for people, for rows of copies and for the rest, so the graphics card isn't asked to swap one between them for every object
const depth = () => new THREE.MeshDepthMaterial({ depthPacking:THREE.RGBADepthPacking }), people = depth(), copies = depth(), rest = depth();
const kindOf = o => o.isSkinnedMesh ? people : o.isInstancedMesh ? copies : rest;

export function createShadows({ renderer, scene, camera, light, walls }){
  const gl = renderer.getContext(), clear = renderer.clear.bind(renderer), size = light.shadow.mapSize;
  let still = null, watch = null, wait = 0, keep = null, held = false, mode = 'all';           // all: everything is drawn · take: only what stands still · add: a copy of that, and the rest on top
  const fb = t => t && renderer.properties.get(t).__webglFramebuffer;
  const copy = (from, to, bound) => { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, fb(from)); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, fb(to));
    gl.blitFramebuffer(0, 0, size.x, size.y, 0, 0, size.x, size.y, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST); gl.bindFramebuffer(gl.FRAMEBUFFER, bound ? fb(bound) : null); };
  renderer.clear = (...a) => { if (mode === 'add' && renderer.getRenderTarget() === light.shadow.map) copy(keep, light.shadow.map, light.shadow.map); else clear(...a); };

  const inWall = new Map(), wallOf = o => { for (let p = o; p; p = p.parent) if (walls.has(p)) return p; return null; };
  const seen = c => { for (let p = c.o; p; p = p.parent) if (!p.visible && p !== c.wall) return false; return true; };      // (a wall that has dropped out of view still keeps the sun out)
  const same = c => { const a = c.o.matrixWorld.elements, b = c.m; for (let i = 0; i < 16; i++) if (Math.abs(a[i] - b[i]) > 1e-5) return false; return seen(c) === c.v; };
  // (the objects that stand in for hidden walls would only draw the same shadow twice)
  const ghosts = [], all = on => { if (still) for (const c of still) c.o.castShadow = on; for (const g of ghosts) g.castShadow = on; };
  const list = () => { const out = []; scene.traverse(o => { if (o.isMesh && o.castShadow && !o.isSkinnedMesh && !o.isInstancedMesh && !(o.material.alphaTest > 0 && o.material.map) && !o.userData.ghost){ const c = { o, wall:wallOf(o), m:o.matrixWorld.elements.slice() }; c.v = seen(c); if (c.v) out.push(c); } }); return out; };

  function take(){                              // draw what stands still by itself, and put it away
    keep = keep || new THREE.WebGLRenderTarget(size.x, size.y, { minFilter:THREE.NearestFilter, magFilter:THREE.NearestFilter });
    if (!fb(keep)){ const r = renderer.getRenderTarget(); renderer.setRenderTarget(keep); renderer.setRenderTarget(r); }
    const off = [], hid = []; scene.traverse(o => { if (o.castShadow && !o.isLight) off.push(o); }); for (const o of off) o.castShadow = false; all(true);
    for (const w of walls) if (!w.visible){ hid.push(w); w.visible = true; }
    const see = camera.layers.mask, t = renderer.getRenderTarget(); mode = 'take'; renderer.shadowMap.needsUpdate = true;
    // (the shadow pass comes first in every picture, and this one is thrown away: a corner of one pixel is enough)
    renderer.setScissorTest(true); renderer.setScissor(0, 0, 1, 1); renderer.render(scene, camera); renderer.setScissorTest(false);
    copy(light.shadow.map, keep, null); renderer.setRenderTarget(t); camera.layers.mask = see;
    for (const w of hid) w.visible = false; for (const o of off) o.castShadow = true; all(false); mode = 'add';
  }
  const drop = () => { all(true); still = null; watch = null; wait = 0; mode = 'all'; };
  renderer.domElement.addEventListener('webglcontextrestored', () => { keep = null; drop(); });

  return {
    use(o){ o.traverse(m => { if (m.isMesh && m.castShadow && !(m.material.alphaTest > 0)) m.customDepthMaterial = kindOf(m); if (m.userData.ghost) ghosts.push(m); }); },
    // have the graphics card work out how shadows are drawn, ahead of the first picture (the lights have to be in the scene already)
    prepare(){ const g = new THREE.BoxGeometry(), b = new THREE.Mesh(g, rest), i = new THREE.InstancedMesh(g, copies, 1), s = new THREE.Mesh(g, people), t = new THREE.WebGLRenderTarget(4, 4), was = renderer.getRenderTarget(); s.isSkinnedMesh = true;
      renderer.setRenderTarget(t); renderer.compile(new THREE.Group().add(b, i, s), camera, scene); renderer.setRenderTarget(was); t.dispose(); g.dispose(); },
    // before each picture. Moving shadows are drawn on every other one. turning: the sun is going down or coming up, so nothing can be kept
    tick(frame, turning){
      const go = turning || frame%2 === 1; renderer.shadowMap.needsUpdate = go; if (!go) return;
      if (turning || !light.shadow.map){ if (still || watch) drop(); return; }
      if (still){ const moved = still.filter(c => !same(c)); if (moved.length){ for (const c of moved) c.o.castShadow = true; still = still.filter(c => !moved.includes(c)); take(); } }
      else if (!watch) watch = list();
      else if (++wait >= 20){ still = watch.filter(same); watch = null; take(); }
      renderer.shadowMap.needsUpdate = !(held && still);
    },
    // a device that can't keep up: the furniture keeps its shadows, and people make do with the soft patch under their feet
    hold(){ held = true; if (still) take(); },
    get kept(){ return still ? still.length : 0; },
  };
}
