import React, { useMemo } from "react";
import { AbsoluteFill, Audio, Easing, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, Line } from "../../primitives/Captions";
import { HookTitle } from "../../primitives/HookTitle";
import { SeriesTag } from "../../primitives/SeriesTag";
import { SeriesOutro } from "../../primitives/SeriesOutro";
import { FONT, useFonts } from "../../primitives/useFonts";
import timelineJson from "../../../videos/cloud-float/timeline.json";

// Flat look. Palette: noon sky blue, white cumulus, sunny yellow accent, rain blue, green hills.
// Droplets are drawn hugely enlarged and not to scale (labelled in the HUD).
const timeline = timelineJson as { duration: number; lines: Line[] };
const line = (id: string) => timeline.lines.find((l) => l.id === id)!;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z']/g, "");
const at = (id: string, w: string) => line(id).words.find((x) => norm(x.text).startsWith(w))!.start;

const ACCENT = "#ffcf3f";
const RAIN = "#2f7dff";
const SKY_T = "#1d63d1";
const SKY_B = "#9fd6ff";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.inOut(Easing.cubic);
const ramp = (t: number, a: number, b: number, e: (x: number) => number = ease) => interpolate(t, [a, b], [0, 1], { ...clamp, easing: e });
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

const HOOK = line("hook");
const MILLION = line("million");
const ALONE = line("alone");
const MERGE = line("merge");
const STRANGE = line("strange");
const RAINL = line("rain");
const PAYOFF = line("payoff");
const END = timeline.duration;
const T_RAINDROP = at("million", "raindrop");
const T_MILLION = at("million", "million");
const T_RISING = at("alone", "rising");
const T_HOLDS = at("alone", "holds");
const T_BUMP = at("merge", "bump");
const T_MERGE = at("merge", "merge");
const T_GROW = at("merge", "grow");
const T_EVERY = at("strange", "every");
const T_HEAVY = at("rain", "heavy");
const T_CANT = at("rain", "can't");
const T_RAIN = at("rain", "rain");

// zoom into the cloud and back out
const IN_A = MILLION.start + 0.05;
const IN_B = MILLION.start + 0.85;
const OUT_A = T_CANT + 0.15;
const OUT_B = T_RAIN - 0.05;

const CX = 540;
const CY = 1010;
const CS = 0.82; // cloud scale

// ---------- macro world: sky, cloud, town ----------
const PUFFS = [
  [0, 0, 250], [-250, 60, 190], [250, 50, 200], [-120, -120, 200], [140, -140, 210], [-420, 130, 140], [420, 120, 150],
  [0, -250, 150], [-300, -60, 150], [310, -60, 160], [-60, 120, 210], [120, 110, 200],
];
const Cloud: React.FC<{ t: number; squash: number }> = ({ t, squash }) => (
  <g transform={`scale(${1 + 0.06 * squash}, ${1 - 0.08 * squash})`}>
    {PUFFS.map(([x, y, r], i) => (
      <circle key={`s${i}`} cx={x} cy={y + 34} r={r} fill="#b9cde3" />
    ))}
    {PUFFS.map(([x, y, r], i) => {
      const b = Math.sin(t * 1.3 + i) * 6;
      return <circle key={i} cx={x} cy={y + b} r={r + Math.sin(t * 0.9 + i * 2) * 4} fill="#ffffff" />;
    })}
    {PUFFS.slice(0, 7).map(([x, y, r], i) => (
      <circle key={`h${i}`} cx={x - r * 0.25} cy={y - r * 0.3} r={r * 0.45} fill="#ffffff" opacity={0.9} />
    ))}
    {/* flat grey base */}
    <rect x={-560} y={170} width={1120} height={120} fill="#dbe6f2" />
    <ellipse cx={0} cy={250} rx={560} ry={60} fill="#cfdcea" />
  </g>
);

