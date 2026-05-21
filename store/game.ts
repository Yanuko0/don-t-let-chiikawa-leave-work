"use client";

import { create } from "zustand";

export type Mood = "happy" | "normal" | "cry" | "dead";
export type ActionKind = "idle" | "gather" | "hunt" | "eat";

export type FoodItem = {
  id: string;
  name: string;
  icon: string;
  stress: number;
  work: number;
  statusId?: StatusId;
};

type StatusId =
  | "sweet-focus"
  | "warm-soup"
  | "lucky-star"
  | "scared"
  | "sticky-hands"
  | "sleepy"
  | "hero-mode";

export type StatusEffect = {
  id: StatusId;
  name: string;
  icon: string;
  kind: "buff" | "debuff";
  remainingTicks: number;
  stressPerTick: number;
  workPerTick: number;
  coinMultiplier: number;
};

export type GameState = {
  day: number;
  currentMinute: number;
  work: number;
  stress: number;
  coins: number;
  pantry: FoodItem[];
  statuses: StatusEffect[];
  score: number;
  mood: Mood;
  gameOver: boolean;
  gameOverReason: string;
  deathDetail: string;
  finalOvertimeMinutes: number;
  lastEvent: string;
  bestDay: number;
  bestHour: number;
  started: boolean;
  triggeredDays: number[];
  lastAction: ActionKind;
};

type GameActions = {
  hydrateBest: () => void;
  startGame: () => void;
  restart: () => void;
  tick: () => void;
  gather: () => string;
  hunt: () => string;
  eatFood: () => string;
};

const initialMinute = 17 * 60 + 59;
const bestKey = "dont-let-chiikawa-leave-work-best";

const foods: FoodItem[] = [
  { id: "bread", name: "噴出的麵包", icon: "🥖", stress: -16, work: 0, statusId: "sweet-focus" },
  { id: "pudding", name: "布丁", icon: "🍮", stress: -28, work: 0, statusId: "warm-soup" },
  { id: "riceball", name: "飯糰", icon: "🍙", stress: -18, work: 4 },
  { id: "soup", name: "熱湯", icon: "🍲", stress: -22, work: 8, statusId: "warm-soup" },
  { id: "mushroom", name: "酸酸蘑菇", icon: "🍄", stress: 10, work: 0, statusId: "sleepy" },
  { id: "candy", name: "閃亮糖果", icon: "🍬", stress: -10, work: 0, statusId: "lucky-star" }
];

const statusBook: Record<StatusId, Omit<StatusEffect, "id">> = {
  "sweet-focus": {
    name: "甜食專注",
    icon: "✨",
    kind: "buff",
    remainingTicks: 16,
    stressPerTick: -0.45,
    workPerTick: 0,
    coinMultiplier: 1
  },
  "warm-soup": {
    name: "暖呼呼",
    icon: "♨️",
    kind: "buff",
    remainingTicks: 18,
    stressPerTick: -0.35,
    workPerTick: 0.2,
    coinMultiplier: 1
  },
  "lucky-star": {
    name: "今天很幸運",
    icon: "🌟",
    kind: "buff",
    remainingTicks: 20,
    stressPerTick: -0.2,
    workPerTick: 0,
    coinMultiplier: 1.35
  },
  "hero-mode": {
    name: "討伐氣勢",
    icon: "🔥",
    kind: "buff",
    remainingTicks: 12,
    stressPerTick: 0.1,
    workPerTick: 0,
    coinMultiplier: 1.25
  },
  scared: {
    name: "嚇到發抖",
    icon: "💦",
    kind: "debuff",
    remainingTicks: 16,
    stressPerTick: 0.9,
    workPerTick: 0,
    coinMultiplier: 1
  },
  "sticky-hands": {
    name: "手黏黏",
    icon: "🫧",
    kind: "debuff",
    remainingTicks: 14,
    stressPerTick: 0.35,
    workPerTick: 0.45,
    coinMultiplier: 1
  },
  sleepy: {
    name: "昏昏欲睡",
    icon: "💤",
    kind: "debuff",
    remainingTicks: 18,
    stressPerTick: 0.45,
    workPerTick: -0.2,
    coinMultiplier: 0.85
  }
};

