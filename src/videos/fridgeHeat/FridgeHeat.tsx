import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, Line } from "../../primitives/Captions";
import { SeriesTag } from "../../primitives/SeriesTag";
import { SeriesOutro } from "../../primitives/SeriesOutro";
import { FONT, useFonts } from "../../primitives/useFonts";
import timelineJson from "../../../videos/fridge-heat/timeline.json";

const timeline = timelineJson as { duration: number; lines: Line[] };
const line = (id: string) => timeline.lines.find((l) => l.id === id)!;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z']/g, "");
const wordStart = (id: string, w: string) => line(id).words.find((x) => norm(x.text).startsWith(w))!.start;

// palette: night kitchen in slate green-grey, ice cyan = cold, ember red-orange = heat
const ICE = "#5fd8ff";
const HEAT = "#ff6a3d";
const EMBER = "#ffb347";
const INK = "#f1fbff";
const DIM = "rgba(241,251,255,0.68)";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.inOut(Easing.cubic);

const HOOK = line("hook");
const METER = line("meter");
const BREAK = line("break");
const BOIL = line("boil");
const DUMP = line("dump");
const DOOR = line("door");
const PAYOFF = line("payoff");
const T_TOUCH = wordStart("hook", "touch");
const T_WARM = wordStart("hook", "warm");
const T_FOUR = wordStart("meter", "four");
const T_FORTY = wordStart("meter", "forty");
const T_NOTHING = wordStart("break", "nothing");
const T_STOP = wordStart("break", "stop");
const T_CREEPS = wordStart("break", "creeps");
const T_BOILS = wordStart("boil", "boils");
const T_SOAK = wordStart("boil", "soaking");
const T_SQUEEZE = wordStart("dump", "squeezes");
const T_HOT = wordStart("dump", "hot");
const T_COILS = wordStart("dump", "coils");
const T_DUMPW = wordStart("dump", "dump");
const T_LEAVE = wordStart("door", "leave");
const T_OPEN = wordStart("door", "open");
const T_WARMER = wordStart("door", "warmer");
const T_MOVES = wordStart("payoff", "moves");

const rnd = (i: number) => {
  const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};
const mix = (a: string, b: string, k: number) => {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const A = p(a);
  const B = p(b);
  const c = A.map((v, i) => Math.round(v + (B[i] - v) * Math.max(0, Math.min(1, k))));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
};

const Tag: React.FC<{ x: number; y: number; o: number; color?: string; size?: number; children: React.ReactNode }> = ({
  x,
  y,
  o,
  color = INK,
  size = 38,
  children,
}) =>
  o <= 0.001 ? null : (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        transform: "translate(-50%, -50%)",
        fontFamily: FONT,
        fontWeight: 700,
        fontSize: size,
        letterSpacing: 3,
        color,
        opacity: o,
        whiteSpace: "nowrap",
        textShadow: "0 3px 14px rgba(0,0,0,0.95)",
      }}
    >
      {children}
    </div>
  );

// ---------- the refrigerant loop (one polyline, sampled by length) ----------
const EVAP: [number, number][] = [];
for (let k = 0; k <= 6; k++) {
  const y = 548 + k * 14;
  EVAP.push(k % 2 === 0 ? [300, y] : [615, y]);
  EVAP.push(k % 2 === 0 ? [615, y] : [300, y]);
}
const COIL: [number, number][] = [];
for (let k = 0; k < 13; k++) {
  const y = 1150 - k * 50;
  COIL.push(k % 2 === 0 ? [712, y] : [768, y]);
}
const LOOP: [number, number][] = [
  [290, 505],
  [290, 548],
  ...EVAP.slice(0),
  [615, 632],
  [664, 632],
  [664, 1200],
  [622, 1218], // compressor
  [740, 1210],
  [740, 1165],
  ...COIL,
  [740, 520],
  [740, 495],
  [290, 495],
];
const SEG = LOOP.slice(1).map((p, i) => Math.hypot(p[0] - LOOP[i][0], p[1] - LOOP[i][1]));
const TOTAL = SEG.reduce((a, b) => a + b, 0);
const CUM = SEG.reduce<number[]>((acc, s) => [...acc, acc[acc.length - 1] + s], [0]);
const at = (u: number) => {
  const d = (((u % 1) + 1) % 1) * TOTAL;
  let i = 0;
  while (i < SEG.length - 1 && CUM[i + 1] < d) i++;
  const k = (d - CUM[i]) / SEG[i];
  return { x: LOOP[i][0] + (LOOP[i + 1][0] - LOOP[i][0]) * k, y: LOOP[i][1] + (LOOP[i + 1][1] - LOOP[i][1]) * k };
};
const fracOf = (idx: number) => CUM[idx] / TOTAL;
const U_EVAP_END = fracOf(2 + EVAP.length - 1);
const U_COMP = fracOf(2 + EVAP.length + 3);
const U_COIL_END = fracOf(2 + EVAP.length + 6 + COIL.length - 1);
// temperature of the refrigerant along the loop: 0 = cold, 1 = hot
const tempAt = (u: number) => {
  if (u < U_EVAP_END) return 0.05 + 0.15 * (u / U_EVAP_END);
  if (u < U_COMP) return 0.25;
  if (u < U_COMP + 0.03) return 1;
  if (u < U_COIL_END) return 1 - 0.55 * ((u - U_COMP) / (U_COIL_END - U_COMP));
  return 0.4 - 0.35 * ((u - U_COIL_END) / (1 - U_COIL_END));
};
const LOOP_D = "M " + LOOP.map((p) => `${p[0]} ${p[1]}`).join(" L ");

