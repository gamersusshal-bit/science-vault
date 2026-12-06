import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, Line } from "../../primitives/Captions";
import { SeriesTag } from "../../primitives/SeriesTag";
import { SeriesOutro } from "../../primitives/SeriesOutro";
import { FONT, useFonts } from "../../primitives/useFonts";
import timelineJson from "../../../videos/mouse-camera/timeline.json";

const timeline = timelineJson as { duration: number; lines: Line[] };
const line = (id: string) => timeline.lines.find((l) => l.id === id)!;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z']/g, "");
const wordStart = (id: string, w: string) => line(id).words.find((x) => norm(x.text).startsWith(w))!.start;

// palette: dark teal-graphite desk at night, hot orange accent, sensor red, cool teal for the camera view
const ORANGE = "#ff8a3d";
const RED = "#ff3b4a";
const TEAL = "#3ee6cf";
const INK = "#f2fbff";
const DIMINK = "rgba(242,251,255,0.7)";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.inOut(Easing.cubic);

const HOOK = line("hook");
const METER = line("meter");
const GLASS = line("glass");
const SPECKS = line("specks");
const COMPARE = line("compare");
const GLIDE = line("glide");
const PAYOFF = line("payoff");
const T_BALL = wordStart("hook", "ball");
const T_FLIP = wordStart("meter", "flip");
const T_CAMERA = wordStart("meter", "camera");
const T_FIFTEEN = wordStart("meter", "fifteen");
const T_SECOND = wordStart("meter", "second");
const T_SLIDE = wordStart("glass", "slide");
const T_CLEAR = wordStart("glass", "clear");
const T_FREEZES = wordStart("glass", "freezes");
const T_LIGHT = wordStart("specks", "light");
const T_SIDEWAYS = wordStart("specks", "sideways");
const T_BUMP = wordStart("specks", "bump");
const T_SHADOW = wordStart("specks", "shadow");
const T_TRICK = wordStart("compare", "trick");
const T_COMPARES = wordStart("compare", "compares");
const T_LAST = wordStart("compare", "last");
const T_MEASURES = wordStart("compare", "measures");
const T_SLID = wordStart("compare", "slid");
const T_SLIDES = wordStart("glide", "slides");
const T_CURSOR = wordStart("glide", "cursor");
const T_WATCHES = wordStart("payoff", "watches");

const rnd = (i: number) => {
  const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};
// desk texture: brightness 0..1 at integer cell (i, j)
const tex = (i: number, j: number) => {
  const a = rnd(i * 57.1 + j * 13.7);
  const b = rnd(i * 3.3 + j * 91.9 + 5);
  return Math.min(1, Math.max(0, 0.15 + 0.85 * (a > 0.72 ? 1 : a * 0.45) * (0.6 + 0.4 * b)));
};

// ---------- geometry ----------
const SCREEN = { x: 130, y: 250, w: 820, h: 400 };
const MOUSE_BASE = { x: 330, y: 1060 };

// mouse offset on the desk (world px)
const mouseOff = (t: number) => {
  let dx = interpolate(t, [0, T_BALL - 0.05, T_BALL + 0.55, HOOK.end, METER.start + 0.3], [-60, -60, 230, 180, 0], { ...clamp, easing: ease });
  let dy = interpolate(t, [0, T_BALL - 0.05, T_BALL + 0.55, HOOK.end, METER.start + 0.3], [40, 40, -40, -20, 0], { ...clamp, easing: ease });
  if (t > T_BALL + 0.5 && t < METER.start + 0.3) {
    const a = interpolate(t, [T_BALL + 0.5, T_BALL + 0.9, HOOK.end, METER.start + 0.3], [0, 1, 1, 0], clamp);
    dx += a * 70 * Math.sin((t - T_BALL) * 4.2);
    dy += a * 45 * Math.sin((t - T_BALL) * 2.6);
  }
  if (t > GLASS.start - 0.2 && t < SPECKS.start) {
    dx += interpolate(t, [T_SLIDE, T_CLEAR + 0.5, T_FREEZES + 0.6, GLASS.end + 0.3], [0, -150, -40, 0], { ...clamp, easing: ease });
    dy += interpolate(t, [T_SLIDE, T_CLEAR + 0.5, T_FREEZES + 0.6, GLASS.end + 0.3], [0, -60, 30, 0], { ...clamp, easing: ease });
  }
  if (t > GLIDE.start - 0.3) {
    const g = Math.max(0, t - (GLIDE.start - 0.3));
    const amp = interpolate(t, [GLIDE.start - 0.3, GLIDE.start + 0.6], [0, 1], { ...clamp, easing: ease });
    dx += amp * 230 * Math.sin(g * 2.3);
    dy += amp * 110 * Math.sin(g * 4.6);
  }
  return { dx, dy };
};
const frozen = (t: number) => t > T_SLIDE - 0.05 && t < SPECKS.start - 0.2;
const cursorAt = (t: number) => {
  const tt = frozen(t) ? T_SLIDE - 0.05 : t;
  const m = mouseOff(tt);
  return { x: SCREEN.x + SCREEN.w / 2 + 1.5 * m.dx, y: Math.min(SCREEN.y + SCREEN.h - 60, SCREEN.y + SCREEN.h * 0.72 + 1.0 * m.dy) };
};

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

