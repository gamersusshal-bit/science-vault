import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, Line } from "../../primitives/Captions";
import { SeriesTag } from "../../primitives/SeriesTag";
import { SeriesOutro } from "../../primitives/SeriesOutro";
import { FONT, useFonts } from "../../primitives/useFonts";
import timelineJson from "../../../videos/geyser-timer/timeline.json";

const timeline = timelineJson as { duration: number; lines: Line[] };
const line = (id: string) => timeline.lines.find((l) => l.id === id)!;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z']/g, "");
const at = (id: string, w: string) => line(id).words.find((x) => norm(x.text).startsWith(w))!.start;

// palette: morning sky, sinter cream, rock plum, geyser water cyan, magma red, clock yellow
const YELLOW = "#ffcf3d";
const WATER = "#3ec9e6";
const DEEPW = "#1c8fc0";
const MAGMA = "#ff4a1f";
const INK = "#1b1426";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.inOut(Easing.cubic);
const ramp = (t: number, a: number, b: number, e = ease) => interpolate(t, [a, b], [0, 1], { ...clamp, easing: e });
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const rnd = (i: number) => {
  const s = Math.sin(i * 71.3 + 9.1) * 43758.5453;
  return s - Math.floor(s);
};

const HOOK = line("hook");
const CLOCK = line("clock");
const POOL = line("pool");
const DEEP = line("deep");
const TRIG = line("trigger");
const FLASH = line("flash");
const PAYOFF = line("payoff");
const T_ERUPT = at("hook", "erupts");
const T_HUNDRED = at("clock", "hundred");
const T_WIDEN = at("pool", "widen");
const T_HOTPOOL = at("pool", "hot");
const T_HOTTER = at("deep", "hotter");
const T_WEIGHT = at("deep", "weight");
const T_SPILL = at("trigger", "spills");
const T_LID = at("flash", "lid");
const T_FLASH = at("flash", "flashes");
const T_REFILL = PAYOFF.start;
const T_REHEAT = at("payoff", "reheat");
const T_TIMER = at("payoff", "timer");
const END = timeline.duration;

// world geometry: surface at y=0, conduit down to the reservoir
const VENT_Y = 0;
const RES_Y = 950;
const RES_RX = 330;
const RES_RY = 140;
const COND_BOT = RES_Y - RES_RY + 20;

const Label: React.FC<{ x: number; y: number; o: number; children: React.ReactNode; color?: string; size?: number }> = ({ x, y, o, children, color = "#fff", size = 56 }) =>
  o <= 0 ? null : (
    <text x={x} y={y} opacity={o} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={size} letterSpacing={3} fill={color} stroke={INK} strokeWidth={12} paintOrder="stroke" strokeLinejoin="round">
      {children}
    </text>
  );

/** fraction of the conduit filled with liquid water (1 = brim of the vent) */
const fill = (t: number) => {
  if (t < T_ERUPT) return 1;
  if (t < CLOCK.start) return mix(1, 0.08, ramp(t, T_ERUPT, CLOCK.start - 0.1));
  if (t < T_SPILL) return mix(0.08, 1, ramp(t, CLOCK.start, T_SPILL - 0.3, Easing.inOut(Easing.quad)));
  if (t < T_FLASH) return 1 - 0.06 * ramp(t, T_SPILL, T_LID + 0.4);
  if (t < T_REFILL) return mix(0.94, 0, ramp(t, T_FLASH, T_FLASH + 0.6));
  return ramp(t, T_REFILL, END - 0.7, Easing.inOut(Easing.quad));
};

/** clock progress toward the next eruption (0 just after one, 1 when due) */
const clockP = (t: number) => {
  if (t < T_ERUPT) return mix(0.94, 1, t / T_ERUPT);
  if (t < T_FLASH) return ramp(t, T_ERUPT + 0.2, T_FLASH, Easing.linear);
  if (t < T_REFILL) return 0;
  return mix(0, 0.94, ramp(t, T_REFILL, END, Easing.linear));
};

