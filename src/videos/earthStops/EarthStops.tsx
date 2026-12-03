import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, Line } from "../../primitives/Captions";
import { SeriesTag } from "../../primitives/SeriesTag";
import { SeriesOutro } from "../../primitives/SeriesOutro";
import { Starfield } from "../../primitives/Starfield";
import { FONT, useFonts } from "../../primitives/useFonts";
import timelineJson from "../../../videos/earth-stops/timeline.json";

const timeline = timelineJson as { duration: number; lines: Line[] };
const line = (id: string) => timeline.lines.find((l) => l.id === id)!;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z']/g, "");
const wordStart = (id: string, w: string) => line(id).words.find((x) => norm(x.text).startsWith(w))!.start;

// palette: deep navy space, sunset orange (you, the meter), ocean blue, land green, rock browns
const ORANGE = "#ff9f43";
const OCEAN = "#2f8fe0";
const OCEAN_HI = "#6fd0ff";
const LAND = "#7cc46a";
const LAND_DK = "#4d8a45";
const INK = "#f5f3ee";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.inOut(Easing.cubic);

const HOOK = line("hook");
const SPEED = line("speed");
const POLE = line("pole");
const REHOOK = line("rehook");
const SEAS = line("seas");
const SUN = line("sun");
const PAYOFF = line("payoff");
const T_STOP = wordStart("hook", "stopped");
const T_MOVING = wordStart("hook", "moving");
const T_THOUSAND = wordStart("speed", "thousand");
const T_STILLARE = wordStart("speed", "still");
const T_POLE = wordStart("pole", "pole");
const T_HARDLY = wordStart("pole", "hardly");
const T_SLOW = wordStart("rehook", "slow");
const T_OCEANS = wordStart("rehook", "oceans");
const T_PILES = wordStart("seas", "piles");
const T_DRAIN = wordStart("seas", "drain");
const T_CONT = wordStart("seas", "continent");
const T_YEAR = wordStart("sun", "year");
const T_SIX1 = wordStart("sun", "six");
const T_NEITHER = wordStart("payoff", "neither");

const rnd = (i: number) => {
  const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};
const rad = (d: number) => (d * Math.PI) / 180;
const fmt = (n: number) => Math.round(n).toLocaleString("en-US");

// smooth closed blob, used for continents
const blob = (cx: number, cy: number, r: number, seed: number, n = 9) => {
  const pts = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const rr = r * (0.62 + 0.55 * rnd(seed * 31 + i));
    return [cx + rr * Math.cos(a), cy + rr * Math.sin(a) * 0.85];
  });
  const mid = (p: number[], q: number[]) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  let d = "";
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % n];
    const m = mid(p, q);
    if (i === 0) d += `M ${mid(pts[n - 1], p).join(" ")} `;
    d += `Q ${p.join(" ")} ${m.join(" ")} `;
  });
  return d + "Z";
};

// ---------- TOP VIEW (looking down on the North Pole) ----------
const TCX = 540;
const TCY = 880;
const TR = 360;
const SPIN = 55; // degrees per second of video before the stop (exaggerated)
// ground rotation angle (degrees, counter-clockwise on screen)
const groundAngle = (t: number) => {
  if (t < T_STOP) return SPIN * t;
  const dt = Math.min(t - T_STOP, 0.14);
  return SPIN * T_STOP + SPIN * (dt - (dt * dt) / (2 * 0.14)); // brakes hard in 0.14 s
};
// you, on the equator: keep going after the ground stops, slowly losing speed to friction (simplified)
const YOU0 = -150;
const youAngle = (t: number) => {
  if (t < T_STOP) return YOU0 + SPIN * t;
  const dt = t - T_STOP;
  const tau = 6;
  return YOU0 + SPIN * T_STOP + 0.5 * SPIN * tau * (1 - Math.exp(-dt / tau));
};
const polar = (deg: number, r: number) => ({ x: TCX + r * Math.cos(rad(-deg)), y: TCY + r * Math.sin(rad(-deg)) });

const CONTINENTS: [number, number, number, number][] = [
  // radius from pole, angle, size, seed
  [250, 20, 95, 1],
  [270, 115, 80, 2],
  [235, 200, 110, 3],
  [285, 285, 70, 4],
  [150, 330, 60, 5],
  [160, 160, 55, 6],
  [300, 70, 45, 7],
];

