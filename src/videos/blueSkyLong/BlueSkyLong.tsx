import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, Line } from "../../primitives/Captions";
import { SeriesOutro } from "../../primitives/SeriesOutro";
import { FONT, useFonts } from "../../primitives/useFonts";
import timelineJson from "../../../videos/blue-sky-long/timeline.json";

/**
 * Weekly long video (1920x1080): "Why Is the Sky Blue? And Why Mars Has Blue Sunsets".
 * Eight worlds side by side on one strip; the camera pans between them at each chapter:
 * 0 four skies cold open, 1 prism lab + the airless Moon, 2 magnified air + a hill under the sky,
 * 3 why not violet (three catches) + the pale horizon, 4 clouds and droplets, 5 the sunset path
 * through a curved shell of air, 6 Mars at dusk, 7 the four skies again with their rules.
 * A SKIES SOLVED 0/4 meter runs top right. All timing comes from the narration timeline.
 */

const timeline = timelineJson as { duration: number; lines: Line[] };
const L = (id: string) => timeline.lines.find((l) => l.id === id)!;
const S = (id: string) => L(id).start;
const E = (id: string) => L(id).end;
const W = (id: string, startsWith: string, nth = 0) => {
  const ws = L(id).words.filter((x) => x.text.toLowerCase().replace(/[^a-z0-9']/g, "").startsWith(startsWith));
  if (!ws[nth]) throw new Error(`word ${startsWith} not in ${id}`);
  return ws[nth].start;
};

// ---------- Palette: dusk navy, amber accent ----------
const AMBER = "#ffb347";
const CREAM = "#fff4e0";
const INK = "#070b1c";
const SKYBLUE = "#4f8fe8";
const PALE = "#a9d0ff";
const RED = "#ff5b3a";
const GREEN = "#5fe08a";
const VIOLET = "#a77bff";
const MARS = "#c9875a";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.inOut(Easing.cubic);
const ramp = (t: number, a: number, d = 0.5) => interpolate(t, [a, a + d], [0, 1], { ...clamp, easing: ease });
const win = (t: number, a: number, b: number, f = 0.35) =>
  b - a < 2 * f ? 0 : interpolate(t, [a, a + f, b - f, b], [0, 1, 1, 0], clamp);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mix = (a: string, b: string, k: number) => {
  const A = hex(a);
  const B = hex(b);
  const kk = Math.max(0, Math.min(1, k));
  return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], kk))).join(",")})`;
};
const rnd = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

// Spectrum: wavelength (nm) and colour; Rayleigh scattering relative to red: (700/l)^4.
const SPEC = [
  { name: "VIOLET", l: 400, c: VIOLET },
  { name: "BLUE", l: 450, c: "#3f7dff" },
  { name: "GREEN", l: 530, c: GREEN },
  { name: "YELLOW", l: 580, c: "#ffe14d" },
  { name: "RED", l: 700, c: RED },
];
const RAINBOW = [RED, "#ff9a3a", "#ffe14d", GREEN, "#3fb8ff", "#3f6bff", VIOLET];
const scat = (l: number) => Math.pow(700 / l, 4);

/** Colour of direct sunlight after crossing `am` air masses (Rayleigh only, simplified). */
const beamColour = (am: number) => {
  const tau = (l: number) => 0.0088 * Math.pow(l / 1000, -4.05) * 0.1 * 0.93; // optical depth per air mass (approx.)
  const T = [610, 550, 465].map((l) => Math.exp(-tau(l) * am * 10));
  const m = Math.max(...T);
  return `rgb(${T.map((v) => Math.round(255 * Math.pow(v / m, 0.6))).join(",")})`;
};
/** Kasten-Young relative air mass for a solar elevation in degrees (about 38 at the horizon). */
const airmass = (elev: number) => {
  const z = 90 - elev;
  return 1 / (Math.cos((z * Math.PI) / 180) + 0.50572 * Math.pow(96.07995 - z, -1.6364));
};

// ---------- Beats ----------
const T_WHITE = W("hook", "white");
const T_FOUR = W("hook", "four");
const T_PAINT = W("hook", "painting");
const T_M_BLUE = W("meter", "blue");
const T_M_WHITE = W("meter", "white");
const T_M_RED = W("meter", "red");
const T_M_MARS = W("meter", "mars");
const T_COUNTER = W("promise", "counter");
const T_P_MOON = W("promise", "moon");

const T_PRISM = W("prism", "prism");
const T_FANS = W("prism", "fans");
const T_EACH = W("prism", "each");
const T_REDW = W("prism", "red");
const T_VIOW = W("prism", "violet");
const T_WHITE2 = W("white", "white");
const T_TOGETHER = W("white", "together");
const T_TAKE = W("moon", "take");
const T_ONMOON = W("moon", "moon");
const T_BLACK = W("moon", "black");
const T_NEIL = W("moon", "neil");
const T_SAME = W("moon2", "same");
const T_MADE = W("moon2", "made");

const T_AIR = W("molecules", "air");
const T_NITRO = W("molecules", "nitrogen");
const T_OXY = W("molecules", "oxygen");
const T_SMALL = W("molecules", "far");
const T_SHAKES = W("molecules", "shakes");
const T_SENDS = W("molecules", "sends");
const T_SCAT = W("molecules", "scattering");
const T_RULE = S("rule");
const T_SHORTER = W("rule", "shorter");
const T_SIX = W("rule", "six");
const T_EVERY = S("everywhere");
const T_SIDEWAYS = W("everywhere", "sideways");
const T_WHEREVER = W("everywhere", "wherever");
const T_BLUESKY = W("everywhere", "that's");

const T_VMOST = W("violet", "violet");
const T_CATCH = W("violet", "three");
const T_C1 = W("violet", "sun");
const T_C2 = W("violet", "some");
const T_C3 = W("violet", "eyes");
const T_EYE = S("eye");
const T_PALE = W("eye", "pale");
const T_HOR = S("horizon");
const T_CROSSED = W("horizon", "crossed");
const T_REMEMBER = W("horizon", "remember");

const T_DROP = W("droplets", "droplets");
const T_HUGE = W("droplets", "huge");
const T_BIGGER = W("droplets", "bigger");
const T_EQUAL = W("droplets", "scatters");
const T_CW = S("cloudwhite");
const T_CWHITE = W("cloudwhite", "white");
const T_STACK = W("grey", "stack");
const T_BOUNCED = W("grey", "bounced");
const T_RAIN = W("grey", "rain");

const T_SINK = W("path", "sink");
const T_NOON = W("path", "noon");
const T_HORIZ = W("path", "horizon");
const T_THIRTY = W("path", "thirty");
const T_STRIP_BLUE = W("strip", "blue");
const T_STRIP_GREEN = W("strip", "green");
const T_LEFT = W("strip", "mostly");
const T_SURVIVES = W("red", "survives");

const T_FLIPS = W("q6", "flips");
const T_DUST = W("mars1", "dust");
const T_ABSORB = W("mars1", "absorbs");
const T_SET = W("mars2", "set");
const T_GLOW = W("mars2", "glow");
const T_GRAINS = W("mars3", "grains");
const T_SCAT2 = W("mars3", "scatter");
const T_OPP = W("mars3", "opposite");

const T_R1 = W("climax", "tiny");
const T_R2 = W("climax", "big");
const T_R3 = W("climax", "long");
const T_R4 = W("climax", "dust");
const T_PAY = S("payoff");
const T_SORTED = W("payoff", "sorted");

const SOLVED = [T_BLUESKY, T_CWHITE, T_SURVIVES, T_OPP];

const CH = ["q1", "q2", "q3", "q4", "q5", "q6", "climax"].map(S);
const WORLD_STARTS = [0, ...CH];

// ---------- Shared drawing ----------
const Txt: React.FC<{
  x: number;
  y: number;
  o?: number;
  size?: number;
  color?: string;
  anchor?: "start" | "middle" | "end";
  weight?: number;
  spacing?: number;
  children: React.ReactNode;
}> = ({ x, y, o = 1, size = 36, color = CREAM, anchor = "middle", weight = 700, spacing = 3, children }) =>
  o <= 0 ? null : (
    <text
      x={x}
      y={y}
      opacity={o}
      fontFamily={FONT}
      fontWeight={weight}
      fontSize={size}
      letterSpacing={spacing}
      fill={color}
      textAnchor={anchor}
      dominantBaseline="middle"
      style={{ paintOrder: "stroke", stroke: "rgba(5,8,22,0.88)", strokeWidth: size / 6 }}
    >
      {children}
    </text>
  );

const Svg: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: "absolute", left: 0, top: 0 }}>
    {children}
  </svg>
);

const Sun: React.FC<{ x: number; y: number; r?: number; color?: string; glow?: number }> = ({ x, y, r = 60, color = "#fffdf5", glow = 1 }) => (
  <g>
    <circle cx={x} cy={y} r={r * 3.2} fill={color} opacity={0.08 * glow} />
    <circle cx={x} cy={y} r={r * 1.9} fill={color} opacity={0.16 * glow} />
    <circle cx={x} cy={y} r={r} fill={color} />
  </g>
);

/** A generic standing figure (no face), facing the viewer. */
const Person: React.FC<{ x: number; y: number; s?: number; color?: string }> = ({ x, y, s = 1, color = "#1a1f38" }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <circle cx={0} cy={-118} r={20} fill={color} />
    <path d="M -24 -94 Q 0 -102 24 -94 L 30 -30 L 16 -30 L 14 0 L -14 0 L -16 -30 L -30 -30 Z" fill={color} />
  </g>
);

const Eye: React.FC<{ x: number; y: number; s?: number; o?: number }> = ({ x, y, s = 1, o = 1 }) =>
  o <= 0 ? null : (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={o}>
      <path d="M -60 0 Q 0 -46 60 0 Q 0 46 -60 0 Z" fill={CREAM} stroke={INK} strokeWidth={4} />
      <circle r={22} fill="#3a6fd8" />
      <circle r={10} fill={INK} />
      <circle cx={-7} cy={-7} r={4} fill="#fff" />
    </g>
  );

const Tick: React.FC<{ x: number; y: number; s: number; color?: string }> = ({ x, y, s, color = AMBER }) =>
  s <= 0 ? null : (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <circle r={26} fill={color} />
      <path d="M -12 0 L -3 10 L 13 -9" stroke={INK} strokeWidth={6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );

/** A wave drawn as a sine path from x0 to x1 around y. */
const wavePath = (x0: number, x1: number, y: number, lam: number, amp: number, phase: number) => {
  let d = "";
  for (let x = x0; x <= x1; x += 4) {
    const yy = y + amp * Math.sin(((x - x0) / lam) * 2 * Math.PI - phase);
    d += `${x === x0 ? "M" : "L"} ${x.toFixed(1)} ${yy.toFixed(1)} `;
  }
  return d;
};

type SkyKind = "noon" | "cloud" | "sunset" | "mars";
const SKY_LABEL: Record<SkyKind, string> = { noon: "NOON", cloud: "CLOUDS", sunset: "SUNSET", mars: "MARS SUNSET" };

/** One of the four sky "windows", drawn in local box coordinates. */
const SkyPanel: React.FC<{ kind: SkyKind; x: number; y: number; w: number; h: number; t: number; hi?: number; id: string }> = ({
  kind,
  x,
  y,
  w,
  h,
  t,
  hi = 0,
  id,
}) => {
  const g = `sky-${id}-${kind}`;
  const stops: Record<SkyKind, [string, string, string]> = {
    noon: ["#1f5bc4", "#4f8fe8", "#b9dbff"],
    cloud: ["#2a66cc", "#5b98ea", "#bcdcff"],
    sunset: ["#272a64", "#e8573a", "#ffd27a"],
    mars: ["#2a2430", "#5a4a48", "#8a7466"],
  };
  const [a, b, c] = stops[kind];
  const gy = y + h * 0.72;
  const drift = Math.sin(t * 0.6) * 10;
  return (
    <g>
      <defs>
        <linearGradient id={g} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={a} />
          <stop offset="0.6" stopColor={b} />
          <stop offset="1" stopColor={c} />
        </linearGradient>
        <clipPath id={`${g}-clip`}>
          <rect x={x} y={y} width={w} height={h} rx={22} />
        </clipPath>
      </defs>
      {hi > 0 && <rect x={x - 10} y={y - 10} width={w + 20} height={h + 20} rx={30} fill="none" stroke={AMBER} strokeWidth={6} opacity={hi} />}
      <g clipPath={`url(#${g}-clip)`}>
        <rect x={x} y={y} width={w} height={h} fill={`url(#${g})`} />
        {kind === "noon" && <Sun x={x + w * 0.72} y={y + h * 0.2 + drift * 0.3} r={30} />}
        {kind === "cloud" && (
          <g transform={`translate(${x + w / 2 + drift} ${y + h * 0.38})`}>
            {[[-80, 10, 50], [-30, -20, 64], [30, -10, 58], [80, 15, 44], [0, 25, 60]].map(([cx, cy, r], i) => (
              <circle key={i} cx={cx} cy={cy} r={r} fill="#ffffff" />
            ))}
            <ellipse cx={0} cy={58} rx={130} ry={22} fill="#c8cfdc" />
          </g>
        )}
        {kind === "sunset" && (
          <>
            <circle cx={x + w / 2} cy={gy} r={h * 0.13 * 3} fill="#ffb060" opacity={0.25} />
            <circle cx={x + w / 2} cy={gy + 4 - drift * 0.2} r={h * 0.11} fill="#ff8a3a" />
          </>
        )}
        {kind === "mars" && (
          <>
            <circle cx={x + w / 2} cy={gy - 6} r={h * 0.26} fill="#6f9cff" opacity={0.22 + 0.06 * Math.sin(t * 1.5)} />
            <circle cx={x + w / 2} cy={gy - 6} r={h * 0.14} fill="#8fb6ff" opacity={0.35} />
            <circle cx={x + w / 2} cy={gy - 6 - drift * 0.15} r={h * 0.05} fill="#f4f7ff" />
          </>
        )}
        <rect x={x} y={gy} width={w} height={h - (gy - y)} fill={kind === "mars" ? "#5a2e1c" : kind === "sunset" ? "#2a1626" : "#2f5a2c"} />
        <path
          d={`M ${x} ${gy + 18} Q ${x + w * 0.3} ${gy - 8} ${x + w * 0.55} ${gy + 10} T ${x + w} ${gy + 6} L ${x + w} ${y + h} L ${x} ${y + h} Z`}
          fill={kind === "mars" ? "#7a3d22" : kind === "sunset" ? "#1d0f1c" : "#3c7236"}
        />
      </g>
      <rect x={x} y={y} width={w} height={h} rx={22} fill="none" stroke="rgba(255,244,224,0.55)" strokeWidth={3} />
    </g>
  );
};

