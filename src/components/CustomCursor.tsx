import { useEffect, useRef } from "react";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion";

/* ==========================================================================
   HAND CURSOR
   - The index fingertip is the exact click point and follows with no lag
   - Poses: open (idle), pointing (links/buttons), closed (pressed)
   - The hand leans with horizontal movement and bursts an asterisk on click
   - Context aware via data attributes:
       data-cursor="View"   → pointing hand with that label beside it
       data-cursor="hide"   → cursor disappears over this element
     Links / buttons / role=button / tabs automatically get the pointing pose.
   - Text fields fall back to the native text caret.
   - Fine-pointer (mouse) devices only. Touch devices are untouched.
   - Zero React renders while moving: direct DOM writes.
   - Mount ONCE, e.g. in App.tsx:  <CustomCursor />
   ========================================================================== */

const STYLES = `
html.has-custom-cursor,
html.has-custom-cursor * { cursor: none !important; }
html.has-custom-cursor input:not([type="checkbox"]):not([type="radio"]):not([type="button"]):not([type="submit"]),
html.has-custom-cursor textarea,
html.has-custom-cursor [contenteditable="true"] { cursor: text !important; }

.cur-root {
  position: fixed;
  left: 0;
  top: 0;
  width: 0;
  height: 0;
  z-index: 2147483000;
  pointer-events: none;
  contain: layout style;
  transition: opacity 0.18s ease-out;
}
.cur-root[data-visible="false"],
.cur-root[data-state="hide"],
.cur-root[data-state="native"] { opacity: 0; }
.cur-layer { position: absolute; left: 0; top: 0; will-change: transform; }

/* Offsets put the index fingertip exactly on the pointer */
.cur-tilt { position: absolute; left: -12.4px; top: -4px; transform-origin: 12.4px 4px; }
.cur-hand {
  display: block;
  width: 35.2px;
  height: 40px;
  overflow: visible;
  transform-origin: 12.4px 4px;
  filter: drop-shadow(0 3px 4px rgba(0, 0, 0, 0.22));
  transition: transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1);
}
.cur-outline { fill: #252525; stroke: #252525; stroke-width: 3.6; stroke-linejoin: round; }
.cur-fingers { fill: #f2ede4; stroke: #252525; stroke-width: 1.2; }
.cur-palm { fill: #f2ede4; }
.cur-finger {
  transform-box: view-box;
  transition: transform 0.38s cubic-bezier(0.34, 1.56, 0.64, 1);
}
.cur-thumb { transform-origin: 14px 36px; }

/* ---- poses ---- */
.cur-root[data-state="link"] .cur-hand,
.cur-root[data-state="label"] .cur-hand { transform: scale(1.12) rotate(-8deg); }
.cur-root:is([data-state="link"], [data-state="label"]) .cur-middle { transform: translateY(12px); }
.cur-root:is([data-state="link"], [data-state="label"]) .cur-ring { transform: translateY(11px); transition-delay: 0.03s; }
.cur-root:is([data-state="link"], [data-state="label"]) .cur-pinky { transform: translateY(8px); transition-delay: 0.06s; }
.cur-root:is([data-state="link"], [data-state="label"]) .cur-thumb { transform: rotate(18deg); }

/* pressed: open hand grabs, pointing hand taps */
.cur-root[data-state="idle"][data-down="true"] .cur-index { transform: translateY(11px); }
.cur-root[data-state="idle"][data-down="true"] .cur-middle { transform: translateY(13px); }
.cur-root[data-state="idle"][data-down="true"] .cur-ring { transform: translateY(11px); }
.cur-root[data-state="idle"][data-down="true"] .cur-pinky { transform: translateY(8px); }
.cur-root[data-state="idle"][data-down="true"] .cur-thumb { transform: rotate(26deg); }
.cur-root[data-down="true"] .cur-hand { transform: scale(0.88) rotate(-6deg); }

.cur-label {
  position: absolute;
  left: 22px;
  top: 30px;
  padding: 7px 10px;
  border-radius: 999px;
  background: #252525;
  color: #f2ede4;
  box-shadow: 0 0 0 1px rgba(242, 237, 228, 0.35);
  font: 600 12px/1 "Author", ui-sans-serif, system-ui, sans-serif;
  white-space: nowrap;
  transform-origin: left top;
  transform: scale(0.6);
  opacity: 0;
  transition: transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.15s ease-out;
}
.cur-root[data-state="label"] .cur-label { transform: scale(1); opacity: 1; }

/* click burst: the site's asterisk, at the fingertip */
.cur-burst {
  position: absolute;
  left: -22px;
  top: -22px;
  width: 44px;
  height: 44px;
  opacity: 0;
  mix-blend-mode: difference;
  fill: none;
  stroke: #ffffff;
  stroke-width: 6;
  stroke-linecap: round;
}

@media (prefers-reduced-motion: reduce) {
  .cur-root, .cur-hand, .cur-finger, .cur-label { transition: none !important; }
}
`;

/** Hand built from rounded bars, so each finger can curl on its own */
const FINGERS = [
  { name: "index", x: 10, y: 3, width: 7, height: 29 },
  { name: "middle", x: 17, y: 7, width: 7, height: 25 },
  { name: "ring", x: 24, y: 10, width: 6.5, height: 22 },
  { name: "pinky", x: 30.5, y: 15, width: 5.5, height: 17 },
];

function HandShapes() {
  return (
    <>
      {FINGERS.map(({ name, width, ...box }) => (
        <rect key={name} className={`cur-finger cur-${name}`} width={width} rx={width / 2} {...box} />
      ))}
    </>
  );
}

const PALM = { x: 10, y: 24, width: 26, height: 21, rx: 10 };
const THUMB = { d: "M5 25 L14 36", strokeLinecap: "round" as const };

