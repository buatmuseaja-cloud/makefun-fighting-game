// Ember Clash — all drawing: dusk arena, duelists, HUD, banners, title screen.
import { FIGHTER, GROUND_Y, MAX_HEALTH, MAX_METER, ROUND_TIME_SECONDS, SPECIAL_COST, VIEW } from './config.js';
import { mulberry32 } from './rng.js';

const stars = [];
{
  const rng = mulberry32(1234);
  for (let i = 0; i < 70; i += 1) {
    stars.push({ x: rng() * VIEW.width, y: rng() * 260, r: 0.6 + rng() * 1.4, phase: rng() * Math.PI * 2 });
  }
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSky(ctx, frame) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  g.addColorStop(0, '#160b2e');
  g.addColorStop(0.45, '#3d1e4d');
  g.addColorStop(0.75, '#8a3b4d');
  g.addColorStop(1, '#ff7a3d');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Stars.
  for (const s of stars) {
    const tw = 0.5 + 0.5 * Math.sin(frame / 40 + s.phase);
    ctx.globalAlpha = 0.35 + 0.55 * tw;
    ctx.fillStyle = '#fff8e0';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Moon.
  ctx.fillStyle = '#f5ead0';
  ctx.beginPath();
  ctx.arc(820, 92, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e2d3ae';
  ctx.beginPath();
  ctx.arc(806, 82, 9, 0, Math.PI * 2);
  ctx.arc(834, 102, 6, 0, Math.PI * 2);
  ctx.fill();
  // Distant floating islands.
  ctx.fillStyle = '#241640';
  for (const [x, y, w] of [[90, 300, 150], [620, 260, 190], [380, 330, 120]]) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + w, y);
    ctx.lineTo(x + w - 18, y + 26);
    ctx.lineTo(x + w / 2, y + 52);
    ctx.lineTo(x + 18, y + 26);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2e1d52';
    ctx.fillRect(x + 14, y - 14, w - 28, 14);
    ctx.fillStyle = '#241640';
  }
}

