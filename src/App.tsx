import { lazy, Suspense, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { Header } from "./components/Header";
import { WriteOnText } from "./components/WriteOnText";
import { Hero } from "./sections/Hero";
import { ProofBand } from "./sections/ProofBand";
import { Projects } from "./sections/Projects";
import { Services } from "./sections/Services";
import { IsotypeAbout } from "./sections/IsotypeAbout";
import { FaqSection } from "./sections/FaqSection";
import { Contact } from "./sections/Contact";
import { Footer } from "./sections/Footer";
import { projects } from "./data/portfolio";
import { usePageMeta } from "./hooks/usePageMeta";

const CommandShortcuts = lazy(() =>
  import("./components/CommandShortcuts").then((m) => ({ default: m.CommandShortcuts }))
);

export default function App() {
  const [searchParams] = useSearchParams();
  const projectSlug = searchParams.get("project");
  const activeProject = useMemo(
    () => (projectSlug ? projects.find((p) => p.slug === projectSlug) : undefined),
    [projectSlug],
  );

  usePageMeta({
    title: activeProject
      ? `${activeProject.title} — Case Study | Ayush`
      : "Ayush | Full Stack Developer & Creative Technologist",
    description: activeProject
      ? activeProject.description
      : "Ayush | Full Stack Developer, Freelancer & Data Science Student. Building cinematic digital experiences with modern web technologies.",
    image: activeProject?.image,
    canonicalPath: activeProject ? `/projects/${activeProject.slug}` : "/",
  });
  return (
    <div className="relative min-h-[100svh] overflow-x-clip bg-[var(--page)] text-[var(--ink)] transition-colors duration-300">
      <Header />
      <main>
        <Hero />
        <WriteOnText
          text="The gap between how good your product is and how good it looks is costing you attention."
        />
        <ProofBand />
        <Projects />
        <Services />
        <IsotypeAbout />
        <FaqSection />
        <Contact />
      </main>
      <Footer />
      <Suspense fallback={null}>
        <CommandShortcuts />
      </Suspense>
    </div>
  );
}
