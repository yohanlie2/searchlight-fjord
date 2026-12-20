// The rescue helicopter herself: a big readable chase view with rotor blur,
// winch cable and searchlight, plus a lit cockpit for the instrument view.

function rounded(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function helicopterPosition(w, h, flight, time) {
  return {
    x: w / 2 + flight.bank * 2.1,
    y: h * 0.605 + Math.sin(time * 2.1) * 5 - (flight.altitude - 150) * 0.06,
  };
}

export function drawHelicopter(ctx, view) {
  const { w, h, flight, time, winch, survivorAboard } = view;
  const pos = helicopterPosition(w, h, flight, time);
  const s = 1.12; // drawn large: the aircraft must read at thumbnail size
  ctx.save();
  ctx.translate(pos.x, pos.y);
  ctx.rotate((flight.bank * Math.PI) / 180 * 0.72);
  ctx.scale(s, s);

  // Rotor wash ring on the surface far below, and the shadow that sells height.
  ctx.fillStyle = 'rgba(6,24,40,0.34)';
  ctx.beginPath();
  ctx.ellipse(0, 168, 150, 26, 0, 0, 6.29);
  ctx.fill();
  ctx.strokeStyle = 'rgba(220,244,255,0.4)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    const r = 70 + ((time * 90 + i * 46) % 138);
    ctx.globalAlpha = Math.max(0, 0.5 - r / 330);
    ctx.beginPath();
    ctx.ellipse(0, 168, r, r * 0.18, 0, 0, 6.29);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Tail boom sweeping back-left with a striped fin and tail rotor.
  ctx.fillStyle = '#c9342c';
  ctx.beginPath();
  ctx.moveTo(-38, -6);
  ctx.lineTo(-196, -44);
  ctx.lineTo(-204, -24);
  ctx.lineTo(-44, 22);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f4f7f9';
  ctx.fillRect(-150, -38, 26, 17);
  ctx.fillStyle = '#c9342c';
  ctx.beginPath();
  ctx.moveTo(-204, -26);
  ctx.lineTo(-228, -88);
  ctx.lineTo(-196, -92);
  ctx.lineTo(-182, -34);
  ctx.closePath();
  ctx.fill();
  const tailBlur = Math.sin(time * 46) * 30;
  ctx.strokeStyle = 'rgba(226,238,246,0.75)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-214, -58 - tailBlur);
  ctx.lineTo(-214, -58 + tailBlur);
  ctx.stroke();
  // Horizontal stabiliser.
  ctx.fillStyle = '#8f211c';
  ctx.beginPath();
  ctx.moveTo(-176, -30);
  ctx.lineTo(-118, -52);
  ctx.lineTo(-104, -38);
  ctx.lineTo(-160, -14);
  ctx.closePath();
  ctx.fill();

  // Fuselage: rescue red over white, built shapes rather than a blob.
  const body = ctx.createLinearGradient(0, -72, 0, 66);
  body.addColorStop(0, '#e8443a');
  body.addColorStop(0.52, '#c9342c');
  body.addColorStop(0.56, '#f4f7f9');
  body.addColorStop(1, '#cfdde6');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-72, 34);
  ctx.quadraticCurveTo(-86, -38, -28, -58);
  ctx.quadraticCurveTo(48, -78, 96, -40);
  ctx.quadraticCurveTo(138, -8, 124, 34);
  ctx.quadraticCurveTo(112, 66, 46, 70);
  ctx.lineTo(-34, 66);
  ctx.quadraticCurveTo(-64, 60, -72, 34);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(40,14,12,0.35)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Cockpit glass with aurora reflected in it.
  const glass = ctx.createLinearGradient(28, -62, 118, 8);
  glass.addColorStop(0, '#bfe9ff');
  glass.addColorStop(0.45, '#2c6d96');
  glass.addColorStop(1, '#123a5c');
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.moveTo(24, -54);
  ctx.quadraticCurveTo(82, -64, 110, -30);
  ctx.quadraticCurveTo(124, -6, 112, 10);
  ctx.lineTo(42, 8);
  ctx.quadraticCurveTo(24, -22, 24, -54);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(110,255,196,0.4)';
  ctx.beginPath();
  ctx.moveTo(38, -50);
  ctx.quadraticCurveTo(76, -58, 102, -34);
  ctx.lineTo(84, -22);
  ctx.quadraticCurveTo(58, -38, 38, -34);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(10,26,40,0.6)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(72, -58);
  ctx.lineTo(74, 8);
  ctx.stroke();
  // Pilot silhouettes behind the glass.
  ctx.fillStyle = 'rgba(8,22,36,0.85)';
  for (const px of [52, 92]) {
    ctx.beginPath();
    ctx.arc(px, -26, 11, 0, 6.29);
    ctx.fill();
    ctx.fillRect(px - 13, -16, 26, 24);
  }
  // Cabin windows and the rescue hoist arm on the starboard side.
  ctx.fillStyle = '#173d5c';
  rounded(ctx, -52, -38, 30, 30, 7);
  ctx.fill();
  rounded(ctx, -14, -40, 28, 30, 7);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,217,138,0.9)';
  ctx.fillRect(-46, -30, 18, 14);
  ctx.fillStyle = '#26313a';
  ctx.fillRect(96, -2, 54, 12);
  ctx.fillRect(142, -2, 10, 26);
  ctx.fillStyle = '#ffb84e';
  ctx.beginPath();
  ctx.arc(147, 30, 9, 0, 6.29);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 25px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('RESCUE', -58, 46);
  ctx.fillStyle = '#c9342c';
  ctx.fillRect(-58, 52, 104, 6);

  // Engine deck, exhausts and the rotor mast.
  ctx.fillStyle = '#39434c';
  rounded(ctx, -34, -82, 92, 30, 12);
  ctx.fill();
  ctx.fillStyle = '#171e24';
  ctx.fillRect(-26, -74, 30, 13);
  ctx.fillRect(22, -74, 30, 13);
  ctx.fillStyle = '#20282f';
  ctx.fillRect(2, -104, 14, 28);

  // Main rotor: translucent disc plus two blades caught mid-sweep.
  ctx.fillStyle = 'rgba(214,232,244,0.20)';
  ctx.beginPath();
  ctx.ellipse(9, -106, 252, 25, 0, 0, 6.29);
  ctx.fill();
  ctx.strokeStyle = 'rgba(232,244,252,0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(9, -106, 252, 25, 0, 0, 6.29);
  ctx.stroke();
  const blade = Math.cos(time * 21) * 238;
  const bladeY = Math.sin(time * 21) * 21;
  ctx.strokeStyle = 'rgba(24,32,40,0.88)';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(9 - blade, -106 - bladeY);
  ctx.lineTo(9 + blade, -106 + bladeY);
  ctx.stroke();
  ctx.fillStyle = '#ffb84e';
  ctx.beginPath();
  ctx.arc(9 - blade, -106 - bladeY, 7, 0, 6.29);
  ctx.arc(9 + blade, -106 + bladeY, 7, 0, 6.29);
  ctx.fill();

  // Skids.
  ctx.strokeStyle = '#26313a';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(-46, 62);
  ctx.lineTo(-58, 104);
  ctx.moveTo(58, 64);
  ctx.lineTo(72, 104);
  ctx.moveTo(-96, 108);
  ctx.lineTo(112, 108);
  ctx.stroke();
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-96, 108);
  ctx.quadraticCurveTo(-118, 104, -122, 88);
  ctx.moveTo(112, 108);
  ctx.quadraticCurveTo(132, 104, 134, 88);
  ctx.stroke();

  // Navigation lights and the anti-collision beacon.
  const beacon = (time % 1) < 0.14;
  ctx.fillStyle = beacon ? '#ff2d20' : 'rgba(255,45,32,0.3)';
  ctx.beginPath();
  ctx.arc(8, -88, beacon ? 9 : 6, 0, 6.29);
  ctx.fill();
  ctx.fillStyle = '#38ff8a';
  ctx.beginPath();
  ctx.arc(128, 22, 6, 0, 6.29);
  ctx.fill();
  ctx.fillStyle = '#ff5040';
  ctx.beginPath();
  ctx.arc(-76, 20, 6, 0, 6.29);
  ctx.fill();

  // Winch cable, rescuer and survivor rising toward the door.
  if (winch > 0) {
    const cableTopX = 147;
    const cableTopY = 34;
    const drop = 18 + winch * 64;
    const sway = Math.sin(time * 1.8) * (6 + winch * 10);
    ctx.strokeStyle = 'rgba(240,248,255,0.95)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(cableTopX, cableTopY);
    ctx.quadraticCurveTo(cableTopX + sway * 0.4, cableTopY + drop * 0.55, cableTopX + sway, cableTopY + drop);
    ctx.stroke();
    const rx = cableTopX + sway;
    const ry = cableTopY + drop;
    // Rescuer in orange, survivor in the strop beneath.
    ctx.strokeStyle = '#ff7a2e';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx, ry + 30);
    ctx.moveTo(rx, ry + 10);
    ctx.lineTo(rx - 16, ry - 8);
    ctx.moveTo(rx, ry + 30);
    ctx.lineTo(rx - 12, ry + 52);
    ctx.moveTo(rx, ry + 30);
    ctx.lineTo(rx + 13, ry + 50);
    ctx.stroke();
    ctx.fillStyle = '#ffe2c4';
    ctx.beginPath();
    ctx.arc(rx, ry - 10, 10, 0, 6.29);
    ctx.fill();
    ctx.fillStyle = '#ff7a2e';
    ctx.beginPath();
    ctx.arc(rx, ry - 14, 10.5, Math.PI, 6.29);
    ctx.fill();
    ctx.strokeStyle = '#ffd23f';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(rx + 4, ry + 34);
    ctx.lineTo(rx + 8, ry + 62);
    ctx.lineTo(rx - 8, ry + 84);
    ctx.moveTo(rx + 8, ry + 62);
    ctx.lineTo(rx + 24, ry + 80);
    ctx.stroke();
    ctx.fillStyle = '#ffe2c4';
    ctx.beginPath();
    ctx.arc(rx + 2, ry + 26, 9, 0, 6.29);
    ctx.fill();
  }
  void survivorAboard;
  ctx.restore();
  return pos;
}

