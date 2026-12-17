import { saveData } from './save-data';

// A position of 1 is one product forward. Keep it continuous when crossing
// the last item so the orbit can turn either way without resetting.
export function startProductOrbit(root: HTMLElement) {
  const links = Array.from(root.querySelectorAll<HTMLAnchorElement>('.featured__link'));
  root.toggleAttribute('data-save', !!saveData);
  if (links.length < 2) return;

  const stage = root.querySelector<HTMLElement>('.featured__stage')!;
  const mobile = matchMedia('(max-width: 900px)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const count = links.length;
  let position = 0;
  let target = 0;
  let frame = 0;
  let timer = 0;
  let preload = 0;
  let request = 0;
  let ready = false;
  let visible = false;
  let hovering = false;
  let touch: { id: number; x: number; y: number; start: number } | undefined;
  let dragged = false;

  const wrap = (step: number) => ((step % count) + count) % count;
  // Template contents are inert, so the browser only selects a responsive
  // source when we actually need this product.
  function imageFor(step: number) {
    const link = links[wrap(step)];
    const template = link.querySelector('template');
    if (template) template.replaceWith(template.content);
    return link.querySelector('img')!;
  }

  function prepareSides(step: number) {
    if (mobile.matches || saveData || !visible || document.hidden) return;
    imageFor(step - 1);
    imageFor(step + 1);
  }

  function render(step: number) {
    const previous = wrap(Math.round(position));
    position = step;
    const current = wrap(Math.round(step));
    if (previous !== current && root.matches(':focus-within')) {
      const active = links[current];
      active.setAttribute('data-front', '');
      active.removeAttribute('aria-hidden');
      active.tabIndex = 0;
      active.focus({ preventScroll: true });
    }
    links.forEach((link, index) => {
      const angle = (index - step) * 2 * Math.PI / count;
      // With fewer than four products, use a shallower arc to avoid a blank
      // stage halfway between two products on phones.
      const depth = Math.cos(angle);
      const near = count < 4 ? Math.cos(Math.acos(depth) * count / 4) : depth;
      link.style.setProperty('--near', near.toFixed(5));
      link.style.setProperty('--side', Math.sin(angle).toFixed(5));
      const front = index === current;
      const shown = front || (!mobile.matches && !saveData && near > -.65 && !!link.querySelector('img'));
      link.toggleAttribute('data-front', front);
      if (shown === link.hasAttribute('aria-hidden')) {
        if (shown) link.removeAttribute('aria-hidden');
        else link.setAttribute('aria-hidden', 'true');
        link.tabIndex = shown ? 0 : -1;
      }
    });
  }

  function schedule() {
    clearTimeout(timer);
    clearTimeout(preload);
    if (ready) prepareSides(target);
    if (frame && (!visible || document.hidden || reduced.matches)) {
      cancelAnimationFrame(frame);
      frame = 0;
      render(target);
    }
    const running = ready && visible && !document.hidden && !reduced.matches && !saveData
      && !hovering && !touch && !root.matches(':focus-within');
    root.toggleAttribute('data-running', running);
    if (running) {
      preload = window.setTimeout(() => imageFor(target + 1), 3000);
      timer = window.setTimeout(() => rotate(target + 1, true), 5600);
    }
  }

  async function rotate(next: number, automatic = false) {
    const id = ++request;
    const img = imageFor(next);
    try {
      await img.decode();
    } catch {
      if (id !== request) return;
      render(target);
      schedule();
      return;
    }
    if (id !== request || (automatic && !root.hasAttribute('data-running'))) return;
    cancelAnimationFrame(frame);
    frame = 0;
    prepareSides(next);
    target = next;
    const from = position;
    const start = performance.now();
    const duration = 1400 * Math.min(1, Math.abs(next - from));
    function animate(now: number) {
      const t = Math.min(1, Math.max(0, now - start) / duration);
      render(from + (next - from) * t * t * (3 - 2 * t));
      if (t < 1) frame = requestAnimationFrame(animate);
      else frame = 0;
    }
    if (!visible || document.hidden || reduced.matches || saveData || duration < 1) render(next);
    else frame = requestAnimationFrame(animate);
    schedule();
  }

  root.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    rotate(target + (event.key === 'ArrowLeft' ? -1 : 1));
  });

  stage.addEventListener('pointerenter', event => {
    hovering = event.pointerType === 'mouse';
    schedule();
  });
  stage.addEventListener('pointerleave', () => {
    hovering = false;
    schedule();
  });
  stage.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    request++;
    dragged = false;
    touch = { id: event.pointerId, x: event.clientX, y: event.clientY, start: position };
    schedule();
  });
  stage.addEventListener('pointermove', event => {
    if (!touch || touch.id !== event.pointerId) return;
    const dx = touch.x - event.clientX;
    if (!dragged) {
      if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(event.clientY - touch.y)) return;
      stage.setPointerCapture(touch.id);
      cancelAnimationFrame(frame);
      frame = 0;
      dragged = true;
      touch.start = position;
    }
    if (!reduced.matches && !saveData) {
      const distance = Math.max(-1, Math.min(1, dx / (stage.clientWidth * .75)));
      const adjacent = imageFor(Math.round(touch.start) + Math.sign(dx));
      if (adjacent.complete && adjacent.naturalWidth) render(touch.start + distance);
    }
  });
  function release(event: PointerEvent) {
    if (!touch || touch.id !== event.pointerId) return;
    const dx = touch.x - event.clientX;
    const start = Math.round(touch.start);
    touch = undefined;
    if (dragged) {
      const advance = event.type === 'pointerup' && Math.abs(dx) > 32;
      rotate(advance ? start + Math.sign(dx) : start);
    } else schedule();
  }
  // A tap can end outside the stage before a horizontal drag captures it.
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);
  stage.addEventListener('click', event => {
    if (dragged && event.detail) event.preventDefault();
  }, true);

  root.addEventListener('focusin', schedule);
  root.addEventListener('focusout', () => queueMicrotask(schedule));
  document.addEventListener('visibilitychange', schedule);
  mobile.addEventListener('change', () => {
    schedule();
    render(position);
  });
  reduced.addEventListener('change', schedule);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
    render(position);
  }).observe(stage);
  render(0);
  function start() {
    ready = true;
    schedule();
    render(position);
    root.setAttribute('data-ready', '');
  }
  imageFor(0).decode().then(start, start);
}
