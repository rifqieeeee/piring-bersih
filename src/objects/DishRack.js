import * as THREE from 'three';
import { COLORS, mat, box, cylinder, hitBox } from './shared.js';

/*
 * Tempat tiap jenis alat makan di rak (posisi lokal pusat benda + rotasi).
 * Jumlahnya cukup untuk level terbesar.
 */
const SLOTS = {
  plate: [-0.72, 0.02, 0.76].map((x) => ({ position: [x, 0.95, -0.55], rotation: [1.3, 0.62, 0] })),
  bowl: [-0.72, 0.18].map((x) => ({ position: [x, 0.46, 0.55], rotation: [Math.PI, 0, 0] })),
  glass: [0.12, 0.8].map((z) => ({ position: [1.02, 0.66, z], rotation: [Math.PI, 0, 0] })),
  spoon: [{ position: [1.12, 0.86, -0.72], rotation: [0, 0, -Math.PI / 2 - 0.12] }],
};

export function createDishRack() {
  const group = new THREE.Group();
  const frame = mat(COLORS.sky, { shiny: true });
  const tray = mat('#8FCBCE');

  group.add(box(2.95, 0.16, 2.35, tray, { position: [0, 0.08, 0] }, 0.07));
  group.add(box(2.6, 0.04, 2.0, mat('#CDEBEC'), { position: [0, 0.17, 0], cast: false }, 0.02));
  for (const x of [-1.38, 1.38]) {
    for (const z of [-1.08, 1.08]) group.add(cylinder(0.07, 0.07, 0.6, frame, { position: [x, 0.4, z] }, 10));
    group.add(box(0.12, 0.1, 2.28, frame, { position: [x, 0.7, 0] }, 0.05));
  }
  for (const z of [-1.08, 1.08]) group.add(box(2.86, 0.1, 0.12, frame, { position: [0, 0.7, z] }, 0.05));
  // Sekat piring.
  for (const x of [-1.1, -0.36, 0.39, 1.13]) {
    group.add(cylinder(0.04, 0.04, 0.55, frame, { position: [x, 0.42, -0.62] }, 8));
  }
  // Wadah sendok.
  const cup = cylinder(0.27, 0.22, 0.55, mat(COLORS.yellow), { position: [1.12, 0.42, -0.72] });
  group.add(cup);

  const hit = hitBox(3.2, 1.6, 2.6, [0, 0.8, 0], 'rack');
  group.add(hit);

  const used = {};
  return {
    group,
    hit,
    /** Posisi dunia dan rotasi untuk alat makan berikutnya. */
    takeSlot(kind) {
      const list = SLOTS[kind];
      const i = used[kind] || 0;
      used[kind] = i + 1;
      return list[i % list.length];
    },
    reset() {
      for (const key of Object.keys(used)) delete used[key];
    },
    center: () => group.position.clone().add(new THREE.Vector3(0, 0.7, 0)),
  };
}