const Town: React.FC<{ t: number; wet: number }> = ({ t, wet }) => (
  <g>
    <path d="M0 1260 Q 270 1170 560 1250 T 1080 1230 L 1080 1920 L 0 1920 Z" fill="#59b35f" />
    <path d="M0 1380 Q 300 1300 620 1370 T 1080 1350 L 1080 1920 L 0 1920 Z" fill="#3f9a4c" />
    {[90, 250, 420, 640, 830, 980].map((x, i) => {
      const y = 1330 + (i % 2) * 40;
      const h = 90 + (i % 3) * 30;
      return (
        <g key={i}>
          <rect x={x - 50} y={y - h} width={100} height={h} fill={["#f2e3c9", "#f7c9a8", "#e9e1f5"][i % 3]} />
          <path d={`M${x - 62} ${y - h} L${x} ${y - h - 60} L${x + 62} ${y - h} Z`} fill={["#d9534f", "#7a4b9e", "#2e6fbf"][i % 3]} />
          <rect x={x - 20} y={y - 44} width={40} height={44} fill="#6b4a33" />
          <rect x={x - 40} y={y - h + 22} width={26} height={24} fill="#fff6c7" />
          <rect x={x + 14} y={y - h + 22} width={26} height={24} fill="#fff6c7" />
        </g>
      );
    })}
    {[170, 540, 900].map((x, i) => (
      <g key={`t${i}`}>
        <rect x={x - 10} y={1400 + i * 10} width={20} height={70} fill="#6b4a33" />
        <circle cx={x} cy={1390 + i * 10} r={50 + Math.sin(t * 2 + i) * 2} fill="#2f8a3f" />
      </g>
    ))}
    {/* puddles once it rains */}
    {[200, 470, 760].map((x, i) => (
      <ellipse key={`p${i}`} cx={x} cy={1600 + i * 60} rx={120 * wet} ry={24 * wet} fill={RAIN} opacity={0.55} />
    ))}
  </g>
);

const Macro: React.FC<{ t: number }> = ({ t }) => {
  // hook: the cloud is falling on frame 0, jolts to a stop at 0.5 s and hangs there
  const fallK = ramp(t, 0, 0.5, Easing.in(Easing.quad));
  const y0 = mix(-430, 0, fallK);
  // a second lurch at 1.3 s: it sags, then catches again
  const lurch = 60 * ramp(t, 1.25, 1.45, Easing.in(Easing.quad)) * (1 - ramp(t, 2.6, 3.4));
  const jolt = (t > 0.5 && t < 1.4 ? Math.sin((t - 0.5) * 22) * 26 * Math.exp(-(t - 0.5) * 5) : 0) + (t > 1.45 && t < 2.4 ? Math.sin((t - 1.45) * 22) * 22 * Math.exp(-(t - 1.45) * 5) : 0) + lurch;
  const squash = (t > 0.5 && t < 1.2 ? Math.exp(-(t - 0.5) * 6) : 0) + (t > 1.45 && t < 2.1 ? 0.8 * Math.exp(-(t - 1.45) * 6) : 0);
  const billow = 0.14 * ramp(t, 0.5, 2.3);
  // payoff: drifts back to its resting pose for the loop
  const bob = Math.sin(t * 1.6) * 16;
  const rise = -430 * ramp(t, END - 1.5, END, Easing.in(Easing.quad));
  const cloudY = CY + y0 + jolt + bob + rise;
  const streak = 1 - ramp(t, 0.42, 0.6);
  const raining = ramp(t, T_RAIN - 0.1, T_RAIN + 0.3) * (1 - ramp(t, END - 2.2, END - 0.8));
  const wet = ramp(t, T_RAIN + 0.3, PAYOFF.start + 1.5);
  const tag = 1 - ramp(t, HOOK.end, HOOK.end + 0.3);
  const rainDrops = useMemo(() => Array.from({ length: 70 }, (_, i) => ({ x: 90 + rnd(i) * 900, ph: rnd(i + 99), sp: 0.7 + rnd(i + 7) * 0.5 })), []);
  return (
    <svg width={1080} height={1920} style={{ position: "absolute" }}>
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={mix(0, 1, raining) > 0.5 ? "#3a5b86" : SKY_T} />
          <stop offset="1" stopColor={SKY_B} />
        </linearGradient>
      </defs>
      <rect width={1080} height={1920} fill="url(#sky)" />
      <rect width={1080} height={1920} fill="#3d5878" opacity={0.35 * raining} />
      {/* sun */}
      <circle cx={900} cy={330} r={90} fill="#fff2a8" opacity={1 - 0.7 * raining} />
      <circle cx={900} cy={330} r={130} fill="#fff2a8" opacity={0.25 * (1 - raining)} />
      <g transform="translate(0 210)"><Town t={t} wet={wet} /></g>
      {/* cloud shadow on the town */}
      <ellipse cx={CX} cy={1500} rx={460} ry={46} fill="#1e4a2a" opacity={0.25 * fallK} />
      {/* rain */}
      {raining > 0 &&
        rainDrops.map((d, i) => {
          const y = 1200 + (((t * d.sp * 1.6 + d.ph) % 1) * 620);
          return <line key={i} x1={d.x} y1={y} x2={d.x - 6} y2={y + 46} stroke={RAIN} strokeWidth={7} strokeLinecap="round" opacity={raining} />;
        })}
      {raining > 0 && [200, 470, 760, 330, 640].map((x, i) => {
        const k = (t * 1.3 + i * 0.37) % 1;
        return <ellipse key={`sp${i}`} cx={x} cy={1810 + (i % 3) * 40} rx={30 + 90 * k} ry={8 + 22 * k} fill="none" stroke="#cfe6ff" strokeWidth={5} opacity={(1 - k) * raining} />;
      })}
      {/* fall streaks on frame 0 */}
      {streak > 0 && [-380, -200, 0, 200, 380].map((x, i) => (
        <line key={i} x1={CX + x} y1={cloudY - 360 - i * 30} x2={CX + x} y2={cloudY - 700 - i * 30} stroke="#ffffff" strokeWidth={14} strokeLinecap="round" opacity={0.6 * streak} />
      ))}
      <g transform={`translate(${CX} ${cloudY}) scale(${CS * (1 + billow - 0.06 * wet)})`}>
        <Cloud t={t} squash={squash} />
        {/* the weight tag hanging from the cloud during the hook */}
        {tag > 0 && (
          <g opacity={tag} transform={`rotate(${Math.sin(t * 4.2) * 14 * Math.exp(-t * 0.5)} 0 270)`}>
            <line x1={0} y1={270} x2={0} y2={290} stroke="#3a3a3a" strokeWidth={6} />
            <path d="M-170 290 L170 290 L200 420 L-200 420 Z" fill={ACCENT} stroke="#3a2a00" strokeWidth={8} />
            <text x={0} y={387} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={92} fill="#2a1d00">500 T</text>
          </g>
        )}
      </g>
    </svg>
  );
};

