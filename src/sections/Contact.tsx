import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { motion, AnimatePresence, type Variants } from "framer-motion";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { Check, Copy, ArrowUpRight, ArrowDown, Send } from "lucide-react";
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
const HEADLINE =
  "Let’s close the gap between what you build and how it looks.".split(" ");

const EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];
const SWEEP_EASE = "ease-[cubic-bezier(0.22,1,0.36,1)]";

/* Staggered reveal used by both columns of the card */
const containerVariants: Variants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.08, delayChildren: 0.12 },
  },
  exit: { opacity: 0, y: -14, transition: { duration: 0.25 } },
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: EASE } },
};

const CSS = `
@keyframes ct-draw { to { stroke-dashoffset: 0; } }
@keyframes ct-pulse { 0% { box-shadow: 0 0 0 0 rgba(16,185,129,.55); } 70% { box-shadow: 0 0 0 9px rgba(16,185,129,0); } 100% { box-shadow: 0 0 0 0 rgba(16,185,129,0); } }
.ct-check-circle { stroke-dasharray: 151; stroke-dashoffset: 151; animation: ct-draw .7s cubic-bezier(.65,0,.35,1) .05s forwards; }
.ct-check-tick   { stroke-dasharray: 36;  stroke-dashoffset: 36;  animation: ct-draw .45s cubic-bezier(.65,0,.35,1) .6s forwards; }
.ct-live-dot { animation: ct-pulse 2s infinite; }
@media (prefers-reduced-motion: reduce) {
  .ct-check-circle, .ct-check-tick { animation: none; stroke-dashoffset: 0; }
  .ct-live-dot { animation: none; }
}
`;

