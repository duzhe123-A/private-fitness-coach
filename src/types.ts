export type BodyPart = "full" | "core" | "upper" | "lower" | "stretch";
export type Difficulty = "beginner" | "intermediate" | "advanced";
export type MoveMode = "time" | "reps";
export type AnimKind =
  | "jack"
  | "march"
  | "squat"
  | "lunge"
  | "pushup"
  | "plank"
  | "crunch"
  | "twist"
  | "bridge"
  | "stretch"
  | "calf"
  | "wall"
  | "climber"
  | "burpee"
  | "pike"
  | "superman"
  | "sideplank"
  | "legraise"
  | "knee"
  | "dip";

export interface Exercise {
  id: string;
  name: string;
  muscles: string[];
  steps: string[];
  breathing: string;
  cue: string;
  anim: AnimKind;
}

export interface WorkoutMove {
  exerciseId: string;
  mode: MoveMode;
  seconds?: number;
  reps?: number;
}

export interface Workout {
  id: string;
  bodyPart: BodyPart;
  difficulty: Difficulty;
  title: string;
  subtitle: string;
  durationMin: number;
  calories: number;
  moves: WorkoutMove[];
}

export interface PlanDay {
  day: number;
  title: string;
  workoutId: string | null;
  rest: boolean;
}

export interface Plan {
  id: string;
  title: string;
  subtitle: string;
  days: PlanDay[];
}

export interface Session {
  id: string;
  workoutId: string;
  title: string;
  bodyPart: BodyPart;
  difficulty: Difficulty;
  startedAt: number;
  endedAt: number;
  durationSec: number;
  exercisesCompleted: number;
  calories: number;
}

export interface WeightEntry {
  date: string;
  kg: number;
}

export interface Settings {
  restSec: number;
  voice: boolean;
  beeps: boolean;
}

export interface PlanProgress {
  startedOn: string;
  completedDays: number[];
}

export interface AppData {
  sessions: Session[];
  weights: WeightEntry[];
  settings: Settings;
  plans: Record<string, PlanProgress>;
}

export const BODY_PARTS: { id: BodyPart; name: string; hint: string }[] = [
  { id: "full", name: "全身燃脂", hint: "提升心率，全身参与" },
  { id: "core", name: "腹肌核心", hint: "腰腹稳定与线条" },
  { id: "upper", name: "胸肌手臂", hint: "推撑力量与上肢" },
  { id: "lower", name: "腿部臀部", hint: "下肢力量与臀线" },
  { id: "stretch", name: "拉伸放松", hint: "恢复柔韧与呼吸" },
];

export const DIFFICULTIES: { id: Difficulty; name: string }[] = [
  { id: "beginner", name: "初级" },
  { id: "intermediate", name: "中级" },
  { id: "advanced", name: "进阶" },
];