// ---------- micro world: inside the cloud ----------
const DROPS = Array.from({ length: 46 }, (_, i) => ({ x: 60 + rnd(i) * 960, y: 260 + rnd(i + 50) * 1200, r: 13 + rnd(i + 20) * 9, ph: rnd(i + 70) * 6 }));
const HERO = { x: 540, y: 860 };
// neighbours that fly into the hero on bump / merge / grow
const FEEDERS = [
  { from: [300, 640], t: () => T_BUMP },
  { from: [800, 720], t: () => T_MERGE },
  { from: [380, 1100], t: () => T_GROW },
  { from: [760, 1050], t: () => T_GROW + 0.25 },
];

const Arrow: React.FC<{ x: number; y: number; len: number; dir: 1 | -1; color: string; w: number; o?: number }> = ({ x, y, len, dir, color, w, o = 1 }) => {
  const y2 = y + dir * len;
  const hw = w * 1.6;
  return (
    <g opacity={o}>
      <line x1={x} y1={y} x2={x} y2={y2 - dir * hw} stroke={color} strokeWidth={w} strokeLinecap="round" />
      <path d={`M${x - hw} ${y2 - dir * hw * 1.2} L${x + hw} ${y2 - dir * hw * 1.2} L${x} ${y2} Z`} fill={color} />
    </g>
  );
};

const Droplet: React.FC<{ x: number; y: number; r: number; o?: number }> = ({ x, y, r, o = 1 }) => (
  <g opacity={o}>
    <circle cx={x} cy={y} r={r} fill="#5aa6ff" />
    <circle cx={x} cy={y} r={r} fill="none" stroke="#e8f4ff" strokeWidth={Math.max(2, r * 0.12)} />
    <circle cx={x - r * 0.35} cy={y - r * 0.35} r={r * 0.28} fill="#ffffff" opacity={0.85} />
  </g>
);

