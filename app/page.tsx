"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";
import {
  type ActionKind,
  formatClock,
  formatDuration,
  getFaceByTime,
  getRating,
  useGameStore
} from "@/store/game";

type FloatText = {
  id: number;
  text: string;
};

const chiikawaImage =
  "https://images.squarespace-cdn.com/content/v1/6670add926f2a64cd00fb0e7/7828ba38-8302-4215-b4e9-2873c2a27ecc/characters%2Bchiikawa%2Bphonetic%2Band%2Bname%2Bcopy.png";

const sceneVideos: Record<ActionKind, { src: string; label: string; fit: "contain" | "cover" }> = {
  idle: {
    src: "https://media.tenor.com/wFnaxuMVwH4AAAPo/chiikawa.mp4",
    label: "待機",
    fit: "contain"
  },
  gather: {
    src: "https://media.tenor.com/ZVks9LkTKrsAAAPo/chiikawa.mp4",
    label: "拔草採集",
    fit: "cover"
  },
  hunt: {
    src: "https://media.tenor.com/zEAEbXtqgi0AAAPo/%E3%81%A1%E3%81%84%E3%81%8B%E3%82%8F-chiikawa.mp4",
    label: "討伐準備",
    fit: "contain"
  },
  eat: {
    src: "https://media.tenor.com/9I2XDO2AuqUAAAPo/chiikawa-anime.mp4",
    label: "吃東西",
    fit: "contain"
  }
};

