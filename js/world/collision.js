// AABB tile collision with per-axis resolution.
// move() mutates the entity: x, y, vx, vy, onGround, hitWall, headHit.
(function () {
  const T = GAME.config.TILE;

  function tileAt(level, tx, ty) {
    if (!level || !level.tiles) return 6;
    if (tx < 0 || tx >= level.cols) return 6;      // level sides are walls
    if (ty < 0 || ty >= level.rows) return 0;       // sky + pits are open
    const row = level.tiles[ty];
    return row ? row[tx] || 0 : 0;
  }

  function isSolidId(id) { return id >= 1 && id <= 6; }
  function isPlatform(id) { return id === 7; }

  function move(level, ent, dt) {
    if (!level || !ent) return;
    ent.hitWall = 0;
    ent.headHit = null;

    // --- X axis ---
    const dx = (ent.vx || 0) * dt;
    if (dx !== 0) {
      ent.x += dx;
      if (dx > 0) {
        const tx = Math.floor((ent.x + ent.w) / T);
        for (let ty = Math.floor(ent.y / T); ty <= Math.floor((ent.y + ent.h - 1) / T); ty++) {
          if (isSolidId(tileAt(level, tx, ty))) {
            ent.x = tx * T - ent.w - 0.01;
            ent.vx = 0;
            ent.hitWall = 1;
            break;
          }
        }
      } else {
        const tx = Math.floor(ent.x / T);
        for (let ty = Math.floor(ent.y / T); ty <= Math.floor((ent.y + ent.h - 1) / T); ty++) {
          if (isSolidId(tileAt(level, tx, ty))) {
            ent.x = (tx + 1) * T + 0.01;
            ent.vx = 0;
            ent.hitWall = -1;
            break;
          }
        }
      }
    }

    // --- Y axis ---
    const dy = (ent.vy || 0) * dt;
    const prevBottom = ent.y + ent.h;
    ent.onGround = false;
    if (dy !== 0) {
      ent.y += dy;
      if (dy > 0) {
        const ty = Math.floor((ent.y + ent.h) / T);
        for (let tx = Math.floor(ent.x / T); tx <= Math.floor((ent.x + ent.w - 1) / T); tx++) {
          const id = tileAt(level, tx, ty);
          const platformCatch = isPlatform(id) && prevBottom <= ty * T + 6;
          if (isSolidId(id) || platformCatch) {
            ent.y = ty * T - ent.h - 0.01;
            ent.vy = 0;
            ent.onGround = true;
            break;
          }
        }
      } else {
        const ty = Math.floor(ent.y / T);
        for (let tx = Math.floor(ent.x / T); tx <= Math.floor((ent.x + ent.w - 1) / T); tx++) {
          if (isSolidId(tileAt(level, tx, ty))) {
            ent.y = (ty + 1) * T + 0.01;
            ent.vy = 0;
            ent.headHit = { tx, ty };
            break;
          }
        }
      }
    }
  }

  GAME.world.collision = { tileAt, isSolidId, isPlatform, move };
})();