const Micro: React.FC<{ t: number }> = ({ t }) => {
  // camera inside the cloud
  const close = ramp(t, ALONE.start - 0.1, ALONE.start + 0.6) * (1 - ramp(t, MERGE.start - 0.25, MERGE.start + 0.35));
  const bumpZ = [T_BUMP, T_MERGE, T_GROW].reduce((a, tt) => a + 0.12 * Math.max(0, 1 - Math.abs(t - tt - 0.15) / 0.25), 0);
  const zoom = mix(1, 3.4, close) + bumpZ;
  // the hero drop grows as neighbours merge in
  const g1 = ramp(t, T_BUMP + 0.15, T_BUMP + 0.35);
  const g2 = ramp(t, T_MERGE + 0.15, T_MERGE + 0.35);
  const g3 = ramp(t, T_GROW + 0.15, T_GROW + 0.55);
  const g4 = ramp(t, STRANGE.start, T_HEAVY + 0.3);
  const heroR = 16 + 10 * g1 + 10 * g2 + 18 * g3 + 70 * g4;
  // alone: rising air lifts it; rain: too heavy, it falls out
  const lift = -70 * ramp(t, T_RISING, ALONE.end + 0.2) * (1 - ramp(t, MERGE.start, MERGE.start + 0.6));
  const fallOut = ramp(t, T_CANT - 0.05, OUT_B, Easing.in(Easing.quad));
  const heroY = HERO.y + lift + fallOut * 1300 + Math.sin(t * 2) * 6;
  const outline = ramp(t, T_RAINDROP - 0.1, T_RAINDROP + 0.4) * (1 - ramp(t, ALONE.start - 0.2, ALONE.start + 0.2));
  const air = ramp(t, ALONE.start, T_RISING + 0.2) * (1 - ramp(t, MERGE.start, MERGE.start + 0.4)) + ramp(t, T_EVERY - 0.3, T_EVERY + 0.3) * 0.7;
  const everyArrows = ramp(t, T_EVERY, T_EVERY + 0.5) * (1 - ramp(t, RAINL.start + 0.2, RAINL.start + 0.6));
  const heroArrows = ramp(t, ALONE.start + 0.2, ALONE.start + 0.6) * (1 - ramp(t, MERGE.start - 0.1, MERGE.start + 0.2)) + ramp(t, T_HEAVY - 0.2, T_HEAVY + 0.2) * (1 - fallOut);
  const heavy = ramp(t, T_HEAVY - 0.2, T_HEAVY + 0.4);
  const fieldDrift = -t * 22; // the whole cloud of droplets is carried up by the air
  return (
    <svg width={1080} height={1920} style={{ position: "absolute" }}>
      <defs>
        <radialGradient id="mist" cx="0.5" cy="0.45" r="0.8">
          <stop offset="0" stopColor="#eef5fc" />
          <stop offset="1" stopColor="#9dbbdc" />
        </radialGradient>
      </defs>
      <rect width={1080} height={1920} fill="url(#mist)" />
      <rect width={1080} height={1920} fill="#33618f" opacity={0.55 * close} />
      <g transform={`translate(${HERO.x} ${HERO.y}) rotate(${-16 * ramp(t, MERGE.start - 0.3, T_GROW) * (1 - ramp(t, STRANGE.start - 0.2, STRANGE.start + 0.5))}) scale(${zoom + 0.35 * ramp(t, MERGE.start - 0.2, T_GROW) * (1 - ramp(t, STRANGE.start, STRANGE.start + 0.8))}) translate(${-HERO.x} ${-HERO.y})`}>
        {/* rising-air streaks */}
        {Array.from({ length: 22 }, (_, i) => {
          const x = 40 + rnd(i + 300) * 1000;
          const sp = 380 + rnd(i + 400) * 260;
          const y = 1700 - (((t * sp + rnd(i + 500) * 1800) % 1800));
          return <line key={i} x1={x} y1={y} x2={x} y2={y + 150} stroke="#ffffff" strokeWidth={8 + 6 * close} strokeLinecap="round" opacity={0.25 + 0.6 * air} />;
        })}
        {DROPS.map((d, i) => {
          const y = ((d.y + fieldDrift + Math.sin(t * 0.8 + d.ph) * 14 - 200 + 1500) % 1500) + 200;
          const x = d.x + Math.cos(t * 0.7 + d.ph) * 12;
          if (Math.hypot(x - HERO.x, y - HERO.y) < 120) return null;
          return (
            <g key={i}>
              <Droplet x={x} y={y} r={d.r} />
              {everyArrows > 0 && <Arrow x={x} y={y + d.r + 6} len={34} dir={1} color={ACCENT} w={6} o={everyArrows} />}
            </g>
          );
        })}
        {FEEDERS.map((f, i) => {
          const tt = f.t();
          const k = ramp(t, tt - 0.45, tt + 0.15, Easing.in(Easing.cubic));
          if (t > tt + 0.18 || t < MILLION.start) return null;
          return <Droplet key={i} x={mix(f.from[0], HERO.x, k)} y={mix(f.from[1], heroY, k)} r={24} />;
        })}
        {/* bump flash */}
        {[T_BUMP, T_MERGE, T_GROW].map((tt, i) => {
          const k = Math.max(0, 1 - Math.abs(t - tt - 0.15) / 0.2);
          return k > 0 ? <circle key={i} cx={HERO.x} cy={heroY} r={heroR + 40 * k} fill="none" stroke={ACCENT} strokeWidth={10} opacity={k} /> : null;
        })}
        <Droplet x={HERO.x} y={heroY} r={heroR} />
        {outline > 0 && <circle cx={HERO.x} cy={heroY} r={heroR + 14} fill="none" stroke={ACCENT} strokeWidth={6} opacity={outline} />}
        {heroArrows > 0 && (
          <g>
            {/* weight (down, yellow) against rising air (up, white) */}
            <Arrow x={HERO.x + heroR + 36} y={heroY + heroR + 10} len={mix(160, 40, heavy)} dir={-1} color="#ffffff" w={14} o={heroArrows} />
            <Arrow x={HERO.x - heroR - 36} y={heroY - heroR - 10} len={mix(40, 200, heavy)} dir={1} color={ACCENT} w={mix(8, 16, heavy)} o={heroArrows} />
          </g>
        )}
        {/* a raindrop's size, around one droplet */}
        {outline > 0 && (
          <g opacity={outline}>
            <circle cx={HERO.x} cy={HERO.y} r={330 * outline} fill={RAIN} opacity={0.12} />
            <circle cx={HERO.x} cy={HERO.y} r={330 * outline} fill="none" stroke={RAIN} strokeWidth={10} strokeDasharray="30 18" />
          </g>
        )}
      </g>
    </svg>
  );
};

