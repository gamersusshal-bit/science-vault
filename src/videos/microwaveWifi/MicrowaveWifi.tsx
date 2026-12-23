import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, Line } from "../../primitives/Captions";
import { HookTitle } from "../../primitives/HookTitle";
import { SeriesTag } from "../../primitives/SeriesTag";
import { SeriesOutro } from "../../primitives/SeriesOutro";
import { FONT, useFonts } from "../../primitives/useFonts";
import timelineJson from "../../../videos/microwave-wifi/timeline.json";

// Flat look. Palette: night kitchen teal-navy, hot-pink oven waves (accent), cyan Wi-Fi, cream oven body.
const timeline = timelineJson as { duration: number; lines: Line[] };
const line = (id: string) => timeline.lines.find((l) => l.id === id)!;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z']/g, "");
const at = (id: string, w: string) => line(id).words.find((x) => norm(x.text).startsWith(w))!.start;

const PINK = "#ff5d8f";
const CYAN = "#5ce1ff";
const CREAM = "#ece5d6";
const BG = "#0f2129";
const INK = "#081217";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.inOut(Easing.cubic);
const ramp = (t: number, a: number, b: number, e: (x: number) => number = ease) => interpolate(t, [a, b], [0, 1], { ...clamp, easing: e });
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

const HOOK = line("hook");
const TIMER = line("timer");
const SAME = line("same");
const WALLS = line("walls");
const WHISPER = line("whisper");
const LEAK = line("leak");
const PAYOFF = line("payoff");
const END = timeline.duration;
const T_BARS = at("timer", "bars");
const T_INSIDE = at("same", "inside");
const T_RADIO = at("same", "radio");
const T_METAL = at("walls", "metal");
const T_ROUTER = at("whisper", "router");
const T_TINY = at("leak", "tiny");
const T_DROWN = at("leak", "drown");
const T_ZERO = at("payoff", "zero");
const T_BACK = at("payoff", "you're");
const T_RESTART = END - 0.55; // someone hits start again: the last frame matches frame 0

const ovenOn = (t: number) => t < T_ZERO || t >= T_RESTART;
// how loud the oven's leak is near the phone (0..1)
const leak = (t: number) => {
  if (!ovenOn(t)) return 0;
  if (t >= T_RESTART) return 0.7;
  const base = 0.7;
  const boost = ramp(t, T_TINY, T_DROWN + 0.2) * 0.3;
  return base + boost;
};
const bars = (t: number) => {
  if (t >= T_RESTART) return 1;
  if (!ovenOn(t)) return Math.round(mix(1, 4, ramp(t, T_ZERO, T_ZERO + 0.6)));
  if (t >= T_DROWN) return 0;
  const flick = Math.sin(t * 23) > 0.2 ? 1 : 0;
  if (t >= T_BARS - 0.1 && t < SAME.start) return flick + (Math.sin(t * 7) > 0.6 ? 1 : 0);
  return flick;
};

// world
const OV = { x: 50, y: 700, w: 600, h: 400 };
const DOOR = { x: 80, y: 735, w: 390, h: 330 };
const PANEL = { x: 490, y: 735, w: 140, h: 330 };
const PH = { x: 700, y: 600, w: 300, h: 540 };
const RT = { x: 760, y: 330, w: 220, h: 70 };
const COUNTER = 1390;
// where each object sits in the frame (the parts are drawn in their own coordinates)
const RT_T = { x: -680, y: -20 };
const PH_T = { x: 600 - PH.x * 1.2, y: 200 - PH.y * 1.2, s: 1.2 };
const OV_T = { x: 120 - OV.x * 1.4, y: 830 - OV.y * 1.4, s: 1.4 };

