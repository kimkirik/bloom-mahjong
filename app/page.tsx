"use client";
import {
  useState,
  useRef,
  useEffect,
  useCallback,
  type ReactNode,
  type CSSProperties,
} from "react";
import {
  Flower2,
  Music2,
  Maximize,
  Minimize,
  Volume2,
  VolumeX,
  Trophy,
  CircleHelp,
  Play,
  Pause,
  Lightbulb,
  RotateCcw,
  X,
  Check,
  Clock,
  Leaf,
  Sparkles,
  Heart,
  LogOut,
} from "lucide-react";
import {
  newGame,
  applyEvent,
  makeBoard,
  findPath,
  findPair,
  ended,
  MOTIFS,
  STAGE_SECONDS,
  STAGE_COUNT,
  LEGACY_STAGE_COUNT,
  stageTileCount,
  type GameState,
  type GameEvent,
  type Point,
} from "../lib/game";
import {
  unlockAudio,
  sound,
  setBackgroundMusic,
  stopBackgroundMusic,
  playFinaleFanfare,
  stopFinaleAudio,
  playFireworkSound,
  audioStatus,
} from "../lib/sound";
import { tileArtStyle as artStyle } from "../lib/tile-art";
type Overlay =
  | "rules"
  | "scores"
  | "pause"
  | "restart"
  | "end"
  | "clear"
  | "finale"
  | null;
