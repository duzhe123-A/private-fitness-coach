import { getExercise } from "./data/exercises.ts";
import { getPlan, PLANS } from "./data/plans.ts";
import { getWorkout, WORKOUTS, workoutsByFilter } from "./data/workouts.ts";
import { beep, speak, stopSpeech, unlockAudio } from "./lib/audio.ts";
import {
  addDays,
  formatClock,
  formatDayLabel,
  formatDurationMin,
  formatMonthTitle,
  startOfMonth,
  startOfWeek,
  toDateKey,
} from "./lib/dates.ts";
import {
  computeStreak,
  exportPayload,
  loadData,
  saveData,
  sessionDates,
  weekDurationSec,
} from "./lib/storage.ts";
import type {
  AppData,
  BodyPart,
  Difficulty,
  Plan,
  Session,
  Workout,
  WorkoutMove,
} from "./types.ts";
import { BODY_PARTS, DIFFICULTIES } from "./types.ts";
import { figureHtml } from "./ui/figure.ts";
import { icons } from "./ui/icons.ts";

type Tab = "train" | "progress" | "settings";
type TrainView = "home" | "workout" | "plan";
type PlayerPhase = "ready" | "work" | "rest" | "done";
type CalendarMode = "week" | "month";

interface PlayerState {
  workout: Workout;
  index: number;
  phase: PlayerPhase;
  paused: boolean;
  remaining: number;
  phaseTotal: number;
  endsAt: number;
  startedAt: number;
  completed: Set<number>;
  lastCue: string;
}

interface UiState {
  tab: Tab;
  trainView: TrainView;
  bodyFilter: BodyPart | "all";
  diffFilter: Difficulty | "all";
  workoutId: string | null;
  planId: string | null;
  planDay: number | null;
  sheetExerciseId: string | null;
  calendarMode: CalendarMode;
  calendarCursor: Date;
  selectedDay: string;
  weightKg: string;
  confirmReset: boolean;
  player: PlayerState | null;
}

const RING = 2 * Math.PI * 88;

let data: AppData = loadData();
let ui: UiState = {
  tab: "train",
  trainView: "home",
  bodyFilter: "all",
  diffFilter: "all",
  workoutId: null,
  planId: null,
  planDay: null,
  sheetExerciseId: null,
  calendarMode: "week",
  calendarCursor: new Date(),
  selectedDay: toDateKey(),
  weightKg: "",
  confirmReset: false,
  player: null,
};

let rootEl: HTMLElement;
let tickTimer: number | null = null;
let wakeLock: WakeLockSentinel | null = null;

function persist(): void {
  saveData(data);
}

function difficultyName(id: Difficulty): string {
  return DIFFICULTIES.find((item) => item.id === id)?.name ?? id;
}

function bodyName(id: BodyPart): string {
  return BODY_PARTS.find((item) => item.id === id)?.name ?? id;
}

function moveLabel(move: WorkoutMove): string {
  return move.mode === "time" ? `${move.seconds ?? 0} 秒` : `${move.reps ?? 0} 次`;
}

function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 11) return "早上好，今天也动起来";
  if (hour < 18) return "下午好，给身体充个电";
  return "晚上好，练完好好休息";
}

function recommendedWorkout(): Workout {
  const day = new Date().getDay();
  const map = ["stretch-beginner", "full-beginner", "core-beginner", "lower-beginner", "upper-beginner", "full-intermediate", "stretch-intermediate"];
  return getWorkout(map[day] ?? "full-beginner") ?? WORKOUTS[0]!;
}

function planProgress(plan: Plan): { done: number; total: number } {
  const progress = data.plans[plan.id];
  return { done: progress?.completedDays.length ?? 0, total: plan.days.length };
}

function ensurePlan(planId: string): void {
  if (!data.plans[planId]) {
    data.plans[planId] = { startedOn: toDateKey(), completedDays: [] };
    persist();
  }
}

function togglePlanDay(planId: string, day: number): void {
  ensurePlan(planId);
  const progress = data.plans[planId]!;
  if (progress.completedDays.includes(day)) {
    progress.completedDays = progress.completedDays.filter((item) => item !== day);
  } else {
    progress.completedDays = [...progress.completedDays, day].sort((a, b) => a - b);
  }
  persist();
  render();
}

function markPlanByWorkout(workoutId: string): void {
  for (const plan of PLANS) {
    if (ui.planId && plan.id !== ui.planId) continue;
    const progress = data.plans[plan.id];
    if (!progress) continue;
    const next = plan.days.find((day) =>
      (ui.planDay === null || day.day === ui.planDay) &&
      day.workoutId === workoutId &&
      !progress.completedDays.includes(day.day)
    );
    if (next) {
      progress.completedDays = [...progress.completedDays, next.day].sort((a, b) => a - b);
    }
  }
}

