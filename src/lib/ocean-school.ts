import { createFishRenderer, type Species } from './fish-renderer';
import { monumentLayout } from './monument';
import { positionOnSand, type BottomSpecies } from './reef-animals';

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(value, max));
const smooth = (from: number, to: number, rate: number, dt: number) =>
  from + (to - from) * (1 - Math.exp(-rate * dt));

export function animateSchool(layer: HTMLElement) {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const mouse = matchMedia('(any-hover: hover) and (any-pointer: fine)');
  const conserve = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
  const still = () => motion.matches || conserve;

  const canvas = layer.querySelector('canvas')!;
  const windowLayer = layer.parentElement!;
  const reef = windowLayer.querySelector<HTMLElement>('.reef')!;
  let reefHeight = reef.offsetHeight;
  const links = Array.from(layer.querySelectorAll<HTMLAnchorElement>('[data-animal]'));
  const sandLinks = links.filter(link => link.hasAttribute('data-sand'));
  const bottom = sandLinks.map((link, i) => {
    const type = link.dataset.animal as BottomSpecies;
    const group = sandLinks.filter(item => item.dataset.animal === type);
    return { type, link, slot: group.indexOf(link), count: group.length,
      x: 0, y: 0, size: 0, stride: 0, rockEdge: 0, phase: 0, time: i*.45 };
  });
  const fish = Array.from(layer.querySelectorAll<HTMLElement>('[data-fish]'), (image, i) => {
    const type = image.dataset.fish as Species;
    const direction = i % 2 ? 1 : -1;
    const link = image.dataset.swimmer === undefined ? undefined : links[Number(image.dataset.swimmer)];
    return {
      image, type, link, habitat: image.dataset.habitat, visibility: 1, direction, depth: Number(image.dataset.depth),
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
  let disturbance = 0, startledUntil = 0;
  let renderer: ReturnType<typeof createFishRenderer>;
  let pointer: { x: number; y: number; since: number; last: number; follower: Fish } | undefined;

  // Keep the horizontal swimming lanes above the approaching seabed.
  function waterHeight() {
    return height - Number(windowLayer.style.getPropertyValue('--reef-clearance'));
  }

  // A moving target holds still while a visitor reads its label or taps it.
  const label = windowLayer.parentElement!.querySelector<HTMLElement>('.animal-label')!;
  let held: HTMLAnchorElement | null = null;
  function release() {
    held = null;
    label.removeAttribute('data-visible');
  }
  for (const link of links) {
    const hold = () => {
      held = link;
      pointer = undefined;
      const rect = link.getBoundingClientRect();
      label.textContent = link.getAttribute('aria-label');
      const { offsetWidth, offsetHeight } = label;
      const x = clamp(rect.left + (rect.width-offsetWidth)/2, 10, width-offsetWidth-10);
      const below = rect.bottom + 8;
      const above = rect.top - offsetHeight - 8;
      // Prefer the outer edges, away from the central meeting actions.
      const y = above < 8 || (rect.top > height/2 && below + offsetHeight < height-8) ? below : above;
      label.style.transform = `translate3d(${x}px,${y}px,0)`;
      label.setAttribute('data-visible', '');
    };
    const leave = () => { if (held === link) release(); };
    link.addEventListener('pointerenter', hold);
    link.addEventListener('pointerleave', leave);
    link.addEventListener('pointercancel', leave);
    link.addEventListener('focus', hold);
    link.addEventListener('blur', leave);
    link.addEventListener('keydown', event => { if (event.key === 'Escape') release(); });
  }

  function moveLink(link: HTMLAnchorElement, x: number, y: number, size: number, visible: boolean) {
    if (link.hidden === visible) link.hidden = !visible;
    if (!visible) {
      if (held === link) release();
      return;
    }
    link.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0)`;
    link.style.setProperty('--size', Math.round(size)+'px');
  }

  function paint() {
    const depth = Number(windowLayer.style.getPropertyValue('--depth'));
    const light = Number(windowLayer.style.getPropertyValue('--reef-light'));
    const offset = parseFloat(windowLayer.style.getPropertyValue('--reef-offset')) || 0;
    const water = waterHeight();
    for (const f of fish) {
      const canDraw = renderer || f.image instanceof HTMLImageElement;
      f.visibility = f.habitat === 'reef' ? clamp((depth-.48)*3.5,0,1)
        : f.habitat === 'surface' ? clamp((.68-depth)*4,0,1) : 1;
      const x = f.x*width, y = f.y*water;
      if (f.link) {
        const size = f.length * (renderer ? Math.max(.3, Math.abs(Math.cos(f.yaw))) : 1);
        moveLink(f.link, x, y, size, Boolean(canDraw) && f.visibility > .6);
      }
      if (!renderer) {
        const flip = Math.cos(f.yaw) < 0 ? -1 : 1;
        f.image.style.opacity = String(f.visibility);
        f.image.style.transform = `translate3d(${x-f.image.offsetLeft}px,${y-f.image.offsetTop}px,0) translate(-50%,-50%) scaleX(${flip}) rotate(${-f.pitch}rad)`;
      }
    }
    if (!renderer || light <= 0) {
      for (const animal of bottom) {
        if (!animal.link.hidden) moveLink(animal.link, 0, 0, 0, false);
      }
    } else {
      const { unit } = monumentLayout(width, height, reefHeight, offset);
      const sand = height + offset - reefHeight * .053;
      for (const animal of bottom) {
        positionOnSand(animal, width, sand, unit, animal.time, disturbance, animal.slot, animal.count);
        const { x,y,size,link } = animal;
        moveLink(link, x, y-Math.abs(size)*.38, Math.abs(size)*2.5, y < height+3 && light > .65 && x < animal.rockEdge);
      }
    }
    renderer?.(fish, width, height, 1 - .88 * depth, water, {height: reefHeight,offset,light,time,disturbance});
  }

  function measure() {
    release();
    width = layer.clientWidth;
    height = layer.clientHeight;
    if (!width || !height) return;
    const ratio = Math.min(devicePixelRatio, 2, Math.sqrt(2000000 / (width * height)));
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    for (const f of fish) {
      f.length = f.image.offsetWidth;
      const lane = clamp(f.image.offsetTop / height,.07,.93);
      f.x = clamp(f.x,.07,.93);
      f.y = clamp(f.y + lane - f.lane, .06, .94);
      f.lane = lane;
    }
    paint();
  }

  const forgetPointer = () => { pointer = undefined; release(); };
  window.addEventListener('scroll', forgetPointer, { passive: true });
  windowLayer.addEventListener('reefchange', () => { if (still()) paint(); });
  window.addEventListener('blur', forgetPointer);
  document.addEventListener('pointerout', event => { if (!event.relatedTarget) forgetPointer(); });
  window.addEventListener('pointermove', event => {
    if (!inView || !mouse.matches || event.pointerType !== 'mouse' || still() || held) return;
    const x = event.clientX;
    const y = (event.clientY - layer.getBoundingClientRect().top) * height / waterHeight();
    const distance = (f: Fish) => Math.hypot(f.x * width - x, f.y * height - y);
    const followers = fish.filter(f => f.visibility > .6 && (renderer || f.image instanceof HTMLImageElement));
    const follower = pointer?.follower ?? followers.reduce((a, b) => distance(a) < distance(b) ? a : b);
    const now = performance.now();
    if (reef.hasAttribute('data-visible') && x > width*.17 && x < width*.83 &&
        event.clientY > reef.getBoundingClientRect().bottom - reefHeight*.36) {
      startledUntil = now + 900;
    }
    pointer = { x, y, follower, since: pointer?.since ?? now, last: now };
  }, { passive: true });

  function swim(f: Fish, dt: number, now: number) {
    if (f.link && (held === f.link || document.activeElement === f.link)) {
      f.phase += dt * 2.35;
      f.effort = 9;
      return;
    }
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

    if (f.type === 'squid') {
      const pulse = Math.max(0, Math.cos(time*1.65 + f.offset));
      pace = .54 + 1.43 * pulse ** 5;
      targetY += Math.sin(time*.58 + f.offset)*height*.04;
    }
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
    disturbance = now < startledUntil
      ? smooth(disturbance, 1, 3.5, dt)
      : smooth(disturbance, 0, .85, dt);
    if (pointer && now - pointer.last > 4000) forgetPointer();
    for (const f of fish) swim(f, dt, now);
    for (const animal of bottom) {
      if (animal.link !== held && animal.link !== document.activeElement) animal.time += dt;
    }
    paint();
    frame = requestAnimationFrame(draw);
  }
  function sync() {
    cancelAnimationFrame(frame);
    previous = 0;
    forgetPointer();
    if (!inView || document.hidden) return;
    paint();
    if (!still()) frame = requestAnimationFrame(draw);
  }

  const skin = layer.querySelector<HTMLImageElement>('img[data-fish="silver"]')!;
  function initialize() {
    renderer = createFishRenderer(canvas, skin, fish.map(f => f.type), bottom);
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
  new ResizeObserver(() => {
    reefHeight = reef.offsetHeight;
    if (still()) paint();
  }).observe(reef);
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    sync();
  }).observe(layer);
  motion.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
  measure();
  sync();
  if (!conserve) skin.decode().then(initialize, () => { /* The remaining fish can still swim. */ });
}
