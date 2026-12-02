import { useEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { motion, AnimatePresence, useScroll, useSpring } from "framer-motion";
import { Moon, Sun, Volume2, VolumeX } from "lucide-react";
import { navItems, personalInfo } from "../data/portfolio";
import { useActiveSection } from "../hooks/useActiveSection";
import { useMagnetic } from "../hooks/useMagnetic";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion";
import { useTheme } from "../hooks/useTheme";
import { stopSmoothScroll, startSmoothScroll } from "../hooks/useSmoothScroll";
import { cn } from "../utils/cn";
import {
  isSoundFxEnabled,
  playClick,
  playHoverTick,
  playSwitch,
  toggleSoundFx,
} from "../utils/soundEffects";
import { scrollToSection } from "../utils/scrollToSection";

/** Architectural 8-arm asterisk mark matching jeppesen.dev */
function AsteriskMark({ className = "h-8 w-7 sm:h-10 sm:w-[35px]" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 100 100"
      className={cn("fill-current", className)}
      aria-hidden="true"
    >
      <polygon points="100,42.4 68.2,42.4 90.7,20 80,9.3 57.6,31.8 57.6,0 42.4,0 42.4,31.8 20,9.3 9.3,20 31.8,42.4 0,42.4 0,57.6 31.8,57.6 9.3,80 20,90.7 42.4,68.2 42.4,100 57.6,100 57.6,68.2 80,90.7 90.7,80 68.2,57.6 100,57.6" />
    </svg>
  );
}

/** Asterisk icon inside primary CTA that swaps cleanly to an arrow on hover */
function CtaAsteriskIcon({ hovered }: { hovered: boolean }) {
  return (
    <span
      className="relative inline-flex h-[13px] w-[13px] shrink-0 items-center justify-center overflow-hidden"
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 100 100"
        className={cn(
          "h-full w-full fill-current transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
          hovered ? "scale-75 rotate-45 opacity-0" : "scale-100 rotate-0 opacity-100",
        )}
      >
        <polygon points="100,42.4 68.2,42.4 90.7,20 80,9.3 57.6,31.8 57.6,0 42.4,0 42.4,31.8 20,9.3 9.3,20 31.8,42.4 0,42.4 0,57.6 31.8,57.6 9.3,80 20,90.7 42.4,68.2 42.4,100 57.6,100 57.6,68.2 80,90.7 90.7,80 68.2,57.6 100,57.6" />
      </svg>
      <svg
        viewBox="0 0 100 100"
        className={cn(
          "absolute inset-0 h-full w-full fill-current transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
          hovered ? "translate-x-0 scale-100 opacity-100" : "-translate-x-2 scale-75 opacity-0",
        )}
      >
        <polygon points="100,41.2 80,28 73.3,23.6 37.3,0 17.4,13.1 59.3,40.6 0,40.6 0,59.3 59.3,59.3 17.4,86.7 37.3,99.9 73.3,76.1 100,58.7" />
      </svg>
    </span>
  );
}

function DrawerUtilityControls({
  soundEnabled,
  isDark,
  onToggleSound,
  onToggleTheme,
}: {
  soundEnabled: boolean;
  isDark: boolean;
  onToggleSound: () => void;
  onToggleTheme: () => void;
}) {
  const btnCls =
    "inline-flex h-[34px] items-center gap-1.5 rounded-[2.5px] bg-[#252525] px-2.5 font-sans text-xs font-semibold text-[#e9e2d5] shadow-[inset_0_0_0_1px_rgba(242,237,228,0.25)] transition-all duration-300 hover:bg-[#5b5b5b] hover:shadow-[inset_0_0_0_1px_rgba(242,237,228,0.4)]";

  return (
    <>
      <button
        type="button"
        onClick={onToggleSound}
        aria-label={soundEnabled ? "Mute sound effects" : "Enable sound effects"}
        title={soundEnabled ? "Sound on" : "Sound off"}
        className={btnCls}
      >
        {soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5 opacity-60" />}
        <span>{soundEnabled ? "SFX" : "Muted"}</span>
      </button>

      <button
        type="button"
        onClick={onToggleTheme}
        aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
        title={isDark ? "Light theme" : "Dark theme"}
        className={btnCls}
      >
        {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
        <span>{isDark ? "Light" : "Dark"}</span>
      </button>
    </>
  );
}

const MENU_CSS = `
.site-menu-nav:has(.site-menu-link:hover) .site-menu-link:not(:hover) {
  color: rgba(242, 237, 228, 0.38);
}
.site-menu-link {
  color: #f2ede4;
  transition: color 0.25s ease;
}
.site-menu-label {
  display: inline-block;
  transition: transform 0.4s cubic-bezier(0.22, 1, 0.36, 1);
}
.site-menu-link:hover .site-menu-label,
.site-menu-link:focus-visible .site-menu-label {
  transform: translateX(0.25em);
}
.site-menu-link:focus-visible {
  text-decoration: underline;
  text-underline-offset: 0.12em;
  text-decoration-thickness: 0.06em;
}
.site-menu-link[aria-current="page"] .site-menu-label::after {
  content: "*";
  margin-left: 0.12em;
}
@media (prefers-reduced-motion: reduce) {
  .site-menu-label,
  .site-menu-link {
    transition: none !important;
  }
  .site-menu-link:hover .site-menu-label,
  .site-menu-link:focus-visible .site-menu-label {
    transform: none !important;
  }
}
`;

export function Header() {
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [talkHovered, setTalkHovered] = useState(false);
  const [drawerOffset, setDrawerOffset] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(isSoundFxEnabled);
  const { theme, toggleTheme } = useTheme();
  const reducedMotion = usePrefersReducedMotion();
  const talkMagnetic = useMagnetic<HTMLAnchorElement>(0.18, reducedMotion);
  const firstLinkRef = useRef<HTMLAnchorElement>(null);

  const hrefs = useMemo(
    () => navItems.filter((i) => i.href.startsWith("#")).map((item) => item.href),
    [],
  );
  const activeHref = useActiveSection(hrefs);
  const [optimisticHref, setOptimisticHref] = useState<string | null>(null);

  useEffect(() => {
    setOptimisticHref(null);
  }, [activeHref]);

  const effectiveActiveHref = optimisticHref ?? activeHref;

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 100,
    damping: 30,
    restDelta: 0.001,
  });

  // Sync sound state if toggled via keyboard shortcut (M)
  useEffect(() => {
    const onSoundChange = (e: Event) => {
      const custom = e as CustomEvent<{ enabled: boolean }>;
      if (custom.detail) setSoundEnabled(custom.detail.enabled);
    };
    window.addEventListener("portfolio-sound-change", onSoundChange);
    return () => window.removeEventListener("portfolio-sound-change", onSoundChange);
  }, []);

  // Compute exact drawer width on desktop so header actions ride cleanly outside the open drawer
  useEffect(() => {
    const computeOffset = () => {
      const vw = window.innerWidth;
      if (vw < 640) {
        setDrawerOffset(0);
      } else {
        const w = Math.min(768, Math.max(384, vw * 0.4));
        setDrawerOffset(-w);
      }
    };
    computeOffset();
    window.addEventListener("resize", computeOffset, { passive: true });
    return () => window.removeEventListener("resize", computeOffset);
  }, []);

  const closeMenu = () => setOpen(false);

  const handleNavClick = (e: MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault();
    playClick();
    closeMenu();

    if (href.startsWith("/")) {
      navigate(href);
      return;
    }

    if (location.pathname !== "/") {
      navigate("/" + (href === "#hero" ? "" : href));
      return;
    }

    setOptimisticHref(href === "#hero" || href === "#" ? "" : href);
    scrollToSection(href);
  };

  useEffect(() => {
    if (open) {
      stopSmoothScroll();
      document.body.style.overflow = "hidden";
      requestAnimationFrame(() => firstLinkRef.current?.focus({ preventScroll: true }));
    } else {
      document.body.style.overflow = "";
      startSmoothScroll();
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = "";
      startSmoothScroll();
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const isDark = theme === "dark";

  return (
    <>
      <style>{MENU_CSS}</style>

      <header className="pointer-events-none">
        {/* Precision Scroll Progress Hairline */}
        <motion.div
          aria-hidden="true"
          className="pointer-events-none fixed top-0 left-0 right-0 z-50 h-[2px] origin-left bg-[var(--ink)] opacity-85"
          style={{ scaleX: reducedMotion ? 1 : scaleX }}
        />

        {/* Top-left: Pure architectural asterisk mark with mix-blend-difference */}
        <Link
          to="/"
          onClick={(e) => {
            if (location.pathname === "/") {
              e.preventDefault();
              playClick();
              scrollToSection("#hero");
            } else {
              playClick();
            }
          }}
          aria-label="Ayush Portfolio Home"
          className="pointer-events-auto group fixed top-0 left-0 z-50 block px-[var(--site-margin)] pt-[var(--site-margin)] text-white mix-blend-difference"
        >
          <AsteriskMark className="mt-1 h-8 w-7 transition-transform duration-[700ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:rotate-45 sm:mt-0 sm:h-10 sm:w-[35px]" />
        </Link>

        {/* Top-right: Talk to Ayush + Menu/Close (slides left beside drawer on desktop, matching jeppesen.dev) */}
        <motion.div
          animate={{ x: open ? drawerOffset : 0 }}
          transition={
            reducedMotion
              ? { duration: 0 }
              : { duration: open ? 0.72 : 0.6, ease: [0.16, 1, 0.3, 1] }
          }
          className="pointer-events-auto fixed top-0 right-0 z-[60] box-content flex h-10 items-center gap-2 pr-[var(--site-margin)] pt-[var(--site-margin)] will-change-transform"
        >
          <a
            ref={talkMagnetic.ref}
            onMouseMove={talkMagnetic.onMouseMove}
            onMouseLeave={(e) => {
              talkMagnetic.onMouseLeave();
              setTalkHovered(false);
              void e;
            }}
            onMouseEnter={() => setTalkHovered(true)}
            href="/#contact"
            onClick={(e) => handleNavClick(e, "#contact")}
            className="inline-flex items-center gap-2 rounded-[2.5px] bg-[var(--ink)] py-[7px] pl-[10px] pr-[14px] font-sans text-[clamp(0.9375rem,0.91rem+0.14vw,1.125rem)] font-semibold leading-[1.25] text-[var(--surface)] transition-colors duration-200 hover:bg-[var(--accent-hover)] will-change-transform"
          >
            <CtaAsteriskIcon hovered={talkHovered} />
            <span>Talk to Ayush</span>
          </a>

          <button
            type="button"
            onClick={() => {
              playClick();
              setOpen((v) => !v);
            }}
            aria-expanded={open}
            aria-controls="site-menu-drawer"
            aria-label={open ? "Close navigation menu" : "Open navigation menu"}
            className="inline-flex min-w-[68px] items-center justify-center rounded-[2.5px] bg-[var(--page)] px-[12px] py-[7px] font-sans text-[clamp(0.9375rem,0.91rem+0.14vw,1.125rem)] font-semibold leading-[1.25] text-[var(--ink)] shadow-[inset_0_0_0_1px_rgba(37,37,37,0.2)] transition-colors duration-200 hover:bg-[var(--surface)] dark:shadow-[inset_0_0_0_1px_rgba(242,237,228,0.24)]"
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={open ? "close" : "menu"}
                initial={reducedMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={reducedMotion ? undefined : { opacity: 0 }}
                transition={{ duration: 0.14 }}
              >
                {open ? "Close" : "Menu"}
              </motion.span>
            </AnimatePresence>
          </button>
        </motion.div>
      </header>

      {/* Slide-Over Dark Architectural Drawer matching jeppesen.dev */}
      <AnimatePresence>
        {open && (
          <div className="fixed inset-0 z-50 flex justify-end">
            {/* Blurred Scrim */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reducedMotion ? 0 : 0.45, ease: [0.16, 1, 0.3, 1] }}
              onClick={closeMenu}
              className="fixed inset-0 bg-black/35 backdrop-blur-[6px]"
              aria-hidden="true"
            />

            {/* Drawer Panel (#252525, #f2ede4, zero border, clamp(24rem, 40vw, 48rem)) */}
            <motion.aside
              id="site-menu-drawer"
              role="dialog"
              aria-modal="true"
              aria-label="Site menu"
              initial={reducedMotion ? { opacity: 0 } : { x: "100%" }}
              animate={reducedMotion ? { opacity: 1 } : { x: 0 }}
              exit={reducedMotion ? { opacity: 0 } : { x: "100%" }}
              transition={
                reducedMotion
                  ? { duration: 0 }
                  : { duration: 0.72, ease: [0.16, 1, 0.3, 1] }
              }
              className="relative z-10 flex h-dvh w-full flex-col justify-between bg-[#252525] p-[var(--site-margin)] text-[#f2ede4] max-sm:pt-[calc(var(--site-margin)+4.25rem)] sm:w-[clamp(24rem,40vw,48rem)]"
            >
              {/* Top Row inside Drawer: Primary Nav (left) + Utility Toggles (right) */}
              <div className="flex items-start justify-between gap-6">
                <nav className="site-menu-nav" aria-label="Primary">
                  <ul className="flex flex-col">
                    {navItems.map((item, idx) => {
                      const isRouterLink = item.href.startsWith("/");
                      const isActive = isRouterLink
                        ? item.href === "/"
                          ? location.pathname === "/" && !effectiveActiveHref
                          : location.pathname === item.href
                        : location.pathname === "/" && effectiveActiveHref === item.href;

                      const linkCls =
                        "site-menu-link font-display text-[clamp(2.1rem,9.5vw,3rem)] font-[580] leading-[1.12] tracking-[-0.02em] outline-none sm:text-[clamp(1.65rem,1.1rem+1.35vw,2.5rem)] sm:leading-[1.16]";

                      return (
                        <li
                          key={item.href}
                          className="overflow-hidden"
                          onMouseEnter={() => playHoverTick(idx)}
                        >
                          <motion.div
                            initial={reducedMotion ? false : { y: "110%" }}
                            animate={{ y: "0%" }}
                            transition={
                              reducedMotion
                                ? { duration: 0 }
                                : {
                                    duration: 0.75,
                                    delay: 0.12 + idx * 0.045,
                                    ease: [0.16, 1, 0.3, 1],
                                  }
                            }
                          >
                            {isRouterLink ? (
                              <Link
                                ref={idx === 0 ? firstLinkRef : undefined}
                                to={item.href}
                                viewTransition
                                onClick={() => {
                                  playClick();
                                  closeMenu();
                                }}
                                aria-current={isActive ? "page" : undefined}
                                className={cn(linkCls, "block py-0.5")}
                              >
                                <span className="site-menu-label">{item.label}</span>
                              </Link>
                            ) : (
                              <a
                                ref={idx === 0 ? firstLinkRef : undefined}
                                href={item.href}
                                onClick={(e) => handleNavClick(e, item.href)}
                                aria-current={isActive ? "page" : undefined}
                                className={cn(linkCls, "block py-0.5")}
                              >
                                <span className="site-menu-label">{item.label}</span>
                              </a>
                            )}
                          </motion.div>
                        </li>
                      );
                    })}
                  </ul>
                </nav>

                {/* Top-right compact utility pills inside drawer (styled like jeppesen.dev language toggle) */}
                <motion.div
                  initial={reducedMotion ? false : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={
                    reducedMotion
                      ? { duration: 0 }
                      : { duration: 0.45, delay: 0.25, ease: [0.16, 1, 0.3, 1] }
                  }
                  className="hidden shrink-0 items-center gap-2 sm:flex"
                >
                  <DrawerUtilityControls
                    soundEnabled={soundEnabled}
                    isDark={isDark}
                    onToggleSound={() => setSoundEnabled(toggleSoundFx())}
                    onToggleTheme={() => {
                      playSwitch();
                      toggleTheme();
                    }}
                  />
                </motion.div>
              </div>

              {/* Drawer Footer: Email + Social Links (+ mobile toggles) */}
              <motion.div
                initial={reducedMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={
                  reducedMotion
                    ? { duration: 0 }
                    : { duration: 0.5, delay: 0.28, ease: [0.16, 1, 0.3, 1] }
                }
                className="flex flex-col gap-5 font-sans text-[clamp(0.9375rem,0.91rem+0.14vw,1.125rem)] font-medium text-[#f2ede4]"
              >
                {/* Mobile-only theme & sound row */}
                <div className="flex items-center gap-2 sm:hidden">
                  <DrawerUtilityControls
                    soundEnabled={soundEnabled}
                    isDark={isDark}
                    onToggleSound={() => setSoundEnabled(toggleSoundFx())}
                    onToggleTheme={() => {
                      playSwitch();
                      toggleTheme();
                    }}
                  />
                </div>

                <div className="flex flex-col gap-3 lg:flex-row lg:flex-wrap lg:items-end lg:justify-between">
                  <a
                    href={`mailto:${personalInfo.email}`}
                    onClick={() => playClick()}
                    className="text-[#f2ede4] underline-offset-4 transition-opacity duration-200 hover:opacity-70 hover:underline"
                  >
                    {personalInfo.email}
                  </a>

                  <ul className="flex items-center gap-6">
                    <li>
                      <a
                        href={personalInfo.linkedin}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => playClick()}
                        className="text-[#f2ede4] underline-offset-4 transition-opacity duration-200 hover:opacity-70 hover:underline"
                      >
                        LinkedIn
                      </a>
                    </li>
                    <li>
                      <a
                        href={personalInfo.github}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => playClick()}
                        className="text-[#f2ede4] underline-offset-4 transition-opacity duration-200 hover:opacity-70 hover:underline"
                      >
                        GitHub
                      </a>
                    </li>
                  </ul>
                </div>
              </motion.div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
