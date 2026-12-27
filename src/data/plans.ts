import type { Plan } from "../types.ts";

export const PLANS: Plan[] = [
  {
    id: "plan-7",
    title: "7天入门挑战",
    subtitle: "每天一练，建立居家运动习惯",
    days: [
      { day: 1, title: "全身唤醒", workoutId: "full-beginner", rest: false },
      { day: 2, title: "核心启动", workoutId: "core-beginner", rest: false },
      { day: 3, title: "下肢基础", workoutId: "lower-beginner", rest: false },
      { day: 4, title: "上肢入门", workoutId: "upper-beginner", rest: false },
      { day: 5, title: "全身巩固", workoutId: "full-beginner", rest: false },
      { day: 6, title: "拉伸恢复", workoutId: "stretch-beginner", rest: false },
      { day: 7, title: "轻松收官", workoutId: "full-beginner", rest: false },
    ],
  },
  {
    id: "plan-28",
    title: "28天塑形挑战",
    subtitle: "四周递进，燃脂、力量与恢复交替",
    days: [
      { day: 1, title: "全身燃脂", workoutId: "full-beginner", rest: false },
      { day: 2, title: "核心雕刻", workoutId: "core-beginner", rest: false },
      { day: 3, title: "臀腿激活", workoutId: "lower-beginner", rest: false },
      { day: 4, title: "休息拉伸", workoutId: "stretch-beginner", rest: false },
      { day: 5, title: "上肢塑形", workoutId: "upper-beginner", rest: false },
      { day: 6, title: "全身循环", workoutId: "full-beginner", rest: false },
      { day: 7, title: "主动恢复", workoutId: null, rest: true },
      { day: 8, title: "全身进阶", workoutId: "full-intermediate", rest: false },
      { day: 9, title: "核心加强", workoutId: "core-intermediate", rest: false },
      { day: 10, title: "臀腿力量", workoutId: "lower-intermediate", rest: false },
      { day: 11, title: "柔韧打开", workoutId: "stretch-intermediate", rest: false },
      { day: 12, title: "胸臂强化", workoutId: "upper-intermediate", rest: false },
      { day: 13, title: "燃脂循环", workoutId: "full-intermediate", rest: false },
      { day: 14, title: "主动恢复", workoutId: null, rest: true },
      { day: 15, title: "全身强化", workoutId: "full-intermediate", rest: false },
      { day: 16, title: "核心耐力", workoutId: "core-intermediate", rest: false },
      { day: 17, title: "下肢塑形", workoutId: "lower-intermediate", rest: false },
      { day: 18, title: "深度拉伸", workoutId: "stretch-intermediate", rest: false },
      { day: 19, title: "上肢耐力", workoutId: "upper-intermediate", rest: false },
      { day: 20, title: "全身燃脂", workoutId: "full-advanced", rest: false },
      { day: 21, title: "主动恢复", workoutId: null, rest: true },
      { day: 22, title: "核心进阶", workoutId: "core-advanced", rest: false },
      { day: 23, title: "臀腿进阶", workoutId: "lower-advanced", rest: false },
      { day: 24, title: "胸臂进阶", workoutId: "upper-advanced", rest: false },
      { day: 25, title: "深度放松", workoutId: "stretch-advanced", rest: false },
      { day: 26, title: "全身冲刺", workoutId: "full-advanced", rest: false },
      { day: 27, title: "综合巩固", workoutId: "full-intermediate", rest: false },
      { day: 28, title: "挑战完成", workoutId: "stretch-beginner", rest: false },
    ],
  },
];

export function getPlan(id: string): Plan | undefined {
  return PLANS.find((plan) => plan.id === id);
}