// a picture from the camera: n x n grid of desk-texture cells, shifted by (ox, oy) cells
const PixelGrid: React.FC<{ x: number; y: number; size: number; n: number; ox: number; oy: number; blank?: number; flash?: number; tint?: string; border?: string }> = ({
  x,
  y,
  size,
  n,
  ox,
  oy,
  blank = 0,
  flash = 0,
  tint = TEAL,
  border = TEAL,
}) => {
  const c = size / n;
  const cells: React.ReactNode[] = [];
  const fx = Math.floor(ox);
  const fy = Math.floor(oy);
  const rx = ox - fx;
  const ry = oy - fy;
  for (let i = -1; i <= n; i++) {
    for (let j = -1; j <= n; j++) {
      const v = tex(i + fx, j + fy) * (1 - blank) + 0.45 * blank;
      const px = (i - rx) * c;
      const py = (j - ry) * c;
      cells.push(<rect key={`${i}_${j}`} x={px} y={py} width={c - 2} height={c - 2} fill={`rgba(${Math.round(30 + 200 * v)},${Math.round(40 + 200 * v)},${Math.round(44 + 190 * v)},1)`} />);
    }
  }
  return (
    <div style={{ position: "absolute", left: x, top: y, width: size, height: size, border: `5px solid ${border}`, borderRadius: 14, overflow: "hidden", boxShadow: `0 0 30px ${tint}55, 0 16px 40px rgba(0,0,0,0.6)`, background: "#0c1416" }}>
      <svg width={size} height={size}>{cells}</svg>
      <div style={{ position: "absolute", inset: 0, background: "#ffffff", opacity: flash }} />
    </div>
  );
};

const MouseTop: React.FC<{ x: number; y: number; flip: number; glow: number }> = ({ x, y, flip, glow }) => {
  // flip: 0 = top side up, 1 = underside showing. Squash through 0.5.
  const sx = Math.abs(Math.cos(flip * Math.PI));
  const under = flip > 0.5;
  return (
    <div style={{ position: "absolute", left: x - 110, top: y - 170, width: 220, height: 340, transform: `scaleX(${Math.max(0.04, sx)}) rotate(${-6 + 6 * flip}deg)` }}>
      <svg width={220} height={340} style={{ overflow: "visible" }}>
        <defs>
          <radialGradient id="mbody" cx="45%" cy="35%" r="70%">
            <stop offset="0%" stopColor="#5b6a74" />
            <stop offset="60%" stopColor="#2f3a42" />
            <stop offset="100%" stopColor="#1a2228" />
          </radialGradient>
        </defs>
        <ellipse cx={110} cy={180} rx={112} ry={166} fill="rgba(0,0,0,0.45)" transform="translate(8 14)" />
        <path d="M 110 6 C 190 6 214 80 214 170 C 214 270 172 334 110 334 C 48 334 6 270 6 170 C 6 80 30 6 110 6 Z" fill={under ? "#151b20" : "url(#mbody)"} stroke={under ? "#3a4650" : ORANGE} strokeWidth={4} />
        {!under && (
          <>
            <line x1={110} y1={10} x2={110} y2={120} stroke="#11181d" strokeWidth={5} />
            <path d="M 12 120 Q 110 140 208 120" stroke="#11181d" strokeWidth={4} fill="none" />
            <rect x={100} y={40} width={20} height={50} rx={10} fill="#11181d" stroke={ORANGE} strokeWidth={3} />
          </>
        )}
        {under && (
          <>
            <rect x={40} y={30} width={140} height={14} rx={7} fill="#2a333b" />
            <rect x={40} y={296} width={140} height={14} rx={7} fill="#2a333b" />
            <circle cx={110} cy={170} r={48} fill="#0a0e11" stroke="#566370" strokeWidth={4} />
            <circle cx={110} cy={170} r={26} fill={`rgba(255,59,74,${0.5 + 0.5 * glow})`} style={{ filter: `drop-shadow(0 0 ${14 + 20 * glow}px ${RED})` }} />
            <circle cx={102} cy={162} r={8} fill="rgba(255,255,255,0.8)" />
          </>
        )}
      </svg>
    </div>
  );
};

