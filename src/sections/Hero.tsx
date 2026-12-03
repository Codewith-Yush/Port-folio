import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { projects } from "../data/portfolio";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion";
import { playClick } from "../utils/soundEffects";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/**
 * Editorial Hero matching jeppesen.dev:
 * - Warm paper canvas (#f2ede4), charcoal ink (#252525), Clash Grotesk + Author typography
 * - Kinetic entrance: asterisk drops from top, sweeps across revealing AYUSH, wordmark scales 2x to full width, then headline + intro + showreel fade in
 * - Scroll-scrubbed showcase: bottom-right #intro-video expands downward into centered col-2..12 frame above WriteOnText
 */
export function Hero() {
  const reducedMotion = usePrefersReducedMotion();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const targetGridRef = useRef<HTMLDivElement>(null);
  const introVideoRef = useRef<HTMLDivElement>(null);
  const wordmarkRef = useRef<HTMLDivElement>(null);
  const bigTitleRef = useRef<HTMLHeadingElement>(null);
  const restPageRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const [activeIdx, setActiveIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [heroVisible, setHeroVisible] = useState(true);
  const [tabVisible, setTabVisible] = useState(
    () => (typeof document === "undefined" ? true : !document.hidden),
  );

  const isPlaybackActive = heroVisible && tabVisible;

  /* ---------- Pause showreel & video when Hero leaves viewport or tab is hidden ---------- */
  useEffect(() => {
    const el = wrapperRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;

    const io = new IntersectionObserver(
      ([entry]) => {
        setHeroVisible(entry.isIntersecting);
      },
      { threshold: 0.05 },
    );
    io.observe(el);

    const onVisibility = () => setTabVisible(!document.hidden);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  /* ---------- Smooth editorial showreel cycling through featured projects ---------- */
  useEffect(() => {
    if (reducedMotion || paused || !isPlaybackActive || projects.length <= 1) return;
    const ms = projects[activeIdx]?.video ? 5200 : 3200;
    const id = window.setTimeout(() => {
      setActiveIdx((prev) => (prev + 1) % projects.length);
    }, ms);
    return () => window.clearTimeout(id);
  }, [reducedMotion, paused, isPlaybackActive, activeIdx]);

  const activeProject = projects[activeIdx] ?? projects[0];

  /* ---------- Sync video play/pause with viewport & tab visibility ---------- */
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (isPlaybackActive && !reducedMotion) {
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  }, [isPlaybackActive, activeProject.slug, reducedMotion]);

  /* ---------- Entrance & ScrollTrigger Choreography ---------- */
  useGSAP(
    () => {
      if (!wrapperRef.current) return;

      const wordmark = wordmarkRef.current;
      const bigTitle = bigTitleRef.current;
      const restPage = restPageRef.current;
      const introVideo = introVideoRef.current;
      const targetGrid = targetGridRef.current;

      if (reducedMotion) {
        if (wordmark) gsap.set(wordmark, { scale: 2, transformOrigin: "center bottom" });
        if (bigTitle) gsap.set(bigTitle, { opacity: 1 });
        if (restPage) gsap.set(restPage, { opacity: 1 });
        gsap.set("#hero-letter-a", { opacity: 1, y: 0 });
        gsap.set("#hero-aster-wrap", { y: 0, rotate: 0, opacity: 1 });
        gsap.set("#hero-aster-sweep", { left: "83.2%" });
        gsap.set("#hero-word-yush", { clipPath: "polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)" });
        return;
      }

      // Initial hidden / pre-entrance states (no flash before animation starts)
      if (wordmark) gsap.set(wordmark, { scale: 1, transformOrigin: "center bottom" });
      if (bigTitle) gsap.set(bigTitle, { opacity: 0 });
      if (restPage) gsap.set(restPage, { opacity: 0 });
      if (introVideo) gsap.set(introVideo, { opacity: 0 });
      gsap.set("#hero-letter-a", { opacity: 0, y: -14 });
      gsap.set("#hero-aster-wrap", { y: "-72vh", rotate: -18, opacity: 1 });
      gsap.set("#hero-aster-sweep", { left: "15.5%" });
      gsap.set("#hero-word-yush", { clipPath: "polygon(0% 0%, 0% 0%, 0% 100%, 0% 100%)" });

      const tl = gsap.timeline();

      tl.to("#hero-aster-wrap", {
        y: 0,
        duration: 0.45,
        ease: "back.out(1)",
        force3D: true,
      })
        .to(
          "#hero-letter-a",
          {
            y: 0,
            opacity: 1,
            duration: 0.35,
            ease: "power2.out",
            force3D: true,
          },
          "-=0.25",
        )
        .to(
          "#hero-aster-wrap",
          {
            rotate: 0,
            duration: 0.3,
            ease: "power2.out",
            force3D: true,
          },
          "<",
        )
        .to(
          "#hero-aster-sweep",
          {
            left: "83.2%",
            duration: 0.65,
            ease: "power3.inOut",
          },
          "-=0.1",
        )
        .to(
          "#hero-aster-svg",
          {
            rotate: 180,
            duration: 0.65,
            ease: "power3.inOut",
            force3D: true,
          },
          "<",
        )
        .to(
          "#hero-word-yush",
          {
            clipPath: "polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)",
            duration: 0.45,
            ease: "power1.in",
          },
          "<+0.05",
        )
        .to(
          wordmark,
          {
            scale: 2,
            duration: 0.45,
            ease: "power2.out",
            force3D: true,
          },
          "-=0.1",
        )
        .to(
          bigTitle,
          {
            opacity: 1,
            duration: 0.4,
            ease: "power2.out",
          },
          0.25,
        )
        .to(
          [restPage, introVideo],
          {
            opacity: 1,
            duration: 0.4,
            ease: "power2.out",
          },
          0.4,
        );

      // Scroll-scrubbed expansion of #intro-video into #intro-video-grid-target (col-2..12)
      // Computes exact travel compensating for bottom-anchored height growth so expanded video always lands cleanly below #hero
      const mm = gsap.matchMedia();
      mm.add("(min-width: 640px)", () => {
        if (!introVideo || !targetGrid || !wrapperRef.current) return;
        const wrapper = wrapperRef.current;
        gsap.to(introVideo, {
          width: () => targetGrid.getBoundingClientRect().width,
          right: () => wrapper.getBoundingClientRect().right - targetGrid.getBoundingClientRect().right,
          y: () => {
            const vw = window.innerWidth;
            const targetW = targetGrid.getBoundingClientRect().width;
            const expandedH = targetW * (9 / 16) + 16; // 16:9 content + 8px top/bottom border
            const restBottom = vw * 0.16 + 44; // matches sm:bottom-[calc(16vw+44px)]
            const topGap = Math.min(48, Math.max(24, vw * 0.025));
            return restBottom + topGap + expandedH;
          },
          ease: "none",
          scrollTrigger: {
            trigger: wrapper,
            start: "top top",
            end: "bottom top",
            scrub: true,
            invalidateOnRefresh: true,
          },
        });
      });

      return () => {
        mm.revert();
      };
    },
    { scope: wrapperRef, dependencies: [reducedMotion] },
  );

  return (
    <div
      id="hero"
      ref={wrapperRef}
      className="relative z-10 flex min-h-[100svh] flex-col justify-start gap-6 bg-[var(--page)] pt-24 pb-28 text-[var(--ink)] transition-colors duration-300 sm:block sm:pt-40 sm:pb-0"
    >
      {/* Hidden 12-column grid guide defining expanded showreel width (col 2..12, capped for ultrawide viewports) */}
      <div className="pointer-events-none absolute inset-x-0 top-0 mx-auto grid max-w-none grid-cols-12 gap-[var(--gutter)] px-[var(--site-margin)]">
        <div
          ref={targetGridRef}
          id="intro-video-grid-target"
          className="col-start-2 col-end-12 h-px w-full max-w-[1360px] justify-self-center"
          aria-hidden="true"
        />
      </div>

      {/* ───────── Giant Edge-to-Edge Wordmark: AYUSH✳ (glued flush to screen edges) ───────── */}
      <div
        ref={wordmarkRef}
        id="ayush-wordmark"
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-1/4 z-10 w-1/2 select-none"
        style={{
          height: "7.5vw",
          transformOrigin: "center bottom",
        }}
      >
        <div className="relative h-full w-full">
          {/* First letter: A */}
          <svg
            id="hero-letter-a"
            viewBox="0 0 135 150"
            className="absolute left-0 bottom-0 h-full w-[16.2%] overflow-visible fill-[var(--ink)]"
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

          {/* Remaining letters: YUSH (uniform Clash Grotesk spacing, clipped until asterisk sweeps across) */}
          <div
            id="hero-word-yush"
            className="absolute left-[15.2%] bottom-0 h-full w-[67%]"
          >
            <svg
              viewBox="0 0 540 150"
              className="h-full w-full overflow-visible fill-[var(--ink)]"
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
          </div>

          {/* Sweeping 8-arm architectural asterisk */}
          <div
            id="hero-aster-sweep"
            className="absolute bottom-0 h-[88%] w-[16.8%]"
            style={{ left: "15.5%" }}
          >
            <div id="hero-aster-wrap" className="h-full w-full">
              <svg
                id="hero-aster-svg"
                viewBox="0 0 133.1 132.3"
                className="h-full w-full fill-[var(--ink)]"
              >
                <polygon points="130.6 56.5 89.9 56.5 118.6 27.7 105 14 76.2 42.8 76.2 2.1 56.9 2.1 56.9 42.8 28.1 14 14.5 27.7 43.2 56.5 2.6 56.5 2.6 75.8 43.2 75.8 14.5 104.5 28.1 118.2 56.9 89.5 56.9 130.1 76.2 130.1 76.2 89.5 105 118.2 118.6 104.5 89.9 75.8 130.6 75.8 130.6 56.5" />
              </svg>
            </div>
          </div>
        </div>
      </div>

      {/* ───────── Main Hero Content ───────── */}
      <section className="z-20 flex flex-col px-[var(--site-margin)] pt-4 pb-6 md:pt-[2vh] sm:min-h-[calc(100svh-100vw/5.8-140px)] sm:pb-[2.7vw] sm:pr-[2.7vw]">
        <h1
          ref={bigTitleRef}
          id="big-title"
          className="w-full pb-4 font-display text-[clamp(2rem,1.35rem+3.1vw,3.75rem)] leading-[0.94] tracking-[-0.025em] text-[var(--ink)] sm:w-4/5 sm:pb-[2.5svh] sm:leading-[0.9] sm:tracking-[-0.02em]"
        >
          <span className="block font-[580]">I build digital systems.</span>
          <span className="block font-normal">
            Design, data and motion built to last.
          </span>
        </h1>

        <div
          ref={restPageRef}
          id="rest-page"
          className="flex grow flex-col justify-between gap-6 sm:flex-row sm:gap-8"
        >
          <p className="w-full max-w-[40rem] font-sans text-[clamp(1.02rem,0.96rem+0.2vw,1.25rem)] font-medium leading-[1.38] text-[var(--muted)] sm:w-4/12 sm:leading-[1.35]">
            Independent full-stack developer and data science student in New
            Delhi. I bring engineering, analytics and motion together to craft
            products that are effortless to understand, trust and choose.
          </p>
        </div>
      </section>

      {/* Bottom-right showreel container (sits cleanly above AYUSH✳ on mobile, expands on scroll on desktop) */}
      <div
        ref={introVideoRef}
        id="intro-video"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        className="intro-video relative z-30 mx-[var(--site-margin)] mt-2 mb-6 h-auto rounded-[4px] border-[6px] border-[var(--page)] bg-[var(--surface)] sm:absolute sm:right-[2.7vw] sm:bottom-[calc(16vw+44px)] sm:mx-0 sm:mt-0 sm:mb-0 sm:w-[22%] sm:border-[8px]"
      >
        <Link
          to="/projects"
          onClick={() => playClick()}
          data-cursor="View"
          aria-label={`View featured project: ${activeProject.title}`}
          className="group relative block aspect-video w-full overflow-hidden rounded-[2px] bg-[#dcdad4]"
        >
          <AnimatePresence initial={false} mode="sync">
            <motion.div
              key={activeProject.slug}
              initial={reducedMotion ? { opacity: 1 } : { opacity: 0, scale: 1.04 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{
                opacity: { duration: 0.45, ease: [0.22, 1, 0.36, 1] },
                scale: { duration: 2.8, ease: "easeOut" },
              }}
              className="absolute inset-0 h-full w-full"
            >
              {activeProject.video ? (
                <video
                  ref={videoRef}
                  src={activeProject.video}
                  poster={activeProject.image}
                  preload="metadata"
                  autoPlay={!reducedMotion}
                  loop
                  muted
                  playsInline
                  disablePictureInPicture
                  aria-label={activeProject.title}
                  className="h-full w-full bg-[#121214] object-cover object-center"
                />
              ) : (
                <img
                  src={activeProject.image}
                  alt={activeProject.title}
                  className="h-full w-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                  draggable={false}
                />
              )}
              {/* Subtle editorial project caption revealed on hover */}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/55 via-black/15 to-transparent px-3 py-2 text-[11px] font-medium tracking-wide text-white opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                <span className="truncate font-sans">{activeProject.title}</span>
                <span className="font-mono text-[10px] opacity-80">
                  {String(activeIdx + 1).padStart(2, "0")}/
                  {String(projects.length).padStart(2, "0")}
                </span>
              </div>
            </motion.div>
          </AnimatePresence>
        </Link>
      </div>
    </div>
  );
}

export default Hero;
