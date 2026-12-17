/** Buat elemen dari potongan HTML. */
export function element(html) {
  const template = document.createElement('template');
  template.innerHTML = html.trim();
  return template.content.firstElementChild;
}

const svg = (body, extra = '') =>
  `<svg viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" ${extra}>${body}</svg>`;

export const icons = {
  soundOn: svg('<path d="M8 19h7l10-9v28L15 29H8z" fill="currentColor"/><path d="M31 18q5 6 0 12M36 12q10 12 0 24"/>'),
  soundOff: svg('<path d="M8 19h7l10-9v28L15 29H8z" fill="currentColor"/><path d="M31 18l11 12M42 18L31 30"/>'),
  pause: svg('<path d="M17 11v26M31 11v26" stroke-width="7"/>'),
  plate: svg('<circle cx="24" cy="24" r="18"/><circle cx="24" cy="24" r="9"/>'),
  soap: svg('<rect x="13" y="19" width="22" height="24" rx="7"/><path d="M20 19v-6h8v6M24 13V7h-9M24 27q-5 7 0 9q5-2 0-9z"/>'),
  sponge: svg('<rect x="7" y="17" width="34" height="21" rx="6"/><path d="M7 29h34"/><circle cx="15" cy="10" r="3"/><circle cx="28" cy="8" r="4"/><circle cx="38" cy="11" r="2"/>'),
  water: svg('<path d="M7 17h20q9 0 9 9v2M17 17V9M11 9h12M36 34q-6 8 0 10q6-2 0-10z"/>'),
  rack: svg('<path d="M6 34h36v8H6zM13 34V14q6 2 6 20M25 34V14q6 2 6 20M37 34V22"/>'),
  star: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 3l6.200 13 14.300 1.900-10.500 9.900 2.700 14.200L24 35.100 11.300 42l2.700-14.200L3.500 17.900 17.800 16z" fill="currentColor" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/></svg>',
  hand: '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M24 8a5 5 0 0 1 10 0v20l3-1a5 5 0 0 1 8 2l2 0a5 5 0 0 1 8 3l1 12q0 16-17 17h-6q-8 0-13-8L9 38q-2-6 3-7q4-1 7 3l5 6z" fill="#fff" stroke="#344054" stroke-width="3.5" stroke-linejoin="round"/></svg>',
};

export function soundButton(onToggle) {
  const button = element('<button type="button" class="round sound"></button>');
  button.addEventListener('click', onToggle);
  button.update = (enabled) => {
    button.innerHTML = enabled ? icons.soundOn : icons.soundOff;
    button.setAttribute('aria-label', enabled ? 'Matikan suara' : 'Nyalakan suara');
  };
  return button;
}
