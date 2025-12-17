import React, { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence, useMotionValue, animate } from "framer-motion";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Users } from "lucide-react";

/**
 * El Impostor (1 palabra) — móvil
 * Flujo:
 * 1) Cantidad de jugadores (+ nombres opcionales)
 * 2) Categoría
 * 3) Ver carta jugador por jugador (cortina/bottom-sheet full width)
 * 4) Timer de debate (definido por el usuario)
 * 5) Votación (secuencial en un solo teléfono)
 * 6) Resultado + audio personalizado si votan mal
 *
 * Audio personalizado:
 * - Coloca tus audios en /public
 *   - /fail.mp3  (cuando fallan)
 *   - /win.mp3   (opcional, cuando aciertan)
 */

const LS_KEY = "impostor_green_party_v3";

function clamp(n, a, b) {
  return Math.max(a, Math.min(b, n));
}

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

const CATEGORIES = [
  {
    id: "comida",
    name: "Comida típica 🇭🇳",
    desc: "Baleadas, sopas y antojos.",
    emoji: "🥟",
    words: [
      "baleada",
      "pastelito",
      "nacatamal",
      "sopa de caracol",
      "tajadas",
      "chismol",
      "cuajada",
      "atol de elote",
      "rosquilla",
      "pollo chuco",
      "yuca con chicharrón",
      "pan de coco",
      "sopa marinera",
      "enchilada",
      "carne asada",
      "tamales",
    ],
  },
  {
    id: "animales",
    name: "Animales",
    desc: "Fácil y de cultura general.",
    emoji: "🦋",
    words: [
      "perro",
      "gato",
      "caballo",
      "vaca",
      "pollo",
      "pato",
      "cerdo",
      "burro",
      "conejo",
      "tortuga",
      "iguana",
      "zopilote",
      "guacamaya",
      "delfín",
      "tigre",
      "león",
    ],
  },
  {
    id: "celebridades",
    name: "Celebridades",
    desc: "Gente famosa que casi todos ubican.",
    emoji: "🌟",
    words: [
      "Shakira",
      "Bad Bunny",
      "Karol G",
      "Daddy Yankee",
      "Romeo Santos",
      "Jennifer Lopez",
      "Lionel Messi",
      "Cristiano Ronaldo",
      "Dwayne Johnson",
      "Taylor Swift",
      "Selena Gomez",
      "Ricky Martin",
      "Juan Gabriel",
      "Michael Jackson",
    ],
  },
  {
    id: "oficina",
    name: "Objetos de oficina",
    desc: "Lo típico de escuela/oficina.",
    emoji: "📎",
    words: [
      "lapicero",
      "lápiz",
      "borrador",
      "sacapuntas",
      "marcador",
      "cuaderno",
      "carpeta",
      "clip",
      "grapadora",
      "perforadora",
      "impresora",
      "computadora",
      "teclado",
      "mouse",
      "calculadora",
    ],
  },
  {
    id: "navidad",
    name: "Navidad (a lo hondureño)",
    desc: "Tradiciones y cosas de diciembre.",
    emoji: "🎄",
    words: [
      "nacimiento",
      "villancicos",
      "luces navideñas",
      "arbolito",
      "tamales",
      "ponche",
      "uvas",
      "cohetes",
      "piñata",
      "pastel",
      "cena navideña",
      "misa de gallo",
      "amigo secreto",
      "parranda",
    ],
  },
  {
    id: "marcas",
    name: "Marcas comunes en Honduras",
    desc: "Súper conocidas en el día a día.",
    emoji: "🏷️",
    words: [
      "Coca-Cola",
      "Pepsi",
      "Nestlé",
      "Maggi",
      "Bimbo",
      "Colgate",
      "Palmolive",
      "Gillette",
      "Samsung",
      "Huawei",
      "Nike",
      "Adidas",
      "Toyota",
      "Honda",
      "Banco Atlántida",
    ],
  },
  {
    id: "lugares",
    name: "Lugares (cultura general)",
    desc: "Cosas que cualquiera ubica.",
    emoji: "🗺️",
    words: [
      "escuela",
      "hospital",
      "iglesia",
      "mercado",
      "pulpería",
      "parque",
      "playa",
      "río",
      "montaña",
      "puente",
      "estadio",
      "aeropuerto",
      "terminal de buses",
      "restaurante",
      "gasolinera",
    ],
  },
  {
    id: "objetos",
    name: "Objetos de casa",
    desc: "Cocina y patio.",
    emoji: "🏠",
    words: [
      "guacal",
      "paila",
      "comal",
      "machete",
      "hamaca",
      "balde",
      "canasto",
      "abanico",
      "escoba",
      "candado",
      "sartén",
      "linterna",
    ],
  },
  {
    id: "modismos",
    name: "Modismos (picante)",
    desc: "Para amigos 😏",
    emoji: "😏",
    words: [
      "cipote",
      "alero",
      "pisto",
      "chamba",
      "bolo",
      "maje",
      "jalar",
      "chinear",
      "regatear",
      "parrandear",
      "cabal",
    ],
  },
];