const HeatWave: React.FC<{ x: number; y: number; len: number; angle: number; o: number; t: number; color?: string; w?: number }> = ({ x, y, len, angle, o, t, color = HEAT, w = 7 }) => {
  if (o <= 0.01) return null;
  const pts = Array.from({ length: 16 }, (_, i) => {
    const s = (i / 15) * len;
    return `${s} ${10 * Math.sin(s / 14 - t * 12)}`;
  }).join(" L ");
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle})`} opacity={o}>
      <path d={`M ${pts}`} stroke={color} strokeWidth={w} fill="none" strokeLinecap="round" />
      <path d={`M ${len - 4} -16 L ${len + 18} 0 L ${len - 4} 16`} stroke={color} strokeWidth={w} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
};

export const FridgeHeat: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  // ---- pump state and flow ----
  const pumpOff = t >= T_STOP && t < BOIL.start + 0.1;
  // integrate the flow position piecewise so it stops cleanly when the pump is off
  const flowU = (() => {
    const a = Math.min(t, T_STOP) * 0.11;
    const b = t > BOIL.start + 0.1 ? (t - BOIL.start - 0.1) * 0.11 : 0;
    return a + b;
  })();

  // ---- inside temperature (the meter) ----
  const cooled = interpolate(t, [METER.start, T_FORTY + 0.5], [20, 4], { ...clamp, easing: Easing.out(Easing.quad) });
  const rise = interpolate(t, [T_STOP + 0.2, BREAK.end + 0.3], [0, 7], clamp);
  const recover = interpolate(t, [BOIL.start + 0.3, DUMP.start + 0.5], [0, 7], { ...clamp, easing: ease });
  const doorRise = interpolate(t, [T_OPEN, PAYOFF.start], [0, 5], clamp);
  const inside = cooled + rise - recover + doorRise;
  const insideF = inside * 1.8 + 32;
  const coldTint = interpolate(inside, [4, 20], [1, 0], clamp);

  // ---- hook: the hand ----
  const handIn = interpolate(t, [0, T_TOUCH + 0.35], [0.0001, 1], { ...clamp, easing: Easing.out(Easing.cubic) }) * interpolate(t, [HOOK.end, HOOK.end + 0.5], [1, 0], { ...clamp, easing: ease });
  const touchFlash = interpolate(t, [T_TOUCH + 0.3, T_TOUCH + 0.45, T_TOUCH + 1.2], [0, 1, 0.3], clamp) * (t < METER.start ? 1 : 0);
  const warmPop = spring({ frame: frame - Math.round(T_WARM * fps), fps, config: { damping: 10, stiffness: 180 } });

  // ---- coil heat glow over time ----
  const backHeat = Math.max(
    0.55 + 0.25 * Math.sin(t * 4),
    interpolate(t, [T_COILS - 0.2, T_DUMPW + 0.3], [0.5, 1], clamp),
  ) * (pumpOff ? interpolate(t, [T_STOP, T_STOP + 1.5], [1, 0.2], clamp) : 1);
  const kitchenWaves = interpolate(t, [T_DUMPW - 0.1, T_DUMPW + 0.3], [0, 1], clamp);
  const doorOpen = interpolate(t, [T_OPEN - 0.25, T_OPEN + 0.25], [0, 1], { ...clamp, easing: Easing.out(Easing.back(1.3)) }) * interpolate(t, [PAYOFF.start + 0.6, PAYOFF.start + 1.2], [1, 0], clamp);
  const hit = interpolate(t, [T_WARMER - 0.05, T_WARMER + 0.08, T_WARMER + 0.6], [0, 1, 0], clamp);
  const bigHeat = interpolate(t, [T_WARMER - 0.1, T_WARMER + 0.3], [0, 1], clamp);

  // ---- camera ----
  const zBoil = interpolate(t, [BOIL.start - 0.3, BOIL.start + 0.4], [0, 1], { ...clamp, easing: ease }) * interpolate(t, [DUMP.start - 0.2, DUMP.start + 0.4], [1, 0], { ...clamp, easing: ease });
  const zDump = interpolate(t, [DUMP.start - 0.2, DUMP.start + 0.4], [0, 1], { ...clamp, easing: ease }) * interpolate(t, [DOOR.start - 0.2, DOOR.start + 0.5], [1, 0], { ...clamp, easing: ease });
  const drift = interpolate(t, [0, HOOK.end, METER.end, T_STOP, BREAK.end + 0.2, BOIL.start + 0.4], [1.0, 1.06, 1.0, 1.0, 1.14, 1.0], { ...clamp, easing: ease });
  const scale = drift + 0.35 * zBoil + 0.3 * zDump - 0.06 * interpolate(t, [DOOR.start, DOOR.start + 0.6], [0, 1], clamp);
  const ox = 520 + (470 - 520) * zBoil + (700 - 520) * zDump;
  const oy = 880 + (640 - 880) * zBoil + (1050 - 880) * zDump;
  const warmTint = interpolate(t, [T_STOP + 0.2, BREAK.end + 0.3, BOIL.start + 0.3, DUMP.start + 0.3], [0, 1, 1, 0], clamp);
  const shake = 16 * hit;

  // ---- HUD visibility ----
  const titleOut = interpolate(t, [HOOK.end + 0.05, HOOK.end + 0.4], [0, 1], clamp);
  const thermoO = interpolate(t, [METER.start - 0.1, METER.start + 0.3], [0, 1], clamp) * interpolate(t, [DOOR.start - 0.2, DOOR.start + 0.1], [1, 0], clamp) * (1 - Math.max(zBoil, zDump));
  const kitchenO = interpolate(t, [DOOR.start, DOOR.start + 0.3], [0, 1], clamp) * interpolate(t, [PAYOFF.start - 0.2, PAYOFF.start + 0.1], [1, 0], clamp);
  const endA = spring({ frame: frame - Math.round(PAYOFF.start * fps), fps, config: { damping: 15, stiffness: 160 } });
  const endB = spring({ frame: frame - Math.round(T_MOVES * fps), fps, config: { damping: 11, stiffness: 170 } });
  const kitchenLevel = interpolate(t, [DOOR.start, T_OPEN, T_WARMER + 0.4], [0.35, 0.42, 0.9], clamp) + 0.02 * Math.sin(t * 10);

  // food heat flowing into the pipes
  const soak = interpolate(t, [T_SOAK - 0.2, T_SOAK + 0.2], [0, 1], clamp) * interpolate(t, [DUMP.start + 0.3, DUMP.start + 0.8], [1, 0], clamp);
  const bubbles = interpolate(t, [T_BOILS - 0.1, T_BOILS + 0.2], [0, 1], clamp) * interpolate(t, [DUMP.start + 0.3, DUMP.start + 0.8], [1, 0.3], clamp);
  const squeeze = t > T_SQUEEZE - 0.1 ? 0.5 + 0.5 * Math.sin((t - T_SQUEEZE) * 14) : 0;
  const squeezeO = interpolate(t, [T_SQUEEZE - 0.1, T_SQUEEZE + 0.2], [0, 1], clamp) * interpolate(t, [DOOR.start, DOOR.start + 0.4], [1, 0.4], clamp);

  return (
    <AbsoluteFill style={{ background: "linear-gradient(180deg, #1c2a26 0%, #15201d 60%, #0b1210 100%)", overflow: "hidden" }}>
      <Audio src={staticFile("fridge-heat/narration.wav")} />
      <Audio src={staticFile("fridge-heat/bed.wav")} volume={0.6} />

      {/* kitchen tiles */}
      <svg width={1080} height={1920} style={{ position: "absolute", opacity: 0.12 }}>
        {Array.from({ length: 16 }, (_, r) => (
          <line key={`h${r}`} x1={0} x2={1080} y1={120 + r * 90} y2={120 + r * 90} stroke={INK} strokeWidth={2} />
        ))}
        {Array.from({ length: 13 }, (_, c) => (
          <line key={`v${c}`} y1={0} y2={1920} x1={c * 90} x2={c * 90} stroke={INK} strokeWidth={2} />
        ))}
      </svg>
      {/* warm kitchen air tint that grows */}
      <AbsoluteFill style={{ background: `radial-gradient(ellipse at 80% 60%, rgba(255,106,61,${0.08 + 0.2 * kitchenWaves + 0.25 * bigHeat}) 0%, rgba(255,106,61,0) 60%)` }} />

      {/* ===== WORLD ===== */}
      <AbsoluteFill style={{ transform: `translate(${Math.sin(frame * 2.3) * shake}px, ${Math.cos(frame * 1.9) * shake}px) scale(${scale})`, transformOrigin: `${ox}px ${oy}px` }}>
        <svg width={1080} height={1920} style={{ position: "absolute", overflow: "visible" }}>
          <defs>
            <linearGradient id="cavity" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={mix("#2a3431", "#123a4a", coldTint)} />
              <stop offset="100%" stopColor={mix("#202a27", "#0d2c3a", coldTint)} />
            </linearGradient>
            <radialGradient id="glowHot">
              <stop offset="0%" stopColor={HEAT} stopOpacity={0.8} />
              <stop offset="100%" stopColor={HEAT} stopOpacity={0} />
            </radialGradient>
          </defs>
          {/* floor */}
          <rect x={-300} y={1300} width={1680} height={40} fill="#0e1714" />
          {/* glow behind the back coils */}
          <ellipse cx={745} cy={840} rx={150 + 80 * bigHeat} ry={380} fill="url(#glowHot)" opacity={0.25 + 0.5 * backHeat * 0.6 + 0.4 * touchFlash} />

          {/* fridge body (side cut-away) */}
          <rect x={250} y={460} width={440} height={840} rx={26} fill="#d9e2df" />
          <rect x={276} y={486} width={378} height={668} rx={12} fill="url(#cavity)" />
          <rect x={276} y={1170} width={378} height={110} rx={10} fill="#1d2523" />
          {/* frost inside when cold */}
          <rect x={276} y={486} width={378} height={668} rx={12} fill="none" stroke={ICE} strokeWidth={10} opacity={0.6 * coldTint} />
          <rect x={276} y={486} width={378} height={668} rx={12} fill={HEAT} opacity={0.28 * warmTint} />
          {Array.from({ length: 22 }, (_, k) => {
            const side = k % 3;
            const x = side === 0 ? 290 : side === 1 ? 640 : 300 + rnd(k) * 330;
            const y = side === 2 ? 1140 : 660 + rnd(k + 7) * 470;
            const g = interpolate(coldTint, [k / 24, k / 24 + 0.15], [0, 1], clamp) * (1 - warmTint);
            return g > 0.01 ? (
              <g key={`fr${k}`} transform={`translate(${x} ${y}) rotate(${rnd(k) * 90}) scale(${g})`} opacity={0.9}>
                <path d="M -14 0 L 14 0 M 0 -14 L 0 14 M -10 -10 L 10 10 M -10 10 L 10 -10" stroke="#dff6ff" strokeWidth={4} strokeLinecap="round" />
              </g>
            ) : null;
          })}
          {/* shelves and food */}
          <rect x={290} y={820} width={350} height={10} rx={4} fill="rgba(241,251,255,0.35)" />
          <rect x={290} y={1010} width={350} height={10} rx={4} fill="rgba(241,251,255,0.35)" />
          <g>
            <rect x={320} y={880} width={70} height={130} rx={6} fill="#f4f1e6" />
            <path d="M 320 880 L 355 846 L 390 880 Z" fill="#e5e0cc" />
            <rect x={330} y={920} width={50} height={30} fill={ICE} opacity={0.7} />
            <circle cx={450} cy={985} r={24} fill="#e0473a" />
            <circle cx={498} cy={988} r={22} fill="#7cc84a" />
            <rect x={545} y={900} width={46} height={110} rx={14} fill="#3f8f6a" />
            <rect x={556} y={880} width={24} height={26} rx={6} fill="#3f8f6a" />
            <rect x={330} y={1070} width={140} height={74} rx={10} fill="#f2a65a" />
            <rect x={490} y={1084} width={120} height={60} rx={30} fill="#c9d6ff" opacity={0.85} />
          </g>
          {/* door (front, left side) */}
          <g transform={`translate(${-150 * doorOpen} 0)`} opacity={1 - 0.55 * doorOpen}>
            <rect x={214} y={466} width={42} height={828} rx={12} fill="#b9c6c2" stroke="#e9f1ee" strokeWidth={3} />
            <rect x={196} y={620} width={14} height={150} rx={6} fill="#8a9894" />
          </g>
          {/* cold air spilling out of the open door */}
          {doorOpen > 0.02 &&
            Array.from({ length: 7 }, (_, k) => {
              const ph = (t * 0.7 + k / 7) % 1;
              const y = 600 + k * 90 + 120 * ph;
              return <path key={k} d={`M 250 ${y} C ${200 - 80 * ph} ${y + 20} ${160 - 120 * ph} ${y + 60} ${120 - 120 * ph} ${y + 120 * ph + 60}`} stroke={ICE} strokeWidth={8} fill="none" strokeLinecap="round" opacity={doorOpen * (1 - ph) * 0.8} />;
            })}

          {/* the refrigerant loop */}
          <path d={LOOP_D} stroke="#56615e" strokeWidth={18} fill="none" strokeLinejoin="round" />
          <path d={LOOP_D} stroke="#0f1614" strokeWidth={10} fill="none" strokeLinejoin="round" />
          {Array.from({ length: 70 }, (_, k) => {
            const u = k / 70 + flowU;
            const p = at(u);
            const uu = ((u % 1) + 1) % 1;
            const temp = tempAt(uu);
            const inEvap = uu < U_EVAP_END;
            const r = inEvap && bubbles > 0 ? 6 + 5 * bubbles * (0.5 + 0.5 * Math.sin(t * 9 + k)) : 6;
            return <circle key={k} cx={p.x} cy={p.y} r={r} fill={mix(ICE, HEAT, temp)} opacity={pumpOff ? 0.55 : 1} />;
          })}
          {/* back coil glow */}
          {COIL.slice(1).map((p, k) => (
            <line key={k} x1={COIL[k][0]} y1={COIL[k][1]} x2={p[0]} y2={p[1]} stroke={HEAT} strokeWidth={16} strokeLinecap="round" opacity={0.25 + 0.55 * backHeat * (0.7 + 0.3 * Math.sin(t * 6 + k))} />
          ))}
          {/* compressor (the pump) */}
          <g transform={`translate(622 1222) scale(${1 - 0.08 * squeeze * squeezeO}, ${1 + 0.06 * squeeze * squeezeO})`}>
            <ellipse cx={0} cy={0} rx={54} ry={44} fill={pumpOff ? "#4a5552" : "#2b3633"} stroke={pumpOff ? "#ff5b5b" : EMBER} strokeWidth={5} />
            <ellipse cx={0} cy={0} rx={54} ry={44} fill={HEAT} opacity={0.4 * squeezeO * squeeze} />
          </g>
          {pumpOff && <path d="M 592 1192 l 60 60 M 652 1192 l -60 60" stroke="#ff5b5b" strokeWidth={10} strokeLinecap="round" />}

          {/* heat creeping in through the walls when the pump stops */}
          {[560, 700, 860, 1020].map((y, k) => (
            <HeatWave key={`in${k}`} x={150} y={y} len={110} angle={0} o={interpolate(t, [T_STOP + 0.2 + k * 0.1, T_CREEPS + 0.2], [0, 1], clamp) * interpolate(t, [BOIL.start, BOIL.start + 0.4], [1, 0], clamp)} t={t + k} />
          ))}
          {[600, 800, 1000].map((y, k) => (
            <HeatWave key={`in2${k}`} x={850} y={y} len={110} angle={180} o={interpolate(t, [T_STOP + 0.3 + k * 0.1, T_CREEPS + 0.3], [0, 1], clamp) * interpolate(t, [BOIL.start, BOIL.start + 0.4], [1, 0], clamp)} t={t + k * 2} />
          ))}
          {/* food heat soaking up into the cold pipes */}
          {soak > 0.01 &&
            Array.from({ length: 16 }, (_, k) => {
              const ph = (t * 0.8 + rnd(k)) % 1;
              const x0 = 330 + rnd(k + 9) * 280;
              const y0 = 990 - rnd(k + 3) * 120;
              return <circle key={k} cx={x0 + 10 * Math.sin(t * 5 + k)} cy={y0 + (600 - y0) * ph} r={9} fill={EMBER} opacity={soak * Math.sin(ph * Math.PI)} />;
            })}
          {/* heat waves out of the back into the kitchen */}
          {[580, 720, 860, 1000].map((y, k) => (
            <HeatWave key={`out${k}`} x={800} y={y} len={90 + 40 * bigHeat} angle={-8 + 4 * k} o={Math.max(kitchenWaves, 0.6 * touchFlash) * (pumpOff ? 0 : 1)} t={t + k} w={7 + 4 * bigHeat} />
          ))}
          {/* the hand (hook) */}
          {t < HOOK.end + 0.6 && (
            <g transform={`translate(${interpolate(t, [0, T_TOUCH + 0.35, HOOK.end, HOOK.end + 0.5], [940, 790, 790, 1200], { ...clamp, easing: ease })} 800)`}>
              <rect x={20} y={-46} width={260} height={92} rx={40} fill="#d9a07c" />
              {[-30, -8, 14, 36].map((y, k) => (
                <rect key={k} x={-14 + (k === 0 ? 8 : 0)} y={y - 9} width={70} height={18} rx={9} fill="#d9a07c" />
              ))}
              <rect x={150} y={-56} width={150} height={112} rx={20} fill="#3c5a8a" />
            </g>
          )}
          {/* flash at the climax */}
        </svg>

        {/* world labels */}
        <Tag x={790} y={1250} o={interpolate(t, [T_WARM - 0.1, T_WARM + 0.2], [0, 1], clamp) * (1 - titleOut) * Math.min(1, warmPop)} color={HEAT} size={48}>
          WARM!
        </Tag>
        <Tag x={465} y={760} o={interpolate(t, [T_NOTHING, T_NOTHING + 0.3, T_STOP - 0.1, T_STOP + 0.1], [0, 1, 1, 0], clamp)} color={INK} size={38}>
          NO COLD-MAKER
        </Tag>
        <Tag x={622} y={1345} o={interpolate(t, [T_STOP, T_STOP + 0.2], [0, 1], clamp) * interpolate(t, [BOIL.start, BOIL.start + 0.3], [1, 0], clamp)} color="#ff5b5b" size={36}>
          PUMP OFF
        </Tag>
        <Tag x={470} y={690} o={bubbles * zBoil} color={ICE} size={34}>
          LIQUID BOILS · COLD
        </Tag>
        <Tag x={470} y={760} o={soak * zBoil} color={EMBER} size={34}>
          FOOD'S HEAT
        </Tag>
        <Tag x={420} y={1228} o={squeezeO * zDump * (t > T_SQUEEZE ? 1 : 0)} color={EMBER} size={34}>
          SQUEEZED · HOT
        </Tag>
        <Tag x={830} y={470} o={interpolate(t, [T_COILS - 0.1, T_COILS + 0.2], [0, 1], clamp) * interpolate(t, [DOOR.start, DOOR.start + 0.3], [1, 0], clamp)} color={HEAT} size={36}>
          BACK COILS
        </Tag>
        <Tag x={240} y={430} o={doorOpen} color={ICE} size={36}>
          DOOR OPEN
        </Tag>
        <Tag x={780} y={1345} o={interpolate(t, [T_WARMER, T_WARMER + 0.3], [0, 1], clamp) * interpolate(t, [PAYOFF.start, PAYOFF.start + 0.3], [1, 0], clamp)} color={HEAT} size={36}>
          + MOTOR HEAT
        </Tag>
        <Tag x={465} y={1345} o={interpolate(t, [0.3, 0.8], [0, 1], clamp) * (1 - interpolate(t, [METER.start, METER.start + 0.3], [0, 1], clamp))} color="rgba(241,251,255,0.7)" size={30}>
          SIMPLIFIED · SIDE VIEW
        </Tag>
      </AbsoluteFill>

      <AbsoluteFill style={{ background: HEAT, opacity: 0.18 * hit }} />
      {/* ===== HUD ===== */}
      <div
        style={{
          position: "absolute",
          top: 228,
          width: "100%",
          textAlign: "center",
          fontFamily: FONT,
          fontWeight: 700,
          lineHeight: 1.1,
          letterSpacing: -1,
          color: INK,
          opacity: 1 - titleOut,
          transform: `translateY(${-30 * titleOut}px)`,
          textShadow: "0 6px 30px rgba(0,0,0,0.9)",
        }}
      >
        <span style={{ fontSize: 66 }}>TOUCH THE BACK OF A FRIDGE.</span>
        <br />
        <span style={{ fontSize: 84, color: HEAT }}>WHY IS IT WARM?</span>
      </div>

      {/* inside thermometer */}
      <div style={{ position: "absolute", top: 150, width: "100%", textAlign: "center", fontFamily: FONT, opacity: thermoO }}>
        <div style={{ fontWeight: 500, fontSize: 34, letterSpacing: 6, color: DIM }}>INSIDE THE FRIDGE</div>
        <div style={{ fontWeight: 700, fontSize: 132, lineHeight: 1.0, letterSpacing: -3, color: inside <= 4.4 ? ICE : inside > 8 ? EMBER : INK, fontVariantNumeric: "tabular-nums" }}>
          {Math.round(inside)}°C <span style={{ fontSize: 60, color: DIM }}>{Math.round(insideF)}°F</span>
        </div>
        <div style={{ position: "relative", margin: "8px auto 0", width: 640, height: 30, borderRadius: 15, background: "rgba(255,255,255,0.12)" }}>
          <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${Math.max(3, Math.min(100, (inside / 20) * 100))}%`, borderRadius: 15, background: inside <= 4.4 ? ICE : mix(ICE, HEAT, (inside - 4) / 10) }} />
          <div style={{ position: "absolute", left: `${(4 / 20) * 100}%`, top: -12, width: 6, height: 54, background: INK }} />
        </div>
        <div style={{ marginTop: 6, fontWeight: 700, fontSize: 34, color: ICE, opacity: t > T_FOUR - 0.2 ? 1 : 0 }}>TARGET: 4°C · 40°F OR LESS</div>
      </div>

      {/* kitchen gauge */}
      <div style={{ position: "absolute", top: 160, width: "100%", textAlign: "center", fontFamily: FONT, opacity: kitchenO }}>
        <div style={{ fontWeight: 500, fontSize: 34, letterSpacing: 6, color: DIM }}>THE KITCHEN · DOOR LEFT OPEN</div>
        <div style={{ position: "relative", margin: "18px auto 0", width: 640, height: 44, borderRadius: 22, background: "rgba(255,255,255,0.12)", overflow: "hidden" }}>
          <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${100 * kitchenLevel}%`, background: `linear-gradient(90deg, ${EMBER}, ${HEAT})` }} />
        </div>
        <div style={{ fontWeight: 700, fontSize: 96, lineHeight: 1.1, color: t > T_WARMER ? HEAT : INK }}>{t > T_WARMER - 0.05 ? "WARMER ▲" : "COOLER?"}</div>
      </div>

      {/* payoff */}
      <div style={{ position: "absolute", top: 200, width: "100%", textAlign: "center", fontFamily: FONT }}>
        <div style={{ fontWeight: 700, fontSize: 60, letterSpacing: 2, color: INK, opacity: Math.min(1, endA), transform: `translateY(${24 * (1 - Math.min(1, endA))}px)` }}>A FRIDGE DOESN'T MAKE COLD</div>
        <div style={{ fontWeight: 700, fontSize: 120, lineHeight: 1.0, color: HEAT, opacity: Math.min(1, endB), transform: `scale(${0.8 + 0.2 * Math.min(1, endB)})`, textShadow: "0 0 40px rgba(255,106,61,0.45)" }}>
          IT MOVES HEAT
        </div>
      </div>

      <SeriesTag name="How It Works" n={14} accent={ICE} until={HOOK.end} />
      <Captions lines={timeline.lines} top={1440} accent={ICE} />
      <SeriesOutro name="How It Works" next={15} accent={ICE} />
    </AbsoluteFill>
  );
};