/** Isolated live Mumbai clock (prevents Contact section re-renders) */
function IstClock() {
  const fmt = useMemo(
    () =>
      new Intl.DateTimeFormat("en-IN", {
        timeZone: "Asia/Kolkata",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      }),
    [],
  );
  const [now, setNow] = useState(() => fmt.format(new Date()));

  useEffect(() => {
    let id = 0;
    const tick = () => setNow(fmt.format(new Date()));
    const start = () => {
      window.clearInterval(id);
      tick();
      id = window.setInterval(tick, 15000);
    };
    const onVisibility = () => {
      if (document.hidden) window.clearInterval(id);
      else start();
    };
    start();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [fmt]);

  return (
    <span className="tabular-nums" suppressHydrationWarning>
      Mumbai · {now.toUpperCase()} IST
    </span>
  );
}

/** Fill-in-the-blank input that sits inside a sentence */
function BlankInput({
  name,
  value,
  onChange,
  placeholder,
  type = "text",
  autoComplete,
  maxLength,
  invalid,
  inputRef,
}: {
  name: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  type?: string;
  autoComplete?: string;
  maxLength?: number;
  invalid?: boolean;
  inputRef?: React.RefObject<HTMLInputElement | null>;
}) {
  const chars = Math.max(value.length, placeholder.length) + 1;
  return (
    <input
      ref={inputRef}
      name={name}
      type={type}
      required
      maxLength={maxLength}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      autoComplete={autoComplete}
      spellCheck={type === "email" ? false : undefined}
      aria-label={placeholder}
      aria-invalid={invalid || undefined}
      style={{
        width: `min(${Math.min(chars, 24)}ch, 100%)`,
        maxWidth: "calc(100% - 1.1rem)",
      }}
      className="mx-1 inline-block min-w-[8ch] max-w-full border-0 border-b-2 border-[var(--line)] bg-transparent px-1 pb-0.5 align-baseline font-display font-[580] text-[var(--ink)] placeholder:font-medium placeholder:text-[var(--muted)]/70 transition-colors duration-200 focus:border-[var(--ink)] focus:outline-none"
    />
  );
}

/** Confetti burst for the success state */
function Confetti() {
  const pieces = useMemo(
    () =>
      Array.from({ length: 28 }, (_, i) => {
        const angle = (i / 28) * Math.PI * 2 + (i % 3) * 0.2;
        const dist = 90 + ((i * 37) % 90);
        return {
          x: Math.cos(angle) * dist,
          y: Math.sin(angle) * dist - 30,
          r: (i * 53) % 360,
          size: 5 + (i % 4) * 2,
          round: i % 3 === 0,
          delay: (i % 5) * 0.02,
          tone: i % 4,
        };
      }),
    [],
  );
  const colors = ["var(--ink)", "#10b981", "#f59e0b", "#6366f1"];
  return (
    <div
      className="pointer-events-none absolute left-12 top-14 h-0 w-0"
      aria-hidden="true"
    >
      {pieces.map((p, i) => (
        <motion.span
          key={i}
          initial={{ x: 0, y: 0, opacity: 1, rotate: 0, scale: 0.4 }}
          animate={{ x: p.x, y: p.y + 60, opacity: 0, rotate: p.r, scale: 1 }}
          transition={{ duration: 1.2, delay: 0.15 + p.delay, ease: EASE }}
          className="absolute block"
          style={{
            width: p.size,
            height: p.size,
            background: colors[p.tone],
            borderRadius: p.round ? "999px" : "1px",
          }}
        />
      ))}
    </div>
  );
}

export function Contact() {
  const reducedMotion = usePrefersReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const orbRef = useRef<HTMLDivElement>(null);
  const ruleRef = useRef<HTMLDivElement>(null);
  const headlineRef = useRef<HTMLHeadingElement>(null);
  const anchorRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const spotRef = useRef<HTMLDivElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const successRef = useRef<HTMLDivElement>(null);
  const mountedRef = useRef(true);
  const submittingRef = useRef(false);

  const [phase, setPhase] = useState<Phase>("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const [copied, setCopied] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [projectType, setProjectType] = useState("");

  const ctaMagnetic = useMagnetic<HTMLButtonElement>(0.18, reducedMotion);
  const submitMagnetic = useMagnetic<HTMLButtonElement>(0.15, reducedMotion);

  const filled = [name.trim(), email.trim(), message.trim()].filter(
    Boolean,
  ).length;
  const progress = Math.round((filled / 3) * 100);
  const hiddenState = reducedMotion ? "show" : "hidden";

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (phase === "success") successRef.current?.focus();
  }, [phase]);

  /* ── Scroll choreography ── */
  useGSAP(
    () => {
      if (reducedMotion) return;

      // 1. Headline: words rise out of a mask, scrubbed by scroll
      const words = gsap.utils.toArray<HTMLElement>("[data-word]");
      if (headlineRef.current && words.length) {
        gsap.fromTo(
          words,
          { yPercent: 115 },
          {
            yPercent: 0,
            ease: "power3.out",
            stagger: 0.1,
            scrollTrigger: {
              trigger: headlineRef.current,
              start: "top 92%",
              end: "bottom 62%",
              scrub: 0.8,
            },
          },
        );
      }

      // 2. Hairline draws itself across the page
      if (ruleRef.current) {
        gsap.fromTo(
          ruleRef.current,
          { scaleX: 0 },
          {
            scaleX: 1,
            ease: "none",
            scrollTrigger: {
              trigger: ruleRef.current,
              start: "top 96%",
              end: "top 58%",
              scrub: true,
            },
          },
        );
      }

      // 3. Intro copy + buttons fade up once the headline lands
      gsap.from("[data-hero-fade]", {
        y: 30,
        opacity: 0,
        duration: 0.9,
        ease: "power3.out",
        stagger: 0.12,
        scrollTrigger: {
          trigger: headlineRef.current,
          start: "bottom 88%",
          once: true,
        },
      });

      // 4. Soft background glow drifts at a different speed (parallax)
      if (orbRef.current && sectionRef.current) {
        gsap.fromTo(
          orbRef.current,
          { yPercent: -18 },
          {
            yPercent: 28,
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

      // 5. The form card grows into place as you scroll
      if (cardRef.current) {
        gsap.fromTo(
          cardRef.current,
          { scale: 0.9, y: 70, borderRadius: 48, transformOrigin: "50% 0%" },
          {
            scale: 1,
            y: 0,
            borderRadius: 20,
            ease: "none",
            scrollTrigger: {
              trigger: anchorRef.current,
              start: "top 108%",
              end: "top 52%",
              scrub: 0.6,
            },
          },
        );
      }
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
    if (anchorRef.current) {
      scrollToTarget(anchorRef.current, {
        offset: -80,
        duration: 0.9,
        onComplete: () => nameInputRef.current?.focus({ preventScroll: true }),
      });
    }
  };

  const handleCardMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (reducedMotion || e.pointerType !== "mouse") return;
    const card = cardRef.current;
    const spot = spotRef.current;
    if (!card || !spot) return;
    const r = card.getBoundingClientRect();
    spot.style.setProperty("--mx", `${e.clientX - r.left}px`);
    spot.style.setProperty("--my", `${e.clientY - r.top}px`);
    spot.style.opacity = "1";
  };

  const handleCardLeave = () => {
    if (spotRef.current) spotRef.current.style.opacity = "0";
  };

  const resetForm = () => {
    setName("");
    setEmail("");
    setMessage("");
    setProjectType("");
    setErrorMessage("");
    setPhase("idle");
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submittingRef.current || phase === "sending") return;

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedMessage = message.trim();

    if (trimmedName.length < 2) {
      setPhase("error");
      setErrorMessage("Please enter your name (at least 2 characters).");
      nameInputRef.current?.focus();
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmedEmail)) {
      setPhase("error");
      setErrorMessage("Please enter a valid email address.");
      return;
    }

    if (trimmedMessage.length < 10) {
      setPhase("error");
      setErrorMessage(
        "Please add a short message about your project (at least 10 characters).",
      );
      return;
    }

    const data = new FormData(e.currentTarget);

    if (data.get("botcheck")) {
      setPhase("success");
      return;
    }

    if (!WEB3FORMS_KEY) {
      setPhase("error");
      setErrorMessage(
        `The contact endpoint isn't configured yet. Please email ${CONTACT_EMAIL} directly.`,
      );
      return;
    }

    data.set("access_key", WEB3FORMS_KEY);
    data.set("name", trimmedName);
    data.set("email", trimmedEmail);
    data.set("message", trimmedMessage);

    submittingRef.current = true;
    setPhase("sending");
    setErrorMessage("");

    const controller = new AbortController();
    const timeout = window.setTimeout(
      () => controller.abort(),
      REQUEST_TIMEOUT_MS,
    );

    try {
      const res = await fetch(WEB3FORMS_URL, {
        method: "POST",
        headers: { Accept: "application/json" },
        body: data,
        signal: controller.signal,
      });
      const json = (await res.json().catch(() => null)) as {
        success?: boolean;
        message?: string;
      } | null;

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
      submittingRef.current = false;
      window.clearTimeout(timeout);
    }
  };

  const sending = phase === "sending";

  return (
    <section
      id="contact"
      ref={sectionRef}
      aria-label="Contact"
      className="relative isolate scroll-mt-24 overflow-hidden bg-[var(--page)] text-[var(--ink)] transition-colors duration-300"
    >
      <style>{CSS}</style>

      {/* Background glow (parallax) */}
      <div
        ref={orbRef}
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-[8%] -z-10 h-[46rem] w-[46rem] -translate-x-1/2 rounded-full opacity-70 blur-3xl"
        style={{
          background:
            "radial-gradient(closest-side, color-mix(in oklab, var(--ink) 7%, transparent), transparent)",
        }}
      />

      {/* ── 1. Intro ── */}
      <div className="px-[var(--site-margin)] pb-10 pt-14 sm:pb-12 sm:pt-20 md:pt-24">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--muted)]">
          <span className="flex items-center gap-2.5 text-[var(--ink)]">
            <span
              className="ct-live-dot h-2 w-2 rounded-full bg-emerald-500"
              aria-hidden="true"
            />
            Available for work
          </span>
          <IstClock />
        </div>
        <div
          ref={ruleRef}
          aria-hidden="true"
          className="mb-10 h-px origin-left bg-[var(--line)] sm:mb-16"
        />

        <h2
          ref={headlineRef}
          className="max-w-[20ch] font-display text-[clamp(2.5rem,1.3rem+4.8vw,6.5rem)] font-[580] leading-[1.02] tracking-[-0.035em] sm:max-w-[24ch]"
        >
          {HEADLINE.map((word, i) => (
            <span
              key={`${word}-${i}`}
              className="mr-[0.22em] inline-block overflow-hidden pb-[0.14em] align-bottom"
              style={{ marginBottom: "-0.14em" }}
            >
              <span data-word className="inline-block will-change-transform">
                {word}
              </span>
            </span>
          ))}
        </h2>

        <div className="mt-10 flex flex-col gap-8 sm:mt-14 md:flex-row md:items-end md:justify-between">
          <p
            data-hero-fade
            className="max-w-[40ch] font-sans text-[clamp(1.05rem,0.98rem+0.3vw,1.3rem)] font-medium leading-[1.45] text-[var(--muted)]"
          >
            Have a product, a dataset or an idea that needs shaping? Tell me
            what you’re building and I’ll reply within 12 hours.
          </p>

          <div
            data-hero-fade
            className="flex flex-wrap items-center gap-3 sm:gap-4"
          >
            <button
              ref={ctaMagnetic.ref}
              type="button"
              onClick={handleJumpToForm}
              onMouseMove={ctaMagnetic.onMouseMove}
              onMouseLeave={ctaMagnetic.onMouseLeave}
              className="group relative inline-flex w-full items-center justify-center overflow-hidden rounded-full bg-[var(--ink)] px-7 py-4 font-sans text-[clamp(1rem,0.96rem+0.18vw,1.15rem)] font-semibold text-[var(--page)] will-change-transform sm:w-auto"
            >
              <span
                aria-hidden="true"
                className={`absolute inset-0 translate-y-full rounded-[inherit] bg-[var(--muted)] transition-transform duration-500 ${SWEEP_EASE} group-hover:translate-y-0`}
              />
              <span className="relative inline-flex items-center gap-2.5">
                Start a project
                <ArrowDown className="h-4 w-4 transition-transform duration-500 group-hover:translate-y-1" />
              </span>
            </button>

            <button
              type="button"
              onClick={handleCopyEmail}
              aria-live="polite"
              className="inline-flex w-full max-w-full items-center justify-center gap-2 rounded-full px-5 py-4 font-sans text-[clamp(0.95rem,0.92rem+0.18vw,1.15rem)] font-semibold text-[var(--ink)] shadow-[inset_0_0_0_1px_var(--line)] transition-colors duration-300 hover:bg-[var(--surface)] sm:w-auto sm:px-7"
            >
              {copied ? (
                <Check className="h-4 w-4 shrink-0 text-emerald-600" />
              ) : (
                <Copy className="h-4 w-4 shrink-0" />
              )}
              <span className="truncate">
                {copied ? "Email copied" : CONTACT_EMAIL}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* ── 2. Inquiry card ── */}
      <div ref={anchorRef} className="mx-auto max-w-[1440px] px-[var(--site-margin)] pb-14 sm:pb-20 md:pb-24">
        <div
          ref={cardRef}
          onPointerMove={handleCardMove}
          onPointerLeave={handleCardLeave}
          className="relative overflow-hidden rounded-[22px] bg-[color-mix(in_oklab,var(--ink)_3.5%,transparent)] shadow-[inset_0_0_0_1px_var(--line),0_24px_60px_-28px_rgba(0,0,0,0.12)] will-change-transform"
        >
          {/* cursor spotlight */}
          <div
            ref={spotRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500"
            style={{
              background:
                "radial-gradient(420px circle at var(--mx, 50%) var(--my, 50%), color-mix(in oklab, var(--ink) 9%, transparent), transparent 70%)",
            }}
          />

          <div className="relative grid grid-cols-12 gap-y-10 p-6 sm:p-10 lg:gap-x-10 lg:p-12">
            {/* Info column */}
            <motion.div
              variants={containerVariants}
              initial={hiddenState}
              whileInView="show"
              viewport={{ once: true, amount: 0.25 }}
              className="col-span-12 flex flex-col justify-between gap-8 lg:col-span-4 lg:border-r lg:border-[var(--line)] lg:pr-10"
            >
              <div>
                <motion.p
                  variants={itemVariants}
                  className="font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--muted)]"
                >
                  Direct inquiry
                </motion.p>
                <motion.p
                  variants={itemVariants}
                  className="mt-3 max-w-[34ch] font-sans text-[clamp(1rem,0.96rem+0.2vw,1.2rem)] font-medium leading-[1.45] text-[var(--muted)]"
                >
                  Full-stack products, data &amp; Power BI systems, or brand-led
                  interfaces. Fill in the blanks and I’ll reply within 12 hours.
                </motion.p>
              </div>

              <motion.dl
                variants={itemVariants}
                className="divide-y divide-[var(--line)] border-y border-[var(--line)] font-sans text-sm"
              >
                <div className="flex items-center justify-between gap-4 py-3">
                  <dt className="font-mono text-[11px] uppercase tracking-[0.15em] text-[var(--muted)]">
                    Reply time
                  </dt>
                  <dd className="font-semibold text-[var(--ink)]">
                    Within 12 hours
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-3">
                  <dt className="font-mono text-[11px] uppercase tracking-[0.15em] text-[var(--muted)]">
                    Based in
                  </dt>
                  <dd className="font-semibold text-[var(--ink)]">
                    Mumbai, India
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-3">
                  <dt className="font-mono text-[11px] uppercase tracking-[0.15em] text-[var(--muted)]">
                    Open to
                  </dt>
                  <dd className="font-semibold text-[var(--ink)]">
                    Freelance &amp; Full-time
                  </dd>
                </div>
              </motion.dl>

              <motion.ul
                variants={itemVariants}
                className="divide-y divide-[var(--line)] border-y border-[var(--line)]"
              >
                {[
                  { label: "LinkedIn", href: personalInfo.linkedin, ext: true },
                  { label: "GitHub", href: personalInfo.github, ext: true },
                  {
                    label: "Email",
                    href: `mailto:${CONTACT_EMAIL}`,
                    ext: false,
                  },
                ].map((l) => (
                  <li key={l.label}>
                    <a
                      href={l.href}
                      target={l.ext ? "_blank" : undefined}
                      rel="noopener noreferrer"
                      onClick={() => playClick()}
                      className="group -mx-2 flex items-center justify-between rounded-lg px-2 py-3.5 font-display text-xl font-[580] tracking-tight text-[var(--ink)] transition-colors duration-300 hover:bg-[color-mix(in_oklab,var(--ink)_4%,transparent)]"
                    >
                      <span className="transition-transform duration-500 group-hover:translate-x-1.5">
                        {l.label}
                      </span>
                      <ArrowUpRight className="h-5 w-5 text-[var(--muted)] transition-all duration-500 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[var(--ink)]" />
                    </a>
                  </li>
                ))}
              </motion.ul>
            </motion.div>

            {/* Form column */}
            <div className="col-span-12 lg:col-span-8 lg:pl-2">
              <AnimatePresence mode="wait">
                {phase === "success" ? (
                  <motion.div
                    key="success"
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -14 }}
                    transition={{ duration: 0.35, ease: EASE }}
                    ref={successRef}
                    tabIndex={-1}
                    role="status"
                    className="relative flex min-h-[24rem] flex-col items-start justify-center focus:outline-none"
                  >
                    {!reducedMotion && <Confetti />}
                    <svg
                      viewBox="0 0 52 52"
                      className="h-14 w-14 text-[var(--ink)]"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <circle
                        className="ct-check-circle"
                        cx="26"
                        cy="26"
                        r="24"
                      />
                      <path className="ct-check-tick" d="M15 27l8 8 14-16" />
                    </svg>
                    <h3 className="mt-6 font-display text-[clamp(2rem,1.4rem+2vw,3.5rem)] font-[580] leading-[1.05] tracking-[-0.03em]">
                      Message sent
                      {name.trim() ? `, ${name.trim().split(" ")[0]}` : ""}.
                    </h3>
                    <p className="mt-3 max-w-sm font-sans text-base text-[var(--muted)]">
                      Thanks for reaching out. I’ll get back to you within 12
                      hours.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        playTab();
                        resetForm();
                      }}
                      className="mt-7 inline-flex items-center rounded-full bg-[var(--ink)] px-5 py-2.5 font-sans text-sm font-semibold text-[var(--page)] transition-opacity hover:opacity-90"
                    >
                      Send another message
                    </button>
                  </motion.div>
                ) : (
                  <motion.form
                    key="form"
                    variants={containerVariants}
                    initial={hiddenState}
                    whileInView="show"
                    exit="exit"
                    viewport={{ once: true, amount: 0.2 }}
                    onSubmit={handleSubmit}
                    noValidate
                    aria-busy={sending}
                    className="grid gap-8"
                  >
                    <input
                      type="hidden"
                      name="subject"
                      value="New portfolio message from Ayush Singh Portfolio"
                    />
                    <input
                      type="hidden"
                      name="from_name"
                      value="Portfolio Contact Form"
                    />
                    <input
                      type="checkbox"
                      name="botcheck"
                      className="hidden"
                      tabIndex={-1}
                      autoComplete="off"
                    />

                    {/* progress */}
                    <motion.div
                      variants={itemVariants}
                      className="flex items-center gap-3"
                      aria-hidden="true"
                    >
                      <span className="shrink-0 font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--muted)]">
                        Project Brief
                      </span>
                      <div className="h-[3px] flex-1 overflow-hidden rounded-full bg-[var(--line)]">
                        <motion.div
                          className="h-full rounded-full bg-[var(--ink)]"
                          animate={{ width: `${progress}%` }}
                          transition={{ duration: 0.5, ease: EASE }}
                        />
                      </div>
                      <span className="w-9 text-right font-mono text-[11px] tabular-nums text-[var(--muted)]">
                        {progress}%
                      </span>
                    </motion.div>

                    {/* the sentence */}
                    <motion.p
                      variants={itemVariants}
                      className="font-display text-[clamp(1.4rem,1rem+1.7vw,2.5rem)] font-[560] leading-[1.7] tracking-[-0.02em] text-[var(--muted)]"
                    >
                      Hi Ayush, I’m
                      <BlankInput
                        name="name"
                        value={name}
                        onChange={setName}
                        placeholder="your name"
                        autoComplete="name"
                        maxLength={100}
                        invalid={phase === "error" && name.trim().length < 2}
                        inputRef={nameInputRef}
                      />
                      and I’m looking for help with
                      <span
                        role="radiogroup"
                        aria-label="Project type"
                        className="mx-1 inline-flex flex-wrap items-center gap-2 align-middle"
                      >
                        {PROJECT_TYPES.map((t, idx) => {
                          const pill = (
                            <label key={t} className="cursor-pointer">
                              <input
                                type="radio"
                                name="project_type"
                                value={t}
                                checked={projectType === t}
                                onChange={() => {
                                  playTab();
                                  setProjectType(t);
                                }}
                                className="peer sr-only"
                              />
                              <span className="inline-flex items-center rounded-full px-3.5 py-1 font-sans text-[13px] font-semibold tracking-normal text-[var(--muted)] shadow-[inset_0_0_0_1px_var(--line)] transition-all duration-200 hover:text-[var(--ink)] peer-checked:scale-[1.04] peer-checked:bg-[var(--ink)] peer-checked:text-[var(--page)] peer-checked:shadow-none peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--ink)]">
                                {t}
                              </span>
                            </label>
                          );
                          if (idx === PROJECT_TYPES.length - 1) {
                            return (
                              <span
                                key={t}
                                className="inline-flex items-baseline gap-0.5"
                              >
                                {pill}
                                <span aria-hidden="true">.</span>
                              </span>
                            );
                          }
                          return pill;
                        })}
                      </span>{" "}
                      You can reach me at{" "}
                      <span className="inline-flex max-w-full items-baseline">
                        <BlankInput
                          name="email"
                          type="email"
                          value={email}
                          onChange={setEmail}
                          placeholder="you@email.com"
                          autoComplete="email"
                          maxLength={150}
                          invalid={
                            phase === "error" &&
                            !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())
                          }
                        />
                        <span>.</span>
                      </span>
                    </motion.p>

                    <motion.div variants={itemVariants} className="relative">
                      <label
                        htmlFor="message"
                        className="mb-2 block font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--muted)]"
                      >
                        A few words about the project
                      </label>
                      <textarea
                        id="message"
                        name="message"
                        required
                        maxLength={3000}
                        rows={4}
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        aria-invalid={
                          phase === "error" && message.trim().length < 10
                            ? true
                            : undefined
                        }
                        placeholder="Goals, timeline, links, anything that helps…"
                        className="w-full resize-y rounded-[12px] bg-[var(--page)] px-4 py-3.5 font-sans text-base font-medium text-[var(--ink)] placeholder:text-[var(--muted)]/70 shadow-[inset_0_0_0_1px_var(--line)] transition-shadow duration-200 focus:shadow-[inset_0_0_0_1.5px_var(--ink)] focus:outline-none"
                      />
                    </motion.div>

                    <motion.div
                      variants={itemVariants}
                      className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--line)] pt-6"
                    >
                      <button
                        ref={submitMagnetic.ref}
                        onMouseMove={submitMagnetic.onMouseMove}
                        onMouseLeave={submitMagnetic.onMouseLeave}
                        type="submit"
                        disabled={sending}
                        className="group relative inline-flex items-center overflow-hidden rounded-full bg-[var(--ink)] px-7 py-3.5 font-sans text-[15px] font-semibold text-[var(--page)] transition-opacity duration-200 disabled:cursor-not-allowed disabled:opacity-55 will-change-transform"
                      >
                        <span
                          aria-hidden="true"
                          className={`absolute inset-0 translate-y-full rounded-[inherit] bg-[var(--muted)] transition-transform duration-500 ${SWEEP_EASE} group-hover:translate-y-0 group-disabled:translate-y-full`}
                        />
                        <span className="relative inline-flex items-center gap-2.5">
                          {sending ? (
                            <>
                              <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                              <span>Sending…</span>
                            </>
                          ) : (
                            <>
                              <span>
                                {phase === "error"
                                  ? "Try again"
                                  : "Send message"}
                              </span>
                              <Send className="h-4 w-4 transition-transform duration-500 group-hover:-translate-y-0.5 group-hover:translate-x-1" />
                            </>
                          )}
                        </span>
                      </button>

                      <span className="font-mono text-[11px] text-[var(--muted)]">
                        Direct reply · No spam
                      </span>
                    </motion.div>

                    {phase === "error" && errorMessage && (
                      <p
                        role="alert"
                        className="rounded-[10px] border border-rose-500/30 bg-rose-500/10 px-4 py-3 font-sans text-xs leading-relaxed text-rose-700 dark:text-rose-400 sm:text-sm"
                      >
                        {errorMessage}
                      </p>
                    )}
                  </motion.form>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default Contact;
