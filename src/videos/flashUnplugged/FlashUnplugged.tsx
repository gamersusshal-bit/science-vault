import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, Line } from "../../primitives/Captions";
import { SeriesTag } from "../../primitives/SeriesTag";
import { SeriesOutro } from "../../primitives/SeriesOutro";
import { FONT, useFonts } from "../../primitives/useFonts";
import timelineJson from "../../../videos/flash-unplugged/timeline.json";

const timeline = timelineJson as { duration: number; lines: Line[] };
const line = (id: string) => timeline.lines.find((l) => l.id === id)!;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z']/g, "");
const wordStart = (id: string, w: string) => line(id).words.find((x) => norm(x.text).startsWith(w))!.start;

// palette: deep plum circuit dark, electric yellow electrons, coral RAM/danger, lavender insulation
const YEL = "#ffd23f";
const CORAL = "#ff5470";
const LAV = "#c7b6ff";
const INK = "#f6f1ff";
const DIM = "rgba(246,241,255,0.7)";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.inOut(Easing.cubic);

const HOOK = line("hook");
const METER = line("meter");
const BREAK = line("break");
const FLASH = line("flash");
const WRITE = line("write");
const CATCH = line("catch");
const PAYOFF = line("payoff");
const T_UNPLUG = wordStart("hook", "unplug");
const T_STILL = wordStart("hook", "still");
const T_SIXTY = wordStart("meter", "sixty");
const T_FORGET = wordStart("meter", "forget");
const T_CUT = wordStart("break", "cut");
const T_LEAK = wordStart("break", "leak");
const T_ELECTRONS = wordStart("flash", "electrons");
const T_SEALED = wordStart("flash", "sealed");
const T_VOLT = wordStart("write", "voltage");
const T_PUSH = wordStart("write", "pushes");
const T_HOLDS = wordStart("write", "holds");
const T_YEARS = wordStart("write", "years");
const T_WEARS = wordStart("catch", "wears");
const T_SPREADS = wordStart("catch", "spreads");
const T_TRAPPED = wordStart("payoff", "trapped");

const rnd = (i: number) => {
  const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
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

// ---------- invented photos (simple landscapes, no real images) ----------
const PHOTO_COLORS = [
  ["#ff9a76", "#5d3fd3", "#ffd23f"],
  ["#7fd1ff", "#2e7d4f", "#fff3b0"],
  ["#ffb3d1", "#7a3e9d", "#ffffff"],
  ["#9be7c4", "#2c5f8a", "#ffd23f"],
  ["#ffd29b", "#a3472f", "#fff7e0"],
  ["#b9b3ff", "#30406b", "#ffe3a3"],
];
const Photo: React.FC<{ x: number; y: number; w: number; h: number; i: number; glow: number; dots: number }> = ({ x, y, w, h, i, glow, dots }) => {
  const [sky, hill, sun] = PHOTO_COLORS[i % PHOTO_COLORS.length];
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-6} y={-6} width={w + 12} height={h + 12} rx={18} fill="none" stroke={YEL} strokeWidth={4} opacity={0.6 * glow} />
      <clipPath id={`ph${i}`}>
        <rect width={w} height={h} rx={14} />
      </clipPath>
      <g clipPath={`url(#ph${i})`}>
        <rect width={w} height={h} fill={sky} />
        <circle cx={w * (0.25 + 0.5 * rnd(i))} cy={h * 0.32} r={h * 0.14} fill={sun} />
        <path d={`M 0 ${h} L ${w * 0.3} ${h * 0.45} L ${w * 0.55} ${h * 0.75} L ${w * 0.78} ${h * 0.5} L ${w} ${h} Z`} fill={hill} />
        {dots > 0 &&
          Array.from({ length: 40 }, (_, k) => (
            <circle key={k} cx={rnd(i * 50 + k) * w} cy={rnd(i * 70 + k) * h} r={4} fill={YEL} opacity={dots * (0.5 + 0.5 * rnd(k + i))} />
          ))}
      </g>
    </g>
  );
};

