import * as THREE from 'three';
import { Stage } from './Scene.js';
import { Input } from './Input.js';
import { GameState, STATES } from './GameState.js';
import { Tweens, ease } from './Tween.js';
import { LEVELS } from './levels.js';
import { createKitchen } from '../objects/Kitchen.js';
import { createSink } from '../objects/Sink.js';
import { createFaucet } from '../objects/Faucet.js';
import { createSoap } from '../objects/Soap.js';
import { createSponge } from '../objects/Sponge.js';
import { createDishRack } from '../objects/DishRack.js';
import { Dish } from '../objects/Dish.js';
import { mat, sphere } from '../objects/shared.js';
import { CleaningSystem } from '../systems/CleaningSystem.js';
import { WaterSystem } from '../systems/WaterSystem.js';
import { ParticleSystem } from '../systems/ParticleSystem.js';
import { AudioSystem } from '../systems/AudioSystem.js';
import { ScoreSystem, loadSaved, save, WATER_BONUS } from '../systems/ScoreSystem.js';
import { MainMenu } from '../ui/MainMenu.js';
import { HUD } from '../ui/HUD.js';
import { ResultScreen } from '../ui/ResultScreen.js';
import { Hint } from '../ui/Hint.js';

const IDLE_HINT_AFTER = 4.5;
const UP = new THREE.Vector3(0, 1, 0);

/* Tata letak untuk layar lebar (mendatar) dan layar tinggi (HP tegak). */
const LAYOUTS = {
  wide: {
    elevation: THREE.MathUtils.degToRad(39),
    stack: [-3.85, 0, 0.3],
    sponge: [2.95, 0, 1.05],
    soap: [2.95, 0, -0.75],
    rack: [4.95, 0, 0.1],
  },
  tall: {
    elevation: THREE.MathUtils.degToRad(54),
    stack: [-1.15, 0, 2.85],
    sponge: [0.65, 0, 2.6],
    soap: [1.85, 0, 2.3],
    rack: [-0.75, 0, -3.0],
  },
};

const WASH_POSITION = new THREE.Vector3(-0.65, 0.95, 0.25);
const DRAG_LIMIT = { minX: -1.3, maxX: 1.7, minZ: -0.6, maxZ: 0.8 };

const PRAISE = [
  'Wah, piringnya sudah bersih!',
  'Hebat! Kamu berhasil!',
  'Bersih berkilau! Pintar sekali!',
  'Kamu adalah jagoan kebersihan!',
];

export class Game {
  constructor(canvas, uiRoot) {
    this.saved = loadSaved();
    this.stage = new Stage(canvas);
    this.input = new Input(canvas, this.stage.camera);
    this.state = new GameState();
    this.tweens = new Tweens();
    this.cleaning = new CleaningSystem();
    this.audio = new AudioSystem(this.saved.sound);
    this.score = new ScoreSystem(this.saved);
    this.particles = new ParticleSystem(this.stage.scene, this.stage.lowPower);
    this.renderEnabled = true;

    this.#buildWorld();
    this.water = new WaterSystem(this.stage.scene, this.faucet.spout, this.particles);
    this.#buildUI(uiRoot);
    this.#bindEvents();

    this.levelIndex = 0;
    this.dishes = [];
    this.stored = [];
    this.current = null;
    this.busy = false;
    this.drag = null;
    this.idle = 0;
    this.layout = null;
    this.sparkleTimer = 0;
    this.spongeTarget = new THREE.Vector3();
    this.lastWorld = new THREE.Vector3();
  }

  start() {
    this.showMenu();
    this.lastTime = performance.now();
    this.frame = this.frame.bind(this);
    this.raf = requestAnimationFrame(this.frame);
    // Ukuran teks bisa berubah setelah font termuat.
    document.fonts?.ready.then(() => this.resize());
  }

  /* ---------------------------------------------------------------- persiapan */

