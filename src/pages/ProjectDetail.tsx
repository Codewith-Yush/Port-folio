import { useEffect, useMemo, useRef } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { animate, motion, useInView, useScroll, useTransform } from "framer-motion";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { Header } from "../components/Header";
import { Footer } from "../sections/Footer";
import { LiveAnalyticsPreview } from "../components/LiveAnalyticsPreview";
import { projects } from "../data/portfolio";
import { usePageMeta } from "../hooks/usePageMeta";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion";
import { playClick } from "../utils/soundEffects";

function MetricCountUp({ value, disabled }: { value: string; disabled: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: "some" });
  const parsed = useMemo(() => {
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
  }, [value]);

  useEffect(() => {
    if (disabled || !inView || !parsed) return;
    const controls = animate(0, parsed.target, {
      duration: 1.1,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => {
        if (!ref.current) return;
        const formatted = parsed.hasComma
          ? v.toLocaleString("en-US", {
              minimumFractionDigits: parsed.decimals,
              maximumFractionDigits: parsed.decimals,
            })
          : v.toFixed(parsed.decimals);
        ref.current.textContent = `${parsed.prefix}${formatted}${parsed.suffix}`;
      },
      onComplete: () => {
        if (ref.current) ref.current.textContent = value;
      },
    });
    return () => controls.stop();
  }, [inView, disabled, parsed, value]);

  return <span ref={ref}>{value}</span>;
}

