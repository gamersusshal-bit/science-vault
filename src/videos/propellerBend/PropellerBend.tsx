import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, Line } from "../../primitives/Captions";
import { SeriesTag } from "../../primitives/SeriesTag";
import { SeriesOutro } from "../../primitives/SeriesOutro";
import { FONT, useFonts } from "../../primitives/useFonts";
import timelineJson from "../../../videos/propeller-bend/timeline.json";

const timeline = timelineJson as { duration: number; lines: Line[] };
const line = (id: string) => timeline.lines.find((l) => l.id === id)!;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z']/g, "");
const at = (id: string, w: string) => line(id).words.find((x) => norm(x.text).startsWith(w))!.start;

// palette: night slate, lime blades, magenta scan line, dusk screen sky
const LIME = "#c6ff3d";
const MAGENTA = "#ff3dbd";
const SLATE = "#10131f";
const INK = "#0a0b12";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.inOut(Easing.cubic);
const ramp = (t: number, a: number, b: number, e = ease) => interpolate(t, [a, b], [0, 1], { ...clamp, easing: e });
const rnd = (i: number) => {
  const s = Math.sin(i * 47.7 + 1.3) * 43758.5453;
  return s - Math.floor(s);
};

const HOOK = line("hook");
const ROWS = line("rows");
const STOP = line("stop");
const SPIN = line("spin");
const FASTER = line("faster");
const GLOBAL = line("global");
const PAYOFF = line("payoff");
const END = timeline.duration;
const T_FILMED = at("hook", "filmed");
const T_ROW = at("rows", "row");
const T_BOTTOM = at("rows", "bottom");
const T_STOP = at("stop", "stop");
const T_LINE = at("stop", "line");
const T_LATER = at("spin", "later");
const T_BREAK = at("faster", "break");
const T_ONCE = at("global", "once");
const T_STRAIGHT = at("global", "straight");

// phone screen (the camera image)
const SX = 170;
const SY = 262;
const SW = 740;
const SH = 1060;
const CX = 540;
const CY = SY + SH * 0.47;
const N = 120;
const RH = SH / N;
const BLADE = 470;

type Scan = { start: number; dur: number; theta: (tt: number) => number; dim: boolean };

const LIVE_W = 2.0; // rad per second of the live view's propeller
const LIVE_P = 0.5; // one live scan every half second (slowed down)
const liveHook = (tt: number) => LIVE_W * tt + 0.3;
const livePay = (tt: number) => LIVE_W * (tt - END) + 0.3;
const S_ROWS = ROWS.start + 0.25;
const D_ROWS = T_BOTTOM + 0.35 - S_ROWS;
const thRows = (tt: number) => 1.2 + 0.62 * (tt - ROWS.start);
const thStopAngle = Math.PI / 6;
const S_STOP = at("stop", "and") - 0.05;
const S_SPIN = SPIN.start + 0.45;
const D_SPIN = T_LATER + 0.35 - S_SPIN;
const thSpin = (tt: number) => thStopAngle + 0.75 * Math.max(0, tt - SPIN.start) ** 1.2;
const S_FAST = at("faster", "and") - 0.15;
const D_FAST = T_BREAK + 0.5 - S_FAST;
const thFast = (tt: number) => thSpin(FASTER.start) + 1.3 * Math.max(0, tt - FASTER.start) ** 1.6 + 5.2 * Math.max(0, tt - FASTER.start - 0.5);

/** real angle of the propeller at video time tt */
const realAngle = (tt: number): number => {
  if (tt < ROWS.start) return liveHook(tt);
  if (tt < T_STOP) return thRows(tt);
  if (tt < SPIN.start) {
    const k = ramp(tt, T_STOP - 0.05, T_STOP + 0.45, Easing.out(Easing.cubic));
    return thRows(T_STOP) * (1 - k) + (thStopAngle + 2 * Math.PI / 3) * k;
  }
  if (tt < FASTER.start) return thSpin(tt);
  if (tt < PAYOFF.start - 0.2) return thFast(tt);
  return livePay(tt);
};

