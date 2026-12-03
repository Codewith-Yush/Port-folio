import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
  type RefObject,
} from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import {
  motion,
  AnimatePresence,
  useScroll,
  useSpring,
  type Variants,
} from "framer-motion";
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

/** One easing curve and one set of timings, so the drawer and header move as a single object */
const EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];
const OPEN_DURATION = 0.72;
const CLOSE_DURATION = 0.5;

const listVariants: Variants = {
  closed: { transition: { staggerChildren: 0.025, staggerDirection: -1 } },
  open: { transition: { delayChildren: 0.14, staggerChildren: 0.055 } },
};

const rowVariants: Variants = {
  closed: { y: "115%", rotate: 4, transition: { duration: 0.3, ease: EASE } },
  open: { y: "0%", rotate: 0, transition: { duration: 0.85, ease: EASE } },
};

const FOCUS_RING =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-current";

/** Swaps an icon or short label with a vertical roll whenever `id` changes */
function Swap({ id, reducedMotion, children }: { id: string; reducedMotion: boolean; children: ReactNode }) {
  return (
    <span className="relative inline-flex overflow-hidden">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={id}
          className="inline-flex"
          initial={reducedMotion ? false : { y: "110%" }}
          animate={{ y: "0%" }}
          exit={reducedMotion ? { opacity: 0, transition: { duration: 0 } } : { y: "-110%" }}
          transition={{ duration: reducedMotion ? 0 : 0.35, ease: EASE }}
        >
          {children}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

function DrawerUtilityControls({
  soundEnabled,
  isDark,
  reducedMotion,
  onResumeClick,
  onToggleSound,
  onToggleTheme,
}: {
  soundEnabled: boolean;
  isDark: boolean;
  reducedMotion: boolean;
  onResumeClick: () => void;
  onToggleSound: () => void;
  onToggleTheme: () => void;
}) {
  const btnCls = cn(
    "inline-flex h-11 items-center gap-1.5 rounded-[2.5px] bg-transparent px-3 font-sans text-xs font-semibold text-[#e9e2d5] shadow-[inset_0_0_0_1px_rgba(242,237,228,0.22)] transition-[background-color,box-shadow,transform] duration-300 hover:bg-[#f2ede4]/10 hover:shadow-[inset_0_0_0_1px_rgba(242,237,228,0.5)] active:scale-[0.96] sm:h-[34px]",
    FOCUS_RING,
  );

  return (
    <>
      <Link to="/resume" onClick={onResumeClick} aria-label="View Resume" className={btnCls}>
        <span>Resume</span>
      </Link>

      <button
        type="button"
        onClick={onToggleSound}
        aria-label={soundEnabled ? "Mute sound effects" : "Enable sound effects"}
        title={soundEnabled ? "Sound on" : "Sound off"}
        className={btnCls}
      >
        <Swap id={soundEnabled ? "on" : "off"} reducedMotion={reducedMotion}>
          {soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5 opacity-60" />}
        </Swap>
        <span className="min-w-[3.2em] text-left">{soundEnabled ? "SFX" : "Muted"}</span>
      </button>

      <button
        type="button"
        onClick={onToggleTheme}
        aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
        title={isDark ? "Light theme" : "Dark theme"}
        className={btnCls}
      >
        <Swap id={isDark ? "sun" : "moon"} reducedMotion={reducedMotion}>
          {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
        </Swap>
        <span className="min-w-[2.6em] text-left">{isDark ? "Light" : "Dark"}</span>
      </button>
    </>
  );
}

/**
 * Drawer navigation. A single asterisk marks the current page, then travels
 * (and spins) to whichever link is hovered or keyboard-focused.
 */
function DrawerNav({
  activeIndex,
  reducedMotion,
  firstLinkRef,
  onNavClick,
  onRouteClick,
}: {
  activeIndex: number;
  reducedMotion: boolean;
  firstLinkRef: RefObject<HTMLAnchorElement | null>;
  onNavClick: (e: MouseEvent<HTMLAnchorElement>, href: string) => void;
  onRouteClick: () => void;
}) {
  const [pointed, setPointed] = useState<number | null>(null);
  const [markerY, setMarkerY] = useState<number | null>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const markedIndex = pointed ?? activeIndex;

  // Measure the marked row; re-measure when fonts load or the viewport changes
  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const measure = () => {
      const row = list.children[markedIndex] as HTMLElement | undefined;
      setMarkerY(row ? row.offsetTop + row.offsetHeight / 2 : null);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(list);
    return () => observer.disconnect();
  }, [markedIndex]);

  return (
    <nav aria-label="Primary" className="site-menu-nav">
      <div className="relative">
        {markerY !== null && (
          <motion.span
            aria-hidden="true"
            className="pointer-events-none absolute left-0 top-0 block h-0 w-[0.6em]"
            initial={{ opacity: 0, y: markerY, rotate: -135 }}
            animate={{ opacity: 1, y: markerY, rotate: markedIndex * 135 }}
            transition={
              reducedMotion
                ? { duration: 0 }
                : { type: "spring", stiffness: 260, damping: 28, opacity: { delay: 0.3, duration: 0.3 } }
            }
          >
            <AsteriskMark className="block h-[0.6em] w-[0.6em] -translate-y-1/2" />
          </motion.span>
        )}

        <motion.ul
          ref={listRef}
          className="flex flex-col"
          variants={listVariants}
          initial={reducedMotion ? false : "closed"}
          animate="open"
          exit={reducedMotion ? undefined : "closed"}
          onMouseLeave={() => setPointed(null)}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) setPointed(null);
          }}
        >
          {navItems.map((item, idx) => {
            const isRouterLink = item.href.startsWith("/");
            const linkProps = {
              ref: idx === 0 ? firstLinkRef : undefined,
              "aria-current": idx === activeIndex ? ("page" as const) : undefined,
              "data-marked": idx === markedIndex,
              className: "site-menu-link block py-0.5 pr-[0.9em]",
              onFocus: (e: { currentTarget: HTMLAnchorElement }) => {
                // Ignore the programmatic focus that follows a mouse click on "Menu"
                if (e.currentTarget.matches(":focus-visible")) setPointed(idx);
              },
            };
            const label = <span className="site-menu-label">{item.label}</span>;

            return (
              <li
                key={item.href}
                className="overflow-hidden"
              >
                {/* Hover area hugs the text, so a resting cursor doesn't select a row */}
                <motion.div
                  className="w-fit origin-bottom-left"
                  variants={rowVariants}
                  onMouseEnter={() => {
                    setPointed(idx);
                    playHoverTick(idx);
                  }}
                >
                  {isRouterLink ? (
                    <Link {...linkProps} to={item.href} viewTransition onClick={onRouteClick}>
                      {label}
                    </Link>
                  ) : (
                    <a {...linkProps} href={item.href} onClick={(e) => onNavClick(e, item.href)}>
                      {label}
                    </a>
                  )}
                </motion.div>
              </li>
            );
          })}
        </motion.ul>
      </div>
    </nav>
  );
}

