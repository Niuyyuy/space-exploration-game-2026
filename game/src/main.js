// Boot and the one loop: input is read every frame, the world advances in fixed
// 1/60 s steps (several in a slow frame, none in a fast one), and the renderer
// paints what is there. The game moves between four screens: title, play,
// paused and game over.
//
// ?seed=N fixes the chart. ?shot=start|play|end (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_FOUND, EVENT_FUEL_EMPTY, EVENT_OVER, EVENT_SURVEYED } from './world.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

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

function describe(state) {
  const parts = [
    `Score ${state.score}`,
    `fuel ${Math.round(state.fuel)}`,
    `time ${Math.max(0, Math.ceil(state.timeLeft))} seconds`,
    `surveyed ${state.surveyedCount} of 6`,
  ];
  const last = state.log[state.log.length - 1];
  if (last) parts.push(last.text);
  return parts.join('. ');
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, { now: performance.now() / 1000, thrusting: false });
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let lastThrust = false;

  function startRun() {
    world.reset();
    screen = SCREEN_PLAY;
    accumulator = 0;
    last = performance.now();
    status.textContent = describe(world.state);
  }

  function onEvents(events) {
    if (events & EVENT_FOUND) audio.found();
    if (events & EVENT_SURVEYED) audio.surveyed();
    if (events & EVENT_FUEL_EMPTY) audio.empty();
    if (events & EVENT_OVER) {
      screen = SCREEN_OVER;
      if (world.state.score > best) {
        best = world.state.score;
        saveBest(best);
      }
    }
  }

  function frame(now) {
    const elapsed = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;
    const actions = input.actions();
    if (actions.confirm) audio.unlock();
    if (screen === SCREEN_TITLE && (actions.confirm || actions.ping)) {
      audio.click();
      startRun();
    } else if (screen === SCREEN_OVER && (actions.confirm || actions.ping)) {
      audio.click();
      startRun();
    } else if (screen === SCREEN_PLAY && actions.pause) {
      screen = SCREEN_PAUSED;
    } else if (screen === SCREEN_PAUSED && (actions.pause || actions.confirm)) {
      screen = SCREEN_PLAY;
      last = performance.now();
    }
    if (screen === SCREEN_PLAY) {
      const thrust = input.thrust();
      lastThrust = thrust.tx !== 0 || thrust.ty !== 0;
      accumulator += elapsed;
      while (accumulator >= STEP) {
        accumulator -= STEP;
        onEvents(world.step(STEP, { tx: thrust.tx, ty: thrust.ty, ping: actions.ping }));
        actions.ping = false;
        if (screen !== SCREEN_PLAY) break;
      }
      status.textContent = describe(world.state);
    }
    renderer.draw(world.state, screen, best, { now: now / 1000, thrusting: lastThrust });
    requestAnimationFrame(frame);
  }

  // A click anywhere also confirms on the title and end screens, and unlocks sound.
  canvas.addEventListener('pointerdown', () => {
    audio.unlock();
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
      audio.click();
      startRun();
    }
  });

  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
