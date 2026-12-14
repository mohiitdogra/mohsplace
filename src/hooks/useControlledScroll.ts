import { useEffect } from "react";

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function getMaxScroll(): number {
  return Math.max(
    0,
    document.documentElement.scrollHeight - (window.innerHeight || 1)
  );
}

function hasScrollableAncestor(
  target: EventTarget | null,
  deltaY: number
): boolean {
  let el = target instanceof Element ? target : null;
  while (el && el !== document.documentElement && el !== document.body) {
    if (el.scrollHeight > el.clientHeight + 1) {
      const style = window.getComputedStyle(el);
      const overflowY = style.overflowY;
      if (overflowY === "auto" || overflowY === "scroll") {
        const canScrollDown =
          deltaY > 0 && el.scrollTop + el.clientHeight < el.scrollHeight - 1;
        const canScrollUp = deltaY < 0 && el.scrollTop > 1;
        if (canScrollDown || canScrollUp) return true;
      }
    }
    el = el.parentElement;
  }
  return false;
}

function isEditableOrInteractiveForSpace(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  if (target instanceof HTMLElement && target.isContentEditable) return true;
  return Boolean(
    target.closest("input, textarea, select, button, a, [role='button']")
  );
}

function getAnchorTargetY(hash: string): number | null {
  if (hash === "#top") return 0;
  const id = hash.slice(1);
  if (!id) return null;
  const el = document.getElementById(id);
  if (!el) return null;

  const scrollMarginTop =
    parseFloat(window.getComputedStyle(el).scrollMarginTop) || 0;
  const rawY = window.scrollY + el.getBoundingClientRect().top - scrollMarginTop;
  return clamp(rawY, 0, getMaxScroll());
}

/**
 * Limits maximum page scroll speed across wheel, keyboard, and navbar/anchor clicks
 * so section transitions and particle animations always play smoothly without jumping.
 */
