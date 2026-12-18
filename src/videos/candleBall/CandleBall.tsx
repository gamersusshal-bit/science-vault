import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, Line } from "../../primitives/Captions";
import { SeriesTag } from "../../primitives/SeriesTag";
import { SeriesOutro } from "../../primitives/SeriesOutro";
import { FONT, useFonts } from "../../primitives/useFonts";
import timelineJson from "../../../videos/candle-ball/timeline.json";

const timeline = timelineJson as { duration: number; lines: Line[] };
const line = (id: string) => timeline.lines.find((l) => l.id === id)!;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z']/g, "");
const at = (id: string, w: string, nth = 0) => line(id).words.filter((x) => norm(x.text).startsWith(w))[nth].start;

// palette: indigo cabin, black space, electric blue flame, candle-light amber, lilac accent
const ACCENT = "#9db4ff";
const BLUE = "#3f7bff";
const AMBER = "#ffb13d";
const AIR = "#7df3ff";
const CREAM = "#f6f1ff";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.inOut(Easing.cubic);
const win = (t: number, a: number, b: number, c: number, d: number) => interpolate(t, [a, b, c, d], [0, 1, 1, 0], clamp);
const rnd = (i: number) => {
  const s = Math.sin(i * 91.7 + 47.3) * 43758.5453;
  return s - Math.floor(s);
};
const frac = (x: number) => x - Math.floor(x);

const HOOK = line("hook");
const METER = line("meter");
const RISE = line("rise");
const FEED = line("feed");
const TWIST = line("twist");
const PAYOFF = line("payoff");
const T_BALL = at("hook", "ball");
const T_WHY = at("hook", "why");
const T_FLOATS = at("meter", "floats");
const T_BACK = at("meter", "weight");
const T_DRAGS = at("rise", "drags");
const T_POINT = at("rise", "point");
const T_FRESH = at("feed", "fresh");
const T_AWAY = at("twist", "away");
const T_DIES = at("twist", "dies");
const T_CHOKE = at("twist", "choke");
const T_OXY = at("climax", "oxygen");
const T_SIDE = at("climax", "side");
const T_GLOWS = at("climax", "glows");
const T_BLUE = at("climax", "blue");
const END = timeline.duration;

// ---------- geometry (1080 x 1920) ----------
const FX = 540; // flame centre when round
const FY = 770;
const SHELF = 1262;
const R = 150;

// One closed curve that morphs from a circle (m = 0) to a teardrop (m > 0)
const flamePath = (cx: number, cy: number, w: number, h: number, m: number, sway: number) => {
  let d = "";
  for (let i = 0; i <= 72; i++) {
    const p = (i / 72) * Math.PI * 2;
    const top = (1 + Math.cos(p)) / 2; // 1 at the tip
    const x = cx + w * Math.sin(p) * Math.pow(Math.max(0, Math.sin(p / 2)), m) + sway * top * top;
    const y = cy - h * Math.cos(p);
    d += `${i ? "L" : "M"} ${x.toFixed(1)} ${y.toFixed(1)} `;
  }
  return d + "Z";
};

const Label: React.FC<{ color: string; opacity: number; children: React.ReactNode }> = ({ color, opacity, children }) =>
  opacity <= 0 ? null : (
    <div
      style={{
        position: "absolute", left: 540, top: 268, transform: "translate(-50%, -50%)", fontFamily: FONT, fontWeight: 700, fontSize: 50,
        letterSpacing: 3, color, opacity, whiteSpace: "nowrap", padding: "8px 26px", borderRadius: 14,
        background: "rgba(13,10,34,0.9)", border: `2px solid ${color}99`,
      }}
    >
      {children}
    </div>
  );