const Router: React.FC<{ t: number; whisper: number }> = ({ t, whisper }) => (
  <g>
    <rect x={RT.x + 30} y={RT.y - 70} width={14} height={80} rx={7} fill="#2f4752" transform={`rotate(-12 ${RT.x + 37} ${RT.y})`} />
    <rect x={RT.x + RT.w - 44} y={RT.y - 70} width={14} height={80} rx={7} fill="#2f4752" transform={`rotate(12 ${RT.x + RT.w - 37} ${RT.y})`} />
    <rect x={RT.x} y={RT.y} width={RT.w} height={RT.h} rx={22} fill="#1d3640" stroke="#3a5a66" strokeWidth={4} />
    {[0, 1, 2, 3].map((i) => (
      <circle key={i} cx={RT.x + 50 + i * 40} cy={RT.y + 36} r={8} fill={CYAN} opacity={0.4 + 0.6 * Math.max(0, Math.sin(t * 9 + i * 1.7))} />
    ))}
    {whisper > 0 ? <circle cx={RT.x + RT.w / 2} cy={RT.y + 35} r={150 + 20 * Math.sin(t * 4)} fill="none" stroke={CYAN} strokeWidth={6} opacity={0.6 * whisper} strokeDasharray="10 14" /> : null}
  </g>
);

// cyan Wi-Fi arcs travelling from the router to the phone; weakened where the pink leak is strong
const WifiArcs: React.FC<{ t: number; jam: number; faint: number }> = ({ t, jam, faint }) => {
  const cx = RT.x + RT.w / 2;
  const cy = RT.y + RT.h;
  return (
    <g>
      {[0, 1, 2, 3, 4].map((n) => {
        const ph = ((t * 0.7 + n / 5) % 1 + 1) % 1;
        const r = 30 + ph * 330;
        const reach = r / 330;
        const killed = jam * ramp(reach, 0.35, 0.75);
        const o = (1 - ph * 0.6) * (1 - killed) * (1 - 0.6 * faint);
        return <path key={n} d={`M ${cx - r * 0.7} ${cy + r * 0.7} A ${r} ${r} 0 0 0 ${cx + r * 0.7} ${cy + r * 0.7}`} fill="none" stroke={CYAN} strokeWidth={mix(12, 5, faint)} strokeLinecap="round" opacity={o} />;
      })}
    </g>
  );
};

// pink leak: jagged noise spreading out of the oven door toward the phone
const Leak: React.FC<{ t: number; amt: number }> = ({ t, amt }) => {
  if (amt <= 0) return null;
  const items = [];
  for (let i = 0; i < 70; i++) {
    const seed = i * 97.13;
    const ph = ((t * 0.55 + (i % 10) / 10 + Math.sin(seed) * 0.1) % 1 + 1) % 1;
    const ang = -1.75 + ((Math.sin(seed * 3.1) + 1) / 2) * 1.15;
    const d = 30 + ph * 470 * amt;
    const x = DOOR.x + DOOR.w * 0.6 + Math.cos(ang) * d;
    const y = DOOR.y + 10 + Math.sin(ang) * d;
    const len = 16 + 18 * ((i * 7) % 5);
    const flip = Math.floor(t * 15 + i) % 2 ? 1 : -1;
    items.push(
      <path
        key={i}
        d={`M ${x} ${y} l ${len * 0.3} ${-10 * flip} l ${len * 0.3} ${20 * flip} l ${len * 0.3} ${-20 * flip} l ${len * 0.3} ${10 * flip}`}
        stroke={PINK}
        strokeWidth={5}
        fill="none"
        strokeLinecap="round"
        opacity={(1 - ph) * amt}
      />,
    );
  }
  return <g>{items}</g>;
};

