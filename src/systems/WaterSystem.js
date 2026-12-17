import * as THREE from 'three';
import { BASIN_FLOOR } from '../objects/Sink.js';

const DOWN = new THREE.Vector3(0, -1, 0);

/** Aliran air transparan dari keran, percikan, dan riak di dasar wastafel. */
export class WaterSystem {
  constructor(scene, spout, particles) {
    this.spout = spout;
    this.particles = particles;
    this.on = false;
    this.flow = 0;
    this.time = 0;
    this.splashTimer = 0;
    this.raycaster = new THREE.Raycaster();

    const geometry = new THREE.CylinderGeometry(1, 1.25, 1, 14, 1, true);
    geometry.translate(0, -0.5, 0); // pangkalnya di ujung keran
    const layer = (color, opacity, radius) => {
      const m = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false }));
      m.position.copy(spout);
      m.userData.radius = radius;
      m.renderOrder = 4;
      m.visible = false;
      scene.add(m);
      return m;
    };
    this.streams = [layer('#8ED3EA', 0.5, 0.13), layer('#FFFFFF', 0.6, 0.05)];

    this.ripple = new THREE.Mesh(
      new THREE.RingGeometry(0.7, 1, 28),
      new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false }),
    );
    this.ripple.rotation.x = -Math.PI / 2;
    this.ripple.visible = false;
    scene.add(this.ripple);
  }

  set(on) {
    this.on = on;
  }

  stopNow() {
    this.on = false;
    this.flow = 0;
    for (const s of this.streams) s.visible = false;
    this.ripple.visible = false;
  }

  /**
   * @param {THREE.Object3D[]} surfaces permukaan alat makan yang sedang dicuci
   * @returns {THREE.Intersection|null} titik air mengenai alat makan
   */
  update(dt, surfaces) {
    this.time += dt;
    this.flow = THREE.MathUtils.clamp(this.flow + (this.on ? dt : -dt) * 6, 0, 1);
    const visible = this.flow > 0;
    for (const s of this.streams) s.visible = visible;
    this.ripple.visible = visible;
    if (!visible) return null;

    this.raycaster.set(this.spout, DOWN);
    const hit = surfaces.length ? this.raycaster.intersectObjects(surfaces, false)[0] : null;
    const bottom = hit ? hit.point.y : BASIN_FLOOR + 0.05;
    const length = (this.spout.y - bottom) * (this.on ? this.flow : 1);

    for (const s of this.streams) {
      const r = s.userData.radius * (1 + Math.sin(this.time * 34 + s.userData.radius * 90) * 0.08) * (this.on ? 1 : this.flow);
      s.scale.set(r, length, r);
    }

    const k = (this.time * 2.2) % 1;
    this.ripple.position.set(this.spout.x, bottom + 0.03, this.spout.z);
    this.ripple.scale.setScalar(0.18 + k * 0.45);
    this.ripple.material.opacity = 0.7 * (1 - k) * this.flow;

    this.splashTimer -= dt;
    if (this.on && this.splashTimer <= 0) {
      this.splashTimer = 0.035;
      this.particles.splash(new THREE.Vector3(this.spout.x, bottom + 0.04, this.spout.z), hit ? 2 : 1);
    }
    return this.on && this.flow > 0.8 ? hit : null;
  }
}