function renderTabs(): string {
  const tabs: { id: Tab; label: string; icon: string }[] = [
    { id: "train", label: "训练", icon: icons.train },
    { id: "progress", label: "打卡", icon: icons.progress },
    { id: "settings", label: "设置", icon: icons.settings },
  ];
  return `
    <nav class="tabbar">
      ${tabs
        .map(
          (tab) => `
        <button class="tab ${ui.tab === tab.id ? "active" : ""}" data-action="tab" data-tab="${tab.id}">
          ${tab.icon}<span>${tab.label}</span>
        </button>`,
        )
        .join("")}
    </nav>
  `;
}

function renderTrainHome(): string {
  const rec = recommendedWorkout();
  const list = workoutsByFilter(ui.bodyFilter, ui.diffFilter);
  return `
    <section class="screen">
      <div class="topbar">
        <div>
          <p class="eyebrow">私人健身教练</p>
          <h1>${greeting()}</h1>
        </div>
      </div>
      <button class="hero-card" data-action="open-workout" data-id="${rec.id}">
        <span class="pill">今日推荐</span>
        <h2>${rec.title}</h2>
        <p>${rec.subtitle}</p>
        <div class="meta muted">${rec.durationMin} 分钟 · ${rec.moves.length} 个动作 · 约 ${rec.calories} 千卡</div>
      </button>
      <div class="section-title"><h2>挑战计划</h2></div>
      <div class="plan-grid">
        ${PLANS.map((plan) => {
          const prog = planProgress(plan);
          const pct = Math.round((prog.done / prog.total) * 100);
          return `
            <button class="plan-card" data-action="open-plan" data-id="${plan.id}">
              <div class="pill">${plan.days.length} 天</div>
              <h3>${plan.title}</h3>
              <p class="muted">${plan.subtitle}</p>
              <div class="progress-track"><span style="width:${pct}%"></span></div>
              <div class="tiny">已完成 ${prog.done}/${prog.total} 天</div>
            </button>
          `;
        }).join("")}
      </div>
      <div class="section-title"><h2>全部课程</h2><span class="tiny">15 套徒手训练</span></div>
      <div class="chips">
        <button class="chip ${ui.bodyFilter === "all" ? "active" : ""}" data-action="filter-body" data-id="all">全部</button>
        ${BODY_PARTS.map(
          (part) =>
            `<button class="chip ${ui.bodyFilter === part.id ? "active" : ""}" data-action="filter-body" data-id="${part.id}">${part.name}</button>`,
        ).join("")}
      </div>
      <div class="segment" style="margin:10px 0 12px">
        <button class="seg-btn ${ui.diffFilter === "all" ? "active" : ""}" data-action="filter-diff" data-id="all">全部</button>
        ${DIFFICULTIES.map(
          (item) =>
            `<button class="seg-btn ${ui.diffFilter === item.id ? "active" : ""}" data-action="filter-diff" data-id="${item.id}">${item.name}</button>`,
        ).join("")}
      </div>
      <div class="workout-list">
        ${
          list.length === 0
            ? `<div class="empty">没有符合筛选的课程</div>`
            : list
                .map(
                  (workout) => `
            <button class="workout-card" data-action="open-workout" data-id="${workout.id}">
              <div>
                <h3>${workout.title}</h3>
                <div class="meta">
                  <span class="pill">${bodyName(workout.bodyPart)}</span>
                  <span>${difficultyName(workout.difficulty)}</span>
                  <span>${workout.durationMin} 分钟</span>
                  <span>${workout.moves.length} 个动作</span>
                  <span>${workout.calories} 千卡</span>
                </div>
              </div>
              <span class="chevron">›</span>
            </button>`,
                )
                .join("")
        }
      </div>
    </section>
  `;
}

function renderWorkoutDetail(workout: Workout): string {
  return `
    <section class="screen">
      <div class="topbar">
        <button class="back-btn" data-action="back-train">‹</button>
        <div style="flex:1">
          <p class="eyebrow">${bodyName(workout.bodyPart)} · ${difficultyName(workout.difficulty)}</p>
          <h1>${workout.title}</h1>
        </div>
      </div>
      <div class="hero-card">
        <p>${workout.subtitle}</p>
        <div class="meta muted">${workout.durationMin} 分钟 · ${workout.moves.length} 个动作 · 约 ${workout.calories} 千卡</div>
        <button class="primary-btn" data-action="start-workout" data-id="${workout.id}">开始训练</button>
      </div>
      <div class="section-title"><h2>动作列表</h2><span class="tiny">点按查看详解</span></div>
      <div class="stack">
        ${workout.moves
          .map((move, index) => {
            const exercise = getExercise(move.exerciseId);
            return `
              <button class="move-row" data-action="open-exercise" data-id="${exercise.id}">
                <span class="move-index">${index + 1}</span>
                <span>
                  <strong>${exercise.name}</strong>
                  <div class="tiny">${exercise.muscles.join(" · ")}</div>
                </span>
                <span class="muted">${moveLabel(move)}</span>
              </button>
            `;
          })
          .join("")}
      </div>
    </section>
  `;
}

