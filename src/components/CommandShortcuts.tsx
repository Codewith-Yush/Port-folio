import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowRight,
  ArrowUp,
  Briefcase,
  Command,
  Copy,
  FileText,
  Layers,
  Mail,
  Moon,
  Search,
  Sun,
  User,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { useTheme } from "../hooks/useTheme";
import { personalInfo, projects } from "../data/portfolio";
import { isSoundFxEnabled, toggleSoundFx, playClick, playSwitch, playTab } from "../utils/soundEffects";
import { scrollToSection } from "../utils/scrollToSection";
import { stopSmoothScroll, startSmoothScroll } from "../hooks/useSmoothScroll";

type CommandAction = {
  id: string;
  label: string;
  group: "Navigate" | "Projects" | "Actions";
  shortcut?: string;
  icon: React.ReactNode;
  run: () => void;
};

export function CommandShortcuts() {
  const navigate = useNavigate();
  const location = useLocation();
  const { theme, toggleTheme } = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => setToastMessage(null), 2200);
  };

  const goSection = (hash: string, label: string) => {
    setIsOpen(false);
    if (location.pathname !== "/") {
      navigate("/" + hash);
      return;
    }
    scrollToSection(hash);
    showToast(`Jumped to ${label}`);
  };

  const actions: CommandAction[] = useMemo(
    () => [
      {
        id: "home",
        label: "Home",
        group: "Navigate",
        shortcut: "H",
        icon: <ArrowUp className="h-3.5 w-3.5" />,
        run: () => {
          setIsOpen(false);
          if (location.pathname !== "/") navigate("/");
          else scrollToSection("#hero");
        },
      },
      {
        id: "about",
        label: "About Ayush",
        group: "Navigate",
        shortcut: "A",
        icon: <User className="h-3.5 w-3.5" />,
        run: () => {
          setIsOpen(false);
          navigate("/about");
        },
      },
      {
        id: "projects",
        label: "All Projects",
        group: "Navigate",
        shortcut: "P",
        icon: <Briefcase className="h-3.5 w-3.5" />,
        run: () => {
          setIsOpen(false);
          navigate("/projects");
        },
      },
      {
        id: "services",
        label: "Services",
        group: "Navigate",
        icon: <Layers className="h-3.5 w-3.5" />,
        run: () => goSection("#services", "Services"),
      },
      {
        id: "contact",
        label: "Contact & Inquiry",
        group: "Navigate",
        shortcut: "C",
        icon: <Mail className="h-3.5 w-3.5" />,
        run: () => goSection("#contact", "Contact"),
      },
      {
        id: "resume",
        label: "View Résumé",
        group: "Navigate",
        shortcut: "R",
        icon: <FileText className="h-3.5 w-3.5" />,
        run: () => {
          setIsOpen(false);
          navigate("/resume");
        },
      },
      ...projects.map((p) => ({
        id: `proj-${p.slug}`,
        label: p.title,
        group: "Projects" as const,
        icon: <ArrowRight className="h-3.5 w-3.5" />,
        run: () => {
          setIsOpen(false);
          navigate(`/projects/${p.slug}`);
        },
      })),
      {
        id: "copy-email",
        label: `Copy Email (${personalInfo.email})`,
        group: "Actions",
        icon: <Copy className="h-3.5 w-3.5" />,
        run: async () => {
          try {
            await navigator.clipboard.writeText(personalInfo.email);
          } catch {
            // fallback ignored
          }
          setIsOpen(false);
          showToast("Email copied to clipboard");
        },
      },
      {
        id: "theme",
        label: `Switch to ${theme === "dark" ? "Light" : "Dark"} Mode`,
        group: "Actions",
        shortcut: "T",
        icon: theme === "dark" ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />,
        run: () => {
          playSwitch();
          toggleTheme();
          setIsOpen(false);
          showToast(theme === "dark" ? "Light mode active" : "Dark mode active");
        },
      },
      {
        id: "sound",
        label: isSoundFxEnabled() ? "Mute UI Sound FX" : "Enable UI Sound FX",
        group: "Actions",
        shortcut: "M",
        icon: isSoundFxEnabled() ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />,
        run: () => {
          const next = toggleSoundFx();
          setIsOpen(false);
          showToast(next ? "Sound FX enabled" : "Sound FX muted");
        },
      },
    ],
    [location.pathname, navigate, theme, toggleTheme],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return actions;
    return actions.filter(
      (a) => a.label.toLowerCase().includes(q) || a.group.toLowerCase().includes(q),
    );
  }, [actions, query]);

  useEffect(() => {
    setSelectedIdx(0);
  }, [query, isOpen]);

  useEffect(() => {
    if (!isOpen) {
      setQuery("");
      startSmoothScroll();
      return;
    }
    stopSmoothScroll();
    const prevFocus = document.activeElement as HTMLElement | null;
    const timer = window.setTimeout(() => inputRef.current?.focus(), 40);
    return () => {
      window.clearTimeout(timer);
      startSmoothScroll();
      prevFocus?.focus?.({ preventScroll: true });
    };
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        playTab();
        setIsOpen((prev) => !prev);
        return;
      }

      if (isOpen) {
        if (e.key === "Escape") {
          setIsOpen(false);
        } else if (e.key === "Tab" && dialogRef.current) {
          const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
            'input, button:not([disabled]), [tabindex]:not([tabindex="-1"])',
          );
          if (focusables.length) {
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
        } else if (e.key === "ArrowDown") {
          e.preventDefault();
          setSelectedIdx((i) => (filtered.length ? (i + 1) % filtered.length : 0));
        } else if (e.key === "ArrowUp") {
          e.preventDefault();
          setSelectedIdx((i) => (filtered.length ? (i - 1 + filtered.length) % filtered.length : 0));
        } else if (e.key === "Enter" && filtered[selectedIdx]) {
          e.preventDefault();
          playClick();
          filtered[selectedIdx].run();
        }
        return;
      }

      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement ||
        (e.target instanceof HTMLElement && e.target.isContentEditable)
      ) {
        return;
      }

      // Never hijack browser/OS modifier shortcuts like Ctrl+T, Cmd+M, Alt+...
      if (e.metaKey || e.ctrlKey || e.altKey) {
        return;
      }

      const key = e.key.toLowerCase();
      if (key === "?") {
        e.preventDefault();
        playTab();
        setIsOpen((prev) => !prev);
      } else if (key === "t") {
        playSwitch();
        toggleTheme();
        showToast(theme === "dark" ? "Light mode active" : "Dark mode active");
      } else if (key === "m") {
        const next = toggleSoundFx();
        showToast(next ? "Sound FX enabled" : "Sound FX muted");
      } else if (key === "b") {
        playClick();
        if (location.pathname !== "/") navigate("/");
        else scrollToSection("#hero");
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    const handleOpen = () => {
      playTab();
      setIsOpen(true);
    };
    window.addEventListener("portfolio:open-command-palette", handleOpen);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("portfolio:open-command-palette", handleOpen);
    };
  }, [isOpen, filtered, selectedIdx, theme, toggleTheme, location.pathname, navigate]);

  return (
    <>
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 12, x: "-50%" }}
            animate={{ opacity: 1, y: 0, x: "-50%" }}
            exit={{ opacity: 0, y: 8, x: "-50%" }}
            transition={{ type: "spring", stiffness: 450, damping: 30 }}
            className="pointer-events-none fixed bottom-10 left-1/2 z-50"
          >
            <div className="flex items-center gap-2 rounded-[4px] border border-[var(--line)] bg-[var(--ink)] px-4 py-2 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-[var(--page)] shadow-2xl">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
              <span>{toastMessage}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isOpen && (
          <div className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-[12vh]">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsOpen(false)}
              className="fixed inset-0 bg-black/45 backdrop-blur-sm"
            />

            <motion.div
              ref={dialogRef}
              role="dialog"
              aria-modal="true"
              aria-label="Command palette"
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 w-full max-w-lg overflow-hidden rounded-[4px] border border-[var(--line)] bg-[var(--page)] text-[var(--ink)] shadow-2xl"
            >
              {/* Search Input */}
              <div className="flex items-center gap-3 border-b border-[var(--line)] px-4 py-3.5">
                <Search className="h-4 w-4 shrink-0 text-[var(--muted)]" />
                <input
                  ref={inputRef}
                  type="text"
                  role="combobox"
                  aria-expanded="true"
                  aria-controls="command-palette-list"
                  aria-activedescendant={filtered[selectedIdx] ? `cmd-opt-${filtered[selectedIdx].id}` : undefined}
                  aria-label="Search commands"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search pages, projects, or actions..."
                  className="w-full bg-transparent text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  aria-label="Close command palette"
                  className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[2.5px] border border-[var(--line)] text-[var(--muted)] hover:border-[var(--ink)] hover:text-[var(--ink)]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* Results */}
              <div className="max-h-[54vh] overflow-y-auto p-2">
                {filtered.length === 0 ? (
                  <p className="py-8 text-center font-mono text-xs text-[var(--muted)]">
                    No matching commands.
                  </p>
                ) : (
                  <ul id="command-palette-list" role="listbox" aria-label="Available commands" className="space-y-0.5">
                    {filtered.map((item, idx) => {
                      const active = idx === selectedIdx;
                      return (
                        <li
                          key={item.id}
                          id={`cmd-opt-${item.id}`}
                          role="option"
                          aria-selected={active}
                        >
                          <button
                            type="button"
                            onMouseEnter={() => setSelectedIdx(idx)}
                            onClick={() => {
                              playClick();
                              item.run();
                            }}
                            className={`flex w-full items-center justify-between rounded-[2.5px] px-3 py-2.5 text-left text-xs transition-colors ${
                              active
                                ? "bg-[var(--ink)] text-[var(--page)]"
                                : "text-[var(--ink)] hover:bg-[var(--surface)]"
                            }`}
                          >
                            <span className="flex items-center gap-2.5">
                              <span className={active ? "opacity-90" : "text-[var(--muted)]"}>
                                {item.icon}
                              </span>
                              <span className="font-medium">{item.label}</span>
                            </span>
                            <span className="flex items-center gap-2">
                              <span className={`font-mono text-[10px] uppercase tracking-wider ${active ? "opacity-75" : "text-[var(--muted)]"}`}>
                                {item.group}
                              </span>
                              {item.shortcut && (
                                <kbd
                                  className={`rounded-[2.5px] border px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                                    active
                                      ? "border-current/30 bg-white/15 text-[var(--page)]"
                                      : "border-[var(--line)] bg-[var(--surface)] text-[var(--muted)]"
                                  }`}
                                >
                                  {item.shortcut}
                                </kbd>
                              )}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              {/* Footer Hint */}
              <div className="flex items-center justify-between border-t border-[var(--line)] bg-[var(--surface)] px-4 py-2 font-mono text-[10px] text-[var(--muted)]">
                <span className="flex items-center gap-1.5">
                  <Command className="h-3 w-3" />
                  <span>↑↓ Navigate · Enter Open</span>
                </span>
                <span>ESC to close</span>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
