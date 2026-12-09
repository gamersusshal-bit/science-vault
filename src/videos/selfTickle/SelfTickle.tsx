import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, Line } from "../../primitives/Captions";
import { SeriesTag } from "../../primitives/SeriesTag";
import { SeriesOutro } from "../../primitives/SeriesOutro";
import { FONT, useFonts } from "../../primitives/useFonts";
import timelineJson from "../../../videos/self-tickle/timeline.json";

const timeline = timelineJson as { duration: number; lines: Line[] };
const line = (id: string) => timeline.lines.find((l) => l.id === id)!;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z']/g, "");
const wordStart = (id: string, w: string) => line(id).words.find((x) => norm(x.text).startsWith(w))!.start;

// palette: deep plum night, hot pink accent (tickle), mint (the brain's prediction), warm skin
const PINK = "#ff5fa2";
const MINT = "#5ef2c4";
const CREAM = "#fff3f8";
const DIM = "rgba(255,243,248,0.72)";
const SKIN = "#f2b48f";
const SKIN_D = "#d8916b";
const FRIEND = "#8a5a3c";
const STEEL = "#9aa6c4";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.inOut(Easing.cubic);

const HOOK = line("hook");
const METER = line("meter");
const ROBOT = line("robot");
const DELAY = line("delay");
const PREDICT = line("predict");
const MISS = line("miss");
const PAYOFF = line("payoff");
const T_TICKLE = wordStart("hook", "tickle");
const T_FRIEND = wordStart("hook", "friend");
const T_SAME = wordStart("meter", "same");
const T_REACH = wordStart("meter", "reach");
const T_ROBOTW = wordStart("robot", "robot");
const T_SCI = wordStart("robot", "scientists");
const T_NOTHING = wordStart("robot", "nothing");
const T_DELAYW = wordStart("delay", "delay");
const T_SECOND = wordStart("delay", "second");
const T_TICK2 = wordStart("delay", "tickle");
const T_BACK = wordStart("delay", "back");
const T_MOVE = wordStart("predict", "move");
const T_PREDICTS = wordStart("predict", "predicts");
const T_DOWN = wordStart("predict", "down");
const T_TWIST = wordStart("miss", "twist");
const T_MISSES = wordStart("miss", "misses");
const T_SURPRISE = wordStart("miss", "surprise");
const T_TICKLES = wordStart("miss", "tickles");
const T_SURPRISE2 = wordStart("payoff", "surprise");

// ---------- geometry ----------
const PALM = { x: 470, y: 900 };
const W = 4.2; // stroke angular speed (rad/s)
const AX = 105;
const AY = 34;
const stroke = (t: number, rot = 0) => {
  const u = AX * Math.sin(W * t);
  const v = AY * Math.sin(2 * W * t);
  const c = Math.cos(rot);
  const s = Math.sin(rot);
  return { x: PALM.x + u * c - v * s, y: PALM.y + 10 + u * s + v * c };
};

// how delayed / rotated the robot's touch is, over the story
const delayAt = (t: number) =>
  interpolate(t, [T_DELAYW, T_SECOND + 0.3, T_MOVE - 0.3, T_MOVE + 0.3, MISS.start, T_TWIST], [0, 0.2, 0.2, 0, 0, 0.2], clamp);
const rotAt = (t: number) => interpolate(t, [T_TWIST, T_TWIST + 0.6, PAYOFF.start, PAYOFF.start + 0.6], [0, 0.95, 0.95, 0.5], { ...clamp, easing: ease });

// tickle meter (0..1), goal line at 0.84
const GOAL = 0.84;
const meterAt = (t: number) => {
  const base = interpolate(
    t,
    [0, T_FRIEND, T_FRIEND + 0.35, METER.start + 0.1, METER.start + 0.6, T_DELAYW, T_SECOND + 0.2, T_TICK2, T_BACK + 0.2, T_MOVE, T_DOWN + 0.2, MISS.start + 0.2, T_MISSES + 0.2, T_TICKLES - 0.05, T_TICKLES + 0.25, PAYOFF.start + 0.4],
    [0.1, 0.1, 0.92, 0.92, 0.1, 0.1, 0.38, 0.45, 0.9, 0.9, 0.1, 0.12, 0.55, 0.6, 1.0, 0.93],
    clamp,
  );
  return Math.max(0.04, Math.min(1.04, base + 0.025 * Math.sin(t * 13)));
};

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

