"use client";

import { useState } from "react";
import type { Subject, Plans } from "@/lib/types";
import { fmtDate, todayStr } from "@/lib/utils";

interface PlannerProps {
  subjects: Subject[];
  plans: Plans;
  onUpdatePlans: (plans: Plans) => void;
}

export function Planner({ subjects, plans, onUpdatePlans }: PlannerProps) {
  const today = todayStr();
  const dayPlans = plans[today] || {};
  const [inputs, setInputs] = useState<Record<string, string>>({});

  const totalGoals = Object.values(dayPlans).filter((p) => p.goal).length;
  const doneGoals = Object.values(dayPlans).filter(
    (p) => p.goal && p.done,
  ).length;

  function setGoal(subjectName: string) {
    const goal = (inputs[subjectName] || "").trim();
    if (!goal) return;
    const next = {
      ...plans,
      [today]: { ...dayPlans, [subjectName]: { goal, done: false } },
    };
    onUpdatePlans(next);
    setInputs((prev) => ({ ...prev, [subjectName]: "" }));
  }

  function toggleGoal(subjectName: string) {
    const plan = dayPlans[subjectName];
    if (!plan) return;
    const next = {
      ...plans,
      [today]: {
        ...dayPlans,
        [subjectName]: { ...plan, done: !plan.done },
      },
    };
    onUpdatePlans(next);
  }

  function clearGoal(subjectName: string) {
    const { [subjectName]: _, ...rest } = dayPlans;
    onUpdatePlans({ ...plans, [today]: rest });
  }

  return (
    <div className="module">
      <div className="mod-head">
        <h1 className="mod-title">Daily Planner</h1>
        <p className="mod-sub">
          {fmtDate(today)}
          {totalGoals > 0 && (
            <>
              {" "}
              &middot; {doneGoals}/{totalGoals} goals done
            </>
          )}
        </p>
      </div>

      <div className="plan-grid">
        {subjects.length === 0 && (
          <p className="empty">Add subjects first to set daily goals.</p>
        )}
        {subjects.map((subj) => {
          const plan = dayPlans[subj.name] || null;

          if (plan?.goal) {
            return (
              <div className="plan-card" key={subj.id}>
                <div className="plan-card-head">
                  <span className="plan-subj-name">{subj.name}</span>
                  <span
                    className={`plan-done-tag${plan.done ? " show" : ""}`}
                  >
                    &#10003; Done
                  </span>
                </div>
                <div className="plan-goal-row">
                  <span
                    className={`plan-goal-text${plan.done ? " done" : ""}`}
                  >
                    {plan.goal}
                  </span>
                  <button
                    className={`btn btn-sm${plan.done ? " btn-green" : ""}`}
                    onClick={() => toggleGoal(subj.name)}
                  >
                    {plan.done ? "\u2713 Done" : "\u25CB Mark done"}
                  </button>
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={() => clearGoal(subj.name)}
                  >
                    &times;
                  </button>
                </div>
              </div>
            );
          }

          return (
            <div className="plan-card" key={subj.id}>
              <div className="plan-card-head">
                <span className="plan-subj-name">{subj.name}</span>
              </div>
              <div className="plan-input-row">
                <input
                  type="text"
                  className="input"
                  placeholder={`Today\u2019s goal for ${subj.name}...`}
                  value={inputs[subj.name] || ""}
                  onChange={(e) =>
                    setInputs((prev) => ({
                      ...prev,
                      [subj.name]: e.target.value,
                    }))
                  }
                  onKeyDown={(e) =>
                    e.key === "Enter" && setGoal(subj.name)
                  }
                />
                <button
                  className="btn btn-sm btn-primary"
                  onClick={() => setGoal(subj.name)}
                >
                  Set goal
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
