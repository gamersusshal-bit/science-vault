import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, Line } from "../../primitives/Captions";
import { SeriesTag } from "../../primitives/SeriesTag";
import { SeriesOutro } from "../../primitives/SeriesOutro";
import { FONT, useFonts } from "../../primitives/useFonts";
import timelineJson from "../../../videos/screen-yellow/timeline.json";

const timeline = timelineJson as { duration: number; lines: Line[] };
const line = (id: string) => timeline.lines.find((l) => l.id === id)!;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z']/g, "");
const wordStart = (id: string, w: string) => line(id).words.find((x) => norm(x.text).startsWith(w))!.start;

// palette: cool graphite glass, yellow accent, pure screen primaries
const YEL = "#ffd31a";
const RED = "#ff3b3b";
const GRN = "#2dff6a";
const BLU = "#3b6bff";
const CREAM = "#f4f6ff";
const DIM = "rgba(244,246,255,0.7)";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.inOut(Easing.cubic);

const HOOK = line("hook");
const ZOOM = line("zoom");
const KILL = line("kill");
const CONES = line("cones");
const TRICK = line("trick");
const BRAIN = line("brain");
const PAYOFF = line("payoff");
const T_ZOOMW = wordStart("zoom", "zoom");
const T_RED1 = wordStart("zoom", "red");
const T_METER = wordStart("zoom", "meter");
const T_KG = wordStart("kill", "green");
const T_BANANA = wordStart("kill", "banana");
const T_KR = KILL.words.filter((w) => norm(w.text).startsWith("red"))[1].start;
const T_KILL2 = KILL.words.filter((w) => norm(w.text).startsWith("kill"))[1].start;
const T_THREE = wordStart("cones", "three");
const T_REAL = wordStart("cones", "real");
const T_TWO = wordStart("cones", "two");
const T_TRED = wordStart("trick", "red");
const T_TGREEN = wordStart("trick", "green");
const T_SAMEP = wordStart("trick", "same");
const T_SIGNAL = wordStart("brain", "signal");
const T_YELLOW = BRAIN.words.filter((w) => norm(w.text).startsWith("yellow"))[0].start;
const T_EYES = wordStart("payoff", "eyes");

// ---------- the phone screen (screen coordinates = canvas coordinates at zoom 1) ----------
const S = { x: 250, y: 360, w: 580, h: 1000 };
const C1 = { x: 540, y: 520, r: 330 };
const C2 = { x: 540, y: 330, r: 420 };
const BX0 = 270;
const BX1 = 810;
const inBanana = (x: number, y: number) =>
  x > BX0 && x < BX1 && Math.hypot(x - C1.x, y - C1.y) < C1.r && Math.hypot(x - C2.x, y - C2.y) > C2.r;
const BANANA = [1, 0.85, 0];
const BG = [0.08, 0.14, 0.42];
const P = 8; // pixel pitch in screen units
const F = { x: 540, y: 800 }; // zoom focus (inside the banana)

const zoomAt = (t: number) => {
  const lz = interpolate(
    t,
    [0, HOOK.end, T_ZOOMW, T_ZOOMW + 1.4, T_BANANA - 0.2, T_BANANA + 0.5, CONES.start, CONES.start + 0.9],
    [0, Math.log(1.04), Math.log(1.04), Math.log(16), Math.log(30), Math.log(0.95), Math.log(0.97), Math.log(0.3)],
    { ...clamp, easing: ease },
  );
  return Math.exp(lz);
};
const viewAt = (t: number) => ({
  x: interpolate(t, [CONES.start, CONES.start + 0.9], [540, 140], { ...clamp, easing: ease }),
  y: interpolate(t, [CONES.start, CONES.start + 0.9], [800, 650], { ...clamp, easing: ease }),
});

const rgbStr = (c: number[]) => `rgb(${Math.round(255 * c[0])},${Math.round(255 * c[1])},${Math.round(255 * c[2])})`;

