// Driftlight Survey — the simulation. No DOM in here: the world is plain state
// advanced in fixed steps, so the same inputs always give the same run, and the
// screenshot scenes can play it forward headlessly.
//
// The chart is dark. Bodies stay invisible until a ping's echo reaches them;
// a pinged body joins the chart, and hovering close and slow beside it surveys
// it for its resource. Thrust and pings burn fuel; the home beacon refills it.
// The run ends when the clock runs out, or early when every body is surveyed.
import { BEACON, BODIES, FIELD, FUEL, PING, RUN_SECONDS, SHIP, SURVEY, ALL_SURVEYED_BONUS } from './config.js';

/** A ping revealed at least one body. */
export const EVENT_FOUND = 1;
/** A survey finished. */
export const EVENT_SURVEYED = 2;
/** The run is over (clock out, or every body surveyed). */
export const EVENT_OVER = 4;
/** Fuel ran dry this step. */
export const EVENT_FUEL_EMPTY = 8;

function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

export function createWorld(random) {
  // The starfield and nebulae are drawn once from the seed and never move.
  const stars = [];
  for (let i = 0; i < 170; i += 1) {
    stars.push({
      x: random() * FIELD.width,
      y: random() * FIELD.height,
      r: 0.6 + random() * 1.5,
      phase: random() * Math.PI * 2,
    });
  }
  const nebulae = [];
  const nebulaColours = ['#1b2a55', '#3a1f4d', '#14263e'];
  for (let i = 0; i < 5; i += 1) {
    nebulae.push({
      x: random() * FIELD.width,
      y: random() * FIELD.height,
      r: 130 + random() * 170,
      colour: nebulaColours[i % nebulaColours.length],
    });
  }

  const state = {
    ship: { x: BEACON.x + 40, y: BEACON.y, vx: 0, vy: 0, angle: 0 },
    fuel: FUEL.start,
    timeLeft: RUN_SECONDS,
    score: 0,
    surveyedCount: 0,
    over: false,
    allSurveyed: false,
    pingCooldown: 0,
    /** The expanding echo rings, each {x, y, age}. */
    rings: [],
    /** The discovery log, newest last, each {text, tone}. */
    log: [],
    bodies: [],
    stars,
    nebulae,
  };

  function reset() {
    state.ship.x = BEACON.x + 40;
    state.ship.y = BEACON.y;
    state.ship.vx = 0;
    state.ship.vy = 0;
    state.ship.angle = 0;
    state.fuel = FUEL.start;
    state.timeLeft = RUN_SECONDS;
    state.score = 0;
    state.surveyedCount = 0;
    state.over = false;
    state.allSurveyed = false;
    state.pingCooldown = 0;
    state.rings = [];
    state.log = [];
    state.bodies = BODIES.map((def) => ({
      ...def,
      x: def.fx * FIELD.width,
      y: def.fy * FIELD.height,
      pingsLeft: def.pings,
      revealed: false,
      surveyed: false,
      progress: 0,
    }));
  }

  function note(text, tone) {
    state.log.push({ text, tone: tone ?? 'info' });
    if (state.log.length > 6) state.log.shift();
  }

  function firePing() {
    state.fuel -= PING.fuelCost;
    state.pingCooldown = PING.cooldown;
    state.rings.push({ x: state.ship.x, y: state.ship.y, age: 0 });
    let found = 0;
    for (const body of state.bodies) {
      if (body.revealed) continue;
      if (distance(state.ship.x, state.ship.y, body.x, body.y) > PING.reach) continue;
      body.pingsLeft -= 1;
      if (body.pingsLeft > 0) {
        note(`Faint echo near ${body.kind}… ping again`, 'hint');
        continue;
      }
      body.revealed = true;
      found += 1;
      note(`Found ${body.name} — ${body.resource} · ${body.points}`, 'found');
    }
    if (found === 0) note('Echo returned empty — nothing in reach', 'hint');
    return found > 0 ? EVENT_FOUND : 0;
  }

  /**
   * Advance the world one fixed step. `input` is {tx, ty, ping} with tx/ty in
   * [-1, 1] and ping true on the step the player fires. Returns an event mask.
   */
  function step(dt, input) {
    if (state.over) return EVENT_OVER;
    let events = 0;
    const ship = state.ship;

    state.timeLeft -= dt;
    if (state.pingCooldown > 0) state.pingCooldown -= dt;
    for (const ring of state.rings) ring.age += dt;
    state.rings = state.rings.filter((ring) => ring.age < PING.ringSeconds + 0.6);

    const thrusting = (input.tx !== 0 || input.ty !== 0) && state.fuel > 0;
    if (thrusting) {
      const was = state.fuel;
      state.fuel = Math.max(0, state.fuel - FUEL.thrustPerSecond * dt);
      if (was > 0 && state.fuel === 0) events |= EVENT_FUEL_EMPTY;
      const len = Math.hypot(input.tx, input.ty) || 1;
      ship.vx += (input.tx / len) * SHIP.accel * dt;
      ship.vy += (input.ty / len) * SHIP.accel * dt;
    }
    if (input.ping && state.pingCooldown <= 0) {
      if (state.fuel >= PING.fuelCost) events |= firePing();
      else events |= EVENT_FUEL_EMPTY;
    }

    // Drag, speed cap, then move.
    const drag = Math.pow(SHIP.drag, dt);
    ship.vx *= drag;
    ship.vy *= drag;
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > SHIP.maxSpeed) {
      ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
      ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
    }
    ship.x += ship.vx * dt;
    ship.y += ship.vy * dt;
    if (ship.x < SHIP.radius) { ship.x = SHIP.radius; ship.vx = Math.abs(ship.vx) * 0.4; }
    if (ship.x > FIELD.width - SHIP.radius) { ship.x = FIELD.width - SHIP.radius; ship.vx = -Math.abs(ship.vx) * 0.4; }
    if (ship.y < SHIP.radius) { ship.y = SHIP.radius; ship.vy = Math.abs(ship.vy) * 0.4; }
    if (ship.y > FIELD.height - SHIP.radius) { ship.y = FIELD.height - SHIP.radius; ship.vy = -Math.abs(ship.vy) * 0.4; }
    if (speed > 20) ship.angle = Math.atan2(ship.vy, ship.vx);

    // The beacon refills fuel while the ship rests beside it.
    if (distance(ship.x, ship.y, BEACON.x, BEACON.y) < FUEL.beaconRadius) {
      state.fuel = Math.min(FUEL.max, state.fuel + FUEL.refillPerSecond * dt);
    }

    // Surveying: settled and close to a revealed, unsurveyed body.
    let nearest = null;
    let nearestDist = Infinity;
    for (const body of state.bodies) {
      if (!body.revealed || body.surveyed) continue;
      const d = distance(ship.x, ship.y, body.x, body.y);
      if (d < nearestDist) { nearestDist = d; nearest = body; }
    }
    const settled = Math.hypot(ship.vx, ship.vy) < SHIP.settleSpeed;
    for (const body of state.bodies) {
      if (body !== nearest || nearestDist > SURVEY.radius || !settled) {
        body.progress = Math.max(0, body.progress - dt * 0.5);
        continue;
      }
      body.progress += dt;
      if (body.progress >= SURVEY.seconds) {
        body.surveyed = true;
        body.progress = 0;
        state.surveyedCount += 1;
        state.score += body.points;
        note(`Surveyed ${body.name} — ${body.resource} +${body.points}`, 'surveyed');
        events |= EVENT_SURVEYED;
        if (state.surveyedCount === state.bodies.length) {
          state.allSurveyed = true;
          state.score += ALL_SURVEYED_BONUS;
          note(`Full chart! Bonus +${ALL_SURVEYED_BONUS}`, 'surveyed');
          state.over = true;
          events |= EVENT_OVER;
        }
      }
    }

    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      state.over = true;
      events |= EVENT_OVER;
    }
    return events;
  }

  reset();
  return { state, reset, step };
}
