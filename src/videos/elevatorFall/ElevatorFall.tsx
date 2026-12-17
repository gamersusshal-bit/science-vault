import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, interpolateColors, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, Line } from "../../primitives/Captions";
import { SeriesTag } from "../../primitives/SeriesTag";
import { SeriesOutro } from "../../primitives/SeriesOutro";
import { FONT, useFonts } from "../../primitives/useFonts";
import timelineJson from "../../../videos/elevator-fall/timeline.json";

const timeline = timelineJson as { duration: number; lines: Line[] };
const line = (id: string) => timeline.lines.find((l) => l.id === id)!;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z']/g, "");
const wordStart = (id: string, w: string, nth = 0) => line(id).words.filter((x) => norm(x.text).startsWith(w))[nth].start;

// palette: dark concrete shaft, brushed steel, safety orange (accent), danger red (ghost car), warm cab light
const ORANGE = "#ff6a3d";
const STEEL = "#aab4bf";
const RED = "#ff3b47";
const CREAM = "#fff4e2";
const WARM = "#ffd9a0";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.inOut(Easing.cubic);
const win = (t: number, a: number, b: number, c: number, d: number) => interpolate(t, [a, b, c, d], [0, 1, 1, 0], clamp);
const rnd = (i: number) => {
  const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

const HOOK = line("hook");
const METER = line("meter");
const BREAK = line("break");
const GOV = line("governor");
const TWIST = line("twist");
const CLIMAX = line("climax");
const PAYOFF = line("payoff");
const T_SNAP = wordStart("hook", "snapped");
const T_WHY = wordStart("hook", "why");
const T_FLOORS = wordStart("meter", "floors");
const T_STOP = wordStart("meter", "stop");
const T_NOBRAKE = wordStart("break", "no");
const T_SPEEDING = wordStart("break", "speeding");
const T_GOVW = wordStart("governor", "governor");
const T_SPINS = wordStart("governor", "spins");
const T_TOO = wordStart("governor", "too");
const T_WEIGHTS = wordStart("governor", "weights");
const T_LOCKS = wordStart("twist", "locks");
const T_PULLS = wordStart("twist", "pulls");
const T_CLAMPS = wordStart("twist", "clamps");
const T_BITES = wordStart("climax", "bites");
const T_STOPW = wordStart("climax", "stop");
const T_NOT = wordStart("payoff", "not");
const END = timeline.duration;

// ---------- world (shaft) geometry ----------
const SH_L = 200; // shaft walls
const SH_R = 880;
const RAIL_L = 262;
const RAIL_R = 818;
const CAR_W = 470;
const CAR_H = 500;
const CAR_X = 540 - CAR_W / 2;
const PIT = 5600; // pit floor (world y)
const GOV_X = 760;
const GOV_Y = 170;
const GOV_R = 100;
const ROPE_L = GOV_X - GOV_R; // strand tied to the car
const ROPE_R = GOV_X + GOV_R; // return strand
const FLOOR_GAP = 470;

// car top (world y) over time: fast drop, then slow motion while the mechanism is explained, then the grip
const carTop = (t: number) =>
  interpolate(
    t,
    [0, T_SNAP, T_SNAP + 0.5, HOOK.end, METER.end, T_BITES, T_BITES + 0.9],
    [1300, 1300, 1340, 1850, 3250, 3830, 3900],
    { ...clamp, easing: Easing.inOut(Easing.quad) }
  );

// governor sheave angle: spins with the car until the rope locks
const LOCK = T_LOCKS + 0.1;
const govRate = (t: number) => (t < T_SNAP ? 0 : t < LOCK ? interpolate(t, [T_SNAP, T_SNAP + 1.2, T_TOO, T_WEIGHTS + 0.2], [0, 5, 6, 11], clamp) : 0);
const govAngle = (t: number) => {
  let a = 0;
  for (let s = 0; s < t; s += 1 / 30) a += govRate(s) / 30;
  return a;
};

const Label: React.FC<{ x: number; y: number; color: string; opacity: number; size?: number; children: React.ReactNode }> = ({
  x, y, color, opacity, size = 48, children,
}) => (
  <div
    style={{
      position: "absolute", left: x, top: y, transform: "translate(-50%, -50%)", fontFamily: FONT, fontWeight: 700, fontSize: size,
      letterSpacing: 3, color, opacity, whiteSpace: "nowrap", padding: "8px 24px", borderRadius: 14,
      background: "rgba(12,13,16,0.86)", border: `2px solid ${color}99`, textShadow: "0 2px 10px rgba(0,0,0,0.9)",
    }}
  >
    {children}
  </div>
);

// the elevator car, top-left at (0,0)
const Car: React.FC<{ ghost?: boolean; clampLift: number; grip: number; t: number }> = ({ ghost, clampLift, grip, t }) => {
  const body = ghost ? "rgba(255,59,71,0.28)" : "#5d6670";
  const edge = ghost ? RED : "#2c3238";
  // clamps sit on both sides near the bottom; they rise and close on the rails
  const cy = CAR_H - 70 - clampLift * 46;
  const gapL = interpolate(clampLift, [0, 1], [26, 0]);
  return (
    <g>
      {/* crosshead + hitch */}
      <rect x={-12} y={-46} width={CAR_W + 24} height={30} rx={6} fill={ghost ? "none" : "#3a4148"} stroke={edge} strokeWidth={5} />
      <rect x={CAR_W / 2 - 50} y={-70} width={100} height={30} rx={6} fill={ghost ? "none" : "#2c3238"} stroke={edge} strokeWidth={4} />
      {/* cab */}
      <rect x={0} y={0} width={CAR_W} height={CAR_H} rx={12} fill={body} stroke={edge} strokeWidth={8} />
      {!ghost && (
        <g>
          <rect x={60} y={60} width={CAR_W - 120} height={170} rx={10} fill={WARM} opacity={0.85} />
          <rect x={60} y={60} width={CAR_W - 120} height={170} rx={10} fill="url(#efcab)" />
          <line x1={CAR_W / 2} y1={260} x2={CAR_W / 2} y2={CAR_H - 20} stroke="#2c3238" strokeWidth={5} />
          <rect x={30} y={260} width={CAR_W - 60} height={CAR_H - 280} rx={6} fill="none" stroke="#7d8790" strokeWidth={4} />
          <circle cx={CAR_W - 60} cy={300} r={12} fill={ORANGE} opacity={0.6 + 0.4 * Math.sin(t * 8)} />
        </g>
      )}
      {/* safety linkage bar along the right side, tied to the governor rope */}
      <line x1={ROPE_L - CAR_X} y1={-46} x2={ROPE_L - CAR_X} y2={cy} stroke={ghost ? RED : ORANGE} strokeWidth={8} opacity={ghost ? 0.4 : 0.9} />
      <line x1={-8} y1={cy} x2={CAR_W + 8} y2={cy} stroke={ghost ? RED : ORANGE} strokeWidth={6} opacity={ghost ? 0.3 : 0.7} strokeDasharray="14 10" />
      {/* safety clamps (wedges) */}
      {!ghost &&
        [-1, 1].map((side) => {
          const railX = side < 0 ? RAIL_L - CAR_X + 14 : RAIL_R - CAR_X - 14;
          const x = railX - side * (gapL + 34);
          return (
            <g key={side}>
              <g transform={`translate(${x} ${cy}) scale(${-side} 1)`}>
                <path d="M -24 -52 L 18 -52 L 30 52 L -24 52 Z" fill={interpolateColors(grip, [0, 1], ["#ffc400", "#ff8a3d"])} stroke="#1a1d21" strokeWidth={4} />
                <line x1={-14} y1={-30} x2={14} y2={-30} stroke="#1a1d21" strokeWidth={4} />
              </g>
              {grip > 0.01 &&
                new Array(8).fill(0).map((_, i) => {
                  const a = -Math.PI / 2 + (rnd(i + Math.floor(t * 20)) - 0.5) * 2.2;
                  const r = 30 + rnd(i * 3 + Math.floor(t * 30)) * 90;
                  return (
                    <line key={i} x1={railX} y1={cy} x2={railX + Math.cos(a) * r * -side * 0.6} y2={cy + Math.abs(Math.sin(a)) * r * -1} stroke="#ffe8a0" strokeWidth={4} opacity={grip} />
                  );
                })}
            </g>
          );
        })}
    </g>
  );
};

export const ElevatorFall: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const cTop = carTop(t);
  const vel = (carTop(t + 0.05) - carTop(t - 0.05)) / 0.1;
  const snapped = t >= T_SNAP;
  const snapK = snapped ? Math.min(1, (t - T_SNAP) / 0.9) : 0;

  // ghost car (no safety brake): drops from the real car and crashes into the pit
  const gStart = T_NOBRAKE - 0.1;
  const gu = interpolate(t, [gStart, T_SPEEDING + 0.4], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });
  const ghostOn = win(t, gStart - 0.05, gStart + 0.2, BREAK.end + 0.1, BREAK.end + 0.5);
  const ghostTop = carTop(gStart) + gu * (PIT - CAR_H - 40 - carTop(gStart));
  const crash = t >= T_SPEEDING + 0.4 ? Math.exp(-(t - T_SPEEDING - 0.4) * 4) : 0;

  // governor
  const gAng = govAngle(t);
  const fly = interpolate(t, [T_TOO, T_WEIGHTS + 0.3], [0, 1], { ...clamp, easing: Easing.out(Easing.back(2)) });
  const locked = t >= LOCK;
  const pawl = interpolate(t, [LOCK - 0.15, LOCK + 0.05], [0, 1], clamp);
  // once the rope is locked, the falling car pulls the linkage up
  const clampLift = interpolate(t, [T_PULLS - 0.1, T_CLAMPS + 0.5], [0, 1], { ...clamp, easing: ease });
  const grip = win(t, T_BITES - 0.05, T_BITES + 0.1, T_STOPW + 0.3, T_STOPW + 0.8);
  const scorch = interpolate(t, [T_BITES, T_BITES + 0.9], [0, 1], clamp);
  const ropeDash = locked ? -carTop(LOCK) : -cTop;

  // ---------- camera ----------
  const camT = [0, T_SNAP, HOOK.end, METER.end, BREAK.start + 0.6, BREAK.end, GOV.start + 0.6, T_TOO, GOV.end, TWIST.start + 0.5, T_LOCKS + 0.3, T_PULLS, T_CLAMPS + 0.2, T_BITES, CLIMAX.end, PAYOFF.start + 0.5, END];
  const follow = (tt: number) => carTop(tt) + CAR_H / 2;
  const camY = [follow(0), follow(T_SNAP), follow(HOOK.end), follow(METER.end), 4250, 4250, GOV_Y + 130, GOV_Y + 110, GOV_Y + 110, GOV_Y + 130, 1800, follow(T_PULLS) + 120, follow(T_CLAMPS) + 170, follow(T_BITES) + 160, follow(CLIMAX.end) + 80, follow(PAYOFF.start), follow(END)];
  const camX = [540, 540, 540, 540, 540, 540, GOV_X - 80, GOV_X - 80, GOV_X - 80, GOV_X - 80, 560, 560, 540, 540, 540, 540, 540];
  const camZ = [1.05, 1.05, 1.0, 1.0, 0.44, 0.44, 1.55, 1.7, 1.7, 1.5, 0.5, 1.15, 1.45, 1.45, 1.3, 1.25, 1.05];
  const cy = interpolate(t, camT, camY, { ...clamp, easing: ease });
  const cx = interpolate(t, camT, camX, { ...clamp, easing: ease });
  const z = interpolate(t, camT, camZ, { ...clamp, easing: ease });
  const shake = (snapped && t < T_SNAP + 0.7 ? 12 * Math.exp(-(t - T_SNAP) * 5) : 0) + crash * 16 + grip * 9 + (t > T_FLOORS && t < METER.end ? 3 : 0);
  const shx = Math.sin(frame * 2.3) * shake;
  const shy = Math.cos(frame * 1.9) * shake;
  const cam = `translate(${540 + shx} ${960 + shy}) scale(${z}) translate(${-cx} ${-cy})`;

  const floors = [];
  for (let y = 520, n = 12; y < PIT; y += FLOOR_GAP, n--) floors.push({ y, n });
  const streak = Math.min(1, Math.abs(vel) / 500);

  const L = (a: number, b: number) => win(t, a, a + 0.2, b - 0.2, b);

  return (
    <AbsoluteFill style={{ background: "#0d0f12" }}>
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <linearGradient id="efcab" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff6e0" stopOpacity={0.6} />
            <stop offset="1" stopColor="#c98a4a" stopOpacity={0.2} />
          </linearGradient>
          <linearGradient id="efwall" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#20252b" />
            <stop offset="0.5" stopColor="#323941" />
            <stop offset="1" stopColor="#1b1f24" />
          </linearGradient>
          <filter id="efglow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="7" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <g transform={cam}>
          {/* building cross-section around the shaft */}
          <rect x={-3000} y={-600} width={7000} height={PIT + 2000} fill="#14171b" />
          <rect x={SH_L} y={-200} width={SH_R - SH_L} height={PIT + 200} fill="url(#efwall)" />
          {/* drifting dust in the shaft light */}
          {new Array(30).fill(0).map((_, i) => (
            <circle key={`d${i}`} cx={SH_L + 40 + rnd(i) * 600 + Math.sin(t * 0.7 + i) * 30} cy={cTop - 500 + ((rnd(i + 3) * 1600 - t * 25 * (0.5 + rnd(i + 8))) % 1600 + 1600) % 1600} r={2 + rnd(i + 5) * 3} fill={WARM} opacity={0.25} />
          ))}
          {/* machine room */}
          <rect x={SH_L - 40} y={-200} width={SH_R - SH_L + 80} height={360} fill="#1f242a" stroke="#3a4148" strokeWidth={6} />
          {/* floors: slabs + landing doors + painted numbers */}
          {floors.map((f) => (
            <g key={f.y}>
              <rect x={-3000} y={f.y} width={SH_L + 3000} height={36} fill="#30363d" />
              <rect x={SH_R} y={f.y} width={3000} height={36} fill="#30363d" />
              <rect x={SH_L - 26} y={f.y - 330} width={26} height={330} fill="#4b535b" />
              <text x={110} y={f.y - 60} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={96} fill="#d5dde6" opacity={0.85}>
                {f.n}
              </text>
              {[-1, 1].map((sd) => (
                <g key={sd}>
                  <rect x={sd < 0 ? -1400 : SH_R + 260} y={f.y - FLOOR_GAP + 36} width={1140} height={FLOOR_GAP - 36} fill={f.n % 2 ? "#232a33" : "#262d27"} />
                  <circle cx={sd < 0 ? -700 + f.n * 37 : SH_R + 800 - f.n * 29} cy={f.y - FLOOR_GAP + 120} r={150} fill={WARM} opacity={0.12} />
                  <rect x={sd < 0 ? -760 + f.n * 37 : SH_R + 740 - f.n * 29} y={f.y - 190} width={120} height={190} rx={10} fill="#3a2f2a" />
                </g>
              ))}
            </g>
          ))}
          {/* pit + buffer */}
          <rect x={SH_L} y={PIT} width={SH_R - SH_L} height={400} fill="#0f1114" />
          <rect x={500} y={PIT - 110 + crash * 40} width={80} height={110 - crash * 40} fill="#ffc400" stroke="#1a1d21" strokeWidth={4} />
          <rect x={485} y={PIT - 20} width={110} height={20} fill="#1a1d21" />
          {/* guide rails (with scorch marks where the clamps grip) */}
          {[RAIL_L, RAIL_R].map((x) => (
            <g key={x}>
              <rect x={x - 14} y={-150} width={28} height={PIT + 150} fill={STEEL} />
              <rect x={x - 4} y={-150} width={8} height={PIT + 150} fill="#dfe6ec" opacity={0.6} />
              {scorch > 0 && (
                <rect x={x - 14} y={carTop(T_BITES) + CAR_H - 116} width={28} height={(carTop(T_BITES + 0.9) - carTop(T_BITES)) * scorch} fill={ORANGE} opacity={0.4 + 0.5 * grip} filter="url(#efglow)" />
              )}
            </g>
          ))}
          {/* speed streaks while falling fast */}
          {streak > 0.05 &&
            new Array(10).fill(0).map((_, i) => (
              <line key={i} x1={SH_L + 30 + rnd(i) * 620} x2={SH_L + 30 + rnd(i) * 620} y1={cTop - 300 + rnd(i + 5) * 1100} y2={cTop - 300 + rnd(i + 5) * 1100 - 260 * streak} stroke="#c8d2dc" strokeWidth={4} opacity={0.35 * streak} />
            ))}
          {/* governor rope loop: governor sheave at the top, tension pulley in the pit */}
          <line x1={ROPE_L} y1={GOV_Y} x2={ROPE_L} y2={cTop - 46} stroke={ORANGE} strokeWidth={7} strokeDasharray="26 14" strokeDashoffset={ropeDash} />
          <line x1={ROPE_L} y1={cTop + 20} x2={ROPE_L} y2={PIT - 60} stroke={ORANGE} strokeWidth={7} strokeDasharray="26 14" strokeDashoffset={ropeDash} opacity={0.8} />
          <line x1={ROPE_R} y1={GOV_Y} x2={ROPE_R} y2={PIT - 60} stroke={ORANGE} strokeWidth={7} strokeDasharray="26 14" strokeDashoffset={-ropeDash} opacity={0.8} />
          <circle cx={GOV_X} cy={PIT - 60} r={GOV_R} fill="none" stroke="#4b535b" strokeWidth={14} />
          {/* governor sheave with flyweights and pawl */}
          <g transform={`translate(${GOV_X} ${GOV_Y})`}>
            <circle r={GOV_R + 14} fill="#2c3238" stroke={STEEL} strokeWidth={10} />
            <g transform={`rotate(${(gAng * 180) / Math.PI})`}>
              {new Array(12).fill(0).map((_, i) => (
                <rect key={i} x={GOV_R + 2} y={-8} width={18} height={16} fill={STEEL} transform={`rotate(${i * 30})`} />
              ))}
              <line x1={-GOV_R} y1={0} x2={GOV_R} y2={0} stroke={STEEL} strokeWidth={10} />
              <line x1={0} y1={-GOV_R} x2={0} y2={GOV_R} stroke={STEEL} strokeWidth={10} />
              {[0, 180].map((a) => (
                <g key={a} transform={`rotate(${a})`}>
                  <line x1={0} y1={0} x2={34 + fly * 50} y2={-18 - fly * 22} stroke={STEEL} strokeWidth={8} />
                  <circle cx={34 + fly * 50} cy={-18 - fly * 22} r={22} fill={ORANGE} stroke="#1a1d21" strokeWidth={4} filter={fly > 0.5 ? "url(#efglow)" : undefined} />
                </g>
              ))}
              <circle r={18} fill="#1a1d21" stroke={STEEL} strokeWidth={5} />
            </g>
            {/* pawl (latch) that drops into the sheave when the weights fly out */}
            <g transform={`rotate(${interpolate(pawl, [0, 1], [-35, 0])} ${GOV_R + 70} ${-GOV_R - 50})`}>
              <path d={`M ${GOV_R + 70} ${-GOV_R - 50} L ${GOV_R + 8} ${-GOV_R + 10} L ${GOV_R + 30} ${-GOV_R + 22} L ${GOV_R + 86} ${-GOV_R - 36} Z`} fill={pawl > 0.9 ? ORANGE : "#6b747d"} stroke="#1a1d21" strokeWidth={4} />
              <circle cx={GOV_R + 70} cy={-GOV_R - 50} r={10} fill="#1a1d21" />
            </g>
          </g>
          {/* hoist cables: intact before the snap, then whip away */}
          {new Array(6).fill(0).map((_, i) => {
            const x = CAR_X + 140 + i * 38;
            const breakY = cTop - 330 - rnd(i) * 140;
            if (!snapped)
              return <line key={i} x1={x} y1={-200} x2={x} y2={cTop - 60} stroke="#cfd6dd" strokeWidth={9} />;
            const up = snapK * snapK * 2400;
            const sway = Math.sin(t * 9 + i) * 40 * (1 - snapK);
            return (
              <g key={i} opacity={1 - interpolate(t, [T_SNAP + 1.2, T_SNAP + 2.2], [0, 1], clamp)}>
                <path d={`M ${x} -200 L ${x + sway} ${breakY - up}`} stroke="#cfd6dd" strokeWidth={9} />
                <path d={`M ${x} ${cTop - 60} Q ${x + (i % 2 ? 80 : -80) * snapK} ${cTop - 200} ${x + sway * 2 + (i % 2 ? 140 : -140) * snapK} ${cTop - 60 - 260 * (1 - snapK)}`} stroke="#cfd6dd" strokeWidth={9} fill="none" />
              </g>
            );
          })}
          {/* snap sparks */}
          {snapped && t < T_SNAP + 0.8 &&
            new Array(18).fill(0).map((_, i) => {
              const k = (t - T_SNAP) / 0.8;
              const a = rnd(i) * Math.PI * 2;
              const x = CAR_X + 140 + (i % 6) * 38 + Math.cos(a) * k * 260;
              const y = cTop - 380 + Math.sin(a) * k * 200 + k * k * 200;
              return <circle key={i} cx={x} cy={y} r={7} fill="#fff1b0" opacity={1 - k} filter="url(#efglow)" />;
            })}
          {/* ghost car: what happens with no safety brake */}
          {ghostOn > 0.01 && (
            <g transform={`translate(${CAR_X} ${ghostTop})`} opacity={ghostOn}>
              <Car ghost clampLift={0} grip={0} t={t} />
            </g>
          )}
          {crash > 0.02 && <circle cx={540} cy={PIT - 60} r={600 * (1 - crash) + 100} fill={RED} opacity={crash * 0.5} filter="url(#efglow)" />}
          {/* the real car */}
          <g transform={`translate(${CAR_X} ${cTop})`}>
            <Car clampLift={clampLift} grip={grip} t={t} />
          </g>
          {/* hitch of the governor rope on the car */}
          <circle cx={ROPE_L} cy={cTop - 46} r={14} fill={ORANGE} stroke="#1a1d21" strokeWidth={4} />
        </g>
        <rect x={0} y={0} width={1080} height={1920} fill={RED} opacity={crash * 0.18} />
        <rect x={0} y={0} width={1080} height={1920} fill="#fff1d0" opacity={(t >= T_BITES ? Math.exp(-(t - T_BITES) * 5) : 0) * 0.3} />
      </svg>

      {/* ---------- labels (screen space, one at a time) ---------- */}
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, transform: `translate(${shx}px, ${shy}px)` }}>
        <Label x={540} y={300} color={CREAM} size={52} opacity={win(t, T_WHY - 0.3, T_WHY, HOOK.end, HOOK.end + 0.3)}>WHY ISN'T IT FALLING?</Label>
        <Label x={540} y={300} color={ORANGE} opacity={L(T_STOP - 0.3, METER.end + 0.3)}>STOP BEFORE THE PIT</Label>
        <Label x={540} y={300} color={RED} opacity={L(T_NOBRAKE, BREAK.end + 0.3)}>NO SAFETY BRAKE</Label>
        <Label x={540} y={300} color={STEEL} opacity={L(T_GOVW, T_TOO - 0.05)}>GOVERNOR</Label>
        <Label x={540} y={300} color={ORANGE} opacity={L(T_TOO, GOV.end + 0.3)}>TOO FAST: WEIGHTS OUT</Label>
        <Label x={540} y={300} color={ORANGE} opacity={L(T_LOCKS, T_PULLS)}>ROPE LOCKS</Label>
        <Label x={540} y={300} color={"#ffc400"} opacity={L(T_PULLS + 0.1, T_BITES)}>CLAMPS RISE</Label>
        <Label x={540} y={300} color={CREAM} size={52} opacity={L(T_STOPW, PAYOFF.start + 0.1)}>STOPPED</Label>
        <Label x={540} y={300} color={ORANGE} opacity={L(T_NOT - 0.6, END - 1.9)}>RAILS, NOT CABLES</Label>
        <div
          style={{
            position: "absolute", left: 30, top: 1630, fontFamily: FONT, fontWeight: 700, fontSize: 34, letterSpacing: 3, color: CREAM, padding: "6px 16px", borderRadius: 10, background: "rgba(12,13,16,0.85)",
            opacity: 0.65 * interpolate(t, [0.3, 0.8, END - 2, END - 1.6], [0, 1, 1, 0], clamp),
          }}
        >
          {t < METER.end ? "SIMULATION" : "SIMULATION, SLOW MOTION"}
        </div>
      </div>

      <SeriesTag name="How It Works" n={27} accent={ORANGE} until={HOOK.end} />
      <Captions lines={timeline.lines} top={1440} accent={ORANGE} />
      <SeriesOutro name="How It Works" next={28} accent={ORANGE} />
      <Audio src={staticFile("elevator-fall/narration.wav")} />
      <Audio src={staticFile("elevator-fall/bed.wav")} volume={0.6} />
    </AbsoluteFill>
  );
};