export function useControlledScroll(): void {
  useEffect(() => {
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );

    let currentScrollY = window.scrollY;
    let targetScrollY = window.scrollY;
    let lastAppliedScrollY = window.scrollY;
    let currentVel = 0;
    let rafId = 0;
    let lastTime = 0;

    const stopLoop = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      currentVel = 0;
    };

    const tick = (now: number) => {
      const dt = lastTime
        ? Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000))
        : 0.016;
      lastTime = now;

      const vh = window.innerHeight || 900;
      const maxScroll = getMaxScroll();
      targetScrollY = clamp(targetScrollY, 0, maxScroll);

      const diff = targetScrollY - currentScrollY;
      if (Math.abs(diff) < 0.6 && Math.abs(currentVel) < 6) {
        currentScrollY = targetScrollY;
        window.scrollTo(0, currentScrollY);
        lastAppliedScrollY = window.scrollY;
        rafId = 0;
        currentVel = 0;
        return;
      }

      // Cap velocity proportionally to viewport height so each section takes ~1.15s
      const maxSpeed = Math.max(560, vh * 0.84);
      const desiredVel = clamp(diff * 6.2, -maxSpeed, maxSpeed);
      const maxAccel = maxSpeed * 4.5;
      const velStep = clamp(
        desiredVel - currentVel,
        -maxAccel * dt,
        maxAccel * dt
      );
      currentVel += velStep;

      let nextY = currentScrollY + currentVel * dt;
      // Prevent tiny overshoot past target
      if ((diff > 0 && nextY > targetScrollY) || (diff < 0 && nextY < targetScrollY)) {
        nextY = targetScrollY;
        currentVel = 0;
      }
      nextY = clamp(nextY, 0, maxScroll);

      currentScrollY = nextY;
      window.scrollTo(0, nextY);
      lastAppliedScrollY = window.scrollY;

      rafId = requestAnimationFrame(tick);
    };

    const ensureRunning = () => {
      if (!rafId) {
        currentScrollY = window.scrollY;
        lastAppliedScrollY = currentScrollY;
        lastTime = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };

    const onWheel = (event: WheelEvent) => {
      if (
        reducedMotion.matches ||
        event.ctrlKey ||
        event.metaKey ||
        event.defaultPrevented
      ) {
        return;
      }

      const vh = window.innerHeight || 900;
      let deltaY = event.deltaY;
      if (event.deltaMode === 1) deltaY *= 36;
      else if (event.deltaMode === 2) deltaY *= vh;

      if (Math.abs(deltaY) < 0.01) return;
      if (hasScrollableAncestor(event.target, deltaY)) return;

      event.preventDefault();

      if (!rafId) {
        currentScrollY = window.scrollY;
        targetScrollY = currentScrollY;
      }

      const maxScroll = getMaxScroll();
      const maxLead = Math.max(480, vh * 0.9);
      targetScrollY = clamp(
        targetScrollY + deltaY,
        Math.max(0, currentScrollY - maxLead),
        Math.min(maxScroll, currentScrollY + maxLead)
      );

      ensureRunning();
    };

    const onClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const target = event.target instanceof Element ? event.target : null;
      const anchor = target?.closest<HTMLAnchorElement>('a[href^="#"]');
      if (!anchor || anchor.target) return;

      const href = anchor.getAttribute("href");
      if (!href || href === "#") return;

      const destY = getAnchorTargetY(href);
      if (destY === null) return;

      event.preventDefault();

      if (window.location.hash !== href) {
        window.history.pushState(null, "", href);
      }

      if (reducedMotion.matches) {
        stopLoop();
        window.scrollTo(0, destY);
        currentScrollY = window.scrollY;
        targetScrollY = currentScrollY;
        lastAppliedScrollY = currentScrollY;
        return;
      }

      if (!rafId) {
        currentScrollY = window.scrollY;
      }
      targetScrollY = destY;
      ensureRunning();
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (
        reducedMotion.matches ||
        event.defaultPrevented ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey
      ) {
        return;
      }

      const vh = window.innerHeight || 900;
      const maxScroll = getMaxScroll();
      let delta = 0;
      let glideTo: number | null = null;

      if (event.key === "PageDown") {
        delta = vh * 0.85;
      } else if (event.key === "PageUp") {
        delta = -vh * 0.85;
      } else if (
        event.key === " " &&
        !isEditableOrInteractiveForSpace(event.target)
      ) {
        delta = event.shiftKey ? -vh * 0.85 : vh * 0.85;
      } else if (
        event.key === "Home" &&
        !isEditableOrInteractiveForSpace(event.target)
      ) {
        glideTo = 0;
      } else if (
        event.key === "End" &&
        !isEditableOrInteractiveForSpace(event.target)
      ) {
        glideTo = maxScroll;
      } else {
        return;
      }

      event.preventDefault();
      if (!rafId) {
        currentScrollY = window.scrollY;
        targetScrollY = currentScrollY;
      }

      if (glideTo !== null) {
        targetScrollY = glideTo;
      } else {
        const maxLead = Math.max(480, vh * 0.9);
        targetScrollY = clamp(
          targetScrollY + delta,
          Math.max(0, currentScrollY - maxLead),
          Math.min(maxScroll, currentScrollY + maxLead)
        );
      }

      ensureRunning();
    };

    const onScroll = () => {
      if (!rafId) {
        currentScrollY = window.scrollY;
        targetScrollY = currentScrollY;
        lastAppliedScrollY = currentScrollY;
        return;
      }

      // External scroll (e.g. dragging scrollbar thumb or touch swipe): yield cleanly
      if (Math.abs(window.scrollY - lastAppliedScrollY) > 3) {
        stopLoop();
        currentScrollY = window.scrollY;
        targetScrollY = currentScrollY;
        lastAppliedScrollY = currentScrollY;
      }
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    document.addEventListener("click", onClick);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      stopLoop();
      window.removeEventListener("wheel", onWheel);
      document.removeEventListener("click", onClick);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);
}
