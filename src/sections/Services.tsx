import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { ArrowRight } from "lucide-react";
import { ServiceIcon } from "../components/ServiceIcon";
import { services, type Service } from "../data/portfolio";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion";
import { playClick, playHoverTick, playTab } from "../utils/soundEffects";
import { scrollToSection } from "../utils/scrollToSection";
import { cn } from "../utils/cn";

gsap.registerPlugin(ScrollTrigger, useGSAP);

function ServiceSchematic({ icon, reduced }: { icon: Service["icon"]; reduced: boolean }) {
  if (icon === "blocks") {
    const nodes = ["Client UI", "Edge API", "Data Layer"];
    return (
      <div className="mt-5 rounded-[4px] bg-[var(--page)] p-3.5 shadow-[inset_0_0_0_1px_var(--line)]">
        <div className="mb-2.5 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--muted)]">
          <span>Architecture Flow</span>
          <span>60fps · Edge</span>
        </div>
        <div className="grid grid-cols-3 items-center gap-2">
          {nodes.map((node, i) => (
            <motion.div
              key={node}
              initial={reduced ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: i * 0.07, ease: [0.16, 1, 0.3, 1] }}
              className="flex items-center justify-between gap-1 rounded-[2.5px] bg-[var(--surface)] px-2 py-1.5 font-mono text-[9px] font-medium text-[var(--ink)] sm:gap-1.5 sm:px-2.5 sm:text-[10px]"
            >
              <span className="truncate">{node}</span>
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--ink)]" />
            </motion.div>
          ))}
        </div>
      </div>
    );
  }

  if (icon === "motion") {
    const stages = [
      { label: "Prompt", w: "44%" },
      { label: "Model", w: "78%" },
      { label: "Output", w: "94%" },
    ];
    return (
      <div className="mt-5 rounded-[4px] bg-[var(--page)] p-3.5 shadow-[inset_0_0_0_1px_var(--line)]">
        <div className="mb-2.5 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--muted)]">
          <span>Generative Pipeline</span>
          <span>Streaming</span>
        </div>
        <div className="space-y-2">
          {stages.map((stage, i) => (
            <div key={stage.label} className="flex items-center gap-2 font-mono text-[10px]">
              <span className="w-12 shrink-0 text-[var(--muted)]">{stage.label}</span>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--surface-strong)]">
                <motion.div
                  initial={reduced ? { width: stage.w } : { width: "0%" }}
                  animate={{ width: stage.w }}
                  transition={{ duration: 0.55, delay: i * 0.09, ease: [0.16, 1, 0.3, 1] }}
                  className="h-full rounded-full bg-[var(--ink)]"
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const bars = [38, 62, 54, 82, 74, 96];
  return (
    <div className="mt-5 rounded-[4px] bg-[var(--page)] p-3.5 shadow-[inset_0_0_0_1px_var(--line)]">
      <div className="mb-2.5 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--muted)]">
        <span>BI Telemetry</span>
        <span>DAX · SQL</span>
      </div>
      <div className="flex h-10 items-end gap-1.5">
        {bars.map((h, i) => (
          <motion.div
            key={i}
            initial={reduced ? { height: `${h}%` } : { height: "12%" }}
            animate={{ height: `${h}%` }}
            transition={{ duration: 0.5, delay: i * 0.055, ease: [0.16, 1, 0.3, 1] }}
            className={cn(
              "flex-1 rounded-t-[2px] bg-[var(--ink)]",
              i === bars.length - 1 ? "opacity-100" : "opacity-30",
            )}
          />
        ))}
      </div>
    </div>
  );
}

export function Services() {
  const reducedMotion = usePrefersReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const previewCardRef = useRef<HTMLDivElement>(null);
  const [activeIdx, setActiveIdx] = useState(0);

  const activeService = services[activeIdx] ?? services[0];

  const handleSelectService = (idx: number) => {
    playTab();
    setActiveIdx(idx);
  };

  /* Initial row entrance reveal */
  useGSAP(
    () => {
      if (reducedMotion || !sectionRef.current) return;
      gsap.fromTo(
        "[data-service-row]",
        { y: 24, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.7,
          stagger: 0.09,
          ease: "power3.out",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top 75%",
            once: true,
          },
        },
      );
    },
    { scope: sectionRef, dependencies: [reducedMotion] },
  );

  /* Smooth vertical tracking of the right preview card to align with the active service row (matching jeppesen.dev) */
  useEffect(() => {
    const card = previewCardRef.current;
    if (!card) return;

    const mq = window.matchMedia("(min-width: 768px)");
    const syncPosition = (instant: boolean) => {
      if (!mq.matches) {
        gsap.set(card, { clearProps: "top,yPercent" });
        return;
      }
      const pct = services.length > 1 ? (activeIdx / (services.length - 1)) * 100 : 0;
      if (reducedMotion || instant) {
        gsap.set(card, { top: `${pct}%`, yPercent: -pct });
      } else {
        gsap.to(card, {
          top: `${pct}%`,
          yPercent: -pct,
          duration: 0.55,
          ease: "power3.out",
          force3D: true,
          overwrite: "auto",
        });
      }
    };

    syncPosition(false);
    const onChange = () => syncPosition(true);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [activeIdx, reducedMotion]);

  return (
    <section
      id="services"
      ref={sectionRef}
      aria-label="Services"
      className="relative scroll-mt-16 bg-[var(--page)] px-[var(--site-margin)] py-12 text-[var(--ink)] transition-colors duration-300 sm:scroll-mt-20 sm:py-16 md:py-20"
    >
      {/* Eyebrow Heading matching Featured Work */}
      <h2 className="mb-6 font-display text-[clamp(1.625rem,1.1rem+1.2vw,2.25rem)] font-[580] leading-[1.15] tracking-[-0.02em] text-[var(--ink)] md:mb-8">
        Services
      </h2>

      {/* 12-Column Editorial Split (preview on top on mobile so both preview & titles stay visible together) */}
      <div className="mx-auto grid max-w-none grid-cols-12 items-stretch gap-[var(--gutter)]">
        {/* Left 7 Cols on Desktop / Below Preview on Mobile */}
        <ul
          className="order-2 col-span-12 m-0 flex list-none flex-col justify-between gap-1 p-0 md:order-1 md:col-span-7 md:min-h-[540px] md:gap-0"
          aria-label="Service offerings"
        >
          {services.map((service, idx) => {
            const isSelected = activeIdx === idx;
            return (
              <li key={service.title} data-service-row="" className="py-1.5 md:py-3">
                <button
                  type="button"
                  onClick={() => handleSelectService(idx)}
                  onMouseEnter={() => {
                    if (activeIdx !== idx) {
                      playHoverTick(idx);
                      setActiveIdx(idx);
                    }
                  }}
                  aria-pressed={isSelected}
                  className={cn(
                    "group flex w-full items-baseline gap-3 text-left outline-none transition-[transform,color,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--ink)] md:gap-4",
                    isSelected
                      ? "translate-x-[6px] text-[var(--ink)] opacity-100"
                      : "translate-x-0 text-[var(--ink)] opacity-40 hover:translate-x-[4px] hover:opacity-75",
                  )}
                >
                  <span className="font-mono text-xs tabular-nums text-[var(--muted)]">
                    0{idx + 1}
                  </span>
                  <span className="font-display text-[clamp(1.9rem,1.2rem+4.2vw,5.75rem)] font-semibold leading-[0.98] tracking-[-0.03em] md:leading-[0.95]">
                    {service.title}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        {/* Right 5 Cols on Desktop / Top Preview Card on Mobile */}
        <div className="relative order-1 col-span-12 mb-3 min-w-0 md:order-2 md:col-span-5 md:mb-0 md:min-h-[540px]">
          <div
            ref={previewCardRef}
            className="w-full md:absolute md:left-0"
          >
            <div className="rounded-[4px] bg-[color-mix(in_oklab,var(--ink)_5%,transparent)] p-5 shadow-[inset_0_0_0_1px_var(--line)] sm:p-7">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeService.title}
                  initial={reducedMotion ? false : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reducedMotion ? undefined : { opacity: 0, y: -10 }}
                  transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                >
                  {/* Card Top Meta */}
                  <div className="flex items-center justify-between gap-3 border-b border-[var(--line)] pb-4">
                    <div className="flex items-center gap-3">
                      <div className="grid h-9 w-9 place-items-center rounded-[4px] bg-[var(--page)] shadow-[inset_0_0_0_1px_var(--line)]">
                        <ServiceIcon icon={activeService.icon} className="h-4 w-4" />
                      </div>
                      <div>
                        <span className="block font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--muted)]">
                          Timeline
                        </span>
                        <span className="font-sans text-sm font-semibold text-[var(--ink)]">
                          {activeService.timeline}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap justify-end gap-1.5">
                      {activeService.bestFor.slice(0, 2).map((tag) => (
                        <span
                          key={tag}
                          className="rounded-[2.5px] bg-[var(--page)] px-2.5 py-1 font-mono text-[10px] font-medium text-[var(--muted)] shadow-[inset_0_0_0_1px_var(--line)]"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Description & Outcome */}
                  <h3 className="mt-4 font-display text-2xl font-[580] tracking-[-0.02em] text-[var(--ink)]">
                    {activeService.title}
                  </h3>
                  <p className="mt-2 font-sans text-[clamp(0.95rem,0.92rem+0.15vw,1.1rem)] font-medium leading-[1.4] text-[var(--muted)]">
                    {activeService.outcome}
                  </p>

                  <ServiceSchematic icon={activeService.icon} reduced={reducedMotion} />

                  {/* Deliverables */}
                  <ul className="mt-5 space-y-2 border-t border-[var(--line)] pt-4 font-sans text-sm font-medium text-[var(--ink)]">
                    {activeService.deliverables.map((item) => (
                      <li key={item} className="flex items-center gap-2.5">
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--ink)]" aria-hidden="true" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>

                  {/* Action */}
                  <button
                    type="button"
                    onClick={() => {
                      playClick();
                      scrollToSection("#contact");
                    }}
                    className="group mt-5 inline-flex w-full items-center justify-between rounded-[2.5px] bg-[var(--ink)] px-4 py-3 font-sans text-sm font-semibold text-[var(--page)] transition-opacity duration-200 hover:opacity-90"
                  >
                    <span>Start a project</span>
                    <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                  </button>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default Services;
