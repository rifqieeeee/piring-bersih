import * as THREE from 'three';
import { mat, mesh, box, geo, hitBox } from './shared.js';

const FOAM_CAPACITY = 80;
const STAIN_COLORS = ['#B8432F', '#7A4A2A', '#D98C1F', '#6E8B2F', '#8E3B5C'];
const RIM_COLORS = { plate: ['#A8DADC', '#FF8A80', '#B7E4C7', '#FFD166'], bowl: ['#FF8A80', '#A8DADC', '#FFD166'] };

const lathe = (key, points, segments = 40) =>
  geo(key, () => new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), segments));

/** Tinggi permukaan atas sebuah profil pada jarak r dari pusat. */
function profileHeight(profile, r) {
  for (let i = 1; i < profile.length; i++) {
    const [r0, y0] = profile[i - 1];
    const [r1, y1] = profile[i];
    if (r <= r1) return y0 + ((y1 - y0) * (r - r0)) / (r1 - r0 || 1);
  }
  return profile[profile.length - 1][1];
}

/*
 * Setiap jenis alat makan menyediakan:
 * - surface(a, b): titik lokal pada permukaan yang dicuci (+ normalnya),
 *   dipakai untuk menempelkan noda secara presisi;
 * - randomSpot(): posisi acak (a, b) yang pasti terlihat dan bisa digosok.
 */
