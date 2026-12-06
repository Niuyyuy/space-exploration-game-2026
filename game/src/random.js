// A small seeded random number generator: the same seed gives the same chart,
// which is what makes the screenshot scenes repeatable. A plain linear
// congruential generator — state * 1664525 + 1013904223, wrapped to 32 bits.

export function createRandom(seed) {
  let state = (seed >>> 0) || 1;
  return function random() {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
