import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, Line } from "../../primitives/Captions";
import { SeriesTag } from "../../primitives/SeriesTag";
import { SeriesOutro } from "../../primitives/SeriesOutro";
import { FONT, useFonts } from "../../primitives/useFonts";
import timelineJson from "../../../videos/glove-touch/timeline.json";

const timeline = timelineJson as { duration: number; lines: Line[] };
const line = (id: string) => timeline.lines.find((l) => l.id === id)!;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z']/g, "");
const wordStart = (id: string, w: string) => line(id).words.find((x) => norm(x.text).startsWith(w))!.start;
const wordExact = (id: string, w: string) => {
  const ws = line(id).words.filter((x) => norm(x.text) === w);
  return ws[ws.length - 1].start;
};

// palette: deep indigo glass, amber drive lines, cyan sense lines
const AMBER = "#ffb347";
const CYAN = "#6fe3ff";
const ROSE = "#ff6b7d";
const LIME = "#9dff8a";
const INK = "#eef0ff";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.inOut(Easing.cubic);

const HOOK = line("hook");
const METER = line("meter");
const TEST = line("test");
const GRID = line("grid");
const FINGER = line("finger");
const TWIST = line("twist");
const PAYOFF = line("payoff");
const T_PRESS = wordStart("hook", "press");
const T_SPOT = wordStart("hook", "spot");
const T_NOTHING = wordStart("hook", "nothing");
const T_BAR = wordStart("meter", "bar");
const T_LINE = wordStart("meter", "line");
const T_BARE = wordStart("test", "bare");
const T_JUMPS = wordStart("test", "jumps");
const T_GLOVE1 = wordStart("test", "glove");
const T_BARELY = wordStart("test", "barely");
const T_GRIDW = wordStart("grid", "grid");
const T_WIRES = wordStart("grid", "wires");
const T_FIELD = wordStart("grid", "field");
const T_CROSS = wordStart("grid", "crossing");
const T_CONDUCTS = wordStart("finger", "conducts");
const T_GROUND = wordStart("finger", "ground");
const T_STEALS = wordStart("finger", "steals");
const T_CHIP = wordStart("finger", "chip");
const T_DIP = wordStart("finger", "dip");
const T_GLOVE2 = wordStart("twist", "glove");
const T_NOTH2 = wordStart("twist", "nothing");
const T_THREAD = wordStart("twist", "thread");
const T_FIXES = wordStart("twist", "fixes");
const T_NEVER = wordStart("payoff", "never");
const T_YOU = wordExact("payoff", "you");

// ---------- world geometry ----------
const SCR = { x: 110, y: 520, w: 860, h: 780 };
const COLS = [230, 385, 540, 695, 850]; // drive lines (vertical, amber)
const ROWS = [610, 755, 900, 1045, 1190]; // sense lines (horizontal, cyan)
const TX = 540; // target crossing
const TY = 900;
const TIP = { x: 585, y: TY }; // fingertip centre

/** piecewise-linear keyframes, times strictly increasing */
const kf = (t: number, pts: [number, number][]) => {
  const xs: number[] = [];
  const ys: number[] = [];
  pts.forEach(([x, y]) => {
    const px = xs.length ? Math.max(x, xs[xs.length - 1] + 0.001) : x;
    xs.push(px);
    ys.push(y);
  });
  return interpolate(t, xs, ys, { ...clamp, easing: ease });
};