export default function Home() {
  const {
    day,
    currentMinute,
    work,
    stress,
    coins,
    pantry,
    statuses,
    score,
    gameOver,
    gameOverReason,
    deathDetail,
    finalOvertimeMinutes,
    lastEvent,
    bestDay,
    bestHour,
    started,
    hydrateBest,
    startGame,
    restart,
    tick,
    gather,
    hunt,
    eatFood
  } = useGameStore();
  const [floatTexts, setFloatTexts] = useState<FloatText[]>([]);
  const [visualAction, setVisualAction] = useState<ActionKind>("idle");

  useEffect(() => {
    hydrateBest();
  }, [hydrateBest]);

  useEffect(() => {
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [tick]);

  const totalHours = Math.floor(finalOvertimeMinutes / 60);
  const face = useMemo(() => {
    if (gameOver && gameOverReason.includes("下班")) return "🚪";
    if (gameOver) return "😭";
    return getFaceByTime(currentMinute);
  }, [currentMinute, gameOver, gameOverReason]);

  function pushFloat(text: string) {
    const id = Date.now() + Math.random();
    setFloatTexts((current) => [...current, { id, text }]);
    window.setTimeout(() => {
      setFloatTexts((current) => current.filter((item) => item.id !== id));
    }, 1050);
  }

  function press(actionName: ActionKind, action: () => string) {
    if (!started) startGame();
    if (gameOver) return;
    const result = action();
    const shouldAnimate = !(actionName === "eat" && result.includes("買不起飯"));

    if (shouldAnimate) {
      setVisualAction(actionName);
      window.setTimeout(() => setVisualAction("idle"), actionName === "gather" ? 3600 : 2600);
    }

    pushFloat(result);
  }

  function startWithFeedback() {
    startGame();
    setVisualAction("gather");
    pushFloat("今天也要努力工作");
    window.setTimeout(() => setVisualAction("idle"), 1200);
  }

  return (
    <main
      className={`min-h-screen px-4 py-4 text-ink transition-colors duration-500 ${
        day >= 7
          ? "bg-[radial-gradient(circle_at_top,#41435f_0,#25273d_46%,#11131d_100%)]"
          : "bg-[radial-gradient(circle_at_top,#fff7bf_0,#fffaf0_34%,#d7fff2_100%)]"
      }`}
    >
      <section className="mx-auto flex min-h-[calc(100vh-2rem)] w-full max-w-[430px] flex-col overflow-hidden rounded-[28px] border-4 border-ink bg-paper shadow-soft">
        <div className="relative flex flex-1 flex-col p-4">
          <header className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xl font-black">Day {day}</p>
              <p className="mt-1 text-xs font-bold text-ink/55">
                最高紀錄 Day {bestDay} · {bestHour}hr
              </p>
            </div>
            <div className="grid grid-cols-1 gap-1 text-right text-sm font-black">
              <span className="rounded-full border-2 border-ink bg-white px-3 py-1">{score.toLocaleString()}</span>
              <span className="rounded-full border-2 border-ink bg-honey px-3 py-1">🪙 {coins}</span>
              <span className="rounded-full border-2 border-ink bg-white px-3 py-1">🍱 {pantry.length}</span>
            </div>
          </header>

          <StatusStrip statuses={statuses} />

          <div className="mt-3 text-center">
            <motion.div
              key={formatClock(currentMinute)}
              initial={{ y: -8, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              className="text-5xl font-black tracking-normal"
            >
              {formatClock(currentMinute)}
            </motion.div>
            <p className="mt-2 min-h-10 text-sm font-bold leading-tight text-ink/65">{lastEvent}</p>
          </div>

          <div className="relative mt-2 flex flex-1 items-center justify-center pb-3">
            <AnimatePresence>
              {floatTexts.map((item, index) => (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 22, scale: 0.8 }}
                  animate={{ opacity: 1, y: -92 - index * 18, scale: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute z-30 max-w-[260px] rounded-full border-2 border-ink bg-honey px-3 py-1 text-center text-xs font-black"
                >
                  {item.text}
                </motion.div>
              ))}
            </AnimatePresence>

            <ChiikawaStage action={visualAction} gameOver={gameOver} />
          </div>

          <div className="space-y-3">
            <Meter label="工作量" value={work} color="bg-coral" />
            <Meter label="壓力值" value={stress} color="bg-honey" />
          </div>

          {!started && !gameOver ? (
            <motion.button
              whileTap={{ scale: 0.96 }}
              onClick={startWithFeedback}
              className="mt-5 rounded-2xl border-4 border-ink bg-ink px-4 py-4 text-lg font-black text-white"
            >
              開始加班
            </motion.button>
          ) : null}
        </div>

        <div className="grid grid-cols-3 border-t-4 border-ink bg-white">
          <ActionButton
            active={visualAction === "gather"}
            label="採集"
            icon="🌱"
            onClick={() => press("gather", gather)}
            disabled={gameOver}
          />
          <ActionButton
            active={visualAction === "hunt"}
            label="討伐"
            icon="⚔️"
            onClick={() => press("hunt", hunt)}
            disabled={gameOver}
          />
          <ActionButton
            active={visualAction === "eat"}
            label="吃飯"
            icon="🍙"
            onClick={() => press("eat", eatFood)}
            disabled={gameOver}
          />
        </div>
      </section>

      <AnimatePresence>
        {gameOver ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-ink/70 px-5"
          >
            <motion.div
              initial={{ y: 24, scale: 0.94 }}
              animate={{ y: 0, scale: 1 }}
              className="w-full max-w-sm rounded-[26px] border-4 border-ink bg-paper p-6 text-center shadow-soft"
            >
              <div className="mx-auto h-28 w-28 overflow-hidden rounded-full border-4 border-ink bg-white">
                <img src={chiikawaImage} alt="Chiikawa result" className="h-full w-full object-contain grayscale" />
              </div>
              <h1 className="mt-4 text-3xl font-black">{gameOverReason}</h1>
              <p className="mt-2 rounded-2xl border-2 border-ink bg-white px-3 py-2 text-sm font-bold text-ink/75">
                {deathDetail}
              </p>
              <p className="mt-3 text-base font-bold text-ink/70">
                你只讓他加班 {formatDuration(finalOvertimeMinutes)}
              </p>
              <div className="mt-5 grid grid-cols-2 gap-3 text-left">
                <Result label="生存" value={`${day} 天`} />
                <Result label="總工時" value={`${totalHours} 小時`} />
                <Result label="評價" value={getRating(day)} />
                <Result label="錢幣" value={`${coins}`} />
              </div>
              <button
                onClick={restart}
                className="mt-6 w-full rounded-2xl border-4 border-ink bg-mint px-4 py-3 text-lg font-black"
              >
                再加一局
              </button>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </main>
  );
}

function StatusStrip({ statuses }: { statuses: ReturnType<typeof useGameStore.getState>["statuses"] }) {
  return (
    <div className="mt-3 min-h-10">
      {statuses.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {statuses.map((status) => (
            <span
              key={status.id}
              className={`shrink-0 rounded-full border-2 border-ink px-2 py-1 text-xs font-black ${
                status.kind === "buff" ? "bg-mint" : "bg-coral text-white"
              }`}
            >
              {status.icon} {status.name} {status.remainingTicks}s
            </span>
          ))}
        </div>
      ) : (
        <p className="rounded-full border-2 border-ink bg-white px-3 py-2 text-center text-xs font-black text-ink/45">
          小屋裡暫時很安靜
        </p>
      )}
    </div>
  );
}

function ChiikawaStage({
  action,
  gameOver
}: {
  action: ActionKind;
  gameOver: boolean;
}) {
  const scene = gameOver ? sceneVideos.idle : sceneVideos[action];

  return (
    <motion.div
      animate={{ y: action === "idle" && !gameOver ? [0, -3, 0] : 0 }}
      transition={{ duration: 1.2, repeat: action === "idle" && !gameOver ? Infinity : 0 }}
      className="relative w-full max-w-[340px]"
    >
      <div className="relative aspect-[498/283] overflow-hidden rounded-[18px] border-4 border-ink bg-[#eff9df]">
        <div className="absolute left-3 top-3 z-10 rounded-full border-2 border-ink bg-white px-3 py-1 text-xs font-black">
          {gameOver ? "結束" : scene.label}
        </div>
        <motion.video
          key={`${action}-${scene.src}`}
          src={scene.src}
          aria-label={scene.label}
          autoPlay
          muted
          playsInline
          loop
          initial={false}
          animate={{ opacity: gameOver ? 0.45 : 1, scale: 1 }}
          className={`h-full w-full ${scene.fit === "cover" ? "object-cover" : "object-contain"}`}
        />
      </div>
    </motion.div>
  );
}

function Meter({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="grid grid-cols-[64px_1fr_42px] items-center gap-2">
      <span className="text-sm font-black">{label}</span>
      <div className="h-5 overflow-hidden rounded-full border-2 border-ink bg-white">
        <motion.div
          className={`h-full ${color}`}
          animate={{ width: `${Math.max(0, Math.min(100, value))}%` }}
          transition={{ type: "spring", stiffness: 260, damping: 28 }}
        />
      </div>
      <span className="text-right text-xs font-black">{Math.round(value)}</span>
    </div>
  );
}

function ActionButton({
  active,
  label,
  icon,
  onClick,
  disabled
}: {
  active: boolean;
  label: string;
  icon: string;
  onClick: () => void;
  disabled: boolean;
}) {
  return (
    <motion.button
      whileTap={{ scale: disabled ? 1 : 0.94 }}
      onClick={onClick}
      disabled={disabled}
      className={`flex min-h-20 flex-col items-center justify-center gap-1 border-r-4 border-ink px-2 py-3 last:border-r-0 disabled:opacity-45 ${
        active ? "bg-honey" : "bg-white"
      }`}
    >
      <span className="text-2xl">{icon}</span>
      <span className="text-sm font-black">{label}</span>
    </motion.button>
  );
}

function Result({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border-2 border-ink bg-white p-3">
      <p className="text-xs font-bold text-ink/50">{label}</p>
      <p className="mt-1 text-lg font-black">{value}</p>
    </div>
  );
}
