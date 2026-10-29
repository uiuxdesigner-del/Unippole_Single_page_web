/**
 * Desktop only (fine pointer, where the scrollbar thumb is dragged): runs
 * `callback` once the page has loaded and the browser is idle, so a 3D scene
 * can mount and compile its shaders before it is scrolled to instead of
 * during a drag. Returns a cancel function.
 */
export function whenPageIdle(callback: () => void, delay = 2500) {
  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return () => {};
  let timer = 0;
  let idle = 0;
  const schedule = () => {
    timer = window.setTimeout(() => {
      if (typeof window.requestIdleCallback === "function") {
        idle = window.requestIdleCallback(callback, { timeout: 3000 });
      } else callback();
    }, delay);
  };
  if (document.readyState === "complete") schedule();
  else window.addEventListener("load", schedule, { once: true });
  return () => {
    window.removeEventListener("load", schedule);
    window.clearTimeout(timer);
    if (idle) window.cancelIdleCallback(idle);
  };
}