function renderPlanDetail(plan: Plan): string {
  const progress = data.plans[plan.id];
  const done = new Set(progress?.completedDays ?? []);
  return `
    <section class="screen">
      <div class="topbar">
        <button class="back-btn" data-action="back-train">‹</button>
        <div style="flex:1">
          <p class="eyebrow">挑战计划</p>
          <h1>${plan.title}</h1>
        </div>
      </div>
      <div class="hero-card">
        <p>${plan.subtitle}</p>
        <div class="progress-track"><span style="width:${Math.round((done.size / plan.days.length) * 100)}%"></span></div>
        <div class="tiny">已完成 ${done.size}/${plan.days.length} 天${progress ? ` · 开始于 ${progress.startedOn}` : ""}</div>
        ${progress ? "" : `<button class="primary-btn" data-action="start-plan" data-id="${plan.id}">开始计划</button>`}
      </div>
      <div class="stack">
        ${plan.days
          .map((day) => {
            const workout = day.workoutId ? getWorkout(day.workoutId) : undefined;
            return `
              <div class="day-row ${done.has(day.day) ? "done" : ""}">
                <button class="check" data-action="toggle-day" data-plan="${plan.id}" data-day="${day.day}">✓</button>
                <button data-action="${workout ? "open-workout" : "toggle-day"}" data-id="${workout?.id ?? ""}" data-plan="${plan.id}" data-day="${day.day}" style="text-align:left">
                  <strong>第 ${day.day} 天 · ${day.title}</strong>
                  <div class="tiny">${day.rest ? "休息日，可做轻松拉伸" : workout ? `${workout.durationMin} 分钟 · ${workout.moves.length} 个动作` : ""}</div>
                </button>
                <span class="muted">${done.has(day.day) ? "已打卡" : "待完成"}</span>
              </div>
            `;
          })
          .join("")}
      </div>
    </section>
  `;
}

function renderExerciseSheet(): string {
  if (!ui.sheetExerciseId) return "";
  const exercise = getExercise(ui.sheetExerciseId);
  return `
    <div class="sheet-mask" data-action="close-sheet">
      <div class="sheet" data-stop="1">
        <div class="handle"></div>
        ${figureHtml(exercise.anim)}
        <h2>${exercise.name}</h2>
        <div class="muscle-row">${exercise.muscles.map((item) => `<span class="pill">${item}</span>`).join("")}</div>
        <ol class="step-list">
          ${exercise.steps.map((step, index) => `<li><b>${index + 1}</b><span>${step}</span></li>`).join("")}
        </ol>
        <p class="muted" style="margin-bottom:8px"><strong>呼吸：</strong>${exercise.breathing}</p>
        <p class="muted" style="margin-bottom:14px"><strong>要点：</strong>${exercise.cue}</p>
        <button class="soft-btn" style="width:100%" data-action="close-sheet">关闭</button>
      </div>
    </div>
  `;
}

function calendarDays(): { key: string; date: Date; inMonth: boolean }[] {
  if (ui.calendarMode === "week") {
    const start = startOfWeek(ui.calendarCursor);
    return Array.from({ length: 7 }, (_, i) => {
      const date = addDays(start, i);
      return { key: toDateKey(date), date, inMonth: true };
    });
  }
  const start = startOfMonth(ui.calendarCursor);
  const gridStart = startOfWeek(start);
  return Array.from({ length: 42 }, (_, i) => {
    const date = addDays(gridStart, i);
    return { key: toDateKey(date), date, inMonth: date.getMonth() === start.getMonth() };
  });
}

function renderChart(): string {
  const entries = [...data.weights].sort((a, b) => a.date.localeCompare(b.date));
  if (entries.length === 0) {
    return `<div class="empty">还没有体重记录，添加后会显示趋势</div>`;
  }
  const width = 320;
  const height = 150;
  const padX = 16;
  const padY = 16;
  const values = entries.map((item) => item.kg);
  const min = Math.min(...values) - 0.6;
  const max = Math.max(...values) + 0.6;
  const span = Math.max(0.8, max - min);
  const points = entries.map((item, index) => {
    const x = padX + (entries.length === 1 ? (width - padX * 2) / 2 : (index / (entries.length - 1)) * (width - padX * 2));
    const y = height - padY - ((item.kg - min) / span) * (height - padY * 2);
    return { x, y, item };
  });
  const line = points.map((point) => `${point.x},${point.y}`).join(" ");
  return `
    <svg viewBox="0 0 ${width} ${height}" role="img" aria-label="体重趋势">
      <polyline fill="none" stroke="#ff5a3a" stroke-width="3" points="${line}" />
      ${points
        .map(
          (point) =>
            `<circle cx="${point.x}" cy="${point.y}" r="4" fill="#ffd2c4" /><text x="${point.x}" y="${point.y - 8}" text-anchor="middle" fill="#9b97a3" font-size="10">${point.item.kg}</text>`,
        )
        .join("")}
    </svg>
  `;
}

