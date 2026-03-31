export interface Topic {
  id: string;
  text: string;
  done: boolean;
}

export interface Subject {
  id: string;
  name: string;
  topics: Topic[];
}

export interface Session {
  type: "work" | "break";
  duration: number;
  timestamp: number;
  subject: string;
}

export interface PlanGoal {
  goal: string;
  done: boolean;
}

export type Plans = Record<string, Record<string, PlanGoal>>;

export interface Exam {
  id: string;
  subject: string;
  date: string; // YYYY-MM-DD
}

export type ResourceType = "Past Exam" | "Script / Cheat Sheet";

export interface Resource {
  id: string;
  title: string;
  subject: string;
  type: ResourceType;
  fileData: string; // base64
  fileName: string;
  mimeType: string;
  uploadDate: string; // YYYY-MM-DD
}

export type Module = "subjects" | "pomodoro" | "planner" | "exams" | "resources" | "stats";

export const POMO_DURATIONS = { pomodoro: 25, long_session: 60, short: 5, long: 15 } as const;
export type PomoMode = keyof typeof POMO_DURATIONS;

export const DEFAULT_SUBJECTS: () => Subject[] = () => [
  { id: Math.random().toString(36).slice(2, 10), name: "Analysis I", topics: [] },
  { id: Math.random().toString(36).slice(2, 10), name: "AlgoWahr", topics: [] },
  { id: Math.random().toString(36).slice(2, 10), name: "PProg", topics: [] },
  { id: Math.random().toString(36).slice(2, 10), name: "DDCA", topics: [] },
];