// ---------- World 0: four skies (cold open) ----------
const PANEL_W = 400;
const PANEL_H = 440;
const PANEL_X = (i: number) => 115 + i * (PANEL_W + 30);
const PANEL_Y = 340;
const KINDS: SkyKind[] = ["noon", "cloud", "sunset", "mars"];

const World0: React.FC<{ t: number }> = ({ t }) => {
  const { fps } = useVideoConfig();
  const flare = spring({ frame: Math.round((t - T_WHITE + 0.15) * fps), fps, config: { damping: 9, stiffness: 120 } });
  const sunR = 30 + 34 * Math.min(1.2, flare);
  const meterHi = [T_M_BLUE, T_M_WHITE, T_M_RED, T_M_MARS];
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 20%, #1b2550 0%, #0a0f26 60%, #060914 100%)" }}>
      <Svg>
        {Array.from({ length: 70 }).map((_, i) => (
          <circle key={i} cx={rnd(i) * 1920} cy={rnd(i + 99) * 320} r={1 + rnd(i + 7) * 1.8} fill="#fff" opacity={0.25 + 0.3 * Math.sin(t * 2 + i)} />
        ))}
        {KINDS.map((k, i) => {
          const st = T_FOUR + i * 0.22;
          const o = ramp(t, st - 0.1, 0.3);
          const cx = PANEL_X(i) + PANEL_W / 2;
          const pulse = (t * 1.4 + i * 0.3) % 1;
          return (
            <g key={k} opacity={o}>
              <line x1={960} y1={190} x2={cx} y2={PANEL_Y} stroke="#fffbe8" strokeWidth={6} opacity={0.5} />
              <circle cx={lerp(960, cx, pulse)} cy={lerp(190, PANEL_Y, pulse)} r={9} fill="#fff" />
            </g>
          );
        })}
        <Sun x={960} y={190} r={sunR} glow={0.6 + 0.6 * Math.min(1, flare)} />
        <Txt x={960} y={100} size={30} o={ramp(t, T_WHITE, 0.4) * (1 - ramp(t, T_FOUR + 1, 0.5))} color={CREAM}>
          WHITE SUNLIGHT
        </Txt>
        {KINDS.map((k, i) => {
          const st = T_FOUR + i * 0.22;
          const s = spring({ frame: Math.round((t - st) * fps), fps, config: { damping: 12, stiffness: 160 } });
          if (t < st) return null;
          const hi = win(t, meterHi[i] - 0.1, (meterHi[i + 1] ?? E("meter") + 0.4) - 0.05, 0.2);
          const sc = (0.6 + 0.4 * Math.min(1, s)) * (1 + 0.04 * hi);
          const cx = PANEL_X(i) + PANEL_W / 2;
          const cy = PANEL_Y + PANEL_H / 2;
          const q = 1 - ramp(t, T_COUNTER, 0.5) * 0;
          return (
            <g key={k} transform={`translate(${cx} ${cy}) scale(${sc}) translate(${-cx} ${-cy})`}>
              <SkyPanel kind={k} x={PANEL_X(i)} y={PANEL_Y} w={PANEL_W} h={PANEL_H} t={t} hi={hi} id="w0" />
              <Txt x={cx} y={PANEL_Y + PANEL_H + 40} size={34} color={hi > 0.5 ? AMBER : CREAM}>
                {SKY_LABEL[k]}
              </Txt>
              <Txt x={cx} y={PANEL_Y + 70} size={64} o={q * ramp(t, T_PAINT, 0.4)} color={CREAM}>
                ?
              </Txt>
            </g>
          );
        })}
        {/* Promise: the Moon gets none of them */}
        <g opacity={ramp(t, T_P_MOON - 0.2, 0.4)}>
          <rect x={150} y={120} width={210} height={150} rx={18} fill="#000" stroke="rgba(255,244,224,0.55)" strokeWidth={3} />
          <rect x={150} y={225} width={210} height={45} fill="#8a8a8a" />
          <circle cx={200} cy={250} r={10} fill="#6f6f6f" />
          <circle cx={300} cy={240} r={7} fill="#6f6f6f" />
          <Sun x={300} y={160} r={16} glow={0.3} />
          <Txt x={255} y={300} size={28}>
            MOON: BLACK
          </Txt>
        </g>
      </Svg>
    </AbsoluteFill>
  );
};

