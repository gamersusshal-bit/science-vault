import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, Line } from "../../primitives/Captions";
import { SeriesTag } from "../../primitives/SeriesTag";
import { SeriesOutro } from "../../primitives/SeriesOutro";
import { FONT, useFonts } from "../../primitives/useFonts";
import timelineJson from "../../../videos/robot-stairs/timeline.json";

const timeline = timelineJson as { duration: number; lines: Line[] };
const line = (id: string) => timeline.lines.find((l) => l.id === id)!;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z']/g, "");
const at = (id: string, w: string, nth = 0) => line(id).words.filter((x) => norm(x.text).startsWith(w))[nth].start;

// palette: warm evening house (terracotta, cream, plum), mint accent, hot pink for the invisible light
const MINT = "#4ff0b8";
const PINK = "#ff4f9a";
const RED = "#ff3d3d";
const CREAM = "#fff3df";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.inOut(Easing.cubic);
const win = (t: number, a: number, b: number, c: number, d: number) => interpolate(t, [a, b, c, d], [0, 1, 1, 0], clamp);
const rnd = (i: number) => {
  const s = Math.sin(i * 73.3 + 19.1) * 43758.5453;
  return s - Math.floor(s);
};
const frac = (x: number) => x - Math.floor(x);

const HOOK = line("hook");
const BREAK = line("break");
const LIGHT = line("light");
const EDGE = line("edge");
const TWIST = line("twist");
const CLIMAX = line("climax");
const PAYOFF = line("payoff");
const T_WHY = at("hook", "why");
const T_WRONG = at("break", "wrong");
const T_WITHOUT = at("break", "without");
const T_OFF = at("break", "off");
const T_INVIS = at("light", "invisible");
const T_BOUNCES = at("light", "bounces");
const T_NOTHING = at("edge", "nothing");
const T_REV = at("edge", "reverse");
const T_RUG = at("twist", "rug");
const T_SWALLOWS = at("twist", "swallows");
const T_CLIFF = at("climax", "cliff");
const T_REFUSE = at("climax", "refuse");
const T_MISSING = at("payoff", "missing");
const END = timeline.duration;

// ---------- world: upstairs floor is y = 0, the top step ends at x = 0 ----------
const STEP_W = 170;
const STEP_H = 130;
const STEPS = 9;
const DOWN = STEP_H * STEPS;
const RUG_L = -2250;
const RUG_R = -1500;
const SENSOR = 215; // sensor distance ahead of the robot's centre

const K: [number, number][] = [
  [0, -330], [0.85, -150], [1.05, -172], [HOOK.end - 0.1, -172], [BREAK.start + 0.1, -400],
  [T_WRONG + 0.4, -262], [BREAK.end, -255], [LIGHT.start + 0.3, -760], [LIGHT.end, -420],
  [T_NOTHING, -160], [T_REV, -158], [T_REV + 0.45, -560], [TWIST.start + 0.1, -600],
  [T_RUG + 0.2, -1180], [T_SWALLOWS + 0.2, -1325], [TWIST.end, -1365], [T_CLIFF, -1330], [T_CLIFF + 0.35, -1130], [T_REFUSE - 0.15, -1325], [T_REFUSE + 0.35, -1060],
  [PAYOFF.start, -1040], [END, -330],
];
const robotX = (t: number) => interpolate(t, K.map((k) => k[0]), K.map((k) => k[1]), { ...clamp, easing: Easing.inOut(Easing.quad) });
// facing: 1 = towards the stairs, -1 = towards the rug (the robot turns on the spot)
const facing = (t: number) => interpolate(t, [TWIST.start - 0.15, TWIST.start + 0.25, PAYOFF.start - 0.1, PAYOFF.start + 0.3], [1, -1, -1, 1], { ...clamp, easing: ease });