// ---------- HUD: one raindrop filling up ----------
const DropMeter: React.FC<{ t: number }> = ({ t }) => {
  const on = ramp(t, HOOK.end + 2, HOOK.end + 2.3) * (1 - ramp(t, T_RAIN, T_RAIN + 0.3));
  if (on <= 0) return null;
  const fill = 0.04 + 0.16 * ramp(t, T_BUMP, T_MERGE + 0.3) + 0.25 * ramp(t, T_GROW, T_GROW + 0.6) + 0.55 * ramp(t, STRANGE.start, T_HEAVY + 0.3);
  const full = fill > 0.98;
  const path = "M60 8 C 90 52, 112 80, 112 110 A 52 52 0 0 1 8 110 C 8 80, 30 52, 60 8 Z";
  return (
    <div style={{ position: "absolute", top: 250, left: 56, opacity: on, zIndex: 40, fontFamily: FONT }}>
      <div style={{ display: "flex", alignItems: "center", gap: 22, background: "rgba(10,32,64,0.72)", borderRadius: 26, padding: "16px 28px 16px 20px", border: `4px solid ${full ? ACCENT : "#5d86b8"}` }}>
        <svg width={120} height={170} viewBox="0 0 120 170">
          <defs>
            <clipPath id="dropclip"><path d={path} /></clipPath>
          </defs>
          <path d={path} fill="#1b3558" />
          <rect x={0} y={170 - 170 * fill} width={120} height={170} fill={RAIN} clipPath="url(#dropclip)" />
          <path d={path} fill="none" stroke="#e8f4ff" strokeWidth={6} />
        </svg>
        <div>
          <div style={{ fontSize: 38, fontWeight: 700, color: "#ffffff", letterSpacing: 2 }}>1 RAINDROP</div>
          <div style={{ fontSize: 34, fontWeight: 700, color: full ? ACCENT : "#cfe3f7", letterSpacing: 1 }}>{Math.round(fill * 100)}% FULL</div>
        </div>
      </div>
    </div>
  );
};