// ---------- World 1: prism lab, then the airless Moon ----------
const World1: React.FC<{ t: number }> = ({ t }) => {
  const moonK = ramp(t, T_TAKE - 0.4, 0.8);
  const fan = ramp(t, T_FANS - 0.2, 0.9) * (1 - ramp(t, T_WHITE2, 1.6));
  const merged = ramp(t, T_WHITE2 + 1.2, 0.6);
  const prismC = { x: 720, y: 400 };
  const exitX = 790;
  const screenX = 1560;
  const beamIn = ramp(t, S("q1") + 0.2, 1.0);
  const waves = ramp(t, T_EACH - 0.2, 0.6) * (1 - ramp(t, T_WHITE2 - 0.3, 0.5));
  // Moon / Earth comparison
  const drain = ramp(t, T_TAKE + 0.2, 1.4); // blue sky drains away
  const split = ramp(t, T_SAME - 0.3, 0.8);
  return (
    <AbsoluteFill style={{ background: "linear-gradient(180deg, #0d1230 0%, #090c1e 100%)" }}>
      <Svg>
        {/* ---- Prism lab ---- */}
        <g opacity={1 - moonK}>
          <rect x={0} y={640} width={1920} height={440} fill="#0b0f26" />
          <line x1={0} y1={640} x2={1920} y2={640} stroke="#26305e" strokeWidth={3} />
          {/* white beam in */}
          <line x1={0} y1={400} x2={lerp(0, prismC.x - 40, beamIn)} y2={400} stroke="#fffdf2" strokeWidth={16} strokeLinecap="round" />
          <line x1={0} y1={400} x2={lerp(0, prismC.x - 40, beamIn)} y2={400} stroke="#fff" strokeWidth={40} opacity={0.15} />
          <Txt x={260} y={340} size={34} o={beamIn * (1 - merged)}>
            SUNLIGHT
          </Txt>
          {/* fan of colours */}
          {RAINBOW.map((c, i) => {
            const ang = lerp(-0.02, 0.07 + i * 0.045, fan);
            const y2 = 400 + Math.tan(ang) * (screenX - exitX) + (merged > 0 ? 0 : 0);
            const len = ramp(t, T_FANS - 0.2 + i * 0.05, 0.7);
            return (
              <line
                key={c}
                x1={exitX}
                y1={410}
                x2={lerp(exitX, screenX, len)}
                y2={lerp(410, y2, len)}
                stroke={merged > 0.5 ? "#fffdf2" : c}
                strokeWidth={10}
                opacity={0.95}
                strokeLinecap="round"
              />
            );
          })}
          <polygon
            points={`${prismC.x - 110},${prismC.y + 110} ${prismC.x + 110},${prismC.y + 110} ${prismC.x},${prismC.y - 120}`}
            fill="rgba(170,220,255,0.22)"
            stroke="#cfe9ff"
            strokeWidth={4}
            opacity={ramp(t, T_PRISM - 0.6, 0.5)}
          />
          <Txt x={prismC.x} y={prismC.y + 160} size={34} o={ramp(t, T_PRISM - 0.4, 0.5)}>
            PRISM
          </Txt>
          {/* screen with rainbow */}
          <rect x={screenX} y={330} width={36} height={420} rx={6} fill="#1c2346" stroke="#3a4680" strokeWidth={3} opacity={ramp(t, T_FANS, 0.5)} />
          {RAINBOW.map((c, i) => {
            const ang = 0.07 + i * 0.045;
            const yy = 400 + Math.tan(ang) * (screenX - exitX);
            return <rect key={c} x={screenX} y={yy - 9} width={36} height={18} fill={c} opacity={fan * ramp(t, T_FANS + 0.6, 0.4)} />;
          })}
          <Eye x={screenX + 120} y={400 + 40} s={1.1} o={merged} />
          {merged > 0 &&
            [0, 1, 2, 3, 4].map((k) => {
              const p = ((t - T_WHITE2) * 0.45 + k / 5) % 1;
              return <circle key={k} cx={lerp(0, screenX + 60, p)} cy={p < 0.37 ? 400 : lerp(410, 440, (p - 0.37) / 0.63)} r={12} fill="#fff" opacity={merged} />;
            })}
          <Txt x={1200} y={300} size={40} o={merged} color={AMBER}>
            ALL COLOURS TOGETHER = WHITE
          </Txt>
          {/* wave strips */}
          <g opacity={waves}>
            <path d={wavePath(260, 1660, 740, 190, 34, t * 5)} stroke={RED} strokeWidth={7} fill="none" opacity={ramp(t, T_REDW - 0.3, 0.4)} />
            <Txt x={150} y={740} size={34} color={RED} o={ramp(t, T_REDW - 0.3, 0.4)} anchor="start">
              RED
            </Txt>
            <Txt x={1690} y={740} size={30} anchor="start" o={ramp(t, T_REDW, 0.4)}>
              LONG
            </Txt>
            <path d={wavePath(260, 1660, 830, 95, 30, t * 10)} stroke={VIOLET} strokeWidth={7} fill="none" opacity={ramp(t, T_VIOW - 0.3, 0.4)} />
            <Txt x={150} y={830} size={34} color={VIOLET} o={ramp(t, T_VIOW - 0.3, 0.4)} anchor="start">
              VIOLET
            </Txt>
            <Txt x={1690} y={830} size={30} anchor="start" o={ramp(t, T_VIOW, 0.4)}>
              SHORT
            </Txt>
            <g opacity={ramp(t, T_EACH, 0.4) * (1 - ramp(t, T_REDW - 0.3, 0.3))}>
              {RAINBOW.map((c, i) => (
                <path key={c} d={wavePath(260, 1660, 700 + i * 22, 190 - i * 15, 10, t * (5 + i))} stroke={c} strokeWidth={4} fill="none" />
              ))}
            </g>
          </g>
        </g>
        {/* ---- Earth sky draining to the Moon's black ---- */}
        <g opacity={moonK}>
          <rect x={0} y={0} width={1920} height={1080} fill="#000" />
          <rect x={0} y={0} width={lerp(1920, 960, split)} height={700} fill={SKYBLUE} opacity={1 - drain + split} />
          {split > 0 && (
            <>
              <rect x={0} y={700} width={960} height={380} fill="#3c7236" opacity={split} />
              <line x1={960} y1={0} x2={960} y2={1080} stroke={CREAM} strokeWidth={4} opacity={split} />
            </>
          )}
          <rect x={split > 0 ? 960 : 0} y={700} width={split > 0 ? 960 : 1920} height={380} fill={mix("#3c7236", "#55575c", drain)} />
          {Array.from({ length: 9 }).map((_, i) => (
            <ellipse
              key={i}
              cx={split > 0 ? 1000 + rnd(i) * 880 : rnd(i) * 1920}
              cy={740 + rnd(i + 4) * 100}
              rx={20 + rnd(i + 8) * 40}
              ry={6 + rnd(i + 8) * 10}
              fill="#3a3b40"
              opacity={drain}
            />
          ))}
          <Sun x={split > 0 ? lerp(1500, 1440, split) : 1500} y={190} r={52} glow={0.6} />
          {split > 0 && <Sun x={480} y={190} r={52} glow={0.8} />}
          {/* beams from both suns */}
          <line x1={1440} y1={190} x2={1440} y2={700} stroke="#fffdf2" strokeWidth={8} opacity={0.4 * split} />
          <line x1={480} y1={190} x2={480} y2={700} stroke="#fffdf2" strokeWidth={8} opacity={0.4 * split} />
          {split > 0 &&
            [0, 1, 2, 3].map((k) => {
              const p = ((t - T_SAME) * 0.5 + k / 4) % 1;
              return (
                <g key={k} opacity={split}>
                  <circle cx={480} cy={lerp(250, 700, p)} r={11} fill="#fff" />
                  <circle cx={1440} cy={lerp(250, 700, p)} r={11} fill="#fff" />
                </g>
              );
            })}
          {split > 0 &&
            Array.from({ length: 8 }).map((_, k) => {
              const p = ((t - T_SAME) * 0.6 + rnd(k)) % 1;
              const a = rnd(k + 20) * Math.PI * 2;
              return <circle key={`b${k}`} cx={480 + Math.cos(a) * p * 380} cy={440 + Math.sin(a) * p * 220} r={9} fill="#1d4fd8" stroke="#fff" strokeWidth={2} opacity={split * (1 - p)} />;
            })}
          {/* air layer label on Earth side */}
          <Txt x={480} y={420} size={44} o={split} color="#fff">
            AIR
          </Txt>
          <Txt x={480} y={480} size={34} o={split * ramp(t, T_MADE - 0.3, 0.4)} color={AMBER}>
            BLUE IS MADE HERE
          </Txt>
          {split > 0 && (
            <rect x={60} y={360} width={840} height={160} rx={20} fill="none" stroke={AMBER} strokeWidth={5} strokeDasharray="14 10" opacity={ramp(t, T_MADE - 0.3, 0.4)} />
          )}
          <Txt x={1440} y={420} size={44} o={split}>
            NO AIR
          </Txt>
          <Txt x={480} y={800} size={36} o={split}>
            EARTH
          </Txt>
          <Txt x={1440} y={800} size={36} o={split}>
            MOON
          </Txt>
          {/* air gauge before the split */}
          <g opacity={1 - split}>
            <rect x={160} y={160} width={60} height={420} rx={12} fill="rgba(255,255,255,0.08)" stroke={CREAM} strokeWidth={3} />
            <rect x={166} y={166 + 408 * drain} width={48} height={408 * (1 - drain)} rx={8} fill={SKYBLUE} />
            <Txt x={190} y={620} size={32}>
              AIR
            </Txt>
            <Txt x={960} y={300} size={60} o={ramp(t, T_BLACK - 0.2, 0.4)} color="#fff">
              SUN UP. SKY BLACK.
            </Txt>
            <Txt x={960} y={380} size={34} o={ramp(t, T_ONMOON - 0.2, 0.4)} color={AMBER}>
              ON THE MOON
            </Txt>
            <Txt x={960} y={470} size={34} o={ramp(t, T_NEIL - 0.2, 0.4)} color={CREAM}>
              "THE SKY IS A DEEP BLACK" · NEIL ARMSTRONG
            </Txt>
          </g>
        </g>
      </Svg>
    </AbsoluteFill>
  );
};

