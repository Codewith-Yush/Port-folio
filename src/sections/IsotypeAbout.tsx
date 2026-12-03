import { useId, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { personalInfo } from "../data/portfolio";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const ASTERISK_POINTS =
  "100,42.4 68.2,42.4 90.7,20 80,9.3 57.6,31.8 57.6,0 42.4,0 42.4,31.8 20,9.3 9.3,20 31.8,42.4 0,42.4 0,57.6 31.8,57.6 9.3,80 20,90.7 42.4,68.2 42.4,100 57.6,100 57.6,68.2 80,90.7 90.7,80 68.2,57.6 100,57.6";

/**
 * Mouse-reactive Carved/Debossed Asterisk + 3-column About sequence matching jeppesen.dev's IsotypeSequence.
 * Desktop: pinned scroll sequence flattens the carved asterisk into col 1 and reveals portrait + bio cards.
 * Mobile: responsive 2+1 editorial grid.
 */
export function IsotypeAbout() {
  const reduced = usePrefersReducedMotion();
  const filterId = useId().replace(/:/g, "");
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const heroBoxRef = useRef<HTMLDivElement>(null);
  const carvedRef = useRef<HTMLDivElement>(null);
  const flatRef = useRef<SVGSVGElement>(null);
  const slotRef = useRef<HTMLDivElement>(null);
  const shadowOffsetRef = useRef<SVGFEOffsetElement>(null);
  const highlightOffsetRef = useRef<SVGFEOffsetElement>(null);
  const [portraitSrc, setPortraitSrc] = useState("/images/portrait.webp");

  /* Mouse-reactive carved relief lighting */
  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (reduced || e.pointerType !== "mouse" || !sectionRef.current) return;
    const r = sectionRef.current.getBoundingClientRect();
    const nx = ((e.clientX - r.left) / r.width - 0.5) * 2; // -1..1
    const ny = ((e.clientY - r.top) / r.height - 0.5) * 2;
    const dx = -nx * 3.5;
    const dy = -ny * 3.5;

    if (shadowOffsetRef.current) {
      gsap.to(shadowOffsetRef.current, {
        attr: { dx: dx.toFixed(2), dy: dy.toFixed(2) },
        duration: 0.45,
        ease: "power2.out",
      });
    }
    if (highlightOffsetRef.current) {
      gsap.to(highlightOffsetRef.current, {
        attr: { dx: (-dx).toFixed(2), dy: (-dy).toFixed(2) },
        duration: 0.45,
        ease: "power2.out",
      });
    }
  };

  /* Pinned scroll sequence on desktop (md+) */
  useGSAP(
    () => {
      if (reduced || !stageRef.current || !heroBoxRef.current || !flatRef.current || !slotRef.current) {
        return;
      }

      const mm = gsap.matchMedia();
      mm.add("(min-width: 768px)", () => {
        const carved = carvedRef.current;
        const flat = flatRef.current;
        const heroBox = heroBoxRef.current;
        const slot = slotRef.current;
        const stage = stageRef.current;
        if (!carved || !flat || !heroBox || !slot || !stage) return;

        const blocks = stage.querySelectorAll<HTMLElement>("[data-isotype-block]");
        gsap.set(flat, { opacity: 0, x: 0, y: 0, scale: 1 });
        gsap.set(carved, { opacity: 1 });
        gsap.set(blocks, { clipPath: "inset(100% 0% 0% 0% round 4px)", yPercent: 6 });

        const cardsTl = gsap.timeline({ paused: true });
        cardsTl.to(blocks, {
          clipPath: "inset(0% 0% 0% 0% round 4px)",
          yPercent: 0,
          duration: 0.85,
          stagger: 0.14,
          ease: "power3.out",
        });

        let locked = false;

        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: stage,
            start: "center center",
            end: "+=115%",
            scrub: true,
            pin: true,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              if (self.progress >= 0.72 && !locked) {
                locked = true;
                cardsTl.timeScale(1).play();
              } else if (self.progress < 0.7 && locked) {
                locked = false;
                cardsTl.timeScale(1.8).reverse();
              }
            },
          },
        });

        // Phase 1: Carved -> Flat crossfade
        tl.to(flat, { opacity: 1, duration: 0.35, ease: "none" }, 0)
          .to(carved, { opacity: 0, duration: 0.25, ease: "none" }, 0.15)
          // Phase 2: Move & scale flat asterisk into Column 1 slot
          .to(
            flat,
            {
              x: () => {
                const s = slot.getBoundingClientRect();
                const f = heroBox.getBoundingClientRect();
                return s.left + s.width / 2 - (f.left + f.width / 2);
              },
              y: () => {
                const s = slot.getBoundingClientRect();
                const f = heroBox.getBoundingClientRect();
                return s.top + s.height / 2 - (f.top + f.height / 2);
              },
              scale: () => {
                const s = slot.getBoundingClientRect();
                const f = heroBox.getBoundingClientRect();
                return (s.width * 0.72) / (f.width * 0.55);
              },
              duration: 0.5,
              ease: "power2.inOut",
            },
            0.35,
          );
      });

      return () => mm.revert();
    },
    { scope: sectionRef, dependencies: [reduced] },
  );

  return (
    <section
      ref={sectionRef}
      onPointerMove={handlePointerMove}
      aria-label="About Ayush"
      className="relative overflow-x-clip bg-[var(--page)] px-[var(--site-margin)] py-14 text-[var(--ink)] md:py-[var(--section-high)]"
    >
      {/* Desktop Pinned Stage + Mobile Responsive Grid */}
      <div
        ref={stageRef}
        className="relative grid w-full items-center"
      >
        {/* 1. Centered Carved / Flat Asterisk Stage (desktop) */}
        <div
          ref={heroBoxRef}
          aria-hidden="true"
          className="pointer-events-none relative z-10 hidden aspect-square w-[min(100%,42rem,82svh)] justify-self-center md:col-start-1 md:row-start-1 md:flex md:items-center md:justify-center"
        >
          {/* Carved debossed SVG relief */}
          <div ref={carvedRef} className="absolute inset-0 flex items-center justify-center">
            <svg viewBox="0 0 100 100" className="h-[55%] w-[55%] overflow-visible">
              <defs>
                <filter id={`carved-${filterId}`} x="-25%" y="-25%" width="150%" height="150%">
                  <feComponentTransfer in="SourceAlpha" result="invertedAlpha">
                    <feFuncA type="table" tableValues="1 0" />
                  </feComponentTransfer>
                  <feGaussianBlur in="invertedAlpha" stdDeviation="2.4" result="blurDark" />
                  <feOffset ref={shadowOffsetRef} in="blurDark" dx="2.4" dy="2.4" result="offsetDark" />
                  <feFlood floodColor="var(--carved-shadow, rgba(24, 23, 21, 0.22))" floodOpacity="1" result="floodDark" />
                  <feComposite in="floodDark" in2="offsetDark" operator="in" result="innerShadow" />

                  <feGaussianBlur in="invertedAlpha" stdDeviation="2.2" result="blurLight" />
                  <feOffset ref={highlightOffsetRef} in="blurLight" dx="-2.2" dy="-2.2" result="offsetLight" />
                  <feFlood floodColor="var(--carved-highlight, rgba(255, 255, 255, 0.72))" floodOpacity="1" result="floodLight" />
                  <feComposite in="floodLight" in2="offsetLight" operator="in" result="innerHighlight" />

                  <feMerge>
                    <feMergeNode in="SourceGraphic" />
                    <feMergeNode in="innerShadow" />
                    <feMergeNode in="innerHighlight" />
                  </feMerge>
                </filter>
              </defs>
              <polygon
                points={ASTERISK_POINTS}
                className="fill-[var(--page)]"
                filter={`url(#carved-${filterId})`}
              />
            </svg>
          </div>

          {/* Flat solid asterisk that docks into Col 1 */}
          <svg
            ref={flatRef}
            viewBox="0 0 100 100"
            className="h-[55%] w-[55%] fill-[var(--ink)] will-change-transform"
          >
            <polygon points={ASTERISK_POINTS} />
          </svg>
        </div>

        {/* 2. Locked 3-Column Grid (Col 1: Asterisk Slot · Col 2: Portrait · Col 3: Bio Card) */}
        <div className="grid w-full grid-cols-12 gap-[var(--gutter)] md:col-start-1 md:row-start-1">
          {/* Col 1: Asterisk target slot on desktop; renders carved/flat asterisk directly on mobile */}
          <div
            ref={slotRef}
            data-isotype-slot=""
            className="col-span-6 flex aspect-square items-center justify-center rounded-[4px] md:col-span-4"
          >
            <svg
              viewBox="0 0 100 100"
              aria-hidden="true"
              className="h-[68%] w-[68%] fill-[var(--ink)] md:hidden"
            >
              <polygon points={ASTERISK_POINTS} />
            </svg>
          </div>

          {/* Col 2: Portrait / Studio Visual */}
          <div
            data-isotype-block=""
            className="relative col-span-6 aspect-square overflow-hidden rounded-[4px] bg-[#252525] md:col-span-4"
          >
            <img
              src={portraitSrc}
              onError={() => setPortraitSrc("/images/hero-poster.webp")}
              alt="Ayush Singh"
              className="h-full w-full object-cover object-center"
              loading="lazy"
            />
          </div>

          {/* Col 3: Architectural Presentation Card */}
          <article
            data-isotype-block=""
            className="col-span-12 flex flex-col justify-between gap-6 rounded-[4px] bg-[color-mix(in_oklab,var(--ink)_5%,transparent)] p-6 text-[var(--ink)] md:col-span-4 md:aspect-square md:p-8"
          >
            <header className="flex flex-col gap-1.5">
              <h3 className="font-sans text-[clamp(1.25rem,1.05rem+0.7vw,2rem)] font-semibold uppercase leading-[1.15] tracking-[-0.01em]">
                {personalInfo.name} Singh
              </h3>
              <p className="font-sans text-[clamp(0.95rem,0.92rem+0.15vw,1.15rem)] font-medium leading-[1.35] text-[var(--muted)]">
                Full-Stack Engineer &amp; Data Scientist
              </p>
            </header>

            <div className="flex flex-col gap-5">
              <p className="font-sans text-[clamp(0.95rem,0.92rem+0.15vw,1.15rem)] font-medium leading-[1.38] text-[var(--muted)]">
                Based in New Delhi, I take products from data architecture and visual strategy to the last line of frontend motion — so nothing gets lost between design and build.
              </p>

              <dl className="grid grid-cols-2 gap-[var(--gutter)] border-t border-[var(--line)] pt-4">
                <div>
                  <dt className="font-sans text-sm font-semibold text-[var(--ink)]">Based in</dt>
                  <dd className="font-sans text-sm font-medium text-[var(--muted)]">New Delhi, IN</dd>
                </div>
                <div>
                  <dt className="font-sans text-sm font-semibold text-[var(--ink)]">Focus</dt>
                  <dd className="font-sans text-sm font-medium text-[var(--muted)]">Web, AI &amp; Power BI</dd>
                </div>
              </dl>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}

export default IsotypeAbout;