/** jet height in world px (0 = none) */
const jet = (t: number) => {
  const a = interpolate(t, [T_ERUPT - 0.05, T_ERUPT + 0.35, CLOCK.start - 0.6, CLOCK.start + 0.5], [0, 900, 820, 0], { ...clamp, easing: Easing.out(Easing.quad) });
  const b = interpolate(t, [T_FLASH - 0.05, T_FLASH + 0.4, PAYOFF.start - 0.2, PAYOFF.start + 0.9], [0, 1500, 1350, 0], { ...clamp, easing: Easing.out(Easing.quad) });
  return Math.max(a, b);
};

const throatW = (t: number) => mix(38, 300, ramp(t, T_WIDEN - 0.1, T_WIDEN + 0.6) * (1 - ramp(t, POOL.end + 0.05, DEEP.start + 0.1)));

const Sky: React.FC<{ t: number }> = ({ t }) => (
  <g>
    <rect x={-1600} y={-3200} width={4300} height={3240} fill="url(#gsky)" />
    <circle cx={180} cy={-1150} r={70} fill="#fff4cf" opacity={0.9} />
    {[0, 1, 2].map((i) => (
      <ellipse key={i} cx={((i * 420 + t * 14) % 1500) - 200} cy={-1320 + i * 120} rx={150} ry={36} fill="#fff" opacity={0.55} />
    ))}
    {/* distant hills and pines */}
    <path d="M-1600 -40 C -700 -260, -200 -120, 200 -210 C 600 -300, 900 -140, 1300 -230 C 1800 -320, 2300 -120, 2700 -200 V40 H-1600 Z" fill="#7c9fb0" opacity={0.6} />
    {Array.from({ length: 24 }).map((_, i) => {
      const x = -700 + i * 110 + rnd(i) * 40;
      if (x > 300 && x < 780) return null;
      const h = 90 + rnd(i + 5) * 80;
      return <path key={i} d={`M${x} 6 L${x - 30} 6 L${x} ${-h} L${x + 30} 6 Z`} fill="#2f5b4a" />;
    })}
  </g>
);

