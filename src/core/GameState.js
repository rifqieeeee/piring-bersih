export const STATES = Object.freeze({
  MENU: 'MENU',
  SELECT_DISH: 'SELECT_DISH',
  APPLY_SOAP: 'APPLY_SOAP',
  SCRUBBING: 'SCRUBBING',
  RINSING: 'RINSING',
  PLACE_DISH: 'PLACE_DISH',
  LEVEL_COMPLETE: 'LEVEL_COMPLETE',
  GAME_COMPLETE: 'GAME_COMPLETE',
  PAUSED: 'PAUSED',
});

const PLAYABLE = [
  STATES.SELECT_DISH,
  STATES.APPLY_SOAP,
  STATES.SCRUBBING,
  STATES.RINSING,
  STATES.PLACE_DISH,
];

// Hanya perpindahan di bawah ini yang sah, sehingga tahap cuci tidak bisa dilompati.
const TRANSITIONS = {
  MENU: [STATES.SELECT_DISH],
  SELECT_DISH: [STATES.APPLY_SOAP],
  APPLY_SOAP: [STATES.SCRUBBING],
  SCRUBBING: [STATES.RINSING],
  RINSING: [STATES.PLACE_DISH],
  PLACE_DISH: [STATES.SELECT_DISH, STATES.LEVEL_COMPLETE, STATES.GAME_COMPLETE],
  LEVEL_COMPLETE: [STATES.SELECT_DISH, STATES.MENU],
  GAME_COMPLETE: [STATES.SELECT_DISH, STATES.MENU],
  PAUSED: [STATES.MENU, STATES.SELECT_DISH],
};

export class GameState {
  constructor() {
    this.current = STATES.MENU;
    this.beforePause = null;
    this.listeners = [];
  }

  is(...states) {
    return states.includes(this.current);
  }

  get isPlayable() {
    return PLAYABLE.includes(this.current);
  }

  onChange(listener) {
    this.listeners.push(listener);
  }

  set(next) {
    if (!TRANSITIONS[this.current].includes(next)) {
      console.warn(`Perpindahan state ditolak: ${this.current} -> ${next}`);
      return false;
    }
    this.beforePause = null;
    this.#apply(next);
    return true;
  }

  pause() {
    if (!this.isPlayable) return false;
    this.beforePause = this.current;
    this.#apply(STATES.PAUSED);
    return true;
  }

  resume() {
    if (this.current !== STATES.PAUSED || !this.beforePause) return false;
    const target = this.beforePause;
    this.beforePause = null;
    this.#apply(target);
    return true;
  }

  #apply(next) {
    const previous = this.current;
    this.current = next;
    for (const listener of this.listeners) listener(next, previous);
  }
}
