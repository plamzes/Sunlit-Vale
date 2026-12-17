// Touch controls for mobile/tablet play.
// Injects on-screen buttons that feed into the existing input system.
(function () {
  const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  if (!isTouch) return; // desktop: do nothing

  // Build the control overlay
  const overlay = document.createElement('div');
  overlay.id = 'touch-controls';
  overlay.innerHTML = `
    <div class="touch-dpad">
      <button class="touch-btn" data-action="left" aria-label="Left">◀</button>
      <button class="touch-btn" data-action="right" aria-label="Right">▶</button>
    </div>
    <div class="touch-actions">
      <button class="touch-btn touch-jump" data-action="jump" aria-label="Jump">⬆</button>
      <button class="touch-btn touch-confirm" data-action="confirm" aria-label="Confirm">A</button>
    </div>
  `;
  document.body.appendChild(overlay);

  // Track held + pressed states
  const held = new Set();
  const pressed = new Set();

  function onDown(action) {
    if (!held.has(action)) pressed.add(action);
    held.add(action);
    if (GAME.core.audio) GAME.core.audio.unlock();
  }
  function onUp(action) {
    held.delete(action);
  }

  // Wire up buttons
  overlay.querySelectorAll('.touch-btn').forEach((btn) => {
    const action = btn.dataset.action;
    btn.addEventListener('touchstart', (e) => {
      e.preventDefault();
      onDown(action);
    });
    btn.addEventListener('touchend', (e) => {
      e.preventDefault();
      onUp(action);
    });
    btn.addEventListener('touchcancel', () => onUp(action));
  });

  // Patch GAME.core.input to include touch state
  const origIsDown = GAME.core.input.isDown;
  const origPressed = GAME.core.input.pressed;
  const origEndFrame = GAME.core.input.endFrame;

  GAME.core.input.isDown = (action) => origIsDown(action) || held.has(action);
  GAME.core.input.pressed = (action) => origPressed(action) || pressed.has(action);
  GAME.core.input.endFrame = () => {
    pressed.clear();
    origEndFrame();
  };
})();
