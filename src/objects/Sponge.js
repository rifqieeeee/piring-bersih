import * as THREE from 'three';
import { COLORS, mat, box, sphere, mesh, geo, cylinder } from './shared.js';

/** "Si Spons": spons kuning berwajah. Alas bawahnya ada di y = 0. */
export function createSponge() {
  const group = new THREE.Group();
  const body = new THREE.Group();
  body.add(box(0.8, 0.13, 0.56, mat('#5DB58A'), { position: [0, 0.065, 0] }, 0.05));
  body.add(box(0.8, 0.28, 0.56, mat(COLORS.yellow), { position: [0, 0.27, 0] }, 0.11));
  const ink = mat(COLORS.dark);
  for (const x of [-0.13, 0.13]) body.add(sphere(0.045, ink, { position: [x, 0.31, 0.28], cast: false }, 10));
  body.add(mesh(geo('smile', () => new THREE.TorusGeometry(0.075, 0.017, 6, 14, Math.PI)), ink, {
    position: [0, 0.25, 0.285], rotation: [0, 0, Math.PI], cast: false,
  }));
  for (const x of [-0.25, 0.25]) body.add(sphere(0.045, mat(COLORS.coral), { position: [x, 0.23, 0.275], scale: [1, 0.7, 0.4], cast: false }, 10));
  group.add(body);

  const foam = new THREE.Group();
  const bubble = mat(COLORS.white, { emissive: '#8aa0a8', transparent: true, opacity: 0.92 });
  for (const [x, z, r] of [[-0.24, -0.1, 0.13], [0, -0.14, 0.17], [0.25, -0.08, 0.12], [-0.08, 0.06, 0.1], [0.15, 0.1, 0.09]]) {
    foam.add(sphere(r, bubble, { position: [x, 0.43, z], cast: false }, 12));
  }
  foam.visible = false;
  group.add(foam);

  // Tatakan spons.
  const dish = new THREE.Group();
  dish.add(cylinder(0.62, 0.55, 0.1, mat(COLORS.sky), { position: [0, 0.05, 0] }));

  return {
    group,
    foam,
    holder: dish,
    wobble(amount) {
      body.rotation.z = Math.sin(performance.now() / 45) * amount;
    },
  };
}
