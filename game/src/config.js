// SABUK BATU v3 — every tuning number and colour in one place.
// The camera shows a 1280x720 window onto a 2560x1440 world, so the belt
// is a place you travel through, not a single screen. The renderer scales
// the 1280x720 window to the browser, so no rule below depends on the
// screen size. All text in the game is Indonesian.

export const VIEW = { width: 1280, height: 720 };
export const WORLD = { width: 2560, height: 1440 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** A mission lasts 15 minutes; the HUD counts down from 15:00. */
export const MISSION_TIME = 900;
/** Credits that end the mission in success when deposited at the bank. */
export const TARGET_CREDITS = 500;

export const SHIP = {
  radius: 16,
  thrust: 300,
  maxSpeed: 360,
  drag: 0.1,
  turnRate: 5.4,
  fuelMax: 100,
  fuelDrain: 1.5,
  hullMax: 100,
  drillRange: 54,
  drillRate: 14,
  scanCost: 2,
  scanCooldown: 3,
  scanRadius: 720,
};

export const STATION = { x: 230, y: 1000, radius: 190, refuelRate: 22, depositRate: 40 };
export const MOTHERLODE = { x: 1500, y: 780, radius: 190, ore: 400 };
export const PLANET = { x: 2260, y: 250, radius: 235, name: 'PLANET KIRANA' };
export const SUN = { x: 170, y: 130 };

/** The belt's dense heart: rocks inside it are richer, and the HUD names it. */
export const DENSE_ZONE = { x: 1500, y: 880, rx: 720, ry: 330 };

export const BELT = { rocks: 150, xMin: 350, xMax: 2450 };

/** Three stone colours, so the belt reads as rock, not flat shapes. */
export const ROCK_COLORS = [
  { base: '#8a8f98', dark: '#5d6169', light: '#b9bec7', crater: '#6b6f77' },
  { base: '#8d6e52', dark: '#5f4a37', light: '#b3947a', crater: '#6e5540' },
  { base: '#9a5f46', dark: '#6b4030', light: '#c08368', crater: '#7c4c38' },
];
export const GOLD = '#f2c94c';
export const GOLD_DIM = '#8a742a';

export const PALETTE = {
  backdrop: '#04060d',
  spaceTop: '#0a1024',
  spaceBottom: '#03040a',
  nebulaA: 'rgba(88, 60, 160, 0.20)',
  nebulaB: 'rgba(24, 120, 130, 0.16)',
  nebulaC: 'rgba(150, 60, 90, 0.12)',
  panel: 'rgba(6, 12, 24, 0.78)',
  panelEdge: 'rgba(140, 170, 220, 0.35)',
  text: '#eef1f5',
  muted: '#9aa5b5',
  gold: GOLD,
  fuel: '#4fc3f7',
  hull: '#7ee081',
  danger: '#e5534b',
  station: '#7ee0d2',
  ice: '#a8d8ea',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'sabuk-batu.best';

/** Discovery sites: each one pays a bonus and writes a log line when found. */
export const SITES = [
  { kind: 'derelict', x: 2050, y: 1150, r: 60, name: 'BANGKAI KAPAL KALA', bonus: 60 },
  { kind: 'ice', x: 700, y: 1250, r: 90, name: 'LADANG ES', bonus: 40 },
  { kind: 'beacon', x: 2350, y: 1220, r: 46, name: 'SUAR KUNO', bonus: 80 },
];

/** Fuel cells drifting in the belt: +30 fuel each, found by flying, not by menu. */
export const FUEL_CELLS = [
  { x: 900, y: 700 },
  { x: 1750, y: 1050 },
  { x: 2150, y: 650 },
];

/** The seed every screenshot scene and every fresh world uses. */
export const WORLD_SEED = 7;