const TYPES = {
  plate: {
    label: 'piring', radius: 1.05, height: 0.23, washScale: 1.2, restScale: 0.82, stack: 0.13, stainSize: 0.2,
    top: [[0, 0.07], [0.62, 0.07], [0.72, 0.09], [0.98, 0.222], [1.05, 0.23]],
    build(body, color) {
      const points = [[0, 0], [0.6, 0], [0.68, 0.03], [1.0, 0.16], [1.05, 0.2], [1.03, 0.23], [0.98, 0.222], [0.72, 0.09], [0.62, 0.07], [0, 0.07]];
      const main = mesh(lathe('plate', points, 48), mat('#FFFFFF', { shiny: true, emissive: '#2a2a2a' }));
      body.add(main);
      body.add(mesh(geo('plateRim', () => new THREE.TorusGeometry(1.015, 0.035, 8, 56)), mat(color, { shiny: true }), { position: [0, 0.22, 0], rotation: [Math.PI / 2, 0, 0] }));
      body.add(mesh(geo('plateRing', () => new THREE.TorusGeometry(0.66, 0.014, 6, 48)), mat(color), { position: [0, 0.078, 0], rotation: [Math.PI / 2, 0, 0], cast: false }));
      return [main];
    },
    randomSpot() {
      const r = 0.12 + Math.random() * 0.68;
      const t = Math.random() * Math.PI * 2;
      return [Math.cos(t) * r, Math.sin(t) * r];
    },
    surface(x, z) {
      const r = Math.hypot(x, z);
      return { position: new THREE.Vector3(x, profileHeight(this.top, r), z), normal: new THREE.Vector3(0, 1, 0) };
    },
  },

  bowl: {
    label: 'mangkuk', radius: 0.86, height: 0.62, washScale: 1.38, restScale: 0.72, stack: 0.24, stainSize: 0.17,
    top: [[0, 0.11], [0.34, 0.13], [0.56, 0.22], [0.72, 0.38], [0.8, 0.6], [0.86, 0.62]],
    build(body, color) {
      const outer = [[0, 0], [0.35, 0], [0.42, 0.04], [0.62, 0.16], [0.78, 0.34], [0.86, 0.58], [0.84, 0.62]];
      const inner = [[0.84, 0.62], [0.8, 0.6], [0.72, 0.38], [0.56, 0.22], [0.34, 0.13], [0, 0.11]];
      const outside = mesh(lathe('bowlOut', outer), mat(color, { shiny: true }));
      const inside = mesh(lathe('bowlIn', inner), mat('#FFFFFF', { shiny: true, emissive: '#262626' }));
      body.add(outside, inside);
      body.add(mesh(geo('bowlRim', () => new THREE.TorusGeometry(0.832, 0.03, 8, 48)), mat('#FFFFFF', { shiny: true }), { position: [0, 0.615, 0], rotation: [Math.PI / 2, 0, 0] }));
      return [inside, outside];
    },
    randomSpot() {
      const r = 0.08 + Math.random() * 0.5;
      const t = Math.random() * Math.PI * 2;
      return [Math.cos(t) * r, Math.sin(t) * r];
    },
    surface(x, z) {
      const r = Math.hypot(x, z);
      const y = profileHeight(this.top, r);
      const slope = (profileHeight(this.top, r + 0.02) - y) / 0.02;
      const normal = new THREE.Vector3(r ? (-slope * x) / r : 0, 1, r ? (-slope * z) / r : 0).normalize();
      return { position: new THREE.Vector3(x, y, z), normal };
    },
  },

  glass: {
    label: 'gelas', radius: 0.55, height: 1.3, washScale: 1.6, restScale: 0.8, stack: 0, stainSize: 0.14,
    build(body) {
      const outer = [[0, 0], [0.4, 0], [0.43, 0.05], [0.54, 1.27], [0.52, 1.3], [0.49, 1.27], [0.39, 0.12], [0, 0.12]];
      const main = mesh(lathe('glass', outer, 32), mat('#BFE9F2', { shiny: true, transparent: true, opacity: 0.72, side: THREE.DoubleSide }));
      main.renderOrder = 1;
      body.add(main);
      body.add(mesh(geo('glassRim', () => new THREE.TorusGeometry(0.525, 0.024, 6, 36)), mat('#7CC6D6', { shiny: true }), { position: [0, 1.285, 0], rotation: [Math.PI / 2, 0, 0] }));
      return [main];
    },
    randomSpot() {
      const angle = (Math.random() - 0.5) * 1.6;
      return [angle * 0.5, 0.25 + Math.random() * 0.8];
    },
    surface(a, y) {
      const angle = a / 0.5;
      const radius = 0.43 + ((y - 0.05) / 1.22) * 0.11 + 0.004;
      return {
        position: new THREE.Vector3(Math.sin(angle) * radius, y, Math.cos(angle) * radius),
        normal: new THREE.Vector3(Math.sin(angle), 0, Math.cos(angle)),
      };
    },
  },

  spoon: {
    label: 'sendok', radius: 0.95, height: 0.2, washScale: 1.75, restScale: 0.8, stack: 0.1, stainSize: 0.11,
    build(body) {
      const steel = mat('#CFDDE6', { shiny: true, emissive: '#222a2e', side: THREE.DoubleSide });
      const bowlGeometry = geo('spoonBowl', () => {
        const g = new THREE.CircleGeometry(1, 32, 0, Math.PI * 2);
        const rings = new THREE.RingGeometry(0, 1, 32, 6);
        g.dispose();
        const p = rings.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const u = p.getX(i);
          const v = p.getY(i);
          p.setXYZ(i, u * 0.46, 0.04 + 0.13 * (u * u + v * v), -v * 0.34);
        }
        rings.computeVertexNormals();
        return rings;
      });
      const bowl = mesh(bowlGeometry, steel, { position: [-0.45, 0, 0] });
      const rim = mesh(geo('spoonRim', () => new THREE.TorusGeometry(1, 0.06, 6, 40)), steel, {
        position: [-0.45, 0.17, 0], rotation: [Math.PI / 2, 0, 0], scale: [0.46, 0.34, 0.5],
      });
      const neck = box(0.4, 0.09, 0.17, steel, { position: [0.14, 0.11, 0] }, 0.045);
      const handle = box(0.72, 0.12, 0.3, steel, { position: [0.62, 0.11, 0] }, 0.06);
      body.add(bowl, rim, neck, handle);
      // Bidang sentuh sedikit lebih lebar karena sendok kecil.
      const pad = hitBox(2.1, 0.04, 0.95, [0.03, 0.12, 0], 'dish');
      body.add(pad);
      return [pad];
    },
    randomSpot() {
      if (Math.random() < 0.65) {
        const r = Math.sqrt(Math.random()) * 0.68;
        const t = Math.random() * Math.PI * 2;
        return [-0.45 + Math.cos(t) * r * 0.46, Math.sin(t) * r * 0.34];
      }
      return [0.4 + Math.random() * 0.45, (Math.random() - 0.5) * 0.08];
    },
    surface(x, z) {
      const u = (x + 0.45) / 0.46;
      const v = z / 0.34;
      const inBowl = u * u + v * v <= 1.05;
      const y = inBowl ? 0.045 + 0.13 * (u * u + v * v) : 0.173;
      return { position: new THREE.Vector3(x, y, z), normal: new THREE.Vector3(0, 1, 0) };
    },
  },
};