function usePersistentState(initial) {
  const [state, setState] = useState(() => {
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (!raw) return initial;
      return { ...initial, ...JSON.parse(raw) };
    } catch {
      return initial;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(state));
    } catch {}
  }, [state]);

  return [state, setState];
}

function ScreenShell({ title, rightAction, children }) {
  return (
    <div className="min-h-[100svh] text-white relative overflow-hidden overscroll-none bg-gradient-to-b from-emerald-500 via-teal-500 to-lime-400">
      {/* Fondo fixed para evitar franja blanca iOS */}
      <div className="fixed inset-0 bg-gradient-to-b from-emerald-500 via-teal-500 to-lime-400" />
      <div className="fixed inset-0 opacity-[0.16] bg-[linear-gradient(to_right,rgba(255,255,255,0.28)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.28)_1px,transparent_1px)] bg-[size:28px_28px]" />
      <div className="pointer-events-none fixed -top-24 -left-24 h-72 w-72 rounded-full bg-white/25 blur-3xl" />
      <div className="pointer-events-none fixed -bottom-24 -right-24 h-80 w-80 rounded-full bg-white/20 blur-3xl" />

      <div className="relative mx-auto max-w-md w-full px-4 pt-[calc(env(safe-area-inset-top)+16px)] pb-[calc(env(safe-area-inset-bottom)+140px)]">
        <header className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2">
            <div className="h-10 w-10 rounded-2xl bg-black border border-white/10 flex items-center justify-center shadow-sm">
              <Users className="h-5 w-5" />
            </div>
            <div className="text-2xl font-extrabold tracking-tight">{title}</div>
          </div>
          <button
            onClick={rightAction}
            className="h-10 px-4 rounded-2xl bg-black border border-white/10 font-extrabold shadow-sm active:scale-[0.99]"
          >
            Reiniciar
          </button>
        </header>
        {children}
      </div>
    </div>
  );
}