// ---------- World 2: magnified air, the rule, and blue from everywhere ----------
const MOLS = Array.from({ length: 16 }).map((_, i) => ({
  x: 960 + (rnd(i * 3) - 0.5) * 520,
  y: 420 + (rnd(i * 3 + 1) - 0.5) * 460,
  a: rnd(i * 3 + 2) * Math.PI,
  o2: i % 5 === 0,
}));

const World2: React.FC<{ t: number }> = ({ t }) => {
  const land = ramp(t, T_EVERY - 0.4, 0.9);
  const bars = ramp(t, T_RULE - 0.2, 0.7);
  const magShift = bars * (1 - land);
  const mx = lerp(960, 560, magShift);
  const ms = lerp(1, 0.78, magShift);
  const waveX = ((t - T_AIR) * 260) % 1400;
  const shake = ramp(t, T_SHAKES - 0.2, 0.4);
  const emit = ramp(t, T_SENDS - 0.2, 0.4);
  const fillBlue = ramp(t, T_SIDEWAYS - 0.6, 6);
  return (
    <AbsoluteFill style={{ background: "linear-gradient(180deg, #0c1838 0%, #0a1129 100%)" }}>
      <Svg>
        <g opacity={1 - land}>
          <defs>
            <clipPath id="mag2">
              <circle cx={960} cy={420} r={330} />
            </clipPath>
          </defs>
          <g transform={`translate(${mx} 420) scale(${ms}) translate(-960 -420)`}>
            <circle cx={960} cy={420} r={340} fill="#13234f" stroke={CREAM} strokeWidth={8} />
            <g clipPath="url(#mag2)">
              {/* passing light wave (white) */}
              <path d={wavePath(260, 1660, 420, 300, 70, (t - T_AIR) * 6)} stroke="#fffdf2" strokeWidth={6} fill="none" opacity={0.55 + 0.25 * ramp(t, T_SMALL, 0.4)} />
              {MOLS.map((m, i) => {
                const centre = i === 0;
                const jig = Math.sin(t * 9 + i) * 4;
                const sh = centre ? shake * 22 * Math.sin((t - T_SHAKES) * 2 * Math.PI * 1.6) : 0;
                const px = centre ? 960 : m.x + jig;
                const py = centre ? 420 + sh : m.y + Math.cos(t * 7 + i) * 4;
                const col = m.o2 ? "#ff8f7a" : "#8fb3ff";
                return (
                  <g key={i} transform={`translate(${px} ${py}) rotate(${(m.a * 180) / Math.PI + t * 20})`}>
                    <circle cx={-11} cy={0} r={centre ? 18 : 13} fill={col} stroke={INK} strokeWidth={2} />
                    <circle cx={11} cy={0} r={centre ? 18 : 13} fill={col} stroke={INK} strokeWidth={2} />
                  </g>
                );
              })}
              {/* scattered rings and rays from the centre molecule */}
              {emit > 0 &&
                [0, 1, 2].map((k) => {
                  const p = ((t - T_SENDS) * 0.8 + k / 3) % 1;
                  return <circle key={k} cx={960} cy={420} r={30 + p * 300} fill="none" stroke="#5c9bff" strokeWidth={5} opacity={emit * (1 - p)} />;
                })}
              {emit > 0 &&
                [0.6, 1.9, 2.8, 3.9, 5.0].map((a, k) => {
                  const p = ((t - T_SENDS) * 0.7 + k * 0.2) % 1;
                  return <circle key={a} cx={960 + Math.cos(a) * p * 300} cy={420 + Math.sin(a) * p * 300} r={9} fill="#7fb0ff" opacity={emit} />;
                })}
            </g>
            <Txt x={960} y={60} size={36} o={ramp(t, T_AIR, 0.4) * (1 - bars)}>
              AIR, MAGNIFIED
            </Txt>
            <Txt x={1340} y={250} size={34} color="#8fb3ff" anchor="start" o={ramp(t, T_NITRO - 0.2, 0.4) * (1 - bars)}>
              NITROGEN
            </Txt>
            <Txt x={1340} y={310} size={34} color="#ff8f7a" anchor="start" o={ramp(t, T_OXY - 0.2, 0.4) * (1 - bars)}>
              OXYGEN
            </Txt>
            <g opacity={ramp(t, T_SMALL - 0.2, 0.4) * (1 - ramp(t, T_SHAKES - 0.5, 0.4))}>
              <line x1={810} y1={560} x2={1110} y2={560} stroke={CREAM} strokeWidth={4} />
              <line x1={810} y1={545} x2={810} y2={575} stroke={CREAM} strokeWidth={4} />
              <line x1={1110} y1={545} x2={1110} y2={575} stroke={CREAM} strokeWidth={4} />
              <Txt x={960} y={600} size={30}>
                ONE LIGHT WAVE
              </Txt>
            </g>
            <Txt x={960} y={800} size={40} color="#7fb0ff" o={ramp(t, T_SCAT - 0.2, 0.4) * (1 - bars)}>
              SCATTERING
            </Txt>
            <Txt x={960} y={330} size={30} o={shake * (1 - emit)} color={AMBER}>
              SHAKEN
            </Txt>
          </g>
          {/* the rule: bars */}
          <g opacity={bars}>
            <Txt x={1430} y={150} size={36} color={AMBER}>
              HOW MUCH GETS SCATTERED
            </Txt>
            {SPEC.map((sp, i) => {
              const hgt = (scat(sp.l) / scat(400)) * 440 * ramp(t, T_SHORTER - 0.2 + i * 0.1, 0.6);
              const bx = 1080 + i * 140;
              const hi = sp.name === "BLUE" || sp.name === "RED" ? ramp(t, T_SIX - 0.2, 0.4) : 0;
              return (
                <g key={sp.name}>
                  <rect x={bx} y={700 - hgt} width={100} height={hgt} rx={8} fill={sp.c} opacity={1 - 0.5 * ramp(t, T_SIX, 0.4) * (hi > 0 ? 0 : 1)} />
                  <Txt x={bx + 50} y={740} size={26} color={sp.c}>
                    {sp.name}
                  </Txt>
                </g>
              );
            })}
            <g opacity={ramp(t, T_SIX - 0.2, 0.4)}>
              <line x1={1230} y1={700 - (scat(450) / scat(400)) * 440 - 20} x2={1720} y2={700 - (scat(450) / scat(400)) * 440 - 20} stroke={CREAM} strokeWidth={3} strokeDasharray="10 8" />
              <Txt x={1660} y={700 - (scat(450) / scat(400)) * 440 - 60} size={56} color={AMBER}>
                ×6
              </Txt>
            </g>
            <Txt x={1430} y={800} size={30} o={ramp(t, T_SHORTER, 0.4)}>
              ← SHORTER WAVES · LONGER WAVES →
            </Txt>
          </g>
        </g>
        {/* ---- the hill: blue from everywhere ---- */}
        <g opacity={land}>
          <rect x={0} y={0} width={1920} height={1080} fill={mix("#0e1a3a", "#4f8fe8", fillBlue)} />
          <rect x={0} y={0} width={1920} height={700} fill="url(#hor2)" opacity={fillBlue} />
          <defs>
            <linearGradient id="hor2" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#2a68d0" stopOpacity={0.9} />
              <stop offset="1" stopColor="#b9dbff" stopOpacity={0.9} />
            </linearGradient>
          </defs>
          <Sun x={300} y={170} r={56} />
          {/* straight beam */}
          <line x1={300} y1={170} x2={1920} y2={520} stroke="#fffdf2" strokeWidth={5} opacity={0.35} />
          {/* red photons sailing on */}
          {[0, 1, 2, 3].map((k) => {
            const p = ((t - T_EVERY) * 0.35 + k / 4) % 1;
            return <circle key={k} cx={lerp(300, 1920, p)} cy={lerp(170, 520, p)} r={11} fill={RED} />;
          })}
          {/* blue photons: knocked off the beam toward YOU */}
          {Array.from({ length: 10 }).map((_, k) => {
            const p0 = 0.08 + k * 0.085;
            const bx = lerp(300, 1920, p0);
            const by = lerp(170, 520, p0);
            const cyc = ((t - T_SIDEWAYS + 0.5) * 0.5 + rnd(k) ) % 1;
            const vis = ramp(t, T_SIDEWAYS - 0.8 + k * 0.05, 0.4);
            const tx = 980;
            const ty = 640;
            return (
              <g key={k} opacity={vis}>
                <line x1={bx} y1={by} x2={tx} y2={ty} stroke="#cfe3ff" strokeWidth={2.5} strokeDasharray="8 10" opacity={0.6} />
                <circle cx={lerp(bx, tx, cyc)} cy={lerp(by, ty, cyc)} r={10} fill="#3f6bff" stroke="#fff" strokeWidth={2} />
              </g>
            );
          })}
          <path d="M 0 760 Q 500 660 980 700 T 1920 740 L 1920 1080 L 0 1080 Z" fill="#3c7236" />
          <path d="M 0 820 Q 600 760 1100 800 T 1920 820 L 1920 1080 L 0 1080 Z" fill="#2f5a2c" />
          <Person x={980} y={720} s={1.1} />
          <Txt x={980} y={760} size={34}>
            YOU
          </Txt>
          <Txt x={1500} y={600} size={34} color={RED} o={ramp(t, T_EVERY + 0.3, 0.4)}>
            RED SAILS ON
          </Txt>
          <Txt x={1300} y={250} size={34} color="#e8f1ff" o={ramp(t, T_SIDEWAYS - 0.3, 0.4)}>
            BLUE KNOCKED SIDEWAYS
          </Txt>
          <Txt x={960} y={120} size={56} color="#fff" o={ramp(t, T_BLUESKY - 0.2, 0.4)}>
            THAT'S THE BLUE SKY
          </Txt>
        </g>
      </Svg>
    </AbsoluteFill>
  );
};

