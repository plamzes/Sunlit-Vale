// Boot, scene state machine, and the main loop.
(function () {
  const cfg = GAME.config;
  const S = GAME.state;

  const canvas = document.getElementById("game");
  if (!canvas) {
    console.error("[main] canvas #game not found");
    return;
  }
  const ctx = canvas.getContext("2d");

  // ---- Fully initialize every state object BEFORE the loop starts ----
  S.particles = GAME.entities.particles.create();
  S.camera = GAME.world.camera.create();
  S.level = null;
  S.player = null;
  S.enemies = [];
  S.items = [];
  S.scene = "title";

  // Surface runtime errors on the page (handy for headless verification).
  window.addEventListener("error", (e) => {
    const div = document.createElement("div");
    div.id = "game-error";
    div.textContent = "ERROR: " + e.message;
    document.body.appendChild(div);
  });

  function overlap(a, b) {
    return !!(a && b && a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y);
  }

  function startLevel(i) {
    const def = GAME.world.levels.LEVELS[i];
    if (!def) return;
    S.levelIndex = i;
    S.level = GAME.world.levels.parse(def);
    S.hearts = 3;
    S.coins = 0;
    S.score = 0;
    S.big = false;
    S.starTime = 0;
    S.invulnTime = 0;
    S.enemies = (S.level.enemies || []).map((e) => GAME.entities.enemies.create(e.type, e.tx, e.ty));
    S.items = (S.level.items || []).slice();
    const [px, py] = S.level.spawns.player;
    S.player = GAME.entities.player.create(px, py);
    GAME.world.camera.snap(S.camera, S.player, S.level);
    GAME.core.audio.startMusic();
    S.scene = "playing";
  }

  function hurtPlayer() {
    if (!S.player || S.invulnTime > 0 || S.starTime > 0) return;
    GAME.core.audio.play("hurt");
    S.player.hurtFlash = 0.4;
    GAME.world.camera.shake(S.camera, 12);
    if (S.big) {
      // Mushroom protects once: shrink instead of losing a heart
      S.big = false;
      GAME.entities.player.setBig(S.player, false);
      S.invulnTime = 1.5;
      return;
    }
    S.hearts--;
    S.invulnTime = 1.5;
    if (S.hearts <= 0) {
      GAME.core.audio.play("death");
      S.scene = "gameover";
    }
  }

  function fellInPit() {
    if (!S.player || !S.level) return;
    S.hearts--;
    GAME.core.audio.play("death");
    GAME.world.camera.shake(S.camera, 10);
    if (S.hearts <= 0) {
      S.scene = "gameover";
      return;
    }
    const [px, py] = S.level.spawns.player;
    S.player = GAME.entities.player.create(px, py);
    S.invulnTime = 1.0;
    GAME.world.camera.snap(S.camera, S.player, S.level);
  }

  function completeLevel() {
    if (!S.player) return;
    GAME.core.audio.play("win");
    GAME.entities.particles.confetti(S.particles, S.player.x + S.player.w / 2, S.player.y, 70);
    S.scene = "complete";
  }

  function updatePlaying(dt) {
    if (!S.level || !S.player) return;
    const P = GAME.entities.particles;

    GAME.entities.player.update(S.player, dt, S.level);

    // Pit death (fall below the map)
    if (S.player.y > S.level.rows * cfg.TILE + 240) {
      fellInPit();
      return;
    }

    // Enemies
    for (const e of S.enemies) {
      if (!e || !e.alive) continue;
      GAME.entities.enemies.update(e, dt, S.level);
      if (!overlap(S.player, e)) continue;
      if (S.starTime > 0) {
        GAME.entities.enemies.kill(e);
        S.score += 200;
        GAME.core.audio.play("stomp");
        P.sparkle(S.particles, e.x + e.w / 2, e.y + e.h / 2, "#ffd93d", 12);
      } else if (e.type !== "spiky" && S.player.vy > 0 && (S.player.y + S.player.h) - e.y < e.h * 0.6) {
        // Stomp!
        GAME.entities.enemies.kill(e);
        S.player.vy = -650;
        S.score += 200;
        GAME.core.audio.play("stomp");
        P.dust(S.particles, e.x + e.w / 2, e.y + e.h, 8);
      } else {
        hurtPlayer();
      }
    }
    S.enemies = S.enemies.filter((e) => e.alive || e.squishT < 0.5);

    // Items
    GAME.entities.items.update(S, dt);
    for (const it of S.items) {
      if (!it || !it.alive || !overlap(S.player, it)) continue;
      if (it.type === "flag") { completeLevel(); continue; }
      if (it.emerge > 0) continue; // can't collect while sliding out of a block
      it.alive = false;
      if (it.type === "coin") {
        S.coins++;
        S.score += 100;
        GAME.core.audio.play("coin");
        P.sparkle(S.particles, it.x + it.w / 2, it.y + it.h / 2, "#ffe066", 8);
      } else if (it.type === "mushroom") {
        if (!S.big) {
          S.big = true;
          GAME.entities.player.setBig(S.player, true);
        }
        S.score += 500;
        GAME.core.audio.play("powerup");
        P.sparkle(S.particles, it.x + it.w / 2, it.y + it.h / 2, "#ff9a5c", 14);
      } else if (it.type === "star") {
        S.starTime = cfg.STAR_DURATION;
        GAME.core.audio.play("star");
        P.sparkle(S.particles, it.x + it.w / 2, it.y + it.h / 2, "#ffd93d", 16);
      }
    }

    GAME.world.camera.update(S.camera, S.player, dt, S.level);
    P.update(S.particles, dt);
  }

  // ---- Rendering ----

  function coverDraw(ctx, img) {
    const s = Math.max(cfg.WIDTH / img.width, cfg.HEIGHT / img.height);
    const w = img.width * s;
    const h = img.height * s;
    ctx.drawImage(img, (cfg.WIDTH - w) / 2, (cfg.HEIGHT - h) / 2, w, h);
  }

  function drawParallax(ctx, name, factor, heightFactor) {
    const img = GAME.core.assets.get(name);
    if (!img) return;
    const camX = S.camera ? S.camera.x : 0;
    const h = cfg.HEIGHT * heightFactor;
    const w = h * (img.width / img.height);
    const y = cfg.HEIGHT - h;
    let x = -((camX * factor) % w);
    if (x > 0) x -= w;
    for (; x < cfg.WIDTH; x += w) ctx.drawImage(img, x, y, w, h);
  }

  function drawPlaying(ctx) {
    // Sky
    const sky = GAME.core.assets.get("bgSky");
    if (sky) {
      coverDraw(ctx, sky);
    } else {
      const g = ctx.createLinearGradient(0, 0, 0, cfg.HEIGHT);
      g.addColorStop(0, "#a8d8f0");
      g.addColorStop(1, "#fde9c8");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, cfg.WIDTH, cfg.HEIGHT);
    }
    // Parallax layers
    drawParallax(ctx, "bgFar", 0.15, 0.9);
    drawParallax(ctx, "bgMid", 0.38, 1.0);

    // World space
    const cam = S.camera;
    GAME.world.camera.apply(ctx, cam);
    GAME.world.tiles.draw(ctx, S.level, cam ? cam.x : 0, cam ? cam.y : 0, S.time);
    for (const it of S.items || []) GAME.entities.items.draw(ctx, it, S.time);
    for (const e of S.enemies || []) GAME.entities.enemies.draw(ctx, e);
    GAME.entities.player.draw(ctx, S.player);
    GAME.entities.particles.draw(ctx, S.particles);
    ctx.restore();

    GAME.ui.hud.draw(ctx);
  }

  // Verification hook: index.html#autostart jumps straight into gameplay
  // (optionally #autostart-level=1). Used for headless testing; harmless otherwise.
  if (window.location.hash.indexOf("autostart") !== -1) {
    const m = window.location.hash.match(/level=(\d+)/);
    const idx = m ? parseInt(m[1], 10) || 0 : 0;
    setTimeout(() => startLevel(idx), 300);
  }

  // ---- Main loop ----

  let last = performance.now();

  function stepFrame(now) {
    const dt = Math.min(0.033, Math.max(0, (now - last) / 1000));
    last = now;
    S.time += dt;

    const inp = GAME.core.input;
    if (inp.pressed("music")) GAME.core.audio.toggleMusic();

    // Scene logic
    switch (S.scene) {
      case "title":
        if (inp.pressed("confirm")) S.scene = "select";
        break;
      case "select": {
        const count = GAME.world.levels.count();
        if (inp.pressed("left")) S.selectIndex = (S.selectIndex + count - 1) % count;
        if (inp.pressed("right")) S.selectIndex = (S.selectIndex + 1) % count;
        if (inp.pressed("confirm")) startLevel(S.selectIndex);
        if (inp.pressed("back")) S.scene = "title";
        break;
      }
      case "playing":
        if (inp.pressed("back")) {
          GAME.core.audio.stopMusic();
          S.scene = "select";
        } else {
          updatePlaying(dt);
        }
        break;
      case "complete":
        if (inp.pressed("confirm")) {
          if (S.levelIndex + 1 < GAME.world.levels.count()) startLevel(S.levelIndex + 1);
          else S.scene = "ending";
        }
        if (inp.pressed("back")) S.scene = "select";
        break;
      case "gameover":
        if (inp.pressed("confirm")) startLevel(S.levelIndex);
        if (inp.pressed("back")) S.scene = "select";
        break;
      case "ending":
        if (inp.pressed("confirm")) S.scene = "title";
        break;
    }

    // Draw
    ctx.clearRect(0, 0, cfg.WIDTH, cfg.HEIGHT);
    switch (S.scene) {
      case "title": GAME.ui.scenes.drawTitle(ctx, S.time); break;
      case "select": GAME.ui.scenes.drawSelect(ctx, S.time); break;
      case "playing": drawPlaying(ctx); break;
      case "complete": drawPlaying(ctx); GAME.ui.scenes.drawComplete(ctx, S.time); break;
      case "gameover": drawPlaying(ctx); GAME.ui.scenes.drawGameOver(ctx, S.time); break;
      case "ending": GAME.ui.scenes.drawEnding(ctx, S.time); break;
    }

    inp.endFrame();
  }

  // Debug hook used by the headless smoke test (harmless in normal play).
  GAME.debug = {
    startLevel,
    step: (now) => stepFrame(now != null ? now : performance.now()),
  };

  function loop(now) {
    stepFrame(now);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