export default function ProjectDetail() {
  const { slug } = useParams<{ slug: string }>();
  const reduced = usePrefersReducedMotion();
  const heroFrameRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: heroFrameRef,
    offset: ["start end", "end start"],
  });
  const mediaY = useTransform(scrollYProgress, [0, 1], [14, -14]);

  const index = projects.findIndex((p) => p.slug === slug);
  const project = index >= 0 ? projects[index] : null;

  usePageMeta({
    title: project
      ? `${project.title} — Case Study | Ayush`
      : "Project Not Found | Ayush",
    description: project
      ? project.description
      : "Explore selected full-stack, data science, and brand design projects by Ayush.",
    image: project?.image,
    canonicalPath: project ? `/projects/${project.slug}` : "/projects",
  });

  if (!project) {
    return <Navigate to="/projects" replace />;
  }

  const nextProject = projects[(index + 1) % projects.length];
  const liveHref = project.galleryLink ?? project.link;

  return (
    <div className="relative min-h-[100svh] overflow-x-clip bg-[var(--page)] text-[var(--ink)] transition-colors duration-300">
      <Header />

      <motion.main
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        className="px-[var(--site-margin)] pb-[var(--section-low)] pt-28 sm:pt-36"
      >
        {/* Back Link */}
        <Link
          to="/projects"
          viewTransition
          onClick={() => playClick()}
          className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.14em] text-[var(--muted)] transition-colors hover:text-[var(--ink)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>All Projects</span>
        </Link>

        {/* Case Study Header */}
        <div className="mt-6 grid grid-cols-12 gap-[var(--gutter)] border-b border-[var(--line)] pb-10">
          <div className="col-span-12 lg:col-span-8">
            <p className="mb-3 font-mono text-xs uppercase tracking-[0.16em] text-[var(--muted)]">
              {project.role} · {project.year}
            </p>
            <h1 className="font-display text-[clamp(2.25rem,5vw,4.75rem)] font-semibold leading-[0.96] tracking-[-0.035em]">
              {project.title}
            </h1>
            <p className="mt-5 max-w-[56ch] text-base leading-relaxed text-[var(--muted)] sm:text-lg">
              {project.description}
            </p>
          </div>

          <div className="col-span-12 flex flex-wrap items-end gap-2.5 lg:col-span-4 lg:justify-end">
            {project.galleryLink ? (
              <Link
                to={project.galleryLink}
                onClick={() => playClick()}
                className="inline-flex h-[46px] items-center gap-2 rounded-[4px] bg-[var(--ink)] px-5 text-sm font-semibold text-[var(--page)] transition-opacity hover:opacity-85"
              >
                <span>Open Gallery</span>
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            ) : liveHref ? (
              <a
                href={liveHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => playClick()}
                className="inline-flex h-[46px] items-center gap-2 rounded-[4px] bg-[var(--ink)] px-5 text-sm font-semibold text-[var(--page)] transition-opacity hover:opacity-85"
              >
                <span>Live Site</span>
                <ArrowUpRight className="h-4 w-4" />
              </a>
            ) : null}

            {project.github && (
              <a
                href={project.github}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => playClick()}
                className="inline-flex h-[46px] items-center gap-2 rounded-[4px] border border-[var(--line)] px-5 text-sm font-medium text-[var(--ink)] transition-colors hover:border-[var(--ink)]"
              >
                <span>Source Code</span>
                <ArrowUpRight className="h-4 w-4" />
              </a>
            )}
          </div>
        </div>

        {/* Hero Mockup / Live Interactive Preview */}
        <div
          ref={heroFrameRef}
          className="mt-10 overflow-hidden rounded-[4px] border border-[var(--line)] bg-[#1e1e1e] p-4 sm:p-8"
        >
          <motion.div
            style={reduced ? undefined : { y: mediaY }}
            className="mx-auto aspect-[16/10] max-w-5xl overflow-hidden rounded-[4px] border border-white/10 bg-[#141414] shadow-2xl will-change-transform"
          >
            {project.slug === "pulse-analytics" ? (
              <LiveAnalyticsPreview />
            ) : project.video ? (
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
                className="h-full w-full object-cover object-center"
              />
            ) : (
              <img
                src={project.image}
                alt={project.title}
                className="h-full w-full object-contain object-center"
              />
            )}
          </motion.div>
        </div>

        {/* Metrics + Architecture Breakdown */}
        <div className="mt-12 grid grid-cols-12 gap-[var(--gutter)]">
          <div className="col-span-12 lg:col-span-5 space-y-6">
            <div>
              <h2 className="font-mono text-xs uppercase tracking-[0.16em] text-[var(--muted)]">
                Outcome &amp; Impact
              </h2>
              <p className="mt-3 text-base leading-relaxed text-[var(--ink)]">
                {project.impact}
              </p>
            </div>

            {project.metrics.length > 0 && (
              <dl className="grid grid-cols-2 gap-4 border-t border-[var(--line)] pt-6">
                {project.metrics.map((m) => (
                  <div
                    key={m.label}
                    className="rounded-[4px] border border-[var(--line)] bg-[var(--surface)] p-4"
                  >
                    <dd className="font-display text-3xl font-semibold tabular-nums">
                      <MetricCountUp value={m.value} disabled={reduced} />
                    </dd>
                    <dt className="mt-1 text-xs text-[var(--muted)]">{m.label}</dt>
                  </div>
                ))}
              </dl>
            )}
          </div>

          <div className="col-span-12 lg:col-span-7 space-y-6">
            <div className="rounded-[4px] border border-[var(--line)] bg-[var(--surface)] p-6 sm:p-8">
              <h2 className="font-mono text-xs uppercase tracking-[0.16em] text-[var(--muted)]">
                Key Features &amp; Engineering
              </h2>
              <ul className="mt-4 space-y-3 text-sm leading-relaxed text-[var(--ink)] sm:text-base">
                {project.features.map((f) => (
                  <li key={f} className="flex items-start gap-3">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--ink)]" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-6 border-t border-[var(--line)] pt-5">
                <h3 className="mb-3 font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--muted)]">
                  Technology Stack
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {project.stack.map((tech) => (
                    <span
                      key={tech}
                      className="rounded-[2.5px] border border-[var(--line)] bg-[var(--page)] px-2.5 py-1 font-mono text-xs text-[var(--ink)]"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Next Project */}
        <div className="mt-14 border-t border-[var(--line)] pt-8">
          <Link
            to={`/projects/${nextProject.slug}`}
            viewTransition
            onClick={() => playClick()}
            className="group flex items-center justify-between rounded-[4px] border border-[var(--line)] bg-[var(--surface)] p-6 transition-colors hover:border-[var(--ink)]"
          >
            <div>
              <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--muted)]">
                Next Case Study
              </span>
              <p className="mt-1 font-display text-2xl font-semibold tracking-tight sm:text-3xl">
                {nextProject.title}
              </p>
            </div>
            <ArrowRight className="h-5 w-5 transition-transform duration-300 group-hover:translate-x-1" />
          </Link>
        </div>
      </motion.main>

      <Footer />
    </div>
  );
}
