import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, interpolateColors, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, Line } from "../../primitives/Captions";
import { SeriesTag } from "../../primitives/SeriesTag";
import { SeriesOutro } from "../../primitives/SeriesOutro";
import { FONT, useFonts } from "../../primitives/useFonts";
import timelineJson from "../../../videos/bird-wire/timeline.json";

const timeline = timelineJson as { duration: number; lines: Line[] };
const line = (id: string) => timeline.lines.find((l) => l.id === id)!;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z']/g, "");
const wordStart = (id: string, w: string, nth = 0) => line(id).words.filter((x) => norm(x.text).startsWith(w))[nth].start;

// palette: golden-hour sky, slate wires, electric cyan (this wire), warning amber (next wire)
const CYAN = "#5ee6ff";
const AMBER = "#ffc23d";
const CREAM = "#fff6e6";
const BIRD = "#5b4636";
const BELLY = "#e9c9a0";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.inOut(Easing.cubic);
const win = (t: number, a: number, b: number, c: number, d: number) => interpolate(t, [a, b, c, d], [0, 1, 1, 0], clamp);
const rnd = (i: number) => {
  const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

const HOOK = line("hook");
const METER = line("meter");
const PUSH = line("push");
const SAME = line("same");
const TWIST = line("twist");
const CLIMAX = line("climax");
const PAYOFF = line("payoff");
const T_LIVE = wordStart("hook", "live");
const T_WHY = wordStart("hook", "why");
const T_WING = wordStart("meter", "wingtip");
const T_TOUCH = wordStart("meter", "touches");
const T_FLOWS = wordStart("push", "flows");
const T_DIFF = wordStart("push", "difference");
const T_FEET = wordStart("same", "feet");
const T_SAMEV = wordStart("same", "same", 1);
const T_NO = wordStart("same", "no");
const T_DANGER = wordStart("twist", "danger");
const T_NEXT = wordStart("twist", "next");
const T_DIFFV = wordStart("twist", "different");
const T_BRIDGE = wordStart("climax", "bridge");
const T_RUSH = wordStart("climax", "rushes");
const T_ONE = wordStart("payoff", "one");
const T_TWO = wordStart("payoff", "two");
const END = timeline.duration;

// ---------- world geometry ----------
// wires are quadratic curves from x=-300 to x=1380 with sag; A = the bird's wire, B = the next wire (above)
const wireY = (base: number, x: number) => {
  const u = (x + 300) / 1680;
  return (1 - u) * (1 - u) * base + 2 * (1 - u) * u * (base + 90) + u * u * base;
};
const A0 = 955; // ends of wire A; middle sits ~1000
const B0 = 725; // ends of wire B; middle sits ~770
const BX = 540; // bird x
const BY = wireY(A0, BX); // bird's feet
const GROUND = 1600;

const wirePath = (base: number) => `M -300 ${base} Q 540 ${base + 180} 1380 ${base}`;

const Label: React.FC<{ x: number; y: number; color: string; opacity: number; size?: number; children: React.ReactNode }> = ({
  x, y, color, opacity, size = 46, children,
}) => (
  <div
    style={{
      position: "absolute", left: x, top: y, transform: "translate(-50%, -50%)", fontFamily: FONT, fontWeight: 700, fontSize: size,
      letterSpacing: 3, color, opacity, whiteSpace: "nowrap", padding: "8px 24px", borderRadius: 14,
      background: "rgba(14,16,34,0.84)", border: `2px solid ${color}99`, textShadow: "0 2px 10px rgba(0,0,0,0.9)",
    }}
  >
    {children}
  </div>
);

// a small perching bird, feet at (0,0). wing = 0 folded, 1 stretched up to the next wire
const Bird: React.FC<{ wing: number; t: number; flap: number; ghost?: boolean; glow?: number }> = ({ wing, t, flap, ghost, glow = 0 }) => {
  const head = Math.sin(t * 3.1) * 4 + (Math.sin(t * 1.3) > 0.85 ? 6 : 0);
  const tipX = interpolate(wing, [0, 1], [-60, -10]);
  const tipY = interpolate(wing, [0, 1], [-70, -(BY - wireY(B0, BX - 10)) + 6]);
  const flapY = Math.sin(flap * 30) * 40 * (flap > 0 ? 1 : 0);
  const wingPath = `M 20 -100 Q ${tipX - 50} ${(tipY + flapY) * 0.55 - 40} ${tipX} ${tipY + flapY} Q ${tipX + 40} ${(tipY + flapY) * 0.5 - 10} 30 -60 Z`;
  if (ghost) {
    return (
      <g>
        <path d={wingPath} fill={`rgba(255,194,61,${0.3 + glow * 0.4})`} stroke={AMBER} strokeWidth={9} strokeDasharray="18 10" />
      </g>
    );
  }
  return (
    <g>
      {/* tail */}
      <path d="M -50 -70 L -150 -30 L -140 -58 L -60 -95 Z" fill={BIRD} />
      {/* legs */}
      <path d="M -14 -30 L -18 0 M 16 -30 L 20 0" stroke="#3a2a1e" strokeWidth={7} strokeLinecap="round" />
      <path d="M -30 2 L -4 2 M 6 2 L 32 2" stroke="#3a2a1e" strokeWidth={6} strokeLinecap="round" />
      {/* body */}
      <ellipse cx={0} cy={-75} rx={74} ry={52} fill={BIRD} transform="rotate(-12 0 -75)" />
      <ellipse cx={18} cy={-60} rx={48} ry={32} fill={BELLY} transform="rotate(-12 18 -60)" />
      {/* head */}
      <g transform={`rotate(${head} 56 -128)`}>
        <circle cx={56} cy={-128} r={36} fill={BIRD} />
        <circle cx={70} cy={-134} r={7} fill="#111" />
        <circle cx={72} cy={-136} r={2.5} fill="#fff" />
        <path d="M 88 -130 L 116 -122 L 88 -116 Z" fill="#f0a33a" />
      </g>
      {/* wing */}
      <path d={wingPath} fill="#47362a" stroke="#2e2219" strokeWidth={4} />
      {glow > 0 && <ellipse cx={0} cy={-75} rx={90} ry={70} fill={CYAN} opacity={glow * 0.25} />}
    </g>
  );
};

export const BirdWire: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  // ---------- camera ----------
  const camT = [0, HOOK.end, T_WING, METER.end, PUSH.start + 0.5, PUSH.end, T_FEET + 0.3, SAME.end, TWIST.start + 0.6, T_BRIDGE, CLIMAX.end, PAYOFF.start + 0.8, END];
  const camX = [540, 540, 530, 530, 540, 540, BX, BX, 540, 540, 540, 540, 540];
  const camY = [930, 930, 880, 880, 1150, 1150, BY - 30, BY - 30, 880, 880, 900, 930, 930];
  const camZ = [1.0, 1.05, 1.6, 1.55, 0.92, 0.95, 2.4, 2.3, 1.45, 1.55, 1.5, 1.0, 1.0];
  const cx = interpolate(t, camT, camX, { ...clamp, easing: ease });
  const cy = interpolate(t, camT, camY, { ...clamp, easing: ease });
  const z = interpolate(t, camT, camZ, { ...clamp, easing: ease });
  const hitAmp = (t >= T_RUSH ? 14 * Math.exp(-(t - T_RUSH) * 3.5) : 0) + (t >= T_LIVE && t < T_LIVE + 0.6 ? 5 * Math.exp(-(t - T_LIVE) * 6) : 0);
  const shx = Math.sin(frame * 2.3) * hitAmp;
  const shy = Math.cos(frame * 1.9) * hitAmp;
  const cam = `translate(${540 + shx} ${960 + shy}) scale(${z}) translate(${-cx} ${-cy})`;

  // ---------- "voltage view": sky dims to an electric night while the physics is shown ----------
  const vv = win(t, PUSH.start - 0.1, PUSH.start + 0.5, CLIMAX.end, PAYOFF.start + 0.6);
  const skyTop = interpolateColors(vv, [0, 1], ["#3c5fa8", "#070b1f"]);
  const skyMid = interpolateColors(vv, [0, 1], ["#f2a46a", "#101a3c"]);
  const skyLow = interpolateColors(vv, [0, 1], ["#ffd89a", "#16244a"]);

  // ---------- bird: flies in and lands on "live" ----------
  const takeoff = interpolate(t, [END - 1.1, END], [1, 0], { ...clamp, easing: Easing.in(Easing.cubic) });
  const land = Math.min(interpolate(t, [0, T_LIVE], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) }), takeoff);
  const birdX = BX + (1 - land) * 520;
  const birdY = BY - (1 - land) * 380 + Math.sin(land * Math.PI) * -40;
  const flap = t < T_LIVE || t > END - 1.1 ? t : 0;
  // wing: peeks out on "wingtip", eases back; real wing stays folded during the climax (the ghost wing bridges)
  const wing =
    interpolate(t, [T_WING - 0.1, T_WING + 0.3, METER.end - 0.3], [0, 0.35, 0.8], clamp) * win(t, T_WING - 0.1, T_WING + 0.3, METER.end - 0.2, METER.end + 0.2) +
    0.35 * win(t, T_NEXT, T_NEXT + 0.5, T_BRIDGE - 0.1, T_BRIDGE + 0.2);
  const ghost = interpolate(t, [T_BRIDGE, T_RUSH], [0.35, 1], { ...clamp, easing: ease });
  const ghostOn = win(t, T_BRIDGE - 0.1, T_BRIDGE + 0.15, PAYOFF.start, PAYOFF.start + 0.4);
  const zap = win(t, T_RUSH - 0.05, T_RUSH + 0.05, CLIMAX.end, PAYOFF.start + 0.3);
  const flash = t >= T_RUSH ? Math.exp(-(t - T_RUSH) * 5) : 0;

  // ---------- the gap meter ----------
  const meterOn = win(t, T_WING, T_WING + 0.3, METER.end + 0.2, METER.end + 0.6) + win(t, T_NEXT, T_NEXT + 0.3, T_RUSH, T_RUSH + 0.2);
  const tipNowY = BY + interpolate(Math.max(wing, ghostOn * ghost), [0, 1], [-70, -(BY - wireY(B0, BX - 10)) + 6]);
  const gapTop = wireY(B0, BX - 10) + 10;

  // ---------- current dots ----------
  // live shimmer on both wires; "flows": dots run down a ramp from wire A to ground (a difference); "same": dots in the bird stay still
  const shimmer = (base: number, color: string, speed: number, seed: number, o: number) =>
    new Array(16).fill(0).map((_, i) => {
      const u = ((t * speed + i / 16 + rnd(i + seed) * 0.03) % 1 + 1) % 1;
      const x = -300 + u * 1680;
      return <circle key={`${seed}-${i}`} cx={x} cy={wireY(base, x)} r={7} fill={color} opacity={o * (0.5 + 0.5 * Math.sin(t * 6 + i))} />;
    });
  const liveOn = interpolate(t, [T_LIVE - 0.1, T_LIVE + 0.3], [0, 1], clamp);
  const rampOn = win(t, T_FLOWS - 0.2, T_FLOWS + 0.3, PUSH.end + 0.2, SAME.start + 0.5);
  const RX0 = 250, RY0 = wireY(A0, 250), RX1 = 120, RY1 = GROUND;
  const stillOn = win(t, T_SAMEV - 0.2, T_SAMEV + 0.2, SAME.end + 0.1, SAME.end + 0.4);
  const diffOn = win(t, T_DIFFV - 0.2, T_DIFFV + 0.3, T_RUSH, T_RUSH + 0.2);

  // sparks at landing
  const spark = t >= T_LIVE ? Math.exp(-(t - T_LIVE) * 3) : 0;

  const L = (a: number, b: number) => win(t, a, a + 0.2, b - 0.2, b);

  // zap path from wire B down through the ghost wing and body into wire A
  const bTop = wireY(B0, BX - 10);
  const zapPts = [
    [BX - 10, bTop], [BX - 25, bTop + 50], [BX + 5, bTop + 95], [BX - 20, bTop + 140], [BX + 10, BY - 120], [BX - 5, BY - 60], [BX, BY],
  ];
  const zapD = zapPts.map((p, i) => `${i ? "L" : "M"} ${p[0] + (i > 0 && i < zapPts.length - 1 ? Math.sin(frame * 1.7 + i) * 10 : 0)} ${p[1]}`).join(" ");

  return (
    <AbsoluteFill style={{ background: skyTop }}>
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={skyTop} />
            <stop offset="0.6" stopColor={skyMid} />
            <stop offset="1" stopColor={skyLow} />
          </linearGradient>
          <radialGradient id="sun" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#fff3c4" stopOpacity={1} />
            <stop offset="1" stopColor="#ffb860" stopOpacity={0} />
          </radialGradient>
          <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="7" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <rect x={0} y={0} width={1080} height={1920} fill="url(#sky)" />
        <g transform={cam}>
          {/* sun + clouds (fade in voltage view) */}
          <g opacity={1 - vv}>
            <circle cx={820} cy={1250} r={260} fill="url(#sun)" />
            <circle cx={820} cy={1250} r={90} fill="#fff1c7" />
            {[0, 1, 2].map((i) => (
              <ellipse key={i} cx={((150 + i * 380 + t * 18) % 1500) - 200} cy={420 + i * 120} rx={150} ry={34} fill="#ffe7cf" opacity={0.55} />
            ))}
          </g>
          {/* voltage-view grid */}
          <g opacity={vv * 0.35}>
            {new Array(30).fill(0).map((_, i) => (
              <line key={i} x1={-400} x2={1500} y1={200 + i * 60} y2={200 + i * 60} stroke="#2c4a8a" strokeWidth={2} />
            ))}
          </g>
          {/* ground */}
          <path d={`M -400 ${GROUND} Q 540 ${GROUND - 40} 1500 ${GROUND} L 1500 2600 L -400 2600 Z`} fill={interpolateColors(vv, [0, 1], ["#3f5a2c", "#0b1226"])} />
          <path d={`M -400 ${GROUND} Q 540 ${GROUND - 40} 1500 ${GROUND}`} fill="none" stroke={CYAN} strokeWidth={6} opacity={vv * 0.0 + rampOn * 0.8} filter="url(#glow)" />
          {/* far hills */}
          <path d={`M -400 ${GROUND - 10} Q 100 ${GROUND - 150} 500 ${GROUND - 30} Q 900 ${GROUND - 170} 1500 ${GROUND - 20} L 1500 ${GROUND} L -400 ${GROUND} Z`} fill={interpolateColors(vv, [0, 1], ["#59703a", "#0e1730"])} />
          {/* pole */}
          <rect x={95} y={640} width={46} height={GROUND - 620} fill={interpolateColors(vv, [0, 1], ["#5a4030", "#1c2440"])} />
          <rect x={20} y={680} width={200} height={22} rx={6} fill={interpolateColors(vv, [0, 1], ["#5a4030", "#1c2440"])} />
          <rect x={20} y={900} width={200} height={22} rx={6} fill={interpolateColors(vv, [0, 1], ["#5a4030", "#1c2440"])} />
          {[0, 1].map((k) => (
            <g key={k}>
              {[0, 1, 2].map((j) => (
                <ellipse key={j} cx={180} cy={(k ? 900 : 680) - 8 - j * 14} rx={20 - j * 3} ry={6} fill="#cfe7ee" opacity={0.9} />
              ))}
            </g>
          ))}
          {/* wires */}
          <path d={wirePath(B0)} fill="none" stroke="#1c1f29" strokeWidth={12} />
          <path d={wirePath(A0)} fill="none" stroke="#1c1f29" strokeWidth={12} />
          <path d={wirePath(B0)} fill="none" stroke={AMBER} strokeWidth={6} opacity={liveOn * (0.25 + 0.55 * diffOn + 0.2 * vv)} filter="url(#glow)" />
          <path d={wirePath(A0)} fill="none" stroke={CYAN} strokeWidth={6} opacity={liveOn * (0.3 + 0.3 * vv)} filter="url(#glow)" />
          <g filter="url(#glow)">
            {shimmer(A0, CYAN, 0.35, 1, liveOn)}
            {shimmer(B0, AMBER, -0.28, 50, liveOn * (0.5 + 0.5 * diffOn))}
          </g>
          {/* landing sparks */}
          {spark > 0.02 &&
            new Array(14).fill(0).map((_, i) => {
              const ang = -Math.PI * (0.1 + 0.8 * rnd(i));
              const r = (1 - spark) * (80 + rnd(i + 9) * 120);
              return <circle key={i} cx={BX + Math.cos(ang) * r + (i % 2 ? 160 : -160) * (1 - spark)} cy={BY + Math.sin(ang) * r * 0.6} r={6} fill="#e9fbff" opacity={spark} filter="url(#glow)" />;
            })}
          {/* the ramp: a path from wire A down to the ground lets current flow */}
          {rampOn > 0.01 && (
            <g opacity={rampOn}>
              <path d={`M ${RX0} ${RY0} L ${RX1 + 40} ${RY1}`} stroke={CYAN} strokeWidth={10} strokeDasharray="22 14" fill="none" filter="url(#glow)" />
              {new Array(9).fill(0).map((_, i) => {
                const a = (t * 0.9 + i / 9) % 1;
                return <circle key={i} cx={RX0 + (RX1 + 40 - RX0) * a} cy={RY0 + (RY1 - RY0) * a} r={12} fill="#e9fbff" filter="url(#glow)" />;
              })}
              <path d={`M ${RX0 + 70} ${RY0 + 40} L ${RX0 + 70} ${RY1 - 30}`} stroke={CREAM} strokeWidth={6} opacity={0.0} />
            </g>
          )}
          {/* gap meter between wingtip and wire B */}
          {meterOn > 0.01 && (
            <g opacity={Math.min(1, meterOn)}>
              <line x1={BX + 70} x2={BX + 70} y1={gapTop} y2={tipNowY} stroke={AMBER} strokeWidth={6} strokeDasharray="12 10" />
              <line x1={BX + 50} x2={BX + 90} y1={gapTop} y2={gapTop} stroke={AMBER} strokeWidth={6} />
              <line x1={BX + 50} x2={BX + 90} y1={tipNowY} y2={tipNowY} stroke={AMBER} strokeWidth={6} />
            </g>
          )}
          {/* the bird */}
          <g transform={`translate(${birdX} ${birdY})`}>
            {ghostOn > 0.01 && (
              <g opacity={ghostOn}>
                <Bird wing={ghost} t={t} flap={0} ghost glow={zap} />
              </g>
            )}
            <Bird wing={wing} t={t} flap={flap} glow={zap * 0.0} />
            {/* "same voltage": charges sit still inside the body, both feet the same colour */}
            {stillOn > 0.01 && (
              <g opacity={stillOn}>
                {new Array(10).fill(0).map((_, i) => (
                  <circle key={i} cx={-50 + (i % 5) * 25} cy={-95 + Math.floor(i / 5) * 35} r={8} fill={CYAN} opacity={0.85} />
                ))}
                <circle cx={-17} cy={2} r={16} fill="none" stroke={CYAN} strokeWidth={5} />
                <circle cx={19} cy={2} r={16} fill="none" stroke={CYAN} strokeWidth={5} />
              </g>
            )}
          </g>
          {/* climax: current rushes through the ghost bridge */}
          {zap > 0.01 && (
            <g opacity={zap}>
              <path d={zapD} stroke="#fffbe8" strokeWidth={10} fill="none" filter="url(#glow)" />
              <path d={zapD} stroke={AMBER} strokeWidth={22} fill="none" opacity={0.35} />
              {new Array(10).fill(0).map((_, i) => {
                const a = (t * 2.2 + i / 10) % 1;
                const k = a * (zapPts.length - 1);
                const j = Math.floor(k);
                const f = k - j;
                const p = zapPts[j];
                const q = zapPts[Math.min(j + 1, zapPts.length - 1)];
                return <circle key={i} cx={p[0] + (q[0] - p[0]) * f} cy={p[1] + (q[1] - p[1]) * f} r={11} fill="#fff" filter="url(#glow)" />;
              })}
            </g>
          )}
        </g>
        <rect x={0} y={0} width={1080} height={1920} fill="#fff8e0" opacity={flash * 0.3} />
      </svg>

      {/* ---------- labels (screen space, one at a time) ---------- */}
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, transform: `translate(${shx}px, ${shy}px)` }}>
        <Label x={540} y={300} color={CREAM} size={56} opacity={win(t, T_WHY - 0.3, T_WHY, HOOK.end, HOOK.end + 0.3)}>WHY NO ZAP?</Label>
        <Label x={540} y={300} color={AMBER} opacity={L(T_TOUCH - 0.1, METER.end + 0.2)}>NEVER CLOSE THE GAP</Label>
        <Label x={540} y={300} color={CYAN} opacity={L(T_DIFF - 0.1, PUSH.end + 0.2)}>A DIFFERENCE MAKES FLOW</Label>
        <Label x={540} y={300} color={CYAN} size={50} opacity={L(T_SAMEV - 0.1, SAME.end + 0.1)}>SAME VOLTAGE</Label>
        <Label x={540} y={300} color={AMBER} opacity={L(T_DIFFV - 0.1, T_BRIDGE)}>DIFFERENT VOLTAGE</Label>
        <Label x={540} y={300} color={CREAM} size={52} opacity={L(T_RUSH, PAYOFF.start + 0.1)}>A CIRCUIT</Label>
        <Label x={540} y={300} color={CYAN} size={48} opacity={L(T_ONE, T_TWO)}>ONE WIRE: A PERCH</Label>
        <Label x={540} y={300} color={AMBER} size={48} opacity={L(T_TWO, END - 1.9)}>TWO WIRES: A CIRCUIT</Label>
        <div
          style={{
            position: "absolute", left: 40, top: 1640, fontFamily: FONT, fontWeight: 700, fontSize: 34, letterSpacing: 3, color: CREAM,
            opacity: 0.6 * Math.max(win(t, PUSH.start, PUSH.start + 0.4, T_BRIDGE - 0.1, T_BRIDGE + 0.1), 0),
          }}
        >
          SIMPLIFIED
        </div>
        <div
          style={{
            position: "absolute", left: 40, top: 1640, fontFamily: FONT, fontWeight: 700, fontSize: 34, letterSpacing: 3, color: AMBER,
            opacity: 0.85 * ghostOn,
          }}
        >
          SIMULATION
        </div>
      </div>

      <SeriesTag name="Why It Happens" n={24} accent={CYAN} until={HOOK.end} />
      <Captions lines={timeline.lines} top={1440} accent={CYAN} />
      <SeriesOutro name="Why It Happens" next={25} accent={CYAN} />
      <Audio src={staticFile("bird-wire/narration.wav")} />
      <Audio src={staticFile("bird-wire/bed.wav")} volume={0.6} />
    </AbsoluteFill>
  );
};