const Person: React.FC<{ x: number; y: number; color: string; s?: number; tilt?: number }> = ({ x, y, color, s = 1, tilt = 0 }) => (
  <g transform={`translate(${x} ${y}) rotate(${tilt}) scale(${s})`}>
    <circle cx={0} cy={-34} r={11} fill={color} />
    <path d="M 0 -22 L 0 6 M 0 6 L -10 26 M 0 6 L 10 26 M -14 -10 L 14 -10" stroke={color} strokeWidth={7} strokeLinecap="round" fill="none" />
  </g>
);

const Tag: React.FC<{ x: number; y: number; o: number; color?: string; size?: number; bg?: boolean; children: React.ReactNode }> = ({
  x,
  y,
  o,
  color = INK,
  size = 38,
  bg = false,
  children,
}) =>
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
        textShadow: "0 3px 14px rgba(0,0,0,0.95)",
        ...(bg ? { background: "rgba(5,10,28,0.82)", padding: "8px 22px", borderRadius: 14, border: `2px solid ${color}` } : {}),
      }}
    >
      {children}
    </div>
  );

const TopView: React.FC<{ t: number; showPole: number; streak: number }> = ({ t, showPole, streak }) => {
  const g = groundAngle(t);
  const ya = youAngle(t);
  const you = polar(ya, TR + 4);
  const stopped = t >= T_STOP;
  const moving = stopped ? SPIN * Math.exp(-(t - T_STOP) / 6) : 0;
  // trail behind you (only once you slide relative to the ground)
  const trail = Array.from({ length: 14 }, (_, i) => {
    const back = i * 4.5 * Math.min(1, moving / SPIN);
    const p = polar(ya - back, TR + 4);
    return { ...p, o: (1 - i / 14) * streak };
  });
  // wind streaks: the air keeps moving east too
  const wind = Array.from({ length: 16 }, (_, i) => {
    const base = i * 22.5 + rnd(i) * 10;
    const a = base + (stopped ? (t - T_STOP) * 70 : 0) + (stopped ? 0 : g);
    const r = TR + 28 + rnd(i + 40) * 40;
    return { a, r, len: 16 + rnd(i + 9) * 20 };
  });
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", overflow: "visible" }}>
      <defs>
        <radialGradient id="oceanTop" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#3c9ef0" />
          <stop offset="75%" stopColor="#1f6fc0" />
          <stop offset="100%" stopColor="#123f7a" />
        </radialGradient>
        <radialGradient id="atmo" cx="50%" cy="50%" r="50%">
          <stop offset="88%" stopColor="rgba(120,200,255,0)" />
          <stop offset="94%" stopColor="rgba(120,200,255,0.35)" />
          <stop offset="100%" stopColor="rgba(120,200,255,0)" />
        </radialGradient>
      </defs>
      <circle cx={TCX} cy={TCY} r={TR + 60} fill="url(#atmo)" />
      <circle cx={TCX} cy={TCY} r={TR} fill="url(#oceanTop)" stroke="rgba(160,220,255,0.7)" strokeWidth={3} />
      <g transform={`rotate(${-g} ${TCX} ${TCY})`}>
        {CONTINENTS.map(([r, a, s, seed], i) => {
          const p = polar(a, r);
          return <path key={i} d={blob(p.x, p.y, s, seed)} fill={i % 2 ? LAND : LAND_DK} opacity={0.95} />;
        })}
        {/* latitude rings and meridians make the spin readable */}
        {[120, 240].map((r) => (
          <circle key={r} cx={TCX} cy={TCY} r={r} fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth={2} strokeDasharray="6 10" />
        ))}
        {Array.from({ length: 12 }, (_, i) => {
          const p = polar(i * 30, TR);
          return <line key={i} x1={TCX} y1={TCY} x2={p.x} y2={p.y} stroke="rgba(255,255,255,0.12)" strokeWidth={2} />;
        })}
        <path d={blob(TCX, TCY, 70, 11, 8)} fill="#eef7ff" opacity={0.92} />
      </g>
      {/* equator label ring */}
      <circle cx={TCX} cy={TCY} r={TR} fill="none" stroke={ORANGE} strokeWidth={5} strokeDasharray="4 16" opacity={0.55} />
      {wind.map((w, i) => {
        const p1 = polar(w.a, w.r);
        const p2 = polar(w.a - w.len, w.r);
        return <line key={i} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="rgba(220,240,255,0.85)" strokeWidth={7} strokeLinecap="round" opacity={stopped ? 0.9 * streak : 0} />;
      })}
      {trail.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r={14 - i * 0.7} fill={ORANGE} opacity={0.5 * p.o} />
      ))}
      <Person x={you.x} y={you.y} color={ORANGE} s={1.25} tilt={-ya - 90 + (stopped ? -25 * Math.min(1, moving / SPIN) : 0)} />
      {/* ground speed grows from the pole (0) to the equator */}
      {Array.from({ length: 6 }, (_, i) => {
        const f = (i + 1) / 6;
        const draw = interpolate(t, [T_POLE + 0.1 * i, T_POLE + 0.1 * i + 0.4], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) * showPole;
        const a = ya + 180;
        const p = polar(a, TR * f);
        const len = 70 * f * draw;
        const tx = Math.cos(rad(-(a + 90)));
        const ty = Math.sin(rad(-(a + 90)));
        return (
          <g key={i} opacity={draw}>
            <line x1={p.x} y1={p.y} x2={p.x + tx * len} y2={p.y + ty * len} stroke={ORANGE} strokeWidth={6 + 4 * f} strokeLinecap="round" />
            <circle cx={p.x} cy={p.y} r={7} fill={ORANGE} />
          </g>
        );
      })}
      {/* someone on the pole */}
      <g opacity={showPole}>
        <circle cx={TCX} cy={TCY} r={26} fill="rgba(111,208,255,0.25)" />
        <Person x={TCX} y={TCY + 10} color={OCEAN_HI} s={1.25} />
      </g>
    </svg>
  );
};

