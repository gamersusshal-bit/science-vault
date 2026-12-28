import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, Line } from "../../primitives/Captions";
import { HookTitle } from "../../primitives/HookTitle";
import { SeriesTag } from "../../primitives/SeriesTag";
import { SeriesOutro } from "../../primitives/SeriesOutro";
import { FONT, useFonts } from "../../primitives/useFonts";
import timelineJson from "../../../videos/spoon-bend/timeline.json";

// Flat look (PLAYBOOK 2g test: technology is 3D on even dates, so science is flat today).
// Palette: deep plum kitchen at night, a tall glass, silver spoon, cool blue water, tangerine accent for light rays.
// The shift of the spoon's image is exaggerated so it is easy to see; labelled SIMPLIFIED.
const timeline = timelineJson as { duration: number; lines: Line[] };
const line = (id: string) => timeline.lines.find((l) => l.id === id)!;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z']/g, "");
const at = (id: string, w: string) => line(id).words.find((x) => norm(x.text).startsWith(w))!.start;

const ACCENT = "#ff8a3d";
const BG = "#1b1024";
const WATER = "#3fa9e8";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.inOut(Easing.cubic);
const ramp = (t: number, a: number, b: number, e: (x: number) => number = ease) => interpolate(t, [a, b], [0, 1], { ...clamp, easing: e });
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

const HOOK = line("hook");
const FILL = line("fill");
const POUR = line("pour");
const LIGHT = line("light");
const STRANGE = line("strange");
const FISH = line("fish");
const PAYOFF = line("payoff");
const END = timeline.duration;
const T_BROKE = at("hook", "broke");
const T_BENDS = at("light", "bends");
const T_TRACES = at("strange", "traces");
const T_ISNT = at("strange", "isn't");
const T_DEEPER = at("fish", "deeper");

// glass (pixels)
const GX0 = 290;
const GX1 = 790;
const GTOP = 640;
const GBOT = 1390;
const L_HALF = 1010; // resting water level
const L_FULL = 700; // the fill line
const L_EMPTY = GBOT - 4;

// the spoon, a straight line from handle end H to bowl B (at rest)
const H = { x: 850, y: 420 };
const B = { x: 450, y: 1300 };
const SQUASH = 0.62; // simplified: how much shallower the fish image looks
const TURN = 0.55; // simplified: how far the spoon's underwater image swings toward flat (radians)
const SHORT = 0.75; // and how much shorter it looks
const JUMP = -34; // and the sideways jump at the surface that makes it look snapped

const waterAt = (t: number) => {
  let L = L_HALF;
  L = mix(L, L_FULL, ramp(t, FILL.start + 0.1, FILL.end - 0.2, Easing.inOut(Easing.quad)));
  L = mix(L, L_EMPTY, ramp(t, POUR.start + 0.05, POUR.start + 1.2, Easing.in(Easing.quad)));
  L = mix(L, L_HALF, ramp(t, POUR.end - 0.1, LIGHT.start + 0.4, Easing.out(Easing.quad)));
  return L;
};
// spoon drop / lift (frame 0 and the last frame match)
const spoonDY = (t: number) => -200 * (1 - ramp(t, 0, 0.4, Easing.in(Easing.quad))) - 200 * ramp(t, END - 1.3, END - 0.05, Easing.out(Easing.quad));

type P = { x: number; y: number };
const lerpP = (a: P, b: P, k: number): P => ({ x: mix(a.x, b.x, k), y: mix(a.y, b.y, k) });
// where an underwater point appears, seen from above and to the right (simplified)
// the spoon's image: the underwater part swings toward flat and looks shorter, about the point where it crosses the surface
const image = (p: P, S: number, dy: number): P => {
  if (p.y <= S) return p;
  const h = { x: H.x, y: H.y + dy };
  const k = (S - h.y) / (p.y - h.y);
  const c = { x: mix(h.x, p.x, k), y: S };
  const vx = p.x - c.x;
  const vy = p.y - c.y;
  const ca = Math.cos(TURN);
  const sa = Math.sin(TURN);
  return { x: c.x + JUMP + SHORT * (vx * ca - vy * sa), y: c.y + SHORT * (vx * sa + vy * ca) };
};

