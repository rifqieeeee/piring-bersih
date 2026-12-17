import * as THREE from 'three';

const MAX_PIXEL_RATIO = 2;

/** Renderer, kamera, cahaya, dan penyesuaian kamera ke ukuran layar. */
export class Stage {
  constructor(canvas) {
    this.canvas = canvas;
    this.lowPower = (navigator.hardwareConcurrency || 8) <= 4;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.pixelRatio = Math.min(window.devicePixelRatio || 1, this.lowPower ? 1.5 : MAX_PIXEL_RATIO);
    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#FFF8E7');
    this.camera = new THREE.PerspectiveCamera(32, 1, 0.5, 200);

    this.scene.add(new THREE.HemisphereLight('#fffaf0', '#b9d3d0', 1.9));
    const sun = new THREE.DirectionalLight('#fff1dc', 1.5);
    sun.position.set(-5, 11, 7);
    sun.castShadow = true;
    sun.shadow.mapSize.setScalar(this.lowPower ? 512 : 1024);
    sun.shadow.radius = 4;
    sun.shadow.bias = -0.0008;
    sun.shadow.normalBias = 0.03;
    Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 32 });
    this.scene.add(sun);
    this.sun = sun;

    this.slowFrames = 0;
    this.downgraded = false;
  }

  /**
   * Atur jarak kamera agar semua titik penting masuk ke area aman
   * (layar dikurangi ruang yang dipakai antarmuka).
   */
  fit(points, insets, elevation) {
    const width = window.innerWidth;
    const height = window.innerHeight;
    this.renderer.setSize(width, height, false);
    const camera = this.camera;
    camera.aspect = width / height;
    camera.clearViewOffset();
    camera.updateProjectionMatrix();

    const center = new THREE.Box3().setFromPoints(points).getCenter(new THREE.Vector3());
    const direction = new THREE.Vector3(0, Math.sin(elevation), Math.cos(elevation));
    const safeW = Math.max(width - insets.left - insets.right, 100);
    const safeH = Math.max(height - insets.top - insets.bottom, 100);
    const projected = new THREE.Vector3();

    const measure = (distance) => {
      camera.position.copy(center).addScaledVector(direction, distance);
      camera.lookAt(center);
      camera.updateMatrixWorld();
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      for (const point of points) {
        projected.copy(point).project(camera);
        const x = ((projected.x + 1) / 2) * width;
        const y = ((1 - projected.y) / 2) * height;
        minX = Math.min(minX, x);
        maxX = Math.max(maxX, x);
        minY = Math.min(minY, y);
        maxY = Math.max(maxY, y);
      }
      return { minX, maxX, minY, maxY };
    };

    let near = 6;
    let far = 90;
    for (let i = 0; i < 24; i++) {
      const mid = (near + far) / 2;
      const box = measure(mid);
      if (box.maxX - box.minX <= safeW && box.maxY - box.minY <= safeH) far = mid;
      else near = mid;
    }
    const box = measure(far);
    const offsetX = (box.minX + box.maxX) / 2 - (insets.left + safeW / 2);
    const offsetY = (box.minY + box.maxY) / 2 - (insets.top + safeH / 2);
    camera.setViewOffset(width, height, offsetX, offsetY, width, height);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }

  /** Turunkan kualitas sekali saja bila perangkat terus-menerus kewalahan. */
  watchPerformance(dt) {
    if (this.downgraded) return;
    this.slowFrames = dt > 1 / 28 ? this.slowFrames + 1 : Math.max(0, this.slowFrames - 2);
    if (this.slowFrames < 90) return;
    this.downgraded = true;
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.sun.castShadow = false;
  }

  /** Posisi titik dunia dalam piksel layar. */
  toScreen(world) {
    const p = world.clone().project(this.camera);
    return { x: ((p.x + 1) / 2) * window.innerWidth, y: ((1 - p.y) / 2) * window.innerHeight };
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }
}
