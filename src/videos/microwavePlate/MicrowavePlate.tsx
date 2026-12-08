import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, Line } from "../../primitives/Captions";
import { SeriesTag } from "../../primitives/SeriesTag";
import { SeriesOutro } from "../../primitives/SeriesOutro";
import { FONT, useFonts } from "../../primitives/useFonts";
import timelineJson from "../../../videos/microwave-plate/timeline.json";

const timeline = timelineJson as { duration: number; lines: Line[] };
const line = (id: string) => timeline.lines.find((l) => l.id === id)!;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z']/g, "");
const wordStart = (id: string, w: string) => line(id).words.find((x) => norm(x.text).startsWith(w))!.start;

// palette: warm dark kitchen, orange accent (heat), cream cheese, cold blue, steel walls
const ORANGE = "#ff7a3d";
const HOT = "#ff4b2b";
const COLD = "#6fb6ff";
const CREAM = "#fff1dc";
const DIM = "rgba(255,241,220,0.72)";
const STEEL = "#a7b0ba";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.inOut(Easing.cubic);

const HOOK = line("hook");
const METER = line("meter");
const STOP = line("stop");
const WAVES = line("waves");
const PATTERN = line("pattern");
const SPIN = line("spin");
const PAYOFF = line("payoff");
const T_SPINS = wordStart("hook", "spins");
const T_STOPS = wordStart("hook", "stops");
const T_WATCH = wordStart("meter", "watch");
const T_STEAMING = wordStart("meter", "steaming");
const T_STOPW = wordStart("stop", "stop");
const T_MELTS = wordStart("stop", "melts");
const T_SIX = wordStart("stop", "six");
const T_WAVESW = wordStart("waves", "waves");
const T_METAL = wordStart("waves", "metal");
const T_JIGGLE = wordStart("waves", "jiggling");
const T_ADD = wordStart("pattern", "add");
const T_STRONG = wordStart("pattern", "strong");
const T_BETWEEN = wordStart("pattern", "between");
const T_TURNING = wordStart("spin", "turning");
const T_HOTS = wordStart("spin", "hot");
const T_STEAMS = wordStart("spin", "steams");
const T_DODGING = wordStart("payoff", "dodging");

// ---------- cavity (seen from above) ----------
const CAV = { x: 70, y: 300, w: 740, h: 740 };
const PX = CAV.x + CAV.w / 2; // plate centre
const PY = CAV.y + CAV.h / 2;
const PLATE_R = 320;
const FOOD_R = 262;
const SP = 128; // hot-spot spacing (drawn as "about 6 cm")
const X0 = PX + 150 - SP / 2; // chosen so the cold spot sits on a node when the plate is stopped
const Y0 = PY - SP / 2;
const heatField = (x: number, y: number) => {
  const a = Math.cos((Math.PI * (x - X0)) / SP);
  const b = Math.cos((Math.PI * (y - Y0)) / SP);
  return a * a * b * b;
};

// plate angle over time
const OMEGA1 = 1.5;
const OMEGA2 = 2.4;
const ALPHA_STOP = OMEGA1 * (T_STOPS + 0.25);
const angleAt = (t: number) => {
  if (t < T_STOPS) return OMEGA1 * t;
  if (t < SPIN.start) return OMEGA1 * T_STOPS + OMEGA1 * 0.5 * interpolate(t, [T_STOPS, T_STOPS + 0.5], [0, 1], { ...clamp, easing: Easing.out(Easing.quad) });
  const u = t - SPIN.start;
  const ramp = Math.min(u, 0.5);
  return ALPHA_STOP + OMEGA2 * (u - ramp / 2);
};
// cold spot, in food coordinates (r, phi): sits on a node at ALPHA_STOP
const COLD_R = 150;
const COLD_PHI = -ALPHA_STOP; // so that phi + alpha = 0 -> (PX + 150, PY)

