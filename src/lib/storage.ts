import type { AppData, PlanProgress, Session, Settings, WeightEntry } from "../types.ts";
import { toDateKey } from "./dates.ts";

const KEY = "pfc.v1";

export const DEFAULT_SETTINGS: Settings = {
  restSec: 30,
  voice: true,
  beeps: true,
};

function emptyData(): AppData {
  return {
    sessions: [],
    weights: [],
    settings: { ...DEFAULT_SETTINGS },
    plans: {},
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function loadData(): AppData {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return emptyData();
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return emptyData();
    const data = emptyData();
    if (Array.isArray(parsed.sessions)) data.sessions = parsed.sessions as Session[];
    if (Array.isArray(parsed.weights)) data.weights = parsed.weights as WeightEntry[];
    if (isRecord(parsed.settings)) {
      const rest = Number(parsed.settings.restSec);
      data.settings = {
        restSec: Number.isFinite(rest) ? Math.min(60, Math.max(15, Math.round(rest))) : 30,
        voice: parsed.settings.voice !== false,
        beeps: parsed.settings.beeps !== false,
      };
    }
    if (isRecord(parsed.plans)) data.plans = parsed.plans as Record<string, PlanProgress>;
    return data;
  } catch {
    return emptyData();
  }
}

export function saveData(data: AppData): void {
  localStorage.setItem(KEY, JSON.stringify(data));
}

export function exportPayload(data: AppData): string {
  return JSON.stringify(
    {
      app: "私人健身教练",
      exportedAt: new Date().toISOString(),
      ...data,
    },
    null,
    2,
  );
}

export function sessionDates(sessions: Session[]): Set<string> {
  return new Set(sessions.map((session) => toDateKey(new Date(session.endedAt))));
}

export function computeStreak(sessions: Session[], today = new Date()): number {
  const days = sessionDates(sessions);
  if (days.size === 0) return 0;
  let cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  if (!days.has(toDateKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
  }
  let streak = 0;
  while (days.has(toDateKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function weekDurationSec(sessions: Session[], today = new Date()): number {
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const day = start.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  start.setDate(start.getDate() + diff);
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(end.getDate() + 7);
  return sessions
    .filter((session) => session.endedAt >= start.getTime() && session.endedAt < end.getTime())
    .reduce((sum, session) => sum + session.durationSec, 0);
}
