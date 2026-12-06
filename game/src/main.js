// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps (several in a slow frame, none in a fast one), and the
// renderer paints what is there. The game moves between four screens:
// title, play, paused and game over.
//
// ?seed=N fixes the belt. ?shot=a|b|c|d (with &seed=N) stages that scene
// instead of running the loop, paints it twice and sets window.__shotReady
// for a screenshot.
import { BEST_KEY, STEP, WORLD_SEED } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_DEPOSIT, EVENT_DISCOVER, EVENT_HIT, EVENT_OVER } from './world.js';
import { ACTION_CONFIRM, ACTION_PAUSE, ACTION_SCAN, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : WORLD_SEED;

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(seed);
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  // Paint synchronously, not through requestAnimationFrame: a headless
  // screenshot can fire before the first animation frame is composited,
  // and this scene is static — two identical paints, then the ready flag.
  const scene = stageShot(name, world);
  renderer.draw(world.state, scene.screen, 0);
  renderer.draw(world.state, scene.screen, 0);
  window.__shotReady = true;
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let attractT = 0;
  let pendingScan = false;

  // Screen readers (and anyone watching the page's text) hear the screen changes and each hit.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Deposit 500 credits at the bank before time runs out.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    const score = Math.floor(world.state.ship.credits);
    if (score > best) {
      best = score;
      saveBest(best);
    }
    announce(world.state.won ? `Mission complete. Score ${score}.` : `Game over. Score ${score}. Best ${best}.`);
  }

  function handleActions(actions) {
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startGame();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
  }

  function step(scan) {
    if (screen === SCREEN_TITLE) {
      // Attract mode: the belt drifts and the camera wanders the panorama.
      attractT += STEP;
      world.state.elapsed += STEP;
      world.state.camera = {
        x: 1280 + Math.sin(attractT * 0.05) * 320,
        y: 720 + Math.cos(attractT * 0.04) * 160,
        zoom: 0.55,
      };
      for (const rock of world.state.rocks) rock.angle += rock.spin * STEP;
      return;
    }
    const thrust = input.thrust();
    const events = world.step(STEP, {
      ax: thrust.ax, ay: thrust.ay,
      drill: input.drilling(),
      scan,
    });
    if (events & EVENT_OVER) endGame();
    else if (events & EVENT_HIT) announce(`Hard impact. Hull ${Math.round(world.state.ship.hull)} percent.`);
    else if (events & EVENT_DISCOVER) announce(world.state.banner);
    else if (events & EVENT_DEPOSIT) announce(`Deposited. ${Math.floor(world.state.ship.credits)} credits.`);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    // One take per frame: the scan press is spent on the first step only.
    const actions = input.takeActions();
    if (actions & ACTION_SCAN) pendingScan = true;
    handleActions(actions);
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step(pendingScan);
        pendingScan = false;
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
      pendingScan = false;
    }
    renderer.draw(world.state, screen, best);
  }

  // Leaving the tab pauses a running game rather than letting the clock run unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Sabuk Batu. Press Enter or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
