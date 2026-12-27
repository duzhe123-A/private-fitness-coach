import type { BodyPart, Difficulty, Workout, WorkoutMove } from "../types.ts";

function t(exerciseId: string, seconds: number): WorkoutMove {
  return { exerciseId, mode: "time", seconds };
}

function r(exerciseId: string, reps: number): WorkoutMove {
  return { exerciseId, mode: "reps", reps };
}

function workout(
  bodyPart: BodyPart,
  difficulty: Difficulty,
  title: string,
  subtitle: string,
  durationMin: number,
  calories: number,
  moves: WorkoutMove[],
): Workout {
  return {
    id: `${bodyPart}-${difficulty}`,
    bodyPart,
    difficulty,
    title,
    subtitle,
    durationMin,
    calories,
    moves,
  };
}

export const WORKOUTS: Workout[] = [
  workout("full", "beginner", "全身燃脂 · 初级", "温和唤醒全身，适合刚开始居家训练", 10, 72, [
    t("march-in-place", 40),
    t("jumping-jacks", 30),
    r("bodyweight-squat", 12),
    r("knee-push-up", 8),
    r("glute-bridge", 12),
    t("plank", 20),
    t("standing-forward-fold", 30),
  ]),
  workout("full", "intermediate", "全身燃脂 · 中级", "提高心率，兼顾力量与心肺", 16, 128, [
    t("jumping-jacks", 40),
    t("high-knees", 30),
    r("bodyweight-squat", 15),
    r("push-up", 10),
    r("reverse-lunge", 10),
    t("mountain-climber", 30),
    r("glute-bridge", 15),
    t("plank", 30),
    r("burpee", 8),
  ]),
  workout("full", "advanced", "全身燃脂 · 进阶", "高强度循环，挑战耐力与爆发", 22, 196, [
    t("high-knees", 40),
    r("jump-squat", 12),
    r("burpee", 10),
    t("mountain-climber", 40),
    r("push-up", 15),
    r("reverse-lunge", 12),
    t("plank", 40),
    r("jump-squat", 12),
    r("diamond-push-up", 10),
    t("side-plank", 25),
    r("burpee", 8),
  ]),
  workout("core", "beginner", "腹肌核心 · 初级", "学会用腹部发力，保护腰背", 8, 52, [
    r("crunch", 12),
    r("dead-bug", 8),
    r("glute-bridge", 12),
    t("plank", 20),
    r("reverse-crunch", 10),
    t("child-pose", 30),
  ]),
  workout("core", "intermediate", "腹肌核心 · 中级", "加强腹直肌与侧腹控制", 14, 96, [
    r("crunch", 16),
    r("bicycle-crunch", 16),
    r("lying-leg-raise", 12),
    t("plank", 35),
    r("russian-twist", 20),
    t("side-plank", 20),
    r("reverse-crunch", 12),
    t("dead-bug", 30),
  ]),
  workout("core", "advanced", "腹肌核心 · 进阶", "高强度核心耐力与抗旋转", 18, 138, [
    r("bicycle-crunch", 24),
    t("plank", 45),
    r("lying-leg-raise", 15),
    t("mountain-climber", 40),
    t("side-plank", 30),
    r("russian-twist", 24),
    r("reverse-crunch", 16),
    t("shoulder-tap", 30),
    t("plank", 40),
  ]),
  workout("upper", "beginner", "胸肌手臂 · 初级", "从跪姿推撑开始建立上肢力量", 10, 64, [
    r("knee-push-up", 8),
    r("knee-push-up", 8),
    t("plank", 20),
    r("tricep-dip-floor", 8),
    t("shoulder-tap", 20),
    t("chest-opener", 30),
    t("shoulder-stretch", 30),
  ]),
  workout("upper", "intermediate", "胸肌手臂 · 中级", "标准俯卧撑与肩臂耐力", 15, 108, [
    r("push-up", 10),
    r("wide-push-up", 8),
    r("tricep-dip-floor", 10),
    t("plank", 30),
    r("pike-push-up", 8),
    t("shoulder-tap", 30),
    r("push-up", 8),
    t("chest-opener", 30),
  ]),
  workout("upper", "advanced", "胸肌手臂 · 进阶", "钻石俯卧撑与折刀推举挑战", 20, 152, [
    r("push-up", 15),
    r("diamond-push-up", 10),
    r("pike-push-up", 10),
    r("wide-push-up", 12),
    t("shoulder-tap", 40),
    r("tricep-dip-floor", 12),
    r("diamond-push-up", 8),
    t("plank", 40),
    r("pike-push-up", 8),
  ]),
  workout("lower", "beginner", "腿部臀部 · 初级", "打好深蹲与臀桥基础", 10, 70, [
    r("bodyweight-squat", 12),
    r("glute-bridge", 12),
    r("reverse-lunge", 8),
    t("wall-sit", 20),
    r("calf-raise", 15),
    r("side-lying-leg-raise", 10),
    t("quad-stretch", 30),
  ]),
  workout("lower", "intermediate", "腿部臀部 · 中级", "加强臀腿力量与单侧稳定", 16, 122, [
    r("bodyweight-squat", 16),
    r("sumo-squat", 14),
    r("reverse-lunge", 12),
    r("glute-bridge", 16),
    t("wall-sit", 35),
    r("calf-raise", 20),
    r("single-leg-bridge", 8),
    r("side-lying-leg-raise", 12),
  ]),
  workout("lower", "advanced", "腿部臀部 · 进阶", "爆发深蹲与单腿臀桥进阶", 22, 178, [
    r("jump-squat", 12),
    r("bodyweight-squat", 20),
    r("forward-lunge", 12),
    r("sumo-squat", 16),
    r("single-leg-bridge", 10),
    t("wall-sit", 45),
    r("jump-squat", 10),
    r("calf-raise", 24),
    r("reverse-lunge", 12),
    t("glute-bridge", 40),
  ]),
  workout("stretch", "beginner", "拉伸放松 · 初级", "训练后或久坐后的全身放松", 8, 28, [
    t("neck-stretch", 30),
    t("shoulder-stretch", 30),
    t("cat-cow", 40),
    t("child-pose", 40),
    t("hamstring-stretch", 30),
    t("butterfly-stretch", 30),
    t("standing-forward-fold", 30),
  ]),
  workout("stretch", "intermediate", "拉伸放松 · 中级", "打开髋部、胸椎与大腿前后侧", 12, 40, [
    t("cat-cow", 40),
    t("worlds-greatest", 40),
    t("hip-flexor-stretch", 30),
    t("cobra", 30),
    t("hamstring-stretch", 35),
    t("quad-stretch", 30),
    t("spinal-twist", 40),
    t("chest-opener", 30),
    t("child-pose", 40),
  ]),
  workout("stretch", "advanced", "拉伸放松 · 进阶", "更深的柔韧与呼吸控制", 15, 48, [
    t("cat-cow", 45),
    t("worlds-greatest", 50),
    t("hip-flexor-stretch", 40),
    t("pigeon-pose", 40),
    t("cobra", 35),
    t("hamstring-stretch", 40),
    t("quad-stretch", 35),
    t("spinal-twist", 45),
    t("butterfly-stretch", 40),
    t("standing-forward-fold", 35),
  ]),
];

export function getWorkout(id: string): Workout | undefined {
  return WORKOUTS.find((item) => item.id === id);
}

export function workoutsByFilter(bodyPart: BodyPart | "all", difficulty: Difficulty | "all"): Workout[] {
  return WORKOUTS.filter((item) => {
    const partOk = bodyPart === "all" || item.bodyPart === bodyPart;
    const diffOk = difficulty === "all" || item.difficulty === difficulty;
    return partOk && diffOk;
  });
}
