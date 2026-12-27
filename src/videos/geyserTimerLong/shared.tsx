import React from "react";
import { Easing, interpolate } from "remotion";
import { Line } from "../../primitives/Captions";
import { FONT } from "../../primitives/useFonts";
import timelineJson from "../../../videos/geyser-timer-long/timeline.json";

export const timeline = timelineJson as { duration: number; lines: Line[] };
const L = (id: string) => {
  const l = timeline.lines.find((x) => x.id === id);
  if (!l) throw new Error(`line ${id} not in timeline`);
  return l;
};
export const S = (id: string) => L(id).start;
export const E = (id: string) => L(id).end;
/** Start of the nth word of line `id` that begins with `startsWith` (case and punctuation ignored). */
export const W = (id: string, startsWith: string, nth = 0) => {
  const ws = L(id).words.filter((x) => x.text.toLowerCase().replace(/[^a-z0-9']/g, "").startsWith(startsWith));
  if (!ws[nth]) throw new Error(`word ${startsWith} (${nth}) not in ${id}`);
  return ws[nth].start;
};

// ---------- Palette: dusk sky, sinter cream, geyser teal water, hot coral heat, steam white ----------
export const BG = "#0b1020";
export const SKY_TOP = "#1b1f45";
export const SKY_LOW = "#e98a5f";
export const SINTER = "#e9dcc0";
export const ROCK = "#3a2f3d";
export const ROCK2 = "#2a2231";
export const WATER = "#38b6d8";
export const DEEP = "#1c5f8f";
export const TEAL = "#3fe0c5";
export const HOT = "#ff6a4a";
export const AMBER = "#ffc35a";
export const STEAM = "#f3f6fb";
export const PAPER = "#f6f1e7";
export const INK = "#070a14";
export const ICE = "#bfe8ff";

export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const ease = Easing.inOut(Easing.cubic);
export const ramp = (t: number, a: number, d = 0.5) => interpolate(t, [a, a + d], [0, 1], { ...clamp, easing: ease });
export const win = (t: number, a: number, b: number, f = 0.35) =>
  b - a < 2 * f ? 0 : interpolate(t, [a, a + f, b - f, b], [0, 1, 1, 0], clamp);
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const rnd = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
export const frac = (x: number) => x - Math.floor(x);

export const Svg: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
    {children}
  </svg>
);

export const Txt: React.FC<{
  x: number; y: number; o?: number; size?: number; color?: string; anchor?: "start" | "middle" | "end"; spacing?: number; children: React.ReactNode;
}> = ({ x, y, o = 1, size = 38, color = PAPER, anchor = "middle", spacing = 2, children }) =>
  o <= 0.001 ? null : (
    <text
      x={x} y={y} opacity={Math.min(1, o)} fontFamily={FONT} fontWeight={700} fontSize={size} letterSpacing={spacing} fill={color}
      textAnchor={anchor} dominantBaseline="middle"
      style={{ paintOrder: "stroke", stroke: "rgba(7,10,20,0.9)", strokeWidth: size / 6, fontVariantNumeric: "tabular-nums" }}
    >
      {children}
    </text>
  );

export const Glow: React.FC<{ x: number; y: number; r: number; color: string; o: number; id: string }> = ({ x, y, r, color, o, id }) =>
  o <= 0.001 ? null : (
    <g opacity={Math.min(1, o)}>
      <defs>
        <radialGradient id={`gl-${id}`}>
          <stop offset="0%" stopColor={color} stopOpacity={0.65} />
          <stop offset="45%" stopColor={color} stopOpacity={0.2} />
          <stop offset="100%" stopColor={color} stopOpacity={0} />
        </radialGradient>
      </defs>
      <circle cx={x} cy={y} r={r} fill={`url(#gl-${id})`} />
    </g>
  );

export const Arrow: React.FC<{ x1: number; y1: number; x2: number; y2: number; color: string; o?: number; w?: number }> = ({ x1, y1, x2, y2, color, o = 1, w = 10 }) => {
  if (o <= 0.001) return null;
  const a = Math.atan2(y2 - y1, x2 - x1);
  const hx = x2 - Math.cos(a) * w * 2.4;
  const hy = y2 - Math.sin(a) * w * 2.4;
  const nx = -Math.sin(a) * w * 1.6;
  const ny = Math.cos(a) * w * 1.6;
  return (
    <g opacity={Math.min(1, o)}>
      <line x1={x1} y1={y1} x2={hx} y2={hy} stroke={color} strokeWidth={w} strokeLinecap="round" />
      <path d={`M ${x2} ${y2} L ${hx + nx} ${hy + ny} L ${hx - nx} ${hy - ny} Z`} fill={color} />
    </g>
  );
};

/** Dusk sky with a low horizon glow and a few stars. */
export const Sky: React.FC<{ t: number; horizon?: number }> = ({ t, horizon = 470 }) => (
  <g>
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={SKY_TOP} />
        <stop offset="70%" stopColor="#7a4f7a" />
        <stop offset="100%" stopColor={SKY_LOW} />
      </linearGradient>
    </defs>
    <rect x={-200} y={-200} width={2320} height={horizon + 200} fill="url(#sky)" />
    {Array.from({ length: 40 }).map((_, i) => (
      <circle key={i} cx={rnd(i) * 1920} cy={rnd(i + 70) * horizon * 0.55} r={1.5 + rnd(i + 9) * 1.8} fill="#fff" opacity={0.25 + 0.35 * Math.abs(Math.sin(t * 0.8 + i))} />
    ))}
  </g>
);

/** Layered rock below ground level `gy`. */
export const Ground: React.FC<{ gy: number; id: string }> = ({ gy, id }) => (
  <g>
    <defs>
      <linearGradient id={`rk-${id}`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#4a3b48" />
        <stop offset="100%" stopColor="#1b1520" />
      </linearGradient>
    </defs>
    <rect x={-200} y={gy} width={2320} height={1300} fill={`url(#rk-${id})`} />
    {Array.from({ length: 7 }).map((_, i) => {
      const y = gy + 60 + i * 95;
      return <path key={i} d={`M -200 ${y} Q 480 ${y + 30 * Math.sin(i)} 960 ${y + 12} T 2120 ${y - 10}`} stroke="#57475a" strokeWidth={3} fill="none" opacity={0.5} />;
    })}
    <rect x={-200} y={gy - 8} width={2320} height={16} fill="#6d5b5d" />
  </g>
);

/** Steam puffs around a point, drifting up. */
export const Steam: React.FC<{ x: number; y: number; t: number; o: number; n?: number; spread?: number; rise?: number; size?: number }> = ({
  x, y, t, o, n = 14, spread = 60, rise = 220, size = 40,
}) =>
  o <= 0.001 ? null : (
    <g opacity={Math.min(1, o)}>
      {Array.from({ length: n }).map((_, i) => {
        const p = frac(t * 0.25 * (0.7 + 0.6 * rnd(i + 4)) + rnd(i + 30));
        const px = x + (rnd(i + 11) - 0.5) * spread * (1 + p * 2) + 30 * Math.sin(t * 0.7 + i);
        const py = y - rise * p;
        return <circle key={i} cx={px} cy={py} r={size * (0.5 + p * 1.2)} fill={STEAM} opacity={0.32 * Math.sin(p * Math.PI)} />;
      })}
    </g>
  );

/**
 * The eruption column rising from (x, y). `k` 0..1 = height fraction of `h`; `t` animates the spray.
 * Built from many rounded droplets and steam, so it reads as water, not a solid bar.
 */
export const Column: React.FC<{ x: number; y: number; h: number; k: number; t: number; w?: number; id: string; color?: string }> = ({ x, y, h, k, t, w = 46, id, color = STEAM }) => {
  if (k <= 0.01) return null;
  const H = h * k;
  return (
    <g>
      <defs>
        <linearGradient id={`col-${id}`} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor={color} stopOpacity={0.98} />
          <stop offset="70%" stopColor={color} stopOpacity={0.8} />
          <stop offset="100%" stopColor={color} stopOpacity={0} />
        </linearGradient>
      </defs>
      <path
        d={`M ${x - w * 0.45} ${y} C ${x - w * 0.6} ${y - H * 0.5}, ${x - w * 1.4} ${y - H * 0.85}, ${x - w * 1.9} ${y - H} L ${x + w * 1.9} ${y - H} C ${x + w * 1.4} ${y - H * 0.85}, ${x + w * 0.6} ${y - H * 0.5}, ${x + w * 0.45} ${y} Z`}
        fill={`url(#col-${id})`}
      />
      {Array.from({ length: 46 }).map((_, i) => {
        const p = frac(t * 0.9 * (0.75 + 0.5 * rnd(i + 2)) + rnd(i + 40));
        const side = (rnd(i + 5) - 0.5) * 2;
        const py = y - H * Math.min(1, p * 1.15);
        const px = x + side * (w * 0.4 + w * 1.6 * p * p) + 8 * Math.sin(t * 3 + i);
        return <circle key={i} cx={px} cy={py} r={(5 + 9 * rnd(i + 8)) * (0.6 + p)} fill={color} opacity={0.85 * (1 - p * 0.7)} />;
      })}
      {Array.from({ length: 10 }).map((_, i) => {
        const p = frac(t * 0.35 + i / 10);
        return <circle key={`s${i}`} cx={x + (rnd(i + 3) - 0.5) * w * 4 + 40 * p} cy={y - H * (0.75 + 0.35 * p)} r={w * (0.8 + 1.4 * p)} fill={STEAM} opacity={0.35 * (1 - p)} />;
      })}
      {/* fall-back splash on both sides */}
      {Array.from({ length: 16 }).map((_, i) => {
        const p = frac(t * 0.8 + rnd(i + 60));
        const side = i % 2 ? 1 : -1;
        const px = x + side * (w * 1.2 + 140 * p * (0.6 + rnd(i)));
        const py = y - H * 0.35 * Math.sin(p * Math.PI) * k;
        return <circle key={`f${i}`} cx={px} cy={py} r={5 + 4 * rnd(i + 7)} fill={WATER} opacity={0.8 * (1 - p)} />;
      })}
    </g>
  );
};

/** Little part icons used in the PARTS meter and the payoff. kind: heat, water, pinch, trigger. */
export const PartIcon: React.FC<{ kind: number; x: number; y: number; s: number; on: number; t: number }> = ({ kind, x, y, s, on, t }) => {
  const c = on > 0.5 ? [HOT, WATER, TEAL, AMBER][kind] : "rgba(246,241,231,0.45)";
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {kind === 0 && (
        <g>
          {[-14, 0, 14].map((dx, i) => (
            <path key={i} d={`M ${dx} 16 q ${-8} -10 0 -18 q 8 -8 0 -18`} stroke={c} strokeWidth={5} fill="none" strokeLinecap="round" transform={`translate(0 ${2 * Math.sin(t * 4 + i)})`} />
          ))}
        </g>
      )}
      {kind === 1 && <path d="M 0 -22 C 10 -8 16 2 16 9 a 16 16 0 0 1 -32 0 C -16 2 -10 -8 0 -22 Z" fill={c} />}
      {kind === 2 && (
        <g fill="none" stroke={c} strokeWidth={5} strokeLinecap="round">
          <path d="M -16 -22 L -16 -8 Q -16 0 -5 2 L -5 22" />
          <path d="M 16 -22 L 16 -8 Q 16 0 5 2 L 5 22" />
        </g>
      )}
      {kind === 3 && (
        <g fill={c}>
          {[0, 1, 2, 3, 4].map((i) => {
            const a = -Math.PI / 2 + (i - 2) * 0.45;
            return <circle key={i} cx={20 * Math.cos(a)} cy={6 + 20 * Math.sin(a)} r={5} />;
          })}
          <rect x={-14} y={8} width={28} height={10} rx={4} />
        </g>
      )}
    </g>
  );
};

/** Cut-away geyser: cone at (x, gy) on the surface, pipe down to a pinch, cavern and deep reservoir with a heat glow. */
export const Cutaway: React.FC<{
  x: number; gy: number; scale?: number; t: number; heat: number; fill: number; erupt: number; id: string; pinchGlow?: number; boil?: number; trees?: number;
}> = ({ x, gy, scale = 1, t, heat, fill, erupt, id, pinchGlow = 0, boil = 0, trees = 0 }) => {
  const s = scale;
  const pipeW = 26 * s;
  const pinchY = gy + 120 * s;
  const cavY = gy + 210 * s;
  const resY = gy + 360 * s;
  const waterTop = lerp(resY + 90 * s, gy + 4, fill);
  const pipePath = `M ${x - pipeW} ${gy} L ${x - pipeW * 0.9} ${pinchY - 30 * s} Q ${x - pipeW * 0.28} ${pinchY} ${x - pipeW * 0.9} ${pinchY + 30 * s}
    C ${x - 120 * s} ${cavY - 30 * s}, ${x - 120 * s} ${cavY + 50 * s}, ${x - 40 * s} ${cavY + 70 * s}
    L ${x - 30 * s} ${resY - 40 * s} C ${x - 230 * s} ${resY - 20 * s}, ${x - 220 * s} ${resY + 110 * s}, ${x} ${resY + 110 * s}
    C ${x + 230 * s} ${resY + 110 * s}, ${x + 240 * s} ${resY - 20 * s}, ${x + 30 * s} ${resY - 40 * s}
    L ${x + 40 * s} ${cavY + 70 * s} C ${x + 130 * s} ${cavY + 40 * s}, ${x + 110 * s} ${cavY - 40 * s}, ${x + pipeW * 0.9} ${pinchY + 30 * s}
    Q ${x + pipeW * 0.28} ${pinchY} ${x + pipeW * 0.9} ${pinchY - 30 * s} L ${x + pipeW} ${gy} Z`;
  return (
    <g>
      <defs>
        <clipPath id={`pipe-${id}`}><path d={pipePath} /></clipPath>
        <linearGradient id={`wat-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={WATER} />
          <stop offset="100%" stopColor={heat > 0.5 ? "#c8573f" : DEEP} />
        </linearGradient>
      </defs>
      <Glow x={x} y={resY + 160 * s} r={420 * s} color={HOT} o={heat} id={`${id}h`} />
      {/* heat cracks below */}
      {Array.from({ length: 7 }).map((_, i) => {
        const a = -Math.PI / 2 + (i - 3) * 0.33;
        return (
          <path key={i} d={`M ${x + Math.cos(a) * 140 * s} ${resY + 250 * s} l ${Math.cos(a) * 60 * s} ${30 * s} l ${Math.cos(a) * 40 * s} ${50 * s}`} stroke={HOT} strokeWidth={4 * s} fill="none" opacity={heat * (0.5 + 0.5 * Math.sin(t * 2 + i))} />
        );
      })}
      <path d={pipePath} fill="#120e18" stroke={SINTER} strokeWidth={5 * s} strokeOpacity={0.6 + 0.4 * pinchGlow} />
      <g clipPath={`url(#pipe-${id})`}>
        <rect x={x - 300 * s} y={waterTop} width={600 * s} height={resY + 200 * s - waterTop} fill={`url(#wat-${id})`} />
        <path d={`M ${x - 300 * s} ${waterTop} ${Array.from({ length: 13 }).map((_, i) => `L ${x - 300 * s + i * 50 * s} ${waterTop + 4 * s * Math.sin(t * 5 + i)}`).join(" ")} L ${x + 300 * s} ${waterTop}`} stroke="#bff3ff" strokeWidth={3} fill="none" />
        {/* rising bubbles */}
        {Array.from({ length: 26 }).map((_, i) => {
          const p = frac(t * 0.5 * (0.7 + 0.6 * rnd(i + 3)) + rnd(i + 17));
          const by = lerp(resY + 90 * s, waterTop, p);
          const bx = x + (rnd(i + 5) - 0.5) * (by > cavY + 70 * s ? 300 : by > pinchY + 30 * s ? 140 : 30) * s;
          return by >= waterTop ? <circle key={i} cx={bx} cy={by} r={(4 + 6 * rnd(i)) * s * (0.6 + p)} fill="none" stroke={STEAM} strokeWidth={2.5} opacity={boil * 0.9} /> : null;
        })}
      </g>
      {/* pinch marker */}
      <Glow x={x} y={pinchY} r={70 * s} color={TEAL} o={pinchGlow} id={`${id}p`} />
      {/* sinter cone */}
      <path d={`M ${x - 210 * s} ${gy + 2} Q ${x - 90 * s} ${gy - 22 * s} ${x - pipeW * 1.3} ${gy - 34 * s} L ${x + pipeW * 1.3} ${gy - 34 * s} Q ${x + 90 * s} ${gy - 22 * s} ${x + 210 * s} ${gy + 2} Z`} fill={SINTER} />
      <ellipse cx={x} cy={gy - 34 * s} rx={pipeW * 1.3} ry={6 * s} fill="#1a1420" />
      {trees > 0.01 &&
        [-150, -95, 90, 145, -40, 40].map((dx, i) => {
          const g = Math.max(0, Math.min(1, trees * 1.4 - i * 0.07));
          const h = (60 + 25 * rnd(i)) * s * g;
          const bx = x + dx * s;
          const by = gy - (Math.abs(dx) < 60 ? 32 : 14) * s;
          return g <= 0 ? null : (
            <g key={i}>
              <rect x={bx - 4 * s} y={by - h * 0.3} width={8 * s} height={h * 0.3} fill="#6b4a33" />
              <path d={`M ${bx} ${by - h} L ${bx - 22 * s * g} ${by - h * 0.25} L ${bx + 22 * s * g} ${by - h * 0.25} Z`} fill="#2f7a4f" />
            </g>
          );
        })}
      <Column x={x} y={gy - 34 * s} h={560 * s} k={erupt} t={t} w={34 * s} id={`${id}c`} />
      <Steam x={x} y={gy - 40 * s} t={t} o={0.6 * (1 - erupt) * (0.4 + fill)} spread={50 * s} rise={160 * s} size={28 * s} />
    </g>
  );
};

/** Boiling temperature (C) for hydrostatic depth d metres below a surface at about 0.78 bar (Clausius-Clapeyron, approximate). */
export const boilAt = (d: number) => {
  const P = 0.78 + (950 * 9.81 * d) / 1e5;
  return 1 / (1 / 373.15 - (8.314 / 40700) * Math.log(P / 1.013)) - 273.15;
};

export const Stamp: React.FC<{ x: number; y: number; t: number; at: number; text: string; size?: number; until?: number; color?: string }> = ({
  x, y, t, at, text, size = 60, until = 1e9, color = HOT,
}) => {
  const k = interpolate(t, [at, at + 0.22], [0, 1], clamp);
  if (k <= 0 || t > until) return null;
  const sc = lerp(1.8, 1, Easing.out(Easing.cubic)(k));
  const w = text.length * size * 0.66 + 50;
  return (
    <g transform={`translate(${x} ${y}) rotate(-5) scale(${sc})`} opacity={k * (1 - ramp(t, until - 0.3, 0.3))}>
      <rect x={-w / 2} y={-size * 0.8} width={w} height={size * 1.6} rx={14} fill="rgba(7,10,20,0.88)" stroke={color} strokeWidth={6} />
      <text fontFamily={FONT} fontWeight={700} fontSize={size} letterSpacing={3} fill={color} textAnchor="middle" dominantBaseline="central">{text}</text>
    </g>
  );
};