function gauge(ctx, x, y, r, label, value, min, max, unit, colour) {
  ctx.fillStyle = '#0a141e';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 6.29);
  ctx.fill();
  ctx.strokeStyle = colour;
  ctx.lineWidth = 3;
  ctx.stroke();
  for (let i = 0; i <= 10; i++) {
    const angle = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
    ctx.strokeStyle = i % 5 === 0 ? '#eaf6ff' : 'rgba(200,226,244,0.55)';
    ctx.lineWidth = i % 5 === 0 ? 3 : 1.6;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(angle) * (r - 9), y + Math.sin(angle) * (r - 9));
    ctx.lineTo(x + Math.cos(angle) * (r - 3), y + Math.sin(angle) * (r - 3));
    ctx.stroke();
  }
  const fraction = Math.max(0, Math.min(1, (value - min) / (max - min)));
  const needle = Math.PI * 0.75 + fraction * Math.PI * 1.5;
  ctx.strokeStyle = '#ffb84e';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(needle) * (r - 13), y + Math.sin(needle) * (r - 13));
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x, y, 5, 0, 6.29);
  ctx.fill();
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#bfe3f5';
  ctx.fillText(label, x, y + r * 0.52);
  ctx.font = '800 19px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${Math.round(value)}${unit}`, x, y + r * 0.78);
}