function renderProgress(): string {
  const streak = computeStreak(data.sessions);
  const weekSec = weekDurationSec(data.sessions);
  const weekMin = weekSec <= 0 ? 0 : Math.max(1, Math.round(weekSec / 60));
  const totalCal = data.sessions.reduce((sum, item) => sum + item.calories, 0);
  const doneDays = sessionDates(data.sessions);
  const days = calendarDays();
  const selectedSessions = data.sessions
    .filter((session) => toDateKey(new Date(session.endedAt)) === ui.selectedDay)
    .sort((a, b) => b.endedAt - a.endedAt);
  const history = [...data.sessions].sort((a, b) => b.endedAt - a.endedAt).slice(0, 20);
  const weights = [...data.weights].sort((a, b) => b.date.localeCompare(a.date));

  return `
    <section class="screen">
      <div class="topbar">
        <div>
          <p class="eyebrow">坚持看得见</p>
          <h1>打卡</h1>
        </div>
      </div>
      <div class="stat-grid">
        <div class="stat-card"><div class="label">连续打卡天数</div><div class="value">${streak}<span class="unit">天</span></div></div>
        <div class="stat-card"><div class="label">本周训练时长</div><div class="value">${weekMin}<span class="unit">分钟</span></div></div>
        <div class="stat-card"><div class="label">累计完成次数</div><div class="value">${data.sessions.length}<span class="unit">次</span></div></div>
        <div class="stat-card"><div class="label">累计消耗卡路里</div><div class="value">${totalCal}<span class="unit">千卡</span></div></div>
      </div>
      <div class="section-title">
        <h2>训练日历</h2>
        <div class="segment" style="width:148px">
          <button class="seg-btn ${ui.calendarMode === "week" ? "active" : ""}" data-action="cal-mode" data-id="week">周</button>
          <button class="seg-btn ${ui.calendarMode === "month" ? "active" : ""}" data-action="cal-mode" data-id="month">月</button>
        </div>
      </div>
      <div class="card" style="padding:14px">
        <div class="cal-head">
          <button class="icon-btn" data-action="cal-shift" data-dir="-1">‹</button>
          <strong>${ui.calendarMode === "month" ? formatMonthTitle(ui.calendarCursor) : "本周"}</strong>
          <button class="icon-btn" data-action="cal-shift" data-dir="1">›</button>
        </div>
        <div class="cal-grid">
          ${["一", "二", "三", "四", "五", "六", "日"].map((item) => `<div class="cal-dow">${item}</div>`).join("")}
          ${days
            .map((day) => {
              const cls = [
                "cal-day",
                day.inMonth ? "" : "out",
                day.key === toDateKey() ? "today" : "",
                doneDays.has(day.key) ? "done" : "",
              ].join(" ");
              return `<button class="${cls}" data-action="select-day" data-id="${day.key}">${day.date.getDate()}</button>`;
            })
            .join("")}
        </div>
        <div class="tiny" style="margin-top:10px">${formatDayLabel(ui.selectedDay)} · ${selectedSessions.length} 次训练</div>
      </div>
      <div class="section-title"><h2>训练记录</h2></div>
      <div class="history-list">
        ${
          history.length === 0
            ? `<div class="empty">完成一次训练后，记录会出现在这里</div>`
            : history
                .map(
                  (session) => `
            <div class="history-item">
              <div>
                <strong>${session.title}</strong>
                <div class="meta">${formatDayLabel(toDateKey(new Date(session.endedAt)))} · ${formatDurationMin(session.durationSec)} · ${session.exercisesCompleted} 个动作</div>
              </div>
              <strong>${session.calories}</strong>
            </div>`,
                )
                .join("")
        }
      </div>
      <div class="section-title"><h2>体重趋势</h2><span class="tiny">单位 kg</span></div>
      <div class="chart-card">${renderChart()}</div>
      <div class="weight-form">
        <input id="weight-input" inputmode="decimal" placeholder="输入今日体重，例如 62.5" value="${ui.weightKg}" />
        <button class="primary-btn" data-action="add-weight">记录</button>
      </div>
      <div class="weight-list">
        ${
          weights.length === 0
            ? ""
            : weights
                .map(
                  (entry) => `
            <div class="weight-item card">
              <div><strong>${entry.kg} kg</strong><div class="tiny">${formatDayLabel(entry.date)}</div></div>
              <button class="ghost-btn" data-action="delete-weight" data-id="${entry.date}">删除</button>
            </div>`,
                )
                .join("")
        }
      </div>
    </section>
  `;
}