// ---------- the drive and port ----------
const UsbScene: React.FC<{ t: number; unplugged: number; ledOff: boolean; photoGlow: number; dots: number }> = ({ t, unplugged, ledOff, photoGlow, dots }) => {
  const drop = 110 * unplugged;
  const tilt = 6 * unplugged + 9 * Math.sin((t - T_UNPLUG) * 5) * Math.exp(-Math.max(0, t - T_UNPLUG) * 0.6) * (t > T_UNPLUG ? 1 : 0);
  const spark = interpolate(t, [T_UNPLUG + 0.05, T_UNPLUG + 0.15, T_UNPLUG + 0.6], [0, 1, 0], clamp);
  const flicker = t > T_UNPLUG && t < T_UNPLUG + 0.35 ? 0.55 + 0.45 * Math.sin(t * 90) : 1;
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", overflow: "visible" }}>
      {/* photos: they never go dark */}
      <g opacity={flicker}>
        {Array.from({ length: 6 }, (_, i) => (
          <Photo key={i} x={105 + (i % 3) * 300} y={470 + Math.floor(i / 3) * 200} w={270} h={170} i={i} glow={photoGlow} dots={dots} />
        ))}
      </g>
      {/* port block */}
      <rect x={300} y={890} width={480} height={90} rx={18} fill="#2b1a3d" stroke="rgba(199,182,255,0.5)" strokeWidth={3} />
      <rect x={455} y={950} width={170} height={30} rx={4} fill="#120a1c" />
      <circle cx={720} cy={935} r={14} fill={ledOff ? CORAL : "#5cff9d"} />
      <circle cx={720} cy={935} r={28} fill={ledOff ? CORAL : "#5cff9d"} opacity={0.25} />
      {/* power line along the port */}
      <path d="M 300 935 L 120 935 L 120 1300" stroke={ledOff ? "rgba(255,84,112,0.25)" : YEL} strokeWidth={8} fill="none" strokeDasharray={ledOff ? "6 14" : "none"} />
      {/* the stick */}
      <g transform={`translate(540 ${960 + drop}) rotate(${tilt})`}>
        <rect x={-62} y={-10} width={124} height={70} rx={6} fill="#c9ccd8" />
        <rect x={-36} y={8} width={22} height={18} fill="#6a6f80" />
        <rect x={14} y={8} width={22} height={18} fill="#6a6f80" />
        <rect x={-100} y={58} width={200} height={230} rx={34} fill="#3d2a5c" stroke={LAV} strokeWidth={4} />
        <rect x={-60} y={110} width={120} height={140} rx={14} fill="#21143a" />
        {/* memory chip inside, shown faintly */}
        {Array.from({ length: 12 }, (_, k) => (
          <rect key={k} x={-48 + (k % 4) * 26} y={122 + Math.floor(k / 4) * 40} width={18} height={30} rx={3} fill={YEL} opacity={0.35 + 0.3 * Math.sin(t * 3 + k)} />
        ))}
      </g>
      {/* spark at the port */}
      {Array.from({ length: 10 }, (_, k) => {
        const a = (k / 10) * Math.PI - Math.PI;
        const r = 30 + 90 * spark;
        return (
          <line key={k} x1={540 + 20 * Math.cos(a)} y1={985 - 20 * Math.sin(a) * -1} x2={540 + r * Math.cos(a)} y2={985 + r * Math.sin(a) * -1} stroke={YEL} strokeWidth={5} strokeLinecap="round" opacity={spark} />
        );
      })}
    </svg>
  );
};