// ---------- World 3: why not violet, and the pale horizon ----------
const World3: React.FC<{ t: number }> = ({ t }) => {
  const hor = ramp(t, T_HOR - 0.4, 0.9);
  const k1 = ramp(t, T_C1 - 0.1, 0.6);
  const k2 = ramp(t, T_C2 - 0.1, 0.6);
  const k3 = ramp(t, T_C3 - 0.1, 0.6);
  const mixK = ramp(t, T_EYE, 1.2);
  // Illustrative weights for violet after each catch (simplified, not measured).
  const vMul = 1 - 0.25 * k1 - 0.15 * k2 - 0.35 * k3;
  const bMul = 1 - 0.05 * k3;
  const bars = SPEC.map((sp) => {
    const base = scat(sp.l) / scat(400);
    const m = sp.name === "VIOLET" ? vMul : sp.name === "BLUE" ? bMul : 1;
    return base * m;
  });
  const cards = [
    { t0: T_C1, k: k1, label: "SUN SENDS LESS VIOLET", icon: "sun" },
    { t0: T_C2, k: k2, label: "SOME ABSORBED HIGH UP", icon: "layer" },
    { t0: T_C3, k: k3, label: "EYES LESS SENSITIVE", icon: "eye" },
  ];
  const peel = ramp(t, T_CROSSED - 0.3, 3);
  return (
    <AbsoluteFill style={{ background: "linear-gradient(180deg, #101536 0%, #0b0e24 100%)" }}>
      <Svg>
        <g opacity={1 - hor}>
          {SPEC.map((sp, i) => {
            const bx = 220 + i * 150;
            const hgt = bars[i] * 400 * ramp(t, S("q3") + i * 0.08, 0.6) * (1 - mixK);
            const glow = sp.name === "VIOLET" ? win(t, T_VMOST - 0.1, T_CATCH + 0.3, 0.3) : 0;
            return (
              <g key={sp.name}>
                {glow > 0 && <rect x={bx - 10} y={700 - hgt - 10} width={130} height={hgt + 20} rx={14} fill="none" stroke={AMBER} strokeWidth={5} opacity={glow} />}
                <rect x={bx} y={700 - hgt} width={110} height={hgt} rx={8} fill={sp.c} />
                <Txt x={bx + 55} y={740} size={26} color={sp.c} o={1 - mixK}>
                  {sp.name}
                </Txt>
              </g>
            );
          })}
          {SPEC.map((sp, i) => {
            const bx = 220 + i * 150 + 55;
            const n = Math.max(1, Math.round(bars[i] * 5));
            return Array.from({ length: n }).map((_, k) => {
              const p = ((t - S("q3")) * 0.7 + k / n + rnd(i * 7 + k)) % 1;
              const top = 700 - bars[i] * 400;
              return <circle key={`${i}-${k}`} cx={bx + (rnd(i + k * 3) - 0.5) * 60} cy={lerp(120, top, p)} r={8} fill={sp.c} opacity={(1 - mixK) * (1 - p * 0.3)} />;
            });
          })}
          <Txt x={545} y={190} size={36} color={VIOLET} o={win(t, T_VMOST - 0.1, T_CATCH + 0.3, 0.3)}>
            VIOLET: SCATTERED MOST
          </Txt>
          <Txt x={545} y={250} size={34} color={AMBER} o={ramp(t, T_CATCH, 0.4) * (1 - mixK)}>
            THREE CATCHES
          </Txt>
          {cards.map((c, i) => (
            <g key={c.label} opacity={ramp(t, c.t0 - 0.2, 0.4)} transform={`translate(1060 ${210 + i * 170})`}>
              <rect x={0} y={0} width={680} height={140} rx={22} fill="rgba(255,244,224,0.07)" stroke={c.k > 0.5 ? AMBER : CREAM} strokeWidth={3} />
              <Txt x={60} y={70} size={52} color={AMBER}>
                {String(i + 1)}
              </Txt>
              {c.icon === "sun" && <Sun x={160} y={70} r={26} glow={0.5} />}
              {c.icon === "layer" && (
                <g>
                  <rect x={120} y={40} width={80} height={20} rx={6} fill={VIOLET} opacity={0.6} />
                  <rect x={120} y={70} width={80} height={36} rx={6} fill={SKYBLUE} opacity={0.6} />
                </g>
              )}
              {c.icon === "eye" && <Eye x={160} y={70} s={0.6} />}
              <Txt x={230} y={70} size={32} anchor="start">
                {c.label}
              </Txt>
            </g>
          ))}
          {/* the mix becomes pale sky blue */}
          <g opacity={mixK}>
            <Eye x={560} y={430} s={1.6} />
            <circle cx={560} cy={430} r={lerp(60, 230, mixK)} fill={PALE} opacity={0.35} />
            <rect x={300} y={600} width={520} height={110} rx={22} fill={PALE} opacity={ramp(t, T_PALE - 0.3, 0.4)} />
            <Txt x={560} y={655} size={40} color={INK} o={ramp(t, T_PALE - 0.3, 0.4)} spacing={2}>
              PALE SKY BLUE
            </Txt>
          </g>
        </g>
        {/* ---- the horizon ---- */}
        <g opacity={hor}>
          <defs>
            <linearGradient id="sky3" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#1e58c2" />
              <stop offset="0.65" stopColor="#6fa8f0" />
              <stop offset="1" stopColor="#eef6ff" />
            </linearGradient>
          </defs>
          <rect x={0} y={0} width={1920} height={760} fill="url(#sky3)" />
          <rect x={0} y={760} width={1920} height={320} fill="#2f5a2c" />
          <path d="M 0 770 Q 400 740 900 765 T 1920 760 L 1920 1080 L 0 1080 Z" fill="#3c7236" />
          {[0, 1].map((k) => (
            <g key={k} transform={`translate(${((t - T_HOR) * 40 + k * 900) % 2300 - 200} ${180 + k * 140})`} opacity={0.85}>
              <ellipse cx={0} cy={0} rx={120} ry={34} fill="#fff" />
              <ellipse cx={-50} cy={-20} rx={60} ry={34} fill="#fff" />
              <ellipse cx={40} cy={-26} rx={70} ry={40} fill="#fff" />
            </g>
          ))}
          <circle cx={lerp(1880, 300, ((t - T_HOR) * 0.25) % 1)} cy={lerp(705, 724, ((t - T_HOR) * 0.25) % 1)} r={14} fill="#fffbe8" opacity={ramp(t, T_HOR + 0.5, 0.4)} />
          <Eye x={220} y={720} s={0.9} />
          {/* short path up */}
          <line x1={260} y1={690} x2={520} y2={140} stroke="#fff" strokeWidth={5} strokeDasharray="14 10" opacity={ramp(t, T_HOR + 0.3, 0.4)} />
          <Txt x={600} y={200} size={34} anchor="start" o={ramp(t, T_HOR + 0.3, 0.4)} color="#fff">
            UP: SHORT PATH, DEEP BLUE
          </Txt>
          {/* long path along the horizon */}
          <line x1={290} y1={725} x2={1880} y2={705} stroke="#fff" strokeWidth={5} strokeDasharray="14 10" opacity={ramp(t, T_CROSSED - 0.5, 0.4)} />
          {Array.from({ length: 9 }).map((_, k) => {
            const px = lerp(1820, 360, k / 8);
            const up = ((t - T_CROSSED) * 0.6 + rnd(k)) % 1;
            return (
              <circle
                key={k}
                cx={px + up * 30}
                cy={715 - up * 160}
                r={13}
                fill="#2f5bff"
                stroke="#fff"
                strokeWidth={2}
                opacity={peel * (1 - up) * (k / 8 < peel ? 1 : 0)}
              />
            );
          })}
          <Txt x={1100} y={640} size={34} o={ramp(t, T_CROSSED - 0.3, 0.4)} color="#fff" spacing={2}>
            LOW: LONG PATH, BLUE SCATTERED AWAY
          </Txt>
          <g opacity={ramp(t, T_REMEMBER - 0.2, 0.4)}>
            <rect x={1520} y={110} width={300} height={180} rx={18} fill="#272a64" stroke={AMBER} strokeWidth={4} />
            <circle cx={1670} cy={260} r={40} fill="#ff8a3a" />
            <rect x={1522} y={260} width={296} height={28} fill="#1d0f1c" />
            <Txt x={1670} y={150} size={30} color={AMBER}>
              SUNSET →
            </Txt>
          </g>
        </g>
      </Svg>
    </AbsoluteFill>
  );
};

