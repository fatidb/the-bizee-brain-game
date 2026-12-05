// Finds floating parts: every visible mesh must touch the chest through a chain of touching meshes.
// Used by the playthrough test after every step. Returns a list of descriptions (empty = all good).
module.exports = (p) => p.evaluate(async () => {
  const THREE = await import('/vendor/three/three.module.min.js');
  const box = __bb.box; const q0 = box.quaternion.clone(), p0 = box.position.clone();
  box.quaternion.identity(); box.position.set(0, 0, 0); box.updateMatrixWorld(true); // measure square to the chest
  const meshes = [];
  box.traverse((o) => {
    if (!o.isMesh || o.material?.colorWrite === false) return; // touch targets are invisible
    for (let q = o; q; q = q.parent) if (!q.visible) return;
    if (o.material?.type === 'PointsMaterial' || o.isSprite) return;
    if (o.geometry.type === 'IcosahedronGeometry') return; // the treasure floats on purpose
    meshes.push({ o, bb: new THREE.Box3().setFromObject(o).expandByScalar(0.002) });
  });
  const n = meshes.length; const seen = new Array(n).fill(false); const queue = [];
  // the four walls are the ground truth
  meshes.forEach((m, i) => { if (m.o.parent?.parent === box && m.o.geometry.type === 'BoxGeometry' && m.o.parent.children.length > 20 && i < 6) { seen[i] = true; queue.push(i); } });
  if (!queue.length) { seen[0] = true; queue.push(0); }
  while (queue.length) { const i = queue.pop(); for (let j = 0; j < n; j++) if (!seen[j] && meshes[i].bb.intersectsBox(meshes[j].bb)) { seen[j] = true; queue.push(j); } }
  const loc = new THREE.Vector3();
  const out = meshes.filter((m, i) => !seen[i]).map((m) => { box.worldToLocal(m.o.getWorldPosition(loc)); const s = m.bb.getSize(new THREE.Vector3()); return `${m.o.geometry.type} at (${loc.x.toFixed(2)}, ${loc.y.toFixed(2)}, ${loc.z.toFixed(2)}) size ${s.x.toFixed(2)}x${s.y.toFixed(2)}x${s.z.toFixed(2)}`; });
  box.quaternion.copy(q0); box.position.copy(p0); box.updateMatrixWorld(true);
  return out;
});
