// Ember Clash — the ?shot=start|play|end scenes. Each one plays the real rules
// forward from a fresh match with a seeded autopilot driving both fighters,
// so the frame is what a short game really looks like and the same seed
// always gives the same frame. The staged frame is then frozen.
import { mulberry32 } from './rng.js';

function emptyInput() {
  return { held: new Set(), pressed: new Set() };
}

// A simple autopilot: close in, strike in range, block sometimes, jump
// occasionally, throw a bolt when the meter is full and the range is long.
function autopilotInput(fighter, opponent, rng) {
  const input = emptyInput();
  if (fighter.state === 'ko' || fighter.state === 'win') return input;
  if (fighter.isAttacking() || fighter.state === 'hit' || fighter.state === 'blockstun') return input;
  const dist = Math.abs(opponent.x - fighter.x);
  const toward = opponent.x > fighter.x ? 'right' : 'left';
  const away = toward === 'right' ? 'left' : 'right';

  if (opponent.isAttacking() && rng() < 0.35) {
    input.held.add('block');
    return input;
  }
  if (dist <= 90) {
    const r = rng();
    if (r < 0.42) input.pressed.add('jab');
    else if (r < 0.62) input.pressed.add('heavy');
    else if (r < 0.74) input.held.add('block');
    else input.held.add(toward);
  } else if (dist <= 135) {
    if (rng() < 0.3) input.pressed.add('heavy');
    else input.held.add(toward);
  } else {
    input.held.add(toward);
    if (rng() < 0.08) input.held.add('jump');
    if (fighter.meter >= 25 && dist > 220 && rng() < 0.3) input.pressed.add('special');
    else if (rng() < 0.05) input.held.add(away);
  }
  return input;
}

function simFight(game, rng, seconds) {
  for (let i = 0; i < seconds * 60; i += 1) {
    game.update(
      autopilotInput(game.fighters[0], game.fighters[1], rng),
      autopilotInput(game.fighters[1], game.fighters[0], rng),
    );
  }
}

function simUntilKO(game, rng, maxSeconds) {
  for (let i = 0; i < maxSeconds * 60; i += 1) {
    game.update(
      autopilotInput(game.fighters[0], game.fighters[1], rng),
      autopilotInput(game.fighters[1], game.fighters[0], rng),
    );
    if (game.state === 'roundEnd') return true;
    if (game.state === 'matchEnd') return true;
  }
  return false;
}

// Set `game` to the named scene (start, play or end; any other name is start)
// and freeze it on that frame.
export function stageShot(name, game, seed = 1) {
  const rng = mulberry32(seed * 7919 + 13);
  game.frozen = false;
  if (name !== 'play' && name !== 'end') {
    game.state = 'title';
    game.frame = 0;
    // Flank the controls card so both duelists are fully visible.
    game.fighters[0].reset(140);
    game.fighters[1].reset(960 - 140);
    game.frozen = true;
    return;
  }
  if (name === 'play') {
    game.startMatch();
    simFight(game, rng, 26);
    if (game.state !== 'fight') {
      // A round ended during the sim; stage a fresh mid-fight frame instead.
      game.startRound();
      simFight(game, rng, 8);
    }
  } else {
    // end: fight until someone is knocked out, then hold the K.O. frame.
    game.startMatch();
    const ko = simUntilKO(game, rng, 75);
    if (!ko) {
      // Defensive autopilots can stall; force the ending on the lower-health fighter.
      const [a, b] = game.fighters;
      const loser = a.health <= b.health ? a : b;
      const winner = loser === a ? b : a;
      loser.health = 0;
      loser.state = 'ko';
      loser.stateTimer = 0;
      winner.roundsWon += 1;
      winner.state = 'win';
      winner.stateTimer = 0;
      game.state = 'roundEnd';
      game.stateTimer = 0;
      game.banner = 'K.O.!';
      game.bannerTimer = 150;
    }
    // Let the K.O. settle for a beat so the banner and poses read clearly.
    for (let i = 0; i < 30; i += 1) {
      game.update(emptyInput(), emptyInput());
    }
  }
  game.hitStop = 0;
  game.shakeTime = 0;
  game.frozen = true;
}
