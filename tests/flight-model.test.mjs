import assert from 'node:assert/strict';
import {
  createFlight, stepFlight, hoverQuality, isVortexRing, terrainRisk, landingGrade, rescuePoints,
} from '../game/src/flight-model.js';
import { MISSIONS, isFinalLeg } from '../game/src/missions.js';

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log(`ok ${passed} - ${name}`);
}

check('collective climbs and throttle speeds up', () => {
  let flight = createFlight();
  for (let i = 0; i < 240; i++) flight = stepFlight(flight, { bank: 0, collective: 1, throttle: 1 }, 1 / 60);
  assert.ok(flight.altitude > 190, `altitude ${flight.altitude}`);
  assert.ok(flight.speed > 95, `speed ${flight.speed}`);
  assert.ok(flight.fuel < 100);
});

check('banking right moves the aircraft right and turns heading', () => {
  let flight = createFlight();
  for (let i = 0; i < 180; i++) flight = stepFlight(flight, { bank: 1, collective: 0, throttle: 0 }, 1 / 60);
  assert.ok(flight.lateral > 0.4);
  assert.ok(flight.heading > 20);
});

check('a steady hover over the site scores near perfect, a fly-past does not', () => {
  const site = MISSIONS[0];
  const hover = { ...createFlight(), lateral: site.lateral, altitude: site.hoverAltitude, speed: 5, verticalSpeed: 0 };
  const flyPast = { ...hover, speed: 95, altitude: site.hoverAltitude + 120 };
  assert.ok(hoverQuality(hover, site) > 0.92);
  assert.ok(hoverQuality(flyPast, site) < 0.45);
});

check('vortex ring needs low speed and a fast descent', () => {
  assert.equal(isVortexRing({ ...createFlight(), speed: 8, verticalSpeed: -16, altitude: 160 }), true);
  assert.equal(isVortexRing({ ...createFlight(), speed: 70, verticalSpeed: -16, altitude: 160 }), false);
  assert.equal(isVortexRing({ ...createFlight(), speed: 8, verticalSpeed: -2, altitude: 160 }), false);
});

check('terrain risk flags cliff walls and low fast flight over ice', () => {
  assert.equal(terrainRisk({ ...createFlight(), lateral: 1.25, altitude: 120 }), 'cliff');
  assert.equal(terrainRisk({ ...createFlight(), lateral: 0, altitude: 24, speed: 80 }), 'ice');
  assert.equal(terrainRisk(createFlight()), null);
});

check('a centred gentle touchdown grades S, a wide heavy one grades low', () => {
  const gentle = landingGrade({ ...createFlight(), lateral: 0.03, speed: 9, verticalSpeed: -2, bank: 1 });
  const heavy = landingGrade({ ...createFlight(), lateral: 0.6, speed: 44, verticalSpeed: -13, bank: 18 });
  assert.equal(gentle.grade, 'S');
  assert.ok(heavy.score < gentle.score - 35);
});

check('rescue points reward steadiness and spare fuel', () => {
  assert.ok(rescuePoints(0.95, 40, 80) > rescuePoints(0.6, 80, 30));
});

check('the night is three rescues then the ice strip', () => {
  assert.equal(MISSIONS.length, 4);
  assert.equal(isFinalLeg(3), true);
  assert.equal(isFinalLeg(0), false);
  assert.equal(MISSIONS[2].needsLight, true);
});

console.log(`${passed} tests passed`);