const Ground: React.FC<{ t: number; w: number; f: number; steamy: number }> = ({ t, w, f, steamy }) => {
  const half = w / 2;
  const widen = (w - 38) / 262;
  const top = COND_BOT - (COND_BOT - VENT_Y) * mix(f, 1, widen) - 50 * widen;
  // conduit outline: narrow throat near surface, wider lower down; widening turns it into a funnel pool
  const condL = `M${540 - half} ${VENT_Y} C ${540 - half - 10} 220, ${540 - 60 - widen * 80} 520, ${540 - 46} ${COND_BOT}`;
  const condR = `L${540 + 46} ${COND_BOT} C ${540 + 60 + widen * 80} 520, ${540 + half + 10} 220, ${540 + half} ${VENT_Y} Z`;
  return (
    <g>
      <rect x={-1600} y={0} width={4300} height={2600} fill="#5a4560" />
      <path d="M-1600 0 H2700 V120 C 1500 160, 900 90, 540 140 C 100 190, -600 110, -1600 150 Z" fill="#e9dcc0" />
      <path d="M-1600 150 C -600 110, 100 190, 540 140 C 900 90, 1500 160, 2700 120 V470 C 1700 520, 1000 420, 540 470 C 0 520, -700 430, -1600 480 Z" fill="#9a6f62" />
      <path d="M-1600 480 C -700 430, 0 520, 540 470 C 1000 420, 1700 520, 2700 470 V760 C 1500 820, 800 700, 540 760 C 200 820, -500 720, -1600 770 Z" fill="#76576c" />
      {/* magma glow far below */}
      <rect x={-1600} y={1060} width={4300} height={1500} fill="url(#gmagma)" />
      {Array.from({ length: 9 }).map((_, i) => {
        const x = 140 + i * 100;
        const y = 1300 - ((t * 60 + i * 50) % 220);
        return <path key={i} d={`M${x} ${y} q 14 -20 0 -40 q -14 -20 0 -40`} stroke="#ffb38a" strokeWidth={6} fill="none" opacity={0.35} />;
      })}
      {/* reservoir chamber */}
      <ellipse cx={540} cy={RES_Y} rx={RES_RX + 18} ry={RES_RY + 18} fill="#3a2a40" />
      <ellipse cx={540} cy={RES_Y} rx={RES_RX} ry={RES_RY} fill={f > 0.02 || t > T_REFILL ? DEEPW : "#2a2034"} />
      {/* conduit walls */}
      <path d={condL + condR} fill="#3a2a40" transform="translate(0,0) scale(1)" stroke="#3a2a40" strokeWidth={36} strokeLinejoin="round" />
      <clipPath id="gcond">
        <path d={condL + condR} />
      </clipPath>
      <g clipPath="url(#gcond)">
        <rect x={0} y={-50} width={1080} height={COND_BOT + 60} fill="#22192c" />
        <rect x={0} y={top} width={1080} height={COND_BOT - top + 40} fill={WATER} />
        <path d={`M0 ${top} ${Array.from({ length: 12 }).map((_, i) => `q 45 ${(i % 2 ? 1 : -1) * 8 * Math.sin(t * 6)} 90 0`).join(" ")}`} stroke="#c9f6ff" strokeWidth={10} fill="none" />
      </g>
      {/* sinter cone */}
      <path d={`M${540 - half - 230} 6 C ${540 - half - 120} -10, ${540 - half - 60} -56, ${540 - half} -62 L${540 + half} -62 C ${540 + half + 60} -56, ${540 + half + 120} -10, ${540 + half + 230} 6 Z`} fill="#f4ead6" stroke="#d8c3a0" strokeWidth={6} />
      <path d={`M${540 - half - 170} 2 C ${540 - half - 90} -12, ${540 - half - 40} -40, ${540 - half} -46`} stroke="#e8833a" strokeWidth={10} fill="none" opacity={0.7} />
      <path d={`M${540 + half + 170} 2 C ${540 + half + 90} -12, ${540 + half + 40} -40, ${540 + half} -46`} stroke="#e8833a" strokeWidth={10} fill="none" opacity={0.7} />
      {/* the pool: when the throat is wide, a calm steaming pool sits in the funnel */}
      {widen > 0.05 && <ellipse cx={540} cy={-56} rx={half + 10} ry={26 * widen} fill={WATER} opacity={widen} stroke="#c9f6ff" strokeWidth={6} />}
      {/* steam wisps */}
      {Array.from({ length: 10 }).map((_, i) => {
        const ph = (t * 0.45 + rnd(i)) % 1;
        const spread = 30 + widen * 120;
        return <circle key={i} cx={540 + (rnd(i + 3) - 0.5) * spread * 2 + Math.sin(t * 2 + i) * 20} cy={-70 - ph * 300} r={30 + ph * 60} fill="#fff" opacity={steamy * 0.5 * (1 - ph)} />;
      })}
    </g>
  );
};

const Jet: React.FC<{ t: number; h: number; steam: boolean }> = ({ t, h, steam }) => {
  if (h <= 1) return null;
  const y0 = -60;
  const top = y0 - h;
  const wob = (k: number) => Math.sin(t * 9 + k) * 10;
  return (
    <g>
      {/* falling spray at the sides */}
      {Array.from({ length: 30 }).map((_, i) => {
        const ph = (t * 0.9 + rnd(i)) % 1;
        const side = i % 2 ? 1 : -1;
        const x = 540 + side * (40 + ph * 260 * (0.6 + rnd(i + 1)));
        const y = top + h * 0.15 + ph * ph * h * 0.9;
        return <circle key={i} cx={x} cy={Math.min(y, -10)} r={8 + rnd(i + 2) * 10} fill="#d8f7ff" opacity={0.8 * (1 - ph * 0.6)} />;
      })}
      {(() => {
        const bw = steam ? 46 : 32;
        const tw = steam ? 230 : 130;
        return (
          <g>
            <path d={`M${540 - bw} ${y0} C ${540 - bw - 10 + wob(1)} ${y0 - h * 0.4}, ${540 - tw + wob(2)} ${top + 160}, ${540 - tw * 0.9 + wob(3)} ${top} L${540 + tw * 0.9 + wob(4)} ${top} C ${540 + tw + wob(5)} ${top + 160}, ${540 + bw + 10 + wob(6)} ${y0 - h * 0.4}, ${540 + bw} ${y0} Z`} fill={steam ? "#ffffff" : WATER} opacity={0.95} />
            <path d={`M${540 - bw * 0.4} ${y0} C ${540 - bw * 0.5} ${y0 - h * 0.5}, ${540 - tw * 0.5} ${top + 160}, ${540 - tw * 0.4} ${top + 30}`} stroke={steam ? "#d6f3ff" : "#ffffff"} strokeWidth={18} fill="none" opacity={0.8} />
          </g>
        );
      })()}
      {/* steam cloud at the top */}
      {Array.from({ length: 16 }).map((_, i) => {
        const a = rnd(i) * Math.PI * 2;
        const r = 50 + rnd(i + 7) * 120;
        return <circle key={i} cx={540 + Math.cos(a) * r * (steam ? 2.2 : 1.5) + Math.sin(t + i) * 15} cy={top + Math.sin(a) * r * 0.7 - 20} r={(steam ? 110 : 80) + rnd(i + 9) * (steam ? 160 : 80)} fill="#fff" opacity={0.85} />;
      })}
    </g>
  );
};

