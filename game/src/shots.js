// The screenshot scenes behind ?shot=a|b|c|d. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by
// the autopilot, so the frame is what a short game really looks like and
// the same seed always gives the same frame. The camera is snapped after
// the sim, so the framing is exact and the HUD never collides with the art.
//
//   a — the cover: the motherlode close-up, the ship drilling, gold veins.
//   b — the wide belt panorama: sun, planet, station and belt in one frame.
//   c — the bank: ore becoming credits at the station.
//   d — the scan: the pulse mid-flight, ore numbers lit up on the rocks.

import { MOTHERLODE, STEP } from './config.js';
import { createPilot, drillSpot } from './autopilot.js';
import { SCREEN_PLAY } from './render.js';

const HERO = MOTHERLODE;

/** Mission clock text, mm:ss of elapsed time. */
function clockText(seconds) {
  const s = Math.floor(seconds);
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

/** Restamp the log lines written before staging to the staged start time. */
function restamp(state) {
  for (const entry of state.log) entry.clock = clockText(state.elapsed);
}

/** Run the pilot for `seconds` of fixed steps. */
function playFor(world, pilot, seconds) {
  const steps = Math.round(seconds / STEP);
  for (let index = 0; index < steps; index += 1) {
    world.step(STEP, pilot(world.state));
  }
}

function heroRock(world) {
  return world.state.rocks.find((rock) => rock.hero);
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * Any other name stages the cover.
 */
export function stageShot(name, world) {
  if (name === 'b') return stagePanorama(world);
  if (name === 'c') return stageBank(world);
  if (name === 'd') return stageScan(world);
  return stageMotherlode(world);
}

function stageMotherlode(world) {
  world.reset();
  const state = world.state;
  // 12:34 left on the clock when the shutter falls, after 7 s of play.
  state.elapsed = 900 - 754 - 7;
  restamp(state);
  const ship = state.ship;
  ship.ore = 128;
  ship.credits = 212;
  ship.fuel = 78;
  ship.hull = 92;
  const spot = drillSpot(heroRock(world), { x: 1200, y: 1000 });
  ship.x = spot.x;
  ship.y = spot.y;
  ship.vx = 0;
  ship.vy = 0;
  state.camera.zoom = 1.25;
  const pilot = createPilot([{ scan: true }, { drill: 7 }]);
  playFor(world, pilot, 7);
  // Frame the rock and the drilling ship; the banner has already faded,
  // and the log keeps the discovery.
  state.bannerT = 0;
  state.camera = { x: 1520, y: 800, zoom: 1.25 };
  return { screen: SCREEN_PLAY };
}

function stagePanorama(world) {
  world.reset();
  const state = world.state;
  // 11:02 left when the shutter falls, after 18 s of play. The scan fires
  // near the end, so its banner and the lit ore numbers are still visible.
  state.elapsed = 900 - 662 - 18;
  restamp(state);
  const ship = state.ship;
  ship.ore = 64;
  ship.credits = 148;
  ship.fuel = 84;
  ship.hull = 96;
  state.camera.zoom = 0.5;
  const pilot = createPilot([
    { seek: { x: 700, y: 1200 }, near: 60, timeout: 4 },
    { seek: { x: 1230, y: 900 }, near: 40, timeout: 6 },
    { hold: 9 },
    { scan: true },
    { hold: 2 },
  ]);
  playFor(world, pilot, 18);
  // The whole world width in one frame: sun, planet, station, belt.
  // The camera sits a touch low and left so the planet's globe clears
  // the top edge and the sun clears the ore panel.
  state.camera = { x: 1200, y: 660, zoom: 0.5 };
  return { screen: SCREEN_PLAY };
}

function stageBank(world) {
  world.reset();
  const state = world.state;
  // 09:47 left when the shutter falls, after 8 s of play.
  state.elapsed = 900 - 587 - 8;
  restamp(state);
  const ship = state.ship;
  ship.x = 700;
  ship.y = 1000;
  ship.ore = 96;
  ship.credits = 310;
  ship.fuel = 55;
  ship.hull = 98;
  state.camera.zoom = 1.1;
  const pilot = createPilot([
    { seek: { x: 400, y: 1000 }, near: 20 },
    { hold: 6 },
  ]);
  playFor(world, pilot, 8);
  state.bannerT = 0;
  state.camera = { x: 582, y: 1000, zoom: 1.1 };
  return { screen: SCREEN_PLAY };
}

function stageScan(world) {
  world.reset();
  const state = world.state;
  // 10:15 left when the shutter falls, after 2 s of play: the pulse is
  // mid-flight and the ore numbers are still lit. The ship sits west of
  // the motherlode, so the hero rock reads at the frame's right edge
  // without touching it.
  state.elapsed = 900 - 615 - 2;
  restamp(state);
  const ship = state.ship;
  ship.x = 1050;
  ship.y = 950;
  ship.vx = 0;
  ship.vy = 0;
  ship.ore = 41;
  ship.credits = 96;
  ship.fuel = 71;
  ship.hull = 100;
  state.camera.zoom = 0.85;
  const pilot = createPilot([{ hold: 1.2 }, { scan: true }, { hold: 0.8 }]);
  playFor(world, pilot, 2);
  state.bannerT = 0;
  state.camera = { x: 1050, y: 950, zoom: 0.85 };
  return { screen: SCREEN_PLAY };
}
