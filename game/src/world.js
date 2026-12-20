// Polar-night fjord rendering: aurora sky, cliff walls, ice water, the rescue
// site ahead and, on the last leg, the lit ice strip. Pure canvas, seeded so
// every frame of the same moment draws the same mountains.

function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

const STARS = (() => {
  const rand = seeded(20261220);
  return Array.from({ length: 170 }, () => ({
    x: rand(), y: rand() * 0.46, r: 0.6 + rand() * 1.7, tw: rand() * 6.28,
  }));
})();

const PINES = (() => {
  const rand = seeded(77120);
  return Array.from({ length: 90 }, () => ({
    side: rand() < 0.5 ? -1 : 1,
    depth: rand(),
    jitter: rand(),
    size: 0.7 + rand() * 0.8,
  }));
})();

const FLOES = (() => {
  const rand = seeded(4451);
  return Array.from({ length: 46 }, () => ({
    x: (rand() - 0.5) * 1.7,
    depth: rand(),
    w: 0.5 + rand(),
    rot: rand() * 6.28,
  }));
})();

function polygon(ctx, points, fill) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function drawSky(ctx, w, h, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.62);
  sky.addColorStop(0, '#050b24');
  sky.addColorStop(0.45, '#0a2148');
  sky.addColorStop(0.8, '#14506b');
  sky.addColorStop(1, '#2b7d8c');
  ctx.fillStyle = sky;
  ctx.fillRect(-160, -160, w + 320, h + 320);

  for (const star of STARS) {
    const alpha = 0.45 + 0.4 * Math.sin(time * 1.7 + star.tw);
    ctx.fillStyle = `rgba(230,244,255,${alpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(star.x * w, star.y * h, star.r, 0, 6.29);
    ctx.fill();
  }

  // Aurora ribbons: three translucent curtains breathing over the fjord.
  const ribbons = [
    { y: 0.1, amp: 46, colour: 'rgba(64,255,170,0.42)', phase: 0 },
    { y: 0.17, amp: 58, colour: 'rgba(46,224,196,0.32)', phase: 1.7 },
    { y: 0.07, amp: 34, colour: 'rgba(168,110,255,0.26)', phase: 3.4 },
  ];
  for (const ribbon of ribbons) {
    ctx.beginPath();
    for (let x = -40; x <= w + 40; x += 32) {
      const sway = Math.sin(x / 230 + time * 0.35 + ribbon.phase) * ribbon.amp
        + Math.sin(x / 97 - time * 0.22 + ribbon.phase) * 14;
      const y = h * ribbon.y + sway;
      if (x === -40) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    for (let x = w + 40; x >= -40; x -= 32) {
      const sway = Math.sin(x / 230 + time * 0.35 + ribbon.phase) * ribbon.amp;
      ctx.lineTo(x, h * ribbon.y + sway + 92 + Math.sin(x / 150 + ribbon.phase) * 26);
    }
    ctx.closePath();
    ctx.fillStyle = ribbon.colour;
    ctx.fill();
  }

  // Moon with a cold halo.
  const mx = w * 0.845;
  const my = h * 0.13;
  const halo = ctx.createRadialGradient(mx, my, 8, mx, my, 92);
  halo.addColorStop(0, 'rgba(220,238,255,0.5)');
  halo.addColorStop(1, 'rgba(220,238,255,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(mx - 96, my - 96, 192, 192);
  ctx.fillStyle = '#eef6ff';
  ctx.beginPath();
  ctx.arc(mx, my, 27, 0, 6.29);
  ctx.fill();
  ctx.fillStyle = 'rgba(170,196,224,0.55)';
  ctx.beginPath();
  ctx.arc(mx - 9, my - 5, 6, 0, 6.29);
  ctx.arc(mx + 10, my + 9, 4.5, 0, 6.29);
  ctx.fill();
}

function drawMountains(ctx, w, horizon, flight, time) {
  const drift = -flight.lateral * 60 - (flight.heading - 8) * 2.2;
  const layers = [
    { base: horizon + 6, height: 190, colour: '#17365e', snow: '#cfe6f7', seed: 11, par: 0.35 },
    { base: horizon + 26, height: 250, colour: '#10294a', snow: '#e8f4fc', seed: 29, par: 0.65 },
  ];
  for (const layer of layers) {
    const rand = seeded(layer.seed);
    const peaks = [];
    for (let i = 0; i <= 10; i++) {
      peaks.push({
        x: (i / 10) * (w + 240) - 120 + drift * layer.par,
        y: layer.base - layer.height * (0.45 + rand() * 0.55),
      });
    }
    ctx.beginPath();
    ctx.moveTo(-160, layer.base);
    for (const peak of peaks) {
      ctx.lineTo(peak.x - 90, layer.base);
      ctx.lineTo(peak.x, peak.y);
      ctx.lineTo(peak.x + 90, layer.base);
    }
    ctx.lineTo(w + 160, layer.base);
    ctx.closePath();
    ctx.fillStyle = layer.colour;
    ctx.fill();
    // Snow caps catch the aurora light.
    ctx.fillStyle = layer.snow;
    for (const peak of peaks) {
      polygon(ctx, [
        [peak.x - 30, peak.y + 52], [peak.x, peak.y], [peak.x + 30, peak.y + 52],
        [peak.x + 12, peak.y + 40], [peak.x, peak.y + 56], [peak.x - 13, peak.y + 41],
      ], layer.snow);
    }
  }
  void time;
}

function drawFjord(ctx, w, h, horizon, flight, time) {
  const centreX = w / 2 - flight.lateral * w * 0.16;
  // Snow banks either side of the water.
  const bank = ctx.createLinearGradient(0, horizon, 0, h);
  bank.addColorStop(0, '#b9d6e8');
  bank.addColorStop(0.4, '#dceef8');
  bank.addColorStop(1, '#f4fbff');
  ctx.fillStyle = bank;
  ctx.fillRect(0, horizon, w, h - horizon);

  // Cliff shadows creeping down the banks.
  polygon(ctx, [[0, horizon], [centreX - w * 0.13, horizon], [centreX - w * 0.46, h], [0, h]], 'rgba(70,110,150,0.35)');
  polygon(ctx, [[w, horizon], [centreX + w * 0.13, horizon], [centreX + w * 0.46, h], [w, h]], 'rgba(70,110,150,0.35)');

  // The water itself, a dark teal wedge running to the horizon.
  const water = ctx.createLinearGradient(0, horizon, 0, h);
  water.addColorStop(0, '#1d6d86');
  water.addColorStop(0.5, '#0f4a68');
  water.addColorStop(1, '#082f4d');
  polygon(ctx, [
    [centreX - w * 0.085, horizon], [centreX + w * 0.085, horizon],
    [centreX + w * 0.34, h], [centreX - w * 0.34, h],
  ], water);

  // Aurora reflections shimmering on the water.
  for (let i = 0; i < 26; i++) {
    const t = (i / 26 + (flight.distance / 9000) % (1 / 26)) % 1;
    const y = horizon + Math.pow(t, 1.7) * (h - horizon);
    const half = w * (0.07 + t * 0.25);
    const shimmer = Math.sin(time * 2.4 + i * 1.9) * half * 0.16;
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(120,255,196,0.4)' : 'rgba(160,225,255,0.32)';
    ctx.lineWidth = 1 + t * 3.4;
    ctx.beginPath();
    ctx.moveTo(centreX - half * 0.55 + shimmer, y);
    ctx.lineTo(centreX + half * 0.55 + shimmer, y);
    ctx.stroke();
  }

  // Ice floes sliding past below.
  for (const floe of FLOES) {
    const t = (floe.depth + flight.distance / 2600) % 1;
    const y = horizon + Math.pow(t, 1.85) * (h - horizon + 60);
    const x = centreX + floe.x * w * (0.05 + t * 0.3);
    const size = (3 + t * 40) * floe.w;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(floe.rot);
    polygon(ctx, [
      [-size, 0], [-size * 0.4, -size * 0.24], [size * 0.5, -size * 0.2],
      [size, size * 0.08], [size * 0.3, size * 0.26], [-size * 0.6, size * 0.22],
    ], 'rgba(226,243,252,0.78)');
    ctx.restore();
  }

  // Pine forest on both banks, bigger as it nears.
  for (const pine of PINES) {
    const t = (pine.depth + flight.distance / 3400) % 1;
    const y = horizon + Math.pow(t, 1.8) * (h - horizon + 40);
    const bankX = centreX + pine.side * w * (0.12 + t * 0.42 + pine.jitter * 0.1);
    const size = (5 + t * 64) * pine.size;
    ctx.fillStyle = '#0d2e33';
    polygon(ctx, [[bankX - size * 0.34, y], [bankX, y - size], [bankX + size * 0.34, y]], '#0d2e33');
    polygon(ctx, [[bankX - size * 0.26, y - size * 0.34], [bankX, y - size * 1.22], [bankX + size * 0.26, y - size * 0.34]], '#14424a');
    ctx.fillStyle = 'rgba(240,250,255,0.85)';
    polygon(ctx, [[bankX - size * 0.1, y - size * 1.02], [bankX, y - size * 1.22], [bankX + size * 0.1, y - size * 1.02]], 'rgba(240,250,255,0.85)');
  }

  // Village lights on the west bank and a lighthouse sweeping the east shore.
  const villageX = centreX - w * 0.31;
  const villageY = horizon + (h - horizon) * 0.34;
  for (let i = 0; i < 9; i++) {
    const hx = villageX + (i % 3) * 34 - 30;
    const hy = villageY + Math.floor(i / 3) * 20;
    ctx.fillStyle = '#274b63';
    ctx.fillRect(hx, hy, 24, 15);
    polygon(ctx, [[hx - 2, hy], [hx + 12, hy - 9], [hx + 26, hy]], '#e9f4fb');
    ctx.fillStyle = '#ffd98a';
    ctx.fillRect(hx + 5, hy + 5, 5, 5);
    ctx.fillRect(hx + 14, hy + 5, 5, 5);
  }
  const lightX = centreX + w * 0.3;
  const lightY = horizon + (h - horizon) * 0.3;
  const beamAngle = Math.sin(time * 0.55) * 0.75;
  const beam = ctx.createLinearGradient(lightX, lightY - 58, lightX + Math.sin(beamAngle) * 330, lightY - 58 + Math.cos(beamAngle) * 60);
  beam.addColorStop(0, 'rgba(255,240,190,0.5)');
  beam.addColorStop(1, 'rgba(255,240,190,0)');
  polygon(ctx, [
    [lightX, lightY - 58],
    [lightX + Math.sin(beamAngle) * 340 - 26, lightY + 6],
    [lightX + Math.sin(beamAngle) * 340 + 26, lightY + 6],
  ], beam);
  ctx.fillStyle = '#f2f6f8';
  ctx.fillRect(lightX - 9, lightY - 56, 18, 58);
  ctx.fillStyle = '#d63b31';
  ctx.fillRect(lightX - 9, lightY - 42, 18, 11);
  ctx.fillRect(lightX - 9, lightY - 18, 18, 11);
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.arc(lightX, lightY - 60, 8, 0, 6.29);
  ctx.fill();

  return centreX;
}

export function siteScreenPosition(w, h, horizon, flight, mission, progress) {
  const approach = Math.min(1, progress);
  const y = horizon + Math.pow(approach, 1.55) * (h - horizon) * 0.52;
  const x = w / 2 + (mission.lateral - flight.lateral) * w * (0.12 + approach * 0.3);
  const scale = 0.22 + approach * 1.15;
  return { x, y, scale, approach };
}

function drawSurvivor(ctx, x, y, scale, time, colour) {
  const wave = Math.sin(time * 7) * 0.5;
  ctx.strokeStyle = '#10222e';
  ctx.lineWidth = Math.max(2, 4.4 * scale);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y - 26 * scale);
  ctx.moveTo(x, y - 20 * scale);
  ctx.lineTo(x - 15 * scale, y - (30 + wave * 7) * scale);
  ctx.moveTo(x, y - 20 * scale);
  ctx.lineTo(x + 15 * scale, y - (30 - wave * 7) * scale);
  ctx.moveTo(x, y);
  ctx.lineTo(x - 9 * scale, y + 15 * scale);
  ctx.moveTo(x, y);
  ctx.lineTo(x + 9 * scale, y + 15 * scale);
  ctx.stroke();
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(x, y - 33 * scale, 8.5 * scale, 0, 6.29);
  ctx.fill();
  ctx.fillStyle = '#fff3d6';
  ctx.beginPath();
  ctx.arc(x, y - 35 * scale, 5 * scale, 0, 6.29);
  ctx.fill();
}

function drawRescueSite(ctx, pos, mission, time, phase) {
  const { x, y, scale } = pos;
  // Hover ring the pilot must centre over: the objective, readable at a glance.
  const pulse = 1 + Math.sin(time * 3.4) * 0.05;
  ctx.strokeStyle = mission.colour;
  ctx.lineWidth = Math.max(2.5, 6 * scale);
  ctx.setLineDash([16 * scale, 10 * scale]);
  ctx.lineDashOffset = -time * 42 * scale;
  ctx.beginPath();
  ctx.ellipse(x, y, 118 * scale * pulse, 34 * scale * pulse, 0, 0, 6.29);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = Math.max(1.2, 2.2 * scale);
  ctx.beginPath();
  ctx.ellipse(x, y, 88 * scale, 25 * scale, 0, 0, 6.29);
  ctx.stroke();

  if (mission.id === 'flare-boat') {
    // A fishing boat wallowing in the swell, cabin light still burning.
    const bob = Math.sin(time * 1.6) * 4 * scale;
    polygon(ctx, [
      [x - 74 * scale, y + bob], [x + 74 * scale, y + bob],
      [x + 50 * scale, y + 26 * scale + bob], [x - 50 * scale, y + 26 * scale + bob],
    ], '#7a2d24');
    ctx.fillStyle = '#e8eef2';
    ctx.fillRect(x - 24 * scale, y - 34 * scale + bob, 48 * scale, 34 * scale);
    ctx.fillStyle = '#ffd98a';
    ctx.fillRect(x - 15 * scale, y - 26 * scale + bob, 12 * scale, 12 * scale);
    ctx.fillRect(x + 5 * scale, y - 26 * scale + bob, 12 * scale, 12 * scale);
    ctx.strokeStyle = '#22303a';
    ctx.lineWidth = 4 * scale;
    ctx.beginPath();
    ctx.moveTo(x + 34 * scale, y + bob);
    ctx.lineTo(x + 34 * scale, y - 62 * scale + bob);
    ctx.stroke();
    drawSurvivor(ctx, x - 44 * scale, y - 6 * scale + bob, scale * 0.9, time, '#ff8a3d');
  } else if (mission.id === 'cliff-ledge') {
    polygon(ctx, [
      [x - 110 * scale, y + 44 * scale], [x - 62 * scale, y - 58 * scale],
      [x + 18 * scale, y - 92 * scale], [x + 96 * scale, y - 30 * scale],
      [x + 110 * scale, y + 44 * scale],
    ], '#31506e');
    polygon(ctx, [
      [x - 62 * scale, y - 58 * scale], [x + 18 * scale, y - 92 * scale],
      [x + 52 * scale, y - 62 * scale], [x - 20 * scale, y - 44 * scale],
    ], '#eaf5fc');
    ctx.fillStyle = '#ffcf5e';
    polygon(ctx, [[x + 34 * scale, y - 8 * scale], [x + 58 * scale, y - 34 * scale], [x + 82 * scale, y - 8 * scale]], '#ffcf5e');
    drawSurvivor(ctx, x - 6 * scale, y - 34 * scale, scale, time, '#ffb84e');
  } else if (mission.id === 'iceberg') {
    polygon(ctx, [
      [x - 104 * scale, y + 30 * scale], [x - 58 * scale, y - 34 * scale],
      [x - 6 * scale, y - 66 * scale], [x + 58 * scale, y - 40 * scale],
      [x + 104 * scale, y + 30 * scale],
    ], '#dff3fb');
    polygon(ctx, [
      [x - 6 * scale, y - 66 * scale], [x + 58 * scale, y - 40 * scale],
      [x + 30 * scale, y + 6 * scale], [x - 22 * scale, y - 8 * scale],
    ], '#a9d8ee');
    // The kayak, bright against the ice.
    ctx.fillStyle = '#ffcf3f';
    ctx.beginPath();
    ctx.ellipse(x + 52 * scale, y + 20 * scale, 42 * scale, 9 * scale, -0.12, 0, 6.29);
    ctx.fill();
    drawSurvivor(ctx, x - 12 * scale, y - 38 * scale, scale, time, '#7ee8fa');
  }

  // Red flare smoke curling up from the site.
  for (let i = 0; i < 7; i++) {
    const t = (time * 0.55 + i / 7) % 1;
    const fx = x + 66 * scale + Math.sin(t * 9 + time) * 12 * scale * t;
    const fy = y - t * 150 * scale;
    ctx.fillStyle = `rgba(255,${90 + Math.floor(t * 90)},70,${(0.75 * (1 - t)).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(fx, fy, (5 + t * 17) * scale, 0, 6.29);
    ctx.fill();
  }
  ctx.fillStyle = '#fff1c9';
  ctx.beginPath();
  ctx.arc(x + 66 * scale, y - 4 * scale, 7 * scale * (1 + Math.sin(time * 11) * 0.25), 0, 6.29);
  ctx.fill();

  if (phase !== 'title') {
    ctx.font = `700 ${Math.max(13, 21 * scale)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(4,18,30,0.72)';
    const label = `${mission.callsign} · ${mission.survivor || ''}`.trim();
    const width = ctx.measureText(label).width + 22;
    ctx.fillRect(x - width / 2, y - 172 * scale - 16, width, 30);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(label, x, y - 172 * scale + 6);
  }
}

function drawIceStrip(ctx, w, h, horizon, flight, mission, progress, time) {
  const pos = siteScreenPosition(w, h, horizon, flight, mission, progress);
  const near = Math.min(1, progress * 1.15);
  const topY = horizon + (h - horizon) * 0.1;
  const bottomY = h + 30;
  const topHalf = w * (0.035 + near * 0.05);
  const bottomHalf = w * (0.16 + near * 0.2);
  const cx = pos.x;
  polygon(ctx, [
    [cx - topHalf, topY], [cx + topHalf, topY],
    [cx + bottomHalf, bottomY], [cx - bottomHalf, bottomY],
  ], '#cfe3ef');
  polygon(ctx, [
    [cx - topHalf * 0.82, topY], [cx + topHalf * 0.82, topY],
    [cx + bottomHalf * 0.82, bottomY], [cx - bottomHalf * 0.82, bottomY],
  ], '#9fb9cc');
  // Centreline and edge lights marching toward the pilot.
  for (let i = 0; i < 11; i++) {
    const t = i / 10;
    const y = topY + Math.pow(t, 1.6) * (bottomY - topY);
    const half = topHalf + (bottomHalf - topHalf) * Math.pow(t, 1.6);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - 3 - t * 7, y, 6 + t * 14, 3 + t * 9);
    for (const side of [-1, 1]) {
      const glow = 0.65 + 0.35 * Math.sin(time * 4 + i);
      ctx.fillStyle = `rgba(120,255,170,${glow.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(cx + side * half, y, 3 + t * 8, 0, 6.29);
      ctx.fill();
    }
  }
  ctx.font = `800 ${Math.round(18 + near * 22)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fillText('ICE 09', cx, topY + (h - topY) * 0.8);
  // Hangar and windsock beside the strip.
  const hx = cx + bottomHalf * 1.02;
  const hy = h * 0.78;
  ctx.fillStyle = '#33566e';
  ctx.fillRect(hx, hy, 104, 50);
  polygon(ctx, [[hx - 8, hy], [hx + 52, hy - 28], [hx + 112, hy]], '#e9f4fb');
  ctx.fillStyle = '#ffd98a';
  ctx.fillRect(hx + 18, hy + 20, 22, 26);
  ctx.fillRect(hx + 66, hy + 16, 22, 24);
  ctx.strokeStyle = '#dfeaf2';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx - bottomHalf * 0.9, h * 0.78);
  ctx.lineTo(cx - bottomHalf * 0.9, h * 0.78 - 74);
  ctx.stroke();
  const sockWave = Math.sin(time * 5) * 6;
  polygon(ctx, [
    [cx - bottomHalf * 0.9, h * 0.78 - 74],
    [cx - bottomHalf * 0.9 + 52, h * 0.78 - 66 + sockWave],
    [cx - bottomHalf * 0.9, h * 0.78 - 56],
  ], '#ff8a3d');
}

export function drawWorld(ctx, view) {
  const { w, h, flight, mission, progress, time, phase } = view;
  const horizon = h * (0.44 - (flight.altitude - 150) / 2600 + flight.pitch * 0.004);
  ctx.fillStyle = '#0a2148';
  ctx.fillRect(0, 0, w, horizon + 30);
  ctx.fillStyle = '#dceef8';
  ctx.fillRect(0, horizon + 30, w, h - horizon);
  ctx.save();
  // The world rolls gently against the bank so turns are felt, not just read.
  ctx.translate(w / 2, h / 2);
  ctx.rotate((-flight.bank * Math.PI) / 180 * 0.32);
  ctx.translate(-w / 2, -h / 2);
  drawSky(ctx, w, h, time);
  drawMountains(ctx, w, horizon, flight, time);
  drawFjord(ctx, w, h, horizon, flight, time);
  if (mission.id === 'ice-strip') {
    drawIceStrip(ctx, w, h, horizon, flight, mission, progress, time);
  } else {
    drawRescueSite(ctx, siteScreenPosition(w, h, horizon, flight, mission, progress), mission, time, phase);
  }
  ctx.restore();
  return horizon;
}

export function drawSnow(ctx, view) {
  const { w, h, time, flight } = view;
  const density = Math.round(view.snow * 210);
  if (density <= 0) return;
  const rand = seeded(9917);
  ctx.fillStyle = 'rgba(245,251,255,0.85)';
  for (let i = 0; i < density; i++) {
    const seedX = rand();
    const seedY = rand();
    const speed = 60 + rand() * 150;
    const x = ((seedX * w + time * (view.wind * 190 - flight.speed * 0.7)) % w + w) % w;
    const y = (seedY * h + time * speed) % h;
    const r = 1 + rand() * 2.6;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 6.29);
    ctx.fill();
  }
}

export function drawSearchlight(ctx, fromX, fromY, toX, toY, time) {
  const flicker = 0.9 + Math.sin(time * 23) * 0.05;
  const cone = ctx.createLinearGradient(fromX, fromY, toX, toY);
  cone.addColorStop(0, `rgba(255,246,200,${0.5 * flicker})`);
  cone.addColorStop(1, 'rgba(255,246,200,0.05)');
  polygon(ctx, [[fromX - 14, fromY], [fromX + 14, fromY], [toX + 118, toY], [toX - 118, toY]], cone);
  const pool = ctx.createRadialGradient(toX, toY, 6, toX, toY, 132);
  pool.addColorStop(0, 'rgba(255,250,214,0.62)');
  pool.addColorStop(1, 'rgba(255,250,214,0)');
  ctx.fillStyle = pool;
  ctx.beginPath();
  ctx.ellipse(toX, toY, 132, 38, 0, 0, 6.29);
  ctx.fill();
}