const gatherEvents = [
  { text: "拔草打工，草根好深", work: 18, stress: 4, coins: 8, score: 100 },
  { text: "採棉花，袋子越裝越滿", work: 22, stress: 6, coins: 10, score: 120 },
  { text: "小屋門口長出奇怪雜草", work: 16, stress: 3, coins: 7, score: 90 },
  { text: "噴泉突然噴出麵包", work: 8, stress: -6, coins: 5, score: 130, food: "bread" },
  { text: "草叢裡撿到布丁", work: 6, stress: -10, coins: 4, score: 160, food: "pudding" },
  { text: "流星掉下閃亮糖果", work: 12, stress: -4, coins: 12, score: 220, food: "candy", status: "lucky-star" },
  { text: "古本屋給了採集指南", work: 14, stress: -8, coins: 9, score: 150 },
  { text: "鎧先生追加採集單", work: 34, stress: 12, coins: 18, score: 180 },
  { text: "黏黏草汁沾滿手", work: 26, stress: 9, coins: 14, score: 130, status: "sticky-hands" }
] as const;

const monsterEvents = [
  { name: "小怪", text: "一般怪物出現", rate: 0.78, work: 10, stressWin: 10, stressLose: 24, coinsWin: 24, coinsLose: 4, score: 260 },
  { name: "奇美拉", text: "奇美拉從陰影裡衝出來", rate: 0.58, work: 18, stressWin: 20, stressLose: 38, coinsWin: 54, coinsLose: 8, score: 520 },
  { name: "巨大怪", text: "巨大怪物壓迫感太強", rate: 0.42, work: 26, stressWin: 30, stressLose: 54, coinsWin: 92, coinsLose: 12, score: 860 },
  { name: "夢裡的恐怖怪", text: "夢裡的恐怖怪追上來", rate: 0.3, work: 36, stressWin: 42, stressLose: 68, coinsWin: 145, coinsLose: 18, score: 1250 }
] as const;

