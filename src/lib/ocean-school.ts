import { createFishRenderer, type Species } from './fish-renderer';

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(value, max));
const smooth = (from: number, to: number, rate: number, dt: number) =>
  from + (to - from) * (1 - Math.exp(-rate * dt));

export function animateSchool(layer: HTMLElement) {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const mouse = matchMedia('(any-hover: hover) and (any-pointer: fine)');
  const conserve = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
  if (conserve) return;

  const canvas = layer.querySelector('canvas')!;
  const windowLayer = layer.parentElement!;
  const fish = Array.from(layer.querySelectorAll<HTMLImageElement>('[data-fish]'), (image, i) => {
    const type = image.dataset.fish as Species;
    const direction = i === 1 ? 1 : -1;
    return {
      image, type, direction, depth: Number(image.dataset.depth),
      x: image.offsetLeft / layer.clientWidth, y: image.offsetTop / layer.clientHeight,
      length: image.offsetWidth, lane: image.offsetTop / layer.clientHeight,
      yaw: direction === 1 ? Math.PI - .25 : .18, pitch: 0, bank: 0,
      turn: 0, speed: 0, phase: i * 1.75, effort: 24, offset: i * 2.37,
    };
  });
  type Fish = typeof fish[number];
  let width = layer.clientWidth;
  let height = layer.clientHeight;
  let frame = 0, previous = 0, time = 0;
  let inView = true;
  let renderer: ReturnType<typeof createFishRenderer>;
  let pointer: { x: number; y: number; since: number; last: number; follower: Fish } | undefined;

  function paint() {
    if (renderer) {
      const depth = Number(windowLayer.style.getPropertyValue('--depth'));
      renderer(fish, width, height, 1 - .88 * depth);
      return;
    }
    for (const f of fish) {
      const flip = Math.cos(f.yaw) < 0 ? -1 : 1;
      const dx = f.x * width - f.image.offsetLeft;
      const dy = f.y * height - f.image.offsetTop;
      f.image.style.transform = `translate3d(${dx}px, ${dy}px, 0) translate(-50%, -50%) scaleX(${flip}) rotate(${-f.pitch}rad)`;
    }
  }

  function measure() {
    width = layer.clientWidth;
    height = layer.clientHeight;
    if (!width || !height) return;
    const ratio = Math.min(devicePixelRatio, 2, Math.sqrt(2000000 / (width * height)));
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    for (const f of fish) {
      f.length = f.image.offsetWidth;
      const lane = f.image.offsetTop / height;
      f.y = clamp(f.y + lane - f.lane, .06, .94);
      f.lane = lane;
    }
    paint();
  }

  const forgetPointer = () => { pointer = undefined; };
  window.addEventListener('scroll', forgetPointer, { passive: true });
  window.addEventListener('blur', forgetPointer);
  document.addEventListener('pointerout', event => { if (!event.relatedTarget) forgetPointer(); });
  window.addEventListener('pointermove', event => {
    if (!inView || !mouse.matches || event.pointerType !== 'mouse' || motion.matches) return;
    const x = event.clientX;
    const y = event.clientY - layer.getBoundingClientRect().top;
    const distance = (f: Fish) => Math.hypot(f.x * width - x, f.y * height - y);
    const follower = pointer?.follower ?? fish.reduce((a, b) => distance(a) < distance(b) ? a : b);
    const now = performance.now();
    pointer = { x, y, follower, since: pointer?.since ?? now, last: now };
  }, { passive: true });

  function swim(f: Fish, dt: number, now: number) {
    const reef = f.type === 'butterfly';
    const tuna = f.type === 'yellowfin';
    const cruise = clamp(width * .031, 19, 45) * (tuna ? 1 : reef ? .68 : .94 - f.depth * .35);
    const margin = Math.min(width * .4, f.length * .46 + cruise * .85);
    const x = f.x * width;
    if (x < margin) f.direction = 1;
    if (x > width - margin) f.direction = -1;

    const drift = Math.sin(time * .34 + f.offset);
    const excursion = Math.min(height * .075, cruise * (reef ? .95 : .58));
    let targetY = f.lane * height + excursion * drift;
    let direction = f.direction;
    let pace = 1 + .09 * Math.sin(time * .87 + f.offset);

    if (pointer?.follower === f && now - pointer.since > 170) {
      const dx = clamp(pointer.x, margin, width - margin) - x;
      if (Math.abs(dx) > .32 * f.length) direction = Math.sign(dx);
      targetY = clamp(pointer.y + (pointer.y > height / 2 ? -48 : 48), .09*height, .91*height);
      const distance = Math.hypot(dx, targetY - f.y * height);
      pace = clamp(distance / (f.length * .82), .44, 1.65);
      if (distance < f.length * .38) {
        f.direction = direction;
        forgetPointer();
      }
    }

    // A spring turns the nose through depth. Its horizontal projection also
    // determines forward travel, so the fish slows into a turn and glides out.
    const angle = .19 + .14 * Math.sin(time * .47 + f.offset);
    const targetYaw = direction < 0 ? angle : Math.PI - angle;
    const response = reef ? 3.6 : tuna ? 2.65 : 3.1;
    const error = f.yaw - targetYaw;
    const impulse = f.turn + response * error;
    const decay = Math.exp(-response * dt);
    f.yaw = targetYaw + (error + impulse * dt) * decay;
    f.turn = (f.turn - response * impulse * dt) * decay;
    const lift = clamp((targetY - f.y * height) / (cruise * 2), -.46, .46);
    f.pitch = smooth(f.pitch, lift, 2.7, dt);
    f.bank = smooth(f.bank, -.19 * f.turn + .065 * Math.sin(f.phase * .54), 3, dt);
    f.speed = smooth(f.speed, cruise * pace, 2.25, dt);
    const activity = f.speed / cruise + .28 * Math.abs(f.turn);
    f.phase += dt * (reef ? 5.4 : tuna ? 3.3 : 4.2) * (.45 + .55 * activity);
    f.effort = (reef ? 15 : 23) * (.65 + .35 * activity);
    const stride = f.speed * dt * (1 + .04 * Math.sin(2 * f.phase));
    f.x -= Math.cos(f.yaw) * Math.cos(f.pitch) * stride / width;
    f.y += Math.sin(f.pitch) * stride / height;
  }

  function draw(now: number) {
    const dt = previous ? clamp((now - previous) / 1000, 0, .06) : 0;
    previous = now;
    time += dt;
    if (pointer && now - pointer.last > 4000) forgetPointer();
    for (const f of fish) swim(f, dt, now);
    paint();
    frame = requestAnimationFrame(draw);
  }
  function sync() {
    cancelAnimationFrame(frame);
    previous = 0;
    forgetPointer();
    if (!inView || document.hidden) return;
    paint();
    if (!motion.matches) frame = requestAnimationFrame(draw);
  }

  const skin = fish.find(f => f.type === 'silver')!.image;
  function initialize() {
    renderer = createFishRenderer(canvas, skin);
    layer.toggleAttribute('data-model', Boolean(renderer));
    sync();
  }
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    renderer = undefined;
    layer.removeAttribute('data-model');
    sync();
  });
  canvas.addEventListener('webglcontextrestored', initialize);
  new ResizeObserver(measure).observe(layer);
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    sync();
  }).observe(layer);
  motion.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
  measure();
  sync();
  skin.decode().then(initialize, () => { /* The remaining fish can still swim. */ });
}