const scanAt = (t: number): Scan => {
  const live = (fn: (x: number) => number, ref: number): Scan => {
    const k = Math.floor((t - ref) / LIVE_P);
    return { start: ref + k * LIVE_P, dur: LIVE_P, theta: fn, dim: false };
  };
  if (t < S_ROWS) return live(liveHook, 0);
  if (t < S_STOP) return { start: S_ROWS, dur: D_ROWS, theta: thRows, dim: true };
  if (t < S_SPIN) return { start: S_STOP, dur: 0.9, theta: () => thStopAngle, dim: true };
  if (t < S_FAST) return { start: S_SPIN, dur: D_SPIN, theta: thSpin, dim: true };
  if (t < T_ONCE) return { start: S_FAST, dur: D_FAST, theta: thFast, dim: true };
  if (t < PAYOFF.start - 0.2) {
    // global shutter: every row at the same instant, a new picture every 0.3 s
    const k = Math.floor((t - T_ONCE) / 0.3);
    return { start: T_ONCE + k * 0.3, dur: 0, theta: thFast, dim: false };
  }
  return live(livePay, END);
};

const prevScan = (s: Scan): Scan => scanAt(s.start - 1e-4);

const Prop: React.FC<{ a: number }> = ({ a }) => (
  <g transform={`translate(${CX},${CY}) rotate(${(a * 180) / Math.PI})`}>
    {[0, 1, 2].map((k) => (
      <g key={k} transform={`rotate(${k * 120})`}>
        <path d={`M0 -34 C 120 -70, 300 -66, ${BLADE} -34 C ${BLADE + 26} -26, ${BLADE + 26} 22, ${BLADE} 26 C 300 40, 120 44, 0 30 Z`} fill="#f4f1ea" stroke={INK} strokeWidth={6} />
        <path d={`M${BLADE - 70} -40 C ${BLADE - 20} -38, ${BLADE + 24} -26, ${BLADE + 22} 0 C ${BLADE + 22} 18, ${BLADE - 20} 30, ${BLADE - 70} 34 Z`} fill={LIME} />
      </g>
    ))}
    <circle r={62} fill="#d23f6b" stroke={INK} strokeWidth={8} />
    <circle r={22} fill="#ffd1e0" />
  </g>
);

const ScreenSky: React.FC<{ t: number }> = ({ t }) => (
  <g>
    <rect x={SX} y={SY} width={SW} height={SH} fill="url(#psky)" />
    {Array.from({ length: 14 }).map((_, i) => (
      <circle key={i} cx={SX + rnd(i) * SW} cy={SY + rnd(i + 20) * SH * 0.4} r={2 + rnd(i + 40) * 3} fill="#fff" opacity={0.5 + 0.4 * Math.sin(t * 2 + i)} />
    ))}
    <path d={`M${SX} ${SY + SH * 0.86} L${SX + SW} ${SY + SH * 0.82} V${SY + SH} H${SX} Z`} fill="#2b2140" />
    {[0, 1, 2, 3, 4, 5].map((i) => (
      <circle key={i} cx={SX + 60 + i * 125} cy={SY + SH * 0.85 - i * 6} r={8} fill={i % 2 ? "#ffd36b" : MAGENTA} />
    ))}
  </g>
);

const Capture: React.FC<{ t: number }> = ({ t }) => {
  const s = scanAt(t);
  const p = prevScan(s);
  const prog = s.dur === 0 ? 1 : (t - s.start) / s.dur;
  return (
    <g>
      <ScreenSky t={t} />
      {Array.from({ length: N }).map((_, i) => {
        const u = (i + 0.5) / N;
        const fresh = u <= prog;
        const sc = fresh ? s : p;
        const a = sc.theta(sc.start + u * sc.dur);
        return (
          <g key={i} clipPath={`url(#prow${i})`}>
            <Prop a={a} />
          </g>
        );
      })}
      {s.dim && prog < 1 && <rect x={SX} y={SY + Math.max(0, prog) * SH} width={SW} height={SH * (1 - Math.max(0, prog))} fill="#0a0b12" opacity={0.62} />}
    </g>
  );
};

