// Drift Horizon - a small 2D space-exploration game.
// Fly a ship around a procedurally generated system, mine resources, dodge asteroids, dock to bank cargo.

import { generateSystem } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const hud = document.getElementById('hud');

const SEED = new URLSearchParams(location.search).get('seed') || 'drift-1';
const system = generateSystem(SEED, 0);

// --- world layout -----------------------------------------------------------
const star = system.star;

// Flatten belts into a single asteroid list so collision checks stay simple.
const asteroids = [];
for (const belt of system.belts) {
  for (const a of belt.asteroids) asteroids.push(a);
}

// A dock sits on the first planet flagged hasDock, or the first planet as a fallback.
const dockPlanet = system.planets.find((p) => p.hasDock) || system.planets[0];

// --- ship -------------------------------------------------------------------
const ship = {
  x: canvas.width / 2,
  y: canvas.height / 2,
  vx: 0,
  vy: 0,
  angle: -Math.PI / 2,
  thrust: 0.12,
  maxSpeed: 5.5,
  friction: 0.99,
  radius: 11,
};
let cargo = 0;
let score = 0;
let hull = 100;
let docked = false;
let message = '';
let messageUntil = 0;

const keys = new Set();
addEventListener('keydown', (e) => {
  keys.add(e.key.toLowerCase());
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(e.key.toLowerCase())) e.preventDefault();
});
addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
addEventListener('blur', () => keys.clear());

// --- resource pickups -------------------------------------------------------
const resources = [];
function spawnResource() {
  const angle = Math.random() * Math.PI * 2;
  const dist = 300 + Math.random() * 600;
  resources.push({
    x: canvas.width / 2 + Math.cos(angle) * dist,
    y: canvas.height / 2 + Math.sin(angle) * dist,
    radius: 6,
    value: 10 + Math.floor(Math.random() * 20),
    bob: Math.random() * Math.PI * 2,
  });
}
for (let i = 0; i < 18; i++) spawnResource();

function say(text) {
  message = text;
  messageUntil = performance.now() + 2200;
}

// --- input + physics --------------------------------------------------------
function vecFromKeys() {
  let ax = 0;
  let ay = 0;
  if (keys.has('w') || keys.has('arrowup')) ay -= 1;
  if (keys.has('s') || keys.has('arrowdown')) ay += 1;
  if (keys.has('a') || keys.has('arrowleft')) ax -= 1;
  if (keys.has('d') || keys.has('arrowright')) ax += 1;
  return { ax, ay };
}

function update(dt) {
  if (docked) {
    if (keys.has(' ')) docked = false;
    return;
  }

  const { ax, ay } = vecFromKeys();
  if (ax || ay) {
    const len = Math.hypot(ax, ay) || 1;
    ship.vx += (ax / len) * ship.thrust;
    ship.vy += (ay / len) * ship.thrust;
    ship.angle = Math.atan2(ay, ax);
  }
  ship.vx *= ship.friction;
  ship.vy *= ship.friction;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > ship.maxSpeed) {
    ship.vx = (ship.vx / speed) * ship.maxSpeed;
    ship.vy = (ship.vy / speed) * ship.maxSpeed;
  }
  ship.x += ship.vx;
  ship.y += ship.vy;

  // Collect resources.
  for (let i = resources.length - 1; i >= 0; i--) {
    const r = resources[i];
    if (Math.hypot(r.x - ship.x, r.y - ship.y) < r.radius + ship.radius) {
      cargo += 1;
      score += r.value;
      resources.splice(i, 1);
      spawnResource();
    }
  }

  // Asteroid collisions damage the hull.
  for (const a of asteroids) {
    if (Math.hypot(a.x - ship.x, a.y - ship.y) < a.radius + ship.radius) {
      hull = Math.max(0, hull - 18);
      ship.vx *= -0.4;
      ship.vy *= -0.4;
      say('Hull breach!');
    }
  }

  // Dock when near the dock planet. Fire the arrival message once, not every frame.
  const dp = planetPos(dockPlanet);
  const nearDock = Math.hypot(dp.x - ship.x, dp.y - ship.y) < dockPlanet.radius + 60;
  if (nearDock && !docked) {
    docked = true;
    hull = Math.min(100, hull + 30);
    ship.vx = 0;
    ship.vy = 0;
    if (cargo > 0) {
      score += cargo * 25;
      say(`Banked ${cargo} cargo at ${dockPlanet.name} - repair +30`);
      cargo = 0;
    } else {
      say(`Docked at ${dockPlanet.name} - SPACE to leave`);
    }
  } else if (!nearDock && docked) {
    docked = false;
  }
}

