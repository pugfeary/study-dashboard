"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import type { Subject, Session, PomoMode } from "@/lib/types";
import { POMO_DURATIONS } from "@/lib/types";
import { fmtTime, fmtClock, todayStr } from "@/lib/utils";

interface PomodoroProps {
  subjects: Subject[];
  sessions: Session[];
  onAddSession: (session: Session) => void;
}

function playBeep() {
  try {
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.type = "sine";
    osc.frequency.value = 660;
    gain.gain.setValueAtTime(0, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.25, ctx.currentTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.9);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.9);
  } catch {
    /* ignore */
  }
}

export function Pomodoro({ subjects, sessions, onAddSession }: PomodoroProps) {
  const [mode, setMode] = useState<PomoMode>("pomodoro");
  const [remaining, setRemaining] = useState(POMO_DURATIONS.pomodoro * 60);
  const [running, setRunning] = useState(false);
  const [subject, setSubject] = useState(subjects[0]?.name || "");
  const [flash, setFlash] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const today = todayStr();
  const todaySessions = sessions
    .filter(
      (s) =>
        s.type === "work" &&
        new Date(s.timestamp).toISOString().slice(0, 10) === today,
    )
    .slice()
    .reverse();

  const switchMode = useCallback((m: PomoMode) => {
    setMode(m);
    setRemaining(POMO_DURATIONS[m] * 60);
    setRunning(false);
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const onDone = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    setRunning(false);
    playBeep();
    setFlash(true);
    setTimeout(() => setFlash(false), 1400);

    if (mode === "pomodoro" || mode === "long_session") {
      onAddSession({
        type: "work",
        duration: POMO_DURATIONS[mode],
        timestamp: Date.now(),
        subject: subject || "General",
      });
    }

    if ("Notification" in window && Notification.permission === "granted") {
      new Notification("study.sh", {
        body:
          mode === "pomodoro" || mode === "long_session"
            ? "Focus session complete - take a break!"
            : "Break over - back to work!",
      });
    }

    const next: PomoMode = mode === "pomodoro" || mode === "long_session" ? "short" : "pomodoro";
    setMode(next);
    setRemaining(POMO_DURATIONS[next] * 60);
  }, [mode, subject, onAddSession]);

  useEffect(() => {
    if (!running) return;

    intervalRef.current = setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          onDone();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [running, onDone]);

  function toggleTimer() {
    setRunning((prev) => !prev);
  }

  function resetTimer() {
    setRunning(false);
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    setRemaining(POMO_DURATIONS[mode] * 60);
  }

  const modeClass = mode !== "pomodoro" && mode !== "long_session" ? " break-mode" : "";
  const runClass = running ? " running" : "";
  const flashClass = flash ? " flash" : "";

  return (
    <div className="module">
      <div className="mod-head">
        <h1 className="mod-title">Pomodoro</h1>
        <p className="mod-sub">Stay focused &middot; take mindful breaks</p>
      </div>

      <div className="pomo-layout">
        <div className="pomo-card">
          <div className="pomo-tabs">
            {(["pomodoro", "long_session", "short", "long"] as PomoMode[]).map((m) => (
              <button
                key={m}
                className={`pomo-tab${mode === m ? " active" : ""}`}
                onClick={() => !running && switchMode(m)}
              >
                {m === "pomodoro"
                  ? "Pomodoro"
                  : m === "long_session"
                    ? "Long Session"
                    : m === "short"
                      ? "Short Break"
                      : "Long Break"}
              </button>
            ))}
          </div>

          <div
            className={`pomo-time-display${runClass}${modeClass}${flashClass}`}
          >
            {fmtTime(remaining)}
          </div>

          {subjects.length > 0 && (
            <div className="pomo-subject-select">
              <select
                className="input"
                style={{ maxWidth: 200, margin: "0 auto", display: "block" }}
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.name}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="pomo-controls">
            <button
              className={`btn pomo-main-btn${!running ? " btn-primary" : ""}`}
              onClick={toggleTimer}
            >
              {running ? "Pause" : "Start"}
            </button>
            <button className="btn pomo-main-btn" onClick={resetTimer}>
              Reset
            </button>
          </div>
        </div>

        <div className="pomo-sessions-card">
          <div className="pomo-sessions-title">Today&apos;s Sessions</div>
          <div className="pomo-sessions">
            {todaySessions.length === 0 && (
              <p className="pomo-no-sessions">No sessions yet today</p>
            )}
            {todaySessions.map((s, i) => (
              <div className="session-pill" key={i}>
                <span className="session-subject">
                  {s.subject || "General"}
                </span>
                <span>{s.duration}m</span>
                <span className="session-meta">{fmtClock(s.timestamp)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
