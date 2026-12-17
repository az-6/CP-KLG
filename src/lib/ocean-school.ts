import { saveData } from './save-data';
import { createFishRenderer, type FishPose, type Species } from './fish-renderer';

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(value, max));
const smooth = (value: number, target: number, rate: number, dt: number) =>
  value + (target - value) * (1 - Math.exp(-rate * dt));

// Each species banks at a different distance from the edge. A minimum speed
// in body lengths per second keeps crossings natural on narrow screens.
const routes = {
  silver:    { radius: .55, reach: .19, speed: .038, minSpeed: .76, depth: .80, beat: 6.6 },
  yellowfin: { radius: .46, reach: .14, speed: .032, minSpeed: .36, depth: .62, beat: 4.8 },
  butterfly: { radius: .45, reach: .09, speed: .019, minSpeed: .38, depth: .67, beat: 6.1 },
};

// Stagger the shoal in three dimensions. Spacing is relative to body length.
const formation = [
  { lag: 0, rise: 0, distance: .02, size: .95 },
  { lag: .63, rise: .56, distance: .09, size: .84 },
  { lag: .94, rise: -.44, distance: -.04, size: 1 },
  { lag: 1.57, rise: .19, distance: -.03, size: .91 },
  { lag: 1.92, rise: .84, distance: .07, size: .76 },
  { lag: 2.32, rise: -.58, distance: .04, size: .85 },
  { lag: 2.9, rise: .03, distance: .11, size: .78 },
];

function createSwimmer(type: Species, index: number, member = { lag: 0, rise: 0, distance: 0, size: 1 }) {
  return {
    type, member, x: 0, y: 0, yaw: 0, pitch: 0, bank: 0, turn: 0,
    length: 0, depth: 0, effort: 0, visibility: 1, daylight: 1,
    phase: index * 2.37, offset: index * 1.73,
  };
}

function ease(value: number) {
  const t = clamp(value, 0, 1);
  return t * t * (3 - 2 * t);
}

// Keep silhouettes faintly visible behind copy, and fade ahead of photos.
type Region = { box: DOMRect; fade: number };
function visibility(fish: FishPose, x: number, y: number, regions: Region[], descent: number) {
  let light = 1 - .4 * ease(descent / .45);
  for (const { box, fade } of regions) {
    const dx = Math.max(box.left - x, x - box.right, 0);
    const dy = Math.max(box.top - y, y - box.bottom, 0);
    const clearance = Math.hypot(dx, dy) / (fade + fish.length * .24);
    light = Math.min(light, .34 + .66 * ease(clearance));
  }
  return light;
}

