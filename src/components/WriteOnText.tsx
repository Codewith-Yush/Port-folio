import { useId, useRef, useState, useEffect } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion";
import { cn } from "../utils/cn";

gsap.registerPlugin(ScrollTrigger, useGSAP);

type WriteOnTextProps = {
  text: string;
  eyebrow?: string;
  className?: string;
};

/**
 * Scroll-scrubbed editorial word reveal matching jeppesen.dev's `.write-on` section.
 * Ghost words carry subtle SVG noise texture on fine-pointer desktops (cached on an isolated GPU layer)
 * and reveal smoothly into crisp solid ink on scroll.
 */
export function WriteOnText({ text, eyebrow, className }: WriteOnTextProps) {
  const containerRef = useRef<HTMLElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const reducedMotion = usePrefersReducedMotion();
  const filterId = useId().replace(/:/g, "");
  const words = text.split(" ");
  const [useNoiseFilter, setUseNoiseFilter] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    // Enable displacement texture only on fine-pointer desktops; mobile GPUs stay fast with clean opacity
    setUseNoiseFilter(
      !reducedMotion && window.matchMedia("(hover: hover) and (pointer: fine)").matches,
    );
  }, [reducedMotion]);

  useGSAP(
    () => {
      if (reducedMotion || !textRef.current) return;
      const wordEls = textRef.current.querySelectorAll<HTMLElement>("[data-write-word]");
      if (!wordEls.length) return;

      gsap.fromTo(
        wordEls,
        { opacity: 0 },
        {
          opacity: 1,
          stagger: 0.2,
          ease: "none",
          scrollTrigger: {
            trigger: textRef.current,
            start: "top 78%",
            end: "bottom 42%",
            scrub: true,
          },
        },
      );
    },
    { scope: containerRef, dependencies: [reducedMotion] },
  );

  return (
    <section
      ref={containerRef}
      className={cn(
        "relative z-0 w-full bg-[var(--page)] px-[var(--site-margin)] pt-8 pb-12 text-[var(--ink)] transition-colors duration-300 sm:pt-[calc(min(82vw,1360px)*0.5625+clamp(3.25rem,5.5vw,6.25rem))] sm:pb-20",
        className,
      )}
    >
      {/* Subtle SVG turbulence filter for the stippled ghost layer (desktop fine-pointer only) */}
      {useNoiseFilter && (
        <svg className="pointer-events-none absolute h-0 w-0" aria-hidden="true">
          <defs>
            <filter id={`noise-ghost-${filterId}`} x="-10%" y="-10%" width="120%" height="120%">
              <feTurbulence
                type="fractalNoise"
                baseFrequency="0.65"
                numOctaves="2"
                seed="7"
                result="noise"
              />
              <feDisplacementMap
                in="SourceGraphic"
                in2="noise"
                scale="2.2"
                xChannelSelector="R"
                yChannelSelector="G"
              />
            </filter>
          </defs>
        </svg>
      )}

      <div className="grid grid-cols-12 gap-[var(--gutter)]">
        <div className="col-span-12 md:col-span-10 md:col-start-2">
          {eyebrow && (
            <p className="mb-6 font-mono text-xs uppercase tracking-[0.16em] text-[var(--muted)]">
              {eyebrow}
            </p>
          )}
          <div
            ref={textRef}
            className="relative font-display text-[clamp(2rem,4.5vw,4.5rem)] font-medium leading-[1.02] tracking-[-0.03em]"
          >
            {/* Ghost textured layer isolated on its own composited layer so scroll doesn't re-rasterize it */}
            {!reducedMotion && (
              <p
                aria-hidden="true"
                className="pointer-events-none select-none opacity-30"
                style={{
                  transform: "translate3d(0, 0, 0)",
                  filter: useNoiseFilter ? `url(#noise-ghost-${filterId})` : undefined,
                }}
              >
                {words.map((word, idx) => (
                  <span key={`ghost-${word}-${idx}`} className="mr-[0.26em] inline-block">
                    {word}
                  </span>
                ))}
              </p>
            )}

            {/* Solid revealed layer */}
            <p className={reducedMotion ? "" : "absolute inset-0"}>
              {words.map((word, idx) => (
                <span
                  key={`solid-${word}-${idx}`}
                  data-write-word
                  className={cn("mr-[0.26em] inline-block", !reducedMotion && "opacity-0")}
                >
                  {word}
                </span>
              ))}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