// ---------- World 4: clouds ----------
const Cloud: React.FC<{ x: number; y: number; s?: number; stack?: number; base?: number }> = ({ x, y, s = 1, stack = 0, base = 0 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <defs>
      <linearGradient id="cloudg" gradientUnits="userSpaceOnUse" x1="0" y1={-60 - 300 * stack} x2="0" y2={170}>
        <stop offset="0" stopColor="#ffffff" />
        <stop offset="0.55" stopColor={mix("#ffffff", "#dfe4ec", base)} />
        <stop offset="1" stopColor={mix("#dfe5ee", "#565d6b", base)} />
      </linearGradient>
    </defs>
    {[
      [-60, -170, 110, 1],
      [70, -190, 100, 1],
      [0, -300, 100, 2],
      [-90, -270, 80, 2],
      [90, -290, 76, 2],
    ].map(([cx, cy, r, row], i) => {
      const k = Math.max(0, Math.min(1, stack * 2 - (row - 1)));
      return k <= 0 ? null : <circle key={`t${i}`} cx={cx} cy={cy + (1 - k) * 80} r={r * k} fill="url(#cloudg)" />;
    })}
    {[[-170, 30, 90], [-80, -40, 120], [40, -60, 130], [160, -10, 100], [240, 40, 70], [0, 40, 120], [-250, 60, 60]].map(([cx, cy, r], i) => (
      <circle key={i} cx={cx} cy={cy} r={r} fill="url(#cloudg)" />
    ))}
  </g>
);

const World4: React.FC<{ t: number }> = ({ t }) => {
  const mag = ramp(t, T_DROP - 0.3, 0.6) * (1 - ramp(t, T_CW - 0.2, 0.6));
  const equal = ramp(t, T_EQUAL - 0.2, 0.5);
  const toEye = ramp(t, T_CW, 0.6);
  const thick = ramp(t, T_STACK - 0.2, 2.2);
  const rain = ramp(t, T_RAIN - 0.3, 0.6);
  const drift = (t - S("q4")) * 8;
  return (
    <AbsoluteFill style={{ background: "linear-gradient(180deg, #2160c8 0%, #5d98e8 60%, #bcdcff 100%)" }}>
      <Svg>
        <path d="M 0 800 Q 500 760 1000 790 T 1920 780 L 1920 1080 L 0 1080 Z" fill="#3c7236" />
        <Cloud x={720 + drift} y={lerp(380, 450, thick)} s={1.15} stack={thick} base={thick} />
        {/* rain */}
        {rain > 0 &&
          Array.from({ length: 26 }).map((_, k) => {
            const px = 480 + rnd(k) * 520 + drift;
            const py = 560 + (((t * 1.4 + rnd(k + 9)) % 1) * 220);
            return <line key={k} x1={px} y1={py} x2={px - 6} y2={py + 26} stroke="#cfe0ff" strokeWidth={3} opacity={rain * 0.8} />;
          })}
        {/* bounce arrows */}
        <g opacity={ramp(t, T_BOUNCED - 0.2, 0.4)}>
          {[[-1, -1], [0, -1.2], [1, -1], [-1.3, 0], [1.3, 0]].map(([dx, dy], k) => {
            const p = ((t - T_BOUNCED) * 0.6 + k * 0.2) % 1;
            const cx = 720 + drift;
            return <circle key={k} cx={cx + dx * (120 + p * 260)} cy={330 + dy * (100 + p * 200)} r={10} fill="#fff" opacity={1 - p} />;
          })}
        </g>
        {/* light reaching the base meter */}
        <g opacity={ramp(t, T_STACK, 0.5)}>
          <Txt x={1500} y={170} size={32}>
            LIGHT REACHING THE BASE
          </Txt>
          <rect x={1280} y={210} width={440} height={50} rx={12} fill="rgba(0,0,0,0.25)" stroke={CREAM} strokeWidth={3} />
          <rect x={1286} y={216} width={428 * lerp(1, 0.3, thick)} height={38} rx={8} fill={mix("#ffffff", "#7a8292", thick)} />
          <Txt x={1500} y={320} size={44} o={ramp(t, T_RAIN - 0.2, 0.4)} color="#fff">
            GREY BASE
          </Txt>
        </g>
        {/* eye receiving white */}
        <g opacity={toEye * (1 - ramp(t, T_STACK - 0.3, 0.4))}>
          {[RED, GREEN, "#3f6bff"].map((c, k) => {
            const p = ((t - T_CW) * 0.6 + k * 0.33) % 1;
            return (
              <g key={c}>
                <line x1={760 + drift + (k - 1) * 120} y1={480} x2={1300} y2={720} stroke={c} strokeWidth={6} opacity={0.7} />
                <circle cx={lerp(760 + drift + (k - 1) * 120, 1300, p)} cy={lerp(480, 720, p)} r={12} fill={c} />
              </g>
            );
          })}
          <Eye x={1360} y={740} s={1.1} />
          <Txt x={1520} y={630} size={44} color="#fff" o={ramp(t, T_CWHITE - 0.3, 0.4)}>
            = WHITE
          </Txt>
        </g>
        {/* magnifier: droplet vs molecule vs wave */}
        <g opacity={mag}>
          <circle cx={1440} cy={450} r={290} fill="#163066" stroke={CREAM} strokeWidth={8} />
          <defs>
            <clipPath id="mag4">
              <circle cx={1440} cy={450} r={282} />
            </clipPath>
          </defs>
          <g clipPath="url(#mag4)">
            <path d={wavePath(1140, 1740, 680, 110, 18, t * 6)} stroke="#fffdf2" strokeWidth={5} fill="none" opacity={ramp(t, T_BIGGER - 0.2, 0.4)} />
            <circle cx={1440} cy={420} r={140} fill="rgba(170,215,255,0.45)" stroke="#e6f3ff" strokeWidth={5} />
            <circle cx={1395} cy={375} r={28} fill="#fff" opacity={0.5} />
            {equal > 0 &&
              Array.from({ length: 12 }).map((_, k) => {
                const a = (k / 12) * Math.PI * 2 + 0.2;
                const p = ((t - T_EQUAL) * 0.7 + (k % 3) * 0.33) % 1;
                const c = [RED, GREEN, "#3f6bff"][k % 3];
                return <circle key={k} cx={1440 + Math.cos(a) * (140 + p * 130)} cy={420 + Math.sin(a) * (140 + p * 130)} r={9} fill={c} opacity={equal * (1 - p * 0.6)} />;
              })}
            <circle cx={1320} cy={585} r={7} fill="#8fb3ff" opacity={ramp(t, T_HUGE - 0.2, 0.4)} />
            <Txt x={1330} y={618} size={22} color="#8fb3ff" o={ramp(t, T_HUGE - 0.2, 0.4)}>
              AIR MOLECULE
            </Txt>
          </g>
          <Txt x={1440} y={215} size={30}>
            ONE CLOUD DROPLET
          </Txt>
          <Txt x={1440} y={785} size={30} o={ramp(t, T_BIGGER - 0.2, 0.4)}>
            BIGGER THAN A LIGHT WAVE
          </Txt>
          <Txt x={1440} y={830} size={30} color={AMBER} o={equal}>
            EVERY COLOUR, EQUALLY
          </Txt>
        </g>
      </Svg>
    </AbsoluteFill>
  );
};

// ---------- World 5: the sunset path ----------
const World5: React.FC<{ t: number }> = ({ t }) => {
  const elev = interpolate(t, [T_SINK, T_NOON, T_HORIZ, T_THIRTY + 0.6], [70, 70, 30, 0], { ...clamp, easing: ease });
  const am = airmass(elev);
  const strip = ramp(t, T_STRIP_BLUE - 0.4, 6);
  const amShown = Math.min(38, am);
  const beam = beamColour(lerp(1, amShown, ramp(t, T_STRIP_BLUE - 0.4, 6)) );
  // Earth: centre (720, 1950), radius 1320; shell thickness 190 (exaggerated).
  const C = { x: 900, y: 1950 };
  const R = 1320;
  const R2 = R + 150;
  const O = { x: C.x, y: C.y - R };
  const a = (elev * Math.PI) / 180;
  const d = { x: -Math.cos(a), y: -Math.sin(a) }; // sun to the left
  // intersection of O + s d with circle radius R2
  const ox = O.x - C.x;
  const oy = O.y - C.y;
  const bq = ox * d.x + oy * d.y;
  const cq = ox * ox + oy * oy - R2 * R2;
  const s = -bq + Math.sqrt(bq * bq - cq);
  const P = { x: O.x + d.x * s, y: O.y + d.y * s };
  const sunP = { x: O.x + d.x * (s + 150), y: O.y + d.y * (s + 150) };
  const skyK = ramp(t, T_STRIP_BLUE, 8);
  return (
    <AbsoluteFill style={{ background: "linear-gradient(180deg, #0a0d24 0%, #11163a 100%)" }}>
      <Svg>
        <circle cx={C.x} cy={C.y} r={R2} fill="#1e4b9a" opacity={0.45} />
        <circle cx={C.x} cy={C.y} r={R2 - 60} fill="#2a5db5" opacity={0.25} />
        <circle cx={C.x} cy={C.y} r={R} fill="#1f4a2a" />
        <circle cx={C.x} cy={C.y} r={R} fill="none" stroke="#5aa25a" strokeWidth={4} />
        <Txt x={C.x - 330} y={C.y - R2 + 110} size={30} color="#bcd6ff">
          AIR
        </Txt>
        <Sun x={sunP.x} y={sunP.y} r={44} color={beam} />
        {/* beam outside the air, then through it */}
        <line x1={sunP.x} y1={sunP.y} x2={P.x} y2={P.y} stroke="#fffdf2" strokeWidth={10} opacity={0.7} />
        <line x1={P.x} y1={P.y} x2={O.x} y2={O.y} stroke={beam} strokeWidth={14} />
        <line x1={P.x} y1={P.y} x2={O.x} y2={O.y} stroke={AMBER} strokeWidth={30} opacity={0.18} />
        {[0, 1, 2, 3].map((k) => {
          const p = ((t - S("q5")) * 0.5 + k / 4) % 1;
          return <circle key={k} cx={lerp(sunP.x, O.x, p)} cy={lerp(sunP.y, O.y, p)} r={12} fill={p < 0.25 ? "#ffffff" : beam} stroke="#fff" strokeWidth={2} />;
        })}
        {/* blue then green peeling off along the path */}
        {strip > 0 &&
          Array.from({ length: 14 }).map((_, k) => {
            const f = (k + 0.5) / 14;
            const bx = lerp(P.x, O.x, f);
            const by = lerp(P.y, O.y, f);
            const p = ((t - T_STRIP_BLUE) * 0.7 + rnd(k)) % 1;
            const green = k % 3 === 0 && t > T_STRIP_GREEN;
            const c = green ? GREEN : "#3f6bff";
            const side = k % 2 === 0 ? 1 : -1;
            return <circle key={k} cx={bx + side * p * 40} cy={by - side * p * 90} r={9} fill={c} stroke="#fff" strokeWidth={1.5} opacity={ramp(t, T_STRIP_BLUE - 0.3, 0.5) * (1 - p)} />;
          })}
        <Person x={O.x} y={O.y + 2} s={0.6} color="#0b1020" />
        <Txt x={O.x + 40} y={O.y + 50} size={30} anchor="start">
          YOU
        </Txt>
        {/* air crossed meter */}
        <g transform="translate(1180 160)">
          <Txt x={300} y={0} size={32}>
            AIR CROSSED
          </Txt>
          <rect x={0} y={40} width={600} height={56} rx={14} fill="rgba(255,255,255,0.06)" stroke={CREAM} strokeWidth={3} />
          <rect x={6} y={46} width={588 * (amShown / 38)} height={44} rx={10} fill={AMBER} />
          <Txt x={300} y={150} size={60} color={AMBER}>
            {`×${amShown < 10 ? amShown.toFixed(1) : Math.round(amShown)}`}
          </Txt>
          <Txt x={300} y={210} size={28} o={ramp(t, T_NOON - 0.2, 0.4)}>
            {elev > 45 ? "SUN HIGH" : elev > 5 ? "SUN SINKING" : "SUN AT THE HORIZON"}
          </Txt>
        </g>
        {/* what reaches you: swatch + sunset sky */}
        <g transform="translate(1180 450)">
          <Txt x={300} y={0} size={32} o={ramp(t, T_STRIP_BLUE - 0.4, 0.5)}>
            WHAT REACHES YOU
          </Txt>
          <defs>
            <linearGradient id="sky5" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={mix("#3f78d8", "#2b2a64", skyK)} />
              <stop offset="0.65" stopColor={mix("#8fc0ff", "#e8573a", skyK)} />
              <stop offset="1" stopColor={mix("#d8ebff", "#ffd27a", skyK)} />
            </linearGradient>
          </defs>
          <g opacity={ramp(t, T_STRIP_BLUE - 0.4, 0.5)}>
            <rect x={0} y={40} width={600} height={300} rx={22} fill="url(#sky5)" />
            <circle cx={300} cy={lerp(160, 300, skyK)} r={46} fill={beam} />
            <rect x={0} y={300} width={600} height={40} fill="#1d0f1c" />
            <rect x={0} y={40} width={600} height={300} rx={22} fill="none" stroke={CREAM} strokeWidth={3} />
          </g>
          <Txt x={300} y={390} size={34} color={AMBER} o={ramp(t, T_LEFT - 0.2, 0.4)}>
            YELLOW · ORANGE · RED LEFT
          </Txt>
        </g>
        <Txt x={560} y={230} size={46} color="#fff" o={ramp(t, T_SURVIVES - 0.3, 0.4)}>
          SUNSET = WHAT SURVIVES
        </Txt>
      </Svg>
    </AbsoluteFill>
  );
};

// ---------- World 6: Mars at dusk ----------
const Rover: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} fill="#1a1414">
    <rect x={-120} y={-80} width={240} height={60} rx={8} />
    <rect x={60} y={-210} width={14} height={130} />
    <rect x={40} y={-240} width={60} height={34} rx={6} />
    <rect x={-150} y={-30} width={300} height={12} rx={6} />
    {[-130, 0, 130].map((wx) => (
      <circle key={wx} cx={wx} cy={0} r={28} fill="#120e0e" stroke="#3a2a24" strokeWidth={4} />
    ))}
  </g>
);

