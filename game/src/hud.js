// Heads-up display: flight data up top, mission card, fjord minimap, hover and
// winch meters, warnings, and the title / debrief panels.

function panel(ctx, x, y, w, h, fill = 'rgba(5,18,32,0.78)') {
  ctx.beginPath();
  ctx.moveTo(x + 14, y);
  ctx.arcTo(x + w, y, x + w, y + h, 14);
  ctx.arcTo(x + w, y + h, x, y + h, 14);
  ctx.arcTo(x, y + h, x, y, 14);
  ctx.arcTo(x, y, x + w, y, 14);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = 'rgba(126,232,250,0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function bar(ctx, x, y, w, fraction, colour, label, valueText) {
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#cfe9f7';
  ctx.fillText(label, x, y - 5);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(valueText, x + w, y - 5);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(x, y, w, 13);
  ctx.fillStyle = colour;
  ctx.fillRect(x, y, w * Math.max(0, Math.min(1, fraction)), 13);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x, y, w, 13);
}

export function drawHud(ctx, view) {
  const { w, flight, mission, missionIndex, phase, score, rescued, remainingMetres } = view;

  // Top flight-data strip: altitude, speed and heading, always legible.
  panel(ctx, w / 2 - 330, 16, 660, 66);
  const cells = [
    ['ALT', `${Math.round(flight.altitude)} ft`],
    ['SPD', `${Math.round(flight.speed)} kt`],
    ['HDG', `${String(Math.round(flight.heading)).padStart(3, '0')}°`],
    ['V/S', `${flight.verticalSpeed >= 0 ? '+' : ''}${Math.round(flight.verticalSpeed * 60)}`],
  ];
  cells.forEach(([label, value], i) => {
    const x = w / 2 - 248 + i * 166;
    ctx.textAlign = 'center';
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.fillStyle = '#7ee8fa';
    ctx.fillText(label, x, 42);
    ctx.font = '900 31px system-ui, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(value, x, 74);
  });

  // Objective banner under the strip.
  const objective = phase === 'hover'
    ? `HOVER STEADY · SPACE = WINCH ${mission.survivor ? mission.survivor.toUpperCase() : ''}`
    : phase === 'landing'
      ? 'ICE 09 · CENTRELINE · GENTLE SINK · SLOW'
      : `${mission.callsign} · ${mission.title.toUpperCase()} · ${Math.max(0, Math.round(remainingMetres))} m`;
  ctx.font = '900 24px system-ui, sans-serif';
  const objectiveWidth = Math.min(w - 80, ctx.measureText(objective).width + 52);
  panel(ctx, w / 2 - objectiveWidth / 2, 94, objectiveWidth, 44, 'rgba(80,18,14,0.78)');
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9c9';
  ctx.fillText(objective, w / 2, 124);

  // Mission card, top left.
  panel(ctx, 18, 16, 300, 176);
  ctx.textAlign = 'left';
  ctx.font = '900 21px system-ui, sans-serif';
  ctx.fillStyle = mission.colour;
  ctx.fillText(`${mission.callsign} — ${mission.title}`, 36, 48, 268);
  ctx.font = '500 16.5px system-ui, sans-serif';
  ctx.fillStyle = '#e6f2fa';
  wrapText(ctx, mission.brief, 36, 76, 266, 21, 3);
  ctx.font = '800 17px system-ui, sans-serif';
  ctx.fillStyle = '#ffd98a';
  ctx.fillText(`SCORE ${score.toLocaleString('en-US')}`, 36, 150);
  ctx.fillStyle = '#b8ff9e';
  ctx.fillText(`SOULS ABOARD ${rescued} / 3`, 36, 176);
  // Rescue pips.
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = i < rescued ? '#38ff8a' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(238 + i * 30, 168, 10, 0, 6.29);
    ctx.fill();
    ctx.fillStyle = '#06202e';
    ctx.font = '900 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(i + 1), 238 + i * 30, 173);
    ctx.textAlign = 'left';
  }

  // Fuel and hull, under the mission card.
  panel(ctx, 18, 204, 300, 104);
  bar(ctx, 36, 238, 264, flight.fuel / 100, flight.fuel < 25 ? '#ff5040' : '#ffb84e', 'FUEL', `${Math.round(flight.fuel)}%`);
  bar(ctx, 36, 282, 264, flight.hull / 100, flight.hull < 40 ? '#ff5040' : '#38d6a4', 'HULL', `${Math.round(flight.hull)}%`);

  drawMinimap(ctx, view);
  drawHoverMeter(ctx, view);
  drawWarnings(ctx, view);

  // Controls footer, small but always there for a first-time pilot.
  ctx.font = '600 15.5px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(4,16,28,0.72)';
  const footer = 'A/D bank · W/S speed · Up/Dn collective · SPACE winch · L searchlight · C cockpit · drag to steer';
  const footerWidth = ctx.measureText(footer).width + 36;
  ctx.fillRect(w / 2 - footerWidth / 2, view.h - 38, footerWidth, 30);
  ctx.fillStyle = '#d9eef9';
  ctx.fillText(footer, w / 2, view.h - 17);
  void missionIndex;
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
  const words = text.split(' ');
  let line = '';
  let lines = 0;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      ctx.fillText(line, x, y + lines * lineHeight);
      lines++;
      if (lines >= maxLines) return;
      line = word;
    } else {
      line = trial;
    }
  }
  if (line && lines < maxLines) ctx.fillText(line, x, y + lines * lineHeight);
}

