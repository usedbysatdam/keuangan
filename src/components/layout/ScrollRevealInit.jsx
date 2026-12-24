"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * ScrollReveal for elements marked with [data-reveal].
 * Content stays visible by default; reveal only runs after JS boots and never
 * for users who prefer reduced motion.
 */
export default function ScrollRevealInit() {
  const pathname = usePathname();

  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) return undefined;

    let cancelled = false;
    let instance;

    const run = async () => {
      try {
        const revealModule = await import("scrollreveal");
        if (cancelled) return;
        const ScrollReveal = revealModule.default;
        instance = ScrollReveal({
          distance: "26px",
          duration: 720,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          interval: 70,
          opacity: 0,
          origin: "bottom",
          reset: false,
          viewFactor: 0.12,
          mobile: true,
        });
        instance.reveal("[data-reveal]", { cleanup: true });
      } catch {
        // Reveal is an enhancement; static content stays readable without it.
      }
    };

    const timer = window.setTimeout(run, 80);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      if (instance) {
        try {
          instance.destroy();
        } catch {
          // no-op
        }
      }
    };
  }, [pathname]);

  return null;
}
