import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, Line } from "../../primitives/Captions";
import { SeriesTag } from "../../primitives/SeriesTag";
import { SeriesOutro } from "../../primitives/SeriesOutro";
import { FONT, useFonts } from "../../primitives/useFonts";
import timelineJson from "../../../videos/smoke-alarm-current/timeline.json";

const timeline = timelineJson as { duration: number; lines: Line[] };
const line = (id: string) => timeline.lines.find((l) => l.id === id)!;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z']/g, "");
const wordStart = (id: string, w: string, nth = 0) => line(id).words.filter((x) => norm(x.text).startsWith(w))[nth].start;

// palette: plum-charcoal room, alarm red, ion orange (+), ion cyan (-), alpha lime, smoke grey, ceiling cream
const RED = "#ff5a4e";
const ORANGE = "#ffb020";
const CYAN = "#39d0ff";
const LIME = "#c6ff3d";
const SMOKE = "#9a948f";
const CREAM = "#f3ece2";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.inOut(Easing.cubic);
const win = (t: number, a: number, b: number, c: number, d: number) => interpolate(t, [a, b, c, d], [0, 1, 1, 0], clamp);
const rnd = (i: number) => {
  const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

const HOOK = line("hook");
const METER = line("meter");
const PUFF = line("puff");
const SOURCE = line("source");
const IONS = line("ions");
const GRAB = line("grab");
const PAYOFF = line("payoff");
const T_NOSE = wordStart("hook", "nose");
const T_CAMERA = wordStart("hook", "camera");
const T_INSIDE = wordStart("meter", "inside");
const T_LINE = wordStart("meter", "line");
const T_SCREAMS = wordStart("meter", "screams");
const T_PUFFW = wordStart("puff", "puff");
const T_CRASH = wordStart("puff", "crashes");
const T_SEALED = wordStart("source", "sealed");
const T_FIRES = wordStart("source", "fires");
const T_KNOCK = wordStart("ions", "knock");
const T_DRIFTS = wordStart("ions", "drifts");
const T_THATS = wordStart("ions", "that's");
const T_GIANTS = wordStart("grab", "giants");
const T_GRABW = wordStart("grab", "grab");
const T_STARVES = wordStart("grab", "starves");
const T_NEEDED = wordStart("payoff", "needed");
const T_STOPS = wordStart("payoff", "stops");

// ---------- chamber geometry ----------
const CX0 = 150;
const CX1 = 930;
const CY0 = 440;
const CY1 = 1180;
const PL = 200; // left plate (negative): + ions go here
const PR = 880; // right plate (positive): - ions go here
const SRC = { x: 540, y: 1120 };
const ALARM_LINE = 0.45;

const N_ION = 46;
const ION_P = 2.2;
const N_SMOKE = 8;

const Label: React.FC<{ x: number; y: number; color: string; opacity: number; size?: number; children: React.ReactNode }> = ({
  x, y, color, opacity, size = 36, children,
}) => (
  <div
    style={{
      position: "absolute", left: x, top: y, transform: "translate(-50%, -50%)", fontFamily: FONT, fontWeight: 700, fontSize: size,
      letterSpacing: 3, color, opacity, whiteSpace: "nowrap", padding: "6px 16px", borderRadius: 12,
      background: "rgba(20,12,16,0.78)", border: `2px solid ${color}66`, textShadow: "0 2px 10px rgba(0,0,0,0.9)",
    }}
  >
    {children}
  </div>
);

export const SmokeAlarmCurrent: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  // ---------- layers: outside (ceiling) and inside (chamber) ----------
  const inK = interpolate(t, [T_INSIDE - 0.35, T_INSIDE + 0.45], [0, 1], { ...clamp, easing: ease }) *
    interpolate(t, [PAYOFF.start - 0.3, PAYOFF.start + 0.5], [1, 0], { ...clamp, easing: ease });
  const hookZ = interpolate(t, [0, HOOK.end + 0.4], [1.15, 1.0], { ...clamp, easing: ease });
  const payZ = interpolate(t, [PAYOFF.start - 0.3, PAYOFF.start + 0.5, timeline.duration], [1, 1.12, 0.94], clamp);
  const outScale = (1 + 3.2 * inK) * hookZ * payZ;
  const outOpacity = interpolate(inK, [0.55, 0.9], [1, 0], clamp);
  const inScale = 0.35 + 0.65 * inK;
  const inOpacity = interpolate(inK, [0.3, 0.75], [0, 1], clamp);

  // ---------- smoke inside the chamber ----------
  const puffK = interpolate(t, [T_PUFFW, T_CRASH + 0.2], [0, 1], { ...clamp, easing: ease }) *
    interpolate(t, [SOURCE.start - 0.1, SOURCE.start + 0.7], [1, 0], clamp);
  const grabK = interpolate(t, [T_GIANTS - 0.2, T_STARVES + 0.1], [0, 1], { ...clamp, easing: ease });
  const smokeK = Math.max(puffK, grabK);

  // ---------- current meter ----------
  const flicker = 0.025 * Math.sin(t * 13) + 0.015 * Math.sin(t * 29 + 1);
  const level = Math.max(0.04, (0.86 + flicker) * (1 - 0.82 * smokeK));
  const alarm = level < ALARM_LINE;
  const blink = alarm ? (Math.floor(t * 6) % 2 === 0 ? 1 : 0.35) : 0;
  const meterOn = interpolate(t, [T_INSIDE, T_INSIDE + 0.4], [0, 1], clamp) * interpolate(t, [PAYOFF.start - 0.2, PAYOFF.start + 0.3], [1, 0], clamp);
  const linePulse = win(t, T_LINE - 0.1, T_LINE + 0.15, T_SCREAMS + 0.2, T_SCREAMS + 0.6);

  // ---------- alpha particles ----------
  const alphaHi = win(t, T_FIRES - 0.2, T_FIRES + 0.2, IONS.end, IONS.end + 0.5);
  const alphaOn = 0.35 + 0.65 * alphaHi;
  const srcHi = win(t, SOURCE.start - 0.1, SOURCE.start + 0.3, SOURCE.end + 0.3, SOURCE.end + 0.7);

  // ---------- demo collision (ions line) ----------
  const demoOn = win(t, IONS.start - 0.2, IONS.start + 0.2, T_THATS + 0.2, T_THATS + 0.6);
  const demoSplit = interpolate(t, [T_KNOCK + 0.15, T_DRIFTS + 0.8], [0, 1], { ...clamp, easing: ease });
  const demoAlpha = interpolate(t, [IONS.start, T_KNOCK + 0.15], [0, 1], clamp);
  const currentArrows = win(t, T_THATS - 0.3, T_THATS + 0.1, GRAB.start + 0.3, GRAB.start + 0.8);
  const ionDim = 1 - 0.55 * demoOn;

  // ---------- camera shake on crash / starve ----------
  const hitAmp = 12 * Math.exp(-Math.max(0, t - T_CRASH) * 6) * (t >= T_CRASH ? 1 : 0) + 16 * Math.exp(-Math.max(0, t - T_STARVES) * 5) * (t >= T_STARVES ? 1 : 0);
  const shx = Math.sin(frame * 2.3) * hitAmp + (t >= PAYOFF.start ? Math.sin(frame * 3.1) * 4 : 0);
  const shy = Math.cos(frame * 1.9) * hitAmp;

  // ---------- smoke particles in chamber ----------
  const smokeParts = new Array(N_SMOKE).fill(0).map((_, j) => {
    const baseX = CX0 + 120 + rnd(j + 40) * (CX1 - CX0 - 240);
    const baseY = CY0 + 90 + rnd(j + 70) * (CY1 - CY0 - 260);
    const x = baseX + 40 * Math.sin(t * 0.7 + j * 1.3);
    const y = baseY + 30 * Math.cos(t * 0.6 + j * 2.1);
    const show = interpolate(smokeK, [j / N_SMOKE * 0.8, j / N_SMOKE * 0.8 + 0.2], [0, 1], clamp);
    return { x, y, r: 34 + 14 * rnd(j + 5), show };
  });

  // ---------- ions ----------
  const ions = new Array(N_ION).fill(0).map((_, i) => {
    const pos = i % 2 === 0; // + ion
    const ph = rnd(i) * ION_P;
    const cyc = Math.floor((t + ph) / ION_P);
    const a = ((t + ph) % ION_P) / ION_P;
    const x0 = 420 + rnd(i * 7 + cyc * 13) * 240;
    const y0 = CY0 + 80 + rnd(i * 11 + cyc * 17) * (CY1 - CY0 - 200);
    const xt = pos ? PL + 26 : PR - 26;
    const x = x0 + (xt - x0) * a;
    const y = y0 + 20 * Math.sin(a * 6 + i);
    // captured by smoke?
    const sp = smokeParts[i % N_SMOKE];
    const captured = rnd(i + 99) < smokeK * 0.95 && sp.show > 0.5;
    const ang = rnd(i + 3) * Math.PI * 2;
    const cx = sp.x + Math.cos(ang) * (sp.r + 8);
    const cy = sp.y + Math.sin(ang) * (sp.r + 8);
    const fade = Math.min(1, a * 8, (1 - a) * 10);
    return { pos, x: captured ? cx : x, y: captured ? cy : y, captured, fade };
  });

  // ---------- outside view ----------
  const smokeRise = new Array(26).fill(0).map((_, i) => {
    const P = 1.7;
    const a = ((t + rnd(i) * P) % P) / P;
    const x = 540 + (rnd(i + 20) - 0.5) * 140 + Math.sin(a * 5 + i) * 70 * a;
    const y = 890 - a * 560;
    return { x, y, r: 30 + a * 60, o: Math.min(1, a * 5) * (1 - a) * 0.75 };
  });
  const noseChip = interpolate(t, [T_NOSE, T_NOSE + 0.25], [0, 1], clamp) * win(t, 0, 0.01, HOOK.end, HOOK.end + 0.3);
  const camChip = interpolate(t, [T_CAMERA, T_CAMERA + 0.25], [0, 1], clamp) * win(t, 0, 0.01, HOOK.end, HOOK.end + 0.3);
  const strike = (t0: number) => interpolate(t, [t0 + 0.3, t0 + 0.6], [0, 1], clamp);
  const qOn = win(t, -1, -0.5, HOOK.end, HOOK.end + 0.4);
  const payAlarm = t >= PAYOFF.start - 0.3;
  const ledOn = payAlarm ? (Math.floor(t * 4) % 2 === 0 ? 1 : 0.3) : 0.25 + 0.15 * Math.sin(t * 3);
  const waves = payAlarm ? 1 : 0;
  const neededOn = interpolate(t, [T_NEEDED - 0.4, T_NEEDED], [0, 1], clamp) * win(t, 0, 0.1, timeline.duration - 1.95, timeline.duration - 1.75);
  const outCam = `translate(${540 + shx} ${360 + shy}) scale(${1.25 * outScale}) translate(-540 -300)`;
  const inCam = `translate(${540 + shx} ${810 + shy}) scale(${inScale}) translate(-540 -810)`;

  return (
    <AbsoluteFill style={{ background: "linear-gradient(180deg, #2a1d22 0%, #1a1216 45%, #0d090b 100%)", overflow: "hidden" }}>
      <Audio src={staticFile("smoke-alarm-current/narration.wav")} />
      <Audio src={staticFile("smoke-alarm-current/bed.wav")} volume={0.6} />
      {/* alarm-red wash when it trips */}
      <AbsoluteFill style={{ background: RED, opacity: 0.16 * blink * inOpacity + (payAlarm ? 0.1 * ledOn : 0) }} />

      {/* ================= OUTSIDE: ceiling, alarm, toaster smoke ================= */}
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, opacity: outOpacity }}>
        <g transform={outCam}>
          <rect x={-200} y={-200} width={1480} height={430} fill="#d9cfc2" />
          <rect x={-200} y={222} width={1480} height={14} fill="#b9ad9f" />
          {/* smoke rising */}
          {smokeRise.map((p, i) => (
            <circle key={i} cx={p.x} cy={p.y} r={p.r} fill={SMOKE} opacity={p.o} />
          ))}
          {/* alarm unit (generic) */}
          <ellipse cx={540} cy={236} rx={200} ry={22} fill="#e9e4dd" />
          <path d="M 340 236 Q 340 330 540 334 Q 740 330 740 236 Z" fill="#f6f3ee" stroke="#cfc8bf" strokeWidth={3} />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <line key={i} x1={420 + i * 48} y1={262} x2={420 + i * 48} y2={300} stroke="#c9c1b6" strokeWidth={6} strokeLinecap="round" />
          ))}
          <circle cx={540} cy={318} r={11} fill={RED} opacity={ledOn} />
          <circle cx={540} cy={318} r={24} fill={RED} opacity={ledOn * 0.3} />
          {waves > 0 && [0, 1, 2].map((i) => {
            const a = ((t * 1.4 + i / 3) % 1);
            return <path key={i} d={`M ${540 - 260 - a * 160} ${300 + a * 40} Q 540 ${420 + a * 260} ${540 + 260 + a * 160} ${300 + a * 40}`} fill="none" stroke={RED} strokeWidth={8} opacity={(1 - a) * 0.8} />;
          })}
          {/* toaster (generic) */}
          <rect x={400} y={890} width={280} height={150} rx={40} fill="#b8bcc4" />
          <rect x={440} y={878} width={70} height={22} rx={8} fill="#3a2a22" />
          <rect x={570} y={878} width={70} height={22} rx={8} fill="#3a2a22" />
          <rect x={655} y={930} width={40} height={16} rx={6} fill="#555" />
          <rect x={360} y={1038} width={360} height={14} rx={7} fill="#4a3a34" />
        </g>
      </svg>

      {/* ================= INSIDE: ionization chamber ================= */}
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, opacity: inOpacity }}>
        <g transform={inCam}>
          <rect x={CX0} y={CY0} width={CX1 - CX0} height={CY1 - CY0} rx={36} fill="#1f171b" stroke="#6a5a5f" strokeWidth={6} />
          {/* plates */}
          <rect x={PL - 26} y={CY0 + 30} width={26} height={CY1 - CY0 - 60} rx={8} fill="#8a96a8" />
          <rect x={PR} y={CY0 + 30} width={26} height={CY1 - CY0 - 60} rx={8} fill="#8a96a8" />
          {/* wires to the meter */}
          <path d={`M ${PL - 13} ${CY0 + 30} L ${PL - 13} 330 L 300 330`} fill="none" stroke="#8a96a8" strokeWidth={8} />
          <path d={`M ${PR + 13} ${CY0 + 30} L ${PR + 13} 330 L 780 330`} fill="none" stroke="#8a96a8" strokeWidth={8} />
          {currentArrows > 0 && [0, 1, 2, 3].map((i) => {
            const a = ((t * 0.9 + i / 4) % 1);
            const pts = a < 0.5
              ? { x: PL - 13, y: CY0 + 30 - (CY0 + 30 - 330) * (a / 0.5) }
              : { x: PL - 13 + (300 - PL + 13) * ((a - 0.5) / 0.5), y: 330 };
            return <circle key={i} cx={pts.x} cy={pts.y} r={13} fill={LIME} opacity={currentArrows} />;
          })}
          {/* source capsule */}
          <rect x={SRC.x - 70} y={SRC.y - 18} width={140} height={44} rx={16} fill="#5d5a54" stroke={LIME} strokeWidth={3 + 4 * srcHi} />
          <circle cx={SRC.x} cy={SRC.y + 2} r={12 + 4 * srcHi} fill={LIME} opacity={0.6 + 0.4 * srcHi} />
          {/* alpha streaks */}
          {new Array(9).fill(0).map((_, i) => {
            const P = 0.7;
            const a = ((t + rnd(i + 200) * P) % P) / P;
            const ang = -Math.PI / 2 + (rnd(i + 300 + Math.floor((t + rnd(i + 200) * P) / P)) - 0.5) * 1.6;
            const r0 = 30 + a * 300;
            const r1 = r0 + 60;
            return (
              <line key={i} x1={SRC.x + Math.cos(ang) * r0} y1={SRC.y + Math.sin(ang) * r0} x2={SRC.x + Math.cos(ang) * r1} y2={SRC.y + Math.sin(ang) * r1}
                stroke={LIME} strokeWidth={6} strokeLinecap="round" opacity={alphaOn * (1 - a)} />
            );
          })}
          <rect x={CX0 + 6} y={CY0 + 6} width={CX1 - CX0 - 12} height={CY1 - CY0 - 12} rx={32} fill={SMOKE} opacity={0.32 * smokeK} />
          {/* smoke particles */}
          {smokeParts.map((p, j) => (
            <g key={j} opacity={p.show}>
              <circle cx={p.x} cy={p.y} r={p.r * (0.6 + 0.4 * p.show)} fill={SMOKE} />
              <circle cx={p.x - p.r * 0.3} cy={p.y - p.r * 0.3} r={p.r * 0.35} fill="#b9b3ad" />
            </g>
          ))}
          {/* ions */}
          {ions.map((o, i) => (
            <g key={i} opacity={(o.captured ? 1 : o.fade) * ionDim}>
              <circle cx={o.x} cy={o.y} r={15} fill={o.pos ? ORANGE : CYAN} />
              <text x={o.x} y={o.y + 8} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={24} fill="#1a1216">{o.pos ? "+" : "−"}</text>
            </g>
          ))}
          {/* demo collision */}
          {demoOn > 0.01 && (() => {
            const mx = 540;
            const my = 780;
            const ax = SRC.x + (mx - SRC.x) * demoAlpha;
            const ay = SRC.y + (my - SRC.y) * demoAlpha;
            return (
              <g opacity={demoOn}>
                {demoAlpha < 1 && <circle cx={ax} cy={ay} r={16} fill={LIME} />}
                {demoSplit <= 0 && <circle cx={mx} cy={my} r={56} fill="#d8d2ca" />}
                {demoSplit > 0 && (
                  <>
                    <circle cx={mx - 230 * demoSplit} cy={my} r={50} fill={ORANGE} />
                    <text x={mx - 230 * demoSplit} y={my + 16} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={54} fill="#1a1216">+</text>
                    <circle cx={mx + 230 * demoSplit} cy={my} r={30} fill={CYAN} />
                    <text x={mx + 230 * demoSplit} y={my + 12} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={40} fill="#1a1216">−</text>
                    <circle cx={mx} cy={my} r={60 + 140 * demoSplit} fill="none" stroke={LIME} strokeWidth={6} opacity={1 - demoSplit} />
                  </>
                )}
              </g>
            );
          })()}
          {/* plate signs */}
          <text x={PL - 13} y={CY1 + 70} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={64} fill={CYAN}>−</text>
          <text x={PR + 13} y={CY1 + 70} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={64} fill={ORANGE}>+</text>
        </g>
      </svg>

      {/* ---------- current meter (screen space) ---------- */}
      <div style={{ position: "absolute", left: 300, top: 262, width: 480, height: 136, opacity: meterOn * inOpacity, fontFamily: FONT }}>
        <div style={{ position: "absolute", inset: 0, borderRadius: 20, background: "rgba(20,12,16,0.88)", border: `3px solid ${alarm ? RED : "#6a5a5f"}` }} />
        <div style={{ position: "absolute", left: 24, top: 12, color: CREAM, fontSize: 34, fontWeight: 700, letterSpacing: 3 }}>
          CURRENT {alarm && <span style={{ color: RED, opacity: blink }}>· ALARM!</span>}
        </div>
        <div style={{ position: "absolute", left: 24, right: 24, top: 66, height: 44, borderRadius: 22, background: "rgba(255,255,255,0.1)" }}>
          <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${level * 100}%`, borderRadius: 22, background: alarm ? RED : LIME }} />
          <div style={{ position: "absolute", left: `${ALARM_LINE * 100}%`, top: -14, bottom: -14, width: 6 + 6 * linePulse, marginLeft: -3, background: RED, boxShadow: `0 0 ${10 + 30 * linePulse}px ${RED}` }} />
        </div>
      </div>

      {/* ---------- labels ---------- */}
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, transform: `translate(${shx}px, ${shy}px)` }}>
        <Label x={250} y={640} color={CREAM} opacity={noseChip * outOpacity} size={40}>
          <span style={{ textDecoration: strike(T_NOSE) > 0.5 ? "line-through" : "none", textDecorationColor: RED, textDecorationThickness: 5 }}>NOSE</span>
        </Label>
        <Label x={830} y={640} color={CREAM} opacity={camChip * outOpacity} size={40}>
          <span style={{ textDecoration: strike(T_CAMERA) > 0.5 ? "line-through" : "none", textDecorationColor: RED, textDecorationThickness: 5 }}>CAMERA</span>
        </Label>
        <Label x={540} y={1360} color={CREAM} size={50} opacity={qOn}>HOW DOES IT KNOW?</Label>
        <Label x={540} y={1265} color={LIME} size={36} opacity={win(t, T_INSIDE + 0.3, T_INSIDE + 0.7, PUFF.start - 0.1, PUFF.start + 0.2) * inOpacity}>STEADY CURRENT</Label>
        <Label x={540} y={1265} color={RED} size={44} opacity={win(t, T_PUFFW - 0.1, T_PUFFW + 0.2, SOURCE.start - 0.1, SOURCE.start + 0.2) * inOpacity}>SMOKE IN</Label>
        <Label x={540} y={1265} color={LIME} size={36} opacity={srcHi * inOpacity * (1 - demoOn)}>AMERICIUM (SEALED)</Label>
        <Label x={540} y={950} color={LIME} size={36} opacity={win(t, T_FIRES, T_FIRES + 0.3, SOURCE.end + 0.2, SOURCE.end + 0.5) * inOpacity}>ALPHA PARTICLES</Label>
        <Label x={310} y={880} color={ORANGE} size={36} opacity={demoOn * interpolate(demoSplit, [0.4, 0.7], [0, 1], clamp) * inOpacity}>CHARGED AIR</Label>
        <Label x={770} y={880} color={CYAN} size={36} opacity={demoOn * interpolate(demoSplit, [0.4, 0.7], [0, 1], clamp) * inOpacity}>ELECTRON</Label>
        <Label x={540} y={1265} color={LIME} size={40} opacity={currentArrows * inOpacity}>THAT'S THE CURRENT</Label>
        <Label x={540} y={1265} color={SMOKE} size={40} opacity={win(t, T_GIANTS - 0.1, T_GIANTS + 0.2, T_GRABW + 0.6, T_GRABW + 0.9) * inOpacity}>GIANT SMOKE PARTICLES</Label>
        <Label x={540} y={1265} color={RED} size={46} opacity={win(t, T_STARVES - 0.1, T_STARVES + 0.15, GRAB.end + 0.2, GRAB.end + 0.5) * inOpacity}>CURRENT STARVED</Label>
        <Label x={540} y={700} color={RED} size={50} opacity={neededOn}>NO NOSE NEEDED</Label>
        <Label x={540} y={800} color={CREAM} size={38} opacity={interpolate(t, [T_STOPS, T_STOPS + 0.3], [0, 1], clamp) * win(t, 0, 0.1, timeline.duration - 1.95, timeline.duration - 1.75)}>JUST A CURRENT THAT STOPS</Label>
      </div>

      <SeriesTag name="How It Works" n={23} accent={RED} until={HOOK.end} />
      <Captions lines={timeline.lines} top={1440} accent={RED} />
      <SeriesOutro name="How It Works" next={24} accent={RED} />
    </AbsoluteFill>
  );
};