const World6: React.FC<{ t: number }> = ({ t }) => {
  const dusk = ramp(t, S("mars1") + 3.5, 8.0);
  const halo = ramp(t, T_GLOW - 0.6, 1.2);
  const sunY = lerp(330, 600, dusk);
  const mag = ramp(t, T_GRAINS - 0.3, 0.6);
  const flip = ramp(t, T_FLIPS - 0.2, 0.7);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Svg>
        <defs>
          <linearGradient id="mars6" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={mix("#b88a64", "#2a2430", dusk)} />
            <stop offset="0.6" stopColor={mix("#d6a679", "#4f4144", dusk)} />
            <stop offset="1" stopColor={mix("#e3b98d", "#7a675c", dusk)} />
          </linearGradient>
          <radialGradient id="halo6">
            <stop offset="0" stopColor="#dbe8ff" stopOpacity={0.9} />
            <stop offset="0.35" stopColor="#7fa8ff" stopOpacity={0.6} />
            <stop offset="1" stopColor="#5a7fd8" stopOpacity={0} />
          </radialGradient>
        </defs>
        <rect x={0} y={0} width={1920} height={1080} fill="url(#mars6)" />
        <circle cx={1060} cy={sunY} r={lerp(80, 330, halo)} fill="url(#halo6)" opacity={halo} />
        <Sun x={1060} y={sunY} r={30} color={mix("#fff6e8", "#f4f7ff", halo)} glow={0.5} />
        {/* dust motes */}
        {Array.from({ length: 50 }).map((_, k) => {
          const px = (rnd(k) * 1920 + (t - S("q6")) * (40 + rnd(k + 3) * 60)) % 1920;
          const py = 120 + rnd(k + 5) * 560 + Math.sin(t + k) * 8;
          return <circle key={k} cx={px} cy={py} r={4 + rnd(k + 2) * 5} fill="#8a5a3a" opacity={0.25 + 0.3 * ramp(t, T_DUST - 0.3, 0.6)} />;
        })}
        <path d="M 0 640 Q 400 610 820 640 T 1920 630 L 1920 1080 L 0 1080 Z" fill={mix("#8a4a2a", "#3a2018", dusk)} />
        <path d="M 0 700 Q 600 670 1200 705 T 1920 700 L 1920 1080 L 0 1080 Z" fill={mix("#6e3a20", "#2a1610", dusk)} />
        {Array.from({ length: 8 }).map((_, k) => (
          <ellipse key={k} cx={rnd(k + 40) * 1920} cy={720 + rnd(k + 41) * 90} rx={16 + rnd(k + 42) * 30} ry={8 + rnd(k + 43) * 10} fill="#3a1e12" />
        ))}
        <Rover x={360} y={705} s={0.85} />
        <Txt x={360} y={780} size={28} o={ramp(t, T_SET - 1.2, 0.4)}>
          ROVER · 2015
        </Txt>
        {/* Earth vs Mars flip card */}
        <g opacity={(1 - ramp(t, S("mars1") + 1.5, 0.5)) * ramp(t, S("q6") + 0.2, 0.4)} transform={`translate(1500 230) scale(${Math.cos(flip * Math.PI) >= 0 ? Math.cos(flip * Math.PI) : -Math.cos(flip * Math.PI)} 1)`}>
          <rect x={-200} y={-110} width={400} height={220} rx={20} fill={flip < 0.5 ? "#272a64" : "#2a2430"} stroke={AMBER} strokeWidth={4} />
          <circle cx={0} cy={60} r={36} fill={flip < 0.5 ? "#ff8a3a" : "#f4f7ff"} />
          {flip >= 0.5 && <circle cx={0} cy={60} r={80} fill="#7fa8ff" opacity={0.4} />}
          <rect x={-198} y={70} width={396} height={38} fill="#1d0f1c" />
          <Txt x={0} y={-60} size={30} color={AMBER}>
            {flip < 0.5 ? "EARTH: RED SUNSET" : "MARS: BLUE SUNSET"}
          </Txt>
        </g>
        <Txt x={1060} y={150} size={40} o={win(t, T_ABSORB - 0.2, T_SET - 1.0, 0.4)} color="#fff">
          DUST ABSORBS BLUE → REDDISH DAY SKY
        </Txt>
        <Txt x={1060} y={sunY - lerp(120, 360, halo) * 0.6 - 30} size={40} o={halo * (1 - mag)} color="#e6efff">
          A BLUE GLOW
        </Txt>
        {/* dust grain magnifier */}
        <g opacity={mag}>
          <circle cx={1560} cy={420} r={240} fill="#2a2030" stroke={CREAM} strokeWidth={8} />
          <defs>
            <clipPath id="mag6">
              <circle cx={1560} cy={420} r={232} />
            </clipPath>
          </defs>
          <g clipPath="url(#mag6)">
            {[[-90, -40, 34], [40, 60, 40], [100, -90, 28], [-60, 110, 30]].map(([gx, gy, r], k) => (
              <circle key={k} cx={1560 + gx} cy={420 + gy} r={r} fill="#9a5f3a" stroke="#c98a5a" strokeWidth={3} />
            ))}
            {/* blue passing through, nudged a little */}
            {Array.from({ length: 6 }).map((_, k) => {
              const p = ((t - T_GRAINS) * 0.6 + k / 6) % 1;
              const yy = 300 + k * 45;
              return <circle key={k} cx={1310 + p * 500} cy={yy + Math.sin(p * 3) * 14} r={9} fill="#6f9cff" stroke="#fff" strokeWidth={1.5} />;
            })}
            {/* red absorbed */}
            {Array.from({ length: 3 }).map((_, k) => {
              const p = ((t - T_GRAINS) * 0.6 + k / 3) % 1;
              return <circle key={k} cx={1310 + p * 180} cy={360 + k * 60} r={9} fill={RED} opacity={1 - p} />;
            })}
          </g>
          <Txt x={1560} y={700} size={30}>
            MARS DUST, MAGNIFIED
          </Txt>
          <Txt x={1560} y={750} size={30} color="#9fc0ff" o={ramp(t, T_SCAT2 - 0.2, 0.4)}>
            BLUE GETS THROUGH
          </Txt>
        </g>
        <Txt x={680} y={230} size={50} color="#fff" o={ramp(t, T_OPP - 0.2, 0.4)}>
          DIFFERENT AIR. OPPOSITE SUNSET.
        </Txt>
      </Svg>
    </AbsoluteFill>
  );
};