const Label: React.FC<{ y: number; o: number; children: React.ReactNode; color?: string; size?: number }> = ({ y, o, children, color = "#fff", size = 58 }) =>
  o <= 0 ? null : (
    <text x={540} y={y} opacity={o} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={size} letterSpacing={3} fill={color} stroke={INK} strokeWidth={12} paintOrder="stroke" strokeLinejoin="round">
      {children}
    </text>
  );

export const PropellerBend: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const s = scanAt(t);
  const prog = s.dur === 0 ? 1 : Math.min(1, (t - s.start) / s.dur);
  const slow = s.dim;
  const scanY = SY + prog * SH;
  const ghostO = ramp(t, ROWS.start, ROWS.start + 0.4) * (1 - ramp(t, T_ONCE - 0.4, T_ONCE));
  const ra = realAngle(t);
  const globalFlash = t >= T_ONCE && t < PAYOFF.start - 0.2 ? Math.max(0, 1 - ((t - T_ONCE) % 0.3) / 0.12) : 0;
  const breakPunch = t > T_BREAK ? Math.max(0, 1 - (t - T_BREAK) / 0.5) : 0;
  const filmedPunch = t > T_FILMED ? Math.max(0, 1 - (t - T_FILMED) / 0.45) : 0;
  // camera: push in on the screen during the slow scans and the climax
  const zoom = 1 + 0.06 * ramp(t, ROWS.start, ROWS.start + 0.8) * (1 - ramp(t, STOP.start, STOP.start + 0.5)) + 0.1 * ramp(t, T_BREAK - 0.2, T_BREAK + 0.4) * (1 - ramp(t, GLOBAL.start, GLOBAL.start + 0.5)) + 0.05 * filmedPunch;
  const lab = (a: number, b: number) => ramp(t, a, a + 0.25) * (1 - ramp(t, b - 0.25, b));
  const gridO = ramp(t, T_LINE - 0.2, T_LINE + 0.1) * (1 - ramp(t, STOP.end - 0.3, STOP.end + 0.1));
  const rec = HOOK.start <= t && (t < S_ROWS || t > PAYOFF.start - 0.2) && Math.sin(t * 6) > -0.3;
  const zy = 800;

  return (
    <AbsoluteFill style={{ background: SLATE }}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute" }}>
        <defs>
          <linearGradient id="psky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#1d2350" />
            <stop offset="0.55" stopColor="#6b3f7a" />
            <stop offset="1" stopColor="#ff9a6b" />
          </linearGradient>
          <linearGradient id="pbg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#0d1020" />
            <stop offset="1" stopColor="#1d1830" />
          </linearGradient>
          <linearGradient id="pcap" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={INK} stopOpacity={0} />
            <stop offset="0.3" stopColor={INK} stopOpacity={0.7} />
            <stop offset="0.7" stopColor={INK} stopOpacity={0.7} />
            <stop offset="1" stopColor={INK} stopOpacity={0} />
          </linearGradient>
          <clipPath id="pscreen">
            <rect x={SX} y={SY} width={SW} height={SH} rx={34} />
          </clipPath>
          {Array.from({ length: N }).map((_, i) => (
            <clipPath key={i} id={`prow${i}`}>
              <rect x={SX} y={SY + i * RH - 0.6} width={SW} height={RH + 1.2} />
            </clipPath>
          ))}
        </defs>
        <rect width={1080} height={1920} fill="url(#pbg)" />
        {/* runway lights in the dark around the phone */}
        {Array.from({ length: 16 }).map((_, i) => (
          <circle key={i} cx={(i % 2 ? 70 : 1010) + Math.sin(i) * 20} cy={200 + i * 100} r={6} fill={i % 3 ? "#ffd36b" : MAGENTA} opacity={0.35 + 0.3 * Math.sin(t * 3 + i)} />
        ))}
        <g transform={`translate(540,${zy}) scale(${zoom}) translate(-540,${-zy})`}>
          {/* phone body */}
          <rect x={SX - 26} y={SY - 26} width={SW + 52} height={SH + 52} rx={58} fill="#06070c" stroke="#3a3f55" strokeWidth={6} />
          <g clipPath="url(#pscreen)">
            <Capture t={t} />
            {/* row grid when the rows "line up" */}
            {gridO > 0 &&
              Array.from({ length: 30 }).map((_, i) => <rect key={i} x={SX} y={SY + i * (SH / 30)} width={SW} height={2} fill={LIME} opacity={0.45 * gridO} />)}
            {/* the real propeller, as a ghost outline */}
            {ghostO > 0 && (
              <g transform={`translate(${CX},${CY}) rotate(${(ra * 180) / Math.PI})`} opacity={ghostO}>
                {[0, 1, 2].map((k) => (
                  <path key={k} transform={`rotate(${k * 120})`} d={`M0 -34 C 120 -70, 300 -66, ${BLADE} -34 C ${BLADE + 26} -26, ${BLADE + 26} 22, ${BLADE} 26 C 300 40, 120 44, 0 30 Z`} fill="none" stroke={LIME} strokeWidth={7} strokeDasharray="22 14" />
                ))}
              </g>
            )}
            {/* scan line */}
            {s.dur > 0 && prog < 1 && (
              <g>
                <rect x={SX} y={scanY - (slow ? 18 : 10)} width={SW} height={slow ? 36 : 20} fill={MAGENTA} opacity={0.35} />
                <rect x={SX} y={scanY - 4} width={SW} height={8} fill={MAGENTA} />
              </g>
            )}
            {globalFlash > 0 && <rect x={SX} y={SY} width={SW} height={SH} fill="#fff" opacity={0.55 * globalFlash} />}
            {breakPunch > 0 && <rect x={SX} y={SY} width={SW} height={SH} fill={MAGENTA} opacity={0.25 * breakPunch} />}
          </g>
          {/* camera UI: record dot */}
          {rec && <circle cx={SX + 52} cy={SY + 52} r={18} fill="#ff3b3b" />}
          {filmedPunch > 0 && <rect x={SX - 26} y={SY - 26} width={SW + 52} height={SH + 52} rx={58} fill="none" stroke="#fff" strokeWidth={14} opacity={filmedPunch} />}
        </g>
        <Label y={380} o={lab(T_ROW - 0.3, STOP.start)}>ONE ROW AT A TIME</Label>
        <Label y={380} o={lab(T_STOP + 0.2, STOP.end + 0.2)} color={LIME}>STOPPED</Label>
        <Label y={380} o={lab(T_LATER - 0.6, SPIN.end + 0.25)} color={MAGENTA}>LOWER ROW, LATER</Label>
        <Label y={380} o={lab(at("global", "global") - 0.1, GLOBAL.end + 0.2)}>GLOBAL SHUTTER</Label>
        <rect y={1380} width={1080} height={280} fill="url(#pcap)" />
      </svg>
      <SeriesTag name="How It Works" n={31} accent={LIME} until={HOOK.end} />
      <Captions lines={timeline.lines} top={1440} accent={LIME} />
      <SeriesOutro name="How It Works" next={32} accent={LIME} />
      <Audio src={staticFile("propeller-bend/narration.wav")} />
      <Audio src={staticFile("propeller-bend/bed.wav")} volume={0.6} />
    </AbsoluteFill>
  );
};
