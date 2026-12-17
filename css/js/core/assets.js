// Image loader with graceful fallbacks.
// assets.get(name) always returns an <img> or null — callers MUST null-check
// and draw procedural fallbacks when it returns null.
(function () {
  const entries = {}; // name -> { img, ok, failed }

  const manifest = {
    // player (red-hat hero, sliced from player_poses.png)
    player_idle: "assets/frames/player_poses_0.png",
    player_jump: "assets/frames/player_poses_1.png",
    player_fall: "assets/frames/player_poses_2.png",
    player_hurt: "assets/frames/player_poses_3.png",
    // coin spin strip (3 frames)
    coin0: "assets/frames/item_coin_0.png",
    coin1: "assets/frames/item_coin_1.png",
    coin2: "assets/frames/item_coin_2.png",
    // hearts (full + empty)
    heartFull: "assets/frames/hud_heart_0.png",
    heartEmpty: "assets/frames/hud_heart_1.png",
    // backgrounds
    bgSky: "assets/frames/bg_sky.png",
    bgFar: "assets/frames/bg_far.png",
    bgMid: "assets/frames/bg_mid.png",
    titleBg: "assets/frames/title_bg.png",
  };

  function load(name, url) {
    const entry = { img: null, ok: false, failed: false };
    entries[name] = entry;
    const img = new Image();
    img.onload = () => { entry.img = img; entry.ok = true; };
    img.onerror = () => { entry.failed = true; console.warn("[assets] missing, using fallback:", url); };
    img.src = url;
  }

  Object.keys(manifest).forEach((name) => load(name, manifest[name]));

  GAME.core.assets = {
    get: (name) => {
      const e = entries[name];
      return e && e.ok ? e.img : null;
    },
    allSettled: () => Object.keys(entries).every((n) => entries[n].ok || entries[n].failed),
  };
})();
