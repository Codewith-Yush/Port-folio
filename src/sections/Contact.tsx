import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { Check, Copy, ArrowUpRight } from "lucide-react";
import { personalInfo } from "../data/portfolio";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion";
import { useMagnetic } from "../hooks/useMagnetic";
import { playClick, playSuccess, playTab } from "../utils/soundEffects";
import { scrollToTarget } from "../hooks/useSmoothScroll";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const CONTACT_EMAIL = personalInfo.email || "ayushsingh7360@gmail.com";
const WEB3FORMS_KEY = import.meta.env.VITE_WEB3FORMS_KEY as string | undefined;
const WEB3FORMS_URL = "https://api.web3forms.com/submit";
const REQUEST_TIMEOUT_MS = 15000;

type Phase = "idle" | "sending" | "success" | "error";

const PROJECT_TYPES = ["Web System", "AI & Data", "Brand & UI", "Consultation"];

const CLOSING_WORDS =
  "Let’s close the gap between what you build and how it looks.".split(" ");

const CSS = `
@keyframes ct-draw { to { stroke-dashoffset: 0; } }
.ct-check-circle { stroke-dasharray: 151; stroke-dashoffset: 151; animation: ct-draw .7s cubic-bezier(.65,0,.35,1) .05s forwards; }
.ct-check-tick   { stroke-dasharray: 36;  stroke-dashoffset: 36;  animation: ct-draw .45s cubic-bezier(.65,0,.35,1) .6s forwards; }
@media (prefers-reduced-motion: reduce) {
  .ct-check-circle, .ct-check-tick { animation: none; stroke-dashoffset: 0; }
}
`;