function drawArena(ctx, frame) {
  // Stone platform with a mossy top and a jagged floating underside.
  ctx.fillStyle = '#4a3a5e';
  ctx.beginPath();
  ctx.moveTo(36, GROUND_Y);
  ctx.lineTo(924, GROUND_Y);
  ctx.lineTo(900, GROUND_Y + 46);
  ctx.lineTo(840, GROUND_Y + 66);
  ctx.lineTo(760, GROUND_Y + 58);
  ctx.lineTo(690, GROUND_Y + 92);
  ctx.lineTo(560, GROUND_Y + 78);
  ctx.lineTo(480, GROUND_Y + 118);
  ctx.lineTo(400, GROUND_Y + 80);
  ctx.lineTo(300, GROUND_Y + 96);
  ctx.lineTo(210, GROUND_Y + 62);
  ctx.lineTo(120, GROUND_Y + 70);
  ctx.lineTo(60, GROUND_Y + 44);
  ctx.closePath();
  ctx.fill();
  // Mossy top edge.
  ctx.fillStyle = '#5da24a';
  ctx.fillRect(36, GROUND_Y - 4, 888, 10);
  ctx.fillStyle = '#7cc465';
  ctx.fillRect(36, GROUND_Y - 4, 888, 4);
  // Stone seams.
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 2;
  for (const x of [180, 360, 540, 720]) {
    ctx.beginPath();
    ctx.moveTo(x, GROUND_Y + 6);
    ctx.lineTo(x - 12, GROUND_Y + 44);
    ctx.stroke();
  }
  // Torches at both ends, flames flickering.
  for (const tx of [72, 888]) {
    ctx.fillStyle = '#3a2a1a';
    ctx.fillRect(tx - 3, GROUND_Y - 44, 6, 44);
    const fl = 12 + 4 * Math.sin(frame / 6 + tx);
    const fg = ctx.createRadialGradient(tx, GROUND_Y - 52, 2, tx, GROUND_Y - 52, 22);
    fg.addColorStop(0, '#fff3a0');
    fg.addColorStop(0.5, '#ff9d00');
    fg.addColorStop(1, 'rgba(255,80,0,0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.ellipse(tx, GROUND_Y - 52, 10, fl + 8, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawFighter(ctx, f) {
  const c = f.def;
  ctx.save();
  ctx.translate(f.x, f.y);

  // K.O.: lying flat on the ground.
  if (f.state === 'ko') {
    ctx.scale(f.facing, 1);
    ctx.fillStyle = c.dark;
    rr(ctx, -58, -16, 116, 18, 8);
    ctx.fill();
    ctx.fillStyle = c.primary;
    rr(ctx, -58, -26, 52, 14, 6);
    ctx.fill();
    ctx.fillStyle = '#f2c79b';
    ctx.beginPath();
    ctx.arc(66, -12, 12, 0, Math.PI * 2);
    ctx.fill();
    // Dizzy swirl.
    ctx.strokeStyle = '#ffd23f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(66, -34, 7, f.animTime / 8, f.animTime / 8 + Math.PI * 1.4);
    ctx.stroke();
    ctx.restore();
    return;
  }

  ctx.scale(f.facing, 1);
  const bob = f.state === 'idle' ? Math.sin(f.animTime / 18) * 2 : 0;
  const walkSwing = f.state === 'walk' ? Math.sin(f.animTime / 5) * 10 : 0;
  const crouch = f.state === 'block' || f.state === 'blockstun' ? 12 : 0;
  const lean = f.state === 'hit' ? -0.22 : f.state === 'heavy' && f.stateTimer < 15 ? 0.18 : 0;
  const flash = f.state === 'hit' && f.stateTimer < 5;

  ctx.translate(0, -crouch + bob);
  ctx.rotate(lean);

  // Legs.
  ctx.fillStyle = '#2b2036';
  if (f.state === 'jump') {
    rr(ctx, -16, -58, 12, 34, 5); ctx.fill();
    rr(ctx, 4, -58, 12, 30, 5); ctx.fill();
  } else if (f.state === 'heavy' && f.stateTimer >= 15 && f.stateTimer < 22) {
    // Sweep: front leg stretched low along the ground.
    rr(ctx, -14, -30, 14, 30, 6); ctx.fill();
    ctx.save();
    ctx.rotate(1.25);
    rr(ctx, 0, -8, 62, 12, 6); ctx.fill();
    ctx.restore();
  } else {
    rr(ctx, -16 + walkSwing * 0.4, -58, 13, 58, 6); ctx.fill();
    rr(ctx, 3 - walkSwing * 0.4, -58, 13, 58, 6); ctx.fill();
  }

  // Torso.
  ctx.fillStyle = c.primary;
  rr(ctx, -20, -106, 40, 52, 10);
  ctx.fill();
  ctx.fillStyle = c.dark;
  ctx.fillRect(-20, -62, 40, 7);
  // Chest emblem.
  ctx.fillStyle = c.secondary;
  ctx.beginPath();
  ctx.arc(0, -84, 7, 0, Math.PI * 2);
  ctx.fill();

  // Back arm.
  ctx.fillStyle = c.dark;
  rr(ctx, -26, -102, 10, 34, 5);
  ctx.fill();

  // Front arm, posed by state.
  if (f.state === 'jab' && f.stateTimer >= 6 && f.stateTimer < 11) {
    ctx.fillStyle = c.primary;
    rr(ctx, 12, -100, 52, 11, 5);
    ctx.fill();
    ctx.fillStyle = '#f2c79b';
    ctx.beginPath();
    ctx.arc(68, -94, 8, 0, Math.PI * 2);
    ctx.fill();
  } else if (f.state === 'special' && f.stateTimer >= 10 && f.stateTimer < 26) {
    ctx.fillStyle = c.primary;
    rr(ctx, 10, -104, 44, 10, 5);
    ctx.fill();
    rr(ctx, 10, -92, 44, 10, 5);
    ctx.fill();
    ctx.fillStyle = c.glow;
    ctx.beginPath();
    ctx.arc(58, -96, 7 + Math.sin(f.animTime / 3) * 2, 0, Math.PI * 2);
    ctx.fill();
  } else if (f.state === 'win') {
    ctx.fillStyle = c.primary;
    ctx.save();
    ctx.translate(14, -102);
    ctx.rotate(-2.4);
    rr(ctx, -5, -46, 11, 48, 5);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#f2c79b';
    ctx.beginPath();
    ctx.arc(-6, -146, 8, 0, Math.PI * 2);
    ctx.fill();
  } else if (f.state === 'block' || f.state === 'blockstun') {
    // Guard shield.
    ctx.fillStyle = c.secondary;
    ctx.beginPath();
    ctx.arc(30, -78, 22, -Math.PI / 2, Math.PI / 2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = c.dark;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = c.primary;
    rr(ctx, 8, -100, 26, 11, 5);
    ctx.fill();
  } else {
    ctx.fillStyle = c.primary;
    rr(ctx, 10, -102, 11, 36, 5);
    ctx.fill();
    ctx.fillStyle = '#f2c79b';
    ctx.beginPath();
    ctx.arc(15, -64, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  // Head.
  ctx.fillStyle = '#f2c79b';
  ctx.beginPath();
  ctx.arc(2, -120, 14, 0, Math.PI * 2);
  ctx.fill();
  // Crest: flame for Ember, ice crown for Frost.
  ctx.fillStyle = c.glow;
  if (f.id === 'p1') {
    ctx.beginPath();
    ctx.moveTo(-10, -128);
    ctx.lineTo(-4, -146);
    ctx.lineTo(2, -130);
    ctx.lineTo(8, -148);
    ctx.lineTo(14, -128);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(-10, -128);
    ctx.lineTo(-8, -144);
    ctx.lineTo(-3, -131);
    ctx.lineTo(2, -146);
    ctx.lineTo(7, -131);
    ctx.lineTo(12, -144);
    ctx.lineTo(14, -128);
    ctx.closePath();
    ctx.fill();
  }
  // Eye.
  ctx.fillStyle = '#1a1025';
  ctx.beginPath();
  ctx.arc(8, -121, 2.4, 0, Math.PI * 2);
  ctx.fill();

  // Hit stars.
  if (f.state === 'hit') {
    ctx.fillStyle = '#ffd23f';
    for (let i = 0; i < 3; i += 1) {
      const a = f.animTime / 6 + (i * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.arc(2 + Math.cos(a) * 22, -136 + Math.sin(a) * 6, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Damage flash.
  if (flash) {
    ctx.globalAlpha = 0.45;
    ctx.fillStyle = '#ffffff';
    rr(ctx, -22, -136, 44, 136, 10);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function drawProjectiles(ctx, game) {
  for (const p of game.projectiles) {
    const g = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, p.radius + 10);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.35, p.color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius + 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawParticles(ctx, game) {
  for (const p of game.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
}

function healthBar(ctx, x, y, w, h, frac, color, flip) {
  ctx.fillStyle = 'rgba(10,6,20,0.85)';
  rr(ctx, x, y, w, h, 5);
  ctx.fill();
  const fw = Math.max(0, w * frac);
  const fx = flip ? x + w - fw : x;
  const g = ctx.createLinearGradient(x, y, x + w, y);
  g.addColorStop(0, color);
  g.addColorStop(1, '#ffffff');
  ctx.fillStyle = g;
  if (fw > 0) { rr(ctx, fx, y + 2, fw, h - 4, 4); ctx.fill(); }
  ctx.strokeStyle = '#0a0614';
  ctx.lineWidth = 2;
  rr(ctx, x, y, w, h, 5);
  ctx.stroke();
}

function drawHUD(ctx, game) {
  const [a, b] = game.fighters;
  // Names + round pips.
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = a.def.secondary;
  ctx.fillText(a.def.name, 32, 26);
  ctx.textAlign = 'right';
  ctx.fillStyle = b.def.secondary;
  ctx.fillText(b.def.name, VIEW.width - 32, 26);
  for (let i = 0; i < 2; i += 1) {
    ctx.fillStyle = i < a.roundsWon ? '#ffd23f' : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(44 + i * 20, 42, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = i < b.roundsWon ? '#ffd23f' : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(VIEW.width - 44 - i * 20, 42, 6, 0, Math.PI * 2); ctx.fill();
  }
  // Health bars (drain toward the centre).
  healthBar(ctx, 32, 52, 400, 24, a.health / MAX_HEALTH, a.def.primary, false);
  healthBar(ctx, VIEW.width - 432, 52, 400, 24, b.health / MAX_HEALTH, b.def.primary, true);
  // Timer.
  ctx.fillStyle = 'rgba(10,6,20,0.85)';
  ctx.beginPath(); ctx.arc(VIEW.width / 2, 64, 27, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.ceil(game.timerFrames / 60)), VIEW.width / 2, 73);
  // Meter bars.
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#cfc4e8';
  ctx.fillText('METER  (H = fireball)', 32, 500);
  ctx.textAlign = 'right';
  ctx.fillText('METER  (L = frostbolt)', VIEW.width - 32, 500);
  for (const [f, x] of [[a, 32], [b, VIEW.width - 292]]) {
    ctx.fillStyle = 'rgba(10,6,20,0.85)';
    rr(ctx, x, 508, 260, 12, 6); ctx.fill();
    const mw = 260 * (f.meter / MAX_METER);
    if (mw > 0) {
      ctx.fillStyle = f.def.glow;
      rr(ctx, x, 510, mw, 8, 4); ctx.fill();
    }
    // Cost marker at 25.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x + 260 * (SPECIAL_COST / MAX_METER), 508);
    ctx.lineTo(x + 260 * (SPECIAL_COST / MAX_METER), 520);
    ctx.stroke();
    if (f.meter >= SPECIAL_COST) {
      ctx.fillStyle = '#ffd23f';
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.textAlign = f.id === 'p1' ? 'left' : 'right';
      ctx.fillText('READY', f.id === 'p1' ? x + 266 : x - 6, 519);
    }
  }
  ctx.textAlign = 'left';
}

function drawBanner(ctx, game) {
  if (game.bannerTimer <= 0 || !game.banner) return;
  ctx.save();
  ctx.textAlign = 'center';
  const big = game.banner === 'K.O.!' || game.banner.endsWith('WINS!');
  ctx.font = `bold ${big ? 74 : 52}px system-ui, sans-serif`;
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 18;
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#1a0b2e';
  ctx.strokeText(game.banner, VIEW.width / 2, 210);
  ctx.fillStyle = game.banner === 'K.O.!' ? '#ff3b30' : game.banner.endsWith('WINS!') ? '#ffd23f' : '#ffffff';
  ctx.fillText(game.banner, VIEW.width / 2, 210);
  ctx.restore();
  if (game.state === 'intro' && game.banner.startsWith('ROUND')) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillStyle = '#ffe9c9';
    ctx.fillText('Best of 3 — first to 2 rounds', VIEW.width / 2, 248);
    ctx.restore();
  }
}

function drawTitle(ctx, game) {
  ctx.fillStyle = 'rgba(12,6,26,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 76px system-ui, sans-serif';
  ctx.shadowColor = 'rgba(255,110,0,0.7)';
  ctx.shadowBlur = 26;
  const g = ctx.createLinearGradient(0, 90, 0, 170);
  g.addColorStop(0, '#ffb347');
  g.addColorStop(0.5, '#ff6a00');
  g.addColorStop(1, '#ff3b30');
  ctx.fillStyle = g;
  ctx.fillText('EMBER CLASH', VIEW.width / 2, 158);
  ctx.restore();
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.fillStyle = '#ffe9c9';
  ctx.fillText('A TWO-PLAYER DUEL — ONE KEYBOARD', VIEW.width / 2, 192);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = '#cfc4e8';
  ctx.fillText('Ember, the Flame Brawler  vs  Frost, the Ice Duelist', VIEW.width / 2, 224);
  ctx.restore();

  // Controls card.
  ctx.fillStyle = 'rgba(10,6,20,0.78)';
  rr(ctx, 180, 258, 600, 132, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1.5;
  rr(ctx, 180, 258, 600, 132, 12);
  ctx.stroke();
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffb347';
  ctx.fillText('P1 — EMBER', 210, 288);
  ctx.fillStyle = '#7fe3ff';
  ctx.fillText('P2 — FROST', 540, 288);
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillStyle = '#efe8ff';
  ctx.fillText('A / D move      W jump      S block', 210, 314);
  ctx.fillText('F jab    G heavy sweep    H fireball', 210, 338);
  ctx.fillText('← / → move      ↑ jump      ↓ block', 540, 314);
  ctx.fillText('J jab    K heavy sweep    L frostbolt', 540, 338);
  ctx.fillStyle = '#9d8fc4';
  ctx.fillText('Block to chip the hit away · meter builds on hits · 25 meter fires a bolt', 210, 368);

  // Blinking prompt.
  if (Math.floor(game.frame / 30) % 2 === 0) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillStyle = '#ffd23f';
    ctx.fillText('Press ENTER to fight', VIEW.width / 2, 436);
    ctx.restore();
  }
}

function drawMatchEnd(ctx, game) {
  ctx.fillStyle = 'rgba(12,6,26,0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = '#cfc4e8';
  ctx.fillText('Best of 3 — final score', VIEW.width / 2, 258);
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${game.fighters[0].def.name} ${game.fighters[0].roundsWon}  —  ${game.fighters[1].roundsWon} ${game.fighters[1].def.name}`, VIEW.width / 2, 300);
  if (Math.floor(game.frame / 30) % 2 === 0) {
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillStyle = '#ffd23f';
    ctx.fillText('Press R to play again', VIEW.width / 2, 342);
  }
  ctx.restore();
}

export function drawGame(ctx, game) {
  ctx.save();
  if (game.shakeTime > 0) {
    const m = game.shakeMag;
    ctx.translate((Math.random() - 0.5) * m * 2, (Math.random() - 0.5) * m * 2);
  }
  drawSky(ctx, game.frame);
  drawArena(ctx, game.frame);
  for (const f of game.fighters) drawFighter(ctx, f);
  drawProjectiles(ctx, game);
  drawParticles(ctx, game);
  ctx.restore();

  if (game.state === 'title') {
    drawTitle(ctx, game);
    return;
  }
  drawHUD(ctx, game);
  drawBanner(ctx, game);
  if (game.state === 'matchEnd') drawMatchEnd(ctx, game);
  if (game.state === 'fight' || game.state === 'intro' || game.state === 'roundEnd') {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(239,232,255,0.6)';
    ctx.fillText('P1: A/D move · W jump · S block · F jab · G heavy · H fireball      P2: ←/→ · ↑ · ↓ · J jab · K heavy · L frostbolt', VIEW.width / 2, 534);
    ctx.restore();
  }
}

export { ROUND_TIME_SECONDS };
