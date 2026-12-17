import * as THREE from 'three';

const dummy = new THREE.Object3D();
const color = new THREE.Color();
const random = (spread) => (Math.random() - 0.5) * spread;

/** Kumpulan partikel berjumlah tetap: satu InstancedMesh per jenis, tanpa alokasi terus-menerus. */
class Pool {
  constructor(scene, geometry, material, capacity, { gravity = 0, spin = 0, pop = false } = {}) {
    this.mesh = new THREE.InstancedMesh(geometry, material, capacity);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 5;
    this.gravity = gravity;
    this.spin = spin;
    this.pop = pop;
    this.next = 0;
    this.items = Array.from({ length: capacity }, () => ({
      position: new THREE.Vector3(), velocity: new THREE.Vector3(), age: 1, life: 0, size: 0, turn: 0,
    }));
    dummy.scale.setScalar(0);
    dummy.updateMatrix();
    for (let i = 0; i < capacity; i++) {
      this.mesh.setMatrixAt(i, dummy.matrix);
      this.mesh.setColorAt(i, color.set('#ffffff'));
    }
    scene.add(this.mesh);
  }

  emit(position, velocity, life, size, tint) {
    const i = this.next;
    this.next = (i + 1) % this.items.length;
    const p = this.items[i];
    p.position.copy(position);
    p.velocity.copy(velocity);
    p.age = 0;
    p.life = life;
    p.size = size;
    p.turn = Math.random() * 6.3;
    if (tint) {
      this.mesh.setColorAt(i, color.set(tint));
      this.mesh.instanceColor.needsUpdate = true;
    }
  }

  clear() {
    for (const p of this.items) p.life = p.age - 1;
    this.update(0, true);
  }

  update(dt, force = false) {
    let dirty = force;
    this.items.forEach((p, i) => {
      if (p.age > p.life) return;
      dirty = true;
      p.age += dt;
      p.velocity.y -= this.gravity * dt;
      p.position.addScaledVector(p.velocity, dt);
      const k = p.life > 0 ? p.age / p.life : 2;
      let scale = 0;
      if (k < 1) {
        const grow = Math.min(1, k * 6);
        const fade = this.pop ? (k > 0.85 ? 1.45 : 1) : 1 - Math.max(0, k - 0.65) / 0.35;
        scale = p.size * grow * fade;
      }
      dummy.position.copy(p.position);
      dummy.rotation.set(this.spin ? p.turn + p.age * this.spin : 0, this.spin ? p.age * this.spin * 0.7 : 0, p.turn * (this.spin ? 1 : 0));
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      this.mesh.setMatrixAt(i, dummy.matrix);
    });
    if (dirty) this.mesh.instanceMatrix.needsUpdate = true;
  }
}

function starGeometry() {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.45 : 1;
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    shape[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
  }
  return new THREE.ShapeGeometry(shape);
}

export class ParticleSystem {
  constructor(scene, lowPower) {
    const count = (n) => Math.round(n * (lowPower ? 0.55 : 1));
    const ball = new THREE.SphereGeometry(1, 8, 6);
    const basic = (opacity) => new THREE.MeshBasicMaterial({ transparent: true, opacity, depthWrite: false });
    this.bubbles = new Pool(scene, ball, basic(0.65), count(60), { gravity: -0.5, pop: true });
    this.drops = new Pool(scene, ball, basic(0.8), count(70), { gravity: 9 });
    this.confetti = new Pool(scene, new THREE.PlaneGeometry(1, 0.6), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), count(150), { gravity: 3.2, spin: 5 });
    this.stars = new Pool(scene, starGeometry(), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, depthTest: false }), count(40), { gravity: 0.3 });
    this.pools = [this.bubbles, this.drops, this.confetti, this.stars];
  }

  bubble(at, amount = 1, spread = 0.3) {
    for (let i = 0; i < amount; i++) {
      this.bubbles.emit(
        at.clone().add(new THREE.Vector3(random(spread), random(spread) * 0.5, random(spread))),
        new THREE.Vector3(random(0.5), 0.25 + Math.random() * 0.55, random(0.4)),
        0.5 + Math.random() * 0.8,
        0.035 + Math.random() * 0.075,
        Math.random() < 0.5 ? '#ffffff' : '#d9f4fb',
      );
    }
  }

  splash(at, amount = 1) {
    for (let i = 0; i < amount; i++) {
      this.drops.emit(at, new THREE.Vector3(random(2.4), 0.8 + Math.random() * 1.4, random(2.4)), 0.3 + Math.random() * 0.25, 0.025 + Math.random() * 0.03, '#a9e0f2');
    }
  }

  sparkle(at, amount = 12, radius = 1) {
    for (let i = 0; i < amount; i++) {
      const offset = new THREE.Vector3(random(radius * 2), random(radius) + 0.2, random(radius));
      this.stars.emit(at.clone().add(offset), new THREE.Vector3(offset.x * 0.5, 0.5 + Math.random(), 0.2), 0.7 + Math.random() * 0.6, 0.1 + Math.random() * 0.13, Math.random() < 0.7 ? '#FFC43D' : '#FF8A80');
    }
  }

  celebrate() {
    const tints = ['#FF8A80', '#FFD166', '#B7E4C7', '#A8DADC', '#C9B6F2'];
    const total = this.confetti.items.length;
    for (let i = 0; i < total; i++) {
      this.confetti.emit(
        new THREE.Vector3(random(10), 3.5 + Math.random() * 3, random(4)),
        new THREE.Vector3(random(2), Math.random() * 1.5, random(1.5)),
        2.2 + Math.random() * 1.6,
        0.14 + Math.random() * 0.12,
        tints[i % tints.length],
      );
    }
  }

  clear() {
    for (const pool of this.pools) pool.clear();
  }

  update(dt) {
    for (const pool of this.pools) pool.update(dt);
  }
}
