"use client";

import { type Module } from "@/lib/types";
import { fmtDateShort, todayStr } from "@/lib/utils";
import { AnimatedThemeToggle } from "@/components/ui/animated-theme-toggle";

interface SidebarProps {
  activeModule: Module;
  onNavigate: (mod: Module) => void;
  streak: number;
  todayHours: string;
  theme: "dark" | "light";
  onToggleTheme: () => void;
}

const navItems: { mod: Module; label: string; icon: React.ReactNode }[] = [
  {
    mod: "subjects",
    label: "Subjects",
    icon: (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
        <rect x="2" y="2" width="5.5" height="5.5" rx="1.5" fill="currentColor" />
        <rect x="8.5" y="2" width="5.5" height="5.5" rx="1.5" fill="currentColor" opacity="0.45" />
        <rect x="2" y="8.5" width="5.5" height="5.5" rx="1.5" fill="currentColor" opacity="0.45" />
        <rect x="8.5" y="8.5" width="5.5" height="5.5" rx="1.5" fill="currentColor" opacity="0.25" />
      </svg>
    ),
  },
  {
    mod: "pomodoro",
    label: "Pomodoro",
    icon: (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
        <circle cx="8" cy="8.5" r="5.5" stroke="currentColor" strokeWidth="1.5" />
        <path d="M8 5.5v3.2l2 1.3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M6.5 1.5h3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    mod: "planner",
    label: "Daily Planner",
    icon: (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
        <rect x="2" y="3.5" width="12" height="11" rx="2" stroke="currentColor" strokeWidth="1.5" />
        <path d="M5.5 3.5V2M10.5 3.5V2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M2 7h12" stroke="currentColor" strokeWidth="1.5" />
        <path d="M5 10.5h6M5 13h4" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    mod: "exams",
    label: "Exams",
    icon: (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
        <rect x="2" y="3" width="12" height="11.5" rx="2" stroke="currentColor" strokeWidth="1.5" />
        <path d="M5.5 3V1.5M10.5 3V1.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M2 6.5h12" stroke="currentColor" strokeWidth="1.5" />
        <path d="M6 10l2 2 3-4" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    mod: "resources",
    label: "Resources",
    icon: (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
        <path d="M13 14H3a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1h7l4 4v7a1 1 0 0 1-1 1z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M10 2v4h4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M5 9h6M5 12h4" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    mod: "stats",
    label: "Stats",
    icon: (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
        <path d="M2 12.5l3.5-4.5 3 2.5L12 5l2 2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="5.5" cy="8" r="1.25" fill="currentColor" />
        <circle cx="8.5" cy="10.5" r="1.25" fill="currentColor" />
        <circle cx="12" cy="5" r="1.25" fill="currentColor" />
      </svg>
    ),
  },
];

export function Sidebar({ activeModule, onNavigate, streak, todayHours, theme, onToggleTheme }: SidebarProps) {
  return (
    <aside className="sidebar">
      <div className="brand">
        <span className="brand-label">study.sh</span>
        <AnimatedThemeToggle
          isDark={theme === "dark"}
          onToggle={onToggleTheme}
        />
      </div>

      <div className="meta-stats">
        <div className="meta-row">
          <span className="meta-key">Date</span>
          <span className="meta-val">{fmtDateShort(todayStr())}</span>
        </div>
        <div className="meta-row">
          <span className="meta-key">Streak</span>
          <span className="meta-val meta-highlight">{streak} days</span>
        </div>
        <div className="meta-row">
          <span className="meta-key">Today</span>
          <span className="meta-val meta-highlight">{todayHours}h</span>
        </div>
      </div>

      <nav className="nav">
        {navItems.map(({ mod, label, icon }) => (
          <a
            key={mod}
            className={`nav-link${activeModule === mod ? " active" : ""}`}
            href="#"
            onClick={(e) => {
              e.preventDefault();
              onNavigate(mod);
            }}
          >
            <span className="nav-icon">{icon}</span>
            <span>{label}</span>
          </a>
        ))}
      </nav>

      <div className="sidebar-foot">
        <span className="foot-label">study dashboard v3.0</span>
      </div>
    </aside>
  );
}
