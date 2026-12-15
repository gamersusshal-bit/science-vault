import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, interpolateColors, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, Line } from "../../primitives/Captions";
import { SeriesTag } from "../../primitives/SeriesTag";
import { SeriesOutro } from "../../primitives/SeriesOutro";
import { FONT, useFonts } from "../../primitives/useFonts";
import timelineJson from "../../../videos/flask-hot/timeline.json";

const timeline = timelineJson as { duration: number; lines: Line[] };
const line = (id: string) => timeline.lines.find((l) => l.id === id)!;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z']/g, "");
const wordStart = (id: string, w: string, nth = 0) => line(id).words.filter((x) => norm(x.text).startsWith(w))[nth].start;

// palette: espresso brown kitchen, brushed steel, heat amber, infrared red, cold teal
const AMBER = "#ffb347";
const IR = "#ff4a3d";
const TEAL = "#4fc9c0";
const STEEL = "#aab3bd";
const SILVER = "#e9eef3";
const CREAM = "#fff3e2";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.inOut(Easing.cubic);
const win = (t: number, a: number, b: number, c: number, d: number) => interpolate(t, [a, b, c, d], [0, 1, 1, 0], clamp);
const rnd = (i: number) => {
  const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

const HOOK = line("hook");
const METER = line("meter");
const LEAKS = line("leaks");
const FLASK = line("flask");
const TWIST = line("twist");
const CLIMAX = line("climax");
const PAYOFF = line("payoff");
const T_RUN = wordStart("meter", "run");
const T_TWELVE = wordStart("meter", "twelve");
const T_TOUCH = wordStart("leaks", "touch");
const T_RISING = wordStart("leaks", "rising");
const T_GLOWS = wordStart("leaks", "glows");
const T_WALLS = wordStart("flask", "walls");
const T_PUMPED = wordStart("flask", "pumped");
const T_NOTHING = wordStart("twist", "nothing");
const T_LIGHT = wordStart("twist", "light");
const T_SHINY = wordStart("climax", "shiny");
const T_BOUNCES = wordStart("climax", "bounces");
const T_CROSS = wordStart("payoff", "cross");
const T_SO = wordStart("payoff", "so");
const END = timeline.duration;

// ---------- world geometry ----------
const COUNTER = 1150;
const MX = 330; // mug centre
const FX = 720; // flask centre
const F_L = 630;
const F_R = 810;
const F_T = 790;
const GAP = 28;
const CAP_REST = { x: 515, y: COUNTER };
const CAP_ON = { x: FX, y: 745 };

const Label: React.FC<{ x: number; y: number; color: string; opacity: number; size?: number; children: React.ReactNode }> = ({
  x, y, color, opacity, size = 44, children,
}) => (
  <div
    style={{
      position: "absolute", left: x, top: y, transform: "translate(-50%, -50%)", fontFamily: FONT, fontWeight: 700, fontSize: size,
      letterSpacing: 3, color, opacity, whiteSpace: "nowrap", padding: "8px 22px", borderRadius: 14,
      background: "rgba(24,14,10,0.82)", border: `2px solid ${color}88`, textShadow: "0 2px 10px rgba(0,0,0,0.9)",
    }}
  >
    {children}
  </div>
);

const Steam: React.FC<{ x: number; y: number; o: number; t: number; seed: number; h?: number }> = ({ x, y, o, t, seed, h = 230 }) => (
  <g>
    {new Array(4).fill(0).map((_, i) => {
      const a = (t * 0.55 + i / 4 + rnd(seed + i) * 0.2) % 1;
      const xx = x + (i - 1.5) * 26;
      const yy = y - 20 - a * h;
      return (
        <path key={i} d={`M ${xx} ${yy} q 18 -26 0 -52 q -18 -26 0 -52`} fill="none" stroke="#f4ece4" strokeWidth={9} strokeLinecap="round"
          opacity={o * 0.6 * Math.sin(a * Math.PI)} />
      );
    })}
  </g>
);

const Thermo: React.FC<{ x: number; level: number; color: string }> = ({ x, level, color }) => (
  <g>
    <rect x={x - 13} y={COUNTER - 200} width={26} height={180} rx={13} fill="#f3f0ea" stroke="#cfc8bc" strokeWidth={3} />
    <rect x={x - 6} y={COUNTER - 30 - 150 * level} width={12} height={150 * level + 10} rx={6} fill={color} />
    <circle cx={x} cy={COUNTER - 20} r={20} fill={color} stroke="#cfc8bc" strokeWidth={3} />
  </g>
);

const wavePath = (x0: number, y0: number, x1: number, y1: number, amp: number, phase: number) => {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const n = Math.max(2, Math.floor(len / 6));
  let d = "";
  for (let i = 0; i <= n; i++) {
    const k = i / n;
    const w = Math.sin(k * len * 0.12 + phase) * amp;
    d += `${i ? "L" : "M"} ${x0 + dx * k + nx * w} ${y0 + dy * k + ny * w} `;
  }
  return d;
};

export const FlaskHot: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  // ---------- camera ----------
  const camT = [0, HOOK.end, METER.end, LEAKS.start + 0.5, LEAKS.end, FLASK.start + 0.6, TWIST.end, T_BOUNCES, CLIMAX.end, PAYOFF.start + 0.9, END];
  const camX = [520, 520, 520, MX, MX + 20, FX, FX, FX, FX, 520, 520];
  const camY = [880, 860, 860, 990, 980, 960, 960, 990, 990, 870, 880];
  const camZ = [1.44, 1.4, 1.4, 2.3, 2.45, 2.0, 2.15, 2.55, 2.5, 1.42, 1.44];
  const cx = interpolate(t, camT, camX, { ...clamp, easing: ease });
  const cy = interpolate(t, camT, camY, { ...clamp, easing: ease });
  const z = interpolate(t, camT, camZ, { ...clamp, easing: ease });
  const hitAmp = t >= T_BOUNCES ? 10 * Math.exp(-(t - T_BOUNCES) * 4) : 0;
  const shx = Math.sin(frame * 2.3) * hitAmp;
  const shy = Math.cos(frame * 1.9) * hitAmp;
  const cam = `translate(${540 + shx} ${960 + shy}) scale(${z}) translate(${-cx} ${-cy})`;

  // ---------- the clock: 0 to 12 hours ----------
  const h = interpolate(t, [T_RUN, LEAKS.end], [0, 12], clamp);
  const sky = interpolateColors(h, [0, 3, 7, 10, 12], ["#f5a77c", "#8cc8ee", "#6fa9dd", "#d9673f", "#111a3c"]);
  const skyTop = interpolateColors(h, [0, 3, 7, 10, 12], ["#7c6fa8", "#4f93d6", "#3f7fc9", "#5a3a6e", "#070b20"]);
  const night = h / 12;
  const sunA = (h / 12) * Math.PI;

  // ---------- coffee state ----------
  const mugHeat = interpolate(h, [0, 12], [1, 0], clamp);
  const mugCoffee = interpolateColors(mugHeat, [0, 1], ["#3f6866", "#7a3f1d"]);
  const mugSteam = interpolate(h, [0, 6], [1, 0], clamp) + 0.0;
  const pour = interpolate(t, [0, 2.3, 2.8], [1, 1, 0], clamp);
  const fill = interpolate(t, [0, 2.6], [0.35, 1], { ...clamp, easing: ease });

  // cap: rests on the counter, flies on at "run", flies off at the payoff
  const capOnK = interpolate(t, [T_RUN, T_RUN + 0.55], [0, 1], { ...clamp, easing: ease }) * interpolate(t, [T_SO, T_SO + 0.55], [1, 0], { ...clamp, easing: ease });
  const capX = CAP_REST.x + (CAP_ON.x - CAP_REST.x) * capOnK;
  const capY = CAP_REST.y + (CAP_ON.y - CAP_REST.y) * capOnK - Math.sin(capOnK * Math.PI) * 140;
  const flaskOpenSteam = 1 - capOnK;

  // ---------- leaks on the mug ----------
  const cond = win(t, T_TOUCH - 0.15, T_TOUCH + 0.2, LEAKS.end + 0.1, LEAKS.end + 0.5) * (t < T_RISING ? 1 : 0.45 + 0.55 * interpolate(t, [T_RISING, T_RISING + 0.3], [1, 0], clamp));
  const conv = win(t, T_RISING - 0.15, T_RISING + 0.2, LEAKS.end + 0.1, LEAKS.end + 0.5) * (t < T_GLOWS ? 1 : 0.45 + 0.55 * interpolate(t, [T_GLOWS, T_GLOWS + 0.3], [1, 0], clamp));
  const rad = win(t, T_GLOWS - 0.15, T_GLOWS + 0.2, LEAKS.end + 0.1, LEAKS.end + 0.5);

  // ---------- flask cut-away ----------
  const cut = interpolate(t, [FLASK.start, FLASK.start + 0.6, PAYOFF.start + 0.3, PAYOFF.start + 0.9], [0, 1, 1, 0], clamp);
  const pumpK = interpolate(t, [T_PUMPED, T_PUMPED + 0.8], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });
  const pumpOn = win(t, T_PUMPED - 0.4, T_PUMPED, TWIST.start, TWIST.start + 0.4);
  const gapAir = new Array(30).fill(0).map((_, i) => {
    const side = i % 3; // 0 left, 1 right, 2 bottom
    let x: number, y: number;
    if (side === 0) { x = F_L + 6 + rnd(i) * (GAP - 12); y = F_T + 20 + rnd(i + 40) * (COUNTER - F_T - 50); }
    else if (side === 1) { x = F_R - 6 - rnd(i) * (GAP - 12); y = F_T + 20 + rnd(i + 40) * (COUNTER - F_T - 50); }
    else { x = F_L + 40 + rnd(i + 3) * (F_R - F_L - 80); y = COUNTER - 8 - rnd(i + 9) * (GAP - 14); }
    x += Math.sin(t * 9 + i) * 3;
    y += Math.cos(t * 7 + i * 2) * 4;
    const k = interpolate(pumpK, [rnd(i + 70) * 0.4, rnd(i + 70) * 0.4 + 0.6], [0, 1], clamp);
    return { x: x + (FX - x) * k, y: y + (COUNTER + 30 - y) * k, o: 1 - k };
  });

  // heat dots stopping at the gap (twist part 1)
  const stopOn = win(t, T_NOTHING - 0.2, T_NOTHING + 0.1, T_LIGHT - 0.1, T_LIGHT + 0.3);
  const stopDots = new Array(10).fill(0).map((_, i) => {
    const P = 1.1;
    const a = ((t + rnd(i) * P) % P) / P;
    const left = i % 2 === 0;
    const yy = 860 + rnd(i + 5) * 240;
    const wallX = left ? F_L + GAP : F_R - GAP;
    const x = FX + (wallX - FX) * Math.min(1, a * 1.4);
    const stuck = a * 1.4 >= 1;
    return { x, y: yy, o: stopOn * (stuck ? Math.max(0, 1 - (a - 0.714) * 3.5) : 1), stuck };
  });

  // infrared crossing the vacuum (twist part 2)
  const irCross = interpolate(t, [T_LIGHT, T_LIGHT + 1.1], [0, 1], clamp) * interpolate(t, [CLIMAX.start, CLIMAX.start + 0.3], [1, 0], clamp);
  const irX1 = FX - 30 - irCross * 380;

  // climax: shiny wall + bounce back
  const gleam = interpolate(t, [T_SHINY - 0.1, T_SHINY + 0.7], [0, 1], clamp);
  const gleamOn = win(t, T_SHINY - 0.15, T_SHINY + 0.1, END - 0.5, END);
  const bounceOn = win(t, T_BOUNCES - 0.2, T_BOUNCES, PAYOFF.start + 0.4, PAYOFF.start + 0.9);
  const glow = 0.35 + 0.65 * win(t, T_BOUNCES, T_BOUNCES + 0.5, PAYOFF.start + 0.2, PAYOFF.start + 0.9);

  const L = (a: number, b: number) => win(t, a, a + 0.2, b - 0.2, b);

  // mug drawing helpers
  const mugTop = 985;
  const coffeeY = COUNTER - 20 - (COUNTER - 20 - mugTop - 18) * fill;

  return (
    <AbsoluteFill style={{ background: "#1a0f0a", overflow: "hidden" }}>
      <Audio src={staticFile("flask-hot/narration.wav")} />
      <Audio src={staticFile("flask-hot/bed.wav")} volume={0.6} />
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
        <defs>
          <linearGradient id="fhWall" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#3a2318" />
            <stop offset="1" stopColor="#24150e" />
          </linearGradient>
          <linearGradient id="fhSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={skyTop} />
            <stop offset="1" stopColor={sky} />
          </linearGradient>
          <linearGradient id="fhSteel" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#6d7680" />
            <stop offset="0.3" stopColor="#d9dfe5" />
            <stop offset="0.55" stopColor="#9aa4ae" />
            <stop offset="1" stopColor="#5b636c" />
          </linearGradient>
          <linearGradient id="fhWood" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#7a4a2a" />
            <stop offset="0.04" stopColor="#5e3820" />
            <stop offset="1" stopColor="#2b190f" />
          </linearGradient>
          <radialGradient id="fhGlow">
            <stop offset="0" stopColor={AMBER} stopOpacity="0.95" />
            <stop offset="1" stopColor={AMBER} stopOpacity="0" />
          </radialGradient>
          <radialGradient id="fhCounterGlow">
            <stop offset="0" stopColor={AMBER} stopOpacity="0.8" />
            <stop offset="1" stopColor={AMBER} stopOpacity="0" />
          </radialGradient>
        </defs>
        <g transform={cam}>
          {/* wall */}
          <rect x={-800} y={-600} width={2700} height={COUNTER + 600} fill="url(#fhWall)" />
          {/* window */}
          <g>
            <rect x={205} y={470} width={240} height={220} rx={10} fill="url(#fhSky)" />
            {h < 11 && (
              <circle cx={325 - 100 * Math.cos(sunA)} cy={670 - 170 * Math.sin(sunA)} r={26} fill={interpolateColors(h, [0, 3, 9, 11], ["#ffd08a", "#fff2b0", "#ffb35c", "#ff7a3c"])} opacity={interpolate(h, [9.5, 11], [1, 0], clamp)} />
            )}
            {new Array(14).fill(0).map((_, i) => (
              <circle key={i} cx={215 + rnd(i) * 220} cy={485 + rnd(i + 20) * 150} r={2.5 + rnd(i + 40) * 2} fill="#fff" opacity={interpolate(h, [9.5, 12], [0, 0.9], clamp) * (0.6 + 0.4 * Math.sin(t * 3 + i))} />
            ))}
            {h >= 11 && <circle cx={385} cy={520} r={22} fill="#f2f0e6" opacity={interpolate(h, [11, 12], [0, 1], clamp)} />}
            <rect x={205} y={470} width={240} height={220} rx={10} fill="none" stroke="#c9a77c" strokeWidth={14} />
            <line x1={325} y1={470} x2={325} y2={690} stroke="#c9a77c" strokeWidth={10} />
            <line x1={205} y1={580} x2={445} y2={580} stroke="#c9a77c" strokeWidth={10} />
          </g>
          {/* wall clock */}
          <g opacity={1 - cut}>
            <circle cx={805} cy={575} r={90} fill="#f6efe2" stroke="#2a1a12" strokeWidth={14} />
            {new Array(12).fill(0).map((_, i) => {
              const a = (i / 12) * Math.PI * 2;
              return <line key={i} x1={805 + Math.sin(a) * 66} y1={575 - Math.cos(a) * 66} x2={805 + Math.sin(a) * 79} y2={575 - Math.cos(a) * 79} stroke="#2a1a12" strokeWidth={i % 3 ? 4 : 8} />;
            })}
            <line x1={805} y1={575} x2={805 + Math.sin((h / 12) * Math.PI * 2) * 40} y2={575 - Math.cos((h / 12) * Math.PI * 2) * 40} stroke="#2a1a12" strokeWidth={12} strokeLinecap="round" />
            <line x1={805} y1={575} x2={805 + Math.sin(h * Math.PI * 2) * 64} y2={575 - Math.cos(h * Math.PI * 2) * 64} stroke={IR} strokeWidth={6} strokeLinecap="round" />
            <circle cx={805} cy={575} r={9} fill="#2a1a12" />
            <text x={805} y={628} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={24} fill="#2a1a12">{`${Math.floor(h)} H`}</text>
          </g>
          {/* night dimming of the wall */}
          <rect x={-800} y={-600} width={2700} height={COUNTER + 600} fill="#000814" opacity={0.35 * night} />
          {/* counter */}
          <rect x={-800} y={COUNTER} width={2700} height={1200} fill="url(#fhWood)" />
          {/* conduction glow on the counter */}
          <ellipse cx={MX} cy={COUNTER + 14} rx={60 + 120 * cond} ry={16 + 18 * cond} fill="url(#fhCounterGlow)" opacity={cond} />

          {/* thermometers */}
          <Thermo x={215} level={0.2 + 0.65 * mugHeat} color={interpolateColors(mugHeat, [0, 0.5, 1], [TEAL, "#d98a4a", IR])} />
          <Thermo x={595} level={0.85 - 0.08 * (h / 12)} color={IR} />

          {/* ---------- the mug ---------- */}
          <g>
            <path d={`M 400 1020 q 62 0 62 55 q 0 55 -62 55`} fill="none" stroke="#e7ded0" strokeWidth={20} />
            <path d={`M 258 ${mugTop} L 402 ${mugTop} L 396 ${COUNTER - 8} Q 396 ${COUNTER} 386 ${COUNTER} L 274 ${COUNTER} Q 264 ${COUNTER} 264 ${COUNTER - 8} Z`} fill="#ece4d7" stroke={interpolateColors(cond, [0, 1], ["#cfc6b8", AMBER])} strokeWidth={6 + 6 * cond} />
            <ellipse cx={MX} cy={mugTop} rx={72} ry={16} fill="#d7cebf" />
            <ellipse cx={MX} cy={Math.max(mugTop + 6, coffeeY)} rx={64} ry={12} fill={mugCoffee} />
            <Steam x={MX} y={mugTop - 8} o={mugSteam} t={t} seed={3} />
          </g>

          {/* ---------- the flask ---------- */}
          <g>
            {/* closed body */}
            <g opacity={1 - cut}>
              <rect x={F_L} y={F_T} width={F_R - F_L} height={COUNTER - F_T} rx={34} fill="url(#fhSteel)" />
              <rect x={F_L + 18} y={F_T + 60} width={22} height={COUNTER - F_T - 120} rx={11} fill="#ffffff" opacity={0.35} />
              <rect x={F_L + 10} y={F_T + 150} width={F_R - F_L - 20} height={70} rx={10} fill="#3b4148" opacity={0.6} />
            </g>
            {/* cut-away */}
            {cut > 0.01 && (
              <g opacity={cut}>
                <rect x={F_L} y={F_T} width={F_R - F_L} height={COUNTER - F_T} rx={34} fill={interpolateColors(pumpK, [0, 1], ["#3a3f46", "#07070c"])} stroke={STEEL} strokeWidth={10} />
                {gapAir.map((d, i) => (
                  <circle key={i} cx={d.x} cy={d.y} r={5} fill="#c6d3e0" opacity={d.o} />
                ))}
                <rect x={F_L + GAP} y={F_T + GAP - 6} width={F_R - F_L - 2 * GAP} height={COUNTER - F_T - 2 * GAP + 6} rx={20}
                  fill="#6a3417" stroke={interpolateColors(gleamOn, [0, 1], ["#c5ccd4", SILVER])} strokeWidth={8 + 4 * gleamOn} />
                <ellipse cx={FX} cy={980} rx={120 * glow} ry={200 * glow} fill="url(#fhGlow)" opacity={0.85 * glow} />
                {/* gleam sweeping down the inner wall */}
                {gleamOn > 0.01 && (
                  <g opacity={gleamOn * (1 - 0.6 * interpolate(gleam, [0.8, 1], [0, 1], clamp))}>
                    {[F_L + GAP, F_R - GAP].map((x, i) => (
                      <line key={i} x1={x} y1={F_T + GAP + (COUNTER - F_T - 2 * GAP) * Math.max(0, gleam - 0.25)} x2={x} y2={F_T + GAP + (COUNTER - F_T - 2 * GAP) * gleam}
                        stroke="#ffffff" strokeWidth={16} strokeLinecap="round" />
                    ))}
                  </g>
                )}
                {/* pump nozzle */}
                <g opacity={pumpOn}>
                  <rect x={FX - 14} y={COUNTER - 6} width={28} height={70} fill="#5c636b" />
                  <rect x={FX - 40} y={COUNTER + 56} width={80} height={30} rx={8} fill="#5c636b" />
                </g>
                {/* heat dots stopped at the gap */}
                {stopDots.map((d, i) => (
                  <g key={i} opacity={d.o}>
                    <circle cx={d.x} cy={d.y} r={9} fill={AMBER} />
                    {d.stuck && <circle cx={d.x} cy={d.y} r={18} fill="none" stroke={AMBER} strokeWidth={3} />}
                  </g>
                ))}
                {/* infrared crossing */}
                {irCross > 0.01 && (
                  <path d={wavePath(FX - 30, 960, irX1, 960, 12, -t * 14)} fill="none" stroke={IR} strokeWidth={8} strokeLinecap="round" opacity={Math.min(1, irCross * 5)} />
                )}
                {/* infrared bouncing back */}
                {bounceOn > 0.01 &&
                  [880, 960, 1040, 1100].map((yy, i) => {
                    const left = i % 2 === 0;
                    const wallX = left ? F_L + GAP + 6 : F_R - GAP - 6;
                    const P = 0.9;
                    const a = ((t + i * 0.22) % P) / P;
                    const out = a < 0.5;
                    const k = out ? a / 0.5 : (a - 0.5) / 0.5;
                    const xHead = out ? FX + (wallX - FX) * k : wallX + (FX - wallX) * k;
                    const xTail = out ? FX : wallX;
                    return (
                      <g key={i} opacity={bounceOn}>
                        <path d={wavePath(xTail, yy, xHead, yy, 9, -t * 16)} fill="none" stroke={IR} strokeWidth={7} strokeLinecap="round" />
                        <circle cx={xHead} cy={yy} r={9} fill={out ? IR : AMBER} />
                      </g>
                    );
                  })}
              </g>
            )}
            {/* neck */}
            <rect x={FX - 48} y={F_T - 45} width={96} height={55} rx={12} fill="url(#fhSteel)" />
            <ellipse cx={FX} cy={F_T - 45} rx={48} ry={10} fill="#2b2f34" />
            <Steam x={FX} y={F_T - 50} o={flaskOpenSteam} t={t} seed={11} h={260} />
          </g>

          {/* cap */}
          <g transform={`translate(${capX} ${capY})`}>
            <rect x={-56} y={-62} width={112} height={62} rx={14} fill="#4a4f56" />
            <rect x={-56} y={-62} width={112} height={14} rx={7} fill="#6c737b" />
          </g>

          {/* pouring streams */}
          {pour > 0.01 && (
            <g opacity={pour}>
              <path d={`M ${MX + 10} -300 C ${MX + 10 + 14 * Math.sin(t * 6)} 600, ${MX + 8 * Math.sin(t * 9)} 800, ${MX} ${coffeeY}`} fill="none" stroke="#6b3418" strokeWidth={18} strokeLinecap="round" />
              <path d={`M ${FX} -300 Q ${FX + 10 * Math.sin(t * 7)} 400 ${FX} ${F_T - 45}`} fill="none" stroke="#6b3418" strokeWidth={18} strokeLinecap="round" />
              {[MX, FX].map((x, i) =>
                new Array(5).fill(0).map((_, j) => {
                  const a = (t * 2.2 + j / 5 + i * 0.3) % 1;
                  const yy = i === 0 ? coffeeY : F_T - 45;
                  return <circle key={`${i}-${j}`} cx={x + Math.cos(j * 2.3) * 40 * a} cy={yy - Math.sin(a * Math.PI) * 30} r={5} fill="#8a4a22" opacity={1 - a} />;
                }),
              )}
            </g>
          )}

          {/* ---------- leaks around the mug ---------- */}
          {cond > 0.01 &&
            new Array(10).fill(0).map((_, i) => {
              const P = 1.2;
              const a = ((t + rnd(i) * P) % P) / P;
              const left = i % 2 === 0;
              const yy = 1010 + rnd(i + 3) * 110;
              let x = MX + (left ? -1 : 1) * a * 140;
              let y = yy;
              if (a > 0.5) {
                x = MX + (left ? -1 : 1) * 70;
                y = yy + (COUNTER + 18 - yy) * ((a - 0.5) / 0.5);
                x += (left ? -1 : 1) * (a - 0.5) * 120;
              }
              return <circle key={i} cx={x} cy={y} r={7} fill={AMBER} opacity={cond * Math.sin(a * Math.PI)} />;
            })}
          {conv > 0.01 &&
            new Array(5).fill(0).map((_, i) => {
              const a = (t * 0.7 + i / 5) % 1;
              const x = MX - 70 + i * 35;
              const y = mugTop - 10 - a * 210;
              return (
                <g key={i} opacity={conv * Math.sin(a * Math.PI)}>
                  <path d={`M ${x} ${y + 60} q 26 -30 0 -60 q -26 -30 0 -60`} fill="none" stroke={AMBER} strokeWidth={8} strokeLinecap="round" />
                  <path d={`M ${x - 14} ${y - 44} L ${x} ${y - 64} L ${x + 14} ${y - 44}`} fill="none" stroke={AMBER} strokeWidth={8} strokeLinecap="round" />
                </g>
              );
            })}
          {rad > 0.01 &&
            [-150, -110, -70, -30, 210, 250].map((deg, i) => {
              const ang = (deg * Math.PI) / 180;
              const P = 1.0;
              const a = ((t + i * 0.17) % P) / P;
              const r0 = 95 + a * 30;
              const r1 = r0 + 120;
              const ox = MX + 0;
              const oy = 1070;
              return (
                <path key={i} d={wavePath(ox + Math.cos(ang) * r0, oy + Math.sin(ang) * r0, ox + Math.cos(ang) * r1, oy + Math.sin(ang) * r1, 8, -t * 16)}
                  fill="none" stroke={IR} strokeWidth={7} strokeLinecap="round" opacity={rad * Math.sin(a * Math.PI)} />
              );
            })}
        </g>
      </svg>

      {/* ---------- HUD + labels (screen space) ---------- */}
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, transform: `translate(${shx}px, ${shy}px)` }}>
        {/* mini clock while the camera is on the mug */}
        <div
          style={{
            position: "absolute", left: 60, top: 220, display: "flex", alignItems: "center", gap: 14, padding: "8px 20px", borderRadius: 40,
            background: "rgba(24,14,10,0.82)", border: `2px solid ${AMBER}66`, fontFamily: FONT, fontWeight: 700, fontSize: 38, color: CREAM,
            opacity: win(t, LEAKS.start + 0.1, LEAKS.start + 0.5, LEAKS.end, LEAKS.end + 0.4),
          }}
        >
          <svg width={44} height={44}>
            <circle cx={22} cy={22} r={19} fill="none" stroke={CREAM} strokeWidth={4} />
            <line x1={22} y1={22} x2={22 + Math.sin(h * Math.PI * 2) * 14} y2={22 - Math.cos(h * Math.PI * 2) * 14} stroke={AMBER} strokeWidth={4} strokeLinecap="round" />
          </svg>
          {`${Math.floor(h)} H`}
        </div>
        <Label x={540} y={320} color={CREAM} size={52} opacity={win(t, -1, -0.5, HOOK.end, HOOK.end + 0.35)}>WHY IS ONLY ONE HOT?</Label>
        <Label x={540} y={320} color={AMBER} size={48} opacity={L(T_TWELVE, METER.end + 0.2)}>12 HOURS LATER?</Label>
        <Label x={540} y={360} color={AMBER} opacity={L(T_TOUCH, T_RISING - 0.05)}>CONDUCTION</Label>
        <Label x={540} y={360} color={AMBER} opacity={L(T_RISING, T_GLOWS - 0.05)}>CONVECTION</Label>
        <Label x={540} y={360} color={IR} opacity={L(T_GLOWS, LEAKS.end + 0.2)}>RADIATION</Label>
        <Label x={540} y={300} color={SILVER} opacity={L(T_WALLS, T_PUMPED + 0.3)}>TWO WALLS</Label>
        <Label x={540} y={300} color={TEAL} size={52} opacity={L(T_PUMPED + 0.4, T_NOTHING)}>VACUUM</Label>
        <Label x={540} y={300} color={AMBER} opacity={L(T_NOTHING + 0.05, T_LIGHT - 0.05)}>NOTHING TO CARRY HEAT</Label>
        <Label x={540} y={300} color={IR} opacity={L(T_LIGHT + 0.05, CLIMAX.start + 0.1)}>LIGHT CROSSES</Label>
        <Label x={540} y={300} color={SILVER} opacity={L(T_SHINY - 0.1, T_BOUNCES - 0.05)}>SHINY WALL</Label>
        <Label x={540} y={300} color={AMBER} size={48} opacity={L(T_BOUNCES, PAYOFF.start + 0.2)}>BOUNCED BACK IN</Label>
        <Label x={540} y={300} color={CREAM} size={46} opacity={L(T_CROSS - 0.3, END + 1)}>HEAT CAN'T CROSS NOTHING</Label>
        <div
          style={{
            position: "absolute", left: 40, top: 1640, fontFamily: FONT, fontWeight: 700, fontSize: 34, letterSpacing: 3, color: CREAM,
            opacity: 0.55 * win(t, FLASK.start, FLASK.start + 0.4, PAYOFF.start, PAYOFF.start + 0.4),
          }}
        >
          SIMPLIFIED
        </div>
      </div>

      <SeriesTag name="How It Works" n={25} accent={AMBER} until={HOOK.end} />
      <Captions lines={timeline.lines} top={1440} accent={AMBER} />
      <SeriesOutro name="How It Works" next={26} accent={AMBER} />
    </AbsoluteFill>
  );
};
