"use client";

import { useState } from "react";
import type { Exam, Subject } from "@/lib/types";
import { uid, fmtDate, todayStr } from "@/lib/utils";

interface ExamsProps {
  subjects: Subject[];
  exams: Exam[];
  onUpdateExams: (exams: Exam[]) => void;
}

function daysUntil(dateStr: string): number {
  const now = new Date(todayStr() + "T00:00:00");
  const target = new Date(dateStr + "T00:00:00");
  return Math.ceil((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

export function Exams({ subjects, exams, onUpdateExams }: ExamsProps) {
  const [subject, setSubject] = useState("");
  const [date, setDate] = useState("");

  const sorted = [...exams].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
  );

  function addExam() {
    if (!subject || !date) return;
    onUpdateExams([...exams, { id: uid(), subject, date }]);
    setSubject("");
    setDate("");
  }

  function removeExam(id: string) {
    onUpdateExams(exams.filter((e) => e.id !== id));
  }

  return (
    <div className="module">
      <div className="mod-head">
        <h1 className="mod-title">Exam Countdown</h1>
        <p className="mod-sub">Track upcoming exams and days remaining</p>
      </div>

      <div className="exam-add-row">
        <select
          className="input"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
        >
          <option value="">Select subject...</option>
          {subjects.map((s) => (
            <option key={s.id} value={s.name}>
              {s.name}
            </option>
          ))}
        </select>
        <input
          type="date"
          className="input"
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
        <button className="btn btn-sm btn-primary" onClick={addExam}>
          Add exam
        </button>
      </div>

      <div className="exam-grid">
        {sorted.length === 0 && (
          <p className="empty">No exams added yet.</p>
        )}
        {sorted.map((exam) => {
          const days = daysUntil(exam.date);
          const isPast = days < 0;
          const isToday = days === 0;

          return (
            <div
              className={`exam-card${isPast ? " exam-past" : ""}${isToday ? " exam-today" : ""}`}
              key={exam.id}
            >
              <div className="exam-card-left">
                <span className="exam-subject">{exam.subject}</span>
                <span className="exam-date">{fmtDate(exam.date)}</span>
              </div>
              <div className="exam-card-right">
                <span className="exam-days">
                  {isPast
                    ? "Past"
                    : isToday
                      ? "Today"
                      : days === 1
                        ? "1 day"
                        : `${days} days`}
                </span>
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={() => removeExam(exam.id)}
                >
                  &times;
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