// ---------- SIDE VIEW (cross-section through the poles) ----------
const SCX = 540;
const SCY = 900;
const rockR = (psi: number) => 292 + 54 * (Math.cos(psi) ** 2 - 1 / 3);
const waterR = (psi: number, k: number) => (1 - k) * (rockR(psi) + 20) + k * 303;
const ringPath = (f: (psi: number) => number, n = 180) => {
  let d = "";
  for (let i = 0; i <= n; i++) {
    const psi = (i / n) * Math.PI * 2;
    const r = f(psi);
    d += `${i ? "L" : "M"} ${SCX + r * Math.cos(psi)} ${SCY - r * Math.sin(psi)} `;
  }
  return d + "Z";
};
const landStrips = (k: number) => {
  // arcs of rock surface that stick out above the water
  const segs: string[] = [];
  let cur = "";
  const n = 240;
  for (let i = 0; i <= n; i++) {
    const psi = (i / n) * Math.PI * 2;
    const out = rockR(psi) > waterR(psi, k) + 1;
    const r = rockR(psi) - 4;
    const pt = `${SCX + r * Math.cos(psi)} ${SCY - r * Math.sin(psi)}`;
    if (out) cur += `${cur ? "L" : "M"} ${pt} `;
    else if (cur) {
      segs.push(cur);
      cur = "";
    }
  }
  if (cur) segs.push(cur);
  return segs;
};

