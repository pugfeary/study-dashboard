"use client";

import { useState, useCallback, useEffect } from "react";
import type { Module, Subject, Session, Plans, Exam, Resource } from "@/lib/types";
import { DEFAULT_SUBJECTS } from "@/lib/types";
import { todayStr } from "@/lib/utils";
import { useLocalStorage } from "@/hooks/use-local-storage";
import { Sidebar } from "./sidebar";
import { Subjects } from "./subjects";
import { Pomodoro } from "./pomodoro";
import { Planner } from "./planner";
import { Exams } from "./exams";
import { Resources } from "./resources";
import { Stats } from "./stats";

export function Dashboard() {
  const [activeModule, setActiveModule] = useState<Module>("subjects");
  const [subjects, setSubjects] = useLocalStorage<Subject[]>(
    "subjects",
    DEFAULT_SUBJECTS(),
  );
  const [sessions, setSessions] = useLocalStorage<Session[]>("sessions", []);
  const [plans, setPlans] = useLocalStorage<Plans>("plans", {});
  const [exams, setExams] = useLocalStorage<Exam[]>("exams", []);
  const [resources, setResources] = useLocalStorage<Resource[]>("resources", []);
  const [theme, setTheme] = useLocalStorage<"dark" | "light">("theme", "dark");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission();
    }
  }, []);

  useEffect(() => {
    if (!mounted) return;
    document.documentElement.classList.remove("light", "dark");
    document.documentElement.classList.add(theme);
  }, [theme, mounted]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  }, [setTheme]);

  const addSession = useCallback(
    (session: Session) => {
      setSessions((prev) => [...prev, session]);
    },
    [setSessions],
  );

  const streak = (() => {
    const workDays = new Set(
      sessions
        .filter((s) => s.type === "work")
        .map((s) => new Date(s.timestamp).toISOString().slice(0, 10)),
    );
    let count = 0;
    const d = new Date();
    if (!workDays.has(todayStr())) d.setDate(d.getDate() - 1);
    while (true) {
      const key = d.toISOString().slice(0, 10);
      if (workDays.has(key)) {
        count++;
        d.setDate(d.getDate() - 1);
      } else break;
    }
    return count;
  })();

  const todayHours = (() => {
    const key = todayStr();
    const mins = sessions
      .filter(
        (s) =>
          s.type === "work" &&
          new Date(s.timestamp).toISOString().slice(0, 10) === key,
      )
      .reduce((acc, s) => acc + s.duration, 0);
    return (mins / 60).toFixed(1);
  })();

  if (!mounted) return null;

  return (
    <div className="app-shell">
      <Sidebar
        activeModule={activeModule}
        onNavigate={setActiveModule}
        streak={streak}
        todayHours={todayHours}
        theme={theme}
        onToggleTheme={toggleTheme}
      />
      <main className="main-content">
        {activeModule === "subjects" && (
          <Subjects subjects={subjects} onUpdate={setSubjects} />
        )}
        {activeModule === "pomodoro" && (
          <Pomodoro
            subjects={subjects}
            sessions={sessions}
            onAddSession={addSession}
          />
        )}
        {activeModule === "planner" && (
          <Planner
            subjects={subjects}
            plans={plans}
            onUpdatePlans={setPlans}
          />
        )}
        {activeModule === "exams" && (
          <Exams
            subjects={subjects}
            exams={exams}
            onUpdateExams={setExams}
          />
        )}
        {activeModule === "resources" && (
          <Resources
            subjects={subjects}
            resources={resources}
            onUpdateResources={setResources}
          />
        )}
        {activeModule === "stats" && (
          <Stats
            subjects={subjects}
            sessions={sessions}
            streak={streak}
          />
        )}
      </main>
    </div>
  );
}
