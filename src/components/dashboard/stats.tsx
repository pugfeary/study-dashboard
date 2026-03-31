"use client";

import type { Subject, Session } from "@/lib/types";

interface StatsProps {
  subjects: Subject[];
  sessions: Session[];
  streak: number;
}

function subjectCompletion(subj: Subject) {
  if (!subj.topics.length) return 0;
  return Math.round(
    (subj.topics.filter((t) => t.done).length / subj.topics.length) * 100,
  );
}

export function Stats({ subjects, sessions, streak }: StatsProps) {
  const hoursBySubj: Record<string, number> = {};
  sessions
    .filter((s) => s.type === "work")
    .forEach((s) => {
      const key = s.subject || "General";
      hoursBySubj[key] = (hoursBySubj[key] || 0) + s.duration;
    });

  const totalMins = Object.values(hoursBySubj).reduce((a, b) => a + b, 0);
  const totalHours = (totalMins / 60).toFixed(1);
  const workSessions = sessions.filter((s) => s.type === "work").length;
  const maxMins = Math.max(
    ...subjects.map((s) => hoursBySubj[s.name] || 0),
    1,
  );

  return (
    <div className="module">
      <div className="mod-head">
        <h1 className="mod-title">Stats</h1>
        <p className="mod-sub">Study analytics &middot; progress tracking</p>
      </div>

      <div className="stats-kpis">
        <div className="kpi-card">
          <p className="kpi-label">Total Hours</p>
          <p className="kpi-value">{totalHours}</p>
          <p className="kpi-unit">hours studied</p>
        </div>
        <div className="kpi-card">
          <p className="kpi-label">Streak</p>
          <p className="kpi-value">{streak}</p>
          <p className="kpi-unit">consecutive days</p>
        </div>
        <div className="kpi-card">
          <p className="kpi-label">Sessions</p>
          <p className="kpi-value">{workSessions}</p>
          <p className="kpi-unit">work sessions total</p>
        </div>
      </div>

      <div className="stats-charts">
        <div className="chart-card">
          <p className="chart-card-title">Hours by Subject</p>
          {subjects.length === 0 && (
            <p className="empty">No study data yet.</p>
          )}
          {subjects.map((s) => {
            const mins = hoursBySubj[s.name] || 0;
            const pct = Math.round((mins / maxMins) * 100);
            return (
              <div className="bar-row" key={s.id}>
                <span className="bar-label">{s.name}</span>
                <div className="bar-track">
                  <div className="bar-fill" style={{ width: `${pct}%` }} />
                </div>
                <span className="bar-val">{(mins / 60).toFixed(1)}h</span>
              </div>
            );
          })}
        </div>
        <div className="chart-card">
          <p className="chart-card-title">Topic Completion</p>
          {subjects.length === 0 && (
            <p className="empty">No subjects added yet.</p>
          )}
          {subjects.map((s) => {
            const pct = subjectCompletion(s);
            return (
              <div className="completion-row" key={s.id}>
                <span className="compl-name">{s.name}</span>
                <div className="compl-track">
                  <div className="compl-fill" style={{ width: `${pct}%` }} />
                </div>
                <span className="compl-pct">{pct}%</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
