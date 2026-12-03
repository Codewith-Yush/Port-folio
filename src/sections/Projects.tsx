import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  startTransition,
  type RefObject,
} from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  motion,
  AnimatePresence,
  animate,
  useInView,
  useMotionValue,
  useScroll,
  useSpring,
  type MotionValue,
} from "framer-motion";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { ArrowUpRight, ArrowRight, ChevronLeft, ChevronRight, X } from "lucide-react";
import { cn } from "../utils/cn";
import { projects, type Project } from "../data/portfolio";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion";
import { stopSmoothScroll, startSmoothScroll } from "../hooks/useSmoothScroll";
import { LiveAnalyticsPreview } from "../components/LiveAnalyticsPreview";
import { playTab, playClick } from "../utils/soundEffects";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/* ========================================================================== */
/*  Tokens & Helpers                                                          */
/* ========================================================================== */

type FilterCategory = "all" | "web" | "data" | "design";
type Category = Exclude<FilterCategory, "all">;

const EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

const FILTERS: { key: FilterCategory; label: string }[] = [
  { key: "all", label: "All" },
  { key: "web", label: "Web" },
  { key: "data", label: "Data & ML" },
  { key: "design", label: "Design" },
];

const CATEGORY_LABEL: Record<Category, string> = {
  web: "Web system",
  data: "Data & ML",
  design: "Brand identity",
};

const GithubIcon = ({ className = "h-4 w-4" }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={cn("fill-current", className)} aria-hidden="true">
    <path d="M12 2C6.477 2 2 6.477 2 12c0 4.418 2.865 8.166 6.839 9.489.5.092.682-.217.682-.482 0-.237-.008-.868-.013-1.703-2.782.604-3.369-1.34-3.369-1.34-.454-1.154-1.11-1.462-1.11-1.462-.908-.62.069-.608.069-.608 1.003.07 1.531 1.03 1.531 1.03.892 1.529 2.341 1.087 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.11-4.555-4.943 0-1.091.39-1.984 1.029-2.683-.103-.253-.446-1.27.098-2.647 0 0 .84-.269 2.75 1.025A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.294 2.747-1.025 2.747-1.025.546 1.377.202 2.394.1 2.647.64.699 1.028 1.592 1.028 2.683 0 3.842-2.339 4.687-4.566 4.933.359.309.678.919.678 1.852 0 1.336-.012 2.415-.012 2.741 0 .267.18.578.688.48C19.138 20.163 22 16.418 22 12c0-5.523-4.477-10-10-10z" />
  </svg>
);

const isDesignProject = (p: Project) =>
  p.category === "design" ||
  Boolean(p.galleryLink) ||
  p.stack.includes("Canva") ||
  p.stack.includes("Brand Systems");

const isDataProject = (p: Project) =>
  p.category === "data" ||
  p.stack.includes("Power BI") ||
  p.stack.includes("Python") ||
  p.stack.includes("Data Science");

const isWebProject = (p: Project) =>
  p.category === "web" || (!isDesignProject(p) && !isDataProject(p));

const getCategory = (p: Project): Category =>
  isDesignProject(p) ? "design" : isDataProject(p) ? "data" : "web";

const matches = (p: Project, key: FilterCategory) =>
  key === "web"
    ? isWebProject(p)
    : key === "data"
      ? isDataProject(p)
      : key === "design"
        ? isDesignProject(p)
        : true;

const pad = (n: number) => String(n).padStart(2, "0");

function jumpMotionValue(mv: MotionValue<number>, value: number) {
  const withJump = mv as MotionValue<number> & { jump?: (v: number) => void };
  if (typeof withJump.jump === "function") withJump.jump(value);
  else mv.set(value);
}

