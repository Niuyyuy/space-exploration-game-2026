// Driftlight Survey — every tuning number, colour and name in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Seconds on the clock for one survey run. */
export const RUN_SECONDS = 120;

export const SHIP = {
  radius: 13,
  accel: 300,
  maxSpeed: 330,
  /** Velocity kept each second while coasting (1 = no drag at all). */
  drag: 0.55,
  /** Speed under which the ship counts as settled enough to survey. */
  settleSpeed: 70,
};

export const PING = {
  /** How far one ping reaches, in pixels. */
  reach: 430,
  /** Fuel a ping burns. */
  fuelCost: 8,
  /** Seconds a ping's ring takes to grow to full reach. */
  ringSeconds: 1.1,
  /** Seconds a ping stays "hot" before another may fire. */
  cooldown: 0.9,
};

export const SURVEY = {
  /** How close the ship must be to survey a body. */
  radius: 78,
  /** Seconds of settled hovering to finish one survey. */
  seconds: 4,
};

export const FUEL = {
  start: 100,
  max: 100,
  /** Fuel burned per second while thrusting. */
  thrustPerSecond: 2.2,
  /** Fuel regained per second while docked at the home beacon. */
  refillPerSecond: 30,
  /** How close the ship must be to the beacon to refill. */
  beaconRadius: 95,
};

/** The home beacon sits near the left edge, mid-height. */
export const BEACON = { x: 120, y: 360 };

/**
 * The six bodies of this chart. `pings` is how many separate pings it takes to
 * bring a body onto the chart: the derelict only answers a second, deeper echo.
 * Positions are fractions of the field, so the chart keeps its shape at any size.
 */
export const BODIES = [
  { name: 'Vela Ember', kind: 'Ember world', resource: 'Helium-3', points: 120, pings: 1, fx: 0.42, fy: 0.24, size: 30, colour: '#ff9a5c' },
  { name: 'Tideglass', kind: 'Ice moon', resource: 'Water ice', points: 90, pings: 1, fx: 0.66, fy: 0.18, size: 20, colour: '#8fd8ff' },
  { name: 'Rustfall', kind: 'Alloy world', resource: 'Alloys', points: 100, pings: 1, fx: 0.8, fy: 0.55, size: 26, colour: '#e08a5a' },
  { name: 'The Quiet Derelict', kind: 'Derelict station', resource: 'Artifact', points: 200, pings: 2, fx: 0.55, fy: 0.78, size: 18, colour: '#c9a7ff' },
  { name: 'Choralis', kind: 'Gas giant moon', resource: 'Organics', points: 110, pings: 1, fx: 0.3, fy: 0.72, size: 22, colour: '#7fe0a8' },
  { name: 'Pale Anchor', kind: 'Rock world', resource: 'Rare metals', points: 130, pings: 1, fx: 0.88, fy: 0.82, size: 24, colour: '#d8d2c4' },
];

/** Bonus points for surveying every body before the clock runs out. */
export const ALL_SURVEYED_BONUS = 150;

export const PALETTE = {
  backdrop: '#070a16',
  star: '#dfe8ff',
  nebulaA: '#1b2a55',
  nebulaB: '#3a1f4d',
  ship: '#ffd166',
  flame: '#ff7a3c',
  ring: '#7fe0ff',
  beacon: '#4dd6a0',
  panel: '#10182e',
  panelEdge: '#2a3a5f',
  text: '#eef2fb',
  muted: '#93a0bd',
  good: '#4dd6a0',
  warn: '#ffb454',
  bad: '#ff6b6b',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'driftlight-survey.best';