const SideView: React.FC<{ t: number }> = ({ t }) => {
  const k = interpolate(t, [T_DRAIN - 0.3, T_CONT + 0.2], [0, 1], { ...clamp, easing: ease });
  const pulseWin = interpolate(t, [T_PILES - 0.2, T_PILES, T_DRAIN - 0.3, T_DRAIN], [0, 1, 1, 0], clamp);
  const pulse = pulseWin * (0.5 + 0.5 * Math.sin((t - T_PILES) * 7));
  const spin = interpolate(t, [T_SLOW - 0.2, T_OCEANS + 0.3], [1, 0], { ...clamp, easing: Easing.out(Easing.quad) });
  const spinRot = interpolate(t, [REHOOK.start - 1, T_SLOW - 0.2, T_OCEANS + 0.3], [0, 160, 250], { ...clamp, easing: Easing.out(Easing.quad) });
  const hit = interpolate(t, [T_CONT - 0.05, T_CONT + 0.12, T_CONT + 0.9], [0, 1, 0], clamp);
  const flowing = interpolate(t, [T_DRAIN - 0.3, T_DRAIN, T_CONT + 0.4, T_CONT + 0.9], [0, 1, 1, 0], clamp);
  const strips = landStrips(k);
  // flow arrows: water sliding from the equator toward each pole along the surface
  const arrows = Array.from({ length: 10 }, (_, i) => {
    const phase = ((t * 0.55 + i / 10) % 1);
    const side = i % 2 ? 1 : -1; // north / south
    const hemi = i % 4 < 2 ? 0 : Math.PI; // right or left limb
    const lat = side * phase * rad(80);
    const psi = hemi === 0 ? lat : Math.PI - lat;
    const r = waterR(psi, k) + 26;
    const dirSign = (hemi === 0 ? 1 : -1) * side;
    return { x: SCX + r * Math.cos(psi), y: SCY - r * Math.sin(psi), rot: (-psi * 180) / Math.PI - 90 * dirSign, o: Math.sin(phase * Math.PI) };
  });
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", overflow: "visible" }}>
      <defs>
        <radialGradient id="mantle" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffe08a" />
          <stop offset="28%" stopColor="#ffb347" />
          <stop offset="52%" stopColor="#e2723a" />
          <stop offset="80%" stopColor="#9a4b2e" />
          <stop offset="100%" stopColor="#6d3a26" />
        </radialGradient>
      </defs>
      {/* spin arrow around the axis */}
      <g opacity={spin} transform={`rotate(${spinRot * 0} ${SCX} ${SCY})`}>
        <ellipse cx={SCX} cy={SCY} rx={385} ry={70} fill="none" stroke={ORANGE} strokeWidth={6} strokeDasharray="30 18" strokeDashoffset={-spinRot * 3} />
        <line x1={SCX} y1={SCY - 400} x2={SCX} y2={SCY + 400} stroke="rgba(255,255,255,0.35)" strokeWidth={3} strokeDasharray="10 12" />
      </g>
      {/* ocean shell (behind) and rock (in front): the visible blue is the water above the rock */}
      <path d={ringPath((p) => waterR(p, k))} fill={OCEAN} stroke={OCEAN_HI} strokeWidth={3} />
      <path d={ringPath((p) => waterR(p, k) + 30 * pulse * Math.cos(p) ** 2)} fill="none" stroke={OCEAN_HI} strokeWidth={8} opacity={pulse} />
      <path d={ringPath(rockR)} fill="url(#mantle)" />
      <circle cx={SCX} cy={SCY} r={110} fill="rgba(255,240,180,0.35)" />
      {strips.map((d, i) => (
        <path key={i} d={d} fill="none" stroke={LAND} strokeWidth={16} strokeLinecap="round" opacity={0.95} />
      ))}
      {strips.map((d, i) => (
        <path key={`h${i}`} d={d} fill="none" stroke="#eaffc8" strokeWidth={24} strokeLinecap="round" opacity={0.6 * hit} />
      ))}
      {arrows.map((a, i) => (
        <path
          key={i}
          d="M -12 -10 L 0 4 L 12 -10"
          transform={`translate(${a.x} ${a.y}) rotate(${a.rot})`}
          stroke={OCEAN_HI}
          strokeWidth={6}
          fill="none"
          strokeLinecap="round"
          opacity={a.o * flowing}
        />
      ))}
      {[0, Math.PI].map((psi, j) =>
        [0, 1, 2].map((m) => {
          const ph = ((t * 1.4 + m / 3) % 1);
          const r = waterR(psi, k) + 20 + 110 * ph;
          return (
            <path key={`${j}-${m}`} d="M -22 -26 L 10 0 L -22 26" transform={`translate(${SCX + r * Math.cos(psi)} ${SCY}) rotate(${j ? 180 : 0})`} stroke={OCEAN_HI} strokeWidth={7} fill="none" strokeLinecap="round" opacity={pulseWin * Math.sin(ph * Math.PI)} />
          );
        }),
      )}
      {/* equator marker */}
      <line x1={SCX - 420} y1={SCY} x2={SCX + 420} y2={SCY} stroke="rgba(255,255,255,0.25)" strokeWidth={2} strokeDasharray="8 10" />
    </svg>
  );
};