const Label: React.FC<{ color: string; opacity: number; children: React.ReactNode }> = ({ color, opacity, children }) =>
  opacity <= 0 ? null : (
    <div
      style={{
        position: "absolute", left: 540, top: 290, transform: "translate(-50%, -50%)", fontFamily: FONT, fontWeight: 700, fontSize: 50,
        letterSpacing: 3, color, opacity, whiteSpace: "nowrap", padding: "8px 26px", borderRadius: 14,
        background: "rgba(38,14,30,0.92)", border: `2px solid ${color}99`,
      }}
    >
      {children}
    </div>
  );

// side view of a generic robot vacuum, centre at x = 0, floor at y = 0, facing right
const Robot: React.FC<{ roll: number; led: string; ghost?: boolean; xray: number; t: number }> = ({ roll, led, ghost, xray, t }) => (
  <g>
    <path d="M -290 -92 Q -292 -196 -230 -206 L 230 -206 Q 292 -196 290 -92 Q 286 -66 250 -66 L -250 -66 Q -286 -66 -290 -92 Z" fill={ghost ? "rgba(255,61,61,0.45)" : "url(#rsbody)"} stroke={ghost ? RED : "#22303a"} strokeWidth={7} />
    {!ghost && (
      <g>
        <path d="M -286 -120 L 286 -120" stroke="#22303a" strokeWidth={6} opacity={0.5} />
        <path d="M 236 -200 Q 284 -192 283 -92 Q 280 -70 252 -68 Z" fill="#3b4c58" opacity={0.95} />
        <rect x={-80} y={-222} width={160} height={18} rx={9} fill="#22303a" />
        <circle cx={0} cy={-166} r={16} fill={led} filter="url(#rsglow)" />
        <path d="M -190 -178 L -90 -178" stroke="#fff" strokeWidth={8} strokeLinecap="round" opacity={0.7} />
        {/* side brush */}
        <g transform={`translate(140 -44)`}>
          {[0, 1, 2].map((i) => {
            const a = t * 14 + (i * Math.PI * 2) / 3;
            return <line key={i} x1={0} y1={0} x2={Math.cos(a) * 62} y2={34 + Math.sin(a) * 6} stroke="#ffb35c" strokeWidth={5} />;
          })}
        </g>
      </g>
    )}
    {/* drive wheel */}
    <g transform={`translate(0 -52) rotate(${roll})`}>
      <circle r={52} fill={ghost ? "rgba(255,61,61,0.6)" : "#1b252d"} stroke={ghost ? RED : "#0f161b"} strokeWidth={5} />
      {[0, 60, 120].map((a) => <line key={a} x1={-40} x2={40} y1={0} y2={0} stroke={ghost ? RED : "#667a88"} strokeWidth={7} transform={`rotate(${a})`} />)}
    </g>
    <circle cx={-200} cy={-28} r={26} fill={ghost ? "rgba(255,61,61,0.6)" : "#1b252d"} />
    {/* belly sensor: light source and detector, angled at one spot on the floor */}
    {!ghost && (
      <g>
        <rect x={SENSOR - 62} y={-112} width={124} height={48} rx={8} fill={xray > 0.3 ? "#fff3df" : "#22303a"} stroke="#22303a" strokeWidth={5} />
        <circle cx={SENSOR - 32} cy={-76} r={14} fill={PINK} />
        <circle cx={SENSOR + 32} cy={-76} r={14} fill={led} />
      </g>
    )}
  </g>
);

