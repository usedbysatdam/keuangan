"use client";

import { useEffect } from "react";
import { MotionConfig } from "framer-motion";

/**
 * Lenis smooth scrolling for wheel devices only. Touch scrolling stays native,
 * and reduced-motion users keep instant browser scrolling.
 */
export default function SmoothScroll({ children }) {
  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) return undefined;

    let lenis;
    let frame;
    let cancelled = false;

    const boot = async () => {
      try {
        const lenisModule = await import("lenis");
        if (cancelled) return;
        const Lenis = lenisModule.default;
        lenis = new Lenis({
          lerp: 0.1,
          smoothWheel: true,
          syncTouch: false,
          wheelMultiplier: 0.95,
          touchMultiplier: 1,
        });

        const raf = (time) => {
          lenis.raf(time);
          frame = window.requestAnimationFrame(raf);
        };
        frame = window.requestAnimationFrame(raf);
      } catch {
        // Native scrolling remains fully usable if Lenis fails to load.
      }
    };

    boot();

    return () => {
      cancelled = true;
      if (frame) window.cancelAnimationFrame(frame);
      if (lenis) lenis.destroy();
    };
  }, []);

  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