function pick<T>(list: readonly T[]) {
  return list[Math.floor(Math.random() * list.length)];
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function getHour(currentMinute: number) {
  return Math.floor((currentMinute % 1440) / 60);
}

function getMood(currentMinute: number): Mood {
  const hour = getHour(currentMinute);
  if (hour >= 3 && hour < 9) return "dead";
  if (hour >= 0 && hour < 3) return "cry";
  if (hour >= 22) return "normal";
  if (hour >= 20) return "normal";
  return "happy";
}

function getTotalOvertimeMinutes(day: number, currentMinute: number) {
  const firstDayOvertime = Math.max(0, Math.min(currentMinute, 24 * 60) - initialMinute);
  const fullDays = Math.max(0, day - 1) * 15 * 60;
  const currentDayOvertime = day > 1 ? Math.max(0, currentMinute - 9 * 60) : 0;
  return day === 1 ? firstDayOvertime : firstDayOvertime + fullDays + currentDayOvertime;
}

function getFood(id: string) {
  return foods.find((food) => food.id === id) ?? pick(foods);
}

function makeStatus(id: StatusId): StatusEffect {
  return { id, ...statusBook[id] };
}

function addStatus(current: StatusEffect[], id?: StatusId) {
  if (!id) return current;
  return [...current.filter((status) => status.id !== id), makeStatus(id)];
}

function getCoinMultiplier(current: StatusEffect[]) {
  return current.reduce((value, status) => value * status.coinMultiplier, 1);
}

function stressCause(state: GameState, fallback: string) {
  const badStatus = state.statuses
    .filter((status) => status.kind === "debuff")
    .sort((a, b) => b.stressPerTick - a.stressPerTick)[0];
  return badStatus
    ? `${fallback}。主要原因：${badStatus.icon}${badStatus.name} 持續累積壓力。`
    : fallback;
}

function saveBest(day: number, hours: number) {
  if (typeof window === "undefined") return;
  const raw = window.localStorage.getItem(bestKey);
  const current = raw ? (JSON.parse(raw) as { bestDay: number; bestHour: number }) : null;
  if (!current || day > current.bestDay || hours > current.bestHour) {
    window.localStorage.setItem(bestKey, JSON.stringify({ bestDay: day, bestHour: hours }));
  }
}

const baseState: GameState = {
  day: 1,
  currentMinute: initialMinute,
  work: 50,
  stress: 0,
  coins: 0,
  pantry: [],
  statuses: [],
  score: 0,
  mood: "happy",
  gameOver: false,
  gameOverReason: "",
  deathDetail: "",
  finalOvertimeMinutes: 0,
  lastEvent: "17:59，吉伊在小屋裡盯著門口。",
  bestDay: 0,
  bestHour: 0,
  started: false,
  triggeredDays: [],
  lastAction: "idle"
};

export const useGameStore = create<GameState & GameActions>((set, get) => ({
  ...baseState,
  hydrateBest: () => {
    if (typeof window === "undefined") return;
    const raw = window.localStorage.getItem(bestKey);
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw) as { bestDay?: number; bestHour?: number };
      set({ bestDay: parsed.bestDay ?? 0, bestHour: parsed.bestHour ?? 0 });
    } catch {
      window.localStorage.removeItem(bestKey);
    }
  },
  startGame: () => set({ started: true }),
  restart: () =>
    set((state) => ({
      ...baseState,
      bestDay: state.bestDay,
      bestHour: state.bestHour,
      started: true
    })),
  tick: () => {
    const state = get();
    if (!state.started || state.gameOver) return;

    if (state.stress >= 100) {
      const finalMinutes = getTotalOvertimeMinutes(state.day, state.currentMinute);
      const finalHours = Math.floor(finalMinutes / 60);
      saveBest(state.day, finalHours);
      set({
        gameOver: true,
        gameOverReason: "吉伊崩潰了",
        deathDetail: stressCause(state, `最後一擊：${state.lastEvent}`),
        finalOvertimeMinutes: finalMinutes,
        bestDay: Math.max(state.bestDay, state.day),
        bestHour: Math.max(state.bestHour, finalHours)
      });
      return;
    }

    const statusStress = state.statuses.reduce((total, status) => total + status.stressPerTick, 0);
    const statusWork = state.statuses.reduce((total, status) => total + status.workPerTick, 0);
    const nextStatuses = state.statuses
      .map((status) => ({ ...status, remainingTicks: status.remainingTicks - 1 }))
      .filter((status) => status.remainingTicks > 0);

    let nextMinute = state.currentMinute + 3;
    let nextDay = state.day;
    let nextWork = state.work - 2 + statusWork;
    let nextStress = clamp(state.stress + 0.2 + statusStress, 0, 120);
    let nextCoins = state.coins;
    let nextPantry = state.pantry;
    let event = state.lastEvent;
    let triggeredDays = state.triggeredDays;

    if (nextMinute >= 24 * 60) {
      nextDay += 1;
      nextMinute = 9 * 60;
      event = `Day ${nextDay}，新的上班日開始`;
    }

    if (!triggeredDays.includes(nextDay)) {
      if (nextDay === 2) {
        event = "烏薩奇送布丁，放進食物袋";
        nextStress = clamp(nextStress - 12, 0, 100);
        nextPantry = [...nextPantry, getFood("pudding")];
        triggeredDays = [...triggeredDays, nextDay];
      } else if (nextDay === 4) {
        event = "小八支援，工作突然變多";
        nextWork += 50;
        nextCoins += 20;
        triggeredDays = [...triggeredDays, nextDay];
      } else if (nextDay === 7) {
        event = "Day 7，辦公室的燈暗了下來";
        triggeredDays = [...triggeredDays, nextDay];
      }
    }

    if (nextWork <= 0) {
      const finalMinutes = getTotalOvertimeMinutes(state.day, state.currentMinute);
      const finalHours = Math.floor(finalMinutes / 60);
      saveBest(state.day, finalHours);
      set({
        work: 0,
        gameOver: true,
        gameOverReason: "吉伊下班了",
        deathDetail: "沒有新的採集、討伐或工單，小屋門打開了。",
        finalOvertimeMinutes: finalMinutes,
        bestDay: Math.max(state.bestDay, state.day),
        bestHour: Math.max(state.bestHour, finalHours),
        lastEvent: "小屋門打開了，門禁卡已感應。"
      });
      return;
    }

    if (nextStress >= 100) {
      const finalMinutes = getTotalOvertimeMinutes(state.day, state.currentMinute);
      const finalHours = Math.floor(finalMinutes / 60);
      saveBest(state.day, finalHours);
      set({
        stress: 100,
        gameOver: true,
        gameOverReason: "吉伊崩潰了",
        deathDetail: stressCause({ ...state, statuses: nextStatuses }, `最後一擊：${event}`),
        finalOvertimeMinutes: finalMinutes,
        bestDay: Math.max(state.bestDay, state.day),
        bestHour: Math.max(state.bestHour, finalHours),
        lastEvent: "壓力破表，討伐棒掉在地上。"
      });
      return;
    }

    set({
      day: nextDay,
      currentMinute: nextMinute,
      work: clamp(nextWork, 0, 100),
      stress: nextStress,
      coins: nextCoins,
      pantry: nextPantry,
      statuses: nextStatuses,
      mood: getMood(nextMinute),
      score: state.score + 1,
      lastEvent: event,
      triggeredDays,
      lastAction: "idle"
    });
  },
  gather: () => {
    const event = pick(gatherEvents);
    const food = "food" in event ? getFood(event.food) : null;
    const statusId = "status" in event ? event.status : undefined;
    const nextStatuses = addStatus(get().statuses, statusId);
    const coinGain = Math.round(event.coins * getCoinMultiplier(nextStatuses));
    const text = food ? `${event.text}：${food.icon}${food.name}` : event.text;
    set((state) => ({
      work: clamp(state.work + event.work, 0, 100),
      stress: clamp(state.stress + event.stress, 0, 100),
      coins: state.coins + coinGain,
      pantry: food ? [...state.pantry, food] : state.pantry,
      statuses: nextStatuses,
      score: state.score + event.score,
      lastEvent: text,
      lastAction: "gather"
    }));
    return text;
  },
  hunt: () => {
    const monster = pick(monsterEvents);
    const success = Math.random() < monster.rate;
    const surprise = Math.random() < 0.14;
    const statusId: StatusId | undefined = success
      ? Math.random() < 0.22
        ? "hero-mode"
        : undefined
      : surprise
        ? "scared"
        : undefined;
    const nextStatuses = addStatus(get().statuses, statusId);
    const coins = Math.round((success ? monster.coinsWin : monster.coinsLose) * getCoinMultiplier(nextStatuses));
    const stress = surprise ? monster.stressLose + 16 : success ? monster.stressWin : monster.stressLose;
    const text = success
      ? `${monster.name}討伐成功，拿到 ${coins} 金幣`
      : surprise
        ? `${monster.text}，嚇到手抖`
        : `${monster.name}討伐失敗`;
    set((state) => ({
      work: clamp(state.work + monster.work + (success ? 6 : 18), 0, 100),
      stress: clamp(state.stress + stress, 0, 100),
      coins: state.coins + coins,
      statuses: nextStatuses,
      score: state.score + (success ? monster.score : 80),
      lastEvent: text,
      lastAction: "hunt"
    }));
    return text;
  },
  eatFood: () => {
    const state = get();
    const cost = 18;
    const stolen = Math.random() < 0.06;
    const fromPantry = state.pantry[0];
    const boughtFood = fromPantry ? null : pick(foods);

    if (!fromPantry && state.coins < cost) {
      const text = "錢幣不夠，買不起飯";
      set({ lastEvent: text, lastAction: "eat" });
      return text;
    }

    if (stolen) {
      const text = "小桃鼠搶走食物，吉伊呆住了";
      set((current) => ({
        coins: fromPantry ? current.coins : current.coins - cost,
        pantry: fromPantry ? current.pantry.slice(1) : current.pantry,
        stress: clamp(current.stress + 18, 0, 100),
        statuses: addStatus(current.statuses, "scared"),
        score: current.score + 20,
        lastEvent: text,
        lastAction: "eat"
      }));
      return text;
    }

    const food = fromPantry ?? boughtFood ?? pick(foods);
    const text = `吃了${food.icon}${food.name}`;
    set((current) => ({
      coins: fromPantry ? current.coins : current.coins - cost,
      pantry: fromPantry ? current.pantry.slice(1) : current.pantry,
      stress: clamp(current.stress + food.stress, 0, 100),
      work: clamp(current.work + food.work, 0, 100),
      statuses: addStatus(current.statuses, food.statusId),
      score: current.score + 90,
      lastEvent: text,
      lastAction: "eat"
    }));
    return text;
  }
}));

export function formatClock(currentMinute: number) {
  const hour = Math.floor(currentMinute / 60) % 24;
  const minute = currentMinute % 60;
  return `${hour.toString().padStart(2, "0")}:${minute.toString().padStart(2, "0")}`;
}

export function formatDuration(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const remain = minutes % 60;
  return hours > 0 ? `${hours} 小時 ${remain} 分鐘` : `${remain} 分鐘`;
}

export function getFaceByTime(currentMinute: number) {
  const hour = getHour(currentMinute);
  if (hour >= 3 && hour < 9) return "👹";
  if (hour >= 0 && hour < 3) return "😭";
  if (hour >= 22) return "😐";
  if (hour >= 20) return "🙂";
  return "😀";
}

export function getRating(day: number) {
  if (day >= 10) return "惡魔 PM";
  if (day >= 5) return "社畜王";
  if (day >= 2) return "主管";
  return "新人";
}