// heating: stopped scenario from "Stop" to the end of the stop line; spinning scenario from the spin line
const K_STOP = 0.62;
const K_SPIN = 1.05;
const DT = 1 / 15;
const heatAt = (r: number, phi: number, t: number) => {
  let h = 0;
  if (t < T_STOPW) return 0;
  if (t < SPIN.start) {
    const t1 = Math.min(t, STOP.end + 0.3);
    const a = ALPHA_STOP;
    const x = PX + r * Math.cos(phi + a);
    const y = PY + r * Math.sin(phi + a);
    return K_STOP * heatField(x, y) * Math.max(0, t1 - (T_STOPW + 0.3));
  }
  const t1 = Math.min(t, T_STEAMS + 0.2);
  for (let tt = SPIN.start + 0.2; tt < t1; tt += DT) {
    const a = angleAt(tt);
    const x = PX + r * Math.cos(phi + a);
    const y = PY + r * Math.sin(phi + a);
    h += heatField(x, y) * DT;
  }
  return (K_SPIN * h) / SPIN_REF;
};
let SPIN_REF = 1;
{
  // raw spinning heat of the cold spot at the moment it should steam
  let h = 0;
  for (let tt = SPIN.start + 0.2; tt < T_STEAMS + 0.2; tt += DT) {
    const a = angleAt(tt);
    h += heatField(PX + COLD_R * Math.cos(COLD_PHI + a), PY + COLD_R * Math.sin(COLD_PHI + a)) * DT;
  }
  SPIN_REF = h / 1.1;
}

const mix = (c1: number[], c2: number[], k: number) => c1.map((v, i) => Math.round(v + (c2[i] - v) * k));
const rgb = (c: number[]) => `rgb(${c[0]},${c[1]},${c[2]})`;
const CHEESE = [247, 226, 160];
const MELT = [255, 178, 58];
const BROWN = [222, 112, 40];
const cheeseColor = (h: number) => (h < 1 ? rgb(mix(CHEESE, MELT, Math.max(0, h))) : rgb(mix(MELT, BROWN, Math.min(1, (h - 1) / 0.8))));

// food cells (fixed in food coordinates)
const CELLS: { r: number; phi: number; x: number; y: number }[] = (() => {
  const out: { r: number; phi: number; x: number; y: number }[] = [];
  const step = 22;
  for (let y = -FOOD_R; y <= FOOD_R; y += step)
    for (let x = -FOOD_R; x <= FOOD_R; x += step) {
      const r = Math.hypot(x, y);
      if (r < FOOD_R - 8) out.push({ r, phi: Math.atan2(y, x), x, y });
    }
  return out;
})();
const PEPPERONI = [
  { r: 90, phi: 0.6 },
  { r: 200, phi: 1.9 },
  { r: 190, phi: 3.4 },
  { r: 110, phi: 4.4 },
  { r: 215, phi: 5.4 },
  { r: 40, phi: 2.6 },
];

const Label: React.FC<{ x: number; y: number; color: string; o: number; size?: number; children: React.ReactNode }> = ({ x, y, color, o, size = 36, children }) => (
  <div
    style={{
      position: "absolute",
      left: x,
      top: y,
      transform: "translate(-50%, -50%)",
      fontFamily: FONT,
      fontWeight: 700,
      fontSize: size,
      letterSpacing: 3,
      color,
      opacity: o,
      whiteSpace: "nowrap",
      textShadow: "0 3px 14px rgba(0,0,0,0.95), 0 0 4px rgba(0,0,0,0.9)",
    }}
  >
    {children}
  </div>
);