export function animateSchool(layer: HTMLElement) {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  if (saveData) return;

  const canvas = layer.querySelector('canvas')!;
  const journey = layer.closest('[data-ocean-journey]')!;
  const surface = journey.querySelector<HTMLElement>('.surface')!;
  const content = journey.querySelectorAll<HTMLElement>(
    '.surface__brand > *, .showcase__intro, .showcase__actions, .featured__caption, ' +
    '#products-title, [data-rail-track], #locations-title, .meeting__inner > *',
  );
  const intro = journey.querySelector<HTMLElement>('.showcase__intro');
  const caption = journey.querySelector<HTMLElement>('.featured__caption');
  const actions = journey.querySelector<HTMLElement>('.showcase__actions');
  const stacked = matchMedia('(max-width: 900px)');
  const tracks = Array.from(layer.querySelectorAll<HTMLImageElement>('[data-fish]'), (image, index) => {
    const type = image.dataset.fish as Species;
    const route = routes[type];
    const deep = image.classList.contains('deep');
    const members = deep ? formation.slice(0, 4) : formation;
    return {
      type, image, route, deep, angle: 0, dive: 0, length: 0, offset: 2.4 * index,
      swimmers: type === 'silver'
        ? members.map((member, i) => createSwimmer(type, i + index, member))
        : [createSwimmer(type, index)],
    };
  });
  const fish = tracks.flatMap(track => track.swimmers);
  const skin = layer.querySelector<HTMLImageElement>('[data-fish="silver"]')!;
  let width = 0, height = 0, surfaceHeight = 0;
  let previous = 0, frame = 0, time = 0;
  let renderer: ReturnType<typeof createFishRenderer>;
  let inView = true;
  let layoutChanged = true;
  let regions: Region[] = [];

  function measure() {
    const oldHeight = height;
    width = layer.clientWidth;
    height = layer.clientHeight;
    surfaceHeight = surface.offsetHeight;
    if (!width || !height) return;
    // One page-sized canvas scrolls natively, even between animation frames.
    // Bound the drawing buffer on high-DPI phones and long pages.
    const ratio = Math.min(devicePixelRatio, stacked.matches ? 1.5 : 2, 4096 / Math.max(width, height), Math.sqrt(3_000_000 / (width * height)));
    const pixelsWide = Math.round(width * ratio);
    const pixelsHigh = Math.round(height * ratio);
    if (canvas.width !== pixelsWide) canvas.width = pixelsWide;
    if (canvas.height !== pixelsHigh) canvas.height = pixelsHigh;
    const start = layer.getBoundingClientRect().top;
    const openings = !oldHeight && stacked.matches && actions && caption && intro ? {
      silver: intro.getBoundingClientRect().bottom - start + 18,
      butterfly: caption.getBoundingClientRect().top - start + 8,
      yellowfin: actions.getBoundingClientRect().bottom - start + 28,
    } : undefined;
    for (const track of tracks) {
      let y = oldHeight / 2 - (oldHeight / 2 - track.length) * Math.cos(track.dive);
      let rising = Math.sin(track.dive) < 0;
      track.length = track.image.offsetWidth;
      if (!oldHeight) {
        y = track.image.offsetTop;
        if (openings && !track.deep) y = openings[track.type];
        rising = track.deep ? track.type === 'yellowfin' : track.type !== 'yellowfin';
        const rightward = track.type === 'butterfly' || (track.deep && track.type === 'yellowfin');
        const x = (track.image.offsetLeft / width - .5) / track.route.radius;
        track.angle = (rightward ? -1 : 1) * Math.acos(clamp(x, -1, 1));
      }
      // Preserve the current depth and direction if a branch detail expands.
      const phase = Math.acos(clamp((height / 2 - y) / (height / 2 - track.length), -1, 1));
      track.dive = rising ? -phase : phase;
    }
    layoutChanged = true;
    if (!frame) sync();
  }

  function measureContent() {
    const top = layer.getBoundingClientRect().top;
    regions = Array.from(content, el => {
      const box = el.getBoundingClientRect();
      box.y -= top;
      // Begin fading before the leading edge of a product card crosses a fish.
      return { box, fade: el.hasAttribute('data-rail-track') ? 128 : 16 };
    });
    layoutChanged = false;
  }

  function swim(track: typeof tracks[number], dt: number) {
    const { route, length, swimmers, offset } = track;
    const { radius, reach } = route;
    const pulse = Math.sin(time * .62 + offset) + .45 * Math.sin(time * 1.23 + offset);
    const pace = Math.max(width * route.speed, length * route.minSpeed) * (1 + .14 * pulse);
    // Parameterize the ellipse by distance so the fish keeps swimming through
    // the ends of the arc, even when its projected horizontal speed is zero.
    const tangent = Math.hypot(radius * Math.sin(track.angle), reach * Math.cos(track.angle));
    const rate = pace / (width * tangent);
    track.angle += dt * rate;
    // A slower, independent rise and dive carries the group across the entire
    // page. Vary the slope through each turn so successive passes diverge.
    const span = height / 2 - length;
    const climb = pace * (.46 - .58 * Math.cos(time * route.beat * .06 - offset * .17));
    track.dive += dt * climb / span;
    const reef = track.type === 'butterfly';
    const bobRate = reef ? .77 : .49;
    const heave = length * (reef ? .115 : .055);

    for (const f of swimmers) {
      const lag = f.member.lag * length / (width * radius);
      const a = track.angle - lag;
      const sin = Math.sin(a), cos = Math.cos(a);
      const sway = Math.sin(3 * a + offset);
      const approach = sin + .13 * sway;
      f.depth = route.depth + f.member.distance - .115 * approach;
      f.length = length * f.member.size / (1 + 1.65 * (f.depth - .48));
      f.x = .5 + radius * cos;

      const dive = track.dive - f.member.lag * length * .46 / span;
      const bob = time * bobRate + f.offset;
      const rise = f.member.rise * length;
      const y = height / 2 - span * Math.cos(dive) + heave * Math.sin(bob) - rise;
      f.y = y / height;
      const descent = clamp((y - surfaceHeight * .8) / (height - surfaceHeight * .8), 0, 1);
      f.daylight = 1 - .88 * descent;

      // Align the nose to the 3D tangent. Curvature controls the bank and the
      // lag of the caudal fin, not just the projected left/right direction.
      const dx = -radius * sin;
      const dz = reach * (cos + .39 * Math.cos(3 * a + offset));
      const yaw = Math.atan2(dz, -dx);
      const change = yaw - f.yaw;
      const angularSpeed = dt ? Math.atan2(Math.sin(change), Math.cos(change)) / dt : 0;
      f.turn = smooth(f.turn, clamp(angularSpeed, -1.2, 1.2), 4, dt);
      f.yaw = yaw;
      const verticalSpeed = climb * Math.sin(dive) + heave * Math.cos(bob) * bobRate;
      f.pitch = Math.atan2(verticalSpeed, width * Math.hypot(dx, dz) * rate);
      f.bank = -.34 * f.turn + .07 * Math.sin(bob + a);

      // Short bursts of propulsion alternate with quieter glides.
      const drive = .72 + .17 * pulse + .21 * Math.abs(f.turn);
      f.phase += dt * route.beat * (.58 + .56 * drive + .05 * Math.sin(f.offset));
      f.effort = (reef ? 19 : 34) * drive;
      const light = visibility(f, f.x * width, y, regions, descent);
      f.visibility = time ? smooth(f.visibility, light, light < f.visibility ? 6 : 3.5, dt) : light;
    }
  }

  function draw(now: number) {
    frame = 0;
    if (!renderer || !width || !height) return;
    // The distant fish need fewer frames than the interactive foreground.
    if (stacked.matches && previous && now - previous < 1000 / 30 - 1) {
      frame = requestAnimationFrame(draw);
      return;
    }
    const dt = previous ? clamp((now - previous) / 1000, 0, .08) : 0;
    previous = now;
    time += dt;
    if (layoutChanged) measureContent();
    for (const track of tracks) swim(track, dt);
    renderer(fish, width, height, time);
    if (!layer.hasAttribute('data-model')) layer.setAttribute('data-model', '');
    frame = requestAnimationFrame(draw);
  }

  let requested = false;
  function sync() {
    cancelAnimationFrame(frame);
    frame = 0;
    previous = 0;
    if (!requested && inView && !motion.matches && !document.hidden) {
      requested = true;
      skin.decode().then(initialize, () => { /* Keep the still composition. */ });
    }
    if (!renderer || !inView || document.hidden || motion.matches) {
      layer.removeAttribute('data-model');
      return;
    }
    layoutChanged = true;
    frame = requestAnimationFrame(draw);
  }

  function initialize() {
    renderer = createFishRenderer(canvas, skin);
    sync();
  }
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    renderer = undefined;
    sync();
  });
  canvas.addEventListener('webglcontextrestored', initialize);
  const resize = new ResizeObserver(measure);
  resize.observe(layer);
  resize.observe(surface);
  content.forEach(el => resize.observe(el));
  // Desktop parallax moves the content masks, never the swimmers.
  window.addEventListener('scroll', () => {
    if (!stacked.matches) layoutChanged = true;
  }, { passive: true });
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    sync();
  }).observe(layer);
  motion.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
  measure();
}