// ---------- RAM vs FLASH grids ----------
const HEART = ["01100110", "11111111", "11111111", "11111111", "01111110", "00111100", "00011000", "00000000"];
const PERIOD = 1.1; // one 64 ms refresh cycle, slowed down for the eye
const Grid: React.FC<{ x: number; y: number; color: string; level: (r: number, c: number) => number }> = ({ x, y, color, level }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x={-18} y={-18} width={8 * 54 + 30} height={8 * 54 + 30} rx={20} fill="rgba(10,4,20,0.7)" stroke="rgba(199,182,255,0.35)" strokeWidth={3} />
    {HEART.map((row, r) =>
      row.split("").map((v, c) => {
        const L = v === "1" ? level(r, c) : 0;
        return (
          <g key={`${r}-${c}`}>
            <rect x={c * 54} y={r * 54} width={46} height={46} rx={10} fill="rgba(255,255,255,0.06)" />
            <rect x={c * 54} y={r * 54} width={46} height={46} rx={10} fill={color} opacity={L} />
          </g>
        );
      }),
    )}
  </g>
);

// ---------- one flash cell, cross-section ----------
const CX0 = 340;
const CX1 = 740;
const N_E = 24;
const eHome = (i: number) => ({ x: CX0 + 30 + rnd(i * 3 + 1) * (CX1 - CX0 - 60), y: 900 + rnd(i * 7 + 2) * 80 });
const eChannel = (i: number) => ({ x: CX0 + 20 + rnd(i * 5 + 3) * (CX1 - CX0 - 40), y: 1085 + rnd(i * 11) * 30 });
const CellView: React.FC<{ t: number }> = ({ t }) => {
  const sealed = interpolate(t, [T_SEALED - 0.1, T_SEALED + 0.4], [0, 1], clamp) * interpolate(t, [WRITE.start - 0.2, WRITE.start + 0.2], [1, 0.25], clamp);
  const sealed2 = interpolate(t, [T_HOLDS - 0.1, T_HOLDS + 0.3], [0, 1], clamp);
  const volt = interpolate(t, [T_VOLT - 0.1, T_VOLT + 0.2, T_HOLDS - 0.4, T_HOLDS - 0.1], [0, 1, 1, 0], clamp);
  const erase = interpolate(t, [WRITE.start - 0.3, WRITE.start + 0.2], [0, 1], { ...clamp, easing: ease });
  // repeated writes in the "catch" line wear the wall
  const wearT = Math.max(0, t - T_WEARS + 0.1);
  const cycling = t > T_WEARS - 0.1 && t < T_SPREADS - 0.3;
  const wear = interpolate(t, [T_WEARS - 0.1, T_SPREADS - 0.3], [0, 1], clamp);
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", overflow: "visible" }}>
      {/* substrate with source and drain */}
      <rect x={120} y={1050} width={840} height={220} rx={16} fill="#3a2350" />
      <rect x={140} y={1050} width={180} height={90} rx={10} fill="#5b3a7a" />
      <rect x={760} y={1050} width={180} height={90} rx={10} fill="#5b3a7a" />
      {/* insulation around the island */}
      <rect x={CX0 - 24} y={826} width={CX1 - CX0 + 48} height={228} rx={10} fill={LAV} opacity={0.85} />
      <rect x={CX0 - 24} y={826} width={CX1 - CX0 + 48} height={228} rx={10} fill="none" stroke={YEL} strokeWidth={8} opacity={Math.max(sealed, sealed2 * 0.9)} />
      {/* the island (floating gate) */}
      <rect x={CX0} y={872} width={CX1 - CX0} height={140} rx={8} fill="#24163a" />
      {/* control gate */}
      <rect x={CX0 - 24} y={700} width={CX1 - CX0 + 48} height={122} rx={12} fill={volt > 0.05 ? `rgba(255,210,63,${0.35 + 0.6 * volt})` : "#8d93ab"} />
      {volt > 0.05 &&
        Array.from({ length: 7 }, (_, k) => (
          <text key={k} x={CX0 + 20 + k * 58} y={778} fontFamily={FONT} fontWeight={700} fontSize={54} fill="#2a1600" opacity={volt}>
            +
          </text>
        ))}
      {/* wear: trapped charge and cracks in the thin wall under the island */}
      {Array.from({ length: 30 }, (_, k) => (
        <circle key={k} cx={CX0 + rnd(k + 300) * (CX1 - CX0)} cy={1016 + rnd(k + 400) * 34} r={6} fill={CORAL} opacity={wear > k / 30 ? 0.95 : 0} />
      ))}
      {[0, 1, 2].map((k) => (
        <path
          key={k}
          d={`M ${CX0 + 80 + k * 120} 1014 l 14 12 l -10 10 l 16 12`}
          stroke={CORAL}
          strokeWidth={5}
          fill="none"
          opacity={wear > 0.35 + 0.2 * k ? 1 : 0}
        />
      ))}
      {/* electrons */}
      {Array.from({ length: N_E }, (_, i) => {
        const home = eHome(i);
        const ch = eChannel(i);
        // during the write, each electron crosses the wall at its own moment
        const cross = interpolate(t, [T_PUSH - 0.1 + i * 0.03, T_PUSH + 0.4 + i * 0.03], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });
        let pos = t < WRITE.start - 0.3 ? home : t < T_PUSH - 0.1 ? { x: home.x + (ch.x - home.x) * erase, y: home.y + (ch.y - home.y) * erase } : { x: ch.x + (home.x - ch.x) * cross, y: ch.y + (home.y - ch.y) * cross };
        if (cycling) {
          const ph = (wearT * 2.2 + i * 0.02) % 1;
          const up = ph < 0.5 ? ph * 2 : 2 - ph * 2;
          pos = { x: ch.x + (home.x - ch.x) * up, y: ch.y + (home.y - ch.y) * up };
        }
        const jig = 5;
        const jx = Math.sin(t * 9 + i * 1.7) * jig;
        const jy = Math.cos(t * 11 + i * 2.3) * jig;
        const inWall = pos.y > 1012 && pos.y < 1050;
        return (
          <g key={i}>
            <circle cx={pos.x + jx} cy={pos.y + jy} r={inWall ? 22 : 15} fill={YEL} opacity={inWall ? 0.35 : 0.2} />
            <circle cx={pos.x + jx} cy={pos.y + jy} r={10} fill={YEL} />
          </g>
        );
      })}
    </svg>
  );
};

