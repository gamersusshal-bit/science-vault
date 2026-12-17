import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, interpolateColors, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, Line } from "../../primitives/Captions";
import { SeriesTag } from "../../primitives/SeriesTag";
import { SeriesOutro } from "../../primitives/SeriesOutro";
import { FONT, useFonts } from "../../primitives/useFonts";
import timelineJson from "../../../videos/frozen-frog/timeline.json";

const timeline = timelineJson as { duration: number; lines: Line[] };
const line = (id: string) => timeline.lines.find((l) => l.id === id)!;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z']/g, "");
const wordStart = (id: string, w: string, nth = 0) => line(id).words.filter((x) => norm(x.text).startsWith(w))[nth].start;

// palette: winter night forest floor, frost blue-white, sugar gold (accent), heart red
const GOLD = "#ffd23f";
const FROST = "#d8f1ff";
const ICE = "#9fd8ff";
const CREAM = "#fff7e8";
const RED = "#ff4d5e";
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
const SUGAR = line("sugar");
const TWIST = line("twist");
const CLIMAX = line("climax");
const PAYOFF = line("payoff");
const T_FROZE = wordStart("hook", "froze");
const T_HOW = wordStart("hook", "how");
const T_NOHB = wordStart("meter", "heartbeat");
const T_BREATH = wordStart("meter", "breath");
const T_WAITS = wordStart("meter", "waits");
const T_SPRING1 = wordStart("meter", "spring");
const T_PULLS = wordStart("break", "pulls");
const T_PLAIN = wordStart("break", "plain");
const T_SHRIVEL = wordStart("break", "shrivel");
const T_LIVER = wordStart("sugar", "liver");
const T_FLOODS = wordStart("sugar", "floods");
const T_TRICK = wordStart("twist", "trick");
const T_HOLDS = wordStart("twist", "holds");
const T_ICE2 = wordStart("twist", "ice");
const T_SPRING2 = wordStart("climax", "spring");
const T_THAWS = wordStart("climax", "thaws");
const T_HEART = wordStart("climax", "heart");
const T_HOPS = wordStart("payoff", "hops");
const END = timeline.duration;

// ---------- world geometry ----------
const FX = 540; // frog centre
const FY = 1010;
const GROUND = 1150;
// season arc in the sky: sun travels from the winter end (left) to the spring end (right)
const ARC_L = { x: 170, y: 690 };
const ARC_R = { x: 910, y: 690 };
const ARC_TOP = 470;
const arcPt = (u: number) => {
  const x = ARC_L.x + (ARC_R.x - ARC_L.x) * u;
  const y = (1 - u) * (1 - u) * ARC_L.y + 2 * (1 - u) * u * (ARC_TOP - 120) + u * u * ARC_R.y;
  return { x, y };
};

const Label: React.FC<{ x: number; y: number; color: string; opacity: number; size?: number; children: React.ReactNode }> = ({
  x, y, color, opacity, size = 48, children,
}) => (
  <div
    style={{
      position: "absolute", left: x, top: y, transform: "translate(-50%, -50%)", fontFamily: FONT, fontWeight: 700, fontSize: size,
      letterSpacing: 3, color, opacity, whiteSpace: "nowrap", padding: "8px 24px", borderRadius: 14,
      background: "rgba(8,14,34,0.84)", border: `2px solid ${color}99`, textShadow: "0 2px 10px rgba(0,0,0,0.9)",
    }}
  >
    {children}
  </div>
);