const MENU_CSS = `
.site-menu-nav {
  font-size: clamp(2.1rem, min(10vw, 6.5vh), 3.25rem);
}
@media (min-width: 640px) {
  .site-menu-nav { font-size: clamp(2rem, min(4vw, 7.5vh), 3.75rem); }
}
.site-menu-link {
  color: #f2ede4;
  font-weight: 580;
  line-height: 1.14;
  letter-spacing: -0.025em;
  outline: none;
  transition: color 0.3s ease;
}
.site-menu-nav:has(.site-menu-link:hover, .site-menu-link:focus-visible) .site-menu-link:not(:hover, :focus-visible) {
  color: rgba(242, 237, 228, 0.38);
}
.site-menu-label {
  display: inline-block;
  transition: transform 0.5s cubic-bezier(0.22, 1, 0.36, 1);
}
.site-menu-link[data-marked="true"] .site-menu-label {
  transform: translateX(0.9em);
}
.site-menu-link:focus-visible {
  text-decoration: underline;
  text-underline-offset: 0.12em;
  text-decoration-thickness: 0.06em;
}
.roll {
  display: inline-grid;
  overflow: hidden;
}
.roll > span {
  grid-area: 1 / 1;
  transition: transform 0.45s cubic-bezier(0.22, 1, 0.36, 1);
}
.roll > span + span { transform: translateY(105%); }
.roll-host:hover .roll > span,
.roll-host:focus-visible .roll > span { transform: translateY(-105%); }
.roll-host:hover .roll > span + span,
.roll-host:focus-visible .roll > span + span { transform: translateY(0); }
@media (prefers-reduced-motion: reduce) {
  .site-menu-label,
  .site-menu-link,
  .roll > span {
    transition: none !important;
  }
}
`;