function renderSettings(): string {
  return `
    <section class="screen">
      <div class="topbar">
        <div>
          <p class="eyebrow">按你的节奏</p>
          <h1>设置</h1>
        </div>
      </div>
      <div class="stack">
        <div class="setting-row">
          <div>
            <strong>默认休息时长</strong>
            <div class="tiny">动作之间的休息，范围 15–60 秒</div>
          </div>
          <div class="stepper">
            <button data-action="rest-delta" data-dir="-5">−</button>
            <strong>${data.settings.restSec}s</strong>
            <button data-action="rest-delta" data-dir="5">+</button>
          </div>
        </div>
        <div class="setting-row">
          <div>
            <strong>语音指导</strong>
            <div class="tiny">中文播报动作名、开始、休息和倒计时</div>
          </div>
          <button class="switch ${data.settings.voice ? "on" : ""}" data-action="toggle-voice"><i></i></button>
        </div>
        <div class="setting-row">
          <div>
            <strong>倒计时提示音</strong>
            <div class="tiny">语音不可用时，仍可用提示音跟练</div>
          </div>
          <button class="switch ${data.settings.beeps ? "on" : ""}" data-action="toggle-beeps"><i></i></button>
        </div>
      </div>
      <div class="section-title"><h2>添加到 iPhone 主屏幕</h2></div>
      <div class="card guide">
        <div class="guide-step"><div class="guide-num">1</div><div>用 <strong>Safari</strong> 打开本页，其他浏览器可能无法添加到主屏幕。</div></div>
        <div class="guide-step"><div class="guide-num">2</div><div>点底部中间的 <strong>分享</strong> 按钮（方框向上箭头）。</div></div>
        <div class="guide-step"><div class="guide-num">3</div><div>向下滑动，选择 <strong>添加到主屏幕</strong>。</div></div>
        <div class="guide-step"><div class="guide-num">4</div><div>名称保持「私人健身教练」，点右上角 <strong>添加</strong>。</div></div>
        <div class="guide-step"><div class="guide-num">5</div><div>回到主屏幕，点橙色图标即可像原生 App 一样全屏打开。</div></div>
      </div>
      <div class="section-title"><h2>数据</h2></div>
      <div class="stack">
        <button class="soft-btn" data-action="export-data">导出本地数据</button>
        <button class="danger-btn" data-action="ask-reset">清除全部本地数据</button>
      </div>
      <p class="tiny" style="margin-top:16px;line-height:1.6">训练数据只保存在这台设备的浏览器里，不会上传。如有伤病或不适，请停止训练并咨询专业人士。</p>
    </section>
    ${
      ui.confirmReset
        ? `<div class="modal-mask" data-action="cancel-reset">
            <div class="modal" data-stop="1">
              <h2>确认清除？</h2>
              <p class="muted" style="margin:10px 0 16px">训练记录、体重和计划进度都会被删除，且无法恢复。</p>
              <div class="stack">
                <button class="danger-btn" data-action="reset-data">确认清除</button>
                <button class="soft-btn" data-action="cancel-reset">取消</button>
              </div>
            </div>
          </div>`
        : ""
    }
  `;
}

function currentMove(player: PlayerState): WorkoutMove {
  return player.workout.moves[player.index]!;
}

function renderPlayer(): string {
  const player = ui.player;
  if (!player) return "";
  if (player.phase === "done") {
    const duration = Math.max(1, Math.round((Date.now() - player.startedAt) / 1000));
    return `
      <div class="player">
        <div></div>
        <div class="celebrate">
          <div class="badge">✓</div>
          <h1>训练完成</h1>
          <p class="muted">${player.workout.title}</p>
          <div class="stat-grid">
            <div class="stat-card"><div class="label">用时</div><div class="value">${formatClock(duration)}</div></div>
            <div class="stat-card"><div class="label">完成动作</div><div class="value">${player.completed.size}</div></div>
            <div class="stat-card"><div class="label">预计消耗</div><div class="value">${player.workout.calories}<span class="unit">千卡</span></div></div>
            <div class="stat-card"><div class="label">课程时长</div><div class="value">${player.workout.durationMin}<span class="unit">分钟</span></div></div>
          </div>
          <button class="primary-btn" data-action="close-player">查看打卡</button>
        </div>
        <div></div>
      </div>
    `;
  }

  const move = currentMove(player);
  const exercise = getExercise(move.exerciseId);
  const nextMove = player.workout.moves[player.index + 1];
  const nextExercise = nextMove ? getExercise(nextMove.exerciseId) : null;
  const progress = ((player.index + (player.phase === "rest" ? 0.5 : 0)) / player.workout.moves.length) * 100;
  const ratio = player.phaseTotal > 0 ? player.remaining / player.phaseTotal : 0;
  const offset = RING * (1 - Math.max(0, Math.min(1, ratio)));

  let center = "";
  if (player.phase === "ready") {
    center = `<div class="ring-wrap"><div class="time">${Math.ceil(player.remaining)}</div></div><h2 style="text-align:center">准备开始</h2><p class="muted" style="text-align:center">${exercise.name}</p>`;
  } else if (player.phase === "rest") {
    center = `
      <div class="ring-wrap">
        <svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="88" stroke="rgba(255,255,255,0.08)" stroke-width="10" fill="none"/><circle cx="100" cy="100" r="88" stroke="#ff5a3a" stroke-width="10" fill="none" stroke-linecap="round" stroke-dasharray="${RING}" stroke-dashoffset="${offset}"/></svg>
        <div class="time">${Math.ceil(player.remaining)}</div>
      </div>
      <h2 style="text-align:center">休息一下</h2>
      <p class="muted" style="text-align:center">接下来：${nextExercise?.name ?? "完成"} ${nextMove ? `· ${moveLabel(nextMove)}` : ""}</p>
      ${nextExercise ? figureHtml(nextExercise.anim) : ""}
    `;
  } else if (move.mode === "time") {
    center = `
      ${figureHtml(exercise.anim)}
      <div class="ring-wrap">
        <svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="88" stroke="rgba(255,255,255,0.08)" stroke-width="10" fill="none"/><circle cx="100" cy="100" r="88" stroke="#ff5a3a" stroke-width="10" fill="none" stroke-linecap="round" stroke-dasharray="${RING}" stroke-dashoffset="${offset}"/></svg>
        <div class="time">${Math.ceil(player.remaining)}</div>
      </div>
      <h2 style="text-align:center">${exercise.name}</h2>
      <p class="muted" style="text-align:center">${exercise.cue}</p>
    `;
  } else {
    center = `
      ${figureHtml(exercise.anim)}
      <div class="ring-wrap"><div class="time">${move.reps}</div></div>
      <h2 style="text-align:center">${exercise.name}</h2>
      <p class="muted" style="text-align:center">目标 ${move.reps} 次 · ${exercise.cue}</p>
    `;
  }

  const actions =
    player.phase === "rest"
      ? `<div class="player-actions two">
          <button class="soft-btn" data-action="rest-plus">+20秒</button>
          <button class="primary-btn" data-action="skip-rest">跳过休息</button>
        </div>`
      : player.phase === "work" && move.mode === "reps"
        ? `<div class="player-actions">
            <button class="soft-btn" data-action="prev-move">上一个</button>
            <button class="primary-btn" data-action="complete-reps">完成动作</button>
            <button class="soft-btn" data-action="next-move">下一个</button>
          </div>`
        : `<div class="player-actions">
            <button class="soft-btn" data-action="prev-move">上一个</button>
            <button class="primary-btn" data-action="toggle-pause">${player.paused ? "继续" : "暂停"}</button>
            <button class="soft-btn" data-action="next-move">下一个</button>
          </div>`;

  return `
    <div class="player">
      <div class="player-top">
        <button class="back-btn" data-action="quit-player">✕</button>
        <div class="tiny">${player.index + 1} / ${player.workout.moves.length}</div>
        <button class="icon-btn" data-action="toggle-pause">${player.paused ? "▶" : "❚❚"}</button>
      </div>
      <div class="progress-track"><span style="width:${progress}%"></span></div>
      <div>${center}</div>
      <div class="stack">
        ${player.paused ? `<div class="empty">已暂停</div>` : ""}
        ${actions}
      </div>
    </div>
  `;
}

