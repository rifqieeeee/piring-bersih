import { element, icons } from './dom.js';

/** Ikon tangan + lingkaran sorot yang muncul saat pemain diam beberapa saat. */
export class Hint {
  constructor(root) {
    this.node = element(`<div class="hint" hidden><i class="ring"></i><div class="hand">${icons.hand}</div></div>`);
    root.append(this.node);
    this.ring = this.node.querySelector('.ring');
    this.hand = this.node.querySelector('.hand');
  }

  /**
   * @param {{mode:'tap'|'scrub'|'drag', from:{x,y}, to?:{x,y}}} target
   */
  show({ mode, from, to }) {
    this.node.hidden = false;
    this.node.dataset.mode = mode;
    const goal = mode === 'drag' ? to : from;
    this.ring.style.transform = `translate(${goal.x}px, ${goal.y}px)`;
    this.node.style.setProperty('--x', `${from.x}px`);
    this.node.style.setProperty('--y', `${from.y}px`);
    if (mode === 'drag') {
      this.node.style.setProperty('--tx', `${to.x}px`);
      this.node.style.setProperty('--ty', `${to.y}px`);
    }
  }

  hide() {
    this.node.hidden = true;
  }
}
