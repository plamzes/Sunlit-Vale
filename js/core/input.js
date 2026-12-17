// Keyboard input: held-state + edge-triggered "pressed this frame" queries.
(function () {
  const down = new Set();
  const pressedSet = new Set();

  const KEYMAP = {
    ArrowLeft: "left", KeyA: "left",
    ArrowRight: "right", KeyD: "right",
    ArrowUp: "up", KeyW: "up",
    ArrowDown: "down", KeyS: "down",
    Space: "jump", KeyZ: "jump", KeyX: "jump",
    Enter: "confirm",
    Escape: "back",
    KeyM: "music",
  };

  window.addEventListener("keydown", (e) => {
    const action = KEYMAP[e.code];
    if (!action) return;
    e.preventDefault();
    if (!down.has(action)) pressedSet.add(action);
    down.add(action);
    if (GAME.core.audio) GAME.core.audio.unlock(); // browsers require a gesture
  });

  window.addEventListener("keyup", (e) => {
    const action = KEYMAP[e.code];
    if (action) down.delete(action);
  });

  window.addEventListener("blur", () => down.clear());

  GAME.core.input = {
    isDown: (action) => down.has(action),
    pressed: (action) => pressedSet.has(action),
    endFrame: () => pressedSet.clear(),
  };
})();