export const RobotStairs: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const rx = robotX(t);
  const fc = facing(t);
  const dir = fc >= 0 ? 1 : -1;
  const sx = rx + SENSOR * fc;
  const overStairs = sx > 4;
  const overRug = sx > RUG_L && sx < RUG_R - 6;
  const lost = overStairs || overRug;
  const led = lost ? RED : MINT;
  const speed = (robotX(t + 0.03) - robotX(t - 0.03)) / 0.06;
  const roll = (rx / 52) * (180 / Math.PI);
  const tilt = (overStairs ? 1.2 : 0) + Math.max(-2.2, Math.min(2.2, speed * 0.0012));

  // ghost robot without sensors: drives off, then bounces down the stairs
  const gA = T_WITHOUT + 0.05;
  const gEdge = T_WITHOUT + 0.65;
  const gEnd = T_OFF + 0.55;
  const ghostOn = win(t, gA, gA + 0.15, BREAK.end + 0.25, LIGHT.start + 0.15);
  const gu = interpolate(t, [gEdge, gEnd], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });
  const gx = t < gEdge ? interpolate(t, [gA, gEdge], [-255, 30], { ...clamp, easing: Easing.in(Easing.quad) }) : 30 + gu * 1500;
  const gy = t < gEdge ? 0 : Math.min(DOWN, ((gx - 30) / STEP_W) * STEP_H + 20) - Math.abs(Math.sin(gu * Math.PI * 4)) * 120 * (1 - gu * 0.6);
  const gr = t < gEdge ? 0 : gu * 380;
  const crash = t > gEnd ? Math.exp(-(t - gEnd) * 4) : 0;

  // camera
  const C: [number, number, number, number][] = [
    [0, -130, 40, 1.12], [1.0, -90, 40, 1.2], [HOOK.end, -90, 40, 1.26], [T_WRONG, -60, 20, 1.5], [T_WITHOUT - 0.1, -60, 20, 1.5],
    [T_WITHOUT + 0.8, 480, 430, 0.62], [BREAK.end, 480, 430, 0.62], [LIGHT.start + 0.45, -440, -60, 2.0], [LIGHT.end, -215, -60, 2.1],
    [T_NOTHING, 60, 30, 1.75], [T_REV, 60, 30, 1.8], [T_REV + 0.5, -250, 20, 1.15], [TWIST.start + 0.1, -520, 0, 1.0],
    [T_RUG + 0.2, -1480, 0, 1.15], [T_SWALLOWS + 0.2, -1520, -30, 1.7], [CLIMAX.start, -1520, -30, 1.7], [T_CLIFF, -1520, 80, 0.98], [CLIMAX.end, -1480, 80, 1.0],
    [PAYOFF.start + 0.3, -900, 40, 1.0], [END - 0.35, -130, 40, 1.12], [END, -130, 40, 1.12],
  ];
  const cv = (i: 1 | 2 | 3) => interpolate(t, C.map((c) => c[0]), C.map((c) => c[i]), { ...clamp, easing: ease });
  const shake = crash * 16 + (t > 0.85 && t < 1.4 ? 9 * Math.exp(-(t - 0.85) * 7) : 0) + (t > T_REV && t < T_REV + 0.6 ? 10 * Math.exp(-(t - T_REV) * 6) : 0);
  const cam = `translate(${540 + Math.sin(frame * 2.3) * shake} ${930 + Math.cos(frame * 1.9) * shake}) scale(${cv(3)}) translate(${-cv(1)} ${-cv(2)})`;

  // toy ball knocked over the edge in the first second
  const bt = t - 0.8;
  const ballX = bt < 0 ? 78 - 0 : 78 + bt * 420;
  const ballY = bt < 0 ? -34 : (() => {
    const s = Math.max(0, ballX / STEP_W);
    const base = Math.min(DOWN, (Math.floor(s) + 1) * STEP_H) - 34;
    return bt < 0.28 ? -34 + (STEP_H) * (bt / 0.28) ** 2 : base - Math.abs(Math.sin(frac(s) * Math.PI)) * 90;
  })();

  const beamOn = win(t, T_INVIS - 0.5, T_INVIS, CLIMAX.end, PAYOFF.start);
  const pit = win(t, T_CLIFF - 0.15, T_CLIFF + 0.3, CLIMAX.end + 0.1, PAYOFF.start + 0.2);
  const L = (a: number, b: number) => win(t, a, a + 0.2, b - 0.2, b);

  const stairs = (() => {
    let d = "M 0 0 ";
    for (let i = 1; i <= STEPS; i++) d += `L ${(i - 1) * STEP_W} ${i * STEP_H} L ${i * STEP_W} ${i * STEP_H} `;
    return d;
  })();

  // beam geometry in world space
  const ex = sx - 32 * dir;
  const dx = sx + 32 * dir;
  const pulses = new Array(5).fill(0).map((_, i) => frac(t * 1.5 + i / 5));

  return (
    <AbsoluteFill style={{ background: "#3a1830" }}>
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <linearGradient id="rsbody" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#f4f7f8" />
            <stop offset="0.6" stopColor="#c3d0d6" />
            <stop offset="1" stopColor="#8296a2" />
          </linearGradient>
          <linearGradient id="rswall" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#8e3f3a" />
            <stop offset="1" stopColor="#d9805a" />
          </linearGradient>
          <linearGradient id="rsdown" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#5a2742" />
            <stop offset="1" stopColor="#2c1128" />
          </linearGradient>
          <linearGradient id="rspit" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#12040f" />
            <stop offset="1" stopColor="#12040f" stopOpacity={0.4} />
          </linearGradient>
          <radialGradient id="rslamp" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#ffe2a0" stopOpacity={0.75} />
            <stop offset="1" stopColor="#ffe2a0" stopOpacity={0} />
          </radialGradient>
          <filter id="rsglow" x="-80%" y="-80%" width="260%" height="260%">
            <feGaussianBlur stdDeviation="7" result="b" />
            <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>
        <g transform={cam}>
          {/* ---- downstairs ---- */}
          <rect x={-4000} y={0} width={8000} height={DOWN + 2200} fill="url(#rsdown)" />
          {/* ---- upstairs wall ---- */}
          <rect x={-4000} y={-2600} width={8000} height={2600} fill="url(#rswall)" />
          {new Array(40).fill(0).map((_, i) => <rect key={i} x={-4000 + i * 200} y={-2600} width={70} height={2600} fill="#fff" opacity={0.04} />)}
          {/* wall carries on down the stairwell */}
          <path d={`M 0 0 L 4000 0 L 4000 ${DOWN + 60} L ${STEPS * STEP_W} ${DOWN} Z`} fill="#b4654e" opacity={0.75} />
          {/* window with dusk sky */}
          <g>
            <rect x={-700} y={-820} width={420} height={460} rx={10} fill="#fbe3c0" />
            <rect x={-676} y={-796} width={372} height={412} fill="#5b4a9c" />
            <rect x={-676} y={-560} width={372} height={176} fill="#f08a6a" opacity={0.8} />
            <circle cx={-420} cy={-700} r={34} fill="#fff3df" />
            <rect x={-496} y={-796} width={12} height={412} fill="#fbe3c0" />
            <rect x={-676} y={-600} width={372} height={12} fill="#fbe3c0" />
          </g>
          {/* picture + lamp + sofa + plant */}
          <rect x={330} y={-700} width={260} height={320} fill="#4a1f38" stroke="#fbe3c0" strokeWidth={14} />
          <path d="M 350 -420 L 430 -560 L 490 -470 L 530 -520 L 572 -420 Z" fill={MINT} opacity={0.75} />
          <circle cx={-1130} cy={-560} r={420} fill="url(#rslamp)" opacity={0.85 + 0.05 * Math.sin(t * 3)} />
          <rect x={-1136} y={-540} width={12} height={540} fill="#4a1f38" />
          <path d="M -1200 -520 L -1060 -520 L -1095 -660 L -1165 -660 Z" fill="#ffe2a0" />
          <g>
            <rect x={-2330} y={-420} width={860} height={300} rx={50} fill="#31697a" />
            <rect x={-2380} y={-290} width={120} height={240} rx={40} fill="#3f8296" />
            <rect x={-1540} y={-290} width={120} height={240} rx={40} fill="#3f8296" />
            <rect x={-2270} y={-210} width={740} height={120} rx={30} fill="#3f8296" />
            <rect x={-2300} y={-50} width={30} height={50} fill="#22303a" />
            <rect x={-1530} y={-50} width={30} height={50} fill="#22303a" />
            <rect x={-2090} y={-880} width={360} height={300} fill="#fbe3c0" />
            <circle cx={-1910} cy={-730} r={90} fill={PINK} opacity={0.7} />
          </g>
          {[-40, -15, 12, 38].map((a, i) => <path key={i} d={`M -860 -110 Q ${-860 + a * 2} -260 ${-860 + a * 5} ${-330 - (i % 2) * 60}`} stroke="#2f8f6b" strokeWidth={26} fill="none" strokeLinecap="round" />)}
          <path d="M -920 -120 L -800 -120 L -815 0 L -905 0 Z" fill="#fbe3c0" />
          <rect x={-4000} y={-34} width={4000} height={34} fill="#fbe3c0" opacity={0.55} />

          {/* handrail running down beside the stairs */}
          {new Array(STEPS).fill(0).map((_, i) => (
            <line key={i} x1={i * STEP_W + 85} x2={i * STEP_W + 85} y1={(i + 1) * STEP_H} y2={(i + 1) * STEP_H - 400} stroke="#fbe3c0" strokeWidth={13} opacity={0.75} />
          ))}
          <path d={`M -60 -400 L 20 -380 L ${STEPS * STEP_W} ${DOWN - 320}`} stroke="#7a3328" strokeWidth={30} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <rect x={-74} y={-410} width={30} height={410} rx={6} fill="#7a3328" />

          {/* downstairs room */}
          <rect x={-4000} y={DOWN} width={8000} height={70} fill="#a5593f" />
          <rect x={-4000} y={DOWN + 70} width={8000} height={2200} fill="#1d0a1b" />
          <rect x={-520} y={DOWN - 620} width={300} height={620} rx={8} fill="#7a3328" stroke="#3a1830" strokeWidth={10} />
          <circle cx={-260} cy={DOWN - 300} r={14} fill="#ffe2a0" />
          <circle cx={-800} cy={560} r={330} fill="url(#rslamp)" opacity={0.6} />
          <path d="M -870 480 L -730 480 L -765 390 L -835 390 Z" fill="#ffe2a0" />

          {/* stair body + treads */}
          <path d={`${stairs} L ${STEPS * STEP_W} ${DOWN} L ${STEPS * STEP_W - 330} ${DOWN} L -110 110 L -110 0 Z`} fill="#8a4430" />
          {new Array(STEPS).fill(0).map((_, i) => (
            <g key={i}>
              <rect x={i * STEP_W} y={(i + 1) * STEP_H - 4} width={STEP_W + 16} height={22} rx={5} fill="#f0b27a" />
              <rect x={i * STEP_W} y={i * STEP_H + 16} width={14} height={STEP_H - 18} fill="#5c2a20" />
            </g>
          ))}
          {/* upstairs floor slab */}
          <rect x={-4000} y={0} width={4014} height={30} rx={5} fill="#f0b27a" />
          <rect x={-4000} y={30} width={4000} height={80} fill="#8a4430" />
          {new Array(26).fill(0).map((_, i) => <rect key={i} x={-160 - i * 160} y={2} width={4} height={26} fill="#a5593f" />)}

          {/* black rug */}
          <rect x={RUG_L} y={-12} width={RUG_R - RUG_L} height={22} rx={8} fill="#0d0a10" />
          {new Array(8).fill(0).map((_, i) => (
            <g key={i}>
              <line x1={RUG_R} x2={RUG_R + 22} y1={-8 + i * 2} y2={-6 + i * 2} stroke="#3b3540" strokeWidth={2} />
            </g>
          ))}
          {/* the cliff the robot "sees" instead of the rug */}
          {pit > 0.01 && (
            <g opacity={pit}>
              <rect x={RUG_L} y={-12} width={RUG_R - RUG_L} height={12 + 620 * pit} fill="url(#rspit)" />
              <path d={`M ${RUG_L} -12 L ${RUG_L} ${620 * pit} M ${RUG_R} -12 L ${RUG_R} ${620 * pit}`} stroke={RED} strokeWidth={9} strokeDasharray="30 20" strokeDashoffset={-t * 60} />
              {new Array(7).fill(0).map((_, i) => {
                const p = frac(t * 0.6 + i / 7);
                return <path key={i} d={`M ${RUG_L + 80 + i * 100} ${40 + p * 480} l 18 24 l 18 -24`} stroke={RED} strokeWidth={8} fill="none" opacity={(1 - p) * 0.9} />;
              })}
            </g>
          )}

          {/* toy ball knocked off in the hook */}
          {t < BREAK.start + 0.6 && (
            <g transform={`translate(${ballX} ${ballY}) rotate(${Math.max(0, bt) * 420})`}>
              <circle r={34} fill="#ffd23f" stroke="#7a3328" strokeWidth={5} />
              <path d="M -34 0 Q 0 -18 34 0" stroke="#e0483e" strokeWidth={9} fill="none" />
            </g>
          )}

          {/* ---- invisible light, coloured ---- */}
          {beamOn > 0.01 && Math.abs(fc) > 0.9 && (
            <g opacity={beamOn} filter="url(#rsglow)">
              {overStairs ? (
                <g>
                  <path d={`M ${ex} -70 L ${ex + 70} ${STEP_H - 4} L ${ex + 10} ${STEP_H - 4} Z`} fill={PINK} opacity={0.28} />
                  {pulses.map((p, i) => <circle key={i} cx={ex + p * 42} cy={-70 + p * (STEP_H + 64)} r={9} fill={PINK} opacity={1 - p * 0.85} />)}
                </g>
              ) : overRug ? (
                <g>
                  <line x1={ex} y1={-70} x2={sx} y2={-12} stroke={PINK} strokeWidth={11} strokeLinecap="round" />
                  {pulses.map((p, i) => <circle key={i} cx={ex + (sx - ex) * p} cy={-70 + 58 * p} r={9} fill={CREAM} opacity={1 - p} />)}
                  <ellipse cx={sx} cy={-10} rx={34} ry={6} fill="#000" />
                </g>
              ) : (
                <g>
                  <line x1={ex} y1={-70} x2={sx} y2={0} stroke={PINK} strokeWidth={11} strokeLinecap="round" />
                  <line x1={sx} y1={0} x2={dx} y2={-70} stroke={MINT} strokeWidth={11} strokeLinecap="round" opacity={interpolate(t, [T_BOUNCES - 0.3, T_BOUNCES], [0.25, 1], clamp)} />
                  {pulses.map((p, i) => (
                    <circle key={i} cx={p < 0.5 ? ex + (sx - ex) * p * 2 : sx + (dx - sx) * (p * 2 - 1)} cy={p < 0.5 ? -70 + 140 * p : -(p * 2 - 1) * 70} r={9} fill={CREAM} />
                  ))}
                  <circle cx={sx} cy={0} r={14 + 5 * Math.sin(t * 12)} fill={CREAM} />
                </g>
              )}
            </g>
          )}

          {/* ghost robot: no sensors */}
          {ghostOn > 0.01 && (
            <g transform={`translate(${gx} ${gy}) rotate(${gr} 0 -120)`} opacity={ghostOn}>
              <Robot ghost roll={gx * 1.1} led={RED} xray={0} t={t} />
            </g>
          )}
          {crash > 0.02 && new Array(16).fill(0).map((_, i) => {
            const a = -Math.PI * rnd(i);
            const r = (1 - crash) * (260 + rnd(i + 8) * 320);
            return <rect key={i} x={gx + Math.cos(a) * r} y={DOWN - 80 + Math.sin(a) * r} width={26} height={20} fill={i % 2 ? RED : CREAM} opacity={crash} transform={`rotate(${i * 40} ${gx + Math.cos(a) * r} ${DOWN - 80 + Math.sin(a) * r})`} />;
          })}

          {/* real robot */}
          <g transform={`translate(${rx} 0) rotate(${tilt}) scale(${Math.abs(fc) < 0.12 ? 0.12 * dir : fc} 1)`} opacity={1 - ghostOn * 0.45}>
            <Robot roll={roll * dir} led={led} xray={beamOn} t={t} />
          </g>
          {/* skid dust at the edge and on the hard reverse */}
          {[0.75, T_REV].map((t0, j) => {
            const k = (t - t0) / 0.8;
            if (k < 0 || k > 1) return null;
            return new Array(9).fill(0).map((_, i) => (
              <circle key={`${j}${i}`} cx={(j ? -180 : -160) + (j ? 1 : -1) * k * (60 + rnd(i) * 220)} cy={-14 - k * rnd(i + 5) * 110} r={12 + k * 26} fill={CREAM} opacity={(1 - k) * 0.55} />
            ));
          })}
        </g>
        <rect width={1080} height={1920} fill={RED} opacity={crash * 0.16 + (t > T_REV ? Math.exp(-(t - T_REV) * 5) * 0.2 : 0)} />
        <linearGradient id="rsfade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1d0a1b" stopOpacity={0} />
          <stop offset="1" stopColor="#1d0a1b" stopOpacity={0.75} />
        </linearGradient>
        <rect y={1300} width={1080} height={620} fill="url(#rsfade)" />
      </svg>

      <Label color={CREAM} opacity={win(t, T_WHY - 0.2, T_WHY, HOOK.end, HOOK.end + 0.3)}>WHY DOESN'T IT FALL?</Label>
      <Label color={"#ffd23f"} opacity={L(BREAK.start + 0.1, T_WITHOUT - 0.05)}>ONE WRONG MOVE</Label>
      <Label color={RED} opacity={L(T_WITHOUT, BREAK.end + 0.3)}>NO SENSORS</Label>
      <Label color={MINT} opacity={L(T_INVIS, LIGHT.end + 0.3)}>LIGHT COMES BACK</Label>
      <Label color={RED} opacity={L(T_NOTHING, T_REV + 0.7)}>NO LIGHT BACK</Label>
      <Label color={CREAM} opacity={L(TWIST.start, T_SWALLOWS)}>BLACK RUG</Label>
      <Label color={RED} opacity={L(T_SWALLOWS + 0.05, CLIMAX.start + 0.4)}>NO LIGHT BACK</Label>
      <Label color={RED} opacity={L(T_CLIFF, CLIMAX.end + 0.3)}>WHAT IT SENSES</Label>
      <Label color={MINT} opacity={L(T_MISSING - 0.1, END - 0.4)}>NO LIGHT = STOP</Label>
      <div
        style={{
          position: "absolute", left: 30, top: 1640, fontFamily: FONT, fontWeight: 700, fontSize: 34, letterSpacing: 3, color: CREAM,
          padding: "6px 16px", borderRadius: 10, background: "rgba(38,14,30,0.85)",
          opacity: 0.7 * interpolate(t, [LIGHT.start, LIGHT.start + 0.4, PAYOFF.start, PAYOFF.start + 0.4], [0, 1, 1, 0], clamp),
        }}
      >
        SIMPLIFIED, LIGHT COLOURED IN
      </div>

      <SeriesTag name="How It Works" n={28} accent={MINT} until={HOOK.end} />
      <Captions lines={timeline.lines} top={1440} accent={MINT} />
      <SeriesOutro name="How It Works" next={29} accent={MINT} />
      <Audio src={staticFile("robot-stairs/narration.wav")} />
      <Audio src={staticFile("robot-stairs/bed.wav")} volume={0.6} />
    </AbsoluteFill>
  );
};