const INTERACTIVE =
  '[data-cursor], a[href], button, [role="button"], [role="tab"], summary, label, select, [data-clickable="true"]';
const TEXTISH =
  'input:not([type="checkbox"]):not([type="radio"]):not([type="button"]):not([type="submit"]), textarea, [contenteditable="true"]';

type CursorState = "idle" | "link" | "label" | "hide" | "native";

export function CustomCursor() {
  const reduced = usePrefersReducedMotion();
  const rootRef = useRef<HTMLDivElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const tiltRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLDivElement>(null);
  const burstRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    const root = rootRef.current;
    const layer = layerRef.current;
    const tilt = tiltRef.current;
    const label = labelRef.current;
    const burst = burstRef.current;
    if (!root || !layer || !tilt || !label || !burst) return;

    const html = document.documentElement;
    let x = 0;
    let y = 0;
    let lastX = 0;
    let angle = 0;
    let raf = 0;
    let active = false;
    let scrollQueued = false;

    const setState = (next: CursorState) => {
      root.dataset.state = next;
    };

    // The native cursor is hidden only while the hand is actually on screen
    const setActive = (next: boolean) => {
      active = next;
      html.classList.toggle("has-custom-cursor", next);
      root.dataset.visible = String(next);
    };

    // Lean with horizontal speed, then ease back upright; stops when at rest
    const frame = () => {
      const target = Math.max(-18, Math.min(18, (x - lastX) * 0.9));
      lastX = x;
      angle += (target - angle) * 0.16;
      tilt.style.transform = `rotate(${angle.toFixed(2)}deg)`;
      raf = Math.abs(angle) > 0.05 || Math.abs(target) > 0.05 ? requestAnimationFrame(frame) : 0;
    };

    const resolve = (t: Element | null) => {
      if (!t || !(t as HTMLElement).closest) return setState("idle");
      if (t.closest(TEXTISH)) return setState("native");

      const el = t.closest<HTMLElement>(INTERACTIVE);
      if (!el) return setState("idle");

      const custom = el.dataset.cursor;
      if (custom === "hide") return setState("hide");
      if (custom) {
        label.textContent = custom;
        return setState("label");
      }
      setState("link");
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || window.innerWidth < 768) return;
      x = e.clientX;
      y = e.clientY;
      layer.style.transform = `translate3d(${x}px,${y}px,0)`;
      if (!active) {
        lastX = x;
        setActive(true);
        resolve(e.target as Element | null);
      }
      if (!reduced && !raf) raf = requestAnimationFrame(frame);
    };

    const onOver = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      resolve(e.target as Element | null);
    };

    // Re-evaluate what's under the pointer while the page scrolls (Lenis / wheel)
    const onScroll = () => {
      if (scrollQueued || !active) return;
      scrollQueued = true;
      requestAnimationFrame(() => {
        scrollQueued = false;
        resolve(document.elementFromPoint(x, y));
      });
    };

    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || e.button !== 0 || !active) return;
      root.dataset.down = "true";
      const { state } = root.dataset;
      if (!reduced && state !== "native" && state !== "hide") {
        burst.animate(
          [
            { transform: "scale(0.3) rotate(0deg)", opacity: 1 },
            { transform: "scale(1.15) rotate(45deg)", opacity: 0 },
          ],
          { duration: 450, easing: "cubic-bezier(0.16, 1, 0.3, 1)" },
        );
      }
    };
    const onUp = () => {
      root.dataset.down = "false";
    };

    const onLeave = () => {
      root.dataset.visible = "false";
    };
    const onEnter = () => {
      if (active) root.dataset.visible = "true";
    };
    const onTouch = () => setActive(false);
    const onResize = () => {
      if (window.innerWidth < 768) setActive(false);
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerover", onOver, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    window.addEventListener("pointercancel", onUp, { passive: true });
    window.addEventListener("blur", onUp);
    window.addEventListener("touchstart", onTouch, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    html.addEventListener("mouseleave", onLeave);
    html.addEventListener("mouseenter", onEnter);

    return () => {
      cancelAnimationFrame(raf);
      setActive(false);
      tilt.style.transform = "";
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerover", onOver);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      window.removeEventListener("blur", onUp);
      window.removeEventListener("touchstart", onTouch);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onScroll);
      html.removeEventListener("mouseleave", onLeave);
      html.removeEventListener("mouseenter", onEnter);
    };
  }, [reduced]);

  return (
    <div
      ref={rootRef}
      className="cur-root"
      data-state="idle"
      data-visible="false"
      data-down="false"
      aria-hidden="true"
    >
      <style>{STYLES}</style>
      <div ref={layerRef} className="cur-layer">
        <svg ref={burstRef} className="cur-burst" viewBox="-50 -50 100 100">
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <path key={deg} d="M0 -28 V-44" transform={`rotate(${deg})`} />
          ))}
        </svg>
        <div ref={tiltRef} className="cur-tilt">
          <svg className="cur-hand" viewBox="-2 -2 44 50">
            {/* 1: silhouette outline, 2: fingers, 3: palm covering the finger bases */}
            <g className="cur-outline">
              <HandShapes />
              <rect {...PALM} />
              <path className="cur-finger cur-thumb" {...THUMB} style={{ strokeWidth: 10.6 }} />
            </g>
            <g className="cur-fingers">
              <HandShapes />
            </g>
            <path className="cur-finger cur-thumb" {...THUMB} stroke="#f2ede4" strokeWidth={7} />
            <rect className="cur-palm" {...PALM} />
          </svg>
        </div>
        <div ref={labelRef} className="cur-label" />
      </div>
    </div>
  );
}

export default CustomCursor;