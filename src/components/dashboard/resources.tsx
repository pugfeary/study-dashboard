"use client";

import { useState, useRef } from "react";
import type { Resource, ResourceType, Subject } from "@/lib/types";
import { uid, todayStr, fmtDateShort } from "@/lib/utils";

interface ResourcesProps {
  subjects: Subject[];
  resources: Resource[];
  onUpdateResources: (resources: Resource[]) => void;
}

const RESOURCE_TYPES: ResourceType[] = ["Past Exam", "Script / Cheat Sheet"];
const ACCEPTED = ".pdf,image/png,image/jpeg,image/webp";

export function Resources({
  subjects,
  resources,
  onUpdateResources,
}: ResourcesProps) {
  const [filterSubject, setFilterSubject] = useState("");
  const [filterType, setFilterType] = useState("");
  const [showForm, setShowForm] = useState(false);

  // form state
  const [title, setTitle] = useState("");
  const [formSubject, setFormSubject] = useState("");
  const [formType, setFormType] = useState<ResourceType>("Past Exam");
  const [file, setFile] = useState<File | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const filtered = resources.filter((r) => {
    if (filterSubject && r.subject !== filterSubject) return false;
    if (filterType && r.type !== filterType) return false;
    return true;
  });

  const uniqueSubjects = new Set(resources.map((r) => r.subject));

  function resetForm() {
    setTitle("");
    setFormSubject("");
    setFormType("Past Exam");
    setFile(null);
    if (fileRef.current) fileRef.current.value = "";
    setShowForm(false);
  }

  function handleAdd() {
    if (!title.trim() || !formSubject || !file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const base64 = reader.result as string;
      const newResource: Resource = {
        id: uid(),
        title: title.trim(),
        subject: formSubject,
        type: formType,
        fileData: base64,
        fileName: file.name,
        mimeType: file.type,
        uploadDate: todayStr(),
      };
      onUpdateResources([...resources, newResource]);
      resetForm();
    };
    reader.readAsDataURL(file);
  }

  function openResource(r: Resource) {
    const win = window.open();
    if (!win) return;
    if (r.mimeType === "application/pdf") {
      win.document.write(
        `<iframe src="${r.fileData}" style="width:100%;height:100%;border:none;position:fixed;top:0;left:0;" />`,
      );
    } else {
      win.document.write(
        `<img src="${r.fileData}" style="max-width:100%;margin:auto;display:block;" />`,
      );
    }
    win.document.title = r.title;
  }

  function deleteResource(id: string) {
    onUpdateResources(resources.filter((r) => r.id !== id));
  }

  return (
    <div className="module">
      <div className="mod-head">
        <h1 className="mod-title">Resource Hub</h1>
        <p className="mod-sub">
          {resources.length} resource{resources.length !== 1 ? "s" : ""}{" "}
          &middot; {uniqueSubjects.size} subject
          {uniqueSubjects.size !== 1 ? "s" : ""}
        </p>
      </div>

      {/* Filter bar + add button */}
      <div className="res-toolbar">
        <div className="res-filters">
          <select
            className="input res-filter-select"
            value={filterSubject}
            onChange={(e) => setFilterSubject(e.target.value)}
          >
            <option value="">All subjects</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.name}>
                {s.name}
              </option>
            ))}
          </select>
          <select
            className="input res-filter-select"
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
          >
            <option value="">All types</option>
            {RESOURCE_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
        <button
          className="btn btn-sm btn-primary"
          onClick={() => setShowForm(!showForm)}
        >
          {showForm ? "Cancel" : "+ Add Resource"}
        </button>
      </div>

      {/* Inline add form */}
      {showForm && (
        <div className="res-form">
          <input
            type="text"
            className="input"
            placeholder="Resource title..."
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <select
            className="input"
            value={formSubject}
            onChange={(e) => setFormSubject(e.target.value)}
          >
            <option value="">Select subject...</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.name}>
                {s.name}
              </option>
            ))}
          </select>
          <select
            className="input"
            value={formType}
            onChange={(e) => setFormType(e.target.value as ResourceType)}
          >
            {RESOURCE_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          <input
            ref={fileRef}
            type="file"
            className="input res-file-input"
            accept={ACCEPTED}
            onChange={(e) => setFile(e.target.files?.[0] || null)}
          />
          <button
            className="btn btn-sm btn-primary"
            onClick={handleAdd}
            disabled={!title.trim() || !formSubject || !file}
          >
            Upload
          </button>
        </div>
      )}

      {/* Resource grid */}
      <div className="res-grid">
        {filtered.length === 0 && (
          <p className="empty">
            {resources.length === 0
              ? "No resources yet \u2014 add one above."
              : "No resources match the current filters."}
          </p>
        )}
        {filtered.map((r) => (
          <div className="res-card" key={r.id}>
            <div className="res-card-body" onClick={() => openResource(r)}>
              <div className="res-card-icon">
                {r.mimeType === "application/pdf" ? (
                  <svg
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                    <polyline points="14 2 14 8 20 8" />
                    <line x1="16" y1="13" x2="8" y2="13" />
                    <line x1="16" y1="17" x2="8" y2="17" />
                    <polyline points="10 9 9 9 8 9" />
                  </svg>
                ) : (
                  <svg
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                    <circle cx="8.5" cy="8.5" r="1.5" />
                    <polyline points="21 15 16 10 5 21" />
                  </svg>
                )}
              </div>
              <span className="res-card-title">{r.title}</span>
              <div className="res-card-tags">
                <span className="res-tag res-tag-subject">{r.subject}</span>
                <span className="res-tag res-tag-type">{r.type}</span>
              </div>
              <span className="res-card-date">
                {fmtDateShort(r.uploadDate)}
              </span>
            </div>
            <button
              className="btn btn-ghost btn-icon res-card-del"
              onClick={() => deleteResource(r.id)}
            >
              &times;
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
