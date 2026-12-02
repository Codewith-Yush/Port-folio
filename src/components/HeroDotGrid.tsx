import { useEffect, useRef } from "react";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion";

/**
 * Subtle mouse-reactive architectural dot-matrix canvas for Hero.
 * Runs at 60fps with zero React re-renders and respects prefers-reduced-motion.
 */
export function HeroDotGrid() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let raf = 0;
    const mouse = { x: -9999, y: -9999, active: false };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const draw = (time: number) => {
      ctx.clearRect(0, 0, width, height);
      const isDark = document.documentElement.classList.contains("dark");
      const baseRgb = isDark ? "242, 237, 228" : "37, 37, 37";
      const accentRgb = isDark ? "179, 156, 255" : "37, 37, 37";

      const gap = 34;
      const radius = 155;
      const t = time * 0.0011;

      for (let x = gap / 2; x < width; x += gap) {
        for (let y = gap / 2; y < height; y += gap) {
          let dx = 0;
          let dy = 0;
          // Subtle ambient diagonal breathing wave when not reduced-motion
          const wave = reduced ? 0 : Math.sin(x * 0.012 + y * 0.012 - t) * 0.5 + 0.5;
          let alpha = reduced ? 0.08 : 0.055 + wave * 0.055;
          let r = reduced ? 1 : 0.9 + wave * 0.45;
          let useAccent = false;

          if (mouse.active && !reduced) {
            const distX = mouse.x - x;
            const distY = mouse.y - y;
            const dist = Math.hypot(distX, distY);
            if (dist < radius && dist > 0) {
              const force = (1 - dist / radius) * 0.9;
              dx = -(distX / dist) * force * 7;
              dy = -(distY / dist) * force * 7;
              alpha = Math.max(alpha, 0.1 + force * 0.34);
              r = Math.max(r, 1.05 + force * 1.25);
              if (force > 0.35) useAccent = true;
            }
          }

          ctx.fillStyle = `rgba(${useAccent ? accentRgb : baseRgb}, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(x + dx, y + dy, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (!reduced && !document.hidden) {
        raf = requestAnimationFrame(draw);
      } else {
        raf = 0;
      }
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const rect = canvas.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
      mouse.active = true;
      if (!raf) raf = requestAnimationFrame(draw);
    };

    const onLeave = () => {
      mouse.active = false;
      mouse.x = -9999;
      mouse.y = -9999;
    };

    const onVisibility = () => {
      if (document.hidden && raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      } else if (!document.hidden && !reduced && !raf) {
        raf = requestAnimationFrame(draw);
      }
    };

    resize();
    raf = requestAnimationFrame(draw);

    const parent = canvas.parentElement;
    window.addEventListener("resize", resize, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    parent?.addEventListener("pointermove", onMove, { passive: true });
    parent?.addEventListener("pointerleave", onLeave, { passive: true });

    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
      parent?.removeEventListener("pointermove", onMove);
      parent?.removeEventListener("pointerleave", onLeave);
    };
  }, [reduced]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 -z-10 h-full w-full"
    />
  );
}