export function Header() {
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [talkHovered, setTalkHovered] = useState(false);
  const [drawerOffset, setDrawerOffset] = useState(0);
  const [scrollHidden, setScrollHidden] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(isSoundFxEnabled);
  const { theme, toggleTheme } = useTheme();
  const reducedMotion = usePrefersReducedMotion();
  const talkMagnetic = useMagnetic<HTMLAnchorElement>(0.18, reducedMotion);
  const firstLinkRef = useRef<HTMLAnchorElement>(null);
  const menuBtnRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLElement>(null);
  const pendingScrollRef = useRef<string | null>(null);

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

  // Direction-aware header visibility with hysteresis (prevents flickering during Lenis smooth scroll)
  useEffect(() => {
    let lastY = window.scrollY;
    let deltaAccum = 0;
    let rafId = 0;

    const update = () => {
      rafId = 0;
      const y = window.scrollY;
      const dy = y - lastY;
      lastY = y;

      if (y < 96) {
        deltaAccum = 0;
        setScrollHidden((prev) => (prev ? false : prev));
        return;
      }

      // Reset accumulator on direction reversal so small jitters never toggle state
      if ((dy > 0 && deltaAccum < 0) || (dy < 0 && deltaAccum > 0)) {
        deltaAccum = 0;
      }
      deltaAccum += dy;

      if (y > 120 && deltaAccum > 24) {
        setScrollHidden((prev) => (prev ? prev : true));
      } else if (deltaAccum < -12) {
        setScrollHidden((prev) => (prev ? false : prev));
      }
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(update);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
    };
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
    // Let Cmd/Ctrl/Shift-click open a new tab or window as usual
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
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
    // While the drawer is open, scrolling is locked: scroll after it unlocks
    if (open) pendingScrollRef.current = href;
    else scrollToSection(href);
  };

  useEffect(() => {
    if (!open) {
      document.body.style.overflow = "";
      startSmoothScroll();
      return;
    }

    stopSmoothScroll();
    const prevFocus = document.activeElement as HTMLElement | null;
    document.body.style.overflow = "hidden";
    const rafId = requestAnimationFrame(() =>
      firstLinkRef.current?.focus({ preventScroll: true }),
    );

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        return;
      }
      if (e.key === "Tab" && drawerRef.current) {
        const inDrawer = Array.from(
          drawerRef.current.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled]):not([tabindex="-1"])',
          ),
        ).filter((el) => el.offsetParent !== null);
        // The visible Close button lives in the header, so it joins the loop
        const focusables = menuBtnRef.current ? [menuBtnRef.current, ...inDrawer] : inDrawer;
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      cancelAnimationFrame(rafId);
      document.body.style.overflow = "";
      startSmoothScroll();
      window.removeEventListener("keydown", handleKeyDown);
      if (prevFocus && document.contains(prevFocus)) {
        prevFocus.focus({ preventScroll: true });
      } else {
        menuBtnRef.current?.focus({ preventScroll: true });
      }
    };
  }, [open]);

  // Declared after the scroll-lock effect so it runs once scrolling is restored
  useEffect(() => {
    const href = pendingScrollRef.current;
    if (open || !href) return;
    pendingScrollRef.current = null;
    scrollToSection(href);
  }, [open]);

  const isDark = theme === "dark";

  const headerHidden = scrollHidden && !open;

  const handleLinkClick = () => {
    playClick();
    closeMenu();
  };

  const activeIndex = navItems.findIndex((item) => {
    if (item.href === "/") return location.pathname === "/" && !effectiveActiveHref;
    if (item.href.startsWith("/")) return location.pathname === item.href;
    return location.pathname === "/" && effectiveActiveHref === item.href;
  });

  // On phones the drawer covers the whole screen, so header buttons sit on dark ink
  const onDarkPanel = open && drawerOffset === 0;

  return (
    <>
      <style>{MENU_CSS}</style>

      {/* Scroll progress hairline: stays visible while the header is tucked away */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none fixed top-0 left-0 right-0 z-50 h-[2px] origin-left bg-[var(--ink)] opacity-85"
        style={{ scaleX: reducedMotion ? scrollYProgress : scaleX }}
      />

      <header onFocusCapture={() => setScrollHidden(false)} className="pointer-events-none">
        {/* Top-left: asterisk mark with mix-blend-difference */}
        <Link
          to="/"
          onClick={(e) => {
            playClick();
            if (location.pathname === "/") {
              e.preventDefault();
              scrollToSection("#hero");
            }
          }}
          aria-label="Ayush Portfolio Home"
          className={cn(
            "group fixed top-0 left-0 z-50 block px-[var(--site-margin)] pt-[var(--site-margin)] text-white mix-blend-difference transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
            FOCUS_RING,
            headerHidden ? "pointer-events-none -translate-y-4 opacity-0" : "pointer-events-auto translate-y-0 opacity-100",
          )}
        >
          <AsteriskMark className="mt-1 h-8 w-7 transition-transform duration-[700ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:rotate-[135deg] motion-reduce:transition-none sm:mt-0 sm:h-10 sm:w-[35px]" />
        </Link>

        {/* Top-right: CTA + Menu/Close, riding alongside the drawer on desktop */}
        <motion.div
          initial={false}
          animate={{
            x: open ? drawerOffset : 0,
            y: headerHidden ? -16 : 0,
            opacity: headerHidden ? 0 : 1,
          }}
          transition={
            reducedMotion
              ? { duration: 0 }
              : { duration: open ? OPEN_DURATION : CLOSE_DURATION, ease: EASE }
          }
          className={cn(
            "fixed top-0 right-0 z-[60] box-content flex h-10 items-center gap-2 pr-[var(--site-margin)] pt-[var(--site-margin)] will-change-transform",
            headerHidden ? "pointer-events-none" : "pointer-events-auto",
          )}
        >
          <a
            ref={talkMagnetic.ref}
            onMouseMove={talkMagnetic.onMouseMove}
            onMouseEnter={() => setTalkHovered(true)}
            onMouseLeave={() => {
              talkMagnetic.onMouseLeave();
              setTalkHovered(false);
            }}
            onFocus={() => setTalkHovered(true)}
            onBlur={() => setTalkHovered(false)}
            href="/#contact"
            onClick={(e) => handleNavClick(e, "#contact")}
            className={cn(
              "roll-host inline-flex items-center gap-2 rounded-[2.5px] py-[7px] pl-[10px] pr-[14px] font-sans text-[clamp(0.9375rem,0.91rem+0.14vw,1.125rem)] font-semibold leading-[1.25] transition-colors duration-300 will-change-transform",
              FOCUS_RING,
              onDarkPanel
                ? "bg-[#f2ede4] text-[#252525]"
                : "bg-[var(--ink)] text-[var(--surface)] hover:bg-[var(--accent-hover)]",
            )}
          >
            <CtaAsteriskIcon hovered={talkHovered} />
            <span className="roll">
              <span>Talk to Ayush</span>
              <span aria-hidden="true">Talk to Ayush</span>
            </span>
          </a>

          <button
            ref={menuBtnRef}
            type="button"
            onClick={() => {
              playClick();
              setOpen((v) => !v);
            }}
            aria-expanded={open}
            aria-controls="site-menu-drawer"
            aria-label={open ? "Close navigation menu" : "Open navigation menu"}
            className={cn(
              "group inline-flex min-w-[96px] items-center justify-center gap-2 rounded-[2.5px] bg-[var(--page)] px-[12px] py-[7px] font-sans text-[clamp(0.9375rem,0.91rem+0.14vw,1.125rem)] font-semibold leading-[1.25] text-[var(--ink)] shadow-[inset_0_0_0_1px_rgba(37,37,37,0.2)] transition-[background-color,transform] duration-200 hover:bg-[var(--surface)] active:scale-[0.96] dark:shadow-[inset_0_0_0_1px_rgba(242,237,228,0.24)]",
              FOCUS_RING,
            )}
          >
            {/* Two bars that fold into a cross */}
            <span aria-hidden="true" className="relative block h-[9px] w-[14px]">
              {[-1, 1].map((side) => (
                <motion.span
                  key={side}
                  className="absolute left-0 top-[3.75px] block h-[1.5px] w-full bg-current"
                  initial={false}
                  animate={{ y: open ? 0 : side * 3, rotate: open ? side * 45 : 0 }}
                  transition={{ duration: reducedMotion ? 0 : 0.45, ease: EASE }}
                />
              ))}
            </span>
            <Swap id={open ? "close" : "menu"} reducedMotion={reducedMotion}>
              {open ? "Close" : "Menu"}
            </Swap>
          </button>
        </motion.div>
      </header>

      {/* Slide-over drawer */}
      <AnimatePresence>
        {open && (
          <div className="fixed inset-0 z-50 flex justify-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reducedMotion ? 0 : CLOSE_DURATION, ease: EASE }}
              onClick={closeMenu}
              className="fixed inset-0 bg-black/40 backdrop-blur-[6px]"
              aria-hidden="true"
            />

            <motion.aside
              ref={drawerRef}
              id="site-menu-drawer"
              role="dialog"
              aria-label="Site menu"
              data-lenis-prevent
              initial={reducedMotion ? { opacity: 0 } : { x: "100%" }}
              animate={
                reducedMotion
                  ? { opacity: 1 }
                  : { x: 0, transition: { duration: OPEN_DURATION, ease: EASE } }
              }
              exit={
                reducedMotion
                  ? { opacity: 0, transition: { duration: 0 } }
                  : { x: "100%", transition: { duration: CLOSE_DURATION, ease: EASE } }
              }
              className="relative z-10 flex h-dvh w-full flex-col justify-between gap-10 overflow-y-auto overscroll-contain bg-[#252525] p-[var(--site-margin)] pb-[max(var(--site-margin),env(safe-area-inset-bottom))] font-display text-[#f2ede4] max-sm:pt-[calc(var(--site-margin)+4.25rem)] sm:w-[clamp(24rem,40vw,48rem)]"
            >
              {/* Screen-reader close control inside the dialog */}
              <button type="button" tabIndex={-1} onClick={closeMenu} className="sr-only">
                Close menu
              </button>

              <DrawerNav
                activeIndex={activeIndex}
                reducedMotion={reducedMotion}
                firstLinkRef={firstLinkRef}
                onNavClick={handleNavClick}
                onRouteClick={handleLinkClick}
              />

              <motion.div
                initial={reducedMotion ? false : { opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={
                  reducedMotion ? { duration: 0 } : { duration: 0.6, delay: 0.36, ease: EASE }
                }
                className="flex flex-col gap-5 font-sans text-[clamp(0.9375rem,0.91rem+0.14vw,1.125rem)] font-medium"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <DrawerUtilityControls
                    soundEnabled={soundEnabled}
                    isDark={isDark}
                    reducedMotion={reducedMotion}
                    onResumeClick={handleLinkClick}
                    onToggleSound={() => setSoundEnabled(toggleSoundFx())}
                    onToggleTheme={() => {
                      playSwitch();
                      toggleTheme();
                    }}
                  />
                </div>

                <div className="flex flex-col gap-3 border-t border-[#f2ede4]/15 pt-5 lg:flex-row lg:flex-wrap lg:items-end lg:justify-between">
                  <a
                    href={`mailto:${personalInfo.email}`}
                    onClick={() => playClick()}
                    className={cn("break-all underline-offset-4 hover:underline", FOCUS_RING)}
                  >
                    {personalInfo.email}
                  </a>

                  <ul className="flex items-center gap-6">
                    {[
                      { label: "LinkedIn", href: personalInfo.linkedin },
                      { label: "GitHub", href: personalInfo.github },
                    ].map((social) => (
                      <li key={social.label}>
                        <a
                          href={social.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => playClick()}
                          className={cn("roll-host inline-block", FOCUS_RING)}
                        >
                          <span className="roll">
                            <span>{social.label}</span>
                            <span aria-hidden="true">{social.label}</span>
                          </span>
                        </a>
                      </li>
                    ))}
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