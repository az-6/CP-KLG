import { createFishRenderer, type FishPose, type Species } from './fish-renderer';

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(value, max));
const smooth = (value: number, target: number, rate: number, dt: number) =>
  value + (target - value) * (1 - Math.exp(-rate * dt));

// Horizontal radius, depth radius and speed are fractions of the viewport width.
// The silver school turns beyond the edge, the two larger fish bank in view.
const routes = {
  silver:    { center: .50, radius: .59, reach: .19, speed: .038, depth: .80, beat: 6.6 },
  yellowfin: { center: .50, radius: .41, reach: .14, speed: .032, depth: .62, beat: 4.8 },
  butterfly: { center: .73, radius: .20, reach: .09, speed: .014, depth: .67, beat: 6.1 },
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
    length: 0, depth: 0, effort: 0, visibility: 1,
    phase: index * 2.37, offset: index * 1.73,
  };
}

function ease(value: number) {
  const t = clamp(value, 0, 1);
  return t * t * (3 - 2 * t);
}

// Keep one continuous background behind the headings, map and meeting area.
// Only the hero controls and opaque product photos need local dimming.
type Region = { box: DOMRect; fade: number };
function visibility(fish: FishPose, x: number, y: number, regions: Region[], descent: number) {
  let light = 1 - .48 * ease(descent / .4);
  for (const { box, fade } of regions) {
    const dx = Math.max(box.left - x, x - box.right, 0);
    const dy = Math.max(box.top - y, y - box.bottom, 0);
    const clearance = Math.hypot(dx, dy) / (fade + fish.length * .24);
    light = Math.min(light, .14 + .86 * ease(clearance));
  }
  return light;
}

