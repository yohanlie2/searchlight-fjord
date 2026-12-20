// Pure helicopter flight maths for Searchlight Fjord.
// No canvas, no DOM: every function here is exercised by tests/flight-model.test.mjs.

export const LIMITS = {
  minAltitude: 12,
  maxAltitude: 420,
  maxSpeed: 118, // knots, forward
  hoverSpeed: 16, // at or below this the winch can work
  channelHalfWidth: 1.35, // lateral units from fjord centreline to the cliff walls
};

export function clamp(value, low, high) {
  return Math.min(high, Math.max(low, value));
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function createFlight() {
  return {
    lateral: 0, // -1..1 across the fjord, 0 is the centreline
    altitude: 150, // feet above the ice
    verticalSpeed: 0, // feet per second, positive climbs
    speed: 62, // knots forward
    heading: 8, // degrees, compass
    bank: 0, // degrees, positive banks right
    pitch: 0, // degrees nose down positive
    collective: 0.55, // 0..1 rotor lift demand
    fuel: 100,
    hull: 100,
    rotor: 100, // percent Nr
    distance: 0, // metres flown on this leg
  };
}

// input: { bank: -1..1, collective: -1..1, throttle: -1..1 }
// wind: lateral gust strength, -1..1 (positive pushes the aircraft right)
export function stepFlight(flight, input, dt, wind = 0) {
  const f = { ...flight };
  const step = clamp(dt, 0, 0.05);

  const targetBank = clamp(input.bank, -1, 1) * 34;
  f.bank = lerp(f.bank, targetBank, 1 - Math.exp(-step * 3.2));
  f.heading = (f.heading + f.bank * step * 0.55 + 360) % 360;
  f.lateral = clamp(
    f.lateral + (f.bank / 34) * step * 0.42 + wind * step * 0.16,
    -LIMITS.channelHalfWidth,
    LIMITS.channelHalfWidth,
  );

  const throttle = clamp(input.throttle, -1, 1);
  const drag = throttle === 0 ? (54 - f.speed) * step * 0.12 : 0;
  f.speed = clamp(f.speed + throttle * step * 36 + drag, 0, LIMITS.maxSpeed);
  f.pitch = lerp(f.pitch, clamp((f.speed - 48) / 9, -4, 11), 1 - Math.exp(-step * 2.4));

  f.collective = clamp(f.collective + clamp(input.collective, -1, 1) * step * 0.85, 0.08, 1);
  // Translational lift: a helicopter climbs easier once it is moving.
  const liftBonus = clamp(f.speed / 70, 0, 1) * 5.5;
  const wantedVertical = (f.collective - 0.52) * 46 + liftBonus - 2.2;
  f.verticalSpeed = lerp(f.verticalSpeed, wantedVertical, 1 - Math.exp(-step * 1.9));
  f.altitude = clamp(f.altitude + f.verticalSpeed * step, LIMITS.minAltitude, LIMITS.maxAltitude);
  if (f.altitude <= LIMITS.minAltitude + 0.01 && f.verticalSpeed < 0) f.verticalSpeed = 0;
  if (f.altitude >= LIMITS.maxAltitude - 0.01 && f.verticalSpeed > 0) f.verticalSpeed = 0;

  f.rotor = clamp(96 + f.collective * 7 - Math.abs(f.bank) * 0.04, 88, 104);
  const burn = 0.34 + f.collective * 0.62 + (f.speed > 92 ? 0.28 : 0) + (f.speed < LIMITS.hoverSpeed ? 0.22 : 0);
  f.fuel = clamp(f.fuel - burn * step, 0, 100);
  f.distance += f.speed * 0.514 * step; // knots to metres per second
  return f;
}

// How steady the hover is over a rescue site, 0..1. The winch only pays out
// when this stays high, so a fast fly-past never rescues anybody.
export function hoverQuality(flight, site) {
  const lateralError = Math.abs(flight.lateral - site.lateral);
  const altitudeError = Math.abs(flight.altitude - site.hoverAltitude);
  const lateralScore = clamp(1 - lateralError / 0.55, 0, 1);
  const altitudeScore = clamp(1 - altitudeError / 95, 0, 1);
  const speedScore = clamp(1 - Math.max(0, flight.speed - 6) / 34, 0, 1);
  const sinkScore = clamp(1 - Math.max(0, -flight.verticalSpeed - 4) / 14, 0, 1);
  return clamp(lateralScore * 0.34 + altitudeScore * 0.3 + speedScore * 0.26 + sinkScore * 0.1, 0, 1);
}

export function isVortexRing(flight) {
  // Descending fast at low forward speed: the rotor settles into its own wash.
  return flight.speed < 18 && flight.verticalSpeed < -11 && flight.altitude > 45;
}

export function terrainRisk(flight) {
  const wall = Math.abs(flight.lateral);
  if (wall > 1.08 && flight.altitude < 210) return 'cliff';
  if (flight.altitude < 34 && flight.speed > 55) return 'ice';
  return null;
}

// Touchdown on the ice strip, graded the way a check pilot would write it up.
export function landingGrade(flight) {
  const centre = Math.abs(flight.lateral);
  const sink = Math.abs(Math.min(0, flight.verticalSpeed));
  let score = 100;
  score -= centre * 46;
  score -= Math.max(0, flight.speed - 14) * 1.5;
  score -= Math.max(0, sink - 3) * 6;
  score -= Math.abs(flight.bank) * 0.9;
  score = clamp(Math.round(score), 0, 100);
  const grade = score >= 90 ? 'S' : score >= 78 ? 'A' : score >= 62 ? 'B' : score >= 45 ? 'C' : 'D';
  const notes = [];
  notes.push(centre < 0.12 ? 'on the centreline lights' : centre < 0.35 ? 'inside the strip' : 'wide of the strip');
  notes.push(sink <= 3 ? 'feather touchdown' : sink <= 7 ? 'firm arrival' : 'heavy arrival');
  notes.push(flight.speed <= 16 ? 'hover taxi speed' : 'still travelling at touchdown');
  return { score, grade, notes };
}

export function rescuePoints(quality, seconds, fuelLeft) {
  return Math.round(420 + quality * 380 + Math.max(0, 90 - seconds) * 3 + fuelLeft * 2);
}
