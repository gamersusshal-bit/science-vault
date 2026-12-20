import React from "react";
import { Easing, interpolate } from "remotion";
import { Line } from "../../primitives/Captions";
import { FONT } from "../../primitives/useFonts";
import timelineJson from "../../../videos/candle-ball-long/timeline.json";

export const timeline = timelineJson as { duration: number; lines: Line[] };
const L = (id: string) => timeline.lines.find((l) => l.id === id)!;
export const S = (id: string) => L(id).start;
export const E = (id: string) => L(id).end;
export const W = (id: string, startsWith: string, nth = 0) => {
  const ws = L(id).words.filter((x) => x.text.toLowerCase().replace(/[^a-z0-9']/g, "").startsWith(startsWith));
  if (!ws[nth]) throw new Error(`word ${startsWith} (${nth}) not in ${id}`);
  return ws[nth].start;
};

// ---------- Palette: soot black, ember orange, flame blue, air teal, violet for the cool flame ----------
export const BG = "#090c10";
export const INK = "#05070a";
export const PAPER = "#f4efe6";
export const EMBER = "#ff9d3c";
export const YELLOW = "#ffd25e";
export const BLUE = "#4f9dff";
export const AIR = "#79e6d3";
export const VIOLET = "#b48cff";
export const RED = "#ff5c4d";
export const STEEL = "#2a333d";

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
      style={{ paintOrder: "stroke", stroke: "rgba(5,7,10,0.88)", strokeWidth: size / 6, fontVariantNumeric: "tabular-nums" }}
    >
      {children}
    </text>
  );

export const Glow: React.FC<{ x: number; y: number; r: number; color: string; o: number; id: string }> = ({ x, y, r, color, o, id }) =>
  o <= 0.001 ? null : (
    <g opacity={o}>
      <defs>
        <radialGradient id={`gl-${id}`}>
          <stop offset="0%" stopColor={color} stopOpacity={0.6} />
          <stop offset="45%" stopColor={color} stopOpacity={0.18} />
          <stop offset="100%" stopColor={color} stopOpacity={0} />
        </radialGradient>
      </defs>
      <circle cx={x} cy={y} r={r} fill={`url(#gl-${id})`} />
    </g>
  );

/** One closed outline that morphs from a teardrop (round=0) to a circle (round=1). */
const outline = (cx: number, cy: number, w: number, h: number, round: number, sway: number) => {
  const m = 1.35 * (1 - round);
  let d = "";
  for (let i = 0; i <= 60; i++) {
    const p = (i / 60) * Math.PI * 2;
    const top = (1 + Math.cos(p)) / 2;
    const x = cx + w * Math.sin(p) * Math.pow(Math.max(0, Math.sin(p / 2)), m) + sway * top * top;
    const y = cy - (h / 2) * Math.cos(p);
    d += `${i ? "L" : "M"} ${x.toFixed(1)} ${y.toFixed(1)} `;
  }
  return d + "Z";
};

/** Flame sitting on a wick at (x, by). `w` half width, `h` height of the Earth shape. `yellow` 0..1 = soot glow. */
export const Flame: React.FC<{
  x: number; by: number; w: number; h: number; round: number; yellow: number; t: number; id: string; o?: number; lean?: number;
}> = ({ x, by, w, h, round, yellow, t, id, o = 1, lean = 0 }) => {
  if (o <= 0.001) return null;
  const k = 1 - round;
  const flick = 1 + k * (0.035 * Math.sin(t * 11) + 0.025 * Math.sin(t * 17.3)) + round * 0.012 * Math.sin(t * 2.4);
  const H = lerp(h * flick, 2 * w * flick, round);
  const cy = lerp(by - H / 2 + h * 0.06, by - w * 0.35, round);
  const sway = k * (w * 0.16 * Math.sin(t * 6.1) + w * 0.09 * Math.sin(t * 10.7)) + lean;
  const body = outline(x, cy, w * flick, H, round, sway);
  const core = outline(x, cy + H * 0.16 * k, w * 0.6, H * 0.62, round, sway * 0.5);
  return (
    <g opacity={o}>
      <defs>
        <linearGradient id={`fy-${id}`} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor={BLUE} stopOpacity={0.75} />
          <stop offset="22%" stopColor="#ff7b2e" stopOpacity={0.95} />
          <stop offset="55%" stopColor={YELLOW} />
          <stop offset="100%" stopColor={EMBER} stopOpacity={0.9} />
        </linearGradient>
        <radialGradient id={`fr-${id}`}>
          <stop offset="0%" stopColor="#fff3cc" stopOpacity={0.95} />
          <stop offset="55%" stopColor={YELLOW} stopOpacity={0.92} />
          <stop offset="86%" stopColor={EMBER} stopOpacity={0.98} />
          <stop offset="100%" stopColor="#ff7b2e" stopOpacity={0.75} />
        </radialGradient>
        <radialGradient id={`fb-${id}`}>
          <stop offset="0%" stopColor="#163a78" stopOpacity={0.15} />
          <stop offset="62%" stopColor="#2c6fe0" stopOpacity={0.35} />
          <stop offset="88%" stopColor={BLUE} stopOpacity={0.95} />
          <stop offset="100%" stopColor="#a9d4ff" stopOpacity={0.75} />
        </radialGradient>
      </defs>
      <Glow x={x} y={cy} r={Math.max(w, H / 2) * 2.6} color={EMBER} o={0.75 * yellow} id={`${id}a`} />
      <Glow x={x} y={cy} r={w * 3.2} color={BLUE} o={0.75 * (1 - yellow)} id={`${id}b`} />
      <path d={body} fill={`url(#fb-${id})`} opacity={1 - yellow * 0.85} />
      <path d={body} fill={`url(#fr-${id})`} opacity={yellow * Math.sqrt(round)} />
      <path d={body} fill={`url(#fy-${id})`} opacity={yellow * Math.sqrt(1 - round)} />
      <path d={core} fill="#fff3c9" opacity={0.75 * yellow * (1 - round)} />
    </g>
  );
};

/** Spherical flame shell around a floating drop. */
export const Shell: React.FC<{ x: number; y: number; r: number; o: number; color: string; inner?: string; id: string; t: number }> = ({ x, y, r, o, color, inner = color, id, t }) =>
  o <= 0.001 ? null : (
    <g opacity={o}>
      <defs>
        <radialGradient id={`sh-${id}`}>
          <stop offset="0%" stopColor={inner} stopOpacity={0.05} />
          <stop offset="55%" stopColor={inner} stopOpacity={0.22} />
          <stop offset="84%" stopColor={color} stopOpacity={0.95} />
          <stop offset="93%" stopColor="#ffffff" stopOpacity={0.5} />
          <stop offset="100%" stopColor={color} stopOpacity={0} />
        </radialGradient>
      </defs>
      <Glow x={x} y={y} r={r * 2.3} color={color} o={0.85} id={`${id}g`} />
      <circle cx={x} cy={y} r={r * (1 + 0.015 * Math.sin(t * 3.1))} fill={`url(#sh-${id})`} />
    </g>
  );

export const Drop: React.FC<{ x: number; y: number; r: number; t: number }> = ({ x, y, r, t }) => (
  <g>
    <ellipse cx={x} cy={y} rx={r * (1 + 0.02 * Math.sin(t * 3))} ry={r * (1 - 0.02 * Math.sin(t * 3))} fill="#d88a33" stroke="#ffce8a" strokeWidth={3} />
    <ellipse cx={x - r * 0.32} cy={y - r * 0.36} rx={r * 0.26} ry={r * 0.17} fill="#fff3dc" opacity={0.9} transform={`rotate(-35 ${x - r * 0.32} ${y - r * 0.36})`} />
    <path d={`M ${x - r * 0.5} ${y + r * 0.5} Q ${x} ${y + r * 0.95} ${x + r * 0.62} ${y + r * 0.35}`} stroke="#8c4d12" strokeWidth={r * 0.1} fill="none" opacity={0.6} strokeLinecap="round" />
  </g>
);

/** Vapor leaving a drop in every direction, and (optionally) oxygen drifting in. */
export const Vapor: React.FC<{ x: number; y: number; r0: number; r1: number; t: number; o: number; n?: number; color?: string; inward?: boolean; speed?: number; size?: number }> = ({
  x, y, r0, r1, t, o, n = 60, color = "#ffcf94", inward = false, speed = 0.35, size = 5,
}) =>
  o <= 0.001 ? null : (
    <g opacity={o}>
      {Array.from({ length: n }).map((_, i) => {
        const a = rnd(i + 3) * Math.PI * 2;
        const p = frac(t * speed * (0.7 + 0.6 * rnd(i + 50)) + rnd(i + 90));
        const q = inward ? 1 - p : p;
        const r = lerp(r0, r1, q);
        const aa = a + 0.12 * Math.sin(t + i);
        return <circle key={i} cx={x + r * Math.cos(aa)} cy={y + r * Math.sin(aa)} r={size * (0.7 + 0.6 * rnd(i))} fill={color} opacity={Math.sin(p * Math.PI) * 0.9} />;
      })}
    </g>
  );

/** Buoyant flow round a flame at (x, by): cool air sinks in from both sides, hot gas streams up. `k` = strength 0..1. */
export const Convection: React.FC<{ x: number; by: number; h: number; w: number; t: number; k: number; n?: number; speed?: number; spread?: number; below?: number }> = ({
  x, by, h, w, t, k, n = 70, speed = 0.4, spread = 420, below = 90,
}) =>
  k <= 0.01 ? null : (
    <g opacity={k}>
      {Array.from({ length: n }).map((_, i) => {
        const side = i % 2 ? 1 : -1;
        const p = frac(t * speed * (0.8 + 0.4 * rnd(i + 7)) + rnd(i + 20));
        const start = spread * (0.45 + 0.55 * rnd(i + 31));
        const lane = w * (0.15 + 0.95 * rnd(i + 44));
        let px: number, py: number, hot: number;
        if (p < 0.5) {
          const q = ease(p / 0.5);
          px = lerp(start, lane, q);
          py = lerp(by - h * 0.35 * rnd(i + 5) + 0, by + below * 0.5, Math.sin(q * Math.PI * 0.5)) + below * 0.5 * Math.sin(q * Math.PI);
          hot = 0;
        } else {
          const q = (p - 0.5) / 0.5;
          px = lane * (1 + 0.35 * Math.sin(q * 5 + i));
          py = by + below * 0.5 - (h * 1.75 + below) * q * q - 40 * q;
          hot = Math.min(1, q * 3);
        }
        return (
          <g key={i} opacity={Math.min(1, Math.sin(p * Math.PI) * 1.8)}>
            <line x1={x + side * px} y1={py} x2={x + side * px} y2={py + (hot ? 30 * hot : 0)} stroke={EMBER} strokeWidth={4} opacity={0.5 * hot} strokeLinecap="round" />
            <circle cx={x + side * px} cy={py} r={7} fill={hot ? EMBER : AIR} />
          </g>
        );
      })}
    </g>
  );

export const Candle: React.FC<{ x: number; y: number; w: number; h: number; melt?: number }> = ({ x, y, w, h, melt = 1 }) => (
  <g>
    <defs>
      <linearGradient id="waxg" x1="0" x2="1">
        <stop offset="0%" stopColor="#b9a98d" />
        <stop offset="35%" stopColor="#fff6e2" />
        <stop offset="100%" stopColor="#9c8a6c" />
      </linearGradient>
    </defs>
    <rect x={x - w / 2} y={y} width={w} height={h} rx={10} fill="url(#waxg)" />
    <ellipse cx={x} cy={y + 4} rx={w / 2} ry={w * 0.12} fill="#fff9ec" />
    <ellipse cx={x} cy={y + 5} rx={w * 0.38 * melt} ry={w * 0.08 * melt} fill="#f2c983" />
    <path d={`M ${x} ${y + 6} q ${w * 0.03} ${-w * 0.14} 0 ${-w * 0.3}`} stroke="#2b2320" strokeWidth={Math.max(5, w * 0.05)} fill="none" strokeLinecap="round" />
  </g>
);

export const Stamp: React.FC<{ x: number; y: number; t: number; at: number; text: string; size?: number; until?: number }> = ({ x, y, t, at, text, size = 64, until = 1e9 }) => {
  const k = interpolate(t, [at, at + 0.22], [0, 1], clamp);
  if (k <= 0 || t > until) return null;
  const s = lerp(1.9, 1, Easing.out(Easing.cubic)(k));
  const w = text.length * size * 0.68 + 50;
  return (
    <g transform={`translate(${x} ${y}) rotate(-6) scale(${s})`} opacity={k}>
      <rect x={-w / 2} y={-size * 0.8} width={w} height={size * 1.6} rx={14} fill="rgba(5,7,10,0.85)" stroke={RED} strokeWidth={7} />
      <text fontFamily={FONT} fontWeight={700} fontSize={size} letterSpacing={3} fill={RED} textAnchor="middle" dominantBaseline="central">{text}</text>
    </g>
  );
};

export const Clock: React.FC<{ x: number; y: number; text: string; o?: number; color?: string; size?: number; label?: string }> = ({ x, y, text, o = 1, color = PAPER, size = 84, label }) =>
  o <= 0.001 ? null : (
    <g opacity={o}>
      <rect x={x - size * 1.9} y={y - size * 0.72} width={size * 3.8} height={size * 1.44} rx={18} fill="rgba(5,7,10,0.85)" stroke={`${color}88`} strokeWidth={3} />
      <Txt x={x} y={y + 4} size={size} color={color}>{text}</Txt>
      {label && <Txt x={x} y={y - size * 0.72 - 30} size={34} color="rgba(244,239,230,0.85)">{label}</Txt>}
    </g>
  );

/** Planet disc used for Earth and the Moon. */
export const Planet: React.FC<{ x: number; y: number; r: number; rot: number; id: string; moon?: boolean }> = ({ x, y, r, rot, id, moon }) => (
  <g>
    <defs>
      <clipPath id={`pc-${id}`}><circle cx={x} cy={y} r={r} /></clipPath>
      <radialGradient id={`ps-${id}`} cx="36%" cy="32%" r="78%">
        <stop offset="0%" stopColor="#fff" stopOpacity={0.22} />
        <stop offset="60%" stopColor="#000" stopOpacity={0} />
        <stop offset="100%" stopColor="#000" stopOpacity={0.6} />
      </radialGradient>
    </defs>
    {!moon && <circle cx={x} cy={y} r={r * 1.035} fill="#7cc2ff" opacity={0.35} />}
    <circle cx={x} cy={y} r={r} fill={moon ? "#a7a59f" : "#1f62a8"} />
    <g clipPath={`url(#pc-${id})`} transform={`rotate(${rot} ${x} ${y})`}>
      {Array.from({ length: moon ? 16 : 13 }).map((_, i) => {
        const a = rnd(i + 11) * 6.28;
        const d = Math.sqrt(rnd(i + 23)) * r * 0.95;
        const s = r * (moon ? 0.05 + 0.1 * rnd(i + 2) : 0.12 + 0.2 * rnd(i + 2));
        const px = x + d * Math.cos(a);
        const py = y + d * Math.sin(a);
        return moon ? (
          <circle key={i} cx={px} cy={py} r={s} fill="#8a8882" stroke="#c4c2bb" strokeWidth={2} />
        ) : (
          <ellipse key={i} cx={px} cy={py} rx={s * 1.3} ry={s * 0.8} fill={i % 4 === 0 ? "#f2f7fb" : "#4f9e5e"} opacity={i % 4 === 0 ? 0.6 : 1} transform={`rotate(${rnd(i) * 90} ${px} ${py})`} />
        );
      })}
    </g>
    <circle cx={x} cy={y} r={r} fill={`url(#ps-${id})`} />
  </g>
);

export const Fan: React.FC<{ x: number; y: number; r: number; a: number }> = ({ x, y, r, a }) => (
  <g>
    <circle cx={x} cy={y} r={r + 14} fill="#151b22" stroke="#4a5866" strokeWidth={8} />
    <g transform={`rotate(${a} ${x} ${y})`}>
      {[0, 72, 144, 216, 288].map((d) => (
        <path key={d} transform={`rotate(${d} ${x} ${y})`} d={`M ${x} ${y} C ${x + r * 0.2} ${y - r * 0.5}, ${x + r * 0.6} ${y - r * 0.8}, ${x + r * 0.1} ${y - r * 0.95} C ${x - r * 0.25} ${y - r * 0.8}, ${x - r * 0.1} ${y - r * 0.4}, ${x} ${y}`} fill="#7d92a6" />
      ))}
    </g>
    <circle cx={x} cy={y} r={r * 0.2} fill={PAPER} />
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
    <g opacity={o}>
      <line x1={x1} y1={y1} x2={hx} y2={hy} stroke={color} strokeWidth={w} strokeLinecap="round" />
      <path d={`M ${x2} ${y2} L ${hx + nx} ${hy + ny} L ${hx - nx} ${hy - ny} Z`} fill={color} />
    </g>
  );
};

export const RULES = ["IT POINTS UP", "IT GLOWS YELLOW", "A PUFF KILLS IT", "NO FLAME, NO FIRE"];

/** Rule picture in a 300x300 box centred on 0,0. */
export const RulePic: React.FC<{ k: number; t: number; id: string }> = ({ k, t, id }) => {
  if (k === 0)
    return (
      <g>
        <Flame x={0} by={110} w={52} h={210} round={0} yellow={0.8} t={t} id={`${id}0`} />
        <Arrow x1={105} y1={90} x2={105} y2={-100 - 12 * Math.sin(t * 5)} color={AIR} w={11} />
      </g>
    );
  if (k === 1)
    return (
      <g>
        <Flame x={0} by={110} w={66} h={225} round={0} yellow={1} t={t + 3} id={`${id}1`} />
        {Array.from({ length: 10 }).map((_, i) => {
          const a = (i / 10) * 6.283 + t * 0.4;
          return <line key={i} x1={120 * Math.cos(a)} y1={120 * Math.sin(a)} x2={140 * Math.cos(a)} y2={140 * Math.sin(a)} stroke={YELLOW} strokeWidth={7} strokeLinecap="round" />;
        })}
      </g>
    );
  if (k === 2) {
    const p = frac(t * 0.45);
    const dead = p > 0.35 && p < 0.9;
    return (
      <g>
        {[0, 1, 2].map((i) => {
          const q = frac(p * 1.6 + i * 0.12);
          return <path key={i} d={`M ${-150 + 110 * q} ${-20 + i * 42} q 35 -18 70 0`} stroke={AIR} strokeWidth={9} fill="none" strokeLinecap="round" opacity={p < 0.5 ? 1 - q * 0.5 : 0} />;
        })}
        <Flame x={50} by={110} w={46} h={180} round={0} yellow={1} t={t} id={`${id}2`} o={dead ? 0 : p < 0.35 ? 1 - ramp(p, 0.22, 0.12) : ramp(p, 0.9, 0.1)} lean={p < 0.35 ? p * 160 : 0} />
        {dead && [0, 1, 2, 3].map((i) => <circle key={i} cx={50 + 14 * Math.sin(t * 4 + i)} cy={70 - 130 * frac(p * 1.5 + i / 4)} r={13} fill="#9aa4ad" opacity={0.45} />)}
        <path d="M 50 130 l 0 -36" stroke="#3b312c" strokeWidth={11} strokeLinecap="round" />
      </g>
    );
  }
  return (
    <g>
      <path d="M 0 130 q 8 -40 0 -84" stroke="#4a3d36" strokeWidth={13} fill="none" strokeLinecap="round" />
      {[0, 1, 2, 3, 4].map((i) => {
        const q = frac(t * 0.35 + i / 5);
        return <circle key={i} cx={22 * Math.sin(q * 6 + i)} cy={30 - 150 * q} r={10 + 14 * q} fill="#9aa4ad" opacity={0.5 * (1 - q)} />;
      })}
      <circle r={128} fill="none" stroke={RED} strokeWidth={9} strokeDasharray="14 18" transform={`rotate(${t * 20})`} />
    </g>
  );
};