  #buildWorld() {
    const scene = this.stage.scene;
    scene.add(createKitchen(), createSink());
    this.faucet = createFaucet();
    this.soap = createSoap();
    this.sponge = createSponge();
    this.rack = createDishRack();
    scene.add(this.faucet.group, this.soap.group, this.sponge.holder, this.sponge.group, this.rack.group);
  }

  #buildUI(root) {
    const toggleSound = () => this.toggleSound();
    this.menu = new MainMenu(root, { onStart: () => this.newGame(), onToggleSound: toggleSound });
    this.hud = new HUD(root, { onPause: () => this.pause(), onToggleSound: toggleSound });
    this.hint = new Hint(root);
    this.result = new ResultScreen(root);
    this.menu.sound.update(this.saved.sound);
    this.hud.sound.update(this.saved.sound);
  }

  #bindEvents() {
    this.input.on('down', (p) => this.onDown(p));
    this.input.on('move', (p) => this.onMove(p));
    this.input.on('up', (p) => this.onUp(p));

    // Suara baru aktif setelah interaksi pertama.
    for (const type of ['pointerdown', 'pointerup', 'keydown']) {
      window.addEventListener(type, () => this.audio.unlock(), { capture: true });
    }
    document.addEventListener('click', (e) => {
      if (e.target.closest('button')) {
        this.audio.unlock();
        this.audio.click();
      }
    });
    window.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      if (this.state.is(STATES.PAUSED)) this.resumeGame();
      else this.pause();
    });
    window.addEventListener('resize', () => this.resize());
    window.visualViewport?.addEventListener('resize', () => this.resize());

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.pause();
        cancelAnimationFrame(this.raf);
        this.audio.suspend();
      } else {
        this.lastTime = performance.now();
        this.raf = requestAnimationFrame(this.frame);
        this.audio.resume();
      }
    });
  }

  toggleSound() {
    this.saved.sound = !this.saved.sound;
    save(this.saved);
    this.audio.unlock();
    this.audio.setEnabled(this.saved.sound);
    this.menu.sound.update(this.saved.sound);
    this.hud.sound.update(this.saved.sound);
  }

  /* ---------------------------------------------------------------- layar & tata letak */

  resize() {
    const name = window.innerWidth / window.innerHeight < 0.85 ? 'tall' : 'wide';
    const layout = LAYOUTS[name];
    const changed = this.layout !== layout;
    this.layout = layout;
    this.faceTilt = Math.PI / 2 - layout.elevation;

    if (changed) {
      this.soap.group.position.set(...layout.soap);
      this.sponge.holder.position.set(...layout.sponge);
      this.rack.group.position.set(...layout.rack);
      this.restingSponge();
      if (this.activeStep === STATES.SCRUBBING) this.readySponge();
      this.arrangeStack();
      for (const { dish, slot } of this.stored) this.placeInRack(dish, slot);
      if (this.current && !this.busy) {
        this.current.group.position.copy(WASH_POSITION);
        this.current.group.rotation.x = this.washTilt(this.current);
      }
    }

    const insets = this.state.is(STATES.MENU) ? this.menu.insets() : this.hud.insets();
    this.stage.fit(this.importantPoints(), insets, layout.elevation);
  }

  importantPoints() {
    const points = [];
    const block = (center, halfX, halfZ, height) => {
      for (const x of [-halfX, halfX]) {
        for (const z of [-halfZ, halfZ]) {
          for (const y of [0, height]) points.push(new THREE.Vector3(center[0] + x, y, center[2] + z));
        }
      }
    };
    const l = this.layout;
    block(l.stack, 1.2, 1.0, 0.85);
    block(l.sponge, 0.62, 0.55, 0.6);
    block(l.soap, 0.5, 0.45, 1.95);
    block(l.rack, 1.45, 1.15, 1.45);
    block([0, 0, 0], 2.4, 1.5, 0.2);
    block([1.15, 0, -1.7], 0.5, 0.2, 3.1);
    return points;
  }

  /** Susun piring kotor yang belum dicuci sebagai tumpukan. */
  arrangeStack() {
    if (!this.layout) return;
    const waiting = this.dishes.filter((d) => d !== this.current && !this.stored.some((s) => s.dish === d));
    const mixed = waiting.some((d) => d.kind !== 'plate');
    const spots = {
      plate: mixed ? [[-0.3, -0.35]] : [[0, 0]],
      bowl: [[0.75, 0.3]],
      glass: [[-0.85, 0.65], [-0.18, 0.88]],
      spoon: [[0.6, 0.98]],
    };
    const used = {};
    for (const dish of waiting) {
      const n = used[dish.kind] || 0;
      used[dish.kind] = n + 1;
      const [x, z] = spots[dish.kind][dish.kind === 'glass' ? n % 2 : 0];
      const { restScale, height, stack } = dish.type;
      const level = dish.kind === 'glass' ? 0 : n;
      const base = dish.kind === 'spoon' ? 0.08 : 0;
      dish.group.position.set(
        this.layout.stack[0] + x + (level % 2 ? 0.05 : -0.03) * Math.min(level, 1),
        base + (height / 2) * restScale + level * stack * restScale,
        this.layout.stack[2] + z,
      );
      dish.group.rotation.set(0, dish.kind === 'spoon' ? -0.35 : 0, 0);
      dish.group.scale.setScalar(restScale);
    }
  }

  /** Tahap yang sedang berjalan, termasuk saat dijeda. */
  get activeStep() {
    return this.state.beforePause || this.state.current;
  }

  washTilt(dish) {
    if (dish.kind === 'glass') return 0.12;
    if (this.activeStep === STATES.RINSING || this.activeStep === STATES.PLACE_DISH) return this.faceTilt * 0.7;
    return this.faceTilt;
  }

  restingSponge() {
    const p = this.sponge.holder.position;
    this.sponge.group.position.set(p.x, 0.1, p.z);
    this.sponge.group.quaternion.identity();
    this.spongeTarget.copy(this.sponge.group.position);
    this.spongeHeld = false;
  }

  /** Spons menunggu di sisi alat makan, siap digosokkan. */
  readySponge() {
    this.spongeHeld = true;
    this.spongeTarget.copy(WASH_POSITION).add(new THREE.Vector3(1.35, 0.15, 0.6));
    this.sponge.group.position.copy(this.spongeTarget);
    this.sponge.group.quaternion.setFromAxisAngle(new THREE.Vector3(1, 0, 0), this.faceTilt);
  }

  /* ---------------------------------------------------------------- alur permainan */

  showMenu() {
    this.clearLevel();
    this.result.hide();
    this.hud.hide();
    this.menu.show(this.saved.highScore);
    // Dapur contoh sebagai latar menu.
    this.#createDishes(['plate', 'plate', 'plate', 'bowl', 'glass', 'spoon'], { plate: 3, bowl: 2, glass: 2, spoon: 2 }, 1);
    this.arrangeStack();
    this.layout = null;
    this.resize();
  }

  quitToMenu() {
    this.state.set(STATES.MENU);
    this.showMenu();
  }

  newGame() {
    this.score.newGame();
    this.startLevel(0);
  }

  nextLevel() {
    this.startLevel(this.levelIndex + 1);
  }

  restartLevel() {
    this.score.restartLevel();
    this.startLevel(this.levelIndex, false);
  }

  startLevel(index, fresh = true) {
    if (!this.state.set(STATES.SELECT_DISH)) return;
    this.levelIndex = index;
    this.clearLevel();
    if (fresh) this.score.startLevel();
    const level = LEVELS[index];
    this.#createDishes(level.dishes, level.stains, level.effort);
    this.menu.hide();
    this.result.hide();
    this.hud.show();
    this.hud.clearToast();
    this.layout = null;
    this.resize();
    this.arrangeStack();
    this.hud.setProgress(0);
    this.refreshHUD();
  }

  #createDishes(kinds, stains, effort) {
    this.dishes = kinds.map((kind, index) => new Dish(kind, { stainCount: stains[kind], effort, index }));
    for (const dish of this.dishes) this.stage.scene.add(dish.group);
  }

  clearLevel() {
    this.tweens.clear();
    this.particles.clear();
    this.water.stopNow();
    this.faucet.target = 0;
    this.audio.setWater(false);
    this.input.cancel();
    for (const dish of this.dishes) dish.dispose();
    this.dishes = [];
    this.stored = [];
    this.current = null;
    this.busy = false;
    this.drag = null;
    this.rack.reset();
    this.sponge.foam.visible = false;
    this.cleaning.lift();
    this.hint.hide();
    if (this.layout) this.restingSponge();
  }

  refreshHUD() {
    const state = this.state.current;
    const level = LEVELS[this.levelIndex];
    this.hud.setLevel(this.levelIndex + 1, this.stored.length, level.dishes.length, this.score.total);
    this.hud.setStep(state);
    const name = this.current?.label;
    const text = {
      SELECT_DISH: this.water.on ? 'Matikan kerannya, lalu pilih yang kotor' : 'Ketuk yang kotor, yuk!',
      APPLY_SOAP: 'Tekan botol sabun',
      SCRUBBING: 'Gosok nodanya dengan spons',
      RINSING: this.water.on ? `Geser ${name} ke bawah air` : 'Ketuk keran untuk menyalakan air',
      PLACE_DISH: this.water.on ? 'Matikan keran, lalu simpan di rak' : `Simpan ${name} di rak`,
    }[state];
    if (text) this.hud.setInstruction(text);
  }

  pickDish(dish) {
    if (!this.state.is(STATES.SELECT_DISH) || this.busy) return;
    // Keran yang lupa dimatikan ditutup otomatis, tanpa hukuman.
    if (this.water.on) this.setWater(false);
    this.current = dish;
    this.busy = true;
    this.audio.click();
    this.hud.setProgress(0);
    this.arrangeStack();
    this.flyTo(dish, WASH_POSITION, new THREE.Euler(this.faceTiltFor(dish), 0, 0, 'YXZ'), dish.type.washScale, 0.9, 1.1, () => {
      this.busy = false;
      this.state.set(STATES.APPLY_SOAP);
      this.refreshHUD();
    });
  }

  faceTiltFor(dish) {
    return dish.kind === 'glass' ? 0.12 : this.faceTilt;
  }

  flyTo(dish, position, rotation, scale, duration, arc, onDone) {
    const from = dish.group.position.clone();
    const fromQ = dish.group.quaternion.clone();
    const toQ = new THREE.Quaternion().setFromEuler(rotation);
    const fromScale = dish.group.scale.x;
    this.tweens.add(duration, (k) => {
      dish.group.position.lerpVectors(from, position, k);
      dish.group.position.y += Math.sin(Math.PI * k) * arc;
      dish.group.quaternion.slerpQuaternions(fromQ, toQ, k);
      dish.group.scale.setScalar(THREE.MathUtils.lerp(fromScale, scale, k));
    }, onDone);
  }

  applySoap() {
    if (!this.state.is(STATES.APPLY_SOAP) || this.busy) return;
    this.busy = true;
    this.soap.squeeze(this.tweens);
    this.audio.soap();

    const nozzle = this.soap.group.localToWorld(this.soap.nozzle.clone());
    const sponge = this.sponge.group.position.clone().add(new THREE.Vector3(0, 0.45, 0));
    const liquid = mat('#7FD8A8', { emissive: '#2c6b4a' });
    for (let i = 0; i < 7; i++) {
      this.tweens.delay(0.12 + i * 0.09, () => {
        const drop = sphere(0.085, liquid, { cast: false }, 10);
        this.stage.scene.add(drop);
        this.tweens.add(0.42, (k) => {
          drop.position.lerpVectors(nozzle, sponge, k);
          drop.position.y += Math.sin(Math.PI * k) * 0.5;
          drop.scale.set(1, 1.35, 1);
        }, () => {
          drop.removeFromParent();
          this.sponge.foam.visible = true;
          this.particles.bubble(sponge, 2, 0.4);
          this.audio.bubble();
        }, ease.linear);
      });
    }

    this.tweens.delay(1.35, () => {
      this.busy = false;
      this.state.set(STATES.SCRUBBING);
      this.cleaning.lift();
      this.readySponge();
      this.refreshHUD();
    });
  }

  /** Spons mengikuti pointer; menggosok hanya saat ditekan dan menyentuh permukaan. */
  moveSponge(pressed) {
    const dish = this.current;
    const hit = this.input.hit(dish.surfaces);
    if (hit) {
      const normal = hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
      if (normal.dot(this.input.raycaster.ray.direction) > 0) normal.negate();
      this.spongeTarget.copy(hit.point).addScaledVector(normal, 0.04);
      // Arah spons mengikuti kemiringan benda, bukan setiap lekukan.
      const up = UP.clone().applyQuaternion(dish.group.quaternion);
      if (dish.kind === 'glass') up.copy(normal);
      this.sponge.group.quaternion.setFromUnitVectors(UP, up);
      this.sponge.group.position.copy(this.spongeTarget);

      if (!pressed) return this.cleaning.lift();
      const local = dish.body.worldToLocal(hit.point.clone());
      const result = this.cleaning.scrub(dish, local);
      if (result.moved) {
        this.idle = 0;
        this.audio.scrub();
        if (dish.addFoam(local)) {
          this.audio.bubble();
          this.particles.bubble(hit.point, 1, 0.3);
        } else if (Math.random() < 0.18) {
          this.particles.bubble(hit.point, 1, 0.3);
        }
        this.sponge.wobble(0.12);
      }
      if (result.finished) {
        this.audio.chime();
        this.particles.sparkle(hit.point, 5, 0.35);
      }
      if (this.cleaning.isScrubbed(dish)) this.finishScrubbing();
    } else {
      this.cleaning.lift();
      const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(
        this.input.raycaster.ray.direction.clone().negate(), dish.group.position);
      const point = this.input.onPlane(plane, new THREE.Vector3());
      if (point) this.spongeTarget.copy(point);
    }
  }

  finishScrubbing() {
    const dish = this.current;
    if (!this.cleaning.isScrubbed(dish) || !this.state.set(STATES.RINSING)) return;
    this.cleaning.lift();
    // Pastikan ada cukup busa untuk dibilas.
    let tries = 0;
    while (dish.foam.length < 14 && tries++ < 60) {
      const stain = dish.stains[tries % dish.stains.length];
      dish.addFoam(stain.center, 0.3, true);
    }
    this.restingSponge();
    this.sponge.foam.visible = false;
    this.audio.success();
    this.hud.toast('Nodanya hilang! Sekarang bilas.');
    const from = dish.group.rotation.x;
    const to = this.washTilt(dish);
    this.tweens.add(0.5, (k) => (dish.group.rotation.x = THREE.MathUtils.lerp(from, to, k)));
    this.refreshHUD();
  }

  setWater(on) {
    this.water.set(on);
    this.faucet.target = on ? 1 : 0;
    this.audio.setWater(on);
  }

  toggleWater() {
    const on = !this.water.on;
    this.setWater(on);
    this.audio.click();
    // Bonus hanya sekali per alat makan: menutup keran tepat setelah membilas.
    if (!on && this.state.is(STATES.PLACE_DISH) && !this.bonusGiven) {
      this.bonusGiven = true;
      this.score.addWaterBonus();
      this.audio.chime();
      this.particles.sparkle(this.faucet.handle, 8, 0.4);
      this.hud.toast(`Pintar, hemat air! +${WATER_BONUS}`);
    }
    this.refreshHUD();
  }

  finishRinsing() {
    if (!this.cleaning.isRinsed(this.current) || !this.state.set(STATES.PLACE_DISH)) return;
    this.bonusGiven = false;
    this.drag = null;
    this.audio.success();
    this.particles.sparkle(this.current.group.position, 16, 1);
    this.hud.toast('Jangan lupa matikan kerannya, ya!');
    this.refreshHUD();
  }

  storeDish() {
    if (!this.state.is(STATES.PLACE_DISH) || this.busy) return;
    const dish = this.current;
    const slot = this.rack.takeSlot(dish.kind);
    this.busy = true;
    this.drag = null;
    const target = this.rack.group.position.clone().add(new THREE.Vector3(...slot.position));
    const rotation = new THREE.Euler(...slot.rotation, 'YXZ');
    this.flyTo(dish, target, rotation, dish.type.restScale, 0.85, 1.4, () => this.dishStored(dish, slot));
  }

  placeInRack(dish, slot) {
    dish.group.position.copy(this.rack.group.position).add(new THREE.Vector3(...slot.position));
    dish.group.rotation.set(slot.rotation[0], slot.rotation[1], slot.rotation[2], 'YXZ');
    dish.group.scale.setScalar(dish.type.restScale);
  }

  dishStored(dish, slot) {
    this.placeInRack(dish, slot); // layar bisa saja berputar saat benda melayang
    this.stored.push({ dish, slot });
    this.current = null;
    this.score.addDish();
    this.audio.success();
    this.particles.sparkle(dish.group.position, 14, 0.8);
    const praise = PRAISE[(this.score.washed - 1) % PRAISE.length];
    const forgot = this.water.on;
    this.hud.toast(forgot ? 'Jangan lupa matikan kerannya, ya!' : praise);
    this.refreshHUD();
    this.hud.setInstruction(praise);

    this.tweens.delay(1.2, () => {
      this.busy = false;
      if (this.stored.length === this.dishes.length) return this.completeLevel();
      this.state.set(STATES.SELECT_DISH);
      this.hud.setProgress(0);
      this.refreshHUD();
    });
  }

  completeLevel() {
    const last = this.levelIndex === LEVELS.length - 1;
    if (!this.state.set(last ? STATES.GAME_COMPLETE : STATES.LEVEL_COMPLETE)) return;
    this.setWater(false);
    this.hud.clearToast();
    const result = this.score.finishLevel();
    this.audio.level();
    this.particles.celebrate();
    // Beri waktu confetti terlihat sebelum panel hasil muncul.
    this.tweens.delay(1.3, () => {
      const onMenu = () => this.quitToMenu();
      if (last) {
        this.result.showGame(result, this.score.totalStars, this.saved.highScore, { onAgain: () => this.newGame(), onMenu });
      } else {
        this.result.showLevel(this.levelIndex + 1, result, { onNext: () => this.nextLevel(), onMenu });
      }
    });
  }

  pause() {
    if (!this.state.pause()) return;
    this.input.cancel();
    this.cleaning.lift();
    this.drag = null;
    this.hint.hide();
    this.audio.setWater(false);
    this.result.showPause({
      onResume: () => this.resumeGame(),
      onRestart: () => this.restartLevel(),
      onMenu: () => this.quitToMenu(),
    });
  }

  resumeGame() {
    if (!this.state.resume()) return;
    this.result.hide();
    this.audio.setWater(this.water.on);
    this.idle = 0;
  }

  /* ---------------------------------------------------------------- input */

  onDown() {
    this.idle = 0;
    this.hint.hide();
    if (!this.state.isPlayable || this.busy) return;
    const state = this.state.current;

    if (state === STATES.SCRUBBING) {
      // Spons diutamakan; keran tetap bisa diketuk di luar piring.
      if (this.input.hit([this.faucet.hit]) && !this.input.hit(this.current.surfaces)) return this.toggleWater();
      this.cleaning.lift();
      return this.moveSponge(true);
    }

    const onDish = this.current && this.input.hit(this.current.surfaces);
    if (this.input.hit([this.faucet.hit]) && !onDish) return this.toggleWater();

    if (state === STATES.SELECT_DISH) {
      const boxes = this.dishes.filter((d) => !this.stored.some((s) => s.dish === d)).map((d) => d.pickBox);
      const hit = this.input.hit(boxes);
      if (hit) this.pickDish(hit.object.userData.dish);
    } else if (state === STATES.APPLY_SOAP) {
      if (this.input.hit([this.soap.hit])) this.applySoap();
    } else if (state === STATES.RINSING || state === STATES.PLACE_DISH) {
      if (onDish) this.startDrag(onDish.point);
      else if (state === STATES.PLACE_DISH && this.input.hit([this.rack.hit])) this.storeDish();
    }
  }

  startDrag(point) {
    const dish = this.current;
    const plane = new THREE.Plane(UP, -point.y);
    this.drag = { plane, offset: dish.group.position.clone().sub(point) };
  }

  onMove(pointer) {
    if (!this.state.isPlayable || this.busy) return;
    if (this.state.is(STATES.SCRUBBING)) return this.moveSponge(pointer.pressed);
    if (!pointer.pressed || !this.drag) return;
    const point = this.input.onPlane(this.drag.plane, new THREE.Vector3());
    if (!point) return;
    this.idle = 0;
    point.add(this.drag.offset);
    const dish = this.current;
    if (this.state.is(STATES.PLACE_DISH)) {
      // Bebas dibawa sampai ke rak.
      point.x = THREE.MathUtils.clamp(point.x, -5.5, 6.5);
      point.z = THREE.MathUtils.clamp(point.z, -3.6, 3.4);
      point.y = 1.6;
    } else {
      point.x = THREE.MathUtils.clamp(point.x, DRAG_LIMIT.minX, DRAG_LIMIT.maxX);
      point.z = THREE.MathUtils.clamp(point.z, DRAG_LIMIT.minZ, DRAG_LIMIT.maxZ);
      point.y = WASH_POSITION.y;
    }
    dish.group.position.copy(point);
  }

  onUp(pointer) {
    this.cleaning.lift();
    if (!this.drag) return;
    this.drag = null;
    if (!this.state.is(STATES.PLACE_DISH) || this.busy) return;

    const rack = this.stage.toScreen(this.rack.center());
    const edge = this.stage.toScreen(this.rack.center().add(new THREE.Vector3(1.9, 0, 0)));
    const dish = this.stage.toScreen(this.current.group.position);
    const reach = Math.abs(edge.x - rack.x);
    if (Math.hypot(pointer.x - rack.x, pointer.y - rack.y) < reach || Math.hypot(dish.x - rack.x, dish.y - rack.y) < reach) {
      this.storeDish();
    } else {
      const dishObject = this.current;
      this.busy = true;
      this.flyTo(dishObject, WASH_POSITION, new THREE.Euler(this.washTilt(dishObject), 0, 0, 'YXZ'), dishObject.type.washScale, 0.45, 0.3, () => (this.busy = false));
    }
  }

  /* ---------------------------------------------------------------- loop */

  frame(now) {
    this.raf = requestAnimationFrame(this.frame);
    const raw = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(Math.max(raw, 0), 0.1);
    if (this.renderEnabled) this.stage.watchPerformance(raw);
    this.update(dt);
    if (this.renderEnabled) this.stage.render();
  }

  update(dt) {
    if (this.state.is(STATES.PAUSED)) return;
    this.tweens.update(dt);
    this.faucet.update(dt);
    this.particles.update(dt);

    const dish = this.current;
    this.stage.scene.updateMatrixWorld();
    const washing = dish && !this.busy && this.state.is(STATES.RINSING, STATES.PLACE_DISH);
    const hit = this.water.update(dt, washing ? dish.surfaces : []);
    if (hit && this.state.is(STATES.RINSING)) {
      this.cleaning.rinse(dish, dish.body.worldToLocal(hit.point.clone()), dt);
      this.idle = 0;
      if (Math.random() < dt * 14) {
        this.particles.bubble(hit.point, 1, 0.6);
        this.audio.bubble();
      }
      if (this.cleaning.isRinsed(dish)) this.finishRinsing();
    }

    if (this.spongeHeld && this.state.is(STATES.SCRUBBING)) {
      this.sponge.group.position.lerp(this.spongeTarget, Math.min(1, dt * 18));
    }

    if (dish && !this.state.is(STATES.SELECT_DISH)) {
      this.hud.setProgress(this.cleaning.progress(dish, this.state.is(STATES.RINSING, STATES.PLACE_DISH)));
    }

    if (dish && !this.busy && this.state.is(STATES.PLACE_DISH)) {
      this.sparkleTimer -= dt;
      if (this.sparkleTimer <= 0) {
        this.sparkleTimer = 0.45;
        this.particles.sparkle(dish.group.position, 2, 0.9);
      }
    }

    this.updateHint(dt);
  }

  updateHint(dt) {
    if (!this.state.isPlayable || this.busy) {
      this.idle = 0;
      return this.hint.hide();
    }
    this.idle += dt;
    if (this.idle < IDLE_HINT_AFTER) return this.hint.hide();
    const target = this.hintTarget();
    if (target) this.hint.show(target);
    else this.hint.hide();
  }

  hintTarget() {
    const screen = (v) => this.stage.toScreen(v);
    const tap = (world) => ({ mode: 'tap', from: screen(world) });
    const dish = this.current;
    switch (this.state.current) {
      case STATES.SELECT_DISH: {
        if (this.water.on) return tap(this.faucet.handle);
        const waiting = this.dishes.filter((d) => !this.stored.some((s) => s.dish === d));
        const top = waiting.reduce((a, b) => (!a || b.group.position.y > a.group.position.y ? b : a), null);
        return top && tap(top.group.position);
      }
      case STATES.APPLY_SOAP:
        return tap(this.soap.group.position.clone().add(new THREE.Vector3(0, 1.1, 0)));
      case STATES.SCRUBBING: {
        const stain = dish.stains.filter((s) => s.dirt > 0).sort((a, b) => b.dirt - a.dirt)[0];
        return stain && { mode: 'scrub', from: screen(dish.body.localToWorld(stain.center.clone())) };
      }
      case STATES.RINSING: {
        if (!this.water.on) return tap(this.faucet.handle);
        const goal = new THREE.Vector3(this.faucet.spout.x, dish.group.position.y, this.faucet.spout.z);
        return { mode: 'drag', from: screen(dish.group.position), to: screen(goal) };
      }
      case STATES.PLACE_DISH:
        if (this.water.on) return tap(this.faucet.handle);
        return { mode: 'drag', from: screen(dish.group.position), to: screen(this.rack.center()) };
      default:
        return null;
    }
  }
}
