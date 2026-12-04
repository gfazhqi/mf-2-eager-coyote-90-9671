// World generation for Drift Horizon.
// Deterministic: a single seed string produces the same systems, planets and belts every run.

// Tiny 32-bit hash (FNV-1a style) turning a seed string into a number.
export function hashSeed(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

// mulberry32: fast, good-enough PRNG returning [0,1). Deterministic given a state.
export function makeRng(seed) {
  let s = typeof seed === 'number' ? seed >>> 0 : hashSeed(String(seed));
  return function rng() {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PLANET_NAMES = ['Aldern', 'Brun', 'Cielo', 'Duna', 'Eos', 'Ferro', 'Gale', 'Hestia', 'Ionia', 'Jarilo'];
const SYSTEM_NAMES = ['Solace', 'Vega Minor', 'Kestrel', 'Praxis', 'Thule', 'Nadir'];

function range(rng, a, b) {
  return a + rng() * (b - a);
}
function pick(rng, arr) {
  return arr[Math.floor(rng() * arr.length)];
}

// One star system: a star, a ring of planets, and one or more asteroid belts.
export function generateSystem(seed, index = 0) {
  const rng = makeRng(hashSeed(String(seed)) + index * 2654435761);
  const name = SYSTEM_NAMES[index % SYSTEM_NAMES.length];
  const star = {
    radius: range(rng, 70, 130),
    hue: range(rng, 20, 60), // warm-to-yellow suns
    color: '',
  };
  star.color = `hsl(${star.hue}, 85%, 68%)`;

  const planetCount = 3 + Math.floor(rng() * 3);
  const planets = [];
  let orbit = star.radius + 180;
  for (let i = 0; i < planetCount; i++) {
    orbit += range(rng, 120, 260);
    const r = range(rng, 14, 40);
    planets.push({
      name: `${pick(rng, PLANET_NAMES)}-${index + 1}${i}`,
      orbit,
      angle: rng() * Math.PI * 2,
      speed: range(rng, 0.00006, 0.00022) * (rng() < 0.5 ? -1 : 1),
      radius: r,
      hue: range(rng, 0, 360),
      resources: 20 + Math.floor(rng() * 60),
      hasDock: rng() < 0.45,
    });
  }

  const beltCount = 1 + Math.floor(rng() * 2);
  const belts = [];
  for (let b = 0; b < beltCount; b++) {
    const beltOrbit = orbit + range(rng, 200, 500) + b * 300;
    const count = 12 + Math.floor(rng() * 24);
    const asteroids = [];
    for (let a = 0; a < count; a++) {
      asteroids.push({
        orbit: beltOrbit + range(rng, -70, 70),
        angle: rng() * Math.PI * 2,
        speed: range(rng, 0.00005, 0.00018),
        radius: range(rng, 5, 18),
        hue: range(rng, 20, 45),
      });
    }
    belts.push({ orbit: beltOrbit, asteroids });
  }

  return { name, index, seed, star, planets, belts };
}

// Convenience: build N systems for the star map.
export function generateGalaxy(seed, count = 3) {
  const systems = [];
  for (let i = 0; i < count; i++) systems.push(generateSystem(seed, i));
  return { seed, systems };
}