// ---------- ORBIT VIEW (one trip round the Sun, Earth not spinning) ----------
const OCX = 540;
const OCY = 800;
const OR = 320;
const orbitA = (t: number) => Math.PI + 2.93 * (t - T_SIX1);
const OrbitView: React.FC<{ t: number }> = ({ t }) => {
  const a = orbitA(t);
  const ex = OCX + OR * Math.cos(a);
  const ey = OCY - OR * Math.sin(a);
  const sx = OCX - ex;
  const sy = OCY - ey;
  const len = Math.hypot(sx, sy);
  const ang = (Math.atan2(sy, sx) * 180) / Math.PI; // direction to the Sun
  const lit = Math.sin(a) < 0; // the pin points up; up faces the Sun on the lower half of the orbit
  const trailN = 40;
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", overflow: "visible" }}>
      <defs>
        <radialGradient id="sunG" cx="45%" cy="42%" r="60%">
          <stop offset="0%" stopColor="#fffbe6" />
          <stop offset="35%" stopColor="#ffd27a" />
          <stop offset="100%" stopColor="#ff8a2a" />
        </radialGradient>
        <linearGradient id="dayNight" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#bfe8ff" />
          <stop offset="48%" stopColor="#3c9ef0" />
          <stop offset="52%" stopColor="#0b1a33" />
          <stop offset="100%" stopColor="#081224" />
        </linearGradient>
      </defs>
      <circle cx={OCX} cy={OCY} r={OR} fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth={3} strokeDasharray="4 12" />
      {Array.from({ length: trailN }, (_, i) => {
        const b = a - i * 0.05;
        return <circle key={i} cx={OCX + OR * Math.cos(b)} cy={OCY - OR * Math.sin(b)} r={7} fill={ORANGE} opacity={0.4 * (1 - i / trailN)} />;
      })}
      <circle cx={OCX} cy={OCY} r={200} fill="rgba(255,170,70,0.12)" />
      {Array.from({ length: 12 }, (_, i) => {
        const b = (i / 12) * Math.PI * 2 + t * 0.8;
        return <line key={i} x1={OCX + 105 * Math.cos(b)} y1={OCY + 105 * Math.sin(b)} x2={OCX + (150 + 20 * Math.sin(t * 4 + i)) * Math.cos(b)} y2={OCY + (150 + 20 * Math.sin(t * 4 + i)) * Math.sin(b)} stroke="#ffc46b" strokeWidth={8} strokeLinecap="round" opacity={0.7} />;
      })}
      <circle cx={OCX} cy={OCY} r={88} fill="url(#sunG)" />
      {/* sunlight beam to Earth */}
      <line x1={OCX} y1={OCY} x2={ex} y2={ey} stroke="rgba(255,210,120,0.35)" strokeWidth={60} strokeLinecap="round" opacity={0.6} />
      <g transform={`translate(${ex} ${ey})`}>
        <g transform={`rotate(${ang})`}>
          <circle r={88} fill="url(#dayNight)" stroke="rgba(180,220,255,0.6)" strokeWidth={3} />
        </g>
        {/* the pin never turns: the planet is not spinning */}
        <line x1={0} y1={-88} x2={0} y2={-132} stroke={ORANGE} strokeWidth={7} />
        <circle cx={0} cy={-138} r={16} fill={lit ? "#ffe9a8" : ORANGE} stroke={ORANGE} strokeWidth={4} />
      </g>
      <text x={ex} y={ey + 140} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={38} fill={lit ? "#ffe9a8" : "#9fb4d8"} letterSpacing={3}>
        {lit ? "LIGHT" : "DARK"}
      </text>
      <text x={OCX} y={OCY + 150} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={36} fill="rgba(255,220,160,0.9)" letterSpacing={4}>
        SUN
      </text>
      {len < 0 ? null : null}
    </svg>
  );
};