// a sitting wood frog, front view, centred at (0,0)
const FrogShape: React.FC<{ body: string; belly: string; dark: string; eye: string; pupil: string; stroke?: string }> = ({ body, belly, dark, eye, pupil, stroke = "none" }) => (
  <g stroke={stroke} strokeWidth={stroke === "none" ? 0 : 3}>
    <ellipse cx={-165} cy={70} rx={115} ry={68} fill={body} />
    <ellipse cx={165} cy={70} rx={115} ry={68} fill={body} />
    <ellipse cx={-235} cy={128} rx={70} ry={22} fill={dark} />
    <ellipse cx={235} cy={128} rx={70} ry={22} fill={dark} />
    <ellipse cx={0} cy={10} rx={185} ry={150} fill={body} />
    <ellipse cx={0} cy={55} rx={120} ry={95} fill={belly} />
    <path d="M -95 60 Q -115 120 -110 150 L -70 150 Q -78 110 -60 70 Z" fill={body} />
    <path d="M 95 60 Q 115 120 110 150 L 70 150 Q 78 110 60 70 Z" fill={body} />
    <ellipse cx={-92} cy={152} rx={42} ry={14} fill={dark} />
    <ellipse cx={92} cy={152} rx={42} ry={14} fill={dark} />
    <ellipse cx={0} cy={-115} rx={155} ry={100} fill={body} />
    <path d="M -175 -140 Q -110 -120 -40 -150 L -40 -120 Q -110 -95 -170 -110 Z" fill={dark} />
    <path d="M 175 -140 Q 110 -120 40 -150 L 40 -120 Q 110 -95 170 -110 Z" fill={dark} />
    <circle cx={-90} cy={-185} r={44} fill={body} />
    <circle cx={90} cy={-185} r={44} fill={body} />
    <circle cx={-90} cy={-188} r={30} fill={eye} />
    <circle cx={90} cy={-188} r={30} fill={eye} />
    <ellipse cx={-90} cy={-188} rx={16} ry={11} fill={pupil} />
    <ellipse cx={90} cy={-188} rx={16} ry={11} fill={pupil} />
    <path d="M -95 -70 Q 0 -45 95 -70" fill="none" stroke={dark} strokeWidth={6} strokeLinecap="round" />
  </g>
);

