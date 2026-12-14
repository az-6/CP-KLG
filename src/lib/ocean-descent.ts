// The sections stay in normal flow so scrolling, focus, fragments, and the
// expanding branch list all share the browser's own scroll position.
export function animateDescent(journey: HTMLElement) {
  const layers = Array.from(journey.querySelectorAll<HTMLElement>('[data-layer]'));
  const windowLayer = journey.querySelector<HTMLElement>('.ocean-window')!;
  const reef = windowLayer.querySelector<HTMLElement>('.reef')!;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0;

  function paint() {
    frame = 0;
    const viewport = windowLayer.clientHeight || innerHeight;
    const bounds = layers.map(layer => layer.getBoundingClientRect());
    // Zero at each layer's reading position. On short screens the content
    // can grow taller than the viewport without creating an inner scrollbar.
    const meeting = bounds.at(-1)!;
    const depth = Math.max(0, Math.min(1, -bounds[0].top / Math.max(1, meeting.top - bounds[0].top)));

    // The sticky ocean stops at the meeting section's lower edge.
    const remaining = Math.max(0, meeting.bottom - viewport);
    const approach = Math.max(0, 1 - remaining / viewport);
    const light = approach * approach * (3 - 2 * approach);
    const rise = motion.matches ? remaining : reef.offsetHeight * (1 - approach) * .78;
    const clearance = Math.max(0, reef.offsetHeight * .26 - rise) * light;
    reef.toggleAttribute('data-visible', approach > 0 && meeting.bottom > 0);
    windowLayer.style.setProperty('--reef-clearance', clearance.toFixed(2));
    windowLayer.style.setProperty('--reef-light', light.toFixed(4));
    windowLayer.style.setProperty('--reef-offset', `${rise.toFixed(2)}px`);
    windowLayer.style.setProperty('--depth', depth.toFixed(4));
    windowLayer.style.setProperty('--ocean-light', (.07 + .87 * (1-depth)**2).toFixed(4));
    windowLayer.dispatchEvent(new Event('reefchange'));
    layers.forEach((layer, i) => {
      const travel = Math.max(-1, Math.min(1, -bounds[i].top / viewport));
      layer.style.setProperty('--travel', travel.toFixed(4));
      layer.toggleAttribute('data-active', !motion.matches && bounds[i].bottom > 0 && bounds[i].top < viewport);
    });
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(paint);
  }
  const size = new ResizeObserver(schedule);
  layers.forEach(layer => size.observe(layer));
  size.observe(reef);
  window.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',schedule);
  window.addEventListener('pageshow',schedule);
  motion.addEventListener('change',schedule);
  paint();
}