export function animateSchool(layer: HTMLElement) {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
  if (saveData) return;

  const canvas = layer.querySelector('canvas')!;
  const windowLayer = layer.parentElement!;
  const journey = layer.closest('[data-ocean-journey]')!;
  const content = journey.querySelectorAll<HTMLElement>(
    '.surface__brand, .showcase__intro, .showcase__actions, .featured__caption, [data-rail-track]',
  );
  const intro = journey.querySelector<HTMLElement>('.showcase__intro');
  const caption = journey.querySelector<HTMLElement>('.featured__caption');
  const actions = journey.querySelector<HTMLElement>('.showcase__actions');
  const stacked = matchMedia('(max-width: 900px)');
  const tracks = Array.from(layer.querySelectorAll<HTMLImageElement>('[data-fish]'), (image, index) => {
    const type = image.dataset.fish as Species;
    const route = routes[type];
    return {
      type, image, route, angle: 0, lane: 0, length: 0, offset: 2.4 * index,
      swimmers: type === 'silver'
        ? formation.map((member, i) => createSwimmer(type, i, member))
        : [createSwimmer(type, index)],
    };
  });
  const fish = tracks.flatMap(track => track.swimmers);
  const skin = layer.querySelector<HTMLImageElement>('[data-fish="silver"]')!;
  let width = 0, height = 0;
  let previous = 0, frame = 0, time = 0;
  let renderer: ReturnType<typeof createFishRenderer>;
  let inView = true;
  let layoutChanged = true;
  let regions: Region[] = [];
  let descent = 0;
  let pointerX = 0;
  let current = 0;

  function measure() {
    const first = !width || !height;
    width = layer.clientWidth;
    height = layer.clientHeight;
    if (!width || !height) return;
    const ratio = Math.min(devicePixelRatio, 2, Math.sqrt(2000000 / (width * height)));
    const pixelsWide = Math.round(width * ratio);
    const pixelsHigh = Math.round(height * ratio);
    if (canvas.width !== pixelsWide) canvas.width = pixelsWide;
    if (canvas.height !== pixelsHigh) canvas.height = pixelsHigh;
    // On phones, anchor the starting depths to gaps in the hero. Work in
    // document space so showing the browser toolbar doesn't drag the fish.
    const start = journey.getBoundingClientRect().top;
    const lanes = stacked.matches && actions && caption && intro ? {
      silver: intro.getBoundingClientRect().bottom - start + 18,
      butterfly: caption.getBoundingClientRect().top - start + 8,
      yellowfin: actions.getBoundingClientRect().bottom - start + 28,
    } : undefined;
    for (const track of tracks) {
      track.length = track.image.offsetWidth;
      track.lane = Math.min(.91, (lanes?.[track.type] ?? track.image.offsetTop) / height);
      if (first) {
        const { center, radius } = track.route;
        track.angle = Math.acos(clamp((track.image.offsetLeft / width - center) / radius, -1, 1));
      }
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

  function swim(track: typeof tracks[number], dt: number, descent: number) {
    const { route, length, lane, swimmers, offset } = track;
    const { center, radius, reach, speed } = route;
    const pulse = Math.sin(time * .62 + offset) + .45 * Math.sin(time * 1.23 + offset);
    const pace = speed * (1 + .14 * pulse) + current * .002;
    // Parameterize the ellipse by distance so the fish keeps swimming through
    // the ends of the arc, even when its projected horizontal speed is zero.
    const tangent = Math.hypot(radius * Math.sin(track.angle), reach * Math.cos(track.angle));
    const rate = pace / tangent;
    track.angle += dt * rate;
    const reef = track.type === 'butterfly';
    const lift = Math.min(height * .057, length * (reef ? .85 : .36), stacked.matches ? 10 : Infinity);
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
      f.x = center + radius * cos;

      const undulation = 4 * a + offset;
      const bob = time * bobRate + f.offset;
      const rise = f.member.rise * length;
      f.y = lane + (lift * Math.sin(undulation) + heave * Math.sin(bob) - rise) / height;
      f.y -= descent * (.10 + .21 * (1 - f.depth));

      // Align the nose to the 3D tangent. Curvature controls the bank and the
      // lag of the caudal fin, not just the projected left/right direction.
      const dx = -radius * sin;
      const dz = reach * (cos + .39 * Math.cos(3 * a + offset));
      const yaw = Math.atan2(dz, -dx);
      const change = yaw - f.yaw;
      const angularSpeed = dt ? Math.atan2(Math.sin(change), Math.cos(change)) / dt : 0;
      f.turn = smooth(f.turn, clamp(angularSpeed, -1.2, 1.2), 4, dt);
      f.yaw = yaw;
      const verticalSpeed = 4 * lift * Math.cos(undulation) * rate
        + heave * Math.cos(bob) * bobRate;
      f.pitch = Math.atan2(verticalSpeed, width * Math.hypot(dx, dz) * rate);
      f.bank = -.34 * f.turn + .07 * Math.sin(bob + a);

      // Short bursts of propulsion alternate with quieter glides.
      const drive = .72 + .17 * pulse + .21 * Math.abs(f.turn);
      f.phase += dt * route.beat * (.58 + .56 * drive + .05 * Math.sin(f.offset));
      f.effort = (reef ? 19 : 34) * drive;
      const light = visibility(f, f.x * width, f.y * height, regions, descent);
      // A swipe can cross an entire fade in one frame. Ease back into view
      // more slowly so a narrow gap between controls never produces a flash.
      f.visibility = time ? smooth(f.visibility, light, light < f.visibility ? 6 : 3.5, dt) : light;
    }
  }

  function draw(now: number) {
    frame = 0;
    if (!renderer || !width || !height) return;
    const dt = previous ? clamp((now - previous) / 1000, 0, .08) : 0;
    previous = now;
    time += dt;
    if (layoutChanged) measureContent();
    const targetDepth = Number(windowLayer.style.getPropertyValue('--depth'));
    descent = time ? smooth(descent, targetDepth, 9, dt) : targetDepth;
    current = smooth(current, pointerX, 1.6, dt);
    for (const track of tracks) swim(track, dt, descent);
    renderer(fish, width, height, 1 - .88 * descent, time);
    if (!layer.hasAttribute('data-model')) layer.setAttribute('data-model', '');
    frame = requestAnimationFrame(draw);
  }

  function sync() {
    cancelAnimationFrame(frame);
    frame = 0;
    previous = 0;
    pointerX = 0;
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
  content.forEach(el => resize.observe(el));
  window.addEventListener('scroll', () => { layoutChanged = true; }, { passive: true });
  window.addEventListener('pointermove', event => {
    if (event.pointerType === 'mouse' && width) pointerX = event.clientX / width - .5;
  }, { passive: true });
  document.addEventListener('pointerout', event => { if (!event.relatedTarget) pointerX = 0; });
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    sync();
  }).observe(layer);
  motion.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
  measure();
  skin.decode().then(initialize, () => { /* Keep the still composition. */ });
}
