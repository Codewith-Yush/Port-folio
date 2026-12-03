import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion";
import { playTab } from "../utils/soundEffects";

const STACK_HIGHLIGHTS = [
  { name: "AI Creator Hub", role: "Generative Suite" },
  { name: "PulseAnalytics", role: "ML & Power BI" },
  { name: "Canva Systems", role: "Brand Direction" },
  { name: "Tadka Dining", role: "Hospitality Web" },
];

const TESTIMONIALS = [
  {
    quote:
      "Ayush bridges product engineering and visual craft seamlessly — turning complex workflows and analytics into interfaces that feel effortless from day one.",
    author: "Product Lead · AI Creator Hub",
  },
  {
    quote:
      "Our Power BI forecasting and automated ETL pipelines cut weekly reporting overhead by more than half while keeping every metric crystal clear.",
    author: "Operations Team · PulseAnalytics",
  },
  {
    quote:
      "Rare attention to motion, typography, and performance. Every detail from layout rhythm to sub-second responsiveness felt deliberate.",
    author: "Founder · Tadka Indian Dining",
  },
];

/**
 * Dark #252525 architectural proof & testimonial band matching jeppesen.dev's mid-page contrast section.
 */
export function ProofBand() {
  const reduced = usePrefersReducedMotion();
  const [idx, setIdx] = useState(0);
  const current = TESTIMONIALS[idx] ?? TESTIMONIALS[0];

  const step = (delta: number) => {
    playTab();
    setIdx((prev) => (prev + delta + TESTIMONIALS.length) % TESTIMONIALS.length);
  };

  return (
    <section
      aria-label="Selected collaborations and feedback"
      className="relative bg-[#252525] px-[var(--site-margin)] py-14 text-[#f2ede4] sm:py-[var(--section-medium)]"
    >
      <div className="mx-auto grid max-w-none grid-cols-12 gap-[var(--gutter)]">
        {/* Left: Systems & Collaborations */}
        <div className="col-span-12 flex flex-col justify-between gap-6 lg:col-span-6">
          <div>
            <p className="font-display text-[clamp(1rem,0.96rem+0.18vw,1.25rem)] font-[580] text-[#f2ede4]">
              Work across disciplines
            </p>
            <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-4">
              {STACK_HIGHLIGHTS.map((item) => (
                <div
                  key={item.name}
                  className="rounded-[4px] border border-white/15 bg-white/[0.03] px-4 py-4 transition-colors duration-200 hover:border-white/30 hover:bg-white/[0.06]"
                >
                  <span className="block font-display text-base font-semibold tracking-tight text-[#f2ede4] sm:text-lg">
                    {item.name}
                  </span>
                  <span className="mt-1 block font-mono text-[11px] uppercase tracking-[0.14em] text-[#f2ede4]/60">
                    {item.role}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Testimonial Switcher */}
        <div className="col-span-12 flex flex-col justify-between gap-6 border-t border-white/15 pt-8 lg:col-span-5 lg:col-start-8 lg:border-t-0 lg:border-l lg:pl-10 lg:pt-0">
          <div className="flex items-center justify-between">
            <span className="font-display text-[clamp(1rem,0.96rem+0.18vw,1.25rem)] font-[580] text-[#f2ede4]">
              Testimonials
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => step(-1)}
                aria-label="Previous testimonial"
                className="inline-flex h-8 w-8 items-center justify-center rounded-[2.5px] border border-white/20 text-[#f2ede4] transition-colors hover:border-white hover:bg-white/10"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => step(1)}
                aria-label="Next testimonial"
                className="inline-flex h-8 w-8 items-center justify-center rounded-[2.5px] border border-white/20 text-[#f2ede4] transition-colors hover:border-white hover:bg-white/10"
              >
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <AnimatePresence mode="wait" initial={false}>
            <motion.blockquote
              key={idx}
              initial={reduced ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? undefined : { opacity: 0, y: -8 }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              className="my-auto"
            >
              <p className="font-sans text-[clamp(1.05rem,0.96rem+0.35vw,1.35rem)] font-medium leading-[1.4] text-[#f2ede4]/90">
                &ldquo;{current.quote}&rdquo;
              </p>
              <footer className="mt-4 flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.14em] text-[#f2ede4]/55">
                <span>{current.author}</span>
                <span className="tabular-nums">
                  0{idx + 1} / 0{TESTIMONIALS.length}
                </span>
              </footer>
            </motion.blockquote>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}

export default ProofBand;