// open right hand, palm up, fingers pointing up
const Hand: React.FC<{ squirm: number; t: number }> = ({ squirm, t }) => {
  const fingers = [
    { dx: -112, len: 190, w: 62, a: -14 },
    { dx: -40, len: 235, w: 66, a: -4 },
    { dx: 34, len: 245, w: 66, a: 3 },
    { dx: 104, len: 205, w: 62, a: 12 },
  ];
  return (
    <g transform={`translate(${PALM.x} ${PALM.y}) rotate(${4 * squirm * Math.sin(t * 17)})`}>
      {/* wrist and sleeve */}
      <rect x={-120} y={150} width={240} height={420} rx={60} fill={SKIN} />
      <rect x={-150} y={360} width={300} height={260} rx={40} fill="#3d2a63" />
      {/* thumb (on the left for a right palm seen from above) */}
      <g transform={`translate(-170 40) rotate(${-38 + 10 * squirm * Math.sin(t * 15)})`}>
        <rect x={-36} y={-150} width={72} height={190} rx={36} fill={SKIN} stroke={SKIN_D} strokeWidth={4} />
      </g>
      {fingers.map((f, i) => (
        <g key={i} transform={`translate(${f.dx} -150) rotate(${f.a + 8 * squirm * Math.sin(t * 19 + i * 1.3)})`}>
          <rect x={-f.w / 2} y={-f.len} width={f.w} height={f.len + 40} rx={f.w / 2} fill={SKIN} stroke={SKIN_D} strokeWidth={4} />
          <line x1={-f.w / 2 + 12} y1={-f.len * 0.45} x2={f.w / 2 - 12} y2={-f.len * 0.45} stroke={SKIN_D} strokeWidth={4} strokeLinecap="round" />
        </g>
      ))}
      {/* palm */}
      <ellipse cx={0} cy={10} rx={180} ry={200} fill={SKIN} stroke={SKIN_D} strokeWidth={4} />
      <path d="M -130 -60 Q -10 -10 130 -80" fill="none" stroke={SKIN_D} strokeWidth={5} strokeLinecap="round" />
      <path d="M -140 20 Q -20 40 90 -10" fill="none" stroke={SKIN_D} strokeWidth={5} strokeLinecap="round" />
      <path d="M -80 160 Q -110 40 -60 -60" fill="none" stroke={SKIN_D} strokeWidth={5} strokeLinecap="round" />
    </g>
  );
};

// an index finger reaching in from a direction, tip at (x, y)
const Finger: React.FC<{ x: number; y: number; angle: number; color: string; sleeve: string; o: number }> = ({ x, y, angle, color, sleeve, o }) =>
  o <= 0.001 ? null : (
    <g transform={`translate(${x} ${y}) rotate(${angle})`} opacity={o}>
      <rect x={-28} y={0} width={56} height={260} rx={28} fill={color} stroke="rgba(0,0,0,0.25)" strokeWidth={3} />
      <rect x={-70} y={220} width={140} height={260} rx={50} fill={color} />
      <rect x={-90} y={400} width={180} height={170} rx={30} fill={sleeve} />
      <ellipse cx={0} cy={22} rx={18} ry={14} fill="rgba(255,255,255,0.25)" />
    </g>
  );