/** Interactive pixelated value-noise pointer scuff trail matching jeppesen.dev ClosingCta */
function NoiseTrailCanvas({
  containerRef,
  disabled,
}: {
  containerRef: React.RefObject<HTMLElement | null>;
  disabled: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (disabled) return;
    if (typeof window === "undefined") return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const CELL = 6;
    let cols = 0;
    let rows = 0;
    let raf = 0;
    const stamps: Array<{ x: number; y: number; born: number }> = [];

    const resize = () => {
      const rect = container.getBoundingClientRect();
      cols = Math.max(1, Math.ceil(rect.width / CELL));
      rows = Math.max(1, Math.ceil(rect.height / CELL));
      canvas.width = cols;
      canvas.height = rows;
    };

    const hash = (x: number, y: number, seed: number) => {
      const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
      return n - Math.floor(n);
    };

    const render = (now: number) => {
      ctx.clearRect(0, 0, cols, rows);
      const isDark = document.documentElement.classList.contains("dark");
      const rgb = isDark ? "242, 237, 228" : "37, 37, 37";
      const boilTick = Math.floor(now / 75);
      const LIFETIME = 320;
      const RADIUS = 11;

      for (let i = stamps.length - 1; i >= 0; i--) {
        const s = stamps[i];
        const age = now - s.born;
        if (age >= LIFETIME) {
          stamps.splice(i, 1);
          continue;
        }
        const fade = 1 - age / LIFETIME;
        const cx = Math.floor(s.x / CELL);
        const cy = Math.floor(s.y / CELL);

        for (let dy = -RADIUS; dy <= RADIUS; dy++) {
          for (let dx = -RADIUS; dx <= RADIUS; dx++) {
            const dist = Math.hypot(dx, dy);
            if (dist > RADIUS) continue;
            const px = cx + dx;
            const py = cy + dy;
            if (px < 0 || py < 0 || px >= cols || py >= rows) continue;
            const n = hash(px, py, boilTick);
            const falloff = 1 - dist / RADIUS;
            if (n < falloff * 0.65) {
              const alpha = falloff * fade * 0.24;
              ctx.fillStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`;
              ctx.fillRect(px, py, 1, 1);
            }
          }
        }
      }

      if (stamps.length > 0 && !document.hidden) {
        raf = requestAnimationFrame(render);
      } else {
        raf = 0;
      }
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const rect = container.getBoundingClientRect();
      stamps.push({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
        born: performance.now(),
      });
      if (stamps.length > 36) stamps.shift();
      if (!raf) raf = requestAnimationFrame(render);
    };

    resize();
    window.addEventListener("resize", resize, { passive: true });
    container.addEventListener("pointermove", onMove, { passive: true });

    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      container.removeEventListener("pointermove", onMove);
    };
  }, [containerRef, disabled]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 h-full w-full"
      style={{ imageRendering: "pixelated" }}
    />
  );
}

/** Architectural SwapCTA button matching jeppesen.dev ClosingCta */
function SwapCtaButton({
  label,
  onClick,
  magneticRef,
  onMouseMove,
  onMouseLeave,
}: {
  label: string;
  onClick: () => void;
  magneticRef: React.RefObject<HTMLButtonElement | null>;
  onMouseMove: React.MouseEventHandler<HTMLButtonElement>;
  onMouseLeave: React.MouseEventHandler<HTMLButtonElement>;
}) {
  const [hovered, setHovered] = useState(false);

  return (
    <button
      ref={magneticRef}
      type="button"
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseMove={onMouseMove}
      onMouseLeave={(e) => {
        setHovered(false);
        onMouseLeave(e);
      }}
      className="group relative inline-flex w-full items-center justify-center gap-2.5 rounded-[4px] bg-[var(--ink)] py-3 pl-4 pr-[21px] font-sans text-[clamp(1rem,0.96rem+0.18vw,1.25rem)] font-semibold leading-[1.25] text-[var(--surface)] transition-colors duration-200 hover:bg-[var(--muted)] will-change-transform sm:w-auto"
    >
      <span
        aria-hidden="true"
        className="relative inline-flex h-5 w-5 shrink-0 items-center justify-center overflow-hidden"
      >
        <svg
          viewBox="0 0 100 100"
          className={`h-full w-full fill-current transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            hovered ? "scale-75 rotate-45 opacity-0" : "scale-100 rotate-0 opacity-100"
          }`}
        >
          <polygon points="100,42.4 68.2,42.4 90.7,20 80,9.3 57.6,31.8 57.6,0 42.4,0 42.4,31.8 20,9.3 9.3,20 31.8,42.4 0,42.4 0,57.6 31.8,57.6 9.3,80 20,90.7 42.4,68.2 42.4,100 57.6,100 57.6,68.2 80,90.7 90.7,80 68.2,57.6 100,57.6" />
        </svg>
        <svg
          viewBox="0 0 100 100"
          className={`absolute inset-0 h-full w-full fill-current transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            hovered ? "translate-x-0 scale-100 opacity-100" : "-translate-x-2 scale-75 opacity-0"
          }`}
        >
          <polygon points="100,41.2 80,28 73.3,23.6 37.3,0 17.4,13.1 59.3,40.6 0,40.6 0,59.3 59.3,59.3 17.4,86.7 37.3,99.9 73.3,76.1 100,58.7" />
        </svg>
      </span>
      <span>{label}</span>
    </button>
  );
}

function EditorialField({
  id,
  label,
  type = "text",
  multiline = false,
  autoComplete,
  inputRef,
}: {
  id: string;
  label: string;
  type?: string;
  multiline?: boolean;
  autoComplete?: string;
  inputRef?: React.RefObject<HTMLInputElement | null>;
}) {
  const base =
    "peer w-full rounded-[4px] bg-[var(--page)] px-4 pb-3 pt-7 font-sans text-base font-medium text-[var(--ink)] placeholder-transparent shadow-[inset_0_0_0_1px_var(--line)] transition-shadow duration-200 focus:shadow-[inset_0_0_0_1.5px_var(--ink)] focus:outline-none";

  return (
    <div className="relative">
      {multiline ? (
        <textarea
          id={id}
          name={id}
          required
          rows={3}
          placeholder=" "
          className={`${base} min-h-28 resize-y`}
        />
      ) : (
        <input
          ref={inputRef}
          id={id}
          name={id}
          type={type}
          required
          autoComplete={autoComplete}
          spellCheck={type === "email" ? false : undefined}
          placeholder=" "
          className={base}
        />
      )}
      <label
        htmlFor={id}
        className="pointer-events-none absolute left-4 top-2.5 font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--muted)] transition-colors duration-200 peer-focus:text-[var(--ink)] peer-[:not(:placeholder-shown)]:text-[var(--ink)]"
      >
        {label}
      </label>
    </div>
  );
}

export function Contact() {
  const reducedMotion = usePrefersReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const ctaBandRef = useRef<HTMLDivElement>(null);
  const writeOnRef = useRef<HTMLDivElement>(null);
  const formPanelRef = useRef<HTMLDivElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const successRef = useRef<HTMLDivElement>(null);
  const mountedRef = useRef(true);
  const filterId = useId().replace(/:/g, "");

  const [phase, setPhase] = useState<Phase>("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const [copied, setCopied] = useState(false);

  const ctaMagnetic = useMagnetic<HTMLButtonElement>(0.18, reducedMotion);
  const submitMagnetic = useMagnetic<HTMLButtonElement>(0.15, reducedMotion);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (phase === "success") {
      successRef.current?.focus();
    }
  }, [phase]);

  /* Scroll-scrubbed word-by-word reveal for the closing CTA headline */
  useGSAP(
    () => {
      if (reducedMotion || !writeOnRef.current) return;
      const wordEls = writeOnRef.current.querySelectorAll<HTMLElement>("[data-cta-word]");
      if (!wordEls.length) return;

      gsap.fromTo(
        wordEls,
        { opacity: 0 },
        {
          opacity: 1,
          stagger: 0.2,
          ease: "none",
          scrollTrigger: {
            trigger: writeOnRef.current,
            start: "top 85%",
            end: "center 48%",
            scrub: true,
          },
        },
      );
    },
    { scope: sectionRef, dependencies: [reducedMotion] },
  );

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(CONTACT_EMAIL);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = CONTACT_EMAIL;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    playSuccess();
    setCopied(true);
    window.setTimeout(() => mountedRef.current && setCopied(false), 2200);
  };

  const handleJumpToForm = () => {
    playClick("interactive");
    if (formPanelRef.current) {
      scrollToTarget(formPanelRef.current, {
        offset: -80,
        duration: 0.85,
        onComplete: () => nameInputRef.current?.focus({ preventScroll: true }),
      });
    }
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (phase === "sending") return;

    if (!WEB3FORMS_KEY) {
      setPhase("error");
      setErrorMessage(`The form isn't configured yet. Please email ${CONTACT_EMAIL} directly.`);
      return;
    }

    const data = new FormData(e.currentTarget);

    if (data.get("botcheck")) {
      setPhase("success");
      return;
    }

    setPhase("sending");
    setErrorMessage("");

    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
      const res = await fetch(WEB3FORMS_URL, {
        method: "POST",
        headers: { Accept: "application/json" },
        body: data,
        signal: controller.signal,
      });
      const json = (await res.json().catch(() => null)) as
        | { success?: boolean; message?: string }
        | null;

      if (!mountedRef.current) return;

      if (res.ok && json?.success) {
        playSuccess();
        setPhase("success");
      } else {
        setPhase("error");
        setErrorMessage(
          json?.message
            ? `Couldn't send: ${json.message}`
            : `Something went wrong. Please try again or email ${CONTACT_EMAIL}.`,
        );
      }
    } catch (err) {
      if (!mountedRef.current) return;
      setPhase("error");
      setErrorMessage(
        err instanceof DOMException && err.name === "AbortError"
          ? `The request timed out. Please try again or email ${CONTACT_EMAIL}.`
          : `Network error. Please check your connection or email ${CONTACT_EMAIL}.`,
      );
    } finally {
      window.clearTimeout(timeout);
    }
  };

  const sending = phase === "sending";

  return (
    <section
      id="contact"
      ref={sectionRef}
      aria-label="Contact"
      className="relative isolate scroll-mt-16 bg-[var(--page)] text-[var(--ink)] transition-colors duration-300"
    >
      <style>{CSS}</style>

      {/* ── 1. Closing CTA Band (exact jeppesen.dev centered write-on + noise trail) ── */}
      <div
        ref={ctaBandRef}
        className="relative flex min-h-[62svh] w-full items-center justify-center overflow-hidden px-[var(--site-margin)] py-14 sm:min-h-[82svh] sm:py-[var(--section-high)]"
      >
        <NoiseTrailCanvas containerRef={ctaBandRef} disabled={reducedMotion} />

        {/* Subtle SVG displacement noise for the ghost headline layer */}
        <svg className="pointer-events-none absolute h-0 w-0" aria-hidden="true">
          <defs>
            <filter id={`cta-ghost-${filterId}`} x="-10%" y="-10%" width="120%" height="120%">
              <feTurbulence
                type="fractalNoise"
                baseFrequency="0.65"
                numOctaves="2"
                seed="11"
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

        <div className="relative z-10 mx-auto grid w-full max-w-none grid-cols-12 gap-[var(--gutter)]">
          <div
            ref={writeOnRef}
            className="col-span-12 justify-self-center text-center md:col-span-10 md:col-start-2"
          >
            <div className="relative font-display text-[clamp(2.25rem,1.4612rem+3.3657vw,5.5rem)] font-[580] leading-[1.02] tracking-[-0.03em]">
              {!reducedMotion && (
                <p
                  aria-hidden="true"
                  className="pointer-events-none select-none opacity-30"
                  style={{ filter: `url(#cta-ghost-${filterId})` }}
                >
                  {CLOSING_WORDS.map((word, idx) => (
                    <span key={`g-${word}-${idx}`} className="mr-[0.24em] inline-block">
                      {word}
                    </span>
                  ))}
                </p>
              )}

              <h2 className={reducedMotion ? "" : "absolute inset-0"}>
                {CLOSING_WORDS.map((word, idx) => (
                  <span
                    key={`s-${word}-${idx}`}
                    data-cta-word
                    className={`mr-[0.24em] inline-block ${reducedMotion ? "" : "opacity-0"}`}
                  >
                    {word}
                  </span>
                ))}
              </h2>
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3 sm:mt-10 sm:gap-4 md:mt-14">
              <SwapCtaButton
                label="Start a project"
                onClick={handleJumpToForm}
                magneticRef={ctaMagnetic.ref}
                onMouseMove={ctaMagnetic.onMouseMove}
                onMouseLeave={ctaMagnetic.onMouseLeave}
              />

              <button
                type="button"
                onClick={handleCopyEmail}
                aria-live="polite"
                className="inline-flex w-full items-center justify-center gap-2 rounded-[4px] bg-[var(--page)] px-4 py-3 font-sans text-[clamp(1rem,0.96rem+0.18vw,1.25rem)] font-semibold leading-[1.25] text-[var(--ink)] shadow-[inset_0_0_0_1px_rgba(37,37,37,0.2)] transition-colors duration-200 hover:bg-[var(--surface)] dark:shadow-[inset_0_0_0_1px_rgba(242,237,228,0.22)] sm:w-auto"
              >
                {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
                <span>{copied ? "Email copied" : CONTACT_EMAIL}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ── 2. Minimal Architectural Inquiry Card ── */}
      <div
        ref={formPanelRef}
        className="px-[var(--site-margin)] pb-14 sm:pb-[var(--section-high)]"
      >
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 24 }}
          whileInView={reducedMotion ? undefined : { opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
          className="rounded-[4px] bg-[color-mix(in_oklab,var(--ink)_5%,transparent)] p-4 md:p-10"
        >
          <div className="grid grid-cols-12 gap-[var(--gutter)]">
            {/* Left Info Column (5 cols) */}
            <div className="col-span-12 flex flex-col justify-between gap-8 lg:col-span-5">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--muted)]">
                  Direct Inquiry
                </p>
                <h3 className="mt-3 font-display text-[clamp(1.65rem,1.2rem+1.5vw,2.65rem)] font-[580] leading-[1.08] tracking-[-0.02em] text-[var(--ink)]">
                  Tell me about your project.
                </h3>
                <p className="mt-4 max-w-[44ch] font-sans text-[clamp(1rem,0.96rem+0.18vw,1.2rem)] font-medium leading-[1.4] text-[var(--muted)]">
                  Whether it’s a full-stack web product, a data &amp; Power BI system, or a brand-led interface, I reply within 12 hours.
                </p>
              </div>

              <dl className="divide-y divide-[var(--line)] border-y border-[var(--line)] font-sans text-sm">
                <div className="flex items-center justify-between gap-4 py-3">
                  <dt className="font-mono text-[11px] uppercase tracking-[0.15em] text-[var(--muted)]">
                    Availability
                  </dt>
                  <dd className="flex items-center gap-2 font-semibold text-[var(--ink)]">
                    <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
                    Freelance &amp; Full-time
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-3">
                  <dt className="font-mono text-[11px] uppercase tracking-[0.15em] text-[var(--muted)]">
                    Location
                  </dt>
                  <dd className="font-semibold text-[var(--ink)]">New Delhi, India (IST)</dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-3">
                  <dt className="font-mono text-[11px] uppercase tracking-[0.15em] text-[var(--muted)]">
                    Channels
                  </dt>
                  <dd className="flex items-center gap-4">
                    <a
                      href={personalInfo.linkedin}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => playClick()}
                      className="inline-flex items-center gap-1 font-semibold text-[var(--ink)] underline-offset-4 hover:underline"
                    >
                      LinkedIn <ArrowUpRight className="h-3.5 w-3.5" />
                    </a>
                    <a
                      href={personalInfo.github}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => playClick()}
                      className="inline-flex items-center gap-1 font-semibold text-[var(--ink)] underline-offset-4 hover:underline"
                    >
                      GitHub <ArrowUpRight className="h-3.5 w-3.5" />
                    </a>
                  </dd>
                </div>
              </dl>
            </div>

            {/* Right Form Column (7 cols) */}
            <div className="col-span-12 lg:col-span-7">
              <AnimatePresence mode="wait">
                {phase === "success" ? (
                  <motion.div
                    key="success-card"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                    ref={successRef}
                    tabIndex={-1}
                    role="status"
                    className="flex min-h-[22rem] flex-col items-start justify-center rounded-[4px] bg-[var(--page)] p-6 shadow-[inset_0_0_0_1px_var(--line)] focus:outline-none sm:p-10"
                  >
                    <svg
                      viewBox="0 0 52 52"
                      className="h-12 w-12 text-[var(--ink)]"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <circle className="ct-check-circle" cx="26" cy="26" r="24" />
                      <path className="ct-check-tick" d="M15 27l8 8 14-16" />
                    </svg>
                    <h4 className="mt-6 font-display text-3xl font-[580] tracking-tight text-[var(--ink)]">
                      Message sent.
                    </h4>
                    <p className="mt-2 max-w-sm font-sans text-base text-[var(--muted)]">
                      Thanks for reaching out. I&rsquo;ll get back to you within 12 hours.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        playTab();
                        setPhase("idle");
                        setErrorMessage("");
                      }}
                      className="mt-6 inline-flex items-center rounded-[2.5px] bg-[var(--ink)] px-4 py-2.5 font-sans text-sm font-semibold text-[var(--page)] transition-opacity hover:opacity-90"
                    >
                      Send another message
                    </button>
                  </motion.div>
                ) : (
                  <motion.form
                    key="contact-form"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    transition={{ duration: 0.35, ease: "easeOut" }}
                    onSubmit={handleSubmit}
                    aria-busy={sending}
                    className="grid gap-4 rounded-[4px] bg-[var(--surface)]/65 p-5 shadow-[inset_0_0_0_1px_var(--line)] sm:p-8"
                  >
                    <input type="hidden" name="access_key" value={WEB3FORMS_KEY ?? ""} />
                    <input
                      type="hidden"
                      name="subject"
                      value="New portfolio message from Ayush Singh Portfolio"
                    />
                    <input type="hidden" name="from_name" value="Portfolio Contact Form" />
                    <input
                      type="checkbox"
                      name="botcheck"
                      className="hidden"
                      tabIndex={-1}
                      autoComplete="off"
                    />

                    <div className="grid gap-4 sm:grid-cols-2">
                      <EditorialField
                        id="name"
                        label="Your name"
                        autoComplete="name"
                        inputRef={nameInputRef}
                      />
                      <EditorialField
                        id="email"
                        label="Email address"
                        type="email"
                        autoComplete="email"
                      />
                    </div>

                    <fieldset>
                      <legend className="mb-2 font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--muted)]">
                        Project focus (optional)
                      </legend>
                      <div className="flex flex-wrap gap-2">
                        {PROJECT_TYPES.map((t) => (
                          <label key={t} className="cursor-pointer">
                            <input
                              type="radio"
                              name="project_type"
                              value={t}
                              onChange={() => playTab()}
                              className="peer sr-only"
                            />
                            <span className="inline-flex items-center rounded-[2.5px] bg-[var(--page)] px-3 py-1.5 font-sans text-xs font-semibold text-[var(--muted)] shadow-[inset_0_0_0_1px_var(--line)] transition-colors duration-200 hover:text-[var(--ink)] peer-checked:bg-[var(--ink)] peer-checked:text-[var(--page)] peer-checked:shadow-none peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--ink)]">
                              {t}
                            </span>
                          </label>
                        ))}
                      </div>
                    </fieldset>

                    <EditorialField id="message" label="Project brief" multiline />

                    <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                      <button
                        ref={submitMagnetic.ref}
                        onMouseMove={submitMagnetic.onMouseMove}
                        onMouseLeave={submitMagnetic.onMouseLeave}
                        type="submit"
                        disabled={sending}
                        className="inline-flex items-center gap-2.5 rounded-[2.5px] bg-[var(--ink)] px-5 py-3 font-sans text-sm font-semibold text-[var(--page)] transition-opacity duration-200 hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-55 will-change-transform"
                      >
                        {sending ? (
                          <>
                            <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
                            <span>Sending…</span>
                          </>
                        ) : phase === "error" ? (
                          <span>Try again →</span>
                        ) : (
                          <span>Send message →</span>
                        )}
                      </button>

                      <span className="font-mono text-[11px] text-[var(--muted)]">
                        Direct reply · No spam
                      </span>
                    </div>

                    {phase === "error" && errorMessage && (
                      <p
                        role="alert"
                        className="rounded-[4px] border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 font-sans text-xs leading-relaxed text-rose-700 dark:text-rose-400 sm:text-sm"
                      >
                        {errorMessage}
                      </p>
                    )}
                  </motion.form>
                )}
              </AnimatePresence>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

export default Contact;
