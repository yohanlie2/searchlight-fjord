// Searchlight Fjord: a polar-night helicopter rescue game.
// Fly up the fjord to each flare, hover over the ring, winch the survivor up,
// then land on the ice strip with everybody aboard.

import { createFlight, stepFlight, hoverQuality, isVortexRing, terrainRisk, landingGrade, rescuePoints, clamp } from './flight-model.js';
import { MISSIONS, missionAt, isFinalLeg } from './missions.js';
import { drawWorld, drawSnow, drawSearchlight, siteScreenPosition } from './world.js';
import { drawHelicopter, drawCockpit, helicopterPosition } from './helicopter.js';
import { drawHud, drawToast, drawTitle, drawDebrief, drawPaused } from './hud.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';

const W = 1280;
const H = 720;
const canvas = document.getElementById('game');
canvas.width = W;
canvas.height = H;
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');
const audio = createAudio();
const input = createInput(canvas, () => audio.start());

const game = {
  mode: 'title', // title | flying | debrief
  phase: 'approach', // approach | hover | landing
  flight: createFlight(),
  missionIndex: 0,
  rescued: 0,
  score: 0,
  camera: 'chase',
  lightOn: true,
  winchProgress: 0,
  legSeconds: 0,
  totalSeconds: 0,
  toast: null,
  toastUntil: 0,
  overshootUntil: 0,
  damageCooldown: 0,
  paused: false,
  result: null,
  bestHover: 0,
};

function mission() {
  return missionAt(game.missionIndex);
}

function legProgress() {
  return clamp(game.flight.distance / mission().legMetres, 0, 1);
}

function windNow(time) {
  const base = mission().wind;
  return base * (Math.sin(time * 0.63) * 0.7 + Math.sin(time * 1.71 + 2.2) * 0.45);
}

function toast(text, seconds, time) {
  game.toast = text;
  game.toastUntil = time + seconds;
}

function resetNight() {
  game.mode = 'flying';
  game.phase = 'approach';
  game.flight = createFlight();
  game.missionIndex = 0;
  game.rescued = 0;
  game.score = 0;
  game.winchProgress = 0;
  game.legSeconds = 0;
  game.totalSeconds = 0;
  game.result = null;
  game.bestHover = 0;
  game.lightOn = true;
  toast('RESCUE 1 · RED FLARE UP THE FJORD', 3.2, performance.now() / 1000);
  statusLine.textContent = 'Searchlight Fjord. Rescue 1: fishing boat taking water.';
}

function completeRescue(time) {
  const done = mission();
  const points = rescuePoints(game.bestHover, game.legSeconds, game.flight.fuel);
  game.score += points;
  game.rescued += 1;
  audio.rescued();
  game.missionIndex += 1;
  game.phase = 'approach';
  game.winchProgress = 0;
  game.legSeconds = 0;
  game.bestHover = 0;
  game.flight.distance = 0;
  game.flight.speed = Math.max(game.flight.speed, 46);
  game.flight.collective = Math.max(game.flight.collective, 0.58);
  const next = mission();
  toast(`${done.survivor.toUpperCase()} ABOARD +${points} · ${next.callsign}: ${next.title.toUpperCase()}`, 4.2, time);
  statusLine.textContent = `${done.survivor} aboard. Next: ${next.title}.`;
}

function finishNight(crashed, headline, lines) {
  game.mode = 'debrief';
  game.result = { crashed, headline, lines };
  audio.touchdown(!crashed);
  statusLine.textContent = headline;
}

function touchdown() {
  const grade = landingGrade(game.flight);
  const fuelBonus = Math.round(game.flight.fuel * 6);
  const hullBonus = Math.round(game.flight.hull * 4);
  game.score += grade.score * 12 + fuelBonus + hullBonus;
  const minutes = Math.floor(game.totalSeconds / 60);
  const seconds = Math.round(game.totalSeconds % 60);
  finishNight(false, `ICE 09 TOUCHDOWN · GRADE ${grade.grade} (${grade.score}/100)`, [
    `Three souls aboard, ${grade.notes.join(', ')}.`,
    `Landing ${grade.score * 12} · fuel bonus ${fuelBonus} · hull bonus ${hullBonus}`,
    `Night flown in ${minutes}m ${String(seconds).padStart(2, '0')}s with ${Math.round(game.flight.fuel)}% fuel remaining.`,
  ]);
}

