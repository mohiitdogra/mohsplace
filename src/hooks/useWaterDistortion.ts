import { useEffect } from "react";
import type { RefObject } from "react";

type WaterDistortionRefs = {
  turbulenceRef: RefObject<SVGFETurbulenceElement | null>;
  displacementRef: RefObject<SVGFEDisplacementMapElement | null>;
};

const WATER_SELECTOR = ".water-ui, .nav-word";

/**
 * Animates the SVG water-distortion filter whenever an interactive `.water-ui`
 * or `.nav-word` element is hovered or focused, and idles at 0 CPU when inactive.
 */
export function useWaterDistortion({
  turbulenceRef,
  displacementRef,
}: WaterDistortionRefs): void {
  useEffect(() => {
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );
    if (reducedMotion.matches) return;

    const activeElements = new Set<Element>();
    let frameId = 0;
    let currentScale = 0;
    let targetScale = 0;
    let pulseBoost = 0;
    let phase = 0;

    const step = () => {
      const turbulence = turbulenceRef.current;
      const displacement = displacementRef.current;

      if (!turbulence || !displacement) {
        frameId = 0;
        return;
      }

      phase += 0.055;
      pulseBoost *= 0.91;

      const isActive = activeElements.size > 0;
      const ambientRipple = isActive ? Math.sin(phase * 1.4) * 1.4 : 0;
      const desired = Math.max(0, targetScale + pulseBoost + ambientRipple);

      currentScale += (desired - currentScale) * 0.16;

      const freqX = 0.013 + Math.sin(phase * 0.9) * 0.0035;
      const freqY = 0.038 + Math.cos(phase * 1.15) * 0.008;

      turbulence.setAttribute(
        "baseFrequency",
        `${freqX.toFixed(4)} ${freqY.toFixed(4)}`
      );
      displacement.setAttribute("scale", currentScale.toFixed(2));

      if (!isActive && currentScale < 0.08 && pulseBoost < 0.08) {
        displacement.setAttribute("scale", "0");
        frameId = 0;
        return;
      }

      frameId = requestAnimationFrame(step);
    };

    const ensureRunning = () => {
      if (!frameId) {
        frameId = requestAnimationFrame(step);
      }
    };

    const activate = (element: Element) => {
      activeElements.add(element);
      targetScale = 4.5;
      pulseBoost = 7.5;
      ensureRunning();
    };

    const deactivate = (element: Element) => {
      activeElements.delete(element);
      if (activeElements.size === 0) {
        targetScale = 0;
      }
    };

    const resetAll = () => {
      activeElements.clear();
      targetScale = 0;
    };

    const handlePointerOver = (event: PointerEvent) => {
      if (!(event.target instanceof Element)) return;
      const match = event.target.closest(WATER_SELECTOR);
      const related =
        event.relatedTarget instanceof Element ? event.relatedTarget : null;
      if (match && !match.contains(related)) {
        activate(match);
      }
    };

    const handlePointerOut = (event: PointerEvent) => {
      if (!(event.target instanceof Element)) return;
      const match = event.target.closest(WATER_SELECTOR);
      const related =
        event.relatedTarget instanceof Element ? event.relatedTarget : null;
      if (match && !match.contains(related)) {
        deactivate(match);
      }
    };

    const handleFocusIn = (event: FocusEvent) => {
      if (!(event.target instanceof Element)) return;
      const match = event.target.closest(WATER_SELECTOR);
      if (match) {
        activate(match);
      }
    };

    const handleFocusOut = (event: FocusEvent) => {
      if (!(event.target instanceof Element)) return;
      const match = event.target.closest(WATER_SELECTOR);
      if (match) {
        deactivate(match);
      }
    };

    document.addEventListener("pointerover", handlePointerOver);
    document.addEventListener("pointerout", handlePointerOut);
    document.addEventListener("focusin", handleFocusIn);
    document.addEventListener("focusout", handleFocusOut);
    window.addEventListener("blur", resetAll);

    return () => {
      cancelAnimationFrame(frameId);
      document.removeEventListener("pointerover", handlePointerOver);
      document.removeEventListener("pointerout", handlePointerOut);
      document.removeEventListener("focusin", handleFocusIn);
      document.removeEventListener("focusout", handleFocusOut);
      window.removeEventListener("blur", resetAll);
    };
  }, [turbulenceRef, displacementRef]);
}
