import '@fontsource/fredoka/latin-500.css';
import '@fontsource/fredoka/latin-600.css';
import '@fontsource/fredoka/latin-700.css';
import '@fontsource/nunito/latin-700.css';
import '@fontsource/nunito/latin-800.css';
import './style.css';
import { Game } from './core/Game.js';

const canvas = document.getElementById('scene');
const uiRoot = document.getElementById('ui');

try {
  const game = new Game(canvas, uiRoot);
  game.start();
  // Kait untuk pengujian otomatis; tidak ikut masuk ke build produksi biasa.
  if (import.meta.env.DEV || import.meta.env.VITE_TEST_HOOK) window.__game = game;
} catch (error) {
  console.error(error);
  uiRoot.innerHTML =
    '<p class="fatal">Perangkat ini belum bisa menampilkan grafis 3D. Coba buka dengan Chrome, Safari, atau Edge versi terbaru.</p>';
}
