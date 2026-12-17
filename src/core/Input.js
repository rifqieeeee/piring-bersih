import * as THREE from 'three';

/** Pointer Events (mouse, sentuh, stylus) + Raycaster. Hanya satu jari yang dilayani. */
export class Input {
  constructor(canvas, camera) {
    this.camera = camera;
    this.raycaster = new THREE.Raycaster();
    this.ndc = new THREE.Vector2();
    this.activeId = null;
    this.handlers = { down: null, move: null, up: null };

    canvas.addEventListener('pointerdown', (e) => {
      if (this.activeId !== null || e.button > 0) return;
      this.activeId = e.pointerId;
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        /* pointer sudah dilepas */
      }
      e.preventDefault();
      this.#emit('down', e, true);
    });

    canvas.addEventListener('pointermove', (e) => {
      const pressed = e.pointerId === this.activeId;
      // Gerakan mouse tanpa tombol tetap diteruskan agar spons bisa mengikuti kursor.
      if (pressed || (this.activeId === null && e.pointerType === 'mouse')) this.#emit('move', e, pressed);
    });

    const release = (e) => {
      if (e.pointerId !== this.activeId) return;
      this.activeId = null;
      this.#emit('up', e, false);
    };
    canvas.addEventListener('pointerup', release);
    canvas.addEventListener('pointercancel', release);
    canvas.addEventListener('lostpointercapture', release);

    // Cegah halaman ikut bergeser atau memunculkan menu saat menggosok.
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    canvas.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
  }

  on(type, handler) {
    this.handlers[type] = handler;
  }

  cancel() {
    this.activeId = null;
  }

  #emit(type, event, pressed) {
    this.ndc.set((event.clientX / window.innerWidth) * 2 - 1, -(event.clientY / window.innerHeight) * 2 + 1);
    this.raycaster.setFromCamera(this.ndc, this.camera);
    this.handlers[type]?.({ x: event.clientX, y: event.clientY, pressed });
  }

  /** Sentuhan pertama pada daftar objek, atau null. */
  hit(objects) {
    this.raycaster.setFromCamera(this.ndc, this.camera);
    return this.raycaster.intersectObjects(objects, false)[0] || null;
  }

  onPlane(plane, target) {
    this.raycaster.setFromCamera(this.ndc, this.camera);
    return this.raycaster.ray.intersectPlane(plane, target);
  }
}