function useFinePointerDesktop() {
  const [desktop, setDesktop] = useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia("(hover: hover) and (pointer: fine)").matches
      : false,
  );
  useEffect(() => {
    const mq = window.matchMedia("(hover: hover) and (pointer: fine)");
    const on = () => setDesktop(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return desktop;
}

/* ------------------------------ Metric parsing ---------------------------- */
function parseMetric(value: string) {
  const m = value.match(/^([^\d]*)(\d[\d,]*(?:\.\d+)?)(.*)$/);
  if (!m) return null;
  const target = parseFloat(m[2].replace(/,/g, ""));
  if (!Number.isFinite(target)) return null;
  return {
    prefix: m[1],
    suffix: m[3],
    target,
    decimals: (m[2].split(".")[1] || "").length,
    hasComma: m[2].includes(","),
  };
}

type Parsed = NonNullable<ReturnType<typeof parseMetric>>;
const fmt = (p: Parsed, v: number) =>
  p.hasComma
    ? v.toLocaleString("en-US", {
        minimumFractionDigits: p.decimals,
        maximumFractionDigits: p.decimals,
      })
    : v.toFixed(p.decimals);

function CountUp({
  value,
  disabled,
  rootRef,
  immediate = false,
}: {
  value: string;
  disabled?: boolean;
  rootRef?: RefObject<Element | null>;
  immediate?: boolean;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { root: rootRef, once: true, amount: "some" });
  const parsed = useMemo(() => parseMetric(value), [value]);
  const active = immediate || inView;

  useEffect(() => {
    if (disabled || !active || !parsed) return;
    const controls = animate(0, parsed.target, {
      duration: 0.9,
      delay: immediate ? 0.2 : 0,
      ease: EASE,
      onUpdate: (v) => {
        if (ref.current) ref.current.textContent = `${parsed.prefix}${fmt(parsed, v)}${parsed.suffix}`;
      },
      onComplete: () => {
        if (ref.current) ref.current.textContent = value;
      },
    });
    return () => controls.stop();
  }, [active, disabled, parsed, value, immediate]);

  const initial = !disabled && parsed ? `${parsed.prefix}${fmt(parsed, 0)}${parsed.suffix}` : value;
  return <span ref={ref}>{initial}</span>;
}

function ProjectPicture({
  src,
  alt,
  eager = false,
  className,
}: {
  src: string;
  alt: string;
  eager?: boolean;
  className?: string;
}) {
  const isWebp = /\.webp$/i.test(src);
  return (
    <picture className="block h-full w-full">
      {isWebp && (
        <>
          <source srcSet={src.replace(/\.webp$/i, ".avif")} type="image/avif" />
          <source srcSet={src} type="image/webp" />
        </>
      )}
      <img
        src={src}
        alt={alt}
        width={1500}
        height={1000}
        loading={eager ? "eager" : "lazy"}
        fetchPriority={eager ? "high" : "auto"}
        decoding="async"
        draggable={false}
        className={className}
      />
    </picture>
  );
}

/* ========================================================================== */
/*  Proof Strip Marquee (exact jeppesen.dev pill ticker inside slide)         */
/* ========================================================================== */

function ProofStrip({
  project,
  paused,
  reduced,
}: {
  project: Project;
  paused: boolean;
  reduced: boolean;
}) {
  const items = useMemo(() => {
    const base: Array<{ value: string; label: string }> = [
      ...project.metrics.map((m) => ({ value: m.value, label: m.label })),
      { value: project.year, label: project.role },
      { value: project.stack.slice(0, 2).join(" · "), label: CATEGORY_LABEL[getCategory(project)] },
    ];
    return base;
  }, [project]);

  return (
    <div
      data-paused={paused ? "true" : "false"}
      className="proof-strip-root mt-auto min-w-0 overflow-hidden pt-5 sm:pt-8"
    >
      <ul
        className={cn(
          "flex",
          reduced ? "flex-wrap gap-2" : "proof-strip-track",
        )}
      >
        {(reduced ? items : [...items, ...items]).map((item, idx) => {
          const isClone = !reduced && idx >= items.length;
          return (
            <li
              key={`${item.label}-${idx}`}
              aria-hidden={isClone ? "true" : undefined}
              className={cn(
                "flex shrink-0 items-center gap-3.5 rounded-[4px] bg-[var(--page)] p-1.5 pr-5",
                !reduced && "mr-[var(--gutter)]",
              )}
            >
              <span className="flex items-center whitespace-nowrap rounded-[4px] bg-[var(--muted)] px-2.5 py-1.5 font-display text-[clamp(0.8125rem,0.78rem+0.12vw,1rem)] font-[580] leading-[1.15] text-[var(--page)] tabular-nums">
                {item.value}
              </span>
              <span className="whitespace-nowrap font-sans text-[clamp(0.9375rem,0.91rem+0.14vw,1.125rem)] font-semibold leading-[1.25] text-[var(--ink)]">
                {item.label}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/* ========================================================================== */
/*  Featured Slide Card (12-col jeppesen.dev layout + layered reveal)         */
/* ========================================================================== */

function FeaturedSlideCard({
  project,
  index,
  isCurrent,
  isHiddenSlide,
  isSectionVisible,
  slideDirection,
  hasRevealedSection,
  reduced,
  onOpen,
  isDragClick,
}: {
  project: Project;
  index: number;
  isCurrent: boolean;
  isHiddenSlide: boolean;
  isSectionVisible: boolean;
  slideDirection: number;
  hasRevealedSection: boolean;
  reduced: boolean;
  onOpen: (i: number) => void;
  isDragClick: () => boolean;
}) {
  const liveHref = project.galleryLink ?? project.link;
  const mediaRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const foregroundRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  // Pause active slide video when the Projects section is outside viewport or tab is hidden
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (isCurrent && isSectionVisible && !reduced) {
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  }, [isCurrent, isSectionVisible, reduced]);

  // Animate foreground card + optional backdrop overlay when slide becomes active
  useEffect(() => {
    const overlay = overlayRef.current;
    const fg = foregroundRef.current;
    if (!fg) return;

    if (reduced) {
      if (overlay) gsap.set(overlay, { opacity: 0.52 });
      gsap.set(fg, { x: 0, y: 0, opacity: 1 });
      return;
    }

    if (!hasRevealedSection) {
      if (overlay) gsap.set(overlay, { opacity: 0 });
      gsap.set(fg, { yPercent: 110, xPercent: 0, opacity: 0 });
      return;
    }

    if (isCurrent) {
      gsap.killTweensOf(overlay ? [overlay, fg] : [fg]);
      if (overlay) {
        gsap.fromTo(
          overlay,
          { opacity: 0.15 },
          { opacity: 0.55, duration: 0.5, ease: "power2.out" },
        );
      }

      if (slideDirection === 0) {
        gsap.fromTo(
          fg,
          { yPercent: 110, xPercent: 0, opacity: 1 },
          { yPercent: 0, xPercent: 0, opacity: 1, duration: 0.72, delay: 0.18, ease: "power3.out", force3D: true },
        );
      } else {
        gsap.fromTo(
          fg,
          { xPercent: slideDirection * 42, yPercent: 0, opacity: 0.3 },
          { xPercent: 0, yPercent: 0, opacity: 1, duration: 0.65, delay: 0.1, ease: "power3.out", force3D: true },
        );
      }
    }
  }, [isCurrent, hasRevealedSection, slideDirection, reduced]);

  const hasVideo = Boolean(project.video);

  return (
    <div
      aria-hidden={isHiddenSlide ? "true" : "false"}
      className="box-border w-full min-w-0 shrink-0 rounded-[4px] bg-[color-mix(in_oklab,var(--ink)_5%,transparent)] p-4 md:p-10"
    >
      <div className="mx-auto grid max-w-none grid-cols-12 gap-[var(--gutter)]">
        {/* Left: Full-bleed video container when video exists; layered 3:2 frame for still-image projects */}
        <div
          ref={mediaRef}
          role="button"
          tabIndex={isHiddenSlide ? -1 : 0}
          data-cursor="hide"
          onClick={() => {
            if (isDragClick()) return;
            onOpen(index);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onOpen(index);
            }
          }}
          aria-label={`Open case study: ${project.title}`}
          className="group relative col-span-12 aspect-[3/2] cursor-pointer overflow-hidden rounded-[4px] bg-[#121214] outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] md:col-span-7"
        >
          {!hasVideo && (
            <>
              {/* Base atmospheric backdrop */}
              <div className="h-full w-full scale-[1.04] transition-transform duration-700 ease-out group-hover:scale-[1.07]">
                <ProjectPicture
                  src={project.image}
                  alt=""
                  eager={index < 2}
                  className="h-full w-full object-cover object-center blur-[2px] brightness-[0.82]"
                />
              </div>

              {/* Darkening scrim */}
              <div
                ref={overlayRef}
                className="pointer-events-none absolute inset-0 bg-black opacity-50"
              />
            </>
          )}

          {/* Foreground showcase: full-screen bleed for video projects, framed 75% card for stills */}
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div
              ref={foregroundRef}
              className={
                hasVideo
                  ? "flex h-full w-full items-center justify-center overflow-hidden rounded-[4px] bg-[#121214] will-change-transform"
                  : "flex h-[84%] w-[88%] items-center justify-center overflow-hidden rounded-[4px] border border-white/15 bg-[#121214] shadow-[0_24px_60px_-14px_rgba(0,0,0,0.6)] will-change-transform md:h-3/4 md:w-3/4"
              }
            >
              {project.video && isCurrent ? (
                <video
                  ref={videoRef}
                  src={project.video}
                  poster={project.image}
                  preload="auto"
                  autoPlay={!reduced}
                  loop
                  muted
                  playsInline
                  disablePictureInPicture
                  controls={reduced}
                  className="h-full w-full bg-[#121214] object-cover object-center"
                />
              ) : hasVideo ? (
                <div className="h-full w-full bg-[#121214]" aria-hidden="true" />
              ) : project.slug === "pulse-analytics" ? (
                <LiveAnalyticsPreview />
              ) : (
                <ProjectPicture
                  src={project.image}
                  alt={project.title}
                  eager={index < 2}
                  className="h-full w-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                />
              )}
            </div>
          </div>
        </div>

        {/* Right: Editorial Details + Proof Strip */}
        <div className="col-span-12 flex min-w-0 flex-col pt-3 md:col-span-5 md:pt-0">
          {/* Header Row: Title + Live site button */}
          <div className="mb-4 flex items-start justify-between gap-3 md:mb-8">
            <h3 className="min-w-0 font-sans text-[clamp(1.375rem,1.08rem+1.1vw,2.15rem)] font-semibold uppercase leading-[1.12] tracking-[-0.01em] text-[var(--ink)]">
              {project.title}
            </h3>

            <div className="flex shrink-0 items-center gap-1.5">
              {project.galleryLink ? (
                <Link
                  to={project.galleryLink}
                  tabIndex={isHiddenSlide ? -1 : undefined}
                  data-live-link="true"
                  onClick={() => playClick()}
                  className="inline-flex shrink-0 items-center rounded-[2.5px] bg-[var(--page)] px-3 py-[7px] font-sans text-[clamp(0.9375rem,0.91rem+0.14vw,1.125rem)] font-semibold leading-[1.25] text-[var(--ink)] shadow-[inset_0_0_0_1px_rgba(37,37,37,0.2)] transition-colors duration-200 hover:bg-[var(--surface)] dark:shadow-[inset_0_0_0_1px_rgba(242,237,228,0.22)]"
                >
                  Open gallery
                </Link>
              ) : liveHref ? (
                <a
                  href={liveHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  tabIndex={isHiddenSlide ? -1 : undefined}
                  data-live-link="true"
                  onClick={() => playClick()}
                  className="inline-flex shrink-0 items-center rounded-[2.5px] bg-[var(--page)] px-3 py-[7px] font-sans text-[clamp(0.9375rem,0.91rem+0.14vw,1.125rem)] font-semibold leading-[1.25] text-[var(--ink)] shadow-[inset_0_0_0_1px_rgba(37,37,37,0.2)] transition-colors duration-200 hover:bg-[var(--surface)] dark:shadow-[inset_0_0_0_1px_rgba(242,237,228,0.22)]"
                >
                  Live site
                </a>
              ) : null}
            </div>
          </div>

          {/* Two Editorial Paragraphs */}
          <div className="flex max-w-[680px] flex-col gap-4 font-sans text-[clamp(1rem,0.96rem+0.18vw,1.25rem)] font-medium leading-[1.35] text-[var(--muted)]">
            <p>{project.description}</p>
            <p>{project.impact}</p>
          </div>

          {/* Secondary actions: Read case study & GitHub */}
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              tabIndex={isHiddenSlide ? -1 : undefined}
              data-live-link="true"
              onClick={() => onOpen(index)}
              className="group/cs inline-flex items-center gap-1.5 font-sans text-sm font-semibold text-[var(--ink)] underline decoration-[var(--line)] underline-offset-4 transition-colors hover:decoration-[var(--ink)]"
            >
              <span>Read case study</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover/cs:translate-x-0.5" />
            </button>

            {project.github && (
              <a
                href={project.github}
                target="_blank"
                rel="noopener noreferrer"
                tabIndex={isHiddenSlide ? -1 : undefined}
                data-live-link="true"
                onClick={() => playClick()}
                aria-label={`${project.title} on GitHub`}
                className="inline-flex items-center gap-1.5 font-sans text-sm font-medium text-[var(--muted)] transition-colors hover:text-[var(--ink)]"
              >
                <GithubIcon className="h-3.5 w-3.5" />
                <span>Source</span>
              </a>
            )}
          </div>

          {/* Bottom Proof Strip Marquee */}
          <ProofStrip
            project={project}
            paused={isHiddenSlide || !isCurrent || !isSectionVisible}
            reduced={reduced}
          />
        </div>
      </div>
    </div>
  );
}

/* ========================================================================== */
/*  Infinite Drag Slider + Circular `<- Drag ->` Cursor Follower              */
/* ========================================================================== */

function FeaturedWorkSlider({
  list,
  desktop,
  reduced,
  onOpen,
}: {
  list: Project[];
  desktop: boolean;
  reduced: boolean;
  onOpen: (i: number) => void;
}) {
  const sectionBodyRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const cursorRef = useRef<HTMLDivElement>(null);

  const [active, setActive] = useState(0);
  const [slideDir, setSlideDir] = useState(0);
  const [hasRevealed, setHasRevealed] = useState(reduced);
  const [isVisible, setIsVisible] = useState(true);
  const activeRef = useRef(0);
  activeRef.current = active;

  // Pause offscreen slider videos & proof strip animations when scrolled out of view or tab hidden
  useEffect(() => {
    const el = sectionBodyRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    let intersecting = true;
    const sync = () => setIsVisible(intersecting && !document.hidden);
    const io = new IntersectionObserver(
      ([entry]) => {
        intersecting = entry.isIntersecting;
        sync();
      },
      { threshold: 0.05 },
    );
    io.observe(el);
    document.addEventListener("visibilitychange", sync);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);

  const dragState = useRef({
    x: 0,
    startClientX: 0,
    startTrackX: 0,
    dragging: false,
    moved: false,
    step: 0,
    cycle: 0,
  });

  const isMulti = list.length > 1;
  const renderedSlides = useMemo(
    () => (isMulti ? [...list, ...list, ...list] : list),
    [list, isMulti],
  );

  const applyTrackTransform = useCallback(
    (rawX: number) => {
      const track = trackRef.current;
      const { cycle } = dragState.current;
      if (!track || !isMulti || cycle <= 0) return;
      const wrapped = gsap.utils.wrap(-cycle / 2, cycle / 2, rawX) - cycle;
      track.style.transform = `translate3d(${wrapped}px, 0, 0)`;
    },
    [isMulti],
  );

  // Measure viewport & gutter on mount/resize
  useEffect(() => {
    const viewport = viewportRef.current;
    const track = trackRef.current;
    if (!viewport || !track) return;

    const measure = () => {
      const w = viewport.clientWidth;
      const gap = parseFloat(window.getComputedStyle(track).columnGap || "20") || 20;
      const step = w + gap;
      const cycle = step * list.length;
      dragState.current.step = step;
      dragState.current.cycle = cycle;
      if (isMulti) {
        dragState.current.x = -activeRef.current * step;
        applyTrackTransform(dragState.current.x);
      } else {
        track.style.transform = "translate3d(0, 0, 0)";
      }
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(viewport);
    return () => ro.disconnect();
  }, [list.length, isMulti, applyTrackTransform]);

  // Initial scroll reveal trigger for slide 0 (or immediate if already in viewport after filter switch)
  useEffect(() => {
    if (reduced) {
      setHasRevealed(true);
      return;
    }
    const el = sectionBodyRef.current;
    if (!el) return;
    if (el.getBoundingClientRect().top <= window.innerHeight * 0.85) {
      setHasRevealed(true);
      return;
    }
    const st = ScrollTrigger.create({
      trigger: el,
      start: "top 72%",
      once: true,
      onEnter: () => setHasRevealed(true),
    });
    return () => st.kill();
  }, [reduced]);

  const snapToIndex = useCallback(
    (nextLogicalIdx: number, dir: number) => {
      const count = list.length;
      if (!isMulti || count <= 1) return;
      const { step } = dragState.current;
      if (step <= 0) return;

      const wrappedIdx = ((nextLogicalIdx % count) + count) % count;
      setSlideDir(dir);
      setActive(wrappedIdx);

      const targetX = -nextLogicalIdx * step;
      gsap.killTweensOf(dragState.current);
      if (reduced) {
        dragState.current.x = -wrappedIdx * step;
        applyTrackTransform(dragState.current.x);
        return;
      }

      gsap.to(dragState.current, {
        x: targetX,
        duration: 0.7,
        ease: "power3.out",
        onUpdate: () => applyTrackTransform(dragState.current.x),
        onComplete: () => {
          dragState.current.x = -wrappedIdx * step;
          applyTrackTransform(dragState.current.x);
        },
      });
    },
    [list.length, isMulti, reduced, applyTrackTransform],
  );

  // Circular <- Drag -> cursor follower (scoped to viewport pointer events to avoid global layout reads)
  useEffect(() => {
    const cursor = cursorRef.current;
    const viewport = viewportRef.current;
    if (!cursor || !viewport || !desktop || !isMulti) return;

    gsap.set(cursor, {
      xPercent: -100,
      yPercent: -50,
      scale: 0.6,
      autoAlpha: 0,
      transformOrigin: "right center",
    });

    const qx = gsap.quickTo(cursor, "x", { duration: 0.35, ease: "power3.out" });
    const qy = gsap.quickTo(cursor, "y", { duration: 0.35, ease: "power3.out" });
    let visible = false;

    const show = () => {
      if (visible) return;
      visible = true;
      gsap.to(cursor, { autoAlpha: 1, scale: 1, duration: 0.3, ease: "power3.out" });
    };

    const hide = () => {
      if (!visible) return;
      visible = false;
      gsap.to(cursor, { autoAlpha: 0, scale: 0.6, duration: 0.2, ease: "power2.out" });
    };

    const updateCursor = (e: PointerEvent) => {
      if (e.pointerType === "touch") {
        hide();
        return;
      }
      const targetEl = e.target as HTMLElement | null;
      const overInteractive = Boolean(targetEl?.closest("[data-live-link]"));

      if (!overInteractive) {
        if (!visible) {
          gsap.set(cursor, { x: e.clientX - 16, y: e.clientY });
        } else {
          qx(e.clientX - 16);
          qy(e.clientY);
        }
        show();
      } else {
        hide();
      }
    };

    const onViewportDown = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      if (visible) gsap.to(cursor, { scale: 0.85, duration: 0.2, ease: "power2.out" });
    };

    const onWindowUp = () => {
      if (visible) gsap.to(cursor, { scale: 1, duration: 0.25, ease: "power2.out" });
    };

    viewport.addEventListener("pointermove", updateCursor, { passive: true });
    viewport.addEventListener("pointerleave", hide, { passive: true });
    viewport.addEventListener("pointerdown", onViewportDown, { passive: true });
    window.addEventListener("pointerup", onWindowUp, { passive: true });
    window.addEventListener("blur", hide);

    return () => {
      viewport.removeEventListener("pointermove", updateCursor);
      viewport.removeEventListener("pointerleave", hide);
      viewport.removeEventListener("pointerdown", onViewportDown);
      window.removeEventListener("pointerup", onWindowUp);
      window.removeEventListener("blur", hide);
    };
  }, [desktop, isMulti]);

  // Pointer drag handlers on viewport
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isMulti || e.button !== 0) return;
    if ((e.target as HTMLElement).closest("a, button")) return;
    const viewport = viewportRef.current;
    if (!viewport) return;

    gsap.killTweensOf(dragState.current);
    dragState.current.dragging = true;
    dragState.current.moved = false;
    dragState.current.startClientX = e.clientX;
    dragState.current.startTrackX = dragState.current.x;
    viewport.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragState.current.dragging) return;
    const delta = e.clientX - dragState.current.startClientX;
    if (Math.abs(delta) > 6) dragState.current.moved = true;
    dragState.current.x = dragState.current.startTrackX + delta;
    applyTrackTransform(dragState.current.x);
  };

  const endDrag = (e: React.PointerEvent<HTMLDivElement>, cancelled = false) => {
    if (!dragState.current.dragging) return;
    dragState.current.dragging = false;
    const viewport = viewportRef.current;
    if (viewport?.hasPointerCapture(e.pointerId)) {
      viewport.releasePointerCapture(e.pointerId);
    }

    const delta = e.clientX - dragState.current.startClientX;
    const { step } = dragState.current;
    if (cancelled || Math.abs(delta) < 18 || step <= 0) {
      snapToIndex(active, 0);
      return;
    }

    const jumpCount = Math.max(1, Math.round(Math.abs(delta) / step));
    const dir = delta < 0 ? 1 : -1;
    playTab();
    snapToIndex(active + dir * jumpCount, dir);
  };

  const middleOffset = isMulti ? list.length : 0;

  return (
    <div
      ref={sectionBodyRef}
      role="region"
      aria-roledescription="carousel"
      aria-label="Featured projects showcase"
      className="relative"
    >
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {list[active] ? `Showing project ${active + 1} of ${list.length}: ${list[active].title}` : ""}
      </p>
      {/* Viewport */}
      <div
        ref={viewportRef}
        data-viewport=""
        data-cursor="hide"
        tabIndex={isMulti ? 0 : undefined}
        aria-label={isMulti ? "Featured projects slider. Use left and right arrow keys to navigate." : undefined}
        onKeyDown={(e) => {
          if (!isMulti) return;
          if (e.key === "ArrowRight") {
            e.preventDefault();
            playTab();
            snapToIndex(active + 1, 1);
          } else if (e.key === "ArrowLeft") {
            e.preventDefault();
            playTab();
            snapToIndex(active - 1, -1);
          }
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={(e) => endDrag(e, false)}
        onPointerCancel={(e) => endDrag(e, true)}
        className={cn(
          "touch-pan-y overflow-hidden rounded-[4px] outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2",
          isMulti && "cursor-grab active:cursor-grabbing",
        )}
      >
        <div
          ref={trackRef}
          data-track=""
          className="flex select-none gap-[var(--gutter)] will-change-transform"
        >
          {renderedSlides.map((project, rawIdx) => {
            const logicalIdx = isMulti ? rawIdx % list.length : rawIdx;
            const isMiddleSet = !isMulti || (rawIdx >= middleOffset && rawIdx < middleOffset + list.length);
            const isCurrent = isMiddleSet && logicalIdx === active;
            const isHiddenSlide = !isCurrent;

            return (
              <FeaturedSlideCard
                key={`${project.slug}-${rawIdx}`}
                project={project}
                index={logicalIdx}
                isCurrent={isCurrent}
                isHiddenSlide={isHiddenSlide}
                isSectionVisible={isVisible}
                slideDirection={slideDir}
                hasRevealedSection={hasRevealed}
                reduced={reduced}
                onOpen={onOpen}
                isDragClick={() => dragState.current.moved}
              />
            );
          })}
        </div>
      </div>

      {/* Controls Bar: Mobile + Desktop subtle arrows & counter */}
      {isMulti && (
        <div className="mt-4 flex items-center justify-between text-[var(--muted)]">
          <div className="flex items-center gap-2 font-mono text-xs tabular-nums">
            <span className="font-semibold text-[var(--ink)]">{pad(active + 1)}</span>
            <span className="opacity-45">/</span>
            <span>{pad(list.length)}</span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                playTab();
                snapToIndex(active - 1, -1);
              }}
              aria-label="Previous project"
              className="inline-flex h-8 w-8 items-center justify-center rounded-[2.5px] bg-[var(--page)] text-[var(--ink)] shadow-[inset_0_0_0_1px_rgba(37,37,37,0.2)] transition-colors hover:bg-[var(--surface)] dark:shadow-[inset_0_0_0_1px_rgba(242,237,228,0.22)]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                playTab();
                snapToIndex(active + 1, 1);
              }}
              aria-label="Next project"
              className="inline-flex h-8 w-8 items-center justify-center rounded-[2.5px] bg-[var(--page)] text-[var(--ink)] shadow-[inset_0_0_0_1px_rgba(37,37,37,0.2)] transition-colors hover:bg-[var(--surface)] dark:shadow-[inset_0_0_0_1px_rgba(242,237,228,0.22)]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Circular <- Drag -> cursor follower */}
      {desktop && isMulti && (
        <div
          ref={cursorRef}
          aria-hidden="true"
          className="pointer-events-none fixed left-0 top-0 z-50 grid aspect-square select-none place-items-center whitespace-nowrap rounded-full bg-[var(--page)] p-4 font-sans text-[clamp(0.9375rem,0.91rem+0.14vw,1.125rem)] font-semibold leading-[1.25] text-[var(--ink)] shadow-[inset_0_0_0_1px_rgba(37,37,37,0.2)] dark:shadow-[inset_0_0_0_1px_rgba(242,237,228,0.25)]"
        >
          <span className="flex items-center gap-1.5">
            <span aria-hidden="true" className="text-xs">←</span>
            <span>Drag</span>
            <span aria-hidden="true" className="text-xs">→</span>
          </span>
        </div>
      )}
    </div>
  );
}

/* ========================================================================== */
/*  Archive: quiet editorial index with cursor-following preview              */
/* ========================================================================== */

function Archive({
  list,
  desktop,
  reduced,
  onOpen,
}: {
  list: Project[];
  desktop: boolean;
  reduced: boolean;
  onOpen: (i: number) => void;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const px = useSpring(mx, { stiffness: 300, damping: 34, mass: 0.5 });
  const py = useSpring(my, { stiffness: 300, damping: 34, mass: 0.5 });

  const handleEnter = (i: number, x: number, y: number) => {
    if (!desktop) return;
    if (hover === null) {
      jumpMotionValue(mx, x);
      jumpMotionValue(my, y);
      jumpMotionValue(px, x);
      jumpMotionValue(py, y);
    }
    setHover(i);
  };

  return (
    <div
      onPointerMove={(e) => {
        if (!desktop) return;
        mx.set(e.clientX);
        my.set(e.clientY);
      }}
      onPointerLeave={() => setHover(null)}
      className="relative"
    >
      <ul className="border-t border-[var(--line)]">
        {list.map((p, i) => {
          const dim = hover !== null && hover !== i;
          return (
            <motion.li
              key={p.title}
              initial={reduced ? false : { opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.5, ease: EASE, delay: Math.min(i * 0.05, 0.2) }}
              className="border-b border-[var(--line)]"
            >
              <button
                type="button"
                onClick={() => {
                  setHover(null);
                  onOpen(i);
                }}
                onPointerEnter={(e) => handleEnter(i, e.clientX, e.clientY)}
                className={cn(
                  "group grid w-full grid-cols-[1fr_auto] items-center gap-6 py-5 text-left outline-none transition-opacity duration-300 focus-visible:bg-[var(--surface)] sm:grid-cols-[1fr_10rem_4rem_auto] sm:py-6",
                  dim ? "opacity-35" : "opacity-100",
                )}
              >
                <span className="truncate font-display text-2xl font-medium tracking-tight text-[var(--ink)] transition-transform duration-500 ease-out group-hover:translate-x-2 sm:text-3xl">
                  {p.title}
                </span>
                <span className="hidden font-sans text-sm font-medium text-[var(--muted)] sm:block">
                  {CATEGORY_LABEL[getCategory(p)]}
                </span>
                <span className="hidden font-mono text-xs tabular-nums text-[var(--muted)] sm:block">
                  {p.year}
                </span>
                <span className="grid h-9 w-9 place-items-center rounded-[2.5px] bg-[var(--page)] text-[var(--ink)] shadow-[inset_0_0_0_1px_rgba(37,37,37,0.2)] transition-colors duration-200 group-hover:bg-[var(--ink)] group-hover:text-[var(--page)] dark:shadow-[inset_0_0_0_1px_rgba(242,237,228,0.22)]">
                  <ArrowUpRight className="h-4 w-4" />
                </span>
              </button>
            </motion.li>
          );
        })}
      </ul>

      {desktop && !reduced && (
        <motion.div
          aria-hidden="true"
          style={{ x: px, y: py }}
          className="pointer-events-none fixed left-0 top-0 z-40"
        >
          <AnimatePresence>
            {hover !== null && list[hover] && (
              <motion.div
                key={list[hover].title}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.92 }}
                transition={{ duration: 0.25, ease: EASE }}
                className="-ml-[160px] -mt-[110px] h-[220px] w-[320px] overflow-hidden rounded-[4px] border border-[var(--line)] bg-[#141416] shadow-2xl"
              >
                <ProjectPicture
                  src={list[hover].image}
                  alt=""
                  eager
                  className="h-full w-full object-cover object-top"
                />
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </div>
  );
}

/* ========================================================================== */
/*  Case Study: Slide-over Sheet                                              */
/* ========================================================================== */

function CaseStudy({
  project,
  index,
  total,
  nextTitle,
  nextImage,
  reduced,
  onClose,
  onGo,
}: {
  project: Project;
  index: number;
  total: number;
  nextTitle: string;
  nextImage: string;
  reduced: boolean;
  onClose: () => void;
  onGo: (i: number) => void;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  const category = getCategory(project);
  const liveHref = project.galleryLink ?? project.link;

  const latest = useRef({ index, onClose, onGo });
  latest.current = { index, onClose, onGo };

  useEffect(() => {
    stopSmoothScroll();
    const prevFocus = document.activeElement as HTMLElement | null;
    const sb = window.innerWidth - document.documentElement.clientWidth;
    const prevOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevPad = document.body.style.paddingRight;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    if (sb > 0) document.body.style.paddingRight = `${sb}px`;
    closeRef.current?.focus({ preventScroll: true });

    const onKey = (e: KeyboardEvent) => {
      const { index: i, onClose: close, onGo: go } = latest.current;
      if (e.key === "Escape") return close();
      if (e.key === "ArrowRight") return go(i + 1);
      if (e.key === "ArrowLeft") return go(i - 1);
      if (e.key === "Tab" && rootRef.current) {
        const f = rootRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
        );
        if (!f.length) return;
        const first = f[0];
        const last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.paddingRight = prevPad;
      prevFocus?.focus?.();
      startSmoothScroll();
    };
  }, []);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  }, [project.title]);

  useEffect(() => {
    if (!nextImage) return;
    const img = new Image();
    img.decoding = "async";
    img.src = nextImage;
  }, [nextImage]);

  const { scrollYProgress } = useScroll({ container: scrollRef });
  const progress = useSpring(scrollYProgress, { stiffness: 180, damping: 28 });

  return (
    <div
      ref={rootRef}
      role="dialog"
      aria-modal="true"
      aria-label={project.title}
      data-lenis-prevent
      className="fixed inset-0 z-[100]"
    >
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.4 }}
        onClick={onClose}
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
      />

      <motion.aside
        initial={reduced ? { opacity: 0 } : { x: "100%" }}
        animate={reduced ? { opacity: 1 } : { x: 0 }}
        exit={reduced ? { opacity: 0 } : { x: "100%" }}
        transition={{ duration: 0.65, ease: EASE }}
        className="absolute inset-y-0 right-0 flex w-full flex-col bg-[var(--page)] text-[var(--ink)] shadow-2xl sm:w-[min(1080px,94vw)] sm:rounded-l-[4px]"
      >
        <motion.div
          aria-hidden="true"
          style={{ scaleX: progress }}
          className="absolute inset-x-0 top-0 z-30 h-0.5 origin-left bg-[var(--ink)]"
        />

        <header className="z-20 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-[var(--line)] px-5 sm:h-[4.5rem] sm:px-8">
          <p className="truncate text-sm text-[var(--muted)]">
            <span className="font-semibold text-[var(--ink)]">
              {index + 1} of {total}
            </span>
            <span aria-hidden="true" className="mx-2 opacity-40">/</span>
            {CATEGORY_LABEL[category]}
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onGo(index - 1)}
              aria-label="Previous project"
              className="grid h-9 w-9 place-items-center rounded-[2.5px] border border-[var(--line)] outline-none transition-colors hover:border-[var(--ink)]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onGo(index + 1)}
              aria-label="Next project"
              className="grid h-9 w-9 place-items-center rounded-[2.5px] border border-[var(--line)] outline-none transition-colors hover:border-[var(--ink)]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <button
              ref={closeRef}
              type="button"
              onClick={onClose}
              aria-label="Close case study"
              className="ml-1 grid h-9 w-9 place-items-center rounded-[2.5px] bg-[var(--ink)] text-[var(--page)] outline-none transition-transform hover:scale-105"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>

        <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <div key={project.title} className="px-5 pb-20 pt-10 sm:px-10 sm:pt-14">
            <div className="max-w-3xl">
              <h2 className="font-display text-4xl font-semibold leading-[1.02] tracking-tight sm:text-6xl">
                {project.title}
              </h2>
              <p className="mt-6 text-lg leading-relaxed text-[var(--muted)] sm:text-xl">
                {project.description}
              </p>
            </div>

            <div className="mt-10 aspect-[16/9] overflow-hidden rounded-[4px] border border-[var(--line)] bg-neutral-950">
              {project.video ? (
                <video
                  src={project.video}
                  poster={project.image}
                  preload="metadata"
                  autoPlay={!reduced}
                  loop
                  muted
                  playsInline
                  controls={reduced}
                  aria-label={`${project.title} project video`}
                  className="h-full w-full object-cover object-top"
                />
              ) : (
                <ProjectPicture
                  src={project.image}
                  alt={project.title}
                  eager
                  className="h-full w-full object-cover object-top"
                />
              )}
            </div>

            {project.metrics.length > 0 && (
              <dl className="mt-12 grid grid-cols-2 gap-x-6 gap-y-8 border-y border-[var(--line)] py-8 md:grid-cols-4">
                {project.metrics.map((m) => (
                  <div key={m.label}>
                    <dd className="font-display text-3xl font-semibold tabular-nums tracking-tight sm:text-4xl">
                      <CountUp value={m.value} disabled={reduced} immediate />
                    </dd>
                    <dt className="mt-1 text-sm text-[var(--muted)]">{m.label}</dt>
                  </div>
                ))}
              </dl>
            )}

            <div className="mt-14 grid grid-cols-1 gap-12 lg:grid-cols-12">
              <div className="space-y-12 lg:col-span-7">
                <section>
                  <h3 className="font-display text-xl font-semibold tracking-tight">How it works</h3>
                  <p className="mt-3 max-w-[62ch] text-base leading-relaxed text-[var(--muted)]">
                    {project.impact}
                  </p>
                </section>

                <section>
                  <h3 className="font-display text-xl font-semibold tracking-tight">What was delivered</h3>
                  <ul className="mt-4 divide-y divide-[var(--line)] border-y border-[var(--line)]">
                    {project.features.map((f) => (
                      <li key={f} className="flex gap-3 py-4 text-[15px] leading-relaxed">
                        <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--ink)]" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              </div>

              <aside className="lg:col-span-5">
                <div className="space-y-6 rounded-[4px] border border-[var(--line)] bg-[var(--surface)] p-6 lg:sticky lg:top-6">
                  <dl className="space-y-5 text-sm">
                    <div>
                      <dt className="text-[var(--muted)]">Role</dt>
                      <dd className="mt-1 text-base font-medium">{project.role}</dd>
                    </div>
                    <div>
                      <dt className="text-[var(--muted)]">Year</dt>
                      <dd className="mt-1 text-base font-medium">{project.year}</dd>
                    </div>
                    <div>
                      <dt className="text-[var(--muted)]">Built with</dt>
                      <dd className="mt-2 flex flex-wrap gap-1.5">
                        {project.stack.map((t) => (
                          <span
                            key={t}
                            className="rounded-[2.5px] border border-[var(--line)] bg-[var(--page)] px-2.5 py-1 text-xs text-[var(--muted)]"
                          >
                            {t}
                          </span>
                        ))}
                      </dd>
                    </div>
                  </dl>

                  <div className="flex flex-col gap-2.5 border-t border-[var(--line)] pt-5">
                    {project.galleryLink ? (
                      <Link
                        to={project.galleryLink}
                        onClick={() => playClick()}
                        className="inline-flex h-11 items-center justify-center gap-2 rounded-[2.5px] bg-[var(--ink)] text-sm font-semibold text-[var(--page)] outline-none transition-opacity hover:opacity-90"
                      >
                        Open gallery
                        <ArrowUpRight className="h-4 w-4" />
                      </Link>
                    ) : liveHref ? (
                      <a
                        href={liveHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => playClick()}
                        className="inline-flex h-11 items-center justify-center gap-2 rounded-[2.5px] bg-[var(--ink)] text-sm font-semibold text-[var(--page)] outline-none transition-opacity hover:opacity-90"
                      >
                        Visit live site
                        <ArrowUpRight className="h-4 w-4" />
                      </a>
                    ) : null}
                    {project.github && (
                      <a
                        href={project.github}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => playClick()}
                        className="inline-flex h-11 items-center justify-center gap-2 rounded-[2.5px] border border-[var(--line)] bg-[var(--page)] text-sm font-semibold outline-none transition-colors hover:bg-[var(--surface-strong)]"
                      >
                        <GithubIcon />
                        View source
                      </a>
                    )}
                  </div>
                </div>
              </aside>
            </div>

            {total > 1 && (
              <button
                type="button"
                onClick={() => onGo(index + 1)}
                className="group mt-20 flex w-full items-center justify-between gap-6 border-t border-[var(--line)] pt-8 text-left outline-none"
              >
                <span>
                  <span className="text-sm text-[var(--muted)]">Next project</span>
                  <span className="mt-1 block font-display text-3xl font-semibold tracking-tight transition-transform duration-500 ease-out group-hover:translate-x-2 sm:text-5xl">
                    {nextTitle}
                  </span>
                </span>
                <span className="grid h-14 w-14 shrink-0 place-items-center rounded-[2.5px] border border-[var(--line)] transition-colors duration-300 group-hover:border-[var(--ink)] group-hover:bg-[var(--ink)] group-hover:text-[var(--page)]">
                  <ArrowRight className="h-5 w-5" />
                </span>
              </button>
            )}
          </div>
        </div>
      </motion.aside>
    </div>
  );
}

/* ========================================================================== */
/*  Projects Section                                                          */
/* ========================================================================== */

export function Projects() {
  const reduced = usePrefersReducedMotion();
  const desktop = useFinePointerDesktop();
  const [searchParams, setSearchParams] = useSearchParams();

  const [filter, setFilter] = useState<FilterCategory>("all");

  const list = useMemo(() => projects.filter((p) => matches(p, filter)), [filter]);

  const counts = useMemo(
    () =>
      Object.fromEntries(
        FILTERS.map(({ key }) => [key, projects.filter((p) => matches(p, key)).length]),
      ) as Record<FilterCategory, number>,
    [],
  );

  const projectSlug = searchParams.get("project");

  // Resolve ?project=<slug> against the active filtered list, falling back to all projects for direct deep links
  const activeCollection = useMemo(() => {
    if (!projectSlug) return list;
    return list.some((p) => p.slug === projectSlug) ? list : projects;
  }, [list, projectSlug]);

  const openIndex = useMemo(() => {
    if (!projectSlug) return null;
    const idx = activeCollection.findIndex((p) => p.slug === projectSlug);
    return idx >= 0 ? idx : null;
  }, [activeCollection, projectSlug]);

  const setProjectParam = useCallback(
    (slug: string | null) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (slug) next.set("project", slug);
          else next.delete("project");
          return next;
        },
        { preventScrollReset: true },
      );
    },
    [setSearchParams],
  );

  const openCase = useCallback(
    (idx: number) => {
      const target = list[idx];
      if (!target) return;
      playClick();
      setProjectParam(target.slug);
    },
    [list, setProjectParam],
  );

  const goTo = useCallback(
    (i: number) => {
      const n = activeCollection.length;
      if (!n) return;
      playTab();
      const target = activeCollection[((i % n) + n) % n];
      if (target) setProjectParam(target.slug);
    },
    [activeCollection, setProjectParam],
  );

  const closeCase = useCallback(() => {
    playTab();
    setProjectParam(null);
  }, [setProjectParam]);

  const changeFilter = (key: FilterCategory) => {
    if (key === filter) return;
    playTab();
    startTransition(() => {
      if (projectSlug) setProjectParam(null);
      setFilter(key);
    });
  };

  const openProject = openIndex !== null ? activeCollection[openIndex] : undefined;
  const nextProject =
    openIndex !== null ? activeCollection[(openIndex + 1) % activeCollection.length] : undefined;

  return (
    <section
      id="work"
      data-featured-work=""
      className="relative scroll-mt-16 bg-[var(--page)] px-[var(--site-margin)] py-14 transition-colors duration-300 sm:py-20 md:py-24"
    >
      {/* Header Row: Featured Work + minimal category filter */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 sm:mb-8 sm:gap-4">
        <h2 className="font-display text-[clamp(1.625rem,1.1rem+1.2vw,2.25rem)] font-[580] leading-[1.15] tracking-[-0.02em] text-[var(--ink)]">
          Featured Work
        </h2>

        <div
          role="group"
          aria-label="Filter projects"
          className="flex max-w-full flex-wrap items-center gap-1"
        >
          {FILTERS.map(({ key, label }) => {
            const on = filter === key;
            return (
              <button
                key={key}
                type="button"
                aria-pressed={on}
                onClick={() => changeFilter(key)}
                className={cn(
                  "relative shrink-0 rounded-[2.5px] px-2.5 py-1.5 font-sans text-xs font-semibold leading-[1.25] transition-colors duration-200 sm:px-3 sm:text-sm",
                  on
                    ? "bg-[var(--ink)] text-[var(--page)]"
                    : "bg-transparent text-[var(--muted)] hover:bg-[var(--surface)] hover:text-[var(--ink)]",
                )}
              >
                <span>{label}</span>
                <span className="ml-1.5 font-mono text-[11px] opacity-60">{counts[key]}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Featured Drag Slider */}
      {list.length === 0 ? (
        <div className="rounded-[4px] border border-dashed border-[var(--line)] px-6 py-20 text-center">
          <p className="font-display text-lg font-medium text-[var(--ink)]">
            Nothing in this category yet
          </p>
          <button
            type="button"
            onClick={() => changeFilter("all")}
            className="mt-5 inline-flex items-center rounded-[2.5px] bg-[var(--ink)] px-4 py-2 font-sans text-sm font-semibold text-[var(--page)]"
          >
            Show all work
          </button>
        </div>
      ) : (
        <FeaturedWorkSlider
          key={filter}
          list={list}
          desktop={desktop}
          reduced={reduced}
          onOpen={openCase}
        />
      )}

      {/* Quiet Editorial Archive below slider */}
      {list.length > 0 && (
        <div className="mt-16 sm:mt-24">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <h3 className="font-display text-[clamp(1.25rem,1rem+0.7vw,1.85rem)] font-[580] tracking-[-0.02em] text-[var(--ink)]">
              All Projects
            </h3>
            <p className="font-sans text-sm font-medium text-[var(--muted)]">
              {desktop ? "Hover to preview, click to open case study" : "Tap to open"}
            </p>
          </div>

          <Archive list={list} desktop={desktop} reduced={reduced} onOpen={openCase} />
        </div>
      )}

      <AnimatePresence>
        {openProject && openIndex !== null && nextProject && typeof document !== "undefined" && (
          <CaseStudy
            key="case-study"
            project={openProject}
            index={openIndex}
            total={activeCollection.length}
            nextTitle={nextProject.title}
            nextImage={nextProject.image}
            reduced={reduced}
            onClose={closeCase}
            onGo={goTo}
          />
        )}
      </AnimatePresence>
    </section>
  );
}
export default Projects;