function drawMinimap(ctx, view) {
  const { w, flight, missions, missionIndex, progress } = view;
  const x = w - 196;
  const y = 16;
  panel(ctx, x, y, 178, 252);
  ctx.font = '800 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#7ee8fa';
  ctx.fillText('FJORD CHART', x + 16, y + 28);
  // The fjord as a winding channel up the chart.
  ctx.strokeStyle = 'rgba(70,180,220,0.85)';
  ctx.lineWidth = 17;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + 89, y + 228);
  ctx.bezierCurveTo(x + 52, y + 178, x + 126, y + 140, x + 84, y + 96);
  ctx.bezierCurveTo(x + 58, y + 70, x + 96, y + 54, x + 89, y + 40);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(240,250,255,0.75)';
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 6]);
  ctx.beginPath();
  ctx.moveTo(x + 89, y + 228);
  ctx.bezierCurveTo(x + 52, y + 178, x + 126, y + 140, x + 84, y + 96);
  ctx.stroke();
  ctx.setLineDash([]);
  // Sites along the route.
  const spots = [[118, 176], [58, 122], [104, 76], [89, 228]];
  missions.forEach((site, i) => {
    const [sx, sy] = spots[i];
    const done = i < missionIndex;
    const current = i === missionIndex;
    ctx.fillStyle = done ? '#38ff8a' : current ? site.colour : 'rgba(255,255,255,0.55)';
    ctx.beginPath();
    ctx.arc(x + sx, y + sy, current ? 10 : 7, 0, 6.29);
    ctx.fill();
    ctx.fillStyle = '#06202e';
    ctx.font = '900 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(i === 3 ? '⌂' : String(i + 1), x + sx, y + sy + 4);
  });
  // Own ship, interpolated along the current leg.
  const from = missionIndex === 0 ? spots[3] : spots[missionIndex - 1];
  const to = spots[missionIndex];
  const ownX = x + from[0] + (to[0] - from[0]) * Math.min(1, progress) + flight.lateral * 12;
  const ownY = y + from[1] + (to[1] - from[1]) * Math.min(1, progress);
  ctx.save();
  ctx.translate(ownX, ownY);
  ctx.rotate((flight.bank * Math.PI) / 180 * 0.6);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(0, -13);
  ctx.lineTo(9, 10);
  ctx.lineTo(0, 4);
  ctx.lineTo(-9, 10);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#c9342c';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();
  // Wind arrow.
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#cfe9f7';
  const windText = Math.abs(view.wind) < 0.12 ? 'WIND CALM' : view.wind > 0 ? 'GUSTS →' : '← GUSTS';
  ctx.fillText(windText, x + 16, y + 244);
}

function drawHoverMeter(ctx, view) {
  if (view.phase !== 'hover' && view.phase !== 'landing') return;
  const { w, h } = view;
  const x = 18;
  const y = h - 128;
  panel(ctx, x, y, 440, 78);
  if (view.phase === 'hover') {
    bar(ctx, x + 24, y + 34, 392, view.hoverQuality, view.hoverQuality > 0.62 ? '#38ff8a' : '#ffb84e',
      'HOVER STEADINESS', `${Math.round(view.hoverQuality * 100)}%`);
    bar(ctx, x + 24, y + 66, 392, view.winchProgress, '#7ee8fa', 'WINCH', `${Math.round(view.winchProgress * 100)}%`);
  } else {
    const sink = Math.abs(Math.min(0, view.flight.verticalSpeed));
    bar(ctx, x + 24, y + 34, 392, 1 - Math.min(1, Math.abs(view.flight.lateral)), '#38ff8a',
      'CENTRELINE', Math.abs(view.flight.lateral) < 0.18 ? 'ON THE LIGHTS' : 'CORRECT');
    bar(ctx, x + 24, y + 66, 392, 1 - Math.min(1, sink / 14), sink < 5 ? '#38ff8a' : '#ff5040',
      'SINK RATE', `${Math.round(sink * 60)} ft/min`);
  }
}