export const EarthStops: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  // phase cross-fades
  const toSide = interpolate(t, [REHOOK.start - 0.35, REHOOK.start + 0.45], [0, 1], { ...clamp, easing: ease });
  const toOrbit = interpolate(t, [SUN.start - 0.4, SUN.start + 0.2], [0, 1], { ...clamp, easing: ease });
  const toTop2 = interpolate(t, [PAYOFF.start - 0.3, PAYOFF.start + 0.3], [0, 1], { ...clamp, easing: ease });
  const topO = (1 - toSide) + toTop2;
  const sideO = toSide * (1 - toOrbit);
  const orbitO = toOrbit * (1 - toTop2);

  // top-view camera: zoom to you on the equator, then out to show the pole
  const you = polar(youAngle(t), TR);
  const zoom = interpolate(t, [SPEED.start - 0.2, SPEED.start + 0.8, POLE.start - 0.3, POLE.start + 0.6], [0, 1, 1, 0], { ...clamp, easing: ease });
  const push = interpolate(t, [SPEED.start - 0.3, POLE.start, REHOOK.start - 0.4], [0, 0.1, 0.18], { ...clamp, easing: ease });
  const scale = 1 + push - 0.1 * toSide + 0.06 * interpolate(t, [PAYOFF.start, PAYOFF.start + 3], [0, 1], clamp);
  const fx = TCX + 0 * you.x;
  const fy = TCY;
  const shake = 26 * Math.exp(-Math.max(0, t - T_STOP) * 6) * (t >= T_STOP ? 1 : 0);
  const sx = Math.sin(frame * 2.1) * shake;
  const sy = Math.cos(frame * 1.7) * shake;
  const topCam = `translate(${540 - fx * scale + sx}px, ${880 - fy * scale + sy}px) scale(${scale})`;
  const sideScale = 0.92 + 0.08 * interpolate(t, [REHOOK.start, SUN.start], [0, 1], clamp) + 0.04 * interpolate(t, [T_CONT - 0.05, T_CONT + 0.3], [0, 1], clamp);
  const sideShake = 18 * Math.exp(-Math.max(0, t - T_CONT) * 6) * (t >= T_CONT ? 1 : 0);
  const sideCam = `translate(${540 - SCX * sideScale + Math.sin(frame * 2.3) * sideShake}px, ${900 - SCY * sideScale + Math.cos(frame * 1.9) * sideShake}px) scale(${sideScale})`;

  // ---- HUD values ----
  const titleOut = interpolate(t, [T_MOVING + 0.2, T_MOVING + 0.6], [0, 1], clamp);
  const speedVal = interpolate(t, [T_STOP, T_STOP + 0.7], [0, 1040], { ...clamp, easing: Easing.out(Easing.cubic) });
  const meterIn = interpolate(t, [T_MOVING + 0.4, T_MOVING + 0.8], [0, 1], clamp) * (1 - toSide);
  const thousandPop = spring({ frame: frame - Math.round(T_THOUSAND * fps), fps, config: { damping: 9, stiffness: 160 } });
  const poleO = interpolate(t, [T_POLE - 0.3, T_POLE + 0.2], [0, 1], clamp) * (1 - toSide);
  const poleTag = interpolate(t, [T_POLE, T_POLE + 0.4], [0, 1], clamp) * (1 - toSide);
  const equatorTag = interpolate(t, [SPEED.start + 0.2, SPEED.start + 0.6, POLE.start + 0.2, POLE.start + 0.6], [0, 1, 1, 0], clamp);
  const spinPct = Math.round(100 * interpolate(t, [T_SLOW - 0.2, T_OCEANS + 0.3], [1, 0], { ...clamp, easing: Easing.out(Easing.quad) }));
  const sideHud = sideO * interpolate(t, [REHOOK.start + 0.2, REHOOK.start + 0.6], [0, 1], clamp);
  const bulgeTag = interpolate(t, [T_PILES - 0.1, T_PILES + 0.3, T_DRAIN - 0.2, T_DRAIN + 0.2], [0, 1, 1, 0], clamp) * sideO;
  const contTag = spring({ frame: frame - Math.round(T_CONT * fps), fps, config: { damping: 10, stiffness: 170 } }) * sideO;
  const polarTag = interpolate(t, [T_DRAIN + 0.3, T_DRAIN + 0.8], [0, 1], clamp) * sideO;
  const yearPop = spring({ frame: frame - Math.round(T_YEAR * fps), fps, config: { damping: 10, stiffness: 170 } });
  const endA = spring({ frame: frame - Math.round(PAYOFF.start * fps), fps, config: { damping: 15, stiffness: 160 } });
  const endB = spring({ frame: frame - Math.round(T_NEITHER * fps), fps, config: { damping: 12, stiffness: 170 } });
  const scenario =
    t < REHOOK.start
      ? { text: "THOUGHT EXPERIMENT · SUDDEN STOP", o: interpolate(t, [0, 0.2, REHOOK.start - 0.4, REHOOK.start - 0.1], [1, 1, 1, 0], clamp) }
      : t < SUN.start
        ? { text: "SLOW STOP · OVER DECADES", o: interpolate(t, [REHOOK.start + 0.3, REHOOK.start + 0.7, SUN.start - 0.5, SUN.start - 0.2], [0, 1, 1, 0], clamp) }
        : { text: "SIMPLIFIED · TILT IGNORED", o: interpolate(t, [SUN.start + 0.3, SUN.start + 0.7, PAYOFF.start - 0.4, PAYOFF.start - 0.1], [0, 1, 1, 0], clamp) };

  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 42%, #10224a 0%, #070d22 60%, #03050d 100%)", overflow: "hidden" }}>
      <Audio src={staticFile("earth-stops/narration.wav")} />
      <Audio src={staticFile("earth-stops/bed.wav")} volume={0.6} />
      <Starfield seed="earth-stops" drift={4} />

      {/* ===== WORLD ===== */}
      {topO > 0.001 && (
        <AbsoluteFill style={{ transform: topCam, transformOrigin: "0 0", opacity: Math.min(1, topO) }}>
          <TopView t={t} showPole={Math.max(poleO, toTop2 * 0)} streak={1} />
          <Tag x={TCX + (you.x - TCX) * 0.55} y={TCY + (you.y - TCY) * 0.55} o={equatorTag} color={ORANGE} size={40}>
            YOU · EQUATOR
          </Tag>
          <Tag x={TCX} y={TCY + 92} o={poleTag} color={OCEAN_HI} size={40}>
            POLE · 0 MPH
          </Tag>
        </AbsoluteFill>
      )}
      {sideO > 0.001 && (
        <AbsoluteFill style={{ transform: sideCam, transformOrigin: "0 0", opacity: sideO }}>
          <SideView t={t} />
          <Tag x={SCX} y={SCY - 360} o={sideHud * 0.95 * (1 - polarTag)} color={INK} size={36}>
            NORTH POLE
          </Tag>
          <Tag x={SCX} y={SCY + 355} o={sideHud * 0.95 * (1 - polarTag)} color={INK} size={36}>
            SOUTH POLE
          </Tag>
          <Tag x={SCX} y={SCY - 40} o={bulgeTag} color={OCEAN_HI} size={36} bg>
            WATER BULGE
          </Tag>
          <Tag x={SCX} y={SCY + 40} o={bulgeTag} color="rgba(255,255,255,0.9)" size={34} bg>
            EXAGGERATED
          </Tag>
          <Tag x={SCX} y={SCY - 360} o={polarTag} color={OCEAN_HI} size={38}>
            POLAR OCEAN
          </Tag>
          <Tag x={SCX} y={SCY + 355} o={polarTag} color={OCEAN_HI} size={38}>
            POLAR OCEAN
          </Tag>
          <Tag x={SCX} y={SCY} o={Math.min(1, contTag)} color="#eaffc8" size={Math.round(44 + 8 * Math.max(0, 1 - contTag))} bg>
            GIANT CONTINENT
          </Tag>
        </AbsoluteFill>
      )}
      {orbitO > 0.001 && (
        <AbsoluteFill style={{ opacity: orbitO }}>
          <OrbitView t={t} />
        </AbsoluteFill>
      )}

      {/* ===== HUD ===== */}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 58%, rgba(0,0,0,0.55) 100%)" }} />

      {/* opening title: on screen from frame 0 */}
      <div
        style={{
          position: "absolute",
          top: 225,
          width: "100%",
          textAlign: "center",
          fontFamily: FONT,
          fontWeight: 700,
          fontSize: 92,
          lineHeight: 1.04,
          letterSpacing: -2,
          color: INK,
          opacity: 1 - titleOut,
          transform: `translateY(${-40 * titleOut}px)`,
          textShadow: "0 6px 30px rgba(0,0,0,0.9)",
        }}
      >
        WHAT IF EARTH
        <br />
        <span style={{ color: ORANGE }}>{t < T_STOP ? "STOPPED SPINNING?" : "STOPPED?"}</span>
      </div>

      {/* speed meter */}
      <div style={{ position: "absolute", top: 220, width: "100%", textAlign: "center", fontFamily: FONT, opacity: meterIn }}>
        <div style={{ fontWeight: 500, fontSize: 32, letterSpacing: 6, color: "rgba(255,255,255,0.8)" }}>YOUR SPEED VS THE GROUND</div>
        <div
          style={{
            fontWeight: 700,
            fontSize: 150,
            lineHeight: 1.05,
            letterSpacing: -3,
            fontVariantNumeric: "tabular-nums",
            color: ORANGE,
            transform: `scale(${1 + 0.12 * Math.max(0, 1 - thousandPop) * (t > T_THOUSAND ? 1 : 0)})`,
            textShadow: "0 0 40px rgba(255,160,70,0.45)",
          }}
        >
          {fmt(speedVal)} <span style={{ fontSize: 70 }}>MPH</span>
        </div>
        <div style={{ fontWeight: 500, fontSize: 34, letterSpacing: 4, color: "rgba(255,210,160,0.85)" }}>
          {fmt(speedVal * 1.609)} KM/H · AT THE EQUATOR
        </div>
      </div>

      {/* spin meter for the slow stop */}
      <div style={{ position: "absolute", top: 225, width: "100%", textAlign: "center", fontFamily: FONT, opacity: sideHud }}>
        <div style={{ fontWeight: 500, fontSize: 32, letterSpacing: 6, color: "rgba(255,255,255,0.8)" }}>EARTH'S SPIN</div>
        <div style={{ margin: "14px auto 0", width: 620, height: 40, borderRadius: 20, background: "rgba(255,255,255,0.12)", overflow: "hidden" }}>
          <div style={{ width: `${spinPct}%`, height: "100%", background: ORANGE, borderRadius: 20 }} />
        </div>
        <div style={{ fontWeight: 700, fontSize: 64, color: spinPct === 0 ? "#ff6b5a" : ORANGE, fontVariantNumeric: "tabular-nums" }}>{spinPct}%</div>
      </div>

      {/* day length meter */}
      <div style={{ position: "absolute", top: 215, width: "100%", textAlign: "center", fontFamily: FONT, opacity: orbitO }}>
        <div style={{ fontWeight: 500, fontSize: 32, letterSpacing: 6, color: "rgba(255,255,255,0.8)" }}>ONE DAY LASTS</div>
        <div
          style={{
            fontWeight: 700,
            fontSize: 140,
            lineHeight: 1.05,
            letterSpacing: -3,
            color: t >= T_YEAR ? ORANGE : INK,
            transform: `scale(${t >= T_YEAR ? 0.85 + 0.15 * Math.min(1, yearPop) : 1})`,
          }}
        >
          {t >= T_YEAR ? "1 YEAR" : "24 HOURS"}
        </div>
      </div>

      {/* payoff */}
      <div style={{ position: "absolute", top: 225, width: "100%", textAlign: "center", fontFamily: FONT }}>
        <div style={{ fontWeight: 700, fontSize: 84, lineHeight: 1.05, color: INK, opacity: Math.min(1, endA), transform: `translateY(${24 * (1 - Math.min(1, endA))}px)`, textShadow: "0 6px 30px rgba(0,0,0,0.9)" }}>
          NEVER STANDING
          <br />
          <span style={{ color: ORANGE }}>STILL</span>
        </div>
        <div style={{ marginTop: 10, fontWeight: 700, fontSize: 56, letterSpacing: 2, color: OCEAN_HI, opacity: Math.min(1, endB), transform: `scale(${0.8 + 0.2 * Math.min(1, endB)})` }}>
          NEITHER WAS THE SEA
        </div>
      </div>

      {/* scenario chip */}
      <div
        style={{
          position: "absolute",
          top: 1305,
          width: "100%",
          textAlign: "center",
          fontFamily: FONT,
          fontWeight: 700,
          fontSize: 34,
          letterSpacing: 5,
          color: "rgba(220,230,255,0.85)",
          opacity: scenario.o,
        }}
      >
        {scenario.text}
      </div>

      <SeriesTag name="What If" n={10} accent={ORANGE} until={HOOK.end} />
      <Captions lines={timeline.lines} top={1440} accent={ORANGE} />
      <SeriesOutro name="What If" next={11} accent={ORANGE} />
    </AbsoluteFill>
  );
};
