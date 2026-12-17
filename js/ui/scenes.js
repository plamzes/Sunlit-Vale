// Full-screen scenes: title, level select, level complete, game over, ending.
// Every screen has a gradient fallback if its background image is missing.
(function () {
  const cfg = GAME.config;

  function text(ctx, str, x, y, size, color, align) {
    ctx.font = "bold " + size + "px Georgia, serif";
    ctx.textAlign = align || "center";
    ctx.textBaseline = "middle";
    ctx.lineWidth = Math.max(3, size / 9);
    ctx.strokeStyle = "rgba(28,20,10,0.65)";
    ctx.strokeText(str, x, y);
    ctx.fillStyle = color || "#fff";
    ctx.fillText(str, x, y);
  }

  // Cover-fit an image across the canvas, or paint a gradient fallback.
  function backdrop(ctx, name, topColor, bottomColor) {
    const img = GAME.core.assets.get(name);
    if (img) {
      const s = Math.max(cfg.WIDTH / img.width, cfg.HEIGHT / img.height);
      const w = img.width * s;
      const h = img.height * s;
      ctx.drawImage(img, (cfg.WIDTH - w) / 2, (cfg.HEIGHT - h) / 2, w, h);
    } else {
      const g = ctx.createLinearGradient(0, 0, 0, cfg.HEIGHT);
      g.addColorStop(0, topColor);
      g.addColorStop(1, bottomColor);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, cfg.WIDTH, cfg.HEIGHT);
    }
  }

  function panel(ctx, w, h) {
    const x = (cfg.WIDTH - w) / 2;
    const y = (cfg.HEIGHT - h) / 2;
    ctx.fillStyle = "rgba(20,16,32,0.78)";
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(x, y, w, h, 18) : ctx.rect(x, y, w, h);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,217,61,0.5)";
    ctx.lineWidth = 3;
    ctx.stroke();
    return { x, y };
  }

  function drawTitle(ctx, time) {
    backdrop(ctx, "titleBg", "#8ec9f0", "#f7d9a0");
    ctx.fillStyle = "rgba(10,8,20,0.28)";
    ctx.fillRect(0, 0, cfg.WIDTH, cfg.HEIGHT);

    // Title with gold gradient
    ctx.save();
    ctx.font = "bold 108px Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const g = ctx.createLinearGradient(0, 200, 0, 320);
    g.addColorStop(0, "#fff3c4");
    g.addColorStop(0.5, "#ffd93d");
    g.addColorStop(1, "#c98a1e");
    ctx.lineWidth = 10;
    ctx.strokeStyle = "rgba(30,18,6,0.8)";
    ctx.strokeText("SUNLIT VALE", cfg.WIDTH / 2, 250);
    ctx.fillStyle = g;
    ctx.fillText("SUNLIT VALE", cfg.WIDTH / 2, 250);
    ctx.restore();

    text(ctx, "A tiny adventure in a painted world", cfg.WIDTH / 2, 340, 32, "#fdf6e3");

    if (Math.sin(time * 3) > -0.2) {
      text(ctx, "Press ENTER to start", cfg.WIDTH / 2, 560, 40, "#ffe9a8");
    }
    text(ctx, "Move: Arrows / WASD   \u00b7   Jump: Space / Z   \u00b7   Music: M", cfg.WIDTH / 2, 660, 22, "rgba(255,255,255,0.85)");
  }

  function drawSelect(ctx, time) {
    backdrop(ctx, "titleBg", "#8ec9f0", "#f7d9a0");
    ctx.fillStyle = "rgba(10,8,20,0.55)";
    ctx.fillRect(0, 0, cfg.WIDTH, cfg.HEIGHT);

    text(ctx, "Choose Your Adventure", cfg.WIDTH / 2, 130, 56, "#ffe9a8");

    const levels = GAME.world.levels.LEVELS || [];
    const sel = GAME.state.selectIndex;
    const cardW = 340;
    const cardH = 220;
    const gap = 60;
    const totalW = levels.length * cardW + (levels.length - 1) * gap;
    const startX = (cfg.WIDTH - totalW) / 2;

    levels.forEach((lv, i) => {
      const x = startX + i * (cardW + gap);
      const y = 260;
      const selected = i === sel;
      ctx.save();
      if (selected) {
        ctx.shadowColor = "#ffd93d";
        ctx.shadowBlur = 30;
      }
      ctx.fillStyle = selected ? "rgba(70,56,110,0.92)" : "rgba(28,22,48,0.85)";
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(x, y, cardW, cardH, 16) : ctx.rect(x, y, cardW, cardH);
      ctx.fill();
      ctx.strokeStyle = selected ? "#ffd93d" : "rgba(255,255,255,0.25)";
      ctx.lineWidth = selected ? 4 : 2;
      ctx.stroke();
      ctx.restore();

      text(ctx, "Level " + (i + 1), x + cardW / 2, y + 60, 30, "rgba(255,255,255,0.75)");
      text(ctx, lv.name, x + cardW / 2, y + 115, 34, selected ? "#ffe9a8" : "#fff");
    });

    text(ctx, "\u2190 \u2192 choose   \u00b7   ENTER play   \u00b7   ESC back", cfg.WIDTH / 2, 560, 26, "rgba(255,255,255,0.85)");
    if (Math.sin(time * 3) > 0) {
      text(ctx, "\u25bc", startX + sel * (cardW + gap) + cardW / 2, 510, 34, "#ffd93d");
    }
  }

  function drawComplete(ctx, time) {
    const S = GAME.state;
    panel(ctx, 620, 320);
    text(ctx, "Level Clear!", cfg.WIDTH / 2, cfg.HEIGHT / 2 - 100, 60, "#ffd93d");
    text(ctx, "Coins: " + S.coins + "    Score: " + S.score, cfg.WIDTH / 2, cfg.HEIGHT / 2 - 20, 32, "#fff");
    const last = S.levelIndex + 1 >= (GAME.world.levels.count ? GAME.world.levels.count() : 1);
    if (Math.sin(time * 3) > -0.2) {
      text(ctx, last ? "ENTER to finish" : "ENTER for next level", cfg.WIDTH / 2, cfg.HEIGHT / 2 + 80, 30, "#ffe9a8");
    }
  }

  function drawGameOver(ctx, time) {
    ctx.fillStyle = "rgba(40,8,12,0.72)";
    ctx.fillRect(0, 0, cfg.WIDTH, cfg.HEIGHT);
    text(ctx, "Game Over", cfg.WIDTH / 2, cfg.HEIGHT / 2 - 60, 84, "#ff6b6b");
    if (Math.sin(time * 3) > -0.2) {
      text(ctx, "ENTER to try again   \u00b7   ESC for level select", cfg.WIDTH / 2, cfg.HEIGHT / 2 + 50, 30, "#fff");
    }
  }

  function drawEnding(ctx, time) {
    backdrop(ctx, "titleBg", "#8ec9f0", "#f7d9a0");
    ctx.fillStyle = "rgba(10,8,20,0.45)";
    ctx.fillRect(0, 0, cfg.WIDTH, cfg.HEIGHT);
    text(ctx, "The End", cfg.WIDTH / 2, 260, 96, "#ffd93d");
    text(ctx, "Thanks for playing Sunlit Vale!", cfg.WIDTH / 2, 380, 36, "#fdf6e3");
    if (Math.sin(time * 3) > -0.2) {
      text(ctx, "ENTER to return to the title", cfg.WIDTH / 2, 540, 30, "#ffe9a8");
    }
  }

  GAME.ui.scenes = { drawTitle, drawSelect, drawComplete, drawGameOver, drawEnding };
})();
