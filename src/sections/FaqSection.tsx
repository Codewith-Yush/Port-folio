import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus } from "lucide-react";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion";
import { playClick } from "../utils/soundEffects";

const FAQS = [
  {
    q: "What kind of projects do you take on?",
    a: "Full-stack React/Next.js web applications, interactive brand websites with custom GSAP/Framer motion, AI-powered workflows, and Power BI analytics dashboards.",
  },
  {
    q: "How long does a typical website or product build take?",
    a: "Focused landing pages and visual systems usually ship in 1–2 weeks; full-stack applications or integrated Power BI platforms take 2–5 weeks depending on scope.",
  },
  {
    q: "Do you handle both UI/UX design and engineering?",
    a: "Yes. Every project goes from visual direction and layout systems straight into production TypeScript, Tailwind, React/Next.js, or Python/FastAPI — zero handoff friction.",
  },
  {
    q: "Are you available for full-time roles as well as freelance?",
    a: "Yes — I am currently open to select freelance builds and high-impact full-time or engineering internship roles based in New Delhi or remote.",
  },
  {
    q: "How do we get started?",
    a: "Send a quick brief in the inquiry form below or email ayushsingh7360@gmail.com. I respond within 12 hours with next steps and a clear timeline.",
  },
];

/**
 * Clean editorial FAQ accordion matching jeppesen.dev's pre-CTA FAQ band.
 */
export function FaqSection() {
  const reduced = usePrefersReducedMotion();
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <section
      aria-label="Frequently asked questions"
      className="bg-[var(--page)] px-[var(--site-margin)] py-14 text-[var(--ink)] sm:py-[var(--section-medium)]"
    >
      <div className="mx-auto grid max-w-none grid-cols-12 gap-[var(--gutter)]">
        <div className="col-span-12 lg:col-span-4">
          <h2 className="font-display text-[clamp(1.625rem,1.1rem+1.2vw,2.25rem)] font-[580] leading-[1.15] tracking-[-0.02em] text-[var(--ink)]">
            Frequently asked questions
          </h2>
          <p className="mt-3 max-w-[34ch] font-sans text-[clamp(0.98rem,0.94rem+0.15vw,1.125rem)] font-medium leading-[1.4] text-[var(--muted)]">
            Clear answers on scope, timelines, and how we work together.
          </p>
        </div>

        <div className="col-span-12 lg:col-span-8">
          <ul className="divide-y divide-[var(--line)] border-y border-[var(--line)]">
            {FAQS.map((item, idx) => {
              const isOpen = openIdx === idx;
              return (
                <li key={item.q}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => {
                      playClick();
                      setOpenIdx(isOpen ? null : idx);
                    }}
                    className="flex w-full items-center justify-between gap-6 py-4 text-left outline-none transition-opacity hover:opacity-75 focus-visible:underline sm:py-5"
                  >
                    <span className="font-display text-[clamp(1.05rem,0.96rem+0.35vw,1.35rem)] font-[580] leading-[1.25] text-[var(--ink)]">
                      {item.q}
                    </span>
                    <Plus
                      className={`h-4 w-4 shrink-0 text-[var(--muted)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        isOpen ? "rotate-45 text-[var(--ink)]" : "rotate-0"
                      }`}
                    />
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={reduced ? false : { height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={reduced ? undefined : { height: 0, opacity: 0 }}
                        transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
                        className="overflow-hidden"
                      >
                        <p className="max-w-[65ch] pb-5 font-sans text-[clamp(0.95rem,0.92rem+0.15vw,1.1rem)] font-medium leading-[1.45] text-[var(--muted)]">
                          {item.a}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}

export default FaqSection;
