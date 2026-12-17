// Code-drawn enemies: walker beetle, flyer imp, spiky.
// All visuals are procedural paths — no image assets required.
(function () {
  const T = GAME.config.TILE;
  const cfg = GAME.config;

  const SIZES = {
    walker: { w: 64, h: 48 },
    flyer: { w: 60, h: 44 },
    spiky: { w: 56, h: 52 },
  };

  function create(type, tx, ty) {
    const s = SIZES[type] || SIZES.walker;
    const baseX = tx * T + (T - s.w) / 2;
    const baseY = (ty + 1) * T - s.h;
    return {
      type,
      x: baseX, y: baseY,
      w: s.w, h: s.h,
      vx: type === "walker" ? -70 : 0,
      vy: 0,
      baseX, baseY,
      anim: Math.random() * 10,
      alive: true,
      squishT: 0,
    };
  }

  function update(e, dt, level) {
    if (!e) return;
    e.anim += dt;
    if (!e.alive) { e.squishT += dt; return; }

    if (e.type === "walker") {
      e.vy = Math.min(e.vy + cfg.GRAVITY * dt, 1500);
      GAME.world.collision.move(level, e, dt);
      if (e.hitWall) e.vx = -e.vx; // bounced off a wall
      if (e.onGround) {
        // Turn at ledges so walkers don't stroll off platforms
        const aheadX = e.vx > 0 ? e.x + e.w + 6 : e.x - 6;
        const tx = Math.floor(aheadX / T);
        const below = GAME.world.collision.tileAt(level, tx, Math.floor((e.y + e.h + 6) / T));
        if (!GAME.world.collision.isSolidId(below)) e.vx = -e.vx;
      }
    } else if (e.type === "flyer") {
      // Gentle sine hover around the spawn point — no gravity needed
      e.x = e.baseX + Math.sin(e.anim * 0.6) * 90;
      e.y = e.baseY + Math.sin(e.anim * 2.3) * 42;
    } // spiky: stationary
  }

  function kill(e) {
    if (!e) return;
    e.alive = false;
    e.squishT = 0;
  }

  // ---- Drawing (origin at bottom-center) ----

  function drawWalker(ctx, e, dir) {
    const w = e.w, h = e.h;
    const legPhase = Math.sin(e.anim * 14);
    // legs
    ctx.strokeStyle = "#2d3b1f";
    ctx.lineWidth = 4;
    for (let i = -1; i <= 1; i++) {
      const swing = legPhase * (i === 0 ? 6 : 4);
      ctx.beginPath();
      ctx.moveTo(i * 14, -10);
      ctx.lineTo(i * 14 + swing, 0);
      ctx.stroke();
    }
    // body
    ctx.fillStyle = "#3c4a28";
    ctx.beginPath();
    ctx.ellipse(0, -h * 0.42, w * 0.46, h * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();
    // shell
    const grad = ctx.createLinearGradient(0, -h, 0, 0);
    grad.addColorStop(0, "#7cb84e");
    grad.addColorStop(1, "#4a7d2c");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(0, -h * 0.52, w * 0.42, h * 0.42, 0, Math.PI, 0);
    ctx.fill();
    // shell spots
    ctx.fillStyle = "rgba(30,60,15,0.55)";
    [[-12, -22], [6, -28], [16, -16]].forEach(([sx, sy]) => {
      ctx.beginPath();
      ctx.arc(sx, sy, 4, 0, Math.PI * 2);
      ctx.fill();
    });
    // eye
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(dir * 16, -h * 0.34, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#1c1c1c";
    ctx.beginPath();
    ctx.arc(dir * 18, -h * 0.34, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawFlyer(ctx, e) {
    const w = e.w, h = e.h;
    const flap = Math.sin(e.anim * 15);
    // wings
    ctx.fillStyle = "rgba(122,84,168,0.85)";
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * w * 0.3, -h * 0.55);
      ctx.rotate(side * flap * 0.7);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(side * w * 0.55, -h * 0.55, side * w * 0.7, -h * 0.05);
      ctx.quadraticCurveTo(side * w * 0.4, h * 0.1, 0, 0);
      ctx.fill();
      ctx.restore();
    }
    // body
    const grad = ctx.createRadialGradient(0, -h * 0.5, 4, 0, -h * 0.5, w * 0.42);
    grad.addColorStop(0, "#9a6fd0");
    grad.addColorStop(1, "#5e3d8f");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(0, -h * 0.5, w * 0.34, h * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
    // horns
    ctx.strokeStyle = "#3d2766";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-8, -h * 0.85); ctx.lineTo(-12, -h * 1.05);
    ctx.moveTo(8, -h * 0.85); ctx.lineTo(12, -h * 1.05);
    ctx.stroke();
    // glowing eyes
    ctx.fillStyle = "#7ef3e0";
    ctx.shadowColor = "#7ef3e0";
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(-8, -h * 0.52, 4, 0, Math.PI * 2);
    ctx.arc(8, -h * 0.52, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  function drawSpiky(ctx, e) {
    const w = e.w, h = e.h;
    const r = w * 0.36;
    const cx = 0, cy = -h * 0.5;
    // spikes
    ctx.fillStyle = "#4a3423";
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2 + Math.sin(e.anim) * 0.05;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(r * 0.7, -5);
      ctx.lineTo(r + 12, 0);
      ctx.lineTo(r * 0.7, 5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    // body
    const grad = ctx.createRadialGradient(cx - 6, cy - 6, 4, cx, cy, r);
    grad.addColorStop(0, "#8a6a48");
    grad.addColorStop(1, "#5d4128");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    // sleepy eyes
    ctx.strokeStyle = "#2a1c10";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 12, cy - 2); ctx.lineTo(cx - 4, cy - 2);
    ctx.moveTo(cx + 4, cy - 2); ctx.lineTo(cx + 12, cy - 2);
    ctx.stroke();
  }

  function draw(ctx, e) {
    if (!e || !ctx) return;
    ctx.save();
    ctx.translate(e.x + e.w / 2, e.y + e.h);
    if (!e.alive) {
      // squish-and-fade
      ctx.globalAlpha = Math.max(0, 1 - e.squishT / 0.5);
      ctx.scale(1, Math.max(0.15, 1 - e.squishT * 3));
    }
    if (e.type === "walker") drawWalker(ctx, e, e.vx >= 0 ? 1 : -1);
    else if (e.type === "flyer") drawFlyer(ctx, e);
    else drawSpiky(ctx, e);
    ctx.restore();
  }

  GAME.entities.enemies = { create, update, kill, draw };
})();