// ---------- World 7: the four skies, with their rules ----------
const RULES = ["TINY MOLECULES → BLUE", "BIG DROPLETS → WHITE", "LONG PATH → RED", "MARS DUST → BLUE GLOW"];
const World7: React.FC<{ t: number }> = ({ t }) => {
  const rt = [T_R1, T_R2, T_R3, T_R4];
  const pay = ramp(t, T_PAY - 0.2, 0.6);
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 20%, #1b2550 0%, #0a0f26 60%, #060914 100%)" }}>
      <Svg>
        {KINDS.map((k, i) => {
          const cx = PANEL_X(i) + PANEL_W / 2;
          const pulse = (t * 1.2 + i * 0.25) % 1;
          return (
            <g key={k} opacity={pay}>
              <line x1={960} y1={170} x2={cx} y2={PANEL_Y - 40} stroke="#fffbe8" strokeWidth={6} opacity={0.5} />
              <circle cx={lerp(960, cx, pulse)} cy={lerp(170, PANEL_Y - 40, pulse)} r={9} fill="#fff" />
            </g>
          );
        })}
        <Sun x={960} y={170} r={lerp(30, 56, pay)} glow={0.4 + 0.6 * pay} />
        {KINDS.map((k, i) => {
          const hi = win(t, rt[i] - 0.1, (rt[i + 1] ?? T_PAY) - 0.05, 0.2);
          const on = ramp(t, rt[i] - 0.2, 0.4);
          const cx = PANEL_X(i) + PANEL_W / 2;
          const y0 = PANEL_Y - 40;
          return (
            <g key={k}>
              <SkyPanel kind={k} x={PANEL_X(i)} y={y0} w={PANEL_W} h={PANEL_H - 40} t={t} hi={hi} id="w7" />
              <Txt x={cx} y={y0 + PANEL_H - 40 + 40} size={30} color={hi > 0.5 ? AMBER : CREAM} o={0.35 + 0.65 * on}>
                {RULES[i]}
              </Txt>
              <Tick x={PANEL_X(i) + PANEL_W - 30} y={y0 + 30} s={1} />
            </g>
          );
        })}
        <Txt x={960} y={80} size={40} color={AMBER} o={1 - pay}>
          ONE RULE: WHAT'S IN THE WAY SORTS THE COLOURS
        </Txt>
        <Txt x={960} y={70} size={44} color="#fff" o={ramp(t, T_SORTED - 0.3, 0.5)}>
          SUNLIGHT, SORTED BY WHAT'S IN ITS WAY
        </Txt>
      </Svg>
    </AbsoluteFill>
  );
};

const WORLDS: React.FC<{ t: number }>[] = [World0, World1, World2, World3, World4, World5, World6, World7];

// ---------- HUD ----------
const QUESTIONS: [string, string, () => number][] = [
  ["q1", "WHAT IS WHITE LIGHT?", () => S("prism") + 0.4],
  ["q2", "HOW DOES AIR MAKE BLUE?", () => S("molecules") + 0.6],
  ["q3", "WHY ISN'T THE SKY VIOLET?", () => S("violet") + 0.3],
  ["q4", "WHY ARE CLOUDS WHITE?", () => S("droplets") + 0.4],
  ["q5", "WHY ARE SUNSETS RED?", () => S("path") + 0.6],
  ["q6", "WHY ARE SUNSETS ON MARS BLUE?", () => T_FLIPS - 0.1],
];

const Question: React.FC<{ t: number; id: string; n: number; text: string; until: number }> = ({ t, id, n, text, until }) => {
  const o = win(t, S(id) - 0.1, until, 0.4);
  if (o <= 0) return null;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 1080, background: `rgba(5,8,22,${0.55 * o})` }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 330, textAlign: "center", opacity: o, fontFamily: FONT }}>
        <div style={{ fontWeight: 700, fontSize: 34, letterSpacing: 8, color: AMBER }}>CHAPTER {n}</div>
        <div
          style={{
            fontWeight: 700,
            fontSize: 92,
            lineHeight: 1.05,
            letterSpacing: -2,
            color: "#fff",
            marginTop: 12,
            transform: `scale(${0.92 + 0.08 * o})`,
            textShadow: "0 8px 40px rgba(0,0,0,0.9)",
          }}
        >
          {text}
        </div>
      </div>
    </div>
  );
};

const SWATCH: string[] = ["#4f8fe8", "#f4f6fb", "#ff7a3d", "#7fa8ff"];
const Meter: React.FC<{ t: number }> = ({ t }) => {
  const { fps } = useVideoConfig();
  const n = SOLVED.filter((x) => t >= x).length;
  const pulse = win(t, T_COUNTER - 0.1, T_COUNTER + 1.4, 0.3);
  const o = ramp(t, T_FOUR, 0.5) * (1 - ramp(t, S("climax") - 0.6, 0.5));
  if (o <= 0) return null;
  return (
    <div
      style={{
        position: "absolute",
        right: 64,
        top: 40,
        opacity: o,
        transform: `scale(${1 + 0.25 * pulse})`,
        transformOrigin: "100% 0%",
        fontFamily: FONT,
        background: "rgba(5,8,22,0.72)",
        border: `3px solid ${pulse > 0.3 ? AMBER : "rgba(255,244,224,0.4)"}`,
        borderRadius: 18,
        padding: "12px 18px",
        display: "flex",
        alignItems: "center",
        gap: 14,
      }}
    >
      <div style={{ fontWeight: 700, fontSize: 26, letterSpacing: 4, color: CREAM }}>SKIES SOLVED</div>
      <div style={{ fontWeight: 700, fontSize: 40, color: AMBER, minWidth: 64 }}>{n}/4</div>
      {SWATCH.map((c, i) => {
        const s = spring({ frame: Math.round((t - SOLVED[i]) * fps), fps, config: { damping: 10, stiffness: 180 } });
        const done = t >= SOLVED[i];
        return (
          <div
            key={i}
            style={{
              width: 34,
              height: 34,
              borderRadius: 8,
              background: done ? c : "rgba(255,255,255,0.08)",
              border: `2px solid ${done ? AMBER : "rgba(255,244,224,0.35)"}`,
              transform: `scale(${done ? 0.7 + 0.3 * Math.min(1.2, s) : 1})`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: INK,
              fontWeight: 700,
              fontSize: 22,
            }}
          >
            {done ? "✓" : ""}
          </div>
        );
      })}
    </div>
  );
};

export const BlueSkyLong: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const camX = WORLD_STARTS.slice(1).reduce((acc, st) => acc + 1920 * ramp(t, st - 0.7, 1.3), 0);
  const camI = camX / 1920;
  const chapter = Math.min(6, Math.max(0, WORLD_STARTS.filter((st) => t >= st - 0.7).length - 1));
  const chapterNames = ["", "WHITE LIGHT", "HOW AIR MAKES BLUE", "WHY NOT VIOLET", "CLOUDS", "SUNSETS", "MARS"];
  return (
    <AbsoluteFill style={{ backgroundColor: INK, overflow: "hidden" }}>
      <Audio src={staticFile("blue-sky-long/narration.wav")} />
      <Audio src={staticFile("blue-sky-long/bed.wav")} volume={0.6} />
      {WORLDS.map((Wd, i) => {
        if (Math.abs(camI - i) >= 1) return null;
        const st = WORLD_STARTS[i];
        const en = WORLD_STARTS[i + 1] ?? timeline.duration;
        const push = 1 + 0.04 * interpolate(t, [st, en], [0, 1], clamp);
        return (
          <AbsoluteFill key={i} style={{ transform: `translateX(${i * 1920 - camX}px)` }}>
            <AbsoluteFill style={{ transform: `scale(${push})`, transformOrigin: "50% 45%" }}>
              <Wd t={t} />
            </AbsoluteFill>
          </AbsoluteFill>
        );
      })}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 62%, rgba(0,0,0,0.45) 100%)", pointerEvents: "none" }} />
      {QUESTIONS.map(([id, text, until], i) => (
        <Question key={id} t={t} id={id} n={i + 1} text={text} until={until()} />
      ))}
      <div
        style={{
          position: "absolute",
          left: 64,
          top: 40,
          fontFamily: FONT,
          fontWeight: 700,
          fontSize: 24,
          letterSpacing: 4,
          color: "rgba(255,255,255,0.6)",
          opacity: t > S("q1") - 0.7 && t < S("climax") ? 1 : 0,
          textShadow: "0 2px 8px rgba(0,0,0,0.9)",
        }}
      >
        SIMPLIFIED · NOT TO SCALE
        {chapter > 0 && <div style={{ marginTop: 8, color: "rgba(255,244,224,0.85)" }}>{`${chapter} / 6 · ${chapterNames[chapter]}`}</div>}
      </div>
      <Meter t={t} />
      <SeriesOutro name="Why It Happens" next={14} accent={AMBER} seconds={3} top={790} />
      <Captions lines={timeline.lines} top={880} accent={AMBER} />
    </AbsoluteFill>
  );
};
