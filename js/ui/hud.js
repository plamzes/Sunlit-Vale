// In-game HUD: hearts, coin counter, level name, star timer bar.
(function () {
  const cfg = GAME.config;

  function heartPath(ctx, cx, cy, r) {
    ctx.beginPath();
    ctx.moveTo(cx, cy + r * 0.9);
    ctx.bezierCurveTo(cx - r * 1.4, cy - r * 0.2, cx - r * 0.7, cy - r * 1.1, cx, cy - r * 0.35);
    ctx.bezierCurveTo(cx + r * 0.7, cy - r * 1.1, cx + r * 1.4, cy - r * 0.2, cx, cy + r * 0.9);
    ctx.closePath();
  }

  function drawHeart(ctx, x, y, full) {
    const img = GAME.core.assets.get(full ? "heartFull" : "heartEmpty");
    if (img) {
      ctx.drawImage(img, x, y, 46, 40);
    } else { // fallback heart
      ctx.fillStyle = full ? "#ff5d6c" : "rgba(255,255,255,0.28)";
      heartPath(ctx, x + 23, y + 21, 19);
      ctx.fill();
    }
  }

  function label(ctx, str, x, y, size, align) {
    ctx.font = "bold " + size + "px Georgia, serif";
    ctx.textAlign = align || "left";
    ctx.textBaseline = "middle";
    ctx.lineWidth = 5;
    ctx.strokeStyle = "rgba(25,18,8,0.6)";
    ctx.strokeText(str, x, y);
    ctx.fillStyle = "#fff";
    ctx.fillText(str, x, y);
  }

  function draw(ctx) {
    const S = GAME.state;

    // Hearts
    for (let i = 0; i < 3; i++) drawHeart(ctx, 18 + i * 54, 14, i < S.hearts);

    // Coin counter
    const coin = GAME.core.assets.get("coin0");
    if (coin) {
      ctx.drawImage(coin, 20, 66, 32, 32);
    } else {
      ctx.fillStyle = "#ffd93d";
      ctx.strokeStyle = "#c99a1e";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(36, 82, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    label(ctx, "\u00d7 " + S.coins, 62, 84, 26);

    // Level name
    if (S.level) label(ctx, S.level.name, cfg.WIDTH - 20, 30, 24, "right");

    // Star timer bar
    if (S.starTime > 0) {
      const w = 260;
      const x = cfg.WIDTH / 2 - w / 2;
      ctx.fillStyle = "rgba(0,0,0,0.35)";
      ctx.fillRect(x, 18, w, 14);
      ctx.fillStyle = "#ffd93d";
      ctx.fillRect(x + 2, 20, (w - 4) * Math.max(0, S.starTime / cfg.STAR_DURATION), 10);
    }
  }

  GAME.ui.hud = { draw };
})();
