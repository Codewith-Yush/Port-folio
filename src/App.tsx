import { lazy, Suspense } from "react";
import { Header } from "./components/Header";
import { WriteOnText } from "./components/WriteOnText";
import { Hero } from "./sections/Hero";
import { Projects } from "./sections/Projects";
import { Services } from "./sections/Services";
import { Contact } from "./sections/Contact";
import { Footer } from "./sections/Footer";

const CommandShortcuts = lazy(() =>
  import("./components/CommandShortcuts").then((m) => ({ default: m.CommandShortcuts }))
);

export default function App() {
  return (
    <div className="relative min-h-[100svh] overflow-x-clip bg-[var(--page)] text-[var(--ink)] transition-colors duration-300">
      <Header />
      <main>
        <Hero />
        <WriteOnText
          text="The gap between how good your product is and how good it looks is costing you attention."
        />
        <Projects />
        <Services />
        <Contact />
      </main>
      <Footer />
      <Suspense fallback={null}>
        <CommandShortcuts />
      </Suspense>
    </div>
  );
}
