import * as THREE from 'three';
import { COLORS, mat, box, cylinder } from './shared.js';
import { HOLE } from './Kitchen.js';

export const BASIN_FLOOR = -0.85;

export function createSink() {
  const sink = new THREE.Group();
  const { halfW, halfD } = HOLE;
  const steel = mat('#D6E4EA', { shiny: true });
  const inner = mat('#BFD3DC', { shiny: true });
  const depth = -BASIN_FLOOR;

  sink.add(box(halfW * 2, 0.12, halfD * 2, inner, { position: [0, BASIN_FLOOR - 0.06, 0], cast: false }, 0.02));
  for (const s of [-1, 1]) {
    sink.add(box(0.12, depth, halfD * 2, inner, { position: [s * (halfW - 0.06), -depth / 2, 0], cast: false }, 0.02));
    sink.add(box(halfW * 2, depth, 0.12, inner, { position: [0, -depth / 2, s * (halfD - 0.06)], cast: false }, 0.02));
    // Bibir wastafel.
    sink.add(box(0.3, 0.16, halfD * 2 + 0.3, steel, { position: [s * (halfW + 0.03), 0.04, 0] }, 0.08));
    sink.add(box(halfW * 2 + 0.36, 0.16, 0.3, steel, { position: [0, 0.04, s * (halfD + 0.03)] }, 0.08));
  }
  sink.add(cylinder(0.3, 0.3, 0.04, mat(COLORS.metal, { shiny: true }), { position: [0.95, BASIN_FLOOR + 0.02, -0.1], cast: false }));
  sink.add(cylinder(0.17, 0.17, 0.05, mat('#7f98a5'), { position: [0.95, BASIN_FLOOR + 0.03, -0.1], cast: false }));
  return sink;
}
