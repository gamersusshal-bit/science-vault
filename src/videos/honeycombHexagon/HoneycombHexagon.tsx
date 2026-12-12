import React, { useMemo } from "react";
import { AbsoluteFill, Audio, Easing, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, Line } from "../../primitives/Captions";
import { SeriesTag } from "../../primitives/SeriesTag";
import { SeriesOutro } from "../../primitives/SeriesOutro";
import { FONT, useFonts } from "../../primitives/useFonts";
import timelineJson from "../../../videos/honeycomb-hexagon/timeline.json";

const timeline = timelineJson as { duration: number; lines: Line[] };
const line = (id: string) => timeline.lines.find((l) => l.id === id)!;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z'-]/g, "");
const wordStart = (id: string, w: string, nth = 0) => line(id).words.filter((x) => norm(x.text).startsWith(w))[nth].start;

// palette: dark hive brown, wax cream, honey amber, warning coral, proof teal
const BG = "#160d05";
const CELL = "#2a1a0b";
const WAX = "#f2cf7a";
const HONEY = "#ffc23d";
const CORAL = "#ff6a4d";
const TEAL = "#6fe3d0";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.inOut(Easing.cubic);
const win = (t: number, a: number, b: number, c: number, d: number) => interpolate(t, [a, b, c, d], [0, 1, 1, 0], clamp);

const HOOK = line("hook");
const METER = line("meter");
const CIRC = line("circles");
const SQ = line("squares");
const TWIST = line("twist");
const CLIMAX = line("climax");
const PAYOFF = line("payoff");
const T_GEOM = wordStart("hook", "geometry");
const T_HEXQ = wordStart("hook", "hexagons");
const T_LEAST = wordStart("meter", "least");
const T_EVERY = wordStart("meter", "every");
const T_HONEY1 = wordStart("meter", "honey");
const T_CIRCLES = wordStart("circles", "circles");
const T_SNUG = wordStart("circles", "snug");
const T_GAPS = wordStart("circles", "gaps");
const T_SQUARES = wordStart("squares", "squares");
const T_TRI = wordStart("squares", "triangles");
const T_BURN = wordStart("squares", "burn");
const T_NO = wordStart("twist", "no");
const T_HEX2 = wordStart("twist", "hexagon");
const T_NINETEEN = wordStart("twist", "nineteen");
const T_SAME = wordStart("climax", "same");
const T_SEVEN = wordStart("climax", "seven");
const T_LESS = wordStart("climax", "less");
const T_MATH = wordStart("payoff", "math");
const T_SAVING = wordStart("payoff", "saving");

// ---------- comb panel ----------
const PX = 40, PY = 380, PW = 1000, PH = 740;
const CX = 540, CY = PY + PH / 2;
const AREA = 9987; // equal area of every cell, px^2
const HS = Math.sqrt((2 * AREA) / (3 * Math.sqrt(3))); // hexagon side
const SQA = Math.sqrt(AREA);
const TRA = Math.sqrt((4 * AREA) / Math.sqrt(3));
const CR = Math.sqrt(AREA / Math.PI);

const pts = (p: [number, number][]) => p.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
const hexPoly = (cx: number, cy: number, s: number) =>
  pts([0, 1, 2, 3, 4, 5].map((k) => {
    const a = ((-90 + 60 * k) * Math.PI) / 180;
    return [cx + s * Math.cos(a), cy + s * Math.sin(a)];
  }));

type Cell = { x: number; y: number; d: number; poly?: string };

