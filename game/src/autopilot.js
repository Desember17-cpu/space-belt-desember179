// The screenshot pilot: a small scripted flyer that plays the real rules
// forward, so a screenshot scene is what a short game really looks like.
// A script is a list of phases; each phase runs until it is done:
//   { seek: { x, y }, near: 40 }   fly to a point, stop when this close
//   { hold: seconds }              stay put (braking thrust only)
//   { drill: seconds }             hold position and hold the drill down
//   { scan: true }                 fire the scanner once, at phase start
// The pilot only ever returns the same control shape the keyboard gives
// the world, so the scenes it stages are genuine play.

function seekControl(ship, tx, ty, arrive) {
  const dx = tx - ship.x;
  const dy = ty - ship.y;
  const d = Math.hypot(dx, dy);
  if (d < 1) return { ax: 0, ay: 0 };
  // Desired speed: fast far away, gentle near the point, so it brakes.
  const want = Math.min(300, Math.max(40, d * 1.2));
  const wvx = (dx / d) * want;
  const wvy = (dy / d) * want;
  let ax = (wvx - ship.vx) / 60;
  let ay = (wvy - ship.vy) / 60;
  const mag = Math.hypot(ax, ay);
  if (mag > 1) { ax /= mag; ay /= mag; }
  return { ax, ay };
}

function holdControl(ship) {
  let ax = -ship.vx / 90;
  let ay = -ship.vy / 90;
  const mag = Math.hypot(ax, ay);
  if (mag > 1) { ax /= mag; ay /= mag; }
  return { ax, ay };
}

export function createPilot(script) {
  let phase = 0;
  let phaseTime = 0;
  let scanned = false;
  return function pilot(state) {
    const ship = state.ship;
    while (phase < script.length) {
      const stepDef = script[phase];
      if (stepDef.scan && !scanned) {
        scanned = true;
        return { ax: 0, ay: 0, drill: false, scan: true };
      }
      if (stepDef.seek) {
        const d = Math.hypot(stepDef.seek.x - ship.x, stepDef.seek.y - ship.y);
        phaseTime += 1 / 60;
        // A rock can knock the ship off course: never let one leg eat the scene.
        if (d <= (stepDef.near ?? 40) || phaseTime >= (stepDef.timeout ?? 8)) {
          phase += 1;
          phaseTime = 0;
          scanned = false;
          continue;
        }
        const c = seekControl(ship, stepDef.seek.x, stepDef.seek.y);
        return { ...c, drill: false, scan: false };
      }
      if (stepDef.hold !== undefined || stepDef.drill !== undefined) {
        const limit = stepDef.hold ?? stepDef.drill;
        phaseTime += 1 / 60;
        if (phaseTime >= limit) {
          phase += 1;
          phaseTime = 0;
          scanned = false;
          continue;
        }
        const c = holdControl(ship);
        return { ...c, drill: stepDef.drill !== undefined, scan: false };
      }
      phase += 1;
    }
    const c = holdControl(ship);
    return { ...c, drill: false, scan: false };
  };
}

/** A point just outside a rock's drill range, on the side facing `from`. */
export function drillSpot(rock, from) {
  const a = Math.atan2(from.y - rock.y, from.x - rock.x);
  const d = rock.r + 52;
  return { x: rock.x + Math.cos(a) * d, y: rock.y + Math.sin(a) * d };
}