function render(): void {
  let body = "";
  if (ui.tab === "train") {
    if (ui.trainView === "workout" && ui.workoutId) {
      const workout = getWorkout(ui.workoutId);
      body = workout ? renderWorkoutDetail(workout) : renderTrainHome();
    } else if (ui.trainView === "plan" && ui.planId) {
      const plan = getPlan(ui.planId);
      body = plan ? renderPlanDetail(plan) : renderTrainHome();
    } else {
      body = renderTrainHome();
    }
  } else if (ui.tab === "progress") {
    body = renderProgress();
  } else {
    body = renderSettings();
  }

  rootEl.innerHTML = `
    <div class="phone">
      ${body}
      ${ui.player || (ui.tab === "train" && ui.trainView !== "home") ? "" : renderTabs()}
      ${renderExerciseSheet()}
      ${renderPlayer()}
    </div>
  `;

  const weightInput = rootEl.querySelector<HTMLInputElement>("#weight-input");
  if (weightInput) {
    weightInput.addEventListener("input", () => {
      ui.weightKg = weightInput.value;
    });
  }
}

function setPhase(phase: PlayerPhase, seconds: number): void {
  const player = ui.player;
  if (!player) return;
  player.phase = phase;
  player.paused = false;
  player.remaining = seconds;
  player.phaseTotal = seconds;
  player.endsAt = Date.now() + seconds * 1000;
  player.lastCue = "";
}

function announceWork(): void {
  const player = ui.player;
  if (!player) return;
  const move = currentMove(player);
  const exercise = getExercise(move.exerciseId);
  const detail = move.mode === "time" ? `${move.seconds}秒` : `${move.reps}次`;
  speak(`${exercise.name}，${detail}，开始`, data.settings);
  beep("go", data.settings);
}

function startMove(index: number): void {
  const player = ui.player;
  if (!player) return;
  player.index = index;
  const move = currentMove(player);
  if (move.mode === "time") {
    setPhase("work", move.seconds ?? 30);
  } else {
    setPhase("work", 0);
    player.phaseTotal = 0;
  }
  announceWork();
  render();
}

function startRest(): void {
  const player = ui.player;
  if (!player) return;
  const next = player.workout.moves[player.index + 1];
  const nextName = next ? getExercise(next.exerciseId).name : "";
  setPhase("rest", data.settings.restSec);
  speak(nextName ? `休息。接下来，${nextName}` : "休息", data.settings);
  beep("rest", data.settings);
  render();
}

