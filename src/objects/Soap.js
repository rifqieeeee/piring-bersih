import * as THREE from 'three';
import { COLORS, mat, mesh, box, cylinder, sphere, hitBox, geo } from './shared.js';

/** Botol sabun cuci piring yang mengempis saat ditekan. */
export function createSoap() {
  const group = new THREE.Group();
  const body = new THREE.Group();
  const green = mat('#8FD6AE', { shiny: true });
  const profile = [[0, 0], [0.4, 0], [0.46, 0.08], [0.44, 0.45], [0.38, 0.75], [0.45, 1.05], [0.4, 1.22], [0.18, 1.36], [0.17, 1.45], [0, 1.45]];
  body.add(mesh(geo('soapBody', () => new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), 24)), green));
  body.add(cylinder(0.2, 0.2, 0.18, mat(COLORS.coral), { position: [0, 1.52, 0] }));
  body.add(cylinder(0.07, 0.07, 0.24, mat(COLORS.cream), { position: [0, 1.7, 0] }, 10));
  body.add(box(0.55, 0.16, 0.2, mat(COLORS.coral), { position: [-0.16, 1.84, 0] }, 0.07));
  // Label bergambar tetesan.
  body.add(cylinder(0.27, 0.27, 0.05, mat(COLORS.cream), { position: [0, 0.48, 0.42], rotation: [Math.PI / 2, 0, 0] }));
  body.add(sphere(0.11, mat('#6FC3D6'), { position: [0, 0.43, 0.45], scale: [1, 1, 0.4] }));
  body.add(mesh(geo('dropTip', () => new THREE.ConeGeometry(0.094, 0.18, 14)), mat('#6FC3D6'), { position: [0, 0.56, 0.45], scale: [1, 1, 0.4] }));
  group.add(body);

  const hit = hitBox(1.2, 2.2, 1.2, [0, 1.05, 0], 'soap');
  group.add(hit);

  return {
    group,
    hit,
    nozzle: new THREE.Vector3(-0.45, 1.8, 0),
    squeeze(tweens) {
      tweens.add(0.7, (_, k) => {
        const s = Math.sin(Math.PI * Math.min(1, k * 1.4));
        body.scale.set(1 + 0.16 * s, 1 - 0.14 * s, 1 + 0.16 * s);
      }, () => body.scale.set(1, 1, 1));
    },
  };
}
