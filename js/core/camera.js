// Smooth-follow camera with velocity look-ahead, level clamping, and shake.
(function () {
  const cfg = GAME.config;

  function create() {
    return { x: 0, y: 0, lookX: 0, shake: 0 };
  }

  function clampTo(cam, level) {
    if (!cam || !level) return;
    const maxX = Math.max(0, level.cols * cfg.TILE - cfg.WIDTH);
    const maxY = Math.max(0, level.rows * cfg.TILE - cfg.HEIGHT);
    cam.x = Math.max(0, Math.min(maxX, cam.x));
    cam.y = Math.max(0, Math.min(maxY, cam.y));
  }

  function targetPos(cam, p, level) {
    return {
      x: p.x + p.w / 2 - cfg.WIDTH / 2 + cam.lookX,
      y: p.y + p.h / 2 - cfg.HEIGHT * 0.55,
    };
  }

  // Instantly center on the player (level start / respawn).
  function snap(cam, p, level) {
    if (!cam || !p || !level) return;
    cam.lookX = 0;
    const t = targetPos(cam, p, level);
    cam.x = t.x;
    cam.y = t.y;
    clampTo(cam, level);
  }

  function update(cam, p, dt, level) {
    if (!cam || !p || !level) return;
    const look = Math.max(-140, Math.min(140, (p.vx || 0) * 0.35));
    cam.lookX += (look - cam.lookX) * Math.min(1, dt * 3);
    const t = targetPos(cam, p, level);
    cam.x += (t.x - cam.x) * Math.min(1, dt * 6);
    cam.y += (t.y - cam.y) * Math.min(1, dt * 4);
    clampTo(cam, level);
    if (cam.shake > 0) cam.shake = Math.max(0, cam.shake - dt * 40);
  }

  function shake(cam, amount) {
    if (cam) cam.shake = Math.max(cam.shake, amount);
  }

  // Call apply() before drawing world-space content, then ctx.restore().
  function apply(ctx, cam) {
    ctx.save();
    if (!cam) return;
    const sx = cam.shake > 0 ? (Math.random() - 0.5) * cam.shake : 0;
    const sy = cam.shake > 0 ? (Math.random() - 0.5) * cam.shake : 0;
    ctx.translate(-Math.round(cam.x + sx), -Math.round(cam.y + sy));
  }

  GAME.world.camera = { create, snap, update, shake, apply, clampTo };
})();
