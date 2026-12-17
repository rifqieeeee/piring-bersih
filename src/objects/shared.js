import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const COLORS = Object.freeze({
  cream: '#FFF8E7',
  sky: '#A8DADC',
  green: '#B7E4C7',
  yellow: '#FFD166',
  coral: '#FF8A80',
  dark: '#344054',
  white: '#FFFFFF',
  wood: '#E7B98A',
  woodDark: '#C9966A',
  metal: '#C5D4DC',
});

const materials = new Map();
const geometries = new Map();

/** Material dipakai ulang berdasarkan warna dan opsi. */
export function mat(color, options = {}) {
  const key = color + JSON.stringify(options);
  if (!materials.has(key)) {
    const { shiny, ...rest } = options;
    const material = shiny
      ? new THREE.MeshPhongMaterial({ color, shininess: 55, specular: '#6b6b6b', ...rest })
      : new THREE.MeshLambertMaterial({ color, ...rest });
    materials.set(key, material);
  }
  return materials.get(key);
}

export function geo(key, factory) {
  if (!geometries.has(key)) geometries.set(key, factory());
  return geometries.get(key);
}

export function mesh(geometry, material, { position, rotation, scale, cast = true, receive = true } = {}) {
  const m = new THREE.Mesh(geometry, material);
  if (position) m.position.set(...position);
  if (rotation) m.rotation.set(...rotation);
  if (scale) m.scale.set(...(Array.isArray(scale) ? scale : [scale, scale, scale]));
  m.castShadow = cast;
  m.receiveShadow = receive;
  return m;
}

export function box(w, h, d, material, options = {}, radius = 0.08) {
  const r = Math.min(radius, w / 2, h / 2, d / 2) * 0.999;
  const geometry = geo(`box:${w},${h},${d},${r}`, () => new RoundedBoxGeometry(w, h, d, 3, r));
  return mesh(geometry, material, options);
}

export function cylinder(top, bottom, height, material, options = {}, segments = 24) {
  const geometry = geo(`cyl:${top},${bottom},${height},${segments}`, () =>
    new THREE.CylinderGeometry(top, bottom, height, segments));
  return mesh(geometry, material, options);
}

export function sphere(radius, material, options = {}, segments = 18) {
  const geometry = geo(`sph:${radius},${segments}`, () =>
    new THREE.SphereGeometry(radius, segments, Math.max(8, segments - 4)));
  return mesh(geometry, material, options);
}

const invisible = new THREE.MeshBasicMaterial({ visible: false });

/** Area sentuh tak terlihat yang lebih besar dari bendanya, agar mudah diketuk anak. */
export function hitBox(w, h, d, position, kind) {
  const m = new THREE.Mesh(geo(`hit:${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d)), invisible);
  m.position.set(...position);
  m.userData.kind = kind;
  return m;
}
