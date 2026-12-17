import * as THREE from 'three';
import { COLORS, mat, mesh, box, cylinder, sphere, geo } from './shared.js';

export const HOLE = Object.freeze({ halfW: 2.2, halfD: 1.35 });

/** Meja (dengan lubang wastafel), dinding berubin, dan dekorasi dapur. */
export function createKitchen() {
  const kitchen = new THREE.Group();
  const counter = mat(COLORS.wood);
  const front = mat(COLORS.green);
  const { halfW, halfD } = HOLE;
  const flat = { cast: false };

  // Empat papan mengelilingi lubang wastafel.
  const back = -4.4;
  const fore = 4.4;
  const side = 11;
  const slab = (w, d, x, z) => kitchen.add(box(w, 0.3, d, counter, { position: [x, -0.15, z], ...flat }, 0.04));
  slab(side - halfW, fore - back, -(side + halfW) / 2, (fore + back) / 2);
  slab(side - halfW, fore - back, (side + halfW) / 2, (fore + back) / 2);
  slab(halfW * 2, -halfD - back, 0, (back - halfD) / 2);
  slab(halfW * 2, fore - halfD, 0, (fore + halfD) / 2);

  // Lemari bawah.
  kitchen.add(box(side * 2, 4, 0.3, front, { position: [0, -2.3, fore - 0.3], ...flat }));
  for (let i = -4; i <= 4; i++) {
    kitchen.add(box(2.15, 2.9, 0.16, front, { position: [i * 2.4, -2.1, fore - 0.1], ...flat }, 0.07));
    kitchen.add(box(0.7, 0.16, 0.14, mat(COLORS.cream), { position: [i * 2.4, -1.1, fore + 0.02], ...flat }, 0.07));
  }

  // Dinding dan ubin.
  kitchen.add(box(26, 14, 0.3, mat('#FDF0D5'), { position: [0, 4, back - 0.2], ...flat }, 0.02));
  const tileGeometry = geo('tile', () => box(0.92, 0.92, 0.08, mat(COLORS.white)).geometry);
  const tileColors = ['#E3F3F1', '#D3ECEC', '#EAF7EE', '#FFF3D9'].map((c) => new THREE.Color(c));
  const columns = 20;
  const rows = 3;
  const tiles = new THREE.InstancedMesh(tileGeometry, mat('#ffffff', { shiny: true }), columns * rows);
  const matrix = new THREE.Matrix4();
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < columns; x++) {
      const i = y * columns + x;
      matrix.setPosition((x - (columns - 1) / 2) * 0.97, 0.5 + y * 0.97, back);
      tiles.setMatrixAt(i, matrix);
      tiles.setColorAt(i, tileColors[(x * 3 + y * 5 + (x % 3)) % tileColors.length]);
    }
  }
  tiles.receiveShadow = true;
  kitchen.add(tiles);

  kitchen.add(createWindow([-3.6, 2.35, back + 0.05]));
  kitchen.add(createShelf([3.9, 1.85, back + 0.35]));
  kitchen.add(createPlant([7.4, 0, -2.6]));
  kitchen.add(createUtensils([-0.75, 1.75, back + 0.12]));
  return kitchen;
}

function createWindow(position) {
  const group = new THREE.Group();
  group.position.set(...position);
  group.add(box(3.4, 2.5, 0.16, mat(COLORS.white), { cast: false }));
  group.add(box(3.0, 2.1, 0.06, mat('#BFE6F5'), { position: [0, 0, 0.1], cast: false }, 0.02));
  for (const [x, y, r] of [[-0.8, 0.35, 0.26], [-0.45, 0.45, 0.34], [-0.1, 0.33, 0.24]]) {
    group.add(sphere(r, mat(COLORS.white), { position: [x, y, 0.1], scale: [1, 1, 0.2], cast: false }));
  }
  group.add(sphere(0.34, mat(COLORS.yellow, { emissive: '#7a5a10' }), { position: [0.95, 0.5, 0.1], scale: [1, 1, 0.3], cast: false }));
  group.add(sphere(1.1, mat(COLORS.green), { position: [0.5, -1.25, 0.1], scale: [1.4, 0.65, 0.08], cast: false }));
  group.add(box(0.12, 2.1, 0.1, mat(COLORS.white), { position: [0, 0, 0.16], cast: false }, 0.04));
  group.add(box(3.0, 0.12, 0.1, mat(COLORS.white), { position: [0, -0.1, 0.16], cast: false }, 0.04));
  group.add(box(3.7, 0.2, 0.4, mat(COLORS.woodDark), { position: [0, -1.33, 0.12] }));
  return group;
}

function createShelf(position) {
  const group = new THREE.Group();
  group.position.set(...position);
  group.add(box(3.4, 0.18, 0.7, mat(COLORS.woodDark)));
  const jars = [[-1.2, COLORS.coral, 0.75], [-0.35, COLORS.sky, 0.95], [0.45, COLORS.yellow, 0.65]];
  for (const [x, color, h] of jars) {
    group.add(cylinder(0.28, 0.3, h, mat(color, { shiny: true }), { position: [x, h / 2 + 0.09, 0] }));
    group.add(cylinder(0.2, 0.2, 0.12, mat(COLORS.cream), { position: [x, h + 0.15, 0] }));
  }
  group.add(sphere(0.3, mat(COLORS.green), { position: [1.25, 0.34, 0], scale: [1, 0.8, 1] }));
  return group;
}

function createPlant(position) {
  const group = new THREE.Group();
  group.position.set(...position);
  group.add(cylinder(0.5, 0.36, 0.75, mat(COLORS.coral), { position: [0, 0.38, 0] }, 12));
  group.add(cylinder(0.56, 0.56, 0.14, mat('#f2766c'), { position: [0, 0.76, 0] }, 12));
  const leaf = mat('#7CC29A', { flatShading: true });
  for (const [x, y, z, r] of [[0, 1.3, 0, 0.45], [-0.3, 1.05, 0.1, 0.3], [0.32, 1.12, -0.05, 0.33], [0.05, 1.75, 0, 0.28]]) {
    group.add(mesh(geo(`leaf:${r}`, () => new THREE.IcosahedronGeometry(r, 1)), leaf, { position: [x, y, z] }));
  }
  return group;
}

function createUtensils(position) {
  const group = new THREE.Group();
  group.position.set(...position);
  group.add(cylinder(0.05, 0.05, 2.2, mat(COLORS.metal, { shiny: true }), { position: [0, 0.6, 0], rotation: [0, 0, Math.PI / 2] }, 8));
  const items = [[-0.7, COLORS.coral], [0, COLORS.yellow], [0.7, COLORS.sky]];
  items.forEach(([x, color], i) => {
    group.add(cylinder(0.05, 0.05, 0.8, mat(color), { position: [x, 0.15, 0.03] }, 8));
    if (i === 1) group.add(sphere(0.22, mat(color), { position: [x, -0.33, 0.03], scale: [1, 1, 0.45] }));
    else group.add(box(0.38, 0.45, 0.08, mat(color), { position: [x, -0.37, 0.03] }, 0.04));
  });
  return group;
}
