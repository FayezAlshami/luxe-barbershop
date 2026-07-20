export type ScrollTargetOptions = {
  behavior?: ScrollBehavior;
  /** Extra inset below the fixed header and above the viewport bottom. */
  offsetPx?: number;
  /** On wider screens, use `center` when the target is far outside the viewport. */
  preferCenterOnDesktop?: boolean;
  /** Always scroll even when the target already fits in the viewport. */
  force?: boolean;
  /** Leave extra space below the target after scrolling (px). */
  paddingBelowPx?: number;
  /** Align the top of the target below the fixed header. */
  alignTop?: boolean;
  /** Extra space above the target when alignTop is used (px). */
  paddingAbovePx?: number;
};

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function headerOffsetPx(): number {
  if (typeof window === "undefined") return 96;
  return window.innerWidth < 768 ? 96 : 112;
}

/**
 * Scroll only when the target is not fully visible in the viewport (below fixed header).
 * Returns true if a scroll was performed.
 */
export function scrollToTarget(
  element: HTMLElement | null | undefined,
  options: ScrollTargetOptions = {},
): boolean {
  if (!element || typeof window === "undefined") return false;

  const {
    offsetPx = 24,
    preferCenterOnDesktop = true,
    force = false,
    paddingBelowPx = 0,
    alignTop = false,
    paddingAbovePx = 0,
  } = options;
  const behavior: ScrollBehavior = prefersReducedMotion()
    ? "auto"
    : (options.behavior ?? "smooth");

  const rect = element.getBoundingClientRect();
  const topInset = headerOffsetPx() + offsetPx;
  const bottomInset = offsetPx;
  const viewHeight = window.innerHeight;

  const fullyVisible =
    rect.top >= topInset && rect.bottom <= viewHeight - bottomInset;

  if (force || paddingBelowPx > 0 || alignTop || paddingAbovePx > 0) {
    if (alignTop || paddingAbovePx > 0) {
      const desiredTop = topInset + paddingAbovePx;
      const delta = rect.top - desiredTop;
      if (!force && fullyVisible && Math.abs(delta) < 2) return false;
      if (Math.abs(delta) < 1) return false;
      window.scrollTo({
        top: Math.max(0, window.scrollY + delta),
        behavior,
      });
      return true;
    }

    const desiredBottom = viewHeight - bottomInset - paddingBelowPx;
    const delta = rect.bottom - desiredBottom;
    if (!force && fullyVisible && Math.abs(delta) < 2) return false;
    if (Math.abs(delta) < 1) return false;
    window.scrollTo({
      top: Math.max(0, window.scrollY + delta),
      behavior,
    });
    return true;
  }

  if (fullyVisible) return false;

  const isWide = window.innerWidth >= 640;
  let block: ScrollLogicalPosition = "nearest";

  if (rect.bottom > viewHeight - bottomInset) {
    block =
      isWide && preferCenterOnDesktop && rect.top > viewHeight * 0.45
        ? "center"
        : "end";
  } else if (rect.top < topInset) {
    block = isWide && preferCenterOnDesktop ? "center" : "start";
  }

  element.scrollIntoView({ behavior, block });
  return true;
}

export function shouldAnimateBookingHighlight(): boolean {
  return !prefersReducedMotion();
}
