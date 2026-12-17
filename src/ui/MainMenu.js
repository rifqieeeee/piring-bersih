import { element, soundButton } from './dom.js';

export class MainMenu {
  constructor(root, { onStart, onToggleSound }) {
    this.node = element(`
      <section class="menu">
        <header class="menu-title">
          <h1><span>Piring Bersih,</span> <span>Hore!</span></h1>
          <p>Ayo bantu cuci piring di dapur.</p>
        </header>
        <footer class="menu-actions">
          <button type="button" class="big start">Mulai Bermain</button>
          <p class="best" hidden></p>
        </footer>
      </section>`);
    this.sound = soundButton(onToggleSound);
    this.sound.classList.add('corner');
    this.node.append(this.sound);
    this.node.querySelector('.start').addEventListener('click', onStart);
    root.append(this.node);
  }

  show(highScore) {
    const best = this.node.querySelector('.best');
    best.hidden = !highScore;
    best.textContent = `Skor tertinggi: ${highScore}`;
    this.node.hidden = false;
  }

  hide() {
    this.node.hidden = true;
  }

  insets() {
    const top = this.node.querySelector('.menu-title').getBoundingClientRect().bottom;
    const bottom = window.innerHeight - this.node.querySelector('.menu-actions').getBoundingClientRect().top;
    return { top: top + 4, bottom: bottom + 4, left: 8, right: 8 };
  }
}
