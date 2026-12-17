// Pickups (coin / mushroom / star) and the level-end flag.
// Coins use the generated sprite frames; mushroom, star, and flag are
// code-drawn. Collection logic lives in main.js — this module owns motion
// and rendering only.
(function () {
  const T = GAME.config.TILE;

  function coinFrame(t) {
    const names = ["coin0", "coin1", "coin2"];
    const i = Math.floor((t || 0) * 8) % 3;
    return GAME.core.assets.get(names[i]);
  }

  function spawnFromBlock(S, tx, ty, kind) {
    if (!S || !S.items) return;
    S.items.push({
      type: kind,
      x: tx * T + T / 2 - 20,
      y: ty * T + 16,          // starts tucked inside the block
      w: 40, h: 40, vx: 0, vy: 0,
      t: Math.random() * 3,
      alive: true,
      emerge: 0.5,
      dir: 1,
    });
  }

  function update(S, dt) {
    const items = (S && S.items) || [];
    for (const it of items) {
      if (!it || !it.alive) continue;
      it.t += dt;
      if (it.type !== "mushroom") continue; // coin/star/flag are static

      if (it.emerge > 0) {
        // slide out of the block, then hand over to physics
        it.emerge -= dt;
        it.y -= 80 * dt;
        continue;
      }
      it.vx = it.dir * 100;
      it.vy = Math.min(it.vy + 2200 * dt, 1300);
      GAME.world.collision.move(S.level, it, dt);
      if (it.hitWall) it.dir = -it.hitWall;
    }
  }

  function drawCoin(ctx, it) {
    const bob = Math.sin(it.t * 3) * 4;
    const img = coinFrame(it.t);
    if (img) {
      ctx.drawImage(img, it.x, it.y + bob, it.w, it.h);
    } else { // fallback: simple gold disc
      ctx.fillStyle = "#ffd93d";
      ctx.strokeStyle = "#c99a1e";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(it.x + it.w / 2, it.y + it.h / 2 + bob, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  function drawMushroom(ctx, it) {
    const cx = it.x + it.w / 2;
    const by = it.y + it.h;
    // stem
    ctx.fillStyle = "#f4e3c2";
    ctx.beginPath();
    ctx.moveTo(cx - 12, by);
    ctx.quadraticCurveTo(cx - 14, by - 18, cx - 10, by - 22);
    ctx.lineTo(cx + 10, by - 22);
    ctx.quadraticCurveTo(cx + 14, by - 18, cx + 12, by);
    ctx.closePath();
    ctx.fill();
    // cap
    const grad = ctx.createLinearGradient(0, by - 44, 0, by - 16);
    grad.addColorStop(0, "#ff8a4d");
    grad.addColorStop(1, "#d84a2a");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(cx, by - 22, 22, 18, 0, Math.PI, 0);
    ctx.fill();
    // spots
    ctx.fillStyle = "rgba(255,240,210,0.9)";
    [[-10, -30], [4, -34], [12, -26]].forEach(([sx, sy]) => {
      ctx.beginPath();
      ctx.arc(cx + sx, by + sy, 4, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  function drawStarShape(ctx, cx, cy, outer, inner, rot) {
    ctx.beginPath();
    for (let k = 0; k < 5; k++) {
      const a1 = rot + (k * 2 * Math.PI) / 5 - Math.PI / 2;
      const a2 = a1 + Math.PI / 5;
      ctx.lineTo(cx + Math.cos(a1) * outer, cy + Math.sin(a1) * outer);
      ctx.lineTo(cx + Math.cos(a2) * inner, cy + Math.sin(a2) * inner);
    }
    ctx.closePath();
    ctx.fill();
  }

  function drawStar(ctx, it) {
    const cx = it.x + it.w / 2;
    const cy = it.y + it.h / 2 + Math.sin(it.t * 3) * 5;
    ctx.save();
    ctx.shadowColor = "#ffd93d";
    ctx.shadowBlur = 18;
    ctx.fillStyle = "#ffcf3d";
    drawStarShape(ctx, cx, cy, 22, 10, it.t * 1.5);
    ctx.fillStyle = "#fff3c4";
    drawStarShape(ctx, cx, cy, 11, 5, it.t * 1.5);
    ctx.restore();
  }

  function drawFlag(ctx, it, time) {
    const px = it.x + 6;             // pole x
    const top = it.y;
    const bottom = it.y + it.h;
    // pole
    const grad = ctx.createLinearGradient(px - 4, 0, px + 4, 0);
    grad.addColorStop(0, "#e8d9a0");
    grad.addColorStop(0.5, "#b89b4e");
    grad.addColorStop(1, "#8a6f30");
    ctx.fillStyle = grad;
    ctx.fillRect(px - 4, top, 8, it.h);
    // finial
    ctx.fillStyle = "#ffd93d";
    ctx.beginPath();
    ctx.arc(px, top - 6, 9, 0, Math.PI * 2);
    ctx.fill();
    // waving pennant
    const wave = Math.sin((time || 0) * 3) * 6;
    ctx.fillStyle = "#e04545";
    ctx.beginPath();
    ctx.moveTo(px + 4, top + 6);
    ctx.quadraticCurveTo(px + 46, top + 14 + wave, px + 74, top + 24 + wave);
    ctx.quadraticCurveTo(px + 40, top + 34 + wave * 0.5, px + 4, top + 46);
    ctx.closePath();
    ctx.fill();
    // mossy base
    ctx.fillStyle = "#4e7d3a";
    ctx.beginPath();
    ctx.ellipse(px, bottom - 2, 18, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function draw(ctx, it, time) {
    if (!it || !it.alive || !ctx) return;
    if (it.type === "coin") drawCoin(ctx, it);
    else if (it.type === "mushroom") drawMushroom(ctx, it);
    else if (it.type === "star") drawStar(ctx, it);
    else if (it.type === "flag") drawFlag(ctx, it, time);
  }

  GAME.entities.items = { spawnFromBlock, update, draw };
})();
