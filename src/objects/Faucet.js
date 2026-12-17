import * as THREE from 'three';
import { COLORS, mat, mesh, box, cylinder, sphere, hitBox } from './shared.js';

const BASE = new THREE.Vector3(0.95, 0, -1.78);

/** Keran dengan tuas besar berwarna coral. Ketuk untuk menyalakan atau mematikan. */
export function createFaucet() {
  const group = new THREE.Group();
  const chrome = mat('#C9DAE3', { shiny: true });

  group.add(cylinder(0.3, 0.36, 0.34, chrome, { position: [BASE.x, 0.17, BASE.z] }));
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(BASE.x, 0.2, BASE.z),
    new THREE.Vector3(BASE.x, 2.2, BASE.z),
    new THREE.Vector3(BASE.x, 2.95, BASE.z + 0.45),
    new THREE.Vector3(BASE.x, 2.98, -0.45),
    new THREE.Vector3(BASE.x, 2.62, -0.1),
  ]);
  group.add(mesh(new THREE.TubeGeometry(curve, 40, 0.15, 14), chrome));
  group.add(cylinder(0.2, 0.2, 0.24, chrome, { position: [BASE.x, 2.55, -0.1] }));

  // Tuas berada di samping leher keran.
  const lever = new THREE.Group();
  lever.position.set(BASE.x + 0.34, 0.85, BASE.z);
  const coral = mat(COLORS.coral, { shiny: true });
  group.add(cylinder(0.14, 0.14, 0.3, chrome, { position: [BASE.x + 0.2, 0.85, BASE.z], rotation: [0, 0, Math.PI / 2] }));
  lever.add(box(0.2, 0.85, 0.2, coral, { position: [0.1, 0.36, 0] }, 0.1));
  lever.add(sphere(0.27, coral, { position: [0.1, 0.84, 0] }));
  group.add(lever);

  const hit = hitBox(1.5, 1.9, 1.0, [BASE.x + 0.3, 1.1, BASE.z], 'faucet');
  group.add(hit);

  return {
    group,
    hit,
    /** Titik keluarnya air. */
    spout: new THREE.Vector3(BASE.x, 2.45, -0.1),
    /** Titik sorot untuk petunjuk. */
    handle: new THREE.Vector3(BASE.x + 0.44, 1.55, BASE.z),
    open: 0,
    target: 0,
    update(dt) {
      this.open += (this.target - this.open) * Math.min(1, dt * 12);
      lever.rotation.x = this.open * 0.9;
    },
  };
}