function drawWarnings(ctx, view) {
  const warnings = [];
  if (view.vortex) warnings.push('VORTEX RING — PUSH SPEED ON, EASE COLLECTIVE');
  if (view.terrain === 'cliff') warnings.push('CLIFF WALL — CLIMB OR TURN TO THE WATER');
  if (view.terrain === 'ice') warnings.push('LOW OVER ICE AT SPEED');
  if (view.flight.fuel < 22) warnings.push('LOW FUEL — FINISH THE LEG, NO SIGHTSEEING');
  if (view.needsLight && !view.lightOn && view.phase !== 'title') warnings.push('SQUALL — SEARCHLIGHT ON (L) TO WORK THE WINCH');
  if (view.overshoot) warnings.push('TOO FAST OVER THE FLARE — GO AROUND, SLOW TO HOVER');
  warnings.slice(0, 2).forEach((text, i) => {
    ctx.font = '900 20px system-ui, sans-serif';
    const width = ctx.measureText(text).width + 44;
    const x = view.w / 2 - width / 2;
    const y = 150 + i * 48;
    const blink = Math.floor(view.time * 2.4) % 2 === 0;
    panel(ctx, x, y, width, 40, blink ? 'rgba(140,24,16,0.88)' : 'rgba(90,16,12,0.88)');
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff3d6';
    ctx.fillText(text, view.w / 2, y + 27);
  });
}

export function drawToast(ctx, view) {
  if (!view.toast) return;
  ctx.font = '900 27px system-ui, sans-serif';
  const width = ctx.measureText(view.toast).width + 58;
  panel(ctx, view.w / 2 - width / 2, view.h * 0.3, width, 56, 'rgba(10,70,44,0.9)');
  ctx.textAlign = 'center';
  ctx.fillStyle = '#eafff1';
  ctx.fillText(view.toast, view.w / 2, view.h * 0.3 + 38);
}

export function drawTitle(ctx, view) {
  const { w, h } = view;
  ctx.fillStyle = 'rgba(3,10,22,0.42)';
  ctx.fillRect(0, 0, w, h);
  panel(ctx, w / 2 - 430, h * 0.13, 860, 408, 'rgba(5,18,34,0.88)');
  ctx.textAlign = 'center';
  ctx.font = '900 74px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('SEARCHLIGHT FJORD', w / 2, h * 0.13 + 96);
  ctx.font = '700 25px system-ui, sans-serif';
  ctx.fillStyle = '#7ee8fa';
  ctx.fillText('Polar-night rescue: winch three souls, land on the ice', w / 2, h * 0.13 + 140);
  ctx.font = '500 21px system-ui, sans-serif';
  ctx.fillStyle = '#e6f2fa';
  const lines = [
    'A fishing boat, a climber and a kayaker are waiting under flares up the fjord.',
    'Fly to each flare, slow to a hover over the ring, hold SPACE and winch them up.',
    'Mind the gusts, the squall, your fuel — then put her down on ICE 09.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, w / 2, h * 0.13 + 192 + i * 32));
  ctx.font = '800 21px system-ui, sans-serif';
  ctx.fillStyle = '#ffd98a';
  ctx.fillText('A/D bank · W/S speed · ↑/↓ collective · SPACE winch · L light · C cockpit', w / 2, h * 0.13 + 316);
  const pulse = 0.75 + Math.sin(view.time * 3.2) * 0.25;
  ctx.font = '900 30px system-ui, sans-serif';
  ctx.fillStyle = `rgba(56,255,138,${pulse.toFixed(3)})`;
  ctx.fillText('PRESS ENTER OR CLICK TO LIFT OFF', w / 2, h * 0.13 + 368);
}

export function drawDebrief(ctx, view) {
  const { w, h, result } = view;
  ctx.fillStyle = 'rgba(3,10,22,0.5)';
  ctx.fillRect(0, 0, w, h);
  panel(ctx, w / 2 - 400, h * 0.14, 800, 430, 'rgba(5,18,34,0.92)');
  ctx.textAlign = 'center';
  ctx.font = '900 54px system-ui, sans-serif';
  ctx.fillStyle = result.crashed ? '#ff7a6e' : '#ffffff';
  ctx.fillText(result.crashed ? 'AIRCRAFT DOWN' : 'ALL SOULS HOME', w / 2, h * 0.14 + 78);
  ctx.font = '700 24px system-ui, sans-serif';
  ctx.fillStyle = '#7ee8fa';
  ctx.fillText(result.headline, w / 2, h * 0.14 + 120);
  ctx.font = '500 22px system-ui, sans-serif';
  ctx.fillStyle = '#e6f2fa';
  result.lines.forEach((line, i) => ctx.fillText(line, w / 2, h * 0.14 + 172 + i * 36));
  ctx.font = '900 40px system-ui, sans-serif';
  ctx.fillStyle = '#ffd98a';
  ctx.fillText(`SCORE ${view.score.toLocaleString('en-US')}`, w / 2, h * 0.14 + 352);
  ctx.font = '800 24px system-ui, sans-serif';
  ctx.fillStyle = '#38ff8a';
  ctx.fillText('PRESS ENTER TO FLY THE NIGHT AGAIN', w / 2, h * 0.14 + 398);
}

export function drawPaused(ctx, view) {
  ctx.fillStyle = 'rgba(3,10,22,0.55)';
  ctx.fillRect(0, 0, view.w, view.h);
  ctx.textAlign = 'center';
  ctx.font = '900 56px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('PAUSED', view.w / 2, view.h / 2);
  ctx.font = '700 22px system-ui, sans-serif';
  ctx.fillStyle = '#cfe9f7';
  ctx.fillText('P to resume · the flare will wait, the fuel will not', view.w / 2, view.h / 2 + 44);
}
