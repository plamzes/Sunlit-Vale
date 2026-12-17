// Central namespace, tuning constants, and game state.
// Classic scripts share state via window.GAME (no ES modules, so the game
// runs straight from file:// with no server).
window.GAME = window.GAME || {};
GAME.core = GAME.core || {};
GAME.entities = GAME.entities || {};
GAME.world = GAME.world || {};
GAME.ui = GAME.ui || {};

GAME.config = {
  WIDTH: 1280,
  HEIGHT: 720,
  TILE: 80,
  GRAVITY: 2600,
  MOVE_SPEED: 400,
  ACCEL_GROUND: 3400,
  ACCEL_AIR: 2000,
  FRICTION: 3000,
  JUMP_VELOCITY: -1050,
  MAX_FALL: 1500,
  COYOTE_TIME: 0.12,
  JUMP_BUFFER: 0.12,
  PLAYER_W: 46,
  PLAYER_H_SMALL: 100,
  PLAYER_H_BIG: 140,
  STAR_DURATION: 8,
};

// All mutable state lives here and is fully initialized before the loop starts.
GAME.state = {
  scene: "title",          // title | select | playing | complete | gameover | ending
  levelIndex: 0,
  selectIndex: 0,
  level: null,
  player: null,
  enemies: [],
  items: [],
  particles: null,
  camera: null,
  hearts: 3,
  coins: 0,
  score: 0,
  big: false,
  starTime: 0,
  invulnTime: 0,
  time: 0,
};