const OvenInside: React.FC<{ t: number; on: boolean; xray: number; walls: number }> = ({ t, on, xray, walls }) => {
  const glow = on ? 1 : 0;
  // zig-zag waves bouncing between the metal walls
  const pts: string[] = [];
  const n = 9;
  for (let i = 0; i <= n; i++) {
    const x = DOOR.x + 20 + ((DOOR.w - 40) * i) / n;
    const y = DOOR.y + 20 + ((i + Math.floor(t * 6)) % 2 ? DOOR.h - 40 : 0);
    pts.push(`${x},${y}`);
  }
  const shift = (t * 260) % 120;
  return (
    <g>
      <rect x={DOOR.x} y={DOOR.y} width={DOOR.w} height={DOOR.h} rx={18} fill={on ? "#3a1424" : "#14232a"} />
      {on ? <rect x={DOOR.x} y={DOOR.y} width={DOOR.w} height={DOOR.h} rx={18} fill={PINK} opacity={0.22 + 0.06 * Math.sin(t * 30)} /> : null}
      {/* turntable + mug */}
      <ellipse cx={DOOR.x + DOOR.w / 2} cy={DOOR.y + DOOR.h - 50} rx={150} ry={26} fill="#c9d4d8" opacity={0.5} />
      <g transform={`translate(${DOOR.x + DOOR.w / 2 + 40 * Math.sin(on ? t * 1.4 : 0)} ${DOOR.y + DOOR.h - 150})`}>
        <rect x={-55} y={0} width={110} height={110} rx={14} fill="#f6f1e6" />
        <path d="M 55 25 q 45 0 45 32 q 0 32 -45 32" stroke="#f6f1e6" strokeWidth={14} fill="none" />
        {on ? [0, 1, 2].map((k) => <path key={k} d={`M ${-30 + k * 30} -10 q -12 -25 0 -50 q 12 -25 0 -50`} stroke="#fff" strokeWidth={6} fill="none" opacity={0.5 + 0.3 * Math.sin(t * 5 + k)} />) : null}
      </g>
      {/* x-ray: the waves themselves */}
      {xray > 0 && on ? (
        <g opacity={xray}>
          <polyline points={pts.join(" ")} fill="none" stroke={PINK} strokeWidth={9} strokeLinejoin="round" strokeDasharray="60 60" strokeDashoffset={-shift} />
          <polyline points={pts.join(" ")} fill="none" stroke="#ffd0de" strokeWidth={3} strokeLinejoin="round" strokeDasharray="60 60" strokeDashoffset={-shift} />
        </g>
      ) : null}
      {/* metal walls light up */}
      <rect x={DOOR.x + 4} y={DOOR.y + 4} width={DOOR.w - 8} height={DOOR.h - 8} rx={16} fill="none" stroke="#dfe8ee" strokeWidth={14} opacity={walls} />
      {/* door mesh */}
      <pattern id="mesh" width="16" height="16" patternUnits="userSpaceOnUse">
        <circle cx="8" cy="8" r="3.4" fill="#000" opacity="0.32" />
      </pattern>
      <rect x={DOOR.x} y={DOOR.y} width={DOOR.w} height={DOOR.h} rx={18} fill="url(#mesh)" opacity={1 - 0.6 * xray} />
      <rect x={DOOR.x} y={DOOR.y} width={DOOR.w} height={DOOR.h} rx={18} fill="none" stroke="#1a2a31" strokeWidth={10} />
      {glow ? null : null}
    </g>
  );
};

const Oven: React.FC<{ t: number }> = ({ t }) => {
  const on = ovenOn(t);
  const remaining = t >= T_RESTART ? 30 : on ? Math.max(0, Math.ceil(30 * (1 - ramp(t, 0.2, T_ZERO, (x) => x)))) : 0;
  const xray = ramp(t, T_INSIDE, T_INSIDE + 0.6) * (1 - ramp(t, WHISPER.start, WHISPER.start + 0.5));
  const walls = ramp(t, T_METAL - 0.1, T_METAL + 0.4) * (1 - ramp(t, WHISPER.start, WHISPER.start + 0.5));
  const beep = t >= T_ZERO && t < T_ZERO + 0.8 ? Math.floor((t - T_ZERO) * 8) % 2 : 0;
  return (
    <g>
      <rect x={OV.x} y={OV.y} width={OV.w} height={OV.h} rx={34} fill={CREAM} />
      <rect x={OV.x} y={OV.y + OV.h - 26} width={OV.w} height={26} rx={12} fill="#c9c0ae" />
      <OvenInside t={t} on={on} xray={xray} walls={walls} />
      <rect x={PANEL.x} y={PANEL.y} width={PANEL.w} height={PANEL.h} rx={18} fill="#d8d0bf" />
      <rect x={PANEL.x + 12} y={PANEL.y + 16} width={PANEL.w - 24} height={78} rx={10} fill="#10181b" />
      <text x={PANEL.x + PANEL.w / 2} y={PANEL.y + 74} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={50} fill={on || beep ? "#7dff9a" : "#2d4a36"} style={{ fontVariantNumeric: "tabular-nums" }}>
        {`0:${String(remaining).padStart(2, "0")}`}
      </text>
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <rect key={i} x={PANEL.x + 22 + (i % 2) * 52} y={PANEL.y + 120 + Math.floor(i / 2) * 52} width={44} height={38} rx={8} fill="#bfb6a3" />
      ))}
      <rect x={PANEL.x + 22} y={PANEL.y + 280} width={96} height={34} rx={10} fill={on ? "#59c276" : "#9aa59c"} />
    </g>
  );
};

