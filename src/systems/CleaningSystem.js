// Semua jarak di sini memakai satuan dunia, dihitung dari koordinat lokal alat makan.
const BRUSH_RADIUS = 0.3;
const MAX_STEP = 0.2; // lompatan pointer tidak boleh langsung menghapus noda
const MIN_STEP = 0.006; // diam atau sekadar mengetuk tidak membersihkan apa pun
const DONE_AT = 0.12; // sisa noda tipis dianggap bersih agar anak tidak frustrasi

/** Logika menggosok noda dan membilas busa. */
export class CleaningSystem {
  constructor() {
    this.last = null;
  }

  /** Panggil saat spons diangkat atau keluar dari permukaan. */
  lift() {
    this.last = null;
  }

  /**
   * @returns {{moved:boolean, touching:boolean, finished:number}}
   * moved: spons benar-benar bergerak di permukaan; touching: mengenai noda.
   */
  scrub(dish, local) {
    const result = { moved: false, touching: false, finished: 0 };
    if (!this.last) {
      this.last = local.clone();
      return result;
    }
    const scale = dish.type.washScale;
    const step = Math.min(this.last.distanceTo(local) * scale, MAX_STEP);
    if (step < MIN_STEP) return result;
    this.last.copy(local);
    result.moved = true;

    for (const stain of dish.stains) {
      if (stain.dirt <= 0) continue;
      const distance = local.distanceTo(stain.center) * scale;
      if (distance > stain.radius * scale + BRUSH_RADIUS * 0.6) continue;
      result.touching = true;
      stain.dirt -= step / dish.effort;
      if (stain.dirt <= DONE_AT) {
        stain.dirt = 0;
        result.finished++;
      }
      stain.mesh.material.opacity = 0.25 + 0.75 * stain.dirt;
      stain.mesh.visible = stain.dirt > 0;
    }
    return result;
  }

  isScrubbed(dish) {
    return dish.stains.every((s) => s.dirt <= 0);
  }

  /** Busa di seluruh permukaan hanyut; yang dekat jatuhnya air hilang lebih cepat. */
  rinse(dish, localHit, dt) {
    const scale = dish.type.washScale;
    for (const f of dish.foam) {
      if (f.amount <= 0) continue;
      const near = Math.max(0, 1 - (f.position.distanceTo(localHit) * scale) / 1.4);
      f.amount -= dt * (0.33 + near * 1.3);
      if (f.amount < 0.05) f.amount = 0;
    }
    dish.refreshFoam();
  }

  isRinsed(dish) {
    return dish.foam.every((f) => f.amount <= 0);
  }

  /** 0..1 untuk progress bar: menggosok 70 %, membilas 30 %. */
  progress(dish, rinsing) {
    const scrubbed = 1 - dish.dirtLeft;
    const rinsed = rinsing ? 1 - dish.foamLeft : 0;
    return Math.min(1, scrubbed * 0.7 + rinsed * 0.3);
  }
}
