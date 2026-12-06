// Driftlight Survey — the renderer. A 2D canvas painter: one fixed 1280x720
// logical field, scaled to the window, so the game looks the same on any
// desktop. Screens: title, play, paused, over.
import { BEACON, FIELD, FONT, FUEL, PALETTE, PING, SURVEY } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function clamp(v, lo, hi) {
  return Math.min(hi, Math.max(lo, v));
}

function formatTime(seconds) {
  const total = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function fit() {
    const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
    const width = Math.max(1, Math.floor(FIELD.width * scale));
    const height = Math.max(1, Math.floor(FIELD.height * scale));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    ctx.setTransform(canvas.width / FIELD.width, 0, 0, canvas.height / FIELD.height, 0, 0);
  }

  function panel(x, y, w, h) {
    ctx.fillStyle = PALETTE.panel;
    ctx.globalAlpha = 0.92;
    ctx.fillRect(x, y, w, h);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x, y, w, h);
  }

  function text(str, x, y, size, colour, align, weight) {
    ctx.fillStyle = colour ?? PALETTE.text;
    ctx.font = `${weight ?? 600} ${size}px ${FONT}`;
    ctx.textAlign = align ?? 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(str, x, y);
  }

  function drawBackdrop(state, now) {
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    for (const nebula of state.nebulae) {
      const grad = ctx.createRadialGradient(nebula.x, nebula.y, 0, nebula.x, nebula.y, nebula.r);
      grad.addColorStop(0, nebula.colour);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = grad;
      ctx.fillRect(nebula.x - nebula.r, nebula.y - nebula.r, nebula.r * 2, nebula.r * 2);
    }
    ctx.globalAlpha = 1;
    for (const star of state.stars) {
      ctx.globalAlpha = 0.45 + 0.45 * Math.sin(now * 1.6 + star.phase);
      ctx.fillStyle = PALETTE.star;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawBeacon(state, now) {
    const pulse = 0.6 + 0.4 * Math.sin(now * 2.4);
    ctx.save();
    ctx.translate(BEACON.x, BEACON.y);
    ctx.globalAlpha = 0.25 * pulse;
    ctx.strokeStyle = PALETTE.beacon;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, FUEL.beaconRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = PALETTE.beacon;
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.backdrop;
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    text('HOME BEACON · refuel', BEACON.x, BEACON.y + 30, 13, PALETTE.beacon, 'center', 600);
  }

  function drawBodies(state) {
    for (const body of state.bodies) {
      if (!body.revealed) continue;
      ctx.save();
      ctx.translate(body.x, body.y);
      ctx.globalAlpha = 0.28;
      ctx.fillStyle = body.colour;
      ctx.beginPath();
      ctx.arc(0, 0, body.size + 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = body.colour;
      ctx.beginPath();
      ctx.arc(0, 0, body.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.beginPath();
      ctx.arc(-body.size * 0.3, -body.size * 0.3, body.size * 0.55, 0, Math.PI * 2);
      ctx.fill();
      if (body.surveyed) {
        ctx.strokeStyle = PALETTE.good;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, body.size + 7, 0, Math.PI * 2);
        ctx.stroke();
        text('✓', body.size + 2, -body.size - 2, 20, PALETTE.good, 'left', 800);
      } else if (body.progress > 0) {
        ctx.strokeStyle = PALETTE.ring;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, body.size + 7, -Math.PI / 2, -Math.PI / 2 + (body.progress / SURVEY.seconds) * Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
      text(body.name, body.x, body.y + body.size + 16, 15, PALETTE.text, 'center', 700);
      text(`${body.kind} · ${body.resource} · ${body.points}`, body.x, body.y + body.size + 34, 12, PALETTE.muted, 'center', 500);
    }
  }

  function drawRings(state) {
    for (const ring of state.rings) {
      const t = clamp(ring.age / PING.ringSeconds, 0, 1);
      const radius = t * PING.reach;
      ctx.globalAlpha = (1 - t) * 0.8;
      ctx.strokeStyle = PALETTE.ring;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(ring.x, ring.y, radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = (1 - t) * 0.25;
      ctx.fillStyle = PALETTE.ring;
      ctx.beginPath();
      ctx.arc(ring.x, ring.y, radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawShip(state, thrusting) {
    const ship = state.ship;
    ctx.save();
    ctx.translate(ship.x, ship.y);
    ctx.rotate(ship.angle);
    if (thrusting) {
      ctx.fillStyle = PALETTE.flame;
      ctx.beginPath();
      ctx.moveTo(-12, -6);
      ctx.lineTo(-24 - Math.random() * 6, 0);
      ctx.lineTo(-12, 6);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = PALETTE.ship;
    ctx.beginPath();
    ctx.moveTo(18, 0);
    ctx.lineTo(-12, -10);
    ctx.lineTo(-6, 0);
    ctx.lineTo(-12, 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.backdrop;
    ctx.beginPath();
    ctx.arc(2, 0, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawHud(state) {
    panel(0, 0, FIELD.width, 52);
    text('DRIFTLIGHT SURVEY', 18, 27, 20, PALETTE.text, 'left', 800);
    text(`SCORE ${state.score}`, 330, 27, 18, PALETTE.text, 'left', 700);
    text(`SURVEYED ${state.surveyedCount}/6`, 500, 27, 18, PALETTE.good, 'left', 700);
    const fuelW = 170;
    const fuelX = 700;
    text('FUEL', fuelX - 8, 27, 14, PALETTE.muted, 'right', 700);
    ctx.fillStyle = '#1c2740';
    ctx.fillRect(fuelX, 16, fuelW, 20);
    const fuelRatio = clamp(state.fuel / FUEL.max, 0, 1);
    ctx.fillStyle = fuelRatio > 0.5 ? PALETTE.good : fuelRatio > 0.25 ? PALETTE.warn : PALETTE.bad;
    ctx.fillRect(fuelX, 16, fuelW * fuelRatio, 20);
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.strokeRect(fuelX, 16, fuelW, 20);
    text(`${Math.round(state.fuel)}`, fuelX + fuelW + 10, 27, 14, PALETTE.text, 'left', 700);
    const timeColour = state.timeLeft <= 20 ? PALETTE.bad : PALETTE.text;
    text(`TIME ${formatTime(state.timeLeft)}`, 1060, 27, 20, timeColour, 'left', 800);
  }

  function drawLog(state) {
    const w = 300;
    const x = FIELD.width - w - 14;
    const y = 64;
    const h = 158;
    panel(x, y, w, h);
    text('DISCOVERY LOG', x + 14, y + 20, 14, PALETTE.muted, 'left', 700);
    const entries = state.log.slice(-5);
    entries.forEach((entry, i) => {
      const colour = entry.tone === 'found' ? PALETTE.ring : entry.tone === 'surveyed' ? PALETTE.good : PALETTE.muted;
      text(entry.text, x + 14, y + 48 + i * 22, 13, colour, 'left', 500);
    });
    if (entries.length === 0) {
      text('No echoes yet — fire a ping', x + 14, y + 48, 13, PALETTE.muted, 'left', 500);
      text('(Space or click) to reveal', x + 14, y + 70, 13, PALETTE.muted, 'left', 500);
      text('what hides in the dark.', x + 14, y + 92, 13, PALETTE.muted, 'left', 500);
    }
  }

  function drawHint(state) {
    if (state.log.length > 0) return;
    text('WASD / arrows to thrust · Space or click to ping · P to pause', FIELD.width / 2, FIELD.height - 24, 15, PALETTE.muted, 'center', 600);
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(4,6,14,0.72)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    const w = 760;
    const h = 470;
    const x = (FIELD.width - w) / 2;
    const y = 110;
    panel(x, y, w, h);
    text('DRIFTLIGHT SURVEY', FIELD.width / 2, y + 52, 44, PALETTE.text, 'center', 800);
    text('The chart is dark. Your echo is the only light.', FIELD.width / 2, y + 96, 17, PALETTE.ring, 'center', 600);
    const rules = [
      '1 · Fire a PING (Space or click) — its echo reveals the bodies hiding nearby.',
      '2 · Fly to a revealed body and hover close and slow to SURVEY it for its resource.',
      '3 · Thrust and pings burn FUEL — dock at the green HOME BEACON to refill.',
      '4 · One body, the Quiet Derelict, only answers a second, deeper echo.',
      '5 · Survey all 6 bodies before the 120-second clock runs out for a bonus.',
    ];
    rules.forEach((rule, i) => text(rule, x + 34, y + 150 + i * 34, 16, PALETTE.text, 'left', 500));
    text('WASD / arrows — thrust    ·    Space / click — ping    ·    P — pause', FIELD.width / 2, y + 348, 15, PALETTE.muted, 'center', 600);
    text('Press ENTER or click to launch', FIELD.width / 2, y + 396, 19, PALETTE.good, 'center', 700);
    if (best > 0) text(`Best score: ${best}`, FIELD.width / 2, y + 432, 15, PALETTE.muted, 'center', 600);
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(4,6,14,0.66)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    text('PAUSED', FIELD.width / 2, FIELD.height / 2 - 14, 40, PALETTE.text, 'center', 800);
    text('Press P to resume', FIELD.width / 2, FIELD.height / 2 + 34, 17, PALETTE.muted, 'center', 600);
  }

  function drawOver(state, best) {
    ctx.fillStyle = 'rgba(4,6,14,0.78)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    const w = 640;
    const h = 400;
    const x = (FIELD.width - w) / 2;
    const y = 150;
    panel(x, y, w, h);
    text(state.allSurveyed ? 'FULL CHART!' : 'SURVEY COMPLETE', FIELD.width / 2, y + 54, 36, state.allSurveyed ? PALETTE.good : PALETTE.text, 'center', 800);
    text(`Score: ${state.score}`, FIELD.width / 2, y + 116, 26, PALETTE.text, 'center', 700);
    text(`Bodies surveyed: ${state.surveyedCount} / 6`, FIELD.width / 2, y + 156, 19, PALETTE.good, 'center', 600);
    const found = state.bodies.filter((b) => b.surveyed).map((b) => b.name);
    text(found.length > 0 ? found.join(' · ') : 'Nothing surveyed this run', FIELD.width / 2, y + 196, 15, PALETTE.muted, 'center', 500);
    text(`Best score: ${Math.max(best, state.score)}`, FIELD.width / 2, y + 236, 16, PALETTE.muted, 'center', 600);
    text('Press ENTER or click to survey again', FIELD.width / 2, y + 300, 18, PALETTE.good, 'center', 700);
    text('A fresh chart is dealt every run', FIELD.width / 2, y + 336, 14, PALETTE.muted, 'center', 500);
  }

  /**
   * Paint one frame. `view` is {now, thrusting}: `now` in seconds for the
   * star twinkle, `thrusting` whether the flame shows.
   */
  function draw(state, screen, best, view) {
    fit();
    drawBackdrop(state, view.now);
    drawBeacon(state, view.now);
    drawBodies(state);
    drawRings(state);
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY || screen === SCREEN_PAUSED) {
      drawShip(state, view.thrusting && screen === SCREEN_PLAY);
    }
    if (screen !== SCREEN_TITLE) {
      drawHud(state);
      drawLog(state);
    }
    if (screen === SCREEN_PLAY) drawHint(state);
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    if (screen === SCREEN_PAUSED) drawPaused();
    if (screen === SCREEN_OVER) drawOver(state, best);
  }

  return { draw, SCREEN_TITLE, SCREEN_PLAY, SCREEN_PAUSED, SCREEN_OVER };
}