const Label: React.FC<{ x: number; y: number; color: string; o: number; size?: number; children: React.ReactNode }> = ({ x, y, color, o, size = 36, children }) =>
  o <= 0.001 ? null : (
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

// a wavy beam from (x1,y1) to (x2,y2)
const Wave: React.FC<{ x1: number; y1: number; x2: number; y2: number; color: string; t: number; o: number; wl?: number; amp?: number }> = ({ x1, y1, x2, y2, color, t, o, wl = 46, amp = 14 }) => {
  if (o <= 0.01) return null;
  const len = Math.hypot(x2 - x1, y2 - y1);
  const ux = (x2 - x1) / len;
  const uy = (y2 - y1) / len;
  const pts: string[] = [];
  for (let s = 0; s <= len * o; s += 6) {
    const w = amp * Math.sin((2 * Math.PI * s) / wl - t * 12);
    pts.push(`${s === 0 ? "M" : "L"} ${(x1 + ux * s - uy * w).toFixed(1)} ${(y1 + uy * s + ux * w).toFixed(1)}`);
  }
  return <path d={pts.join(" ")} fill="none" stroke={color} strokeWidth={8} strokeLinecap="round" style={{ filter: `drop-shadow(0 0 10px ${color})` }} />;
};

export const ScreenYellow: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  // channel gains (the "kill" demonstration)
  const gG = 1 - interpolate(t, [T_KG, T_KG + 0.2], [0, 1], clamp) * (1 - interpolate(t, [T_KILL2, T_KILL2 + 0.2], [0, 1], clamp));
  const gR = 1 - interpolate(t, [T_KR - 0.1, T_KR + 0.1], [0, 1], clamp) * (1 - interpolate(t, [CONES.start, CONES.start + 0.3], [0, 1], clamp));
  const gains = [gR, gG, 1];
  const wake = interpolate(t, [0, 0.35], [0.15, 1], clamp);
  const glowYellow = interpolate(t, [T_YELLOW - 0.1, T_YELLOW + 0.3], [0, 1], clamp);
  const bananaCol = BANANA.map((v, i) => v * gains[i] * wake);
  const bgCol = BG.map((v, i) => v * gains[i] * wake);

  const Z = zoomAt(t);
  const V = viewAt(t);
  const pixOn = interpolate(Z, [4, 9], [0, 1], clamp);

  // pixel grid in the visible window
  const pixels: React.ReactNode[] = [];
  if (pixOn > 0.01) {
    const x0 = Math.floor((F.x - V.x / Z) / P) * P;
    const x1 = F.x + (1080 - V.x) / Z;
    const y0 = Math.floor((F.y - V.y / Z) / P) * P;
    const y1 = F.y + (1920 - V.y) / Z;
    for (let y = Math.max(S.y, y0); y < Math.min(S.y + S.h, y1); y += P)
      for (let x = Math.max(S.x, x0); x < Math.min(S.x + S.w, x1); x += P) {
        const c = inBanana(x + P / 2, y + P / 2) ? bananaCol : bgCol;
        const sw = P / 3;
        [0, 1, 2].forEach((k) => {
          const v = c[k];
          pixels.push(<rect key={`${x}_${y}_${k}`} x={x + k * sw + 0.25} y={y + 0.4} width={sw - 0.5} height={P - 0.8} rx={0.6} fill={[RED, GRN, BLU][k]} opacity={(0.12 + 0.88 * v) * (0.85 + 0.15 * Math.sin(t * 5 + x * 0.05 + y * 0.03))} />);
        });
      }
  }

  // eye world
  const eyeOn = interpolate(t, [CONES.start + 0.2, CONES.start + 0.9], [0, 1], { ...clamp, easing: ease });
  const EYE = { x: 470, y: 640, r: 150 };
  const BR = { x: 850, y: 640 };
  const lampOn = interpolate(t, [T_REAL - 0.3, T_REAL + 0.1, TRICK.start + 0.2, TRICK.start + 0.6], [0, 1, 1, 0], clamp);
  const yBeam = interpolate(t, [T_REAL - 0.1, T_REAL + 0.6, TRICK.start + 0.2, TRICK.start + 0.6], [0, 1, 1, 0], clamp);
  const rBeam = interpolate(t, [T_TRED - 0.1, T_TRED + 0.5], [0, 1], clamp) * (1 - interpolate(t, [PAYOFF.start + 0.3, PAYOFF.start + 0.8], [0, 0.6], clamp));
  const gBeam = interpolate(t, [T_TGREEN - 0.1, T_TGREEN + 0.5], [0, 1], clamp) * (1 - interpolate(t, [PAYOFF.start + 0.3, PAYOFF.start + 0.8], [0, 0.6], clamp));
  const REF = [0.82, 0.68, 0.03];
  const real = interpolate(t, [T_REAL + 0.2, T_TWO + 0.2, TRICK.start + 0.1, TRICK.start + 0.5], [0, 1, 1, 0], { ...clamp, easing: ease });
  const scr = [interpolate(t, [T_TRED, T_TRED + 0.7], [0, 1], { ...clamp, easing: ease }), interpolate(t, [T_TGREEN, T_SAMEP + 0.2], [0, 1], { ...clamp, easing: ease }), 0];
  const refOn = interpolate(t, [T_TWO, T_TWO + 0.4], [0, 1], clamp) * (1 - interpolate(t, [PAYOFF.start, PAYOFF.start + 0.4], [0, 1], clamp));
  const barsAppear = (k: number) => interpolate(t, [T_THREE - 0.1 + k * 0.15, T_THREE + 0.3 + k * 0.15], [0, 1], { ...clamp, easing: ease });
  const level = (k: number) => {
    const idle = 0.05 + 0.02 * Math.sin(t * 7 + k * 2);
    return Math.max(idle, REF[k] * Math.max(real, scr[k])) + 0.03 * Math.sin(t * 9 + k * 1.7);
  };
  const sameOn = interpolate(t, [T_SAMEP, T_SAMEP + 0.3, PAYOFF.start, PAYOFF.start + 0.3], [0, 1, 1, 0], clamp);
  const signalOn = interpolate(t, [BRAIN.start, BRAIN.start + 0.3], [0, 1], clamp) * (1 - interpolate(t, [PAYOFF.start, PAYOFF.start + 0.5], [0, 0.7], clamp));
  const hit = interpolate(t, [T_YELLOW, T_YELLOW + 0.1, T_YELLOW + 0.9], [0, 1, 0], clamp);
  const endA = interpolate(t, [PAYOFF.start - 0.1, PAYOFF.start + 0.4], [0, 1], clamp);
  const endB = interpolate(t, [wordStart("payoff", "it's") - 0.15, wordStart("payoff", "it's") + 0.3], [0, 1], clamp);

  // match meter
  const meterOn = interpolate(t, [T_METER - 0.3, T_METER + 0.1], [0, 1], clamp) * (1 - endA);
  const match = interpolate(t, [T_TWO, T_TWO + 0.5, T_TRED, T_SAMEP + 0.3, T_SIGNAL, T_YELLOW + 0.1], [0, 0.3, 0.3, 0.85, 0.85, 1], { ...clamp, easing: ease });

  const BARS_Y = 1250;
  const BAR_H = 280;
  const barX = [300, 540, 780];
  const barCol = [RED, GRN, BLU];
  const barName = ["RED", "GREEN", "BLUE"];
  const barsOn = Math.min(1, eyeOn) * (1 - endA);

  const camShake = 6 * hit * Math.sin(t * 60);

  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 35%, #1d2733 0%, #10161e 55%, #06090d 100%)", overflow: "hidden" }}>
      <Audio src={staticFile("screen-yellow/narration.wav")} />
      <Audio src={staticFile("screen-yellow/bed.wav")} volume={0.6} />
      {/* faint diagonal glass sheen moving, so the background lives */}
      <AbsoluteFill style={{ background: `linear-gradient(115deg, rgba(255,255,255,0) ${20 + ((t * 9) % 60)}%, rgba(255,255,255,0.035) ${28 + ((t * 9) % 60)}%, rgba(255,255,255,0) ${36 + ((t * 9) % 60)}%)` }} />

      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, transform: `translateX(${camShake}px)` }}>
        <defs>
          <mask id="crescent">
            <rect x={0} y={0} width={1080} height={1920} fill="black" />
            <circle cx={C1.x} cy={C1.y} r={C1.r} fill="white" />
            <circle cx={C2.x} cy={C2.y} r={C2.r} fill="black" />
            <rect x={0} y={0} width={BX0} height={1920} fill="black" />
            <rect x={BX1} y={0} width={400} height={1920} fill="black" />
          </mask>
          <clipPath id="scr">
            <rect x={S.x} y={S.y} width={S.w} height={S.h} rx={30} />
          </clipPath>
        </defs>
        <g transform={`translate(${V.x} ${V.y}) scale(${Z}) translate(${-F.x} ${-F.y})`}>
          {/* phone body */}
          <rect x={S.x - 34} y={S.y - 60} width={S.w + 68} height={S.h + 120} rx={80} fill="#1a1d22" stroke="#5a6170" strokeWidth={6} />
          <rect x={S.x + S.w / 2 - 60} y={S.y - 36} width={120} height={16} rx={8} fill="#000" />
          <g clipPath="url(#scr)">
            <rect x={S.x} y={S.y} width={S.w} height={S.h} fill={rgbStr(bgCol)} />
            <rect x={0} y={0} width={1080} height={1920} fill={rgbStr(bananaCol)} mask="url(#crescent)" />
            {/* stem and tip */}
            <rect x={BX1 - 14} y={600} width={34} height={70} rx={10} fill={rgbStr([0.45 * gains[0] * wake, 0.33 * gains[1] * wake, 0.05 * wake])} transform={`rotate(-30 ${BX1} 640)`} />
            <circle cx={BX0 + 6} cy={680} r={14} fill={rgbStr([0.35 * gains[0] * wake, 0.25 * gains[1] * wake, 0.04 * wake])} />
            {/* banana highlight */}
            <path d={`M 340 760 Q 540 900 740 760`} fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth={10} strokeLinecap="round" opacity={1 - pixOn} />
            {/* glow when the brain sees yellow */}
            <circle cx={540} cy={760} r={260} fill={YEL} opacity={0.18 * glowYellow * (0.7 + 0.3 * Math.sin(t * 6))} />
            {pixOn > 0.01 && (
              <g opacity={pixOn}>
                <rect x={S.x} y={S.y} width={S.w} height={S.h} fill="#000" />
                {pixels}
              </g>
            )}
          </g>
        </g>

        {/* magnifier lens teaser in the hook */}
        {(() => {
          const lo = interpolate(t, [0.9, 1.3, T_ZOOMW - 0.1, T_ZOOMW + 0.3], [0, 1, 1, 0], clamp);
          if (lo <= 0.01) return null;
          const lx = 540 + 170 * Math.sin((t - 1) * 1.4);
          const ly = 760 + 40 * Math.cos((t - 1) * 1.4);
          const R = 120;
          const q = 18;
          const cells: React.ReactNode[] = [];
          for (let yy = ly - R; yy < ly + R; yy += q)
            for (let xx = lx - R; xx < lx + R; xx += q) {
              const c = inBanana(xx + q / 2, yy + q / 2) ? bananaCol : bgCol;
              [0, 1, 2].forEach((k) => cells.push(<rect key={`${xx}_${yy}_${k}`} x={xx + (k * q) / 3 + 0.8} y={yy + 1.2} width={q / 3 - 1.6} height={q - 2.4} rx={1.5} fill={[RED, GRN, BLU][k]} opacity={0.1 + 0.9 * c[k]} />));
            }
          return (
            <g opacity={lo}>
              <clipPath id="lens"><circle cx={lx} cy={ly} r={R} /></clipPath>
              <g clipPath="url(#lens)"><rect x={lx - R} y={ly - R} width={2 * R} height={2 * R} fill="#000" />{cells}</g>
              <circle cx={lx} cy={ly} r={R} fill="none" stroke="#d9dde6" strokeWidth={12} />
              <line x1={lx + R * 0.72} y1={ly + R * 0.72} x2={lx + R * 1.35} y2={ly + R * 1.35} stroke="#8a91a0" strokeWidth={26} strokeLinecap="round" />
            </g>
          );
        })()}
        {/* eye world */}
        {eyeOn > 0.01 && (
          <g opacity={eyeOn}>
            {/* real-yellow lamp */}
            {lampOn > 0.01 && (
              <g opacity={lampOn}>
                <circle cx={140} cy={400} r={46} fill={YEL} style={{ filter: `drop-shadow(0 0 24px ${YEL})` }} />
                <rect x={118} y={444} width={44} height={30} rx={6} fill="#5a6170" />
              </g>
            )}
            <Wave x1={180} y1={420} x2={EYE.x - EYE.r + 20} y2={EYE.y - 10} color={YEL} t={t} o={yBeam} wl={52} />
            <Wave x1={240} y1={630} x2={EYE.x - EYE.r + 20} y2={EYE.y - 4} color={RED} t={t} o={rBeam} wl={62} amp={12} />
            <Wave x1={240} y1={670} x2={EYE.x - EYE.r + 20} y2={EYE.y + 10} color={GRN} t={t + 0.3} o={gBeam} wl={42} amp={12} />
            {/* eye, side view */}
            <circle cx={EYE.x} cy={EYE.y} r={EYE.r} fill="#f3f1ec" stroke="#c9c2b6" strokeWidth={6} />
            <path d={`M ${EYE.x + 60} ${EYE.y - EYE.r + 14} A ${EYE.r - 12} ${EYE.r - 12} 0 0 1 ${EYE.x + 60} ${EYE.y + EYE.r - 14}`} fill="none" stroke={glowYellow > 0.1 ? YEL : "#e2687a"} strokeWidth={14} opacity={0.8} />
            <ellipse cx={EYE.x - EYE.r + 18} cy={EYE.y} rx={22} ry={70} fill="#2b6f8f" />
            <ellipse cx={EYE.x - EYE.r + 14} cy={EYE.y} rx={10} ry={30} fill="#05080c" />
            <ellipse cx={EYE.x - EYE.r + 52} cy={EYE.y} rx={22} ry={52} fill="rgba(200,230,255,0.55)" />
            {/* optic nerve */}
            <path d={`M ${EYE.x + EYE.r - 6} ${EYE.y + 20} C ${EYE.x + EYE.r + 60} ${EYE.y + 40}, ${BR.x - 160} ${BR.y + 30}, ${BR.x - 110} ${BR.y}`} fill="none" stroke="#e8a9b6" strokeWidth={18} strokeLinecap="round" />
            {signalOn > 0.01 &&
              [0, 1, 2, 3].map((k) => {
                const ph = (t * 1.3 + k / 4) % 1;
                const x = EYE.x + EYE.r + ph * (BR.x - 110 - EYE.x - EYE.r);
                const y = EYE.y + 25 - ph * 25 + Math.sin(ph * Math.PI) * 20;
                return <circle key={k} cx={x} cy={y} r={13} fill={match > 0.95 ? YEL : CREAM} opacity={signalOn} />;
              })}
            {/* brain */}
            <ellipse cx={BR.x} cy={BR.y} rx={110} ry={90} fill={glowYellow > 0.05 ? `rgba(255,211,26,${0.3 + 0.6 * glowYellow})` : "#e8a9b6"} stroke="#b87383" strokeWidth={6} style={{ filter: glowYellow > 0.05 ? `drop-shadow(0 0 ${30 * glowYellow}px ${YEL})` : undefined }} />
            <path d={`M ${BR.x} ${BR.y - 88} C ${BR.x - 14} ${BR.y - 30}, ${BR.x + 14} ${BR.y + 30}, ${BR.x} ${BR.y + 88}`} fill="none" stroke="#b87383" strokeWidth={5} />
            <path d={`M ${BR.x - 80} ${BR.y - 20} q 30 -30 60 0 M ${BR.x + 20} ${BR.y + 20} q 30 -30 60 0 M ${BR.x - 70} ${BR.y + 40} q 25 -20 50 0`} fill="none" stroke="#b87383" strokeWidth={5} strokeLinecap="round" />
          </g>
        )}

        {/* cone bars */}
        {barsOn > 0.01 &&
          [0, 1, 2].map((k) => {
            const a = barsAppear(k);
            const lv = level(k) * a;
            return (
              <g key={k} opacity={barsOn * a}>
                <rect x={barX[k] - 60} y={BARS_Y - BAR_H} width={120} height={BAR_H} rx={22} fill="rgba(255,255,255,0.07)" stroke="rgba(244,246,255,0.35)" strokeWidth={4} />
                <rect x={barX[k] - 52} y={BARS_Y - 8 - (BAR_H - 16) * lv} width={104} height={(BAR_H - 16) * lv} rx={16} fill={barCol[k]} style={{ filter: lv > 0.3 ? `drop-shadow(0 0 ${18 * lv}px ${barCol[k]})` : undefined }} />
                {/* real-yellow reference mark */}
                <line x1={barX[k] - 78} x2={barX[k] + 78} y1={BARS_Y - 8 - (BAR_H - 16) * REF[k]} y2={BARS_Y - 8 - (BAR_H - 16) * REF[k]} stroke={YEL} strokeWidth={6} strokeDasharray="12 8" opacity={refOn} />
              </g>
            );
          })}
      </svg>

      {/* hook label */}
      <Label x={540} y={262} color={YEL} o={interpolate(t, [0.3, 0.6, HOOK.end - 0.2, HOOK.end + 0.1], [0, 1, 1, 0], clamp)} size={44}>
        0 YELLOW PIXELS?
      </Label>
      {/* RGB switches during the zoom and kill */}
      {(() => {
        const o = interpolate(t, [T_RED1 - 0.2, T_RED1 + 0.2, CONES.start, CONES.start + 0.3], [0, 1, 1, 0], clamp);
        if (o <= 0.01) return null;
        return (
          <div style={{ position: "absolute", left: 90, top: 1225, width: 760, display: "flex", justifyContent: "space-between", opacity: o, fontFamily: FONT, fontWeight: 700 }}>
            {[0, 1, 2].map((k) => {
              const on = (k === 2 ? (t < KILL.start ? 0 : 0) : gains[k]) > 0.5;
              const isOn = k === 2 ? false : on;
              return (
                <div key={k} style={{ width: 230, padding: "14px 0", borderRadius: 26, textAlign: "center", fontSize: 38, letterSpacing: 2, color: isOn ? "#0a0d12" : DIM, background: isOn ? barCol[k] : "rgba(10,13,18,0.85)", border: `4px solid ${barCol[k]}`, boxShadow: isOn ? `0 0 30px ${barCol[k]}` : "none" }}>
                  {barName[k]} {isOn ? "ON" : "OFF"}
                </div>
              );
            })}
          </div>
        );
      })()}
      <Label x={540} y={1170} color={CREAM} o={interpolate(t, [T_BANANA, T_BANANA + 0.3, CONES.start - 0.1, CONES.start + 0.2], [0, 1, 1, 0], clamp)} size={44}>
        {t < T_KR ? "NO GREEN: RED BANANA" : "NO RED: GREEN BANANA"}
      </Label>

      {/* eye-world labels */}
      <Label x={EYE.x} y={EYE.y - EYE.r - 46} color={CREAM} o={eyeOn * (1 - endA) * (t < BRAIN.start ? 1 : 0.0)} size={36}>
        YOUR EYE
      </Label>
      <Label x={BR.x} y={BR.y - 130} color={glowYellow > 0.3 ? YEL : CREAM} o={eyeOn} size={38}>
        {glowYellow > 0.3 ? "YELLOW!" : "BRAIN"}
      </Label>
      <Label x={190} y={330} color={YEL} o={lampOn * eyeOn} size={34}>
        REAL YELLOW LIGHT
      </Label>
      <Label x={185} y={868} color={DIM} o={eyeOn * (1 - endA) * interpolate(t, [T_TRED - 0.3, T_TRED], [0.5, 1], clamp)} size={26}>
        SCREEN: RED + GREEN
      </Label>
      <Label x={560} y={918} color={CREAM} o={barsOn * barsAppear(0)} size={34}>
        {t < T_REAL ? "3 KINDS OF CONES" : t < TRICK.start ? "REAL YELLOW: RED + GREEN CONES" : t < T_SAMEP ? "SCREEN LIGHT…" : "SAME PAIR, SAME MIX ✓"}
      </Label>
      {[0, 1, 2].map((k) => (
        <Label key={k} x={barX[k]} y={BARS_Y + 36} color={barCol[k]} o={barsOn * barsAppear(k)} size={34}>
          {barName[k]}
        </Label>
      ))}
      <Label x={540} y={1340} color={DIM} o={barsOn * barsAppear(2)} size={28}>
        CONES · SIMPLIFIED
      </Label>
      <Label x={540} y={1170 - 330 + 10} color={YEL} o={sameOn * 0} size={34}>
        SAME
      </Label>

      {/* match meter */}
      {meterOn > 0.01 && (
        <div style={{ position: "absolute", left: 140, top: 210, width: 800, opacity: meterOn, fontFamily: FONT, fontWeight: 700 }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 34, letterSpacing: 2, color: CREAM, textShadow: "0 3px 12px rgba(0,0,0,0.9)" }}>
            <span>MATCH WITH REAL YELLOW</span>
            <span style={{ color: match > 0.97 ? YEL : CREAM }}>{match > 0.97 ? "100%" : `${Math.round(match * 100)}%`}</span>
          </div>
          <div style={{ marginTop: 12, height: 44, borderRadius: 22, background: "rgba(255,255,255,0.08)", border: `4px solid ${match > 0.97 ? YEL : "rgba(244,246,255,0.4)"}`, overflow: "hidden", boxShadow: `0 0 ${60 * hit}px rgba(255,211,26,${hit})` }}>
            <div style={{ width: `${Math.max(2, match * 100)}%`, height: "100%", background: `linear-gradient(90deg, ${RED}, ${GRN} 60%, ${YEL})` }} />
          </div>
        </div>
      )}

      {/* payoff */}
      <div style={{ position: "absolute", top: 1040, left: 60, width: 960, padding: "22px 0", borderRadius: 30, background: `rgba(6,9,13,${0.85 * endA})`, textAlign: "center", fontFamily: FONT }}>
        <div style={{ fontWeight: 700, fontSize: 46, letterSpacing: 1, color: CREAM, opacity: endA, transform: `translateY(${20 * (1 - endA)}px)`, textShadow: "0 4px 24px rgba(0,0,0,0.95)" }}>THE YELLOW ISN'T ON YOUR SCREEN.</div>
        <div style={{ fontWeight: 700, fontSize: 84, lineHeight: 1.1, color: YEL, opacity: endB, transform: `scale(${0.8 + 0.2 * endB})`, textShadow: "0 6px 30px rgba(0,0,0,0.95)" }}>IT'S IN YOUR EYES.</div>
      </div>

      <AbsoluteFill style={{ background: `rgba(255,211,26,${0.16 * hit})`, pointerEvents: "none" }} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 62%, rgba(0,0,0,0.45) 100%)", pointerEvents: "none" }} />
      <SeriesTag name="How It Works" n={19} accent={YEL} until={HOOK.end} />
      <Captions lines={timeline.lines} top={1440} accent={YEL} />
      <SeriesOutro name="How It Works" next={20} accent={YEL} />
    </AbsoluteFill>
  );
};