const SpoonShape: React.FC<{ h: P; b: P; color: string; opacity: number; dashed?: boolean; glow?: string }> = ({ h, b, color, opacity, dashed, glow }) => {
  const ang = (Math.atan2(b.y - h.y, b.x - h.x) * 180) / Math.PI;
  const bowl = { x: b.x, y: b.y };
  if (opacity <= 0.01) return null;
  return (
    <g opacity={opacity} style={glow ? { filter: `drop-shadow(0 0 14px ${glow})` } : undefined}>
      <line x1={h.x} y1={h.y} x2={b.x} y2={b.y} stroke={color} strokeWidth={dashed ? 8 : 26} strokeLinecap="round" strokeDasharray={dashed ? "22 18" : undefined} />
      <ellipse cx={bowl.x} cy={bowl.y} rx={64} ry={40} transform={`rotate(${ang} ${bowl.x} ${bowl.y})`} fill={dashed ? "none" : color} stroke={dashed ? color : "#8d96a8"} strokeWidth={dashed ? 8 : 4} strokeDasharray={dashed ? "22 18" : undefined} />
    </g>
  );
};

// a spoon that may cross the water surface S: drawn real above, as its image below
const Spoon: React.FC<{ dy: number; S: number; opacity: number }> = ({ dy, S, opacity }) => {
  const h = { x: H.x, y: H.y + dy };
  const b = { x: B.x, y: B.y + dy };
  if (b.y <= S) return <SpoonShape h={h} b={b} color="url(#steel)" opacity={opacity} />;
  const k = (S - h.y) / (b.y - h.y);
  const p = lerpP(h, b, Math.max(0, k));
  const bi = image(b, S, dy);
  const pj = { x: p.x + JUMP, y: p.y };
  return (
    <g>
      <line x1={h.x} y1={h.y} x2={p.x} y2={p.y} stroke="url(#steel)" strokeWidth={26} strokeLinecap="round" opacity={opacity} />
      <SpoonShape h={pj} b={bi} color="#c9d3e6" opacity={opacity * 0.92} />
    </g>
  );
};

const Fish: React.FC<{ x: number; y: number; color: string; opacity: number; dashed?: boolean; flip?: number }> = ({ x, y, color, opacity, dashed, flip = 1 }) =>
  opacity > 0.01 ? (
    <g transform={`translate(${x} ${y}) scale(${flip} 1)`} opacity={opacity}>
      <path d="M -70 0 C -40 -38, 40 -38, 70 0 C 40 38, -40 38, -70 0 Z" fill={dashed ? "none" : color} stroke={color} strokeWidth={dashed ? 7 : 3} strokeDasharray={dashed ? "16 12" : undefined} />
      <path d="M 66 0 L 110 -30 L 104 0 L 110 30 Z" fill={dashed ? "none" : color} stroke={color} strokeWidth={dashed ? 7 : 3} strokeDasharray={dashed ? "16 12" : undefined} />
      {!dashed && <circle cx={-40} cy={-8} r={8} fill="#1b1024" />}
    </g>
  ) : null;

const Label: React.FC<{ t: number }> = ({ t }) => {
  let text = "";
  let color = "#ffffff";
  if (t >= FILL.start + 0.2 && t < POUR.start) { text = "THE BREAK RIDES THE SURFACE"; color = ACCENT; }
  if (t >= POUR.start + 1.0 && t < LIGHT.start) text = "NO WATER: STRAIGHT";
  if (t >= LIGHT.start + 0.3 && t < STRANGE.start) { text = T_BENDS < t ? "LIGHT BENDS HERE" : "LIGHT SLOWS IN WATER"; color = ACCENT; }
  if (t >= T_TRACES && t < FISH.start) { text = t >= T_ISNT ? "WHERE YOU SEE IT" : "TRACED STRAIGHT BACK"; color = ACCENT; }
  if (t >= T_DEEPER - 0.2 && t < PAYOFF.start) { text = "DEEPER THAN IT LOOKS"; color = ACCENT; }
  if (!text) return null;
  return (
    <div style={{ position: "absolute", top: 300, width: "100%", textAlign: "center", zIndex: 45 }}>
      <span style={{ fontFamily: FONT, fontWeight: 700, fontSize: 54, letterSpacing: 3, color, background: "rgba(20,8,28,0.82)", padding: "10px 28px", borderRadius: 20 }}>{text}</span>
    </div>
  );
};