const PhoneVideo: React.FC<{ vt: number; frozen: boolean; jam: number; t: number }> = ({ vt, frozen, jam, t }) => {
  const sx = PH.x + 16;
  const sy = PH.y + 60;
  const sw = PH.w - 32;
  const sh = 300;
  const boatX = sx + 40 + ((vt * 60) % (sw - 60));
  const bob = Math.sin(vt * 3) * 10;
  const b = bars(t);
  const spin = (t * 360) % 360;
  return (
    <g>
      <rect x={PH.x} y={PH.y} width={PH.w} height={PH.h} rx={40} fill="#0b0f12" stroke="#33434a" strokeWidth={6} />
      {/* status bar wifi */}
      <g transform={`translate(${PH.x + PH.w - 92} ${PH.y + 22})`}>
        {[0, 1, 2, 3].map((i) => (
          <rect key={i} x={i * 16} y={24 - i * 7} width={11} height={10 + i * 7} rx={2} fill={i < b ? "#ffffff" : "#3b4a50"} />
        ))}
      </g>
      <text x={PH.x + 30} y={PH.y + 44} fontFamily={FONT} fontWeight={700} fontSize={26} fill="#fff">9:41</text>
      <clipPath id="scr">
        <rect x={sx} y={sy} width={sw} height={sh} rx={14} />
      </clipPath>
      <g clipPath="url(#scr)">
        <rect x={sx} y={sy} width={sw} height={sh} fill="#ffb36b" />
        <circle cx={sx + sw - 70} cy={sy + 80} r={40} fill="#fff3c4" />
        <path d={`M ${sx} ${sy + 200} ${Array.from({ length: 12 }, (_, i) => `Q ${sx + i * 25 + 12} ${sy + 190 + 12 * Math.sin(vt * 3 + i)} ${sx + (i + 1) * 25} ${sy + 200}`).join(" ")} L ${sx + sw} ${sy + sh} L ${sx} ${sy + sh} Z`} fill="#2b6f9b" />
        <g transform={`translate(${boatX} ${sy + 180 + bob})`}>
          <path d="M -40 0 L 40 0 L 26 22 L -26 22 Z" fill="#f4efe4" />
          <path d="M 0 -60 L 0 0 L 34 0 Z" fill="#ff7a59" />
        </g>
        {/* glitch blocks when drowned */}
        {jam > 0
          ? Array.from({ length: 10 }, (_, i) => {
              const r = Math.abs(Math.sin(i * 12.9898 + Math.floor(t * 12) * 3.1));
              return <rect key={i} x={sx + r * sw * 0.8} y={sy + ((i * 37) % sh)} width={40 + r * 90} height={14 + (i % 3) * 10} fill={i % 2 ? PINK : "#d9d9d9"} opacity={jam * 0.85} />;
            })
          : null}
        {frozen ? <rect x={sx} y={sy} width={sw} height={sh} fill="#000" opacity={0.35} /> : null}
      </g>
      {frozen ? (
        <g transform={`translate(${sx + sw / 2} ${sy + sh / 2}) rotate(${spin})`}>
          {Array.from({ length: 8 }, (_, i) => (
            <rect key={i} x={-5} y={-46} width={10} height={24} rx={5} fill="#fff" opacity={0.25 + (i / 8) * 0.75} transform={`rotate(${i * 45})`} />
          ))}
        </g>
      ) : null}
      {/* progress bar */}
      <rect x={sx} y={sy + sh + 24} width={sw} height={10} rx={5} fill="#334" />
      <rect x={sx} y={sy + sh + 24} width={sw * (0.32 + (vt % 20) / 60)} height={10} rx={5} fill={PINK} />
      <rect x={sx} y={sy + sh + 60} width={sw * 0.8} height={22} rx={8} fill="#2a3338" />
      <rect x={sx} y={sy + sh + 96} width={sw * 0.55} height={22} rx={8} fill="#2a3338" />
    </g>
  );
};