const THRESH = 0.62;
const signalAt = (t: number) => {
  const tapWave = t > PAYOFF.start ? 0.15 * Math.max(0, Math.sin((t - PAYOFF.start) * 7)) : 0;
  return (
    kf(t, [
      [0, 0.02],
      [T_PRESS, 0.02],
      [T_PRESS + 0.25, 0.13],
      [T_SPOT, 0.1],
      [T_SPOT + 0.25, 0.14],
      [T_NOTHING, 0.08],
      [T_NOTHING + 0.25, 0.16],
      [HOOK.end, 0.12],
      [METER.start + 0.3, 0.0],
      [T_BARE + 0.35, 0.0],
      [T_JUMPS + 0.15, 0.92],
      [T_GLOVE1 - 0.15, 0.9],
      [T_GLOVE1 + 0.15, 0.0],
      [T_BARELY + 0.1, 0.11],
      [TEST.end, 0.1],
      [GRID.start + 0.3, 0.0],
      [T_STEALS, 0.0],
      [T_DIP, 0.9],
      [FINGER.end + 0.2, 0.9],
      [TWIST.start + 0.3, 0.06],
      [TWIST.start + 0.9, 0.14],
      [TWIST.start + 1.5, 0.05],
      [T_THREAD - 0.3, 0.13],
      [T_THREAD, 0.08],
      [T_THREAD + 0.6, 0.97],
      [PAYOFF.start, 0.95],
      [PAYOFF.start + 0.3, 0.75],
    ]) + tapWave
  );
};

type Kind = "glove" | "bare" | "thread";
// which hand is on screen, and how present it is (0 = slid out to the right)
const handAt = (t: number): { kind: Kind; inA: number } => {
  let kind: Kind = "glove";
  if (t >= T_BARE - 0.3 && t < T_GLOVE1 - 0.2) kind = "bare";
  if (t >= GRID.start && t < TWIST.start - 0.2) kind = "bare";
  if (t >= TWIST.start - 0.2) kind = "glove";
  if (t >= T_THREAD - 0.1) kind = "thread";
  if (t >= PAYOFF.start) kind = "bare";
  const inA = kf(t, [
    [0, 1],
    [HOOK.end, 1],
    [HOOK.end + 0.4, 0],
    [T_BARE - 0.35, 0],
    [T_BARE + 0.05, 1],
    [T_GLOVE1 - 0.35, 1],
    [T_GLOVE1 - 0.2, 0.0],
    [T_GLOVE1 + 0.05, 1],
    [TEST.end, 1],
    [GRID.start + 0.4, 0],
    [T_CONDUCTS - 0.6, 0],
    [T_CONDUCTS - 0.1, 1],
    [FINGER.end, 1],
    [TWIST.start - 0.2, 0],
    [TWIST.start + 0.25, 1],
    [T_THREAD - 0.3, 1],
    [T_THREAD - 0.1, 0.55],
    [T_THREAD + 0.15, 1],
    [PAYOFF.start - 0.15, 1],
    [PAYOFF.start, 0.4],
    [PAYOFF.start + 0.25, 1],
  ]);
  return { kind, inA };
};

const Note: React.FC<{ y: number; color: string; o: number; size?: number; children: React.ReactNode }> = ({ y, color, o, size = 46, children }) =>
  o <= 0.01 ? null : (
    <div style={{ position: "absolute", top: y - size * 0.75, width: "100%", display: "flex", justifyContent: "center", opacity: o }}>
      <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: size, letterSpacing: 3, color, background: "rgba(10,8,34,0.92)", border: `3px solid ${color}`, borderRadius: 18, padding: "4px 22px", whiteSpace: "nowrap" }}>{children}</div>
    </div>
  );