/** bubbles that try to form in the superheated reservoir */
const Bubbles: React.FC<{ t: number; squash: number; boom: number }> = ({ t, squash, boom }) => (
  <g>
    {Array.from({ length: 26 }).map((_, i) => {
      const x = 540 + (rnd(i) - 0.5) * RES_RX * 1.7;
      const y = RES_Y + (rnd(i + 30) - 0.5) * RES_RY * 1.5;
      const ph = (t * 1.6 + rnd(i + 60)) % 1;
      const r0 = 6 + 16 * Math.sin(Math.PI * ph);
      const r = mix(r0, r0 * 0.25, squash) + boom * (40 + rnd(i + 90) * 60);
      return <circle key={i} cx={x} cy={y - boom * 60 * rnd(i + 4)} r={r} fill="#fff" opacity={mix(0.75, 0.5, squash) + boom * 0.25} />;
    })}
  </g>
);

const Thermo: React.FC<{ x: number; y: number; k: number; o: number }> = ({ x, y, k, o }) => (
  <g transform={`translate(${x},${y})`} opacity={o}>
    <rect x={-26} y={-230} width={52} height={250} rx={26} fill="#f2f6fb" stroke={INK} strokeWidth={8} />
    <circle cy={40} r={46} fill={MAGMA} stroke={INK} strokeWidth={8} />
    <rect x={-12} y={20 - 220 * k} width={24} height={220 * k + 20} rx={12} fill={MAGMA} />
    <path d="M26 -120 H70" stroke={YELLOW} strokeWidth={10} strokeLinecap="round" />
  </g>
);

const Clock: React.FC<{ p: number; o: number; pulse: number }> = ({ p, o, pulse }) => {
  const a = p * Math.PI * 2 - Math.PI / 2;
  const R = 92;
  const large = p > 0.5 ? 1 : 0;
  const ex = Math.cos(a) * R;
  const ey = Math.sin(a) * R;
  return (
    <g opacity={o} transform={`scale(${1 + 0.12 * pulse})`}>
      <circle r={R + 18} fill={INK} opacity={0.85} />
      <circle r={R + 6} fill="#fff8e6" />
      {p > 0.003 && <path d={`M0 0 L0 ${-R} A ${R} ${R} 0 ${large} 1 ${ex} ${ey} Z`} fill={YELLOW} />}
      {Array.from({ length: 12 }).map((_, i) => (
        <path key={i} d={`M0 ${-R + 4} V${-R + 20}`} transform={`rotate(${i * 30})`} stroke={INK} strokeWidth={6} />
      ))}
      <path d={`M0 0 L${Math.cos(a) * (R - 10)} ${Math.sin(a) * (R - 10)}`} stroke={INK} strokeWidth={10} strokeLinecap="round" />
      <circle r={12} fill={INK} />
    </g>
  );
};

