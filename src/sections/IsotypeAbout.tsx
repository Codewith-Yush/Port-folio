import { useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { ArrowUpRight } from "lucide-react";
import { personalInfo } from "../data/portfolio";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion";
import { playClick, playTab } from "../utils/soundEffects";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const ASTERISK_POINTS =
  "100,42.4 68.2,42.4 90.7,20 80,9.3 57.6,31.8 57.6,0 42.4,0 42.4,31.8 20,9.3 9.3,20 31.8,42.4 0,42.4 0,57.6 31.8,57.6 9.3,80 20,90.7 42.4,68.2 42.4,100 57.6,100 57.6,68.2 80,90.7 90.7,80 68.2,57.6 100,57.6";

type DossierTab = "profile" | "stack" | "impact";

const STACK_BARS = [
  { name: "React 19 · Next.js 15 · TS", level: "96%" },
  { name: "GSAP · Framer · WebGL Motion", level: "94%" },
  { name: "Python · FastAPI · ML Pipelines", level: "90%" },
  { name: "Power BI · DAX · SQL Analytics", level: "92%" },
];

/**
 * Interactive 3D Sculpted Monolith + Iris Aperture Portrait + Live Dossier Showcase:
 * - Opposing scroll-scrubbed architectural outline typography rails in background
 * - Col 1: True 3D perspective pointer-tilt layered SVG asterisk monolith with live angle telemetry
 * - Col 2: Scroll-scrubbed radial Iris Aperture reveal (circle(24%) -> circle(100%)) with registration crosshairs
 * - Col 3: High-contrast #252525 interactive Dossier card with switchable Profile / Stack / Impact tabs
 */
export function IsotypeAbout() {
  const reduced = usePrefersReducedMotion();
  const filterId = useId().replace(/:/g, "");
  const sectionRef = useRef<HTMLElement>(null);
  const railTopRef = useRef<HTMLDivElement>(null);
  const railBottomRef = useRef<HTMLDivElement>(null);
  const irisRef = useRef<HTMLDivElement>(null);
  const monolithRef = useRef<HTMLDivElement>(null);
  const layerMidRef = useRef<SVGSVGElement>(null);
  const layerTopRef = useRef<SVGSVGElement>(null);
  const quickSettersRef = useRef<{
    rx: ((v: number) => void) | null;
    ry: ((v: number) => void) | null;
    midX: ((v: number) => void) | null;
    midY: ((v: number) => void) | null;
    topX: ((v: number) => void) | null;
    topY: ((v: number) => void) | null;
  }>({ rx: null, ry: null, midX: null, midY: null, topX: null, topY: null });

  const [activeTab, setActiveTab] = useState<DossierTab>("profile");
  const [tiltReadout, setTiltReadout] = useState({ rx: 0, ry: 0 });
  const [pulseKey, setPulseKey] = useState(0);

  /* True 3D perspective tilt + parallax Z-layer separation on hover (zero-alloc quickTo, static SVG relief) */
  const handleMonolithMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduced || e.pointerType !== "mouse" || !monolithRef.current) return;
    const r = monolithRef.current.getBoundingClientRect();
    const nx = ((e.clientX - r.left) / r.width - 0.5) * 2; // -1..1
    const ny = ((e.clientY - r.top) / r.height - 0.5) * 2;
    const rx = Math.round(-ny * 14);
    const ry = Math.round(nx * 14);
    setTiltReadout((prev) =>
      prev.rx === rx && prev.ry === ry ? prev : { rx, ry },
    );

    const qs = quickSettersRef.current;
    qs.rx?.(-ny * 12);
    qs.ry?.(nx * 12);
    qs.midX?.(nx * 8);
    qs.midY?.(ny * 8);
    qs.topX?.(nx * 18);
    qs.topY?.(ny * 18);
  };

  const handleMonolithLeave = () => {
    if (reduced || !monolithRef.current) return;
    setTiltReadout((prev) =>
      prev.rx === 0 && prev.ry === 0 ? prev : { rx: 0, ry: 0 },
    );
    gsap.to(monolithRef.current, {
      rotateX: 0,
      rotateY: 0,
      duration: 0.6,
      ease: "elastic.out(1, 0.55)",
      overwrite: "auto",
    });
    gsap.to([layerMidRef.current, layerTopRef.current], {
      x: 0,
      y: 0,
      duration: 0.6,
      ease: "elastic.out(1, 0.55)",
      overwrite: "auto",
    });
  };

  /* Scroll-scrubbed kinetic rails + radial iris aperture + monolith spin + quickTo setup */
  useGSAP(
    () => {
      if (reduced || !sectionRef.current) return;

      if (monolithRef.current) {
        gsap.set(monolithRef.current, { transformPerspective: 900 });
        quickSettersRef.current.rx = gsap.quickTo(
          monolithRef.current,
          "rotateX",
          {
            duration: 0.4,
            ease: "power2.out",
          },
        );
        quickSettersRef.current.ry = gsap.quickTo(
          monolithRef.current,
          "rotateY",
          {
            duration: 0.4,
            ease: "power2.out",
          },
        );
      }
      if (layerMidRef.current) {
        quickSettersRef.current.midX = gsap.quickTo(layerMidRef.current, "x", {
          duration: 0.4,
          ease: "power2.out",
        });
        quickSettersRef.current.midY = gsap.quickTo(layerMidRef.current, "y", {
          duration: 0.4,
          ease: "power2.out",
        });
      }
      if (layerTopRef.current) {
        quickSettersRef.current.topX = gsap.quickTo(layerTopRef.current, "x", {
          duration: 0.4,
          ease: "power2.out",
        });
        quickSettersRef.current.topY = gsap.quickTo(layerTopRef.current, "y", {
          duration: 0.4,
          ease: "power2.out",
        });
      }

      if (railTopRef.current && railBottomRef.current) {
        gsap.fromTo(
          railTopRef.current,
          { xPercent: -6 },
          {
            xPercent: 6,
            ease: "none",
            scrollTrigger: {
              trigger: sectionRef.current,
              start: "top bottom",
              end: "bottom top",
              scrub: true,
            },
          },
        );
        gsap.fromTo(
          railBottomRef.current,
          { xPercent: 6 },
          {
            xPercent: -6,
            ease: "none",
            scrollTrigger: {
              trigger: sectionRef.current,
              start: "top bottom",
              end: "bottom top",
              scrub: true,
            },
          },
        );
      }

      if (irisRef.current) {
        gsap.fromTo(
          irisRef.current,
          { clipPath: "circle(26% at 50% 50%)", scale: 1.08 },
          {
            clipPath: "circle(78% at 50% 50%)",
            scale: 1,
            ease: "none",
            scrollTrigger: {
              trigger: sectionRef.current,
              start: "top 85%",
              end: "center 48%",
              scrub: true,
            },
          },
        );
      }

      if (layerTopRef.current && layerMidRef.current) {
        gsap.fromTo(
          layerTopRef.current,
          { rotate: -22 },
          {
            rotate: 22,
            ease: "none",
            scrollTrigger: {
              trigger: sectionRef.current,
              start: "top 85%",
              end: "bottom 20%",
              scrub: true,
            },
          },
        );
        gsap.fromTo(
          layerMidRef.current,
          { rotate: 12 },
          {
            rotate: -12,
            ease: "none",
            scrollTrigger: {
              trigger: sectionRef.current,
              start: "top 85%",
              end: "bottom 20%",
              scrub: true,
            },
          },
        );
      }
    },
    { scope: sectionRef, dependencies: [reduced] },
  );

  return (
    <section
      ref={sectionRef}
      aria-label="About Ayush"
      className="relative overflow-x-clip bg-[var(--page)] px-[var(--site-margin)] py-14 text-[var(--ink)] sm:py-20 md:py-24"
    >
      {/* Background Scrubbed Architectural Outline Typo Rails */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-6 flex select-none flex-col gap-2 overflow-hidden opacity-[0.07] dark:opacity-[0.09]"
      >
        <div
          ref={railTopRef}
          className="whitespace-nowrap font-display text-[clamp(3.5rem,7vw,7rem)] font-bold uppercase leading-[0.88] tracking-[-0.03em] text-transparent"
          style={{ WebkitTextStroke: "1.5px var(--ink)" }}
        >
          ENGINEERING · DATA SYSTEMS · GENERATIVE AI · MOTION CRAFT ·
          ENGINEERING · DATA SYSTEMS
        </div>
        <div
          ref={railBottomRef}
          className="whitespace-nowrap font-display text-[clamp(3.5rem,7vw,7rem)] font-bold uppercase leading-[0.88] tracking-[-0.03em] text-transparent"
          style={{ WebkitTextStroke: "1.5px var(--ink)" }}
        >
          AYUSH SINGH · Mumbai · FULL STACK · POWER BI · CREATIVE TECH · AYUSH
          SINGH
        </div>
      </div>

      {/* Top Editorial Header Row */}
      <div className="relative z-10 mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-[var(--line)] pb-6 md:mb-10">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="inline-block h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--muted)]">
              Studio Profile · Creative Technologist
            </p>
          </div>
          <h2 className="mt-2 max-w-[26ch] font-display text-[clamp(1.75rem,1.15rem+1.6vw,2.75rem)] font-[580] leading-[1.06] tracking-[-0.025em] text-[var(--ink)]">
            Design precision meets full-stack &amp; data execution.
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to="/about"
            onClick={() => playClick()}
            className="inline-flex h-9 items-center gap-1.5 rounded-[2.5px] border border-[var(--line)] bg-[var(--surface)] px-3.5 font-sans text-xs font-semibold text-[var(--ink)] transition-colors hover:border-[var(--ink)]"
          >
            <span>Full story</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
          <Link
            to="/resume"
            onClick={() => playClick()}
            className="inline-flex h-9 items-center gap-1.5 rounded-[2.5px] bg-[var(--ink)] px-3.5 font-sans text-xs font-semibold text-[var(--page)] transition-opacity hover:opacity-90"
          >
            <span>Resume</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* Interactive 3-Column Showcase */}
      <div className="relative z-10 grid w-full grid-cols-12 gap-[var(--gutter)]">
        {/* Col 1: 3D Perspective Parallax Sculpted Asterisk Monolith */}
        <div
          ref={monolithRef}
          role="button"
          tabIndex={0}
          aria-label="Interactive 3D identity monolith — click to pulse"
          onPointerMove={handleMonolithMove}
          onPointerLeave={handleMonolithLeave}
          onClick={() => {
            playClick();
            setPulseKey((k) => k + 1);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              playClick();
              setPulseKey((k) => k + 1);
            }
          }}
          className="group relative col-span-6 flex aspect-square cursor-pointer select-none items-center justify-center overflow-hidden rounded-[4px] border border-[var(--line)] bg-[var(--surface)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] md:col-span-4 md:aspect-auto md:min-h-[400px]"
          style={{ transformStyle: "preserve-3d" }}
        >
          {/* Subtle coordinate grid backdrop */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-30"
            style={{
              backgroundImage:
                "radial-gradient(circle at 1px 1px, var(--line) 1px, transparent 0)",
              backgroundSize: "20px 20px",
            }}
          />

          {/* Interactive shockwave ring on click */}
          <AnimatePresence>
            {pulseKey > 0 && (
              <motion.span
                key={pulseKey}
                initial={{ scale: 0.25, opacity: 0.65 }}
                animate={{ scale: 1.9, opacity: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
                className="pointer-events-none absolute h-40 w-40 rounded-full border-2 border-[var(--ink)]"
              />
            )}
          </AnimatePresence>

          {/* Depth Layer 1: Carved Debossed Relief */}
          <svg
            viewBox="0 0 100 100"
            aria-hidden="true"
            className="pointer-events-none absolute h-[62%] w-[62%] overflow-visible"
          >
            <defs>
              <filter
                id={`carved-${filterId}`}
                x="-25%"
                y="-25%"
                width="150%"
                height="150%"
              >
                <feComponentTransfer in="SourceAlpha" result="invertedAlpha">
                  <feFuncA type="table" tableValues="1 0" />
                </feComponentTransfer>
                <feGaussianBlur
                  in="invertedAlpha"
                  stdDeviation="2.4"
                  result="blurDark"
                />
                <feOffset in="blurDark" dx="2.4" dy="2.4" result="offsetDark" />
                <feFlood
                  floodColor="var(--carved-shadow, rgba(24, 23, 21, 0.22))"
                  floodOpacity="1"
                  result="floodDark"
                />
                <feComposite
                  in="floodDark"
                  in2="offsetDark"
                  operator="in"
                  result="innerShadow"
                />

                <feGaussianBlur
                  in="invertedAlpha"
                  stdDeviation="2.2"
                  result="blurLight"
                />
                <feOffset
                  in="blurLight"
                  dx="-2.2"
                  dy="-2.2"
                  result="offsetLight"
                />
                <feFlood
                  floodColor="var(--carved-highlight, rgba(255, 255, 255, 0.72))"
                  floodOpacity="1"
                  result="floodLight"
                />
                <feComposite
                  in="floodLight"
                  in2="offsetLight"
                  operator="in"
                  result="innerHighlight"
                />

                <feMerge>
                  <feMergeNode in="SourceGraphic" />
                  <feMergeNode in="innerShadow" />
                  <feMergeNode in="innerHighlight" />
                </feMerge>
              </filter>
            </defs>
            <polygon
              points={ASTERISK_POINTS}
              className="fill-[var(--surface)]"
              filter={`url(#carved-${filterId})`}
            />
          </svg>

          {/* Depth Layer 2: Wireframe Mid-Layer Counter-Rotating */}
          <svg
            ref={layerMidRef}
            viewBox="0 0 100 100"
            aria-hidden="true"
            className="pointer-events-none absolute h-[54%] w-[54%] fill-none stroke-[var(--ink)] opacity-35 will-change-transform"
            strokeWidth="1.2"
          >
            <polygon points={ASTERISK_POINTS} />
          </svg>

          {/* Depth Layer 3: Floating Solid Ink Monolith */}
          <svg
            ref={layerTopRef}
            viewBox="0 0 100 100"
            aria-hidden="true"
            className="pointer-events-none relative z-10 h-[44%] w-[44%] fill-[var(--ink)] drop-shadow-[0_14px_24px_rgba(0,0,0,0.22)] will-change-transform"
          >
            <polygon points={ASTERISK_POINTS} />
          </svg>

          {/* Top & Bottom Live Telemetry HUD */}
          <span className="pointer-events-none absolute top-3 left-3 font-mono text-[9px] uppercase tracking-[0.14em] text-[var(--muted)] sm:text-[10px]">
            3D MONOLITH · CLICK/HOVER
          </span>
          <span className="pointer-events-none absolute bottom-3 right-3 font-mono text-[9px] uppercase tabular-nums tracking-[0.12em] text-[var(--muted)] sm:text-[10px]">
            RX {tiltReadout.rx >= 0 ? `+${tiltReadout.rx}` : tiltReadout.rx}° ·
            RY {tiltReadout.ry >= 0 ? `+${tiltReadout.ry}` : tiltReadout.ry}°
          </span>
        </div>

        {/* Col 2: Scroll-Scrubbed Radial Iris Aperture Frame */}
        <div className="group relative col-span-6 aspect-square overflow-hidden rounded-[4px] border border-[var(--line)] bg-[#141416] md:col-span-4 md:aspect-auto md:min-h-[400px]">
          {/* Registration Crosshairs (+) */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-2.5 left-3 z-20 font-mono text-xs text-white/60"
          >
            +
          </span>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-2.5 right-3 z-20 font-mono text-xs text-white/60"
          >
            +
          </span>

          <div ref={irisRef} className="h-full w-full will-change-transform">
            <picture className="block h-full w-full">
              <source srcSet="/images/me.avif" type="image/avif" />
              <source srcSet="/images/me.webp" type="image/webp" />
              <img
                src="/images/me.png"
                alt="Ayush Singh"
                width={1200}
                height={1200}
                decoding="async"
                className="h-full w-full object-cover object-[74%_35%] transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                loading="lazy"
              />
            </picture>
          </div>

          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-center justify-between bg-gradient-to-t from-black/80 via-black/35 to-transparent px-3.5 py-3">
            <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-white/90 sm:text-[10px]">
              Mumbai, India
            </span>
            <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-emerald-400 sm:text-[10px]">
              IST (UTC+5:30)
            </span>
          </div>
        </div>

        {/* Col 3: Interactive Dark #252525 Split-Tab Dossier Card */}
        <article className="col-span-12 flex flex-col justify-between gap-6 rounded-[4px] bg-[#252525] p-6 text-[#f2ede4] dark:border dark:border-[var(--line)] dark:bg-[#161619] md:col-span-4 md:min-h-[400px] md:p-7">
          <div>
            {/* Header + Interactive Tabs */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/15 pb-4">
              <div>
                <h3 className="font-display text-xl font-semibold uppercase tracking-[-0.01em] text-[#f2ede4] sm:text-2xl">
                  {personalInfo.name} Singh
                </h3>
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#f2ede4]/75">
                  Full-Stack · AI · Power BI
                </p>
              </div>

              <div className="flex items-center gap-1 rounded-[3px] border border-white/15 bg-black/25 p-0.5">
                {(["profile", "stack", "impact"] as DossierTab[]).map((tab) => {
                  const active = activeTab === tab;
                  return (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => {
                        playTab();
                        setActiveTab(tab);
                      }}
                      className={`relative rounded-[2px] px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider transition-colors ${
                        active
                          ? "text-[#161618]"
                          : "text-[#f2ede4]/70 hover:text-[#f2ede4]"
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="dossier-tab-pill"
                          transition={{
                            type: "spring",
                            stiffness: 380,
                            damping: 32,
                          }}
                          className="absolute inset-0 rounded-[2px] bg-[#f2ede4]"
                        />
                      )}
                      <span className="relative z-10">{tab}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Dynamic Tab Content */}
            <div className="mt-5 min-h-[175px]">
              <AnimatePresence mode="wait" initial={false}>
                {activeTab === "profile" && (
                  <motion.div
                    key="profile"
                    initial={reduced ? false : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduced ? undefined : { opacity: 0, y: -8 }}
                    transition={{ duration: 0.25 }}
                    className="space-y-4"
                  >
                    <p className="font-sans text-[clamp(0.96rem,0.92rem+0.16vw,1.1rem)] font-medium leading-[1.45] text-[#f2ede4]/85">
                      I bridge data engineering, AI workflows, and bespoke
                      frontend motion — taking products from raw schema &amp;
                      visual direction to sub-second production code.
                    </p>
                    <div className="grid grid-cols-2 gap-3 border-t border-white/15 pt-4">
                      <div>
                        <span className="block font-mono text-[10px] uppercase tracking-[0.14em] text-[#f2ede4]/75">
                          Availability
                        </span>
                        <span className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-400">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                          Freelance &amp; Roles
                        </span>
                      </div>
                      <div>
                        <span className="block font-mono text-[10px] uppercase tracking-[0.14em] text-[#f2ede4]/75">
                          Response Time
                        </span>
                        <span className="mt-1 block text-sm font-semibold text-[#f2ede4]">
                          Under 12 Hours
                        </span>
                      </div>
                    </div>
                  </motion.div>
                )}

                {activeTab === "stack" && (
                  <motion.div
                    key="stack"
                    initial={reduced ? false : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduced ? undefined : { opacity: 0, y: -8 }}
                    transition={{ duration: 0.25 }}
                    className="space-y-3"
                  >
                    {STACK_BARS.map((bar, idx) => (
                      <div key={bar.name}>
                        <div className="mb-1 flex justify-between font-mono text-[10px] uppercase tracking-wider text-[#f2ede4]/80">
                          <span>{bar.name}</span>
                          <span>{bar.level}</span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: bar.level }}
                            transition={{
                              duration: 0.55,
                              delay: idx * 0.06,
                              ease: [0.16, 1, 0.3, 1],
                            }}
                            className="h-full rounded-full bg-[#f2ede4]"
                          />
                        </div>
                      </div>
                    ))}
                  </motion.div>
                )}

                {activeTab === "impact" && (
                  <motion.div
                    key="impact"
                    initial={reduced ? false : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduced ? undefined : { opacity: 0, y: -8 }}
                    transition={{ duration: 0.25 }}
                    className="grid grid-cols-2 gap-3"
                  >
                    {[
                      { v: "60%", l: "Faster BI Reporting" },
                      { v: "99.4%", l: "ETL Data Integrity" },
                      { v: "15+", l: "Brand & Design Kits" },
                      { v: "98/100", l: "Lighthouse Speed" },
                    ].map((stat) => (
                      <div
                        key={stat.l}
                        className="rounded-[3px] border border-white/12 bg-white/[0.04] p-3"
                      >
                        <span className="block font-display text-2xl font-semibold text-[#f2ede4] tabular-nums">
                          {stat.v}
                        </span>
                        <span className="mt-0.5 block font-mono text-[10px] uppercase tracking-wider text-[#f2ede4]/75">
                          {stat.l}
                        </span>
                      </div>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-white/15 pt-4 font-mono text-[10px] uppercase tracking-[0.14em] text-[#f2ede4]/80">
            <span>{personalInfo.email}</span>
            <Link
              to="/about"
              onClick={() => playClick()}
              className="inline-flex items-center gap-1 font-semibold text-[#f2ede4] transition-opacity hover:opacity-75"
            >
              About <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </article>
      </div>
    </section>
  );
}

export default IsotypeAbout;