function finishWorkout(): void {
  const player = ui.player;
  if (!player) return;
  player.phase = "done";
  player.paused = true;
  stopSpeech();
  beep("done", data.settings);
  speak("训练完成，真棒", data.settings);
  const endedAt = Date.now();
  const session: Session = {
    id: `${endedAt}`,
    workoutId: player.workout.id,
    title: player.workout.title,
    bodyPart: player.workout.bodyPart,
    difficulty: player.workout.difficulty,
    startedAt: player.startedAt,
    endedAt,
    durationSec: Math.max(1, Math.round((endedAt - player.startedAt) / 1000)),
    exercisesCompleted: player.completed.size,
    calories: player.workout.calories,
  };
  data.sessions.push(session);
  markPlanByWorkout(player.workout.id);
  persist();
  void releaseWakeLock();
  render();
}

function completeCurrentMove(): void {
  const player = ui.player;
  if (!player || player.phase !== "work") return;
  player.completed.add(player.index);
  if (player.index >= player.workout.moves.length - 1) {
    finishWorkout();
    return;
  }
  startRest();
}

function goNext(): void {
  const player = ui.player;
  if (!player) return;
  if (player.phase === "ready") {
    startMove(0);
    return;
  }
  if (player.phase === "rest") {
    startMove(player.index + 1);
    return;
  }
  if (player.phase === "work") {
    player.completed.add(player.index);
  }
  if (player.index >= player.workout.moves.length - 1) {
    finishWorkout();
    return;
  }
  startMove(player.index + 1);
}

function goPrev(): void {
  const player = ui.player;
  if (!player) return;
  const index = Math.max(0, player.phase === "rest" ? player.index : player.index - 1);
  startMove(index);
}

async function requestWakeLock(): Promise<void> {
  try {
    if ("wakeLock" in navigator) {
      wakeLock = await navigator.wakeLock.request("screen");
    }
  } catch {
    wakeLock = null;
  }
}

async function releaseWakeLock(): Promise<void> {
  try {
    await wakeLock?.release();
  } catch {
    // ignore
  }
  wakeLock = null;
}

function startWorkout(workoutId: string): void {
  const workout = getWorkout(workoutId);
  if (!workout) return;
  unlockAudio();
  void requestWakeLock();
  ui.sheetExerciseId = null;
  ui.player = {
    workout,
    index: 0,
    phase: "ready",
    paused: false,
    remaining: 3,
    phaseTotal: 3,
    endsAt: Date.now() + 3000,
    startedAt: Date.now(),
    completed: new Set(),
    lastCue: "",
  };
  speak("准备开始", data.settings);
  startTicker();
  render();
}

function startTicker(): void {
  if (tickTimer !== null) return;
  tickTimer = window.setInterval(() => {
    const player = ui.player;
    if (!player || player.paused || player.phase === "done") return;
    if (player.phase === "work" && currentMove(player).mode === "reps") return;

    player.remaining = Math.max(0, (player.endsAt - Date.now()) / 1000);
    const whole = Math.ceil(player.remaining);
    if (whole <= 3 && whole >= 1 && player.lastCue !== String(whole)) {
      player.lastCue = String(whole);
      speak(String(whole), data.settings);
      beep("tick", data.settings);
    }
    if (player.remaining <= 0) {
      if (player.phase === "ready") {
        startMove(0);
        return;
      }
      if (player.phase === "work") {
        completeCurrentMove();
        return;
      }
      if (player.phase === "rest") {
        startMove(player.index + 1);
        return;
      }
    }
    updatePlayerClock();
  }, 200);
}

function updatePlayerClock(): void {
  const player = ui.player;
  if (!player) return;
  const timeEl = rootEl.querySelector(".player .time");
  if (timeEl && !(player.phase === "work" && currentMove(player).mode === "reps")) {
    timeEl.textContent = String(Math.ceil(player.remaining));
  }
  const ring = rootEl.querySelector<SVGCircleElement>(".player circle[stroke='#ff5a3a']");
  if (ring && player.phaseTotal > 0) {
    const ratio = player.remaining / player.phaseTotal;
    ring.style.strokeDashoffset = String(RING * (1 - Math.max(0, Math.min(1, ratio))));
  }
}

function stopTicker(): void {
  if (tickTimer !== null) {
    window.clearInterval(tickTimer);
    tickTimer = null;
  }
}

function addWeight(): void {
  const kg = Number(ui.weightKg);
  if (!Number.isFinite(kg) || kg < 20 || kg > 300) {
    window.alert("请输入 20 到 300 之间的体重（kg）");
    return;
  }
  const date = toDateKey();
  data.weights = data.weights.filter((item) => item.date !== date);
  data.weights.push({ date, kg: Math.round(kg * 10) / 10 });
  ui.weightKg = "";
  persist();
  render();
}