export const MicrowavePlate: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const a = angleAt(t);
  const deg = (a * 180) / Math.PI;
  const spinning = t < T_STOPS + 0.4 || t > SPIN.start;
  const fresh = interpolate(t, [SPIN.start - 0.15, SPIN.start + 0.15], [0, 1], clamp);

  // cold spot heat (thermometer)
  const coldHeat = heatAt(COLD_R, COLD_PHI, t);
  const thermo = Math.min(1.12, 0.06 + coldHeat * 0.95);
  const steamOn = interpolate(t, [T_STEAMS - 0.2, T_STEAMS + 0.3], [0, 1], clamp);
  const hit = interpolate(t, [T_STEAMS, T_STEAMS + 0.1, T_STEAMS + 0.8], [0, 1, 0], clamp);

  const fieldOn = interpolate(t, [T_ADD - 0.3, T_ADD + 0.2, SPIN.start + 0.6, SPIN.start + 1.2], [0, 1, 1, 0.25], clamp) * (1 - interpolate(t, [PAYOFF.start, PAYOFF.start + 0.5], [0, 0.25], clamp) / 0.25 * 0.25);
  const wavesOn = interpolate(t, [T_WAVESW - 0.2, T_WAVESW + 0.2, PATTERN.start + 0.4, PATTERN.start + 0.9], [0, 1, 1, 0], clamp);
  const wallGlow = interpolate(t, [T_METAL - 0.2, T_METAL + 0.1, T_METAL + 0.9], [0, 1, 0.3], clamp) * wavesOn;
  const molOn = interpolate(t, [T_JIGGLE - 0.2, T_JIGGLE + 0.2, PATTERN.start + 0.2, PATTERN.start + 0.5], [0, 1, 1, 0], clamp);
  const zoom = interpolate(t, [T_STOPW - 0.1, T_STOPW + 0.6, T_SIX + 0.6, WAVES.start + 0.4, T_ADD - 0.4, T_ADD + 0.3], [1, 1.06, 1.06, 1.0, 1.0, 1.0], { ...clamp, easing: ease });
  const shimmer = t < T_STOPS || t > T_STOPW ? 1 : 0.3;
  const endA = interpolate(t, [PAYOFF.start - 0.1, PAYOFF.start + 0.4], [0, 1], clamp);
  const endB = interpolate(t, [T_DODGING - 0.15, T_DODGING + 0.35], [0, 1], clamp);

  // food cells
  const cells = CELLS.map((c, i) => {
    const h = heatAt(c.r, c.phi, t);
    const bubble = h > 0.9 ? 0.5 + 0.5 * Math.sin(t * 7 + i) : 0;
    return (
      <g key={i}>
        <circle cx={c.x} cy={c.y} r={14} fill={cheeseColor(h)} />
        {bubble > 0.6 && <circle cx={c.x + 3} cy={c.y - 3} r={4} fill="#fff4cf" opacity={0.8} />}
      </g>
    );
  });

  // heat-field overlay (cavity frame)
  const fieldDots: React.ReactNode[] = [];
  if (fieldOn > 0.01) {
    for (let i = -3; i <= 3; i++)
      for (let j = -3; j <= 3; j++) {
        const hx = X0 + i * SP;
        const hy = Y0 + j * SP;
        if (hx > CAV.x + 30 && hx < CAV.x + CAV.w - 30 && hy > CAV.y + 30 && hy < CAV.y + CAV.h - 30)
          fieldDots.push(<circle key={`h${i}${j}`} cx={hx} cy={hy} r={44 + 6 * Math.sin(t * 5 + i + j)} fill="url(#hotspot)" opacity={fieldOn} />);
        const cx = hx + SP / 2;
        const cy = hy + SP / 2;
        if (cx > CAV.x + 30 && cx < CAV.x + CAV.w - 30 && cy > CAV.y + 30 && cy < CAV.y + CAV.h - 30)
          fieldDots.push(<circle key={`c${i}${j}`} cx={cx} cy={cy} r={16} fill={COLD} opacity={0.45 * fieldOn} />);
      }
  }

  // bouncing waves: zig-zag rays reflecting off the walls
  const rays: React.ReactNode[] = [];
  if (wavesOn > 0.01) {
    for (let k = 0; k < 4; k++) {
      const pts: string[] = [];
      const ang0 = 0.55 + k * 0.42;
      let x = CAV.x + 60 + k * 170;
      let y = CAV.y + 8;
      let dx = Math.cos(ang0);
      let dy = Math.sin(ang0);
      const total = 1500 * interpolate(t, [T_WAVESW - 0.2, T_WAVESW + 1.6], [0, 1], clamp);
      let walked = 0;
      pts.push(`M ${x.toFixed(0)} ${y.toFixed(0)}`);
      while (walked < total) {
        const stepLen = 12;
        x += dx * stepLen;
        y += dy * stepLen;
        walked += stepLen;
        if (x < CAV.x + 8 || x > CAV.x + CAV.w - 8) dx = -dx;
        if (y < CAV.y + 8 || y > CAV.y + CAV.h - 8) dy = -dy;
        const wig = 9 * Math.sin(walked / 14 - t * 14);
        pts.push(`L ${(x - dy * wig).toFixed(0)} ${(y + dx * wig).toFixed(0)}`);
      }
      rays.push(<path key={k} d={pts.join(" ")} fill="none" stroke={ORANGE} strokeWidth={5} strokeLinecap="round" opacity={0.8 * wavesOn} />);
    }
  }

  // water molecules jiggling near a hot spot
  const mols: React.ReactNode[] = [];
  if (molOn > 0.01) {
    for (let k = 0; k < 5; k++) {
      const mx = X0 + SP * ((k % 3) - 1) * 0.9 + 20;
      const my = Y0 + SP * (k < 3 ? 0 : 1) * 0.9 + 10;
      const rot = 50 * Math.sin(t * 22 + k * 1.7);
      mols.push(
        <g key={k} transform={`translate(${mx} ${my}) rotate(${rot}) scale(${molOn})`}>
          <circle cx={-17} cy={12} r={10} fill="#ffffff" />
          <circle cx={17} cy={12} r={10} fill="#ffffff" />
          <circle cx={0} cy={0} r={17} fill="#e8473a" />
        </g>,
      );
    }
  }

  // cold-spot marker (rotates with the food)
  const cx = PX + COLD_R * Math.cos(COLD_PHI + a);
  const cy = PY + COLD_R * Math.sin(COLD_PHI + a);
  const markOn = interpolate(t, [T_WATCH - 0.2, T_WATCH + 0.2], [0, 1], clamp) * (1 - endA * 0.5);
  const markColor = thermo > 0.95 ? ORANGE : COLD;

  // ruler between two neighbouring melted dots (stopped scenario)
  const rulerOn = interpolate(t, [T_SIX - 0.3, T_SIX + 0.1, WAVES.start + 0.3, WAVES.start + 0.6], [0, 1, 1, 0], clamp);

  // steam wisps
  const steam: React.ReactNode[] = [];
  if (steamOn > 0.01) {
    for (let k = 0; k < 14; k++) {
      const ph = (t * 0.8 + k / 14) % 1;
      const sx = PX - 220 + ((k * 97) % 440);
      const sy = PY + 120 - ph * 380;
      steam.push(<path key={k} d={`M ${sx} ${sy} q 18 -30 0 -60 q -18 -30 0 -60`} fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth={9} strokeLinecap="round" opacity={steamOn * Math.sin(Math.PI * ph)} />);
    }
  }

  const thermoTop = 330;
  const thermoH = 640;
  const fillH = thermoH * Math.min(1, thermo);

  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 45% 35%, #3a2419 0%, #20140e 55%, #0f0906 100%)", overflow: "hidden" }}>
      <Audio src={staticFile("microwave-plate/narration.wav")} />
      <Audio src={staticFile("microwave-plate/bed.wav")} volume={0.6} />

      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, transform: `scale(${zoom})`, transformOrigin: `${PX}px ${PY}px` }}>
      {/* oven body */}
      <div style={{ position: "absolute", left: CAV.x - 26, top: CAV.y - 26, width: CAV.w + 52, height: CAV.h + 52, borderRadius: 40, background: "linear-gradient(135deg, #3b3f45, #23262b)", boxShadow: "0 20px 60px rgba(0,0,0,0.7)" }} />
      <div
        style={{
          position: "absolute",
          left: CAV.x,
          top: CAV.y,
          width: CAV.w,
          height: CAV.h,
          borderRadius: 18,
          background: "radial-gradient(ellipse at 50% 50%, #2e2a27 0%, #1b1816 100%)",
          border: `10px solid ${STEEL}`,
          boxSizing: "border-box",
          boxShadow: `inset 0 0 ${30 + 60 * wallGlow}px rgba(255,122,61,${0.15 + 0.6 * wallGlow}), 0 0 ${50 * wallGlow}px rgba(255,122,61,${0.6 * wallGlow})`,
        }}
      />
      {/* warm interior light while running */}
      <AbsoluteFill style={{ background: `radial-gradient(circle at ${PX}px ${PY}px, rgba(255,200,120,0.14) 0%, rgba(255,200,120,0) 45%)` }} />

      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
        <defs>
          <radialGradient id="hotspot" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="rgba(255,90,40,0.85)" />
            <stop offset="60%" stopColor="rgba(255,122,61,0.35)" />
            <stop offset="100%" stopColor="rgba(255,122,61,0)" />
          </radialGradient>
          <clipPath id="cav">
            <rect x={CAV.x + 10} y={CAV.y + 10} width={CAV.w - 20} height={CAV.h - 20} rx={10} />
          </clipPath>
        </defs>
        <g clipPath="url(#cav)">
          {/* glass plate + roller ring */}
          <circle cx={PX} cy={PY} r={PLATE_R} fill="rgba(200,230,255,0.10)" stroke="rgba(220,240,255,0.45)" strokeWidth={6} />
          <g transform={`translate(${PX} ${PY}) rotate(${deg})`}>
            {/* plate spokes so turning is visible */}
            {[0, 1, 2, 3, 4, 5].map((k) => (
              <line key={k} x1={0} y1={0} x2={PLATE_R * Math.cos((k * Math.PI) / 3)} y2={PLATE_R * Math.sin((k * Math.PI) / 3)} stroke="rgba(220,240,255,0.12)" strokeWidth={4} />
            ))}
            {/* crust */}
            <circle cx={0} cy={0} r={FOOD_R + 10} fill="#c98a45" />
            {cells}
            {PEPPERONI.map((p, k) => (
              <g key={k}>
                <circle cx={p.r * Math.cos(p.phi)} cy={p.r * Math.sin(p.phi)} r={24} fill="#b8322a" opacity={0.92 - 0.3 * fresh * 0} />
                <circle cx={p.r * Math.cos(p.phi) - 6} cy={p.r * Math.sin(p.phi) - 6} r={6} fill="#d9574c" />
              </g>
            ))}
          </g>
          {fieldDots}
          {rays}
          {mols}
          {/* cold-spot marker */}
          <circle cx={cx} cy={cy} r={34 + 4 * Math.sin(t * 6)} fill="none" stroke={markColor} strokeWidth={7} opacity={markOn} />
          <circle cx={cx} cy={cy} r={8} fill={markColor} opacity={markOn} />
          {/* ruler */}
          {rulerOn > 0.01 && (
            <g opacity={rulerOn}>
              <line x1={X0 - SP} y1={Y0 + SP} x2={X0} y2={Y0 + SP} stroke={CREAM} strokeWidth={6} />
              <line x1={X0 - SP} y1={Y0 + SP - 20} x2={X0 - SP} y2={Y0 + SP + 20} stroke={CREAM} strokeWidth={6} />
              <line x1={X0} y1={Y0 + SP - 20} x2={X0} y2={Y0 + SP + 20} stroke={CREAM} strokeWidth={6} />
            </g>
          )}
          {steam}
        </g>
      </svg>

      {/* running-oven shimmer */}
      <AbsoluteFill style={{ background: `repeating-linear-gradient(${30 + 10 * Math.sin(t)}deg, rgba(255,200,120,0) 0px, rgba(255,200,120,${0.05 * shimmer}) ${40 + 10 * Math.sin(t * 2)}px, rgba(255,200,120,0) ${90 + 20 * Math.sin(t * 1.3)}px)`, clipPath: `inset(${CAV.y}px ${1080 - CAV.x - CAV.w}px ${1920 - CAV.y - CAV.h}px ${CAV.x}px round 18px)`, backgroundPosition: `${(t * 120) % 400}px 0px` }} />
      </div>
      {/* labels in the oven */}
      <Label x={X0 - SP / 2} y={Y0 + SP + 46} color={CREAM} o={rulerOn} size={40}>
        ≈ 6 CM
      </Label>
      <Label x={CAV.x + CAV.w / 2} y={CAV.y - 52} color={ORANGE} o={interpolate(t, [T_METAL - 0.2, T_METAL + 0.2, PATTERN.start + 0.2, PATTERN.start + 0.5], [0, 1, 1, 0], clamp)} size={38}>
        WAVES BOUNCE OFF METAL
      </Label>
      <Label x={CAV.x + CAV.w / 2} y={CAV.y - 52} color={COLD} o={interpolate(t, [T_WATCH - 0.2, T_WATCH + 0.2, STOP.start, STOP.start + 0.3], [0, 1, 1, 0], clamp)} size={38}>
        ○ THE COLD SPOT
      </Label>
      <Label x={CAV.x + CAV.w / 2} y={CAV.y - 52} color={CREAM} o={interpolate(t, [0.1, 0.3, T_STOPS - 0.2, T_STOPS + 0.1], [0, 1, 1, 0], clamp) * 0} size={38}>
        TOP VIEW
      </Label>

      {/* status line under the oven */}
      <div style={{ position: "absolute", left: CAV.x - 20, top: CAV.y + CAV.h + 50, width: CAV.w + 40, textAlign: "center", fontFamily: FONT, fontWeight: 700, opacity: 1 - endA }}>
        <div style={{ fontSize: 44, letterSpacing: 3, color: spinning ? CREAM : HOT, textShadow: "0 3px 14px rgba(0,0,0,0.9)" }}>
          {t < T_STOPS + 0.3 ? "↻ PLATE SPINNING" : t < SPIN.start ? "■ PLATE STOPPED" : "↻ PLATE SPINNING AGAIN"}
        </div>
        <div style={{ marginTop: 14, fontSize: 40, letterSpacing: 2, color: DIM, textShadow: "0 3px 14px rgba(0,0,0,0.9)" }}>
          {t < T_MELTS
            ? t < T_STOPS
              ? "TOP VIEW · SIMPLIFIED"
              : "WHAT IF IT STOPS?"
            : t < WAVES.start
              ? "CHEESE MELTS IN DOTS"
              : t < T_ADD
                ? "WATER IN THE FOOD JIGGLES"
                : t < T_BETWEEN
                  ? "WAVES ADD UP: STRONG HEAT"
                  : t < SPIN.start
                    ? "BETWEEN THEM: ALMOST NONE"
                    : t < T_HOTS
                      ? "FRESH CHEESE, SPINNING"
                      : "EVERY BITE PASSES A HOT SPOT"}
        </div>
      </div>

      {/* thermometer for the cold spot */}
      <div style={{ position: "absolute", left: 836, top: 250, width: 180, whiteSpace: "nowrap", textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: 28, letterSpacing: 1, color: markColor, textShadow: "0 3px 12px rgba(0,0,0,0.9)", opacity: markOn > 0 ? 1 : 0.6 }}>COLD SPOT</div>
      <div style={{ position: "absolute", left: 892, top: thermoTop, width: 68, height: thermoH, borderRadius: 34, background: "rgba(255,255,255,0.08)", border: `5px solid ${thermo > 0.95 ? ORANGE : "rgba(255,241,220,0.4)"}`, overflow: "hidden", boxShadow: `0 0 ${60 * hit}px rgba(255,122,61,${hit})` }}>
        <div style={{ position: "absolute", left: 0, bottom: 0, width: "100%", height: fillH, background: `linear-gradient(0deg, ${COLD}, ${thermo > 0.5 ? ORANGE : COLD})` }} />
      </div>
      <div style={{ position: "absolute", left: 880, top: thermoTop + thermoH - 8, width: 92, height: 92, borderRadius: 46, background: thermo > 0.95 ? ORANGE : COLD, border: "5px solid rgba(255,241,220,0.4)" }} />
      {/* goal line */}
      <div style={{ position: "absolute", left: 876, top: thermoTop + thermoH * 0.08, width: 100, height: 6, background: CREAM, opacity: interpolate(t, [T_STEAMING - 0.3, T_STEAMING], [0.4, 1], clamp) }} />
      <div style={{ position: "absolute", left: 846, top: thermoTop + thermoH * 0.08 - 44, width: 160, textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: 26, letterSpacing: 1, color: CREAM, textShadow: "0 3px 12px rgba(0,0,0,0.9)", opacity: interpolate(t, [T_STEAMING - 0.3, T_STEAMING], [0.4, 1], clamp) }}>STEAMING</div>
      <div style={{ position: "absolute", left: 846, top: thermoTop + thermoH + 96, width: 160, textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: 30, color: thermo > 0.95 ? ORANGE : COLD, textShadow: "0 3px 12px rgba(0,0,0,0.9)" }}>
        {thermo > 0.95 ? "HOT!" : t > T_MELTS && t < SPIN.start ? "STILL COLD" : "COLD"}
      </div>

      {/* payoff */}
      <div style={{ position: "absolute", top: 1070, left: 60, width: 960, padding: "22px 0", borderRadius: 30, background: `rgba(18,10,6,${0.85 * endA})`, textAlign: "center", fontFamily: FONT }}>
        <div style={{ fontWeight: 700, fontSize: 60, letterSpacing: 2, color: CREAM, opacity: endA, transform: `translateY(${20 * (1 - endA)}px)`, textShadow: "0 4px 24px rgba(0,0,0,0.95)" }}>THE PLATE ISN'T FOR SHOW.</div>
        <div style={{ fontWeight: 700, fontSize: 80, lineHeight: 1.05, color: ORANGE, opacity: endB, transform: `scale(${0.8 + 0.2 * endB})`, textShadow: "0 6px 30px rgba(0,0,0,0.95)" }}>IT'S DODGING THE COLD.</div>
      </div>

      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 62%, rgba(0,0,0,0.45) 100%)", pointerEvents: "none" }} />
      <SeriesTag name="How It Works" n={18} accent={ORANGE} until={HOOK.end} />
      <Captions lines={timeline.lines} top={1440} accent={ORANGE} />
      <SeriesOutro name="How It Works" next={19} accent={ORANGE} />
    </AbsoluteFill>
  );
};
