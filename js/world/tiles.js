// Painterly, code-drawn tiles. Each tile type is pre-rendered once into an
// offscreen canvas, then blitted per-frame — cheap and consistent.
// Tile ids: 0 empty, 1 ground top, 2 dirt, 3 brick, 4 question, 5 used,
//           6 solid stone, 7 jump-through platform.
(function () {
  const T = GAME.config.TILE;
  const cache = {};

  // Deterministic pseudo-random so speckles don't shimmer between frames.
  function rng(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function makeCanvas() {
    const c = document.createElement("canvas");
    c.width = T; c.height = T;
    return c;
  }

  function bevel(g, light, dark) {
    g.fillStyle = light; g.fillRect(0, 0, T, 4); g.fillRect(0, 0, 4, T);
    g.fillStyle = dark; g.fillRect(0, T - 4, T, 4); g.fillRect(T - 4, 0, 4, T);
  }

  function speckle(g, rand, count, minY, color) {
    for (let i = 0; i < count; i++) {
      g.fillStyle = color.replace("A", (0.06 + rand() * 0.12).toFixed(2));
      g.beginPath();
      g.arc(rand() * T, minY + rand() * (T - minY - 4), 1.5 + rand() * 3.5, 0, Math.PI * 2);
      g.fill();
    }
  }

  function paintGroundTop(g) {
    const rand = rng(7);
    const grad = g.createLinearGradient(0, 0, 0, T);
    grad.addColorStop(0, "#79c257");
    grad.addColorStop(0.32, "#4e9a3f");
    grad.addColorStop(0.34, "#7a5233");
    grad.addColorStop(1, "#57381f");
    g.fillStyle = grad;
    g.fillRect(0, 0, T, T);
    g.strokeStyle = "rgba(40,90,30,0.5)";
    g.lineWidth = 2;
    for (let x = 4; x < T; x += 7) {
      g.beginPath();
      g.moveTo(x, 13);
      g.quadraticCurveTo(x + 3, 2, x + 6, 11);
      g.stroke();
    }
    speckle(g, rand, 9, 34, "rgba(0,0,0,A)");
    const flowers = ["#ffd93d", "#ff8fa3", "#cdb4ff"];
    for (let i = 0; i < 5; i++) {
      g.fillStyle = flowers[i % 3];
      g.beginPath();
      g.arc(rand() * T, 4 + rand() * 8, 2.5, 0, Math.PI * 2);
      g.fill();
    }
  }

  function paintDirt(g) {
    const rand = rng(11);
    const grad = g.createLinearGradient(0, 0, 0, T);
    grad.addColorStop(0, "#6e4a2c");
    grad.addColorStop(1, "#4c311b");
    g.fillStyle = grad;
    g.fillRect(0, 0, T, T);
    speckle(g, rand, 12, 4, "rgba(0,0,0,A)");
    speckle(g, rand, 5, 4, "rgba(255,230,190,A)");
  }

  function paintBrick(g) {
    const grad = g.createLinearGradient(0, 0, 0, T);
    grad.addColorStop(0, "#c05a3c");
    grad.addColorStop(1, "#8f3f28");
    g.fillStyle = grad;
    g.fillRect(0, 0, T, T);
    g.strokeStyle = "rgba(255,220,190,0.55)";
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(0, T / 2); g.lineTo(T, T / 2);
    g.moveTo(T / 2, 0); g.lineTo(T / 2, T / 2);
    g.moveTo(T / 4, T / 2); g.lineTo(T / 4, T);
    g.moveTo((3 * T) / 4, T / 2); g.lineTo((3 * T) / 4, T);
    g.stroke();
    bevel(g, "rgba(255,235,210,0.35)", "rgba(40,10,5,0.35)");
  }

  function paintQuestion(g) {
    const grad = g.createLinearGradient(0, 0, 0, T);
    grad.addColorStop(0, "#f9d05c");
    grad.addColorStop(1, "#d9992a");
    g.fillStyle = grad;
    g.fillRect(0, 0, T, T);
    bevel(g, "rgba(255,250,220,0.6)", "rgba(120,70,10,0.5)");
    g.fillStyle = "#8a5a1a";
    [[10, 10], [T - 10, 10], [10, T - 10], [T - 10, T - 10]].forEach(([x, y]) => {
      g.beginPath(); g.arc(x, y, 4, 0, Math.PI * 2); g.fill();
    });
    g.font = "bold 46px Georgia, serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillStyle = "#fff3c4";
    g.fillText("?", T / 2 + 2, T / 2 + 4);
    g.fillStyle = "#7a4a12";
    g.fillText("?", T / 2, T / 2 + 2);
  }

  function paintUsed(g) {
    const rand = rng(23);
    const grad = g.createLinearGradient(0, 0, 0, T);
    grad.addColorStop(0, "#9aa0a8");
    grad.addColorStop(1, "#71777f");
    g.fillStyle = grad;
    g.fillRect(0, 0, T, T);
    bevel(g, "rgba(255,255,255,0.25)", "rgba(0,0,0,0.3)");
    g.strokeStyle = "rgba(0,0,0,0.25)";
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(T * 0.25, T * 0.3);
    g.lineTo(T * 0.45, T * 0.55);
    g.lineTo(T * 0.4, T * 0.8);
    g.stroke();
    speckle(g, rand, 5, 4, "rgba(0,0,0,A)");
  }

  function paintSolid(g) {
    const rand = rng(31);
    const grad = g.createLinearGradient(0, 0, 0, T);
    grad.addColorStop(0, "#a8bccd");
    grad.addColorStop(1, "#7f95a8");
    g.fillStyle = grad;
    g.fillRect(0, 0, T, T);
    speckle(g, rand, 10, 4, "rgba(30,50,70,A)");
    g.strokeStyle = "rgba(120,230,220,0.3)";
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(0, T / 2); g.lineTo(T, T / 2);
    g.stroke();
    bevel(g, "rgba(255,255,255,0.3)", "rgba(20,35,50,0.35)");
  }

  function paintPlatform(g) {
    // Wooden plank across the top of the tile + two support posts.
    const grad = g.createLinearGradient(0, 0, 0, 34);
    grad.addColorStop(0, "#c59a5e");
    grad.addColorStop(1, "#9c7038");
    g.fillStyle = grad;
    g.fillRect(0, 0, T, 34);
    g.strokeStyle = "rgba(70,40,10,0.4)";
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(0, 12); g.lineTo(T, 12);
    g.moveTo(0, 24); g.lineTo(T, 24);
    g.stroke();
    g.fillStyle = "rgba(255,240,210,0.3)";
    g.fillRect(0, 0, T, 3);
    g.fillStyle = "#7c5527";
    g.fillRect(8, 34, 12, T - 34);
    g.fillRect(T - 20, 34, 12, T - 34);
    g.fillStyle = "rgba(0,0,0,0.25)";
    g.fillRect(8, 34, 3, T - 34);
    g.fillRect(T - 20, 34, 3, T - 34);
  }

  const PAINTERS = {
    1: paintGroundTop,
    2: paintDirt,
    3: paintBrick,
    4: paintQuestion,
    5: paintUsed,
    6: paintSolid,
    7: paintPlatform,
  };

  function get(id) {
    if (!cache[id]) {
      const c = makeCanvas();
      const g = c.getContext("2d");
      if (g && PAINTERS[id]) PAINTERS[id](g);
      cache[id] = c;
    }
    return cache[id];
  }

  function draw(ctx, level, camX, camY, time) {
    if (!level || !level.tiles || !ctx) return;
    const cfg = GAME.config;
    const x0 = Math.max(0, Math.floor(camX / T));
    const x1 = Math.min(level.cols - 1, Math.ceil((camX + cfg.WIDTH) / T));
    const y0 = Math.max(0, Math.floor(camY / T));
    const y1 = Math.min(level.rows - 1, Math.ceil((camY + cfg.HEIGHT) / T));
    for (let ty = y0; ty <= y1; ty++) {
      const row = level.tiles[ty];
      if (!row) continue;
      for (let tx = x0; tx <= x1; tx++) {
        const id = row[tx];
        if (!id) continue;
        ctx.drawImage(get(id), tx * T, ty * T);
        if (id === 4) { // gentle pulsing glow on question blocks
          const pulse = 0.18 + 0.12 * Math.sin((time || 0) * 4 + tx);
          ctx.fillStyle = "rgba(255,225,130," + pulse.toFixed(3) + ")";
          ctx.fillRect(tx * T, ty * T, T, T);
        }
      }
    }
  }

  GAME.world.tiles = { draw };
})();
