"use client";

import { useState } from "react";
import type { Subject } from "@/lib/types";
import { uid } from "@/lib/utils";

interface SubjectsProps {
  subjects: Subject[];
  onUpdate: (subjects: Subject[]) => void;
}

function subjectCompletion(subj: Subject) {
  if (!subj.topics.length) return 0;
  return Math.round(
    (subj.topics.filter((t) => t.done).length / subj.topics.length) * 100,
  );
}

export function Subjects({ subjects, onUpdate }: SubjectsProps) {
  const [newName, setNewName] = useState("");
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [topicInputs, setTopicInputs] = useState<Record<string, string>>({});

  const totalTopics = subjects.reduce((a, s) => a + s.topics.length, 0);
  const completedTopics = subjects.reduce(
    (a, s) => a + s.topics.filter((t) => t.done).length,
    0,
  );

  function addSubject() {
    const name = newName.trim();
    if (!name) return;
    onUpdate([...subjects, { id: uid(), name, topics: [] }]);
    setNewName("");
  }

  function deleteSubject(id: string) {
    onUpdate(subjects.filter((s) => s.id !== id));
    setExpanded((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  }

  function toggleExpand(id: string) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleTopic(subjectId: string, topicId: string) {
    onUpdate(
      subjects.map((s) =>
        s.id === subjectId
          ? {
              ...s,
              topics: s.topics.map((t) =>
                t.id === topicId ? { ...t, done: !t.done } : t,
              ),
            }
          : s,
      ),
    );
  }

  function addTopic(subjectId: string) {
    const text = (topicInputs[subjectId] || "").trim();
    if (!text) return;
    onUpdate(
      subjects.map((s) =>
        s.id === subjectId
          ? { ...s, topics: [...s.topics, { id: uid(), text, done: false }] }
          : s,
      ),
    );
    setTopicInputs((prev) => ({ ...prev, [subjectId]: "" }));
    setExpanded((prev) => new Set(prev).add(subjectId));
  }

  function deleteTopic(subjectId: string, topicId: string) {
    onUpdate(
      subjects.map((s) =>
        s.id === subjectId
          ? { ...s, topics: s.topics.filter((t) => t.id !== topicId) }
          : s,
      ),
    );
  }

  return (
    <div className="module">
      <div className="mod-head">
        <h1 className="mod-title">Subjects</h1>
        <p className="mod-sub">
          {subjects.length} courses &middot; {completedTopics}/{totalTopics}{" "}
          topics completed
        </p>
      </div>

      <div className="add-row">
        <input
          type="text"
          className="input"
          placeholder="New subject name..."
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && addSubject()}
        />
        <button className="btn btn-primary" onClick={addSubject}>
          + Add subject
        </button>
      </div>

      <div>
        {subjects.length === 0 && (
          <p className="empty">No subjects yet &mdash; add one above.</p>
        )}
        {subjects.map((subj) => {
          const pct = subjectCompletion(subj);
          const isOpen = expanded.has(subj.id);

          return (
            <div className="subject-card" key={subj.id}>
              <div
                className={`subj-header${isOpen ? " open" : ""}`}
                onClick={() => toggleExpand(subj.id)}
              >
                <span className="subj-caret">&#9654;</span>
                <span className="subj-name">{subj.name}</span>
                <div className="subj-prog">
                  <div className="prog-bar">
                    <div
                      className="prog-fill"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="prog-pct">{pct}%</span>
                </div>
                <button
                  className="btn btn-ghost btn-icon"
                  style={{ marginLeft: 4 }}
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteSubject(subj.id);
                  }}
                >
                  &times;
                </button>
              </div>

              <div className={`subj-body${isOpen ? " open" : ""}`}>
                <ul className="topics-list">
                  {subj.topics.length === 0 && (
                    <li className="empty" style={{ paddingLeft: 2 }}>
                      No topics yet
                    </li>
                  )}
                  {subj.topics.map((t) => (
                    <li className="topic-item" key={t.id}>
                      <input
                        type="checkbox"
                        className="topic-cb"
                        checked={t.done}
                        onChange={() => toggleTopic(subj.id, t.id)}
                      />
                      <span
                        className={`topic-text${t.done ? " done" : ""}`}
                      >
                        {t.text}
                      </span>
                      <button
                        className="btn btn-ghost btn-icon"
                        onClick={() => deleteTopic(subj.id, t.id)}
                      >
                        &times;
                      </button>
                    </li>
                  ))}
                </ul>
                <div className="topic-add-row">
                  <input
                    type="text"
                    className="input"
                    placeholder="Add topic..."
                    value={topicInputs[subj.id] || ""}
                    onChange={(e) =>
                      setTopicInputs((prev) => ({
                        ...prev,
                        [subj.id]: e.target.value,
                      }))
                    }
                    onKeyDown={(e) =>
                      e.key === "Enter" && addTopic(subj.id)
                    }
                  />
                  <button
                    className="btn btn-sm"
                    onClick={() => addTopic(subj.id)}
                  >
                    + Add
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
