/* Runs in the page. Every flat face (a print, a label, a picture) has to lie completely on something: a corner with nothing
   under it sticks out past the object's edge, or is cut off by it. Returns the faces that don't, with how many of their corners hang over. */
(scene, THREE) => {
  scene.updateMatrixWorld(true);
  const V = () => new THREE.Vector3(), solid = [], flat = [], bad = [], ray = new THREE.Raycaster(), at = V(), up = V(), hit = THREE.Mesh.prototype.raycast;
  scene.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.userData.still || o.userData.outline || Array.isArray(o.material) || o.material.colorWrite === false || o.material.visible === false || !o.geometry.attributes.position) return;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    const size = o.geometry.boundingBox.getSize(V()).toArray(), most = Math.max(...size), axis = size.indexOf(Math.min(...size));
    if (most > 0 && size[axis] < most * 1e-4) flat.push([o, axis, most]);
    solid.push(o);
  });
  for (const [o, axis, most] of flat) {
    const p = o.geometry.attributes.position, s = o.getWorldScale(V()), wide = most * Math.max(s.x, s.y, s.z), near = Math.max(wide * 0.02, 0.004), mid = o.geometry.boundingBox.getCenter(V());
    let least = Infinity;
    for (const side of [1, -1]) {
      up.set(0, 0, 0).setComponent(axis, side).transformDirection(o.matrixWorld);
      let over = 0;
      for (let i = 0; i < p.count; i++) {
        at.fromBufferAttribute(p, i).lerp(mid, 0.004).applyMatrix4(o.matrixWorld).addScaledVector(up, near * 0.5);
        ray.set(at, up.clone().negate()); ray.near = 0; ray.far = near * 2.5;
        const found = [];
        for (const x of solid) {
          if (x === o) continue;
          const m = x.material, was = m.side;
          m.side = THREE.DoubleSide; try { hit.call(x, ray, found); } catch { /* not a shape that can be hit */ } m.side = was;
          if (found.length) break;
        }
        if (!found.length) over++;
      }
      least = Math.min(least, over);
    }
    if (!least) continue;
    let name = ""; for (let q = o; q && !name; q = q.parent) name = q.name;
    bad.push({ name, wide: +wide.toFixed(3), over: least, of: p.count, at: o.getWorldPosition(V()).toArray().map((v) => +v.toFixed(2)).join() });
  }
  return bad;
}