// one in-world label at a time
const Label: React.FC<{ t: number }> = ({ t }) => {
  let text = "";
  let color = "#fff";
  let x = 540;
  let y = 600;
  if (t >= T_RADIO - 0.1 && t < WALLS.start) { text = "SAME BAND"; color = PINK; x = 810; y = 205; }
  else if (t >= T_METAL && t < WHISPER.start) { text = "METAL WALLS"; color = "#dfe8ee"; x = 340; y = 890; }
  else if (t >= T_ROUTER && t < LEAK.start) { text = "ROUTER: WEAK"; color = CYAN; x = 540; y = 1180; }
  if (!text) return null;
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: "translate(-50%, -50%)", zIndex: 30, whiteSpace: "nowrap" }}>
      <span style={{ fontFamily: FONT, fontWeight: 700, fontSize: 54, letterSpacing: 2, color, background: "rgba(8,18,23,0.82)", padding: "8px 28px", borderRadius: 18 }}>{text}</span>
    </div>
  );
};

// the shared band: router's cyan channel under the oven's pink hump
const Spectrum: React.FC<{ t: number }> = ({ t }) => {
  const o = ramp(t, T_RADIO - 0.3, T_RADIO + 0.2) * (1 - ramp(t, WALLS.start - 0.1, WALLS.start + 0.3));
  if (o <= 0) return null;
  const grow = ramp(t, T_RADIO, T_RADIO + 1.2, Easing.out(Easing.cubic));
  const x0 = 120;
  const x1 = 960;
  const base = 420;
  const wifi = `M ${x0 + 200} ${base} C ${x0 + 260} ${base - 110 * grow}, ${x0 + 420} ${base - 110 * grow}, ${x0 + 480} ${base}`;
  const oven = `M ${x0 + 120} ${base} C ${x0 + 220} ${base - 175 * grow}, ${x0 + 560} ${base - 175 * grow}, ${x0 + 660} ${base}`;
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, opacity: o, zIndex: 20 }}>
      <rect x={x0 - 40} y={base - 250} width={x1 - x0 + 80} height={290} rx={30} fill="rgba(8,18,23,0.88)" />
      <line x1={x0} y1={base} x2={x1} y2={base} stroke="#9fb3ba" strokeWidth={5} />
      <path d={oven} fill={PINK} opacity={0.75} />
      <path d={wifi} fill={CYAN} opacity={0.9} />
    </svg>
  );
};