// ---------- many cells: wear leveling ----------
const GC = 9;
const GR = 9;
const GS = 84;
const WearGrid: React.FC<{ t: number }> = ({ t }) => {
  const x0 = 540 - (GC * GS) / 2;
  const y0 = 860 - (GR * GS) / 2;
  const t0 = T_SPREADS - 0.25;
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", overflow: "visible" }}>
      {Array.from({ length: GC * GR }, (_, k) => {
        const c = k % GC;
        const r = Math.floor(k / GC);
        const x = x0 + c * GS;
        const y = y0 + r * GS;
        // writes are dealt round the grid so every cell gets its turn
        const order = (k * 37) % (GC * GR);
        const tk = t0 + 0.15 + (order / (GC * GR)) * 1.0;
        const pop = interpolate(t, [tk, tk + 0.08, tk + 0.5], [0, 1, 0], clamp);
        const order2 = (k * 53 + 11) % (GC * GR);
        const tk2 = t0 + 1.1 + (order2 / (GC * GR)) * 1.0;
        const pop2 = interpolate(t, [tk2, tk2 + 0.08, tk2 + 0.5], [0, 1, 0], clamp);
        const writes = (t > tk ? 1 : 0) + (t > tk2 ? 1 : 0);
        const p = Math.max(pop, pop2);
        return (
          <g key={k}>
            <rect x={x + 6} y={y + 6} width={GS - 12} height={GS - 12} rx={12} fill={LAV} opacity={0.18 + 0.12 * writes} />
            <rect x={x + 6} y={y + 6} width={GS - 12} height={GS - 12} rx={12} fill={YEL} opacity={p} />
            <circle cx={x + GS / 2} cy={y + GS / 2} r={8} fill={YEL} opacity={0.5 + 0.5 * (writes > 0 ? 1 : 0)} />
          </g>
        );
      })}
    </svg>
  );
};