const rnd = (i: number) => {
  const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

// the three bars of the wax meter: perimeter of a cell of equal area (area 1 units)
const BARS = [
  { key: "circle", label: "CIRCLE", v: 3.545, color: WAX },
  { key: "square", label: "SQUARE", v: 4.0, color: CORAL },
  { key: "tri", label: "TRIANGLE", v: 4.559, color: CORAL },
  { key: "hex", label: "HEXAGON", v: 3.722, color: HONEY },
];
const BAR_X = 330;
const BAR_MAX = 540; // px for 4.6

const Bee: React.FC<{ x: number; y: number; ang: number; flap: number; s?: number }> = ({ x, y, ang, flap, s = 1 }) => (
  <g transform={`translate(${x} ${y}) rotate(${ang}) scale(${s})`}>
    <ellipse cx={-4} cy={-14} rx={16} ry={9 * flap + 2} fill="rgba(235,245,255,0.7)" />
    <ellipse cx={8} cy={-14} rx={13} ry={8 * flap + 2} fill="rgba(235,245,255,0.55)" />
    <ellipse cx={0} cy={0} rx={24} ry={14} fill={HONEY} />
    <rect x={-8} y={-14} width={6} height={28} fill="#22150a" />
    <rect x={4} y={-14} width={6} height={28} fill="#22150a" />
    <circle cx={25} cy={0} r={9} fill="#22150a" />
  </g>
);

export const HoneycombHexagon: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  // ---------- grids (generated once) ----------
  const grids = useMemo(() => {
    const hex: Cell[] = [];
    const w = Math.sqrt(3) * HS;
    for (let r = -9; r <= 9; r++)
      for (let c = -9; c <= 9; c++) {
        const x = CX + c * w + (Math.abs(r) % 2 ? w / 2 : 0);
        const y = CY + r * 1.5 * HS;
        hex.push({ x, y, d: Math.hypot(x - CX, y - CY), poly: hexPoly(x, y, HS) });
      }
    const circ: Cell[] = [];
    const dd = 2 * CR;
    for (let r = -8; r <= 8; r++)
      for (let c = -8; c <= 8; c++) {
        const x = CX + c * dd + (Math.abs(r) % 2 ? dd / 2 : 0);
        const y = CY + (r * dd * Math.sqrt(3)) / 2;
        circ.push({ x, y, d: Math.hypot(x - CX, y - CY) });
      }
    const sq: Cell[] = [];
    for (let r = -6; r <= 6; r++)
      for (let c = -7; c <= 7; c++) {
        const x = CX + c * SQA;
        const y = CY + r * SQA;
        sq.push({ x, y, d: 0, poly: pts([[x - SQA / 2, y - SQA / 2], [x + SQA / 2, y - SQA / 2], [x + SQA / 2, y + SQA / 2], [x - SQA / 2, y + SQA / 2]]) });
      }
    const tri: Cell[] = [];
    const th = (TRA * Math.sqrt(3)) / 2;
    for (let r = -5; r <= 5; r++)
      for (let c = -12; c <= 12; c++) {
        const x0 = CX + (c * TRA) / 2;
        const yTop = CY + r * th - th / 2;
        const up = (c + r + 100) % 2 === 0;
        const poly = up
          ? pts([[x0, yTop], [x0 + TRA / 2, yTop + th], [x0 - TRA / 2, yTop + th]])
          : pts([[x0 - TRA / 2, yTop], [x0 + TRA / 2, yTop], [x0, yTop + th]]);
        tri.push({ x: x0, y: yTop + th / 2, d: 0, poly });
      }
    return { hex, circ, sq, tri };
  }, []);

  // ---------- which tiling is showing ----------
  const hexA = interpolate(t, [CIRC.start - 0.1, T_CIRCLES + 0.1], [1, 0], clamp);
  const hexB = interpolate(t, [T_NO - 0.05, T_NO + 0.35], [0, 1], clamp);
  const hexOn = Math.max(t < T_NO ? hexA : 0, hexB);
  const circOn = win(t, T_CIRCLES - 0.1, T_CIRCLES + 0.25, SQ.start - 0.1, SQ.start + 0.15);
  const sqOn = win(t, T_SQUARES - 0.1, T_SQUARES + 0.25, T_NO - 0.05, T_NO + 0.3);
  const triOn = win(t, T_TRI - 0.1, T_TRI + 0.25, T_NO - 0.05, T_NO + 0.3);
  const burn = win(t, T_BURN - 0.1, T_BURN + 0.3, TWIST.start + 0.6, TWIST.start + 1.0);
  const gapGlow = win(t, T_GAPS - 0.3, T_GAPS + 0.1, SQ.start - 0.2, SQ.start + 0.1);
  const hexFlash = interpolate(t, [T_NO, T_NO + 0.15, T_NO + 1.0], [0, 1, 0], clamp);

  // build-in at the start: cells pop out from the centre
  const buildT = (d: number) => -0.15 + (d / 700) * 1.0;
  const pop = (d: number) => spring({ frame: frame - Math.round(buildT(d) * fps), fps, config: { damping: 11, stiffness: 190 } });

  // honey fill: a few cells from the start, the whole comb at the climax
  const fillWave = interpolate(t, [T_SAME - 0.1, T_SAME + 1.4], [0, 1], { ...clamp, easing: ease });
  const climaxZoom = interpolate(t, [T_SAME - 0.2, T_LESS + 0.6], [0, 1], { ...clamp, easing: ease });
  const hit = interpolate(t, [T_LESS - 0.05, T_LESS + 0.12, T_LESS + 0.9], [0, 1, 0], clamp);

  // ---------- camera ----------
  const twistPush = win(t, TWIST.start - 0.3, TWIST.start + 1.0, T_NO - 0.2, T_NO + 0.4);
  const camS = 1 + 0.06 * Math.sin(t * 0.35) + 0.18 * twistPush - 0.3 * climaxZoom;
  const camR = 2 * Math.sin(t * 0.3) + 4 * twistPush;
  const shake = 10 * Math.exp(-Math.max(0, t - T_LESS) * 6) * (t > T_LESS ? 1 : 0) + 8 * Math.exp(-Math.max(0, t - T_GEOM) * 7) * (t > T_GEOM ? 1 : 0);
  const shX = Math.sin(frame * 2.1) * shake;
  const shY = Math.cos(frame * 1.7) * shake;
  const camera = `translate(${CX + shX}px, ${CY + shY}px) rotate(${camR}deg) scale(${camS}) translate(${-CX}px, ${-CY}px)`;

  const wallW = (base: number) => base * (1 + 0.9 * burn);
  const wallColor = burn > 0.01 ? CORAL : WAX;

  // ---------- HUD headers (one per line) ----------
  const titleOut = interpolate(t, [HOOK.end - 0.2, HOOK.end + 0.15], [0, 1], clamp);
  const header = (a: number, b: number) => win(t, a, a + 0.3, b - 0.25, b);
  const hdrIn = (a: number) => spring({ frame: frame - Math.round(a * fps), fps, config: { damping: 13, stiffness: 170 } });

  // ---------- bars ----------
  const panelOn = win(t, T_LEAST - 0.2, T_LEAST + 0.3, PAYOFF.start - 0.4, PAYOFF.start);
  const barGrow = (a: number) => interpolate(t, [a, a + 0.6], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const barStart: Record<string, number> = { circle: T_SNUG, square: T_SQUARES + 0.2, tri: T_TRI + 0.3, hex: T_HEX2 };
  const crown = spring({ frame: frame - Math.round((T_HEX2 + 0.5) * fps), fps, config: { damping: 9, stiffness: 160 } });
  const bracket = interpolate(t, [T_SEVEN, T_SEVEN + 0.5], [0, 1], { ...clamp, easing: ease });

  // ---------- proof card (twist) ----------
  const proof = spring({ frame: frame - Math.round(T_NINETEEN * fps), fps, config: { damping: 12, stiffness: 150 } });
  const proofOn = Math.min(1, proof) * interpolate(t, [T_SAME - 0.3, T_SAME + 0.1], [1, 0], clamp);

  // honey drop (meter line): honey turns into wax walls
  const dropOn = win(t, T_EVERY - 0.2, T_EVERY + 0.2, CIRC.start - 0.3, CIRC.start);
  const dropFall = ((t - T_EVERY) * 1.4) % 1;
  const wallDraw = interpolate(t, [T_EVERY, T_HONEY1 + 0.4], [0, 1], clamp);

  const bees = [0, 1, 2].map((i) => {
    const sp = 0.32 + 0.08 * i;
    const x = CX + 420 * Math.sin(t * sp + i * 2.1);
    const y = CY - 260 + 180 * i + 70 * Math.sin(t * sp * 1.7 + i);
    const dx = 420 * sp * Math.cos(t * sp + i * 2.1);
    return { x, y, ang: dx < 0 ? 180 : 0, flap: 0.5 + 0.5 * Math.sin(frame * 2.6 + i) };
  });
  const beeIn = interpolate(t, [0.4, 1.2], [0, 1], clamp);

  const Header: React.FC<{ a: number; b: number; color?: string; children: React.ReactNode; size?: number }> = ({ a, b, color = "#fff", children, size = 64 }) => {
    const o = header(a, b);
    if (o <= 0) return null;
    const s = Math.min(1, hdrIn(a));
    return (
      <div style={{ position: "absolute", top: 240, width: "100%", textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: size, lineHeight: 1.05, letterSpacing: -1, color, opacity: o, transform: `translateY(${20 * (1 - s)}px) scale(${0.92 + 0.08 * s})`, textShadow: "0 6px 26px rgba(0,0,0,0.9)" }}>
        {children}
      </div>
    );
  };

  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 42%, #3a240c 0%, ${BG} 62%, #0b0602 100%)`, overflow: "hidden" }}>
      <Audio src={staticFile("honeycomb-hexagon/narration.wav")} />
      <Audio src={staticFile("honeycomb-hexagon/bed.wav")} volume={0.6} />

      {/* ================= comb panel ================= */}
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <clipPath id="panel">
            <rect x={PX} y={PY} width={PW} height={PH} rx={36} />
          </clipPath>
          <clipPath id="left">
            <rect x={0} y={0} width={CX} height={1920} />
          </clipPath>
          <clipPath id="right">
            <rect x={CX} y={0} width={1080 - CX} height={1920} />
          </clipPath>
          <pattern id="hatch" width={18} height={18} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width={18} height={18} fill="rgba(255,106,77,0.35)" />
            <rect width={7} height={18} fill="rgba(255,106,77,0.85)" />
          </pattern>
          <radialGradient id="honeyFill" cx="50%" cy="40%" r="70%">
            <stop offset="0%" stopColor="#ffe08a" />
            <stop offset="60%" stopColor={HONEY} />
            <stop offset="100%" stopColor="#c97a0e" />
          </radialGradient>
        </defs>
        <rect x={PX} y={PY} width={PW} height={PH} rx={36} fill="#1f1308" stroke="rgba(242,207,122,0.25)" strokeWidth={3} />
        <g clipPath="url(#panel)">
          <g style={{ transform: camera, transformOrigin: "0 0" }}>
            {/* gaps between circles: red hatch under the circles */}
            {circOn > 0 && <rect x={-400} y={-200} width={1900} height={2400} fill="url(#hatch)" opacity={circOn * gapGlow} />}

            {/* HEXAGONS */}
            {hexOn > 0 && (
              <g opacity={hexOn}>
                {grids.hex.map((c, i) => {
                  const p = t < CIRC.start ? Math.min(1.15, pop(c.d)) : 1;
                  if (p <= 0.001) return null;
                  const baseHoney = rnd(i) < 0.22 ? 0.8 : 0;
                  const thr = CY + 460 - 1050 * fillWave;
                  const wave = interpolate(c.y + (rnd(i + 9) - 0.5) * 80, [thr - 60, thr + 40], [0, 1], clamp);
                  const honey = Math.max(baseHoney * (t < T_SAME ? 1 : 1), wave);
                  return (
                    <g key={i} style={{ transform: `translate(${c.x}px, ${c.y}px) scale(${p}) translate(${-c.x}px, ${-c.y}px)` }}>
                      <polygon points={c.poly} fill={CELL} />
                      {honey > 0 && <polygon points={hexPoly(c.x, c.y, HS * 0.86)} fill="url(#honeyFill)" opacity={honey * (0.75 + 0.25 * Math.sin(t * 2 + i))} />}
                      <polygon
                        points={c.poly}
                        fill="none"
                        stroke={hexFlash > 0.01 ? "#fff6d6" : WAX}
                        strokeWidth={7 + 5 * hexFlash}
                        strokeLinejoin="round"
                        strokeDasharray={t > T_EVERY && t < CIRC.start ? `${380 * wallDraw} 400` : undefined}
                      />
                    </g>
                  );
                })}
              </g>
            )}

            {/* CIRCLES */}
            {circOn > 0 && (
              <g opacity={circOn} style={{ transform: `translate(${CX}px, ${CY}px) scale(${0.9 + 0.1 * circOn}) translate(${-CX}px, ${-CY}px)` }}>
                {grids.circ.map((c, i) => (
                  <circle key={i} cx={c.x} cy={c.y} r={CR - 3.5} fill={CELL} stroke={WAX} strokeWidth={7} />
                ))}
              </g>
            )}

            {/* SQUARES (left half) and TRIANGLES (right half) */}
            {sqOn > 0 && (
              <g clipPath={triOn > 0.01 ? "url(#left)" : undefined} opacity={sqOn}>
                {grids.sq.map((c, i) => (
                  <polygon key={i} points={c.poly} fill={CELL} stroke={wallColor} strokeWidth={wallW(7)} strokeLinejoin="round" />
                ))}
              </g>
            )}
            {triOn > 0 && (
              <g clipPath="url(#right)" opacity={triOn}>
                {grids.tri.map((c, i) => (
                  <polygon key={i} points={c.poly} fill={CELL} stroke={wallColor} strokeWidth={wallW(7)} strokeLinejoin="round" />
                ))}
              </g>
            )}
            {triOn > 0.01 && <line x1={CX} y1={-200} x2={CX} y2={2200} stroke="#0b0602" strokeWidth={14} opacity={triOn} />}

            {/* bees */}
            <g opacity={beeIn * (1 - 0.6 * gapGlow)}>
              {bees.map((b, i) => (
                <Bee key={i} {...b} s={1.2} />
              ))}
            </g>
          </g>
        </g>
        {/* climax hit flash */}
        <rect x={PX} y={PY} width={PW} height={PH} rx={36} fill="#fff2c4" opacity={0.35 * hit} />
      </svg>

      {/* in-world labels */}
      {gapGlow > 0.01 && (
        <div style={{ position: "absolute", left: CX, top: CY, transform: `translate(-50%,-50%) scale(${0.9 + 0.1 * gapGlow})`, fontFamily: FONT, fontWeight: 700, fontSize: 54, letterSpacing: 3, color: "#fff", background: "rgba(150,30,10,0.9)", padding: "10px 26px", borderRadius: 14, opacity: gapGlow, border: `3px solid ${CORAL}` }}>
          WASTED GAPS
        </div>
      )}
      {sqOn > 0.01 && (
        <>
          <div style={{ position: "absolute", left: 290, top: PY + 60, transform: "translate(-50%,-50%)", fontFamily: FONT, fontWeight: 700, fontSize: 40, letterSpacing: 3, color: "#fff", background: "rgba(22,13,5,0.85)", padding: "6px 18px", borderRadius: 10, opacity: sqOn }}>SQUARES</div>
          <div style={{ position: "absolute", left: 790, top: PY + 60, transform: "translate(-50%,-50%)", fontFamily: FONT, fontWeight: 700, fontSize: 40, letterSpacing: 3, color: "#fff", background: "rgba(22,13,5,0.85)", padding: "6px 18px", borderRadius: 10, opacity: triOn }}>TRIANGLES</div>
          <div style={{ position: "absolute", left: CX, top: CY + 240, transform: `translate(-50%,-50%) scale(${0.9 + 0.1 * burn})`, fontFamily: FONT, fontWeight: 700, fontSize: 54, letterSpacing: 3, color: "#fff", background: "rgba(150,30,10,0.92)", padding: "10px 26px", borderRadius: 14, opacity: burn, border: `3px solid ${CORAL}` }}>
            MORE WALL = MORE WAX
          </div>
        </>
      )}
      {/* honey drop becoming wax (meter line) */}
      {dropOn > 0.01 && (
        <div style={{ position: "absolute", left: CX, top: PY + 40, transform: "translate(-50%,0)", opacity: dropOn, display: "flex", alignItems: "center", gap: 18, fontFamily: FONT, fontWeight: 700, fontSize: 40, letterSpacing: 3, color: "#fff", background: "rgba(22,13,5,0.92)", padding: "10px 24px", borderRadius: 14, whiteSpace: "nowrap" }}>
          <svg width={44} height={60} viewBox="0 0 44 60" style={{ transform: `translateY(${8 * Math.sin(dropFall * Math.PI)}px)` }}>
            <path d="M22 2 C22 2 4 26 4 38 a18 18 0 0 0 36 0 C40 26 22 2 22 2Z" fill={HONEY} />
          </svg>
          HONEY <span style={{ color: HONEY }}>→</span> WAX WALLS
        </div>
      )}
      {/* proof card */}
      {proofOn > 0.01 && (
        <div style={{ position: "absolute", left: CX, top: CY + 10, transform: `translate(-50%,-50%) rotate(${-4 + 4 * proof}deg) scale(${0.7 + 0.3 * Math.min(1, proof)})`, opacity: proofOn, width: 640, background: "#f6ecd4", borderRadius: 18, padding: "26px 34px", boxShadow: "0 20px 60px rgba(0,0,0,0.7)", fontFamily: FONT, color: "#24170a", textAlign: "center" }}>
          <div style={{ fontWeight: 700, fontSize: 36, letterSpacing: 3 }}>HONEYCOMB THEOREM</div>
          <div style={{ fontWeight: 700, fontSize: 120, lineHeight: 1.0, letterSpacing: -3, color: "#b86a00" }}>1999</div>
          <div style={{ fontWeight: 700, fontSize: 34, letterSpacing: 2 }}>PROVED: NO SHAPE BEATS IT</div>
          <svg width={560} height={70} style={{ marginTop: 10 }}>
            {[0, 1, 2].map((k) => (
              <rect key={k} x={0} y={8 + k * 22} height={9} rx={4} width={560 * interpolate(t, [T_NINETEEN + 0.2 + k * 0.3, T_NINETEEN + 0.7 + k * 0.3], [0, 1 - 0.18 * k], clamp)} fill="rgba(36,23,10,0.35)" />
            ))}
          </svg>
        </div>
      )}
      <div style={{ position: "absolute", left: PX + 22, top: PY + PH - 54, fontFamily: FONT, fontWeight: 700, fontSize: 24, letterSpacing: 4, color: "rgba(242,207,122,0.9)", background: "rgba(22,13,5,0.85)", padding: "4px 12px", borderRadius: 8 }}>SIMPLIFIED · FLAT SLICE · EQUAL-AREA CELLS</div>

      {/* ================= wax meter ================= */}
      {panelOn > 0.01 && (
        <div style={{ position: "absolute", left: 50, top: 1150, width: 870, height: 262, opacity: panelOn, transform: `translateY(${30 * (1 - panelOn)}px)`, fontFamily: FONT }}>
          <div style={{ fontWeight: 700, fontSize: 30, letterSpacing: 5, color: "rgba(255,255,255,0.75)" }}>
            WAX PER CELL · SAME HONEY · <span style={{ color: HONEY }}>SHORTEST WINS</span>
          </div>
          {BARS.map((b, k) => {
            const g = barGrow(barStart[b.key]);
            const isHex = b.key === "hex";
            const lit = isHex ? 1 : t > T_NO ? 0.55 : 1;
            const wpx = (b.v / 4.6) * BAR_MAX * g;
            return (
              <div key={b.key} style={{ position: "absolute", top: 46 + k * 54, left: 0, height: 46, width: 870, opacity: lit }}>
                <div style={{ position: "absolute", left: 0, top: 4, fontWeight: 700, fontSize: 34, letterSpacing: 2, color: isHex ? HONEY : "#fff" }}>{b.label}</div>
                <div style={{ position: "absolute", left: BAR_X - 50, top: 6, width: BAR_MAX + 4, height: 34, borderRadius: 8, background: "rgba(255,255,255,0.07)" }} />
                <div style={{ position: "absolute", left: BAR_X - 50, top: 6, width: wpx, height: 34, borderRadius: 8, background: b.color, boxShadow: isHex ? `0 0 ${20 + 30 * hit}px rgba(255,194,61,0.7)` : undefined }} />
                {b.key === "circle" && g > 0.5 && (
                  <div style={{ position: "absolute", left: BAR_X - 50 + wpx + 12, top: 2, fontWeight: 700, fontSize: 30, color: CORAL, whiteSpace: "nowrap" }}>+ GAPS</div>
                )}
                {isHex && crown > 0.05 && (
                  <div style={{ position: "absolute", left: BAR_X - 50 + wpx + 12, top: 2, fontWeight: 700, fontSize: 30, color: HONEY, whiteSpace: "nowrap", transform: `scale(${Math.min(1.1, crown)})`, transformOrigin: "left center" }}>★ NO GAPS</div>
                )}
              </div>
            );
          })}
          {/* -7% bracket between square and hexagon */}
          {bracket > 0.01 && (
            <div style={{ position: "absolute", left: BAR_X - 50 + (3.722 / 4.6) * BAR_MAX, top: 46 + 1 * 54 + 4, width: ((4.0 - 3.722) / 4.6) * BAR_MAX * bracket, height: 2 * 54 + 34, border: `4px solid ${TEAL}`, borderRadius: 6, boxSizing: "border-box", opacity: bracket }} />
          )}
          {bracket > 0.01 && (
            <div style={{ position: "absolute", left: BAR_X - 50 + (4.0 / 4.6) * BAR_MAX + 6, top: 140, fontWeight: 700, fontSize: 44, color: TEAL, opacity: bracket, transform: `scale(${0.8 + 0.2 * bracket + 0.15 * hit})`, transformOrigin: "left center", whiteSpace: "nowrap" }}>−7%</div>
          )}
        </div>
      )}

      {/* ================= headers ================= */}
      <div style={{ position: "absolute", top: 240, width: "100%", textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: 84, lineHeight: 1.0, letterSpacing: -2, whiteSpace: "nowrap", color: "#fff", opacity: 1 - titleOut, transform: `translateY(${-30 * titleOut}px)`, textShadow: "0 6px 30px rgba(0,0,0,0.9)" }}>
        WHY ONLY{" "}
        <span style={{ color: HONEY, display: "inline-block", transform: `scale(${1 + 0.08 * win(t, T_HEXQ, T_HEXQ + 0.15, T_HEXQ + 0.3, T_HEXQ + 0.6)})` }}>HEXAGONS?</span>
      </div>
      <Header a={T_LEAST - 0.1} b={CIRC.start}>
        LEAST WALL <span style={{ color: HONEY }}>WINS</span>
      </Header>
      <Header a={CIRC.start} b={SQ.start}>
        TEST 1: <span style={{ color: WAX }}>CIRCLES</span>
      </Header>
      <Header a={SQ.start} b={TWIST.start} size={54}>
        TEST 2: <span style={{ color: CORAL }}>SQUARES</span> + <span style={{ color: CORAL }}>TRIANGLES</span>
      </Header>
      <Header a={TWIST.start} b={T_NO}>
        BUT HERE'S THE <span style={{ color: TEAL }}>STRANGE PART</span>
      </Header>
      <Header a={T_NO} b={CLIMAX.start}>
        NO SHAPE <span style={{ color: HONEY }}>BEATS IT</span>
      </Header>
      <Header a={CLIMAX.start} b={PAYOFF.start} size={72}>
        SAME HONEY, <span style={{ color: TEAL }}>LESS WAX</span>
      </Header>
      <Header a={PAYOFF.start} b={timeline.duration + 1} size={68}>
        {t < T_SAVING ? (
          <>BEES NEVER DID <span style={{ color: HONEY }}>THE MATH</span></>
        ) : (
          <>SAVING WAX <span style={{ color: HONEY }}>DID IT</span></>
        )}
      </Header>
      {/* payoff: comb keeps glowing */}
      {t > T_MATH && (
        <div style={{ position: "absolute", left: 0, top: PY, width: 1080, height: PH, background: `radial-gradient(circle at 50% 50%, rgba(255,194,61,${0.12 + 0.06 * Math.sin(t * 4)}) 0%, rgba(255,194,61,0) 60%)` }} />
      )}

      <SeriesTag name="Why It Happens" n={20} accent={HONEY} until={HOOK.end} />
      <Captions lines={timeline.lines} top={1440} accent={HONEY} />
      <SeriesOutro name="Why It Happens" next={21} accent={HONEY} />
    </AbsoluteFill>
  );
};