type Score = {
  id: string;
  name: string;
  score: number;
  stage: number;
  matched: number;
  elapsed: number;
  reason: string;
  created_at: number;
};
type Session = { id: string; token: string; seed: number; stageCount?: number };
const fmt = (n: number) => n.toLocaleString("ko-KR");
const formatTime = (ms: number) => {
  const n = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(n / 60)).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`;
};
const formatElapsed = (ms: number) => {
  const total = Math.max(0, Math.round(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
};

function Modal({
  children,
  close,
  label,
}: {
  children: ReactNode;
  close?: () => void;
  label: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
    return () => ref.current?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className="modal"
      aria-label={label}
      onCancel={(e) => {
        e.preventDefault();
        close?.();
      }}
    >
      <div className="modal-scroll">{children}</div>
      {close && (
        <button
          className="close"
          onClick={close}
          aria-label="닫기"
          title="닫기"
        >
          <X />
        </button>
      )}
    </dialog>
  );
}
function FireworksCanvas({
  volume,
  burstTrigger,
}: {
  volume: number;
  burstTrigger: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const volumeRef = useRef(volume);
  volumeRef.current = volume;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId = 0;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);
    const onResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener("resize", onResize);

    type Particle = {
      x: number;
      y: number;
      vx: number;
      vy: number;
      alpha: number;
      decay: number;
      color: string;
      size: number;
    };
    const particles: Particle[] = [];
    const palette = [
      "#ffe875",
      "#ff85b3",
      "#8cffdb",
      "#ffd166",
      "#b8a9ff",
      "#ffffff",
      "#ff9f68",
    ];

    const spawnBurst = (cx: number, cy: number, withSound: boolean) => {
      const colorA = palette[Math.floor(Math.random() * palette.length)];
      const colorB = palette[Math.floor(Math.random() * palette.length)];
      const count = 64;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.18;
        const speed = 2.2 + Math.random() * 5.6;
        particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          alpha: 1,
          decay: 0.011 + Math.random() * 0.012,
          color: i % 2 === 0 ? colorA : colorB,
          size: 2 + Math.random() * 2.6,
        });
      }
      if (withSound) {
        const pan = (cx / Math.max(1, width)) * 2 - 1;
        playFireworkSound(volumeRef.current, pan);
      }
    };

    // Initial celebratory salvo around the center name
    spawnBurst(width * 0.25, height * 0.3, true);
    const t1 = setTimeout(() => spawnBurst(width * 0.75, height * 0.28, true), 340);
    const t2 = setTimeout(() => spawnBurst(width * 0.5, height * 0.2, true), 700);

    const interval = setInterval(() => {
      const rx = width * (0.14 + Math.random() * 0.72);
      const ry = height * (0.14 + Math.random() * 0.48);
      spawnBurst(rx, ry, true);
    }, 820);

    const render = () => {
      ctx.fillStyle = "rgba(4, 15, 24, 0.22)";
      ctx.fillRect(0, 0, width, height);
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.065;
        p.vx *= 0.985;
        p.alpha -= p.decay;
        if (p.alpha <= 0) {
          particles.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      animId = requestAnimationFrame(render);
    };
    animId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animId);
      clearTimeout(t1);
      clearTimeout(t2);
      clearInterval(interval);
      window.removeEventListener("resize", onResize);
    };
  }, [burstTrigger]);

  return <canvas ref={canvasRef} className="fireworks-canvas" aria-hidden="true" />;
}
function ArcadeFeedback({ good, combo }: { good: boolean; combo: number }) {
  const word =
    combo >= 6
      ? "FANTASTIC!"
      : combo >= 3
        ? "AMAZING!"
        : combo > 1
          ? "GREAT!"
          : "NICE!";
  return (
    <div
      className={`feedback-layer ${good ? "success-feedback" : "error-feedback"} ${combo >= 6 ? "super-combo" : ""}`}
      role="status"
      aria-live="polite"
    >
      <div className="feedback-burst" aria-hidden="true">
        {Array.from({ length: good ? 14 : 6 }, (_, i) => (
          <i
            key={i}
            style={
              {
                "--angle": `${i * (360 / (good ? 14 : 6))}deg`,
                "--delay": `${(i % 4) * 0.025}s`,
                "--distance": `${110 + (i % 3) * 30}px`,
                "--spark-color": ["#fff19a", "#ff97c1", "#99ffe1", "#ccadff"][
                  i % 4
                ],
              } as CSSProperties
            }
          >
            {good ? (i % 3 ? "✦" : "♥") : "✧"}
          </i>
        ))}
      </div>
      <div className="feedback-copy">
        {good ? (
          <>
            <span className="arcade-word" aria-hidden="true">
              {[...word].map((letter, i) => (
                <span key={i} style={{ "--letter": i } as CSSProperties}>
                  {letter}
                </span>
              ))}
            </span>
            <span className="sr-only">{word}</span>
            <span className="combo-word">
              {combo > 1 ? `${combo} COMBO!` : "딱 맞았어요!"}
            </span>
            <strong className="points-pop">
              +200<span>점</span>
            </strong>
            <span className="combo-meta">+2초</span>
          </>
        ) : (
          <>
            <span className="error-symbol" aria-hidden="true">
              !
            </span>
            <strong className="error-title">앗, 다시 한 번!</strong>
            <span className="error-explain">이 카드는 연결할 수 없어요</span>
            <span className="error-penalty">
              −10<span>초</span>
            </span>
          </>
        )}
      </div>
    </div>
  );
}
export default function Home() {
  const [game, setGame] = useState<GameState>(() => newGame(47921));
  const g = useRef(game);
  const [started, setStarted] = useState(false),
    [starting, setStarting] = useState(false),
    [overlay, setOverlay] = useState<Overlay>(null),
    [selected, setSelected] = useState<number | null>(null),
    [remaining, setRemaining] = useState(240000),
    [volume, setVolume] = useState(0.8),
    [fullscreen, setFullscreen] = useState(false),
    [notice, setNotice] = useState(""),
    [effect, setEffect] = useState<{ path: Point[]; id: number } | null>(null),
    [feedback, setFeedback] = useState(""),
    [name, setName] = useState(""),
    [saving, setSaving] = useState(false),
    [saved, setSaved] = useState(false),
    [saveError, setSaveError] = useState(""),
    [scores, setScores] = useState<Score[]>([]),
    [scoreError, setScoreError] = useState(""),
    [loadingScores, setLoadingScores] = useState(false);
  const [finaleBurst, setFinaleBurst] = useState(0);
  const [stageTest, setStageTest] = useState(false);
  const [localHostTest, setLocalHostTest] = useState(false);
  const [pickStage, setPickStage] = useState(50);
  const [localOnly, setLocalOnly] = useState(false);
  const [feedbackId, setFeedbackId] = useState(0),
    [wrongTiles, setWrongTiles] = useState<number[]>([]);
  const [combo, setCombo] = useState(0);
  const [apkMode, setApkMode] = useState(false);
  const comboRef = useRef(0),
    warningRef = useRef(false),
    tickRef = useRef(-1);
  const selectedRef = useRef<number | null>(null);
  const selectTile = useCallback((tile: number | null) => {
    selectedRef.current = tile;
    setSelected(tile);
  }, []);
  const [music, setMusic] = useState(true),
    [musicVolume, setMusicVolume] = useState(0.52);
  const session = useRef<Session | null>(null),
    events = useRef<GameEvent[]>([]),
    clock = useRef({ elapsed: 0, at: 0, running: false }),
    lock = useRef(0),
    volumeRef = useRef(volume),
    overlayRef = useRef<Overlay>(null),
    startedRef = useRef(false),
    effectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const elapsed = useCallback(
    () =>
      clock.current.elapsed +
      (clock.current.running ? performance.now() - clock.current.at : 0),
    [],
  );
  const freeze = useCallback(() => {
    clock.current = {
      elapsed: elapsed(),
      at: performance.now(),
      running: false,
    };
  }, [elapsed]);
  const resume = useCallback(() => {
    if (g.current.status === "playing")
      clock.current = {
        elapsed: clock.current.elapsed,
        at: performance.now(),
        running: true,
      };
  }, []);
  const show = useCallback(
    (next: Overlay) => {
      freeze();
      overlayRef.current = next;
      setOverlay(next);
    },
    [freeze],
  );
  const close = useCallback(() => {
    overlayRef.current = null;
    setOverlay(null);
    if (startedRef.current) resume();
  }, [resume]);
  const exitImmediately = useCallback(() => {
    freeze();
    stopBackgroundMusic();
    stopFinaleAudio();
    const appWindow = window as typeof window & {
      BloomApp?: { exitGame: () => void };
    };
    if (appWindow.BloomApp) {
      appWindow.BloomApp.exitGame();
      return;
    }
    try {
      window.open("", "_self");
      window.close();
    } catch {}
    setTimeout(() => {
      if (window.closed) return;
      const fresh = newGame(47921);
      session.current = null;
      events.current = [];
      g.current = fresh;
      setGame(fresh);
      setRemaining(fresh.remainingMs);
      selectTile(null);
      setFeedback("");
      setEffect(null);
      setWrongTiles([]);
      if (effectTimer.current) clearTimeout(effectTimer.current);
      comboRef.current = 0;
      setCombo(0);
      setSaved(false);
      setStageTest(false);
      setLocalOnly(false);
      overlayRef.current = null;
      setOverlay(null);
      startedRef.current = false;
      setStarted(false);
      setNotice("브라우저 정책으로 탭이 자동으로 닫히지 않아 처음 화면으로 돌아왔어요.");
    }, 150);
  }, [freeze, selectTile]);
  const inform = useCallback((message: string) => {
    setNotice(message);
  }, []);
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(""), 4200);
    return () => clearTimeout(t);
  }, [notice]);
  useEffect(() => {
    const appWindow = window as typeof window & { BloomApp?: unknown };
    setApkMode(
      new URLSearchParams(window.location.search).get("apk") === "1" ||
        Boolean(appWindow.BloomApp),
    );
    const host = window.location.hostname;
    setLocalHostTest(host === "127.0.0.1" || host === "localhost");
  }, []);
  // Review routes make any stage and the finale directly playable for testing.
  useEffect(() => {
    const preview = new URLSearchParams(window.location.search).get("preview");
    if (!preview) return;
    const stageMatch = /^stage(\d+)$/.exec(preview);
    if (preview === "last" || stageMatch) {
      const targetStage = stageMatch
        ? Math.min(STAGE_COUNT, Math.max(1, Number(stageMatch[1])))
        : STAGE_COUNT;
      const previewState: GameState = {
        ...newGame(9009000 + targetStage, STAGE_COUNT),
        stage: targetStage,
        board: makeBoard(9009000 + targetStage, targetStage),
        hints: targetStage === STAGE_COUNT ? 1 : 3,
        remainingMs: STAGE_SECONDS[targetStage - 1] * 1000,
        status: "playing",
      };
      g.current = previewState;
      setGame(previewState);
      setRemaining(previewState.remainingMs);
      setStarted(true);
      setStageTest(true);
      startedRef.current = true;
      clock.current = { elapsed: 0, at: performance.now(), running: true };
      return;
    }
    if (preview !== "finale") return;
    if (preview === "finale") {
      const finalState: GameState = {
        ...newGame(20261207, STAGE_COUNT),
        stage: STAGE_COUNT,
        board: Array(135).fill(-1),
        score: 854110,
        matched: 2988,
        bonus: 6500,
        status: "won",
      };
      g.current = finalState;
      setGame(finalState);
      setRemaining(finalState.remainingMs);
      setStarted(true);
      setStageTest(true);
      startedRef.current = true;
      clock.current = { elapsed: 0, at: performance.now(), running: false };
      overlayRef.current = "end";
      setOverlay("end");
      return;
    }
  }, []);
  useEffect(() => {
    volumeRef.current = volume;
  }, [volume]);
  useEffect(() => {
    try {
      const v = localStorage.getItem("bloom-volume-v1");
      if (v !== null && Number.isFinite(+v))
        setVolume(Math.min(1, Math.max(0, +v)));
    } catch {}
  }, []);
  useEffect(() => {
    try {
      const enabled = localStorage.getItem("bloom-music-v1");
      if (enabled !== null) setMusic(enabled === "true");
      const v = localStorage.getItem("bloom-music-volume-v2");
      if (v !== null && Number.isFinite(+v))
        setMusicVolume(Math.min(1, Math.max(0, +v)));
    } catch {}
  }, []);
  useEffect(() => () => stopBackgroundMusic(), []);
  useEffect(() => {
    const update = () =>
      setBackgroundMusic(
        music &&
          started &&
          !ended(game.status) &&
          overlay !== "pause" &&
          !document.hidden,
        musicVolume,
        game.stage,
      );
    update();
    document.addEventListener("visibilitychange", update);
    return () => {
      document.removeEventListener("visibilitychange", update);
    };
  }, [music, musicVolume, started, overlay, game.status, game.stage]);
  const toggleMusic = async () => {
    await unlockAudio();
    setMusic((v) => {
      try {
        localStorage.setItem("bloom-music-v1", String(!v));
      } catch {}
      return !v;
    });
  };
  const replayFinaleFanfare = useCallback(async () => {
    setFinaleBurst((n) => n + 1);
    await playFinaleFanfare(volumeRef.current);
  }, []);
  const changeMusicVolume = (v: number) => {
    setMusicVolume(v);
    try {
      localStorage.setItem("bloom-music-volume-v2", String(v));
    } catch {}
  };
  useEffect(() => {
    if (!started || overlay || game.status !== "playing") return;
    if (remaining > 30000) {
      warningRef.current = false;
      tickRef.current = -1;
      return;
    }
    if (!warningRef.current) {
      warningRef.current = true;
      sound("urgent", volumeRef.current);
    }
    const seconds = Math.ceil(remaining / 1000);
    if (seconds <= 10 && seconds > 0 && tickRef.current !== seconds) {
      tickRef.current = seconds;
      sound("tick", volumeRef.current, 11 - seconds);
    }
  }, [remaining, started, overlay, game.status]);
  const changeVolume = (v: number) => {
    setVolume(v);
    try {
      localStorage.setItem("bloom-volume-v1", String(v));
    } catch {}
  };
  const loadScores = useCallback(async () => {
    setLoadingScores(true);
    setScoreError("");
    try {
      const r = await fetch("/api/scores", { cache: "no-store" });
      const d = (await r.json()) as { scores: Score[]; error?: string };
      if (!r.ok) throw new Error(d.error);
      setScores(d.scores);
    } catch (e) {
      setScoreError(
        e instanceof Error ? e.message : "기록을 불러오지 못했습니다.",
      );
    } finally {
      setLoadingScores(false);
    }
  }, []);
  const requestLandscape = useCallback(async (full: boolean) => {
    try {
      if (full && !document.fullscreenElement)
        await document.documentElement.requestFullscreen();
      const orientation = (screen as Screen & { orientation?: { lock?: (value: string) => Promise<void> } }).orientation;
      await orientation?.lock?.("landscape");
    } catch {
      // Chrome requires a user gesture and, on many phones, fullscreen before locking.
      // The game remains usable in its responsive landscape layout when a browser declines.
    }
  }, []);
  const toggleFullscreen = useCallback(async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        // Re-entering fullscreen from an end/result screen must ask for landscape again.
        await requestLandscape(true);
      }
    } catch {
      inform("브라우저 메뉴의 전체화면 또는 F11 키를 사용해 주세요.");
    }
  }, [inform, requestLandscape]);
  useEffect(() => {
    const listener = () => setFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", listener);
    return () => document.removeEventListener("fullscreenchange", listener);
  }, []);
  const start = useCallback(
    async (full = false) => {
      if (starting) return;
      stopFinaleAudio();
      setStarting(true);
      setSaveError("");
      await unlockAudio();
      if (full) void requestLandscape(true);
      try {
        const r = await fetch("/api/sessions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ stageCount: STAGE_COUNT }),
        });
        const d = (await r.json()) as Session & { error?: string };
        if (!r.ok) throw new Error(d.error);
        session.current = d;
        events.current = [];
        const state = newGame(d.seed, d.stageCount ?? LEGACY_STAGE_COUNT);
        g.current = state;
        setGame(state);
        setRemaining(state.remainingMs);
        selectTile(null);
        setFeedback("");
        setEffect(null);
        setWrongTiles([]);
        if (effectTimer.current) clearTimeout(effectTimer.current);
        comboRef.current = 0;
        setCombo(0);
        setSaved(false);
        setStageTest(false);
        setLocalOnly(false);
        setStarted(true);
        startedRef.current = true;
        overlayRef.current = null;
        setOverlay(null);
        clock.current = { elapsed: 0, at: performance.now(), running: true };
        lock.current = 0;
        sound("start", volumeRef.current);
      } catch (e) {
        const message = e instanceof Error ? e.message : "";
        // If the score service is unavailable or lagging behind, launch a local unranked run
        // instead of leaving the player stuck at the Start button.
        const seed = crypto.getRandomValues(new Uint32Array(1))[0];
        const state = newGame(seed, STAGE_COUNT);
        session.current = null;
        events.current = [];
        g.current = state;
        setGame(state);
        setRemaining(state.remainingMs);
        selectTile(null);
        setFeedback("");
        setEffect(null);
        setWrongTiles([]);
        if (effectTimer.current) clearTimeout(effectTimer.current);
        comboRef.current = 0;
        setCombo(0);
        setSaved(false);
        setStageTest(false);
        setLocalOnly(true);
        setStarted(true);
        startedRef.current = true;
        overlayRef.current = null;
        setOverlay(null);
        clock.current = { elapsed: 0, at: performance.now(), running: true };
        lock.current = 0;
        sound("start", volumeRef.current);
      } finally {
        setStarting(false);
      }
    },
    [inform, starting, selectTile, requestLandscape],
  );
  const act = useCallback(
    (kind: GameEvent["kind"], a?: number, b?: number) => {
      const old = g.current;
      const ev: GameEvent = {
        kind,
        elapsed: Math.round(elapsed()),
        ...(a === undefined ? {} : { a, b }),
      };
      const pair =
        kind === "hint"
          ? findPair(old.board)
          : a !== undefined && b !== undefined
            ? [a, b]
            : null;
      const path = pair ? findPath(old.board, pair[0], pair[1]) : null;
      const needsShuffle =
        !!path &&
        !!pair &&
        (() => {
          const next = [...old.board];
          next[pair[0]] = -1;
          next[pair[1]] = -1;
          return next.some((tile) => tile >= 0) && !findPair(next);
        })();
      const state = applyEvent(old, ev);
      events.current.push(ev);
      g.current = state;
      setGame(state);
      setRemaining(state.remainingMs);
      selectTile(null);
      if (kind === "pair" || kind === "hint") {
        setFeedbackId((n) => n + 1);
        setWrongTiles([]);
        if (path && state.matched > old.matched) {
          comboRef.current++;
          setCombo(comboRef.current);
          sound("match", volumeRef.current, comboRef.current);
          setEffect({ path, id: Date.now() });
          setFeedback("+200  ·  +2초");
        } else {
          comboRef.current = 0;
          setCombo(0);
          setEffect(null);
          setWrongTiles([a, b].filter((n): n is number => n !== undefined));
          sound("error", volumeRef.current);
          setFeedback("연결할 수 없어요  −10초");
        }
        lock.current = performance.now() + 200;
        if (effectTimer.current) clearTimeout(effectTimer.current);
        effectTimer.current = setTimeout(
          () => {
            setEffect(null);
            setFeedback("");
            setWrongTiles([]);
          },
          path && state.matched > old.matched ? 500 : 900,
        );
      }
      if (state.status === "stageclear") {
        sound("win", volumeRef.current);
        show("clear");
      } else if (state.status === "won") {
        sound("win", volumeRef.current);
        show("end");
      } else if (ended(state.status)) {
        show("end");
      } else if (kind === "next") {
        comboRef.current = 0;
        setCombo(0);
        close();
      }
      if (needsShuffle && state.status === "playing")
        inform("연결할 수 있는 짝이 없어 카드를 자동으로 섞었어요!");
      return state;
    },
    [elapsed, show, close, selectTile, inform],
  );
  // Selection is synchronous so quick presses are not lost between React renders.
  const choose = useCallback(
    (i: number) => {
      if (
        !startedRef.current ||
        overlayRef.current ||
        g.current.status !== "playing" ||
        g.current.board[i] < 0
      )
        return;
      void unlockAudio();
      const first = selectedRef.current;
      if (first === null) {
        selectTile(i);
        sound("select", volumeRef.current);
      } else if (first === i) {
        selectTile(null);
        sound("select", volumeRef.current);
      } else act("pair", first, i);
    },
    [act, selectTile],
  );
  const hint = useCallback(() => {
    if (
      !startedRef.current ||
      overlayRef.current ||
      g.current.status !== "playing" ||
      performance.now() < lock.current
    )
      return;
    if (!g.current.hints) {
      inform("세 번의 힌트를 모두 사용했습니다.");
      return;
    }
    void unlockAudio();
    act("hint");
  }, [act, inform]);
  const openScores = useCallback(() => {
    show("scores");
    void loadScores();
  }, [show, loadScores]);
  useEffect(() => {
    if (!started) return;
    const t = setInterval(() => {
      if (!clock.current.running) return;
      const s = g.current;
      const left = Math.max(0, s.remainingMs - (elapsed() - s.elapsed));
      setRemaining(left);
      if (left <= 0 && s.status === "playing") act("timeout");
    }, 100);
    return () => clearInterval(t);
  }, [started, elapsed, act]);
  useEffect(() => {
    const visibility = () => {
      if (
        document.hidden &&
        startedRef.current &&
        clock.current.running &&
        g.current.status === "playing"
      )
        show("pause");
    };
    document.addEventListener("visibilitychange", visibility);
    return () => document.removeEventListener("visibilitychange", visibility);
  }, [show]);
  useEffect(() => {
    const listener = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        e.repeat
      )
        return;
      const key = e.key.toLowerCase();
      if (key === "f") {
        e.preventDefault();
        void toggleFullscreen();
      }
      if (key === "m") changeVolume(volumeRef.current > 0 ? 0 : 0.8);
      if (key === "h") hint();
      if (
        (key === "p" || e.code === "Space") &&
        startedRef.current &&
        g.current.status === "playing"
      ) {
        e.preventDefault();
        if (overlayRef.current === "pause") close();
        else if (!overlayRef.current) show("pause");
      }
    };
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, [close, show, hint, toggleFullscreen]);
  useEffect(() => {
    const before = (e: BeforeUnloadEvent) => {
      if (
        started &&
        (!ended(g.current.status) || (!saved && g.current.score > 0))
      ) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", before);
    return () => window.removeEventListener("beforeunload", before);
  }, [started, saved]);
  useEffect(
    () => () => {
      if (effectTimer.current) clearTimeout(effectTimer.current);
    },
    [],
  );
  const save = async () => {
    if (saving || saved) return;
    const trimmed = name.trim();
    if (!trimmed) return;
    setSaveError("");
    if (stageTest || localOnly) {
      setSaved(true);
      if (g.current.status === "won") {
        setFinaleBurst((n) => n + 1);
        show("finale");
        void playFinaleFanfare(volumeRef.current);
      }
      return;
    }
    setSaving(true);
    try {
      const r = await fetch("/api/scores", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: session.current?.id,
          token: session.current?.token,
          name: trimmed,
          events: events.current,
        }),
      });
      const data = (await r.json()) as { record: Score; error?: string };
      if (!r.ok) throw new Error(data.error);
      if (data.record.score !== g.current.score)
        throw new Error("점수 확인에 실패했습니다. 다시 시도해 주세요.");
      setSaved(true);
      if (g.current.status === "won") {
        setFinaleBurst((n) => n + 1);
        show("finale");
        void playFinaleFanfare(volumeRef.current);
      } else {
        void loadScores();
      }
    } catch (e) {
      setSaveError(
        e instanceof Error
          ? e.message
          : "점수 저장에 실패했습니다. 다시 시도해 주세요.",
      );
    } finally {
      setSaving(false);
    }
  };
  const restartCurrentStage = useCallback(async () => {
    if (starting) return;
    const currentStage = g.current.stage;
    if (currentStage <= 1) {
      await start(false);
      return;
    }
    stopFinaleAudio();
    await unlockAudio();
    const seed = crypto.getRandomValues(new Uint32Array(1))[0];
    const nextState: GameState = {
      ...newGame(seed, STAGE_COUNT),
      stage: currentStage,
      board: makeBoard(seed, currentStage),
      hints: currentStage === STAGE_COUNT ? 1 : 3,
      remainingMs: STAGE_SECONDS[currentStage - 1] * 1000,
      status: "playing",
    };
    session.current = null;
    events.current = [];
    g.current = nextState;
    setGame(nextState);
    setRemaining(nextState.remainingMs);
    selectTile(null);
    setFeedback("");
    setEffect(null);
    setWrongTiles([]);
    if (effectTimer.current) clearTimeout(effectTimer.current);
    comboRef.current = 0;
    setCombo(0);
    setSaved(false);
    setLocalOnly(true);
    setStarted(true);
    startedRef.current = true;
    overlayRef.current = null;
    setOverlay(null);
    clock.current = { elapsed: 0, at: performance.now(), running: true };
    lock.current = 0;
    sound("start", volumeRef.current);
  }, [starting, start, selectTile]);
  // WebMCP exposes the same game actions, with no test-only state changes.
  const apiRef = useRef({ start, act, show, close, elapsed });
  apiRef.current = { start, act, show, close, elapsed };
  useEffect(() => {
    type Context = {
      registerTool: (
        tool: unknown,
        options: { signal: AbortSignal },
      ) => void | Promise<void>;
    };
    const context = (document as Document & { modelContext?: Context })
      .modelContext;
    if (!context?.registerTool) return;
    const life = new AbortController();
    const register = (tool: unknown) => {
      try {
        void Promise.resolve(
          context.registerTool(tool, { signal: life.signal }),
        ).catch(() => {});
      } catch {}
    };
    register({
      name: "get_game_state",
      description: "현재 화면의 타일, 점수, 시간, 단계, 대화상자를 읽습니다.",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      annotations: { readOnlyHint: true },
      execute: () => ({
        ...g.current,
        remainingMs: Math.max(
          0,
          g.current.remainingMs -
            (apiRef.current.elapsed() - g.current.elapsed),
        ),
        overlay: overlayRef.current,
        started: startedRef.current,
        audio: audioStatus(),
      }),
    });
    register({
      name: "start_game",
      description: "새 게임을 시작합니다. 진행 중인 게임은 덮어쓰지 않습니다.",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      annotations: { readOnlyHint: false },
      execute: async () => {
        if (startedRef.current) throw new Error("이미 게임을 시작했습니다.");
        await apiRef.current.start(false);
        if (!startedRef.current) throw new Error("게임 시작 실패");
        return { started: true, stage: g.current.stage };
      },
    });
    register({
      name: "play_pairs",
      description:
        "화면의 타일 인덱스(0~119)를 이용해 순서대로 짝을 선택합니다. 잘못된 짝은 실제 게임과 같이 10초 차감합니다. 종료나 단계 완료 시 중단합니다.",
      inputSchema: {
        type: "object",
        properties: {
          pairs: {
            type: "array",
            maxItems: 60,
            items: {
              type: "array",
              items: { type: "integer", minimum: 0, maximum: 119 },
              minItems: 2,
              maxItems: 2,
            },
          },
        },
        required: ["pairs"],
        additionalProperties: false,
      },
      annotations: { readOnlyHint: false },
      execute: (input: unknown) => {
        const pairs = (input as { pairs?: unknown })?.pairs;
        if (
          !Array.isArray(pairs) ||
          pairs.length > 60 ||
          pairs.some(
            (p) =>
              !Array.isArray(p) ||
              p.length !== 2 ||
              p.some((n) => !Number.isInteger(n) || n < 0 || n >= 120),
          )
        )
          throw new Error("올바른 타일 두 개를 지정해 주세요.");
        if (
          !startedRef.current ||
          overlayRef.current ||
          g.current.status !== "playing"
        )
          throw new Error("게임을 진행 중일 때만 선택할 수 있습니다.");
        let played = 0;
        for (const [a, b] of pairs) {
          if (g.current.status !== "playing") break;
          apiRef.current.act("pair", a, b);
          played++;
        }
        return { played, status: g.current.status, score: g.current.score };
      },
    });
    return () => life.abort();
  }, []);
  const rows = Math.max(8, Math.round(game.board.length / 15));
  const jumpPreviewStage = useCallback(
    async (nextStage: number) => {
      const target = Math.min(STAGE_COUNT, Math.max(1, nextStage));
      await unlockAudio();
      const nextState: GameState = {
        ...newGame(9009000 + target, STAGE_COUNT),
        stage: target,
        board: makeBoard(9009000 + target, target),
        hints: target === STAGE_COUNT ? 1 : 3,
        remainingMs: STAGE_SECONDS[target - 1] * 1000,
        status: "playing",
      };
      g.current = nextState;
      setGame(nextState);
      setRemaining(nextState.remainingMs);
      selectTile(null);
      setFeedback("");
      setEffect(null);
      setWrongTiles([]);
      comboRef.current = 0;
      setCombo(0);
      setStageTest(true);
      setStarted(true);
      startedRef.current = true;
      overlayRef.current = null;
      setOverlay(null);
      clock.current = { elapsed: 0, at: performance.now(), running: true };
      sound("start", volumeRef.current);
    },
    [selectTile],
  );
  const count = game.board.filter((n) => n >= 0).length;
  const paused = started && !!overlay && game.status === "playing";
  return (
    <main
      className={`game-app ${!started ? "landing-mode" : ""} ${started && game.stage >= game.stageCount - 1 ? "final-garden" : ""} ${started && remaining <= 30000 && game.status === "playing" ? "time-pressure" : ""} ${combo >= 6 ? "bloom-streak" : ""}`}
    >
      <div className="garden-lights" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
        <i />
      </div>
      <header>
        <div className="brand">
          <span className="brand-flower">
            <Flower2 />
          </span>
          <b>
            라스트가든<span className="brand-sub">키릭의 짝 맞추기 사천성게임</span>
          </b>
        </div>
        <nav aria-label="게임 메뉴">
          <button onClick={openScores}>
            <Trophy /> 랭킹
          </button>
          <button onClick={() => show("rules")}>
            <CircleHelp /> 게임 방법
          </button>
          <button
            onClick={() => {
              void unlockAudio();
              changeVolume(volume ? 0 : 0.8);
            }}
            aria-label={volume ? "효과음 끄기" : "효과음 켜기"}
            aria-pressed={volume > 0}
            title="효과음 · M"
          >
            {volume ? <Volume2 /> : <VolumeX />}
          </button>
          <button
            onClick={() => void toggleMusic()}
            aria-label={music ? "배경음악 끄기" : "배경음악 켜기"}
            aria-pressed={music}
            title="오케스트라 배경음악"
          >
            <Music2 />
            <span className="music-label">배경음악</span>
          </button>
          {!apkMode && (
            <button onClick={toggleFullscreen}>
              {fullscreen ? <Minimize /> : <Maximize />}{" "}
              {fullscreen ? "화면 복귀" : "전체화면"}
            </button>
          )}
        </nav>
      </header>
      <section className="game-top">
        <div className="top-tools">
          <button
            onClick={hint}
            disabled={
              !started || !!overlay || game.status !== "playing" || !game.hints
            }
            title="힌트 · H"
          >
            <Lightbulb /> 힌트 <b>{game.hints}</b>
          </button>
          <button
            onClick={() => show("pause")}
            disabled={!started || !!overlay || game.status !== "playing"}
            title="일시정지 · P"
          >
            <Pause /> 정지
          </button>
          <button
            onClick={() => {
              if (!started) void start(false);
              else if (ended(game.status)) show("end");
              else show("restart");
            }}
          >
            {ended(game.status) ? <Trophy /> : <RotateCcw />}{" "}
            {ended(game.status) ? "결과" : "새 게임"}
          </button>
          <button
            className="exit-game"
            onClick={() => show("restart")}
            disabled={!started || !!overlay || ended(game.status)}
          >
            <LogOut /> 종료
          </button>
        </div>
        <div
          className="stage-center-badge"
          aria-label={`${game.stageCount}단계 중 ${game.stage}단계`}
        >
          {stageTest && (
            <button
              type="button"
              className="stage-step-btn"
              onClick={() => void jumpPreviewStage(game.stage - 1)}
              disabled={game.stage <= 1}
              aria-label="이전 탄"
            >
              ◀
            </button>
          )}
          <span className="stage-center-num">
            <b>{String(game.stage).padStart(2, "0")}</b>
            <small>/ {game.stageCount}탄</small>
          </span>
          {stageTest && (
            <button
              type="button"
              className="stage-step-btn"
              onClick={() => void jumpPreviewStage(game.stage + 1)}
              disabled={game.stage >= game.stageCount}
              aria-label="다음 탄"
            >
              ▶
            </button>
          )}
        </div>
        <div className="stats">
          <div className="score-stat">
            <Trophy aria-hidden="true" />
            <span>현재 점수</span>
            <strong data-testid="score" key={game.score}>
              {fmt(game.score)}
            </strong>
          </div>
          <div
            className={`timer-stat ${remaining < 30000 && started ? "urgent" : ""}`}
          >
            <Clock aria-hidden="true" />
            <span>{paused ? "일시정지" : "남은 시간"}</span>
            <strong data-testid="timer">{formatTime(remaining)}</strong>
          </div>
          <div className="tiles-stat">
            <Flower2 aria-hidden="true" />
            <span>남은 타일</span>
            <strong data-testid="tile-count">
              {count} <small>/ {stageTileCount(game.stage)}</small>
            </strong>
          </div>
        </div>
      </section>
      <section className="board-shell" aria-label="마작 게임판">
        <div className={`board ${paused ? "obscured" : ""}`}>
          <div
            className={`tile-grid ${rows === 9 ? "rows-9" : ""}`}
            role="group"
            aria-label={`15열 ${rows}행 타일`}
          >
            <div className="board-watermark" aria-hidden="true">
              <Flower2 />
              <span>짝 맞추기</span>
            </div>
            {game.board.map((type, i) => (
              <button
                data-testid={`tile-${i}`}
                data-motif={type}
                className={`tile ${selected === i ? "selected" : ""} ${wrongTiles.includes(i) ? "tile-wrong" : ""} ${type < 0 ? "removed" : ""}`}
                key={i}
                aria-label={
                  type < 0
                    ? `빈 칸 ${i + 1}`
                    : `${Math.floor(i / 15) + 1}행 ${(i % 15) + 1}열 ${MOTIFS[type]}`
                }
                aria-pressed={selected === i}
                disabled={
                  type < 0 || !started || !!overlay || game.status !== "playing"
                }
                onPointerDown={(e) => {
                  if (e.isPrimary && e.button === 0) choose(i);
                }}
                onClick={(e) => {
                  if (e.detail === 0) choose(i);
                }}
              >
                <span className="tile-face">
                  <span
                    className="tile-art"
                    style={type < 0 ? undefined : artStyle(type)}
                  />
                </span>
              </button>
            ))}
            {effect && (
              <svg
                className={`connection ${rows === 9 ? "connection-9" : ""}`}
                viewBox={`-100 -100 1700 ${rows * 100 + 200}`}
                preserveAspectRatio="none"
                aria-hidden="true"
                key={effect.id}
              >
                <polyline
                  points={effect.path
                    .map((p) => {
                      const cx =
                        p.x < 0 ? -32 : p.x >= 15 ? 1532 : p.x * 100 + 50;
                      const cy =
                        p.y < 0 ? -32 : p.y >= rows ? rows * 100 + 32 : p.y * 100 + 50;
                      return `${cx},${cy}`;
                    })
                    .join(" ")}
                  fill="none"
                  stroke="#e1ffa4"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {[effect.path[0], effect.path.at(-1)!].map((p, i) => (
                  <circle
                    key={i}
                    cx={p.x * 100 + 50}
                    cy={p.y * 100 + 50}
                    r="38"
                    fill="#f0ffcb"
                    className="burst"
                  />
                ))}
              </svg>
            )}
          </div>
        </div>
        {!started && (
          <div className="start-veil">
            <div className="start-card">
              <div className="start-bouquet" aria-hidden="true">
                {[0, 17, 3].map((type, i) => (
                  <div className={`bouquet-tile bouquet-${i}`} key={type}>
                    <span className="tile-art" style={artStyle(type)} />
                  </div>
                ))}
                <Sparkles />
              </div>
              <h1><em>라스트가든</em><span>키릭의 짝 맞추기 사천성게임</span></h1>
              <button
                className="primary landing-start"
                onClick={() => start(true)}
                disabled={starting}
              >
                <Play />
                {starting ? "정원을 준비하는 중…" : "게임 시작"}
              </button>
              <button className="text-button landing-ranking" onClick={openScores}>
                <Trophy /> 랭킹 보기
              </button>
              {localHostTest && (
                <div className="local-stage-picker">
                  <select
                    aria-label="테스트할 스테이지 선택"
                    value={pickStage}
                    onChange={(e) => setPickStage(Number(e.target.value))}
                  >
                    {Array.from({ length: STAGE_COUNT }, (_, i) => i + 1).map(
                      (s) => (
                        <option key={s} value={s}>
                          {s}탄 ({s >= 11 ? "15×9" : "15×8"})
                        </option>
                      ),
                    )}
                  </select>
                  <button
                    type="button"
                    className="text-button"
                    onClick={() => void jumpPreviewStage(pickStage)}
                  >
                    이 탄 바로 시작
                  </button>
                </div>
              )}
              <small className="landing-version">라스트가든(키릭의 짝 맞추기 사천성게임) v1.3.0 · © Kimkirik</small>
            </div>
          </div>
        )}
        <div className="time-track">
          <span
            style={{
              width: `${Math.min(100, (remaining / (STAGE_SECONDS[game.stage - 1] * 1000)) * 100)}%`,
            }}
          />
        </div>
      </section>
      {!!feedback && !overlay && (
        <ArcadeFeedback
          key={feedbackId}
          good={feedback.startsWith("+")}
          combo={combo}
        />
      )}
      {notice && (
        <div className="toast" role="status">
          {notice}
        </div>
      )}
      {overlay === "rules" && (
        <Modal label="게임 방법" close={close}>
          <span className="eyebrow">HOW TO PLAY</span>
          <h2>같은 그림, 이어지는 정원</h2>
          <p className="modal-intro">
            같은 꽃이나 과일 두 개를 클릭해 모두 없애세요.
          </p>
          <div className="rule-demo">
            <div className="mini-tile">
              <span className="tile-art" style={artStyle(0)} />
            </div>
            <div className="rule-line" />
            <div className="mini-tile">
              <span className="tile-art" style={artStyle(0)} />
            </div>
            <Check />
          </div>
          <ul className="rules">
            <li>
              <b>연결은 세 개의 직선 이내</b>
              <span>
                다른 타일을 통과하지 않고, 최대 두 번 꺾어 연결합니다. 게임판
                바깥의 빈 공간도 이용할 수 있어요.
              </span>
            </li>
            <li>
              <b>정확하게 맞출수록 여유롭게</b>
              <span>
                한 쌍을 맞추면 200점과 2초를 얻고, 잘못된 짝을 고르면 10초가
                줄어듭니다. 선택한 타일을 한 번 더 누르면 선택이 취소됩니다.
              </span>
            </li>
            <li>
              <b>힌트는 게임 전체에서 세 번</b>
              <span>
                힌트는 연결 가능한 한 쌍을 자동으로 없애며 점수와 시간을 똑같이
                받습니다. 마지막 9단계에서는 힌트가 최대 1회로 제한됩니다.
              </span>
            </li>
            <li>
              <b>{game.stageCount}개의 정원</b>
              <span>
                1~10단계는 8줄 격자에서 30장부터 다양한 모양으로 늘어나며,
                11~50단계는 한 줄을 더 얹은 9줄 격자(최대 134장)로 난이도가
                올라갑니다. 완료 시 단계 × 100점과 남은 초 × 10점이 추가됩니다.
              </span>
            </li>
            <li>
              <b>짝이 막히면 자동으로 다시 섞기</b>
              <span>
                연결할 수 있는 짝이 없으면 남은 카드를 자동으로 섞어 게임을
                계속할 수 있어요. 시간이 다 되면 이름을 입력해 점수를 저장할 수
                있어요.
              </span>
            </li>
          </ul>
          <div className="volume-control">
            <Volume2 size={18} />
            <label htmlFor="volume">효과음 크기</label>
            <input
              id="volume"
              type="range"
              min="0"
              max="1"
              step=".05"
              value={volume}
              onChange={(e) => {
                void unlockAudio();
                changeVolume(+e.target.value);
              }}
              onPointerUp={() => sound("match", volume)}
            />
          </div>
          <div className="volume-control">
            <Music2 size={18} />
            <label htmlFor="music-volume">배경음악 크기</label>
            <input
              id="music-volume"
              type="range"
              min="0"
              max="1"
              step=".05"
              value={musicVolume}
              onChange={(e) => changeMusicVolume(+e.target.value)}
            />
          </div>
          <button className="primary wide" onClick={close}>
            알겠어요
          </button>
          <p className="rules-author">만든 이 · 김키릭 (Kimkirik)</p>
        </Modal>
      )}
      {overlay === "pause" && (
        <Modal label="일시정지" close={close}>
          <div className="center-modal compact-modal">
            <h2>일시정지</h2>
            <p className="compact-sub">시간이 멈춰 있어요.</p>
            <div className="compact-actions">
              <button className="primary wide" onClick={close}>
                <Play /> 계속하기
              </button>
              <button className="text-button wide" onClick={() => show("restart")}>
                게임 마치기
              </button>
            </div>
          </div>
        </Modal>
      )}
      {overlay === "restart" && (
        <Modal label="게임 마치기" close={close}>
          <div className="exit-panel compact-exit">
            <div className="exit-panel-head">
              <h2>게임을 마칠까요?</h2>
              <p>현재 <b>{fmt(game.score)}점</b></p>
            </div>
            <div className="exit-actions compact-exit-grid">
              <button
                className="exit-action exit-restart"
                onClick={() => void restartCurrentStage()}
                disabled={starting}
              >
                <span className="exit-action-icon"><RotateCcw /></span>
                <b>새 게임</b>
              </button>
              <button className="exit-action exit-save" onClick={() => act("quit")}>
                <span className="exit-action-icon"><Trophy /></span>
                <b>점수 저장</b>
              </button>
              <button className="exit-action exit-quit" onClick={exitImmediately}>
                <span className="exit-action-icon"><LogOut /></span>
                <b>{apkMode ? "앱 종료" : "나가기"}</b>
              </button>
              <button className="exit-action exit-continue" onClick={close}>
                <span className="exit-action-icon"><Play /></span>
                <b>계속하기</b>
              </button>
            </div>
          </div>
        </Modal>
      )}
      {overlay === "clear" && (
        <Modal label="스테이지 완료">
          <div className="center-modal compact-modal">
            <h2>{game.stage}단계 정원 완성!</h2>
            <div className="result-score">
              {fmt(game.score)}
              <span>점</span>
            </div>
            <p className="compact-sub">
              완료 보너스 <b>+{fmt(game.bonus)}점</b>
            </p>
            <button className="primary wide" onClick={() => act("next")}>
              <Play /> 다음 정원으로
            </button>
          </div>
        </Modal>
      )}
      {overlay === "finale" && (
        <div className="grand-finale-stage" role="dialog" aria-modal="true" aria-label="모든 정원 완성 엔딩">
          <FireworksCanvas volume={volume} burstTrigger={finaleBurst} />
          <div className="grand-finale-content">
            <span className="grand-finale-eyebrow">GRAND GARDEN CHAMPION</span>
            <h2 className="grand-finale-name">{name.trim() || "정원의 주인공"}</h2>
            <p className="grand-finale-sub">
              {game.stageCount}개 정원 모두 클리어!
            </p>
            <div className="finale-score">
              <b>{fmt(game.score)}</b>
              <span>점</span>
            </div>
            <div className="grand-finale-actions">
              <button
                className="finale-fanfare"
                type="button"
                onClick={() => void replayFinaleFanfare()}
              >
                <Volume2 /> 팡파레·불꽃 다시 보기
              </button>
              <button
                className="primary"
                type="button"
                disabled={starting}
                onClick={() => void start(false)}
              >
                <Play /> 새 게임
              </button>
              <button
                className="text-button end-ranking-btn"
                type="button"
                onClick={() => {
                  stopFinaleAudio();
                  openScores();
                }}
              >
                <Trophy /> 랭킹 보기
              </button>
            </div>
          </div>
        </div>
      )}
      {overlay === "end" && (
        <Modal label="점수 저장" close={close}>
          <div className="center-modal end-modal compact-end">
            <h2>
              {game.status === "won"
                ? `${game.stageCount}개 정원 모두 완성!`
                : game.status === "timeout"
                  ? "시간이 다 되었어요"
                  : game.status === "stuck"
                    ? "연결할 짝이 없어요"
                    : "이번 정원 기록"}
            </h2>
            <div className="result-score">
              {fmt(game.score)}
              <span>점</span>
            </div>
            <div className="result-detail">
              <span>
                도달 <b>{game.stage}/{game.stageCount}탄</b>
              </span>
              <span>
                타일 <b>{game.matched * 2}장</b>
              </span>
            </div>
            {!saved ? (
              <form
                className="compact-save-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  void save();
                }}
              >
                <div className="compact-save-row">
                  <input
                    id="player-name"
                    aria-label="기록에 남길 이름"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="이름 입력 (최대 16자)"
                    maxLength={16}
                    required
                    autoComplete="nickname"
                    disabled={saving}
                  />
                  <button
                    className="primary"
                    type="submit"
                    disabled={saving}
                  >
                    {saving
                      ? "저장 중…"
                      : game.status === "won"
                        ? "엔딩 보기"
                        : "저장"}
                  </button>
                </div>
                {saveError && (
                  <p className="error" role="alert">
                    {saveError}
                  </p>
                )}
              </form>
            ) : (
              <div className="saved-message" role="status">
                <Check /> {name}님 점수 저장 완료!
              </div>
            )}
            <div className="end-quick-actions">
              <button
                className="primary"
                type="button"
                disabled={starting}
                onClick={() => void restartCurrentStage()}
              >
                <Play /> 새 게임
              </button>
              <button
                className="text-button end-ranking-btn"
                type="button"
                onClick={openScores}
              >
                <Trophy /> 랭킹 보기
              </button>
            </div>
          </div>
        </Modal>
      )}
      {overlay === "scores" && (
        <Modal
          label="랭킹"
          close={() => {
            if (ended(game.status) && started) show("end");
            else close();
          }}
        >
          <h2 className="ranking-heading">랭킹</h2>
          {loadingScores ? (
            <p className="empty">기록을 불러오는 중…</p>
          ) : scoreError ? (
            <div className="empty error" role="alert">
              {scoreError}
              <button className="text-button" onClick={loadScores}>
                다시 불러오기
              </button>
            </div>
          ) : scores.length === 0 ? (
            <div className="empty">
              <Leaf />
              <h3>아직 피어난 기록이 없어요.</h3>
              <p>게임을 마치고 첫 번째 점수를 남겨 보세요.</p>
            </div>
          ) : (
            <div className="score-list">
              <table className="ranking-table">
                <thead>
                  <tr>
                    <th>순위</th>
                    <th>이름</th>
                    <th>날짜</th>
                    <th>스테이지</th>
                    <th>걸린시간</th>
                  </tr>
                </thead>
                <tbody>
                  {scores.map((s, i) => (
                    <tr
                      key={s.id}
                      className={
                        s.id === session.current?.id ? "own-score" : ""
                      }
                    >
                      <td>
                        {i < 3 ? (
                          <span className={`rank-badge rank-${i + 1}`}>
                            <Trophy size={15} />
                            <b>{i + 1}</b>
                          </span>
                        ) : (
                          i + 1
                        )}
                      </td>
                      <td>
                        <b>{s.name}</b>
                        <small>{fmt(s.score)}점</small>
                      </td>
                      <td className="rank-date">
                        {new Date(s.created_at).toLocaleDateString("ko-KR")}
                      </td>
                      <td>
                        <b className="rank-stage">{s.stage}탄</b>
                      </td>
                      <td className="rank-elapsed">{formatElapsed(s.elapsed)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <button
            className="primary wide"
            onClick={() => {
              if (ended(game.status) && started) show("end");
              else close();
            }}
          >
            {started && !ended(game.status) ? "게임으로 돌아가기" : "확인"}
          </button>
        </Modal>
      )}
    </main>
  );
}