export const MouseCamera: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const m = mouseOff(t);
  const cur = cursorAt(t);
  const flip = interpolate(t, [T_FLIP - 0.05, T_FLIP + 0.55, GLASS.start - 0.6, GLASS.start - 0.05], [0, 1, 1, 0], { ...clamp, easing: ease });
  const lift = Math.sin(Math.min(1, Math.max(0, flip)) * Math.PI) * 40;

  // camera shutter: a picture every so often (drawn slower than real, 1500/s can't be shown)
  const shutter = (t * 6) % 1;
  const shutterFlash = interpolate(shutter, [0, 0.12], [0.35, 0], clamp);

  // meter: pictures per second gauge
  const rate = interpolate(t, [T_CAMERA, T_SECOND + 0.2], [0, 1500], { ...clamp, easing: Easing.out(Easing.cubic) });
  const meterOn = t > T_CAMERA - 0.2;
  const total = Math.max(0, (t - T_CAMERA) * 1500 * interpolate(t, [T_CAMERA, T_SECOND + 0.2], [0, 1], clamp));

  // glass
  const glass = interpolate(t, [T_SLIDE - 0.2, T_CLEAR + 0.2, GLASS.end + 0.1, SPECKS.start + 0.2], [0, 1, 1, 0], { ...clamp, easing: ease });
  const lost = frozen(t) && t > T_FREEZES - 0.1;

  // panels
  const sidePanel = interpolate(t, [SPECKS.start - 0.25, SPECKS.start + 0.25, COMPARE.start - 0.05, COMPARE.start + 0.35], [0, 1, 1, 0], { ...clamp, easing: ease });
  const cmpPanel = interpolate(t, [COMPARE.start - 0.05, COMPARE.start + 0.35, GLIDE.start - 0.2, GLIDE.start + 0.25], [0, 1, 1, 0], { ...clamp, easing: ease });
  const beam = interpolate(t, [T_LIGHT - 0.1, T_SIDEWAYS + 0.3], [0, 1], { ...clamp, easing: ease });
  const shadowGrow = interpolate(t, [T_BUMP - 0.2, T_SHADOW + 0.3], [0, 1], { ...clamp, easing: ease });
  const sideDrift = (t - SPECKS.start) * 70; // the desk drifts under the mouse in side view

  // compare: the true shift between the two pictures is (2, 1) cells
  const SH = { x: 2, y: 1 };
  const tryPhase = interpolate(t, [T_TRICK, T_MEASURES + 0.3], [0, 1], clamp);
  // the ghost of the last picture tries shifts and locks on the right one
  const tries: [number, number][] = [
    [0, 0],
    [-2, 2],
    [4, -1],
    [0, 3],
    [-3, -2],
    [3, 3],
    [1, 0],
    [2, 1],
  ];
  const ti = Math.min(tries.length - 1, Math.floor(tryPhase * tries.length));
  const tNext = Math.min(tries.length - 1, ti + 1);
  const frac = Math.min(1, (tryPhase * tries.length - ti) * 1.6);
  const gx = interpolate(frac, [0, 1], [tries[ti][0], tries[tNext][0]], { ...clamp, easing: ease });
  const gy = interpolate(frac, [0, 1], [tries[ti][1], tries[tNext][1]], { ...clamp, easing: ease });
  const locked = t > T_MEASURES + 0.3;
  const ghostX = locked ? SH.x : gx;
  const ghostY = locked ? SH.y : gy;
  const lockPop = spring({ frame: frame - Math.round((T_MEASURES + 0.2) * fps), fps, config: { damping: 9, stiffness: 160 } });

  // glide: cursor trail
  const trail: React.ReactNode[] = [];
  if (t > GLIDE.start - 0.3) {
    for (let k = 0; k < 40; k++) {
      const tt = t - k * 0.05;
      if (tt < GLIDE.start - 0.3) break;
      const p = cursorAt(tt);
      trail.push(<circle key={k} cx={p.x} cy={p.y} r={10 * (1 - k / 40) + 2} fill={ORANGE} opacity={(1 - k / 40) * 0.8} />);
    }
  }
  const curHit = spring({ frame: frame - Math.round(T_CURSOR * fps), fps, config: { damping: 8, stiffness: 180 } });
  const curScale = t > T_CURSOR ? 1 + 0.5 * (1 - Math.min(1, curHit)) + 0.2 : 1;

  // camera
  const zoom = interpolate(t, [GLIDE.start - 0.2, T_CURSOR, PAYOFF.start, PAYOFF.end + 1], [1, 1.06, 1.06, 1.0], { ...clamp, easing: ease });
  const shake = t > T_BALL ? 9 * Math.exp(-(t - T_BALL) * 6) : 0;
  const shake2 = t > T_CURSOR ? 8 * Math.exp(-(t - T_CURSOR) * 6) : 0;
  const sx = Math.sin(frame * 2.3) * (shake + shake2);

  const titleOut = interpolate(t, [HOOK.end - 0.1, HOOK.end + 0.3], [0, 1], clamp);
  const endA = spring({ frame: frame - Math.round(PAYOFF.start * fps), fps, config: { damping: 14, stiffness: 160 } });
  const endB = spring({ frame: frame - Math.round(T_WATCHES * fps), fps, config: { damping: 10, stiffness: 170 } });

  // mouse position in the world
  const mx = MOUSE_BASE.x + m.dx;
  const my = MOUSE_BASE.y + m.dy - lift;
  const speedLines = t > T_BALL - 0.05 && t < T_BALL + 0.6;

  // small camera-view inset next to the mouse, from the meter line through the glass line
  const insetOn = interpolate(t, [T_CAMERA - 0.1, T_CAMERA + 0.3, GLASS.end + 0.1, SPECKS.start + 0.1], [0, 1, 1, 0], clamp);
  const insetBlank = glass;

  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 30%, #17313a 0%, #0c1b21 55%, #061015 100%)", overflow: "hidden" }}>
      <Audio src={staticFile("mouse-camera/narration.wav")} />
      <Audio src={staticFile("mouse-camera/bed.wav")} volume={0.6} />

      <AbsoluteFill style={{ transform: `translate(${sx}px, 0) scale(${zoom})`, transformOrigin: "540px 700px" }}>
        {/* ---------- monitor ---------- */}
        <div
          style={{
            position: "absolute",
            left: SCREEN.x - 18,
            top: SCREEN.y - 18,
            width: SCREEN.w + 36,
            height: SCREEN.h + 36,
            borderRadius: 26,
            background: "#0a0f12",
            border: "4px solid #2b3a42",
            boxShadow: "0 24px 60px rgba(0,0,0,0.6), 0 0 80px rgba(62,230,207,0.08)",
          }}
        />
        <div style={{ position: "absolute", left: 500, top: SCREEN.y + SCREEN.h + 18, width: 80, height: 50, background: "#1c262c" }} />
        <div
          style={{
            position: "absolute",
            left: SCREEN.x,
            top: SCREEN.y,
            width: SCREEN.w,
            height: SCREEN.h,
            borderRadius: 12,
            overflow: "hidden",
            background: "linear-gradient(160deg, #123a44 0%, #0d2229 60%, #0a1a20 100%)",
          }}
        >
          {/* screen grid */}
          <svg width={SCREEN.w} height={SCREEN.h} style={{ position: "absolute" }}>
            {Array.from({ length: 12 }).map((_, i) => (
              <line key={i} x1={i * 70 + 20} y1={0} x2={i * 70 + 20} y2={SCREEN.h} stroke="rgba(62,230,207,0.07)" strokeWidth={2} />
            ))}
            {Array.from({ length: 6 }).map((_, i) => (
              <line key={`h${i}`} x1={0} y1={i * 70 + 25} x2={SCREEN.w} y2={i * 70 + 25} stroke="rgba(62,230,207,0.07)" strokeWidth={2} />
            ))}
          </svg>
          {/* question at the start */}
          <div style={{ position: "absolute", top: 70, width: "100%", textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: 70, lineHeight: 1.08, color: INK, opacity: 1 - titleOut }}>
            HOW DOES IT
            <br />
            <span style={{ color: ORANGE }}>KNOW IT MOVED?</span>
          </div>
          {/* pictures-per-second meter */}
          {meterOn && (
            <div style={{ position: "absolute", top: 34, left: 0, width: "100%", textAlign: "center", fontFamily: FONT, opacity: interpolate(t, [T_CAMERA - 0.2, T_CAMERA + 0.2, PAYOFF.start - 0.3, PAYOFF.start], [0, 1, 1, 0], clamp) }}>
              <div style={{ fontWeight: 600, fontSize: 34, letterSpacing: 5, color: DIMINK }}>PICTURES PER SECOND</div>
              <div style={{ fontWeight: 700, fontSize: 120, lineHeight: 1.0, letterSpacing: -2, color: rate >= 1499 ? ORANGE : INK, fontVariantNumeric: "tabular-nums" }}>
                {Math.round(rate).toLocaleString("en-US")}
              </div>
              <div style={{ fontWeight: 600, fontSize: 34, letterSpacing: 3, color: DIMINK, marginTop: 8, opacity: interpolate(t, [T_FIFTEEN, T_FIFTEEN + 0.3], [0, 1], clamp) }}>
                TAKEN SO FAR: {Math.floor(total).toLocaleString("en-US")}
              </div>
            </div>
          )}
          {/* tracking lost */}
          <div
            style={{
              position: "absolute",
              left: cur.x - SCREEN.x - 250,
              top: cur.y - SCREEN.y + 50,
              width: 500,
              textAlign: "center",
              fontFamily: FONT,
              fontWeight: 700,
              fontSize: 46,
              letterSpacing: 4,
              color: RED,
              opacity: lost ? 0.6 + 0.4 * Math.sin(t * 14) : 0,
            }}
          >
            CURSOR FROZEN
          </div>
          {/* trail and cursor */}
          <svg width={SCREEN.w} height={SCREEN.h} style={{ position: "absolute", overflow: "visible" }}>
            <g transform={`translate(${-SCREEN.x} ${-SCREEN.y})`}>
              {trail}
              {speedLines &&
                [0, 1, 2].map((i) => (
                  <line key={i} x1={cur.x - 40 - 140 * (1 - (t - T_BALL) / 0.6)} y1={cur.y + 10 + i * 16} x2={cur.x - 20} y2={cur.y + 10 + i * 16} stroke={ORANGE} strokeWidth={5} opacity={0.6} strokeLinecap="round" />
                ))}
              <g transform={`translate(${cur.x} ${cur.y}) scale(${curScale * 1.6})`}>
                <path d="M 0 0 L 0 34 L 9 26 L 16 41 L 22 38 L 15 24 L 27 24 Z" fill="#ffffff" stroke="#000" strokeWidth={2.5} strokeLinejoin="round" />
              </g>
            </g>
          </svg>
        </div>

        {/* ---------- desk ---------- */}
        <div style={{ position: "absolute", left: 0, top: 760, width: 1080, height: 700, background: "linear-gradient(180deg, #3b2a1e 0%, #2c1f16 100%)" }} />
        {/* desk micro-texture (specks) */}
        <svg width={1080} height={700} style={{ position: "absolute", left: 0, top: 760 }}>
          {Array.from({ length: 260 }).map((_, i) => (
            <circle key={i} cx={rnd(i) * 1080} cy={rnd(i + 500) * 700} r={1.5 + rnd(i + 900) * 3} fill={`rgba(255,210,160,${0.08 + 0.15 * rnd(i + 77)})`} />
          ))}
        </svg>
        {/* glass sheet */}
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 760,
            width: 1080,
            height: 700,
            opacity: glass,
            background:
              "linear-gradient(115deg, rgba(160,230,255,0.10) 0%, rgba(200,245,255,0.30) 18%, rgba(160,230,255,0.08) 30%, rgba(160,230,255,0.06) 60%, rgba(220,250,255,0.28) 72%, rgba(160,230,255,0.08) 85%), #1a2f38",
          }}
        />
        {/* desk lamp glow */}
        <div style={{ position: "absolute", left: 600, top: 700, width: 600, height: 500, background: "radial-gradient(circle, rgba(255,170,90,0.14) 0%, rgba(255,170,90,0) 70%)" }} />

        {/* mouse cable */}
        <svg width={1080} height={1920} style={{ position: "absolute", overflow: "visible" }}>
          <path d={`M ${mx} ${my - 170} C ${mx} ${my - 260}, ${540} ${720}, ${540} ${690}`} stroke="#11181d" strokeWidth={10} fill="none" />
        </svg>
        <MouseTop x={mx} y={my} flip={flip} glow={0.5 + 0.5 * Math.sin(t * 9)} />

        {/* camera inset: what the sensor sees */}
        <div style={{ opacity: insetOn }}>
          <svg width={1080} height={1920} style={{ position: "absolute", overflow: "visible" }}>
            <line x1={mx + 40} y1={my} x2={590} y2={960} stroke={TEAL} strokeWidth={3} strokeDasharray="8 8" />
          </svg>
          <PixelGrid x={590} y={830} size={330} n={7} ox={t * 1.5} oy={t * 0.6} blank={insetBlank} flash={shutterFlash * (1 - insetBlank)} />
          <svg width={1080} height={1920} style={{ position: "absolute", overflow: "visible", opacity: lost ? 1 : 0 }}>
            <line x1={630} y1={870} x2={880} y2={1120} stroke={RED} strokeWidth={18} strokeLinecap="round" />
            <line x1={880} y1={870} x2={630} y2={1120} stroke={RED} strokeWidth={18} strokeLinecap="round" />
          </svg>
          <Label x={755} y={790} color={TEAL} o={1} size={34}>
            {insetBlank > 0.5 ? "NO DETAILS" : "CAMERA VIEW"}
          </Label>
        </div>

        {/* world labels */}
        <Label x={540} y={1300} color={INK} o={interpolate(t, [T_BALL, T_BALL + 0.3, HOOK.end, HOOK.end + 0.3], [0, 1, 1, 0], clamp)} size={40}>
          NO BALL · NO WHEELS
        </Label>
        <Label x={330} y={1290} color={RED} o={interpolate(t, [T_FLIP + 0.5, T_FLIP + 0.8, GLASS.start - 0.6, GLASS.start - 0.3], [0, 1, 1, 0], clamp)} size={38}>
          LIGHT + LENS
        </Label>
        <Label x={540} y={1300} color="#bfefff" o={interpolate(t, [T_CLEAR - 0.1, T_CLEAR + 0.3, GLASS.end, GLASS.end + 0.3], [0, 1, 1, 0], clamp)} size={42}>
          CLEAR GLASS: TOO SMOOTH
        </Label>
      </AbsoluteFill>

      {/* ---------- side view panel: light skims, bumps cast shadows ---------- */}
      {sidePanel > 0.01 && (
        <div
          style={{
            position: "absolute",
            left: 40,
            top: 700,
            width: 1000,
            height: 680,
            borderRadius: 36,
            overflow: "hidden",
            opacity: sidePanel,
            transform: `scale(${0.9 + 0.1 * sidePanel})`,
            background: "linear-gradient(180deg, #0d1c22 0%, #0a161b 100%)",
            border: `4px solid ${TEAL}`,
            boxShadow: "0 30px 80px rgba(0,0,0,0.7)",
          }}
        >
          <svg width={1000} height={680}>
            {/* mouse body shell above, cut away */}
            <path d="M 60 120 Q 500 -10 940 120 L 940 160 L 60 160 Z" fill="#1d262c" stroke="#3a4650" strokeWidth={3} />
            {/* LED at the left, low */}
            <circle cx={110} cy={420} r={26} fill={RED} style={{ filter: `drop-shadow(0 0 18px ${RED})` }} />
            {/* camera above the middle */}
            <rect x={455} y={180} width={90} height={60} rx={10} fill="#0a0e11" stroke={TEAL} strokeWidth={4} />
            <path d="M 470 240 L 400 520 L 600 520 L 530 240 Z" fill="rgba(62,230,207,0.06)" stroke="rgba(62,230,207,0.35)" strokeWidth={2} strokeDasharray="8 8" />
            {/* desk surface with bumps */}
            {(() => {
              const items: React.ReactNode[] = [];
              const baseY = 540;
              let d = `M 0 ${baseY}`;
              const bumps: { x: number; h: number; w: number }[] = [];
              for (let i = 0; i < 9; i++) {
                const x = ((i * 125 + 40 - sideDrift) % 1125 + 1125) % 1125 - 60;
                bumps.push({ x, h: 28 + rnd(i) * 36, w: 34 + rnd(i + 3) * 26 });
              }
              bumps.sort((a, b) => a.x - b.x);
              for (const b of bumps) d += ` L ${b.x - b.w} ${baseY} Q ${b.x} ${baseY - b.h * 2} ${b.x + b.w} ${baseY}`;
              d += ` L 1000 ${baseY} L 1000 680 L 0 680 Z`;
              // shadows: long wedges behind each bump, away from the LED (light comes from the left, low)
              for (const [k, b] of bumps.entries()) {
                const len = Math.min(240, b.h * 3.2) * shadowGrow;
                items.push(
                  <g key={`s${k}`}>
                    <path d={`M ${b.x} ${baseY - b.h} L ${b.x + b.w + len} ${baseY} L ${b.x + b.w * 0.2} ${baseY} Z`} fill="rgba(10,6,4,0.92)" />
                    <rect x={b.x + b.w * 0.2} y={baseY} width={b.w * 0.8 + len} height={16} fill="rgba(10,6,4,0.92)" />
                  </g>,
                );
              }
              // light rays at a grazing angle
              const rays: React.ReactNode[] = [];
              for (let r = 0; r < 7; r++) {
                const y0 = 405 + r * 9;
                const ang = (14 * Math.PI) / 180;
                const L = 1000 * beam;
                rays.push(<line key={`r${r}`} x1={130} y1={y0} x2={130 + L * Math.cos(ang)} y2={y0 + L * Math.sin(ang) * 0.6} stroke={RED} strokeWidth={4} opacity={0.55} />);
              }
              return (
                <>
                  <path d={d} fill="#c08a58" />
                  <rect x={0} y={baseY} width={1000} height={140} fill="#9c6c42" />
                  {rays}
                  <g opacity={0.9}>{items}</g>
                  {/* lit tops of the bumps */}
                  {bumps.map((b, k) => (
                    <path key={`l${k}`} d={`M ${b.x - b.w} ${baseY} Q ${b.x - b.w * 0.6} ${baseY - b.h * 1.4} ${b.x} ${baseY - b.h}`} stroke="#ffb38a" strokeWidth={5} fill="none" opacity={beam} />
                  ))}
                </>
              );
            })()}
          </svg>
          <Label x={250} y={340} color={RED} o={interpolate(t, [T_SIDEWAYS - 0.1, T_SIDEWAYS + 0.3], [0, 1], clamp)} size={38}>
            LIGHT SKIMS LOW
          </Label>
          <Label x={720} y={620} color={INK} o={interpolate(t, [T_SHADOW - 0.1, T_SHADOW + 0.3], [0, 1], clamp)} size={40}>
            EVERY BUMP: A SHADOW
          </Label>
          <Label x={720} y={210} color={TEAL} o={interpolate(t, [SPECKS.start + 0.2, SPECKS.start + 0.5], [0, 1], clamp)} size={34}>
            CAMERA
          </Label>
          <Label x={500} y={60} color={DIMINK} o={1} size={30}>
            SIDE VIEW · SIMPLIFIED, NOT TO SCALE
          </Label>
        </div>
      )}

      {/* ---------- compare panel ---------- */}
      {cmpPanel > 0.01 && (
        <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, opacity: cmpPanel }}>
          <div style={{ position: "absolute", left: 40, top: 700, width: 1000, height: 680, borderRadius: 36, background: "linear-gradient(180deg, #0d1c22 0%, #0a161b 100%)", border: `4px solid ${ORANGE}`, boxShadow: "0 30px 80px rgba(0,0,0,0.7)" }} />
          <Label x={280} y={770} color={DIMINK} o={1} size={34}>
            LAST PICTURE
          </Label>
          <Label x={760} y={770} color={ORANGE} o={1} size={34}>
            NEW PICTURE
          </Label>
          <PixelGrid x={100} y={810} size={360} n={8} ox={0} oy={0} tint={TEAL} border={TEAL} />
          <PixelGrid x={580} y={810} size={360} n={8} ox={SH.x} oy={SH.y} tint={ORANGE} border={ORANGE} />
          {/* ghost of the last picture sliding over the new one */}
          <div
            style={{
              position: "absolute",
              left: 580,
              top: 810,
              width: 360,
              height: 360,
              overflow: "hidden",
              borderRadius: 14,
              opacity: interpolate(t, [T_TRICK - 0.1, T_TRICK + 0.2], [0, 1], clamp),
            }}
          >
            <svg width={360} height={360} style={{ position: "absolute", left: 0, top: 0 }}>
              {(() => {
                const out: React.ReactNode[] = [];
                const c = 45;
                // outline the bright specks of the LAST picture, placed where a shift of (ghostX, ghostY) would put them
                for (let i = 0; i < 8; i++)
                  for (let j = 0; j < 8; j++)
                    if (tex(i, j) > 0.6)
                      out.push(
                        <rect
                          key={`${i}_${j}`}
                          x={(i - ghostX) * c + 2}
                          y={(j - ghostY) * c + 2}
                          width={c - 6}
                          height={c - 6}
                          fill="none"
                          stroke={locked ? "#7dff8a" : TEAL}
                          strokeWidth={7}
                          rx={6}
                        />,
                      );
                return out;
              })()}
            </svg>
          </div>
          {/* result */}
          <div
            style={{
              position: "absolute",
              left: 0,
              top: 1250,
              width: "100%",
              textAlign: "center",
              fontFamily: FONT,
              fontWeight: 700,
              fontSize: 52,
              letterSpacing: 2,
              color: locked ? "#7dff8a" : DIMINK,
              transform: `scale(${locked ? 0.85 + 0.15 * Math.min(1.2, lockPop) : 1})`,
              textShadow: "0 3px 14px rgba(0,0,0,0.9)",
            }}
          >
            {locked ? "MATCH: SLID 2 LEFT, 1 UP" : t > T_TRICK ? "TRYING EVERY SHIFT..." : "SAME DESK, A MOMENT LATER"}
          </div>
        </div>
      )}

      {/* opening labels at the top: none (the monitor carries the question) */}

      {/* payoff */}
      <div style={{ position: "absolute", top: 800, left: 60, width: 960, padding: "24px 0", borderRadius: 30, background: `rgba(6,16,21,${0.78 * Math.min(1, endA)})`, textAlign: "center", fontFamily: FONT }}>
        <div style={{ fontWeight: 700, fontSize: 60, letterSpacing: 3, color: INK, opacity: Math.min(1, endA), transform: `translateY(${20 * (1 - Math.min(1, endA))}px)`, textShadow: "0 4px 24px rgba(0,0,0,0.95)" }}>
          IT DOESN'T FEEL YOU MOVE.
        </div>
        <div style={{ fontWeight: 700, fontSize: 130, lineHeight: 1.05, color: ORANGE, opacity: Math.min(1, endB), transform: `scale(${0.8 + 0.2 * endB})`, textShadow: "0 6px 30px rgba(0,0,0,0.95)" }}>
          IT WATCHES.
        </div>
      </div>

      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 62%, rgba(0,0,0,0.45) 100%)", pointerEvents: "none" }} />
      <SeriesTag name="How It Works" n={16} accent={ORANGE} until={HOOK.end} />
      <Captions lines={timeline.lines} top={1440} accent={ORANGE} />
      <SeriesOutro name="How It Works" next={17} accent={ORANGE} />
    </AbsoluteFill>
  );
};