// one cell in the microscope view
const Cell: React.FC<{ x: number; y: number; r: number; s: number; wrinkle: number; gold: number; grey: number; seed: number; t: number }> = ({
  x, y, r, s, wrinkle, gold, grey, seed, t,
}) => {
  const pts = new Array(14).fill(0).map((_, i) => {
    const a = (i / 14) * Math.PI * 2;
    const rr = r * s * (1 + 0.05 * Math.sin(a * 3 + seed) + wrinkle * 0.16 * Math.sin(a * 7 + seed * 2 + t * 0.5));
    return [x + Math.cos(a) * rr, y + Math.sin(a) * rr];
  });
  const d = pts.map((p, i) => `${i ? "L" : "M"} ${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" ") + " Z";
  const fill = interpolateColors(grey, [0, 1], [interpolateColors(gold, [0, 1], ["#e88aa0", "#f3b45e"]), "#7c7480"]);
  return (
    <g>
      <path d={d} fill={fill} stroke={interpolateColors(grey, [0, 1], ["#ffd0dc", "#9b95a0"])} strokeWidth={8} strokeLinejoin="round" opacity={0.95} />
      <circle cx={x + r * s * 0.18} cy={y - r * s * 0.12} r={r * s * 0.26} fill={interpolateColors(grey, [0, 1], ["#a3426a", "#58505c"])} opacity={0.8} />
    </g>
  );
};

// an ice crystal (six-armed star)
const Crystal: React.FC<{ x: number; y: number; size: number; rot: number; o?: number }> = ({ x, y, size, rot, o = 1 }) =>
  size < 1 ? null : (
    <g transform={`translate(${x} ${y}) rotate(${rot})`} opacity={o}>
      {[0, 1, 2, 3, 4, 5].map((k) => (
        <g key={k} transform={`rotate(${k * 60})`}>
          <line x1={0} y1={0} x2={size} y2={0} stroke={FROST} strokeWidth={Math.max(3, size * 0.1)} strokeLinecap="round" />
          <line x1={size * 0.55} y1={0} x2={size * 0.8} y2={size * 0.22} stroke={FROST} strokeWidth={Math.max(2, size * 0.07)} strokeLinecap="round" />
          <line x1={size * 0.55} y1={0} x2={size * 0.8} y2={-size * 0.22} stroke={FROST} strokeWidth={Math.max(2, size * 0.07)} strokeLinecap="round" />
        </g>
      ))}
      <circle r={size * 0.16} fill="#ffffff" />
    </g>
  );

// cell grid of the microscope view (3 columns x 4 rows), plus the gaps where ice grows
const CELLS = new Array(12).fill(0).map((_, i) => {
  const c = i % 3;
  const r = Math.floor(i / 3);
  return { x: 220 + c * 320 + (r % 2 ? 40 : -40), y: 420 + r * 285, seed: i * 1.7 };
});
const GAPS: { x: number; y: number; rot: number }[] = [];
CELLS.forEach((a, i) =>
  CELLS.forEach((b, j) => {
    if (j > i && Math.hypot(a.x - b.x, a.y - b.y) < 340) GAPS.push({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, rot: rnd(i * 13 + j) * 60 });
  })
);

export const FrozenFrog: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  // ---------- season: winter -> spring (sun on the arc), and back to winter for the loop ----------
  const sunU = interpolate(t, [T_WAITS - 0.3, METER.end + 0.3, T_SPRING2 + 0.3], [0, 0.4, 1], { ...clamp, easing: Easing.inOut(Easing.quad) });
  const loopBack = interpolate(t, [END - 1.3, END - 0.1], [0, 1], { ...clamp, easing: ease });
  const spring = interpolate(t, [T_SPRING2 - 0.2, T_THAWS + 0.4], [0, 1], { ...clamp, easing: ease }) * (1 - loopBack);
  const sunPos = arcPt(sunU * (1 - loopBack));

  // ---------- frog: freezes outside-in on "froze", thaws inside-out on "thaws" ----------
  const freeze = interpolate(t, [0.25, T_FROZE + 0.35], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const thaw = interpolate(t, [T_THAWS - 0.1, T_HEART + 1.0], [0, 1], { ...clamp, easing: Easing.inOut(Easing.quad) });
  const holeOuter = 520 * (1 - freeze); // ice closes in from outside
  const holeInner = 560 * thaw; // thaw grows from the heart
  const frozenOn = freeze > 0 && thaw < 1;
  const hop = t >= T_HOPS ? Math.sin(Math.min(1, (t - T_HOPS) / 0.7) * Math.PI) : 0;
  const frogY = FY - hop * 230;
  const breathe = thaw > 0.5 || t < 0.3 ? 1 + 0.02 * Math.sin(t * 5) : 1;

  // heart
  const heartOn = t >= T_HEART ? 1 : 0;
  const beat = heartOn ? Math.max(0, Math.sin((t - T_HEART) * 2 * Math.PI * 1.4)) ** 6 : 0;
  const heartFlash = t >= T_HEART ? Math.exp(-(t - T_HEART) * 3.5) : 0;

  // ---------- microscope view: circle zoom into the frog's body ----------
  const microIn = interpolate(t, [BREAK.start - 0.15, BREAK.start + 0.45], [0, 1], { ...clamp, easing: ease });
  const microOut = interpolate(t, [TWIST.end + 0.05, CLIMAX.start + 0.35], [0, 1], { ...clamp, easing: ease });
  const micro = microIn * (1 - microOut);
  const microR = micro * 1500;

  // phase A ("break"): ice grows in the gaps, water leaves, plain cells shrivel
  const iceA = interpolate(t, [T_PULLS - 0.2, BREAK.end], [0, 1], clamp) * (1 - interpolate(t, [SUGAR.start - 0.2, SUGAR.start + 0.3], [0, 1], clamp));
  const leakA = interpolate(t, [T_PULLS, T_SHRIVEL + 0.3], [0, 1], clamp) * (1 - interpolate(t, [SUGAR.start - 0.2, SUGAR.start + 0.2], [0, 1], clamp));
  const shrivel = interpolate(t, [T_SHRIVEL - 0.15, T_SHRIVEL + 0.5], [0, 1], { ...clamp, easing: ease }) * (1 - interpolate(t, [SUGAR.start - 0.25, SUGAR.start + 0.35], [0, 1], { ...clamp, easing: ease }));
  // phase B ("sugar"): gold streams in from the liver at the left edge
  const sugarIn = interpolate(t, [T_FLOODS - 0.2, SUGAR.end + 0.2], [0, 1], clamp);
  const gold = interpolate(t, [T_FLOODS, SUGAR.end + 0.3], [0, 1], clamp) * (1 - microOut);
  // phase C ("twist"): ice regrows big outside; water jiggles but stays in
  const iceC = interpolate(t, [T_TRICK, T_ICE2 + 0.4], [0, 1.25], { ...clamp, easing: ease });
  const ice = Math.max(iceA, iceC);
  const bounce = win(t, T_HOLDS - 0.2, T_HOLDS + 0.2, TWIST.end, TWIST.end + 0.3);

  // ---------- camera (macro world) ----------
  const camT = [0, HOOK.end, METER.start + 0.4, METER.end, BREAK.start, CLIMAX.start, CLIMAX.start + 0.6, T_HEART, CLIMAX.end, PAYOFF.start + 0.6, END];
  const camY = [FY - 40, FY - 40, 880, 880, FY, FY, FY - 40, FY - 10, FY - 10, FY - 60, FY - 40];
  const camZ = [1.0, 1.18, 0.95, 0.98, 1.9, 1.9, 1.15, 1.45, 1.4, 1.0, 1.0];
  const cy = interpolate(t, camT, camY, { ...clamp, easing: ease });
  const z = interpolate(t, camT, camZ, { ...clamp, easing: ease });
  const shake = (t >= T_FROZE && t < T_FROZE + 0.6 ? 6 * Math.exp(-(t - T_FROZE) * 6) : 0) + heartFlash * 10;
  const shx = Math.sin(frame * 2.1) * shake;
  const shy = Math.cos(frame * 1.7) * shake;
  const cam = `translate(${540 + shx} ${960 + shy}) scale(${z}) translate(${-FX} ${-cy})`;

  const skyTop = interpolateColors(spring, [0, 1], ["#050a1e", "#2b4c8f"]);
  const skyLow = interpolateColors(spring, [0, 1], ["#16264f", "#f0b27a"]);
  const groundC = interpolateColors(spring, [0, 1], ["#4d6288", "#4a3524"]);
  const snowO = 1 - spring;

  // ECG strip: beating before the freeze, flat while frozen, spikes back on "heart"
  const ecgOn = Math.max(win(t, T_NOHB - 0.2, T_NOHB + 0.2, METER.end, METER.end + 0.3), win(t, T_HEART - 0.4, T_HEART - 0.1, PAYOFF.start + 1.2, PAYOFF.start + 1.6));
  const ecgPts: string[] = [];
  for (let i = 0; i <= 120; i++) {
    const x = 150 + i * 6.3;
    const tt = t - (120 - i) * 0.012;
    const alive = tt >= T_HEART;
    const ph = alive ? ((tt - T_HEART) * 1.4) % 1 : 0;
    const spike = alive ? (ph < 0.06 ? -90 * Math.sin((ph / 0.06) * Math.PI) : ph < 0.12 ? 30 * Math.sin(((ph - 0.06) / 0.06) * Math.PI) : 0) : 0;
    ecgPts.push(`${i ? "L" : "M"} ${x.toFixed(1)} ${(1362 + spike * 0.75).toFixed(1)}`);
  }

  const L = (a: number, b: number) => win(t, a, a + 0.2, b - 0.2, b);

  return (
    <AbsoluteFill style={{ background: skyTop }}>
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <linearGradient id="ffsky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={skyTop} />
            <stop offset="1" stopColor={skyLow} />
          </linearGradient>
          <radialGradient id="ffsun" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#fff4c8" stopOpacity={1} />
            <stop offset="1" stopColor="#ffd23f" stopOpacity={0} />
          </radialGradient>
          <filter id="ffglow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="8" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <mask id="ffice">
            <rect x={-600} y={-600} width={1200} height={1200} fill="white" />
            <circle cx={0} cy={0} r={holeOuter} fill="black" />
            <circle cx={0} cy={10} r={holeInner} fill="black" />
          </mask>
          <clipPath id="ffmicro">
            <circle cx={FX} cy={980} r={microR} />
          </clipPath>
        </defs>
        <rect x={0} y={0} width={1080} height={1920} fill="url(#ffsky)" />
        <g transform={cam}>
          {/* stars, fading in spring */}
          <g opacity={1 - spring}>
            {new Array(40).fill(0).map((_, i) => (
              <circle key={i} cx={rnd(i) * 1300 - 110} cy={rnd(i + 40) * 700 + 60} r={2 + rnd(i + 80) * 2.5} fill="#e8f0ff" opacity={0.4 + 0.4 * Math.sin(t * 2 + i)} />
            ))}
          </g>
          {/* season arc + sun (the meter) */}
          <path d={`M ${ARC_L.x} ${ARC_L.y} Q ${(ARC_L.x + ARC_R.x) / 2} ${ARC_TOP - 120} ${ARC_R.x} ${ARC_R.y}`} fill="none" stroke={GOLD} strokeWidth={5} strokeDasharray="14 14" opacity={0.55} />
          <g transform={`translate(${ARC_L.x} ${ARC_L.y + 50})`}>
            <Crystal x={0} y={0} size={30} rot={t * 10} />
          </g>
          <g transform={`translate(${ARC_R.x} ${ARC_R.y + 50})`}>
            {[0, 1, 2, 3, 4].map((k) => (
              <ellipse key={k} cx={Math.cos((k / 5) * Math.PI * 2) * 18} cy={Math.sin((k / 5) * Math.PI * 2) * 18} rx={14} ry={10} fill="#ff9ec4" transform={`rotate(${k * 72} ${Math.cos((k / 5) * Math.PI * 2) * 18} ${Math.sin((k / 5) * Math.PI * 2) * 18})`} />
            ))}
            <circle r={10} fill={GOLD} />
          </g>
          <circle cx={sunPos.x} cy={sunPos.y} r={120} fill="url(#ffsun)" opacity={0.5 + 0.5 * spring} />
          <circle cx={sunPos.x} cy={sunPos.y} r={44} fill={interpolateColors(spring, [0, 1], ["#e8d9a8", "#fff1b8"])} opacity={0.75 + 0.25 * spring} />
          {/* trees */}
          {[-80, 120, 900, 1120].map((x, i) => (
            <g key={i} opacity={0.9}>
              <rect x={x - 14} y={760} width={28} height={GROUND - 740} fill={interpolateColors(spring, [0, 1], ["#0e1630", "#3b2a1c"])} />
              <path d={`M ${x - 110} ${900} L ${x} ${640 + i * 20} L ${x + 110} ${900} Z`} fill={interpolateColors(spring, [0, 1], ["#13244a", "#2f6b3a"])} />
              <path d={`M ${x - 90} ${820} L ${x} ${600 + i * 20} L ${x + 90} ${820} Z`} fill={interpolateColors(spring, [0, 1], ["#182d58", "#3d8247"])} />
              <path d={`M ${x - 90} ${820} L ${x} ${600 + i * 20} L ${x + 90} ${820} Z`} fill="#ffffff" opacity={snowO * 0.35} />
            </g>
          ))}
          {/* ground: snow in winter, leaf litter + sprouts in spring */}
          <path d={`M -500 ${GROUND} Q 540 ${GROUND - 50} 1600 ${GROUND} L 1600 2600 L -500 2600 Z`} fill={groundC} />
          {new Array(22).fill(0).map((_, i) => (
            <ellipse key={i} cx={-100 + rnd(i + 5) * 1300} cy={GROUND + 30 + rnd(i + 9) * 260} rx={40} ry={16} fill={["#b8743c", "#8a5a2b", "#d19a4a"][i % 3]} opacity={0.25 + 0.75 * spring} transform={`rotate(${rnd(i) * 180} ${-100 + rnd(i + 5) * 1300} ${GROUND + 30 + rnd(i + 9) * 260})`} />
          ))}
          {spring > 0.01 &&
            [180, 300, 780, 880, 980].map((x, i) => (
              <path key={i} d={`M ${x} ${GROUND + 10} Q ${x + 10} ${GROUND - 40 * spring} ${x + 25} ${GROUND - 70 * spring}`} stroke="#6fd36b" strokeWidth={8} fill="none" strokeLinecap="round" />
            ))}
          {/* the frog */}
          <g transform={`translate(${FX} ${frogY}) scale(${breathe})`}>
            <ellipse cx={0} cy={165 + hop * 230} rx={260 * (1 - hop * 0.3)} ry={26} fill="#000" opacity={0.25} />
            <FrogShape body="#a8774a" belly="#ead3ae" dark="#3b2717" eye="#d99a2b" pupil="#120c06" />
            {frozenOn && (
              <g mask="url(#ffice)">
                <FrogShape body="#cfe8f8" belly="#eef8ff" dark="#8db7d6" eye="#ffffff" pupil="#e8f3ff" stroke="#ffffff" />
                {new Array(16).fill(0).map((_, i) => (
                  <Crystal key={i} x={(rnd(i + 3) - 0.5) * 380} y={(rnd(i + 21) - 0.5) * 360 - 30} size={18 + rnd(i + 7) * 20} rot={rnd(i) * 60} o={0.8} />
                ))}
              </g>
            )}
            {/* heart: grey and still while frozen, red and beating from "heart" */}
            <g transform={`translate(0 30) scale(${1 + beat * 0.25 + heartFlash * 0.4})`} opacity={Math.max(win(t, T_NOHB - 0.1, T_NOHB + 0.2, METER.end, METER.end + 0.3) * 0.9, heartOn * win(t, T_HEART - 0.05, T_HEART + 0.1, END - 1.6, END - 1.1))}>
              <path d="M 0 22 C -40 -6 -36 -40 -12 -40 C 0 -40 0 -30 0 -26 C 0 -30 0 -40 12 -40 C 36 -40 40 -6 0 22 Z" fill={heartOn ? RED : "#8fa3b8"} filter={heartOn ? "url(#ffglow)" : undefined} />
            </g>
          </g>
          {/* falling snow */}
          <g opacity={snowO}>
            {new Array(46).fill(0).map((_, i) => {
              const sp = 60 + rnd(i + 3) * 90;
              const y = ((rnd(i) * 1500 + t * sp) % 1500) + 150;
              const x = rnd(i + 11) * 1200 - 60 + Math.sin(t * 1.3 + i) * 20;
              return <circle key={i} cx={x} cy={y} r={3 + rnd(i + 17) * 5} fill="#ffffff" opacity={0.75} />;
            })}
          </g>
        </g>

        {/* ---------- microscope view ---------- */}
        {micro > 0.001 && (
          <g clipPath="url(#ffmicro)">
            <rect x={0} y={0} width={1080} height={1920} fill={interpolateColors(gold, [0, 1], ["#1a1030", "#251a24"])} />
            <circle cx={FX} cy={980} r={microR} fill="none" stroke={FROST} strokeWidth={14} opacity={0.6} />
            {/* ice in the gaps between cells */}
            {GAPS.map((g, i) => (
              <Crystal key={i} x={g.x} y={g.y} size={ice * (70 + rnd(i + 2) * 30)} rot={g.rot + t * 4} o={0.95} />
            ))}
            {CELLS.map((c, i) => (
              <Cell key={i} x={c.x} y={c.y} r={118} s={1 - 0.42 * shrivel - 0.06 * leakA} wrinkle={shrivel} gold={gold} grey={shrivel} seed={c.seed} t={t} />
            ))}
            {/* water drops: leave the cells toward the ice (break), or bounce at the wall and stay (twist) */}
            {CELLS.map((c, i) =>
              [0, 1, 2].map((k) => {
                const g = GAPS[(i + k) % GAPS.length];
                const a = rnd(i * 3 + k) * Math.PI * 2;
                const home = { x: c.x + Math.cos(a) * 55, y: c.y + Math.sin(a) * 55 };
                const out = leakA * Math.min(1, Math.max(0, leakA * 1.4 - k * 0.15));
                const wall = bounce * (0.55 + 0.45 * Math.abs(Math.sin(t * 7 + i + k)));
                const x = home.x + (g.x - home.x) * out + Math.cos(a) * 45 * wall;
                const y = home.y + (g.y - home.y) * out + Math.sin(a) * 45 * wall;
                return <circle key={`${i}-${k}`} cx={x} cy={y} r={14} fill={ICE} stroke="#ffffff" strokeWidth={3} opacity={micro * (1 - 0.6 * out * (t > T_SHRIVEL ? 1 : 0))} />;
              })
            )}
            {/* sugar stream from the liver at the left edge into every cell */}
            {sugarIn > 0.001 && (
              <g>
                <path d="M -60 700 Q 60 620 90 760 Q 120 900 -60 940 Z" fill="#8b2f3c" opacity={Math.min(1, sugarIn * 3) * (1 - microOut)} />
                {CELLS.map((c, i) =>
                  [0, 1, 2, 3].map((k) => {
                    const start = 0.1 * k + (c.x / 1080) * 0.35;
                    const u = Math.max(0, Math.min(1, (sugarIn - start) / 0.45));
                    if (u <= 0) return null;
                    const x0 = 60, y0 = 820;
                    const tx = c.x + Math.cos(k * 1.6 + i) * 50, ty = c.y + Math.sin(k * 1.6 + i) * 50;
                    const x = x0 + (tx - x0) * u;
                    const y = y0 + (ty - y0) * u + Math.sin(u * Math.PI) * -60;
                    return <rect key={`${i}-${k}`} x={x - 10} y={y - 10} width={20} height={20} rx={4} fill={GOLD} transform={`rotate(${t * 90 + k * 20} ${x} ${y})`} filter="url(#ffglow)" />;
                  })
                )}
              </g>
            )}
          </g>
        )}
        <rect x={0} y={0} width={1080} height={1920} fill="#ffe7ea" opacity={heartFlash * 0.25} />
        {/* ECG strip */}
        {ecgOn > 0.01 && (
          <g opacity={ecgOn}>
            <rect x={130} y={1300} width={800} height={118} rx={20} fill="rgba(6,10,26,0.78)" stroke={heartOn ? RED : "#8fa3b8"} strokeWidth={3} />
            <path d={ecgPts.join(" ")} stroke={heartOn ? RED : "#8fa3b8"} strokeWidth={6} fill="none" filter={heartOn ? "url(#ffglow)" : undefined} />
          </g>
        )}
      </svg>

      {/* ---------- labels (screen space, one at a time) ---------- */}
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, transform: `translate(${shx}px, ${shy}px)` }}>
        <Label x={540} y={300} color={FROST} size={52} opacity={win(t, T_HOW - 0.3, T_HOW, HOOK.end, HOOK.end + 0.3)}>HOW DOES IT COME BACK?</Label>
        <Label x={540} y={300} color={GOLD} opacity={L(T_SPRING1 - 0.4, METER.end + 0.3)}>FROZEN UNTIL SPRING</Label>
        <Label x={540} y={250} color={"#c9bfd0"} opacity={L(T_PLAIN - 0.1, BREAK.end + 0.2)}>NO SUGAR</Label>
        <Label x={540} y={250} color={GOLD} opacity={L(T_LIVER, SUGAR.end + 0.2)}>SUGAR FROM THE LIVER</Label>
        <Label x={540} y={250} color={FROST} opacity={L(T_ICE2 - 0.1, TWIST.end + 0.15)}>ICE STAYS OUTSIDE</Label>
        <Label x={540} y={300} color={RED} size={52} opacity={L(T_HEART, CLIMAX.end + 0.3)}>HEART FIRST</Label>
        <Label x={540} y={300} color={GOLD} opacity={L(PAYOFF.start + 0.1, END - 1.9)}>SUGAR IN, ICE OUT</Label>
        <div
          style={{
            position: "absolute", left: 40, top: 1640, fontFamily: FONT, fontWeight: 700, fontSize: 34, letterSpacing: 3, color: CREAM,
            opacity: 0.6 * micro,
          }}
        >
          SIMPLIFIED, NOT TO SCALE
        </div>
      </div>

      <SeriesTag name="Why It Happens" n={25} accent={GOLD} until={HOOK.end} />
      <Captions lines={timeline.lines} top={1440} accent={GOLD} />
      <SeriesOutro name="Why It Happens" next={26} accent={GOLD} />
      <Audio src={staticFile("frozen-frog/narration.wav")} />
      <Audio src={staticFile("frozen-frog/bed.wav")} volume={0.6} />
    </AbsoluteFill>
  );
};