const Hand: React.FC<{ kind: Kind; slide: number; press: number; xray: number; glow: number }> = ({ kind, slide, press, xray, glow }) => {
  // a finger seen from above, lying across the glass from the right edge, tip on the target crossing
  const dx = (1 - slide) * 700;
  const s = 1 - 0.04 * press;
  const lift = (1 - press) * 26;
  const body = kind === "bare" ? "#e9b08f" : "#33427a";
  const edge = kind === "bare" ? "#b97c5c" : "#1c2550";
  const x0 = TIP.x - 70;
  const W = 140;
  const op = 1 - 0.5 * xray;
  return (
    <g transform={`translate(${dx} 0)`}>
      {/* shadow: smaller and darker when pressed */}
      <rect x={x0 + 10 + lift} y={TIP.y - W / 2 + 14 + lift} width={1200} height={W} rx={W / 2} fill="rgba(0,0,0,0.45)" opacity={0.4 + 0.4 * press} />
      <g transform={`translate(${TIP.x} ${TIP.y}) scale(${s}) translate(${-TIP.x} ${-TIP.y - lift * 0.4})`} opacity={op}>
        <rect x={x0} y={TIP.y - W / 2} width={1200} height={W} rx={W / 2} fill={body} stroke={edge} strokeWidth={5} />
        {kind === "bare" ? (
          <>
            <rect x={x0 + 22} y={TIP.y - 42} width={110} height={84} rx={34} fill="#f7d3c0" stroke="#d8a58c" strokeWidth={4} />
            {[0, 1, 2].map((k) => (
              <path key={k} d={`M ${x0 + 220 + k * 22} ${TIP.y - 52} Q ${x0 + 232 + k * 22} ${TIP.y} ${x0 + 220 + k * 22} ${TIP.y + 52}`} stroke="#c88c6c" strokeWidth={4} fill="none" />
            ))}
          </>
        ) : (
          <>
            {/* knit ribbing */}
            {Array.from({ length: 22 }).map((_, k) => (
              <path key={k} d={`M ${x0 + 40 + k * 34} ${TIP.y - 60} L ${x0 + 40 + k * 34} ${TIP.y + 60}`} stroke="rgba(160,175,255,0.22)" strokeWidth={8} />
            ))}
            {kind === "thread" && (
              <g>
                <rect x={x0} y={TIP.y - W / 2} width={150} height={W} rx={W / 2} fill={AMBER} opacity={0.35 + 0.65 * glow} />
                {Array.from({ length: 6 }).map((_, k) => (
                  <path key={k} d={`M ${x0 + 18 + k * 22} ${TIP.y - 58} L ${x0 + 30 + k * 22} ${TIP.y + 58}`} stroke="#fff3c4" strokeWidth={5} strokeDasharray="10 8" opacity={0.9} />
                ))}
              </g>
            )}
          </>
        )}
      </g>
    </g>
  );
};

