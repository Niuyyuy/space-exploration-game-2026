// The screenshot scenes behind ?shot=start|play|end. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a
// simple autopilot (ping when something hides in reach, fly to the nearest
// body on the chart, settle beside it to survey), so the frame is what a real
// run looks like and the same seed always gives the same frame.
import { BEACON, FUEL, PING, SHIP, STEP, SURVEY } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 22;
const END_LIMIT_SECONDS = 600;
/** The speed the autopilot cruises at toward a body. */
const CRUISE = 230;

function clamp(v, lo, hi) {
  return Math.min(hi, Math.max(lo, v));
}

function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

/** The nearest body the autopilot still has to survey, or null. */
function nextTarget(state) {
  let best = null;
  let bestDist = Infinity;
  for (const body of state.bodies) {
    if (!body.revealed || body.surveyed) continue;
    const d = distance(state.ship.x, state.ship.y, body.x, body.y);
    if (d < bestDist) { bestDist = d; best = body; }
  }
  return best === null ? null : { body: best, dist: bestDist };
}

function nearestHidden(state) {
  let best = null;
  let bestDist = Infinity;
  for (const body of state.bodies) {
    if (body.revealed) continue;
    const d = distance(state.ship.x, state.ship.y, body.x, body.y);
    if (d < bestDist) { bestDist = d; best = body; }
  }
  return best === null ? null : { body: best, dist: bestDist };
}

/**
 * One autopilot decision for this step: where to thrust (-1..1 each axis) and
 * whether to ping. It flies to the beacon when fuel runs low, pings when a
 * hidden body is in reach, and settles beside a charted body to survey it.
 */
function autopilot(state) {
  const ship = state.ship;
  const speed = Math.hypot(ship.vx, ship.vy);

  // Low fuel: head home and refill before anything else.
  if (state.fuel < 25 && distance(ship.x, ship.y, BEACON.x, BEACON.y) > FUEL.beaconRadius) {
    return steerToward(state, BEACON.x, BEACON.y, CRUISE);
  }

  const target = nextTarget(state);
  if (target !== null) {
    if (target.dist <= SURVEY.radius && speed < SHIP.settleSpeed) {
      return { tx: 0, ty: 0, ping: false };
    }
    return steerToward(state, target.body.x, target.body.y, target.dist <= SURVEY.radius + 30 ? 60 : CRUISE);
  }

  const hidden = nearestHidden(state);
  if (hidden !== null && hidden.dist <= PING.reach && state.pingCooldown <= 0 && state.fuel >= PING.fuelCost + 10) {
    return { tx: 0, ty: 0, ping: true };
  }
  if (hidden !== null) {
    return steerToward(state, hidden.body.x, hidden.body.y, CRUISE);
  }
  return { tx: 0, ty: 0, ping: false };
}

/** Thrust that steers the ship toward (x, y) at `cruise` speed. */
function steerToward(state, x, y, cruise) {
  const ship = state.ship;
  const dx = x - ship.x;
  const dy = y - ship.y;
  const len = Math.hypot(dx, dy) || 1;
  const wantX = (dx / len) * cruise;
  const wantY = (dy / len) * cruise;
  const ax = (wantX - ship.vx) * 2;
  const ay = (wantY - ship.vy) * 2;
  return {
    tx: clamp(ax / SHIP.accel, -1, 1),
    ty: clamp(ay / SHIP.accel, -1, 1),
    ping: false,
  };
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start)
 * and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, { tx: 0, ty: 0, ping: false });
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  for (let i = 0; i < limit / STEP; i += 1) {
    const input = autopilot(world.state);
    if (world.step(STEP, input) & EVENT_OVER) break;
  }
  const over = world.state.over;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
