export const ease = {
  linear: (k) => k,
  inOut: (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2),
  outBack: (k) => 1 + 2.7 * Math.pow(k - 1, 3) + 1.7 * Math.pow(k - 1, 2),
};

/** Animasi dan jeda yang berjalan mengikuti waktu game, jadi ikut berhenti saat pause. */
export class Tweens {
  constructor() {
    this.items = new Set();
  }

  add(duration, onUpdate, onDone, easing = ease.inOut) {
    const item = { time: 0, duration, onUpdate, onDone, easing };
    this.items.add(item);
    return item;
  }

  delay(duration, onDone) {
    return this.add(duration, null, onDone, ease.linear);
  }

  cancel(item) {
    this.items.delete(item);
  }

  clear() {
    this.items.clear();
  }

  update(dt) {
    for (const item of [...this.items]) {
      if (!this.items.has(item)) continue;
      item.time += dt;
      const k = Math.min(item.time / item.duration, 1);
      item.onUpdate?.(item.easing(k), k);
      if (k >= 1) {
        this.items.delete(item);
        item.onDone?.();
      }
    }
  }
}