// height of a loose object: floats, falls and bounces when weight returns, drifts up again
const looseY = (t: number, float: number, rest: number, seed: number) => {
  const bob = Math.sin(t * 1.1 + seed * 5) * 16;
  if (t < T_BACK) return float + bob;
  const b0 = float + Math.sin(T_BACK * 1.1 + seed * 5) * 16;
  if (t < T_AWAY) {
    const dt = t - T_BACK - 0.1;
    if (dt <= 0) return b0;
    const gAcc = 2400;
    const tf = Math.sqrt((2 * (rest - b0)) / gAcc);
    if (dt < tf) return b0 + 0.5 * gAcc * dt * dt;
    const k = (dt - tf) / 0.34;
    return k < 1 ? rest - 46 * 4 * k * (1 - k) : k < 1.6 ? rest - 14 * 4 * ((k - 1) / 0.6) * (1 - (k - 1) / 0.6) : rest;
  }
  const u = interpolate(t, [T_AWAY, T_AWAY + 2.2], [0, 1], { ...clamp, easing: ease });
  return rest + (float + bob - rest) * u;
};

export const CandleBall: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  // weight: 0 in orbit, 1 on Earth
  const g = t < T_AWAY
    ? interpolate(t, [T_BACK, T_BACK + 0.9], [0, 1], { ...clamp, easing: Easing.out(Easing.back(1.6)) })
    : interpolate(t, [T_AWAY, T_AWAY + 0.7], [1, 0], { ...clamp, easing: ease });
  // flame shape follows the rising gas
  const gf = t < T_AWAY
    ? interpolate(t, [T_BACK + 0.15, RISE.start + 0.5, T_DRAGS, T_POINT], [0, 0.45, 0.55, 1], { ...clamp, easing: ease })
    : interpolate(t, [T_AWAY, T_DIES + 0.2], [1, 0], { ...clamp, easing: ease });
  const choke = win(t, T_DIES + 0.2, T_CHOKE + 0.2, T_OXY, T_GLOWS + 0.2);
  const bloom = win(t, T_BLUE - 0.15, T_BLUE + 0.15, T_BLUE + 0.5, T_BLUE + 2);
  const pop = t < T_BALL ? interpolate(t, [0, T_BALL], [0.72, 1], { ...clamp, easing: Easing.out(Easing.back(2.5)) }) : 1;
  const flick = 1 + 0.02 * Math.sin(t * 9) + gf * 0.04 * Math.sin(t * 17) - choke * 0.05 * Math.abs(Math.sin(t * 13));
  const size = pop * flick * (1 - 0.42 * choke + 0.14 * bloom) * interpolate(t, [END - 1.2, END], [1, 0.72], { ...clamp, easing: ease });
  const w = (R + gf * 18) * size;
  const h = (R + gf * 64) * size;
  const m = gf * 1.35;
  const cy = FY - gf * (64 + 110);
  const sway = gf * (14 * Math.sin(t * 6) + 8 * Math.sin(t * 11));

  // candle hovers in orbit, sits on the shelf with weight, and turns all the way round at the end
  const hover = (1 - Math.min(1, g)) * (Math.sin(t * 1.3) * 9 - 16);
  const spin = interpolate(t, [T_SIDE + 0.3, END - 0.5], [0, 360], { ...clamp, easing: ease });

  // camera
  const ct = [0, T_BALL, HOOK.end, METER.start + 0.8, RISE.start, T_POINT, FEED.start + 0.4, FEED.end, T_AWAY + 0.6, T_CHOKE, T_OXY, T_SIDE, END];
  const z = interpolate(t, ct, [1.0, 1.07, 1.08, 1.0, 1.0, 1.03, 1.08, 1.09, 1.03, 1.09, 1.05, 1.0, 1.0], { ...clamp, easing: ease });
  const camY = interpolate(t, ct, [800, 790, 790, 800, 800, 790, 800, 800, 800, 790, 790, 800, 800], { ...clamp, easing: ease });
  const thump = t > T_BACK + 0.45 && t < T_AWAY ? 10 * Math.exp(-(t - T_BACK - 0.45) * 6) : 0;
  const cam = `translate(540 ${800 + Math.sin(frame * 2.1) * thump}) scale(${z}) translate(-540 ${-camY})`;

  const bobY = 470 + (1 - Math.min(1, g)) * Math.sin(t * 1.4) * 14 + g * 400;
  const springPath = () => {
    const n = 11;
    let d = "M 105 330 ";
    const len = bobY - 45 - 330;
    for (let i = 1; i < n * 2; i++) d += `L ${105 + (i % 2 ? 26 : -26) + Math.sin(t * 2 + i * 0.5) * (1 - Math.min(1, g)) * 7} ${330 + (len * i) / (n * 2)} `;
    return d + `L 105 ${bobY - 45}`;
  };

  const oxy = Math.max(win(t, T_OXY - 0.2, T_OXY + 0.5, END - 0.8, END - 0.1), 0.35 * interpolate(t, [T_BACK, T_BACK + 0.4], [1, 0], clamp));
  const feed = Math.min(1, gf * 1.1) * interpolate(t, [T_FRESH - 0.1, T_FRESH + 0.3], [0.25, 1], clamp);
  const L = (a: number, b: number) => win(t, a, a + 0.2, b - 0.2, b);

  return (
    <AbsoluteFill style={{ background: "#151036" }}>
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <radialGradient id="cbwall" cx="0.5" cy="0.4" r="0.75">
            <stop offset="0" stopColor="#4a3f8f" />
            <stop offset="0.6" stopColor="#2a2160" />
            <stop offset="1" stopColor="#130e33" />
          </radialGradient>
          <radialGradient id="cbball" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#1a2f9a" stopOpacity={0.25} />
            <stop offset="0.6" stopColor="#2f62ff" stopOpacity={0.5} />
            <stop offset="0.88" stopColor="#6fb4ff" stopOpacity={0.98} />
            <stop offset="1" stopColor="#4a86ff" stopOpacity={0.75} />
          </radialGradient>
          <radialGradient id="cbhalo" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor={BLUE} stopOpacity={0.75} />
            <stop offset="1" stopColor={BLUE} stopOpacity={0} />
          </radialGradient>
          <radialGradient id="cbwarm" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor={AMBER} stopOpacity={0.6} />
            <stop offset="1" stopColor={AMBER} stopOpacity={0} />
          </radialGradient>
          <radialGradient id="cbused" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#8f8799" stopOpacity={0.1} />
            <stop offset="0.55" stopColor="#8f8799" stopOpacity={0.75} />
            <stop offset="1" stopColor="#8f8799" stopOpacity={0} />
          </radialGradient>
          <linearGradient id="cbdrop" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ff8a1f" />
            <stop offset="0.5" stopColor="#ffc24a" />
            <stop offset="0.85" stopColor="#ff9f3a" stopOpacity={0.85} />
            <stop offset="1" stopColor="#4a86ff" stopOpacity={0.9} />
          </linearGradient>
          <linearGradient id="cbwax" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#c9bfe6" />
            <stop offset="0.35" stopColor="#fffaf0" />
            <stop offset="1" stopColor="#a293cc" />
          </linearGradient>
          <radialGradient id="cbearth" cx="0.5" cy="0.1" r="0.9">
            <stop offset="0" stopColor="#4fb0ff" />
            <stop offset="0.5" stopColor="#1e5fb5" />
            <stop offset="1" stopColor="#0b2352" />
          </radialGradient>
          <clipPath id="cbport"><circle cx={540} cy={740} r={395} /></clipPath>
          <filter id="cbglow" x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur stdDeviation="10" result="b" />
            <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>
        <g transform={cam}>
          {/* cabin wall */}
          <rect x={-400} y={-500} width={1900} height={2900} fill="url(#cbwall)" />
          {[-60, 1140].map((x) => <rect key={x} x={x - 12} y={-500} width={24} height={2900} fill="#0f0b2b" opacity={0.6} />)}
          {[190, 1420, 1700].map((y) => <rect key={y} x={-400} y={y} width={1900} height={10} fill="#0f0b2b" opacity={0.5} />)}
          {new Array(14).fill(0).map((_, i) => (
            <circle key={i} cx={40 + (i % 7) * 167} cy={i < 7 ? 215 : 1395} r={8} fill="#7a6cc4" opacity={0.6} />
          ))}
          {/* porthole: space and Earth sliding past */}
          <circle cx={540} cy={740} r={440} fill="#6f62b5" />
          <circle cx={540} cy={740} r={418} fill="#2b2360" />
          <g clipPath="url(#cbport)">
            <rect x={140} y={340} width={800} height={800} fill="#05040f" />
            {new Array(60).fill(0).map((_, i) => (
              <circle key={i} cx={140 + ((rnd(i) * 800 + t * 9) % 800)} cy={345 + rnd(i + 70) * 600} r={1.5 + rnd(i + 130) * 2.5} fill="#fff" opacity={0.35 + 0.5 * rnd(i + 9)} />
            ))}
            <circle cx={540} cy={1840} r={860} fill="#7cc7ff" opacity={0.35} />
            <circle cx={540} cy={1850} r={846} fill="url(#cbearth)" />
            <g transform={`rotate(${t * 1.2 - 14} 540 1850)`}>
              {new Array(12).fill(0).map((_, i) => (
                <ellipse key={i} cx={540} cy={1032 + rnd(i) * 70} rx={60 + rnd(i + 4) * 70} ry={9 + rnd(i + 8) * 9} fill="#fff" opacity={0.55} transform={`rotate(${i * 5 - 28} 540 1850)`} />
              ))}
            </g>
          </g>
          {new Array(12).fill(0).map((_, i) => {
            const a = (i / 12) * Math.PI * 2;
            return <circle key={i} cx={540 + Math.cos(a) * 429} cy={740 + Math.sin(a) * 429} r={8} fill="#b9aef0" />;
          })}

          {/* shelf */}
          <rect x={-400} y={SHELF} width={1900} height={26} fill="#8d80d6" />
          <rect x={-400} y={SHELF + 26} width={1900} height={60} fill="#3a2f78" />

          {/* spring scale: the weight sinks to the Earth line */}
          <rect x={45} y={312} width={120} height={20} rx={6} fill="#b9aef0" />
          <line x1={40} y1={870} x2={170} y2={870} stroke={g > 0.8 ? AMBER : "#b9aef0"} strokeWidth={7} strokeDasharray="16 10" />
          <text x={105} y={962} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={34} letterSpacing={0} fill={g > 0.8 ? AMBER : "#d9d1ff"}>EARTH</text>
          <path d={springPath()} fill="none" stroke="#e7e1ff" strokeWidth={7} strokeLinejoin="round" />
          <path d={`M 75 ${bobY - 45} L 135 ${bobY - 45} L 150 ${bobY + 45} L 60 ${bobY + 45} Z`} fill={AMBER} stroke="#5b3a08" strokeWidth={5} strokeLinejoin="round" />

          {/* loose things: an apple, a bolt, a water blob */}
          <g transform={`translate(850 ${looseY(t, 1130, SHELF - 48, 1)}) rotate(${t < T_BACK ? t * 24 : t < T_AWAY ? T_BACK * 24 : T_BACK * 24 + (t - T_AWAY) * 20})`}>
            <path d="M 0 -34 C 50 -62 70 10 34 42 C 18 54 8 46 0 46 C -8 46 -18 54 -34 42 C -70 10 -50 -62 0 -34 Z" fill="#ff5470" stroke="#7a1230" strokeWidth={5} />
            <path d="M 0 -34 Q 4 -56 16 -62" stroke="#5b3a08" strokeWidth={7} fill="none" />
            <ellipse cx={-20} cy={-8} rx={8} ry={14} fill="#fff" opacity={0.5} />
          </g>
          <g transform={`translate(975 ${looseY(t, 500, SHELF - 24, 2)}) rotate(${Math.min(t, T_BACK) * 40 + Math.max(0, t - T_AWAY) * 30})`}>
            <rect x={-14} y={-10} width={28} height={52} rx={5} fill="#cfd3ff" stroke="#4b4590" strokeWidth={4} />
            <rect x={-28} y={-30} width={56} height={26} rx={6} fill="#e8eaff" stroke="#4b4590" strokeWidth={4} />
          </g>
          {(() => {
            const y = looseY(t, 1130, SHELF - 12, 3);
            const flat = t > T_BACK && t < T_AWAY + 1 ? interpolate(t < T_AWAY ? y : y - 0, [SHELF - 90, SHELF - 12], [0, 1], clamp) : 0;
            const wob = Math.sin(t * 5) * 5 * (1 - flat);
            return <ellipse cx={215} cy={y} rx={42 + wob + flat * 60} ry={42 - wob - flat * 30} fill="#58d7ff" opacity={0.75} stroke="#d4f6ff" strokeWidth={4} />;
          })()}

          {/* used air piling up around the flame */}
          <circle cx={FX} cy={FY} r={200 + choke * 190} fill="url(#cbused)" opacity={choke * 0.95} />

          {/* flame glow */}
          <circle cx={FX} cy={FY} r={420 * size} fill="url(#cbhalo)" opacity={(1 - gf) * (0.65 + bloom * 0.35) * (1 - choke * 0.5)} />
          <circle cx={FX} cy={cy} r={520} fill="url(#cbwarm)" opacity={gf * 0.9} />

          {/* candle (turns round the flame at the end) */}
          <g transform={`translate(0 ${hover}) rotate(${spin} ${FX} ${FY})`}>
            <path d={`M 440 868 Q 540 ${846 + gf * 10} 640 868 L 640 1250 Q 540 1268 440 1250 Z`} fill="url(#cbwax)" stroke="#6b5ca8" strokeWidth={5} />
            <ellipse cx={540} cy={868} rx={100} ry={20} fill="#fff6e0" stroke="#b7a8dd" strokeWidth={4} />
            <ellipse cx={540} cy={868} rx={62} ry={11} fill={gf > 0.5 ? "#ffdca0" : "#cfd9ff"} />
            <rect x={440} y={1060} width={200} height={60} fill="#7161c0" opacity={0.75} />
            <path d="M 540 866 Q 534 820 543 778" stroke="#241a3f" strokeWidth={13} fill="none" strokeLinecap="round" />
            <circle cx={543} cy={780} r={9} fill="#ff7a3d" />
          </g>

          {/* hot gas rising */}
          {gf > 0.02 && new Array(34).fill(0).map((_, i) => {
            const p = frac(t * (0.55 + rnd(i) * 0.3) + rnd(i + 40));
            const y = cy - h * 0.5 - p * 560;
            const x = FX + (rnd(i + 80) - 0.5) * (90 + p * 190) + Math.sin(t * 3 + i) * 12;
            return <circle key={i} cx={x} cy={y} r={7 + p * 7} fill={AMBER} opacity={gf * 0.75 * (1 - p) * Math.min(1, p * 6)} />;
          })}
          {/* fresh air rushing in from below */}
          {feed > 0.02 && new Array(46).fill(0).map((_, i) => {
            const p = frac(t * (0.6 + rnd(i + 5) * 0.3) + rnd(i + 21));
            const s = i % 2 ? 1 : -1;
            const x0 = FX + s * (190 + rnd(i + 60) * 250);
            const y0 = 1215 - rnd(i + 33) * 190;
            const x1 = FX + s * (140 + rnd(i + 11) * 40);
            const y1 = 900;
            const x2 = FX + s * 70;
            const y2 = 770;
            const q = 1 - p;
            const X = q * q * x0 + 2 * q * p * x1 + p * p * x2;
            const Y = q * q * y0 + 2 * q * p * y1 + p * p * y2;
            return <circle key={i} cx={X} cy={Y} r={9} fill={AIR} opacity={feed * Math.min(1, p * 5) * Math.min(1, (1 - p) * 5)} />;
          })}
          {feed > 0.5 && [-1, 1].map((s) => (
            <path key={s} d={`M ${FX + s * 330} 1150 Q ${FX + s * 170} 1060 ${FX + s * 135} 880 m ${s * 34} 34 L ${FX + s * 135} 880 m ${-s * 26} 38 L ${FX + s * 135} 880`} transform={`translate(0 ${-12 * Math.abs(Math.sin(t * 5))})`} stroke={AIR} strokeWidth={14} fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={(feed - 0.5) * 2 * 0.9} />
          ))}
          {/* oxygen seeping in from every side */}
          {oxy > 0.02 && new Array(90).fill(0).map((_, i) => {
            const p = frac(t * (0.16 + rnd(i) * 0.1) + rnd(i + 90));
            const a = i * 2.39996 + Math.sin(t * 2 + i) * 0.05;
            const r0 = R * size;
            const r = r0 + (1 - p) * (395 - r0);
            return <circle key={i} cx={FX + Math.cos(a) * r} cy={FY + Math.sin(a) * r} r={7.5} fill={AIR} opacity={oxy * 0.95 * Math.min(1, p * 6) * Math.min(1, (1 - p) * 8)} />;
          })}

          {/* the flame: one shape, two looks */}
          <g filter="url(#cbglow)" transform={`translate(0 ${hover * (1 - gf)})`}>
            <path d={flamePath(FX, cy, w, h, m, sway)} fill="url(#cbball)" opacity={(1 - gf) * (1 - choke * 0.35)} />
            <path d={flamePath(FX, cy, w, h, m, sway)} fill="none" stroke="#a9d4ff" strokeWidth={5} opacity={(1 - gf) * (0.75 + bloom * 0.25) * (1 - choke * 0.5)} />
            <path d={flamePath(FX, cy, w, h, m, sway)} fill="url(#cbdrop)" opacity={gf} />
            <path d={flamePath(FX, cy + h * 0.22, w * 0.6, h * 0.68, m, sway * 0.7)} fill="#fff3bf" opacity={gf * 0.95} />
            <path d={flamePath(FX, cy + h * 0.72, w * 0.42, h * 0.26, m * 0.4, 0)} fill="#5a7dff" opacity={gf * 0.6} />
          </g>
          <circle cx={FX} cy={FY} r={R * size + bloom * 230 * interpolate(t, [T_BLUE, T_BLUE + 1.2], [0, 1], clamp)} fill="none" stroke="#a9d4ff" strokeWidth={6} opacity={bloom * 0.6} />
        </g>
      </svg>

      <Label color={CREAM} opacity={win(t, -1, 0, HOOK.end, HOOK.end + 0.3) * (t < T_WHY - 0.1 ? 0 : 1)}>WHY NO POINT?</Label>
      <Label color={ACCENT} opacity={L(METER.start, T_FLOATS + 0.45)}>IN ORBIT</Label>
      <Label color={AMBER} opacity={L(T_BACK, RISE.start + 0.2)}>WEIGHT: ON</Label>
      <Label color={AMBER} opacity={L(RISE.start + 0.3, RISE.end + 0.3)}>HOT GAS RISES</Label>
      <Label color={AIR} opacity={L(T_FRESH + 0.1, FEED.end + 0.35)}>FRESH AIR IN</Label>
      <Label color={ACCENT} opacity={L(T_AWAY, T_DIES + 0.5)}>WEIGHT: OFF</Label>
      <Label color={"#d6cfe0"} opacity={L(T_DIES + 0.55, T_OXY - 0.1)}>USED AIR PILES UP</Label>
      <Label color={AIR} opacity={L(T_OXY, T_SIDE + 0.7)}>OXYGEN, EVERY SIDE</Label>
      <div
        style={{
          position: "absolute", left: 30, top: 1640, fontFamily: FONT, fontWeight: 700, fontSize: 34, letterSpacing: 3, color: CREAM,
          padding: "6px 16px", borderRadius: 10, background: "rgba(13,10,34,0.85)",
          opacity: 0.7 * interpolate(t, [METER.start, METER.start + 0.4, PAYOFF.start, PAYOFF.start + 0.4], [0, 1, 1, 0], clamp),
        }}
      >
        SIMULATION
      </div>

      <SeriesTag name="Why It Happens" n={26} accent={ACCENT} until={HOOK.end} />
      <Captions lines={timeline.lines} top={1440} accent={ACCENT} />
      <SeriesOutro name="Why It Happens" next={27} accent={ACCENT} />
      <Audio src={staticFile("candle-ball/narration.wav")} />
      <Audio src={staticFile("candle-ball/bed.wav")} volume={0.6} />
    </AbsoluteFill>
  );
};
