// Ember Clash — match flow: title, round intros, fighting, K.O., best of 3.
// Hit detection, projectiles, hit-stop, screen shake and sparks live here.
import { ATTACKS, FIGHTER, FIGHTERS, GROUND_Y, MAX_METER, PROJECTILE, ROUND_TIME_SECONDS, ROUNDS_TO_WIN, VIEW } from './config.js';
import { Fighter } from './fighter.js';

const START_X = { p1: VIEW.width / 2 - 190, p2: VIEW.width / 2 + 190 };

export class Game {
  constructor() {
    this.fighters = [
      new Fighter('p1', FIGHTERS.p1, START_X.p1),
      new Fighter('p2', FIGHTERS.p2, START_X.p2),
    ];
    this.state = 'title';
    this.stateTimer = 0;
    this.round = 1;
    this.timerFrames = ROUND_TIME_SECONDS * 60;
    this.banner = '';
    this.bannerTimer = 0;
    this.hitStop = 0;
    this.shakeTime = 0;
    this.shakeMag = 0;
    this.particles = [];
    this.projectiles = [];
    this.frame = 0;
    this.frozen = false;
    this._projEmitted = new Set();
  }

  startMatch() {
    this.fighters[0].roundsWon = 0;
    this.fighters[1].roundsWon = 0;
    this.round = 1;
    this.startRound();
  }

  startRound() {
    this.fighters[0].reset(START_X.p1);
    this.fighters[1].reset(START_X.p2);
    this.timerFrames = ROUND_TIME_SECONDS * 60;
    this.projectiles = [];
    this.particles = [];
    this._projEmitted.clear();
    this.state = 'intro';
    this.stateTimer = 0;
    this.banner = `ROUND ${this.round}`;
    this.bannerTimer = 60;
  }

  sparks(x, y, color, n, speed = 5) {
    for (let i = 0; i < n; i += 1) {
      const a = Math.random() * Math.PI * 2;
      const v = (0.4 + Math.random() * 0.6) * speed;
      this.particles.push({
        x, y,
        vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.5,
        life: 14 + Math.floor(Math.random() * 10), maxLife: 24,
        color, size: 2 + Math.random() * 3,
      });
    }
  }

  // Resolve one attack landing on the defender. Returns true if it connected.
  resolveHit(attacker, defender, spec, hx, hy) {
    if (!defender.isVulnerable() || defender.state === 'ko') return false;
    const blocked = defender.isBlocking() && defender.onGround &&
      ((defender.facing === 1 && attacker.x < defender.x) || (defender.facing === -1 && attacker.x > defender.x));
    defender.takeHit(spec, blocked);
    attacker.damageDealt += blocked ? spec.chip : spec.damage;
    attacker.meter = Math.min(MAX_METER, attacker.meter + (blocked ? 4 : 10));
    this.hitStop = blocked ? 3 : spec === ATTACKS.heavy ? 8 : 5;
    if (!blocked && spec === ATTACKS.heavy) { this.shakeTime = 7; this.shakeMag = 5; }
    if (!blocked && spec.damage >= 10) { this.shakeTime = 6; this.shakeMag = 4; }
    this.sparks(hx, hy, blocked ? '#9fd8ff' : '#ffd23f', blocked ? 6 : 12, blocked ? 3 : 5.5);
    return true;
  }

  overlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  update(p1input, p2input) {
    if (this.frozen) return;
    this.frame += 1;
    if (this.bannerTimer > 0) this.bannerTimer -= 1;
    if (this.shakeTime > 0) this.shakeTime -= 1;
    if (this.hitStop > 0) { this.hitStop -= 1; return; }

    if (this.state === 'title' || this.state === 'matchEnd') {
      // Idle animation only; the title and match-end screens wait for a key.
      this.fighters[0].animTime += 1;
      this.fighters[1].animTime += 1;
      return;
    }

    if (this.state === 'intro') {
      this.stateTimer += 1;
      if (this.stateTimer >= 60) {
        this.state = 'fight';
        this.stateTimer = 0;
        this.banner = 'FIGHT!';
        this.bannerTimer = 30;
      }
      return;
    }

    if (this.state === 'roundEnd') {
      this.stateTimer += 1;
      this.updateParticles();
      if (this.stateTimer >= 150) {
        if (this.fighters[0].roundsWon >= ROUNDS_TO_WIN || this.fighters[1].roundsWon >= ROUNDS_TO_WIN) {
          const w = this.fighters[0].roundsWon >= ROUNDS_TO_WIN ? this.fighters[0] : this.fighters[1];
          this.state = 'matchEnd';
          this.stateTimer = 0;
          this.banner = `${w.def.name} WINS!`;
          this.bannerTimer = 99999;
        } else {
          this.round += 1;
          this.startRound();
        }
      }
      return;
    }

    // state === 'fight'
    const [a, b] = this.fighters;
    a.update(p1input, b);
    b.update(p2input, a);

    // Fighters cannot pass through each other: push apart.
    const minDist = FIGHTER.width - 6;
    const dx = b.x - a.x;
    if (Math.abs(dx) < minDist && a.y > GROUND_Y - FIGHTER.height && b.y > GROUND_Y - FIGHTER.height) {
      const push = (minDist - Math.abs(dx)) / 2;
      const dir = dx >= 0 ? 1 : -1;
      a.x -= dir * push;
      b.x += dir * push;
      a.x = Math.max(FIGHTER.width / 2 + 8, Math.min(VIEW.width - FIGHTER.width / 2 - 8, a.x));
      b.x = Math.max(FIGHTER.width / 2 + 8, Math.min(VIEW.width - FIGHTER.width / 2 - 8, b.x));
    }

    // Melee hits.
    for (const [attacker, defender] of [[a, b], [b, a]]) {
      const box = attacker.attackHitbox();
      if (box && !attacker.attackHasHit && this.overlap(box, defender.hurtbox())) {
        attacker.attackHasHit = true;
        const spec = ATTACKS[attacker.state];
        const hx = defender.facing === 1 ? defender.hurtbox().x : defender.hurtbox().x + defender.hurtbox().w;
        this.resolveHit(attacker, defender, spec, hx, defender.y - 70);
      }
    }

    // Specials spawn a projectile at the end of startup.
    for (const f of this.fighters) {
      if (f.state === 'special' && f.projectileSpawned && !this._projEmitted.has(f.id)) {
        this._projEmitted.add(f.id);
        const dir = f.facing;
        this.projectiles.push({
          x: f.x + dir * 52, y: f.y - 82, vx: dir * PROJECTILE.speed,
          owner: f.id, color: f.def.glow, radius: PROJECTILE.radius,
        });
      }
      if (f.state !== 'special') this._projEmitted.delete(f.id);
    }

    // Projectiles travel and connect.
    for (let i = this.projectiles.length - 1; i >= 0; i -= 1) {
      const p = this.projectiles[i];
      p.x += p.vx;
      const target = p.owner === 'p1' ? b : a;
      const owner = p.owner === 'p1' ? a : b;
      const box = { x: p.x - p.radius, y: p.y - p.radius, w: p.radius * 2, h: p.radius * 2 };
      if (this.overlap(box, target.hurtbox())) {
        const spec = { ...ATTACKS.special, damage: PROJECTILE.damage };
        this.resolveHit(owner, target, spec, p.x, p.y);
        this.projectiles.splice(i, 1);
        continue;
      }
      if (p.x < -30 || p.x > VIEW.width + 30) this.projectiles.splice(i, 1);
    }

    this.updateParticles();

    // Round timer.
    this.timerFrames -= 1;
    if (this.timerFrames <= 0) {
      this.timerFrames = 0;
      this.endRoundByTime();
      return;
    }

    // K.O. check.
    for (const [loser, winner] of [[a, b], [b, a]]) {
      if (loser.health <= 0 && loser.state === 'ko') {
        winner.roundsWon += 1;
        winner.state = 'win';
        winner.stateTimer = 0;
        this.state = 'roundEnd';
        this.stateTimer = 0;
        this.banner = 'K.O.!';
        this.bannerTimer = 150;
        this.shakeTime = 10;
        this.shakeMag = 6;
        return;
      }
    }
  }

  updateParticles() {
    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.25;
      p.life -= 1;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
  }

  endRoundByTime() {
    const [a, b] = this.fighters;
    this.state = 'roundEnd';
    this.stateTimer = 0;
    // Timeout winner: more health, then more damage dealt, then more meter,
    // then P1 — so a round always has a winner and the match always ends.
    let winner = a.health > b.health ? a : b.health > a.health ? b : null;
    if (!winner) winner = a.damageDealt > b.damageDealt ? a : b.damageDealt > a.damageDealt ? b : null;
    if (!winner) winner = a.meter > b.meter ? a : b.meter > a.meter ? b : a;
    const loser = winner === a ? b : a;
    winner.roundsWon += 1;
    winner.state = 'win';
    winner.stateTimer = 0;
    loser.state = 'ko';
    loser.stateTimer = 0;
    this.banner = 'TIME!';
    this.bannerTimer = 150;
  }

  matchWinner() {
    if (this.fighters[0].roundsWon >= ROUNDS_TO_WIN) return this.fighters[0];
    if (this.fighters[1].roundsWon >= ROUNDS_TO_WIN) return this.fighters[1];
    return null;
  }
}