export const SpoonBend: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const S = waterAt(t);
  const dy = spoonDY(t);
  const waterOn = S < GBOT - 6;

  // camera: a gentle push-in for the explanation, back to the frame-0 framing for the loop
  const push = ramp(t, LIGHT.start - 0.2, LIGHT.start + 0.8) * (1 - ramp(t, PAYOFF.start - 0.3, PAYOFF.start + 0.8));
  const scale = 1 + 0.12 * push + 0.03 * Math.sin(t * 0.9);
  const shake = 10 * Math.exp(-Math.max(0, t - 0.4) * 7) * (t > 0.38 ? 1 : 0);
  const camX = Math.sin(t * 61) * shake;
  const camY = Math.cos(t * 53) * shake - 40 * push;

  // darken the room while the light is explained
  const dim = ramp(t, LIGHT.start - 0.1, LIGHT.start + 0.5) * (1 - ramp(t, PAYOFF.start - 0.2, PAYOFF.start + 0.6));

  // pour stream for the fill
  const pourOn = ramp(t, FILL.start - 0.1, FILL.start + 0.15) * (1 - ramp(t, FILL.end - 0.4, FILL.end - 0.1));
  // splash when the spoon enters (frame 0) and when it lifts out
  const splash = (t0: number) => (t >= t0 ? Math.exp(-(t - t0) * 2.2) : 0);
  const sp = Math.max(splash(0.38), 0);

  // the light ray: real bowl R, surface point Q on the line from the image A to the eye E
  const EYE = { x: 930, y: 560 };
  const bowlReal = { x: B.x, y: B.y + dy };
  const A = image(bowlReal, S, dy);
  const kq = (S - EYE.y) / (A.y - EYE.y);
  const Q = { x: mix(EYE.x, A.x, kq), y: S };
  const rayOn = ramp(t, LIGHT.start + 0.2, LIGHT.start + 0.6) * (1 - ramp(t, FISH.start - 0.2, FISH.start + 0.3));
  // a photon pulse: slow under water, fast in air
  const cyc = ((t - LIGHT.start) % 1.6) / 1.6;
  const pulse = (() => {
    if (t < LIGHT.start + 0.4 || rayOn < 0.5) return null;
    if (cyc < 0.62) return lerpP(R(bowlReal), Q, cyc / 0.62);
    return lerpP(Q, EYE, (cyc - 0.62) / 0.38);
  })();
  const traceOn = ramp(t, T_TRACES, T_TRACES + 0.8) * (1 - ramp(t, FISH.start - 0.2, FISH.start + 0.3));
  const ghostOn = ramp(t, T_ISNT - 0.3, T_ISNT + 0.3) * (1 - ramp(t, FISH.start - 0.2, FISH.start + 0.3));
  const realDashOn = ramp(t, LIGHT.start + 0.1, LIGHT.start + 0.6) * (1 - ramp(t, FISH.start - 0.2, FISH.start + 0.3));

  // fish
  const fishIn = ramp(t, FISH.start - 0.3, FISH.start + 0.6, Easing.out(Easing.cubic)) * (1 - ramp(t, PAYOFF.start + 0.2, PAYOFF.start + 1.0));
  const fishX = mix(140, 610, ramp(t, FISH.start - 0.3, FISH.start + 0.8, Easing.out(Easing.cubic))) + 200 * ramp(t, PAYOFF.start, PAYOFF.start + 1.2, Easing.in(Easing.quad));
  const FISH_Y = 1290;
  const fishImgY = S + (FISH_Y - S) * SQUASH;
  const spoonFade = 1 - 0.75 * ramp(t, FISH.start - 0.3, FISH.start + 0.3) * (1 - ramp(t, PAYOFF.start, PAYOFF.start + 0.6));

  const bubbles = Array.from({ length: 10 }, (_, i) => {
    const k = (t * (0.22 + (i % 4) * 0.06) + i * 0.137) % 1;
    return { x: GX0 + 40 + ((i * 97) % 420), y: mix(GBOT - 20, S + 20, k), r: 5 + (i % 3) * 3 };
  });

  return (
    <AbsoluteFill style={{ background: BG, overflow: "hidden" }}>
      <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 45%, #3a2048 0%, #1b1024 60%, #0c0611 100%)" }} />
      <AbsoluteFill style={{ background: "#05020a", opacity: 0.55 * dim }} />
      <svg width={1080} height={1920} style={{ position: "absolute", transform: `translate(${camX}px, ${camY}px) scale(${scale})`, transformOrigin: "540px 1000px" }}>
        <defs>
          <linearGradient id="steel" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#f4f7fc" />
            <stop offset="0.5" stopColor="#aeb7c7" />
            <stop offset="1" stopColor="#e3e8f1" />
          </linearGradient>
          <linearGradient id="water" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={WATER} stopOpacity={0.55} />
            <stop offset="1" stopColor="#1f5fa8" stopOpacity={0.7} />
          </linearGradient>
          <clipPath id="glassClip">
            <path d={`M ${GX0 + 10} ${GTOP} L ${GX1 - 10} ${GTOP} L ${GX1 - 22} ${GBOT - 30} Q ${GX1 - 26} ${GBOT} ${GX1 - 60} ${GBOT} L ${GX0 + 60} ${GBOT} Q ${GX0 + 26} ${GBOT} ${GX0 + 22} ${GBOT - 30} Z`} />
          </clipPath>
        </defs>
        {/* table */}
        <rect x={-200} y={GBOT} width={1480} height={700} fill="#2a1630" />
        <rect x={-200} y={GBOT} width={1480} height={8} fill="#4a2a52" />
        <ellipse cx={540} cy={GBOT + 6} rx={300} ry={26} fill="#000" opacity={0.35} />

        {/* pour stream */}
        {pourOn > 0.01 && (
          <g opacity={pourOn}>
            <path d={`M 560 120 C 556 300, 552 ${S - 200}, 548 ${S}`} stroke={WATER} strokeWidth={34} fill="none" strokeLinecap="round" opacity={0.75} />
            {Array.from({ length: 6 }, (_, i) => (
              <circle key={i} cx={548 + Math.sin(t * 20 + i) * 40} cy={S - 10 - ((t * 300 + i * 40) % 60)} r={9} fill={WATER} opacity={0.8} />
            ))}
          </g>
        )}

        {/* glass back */}
        <path d={`M ${GX0} ${GTOP} L ${GX1} ${GTOP} L ${GX1 - 12} ${GBOT - 30} Q ${GX1 - 16} ${GBOT + 10} ${GX1 - 60} ${GBOT + 10} L ${GX0 + 60} ${GBOT + 10} Q ${GX0 + 16} ${GBOT + 10} ${GX0 + 12} ${GBOT - 30} Z`} fill="#ffffff" opacity={0.05} />

        {/* real spoon hidden part (dashed), for the explanation */}
        {realDashOn > 0.01 && (
          <SpoonShape h={lerpP({ x: H.x, y: H.y + dy }, bowlReal, Math.max(0, (S - H.y - dy) / (bowlReal.y - H.y - dy)))} b={bowlReal} color="#ffffff" opacity={0.75 * realDashOn} dashed />
        )}

        {/* the spoon: real above the surface, its image below */}
        <Spoon dy={dy} S={S} opacity={spoonFade} />

        {/* water */}
        {waterOn && (
          <g clipPath="url(#glassClip)">
            <rect x={GX0} y={S} width={GX1 - GX0} height={GBOT - S + 20} fill="url(#water)" />
            {bubbles.map((b, i) => (b.y > S + 10 ? <circle key={i} cx={b.x} cy={b.y} r={b.r} fill="none" stroke="#bfe6ff" strokeWidth={3} opacity={0.5} /> : null))}
            {/* fish: real (deep) and image (shallower) */}
            <Fish x={fishX} y={FISH_Y} color="#ffb347" opacity={fishIn * 0.55} dashed />
            <Fish x={fishX - (FISH_Y - S) * 0.12} y={fishImgY} color="#ffb347" opacity={fishIn} />
          </g>
        )}
        {waterOn && <ellipse cx={540} cy={S} rx={(GX1 - GX0) / 2 - 12} ry={18} fill="#9fd8ff" opacity={0.35} />}
        {waterOn && <line x1={GX0 + 14} y1={S} x2={GX1 - 14} y2={S} stroke="#d4efff" strokeWidth={4} opacity={0.8} />}

        {/* splash rings and droplets where the spoon enters */}
        {sp > 0.02 && (
          <g>
            {[0, 1, 2].map((i) => {
              const k = Math.min(1, (t - 0.38) * 1.6 - i * 0.25);
              return k > 0 ? <ellipse key={i} cx={lerpP(H, B, (S - H.y) / (B.y - H.y)).x} cy={S} rx={30 + 160 * k} ry={8 + 26 * k} fill="none" stroke="#e8f6ff" strokeWidth={5} opacity={(1 - k) * 0.9} /> : null;
            })}
            {Array.from({ length: 9 }, (_, i) => {
              const dt = t - 0.38;
              const ang = -Math.PI / 2 + (i - 4) * 0.28;
              const v = 520 + (i % 3) * 90;
              const x = 670 + Math.cos(ang) * v * dt;
              const y = S + Math.sin(ang) * v * dt + 1400 * dt * dt;
              return dt > 0 && y < S + 5 ? <circle key={i} cx={x} cy={y} r={11 - (i % 3) * 2} fill="#cfeeff" opacity={0.9} /> : null;
            })}
          </g>
        )}

        {/* the fill line meter */}
        {(() => {
          const o = ramp(t, FILL.start - 0.2, FILL.start + 0.2) * (1 - ramp(t, POUR.start + 0.2, POUR.start + 0.6));
          const reached = S <= L_FULL + 4;
          return o > 0.01 ? (
            <g opacity={o}>
              <line x1={GX0 - 30} y1={L_FULL} x2={GX1 + 30} y2={L_FULL} stroke={ACCENT} strokeWidth={6} strokeDasharray="26 16" />
              <text x={GX0 - 36} y={L_FULL - 18} fill={ACCENT} fontFamily={FONT} fontWeight={700} fontSize={36} letterSpacing={2}>
                {reached ? "FULL" : "FILL LINE"}
              </text>
            </g>
          ) : null;
        })()}

        {/* the eye, the ray and the trace back */}
        {rayOn > 0.01 && (
          <g opacity={rayOn}>
            <line x1={R(bowlReal).x} y1={R(bowlReal).y} x2={Q.x} y2={Q.y} stroke={ACCENT} strokeWidth={10} strokeLinecap="round" style={{ filter: `drop-shadow(0 0 10px ${ACCENT})` }} />
            <line x1={Q.x} y1={Q.y} x2={EYE.x} y2={EYE.y} stroke={ACCENT} strokeWidth={10} strokeLinecap="round" style={{ filter: `drop-shadow(0 0 10px ${ACCENT})` }} />
            {/* bend marker */}
            <circle cx={Q.x} cy={Q.y} r={18 + 6 * Math.sin(t * 8)} fill="none" stroke="#ffffff" strokeWidth={5} opacity={ramp(t, T_BENDS - 0.2, T_BENDS + 0.2)} />
            {pulse && <circle cx={pulse.x} cy={pulse.y} r={20} fill="#fff4e0" style={{ filter: `drop-shadow(0 0 16px ${ACCENT})` }} />}
            {/* eye */}
            <g transform={`translate(${EYE.x} ${EYE.y}) rotate(${(Math.atan2(Q.y - EYE.y, Q.x - EYE.x) * 180) / Math.PI + 180})`}>
              <path d="M -60 0 Q 0 -46 60 0 Q 0 46 -60 0 Z" fill="#ffffff" stroke="#2a1630" strokeWidth={5} />
              <circle cx={-14} cy={0} r={22} fill="#5a3a20" />
              <circle cx={-18} cy={0} r={10} fill="#0b0508" />
            </g>
            {traceOn > 0.01 && (
              <line x1={Q.x} y1={Q.y} x2={mix(Q.x, A.x, traceOn)} y2={mix(Q.y, A.y, traceOn)} stroke="#ffffff" strokeWidth={7} strokeDasharray="20 14" />
            )}
          </g>
        )}
        {ghostOn > 0.01 && (
          <circle cx={A.x} cy={A.y} r={90 + 8 * Math.sin(t * 6)} fill="none" stroke={ACCENT} strokeWidth={8} opacity={ghostOn} style={{ filter: `drop-shadow(0 0 12px ${ACCENT})` }} />
        )}
        {/* fish depth bracket */}
        {fishIn > 0.3 && t >= T_DEEPER - 0.2 && (
          <g opacity={ramp(t, T_DEEPER - 0.2, T_DEEPER + 0.2) * fishIn}>
            <line x1={GX1 + 40} y1={fishImgY} x2={GX1 + 40} y2={FISH_Y} stroke={ACCENT} strokeWidth={8} />
            <line x1={GX1 + 22} y1={fishImgY} x2={GX1 + 58} y2={fishImgY} stroke={ACCENT} strokeWidth={8} />
            <path d={`M ${GX1 + 18} ${FISH_Y - 26} L ${GX1 + 40} ${FISH_Y + 4} L ${GX1 + 62} ${FISH_Y - 26}`} stroke={ACCENT} strokeWidth={8} fill="none" />
          </g>
        )}

        {/* glass front: rim and highlights */}
        <path d={`M ${GX0} ${GTOP} L ${GX0 + 12} ${GBOT - 30} Q ${GX0 + 16} ${GBOT + 10} ${GX0 + 60} ${GBOT + 10} L ${GX1 - 60} ${GBOT + 10} Q ${GX1 - 16} ${GBOT + 10} ${GX1 - 12} ${GBOT - 30} L ${GX1} ${GTOP}`} fill="none" stroke="#e8f0ff" strokeWidth={8} opacity={0.55} />
        <ellipse cx={540} cy={GTOP} rx={(GX1 - GX0) / 2} ry={22} fill="none" stroke="#e8f0ff" strokeWidth={7} opacity={0.6} />
        <rect x={GX0 + 36} y={GTOP + 40} width={18} height={GBOT - GTOP - 120} rx={9} fill="#ffffff" opacity={0.12} />
      </svg>

      {t >= LIGHT.start && t < PAYOFF.start && (
        <div style={{ position: "absolute", top: 1250, left: 60, zIndex: 40, fontFamily: FONT, fontSize: 34, fontWeight: 700, letterSpacing: 2, color: "#e9d8f0", background: "rgba(20,8,28,0.7)", padding: "8px 20px", borderRadius: 14 }}>
          SIMPLIFIED
        </div>
      )}
      <Label t={t} />
      <HookTitle lines={["THIS SPOON", "JUST BROKE.", "OR DID IT?"]} until={HOOK.end} accent={ACCENT} top={170} />
      <SeriesTag name="Why It Happens" n={35} accent={ACCENT} from={HOOK.end + 0.2} until={HOOK.end + 2} />
      <Captions lines={timeline.lines} top={1440} accent={ACCENT} from={HOOK.end + 0.2} />
      <SeriesOutro name="Why It Happens" next={36} accent={ACCENT} />
      <Audio src={staticFile("spoon-bend/narration.wav")} />
      <Audio src={staticFile("spoon-bend/bed.wav")} volume={0.6} />
    </AbsoluteFill>
  );
};

// the real bowl point as a plain P (helper keeps the JSX short)
function R(p: P): P {
  return p;
}
void T_BROKE;
