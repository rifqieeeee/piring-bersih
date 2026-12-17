import { element, icons, soundButton } from './dom.js';

const STEPS = [
  ['SELECT_DISH', 'plate', 'Ambil'],
  ['APPLY_SOAP', 'soap', 'Sabun'],
  ['SCRUBBING', 'sponge', 'Gosok'],
  ['RINSING', 'water', 'Bilas'],
  ['PLACE_DISH', 'rack', 'Simpan'],
];

export class HUD {
  constructor(root, { onPause, onToggleSound }) {
    this.node = element(`
      <section class="hud" hidden>
        <header class="topbar">
          <div class="status">
            <strong class="level"></strong>
            <span class="count">${icons.plate}<b></b></span>
            <span class="score"></span>
          </div>
          <div class="meter">
            <span id="meter-label">Kebersihan</span>
            <div class="track" role="progressbar" aria-labelledby="meter-label" aria-valuemin="0" aria-valuemax="100"><div class="fill"></div></div>
          </div>
          <div class="controls"></div>
        </header>
        <footer class="guide">
          <p class="instruction" aria-live="polite"></p>
          <ol class="steps">${STEPS.map(([state, icon, label]) => `<li data-step="${state}">${icons[icon]}<span>${label}</span></li>`).join('')}</ol>
        </footer>
        <p class="toast" role="status"></p>
      </section>`);

    this.sound = soundButton(onToggleSound);
    const pause = element(`<button type="button" class="round pause" aria-label="Jeda permainan">${icons.pause}</button>`);
    pause.addEventListener('click', onPause);
    this.node.querySelector('.controls').append(this.sound, pause);
    root.append(this.node);

    const q = (s) => this.node.querySelector(s);
    this.els = {
      level: q('.level'), count: q('.count b'), score: q('.score'), fill: q('.fill'), track: q('.track'),
      instruction: q('.instruction'), toast: q('.toast'), steps: [...this.node.querySelectorAll('.steps li')],
    };
    this.percent = -1;
  }

  show() {
    this.node.hidden = false;
  }

  hide() {
    this.node.hidden = true;
  }

  setLevel(level, done, total, score) {
    this.els.level.textContent = `Level ${level}`;
    this.els.count.textContent = `${done}/${total}`;
    this.els.count.parentElement.setAttribute('aria-label', `${done} dari ${total} sudah bersih`);
    this.els.score.textContent = `${score} poin`;
  }

  setProgress(value) {
    const percent = Math.round(value * 100);
    if (percent === this.percent) return;
    this.percent = percent;
    this.els.fill.style.transform = `scaleX(${percent / 100})`;
    this.els.track.setAttribute('aria-valuenow', percent);
    this.els.track.classList.toggle('full', percent >= 100);
  }

  setStep(state) {
    const current = STEPS.findIndex(([s]) => s === state);
    if (current < 0) return;
    this.els.steps.forEach((li, i) => {
      li.classList.toggle('now', i === current);
      li.classList.toggle('done', i < current);
      if (i === current) li.setAttribute('aria-current', 'step');
      else li.removeAttribute('aria-current');
    });
  }

  setInstruction(text) {
    this.els.instruction.textContent = text;
  }

  toast(text) {
    const toast = this.els.toast;
    toast.textContent = text;
    toast.classList.remove('show');
    void toast.offsetWidth; // ulangi animasi
    toast.classList.add('show');
  }

  clearToast() {
    this.els.toast.classList.remove('show');
    this.els.toast.textContent = '';
  }

  insets() {
    const top = this.node.querySelector('.topbar').getBoundingClientRect().bottom;
    const bottom = window.innerHeight - this.node.querySelector('.guide').getBoundingClientRect().top;
    return { top: top + 4, bottom: bottom + 4, left: 6, right: 6 };
  }
}