function update(dt, time) {
  if (game.mode !== 'flying' || game.paused) return;
  game.legSeconds += dt;
  game.totalSeconds += dt;
  const wind = windNow(time);
  game.flight = stepFlight(game.flight, input.axes(), dt, wind);
  const current = mission();
  const progress = legProgress();
  const quality = hoverQuality(game.flight, current);
  if (game.phase === 'hover') game.bestHover = Math.max(game.bestHover, quality);

  // Arrival at the flare: slow enough to hover, or go around and try again.
  if (game.phase === 'approach' && progress >= 1) {
    if (isFinalLeg(game.missionIndex)) {
      game.phase = 'landing';
      toast('ICE 09 · BRING HER DOWN GENTLY', 3.4, time);
    } else if (game.flight.speed <= 30) {
      game.phase = 'hover';
      game.winchProgress = 0;
      toast(`OVER THE FLARE · HOVER ${current.hoverAltitude} ft · HOLD SPACE`, 3.4, time);
    } else {
      game.flight.distance = current.legMetres * 0.52;
      game.score = Math.max(0, game.score - 150);
      game.overshootUntil = time + 3.6;
      audio.warning();
      toast('GO AROUND −150 · SLOW TO HOVER SPEED', 3.6, time);
    }
  }

  // The winch only works in a steady hover, with the light on in the squall.
  if (game.phase === 'hover') {
    const lightOk = !current.needsLight || game.lightOn;
    const working = input.winchHeld() && quality > 0.55 && lightOk;
    if (working) {
      game.winchProgress = clamp(game.winchProgress + dt * (0.1 + quality * 0.16), 0, 1);
    } else {
      game.winchProgress = clamp(game.winchProgress - dt * 0.025, 0, 1);
    }
    if (game.winchProgress >= 1) completeRescue(time);
  }

  // Touchdown, gentle or otherwise.
  if (game.phase === 'landing' && game.flight.altitude <= 15 && game.flight.verticalSpeed <= 0.5) {
    if (game.flight.speed > 52 || Math.abs(game.flight.lateral) > 0.72) {
      game.flight.hull = Math.max(0, game.flight.hull - 55);
      finishNight(true, 'SHE SLID OFF THE ICE', [
        'Too fast, or too wide of the centreline lights.',
        `${game.rescued} souls were aboard. The fjord keeps its secrets tonight.`,
      ]);
    } else {
      touchdown();
    }
    return;
  }

  // Terrain and weather bite back.
  const risk = terrainRisk(game.flight);
  game.damageCooldown -= dt;
  if (risk && game.damageCooldown <= 0 && game.phase !== 'landing') {
    game.flight.hull = clamp(game.flight.hull - 7, 0, 100);
    game.damageCooldown = 1.1;
    audio.warning();
    toast(risk === 'cliff' ? 'ROTOR WASH OFF THE CLIFF −HULL' : 'ICE STRIKE RISK −HULL', 2.2, time);
  }
  if (game.flight.fuel <= 0) {
    finishNight(true, 'FUEL EXHAUSTED OVER THE FJORD', [
      'The tanks ran dry before the strip.',
      `${game.rescued} of 3 souls were brought aboard.`,
    ]);
  } else if (game.flight.hull <= 0) {
    finishNight(true, 'HULL FAILURE', [
      'Too many meetings with cliff and ice.',
      `${game.rescued} of 3 souls were brought aboard.`,
    ]);
  }
  audio.update(game.flight, game.phase === 'hover' && input.winchHeld());
}

function handleActions(time) {
  for (const action of input.takeActions()) {
    if (action === 'confirm' || action === 'pointer') {
      if (game.mode === 'title' || game.mode === 'debrief') {
        audio.click();
        resetNight();
      }
    } else if (action === 'camera') {
      game.camera = game.camera === 'chase' ? 'cockpit' : 'chase';
      audio.click();
    } else if (action === 'cameraChase') game.camera = 'chase';
    else if (action === 'cameraCockpit') game.camera = 'cockpit';
    else if (action === 'light') {
      game.lightOn = !game.lightOn;
      audio.click();
      toast(game.lightOn ? 'SEARCHLIGHT ON' : 'SEARCHLIGHT OFF', 1.6, time);
    } else if (action === 'pause') game.paused = !game.paused;
    else if (action === 'mute') toast(audio.toggleMute() ? 'SOUND OFF' : 'SOUND ON', 1.6, time);
    else if (action === 'help') {
      toast('SLOW TO HOVER OVER THE RING · SPACE WINCHES · LAND SLOW ON ICE 09', 4, time);
    }
  }
}