const Label: React.FC<{ t: number }> = ({ t }) => {
  let text = "";
  let color = "#ffffff";
  if (t >= 0.25 && t < HOOK.end + 0.1) text = "WATER IN 1 KM³ OF CLOUD";
  if (t >= T_MILLION && t < ALONE.start) { text = "1 RAINDROP = 1,000,000 DROPLETS"; color = ACCENT; }
  if (t >= T_HOLDS && t < MERGE.start) text = "RISING AIR WINS";
  if (t >= T_BUMP && t < STRANGE.start) { text = "BUMP · MERGE · GROW"; color = ACCENT; }
  if (t >= T_EVERY + 0.2 && t < RAINL.start) { text = "ALL OF THEM FALLING"; color = ACCENT; }
  if (t >= T_HEAVY && t < OUT_B) text = "TOO HEAVY TO HOLD";
  if (t >= ALONE.start && t < T_HOLDS) { text = "ENLARGED · NOT TO SCALE"; color = "#dfeaf6"; }
  if (!text) return null;
  return (
    <div style={{ position: "absolute", top: t < HOOK.end + 0.2 ? 1500 : 1260, width: "100%", textAlign: "center", zIndex: 45 }}>
      <span style={{ fontFamily: FONT, fontWeight: 700, fontSize: 56, letterSpacing: 3, color, background: "rgba(10,32,64,0.78)", padding: "10px 30px", borderRadius: 20 }}>{text}</span>
    </div>
  );
};

export const CloudFloat: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const zIn = ramp(t, IN_A, IN_B, Easing.in(Easing.cubic));
  const zOut = ramp(t, OUT_A, OUT_B, Easing.out(Easing.cubic));
  const inside = zIn * (1 - zOut);
  const macroScale = t < OUT_A ? mix(1, 7, zIn) : mix(7, 1, zOut);
  const microScale = t < OUT_A ? mix(1.25, 1, zIn) : mix(1, 2.6, zOut);
  const flash = Math.max(0, 1 - Math.abs(t - mix(IN_A, IN_B, 0.6)) / 0.18, 1 - Math.abs(t - mix(OUT_A, OUT_B, 0.4)) / 0.18);

  return (
    <AbsoluteFill style={{ background: SKY_B }}>
      <AbsoluteFill style={{ transform: `scale(${macroScale})`, transformOrigin: `${CX}px ${CY}px`, opacity: 1 - inside }}>
        <Macro t={t} />
      </AbsoluteFill>
      {inside > 0.001 && (
        <AbsoluteFill style={{ transform: `scale(${microScale})`, transformOrigin: `${HERO.x}px ${HERO.y}px`, opacity: inside }}>
          <Micro t={t} />
        </AbsoluteFill>
      )}
      <AbsoluteFill style={{ background: "#ffffff", opacity: flash * 0.7 }} />
      <DropMeter t={t} />
      <Label t={t} />
      <HookTitle lines={["500 TONNES.", "WHY WON'T", "IT FALL?"]} until={HOOK.end} accent={ACCENT} />
      <SeriesTag name="Why It Happens" n={33} accent={ACCENT} from={HOOK.end + 0.2} until={HOOK.end + 2} />
      <Captions lines={timeline.lines} top={1440} accent={ACCENT} from={HOOK.end + 0.2} />
      <SeriesOutro name="Why It Happens" next={34} accent={ACCENT} />
      <Audio src={staticFile("cloud-float/narration.wav")} />
      <Audio src={staticFile("cloud-float/bed.wav")} volume={0.6} />
    </AbsoluteFill>
  );
};