export const MicrowaveWifi: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const on = ovenOn(t);
  const playing = t >= T_ZERO + 0.25 && t < T_RESTART + 0.2;
  const vt = playing ? t - T_ZERO : t >= T_RESTART ? END - T_ZERO : 0;
  const jam = ramp(t, T_DROWN - 0.15, T_DROWN + 0.2) * (on ? 1 : 0) * (t < T_RESTART ? 1 : 0);
  const faint = ramp(t, T_ROUTER - 0.2, T_ROUTER + 0.4) * (1 - ramp(t, T_ZERO, T_ZERO + 0.5));
  const whisper = ramp(t, T_ROUTER - 0.2, T_ROUTER + 0.3) * (1 - ramp(t, LEAK.start, LEAK.start + 0.4));
  // camera: hook wide; timer line pushes into the oven clock; wide again
  const push = ramp(t, TIMER.start - 0.1, TIMER.start + 0.5) * (1 - ramp(t, T_BARS - 0.1, T_BARS + 0.4));
  const pushPhone = ramp(t, T_BARS - 0.1, T_BARS + 0.4) * (1 - ramp(t, SAME.start, SAME.start + 0.5));
  const climax = ramp(t, T_DROWN - 0.2, T_DROWN + 0.3) * (1 - ramp(t, PAYOFF.start, PAYOFF.start + 0.6));
  const pushRouter = ramp(t, T_ROUTER - 0.35, T_ROUTER + 0.25) * (1 - ramp(t, T_TINY - 0.2, T_TINY + 0.4));
  const s = 1 + 0.7 * push + 0.45 * pushPhone + 0.3 * climax + 0.55 * pushRouter;
  const RX = RT_T.x + RT.x + RT.w / 2 + 120;
  const RY = RT_T.y + RT.y + 120;
  const PX = OV_T.x + (PANEL.x + PANEL.w / 2) * OV_T.s;
  const PY = OV_T.y + (PANEL.y + 60) * OV_T.s;
  const SX = PH_T.x + (PH.x + PH.w / 2) * PH_T.s;
  const SY = PH_T.y + (PH.y + 220) * PH_T.s;
  const fx = 540 + (PX - 540) * push + (SX - 540) * (pushPhone + 0.6 * climax) + (RX - 540) * pushRouter;
  const fy = 800 + (PY - 800) * push + (SY - 800) * (pushPhone + 0.6 * climax) + (RY - 800) * pushRouter;
  const shake = t < 1.2 && t > 0.6 ? Math.sin(t * 80) * 8 * (1 - ramp(t, 0.6, 1.2)) : climax > 0.5 && t < T_DROWN + 0.6 ? Math.sin(t * 70) * 6 : 0;
  const burst = ramp(t, 0.55, 0.85) * (1 - ramp(t, 0.85, 1.6)); // first-second interference burst
  const doorFlash = on ? 0.3 + 0.7 * burst : 0;
  return (
    <AbsoluteFill style={{ background: BG, overflow: "hidden" }}>
      <AbsoluteFill style={{ transform: `translate(${540 - fx * s + shake}px, ${800 - fy * s}px) scale(${s})`, transformOrigin: "0 0" }}>
        <svg width={1080} height={1920}>
          {/* wall tiles */}
          {Array.from({ length: 12 }, (_, i) => (
            <line key={i} x1={0} y1={140 + i * 80} x2={1080} y2={140 + i * 80} stroke="#16303a" strokeWidth={3} />
          ))}
          <rect x={0} y={COUNTER} width={1080} height={50} fill="#3d5560" />
          <rect x={0} y={COUNTER + 50} width={1080} height={900} fill="#0a171c" />
          <g transform={`translate(${RT_T.x} ${RT_T.y})`}>
            <g transform={`rotate(-68 ${RT.x + RT.w / 2} ${RT.y + RT.h})`}>
              <WifiArcs t={t} jam={on ? leak(t) : 0} faint={faint} />
            </g>
            <Router t={t} whisper={whisper} />
          </g>
          <g transform={`translate(${PH_T.x} ${PH_T.y}) scale(${PH_T.s})`}>
            <PhoneVideo vt={vt} frozen={!playing} jam={jam} t={t} />
            {t >= T_BACK - 0.3 && t < T_BACK + 1 ? <circle cx={PH.x + PH.w / 2} cy={PH.y + 210} r={60 + 400 * ramp(t, T_BACK - 0.3, T_BACK + 1)} fill="none" stroke={CYAN} strokeWidth={16} opacity={1 - ramp(t, T_BACK - 0.3, T_BACK + 1)} /> : null}
          </g>
          <g transform={`translate(${OV_T.x} ${OV_T.y}) scale(${OV_T.s})`}>
            <Oven t={t} />
            <Leak t={t} amt={on ? leak(t) * (1 - ramp(t, T_INSIDE, T_INSIDE + 0.3) * (1 - ramp(t, WALLS.end - 0.3, WALLS.end + 0.3)) * 0.85) : 0} />
            {burst > 0 ? <circle cx={DOOR.x + DOOR.w / 2} cy={DOOR.y + DOOR.h / 2} r={200 + 500 * ramp(t, 0.55, 1.6)} fill="none" stroke={PINK} strokeWidth={40 * (1 - ramp(t, 0.55, 1.6))} opacity={burst} /> : null}
            {doorFlash > 0.31 ? <rect x={DOOR.x} y={DOOR.y} width={DOOR.w} height={DOOR.h} rx={18} fill="#ffd0de" opacity={(doorFlash - 0.3) * 0.8} /> : null}
          </g>
        </svg>
      </AbsoluteFill>
      <Spectrum t={t} />
      <Label t={t} />
      <HookTitle lines={["WHY DID THE", "MICROWAVE", "FREEZE THIS?"]} until={HOOK.end} accent={PINK} top={1060} />
      <SeriesTag name="How It Works" n={33} accent={PINK} from={HOOK.end + 0.2} until={HOOK.end + 2} />
      <Captions lines={timeline.lines} top={1440} accent={PINK} from={HOOK.end + 0.2} />
      <SeriesOutro name="How It Works" next={34} accent={PINK} />
      <Audio src={staticFile("microwave-wifi/narration.wav")} />
      <Audio src={staticFile("microwave-wifi/bed.wav")} volume={0.6} />
    </AbsoluteFill>
  );
};