export const GloveTouch: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const sp = (at: number, damping = 12, stiffness = 170) => spring({ frame: frame - Math.round(at * fps), fps, config: { damping, stiffness } });

  const sig = Math.min(1, signalAt(t));
  const counts = sig >= THRESH;
  const { kind, inA } = handAt(t);
  const tapPress = t > PAYOFF.start ? 0.5 + 0.5 * Math.max(0, Math.sin((t - PAYOFF.start) * 7)) : 1;
  const twistPump = t > TWIST.start + 0.3 && t < T_THREAD - 0.3 ? 0.45 + 0.55 * Math.abs(Math.cos((t - TWIST.start - 0.3) * 5)) : 1;
  const press = kf(t, [
    [0, 0.2],
    [T_PRESS, 0.2],
    [T_PRESS + 0.2, 1],
    [T_SPOT - 0.15, 0.3],
    [T_SPOT + 0.1, 1],
    [T_NOTHING - 0.35, 0.3],
    [T_NOTHING - 0.1, 1],
    [HOOK.end, 1],
  ]) * tapPress * twistPump;
  const hookJitter = t < HOOK.end ? Math.sin(t * 40) * 3 * press : 0;

  // glass becomes see-through to reveal the grid
  const reveal = kf(t, [
    [T_GRIDW - 0.3, 0],
    [T_GRIDW + 0.4, 1],
    [PAYOFF.start + 0.4, 1],
    [PAYOFF.start + 1.2, 0.35],
  ]);
  const fieldO = kf(t, [
    [T_FIELD - 0.2, 0],
    [T_FIELD + 0.3, 1],
    [PAYOFF.start + 0.4, 1],
    [PAYOFF.start + 1.2, 0.4],
  ]);
  const wiresGrow = kf(t, [
    [T_GRIDW - 0.1, 0],
    [T_WIRES + 0.6, 1],
  ]);
  // camera: zoom into the target crossing for the mechanism
  const camK: [number, number][] = [
    [0, 1.14],
    [HOOK.end - 0.1, 1.0],
    [T_LINE, 1.16],
    [TEST.start + 0.2, 1.0],
    [T_CROSS - 0.1, 1.0],
    [FINGER.start + 0.2, 2.0],
    [TWIST.end, 2.0],
    [PAYOFF.start + 0.2, 1.0],
  ];
  const zoom = kf(t, camK) + 0.015 * Math.sin(t * 0.9);
  const xray = kf(t, [
    [T_CROSS - 0.1, 0],
    [FINGER.start + 0.2, 1],
    [TWIST.end, 1],
    [PAYOFF.start + 0.2, 0],
  ]);
  const shake =
    7 * Math.exp(-Math.max(0, t - (T_JUMPS + 0.1)) * 6) * (t > T_JUMPS + 0.1 ? 1 : 0) +
    9 * Math.exp(-Math.max(0, t - (T_THREAD + 0.5)) * 5) * (t > T_THREAD + 0.5 ? 1 : 0);
  const camera = `translate(${TX - TX * zoom + Math.sin(frame * 2.1) * shake}px, ${TY - TY * zoom + Math.cos(frame * 1.7) * shake}px) scale(${zoom})`;

  // scanning: the chip drives one column at a time
  const scanOn = kf(t, [
    [T_FIELD, 0],
    [T_FIELD + 0.3, 1],
    [PAYOFF.start, 1],
    [PAYOFF.start + 0.5, 0],
  ]);
  const scanCol = Math.floor((t * 6) % COLS.length);

  // stolen field: arcs bend into a conducting tip
  const conducting = kind === "bare" || kind === "thread";
  const stealA =
    kf(t, [
      [T_STEALS - 0.2, 0],
      [T_STEALS + 0.5, 1],
      [FINGER.end, 1],
      [TWIST.start - 0.1, 0],
      [T_THREAD + 0.1, 0],
      [T_THREAD + 0.6, 1],
      [PAYOFF.start, 1],
      [PAYOFF.start + 0.4, 0],
    ]) * (conducting ? 1 : 0);
  const groundO = kf(t, [
    [T_GROUND - 0.2, 0],
    [T_GROUND + 0.3, 1],
    [FINGER.end, 1],
    [TWIST.start - 0.1, 0],
    [T_THREAD + 0.2, 0],
    [T_THREAD + 0.6, 1],
    [PAYOFF.start, 1],
    [PAYOFF.start + 0.4, 0],
  ]);
  const noPathO = kf(t, [
    [T_NOTH2 - 0.2, 0],
    [T_NOTH2 + 0.2, 1],
    [T_THREAD - 0.2, 1],
    [T_THREAD, 0],
  ]);

  // field arcs at a crossing: quarter loops from the drive line to the sense line
  const arcs = (cx: number, cy: number, k: number, steal: number) => {
    const out: React.ReactNode[] = [];
    const quads = [
      [1, -1],
      [-1, -1],
      [-1, 1],
      [1, 1],
    ];
    quads.forEach(([sx, sy], q) => {
      [26, 44, 62].forEach((r, j) => {
        const pulse = 0.55 + 0.45 * Math.sin(t * 5 + j + q + k);
        const bend = sx > 0 ? steal : 0; // right-hand loops get pulled into the tip
        const ex = cx + sx * r;
        const ey = cy + sy * r;
        const cpx = cx + sx * r * 1.1 + bend * 40;
        const cpy = cy + sy * r * 1.1 - sy * bend * r * 0.8;
        const end2x = ex + bend * (TIP.x - 10 - ex);
        const end2y = ey + bend * (TIP.y - ey) * 0.9;
        out.push(
          <path
            key={`${k}-${q}-${j}`}
            d={`M ${cx + sx * r * 0.15} ${cy + sy * r} Q ${cpx} ${cpy} ${end2x} ${cy + sy * r * 0.15 + (end2y - ey) * bend}`}
            stroke={bend > 0.3 ? AMBER : "#b9a6ff"}
            strokeWidth={4}
            fill="none"
            opacity={pulse * (1 - 0.3 * bend)}
            strokeDasharray="6 5"
            strokeDashoffset={-t * 30}
          />,
        );
      });
    });
    return out;
  };

  const titleOut = interpolate(t, [HOOK.end - 0.35, HOOK.end], [0, 1], clamp);
  const meterIn = interpolate(t, [0, 0.3], [0.85, 1], clamp);
  const lineHi = kf(t, [
    [T_LINE - 0.2, 0],
    [T_LINE + 0.2, 1],
    [METER.end + 0.4, 1],
    [METER.end + 0.9, 0.3],
  ]);
  const verdict = t < METER.start ? "NO TOUCH" : counts ? "TOUCH ✓" : t > T_BARE ? "NO TOUCH" : "";
  const verdictPop = sp(T_JUMPS + 0.15, 10, 200);
  const buttonLit = counts && reveal < 0.5;
  const ripple = (at: number) => {
    const p = interpolate(t, [at, at + 0.7], [0, 1], clamp);
    return p <= 0 || p >= 1 ? null : <circle key={at} cx={TX} cy={TY} r={60 + 220 * p} fill="none" stroke={counts ? LIME : "rgba(238,240,255,0.6)"} strokeWidth={6} opacity={1 - p} />;
  };
  const pumpTimes = [0, 1, 2, 3].map((k) => TWIST.start + 0.3 + (Math.PI / 5) * (k + 0.5)).filter((x) => x < T_THREAD - 0.3);
  const rippleTimes = [T_PRESS + 0.1, T_SPOT + 0.15, T_NOTHING, ...pumpTimes, T_JUMPS, T_BARELY, T_DIP, T_THREAD + 0.5, PAYOFF.start + 0.25, PAYOFF.start + 1.15, PAYOFF.start + 2.05];
  const payA = sp(T_NEVER - 0.25, 14, 160);
  const payB = sp(T_YOU - 0.1, 10, 180);
  const notesOff = interpolate(t, [PAYOFF.start - 0.2, PAYOFF.start + 0.1], [1, 0], clamp);

  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 48%, #2a1f6a 0%, #150f3d 55%, #07051a 100%)", overflow: "hidden" }}>
      <Audio src={staticFile("glove-touch/narration.wav")} />
      <Audio src={staticFile("glove-touch/bed.wav")} volume={0.6} />

      <AbsoluteFill style={{ transform: camera, transformOrigin: "0px 0px" }}>
        <svg width={1080} height={1920} style={{ position: "absolute", overflow: "visible" }}>
          {/* phone body and glass */}
          <rect x={SCR.x - 34} y={SCR.y - 40} width={SCR.w + 68} height={SCR.h + 120} rx={70} fill="#0b0a20" stroke="#4b4690" strokeWidth={6} />
          <rect x={SCR.x} y={SCR.y} width={SCR.w} height={SCR.h} rx={40} fill="#100d2c" />
          {/* the grid under the glass */}
          <g opacity={reveal}>
            {COLS.map((x, i) => {
              const active = scanOn > 0.5 && i === scanCol;
              return (
                <line key={`c${i}`} x1={x} x2={x} y1={SCR.y + 20} y2={SCR.y + 20 + (SCR.h - 40) * wiresGrow} stroke={AMBER} strokeWidth={active ? 12 : 7} opacity={active ? 1 : 0.7} />
              );
            })}
            {ROWS.map((y, i) => (
              <line key={`r${i}`} x1={SCR.x + 20} x2={SCR.x + 20 + (SCR.w - 40) * wiresGrow} y1={y} y2={y} stroke={CYAN} strokeWidth={7} opacity={0.75} />
            ))}
          </g>
          <g opacity={fieldO}>
            {COLS.map((x, i) =>
              ROWS.map((y, j) => {
                const isT = x === TX && y === TY;
                if (isT) return null;
                return <g key={`f${i}${j}`} opacity={1 - 0.6 * xray}>{arcs(x, y, i * 5 + j, 0)}</g>;
              }),
            )}
          </g>
          {/* generic on-screen button, hidden once the glass goes clear */}
          <g opacity={1 - reveal * 0.85}>
            <rect x={TX - 170} y={TY - 90} width={340} height={180} rx={40} fill={buttonLit ? "rgba(157,255,138,0.25)" : "rgba(120,110,220,0.18)"} stroke={buttonLit ? LIME : "rgba(190,180,255,0.6)"} strokeWidth={6} />
          </g>
          {rippleTimes.map((a) => ripple(a))}
          {/* a refused press: the glass flashes and a big cross appears */}
          {(() => {
            const fl = [T_PRESS + 0.1, T_SPOT + 0.15, T_NOTHING, T_BARELY].reduce((m, a) => Math.max(m, t >= a ? Math.exp(-(t - a) * 3.2) : 0), 0);
            return (
              <g opacity={fl}>
                <rect x={SCR.x} y={SCR.y} width={SCR.w} height={SCR.h} rx={40} fill="rgba(255,107,125,0.28)" />
                <path d={`M ${TX - 120} ${TY - 260} L ${TX + 120} ${TY - 20} M ${TX + 120} ${TY - 260} L ${TX - 120} ${TY - 20}`} stroke={ROSE} strokeWidth={26} strokeLinecap="round" transform={`translate(0 ${260 - 140})`} />
              </g>
            );
          })()}
          {/* ground path from the finger */}
          <g opacity={groundO}>
            <path d={`M ${TIP.x + 40} ${TY} L ${1000} ${TY}`} stroke={AMBER} strokeWidth={8} strokeDasharray="18 12" strokeDashoffset={-t * 120} />
          </g>
          <g transform={`translate(${hookJitter} 0)`}><Hand kind={kind} slide={inA} press={press} xray={xray} glow={interpolate(t, [T_THREAD, T_THREAD + 0.5], [0, 1], clamp)} /></g>
          {/* the target crossing's field, drawn on top (x-ray), and the part a conductor steals */}
          <g opacity={fieldO} transform={`translate(${TX} ${TY}) scale(${1 + 0.4 * xray}) translate(${-TX} ${-TY})`}>
            <g opacity={1 - 0.65 * stealA}>{arcs(TX, TY, 99, 0)}</g>
            {[-36, -18, 0, 18, 36].map((dy, k) => (
              <path
                key={k}
                d={`M ${TX + 8} ${TY + dy * 0.4} C ${TX + 40} ${TY + dy * 1.6} ${TIP.x} ${TY + dy * 1.3} ${TIP.x + 60 + 380 * stealA} ${TY + dy * 0.9}`}
                stroke={AMBER}
                strokeWidth={7}
                fill="none"
                strokeDasharray="14 10"
                strokeDashoffset={-t * 90}
                opacity={stealA}
              />
            ))}
          </g>
          {/* glove: no path, field stays put */}
          <g opacity={noPathO}>
            <circle cx={TIP.x + 20} cy={TY} r={54} fill="none" stroke={ROSE} strokeWidth={7} />
            <path d={`M ${TIP.x - 18} ${TY - 38} L ${TIP.x + 58} ${TY + 38}`} stroke={ROSE} strokeWidth={7} />
          </g>
        </svg>
        {/* in-world labels (they zoom with the camera) */}
        <div style={{ position: "absolute", left: TX - 300, top: SCR.y + 30, width: 600, textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: 36, letterSpacing: 3, color: INK, opacity: (1 - reveal) * interpolate(t, [HOOK.end, HOOK.end + 0.4], [0, 1], clamp) }}>
          GENERIC TOUCHSCREEN
        </div>
        <div style={{ position: "absolute", left: TX - 170, top: TY - 30, width: 340, textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: 48, letterSpacing: 4, color: buttonLit ? LIME : "rgba(220,214,255,0.9)", opacity: 1 - reveal }}>
          TAP
        </div>
      </AbsoluteFill>

      {/* ---------- HUD: touch signal meter ---------- */}
      <div style={{ position: "absolute", top: 232, left: 70, width: 940, height: 190, borderRadius: 28, background: "rgba(8,6,28,0.9)", border: `4px solid ${counts ? LIME : "rgba(190,180,255,0.5)"}`, transform: `scale(${meterIn})` }}>
        <div style={{ position: "absolute", left: 30, top: 16, fontFamily: FONT, fontSize: 36, fontWeight: 700, letterSpacing: 4, color: INK }}>TOUCH SIGNAL</div>
        <div style={{ position: "absolute", right: 30, top: 12, fontFamily: FONT, fontSize: 40, fontWeight: 700, letterSpacing: 3, color: counts ? LIME : ROSE, transform: `scale(${counts ? 0.85 + 0.15 * Math.min(1, verdictPop) : 1})`, transformOrigin: "right center" }}>{verdict}</div>
        <div style={{ position: "absolute", left: 30, top: 78, width: 880, height: 64, borderRadius: 18, background: "rgba(255,255,255,0.08)", overflow: "hidden" }}>
          <div style={{ width: `${Math.max(2, sig * 100)}%`, height: "100%", borderRadius: 18, background: counts ? LIME : sig > 0.05 ? AMBER : "rgba(255,255,255,0.2)", boxShadow: counts ? `0 0 30px ${LIME}` : "none" }} />
        </div>
        <div style={{ position: "absolute", left: 30, top: 78, width: `${880 * (THRESH + 0.12) * kf(t, [[T_BAR, 0], [T_LINE + 0.1, 1], [METER.end + 0.2, 1], [METER.end + 0.5, 0]])}px`, height: 64, borderRadius: 18, background: "rgba(157,255,138,0.35)", opacity: kf(t, [[T_BAR - 0.1, 0], [T_BAR + 0.1, 1], [METER.end + 0.2, 1], [METER.end + 0.5, 0]]) }} />
        <div style={{ position: "absolute", left: 30 + 880 * THRESH - 4, top: 64, width: 8, height: 92, background: "#fff", borderRadius: 4, boxShadow: `0 0 ${10 + 20 * lineHi}px #fff` }} />
        <div style={{ position: "absolute", left: 30 + 880 * THRESH - 180, top: 150, width: 360, textAlign: "center", fontFamily: FONT, fontSize: 34, fontWeight: 700, letterSpacing: 3, color: "#fff", opacity: 0.55 + 0.45 * lineHi }}>THRESHOLD</div>
      </div>
      <div style={{ position: "absolute", top: 436, width: "100%", textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: 34, letterSpacing: 3, color: "rgba(238,240,255,0.7)", opacity: interpolate(t, [HOOK.end - 0.2, HOOK.end + 0.2], [0, 1], clamp) * notesOff }}>
        SIMPLIFIED MODEL
      </div>

      <div style={{ position: "absolute", left: 0, top: 1320, width: 1080, height: 260, background: "linear-gradient(180deg, rgba(7,5,26,0) 0%, rgba(7,5,26,0.85) 25%, rgba(7,5,26,0.85) 80%, rgba(7,5,26,0) 100%)", opacity: xray }} />
      {/* ---------- screen-space notes, between the phone and the captions ---------- */}
      <Note y={1372} color={LIME} o={kf(t, [[T_JUMPS, 0], [T_JUMPS + 0.2, 1], [T_GLOVE1 - 0.3, 1], [T_GLOVE1 - 0.1, 0]])}>BARE FINGER · COUNTS</Note>
      <Note y={1372} color={ROSE} o={kf(t, [[T_BARELY - 0.1, 0], [T_BARELY + 0.2, 1], [TEST.end + 0.2, 1], [GRID.start + 0.3, 0]])}>GLOVE · IGNORED</Note>
      <Note y={1372} color={INK} o={kf(t, [[T_GRIDW, 0], [T_GRIDW + 0.3, 1], [T_FIELD - 0.2, 1], [T_FIELD, 0]])}>A GRID OF WIRES</Note>
      <Note y={1372} color="#cbbcff" o={kf(t, [[T_FIELD, 0], [T_FIELD + 0.3, 1], [GRID.end + 0.1, 1], [GRID.end + 0.3, 0]])}>A FIELD AT EVERY CROSSING</Note>
      <Note y={1372} color={AMBER} o={kf(t, [[T_CONDUCTS, 0], [T_CONDUCTS + 0.3, 1], [T_STEALS - 0.1, 1], [T_STEALS + 0.1, 0]])}>FINGER CONDUCTS → GROUND</Note>
      <Note y={1372} color={AMBER} o={kf(t, [[T_STEALS + 0.1, 0], [T_STEALS + 0.3, 1], [T_CHIP - 0.1, 1], [T_CHIP + 0.1, 0]])}>FIELD PULLED AWAY</Note>
      <Note y={1372} color={LIME} o={kf(t, [[T_CHIP + 0.1, 0], [T_CHIP + 0.3, 1], [FINGER.end + 0.2, 1], [TWIST.start + 0.1, 0]])}>CHIP SEES THE DIP ✓</Note>
      <Note y={1372} color={ROSE} o={noPathO}>GLOVE · NO PATH · NO DIP</Note>
      <Note y={1372} color={AMBER} o={kf(t, [[T_THREAD + 0.1, 0], [T_THREAD + 0.3, 1], [PAYOFF.start - 0.2, 1], [PAYOFF.start, 0]])}>CONDUCTIVE THREAD ✓</Note>
      {/* zoomed-in chip readout */}
      <div style={{ position: "absolute", top: 520, left: 70, fontFamily: FONT, fontWeight: 700, fontSize: 34, letterSpacing: 3, color: CYAN, opacity: xray * notesOff, background: "rgba(8,6,28,0.85)", padding: "6px 16px", borderRadius: 14 }}>
        ZOOM: ONE CROSSING · X-RAY
      </div>

      {/* ---------- hook title ---------- */}
      <div style={{ position: "absolute", top: 560, width: "100%", textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: 72, lineHeight: 1.08, letterSpacing: -1, color: "#fff", opacity: 1 - titleOut, transform: `translateY(${-30 * titleOut}px)`, textShadow: "0 6px 30px rgba(0,0,0,0.95)" }}>
        <span style={{ background: "rgba(8,6,28,0.85)", padding: "6px 22px", borderRadius: 18 }}>SAME PRESS.</span>
        <br />
        <span style={{ background: "rgba(8,6,28,0.85)", padding: "6px 22px", borderRadius: 18, color: AMBER }}>WHY DOES THE</span>
        <br />
        <span style={{ background: "rgba(8,6,28,0.85)", padding: "6px 22px", borderRadius: 18, color: AMBER }}>GLOVE FAIL?</span>
      </div>

      {/* ---------- payoff ---------- */}
      <div style={{ position: "absolute", top: 560, width: "100%", textAlign: "center", fontFamily: FONT }}>
        <div style={{ display: "inline-block", fontWeight: 700, fontSize: 64, color: "#fff", opacity: Math.min(1, payA), transform: `translateY(${24 * (1 - Math.min(1, payA))}px)`, background: "rgba(8,6,28,0.88)", padding: "6px 26px", borderRadius: 18 }}>
          IT NEVER FELT YOUR PUSH.
        </div>
        <br />
        <div style={{ display: "inline-block", marginTop: 14, fontWeight: 700, fontSize: 96, color: LIME, opacity: Math.min(1, payB * 1.5), transform: `scale(${0.8 + 0.2 * payB})`, background: "rgba(8,6,28,0.88)", padding: "6px 30px", borderRadius: 18 }}>
          IT FELT YOU.
        </div>
      </div>

      <SeriesTag name="How It Works" n={10} accent={AMBER} until={HOOK.end} />
      <Captions lines={timeline.lines} top={1440} accent={AMBER} />
      <SeriesOutro name="How It Works" next={11} accent={AMBER} />
    </AbsoluteFill>
  );
};