export const GeyserTimer: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  // camera keyframes: [time, cx, cy, scale]
  const K: [number, number, number, number][] = [
    [0, 540, -350, 1],
    [CLOCK.start + 0.3, 540, -350, 1],
    [POOL.start, 540, 330, 0.72],
    [T_HOTPOOL - 0.2, 540, 40, 1.05],
    [POOL.end + 0.1, 540, 40, 1.05],
    [DEEP.start + 0.6, 540, RES_Y - 20, 1.75],
    [T_WEIGHT - 0.1, 540, RES_Y - 60, 1.7],
    [DEEP.end, 540, RES_Y - 260, 1.25],
    [TRIG.start + 0.6, 540, -40, 1.55],
    [T_SPILL + 0.4, 540, -60, 1.6],
    [T_LID + 0.2, 540, 300, 0.7],
    [T_FLASH - 0.05, 540, 330, 0.66],
    [T_FLASH + 0.6, 540, -520, 0.62],
    [PAYOFF.start + 0.3, 540, -480, 0.68],
    [END - 0.9, 540, -350, 1],
    [END, 540, -350, 1],
  ];
  const ks = K.map((k) => k[0]);
  const cx = interpolate(t, ks, K.map((k) => k[1]), { ...clamp, easing: ease });
  const cy = interpolate(t, ks, K.map((k) => k[2]), { ...clamp, easing: ease });
  const cs = interpolate(t, ks, K.map((k) => k[3]), { ...clamp, easing: ease });
  const shake = (t > T_FLASH && t < T_FLASH + 1.2 ? Math.sin(t * 70) * 16 * (1 - (t - T_FLASH) / 1.2) : 0) + (t > T_ERUPT && t < T_ERUPT + 0.6 ? Math.sin(t * 80) * 8 * (1 - (t - T_ERUPT) / 0.6) : 0);

  const f = fill(t);
  const h = jet(t);
  const w = throatW(t);
  const steamy = 1 - ramp(t, T_ERUPT, T_ERUPT + 0.3) * (1 - ramp(t, CLOCK.end, CLOCK.end + 0.5)) * 0.6;
  const squash = ramp(t, T_WEIGHT, T_WEIGHT + 0.5) * (1 - ramp(t, T_LID, T_FLASH));
  const boom = ramp(t, T_FLASH - 0.1, T_FLASH + 0.35) * (1 - ramp(t, PAYOFF.start, PAYOFF.start + 0.6));
  const heat = interpolate(t, [DEEP.start, T_HOTTER, T_HOTTER + 0.5], [0.3, 0.45, 0.78], clamp);
  const thermoO = ramp(t, DEEP.start + 0.2, DEEP.start + 0.5) * (1 - ramp(t, DEEP.end, DEEP.end + 0.3));
  const arrows = ramp(t, T_WEIGHT - 0.1, T_WEIGHT + 0.3) * (1 - ramp(t, T_LID + 0.1, T_LID + 0.6));
  const spill = t > T_SPILL - 0.1 && t < T_FLASH ? t - (T_SPILL - 0.1) : -1;
  const reheat = ramp(t, T_REHEAT - 0.1, T_REHEAT + 0.3) * (1 - ramp(t, T_TIMER, T_TIMER + 0.5));
  const clockPulse = Math.max(0, 1 - Math.abs(t - T_HUNDRED) * 2.5) + Math.max(0, 1 - Math.abs(t - T_TIMER - 0.15) * 2.5);
  const flashO = t > T_FLASH && t < T_FLASH + 0.35 ? 0.85 * (1 - (t - T_FLASH) / 0.35) : 0;

  // one label at a time (screen space below the scene centre)
  const lab = (a: number, b: number) => ramp(t, a, a + 0.25) * (1 - ramp(t, b - 0.25, b));

  return (
    <AbsoluteFill style={{ background: "#5fa8d3" }}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute" }}>
        <defs>
          <linearGradient id="gsky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#2f78b4" />
            <stop offset="0.6" stopColor="#7fc0e4" />
            <stop offset="1" stopColor="#f8dcae" />
          </linearGradient>
          <linearGradient id="gmagma" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#5a4560" stopOpacity={0} />
            <stop offset="0.25" stopColor="#b8323a" />
            <stop offset="0.6" stopColor={MAGMA} />
            <stop offset="1" stopColor="#ffb02e" />
          </linearGradient>
          <linearGradient id="gcap" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={INK} stopOpacity={0} />
            <stop offset="0.3" stopColor={INK} stopOpacity={0.6} />
            <stop offset="0.7" stopColor={INK} stopOpacity={0.6} />
            <stop offset="1" stopColor={INK} stopOpacity={0} />
          </linearGradient>
        </defs>
        <g transform={`translate(${540 + shake},${800 + shake * 0.5}) scale(${cs}) translate(${-cx},${-cy})`}>
          <Sky t={t} />
          <Ground t={t} w={w} f={f} steamy={steamy} />
          {/* rising steam inside the conduit during the flash */}
          {boom > 0 && (
            <g>
              {Array.from({ length: 22 }).map((_, i) => {
                const ph = (t * 2.2 + rnd(i)) % 1;
                return <circle key={i} cx={540 + (rnd(i + 2) - 0.5) * 50} cy={COND_BOT - ph * (COND_BOT + 40)} r={18 + rnd(i + 5) * 16} fill="#fff" opacity={0.9 * boom} />;
              })}
            </g>
          )}
          <g>
            <Bubbles t={t} squash={squash} boom={boom} />
          </g>
          {/* weight of the water column pressing down */}
          {arrows > 0 &&
            [0, 1, 2, 3].map((i) => {
              const y = 140 + i * 160 + ((t * 120) % 160);
              return <path key={i} d={`M${470} ${y} L540 ${y + 60} L610 ${y}`} stroke={YELLOW} strokeWidth={22} fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={arrows * (y < COND_BOT - 60 ? 1 : 0)} />;
            })}
          <Thermo x={305} y={RES_Y + 40} k={heat} o={thermoO} />
          {/* reheating glow */}
          {reheat > 0 && <ellipse cx={540} cy={RES_Y + 120} rx={360} ry={90} fill={MAGMA} opacity={0.5 * reheat} />}
          {/* spill over the rim */}
          {spill >= 0 &&
            Array.from({ length: 14 }).map((_, i) => {
              const ph = (spill * 0.9 + rnd(i) * 0.6) % 1;
              const side = i % 2 ? 1 : -1;
              return <circle key={i} cx={540 + side * (24 + ph * 200)} cy={-66 + ph * ph * 70} r={12 + rnd(i + 3) * 8} fill={WATER} stroke="#c9f6ff" strokeWidth={3} opacity={Math.min(1, spill * 4)} />;
            })}
          <Jet t={t} h={h} steam={t > T_FLASH - 0.1 && t < PAYOFF.start + 0.9} />
        </g>
        {/* in-world labels in screen space, one at a time */}
        <Label x={540} y={560} o={lab(T_HUNDRED - 0.2, POOL.start)} size={92} color={YELLOW}>100 MIN</Label>
        <Label x={540} y={620} o={lab(T_HOTPOOL - 0.25, POOL.end + 0.2)}>JUST A HOT POOL</Label>
        <Label x={540} y={620} o={lab(T_HOTTER - 0.1, T_WEIGHT)}>HOTTER THAN BOILING</Label>
        <Label x={540} y={620} o={lab(T_WEIGHT, DEEP.end + 0.1)}>WEIGHT ABOVE</Label>
        <Label x={540} y={620} o={lab(T_SPILL - 0.05, T_LID + 0.1)}>SPILL</Label>
        <rect y={1370} width={1080} height={300} fill="url(#gcap)" opacity={ramp(t, HOOK.end - 0.2, HOOK.end + 0.2)} />
        <g transform="translate(900,330)">
          <Clock p={clockP(t)} o={ramp(t, HOOK.end - 0.3, HOOK.end) * (t < FLASH.start ? 1 : 1)} pulse={clockPulse} />
        </g>
        {flashO > 0 && <rect width={1080} height={1920} fill="#fff" opacity={flashO} />}
      </svg>
      {/* frame 0 shows the clock too, below the series chip */}
      {t < HOOK.end && (
        <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute" }}>
          <g transform="translate(900,330)">
            <Clock p={clockP(t)} o={1 - ramp(t, HOOK.end - 0.3, HOOK.end)} pulse={0} />
          </g>
        </svg>
      )}
      <SeriesTag name="Why It Happens" n={28} accent={YELLOW} until={HOOK.end} />
      <Captions lines={timeline.lines} top={1440} accent={YELLOW} />
      <SeriesOutro name="Why It Happens" next={29} accent={YELLOW} />
      <Audio src={staticFile("geyser-timer/narration.wav")} />
      <Audio src={staticFile("geyser-timer/bed.wav")} volume={0.6} />
    </AbsoluteFill>
  );
};
