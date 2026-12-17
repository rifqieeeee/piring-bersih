import { element, icons } from './dom.js';

/** Layar jeda, level selesai, dan tamat. */
export class ResultScreen {
  constructor(root) {
    this.node = element('<div class="overlay" hidden><div class="panel" role="dialog" aria-modal="true" aria-labelledby="panel-title"></div></div>');
    this.panel = this.node.firstElementChild;
    root.append(this.node);
  }

  #open(content, buttons) {
    this.panel.innerHTML = content + '<div class="actions"></div>';
    const actions = this.panel.querySelector('.actions');
    buttons.forEach(([label, handler], i) => {
      const button = element(`<button type="button" class="${i ? 'plain' : 'big'}">${label}</button>`);
      button.addEventListener('click', handler);
      actions.append(button);
    });
    this.node.hidden = false;
    actions.firstElementChild.focus({ preventScroll: true });
  }

  #stars(earned, max) {
    return `<div class="stars" aria-label="${earned} dari ${max} bintang">${Array.from({ length: max }, (_, i) =>
      `<span class="${i < earned ? 'on' : ''}" style="--i:${i}">${icons.star}</span>`).join('')}</div>`;
  }

  #water({ washed, tapsClosed }) {
    if (tapsClosed >= washed) return 'Air jadi hemat. Kamu selalu mematikan keran!';
    if (tapsClosed > 0) return `Kamu mematikan keran ${tapsClosed} kali. Terus hemat air, ya!`;
    return 'Lain kali, matikan keran setelah membilas, ya!';
  }

  showPause({ onResume, onRestart, onMenu }) {
    this.#open('<h2 id="panel-title">Istirahat dulu</h2>', [
      ['Lanjutkan', onResume],
      ['Ulangi level', onRestart],
      ['Menu utama', onMenu],
    ]);
  }

  showLevel(level, result, { onNext, onMenu }) {
    this.#open(
      `<h2 id="panel-title">Hebat! Kamu berhasil!</h2>
       ${this.#stars(result.stars, 3)}
       <p>Level ${level} selesai, ${result.washed} peralatan makan bersih.</p>
       <p class="points">${result.total} poin</p>
       <p>${this.#water(result)}</p>`,
      [[`Lanjut ke level ${level + 1}`, onNext], ['Menu utama', onMenu]],
    );
  }

  showGame(result, totalStars, highScore, { onAgain, onMenu }) {
    this.#open(
      `<h2 id="panel-title">Kamu adalah jagoan kebersihan!</h2>
       ${this.#stars(result.stars, 3)}
       <p>Semua level selesai. Bintang terkumpul: ${totalStars} dari 9.</p>
       <p class="points">${result.total} poin</p>
       <p>${result.record ? 'Ini skor tertinggi baru!' : `Skor tertinggi: ${highScore}`}</p>
       <p>${this.#water(result)}</p>`,
      [['Main lagi', onAgain], ['Menu utama', onMenu]],
    );
  }

  hide() {
    this.node.hidden = true;
    this.panel.innerHTML = '';
  }
}