function BottomBar({ left, right }) {
  return (
    <div className="fixed left-0 right-0 bottom-0 pb-[max(env(safe-area-inset-bottom),12px)] px-4 z-50">
      <div className="mx-auto max-w-md">
        <div className="rounded-3xl bg-white shadow-[0_14px_50px_rgba(0,0,0,0.25)] overflow-hidden">
          <div className="grid grid-cols-2 gap-3 p-3">
            <div className="flex items-center justify-center">{left}</div>
            <div className="flex items-center justify-center">{right}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

function BarButton({ children, onClick, variant = "dark" }) {
  const cls =
    variant === "light"
      ? "w-full h-12 rounded-[999px] bg-white text-black font-extrabold text-lg shadow-[0_16px_40px_rgba(0,0,0,0.20)] active:scale-[0.99]"
      : "w-full h-12 rounded-[999px] bg-black text-white font-extrabold text-lg shadow-[0_16px_40px_rgba(0,0,0,0.25)] active:scale-[0.99]";
  return (
    <button onClick={onClick} className={cls}>
      {children}
    </button>
  );
}

function CategoryCard({ cat, selected, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`w-full text-left rounded-3xl px-5 py-4 bg-black border shadow-sm transition active:scale-[0.99] ${
        selected ? "border-white/40" : "border-white/10"
      }`}
    >
      <div className="flex items-start gap-4">
        <div className="text-4xl leading-none">{cat.emoji}</div>
        <div className="flex-1">
          <div className="text-2xl font-extrabold tracking-tight">{cat.name}</div>
          <div className="text-white/80 text-sm mt-1">{cat.desc}</div>
        </div>
      </div>
    </button>
  );
}

function SwipeReveal({ playerLabel, categoryName, isImpostor, word, onNext }) {
  const sheetY = useMotionValue(0);
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);

  const OPEN_Y = -360;
  const THRESHOLD = 150;

  useEffect(() => {
    setOpen(false);
    setDone(false);
    sheetY.set(0);
  }, [playerLabel, categoryName, isImpostor, word, sheetY]);

  function settle(toOpen) {
    setOpen(toOpen);
    animate(sheetY, toOpen ? OPEN_Y : 0, { type: "spring", stiffness: 420, damping: 34 });
  }

  function revealAndDrop() {
    settle(true);
    window.setTimeout(() => {
      settle(false);
      setDone(true);
    }, 1400);
  }

  return (
    <div className="relative min-h-[72vh]">
      <div className="text-center">
        <div className="text-4xl font-extrabold tracking-tight text-black">{playerLabel}</div>
        <div className="text-black/70 font-semibold mt-1">Desliza para ver tu carta</div>
      </div>

      <div className="text-center px-4 mt-8">
        <div className="text-black/90 text-2xl font-extrabold">Desliza hacia arriba</div>
        <div className="text-black/90 text-2xl font-extrabold">para ver la palabra secreta</div>
        <div className="mt-3 text-3xl text-black/80">⌃</div>
      </div>

      {/* Bottom sheet full width */}
      <motion.div
        className="fixed left-0 right-0 bottom-[-10px] z-40"
        style={{ y: sheetY }}
        drag="y"
        dragConstraints={{ top: OPEN_Y, bottom: 0 }}
        dragElastic={0.05}
        onDragEnd={(e, info) => {
          const lifted = -info.offset.y;
          const toOpen = lifted > THRESHOLD;
          if (toOpen) revealAndDrop();
          else settle(false);
        }}
      >
        <div className="w-full pb-[max(env(safe-area-inset-bottom),14px)]">
          <div className="w-full rounded-t-[44px] bg-black shadow-[0_-30px_90px_rgba(0,0,0,0.45)] overflow-hidden border-t border-white/10">
            <div className="pt-4 pb-3 flex items-center justify-center">
              <div className="h-1.5 w-12 rounded-full bg-white/30" />
            </div>

            <div className="px-6 pb-8">
              <div className="text-center text-white text-3xl font-extrabold tracking-tight">{categoryName}</div>

              <AnimatePresence>
                {open && (
                  <motion.div
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 14 }}
                    transition={{ duration: 0.18 }}
                    className="mt-7"
                  >
                    <div className="rounded-3xl bg-black border border-white/10 p-5 text-center">
                      {isImpostor ? (
                        <>
                          <div className="text-white/70 text-sm">Tu rol</div>
                          <div className="mt-1 text-3xl font-extrabold text-red-300">IMPOSTOR 😈</div>
                          <div className="mt-3 text-white/70">No sabes la palabra. Improvisa con clase.</div>
                        </>
                      ) : (
                        <>
                          <div className="text-white/70 text-sm">Palabra secreta</div>
                          <div className="mt-2 text-4xl font-extrabold break-words text-white">{word}</div>
                        </>
                      )}
                    </div>
                    <div className="mt-4 text-center text-white/60 text-xs">(Se ocultará solo)</div>
                  </motion.div>
                )}
              </AnimatePresence>

              {!open && !done && <div className="mt-6 text-center text-white/70 font-semibold">Desliza hacia arriba ⌃</div>}

              {done && (
                <div className="mt-6 flex items-center justify-center">
                  <button
                    onClick={onNext}
                    className="h-12 px-10 rounded-[999px] bg-white text-black font-extrabold shadow-[0_16px_40px_rgba(0,0,0,0.25)] active:scale-[0.99]"
                  >
                    Siguiente jugador
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

function formatTime(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function tallyVotes(votes) {
  const counts = new Map();
  Object.values(votes).forEach((idx) => {
    counts.set(idx, (counts.get(idx) ?? 0) + 1);
  });
  const sorted = Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  const top = sorted[0]?.[0];
  const topCount = sorted[0]?.[1] ?? 0;
  const tie = sorted.length > 1 && sorted[1][1] === topCount;
  return { top, topCount, tie };
}

export default function App() {
  // Evita "franja blanca"/overscroll en iOS Safari
  useEffect(() => {
    document.documentElement.style.background = "#10b981";
    document.body.style.background = "#10b981";
    document.body.style.margin = "0";
    document.body.style.overscrollBehaviorY = "none";
  }, []);

  const [s, setS] = usePersistentState({
    step: "players", // players | categories | deal | timer | vote | results
    count: 5,
    names: [],
    categoryId: "comida",
    // game
    word: "",
    impostorIndex: 0,
    dealIndex: 0,
  });

  // runtime (no persistente): timer/votos
  const [runtime, setRuntime] = useState({
    seconds: 120,
    remaining: 120,
    running: false,
    starterIndex: 0,
    voterIndex: 0,
    votes: {},
    playedSound: false,
  });

  // preload audios
  const [audio] = useState(() => ({
    fail: typeof Audio !== "undefined" ? new Audio("/fail.mp3") : null,
    win: typeof Audio !== "undefined" ? new Audio("/win.mp3") : null,
  }));
  useEffect(() => {
    try {
      if (audio.fail) audio.fail.preload = "auto";
      if (audio.win) audio.win.preload = "auto";
    } catch {}
  }, [audio]);

  function playCustom(kind) {
    try {
      const a = kind === "win" ? audio.win : audio.fail;
      if (!a) return;
      a.currentTime = 0;
      a.volume = 0.9;
      a.play().catch(() => {});
    } catch {}
  }

  const category = useMemo(() => CATEGORIES.find((c) => c.id === s.categoryId) ?? CATEGORIES[0], [s.categoryId]);
  const players = useMemo(() => Array.from({ length: s.count }, (_, i) => s.names[i]?.trim() || `Jugador ${i + 1}`), [s.count, s.names]);

  // timer tick
  useEffect(() => {
    if (s.step !== "timer") return;
    if (!runtime.running) return;
    if (runtime.remaining <= 0) {
      setRuntime((r) => ({ ...r, running: false }));
      setS((x) => ({ ...x, step: "vote" }));
      return;
    }
    const t = setInterval(() => {
      setRuntime((r) => ({ ...r, remaining: Math.max(0, r.remaining - 1) }));
    }, 1000);
    return () => clearInterval(t);
  }, [s.step, runtime.running, runtime.remaining]);

  // Al entrar a votación, resetea el flujo de votación para que nunca se "pegue"
  useEffect(() => {
    if (s.step !== "vote") return;
    setRuntime((r) => ({
      ...r,
      running: false,
      voterIndex: 0,
      votes: {},
      playedSound: false,
    }));
  }, [s.step]);

  function resetAll() {
    setRuntime({
      seconds: 120,
      remaining: 120,
      running: false,
      starterIndex: 0,
      voterIndex: 0,
      votes: {},
      playedSound: false,
    });
    setS((x) => ({
      ...x,
      step: "players",
      word: "",
      dealIndex: 0,
      impostorIndex: 0,
    }));
  }

  function goCategories() {
    setS((x) => ({ ...x, step: "categories" }));
  }

  function startDeal() {
    const w = category.words[randInt(0, category.words.length - 1)] ?? "";
    const impostorIndex = randInt(0, Math.max(0, players.length - 1));
    setRuntime((r) => ({
      ...r,
      starterIndex: randInt(0, Math.max(0, players.length - 1)),
      voterIndex: 0,
      votes: {},
      running: false,
      remaining: r.seconds,
      playedSound: false,
    }));
    setS((x) => ({
      ...x,
      step: "deal",
      word: w,
      impostorIndex,
      dealIndex: 0,
    }));
  }

  
  function nextPlayer() {
    setS((x) => {
      const next = x.dealIndex + 1;
      if (next >= x.count) return { ...x, step: "timer" };
      return { ...x, dealIndex: next };
    });
  }

  // --- Screen 1: players ---
  if (s.step === "players") {
    return (
      <ScreenShell title="Jugadores" rightAction={resetAll}>
        <div className="space-y-4">
          <div className="rounded-3xl bg-black border border-white/10 shadow-sm overflow-hidden">
            <div className="px-5 py-4">
              <div className="text-white/80 text-sm mb-2">Cantidad de jugadores</div>
              <div className="flex items-center justify-between gap-3">
                <button
                  onClick={() => setS((x) => ({ ...x, count: clamp(x.count - 1, 3, 20) }))}
                  className="h-12 w-12 rounded-2xl bg-black border border-white/10 flex items-center justify-center text-2xl font-black active:scale-[0.98]"
                  aria-label="Menos"
                >
                  −
                </button>
                <div className="text-center">
                  <div className="text-5xl font-extrabold leading-none">{s.count}</div>
                  <div className="text-white/80 text-sm mt-1">mínimo 3</div>
                </div>
                <button
                  onClick={() => setS((x) => ({ ...x, count: clamp(x.count + 1, 3, 20) }))}
                  className="h-12 w-12 rounded-2xl bg-black border border-white/10 flex items-center justify-center text-2xl font-black active:scale-[0.98]"
                  aria-label="Más"
                >
                  +
                </button>
              </div>
            </div>

            <div className="h-px bg-white/10" />

            <div className="px-5 py-4">
              <div className="text-white/80 text-sm mb-2">Nombres (opcional)</div>
              <div className="space-y-2">
                {Array.from({ length: Math.min(s.count, 8) }, (_, i) => (
                  <Input
                    key={i}
                    value={s.names[i] ?? ""}
                    onChange={(e) =>
                      setS((x) => {
                        const next = [...(x.names ?? [])];
                        next[i] = e.target.value;
                        return { ...x, names: next };
                      })
                    }
                    placeholder={`Jugador ${i + 1}`}
                    className="h-12 text-base bg-black border-white/10 text-white placeholder:text-white/60 rounded-2xl"
                  />
                ))}
                {s.count > 8 && <div className="text-xs text-white/70">(Los demás quedan como Jugador 9, 10, …)</div>}
              </div>
            </div>
          </div>

          <BottomBar
            left={<BarButton onClick={goCategories}>Continuar</BarButton>}
            right={
              <div className="w-full h-12 rounded-[999px] bg-white text-black font-extrabold text-base flex items-center justify-center shadow-[0_16px_40px_rgba(0,0,0,0.20)]">
                {s.count} jugadores
              </div>
            }
          />
        </div>
      </ScreenShell>
    );
  }

  // --- Screen 2: categories ---
  if (s.step === "categories") {
    return (
      <ScreenShell title="Categorías" rightAction={resetAll}>
        <div className="space-y-4">
          <div className="space-y-3">
            {CATEGORIES.map((cat) => (
              <CategoryCard
                key={cat.id}
                cat={cat}
                selected={cat.id === s.categoryId}
                onClick={() => setS((x) => ({ ...x, categoryId: cat.id }))}
              />
            ))}
          </div>

          <BottomBar
            left={<BarButton onClick={() => setS((x) => ({ ...x, step: "players" }))}>‹ Jugadores</BarButton>}
            right={<BarButton onClick={startDeal}>Empezar ›</BarButton>}
          />
        </div>
      </ScreenShell>
    );
  }

  // --- Screen 3: deal ---
  if (s.step === "deal") {
    const currentName = players[s.dealIndex] ?? `Jugador ${s.dealIndex + 1}`;
    const isImpostor = s.dealIndex === s.impostorIndex;

    return (
      <ScreenShell title="Carta" rightAction={resetAll}>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="rounded-2xl bg-black border border-white/10 px-3 py-2">
              <div className="text-xs text-white/60">Progreso</div>
              <div className="text-sm font-extrabold text-white">{s.dealIndex + 1} / {players.length}</div>
            </div>
            <div className="text-right">
              <div className="text-xs text-black/60">Categoría</div>
              <div className="text-sm font-extrabold text-black">{category.name}</div>
            </div>
          </div>

          <SwipeReveal
            playerLabel={currentName}
            categoryName={category.name}
            isImpostor={isImpostor}
            word={s.word}
            onNext={nextPlayer}
          />
        </div>
      </ScreenShell>
    );
  }

  // --- Screen 4: timer ---
  if (s.step === "timer") {
    return (
      <ScreenShell title="Ronda" rightAction={resetAll}>
        <div className="space-y-4">
          <div className="rounded-3xl bg-black border border-white/10 p-5">
            <div className="text-white/80 text-sm">Tiempo de debate</div>
            <div className="text-white/70 text-sm mt-1">
              Empieza a dar pistas: <span className="text-white font-extrabold">{players[runtime.starterIndex] ?? `Jugador ${runtime.starterIndex + 1}`}</span>
            </div>

            <div className="mt-3 text-5xl font-extrabold text-white">{formatTime(runtime.remaining)}</div>

            <div className="mt-4 flex items-center gap-3">
              <Input
                value={Math.round(runtime.seconds / 60)}
                onChange={(e) => {
                  const mins = clamp(parseInt(e.target.value || "0", 10) || 0, 1, 20);
                  setRuntime((r) => ({ ...r, seconds: mins * 60, remaining: mins * 60 }));
                }}
                inputMode="numeric"
                className="h-12 text-base bg-black border-white/10 text-white placeholder:text-white/60 rounded-2xl w-28"
              />
              <div className="text-white/80">minutos</div>
            </div>

            <div className="mt-4 flex items-center gap-3">
              <BarButton
                onClick={() => setRuntime((r) => ({ ...r, running: !r.running, remaining: r.running ? r.remaining : r.seconds }))}
                variant={runtime.running ? "light" : "dark"}
              >
                {runtime.running ? "Pausar" : "Iniciar"}
              </BarButton>
              <button
                onClick={() => setS((x) => ({ ...x, step: "vote" }))}
                className="h-12 px-6 rounded-[999px] bg-white text-black font-extrabold shadow-[0_16px_40px_rgba(0,0,0,0.20)]"
              >
                Saltar
              </button>
            </div>
            <div className="mt-3 text-white/70 text-sm">Cuando llegue a 0, pasamos a votación.</div>
          </div>

          <BottomBar
            left={<BarButton onClick={() => setS((x) => ({ ...x, step: "categories" }))}>‹ Categorías</BarButton>}
            right={<BarButton onClick={() => setS((x) => ({ ...x, step: "vote" }))} variant="light">Votar ›</BarButton>}
          />
        </div>
      </ScreenShell>
    );
  }

  // --- Screen 5: vote ---
  if (s.step === "vote") {
    const voterName = players[runtime.voterIndex] ?? `Jugador ${runtime.voterIndex + 1}`;
    const picked = runtime.votes[runtime.voterIndex];

    return (
      <ScreenShell title="Votación" rightAction={resetAll}>
        <div className="space-y-4">
          <div className="text-center">
            <div className="text-white/80 text-sm">Vota</div>
            <div className="text-4xl font-extrabold tracking-tight">{voterName}</div>
            <div className="text-white/70 text-sm mt-1">Elige a quién expulsar.</div>
          </div>

          <div className="space-y-3">
            {players.map((name, idx) => {
              const selected = picked === idx;
              return (
                <button
                  key={idx}
                  onClick={() => setRuntime((r) => ({ ...r, votes: { ...r.votes, [r.voterIndex]: idx } }))}
                  className={`w-full rounded-3xl px-5 py-4 border shadow-sm active:scale-[0.99] text-left ${
                    selected ? "bg-white text-black border-white/30" : "bg-black text-white border-white/10"
                  }`}
                >
                  <div className="text-xl font-extrabold">{name}</div>
                  <div className={selected ? "text-black/60" : "text-white/70"}>Tocar para seleccionar</div>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3">
            <BarButton
              onClick={() => {
                if (picked === undefined) return;
                const isLast = runtime.voterIndex + 1 >= players.length;
                if (!isLast) {
                  setRuntime((r) => ({ ...r, voterIndex: r.voterIndex + 1 }));
                  return;
                }

                // Finaliza: calcula resultado y reproduce audio (con interacción del usuario)
                const votesFinal = { ...runtime.votes, [runtime.voterIndex]: picked };
                const { top, tie } = tallyVotes(votesFinal);
                const caught = !tie && top === s.impostorIndex;

                if (!caught) playCustom("fail");
                else playCustom("win");

                setRuntime((r) => ({ ...r, votes: votesFinal, playedSound: true }));
                setS((x) => ({ ...x, step: "results" }));
              }}
              variant={picked === undefined ? "light" : "dark"}
            >
              {runtime.voterIndex + 1 >= players.length ? "Ver resultado" : "Siguiente votante"}
            </BarButton>
            <div className="text-white/90 font-extrabold">{runtime.voterIndex + 1}/{players.length}</div>
          </div>
        </div>
      </ScreenShell>
    );
  }

  // --- Screen 6: results ---
  const { top, topCount, tie } = tallyVotes(runtime.votes);
  const expelledName = tie || top === undefined ? "Empate" : players[top];
  const impostorName = players[s.impostorIndex] ?? "—";
  const caught = !tie && top === s.impostorIndex;

  return (
    <ScreenShell title="Resultado" rightAction={resetAll}>
      <div className="space-y-4">
        <div className="rounded-3xl bg-black border border-white/10 p-6 text-center">
          <div className="text-white/80 text-sm">Resultado</div>
          <div className="mt-2 text-3xl font-extrabold text-white">{caught ? "¡Atraparon al impostor!" : "El impostor se salvó"}</div>
          <div className="mt-2 text-white/70">
            Expulsado: <span className="font-extrabold text-white">{expelledName}</span>
            {tie ? "" : ` (${topCount} votos)`}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3">
          <div className="rounded-3xl bg-white text-black p-5">
            <div className="text-black/60 text-sm">La palabra era</div>
            <div className="text-3xl font-extrabold break-words">{s.word}</div>
          </div>
          <div className="rounded-3xl bg-black border border-white/10 p-5">
            <div className="text-white/70 text-sm">El impostor fue</div>
            <div className="text-2xl font-extrabold text-white">{impostorName}</div>
          </div>
        </div>

        <BottomBar
          left={<BarButton onClick={() => setS((x) => ({ ...x, step: "categories" }))}>Nueva ronda</BarButton>}
          right={<BarButton onClick={resetAll} variant="light">Reiniciar</BarButton>}
        />
      </div>
    </ScreenShell>
  );
}
