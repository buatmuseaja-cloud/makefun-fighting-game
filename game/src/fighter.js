// Ember Clash — one duelist. A small state machine: idle / walk / jump / block /
// jab / heavy / special / hit / blockstun / ko / win. Written from scratch.
import { ATTACKS, FIGHTER, GRAVITY, GROUND_Y, JUMP_VELOCITY, MAX_HEALTH, SPECIAL_COST, VIEW, WALK_SPEED } from './config.js';

export class Fighter {
  constructor(id, def, x) {
    this.id = id;
    this.def = def;
    this.x = x;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = id === 'p1' ? 1 : -1;
    this.onGround = true;
    this.state = 'idle';
    this.stateTimer = 0;
    this.stun = 0;
    this.health = MAX_HEALTH;
    this.meter = 0;
    this.roundsWon = 0;
    this.damageDealt = 0; // per round; the timeout tiebreaker
    this.attackType = null;
    this.attackHasHit = false;
    this.projectileSpawned = false;
    this.animTime = 0;
  }

  reset(x) {
    this.x = x;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = this.id === 'p1' ? 1 : -1;
    this.onGround = true;
    this.state = 'idle';
    this.stateTimer = 0;
    this.stun = 0;
    this.health = MAX_HEALTH;
    this.meter = 0;
    this.damageDealt = 0;
    this.attackType = null;
    this.attackHasHit = false;
    this.projectileSpawned = false;
  }

  hurtbox() {
    return { x: this.x - FIGHTER.width / 2, y: this.y - FIGHTER.height, w: FIGHTER.width, h: FIGHTER.height };
  }

  // The melee hitbox while an attack is in its active frames; null otherwise.
  attackHitbox() {
    if (this.state !== 'jab' && this.state !== 'heavy') return null;
    const spec = ATTACKS[this.state];
    if (this.stateTimer < spec.startup || this.stateTimer >= spec.startup + spec.active) return null;
    const reach = spec.reach;
    return {
      x: this.facing > 0 ? this.x + FIGHTER.width / 2 - 6 : this.x - FIGHTER.width / 2 + 6 - reach,
      y: this.y - 108,
      w: reach,
      h: 78,
    };
  }

  isAttacking() { return this.state === 'jab' || this.state === 'heavy' || this.state === 'special'; }
  isBlocking() { return this.state === 'block'; }
  isVulnerable() { return this.state !== 'ko' && this.state !== 'win'; }

  startAttack(type) {
    const spec = ATTACKS[type];
    if (type === 'special' && this.meter < SPECIAL_COST) return false;
    if (type === 'special') this.meter -= SPECIAL_COST;
    this.state = type;
    this.attackType = type;
    this.stateTimer = 0;
    this.attackHasHit = false;
    this.projectileSpawned = false;
    this.vx = 0;
    return true;
  }

  takeHit(spec, blocked) {
    if (this.state === 'ko') return;
    if (blocked) {
      this.health = Math.max(0, this.health - spec.chip);
      this.state = 'blockstun';
      this.stun = spec.blockstun;
      this.stateTimer = 0;
      this.vx = 0;
      this.meter = Math.min(100, this.meter + 4);
    } else {
      this.health = Math.max(0, this.health - spec.damage);
      this.state = 'hit';
      this.stun = spec.hitstun;
      this.stateTimer = 0;
      this.vx = -this.facing * spec.knockback * 0.9;
      this.meter = Math.min(100, this.meter + 6);
    }
    if (this.health <= 0) {
      this.health = 0;
      this.state = 'ko';
      this.stateTimer = 0;
      this.vx = 0;
    }
  }

  update(input, opponent) {
    this.animTime += 1;
    this.stateTimer += 1;

    if (this.state === 'ko' || this.state === 'win') {
      this.vx *= 0.8;
      this.x += this.vx;
      this.x = Math.max(FIGHTER.width / 2 + 8, Math.min(VIEW.width - FIGHTER.width / 2 - 8, this.x));
      return;
    }

    // Stun states: count down, then back to idle.
    if (this.state === 'hit' || this.state === 'blockstun') {
      this.stun -= 1;
      this.x += this.vx;
      this.vx *= 0.86;
      if (this.stun <= 0) { this.state = 'idle'; this.stateTimer = 0; this.vx = 0; }
      this.x = Math.max(FIGHTER.width / 2 + 8, Math.min(VIEW.width - FIGHTER.width / 2 - 8, this.x));
      return;
    }

    // Attack states: advance; the special spawns its projectile at the end of
    // startup (the Game watches projectileSpawned); then recover to idle.
    if (this.isAttacking()) {
      const spec = ATTACKS[this.state];
      if (this.state === 'special' && !this.projectileSpawned && this.stateTimer > spec.startup) {
        this.projectileSpawned = true;
      }
      if (this.stateTimer >= spec.startup + spec.active + spec.recovery) {
        this.state = 'idle';
        this.stateTimer = 0;
        this.attackType = null;
      }
      return;
    }

    // Face the opponent whenever free to act.
    this.facing = opponent.x >= this.x ? 1 : -1;

    // Ground actions.
    if (this.onGround) {
      if (input.pressed.has('jab')) { this.startAttack('jab'); return; }
      if (input.pressed.has('heavy')) { this.startAttack('heavy'); return; }
      if (input.pressed.has('special')) { this.startAttack('special'); return; }
      if (input.held.has('block')) {
        this.state = 'block';
        this.vx = 0;
        return;
      }
      if (input.held.has('jump')) {
        this.vy = JUMP_VELOCITY;
        this.onGround = false;
        this.state = 'jump';
        this.stateTimer = 0;
        return;
      }
      let move = 0;
      if (input.held.has('left')) move -= 1;
      if (input.held.has('right')) move += 1;
      if (move !== 0) {
        this.state = 'walk';
        this.vx = move * WALK_SPEED;
      } else {
        this.state = 'idle';
        this.vx = 0;
      }
    } else {
      // Air: keep horizontal drift, allow an air jab.
      let move = 0;
      if (input.held.has('left')) move -= 1;
      if (input.held.has('right')) move += 1;
      this.vx = move * WALK_SPEED * 0.8;
      if (input.pressed.has('jab')) { this.startAttack('jab'); }
    }

    // Physics.
    this.vy += GRAVITY;
    this.x += this.vx;
    this.y += this.vy;
    if (this.y >= GROUND_Y) {
      this.y = GROUND_Y;
      this.vy = 0;
      if (!this.onGround) { this.onGround = true; if (this.state === 'jump') { this.state = 'idle'; this.stateTimer = 0; } }
    }
    this.x = Math.max(FIGHTER.width / 2 + 8, Math.min(VIEW.width - FIGHTER.width / 2 - 8, this.x));
    // Leaving block when the key is released.
    if (this.state === 'block' && !input.held.has('block')) { this.state = 'idle'; this.stateTimer = 0; }
  }
}