/** Gumpalan noda tak beraturan yang mengikuti lengkung permukaan. */
function stainGeometry(type, a, b, size) {
  const segments = 18;
  const rings = 3;
  const wobble = Array.from({ length: segments }, () => 0.7 + Math.random() * 0.55);
  const positions = [];
  const normals = [];
  const indices = [];
  const push = (pa, pb) => {
    const { position, normal } = type.surface(pa, pb);
    position.addScaledVector(normal, 0.014);
    positions.push(position.x, position.y, position.z);
    normals.push(normal.x, normal.y, normal.z);
  };
  push(a, b);
  for (let ring = 1; ring <= rings; ring++) {
    for (let s = 0; s < segments; s++) {
      const angle = (s / segments) * Math.PI * 2;
      const r = (size * wobble[s] * ring) / rings;
      push(a + Math.cos(angle) * r, b + Math.sin(angle) * r);
    }
  }
  const at = (ring, s) => 1 + (ring - 1) * segments + (s % segments);
  for (let s = 0; s < segments; s++) {
    indices.push(0, at(1, s), at(1, s + 1));
    for (let ring = 1; ring < rings; ring++) {
      indices.push(at(ring, s), at(ring + 1, s), at(ring + 1, s + 1));
      indices.push(at(ring, s), at(ring + 1, s + 1), at(ring, s + 1));
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setIndex(indices);
  return geometry;
}

const foamMaterial = new THREE.MeshLambertMaterial({ color: '#d3eef8', emissive: '#55707c', transparent: true, opacity: 0.93 });
const foamGeometry = new THREE.SphereGeometry(1, 10, 8);
const dummy = new THREE.Object3D();

export class Dish {
  /** @param {'plate'|'bowl'|'glass'|'spoon'} kind */
  constructor(kind, { stainCount, effort, index }) {
    this.kind = kind;
    this.type = TYPES[kind];
    this.group = new THREE.Group();
    this.group.rotation.order = 'YXZ';
    this.body = new THREE.Group();
    this.body.position.y = -this.type.height / 2;
    this.group.add(this.body);

    const palette = RIM_COLORS[kind] || ['#A8DADC'];
    this.surfaces = this.type.build(this.body, palette[index % palette.length]);
    for (const s of this.surfaces) {
      s.userData.kind = 'dish';
      s.userData.dish = this;
    }

    // Area ketuk saat masih di tumpukan.
    const d = this.type.radius * 2;
    this.pickBox = hitBox(d, Math.max(this.type.height, 0.45), kind === 'spoon' ? 0.9 : d, [0, this.type.height / 2, 0], 'dirtyDish');
    this.pickBox.userData.dish = this;
    this.body.add(this.pickBox);

    this.effort = effort;
    this.stains = this.#createStains(stainCount);

    this.foam = [];
    this.foamMesh = new THREE.InstancedMesh(foamGeometry, foamMaterial, FOAM_CAPACITY);
    this.foamMesh.count = 0;
    this.foamMesh.frustumCulled = false;
    this.foamMesh.renderOrder = 3;
    this.body.add(this.foamMesh);
  }

  get label() {
    return this.type.label;
  }

  #createStains(count) {
    const spots = [];
    const size = this.type.stainSize;
    for (let i = 0; i < count; i++) {
      // Cari titik yang paling berjauhan dari noda lain.
      let best = null;
      let bestDistance = -1;
      for (let attempt = 0; attempt < 14; attempt++) {
        const spot = this.type.randomSpot();
        const nearest = spots.reduce((min, s) => Math.min(min, Math.hypot(s[0] - spot[0], s[1] - spot[1])), 9);
        if (nearest > bestDistance) {
          best = spot;
          bestDistance = nearest;
        }
      }
      spots.push(best);
    }
    const offset = Math.floor(Math.random() * STAIN_COLORS.length);
    return spots.map(([a, b], i) => {
      const radius = size * (0.85 + Math.random() * 0.35);
      const material = new THREE.MeshLambertMaterial({
        color: STAIN_COLORS[(offset + i) % STAIN_COLORS.length],
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      });
      const stain = mesh(stainGeometry(this.type, a, b, radius), material, { cast: false });
      stain.renderOrder = 2;
      this.body.add(stain);
      return { mesh: stain, center: this.type.surface(a, b).position, radius, dirt: 1 };
    });
  }

  get dirtLeft() {
    return this.stains.length ? this.stains.reduce((sum, s) => sum + s.dirt, 0) / this.stains.length : 0;
  }

  addFoam(local, spread = 0.12, force = false) {
    if (this.foam.length >= FOAM_CAPACITY) return false;
    const position = local.clone();
    position.x += (Math.random() - 0.5) * spread;
    position.y += 0.02 + Math.random() * 0.04;
    position.z += (Math.random() - 0.5) * spread;
    if (!force && this.foam.some((f) => f.position.distanceToSquared(position) < 0.011)) return false;
    this.foam.push({ position, size: 0.06 + Math.random() * 0.065, amount: 1 });
    this.refreshFoam();
    return true;
  }

  get foamLeft() {
    return this.foam.length ? this.foam.reduce((sum, f) => sum + f.amount, 0) / this.foam.length : 0;
  }

  refreshFoam() {
    this.foam.forEach((f, i) => {
      dummy.position.copy(f.position);
      dummy.scale.setScalar(f.amount > 0 ? f.size * (0.4 + 0.6 * f.amount) : 0);
      dummy.updateMatrix();
      this.foamMesh.setMatrixAt(i, dummy.matrix);
    });
    this.foamMesh.count = this.foam.length;
    this.foamMesh.instanceMatrix.needsUpdate = true;
  }

  dispose() {
    for (const stain of this.stains) {
      stain.mesh.geometry.dispose();
      stain.mesh.material.dispose();
    }
    this.foamMesh.dispose();
    this.group.removeFromParent();
  }
}
