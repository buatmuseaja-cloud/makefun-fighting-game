// Ember Clash — boot, keyboard input (one keyboard, two fighters) and the loop.
// ?shot=start|play|end&seed=N stages a frozen screenshot scene instead.
import { KEYS } from './config.js';
import { Game } from './game.js';
import { drawGame } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const game = new Game();

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number.parseInt(params.get('seed') || '1', 10) || 1;

if (shot) {
  stageShot(shot, game, seed);
  const draw = () => { drawGame(ctx, game); requestAnimationFrame(draw); };
  draw();
} else {
  const keys = new Set();
  const justPressed = new Set();
  const GAME_KEYS = new Set([
    ...Object.values(KEYS.p1), ...Object.values(KEYS.p2),
    'enter', 'r', ' ',
  ]);

  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (GAME_KEYS.has(k) || k.startsWith('arrow')) e.preventDefault();
    if (e.repeat) return;
    keys.add(k);
    justPressed.add(k);
    if (k === 'enter' && game.state === 'title') game.startMatch();
    if (k === 'r' && game.state === 'matchEnd') game.startMatch();
  });
  window.addEventListener('keyup', (e) => {
    keys.delete(e.key.toLowerCase());
  });

  function playerInput(map) {
    const held = new Set();
    const pressed = new Set();
    for (const [action, key] of Object.entries(map)) {
      if (keys.has(key)) held.add(action);
      if (justPressed.has(key)) pressed.add(action);
    }
    return { held, pressed };
  }

  const loop = () => {
    game.update(playerInput(KEYS.p1), playerInput(KEYS.p2));
    justPressed.clear();
    drawGame(ctx, game);
    requestAnimationFrame(loop);
  };
  loop();
}