function render(time) {
  const current = mission();
  const progress = legProgress();
  const quality = hoverQuality(game.flight, current);
  const horizon = drawWorld(ctx, {
    w: W, h: H, flight: game.flight, mission: current,
    progress, time, phase: game.mode === 'title' ? 'title' : game.phase,
  });
  const site = siteScreenPosition(W, H, horizon, game.flight, current, progress);
  const heli = helicopterPosition(W, H, game.flight, time);

  if (game.lightOn && game.mode !== 'title') {
    if (game.camera === 'chase') drawSearchlight(ctx, heli.x + 90, heli.y + 52, site.x, site.y + 10, time);
    else drawSearchlight(ctx, W / 2, H * 0.64, site.x, site.y + 10, time);
  }

  const winchVisual = game.phase === 'hover' ? Math.sin(clamp(game.winchProgress, 0.02, 0.98) * Math.PI) : 0;
  if (game.camera === 'chase' || game.mode === 'title') {
    drawHelicopter(ctx, {
      w: W, h: H, flight: game.flight, time,
      winch: winchVisual, survivorAboard: game.rescued,
    });
  } else {
    drawCockpit(ctx, { w: W, h: H, flight: game.flight });
  }

  drawSnow(ctx, {
    w: W, h: H, time, flight: game.flight,
    snow: current.snow, wind: windNow(time),
  });

  if (game.mode === 'title') {
    drawTitle(ctx, { w: W, h: H, time });
    return;
  }
  drawHud(ctx, {
    w: W, h: H, flight: game.flight, mission: current, missions: MISSIONS,
    missionIndex: game.missionIndex, phase: game.phase, score: game.score,
    rescued: game.rescued, remainingMetres: current.legMetres - game.flight.distance,
    progress, hoverQuality: quality, winchProgress: game.winchProgress,
    wind: windNow(time), time, vortex: isVortexRing(game.flight),
    terrain: terrainRisk(game.flight), needsLight: current.needsLight,
    lightOn: game.lightOn, overshoot: time < game.overshootUntil,
  });
  if (game.toast && time < game.toastUntil) drawToast(ctx, { w: W, h: H, toast: game.toast });
  if (game.mode === 'debrief' && game.result) {
    drawDebrief(ctx, { w: W, h: H, result: game.result, score: game.score });
  }
  if (game.paused) drawPaused(ctx, { w: W, h: H });
}

// Staged screenshot states: real renders of this code at chosen moments of a
// sortie, so the cover shows the game mid-rescue rather than a menu.
function stageShot(name) {
  const now = performance.now() / 1000;
  game.mode = 'flying';
  game.toast = null;
  if (name === 'cover') {
    game.missionIndex = 0;
    game.phase = 'approach';
    game.flight = { ...createFlight(), lateral: -0.3, altitude: 174, speed: 76, heading: 42, bank: -16, pitch: 7, fuel: 88, distance: MISSIONS[0].legMetres * 0.62 };
    game.score = 1250;
  } else if (name === 'cockpit') {
    game.missionIndex = 1;
    game.phase = 'approach';
    game.camera = 'cockpit';
    game.rescued = 1;
    game.flight = { ...createFlight(), lateral: -0.2, altitude: 208, speed: 89, heading: 128, bank: 15, pitch: 9, fuel: 71, distance: MISSIONS[1].legMetres * 0.68 };
    game.score = 2875;
  } else if (name === 'winch') {
    game.missionIndex = 2;
    game.phase = 'hover';
    game.rescued = 2;
    game.winchProgress = 0.58;
    game.flight = { ...createFlight(), lateral: -0.04, altitude: 104, speed: 8, heading: 214, bank: 3, pitch: -1, fuel: 54, distance: MISSIONS[2].legMetres * 0.94 };
    game.score = 5120;
  } else if (name === 'landing') {
    game.missionIndex = 3;
    game.phase = 'landing';
    game.rescued = 3;
    game.flight = { ...createFlight(), lateral: 0.04, altitude: 66, speed: 33, heading: 90, bank: -4, pitch: 2, verticalSpeed: -4, fuel: 38, distance: MISSIONS[3].legMetres };
    game.score = 7840;
  } else {
    game.mode = 'title';
  }
  game.toastUntil = now;
}

const shotName = new URLSearchParams(window.location.search).get('shot');
if (shotName) stageShot(shotName);

let last = performance.now();
function frame(nowMs) {
  const time = nowMs / 1000;
  const dt = Math.min(0.05, (nowMs - last) / 1000);
  last = nowMs;
  handleActions(time);
  if (!shotName) update(dt, time);
  render(time);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
