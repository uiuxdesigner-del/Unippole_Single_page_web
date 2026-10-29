/**
 * True only for a real hover pointer (mouse/trackpad). Touch taps fire
 * emulated mouseenter/pointerenter events, so decorative hover handlers
 * check this first. Matches the `hover` variant in globals.css.
 */
export function canHover(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(hover: hover) and (pointer: fine)").matches
  );
}
