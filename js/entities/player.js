// Player: physics (coyote time + jump buffering + variable jump height),
// sprite rendering with code-drawn fallback, code-animated run.
(function () {
  const cfg = GAME.config;

  function create(px, py) {
    return {
      x: px || 0,
      y: py || 0,
      w: cfg.PLAYER_W,
      h: GAME.state.big ? cfg.PLAYER_H_BIG : cfg.PLAYER_H_SMALL,
      vx: 0,
      vy: 0,
      facing: 1,
      onGround: false,
      coyote: 0,
      buffer: 0,
      anim: 0,        // run-cycle timer (drives code animation)
      hurtFlash: 0,
      headHit: null,
    };
  }

  // Grow/shrink while keeping the feet planted.
  function setBig(p, big) {
    if (!p) return;
    const newH = big ? cfg.PLAYER_H_BIG : cfg.PLAYER_H_SMALL;
    p.y += p.h - newH;
    p.h = newH;
  }

  function onHeadHit(p) {
    const S = GAME.state;
    if (!p.headHit || !S.level) return;
    const { tx, ty } = p.headHit;
    const col = GAME.world.collision;
    const id = col.tileAt(S.level, tx, ty);
    const cx = tx * cfg.TILE + cfg.TILE / 2;
    const cy = ty * cfg.TILE;

    if (id === 4) { // question block -> used block + contents
      S.level.tiles[ty][tx] = 5;
      const kind = (S.level.contents && S.level.contents[tx + "," + ty]) || "coin";
      if (kind === "coin") {
        S.coins++;
        S.score += 100;
        GAME.core.audio.play("coin");
        GAME.entities.particles.sparkle(S.particles, cx, cy, "#ffe066", 10);
      } else {
        GAME.core.audio.play(kind === "star" ? "star" : "powerup");
        GAME.entities.items.spawnFromBlock(S, tx, ty, kind);
      }
    } else if (id === 3) { // brick -> smash
      S.level.tiles[ty][tx] = 0;
      S.score += 50;
      GAME.core.audio.play("brick");
      GAME.entities.particles.debris(S.particles, cx, cy + cfg.TILE / 2,
        ["#c05a3c", "#8f3f28", "#e08a6a"], 10);
      GAME.world.camera.shake(S.camera, 5);
    }
  }

  function update(p, dt, level) {
    if (!p) return;
    const S = GAME.state;
    const inp = GAME.core.input;
    const dir = (inp.isDown("right") ? 1 : 0) - (inp.isDown("left") ? 1 : 0);

    // Horizontal movement
    const accel = p.onGround ? cfg.ACCEL_GROUND : cfg.ACCEL_AIR;
    if (dir !== 0) {
      p.vx += dir * accel * dt;
      p.vx = Math.max(-cfg.MOVE_SPEED, Math.min(cfg.MOVE_SPEED, p.vx));
      p.facing = dir;
    } else {
      const f = cfg.FRICTION * dt;
      if (Math.abs(p.vx) <= f) p.vx = 0;
      else p.vx -= Math.sign(p.vx) * f;
    }

    // Jumping: buffered press + coyote grace for a forgiving feel
    if (inp.pressed("jump")) p.buffer = cfg.JUMP_BUFFER;
    if (p.buffer > 0) p.buffer -= dt;
    p.coyote = p.onGround ? cfg.COYOTE_TIME : p.coyote - dt;

    if (p.buffer > 0 && p.coyote > 0) {
      p.vy = cfg.JUMP_VELOCITY;
      p.buffer = 0;
      p.coyote = 0;
      p.onGround = false;
      GAME.core.audio.play("jump");
      GAME.entities.particles.dust(S.particles, p.x + p.w / 2, p.y + p.h, 6);
    }
    // Variable jump height: release early to cut the jump short
    if (!inp.isDown("jump") && p.vy < -300) p.vy = -300;

    p.vy = Math.min(p.vy + cfg.GRAVITY * dt, cfg.MAX_FALL);
    GAME.world.collision.move(level, p, dt);
    onHeadHit(p);

    // Run animation timer + occasional foot dust
    if (p.onGround && Math.abs(p.vx) > 40) {
      p.anim += dt * (Math.abs(p.vx) / cfg.MOVE_SPEED);
      if (Math.random() < dt * 7) {
        GAME.entities.particles.dust(S.particles, p.x + p.w / 2 - p.facing * 14, p.y + p.h, 1);
      }
    } else if (p.onGround) {
      p.anim = 0;
    }

    // Timers
    if (S.invulnTime > 0) S.invulnTime -= dt;
    if (S.starTime > 0) {
      S.starTime -= dt;
      if (Math.random() < dt * 18) {
        GAME.entities.particles.sparkle(S.particles,
          p.x + Math.random() * p.w, p.y + Math.random() * p.h, "#ffd93d", 1);
      }
    }
    p.hurtFlash = Math.max(0, p.hurtFlash - dt);
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // Procedural hero used only if the sprite frames are missing.
  function drawFallback(ctx, p, h, bob) {
    const w = p.w;
    ctx.fillStyle = "#3f7d4e"; // tunic
    roundRect(ctx, -w / 2, -h * 0.72 + bob, w, h * 0.72, 9);
    ctx.fill();
    ctx.fillStyle = "#f2c9a0"; // face
    ctx.beginPath();
    ctx.arc(0, -h * 0.8 + bob, w * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#c0392b"; // hat
    ctx.beginPath();
    ctx.ellipse(2, -h * 0.92 + bob, w * 0.42, h * 0.1, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#2b2b2b"; // eye
    ctx.beginPath();
    ctx.arc(w * 0.14, -h * 0.8 + bob, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Origin at bottom-center; sprite drawn slightly larger than the hitbox.
  function draw(ctx, p) {
    if (!p || !ctx) return;
    const S = GAME.state;
    // Invulnerability flicker
    if (S.invulnTime > 0 && Math.floor(S.time * 12) % 2 === 0) return;

    ctx.save();
    ctx.translate(p.x + p.w / 2, p.y + p.h);
    if (p.facing < 0) ctx.scale(-1, 1);

    // Code-animated run: bounce + lean (the run sprite strip was retired)
    let bob = 0;
    let lean = 0;
    const moving = p.onGround && Math.abs(p.vx) > 40;
    if (moving) {
      bob = -Math.abs(Math.sin(p.anim * 14)) * 7;
      lean = 0.07;
    } else if (p.onGround) {
      bob = Math.sin(S.time * 2.4) * 2; // gentle idle breathing
    }
    ctx.rotate(lean);

    if (S.starTime > 0) {
      ctx.shadowColor = "#ffd93d";
      ctx.shadowBlur = 26;
    }

    let name;
    if (p.hurtFlash > 0) name = "player_hurt";
    else if (!p.onGround && p.vy < 0) name = "player_jump";
    else if (!p.onGround) name = "player_fall";
    else name = "player_idle";

    const img = GAME.core.assets.get(name);
    const h = p.h * 1.1;
    if (img) {
      const w = h * (img.width / img.height);
      ctx.drawImage(img, -w / 2, -h - 3 + bob, w, h);
    } else {
      drawFallback(ctx, p, h, bob);
    }
    ctx.restore();
  }

  GAME.entities.player = { create, setBig, update, draw };
})();