// Planets and asteroids orbit the system center (canvas middle).
function planetPos(p) {
  p.angle += p.speed * 16;
  return {
    x: canvas.width / 2 + Math.cos(p.angle) * p.orbit,
    y: canvas.height / 2 + Math.sin(p.angle) * p.orbit,
    radius: p.radius,
  };
}

function updateBodies() {
  for (const belt of system.belts) {
    for (const a of belt.asteroids) {
      a.angle += a.speed * 16;
      a.x = canvas.width / 2 + Math.cos(a.angle) * a.orbit;
      a.y = canvas.height / 2 + Math.sin(a.angle) * a.orbit;
    }
  }
}

// --- rendering --------------------------------------------------------------
function draw() {
  ctx.fillStyle = '#05060f';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const cx = canvas.width / 2;
  const cy = canvas.height / 2;

  // Star glow.
  const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, star.radius * 3);
  glow.addColorStop(0, star.color);
  glow.addColorStop(0.35, 'rgba(255,180,80,0.25)');
  glow.addColorStop(1, 'rgba(255,180,80,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.beginPath();
  ctx.arc(cx, cy, star.radius, 0, Math.PI * 2);
  ctx.fillStyle = star.color;
  ctx.fill();

  // Orbits.
  ctx.strokeStyle = 'rgba(120,140,200,0.15)';
  for (const p of system.planets) {
    ctx.beginPath();
    ctx.arc(cx, cy, p.orbit, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Planets.
  for (const p of system.planets) {
    const pos = planetPos(p);
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, p.radius, 0, Math.PI * 2);
    ctx.fillStyle = `hsl(${p.hue}, 55%, 55%)`;
    ctx.fill();
    if (p === dockPlanet) {
      ctx.strokeStyle = '#7cf0d0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, p.radius + 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 1;
    }
  }

  // Asteroids.
  for (const a of asteroids) {
    ctx.beginPath();
    ctx.arc(a.x, a.y, a.radius, 0, Math.PI * 2);
    ctx.fillStyle = `hsl(${a.hue}, 25%, 42%)`;
    ctx.fill();
  }

  // Resources.
  for (const r of resources) {
    r.bob += 0.08;
    const pulse = 1 + Math.sin(r.bob) * 0.25;
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.radius * pulse, 0, Math.PI * 2);
    ctx.fillStyle = '#8ef2ff';
    ctx.fill();
  }

  // Ship.
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle + Math.PI / 2);
  ctx.beginPath();
  ctx.moveTo(0, -ship.radius);
  ctx.lineTo(ship.radius * 0.8, ship.radius);
  ctx.lineTo(0, ship.radius * 0.5);
  ctx.lineTo(-ship.radius * 0.8, ship.radius);
  ctx.closePath();
  ctx.fillStyle = docked ? '#7cf0d0' : '#e8f1ff';
  ctx.fill();
  ctx.restore();

  // Thrust flame hint.
  if (!docked && (keys.has('w') || keys.has('arrowup'))) {
    ctx.beginPath();
    ctx.arc(ship.x, ship.y + ship.radius, 5 + Math.random() * 4, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,180,80,0.7)';
    ctx.fill();
  }
}

function drawHud() {
  const lines = [
    `system ${system.name} / seed ${SEED}`,
    `score ${score}   cargo ${cargo}   hull ${hull}%`,
    docked ? 'DOCKED - SPACE to undock' : 'WASD / arrows to fly',
  ];
  if (performance.now() < messageUntil) lines.push(message);
  hud.textContent = lines.join('\n');
}

// --- loop -------------------------------------------------------------------
let last = performance.now();
function frame(now) {
  const dt = Math.min(50, now - last) / 16.67; // normalize to ~60fps steps
  last = now;
  update(dt);
  updateBodies();
  draw();
  drawHud();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