export const SelfTickle: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const meter = meterAt(t);
  const squirm = Math.max(0, (meter - 0.3) / 0.7);
  const hit = interpolate(t, [T_TICKLES, T_TICKLES + 0.1, T_TICKLES + 0.9], [0, 1, 0], clamp);
  const hit1 = interpolate(t, [T_BACK, T_BACK + 0.1, T_BACK + 0.8], [0, 1, 0], clamp);

  // phases
  const ownOn = interpolate(t, [0, 0.01, T_FRIEND - 0.15, T_FRIEND + 0.05], [1, 1, 1, 0], clamp) + interpolate(t, [T_SAME - 0.1, T_SAME + 0.2, T_REACH - 0.2, T_REACH + 0.1], [0, 1, 1, 0], clamp);
  const friendOn = interpolate(t, [T_FRIEND - 0.15, T_FRIEND + 0.05, METER.start + 0.2, METER.start + 0.5], [0, 1, 1, 0], clamp) + interpolate(t, [T_REACH - 0.2, T_REACH + 0.1, ROBOT.start - 0.1, ROBOT.start + 0.2], [0, 1, 1, 0], clamp);
  const robotOn = interpolate(t, [ROBOT.start - 0.1, ROBOT.start + 0.6, PAYOFF.start + 0.3, PAYOFF.start + 0.8], [0, 1, 1, 0.0], { ...clamp, easing: ease });
  const brainOn = interpolate(t, [PREDICT.start - 0.1, PREDICT.start + 0.5], [0, 1], { ...clamp, easing: ease });
  const ghostOn = interpolate(t, [T_PREDICTS - 0.2, T_PREDICTS + 0.3, PAYOFF.start + 0.2, PAYOFF.start + 0.6], [0, 1, 1, 0], clamp);
  const endA = interpolate(t, [PAYOFF.start - 0.1, PAYOFF.start + 0.4], [0, 1], clamp);
  const endB = interpolate(t, [T_SURPRISE2 - 0.15, T_SURPRISE2 + 0.35], [0, 1], clamp);
  const clockOn = interpolate(t, [T_DELAYW - 0.3, T_DELAYW + 0.1, PREDICT.start, PREDICT.start + 0.3], [0, 1, 1, 0], clamp) + interpolate(t, [MISS.start, MISS.start + 0.3, PAYOFF.start, PAYOFF.start + 0.3], [0, 1, 1, 0], clamp);

  // positions
  const d = delayAt(t);
  const rot = rotAt(t);
  const handPos = stroke(t); // where the moving hand / prediction says the touch is
  const padPos = stroke(t - d * 3.2, rot); // robot pad: delay drawn ~3x slower so the lag is visible
  // own finger and friend finger strokes
  const own = stroke(t);
  const fr = stroke(t + 0.6);
  const frX = fr.x + 30 * Math.sin(t * 9);

  // camera: slight push on the robot reveal and on the climax
  const zoom = interpolate(t, [0, HOOK.end, ROBOT.start, ROBOT.start + 0.8, DELAY.start + 0.6, PREDICT.start, T_TICKLES - 0.3, T_TICKLES + 0.3, PAYOFF.start + 0.4], [1.04, 1.0, 1.0, 0.92, 1.02, 0.94, 0.94, 1.0, 0.97], { ...clamp, easing: ease });

  // joystick (the other hand)
  const JOY = { x: 150, y: 1230 };
  const joyX = JOY.x + 55 * Math.sin(W * t);
  // robot arm: base at top-left, elbow, pad
  const BASE = { x: 70, y: 470 };
  const ex = (BASE.x + padPos.x) / 2 - 60;
  const ey = Math.min(BASE.y, padPos.y) - 140;

  // laugh marks around the palm
  const marks: React.ReactNode[] = [];
  if (squirm > 0.05) {
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + 0.3;
      const r = 270 + 20 * Math.sin(t * 12 + k);
      const mx = PALM.x + r * Math.cos(a) * 0.95;
      const my = PALM.y - 80 + r * Math.sin(a) * 1.1;
      marks.push(
        <path key={k} d={`M ${mx} ${my} q ${12 * Math.cos(a + 1.5)} ${12 * Math.sin(a + 1.5)} ${24 * Math.cos(a)} ${24 * Math.sin(a)}`} stroke={PINK} strokeWidth={8} strokeLinecap="round" fill="none" opacity={squirm * (0.5 + 0.5 * Math.sin(t * 20 + k))} />,
      );
    }
  }

  // nerve signal dots from palm to brain
  const BRAIN = { x: 470, y: 330 };
  const signalOn = brainOn * (1 - endA);
  const dots: React.ReactNode[] = [];
  if (signalOn > 0.01) {
    for (let k = 0; k < 7; k++) {
      const ph = (t * 1.1 + k / 7) % 1;
      const sx = 800 + 0 * ph;
      const sy = PALM.y - ph * (PALM.y - BRAIN.y - 40);
      const big = 0.4 + meter;
      dots.push(<circle key={k} cx={sx - 60 * Math.sin(ph * Math.PI)} cy={sy} r={8 + 10 * big} fill={PINK} opacity={signalOn * (0.3 + 0.7 * Math.min(1, big))} />);
    }
  }
  const dimmer = interpolate(t, [T_MOVE, T_DOWN + 0.3, MISS.start + 0.3, T_MISSES + 0.3, T_TICKLES + 0.2], [1, 0.12, 0.12, 0.55, 1], clamp);
  const mismatch = Math.hypot(handPos.x - padPos.x, handPos.y - padPos.y);
  const missOn = interpolate(t, [T_MISSES - 0.2, T_MISSES + 0.2, PAYOFF.start, PAYOFF.start + 0.3], [0, 1, 1, 0], clamp);

  const status =
    t < T_FRIEND - 0.1
      ? "YOUR OWN FINGER"
      : t < METER.start
        ? "YOUR FRIEND'S FINGER"
        : t < T_REACH
          ? "SAME TOUCH · SAME SPOT"
          : t < ROBOT.start
            ? "GOAL: A FRIEND'S TICKLE"
            : t < T_NOTHING
              ? "TICKLE YOURSELF BY ROBOT"
              : t < DELAY.start
                ? "NO DELAY: NOTHING"
                : t < T_TICK2
                  ? `DELAY: ${(delayAt(t)).toFixed(2)} S`
                  : t < PREDICT.start
                    ? "DELAY 0.2 S: IT TICKLES!"
                    : t < MISS.start
                      ? "PREDICTED TOUCH: TURNED DOWN"
                      : t < T_TWIST
                        ? "DELAYED…"
                        : t < T_SURPRISE
                          ? "…AND TWISTED: PREDICTION MISSES"
                          : "SURPRISE = TICKLE";

  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 40%, #3a1f4d 0%, #1c1030 55%, #0c0716 100%)", overflow: "hidden" }}>
      <Audio src={staticFile("self-tickle/narration.wav")} />
      <Audio src={staticFile("self-tickle/bed.wav")} volume={0.6} />
      {/* soft drifting bokeh so the background is never static */}
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
        {Array.from({ length: 14 }).map((_, k) => (
          <circle key={k} cx={(k * 173 + t * (12 + k)) % 1180 - 50} cy={200 + ((k * 331) % 1300)} r={30 + (k % 4) * 18} fill={k % 3 === 0 ? MINT : PINK} opacity={0.05} />
        ))}
      </svg>

      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, transform: `scale(${zoom})`, transformOrigin: `${PALM.x}px ${PALM.y - 100}px` }}>
        <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
          <defs>
            <radialGradient id="glow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="rgba(255,95,162,0.65)" />
              <stop offset="100%" stopColor="rgba(255,95,162,0)" />
            </radialGradient>
          </defs>
          {/* tickle glow under the palm */}
          <circle cx={PALM.x} cy={PALM.y - 40} r={260 + 60 * squirm} fill="url(#glow)" opacity={0.25 + 0.75 * squirm} />
          <Hand squirm={squirm} t={t} />
          {marks}

          {/* robot rig */}
          {robotOn > 0.01 && (
            <g opacity={robotOn}>
              {/* base */}
              <rect x={BASE.x - 50} y={BASE.y - 40} width={100} height={80} rx={18} fill="#2a2f45" stroke={STEEL} strokeWidth={5} />
              <path d={`M ${BASE.x} ${BASE.y} L ${ex} ${ey} L ${padPos.x} ${padPos.y - 30}`} fill="none" stroke={STEEL} strokeWidth={22} strokeLinejoin="round" strokeLinecap="round" />
              <circle cx={ex} cy={ey} r={18} fill="#2a2f45" stroke={STEEL} strokeWidth={5} />
              {/* cable to joystick */}
              <path d={`M ${BASE.x} ${BASE.y + 40} C ${BASE.x - 20} ${BASE.y + 400}, ${JOY.x - 120} ${JOY.y - 300}, ${JOY.x - 40} ${JOY.y}`} fill="none" stroke="rgba(154,166,196,0.5)" strokeWidth={6} strokeDasharray="4 10" />
            </g>
          )}
          {/* prediction ghost (where the brain expects the touch) */}
          {ghostOn > 0.01 && (
            <g opacity={ghostOn}>
              <circle cx={handPos.x} cy={handPos.y} r={44} fill="rgba(94,242,196,0.15)" stroke={MINT} strokeWidth={6} strokeDasharray="12 9" />
              {missOn > 0.01 && mismatch > 20 && <line x1={handPos.x} y1={handPos.y} x2={padPos.x} y2={padPos.y} stroke={PINK} strokeWidth={6} strokeDasharray="10 8" opacity={missOn} />}
            </g>
          )}
          {/* robot pad (soft foam) */}
          {robotOn > 0.01 && (
            <g opacity={robotOn}>
              <ellipse cx={padPos.x} cy={padPos.y} rx={44} ry={30} fill="#ffd0e4" stroke={PINK} strokeWidth={5} />
              <ellipse cx={padPos.x - 10} cy={padPos.y - 8} rx={14} ry={8} fill="rgba(255,255,255,0.7)" />
            </g>
          )}
          {/* the two fingers of the hook */}
          <Finger x={own.x} y={own.y} angle={-35} color={SKIN} sleeve="#3d2a63" o={Math.min(1, ownOn)} />
          <Finger x={frX} y={fr.y} angle={40} color={FRIEND} sleeve="#1f6e74" o={Math.min(1, friendOn)} />

          {/* joystick moved by the other hand */}
          {robotOn > 0.01 && (
            <g opacity={robotOn}>
              <rect x={JOY.x - 90} y={JOY.y + 10} width={180} height={50} rx={16} fill="#2a2f45" stroke={STEEL} strokeWidth={4} />
              <line x1={JOY.x} y1={JOY.y + 30} x2={joyX} y2={JOY.y - 40} stroke={STEEL} strokeWidth={14} strokeLinecap="round" />
              <circle cx={joyX} cy={JOY.y - 50} r={40} fill={SKIN} stroke={SKIN_D} strokeWidth={4} />
            </g>
          )}

          {/* brain + nerve */}
          {brainOn > 0.01 && (
            <g opacity={brainOn * (1 - 0.6 * endA)}>
              <path d={`M 800 ${PALM.y} C 760 ${PALM.y - 250}, 760 ${BRAIN.y + 260}, ${BRAIN.x + 140} ${BRAIN.y + 30}`} fill="none" stroke="rgba(255,95,162,0.35)" strokeWidth={10} />
              <ellipse cx={BRAIN.x} cy={BRAIN.y} rx={170} ry={115} fill="#f59fc4" stroke="#c45a8c" strokeWidth={6} />
              <path d={`M ${BRAIN.x} ${BRAIN.y - 112} C ${BRAIN.x - 20} ${BRAIN.y - 40}, ${BRAIN.x + 20} ${BRAIN.y + 40}, ${BRAIN.x} ${BRAIN.y + 112}`} fill="none" stroke="#c45a8c" strokeWidth={6} />
              {[-1, 1].map((sgn) => (
                <g key={sgn}>
                  <path d={`M ${BRAIN.x + sgn * 40} ${BRAIN.y - 70} q ${sgn * 50} 20 ${sgn * 90} -10`} fill="none" stroke="#c45a8c" strokeWidth={6} strokeLinecap="round" />
                  <path d={`M ${BRAIN.x + sgn * 30} ${BRAIN.y} q ${sgn * 60} -30 ${sgn * 120} 10`} fill="none" stroke="#c45a8c" strokeWidth={6} strokeLinecap="round" />
                  <path d={`M ${BRAIN.x + sgn * 40} ${BRAIN.y + 60} q ${sgn * 50} 10 ${sgn * 90} -20`} fill="none" stroke="#c45a8c" strokeWidth={6} strokeLinecap="round" />
                </g>
              ))}
              {/* dashed prediction link brain -> ghost */}
              <line x1={BRAIN.x - 60} y1={BRAIN.y + 110} x2={handPos.x} y2={handPos.y - 46} stroke={MINT} strokeWidth={5} strokeDasharray="8 12" opacity={ghostOn * (1 - endA)} />
              {/* volume dimmer */}
              <rect x={BRAIN.x - 120} y={BRAIN.y - 20} width={240} height={40} rx={20} fill="rgba(12,7,22,0.8)" />
              <rect x={BRAIN.x - 112} y={BRAIN.y - 12} width={224 * dimmer} height={24} rx={12} fill={dimmer < 0.3 ? MINT : PINK} />
            </g>
          )}
          {dots}
        </svg>
      </div>

      {/* labels */}
      <Label x={own.x - 150} y={own.y + 260} color={CREAM} o={Math.min(1, ownOn) * (t < HOOK.end ? 1 : 0.9) * (1 - endA)} size={36}>
        YOU
      </Label>
      <Label x={frX + 170} y={fr.y + 250} color={MINT} o={Math.min(1, friendOn) * (1 - endA)} size={36}>
        FRIEND
      </Label>
      <Label x={250} y={1085} color={STEEL} o={robotOn * (1 - endA) * (t < PREDICT.start ? 1 : 0)} size={34}>
        YOUR OTHER HAND
      </Label>
      <Label x={250} y={400} color={STEEL} o={robotOn * interpolate(t, [ROBOT.start, ROBOT.start + 0.4, DELAY.start, DELAY.start + 0.3], [0, 1, 1, 0], clamp)} size={34}>
        ROBOT ARM
      </Label>
      <Label x={BRAIN.x} y={BRAIN.y - 160} color={CREAM} o={brainOn * (1 - endA)} size={38}>
        {t < T_MOVE ? "YOUR BRAIN" : t < MISS.start ? "PREDICTS · TURNS IT DOWN" : t < T_TICKLES ? "PREDICTION MISSES" : "SURPRISE!"}
      </Label>
      <Label x={handPos.x - 20} y={handPos.y + 90} color={MINT} o={ghostOn * (1 - endA) * interpolate(t, [T_PREDICTS, T_PREDICTS + 0.3, MISS.start, MISS.start + 0.3], [0, 1, 1, 0], clamp)} size={34}>
        PREDICTED
      </Label>

      <Label x={540} y={330} color={MINT} o={interpolate(t, [T_NOTHING - 0.1, T_NOTHING + 0.15, DELAY.start + 0.1, DELAY.start + 0.4], [0, 1, 1, 0], clamp)} size={86 + 6 * Math.sin(t * 8)}>
        NOTHING.
      </Label>
      {/* delay clock */}
      {clockOn > 0.01 && (
        <div style={{ position: "absolute", left: 60, top: 590, opacity: Math.min(1, clockOn) * (1 - endA), fontFamily: FONT, fontWeight: 700, textAlign: "center", width: 170 }}>
          <svg width={150} height={150} style={{ display: "block", margin: "0 auto" }}>
            <circle cx={75} cy={75} r={66} fill="rgba(12,7,22,0.85)" stroke={CREAM} strokeWidth={6} />
            <path d={`M 75 75 L 75 9 A 66 66 0 ${d > 0.1 ? 1 : 0} 1 ${75 + 66 * Math.sin((d / 0.2) * Math.PI * 1.2)} ${75 - 66 * Math.cos((d / 0.2) * Math.PI * 1.2)} Z`} fill={PINK} opacity={d > 0.005 ? 0.9 : 0} />
            <line x1={75} y1={75} x2={75 + 56 * Math.sin((d / 0.2) * Math.PI * 1.2)} y2={75 - 56 * Math.cos((d / 0.2) * Math.PI * 1.2)} stroke={CREAM} strokeWidth={6} strokeLinecap="round" />
          </svg>
          <div style={{ fontSize: 34, color: CREAM, marginTop: 6, textShadow: "0 3px 12px rgba(0,0,0,0.9)" }}>DELAY</div>
          <div style={{ fontSize: 40, color: PINK, textShadow: "0 3px 12px rgba(0,0,0,0.9)" }}>{d.toFixed(2)} S</div>
        </div>
      )}

      {/* tickle meter */}
      <div style={{ position: "absolute", left: 870, top: 600, width: 170, textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: 34, letterSpacing: 2, color: PINK, textShadow: "0 3px 12px rgba(0,0,0,0.9)", opacity: 1 - endA }}>TICKLE</div>
      <div style={{ position: "absolute", left: 916, top: 650, width: 78, height: 420, borderRadius: 39, background: "rgba(255,255,255,0.08)", border: `5px solid ${meter > GOAL ? PINK : "rgba(255,243,248,0.4)"}`, overflow: "hidden", opacity: 1 - endA, boxShadow: `0 0 ${70 * Math.max(hit, hit1)}px rgba(255,95,162,${Math.max(hit, hit1)})` }}>
        <div style={{ position: "absolute", left: 0, bottom: 0, width: "100%", height: 420 * Math.min(1, meter), background: `linear-gradient(0deg, #7a3cff, ${PINK})` }} />
      </div>
      {/* goal line */}
      <div style={{ position: "absolute", left: 900, top: 650 + 420 * (1 - GOAL), width: 110, height: 6, background: CREAM, opacity: (1 - endA) * interpolate(t, [T_REACH - 0.3, T_REACH, T_REACH + 0.6, T_REACH + 1.2], [0.55, 1, 1, 0.75], clamp) }} />
      <Label x={955} y={650 + 420 * (1 - GOAL) - 32} color={CREAM} o={(1 - endA) * interpolate(t, [T_REACH - 0.3, T_REACH], [0.6, 1], clamp)} size={26}>
        FRIEND
      </Label>
      <Label x={955} y={1100} color={meter > GOAL ? PINK : DIM} o={1 - endA} size={30}>
        {meter > GOAL ? "HA HA!" : "MEH"}
      </Label>

      {/* status line */}
      <div style={{ position: "absolute", left: 40, top: 1300, width: 840, textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: 44, letterSpacing: 2, color: t >= T_TICK2 && t < PREDICT.start ? PINK : t >= T_SURPRISE ? PINK : CREAM, textShadow: "0 3px 14px rgba(0,0,0,0.95)", opacity: 1 - endA }}>
        {status}
      </div>
      <div style={{ position: "absolute", left: 40, top: 1364, width: 840, textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: 28, letterSpacing: 3, color: DIM, opacity: (1 - endA) * interpolate(t, [ROBOT.start, ROBOT.start + 0.4], [0, 1], clamp), textShadow: "0 3px 12px rgba(0,0,0,0.9)" }}>
        SIMPLIFIED · AFTER A 1999 EXPERIMENT
      </div>

      {/* payoff */}
      <div style={{ position: "absolute", top: 1060, left: 60, width: 960, padding: "22px 0", borderRadius: 30, background: `rgba(14,8,26,${0.85 * endA})`, textAlign: "center", fontFamily: FONT }}>
        <div style={{ fontWeight: 700, fontSize: 58, letterSpacing: 2, color: CREAM, opacity: endA, transform: `translateY(${20 * (1 - endA)}px)`, textShadow: "0 4px 24px rgba(0,0,0,0.95)" }}>YOU CAN'T TICKLE YOURSELF.</div>
        <div style={{ fontWeight: 700, fontSize: 56, lineHeight: 1.1, color: PINK, opacity: endB, transform: `scale(${0.8 + 0.2 * endB})`, textShadow: "0 6px 30px rgba(0,0,0,0.95)" }}>YOU CAN'T SURPRISE YOURSELF.</div>
      </div>

      <AbsoluteFill style={{ background: `rgba(255,95,162,${0.18 * hit})`, pointerEvents: "none" }} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 62%, rgba(0,0,0,0.45) 100%)", pointerEvents: "none" }} />
      <SeriesTag name="Why It Happens" n={17} accent={PINK} until={HOOK.end} />
      <Captions lines={timeline.lines} top={1440} accent={PINK} />
      <SeriesOutro name="Why It Happens" next={18} accent={PINK} />
    </AbsoluteFill>
  );
};