function exportData(): void {
  const blob = new Blob([exportPayload(data)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `私人健身教练-${toDateKey()}.json`;
  link.click();
  URL.revokeObjectURL(url);
}

function onClick(event: Event): void {
  const target = event.target as HTMLElement | null;
  if (!target) return;
  const stopper = target.closest("[data-stop]");
  const actionEl = target.closest<HTMLElement>("[data-action]");
  if (!actionEl) return;
  if (actionEl.classList.contains("sheet-mask") && stopper && target.closest(".sheet")) return;
  if (actionEl.classList.contains("modal-mask") && stopper && target.closest(".modal")) return;

  const action = actionEl.dataset.action;
  const id = actionEl.dataset.id ?? "";

  if (action === "tab") {
    ui.tab = (actionEl.dataset.tab as Tab) ?? "train";
    ui.trainView = "home";
    ui.sheetExerciseId = null;
    render();
    return;
  }
  if (action === "filter-body") {
    ui.bodyFilter = id as BodyPart | "all";
    render();
    return;
  }
  if (action === "filter-diff") {
    ui.diffFilter = id as Difficulty | "all";
    render();
    return;
  }
  if (action === "open-workout") {
    if (!id) return;
    ui.planId = actionEl.dataset.plan ?? null;
    ui.planDay = actionEl.dataset.day ? Number(actionEl.dataset.day) : null;
    ui.workoutId = id;
    ui.trainView = "workout";
    ui.tab = "train";
    render();
    return;
  }
  if (action === "open-plan") {
    ui.planId = id;
    ui.trainView = "plan";
    render();
    return;
  }
  if (action === "back-train") {
    if (ui.trainView === "workout" && ui.planId) {
      ui.trainView = "plan";
      ui.workoutId = null;
    } else {
      ui.trainView = "home";
      ui.workoutId = null;
      ui.planId = null;
    }
    render();
    return;
  }
  if (action === "open-exercise") {
    ui.sheetExerciseId = id;
    render();
    return;
  }
  if (action === "close-sheet") {
    ui.sheetExerciseId = null;
    render();
    return;
  }
  if (action === "start-workout") {
    startWorkout(id);
    return;
  }
  if (action === "start-plan") {
    ensurePlan(id);
    render();
    return;
  }
  if (action === "toggle-day") {
    const planId = actionEl.dataset.plan;
    const day = Number(actionEl.dataset.day);
    if (planId && Number.isFinite(day)) togglePlanDay(planId, day);
    return;
  }
  if (action === "cal-mode") {
    ui.calendarMode = id as CalendarMode;
    render();
    return;
  }
  if (action === "cal-shift") {
    const dir = Number(actionEl.dataset.dir);
    const cursor = new Date(ui.calendarCursor);
    if (ui.calendarMode === "week") cursor.setDate(cursor.getDate() + dir * 7);
    else cursor.setMonth(cursor.getMonth() + dir);
    ui.calendarCursor = cursor;
    render();
    return;
  }
  if (action === "select-day") {
    ui.selectedDay = id;
    render();
    return;
  }
  if (action === "add-weight") {
    addWeight();
    return;
  }
  if (action === "delete-weight") {
    data.weights = data.weights.filter((item) => item.date !== id);
    persist();
    render();
    return;
  }
  if (action === "rest-delta") {
    const dir = Number(actionEl.dataset.dir);
    data.settings.restSec = Math.min(60, Math.max(15, data.settings.restSec + dir));
    persist();
    render();
    return;
  }
  if (action === "toggle-voice") {
    data.settings.voice = !data.settings.voice;
    persist();
    render();
    return;
  }
  if (action === "toggle-beeps") {
    data.settings.beeps = !data.settings.beeps;
    persist();
    render();
    return;
  }
  if (action === "export-data") {
    exportData();
    return;
  }
  if (action === "ask-reset") {
    ui.confirmReset = true;
    render();
    return;
  }
  if (action === "cancel-reset") {
    ui.confirmReset = false;
    render();
    return;
  }
  if (action === "reset-data") {
    data = loadData();
    localStorage.removeItem("pfc.v1");
    data = loadData();
    ui.confirmReset = false;
    render();
    return;
  }
  if (action === "toggle-pause") {
    const player = ui.player;
    if (!player || player.phase === "done") return;
    if (player.paused) {
      player.paused = false;
      if (!(player.phase === "work" && currentMove(player).mode === "reps")) {
        player.endsAt = Date.now() + player.remaining * 1000;
      }
    } else {
      player.paused = true;
      stopSpeech();
    }
    render();
    return;
  }
  if (action === "complete-reps") {
    completeCurrentMove();
    return;
  }
  if (action === "next-move") {
    goNext();
    return;
  }
  if (action === "prev-move") {
    goPrev();
    return;
  }
  if (action === "rest-plus") {
    const player = ui.player;
    if (!player || player.phase !== "rest") return;
    player.remaining += 20;
    player.phaseTotal += 20;
    player.endsAt += 20000;
    render();
    return;
  }
  if (action === "skip-rest") {
    const player = ui.player;
    if (!player || player.phase !== "rest") return;
    startMove(player.index + 1);
    return;
  }
  if (action === "quit-player") {
    stopSpeech();
    ui.player = null;
    stopTicker();
    void releaseWakeLock();
    render();
    return;
  }
  if (action === "close-player") {
    ui.player = null;
    stopTicker();
    ui.tab = "progress";
    render();
  }
}

export function mountApp(root: HTMLElement): void {
  rootEl = root;
  rootEl.addEventListener("click", onClick);
  render();
}