export const FlashUnplugged: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  // phases
  const toGrids = interpolate(t, [METER.start - 0.35, METER.start + 0.25], [0, 1], { ...clamp, easing: ease });
  const toCell = interpolate(t, [FLASH.start - 0.35, FLASH.start + 0.3], [0, 1], { ...clamp, easing: ease });
  const toWear = interpolate(t, [T_SPREADS - 0.35, T_SPREADS - 0.05], [0, 1], { ...clamp, easing: ease });
  const toEnd = interpolate(t, [PAYOFF.start - 0.35, PAYOFF.start + 0.15], [0, 1], { ...clamp, easing: ease });
  const usbO = Math.max(1 - toGrids, toEnd);
  const gridO = toGrids * (1 - toCell);
  const cellO = toCell * (1 - toWear);
  const wearO = toWear * (1 - toEnd);

  const unplugged = interpolate(t, [T_UNPLUG, T_UNPLUG + 0.3], [0, 1], { ...clamp, easing: Easing.out(Easing.back(1.4)) });
  const ledOff = t >= T_UNPLUG + 0.1;
  const stillThere = spring({ frame: frame - Math.round(T_STILL * fps), fps, config: { damping: 11, stiffness: 170 } });

  // RAM refresh cycle and power cut
  const cut = t >= T_CUT;
  const cycPhase = cut ? 1 : ((t - METER.start) / PERIOD) % 1;
  const decay = interpolate(t, [T_CUT + 0.2, T_LEAK + 0.9], [1, 0], clamp);
  const ramLevel = (r: number, c: number) => {
    const leak = 1 - 0.8 * Math.max(0, cycPhase) * (0.6 + 0.5 * rnd(r * 8 + c));
    if (!cut) return leak;
    const own = interpolate(decay, [0, 0.3 + 0.6 * rnd(r * 8 + c + 99)], [0, 1], clamp);
    return 0.45 * own * (0.75 + 0.25 * Math.sin(t * 30 + r * 3 + c));
  };
  const refreshFlash = !cut && cycPhase < 0.08 && t > METER.start + 0.3 ? 1 - cycPhase / 0.08 : 0;
  const lostTag = interpolate(t, [T_LEAK + 0.2, T_LEAK + 0.6], [0, 1], clamp) * gridO;
  const keptTag = interpolate(t, [T_CUT + 0.4, T_CUT + 0.8], [0, 1], clamp) * gridO;

  // retention meter
  const daysLog = interpolate(t, [T_HOLDS, T_YEARS + 0.4], [0, Math.log10(3652)], { ...clamp, easing: Easing.inOut(Easing.quad) });
  const days = Math.pow(10, daysLog);
  const retText = days < 30 ? `${Math.max(1, Math.round(days))} DAY${Math.round(days) > 1 ? "S" : ""}` : days < 365 ? `${Math.round(days / 30.4)} MONTH${Math.round(days / 30.4) > 1 ? "S" : ""}` : `${Math.round(days / 365.25)} YEAR${Math.round(days / 365.25) > 1 ? "S" : ""}`;
  const retO = interpolate(t, [T_HOLDS - 0.2, T_HOLDS + 0.2, CATCH.start - 0.1, CATCH.start + 0.2], [0, 1, 1, 0], clamp) * cellO;
  const wearPct = Math.round(100 * interpolate(t, [T_WEARS - 0.1, T_SPREADS - 0.3], [0, 1], clamp));
  const wearHud = interpolate(t, [CATCH.start + 0.1, CATCH.start + 0.4], [0, 1], clamp) * cellO;

  const titleOut = interpolate(t, [HOOK.end + 0.05, HOOK.end + 0.4], [0, 1], clamp);
  const endA = spring({ frame: frame - Math.round(PAYOFF.start * fps), fps, config: { damping: 15, stiffness: 160 } });
  const endB = spring({ frame: frame - Math.round(T_TRAPPED * fps), fps, config: { damping: 11, stiffness: 170 } });
  const hitShake = 18 * Math.exp(-Math.max(0, t - T_SPREADS) * 6) * (t >= T_SPREADS ? 1 : 0);
  const cellZoom = 1.08 + 0.22 * interpolate(t, [FLASH.start, WRITE.start], [0, 1], { ...clamp, easing: ease });
  const usbZoom = toEnd > 0 ? 1 + 0.06 * interpolate(t, [PAYOFF.start, PAYOFF.start + 3], [0, 1], clamp) : 1 + 0.08 * interpolate(t, [0, METER.start], [0, 1], clamp);
  const gridZoom = 1 + 0.06 * interpolate(t, [METER.start, FLASH.start], [0, 1], clamp);
  const wearZoom = 1.12 - 0.12 * interpolate(t, [T_SPREADS - 0.3, T_SPREADS + 0.4], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });

  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, #2a1640 0%, #160b24 58%, #0b0613 100%)", overflow: "hidden" }}>
      <Audio src={staticFile("flash-unplugged/narration.wav")} />
      <Audio src={staticFile("flash-unplugged/bed.wav")} volume={0.6} />

      {/* faint circuit traces in the background */}
      <svg width={1080} height={1920} style={{ position: "absolute", opacity: 0.18 }}>
        {Array.from({ length: 14 }, (_, k) => {
          const y = 120 + k * 130;
          const x = 60 + rnd(k) * 300;
          return <path key={k} d={`M 0 ${y} L ${x} ${y} L ${x + 60} ${y + 60} L 1080 ${y + 60}`} stroke={LAV} strokeWidth={3} fill="none" />;
        })}
        {Array.from({ length: 14 }, (_, k) => (
          <circle key={k} cx={((60 + rnd(k) * 300 + t * 120 * (1 + rnd(k + 5))) % 1080)} cy={180 + k * 130} r={6} fill={YEL} />
        ))}
      </svg>

      {/* ===== WORLD ===== */}
      {usbO > 0.001 && (
        <AbsoluteFill style={{ opacity: Math.min(1, usbO), transform: `scale(${usbZoom})`, transformOrigin: "540px 900px" }}>
          <UsbScene t={t} unplugged={unplugged} ledOff={ledOff} photoGlow={toEnd > 0 ? 1 : stillThere} dots={toEnd} />
          <Tag x={720} y={860} o={ledOff ? 1 - toEnd * 0 : 0} color={CORAL} size={36}>
            NO POWER
          </Tag>
        </AbsoluteFill>
      )}
      {gridO > 0.001 && (
        <AbsoluteFill style={{ opacity: gridO, transform: `scale(${gridZoom})`, transformOrigin: "540px 920px" }}>
          <svg width={1080} height={1920} style={{ position: "absolute" }}>
            <Grid x={58} y={700} color={CORAL} level={ramLevel} />
            <Grid x={590} y={700} color={YEL} level={() => 0.95} />
            {refreshFlash > 0 && <rect x={40} y={682} width={468} height={468} rx={20} fill="none" stroke={CORAL} strokeWidth={10} opacity={refreshFlash} />}
          </svg>
          <Tag x={274} y={640} o={1} color={CORAL} size={42}>
            MAIN MEMORY
          </Tag>
          <Tag x={806} y={640} o={1} color={YEL} size={42}>
            FLASH
          </Tag>
          <Tag x={274} y={1210} o={cut ? 0 : interpolate(t, [T_FORGET - 0.2, T_FORGET + 0.2], [0, 1], clamp)} color={DIM} size={34}>
            LEAKS · REFRESH
          </Tag>
          <Tag x={274} y={1210} o={lostTag} color={CORAL} size={40}>
            DATA LOST
          </Tag>
          <Tag x={806} y={1210} o={keptTag} color={YEL} size={40}>
            STILL THERE
          </Tag>
        </AbsoluteFill>
      )}
      {cellO > 0.001 && (
        <AbsoluteFill style={{ opacity: cellO, transform: `scale(${cellZoom})`, transformOrigin: "540px 950px" }}>
          <CellView t={t} />
          <Tag x={540} y={1170} o={interpolate(t, [T_ELECTRONS - 0.1, T_ELECTRONS + 0.3, WRITE.start - 0.3, WRITE.start], [0, 1, 1, 0], clamp)} color={INK} size={38}>
            ELECTRONS
          </Tag>
          <Tag x={540} y={662} o={interpolate(t, [T_VOLT - 0.1, T_VOLT + 0.2, T_HOLDS - 0.4, T_HOLDS - 0.1], [0, 1, 1, 0], clamp)} color={YEL} size={40}>
            HIGH VOLTAGE
          </Tag>
        </AbsoluteFill>
      )}
      {cellO > 0.001 && (
        <AbsoluteFill style={{ opacity: cellO }}>
          <Tag x={540} y={1398} o={interpolate(t, [T_SEALED - 0.1, T_SEALED + 0.3, T_VOLT - 0.2, T_VOLT], [0, 1, 1, 0], clamp)} color={LAV} size={40}>
            INSULATING WALL
          </Tag>
          <Tag x={540} y={1398} o={interpolate(t, [T_WEARS - 0.1, T_WEARS + 0.3], [0, 1], clamp)} color={CORAL} size={40}>
            WALL WEARING OUT
          </Tag>
          <Tag x={540} y={1398} o={interpolate(t, [T_PUSH, T_PUSH + 0.3, T_HOLDS - 0.2, T_HOLDS], [0, 1, 1, 0], clamp)} color={YEL} size={40}>
            PUSHED THROUGH
          </Tag>
          <Tag x={540} y={1398} o={interpolate(t, [T_HOLDS, T_HOLDS + 0.3, CATCH.start - 0.2, CATCH.start + 0.1], [0, 1, 1, 0], clamp)} color={YEL} size={40}>
            HELD IN · NO POWER
          </Tag>
          <Tag x={540} y={515} o={interpolate(t, [FLASH.start + 0.2, FLASH.start + 0.6], [0, 1], clamp)} color="rgba(199,182,255,0.8)" size={30}>
            ONE CELL · SIMPLIFIED
          </Tag>
        </AbsoluteFill>
      )}
      {wearO > 0.001 && (
        <AbsoluteFill
          style={{
            opacity: wearO,
            transform: `translate(${Math.sin(frame * 2.2) * hitShake}px, ${Math.cos(frame * 1.8) * hitShake}px) scale(${wearZoom})`,
            transformOrigin: "540px 860px",
          }}
        >
          <WearGrid t={t} />
          <Tag x={540} y={1300} o={interpolate(t, [T_SPREADS + 0.2, T_SPREADS + 0.5], [0, 1], clamp)} color={YEL} size={40}>
            EVERY CELL TAKES A TURN
          </Tag>
        </AbsoluteFill>
      )}

      {/* ===== HUD ===== */}
      <div
        style={{
          position: "absolute",
          top: 225,
          width: "100%",
          textAlign: "center",
          fontFamily: FONT,
          fontWeight: 700,
          fontSize: 62,
          lineHeight: 1.1,
          letterSpacing: -2,
          color: INK,
          opacity: 1 - titleOut,
          transform: `translateY(${-30 * titleOut}px)`,
          textShadow: "0 6px 30px rgba(0,0,0,0.9)",
        }}
      >
        <span style={{ fontSize: 76 }}>{t < T_UNPLUG + 0.15 ? "PULL THE PLUG." : "UNPLUGGED."}</span>
        <br />
        <span style={{ fontSize: 62, color: YEL }}>
          WHY ARE YOUR PHOTOS
          <br />
          STILL THERE?
        </span>
      </div>

      {/* refresh meter */}
      <div style={{ position: "absolute", top: 225, width: "100%", textAlign: "center", fontFamily: FONT, opacity: gridO }}>
        <div style={{ fontWeight: 500, fontSize: 32, letterSpacing: 6, color: DIM }}>{cut ? "MAIN MEMORY · POWER CUT" : "MAIN MEMORY MUST REFRESH EVERY"}</div>
        <div style={{ fontWeight: 700, fontSize: 150, lineHeight: 1.05, letterSpacing: -3, color: cut ? "rgba(255,84,112,0.5)" : CORAL, fontVariantNumeric: "tabular-nums" }}>
          64 <span style={{ fontSize: 80 }}>ms</span>
        </div>
        <div style={{ margin: "6px auto 0", width: 600, height: 26, borderRadius: 13, background: "rgba(255,255,255,0.12)", overflow: "hidden" }}>
          <div style={{ width: `${cut ? 0 : 100 * (1 - cycPhase)}%`, height: "100%", background: CORAL }} />
        </div>
        <div style={{ marginTop: 10, fontWeight: 500, fontSize: 30, letterSpacing: 4, color: "rgba(246,241,255,0.55)", opacity: t > T_SIXTY ? 1 : 0 }}>SLOWED DOWN TO SEE</div>
      </div>

      {/* retention meter */}
      <div style={{ position: "absolute", top: 225, width: "100%", textAlign: "center", fontFamily: FONT, opacity: retO }}>
        <div style={{ fontWeight: 500, fontSize: 32, letterSpacing: 6, color: DIM }}>POWER OFF FOR</div>
        <div style={{ fontWeight: 700, fontSize: 140, lineHeight: 1.05, letterSpacing: -3, color: YEL, fontVariantNumeric: "tabular-nums" }}>{retText}</div>
        <div style={{ fontWeight: 500, fontSize: 30, letterSpacing: 4, color: "rgba(246,241,255,0.6)" }}>UP TO ABOUT 10 YEARS WHEN LIGHTLY USED</div>
      </div>

      {/* wear meter */}
      <div style={{ position: "absolute", top: 230, width: "100%", textAlign: "center", fontFamily: FONT, opacity: Math.max(wearHud, wearO * (1 - toEnd)) }}>
        <div style={{ fontWeight: 500, fontSize: 32, letterSpacing: 6, color: DIM }}>{t < T_SPREADS - 0.2 ? "WALL WEAR" : "WEAR LEVELING"}</div>
        {t < T_SPREADS - 0.2 ? (
          <>
            <div style={{ margin: "18px auto 0", width: 620, height: 40, borderRadius: 20, background: "rgba(255,255,255,0.12)", overflow: "hidden" }}>
              <div style={{ width: `${wearPct}%`, height: "100%", background: CORAL }} />
            </div>
            <div style={{ fontWeight: 700, fontSize: 64, color: CORAL }}>WRITE · WRITE · WRITE</div>
          </>
        ) : (
          <div style={{ fontWeight: 700, fontSize: 84, lineHeight: 1.1, color: YEL }}>
            SPREAD THE
            <br />
            WRITES AROUND
          </div>
        )}
      </div>

      {/* payoff */}
      <div style={{ position: "absolute", top: 185, width: "100%", textAlign: "center", fontFamily: FONT }}>
        <div style={{ fontWeight: 700, fontSize: 64, letterSpacing: 2, color: INK, opacity: Math.min(1, endA), transform: `translateY(${24 * (1 - Math.min(1, endA))}px)` }}>YOUR PHOTOS ARE</div>
        <div style={{ fontWeight: 700, fontSize: 86, lineHeight: 1.0, color: YEL, opacity: Math.min(1, endB), transform: `scale(${0.8 + 0.2 * Math.min(1, endB)})`, textShadow: "0 0 40px rgba(255,210,63,0.45)" }}>
          TRAPPED
          <br />
          ELECTRONS
        </div>
      </div>

      <SeriesTag name="How It Works" n={13} accent={YEL} until={HOOK.end} />
      <Captions lines={timeline.lines} top={1440} accent={YEL} />
      <SeriesOutro name="How It Works" next={14} accent={YEL} />
    </AbsoluteFill>
  );
};
