// The night's tasking: three winch rescues up the fjord, then home to the ice strip.
// Each leg is flown toward a flare; overshooting at speed costs a go-around.

export const MISSIONS = [
  {
    id: 'flare-boat',
    callsign: 'RESCUE 1',
    title: 'Fishing boat taking water',
    brief: 'Red flare off the east shore. Hover over the boat, hold her steady, winch the skipper up.',
    legMetres: 2600,
    lateral: 0.42,
    hoverAltitude: 120,
    wind: 0.18,
    snow: 0.15,
    needsLight: false,
    survivor: 'Skipper',
    colour: '#ff5a4e',
  },
  {
    id: 'cliff-ledge',
    callsign: 'RESCUE 2',
    title: 'Climber on the west ledge',
    brief: 'Gusts spill off the cliff here. Small corrections, patient collective, no big banks.',
    legMetres: 3400,
    lateral: -0.58,
    hoverAltitude: 190,
    wind: 0.62,
    snow: 0.35,
    needsLight: false,
    survivor: 'Climber',
    colour: '#ffb84e',
  },
  {
    id: 'iceberg',
    callsign: 'RESCUE 3',
    title: 'Kayaker on the iceberg',
    brief: 'Snow squall swallows the flare. Searchlight on (L) or the winch crew cannot see the cable.',
    legMetres: 3800,
    lateral: 0.18,
    hoverAltitude: 95,
    wind: 0.4,
    snow: 0.95,
    needsLight: true,
    survivor: 'Kayaker',
    colour: '#7ee8fa',
  },
  {
    id: 'ice-strip',
    callsign: 'RTB',
    title: 'Land on the ice strip',
    brief: 'Three souls aboard. Centreline lights, gentle sink, hover speed at touchdown.',
    legMetres: 3000,
    lateral: 0,
    hoverAltitude: 40,
    wind: 0.25,
    snow: 0.25,
    needsLight: false,
    survivor: null,
    colour: '#b8ff9e',
  },
];

export function missionAt(index) {
  return MISSIONS[Math.min(index, MISSIONS.length - 1)];
}

export function isFinalLeg(index) {
  return index >= MISSIONS.length - 1;
}