export function drawCockpit(ctx, view) {
  const { w, h, flight } = view;
  // Windshield pillars and glareshield framing the fjord ahead.
  ctx.fillStyle = '#101a24';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(w * 0.16, 0);
  ctx.lineTo(w * 0.24, h * 0.62);
  ctx.lineTo(0, h * 0.78);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(w, 0);
  ctx.lineTo(w * 0.84, 0);
  ctx.lineTo(w * 0.76, h * 0.62);
  ctx.lineTo(w, h * 0.78);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(0, 0, w, h * 0.055);
  ctx.fillRect(w / 2 - 7, 0, 14, h * 0.5);

  // Instrument panel, lit amber and cyan against the polar night.
  const panelY = h * 0.66;
  const panel = ctx.createLinearGradient(0, panelY, 0, h);
  panel.addColorStop(0, '#1c2b38');
  panel.addColorStop(1, '#0a121c');
  ctx.fillStyle = panel;
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, panelY + 44);
  ctx.quadraticCurveTo(w / 2, panelY - 34, w, panelY + 44);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(126,232,250,0.5)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  gauge(ctx, w * 0.2, h * 0.845, 74, 'AIRSPEED', flight.speed, 0, 120, ' kt', '#7ee8fa');
  gauge(ctx, w * 0.8, h * 0.845, 74, 'ALTITUDE', flight.altitude, 0, 450, ' ft', '#7ee8fa');
  gauge(ctx, w * 0.345, h * 0.865, 56, 'ROTOR', flight.rotor, 80, 110, '%', '#ffb84e');
  gauge(ctx, w * 0.655, h * 0.865, 56, 'FUEL', flight.fuel, 0, 100, '%', flight.fuel < 25 ? '#ff5040' : '#8dff9e');

  // Artificial horizon in the middle, rolling with the aircraft.
  const hx = w / 2;
  const hy = h * 0.83;
  const hr = 82;
  ctx.save();
  ctx.beginPath();
  ctx.arc(hx, hy, hr, 0, 6.29);
  ctx.clip();
  ctx.translate(hx, hy);
  ctx.rotate((-flight.bank * Math.PI) / 180);
  ctx.fillStyle = '#2b7db8';
  ctx.fillRect(-hr - 20, -hr - 20 + flight.pitch * 3, (hr + 20) * 2, hr + 20);
  ctx.fillStyle = '#e8f2f8';
  ctx.fillRect(-hr - 20, flight.pitch * 3, (hr + 20) * 2, hr + 20);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-hr, flight.pitch * 3);
  ctx.lineTo(hr, flight.pitch * 3);
  ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = '#ffb84e';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(hx, hy, hr, 0, 6.29);
  ctx.stroke();
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(hx - 52, hy);
  ctx.lineTo(hx - 16, hy);
  ctx.lineTo(hx, hy + 12);
  ctx.lineTo(hx + 16, hy);
  ctx.lineTo(hx + 52, hy);
  ctx.stroke();

  // Compass strip across the glareshield.
  ctx.fillStyle = 'rgba(6,16,26,0.88)';
  rounded(ctx, w / 2 - 190, h * 0.615, 380, 40, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(126,232,250,0.6)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.font = '800 19px system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (let offset = -40; offset <= 40; offset += 10) {
    const heading = ((Math.round(flight.heading / 10) * 10 + offset) % 360 + 360) % 360;
    const x = w / 2 + offset * 4.4 - (flight.heading % 10) * 4.4;
    const cardinal = { 0: 'N', 90: 'E', 180: 'S', 270: 'W' }[heading];
    ctx.fillStyle = offset === 0 ? '#ffd23f' : '#d9eef9';
    ctx.fillText(cardinal || String(heading / 10).padStart(2, '0'), x, h * 0.615 + 28);
  }
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath();
  ctx.moveTo(w / 2 - 8, h * 0.615 - 2);
  ctx.lineTo(w / 2 + 8, h * 0.615 - 2);
  ctx.lineTo(w / 2, h * 0.615 + 9);
  ctx.closePath();
  ctx.fill();
}
