export const POINTS_PER_DISH = 100;
export const WATER_BONUS = 20;

const KEY = 'piring-bersih-hore';

export function loadSaved() {
  try {
    return { sound: true, highScore: 0, ...JSON.parse(localStorage.getItem(KEY) || '{}') };
  } catch {
    return { sound: true, highScore: 0 };
  }
}

export function save(data) {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    /* mode privat: cukup disimpan selama halaman terbuka */
  }
}

/** Skor hanya bertambah; tidak ada pengurangan nilai. */
export class ScoreSystem {
  constructor(saved) {
    this.saved = saved;
    this.newGame();
  }

  newGame() {
    this.total = 0;
    this.totalStars = 0;
    this.startLevel();
  }

  startLevel() {
    this.scoreAtLevelStart = this.total;
    this.washed = 0;
    this.tapsClosed = 0;
  }

  /** Dipakai saat level diulang. */
  restartLevel() {
    this.total = this.scoreAtLevelStart;
    this.startLevel();
  }

  addDish() {
    this.washed++;
    this.total += POINTS_PER_DISH;
  }

  addWaterBonus() {
    this.tapsClosed++;
    this.total += WATER_BONUS;
  }

  /** 1 bintang: tugas selesai. +1: keran dimatikan minimal separuh. +1: keran selalu dimatikan. */
  finishLevel() {
    const half = Math.ceil(this.washed / 2);
    const stars = 1 + (this.tapsClosed >= half ? 1 : 0) + (this.tapsClosed >= this.washed ? 1 : 0);
    this.totalStars += stars;
    const record = this.total > this.saved.highScore;
    if (record) {
      this.saved.highScore = this.total;
      save(this.saved);
    }
    return { stars, record, washed: this.washed, tapsClosed: this.tapsClosed, total: this.total };
  }
}
