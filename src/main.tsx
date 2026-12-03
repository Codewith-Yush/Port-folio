import { StrictMode, lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { CustomCursor } from "./components/CustomCursor";
import { ScrollManager } from "./components/ScrollManager";
import "./styles/index.css";

const App = lazy(() => import("./App"));
const About = lazy(() => import("./pages/About"));
const ProjectsPage = lazy(() => import("./pages/ProjectsPage"));
const ProjectDetail = lazy(() => import("./pages/ProjectDetail"));
const CanvaGallery = lazy(() => import("./pages/CanvaGallery"));
const Resume = lazy(() => import("./pages/Resume"));

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <div aria-hidden="true" className="jeppesen-grain" />
      <ScrollManager />
      <CustomCursor />
      <Suspense fallback={<div className="min-h-screen bg-[var(--page)]" />}>
        <Routes>
          <Route path="/" element={<App />} />
          <Route path="/about" element={<About />} />
          <Route path="/projects" element={<ProjectsPage />} />
          <Route path="/projects/:slug" element={<ProjectDetail />} />
          <Route path="/canva-gallery" element={<CanvaGallery />} />
          <Route path="/resume" element={<Resume />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  </StrictMode>,
);
