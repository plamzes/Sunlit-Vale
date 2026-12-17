// Small particle system: dust, sparkles, debris, confetti.
(function () {
  function create() { return { list: [] }; }

  function spawn(ps, x, y, opts) {
    if (!ps || !ps.list) return;
    ps.list.push({
      x, y,
      vx: opts.vx || 0,
      vy: opts.vy || 0,
      grav: opts.grav != null ? opts.grav : 900,
      life: 0,
      maxLife: opts.maxLife || 0.6,
      size: opts.size || 5,
      color: opts.color || "#ffffff",
      shape: opts.shape || "circle", // circle | rect | star
      spin: opts.spin || 0,
    });
  }

  function dust(ps, x, y, n) {
    for (let i = 0; i < n; i++) {
      spawn(ps, x, y, {
        vx: (Math.random() - 0.5) * 130,
        vy: -Math.random() * 90 - 20,
        grav: 300,
        maxLife: 0.35 + Math.random() * 0.3,
        size: 4 + Math.random() * 5,
        color: "rgba(235,225,205,0.85)",
      });
    }
  }

  function sparkle(ps, x, y, color, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 60 + Math.random() * 180;
      spawn(ps, x, y, {
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 60,
        grav: 250,
        maxLife: 0.5 + Math.random() * 0.4,
        size: 3 + Math.random() * 4,
        color: color || "#ffe066",
        shape: "star",
      });
    }
  }

  function debris(ps, x, y, colors, n) {
    for (let i = 0; i < n; i++) {
      spawn(ps, x, y, {
        vx: (Math.random() - 0.5) * 340,
        vy: -150 - Math.random() * 260,
        grav: 1100,
        maxLife: 0.7 + Math.random() * 0.4,
        size: 6 + Math.random() * 6,
        color: colors[i % colors.length],
        shape: "rect",
        spin: (Math.random() - 0.5) * 12,
      });
    }
  }

  function confetti(ps, x, y, n) {
    const colors = ["#ff6b6b", "#ffd93d", "#6bcb77", "#4d96ff", "#ff9f45"];
    for (let i = 0; i < n; i++) {
      spawn(ps, x, y, {
        vx: (Math.random() - 0.5) * 420,
        vy: -300 - Math.random() * 320,
        grav: 700,
        maxLife: 1.2 + Math.random(),
        size: 5 + Math.random() * 6,
        color: colors[i % colors.length],
        shape: "rect",
        spin: (Math.random() - 0.5) * 14,
      });
    }
  }

  function update(ps, dt) {
    if (!ps || !ps.list) return;
    const list = ps.list;
    for (let i = list.length - 1; i >= 0; i--) {
      const p = list[i];
      p.life += dt;
      if (p.life >= p.maxLife) { list.splice(i, 1); continue; }
      p.vy += p.grav * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }

  function drawStar(ctx, size) {
    ctx.beginPath();
    for (let k = 0; k < 5; k++) {
      const a1 = (k * 2 * Math.PI) / 5 - Math.PI / 2;
      const a2 = a1 + Math.PI / 5;
      ctx.lineTo(Math.cos(a1) * size, Math.sin(a1) * size);
      ctx.lineTo(Math.cos(a2) * size * 0.45, Math.sin(a2) * size * 0.45);
    }
    ctx.closePath();
    ctx.fill();
  }

  function draw(ctx, ps) {
    if (!ps || !ps.list || !ctx) return;
    for (const p of ps.list) {
      const t = Math.max(0, 1 - p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = t;
      ctx.fillStyle = p.color;
      ctx.translate(p.x, p.y);
      if (p.shape === "rect") {
        ctx.rotate(p.life * p.spin);
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
      } else if (p.shape === "star") {
        ctx.rotate(p.life * 6);
        drawStar(ctx, p.size);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.size * (0.5 + t * 0.5), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  GAME.entities.particles = { create, spawn, dust, sparkle, debris, confetti, update, draw };
})();
