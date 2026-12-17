import { saveData } from './save-data';

// The sections stay in normal flow so scrolling, focus, fragments, and the
// expanding branch list all share the browser's own scroll position.
export function animateDescent(journey: HTMLElement) {
  const layers = Array.from(journey.querySelectorAll<HTMLElement>('[data-layer]'));
  const windowLayer = journey.querySelector<HTMLElement>('.ocean-window')!;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0;

  function syncPlayback() {
    journey.toggleAttribute('data-still', document.hidden || !!saveData);
    schedule();
  }

  function paint() {
    frame = 0;
    const viewport = windowLayer.clientHeight || innerHeight;
    const bounds = layers.map(layer => layer.getBoundingClientRect());
    // Zero at each layer's reading position. On short screens the content
    // can grow taller than the viewport without creating an inner scrollbar.
    const depth = Math.max(0, Math.min(1, -bounds[0].top / Math.max(1,bounds.at(-1)!.top-bounds[0].top)));
    windowLayer.style.setProperty('--depth', depth.toFixed(4));
    windowLayer.style.setProperty('--ocean-light', (.07 + .87 * (1-depth)**2).toFixed(4));
    layers.forEach((layer, i) => {
      const travel = Math.max(-1, Math.min(1, -bounds[i].top / viewport));
      layer.style.setProperty('--travel', travel.toFixed(4));
      layer.toggleAttribute('data-active', !motion.matches && !document.hidden && !saveData && bounds[i].bottom > 0 && bounds[i].top < viewport);
    });
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(paint);
  }
  const size = new ResizeObserver(schedule);
  layers.forEach(layer => size.observe(layer));
  window.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',schedule);
  window.addEventListener('pageshow',schedule);
  motion.addEventListener('change',schedule);
  document.addEventListener('visibilitychange', syncPlayback);
  syncPlayback();
}
