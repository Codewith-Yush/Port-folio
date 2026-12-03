import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { Check, Copy } from "lucide-react";
import { personalInfo } from "../data/portfolio";
import { useMagnetic } from "../hooks/useMagnetic";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion";
import { playClick, playSuccess } from "../utils/soundEffects";
import { scrollToSection } from "../utils/scrollToSection";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const EMAIL = personalInfo.email || "ayushsingh7360@gmail.com";

const TOP_LINKS: Array<{ label: string; href: string; external?: boolean }> = [
  {
    label: "LinkedIn",
    href:
      personalInfo.linkedin || "https://linkedin.com/in/ayush-singh-643a4b25a",
    external: true,
  },
  {
    label: "GitHub",
    href: personalInfo.github || "https://github.com/codewith-Yush",
    external: true,
  },
  { label: "Projects", href: "/projects" },
  { label: "Gallery", href: "/canva-gallery" },
  { label: "Résumé", href: "/resume" },
];

/** Minimal real-time IST clock for Mumbai */
function FooterClock() {
  const [time, setTime] = useState("");

  useEffect(() => {
    let timer = 0;
    const tick = () => {
      setTime(
        new Date().toLocaleTimeString("en-US", {
          timeZone: "Asia/Kolkata",
          hour12: true,
          hour: "2-digit",
          minute: "2-digit",
        }),
      );
    };
    const start = () => {
      window.clearInterval(timer);
      tick();
      timer = window.setInterval(tick, 15000);
    };
    const onVisibility = () => {
      if (document.hidden) window.clearInterval(timer);
      else start();
    };
    start();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return (
    <span className="inline-flex items-center gap-1.5 tabular-nums">
      <span
        className="h-1.5 w-1.5 rounded-full bg-emerald-400"
        aria-hidden="true"
      />
      <span>Mumbai {time ? `· ${time} IST` : "· IST"}</span>
    </span>
  );
}

export function Footer() {
  const reducedMotion = usePrefersReducedMotion();
  const footerRef = useRef<HTMLElement>(null);
  const topMagnetic = useMagnetic<HTMLButtonElement>(0.22, reducedMotion);
  const [copied, setCopied] = useState(false);

  useGSAP(
    () => {
      if (reducedMotion || !footerRef.current) return;

      gsap.fromTo(
        ".footer-reveal",
        { y: 20, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.7,
          stagger: 0.08,
          ease: "power3.out",
          scrollTrigger: {
            trigger: footerRef.current,
            start: "top 82%",
            once: true,
          },
        },
      );

      gsap.fromTo(
        ".footer-wordmark-wrap",
        { yPercent: 24, opacity: 0.35 },
        {
          yPercent: 0,
          opacity: 1,
          ease: "none",
          scrollTrigger: {
            trigger: footerRef.current,
            start: "top 80%",
            end: "bottom bottom",
            scrub: true,
          },
        },
      );

      gsap.to(".footer-aster-spin", {
        rotate: 180,
        ease: "none",
        scrollTrigger: {
          trigger: footerRef.current,
          start: "top bottom",
          end: "bottom bottom",
          scrub: true,
        },
      });
    },
    { scope: footerRef, dependencies: [reducedMotion] },
  );

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = EMAIL;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    playSuccess();
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2200);
  };

  const scrollToTop = () => {
    playClick("interactive");
    scrollToSection("#hero");
  };

  const currentYear = new Date().getFullYear();
  const isMac =
    typeof navigator !== "undefined" &&
    /Mac|iPod|iPhone|iPad/i.test(navigator.platform || navigator.userAgent);

  return (
    <footer
      ref={footerRef}
      className="relative z-[1] flex min-h-[48svh] w-full flex-col justify-between overflow-hidden bg-[#252525] text-[#f2ede4] dark:border-t dark:border-[var(--line)] dark:bg-[#161619] sm:min-h-[68vh]"
      aria-label="Site Footer"
    >
      {/* ── 1. Top Row: Minimal Navigation Links + Back-to-Top Arrow ── */}
      <div className="footer-reveal flex w-full flex-row items-start justify-between gap-4 p-[var(--site-margin)]">
        <nav
          aria-label="Footer navigation"
          className="font-display text-[clamp(1rem,0.96rem+0.18vw,1.25rem)] font-[580] leading-[1.15] text-[#f2ede4]"
        >
          <ul className="flex flex-row flex-wrap gap-x-5 gap-y-2 sm:gap-12 lg:gap-16">
            {TOP_LINKS.map((item) => (
              <li key={item.label}>
                {item.external ? (
                  <a
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => playClick("interactive")}
                    className="inline-block py-1 transition-opacity duration-200 hover:opacity-60 sm:py-0"
                  >
                    {item.label}
                  </a>
                ) : (
                  <Link
                    to={item.href}
                    onClick={() => playClick("interactive")}
                    className="inline-block py-1 transition-opacity duration-200 hover:opacity-60 sm:py-0"
                  >
                    {item.label}
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </nav>

        <button
          ref={topMagnetic.ref}
          onMouseMove={topMagnetic.onMouseMove}
          onMouseLeave={topMagnetic.onMouseLeave}
          type="button"
          onClick={scrollToTop}
          aria-label="Back to top"
          className="group relative flex h-[30px] w-[24px] shrink-0 cursor-pointer items-start justify-center pt-[6px] text-[#f2ede4] transition-opacity duration-200 hover:opacity-65 before:absolute before:-inset-3"
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            className="h-6 w-6 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-1"
            aria-hidden="true"
          >
            <path
              d="M12 19V5M12 5L5.5 11.5M12 5L18.5 11.5"
              stroke="currentColor"
              strokeWidth="2.1"
              strokeLinecap="square"
              strokeLinejoin="miter"
            />
          </svg>
        </button>
      </div>

      {/* ── 2. Bottom Stack: Meta + Copy/Email Row + Edge-to-Edge Wordmark ── */}
      <div className="mt-auto flex w-full flex-col">
        <div className="footer-reveal flex w-full flex-row items-end justify-between gap-6 px-[var(--site-margin)] py-2 text-[#f2ede4] max-sm:flex-col max-sm:items-start">
          {/* Left: Quiet Metadata & Editorial Sign-off */}
          <div className="flex flex-col gap-4 sm:pb-[0.8vw]">
            <ul className="flex flex-row flex-wrap items-center gap-x-6 gap-y-1.5 font-sans text-xs text-[#f2ede4]/75">
              <li>© {currentYear} Ayush Singh</li>
              <li>
                <FooterClock />
              </li>
              <li>
                <Link
                  to="/about"
                  onClick={() => playClick("interactive")}
                  className="underline-offset-4 transition-colors hover:text-[#f2ede4] hover:underline"
                >
                  About
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="inline-flex items-center gap-1.5 underline-offset-4 transition-colors hover:text-[#f2ede4] hover:underline"
                >
                  {copied ? (
                    <>
                      <Check className="h-3 w-3 text-emerald-400" />
                      <span className="text-[#f2ede4]">Email copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      <span>Copy email</span>
                    </>
                  )}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => {
                    playClick("interactive");
                    window.dispatchEvent(
                      new CustomEvent("portfolio:open-command-palette"),
                    );
                  }}
                  aria-label="Open command palette"
                  title={`Command palette (${isMac ? "⌘K" : "Ctrl+K"})`}
                  className="inline-flex items-center gap-1.5 rounded-[2.5px] border border-[#f2ede4]/20 px-1.5 py-0.5 font-mono text-[10px] tracking-wider text-[#f2ede4]/75 transition-colors hover:border-[#f2ede4]/55 hover:text-[#f2ede4]"
                >
                  <kbd>{isMac ? "⌘K" : "Ctrl K"}</kbd>
                  <span className="font-sans text-[11px]">Quick Jump</span>
                </button>
              </li>
            </ul>

            <p className="hidden max-w-[54ch] font-sans text-[15px] font-normal leading-[1.35rem] text-[#f2ede4] sm:block">
              Thank you for exploring my work. If you have any questions, ideas,
              or projects in mind, don’t hesitate to get in touch. I’d love to
              bring your vision to life.
            </p>
          </div>

          {/* Right: Monumental Clash Grotesk Email */}
          <a
            href={`mailto:${EMAIL}`}
            onClick={() => playClick("interactive")}
            className="whitespace-nowrap font-display text-[clamp(1.35rem,3vw,3.1vw)] font-medium leading-[1.15] tracking-[-0.02em] text-[#f2ede4] transition-opacity duration-200 hover:opacity-75 max-sm:text-[6.1vw] sm:text-right"
          >
            {EMAIL}
          </a>
        </div>

        {/* Monumental Edge-to-Edge Wordmark: AYUSH✳ (glued flush to screen edges) */}
        <div
          aria-hidden="true"
          className="footer-wordmark-wrap relative mt-4 w-full select-none overflow-hidden px-0 will-change-transform sm:mt-2"
        >
          <div className="relative aspect-[5.2/1] w-full sm:aspect-[6.67/1]">
            {/* A */}
            <svg
              viewBox="0 0 135 150"
              className="absolute left-0 bottom-0 h-full w-[16.2%] overflow-visible fill-[#f2ede4]"
              preserveAspectRatio="xMinYMax meet"
            >
              <text
                x="-4"
                y="149"
                className="font-display font-semibold"
                style={{ fontSize: "194px", letterSpacing: "-0.02em" }}
              >
                A
              </text>
            </svg>

            {/* YUSH */}
            <svg
              viewBox="0 0 540 150"
              className="absolute left-[15.2%] bottom-0 h-full w-[67%] overflow-visible fill-[#f2ede4]"
              preserveAspectRatio="xMinYMax meet"
            >
              <text
                x="0"
                y="149"
                className="font-display font-semibold"
                style={{ fontSize: "194px", letterSpacing: "-0.02em" }}
              >
                YUSH
              </text>
            </svg>

            {/* 8-arm Asterisk */}
            <div className="footer-aster-spin absolute left-[83.2%] bottom-0 h-[88%] w-[16.8%]">
              <svg
                viewBox="0 0 133.1 132.3"
                className="h-full w-full fill-[#f2ede4]"
              >
                <polygon points="130.6 56.5 89.9 56.5 118.6 27.7 105 14 76.2 42.8 76.2 2.1 56.9 2.1 56.9 42.8 28.1 14 14.5 27.7 43.2 56.5 2.6 56.5 2.6 75.8 43.2 75.8 14.5 104.5 28.1 118.2 56.9 89.5 56.9 130.1 76.2 130.1 76.2 89.5 105 118.2 118.6 104.5 89.9 75.8 130.6 75.8 130.6 56.5" />
              </svg>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
