import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, Line } from "../../primitives/Captions";
import { SeriesTag } from "../../primitives/SeriesTag";
import { SeriesOutro } from "../../primitives/SeriesOutro";
import { FONT, useFonts } from "../../primitives/useFonts";
import timelineJson from "../../../videos/qr-torn/timeline.json";

const timeline = timelineJson as { duration: number; lines: Line[] };
const line = (id: string) => timeline.lines.find((l) => l.id === id)!;
const wordStart = (id: string, w: string) =>
  line(id).words.find((x) => x.text.toLowerCase().replace(/[^a-z']/g, "").startsWith(w))!.start;

const ORANGE = "#ff8a1f";
const CYAN = "#3ee6ff";
const OK = "#6dff9a";
const RED = "#ff4d5e";
const INK = "#eef1f6";
const PAPER = "#f4efe6";
const DARK = "#15171c";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.inOut(Easing.cubic);

const HOOK = line("hook");
const METER = line("meter");
const FAIL = line("fail");
const CHECK = line("check");
const MODEL = line("model");
const CLIMAX = line("climax");
const PAYOFF = line("payoff");
const T_CHUNK = wordStart("hook", "chunk");
const T_STILL = wordStart("hook", "still");
const T_KEEP = wordStart("meter", "keep");
const T_LOSE = wordStart("meter", "lose");
const T_THIRTY = wordStart("meter", "thirty");
const T_BITE = wordStart("fail", "bite");
const T_FAILS = wordStart("fail", "fails");
const T_EXTRA = wordStart("check", "extra");
const T_BUILT = wordStart("check", "built");
const T_SUM = wordStart("model", "sum");
const T_LOSEONE = wordStart("model", "lose");
const T_REBUILDS = wordStart("model", "rebuilds");
const T_SOLVES = wordStart("climax", "solves");
const T_WHOLE = wordStart("climax", "whole");
const T_CLUES = wordStart("payoff", "clues");

// ---------- the code: a generic 21 x 21 QR-style grid (not a scannable code) ----------
const N = 21;
const MS = 34;
const GX = 183;
const GY = 500;
const CARD = { x: GX - 30, y: GY - 30, w: N * MS + 60, h: N * MS + 60 };
const CX = GX + (N * MS) / 2;
const CY = GY + (N * MS) / 2;

const rnd = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const inFinder = (x: number, y: number) => (x < 8 && y < 8) || (x > 12 && y < 8) || (x < 8 && y > 12);
const finderOn = (x: number, y: number) => {
  const fx = x > 12 ? x - 14 : x;
  const fy = y > 12 ? y - 14 : y;
  if (fx < 0 || fy < 0 || fx > 6 || fy > 6) return false;
  const edge = fx === 0 || fx === 6 || fy === 0 || fy === 6;
  const core = fx >= 2 && fx <= 4 && fy >= 2 && fy <= 4;
  return edge || core;
};
type Mod = { x: number; y: number; on: boolean; data: boolean; link: boolean; i: number };
const MODS: Mod[] = [];
for (let y = 0; y < N; y++)
  for (let x = 0; x < N; x++) {
    const i = y * N + x;
    if (inFinder(x, y)) {
      MODS.push({ x, y, on: finderOn(x, y), data: false, link: false, i });
      continue;
    }
    const timing = x === 6 || y === 6;
    const on = timing ? (x + y) % 2 === 0 : rnd(i) > 0.5;
    const block = Math.floor(x / 2) * 31 + Math.floor(y / 4) * 7;
    MODS.push({ x, y, on, data: !timing, link: rnd(block + 900) < 0.36, i });
  }
const DATA_TOTAL = MODS.filter((m) => m.data).length;

// ---------- the bites (torn-off pieces), in grid units ----------
type Bite = { cx: number; cy: number; r: number; seed: number; at: number; fly: [number, number, number] };
const rad = (b: Bite, a: number) => b.r * (1 + 0.16 * Math.sin(5 * a + b.seed) + 0.09 * Math.sin(11 * a + 2.3 * b.seed) + 0.05 * Math.sin(17 * a + b.seed * 0.7));
const inBite = (b: Bite, x: number, y: number) => {
  const dx = x - b.cx;
  const dy = y - b.cy;
  return Math.hypot(dx, dy) < rad(b, Math.atan2(dy, dx));
};
const RIPS: Bite[] = [
  { cx: 21.2, cy: 15.6, r: 4.6, seed: 1.3, at: T_CHUNK, fly: [420, 380, 40] },
  { cx: 12.5, cy: 21.4, r: 3.6, seed: 2.9, at: T_KEEP + 0.05, fly: [60, 520, -35] },
  { cx: 21.6, cy: 9.6, r: 3.4, seed: 4.1, at: T_LOSE - 0.15, fly: [460, -80, 55] },
  { cx: 16.2, cy: 21.6, r: 3.4, seed: 5.7, at: T_THIRTY + 0.1, fly: [240, 520, 30] },
];
const FAIL_BITE: Bite = { cx: 11.2, cy: 11.4, r: 2.4, seed: 7.2, at: T_BITE + 0.05, fly: [-520, 260, -60] };

const bitePath = (b: Bite) => {
  let d = "";
  for (let k = 0; k <= 64; k++) {
    const a = (k / 64) * Math.PI * 2;
    const r = rad(b, a);
    const px = GX + (b.cx + r * Math.cos(a)) * MS;
    const py = GY + (b.cy + r * Math.sin(a)) * MS;
    d += `${k === 0 ? "M" : "L"} ${px.toFixed(1)} ${py.toFixed(1)} `;
  }
  return d + "Z";
};

const Tag: React.FC<{ x: number; y: number; color: string; o: number; size?: number; children: React.ReactNode }> = ({ x, y, color, o, size = 36, children }) => (
  <div style={{ position: "absolute", left: x, top: y, transform: "translate(-50%,-50%)", fontFamily: FONT, fontWeight: 700, fontSize: size, letterSpacing: 3, color, opacity: o, whiteSpace: "nowrap", textShadow: "0 2px 14px rgba(0,0,0,0.95)" }}>
    {children}
  </div>
);

const Tile: React.FC<{ x: number; y: number; n: number; color: string; label: string; o?: number; dashed?: boolean; rot?: number; dx?: number; dy?: number }> = ({ x, y, n, color, label, o = 1, dashed, rot = 0, dx = 0, dy = 0 }) => (
  <div style={{ position: "absolute", left: x - 85 + dx, top: y - 85 + dy, width: 170, height: 170, borderRadius: 26, opacity: o, transform: `rotate(${rot}deg)`, background: dashed ? "transparent" : "rgba(10,12,16,0.9)", border: `5px ${dashed ? "dashed" : "solid"} ${color}`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", fontFamily: FONT }}>
    {!dashed && (
      <>
        <div style={{ fontSize: 96, fontWeight: 700, color, lineHeight: 1 }}>{n}</div>
        <div style={{ display: "flex", gap: 6, marginTop: 10 }}>
          {Array.from({ length: n }).map((_, i) => (
            <div key={i} style={{ width: 12, height: 12, borderRadius: 6, background: color }} />
          ))}
        </div>
      </>
    )}
    <div style={{ position: "absolute", top: 184, width: 260, textAlign: "center", fontSize: 34, fontWeight: 700, letterSpacing: 3, color }}>{label}</div>
  </div>
);

export const QrTorn: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const sp = (at: number, damping = 12, stiffness = 170) => spring({ frame: frame - Math.round(at * fps), fps, config: { damping, stiffness } });

  // ---------- which pieces are missing ----------
  const healing = t >= CHECK.start && t < CLIMAX.start;
  const reripAt = (i: number) => CLIMAX.start - 0.25 + i * 0.09;
  type Active = { b: Bite; gone: boolean; flyP: number; dir: 1 | -1 };
  const active: Active[] = [];
  const all = [...RIPS, FAIL_BITE];
  if (t < CHECK.start) {
    all.forEach((b) => {
      if (t >= b.at) active.push({ b, gone: true, flyP: interpolate(t, [b.at, b.at + 0.75], [0, 1], clamp), dir: 1 });
    });
  } else if (healing) {
    const hp = interpolate(t, [CHECK.start - 0.05, CHECK.start + 0.55], [1, 0], { ...clamp, easing: ease });
    if (hp > 0) all.forEach((b) => active.push({ b, gone: true, flyP: hp, dir: -1 }));
  } else {
    RIPS.forEach((b, i) => {
      const at = reripAt(i);
      if (t >= at) active.push({ b, gone: true, flyP: interpolate(t, [at, at + 0.6], [0, 1], clamp), dir: 1 });
    });
  }
  const goneBites = active.filter((a) => a.gone).map((a) => a.b);
  const isGone = (m: Mod) => goneBites.some((b) => inBite(b, m.x + 0.5, m.y + 0.5));
  const goneData = MODS.filter((m) => m.data && isGone(m));
  const damage = (goneData.length / DATA_TOTAL) * 100;
  const shownDamage = healing ? 0 : damage;

  // ---------- climax: missing blocks rebuilt in the scanner ----------
  const ghostOrder = MODS.filter((m) => !inFinder(m.x, m.y) && RIPS.some((b) => inBite(b, m.x + 0.5, m.y + 0.5)))
    .map((m) => ({ m, k: Math.hypot(m.x - 10, m.y - 10) + rnd(m.i + 50) * 3 }))
    .sort((a, b) => a.k - b.k);
  const ghostP = interpolate(t, [T_SOLVES - 0.1, T_WHOLE], [0, 1], { ...clamp, easing: Easing.inOut(Easing.quad) });
  const ghostN = t >= CLIMAX.start ? Math.floor(ghostP * ghostOrder.length) : 0;
  const ghostSet = new Set(ghostOrder.slice(0, ghostN).map((g) => g.m.i));
  const restored = t >= T_WHOLE;
  const flash = interpolate(t, [T_WHOLE - 0.05, T_WHOLE + 0.15, T_WHOLE + 0.9], [0, 1, 0], clamp);

  // ---------- scanner status ----------
  const lastRip = [...all].filter((b) => t < CHECK.start && t >= b.at).pop();
  const sinceRip = lastRip ? t - lastRip.at : 99;
  let status: { text: string; color: string } | null = null;
  if (t < CHECK.start) {
    if (t < T_CHUNK + 0.6 || sinceRip < 0.5) status = { text: "SCANNING…", color: INK };
    else if (t >= FAIL_BITE.at) status = t >= T_FAILS - 0.1 ? { text: "SCAN FAILED  ✕", color: RED } : { text: "SCANNING…", color: INK };
    else status = { text: "SCAN OK  ✓", color: OK };
  } else if (t >= CLIMAX.start && t < timeline.duration - 2.0) {
    if (restored) status = { text: "LINK RESTORED  ✓", color: OK };
    else status = { text: `SOLVING ${ghostN} / ${ghostOrder.length}`, color: ORANGE };
  }
  const failed = t >= T_FAILS - 0.1 && t < CHECK.start;
  const okPulse = status && status.color === OK ? 1 + 0.06 * Math.exp(-Math.max(0, sinceRip - 0.5) * 4) : 1;

  // ---------- layout / camera ----------
  const shrink = interpolate(t, [MODEL.start - 0.2, MODEL.start + 0.5, CLIMAX.start - 0.4, CLIMAX.start + 0.2], [0, 1, 1, 0], { ...clamp, easing: ease });
  const cardScale = 1 - 0.42 * shrink;
  const cardLift = -205 * shrink;
  const shake = 10 * Math.exp(-Math.max(0, t - T_FAILS) * 5) * (t > T_FAILS ? 1 : 0) + 7 * Math.exp(-Math.max(0, t - T_CHUNK) * 6) * (t > T_CHUNK ? 1 : 0) + 6 * Math.exp(-Math.max(0, t - T_WHOLE) * 5) * (t > T_WHOLE ? 1 : 0);
  const zoom = interpolate(t, [0, HOOK.end, FAIL.end, CLIMAX.start, CLIMAX.end, PAYOFF.end], [1.0, 1.03, 1.06, 1.0, 1.05, 1.08], { ...clamp, easing: ease });
  const tilt = Math.sin(t * 0.6) * 1.6;
  const cardTf = `translate(${Math.sin(frame * 2.3) * shake}px, ${cardLift + Math.cos(frame * 1.9) * shake}px) translate(${CX}px, ${CY}px) scale(${cardScale * zoom}) rotate(${tilt}deg) translate(${-CX}px, ${-CY}px)`;

  // laser sweep
  const sweeping = t < CHECK.start || t >= CLIMAX.start;
  const laserY = GY - 20 + ((N * MS + 40) * (0.5 + 0.5 * Math.sin(t * 3.2)));

  // check-block colouring
  const tintO = interpolate(t, [CHECK.start + 0.4, T_EXTRA, CLIMAX.start - 0.3, CLIMAX.start], [0, 1, 1, 0.55], clamp);
  const linkO = interpolate(t, [CHECK.start + 0.3, CHECK.start + 0.7], [0, 1], clamp);
  const builtSweep = interpolate(t, [T_BUILT - 0.2, CHECK.end + 0.2], [0, 1], clamp);

  // HUD
  const titleOut = interpolate(t, [HOOK.end - 0.35, HOOK.end], [0, 1], clamp);
  const hudIn = sp(METER.start, 14, 170);
  const hudO = (t < CHECK.start ? Math.min(1, hudIn) * (t > HOOK.end - 0.1 ? 1 : 0) : interpolate(t, [CLIMAX.start, CLIMAX.start + 0.3, PAYOFF.start - 0.3, PAYOFF.start], [0, 1, 1, 0], clamp));
  const legendO = interpolate(t, [CHECK.start + 0.2, CHECK.start + 0.5, MODEL.end, MODEL.end + 0.3], [0, 1, 1, 0], clamp);
  const BAR = { x: 330, w: 600, max: 40 };
  const limitX = BAR.x + (BAR.w * 30) / BAR.max;
  const over = shownDamage > 30;
  const limitFlash = interpolate(t, [T_THIRTY - 0.1, T_THIRTY + 0.2, T_THIRTY + 1.0], [0, 1, 0], clamp);

  // simplified model panel
  const panelO = interpolate(t, [MODEL.start - 0.05, MODEL.start + 0.35, CLIMAX.start - 0.4, CLIMAX.start - 0.1], [0, 1, 1, 0], clamp);
  const sumIn = sp(T_SUM - 0.1, 13, 180);
  const loseP = interpolate(t, [T_LOSEONE, T_LOSEONE + 0.6], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });
  const rebuildIn = sp(T_REBUILDS, 11, 170);
  const PY = 1150;

  const payA = sp(PAYOFF.start, 14, 160);
  const payB = sp(T_CLUES - 0.1, 11, 170);

  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, #262a33 0%, #17191f 55%, #0b0c10 100%)", overflow: "hidden" }}>
      <Audio src={staticFile("qr-torn/narration.wav")} />
      <Audio src={staticFile("qr-torn/bed.wav")} volume={0.6} />
      {/* dot grid table surface */}
      <AbsoluteFill style={{ opacity: 0.16, backgroundImage: "radial-gradient(rgba(255,138,31,0.9) 2px, transparent 2.5px)", backgroundSize: "54px 54px" }} />
      <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 44%, rgba(62,230,255,${0.35 * flash}) 0%, transparent 60%)` }} />

      {/* ---------- the code card ---------- */}
      <AbsoluteFill style={{ transform: cardTf, transformOrigin: "0px 0px" }}>
        <svg width={1080} height={1920} style={{ position: "absolute", overflow: "visible" }}>
          <defs>
            <mask id="torn">
              <rect x={0} y={0} width={1080} height={1920} fill="white" />
              {goneBites.map((b, i) => (
                <path key={i} d={bitePath(b)} fill="black" />
              ))}
            </mask>
          </defs>
          {/* card shadow */}
          <rect x={CARD.x + 14} y={CARD.y + 22} width={CARD.w} height={CARD.h} rx={22} fill="rgba(0,0,0,0.45)" mask="url(#torn)" />
          <g mask="url(#torn)">
            <rect x={CARD.x} y={CARD.y} width={CARD.w} height={CARD.h} rx={22} fill={PAPER} />
            {MODS.map((m) => {
              const lit = m.data ? (m.link ? linkO : interpolate(builtSweep * 26 - m.x - m.y * 0.3, [0, 3], [0, 1], clamp)) * tintO : 0;
              const hue = m.link ? "62,230,255" : "255,138,31";
              if (!m.on && lit <= 0.01) return null;
              const fill = m.on ? (lit > 0.5 ? (m.link ? CYAN : ORANGE) : DARK) : `rgba(${hue},${0.3 * lit})`;
              return <rect key={m.i} x={GX + m.x * MS} y={GY + m.y * MS} width={MS} height={MS} fill={fill} />;
            })}
          </g>
          {/* torn edges */}
          {goneBites.map((b, i) => (
            <path key={i} d={bitePath(b)} fill="none" stroke="rgba(244,239,230,0.55)" strokeWidth={3} strokeDasharray="4 6" />
          ))}
          {/* ghost modules rebuilt by the scanner */}
          {MODS.filter((m) => ghostSet.has(m.i) && isGone(m)).map((m) => (
            <rect key={m.i} x={GX + m.x * MS + 2} y={GY + m.y * MS + 2} width={MS - 4} height={MS - 4} rx={4}
              fill={m.on ? (restored ? "rgba(62,230,255,0.95)" : "rgba(255,138,31,0.85)") : "rgba(255,138,31,0.12)"} stroke={restored ? CYAN : ORANGE} strokeWidth={2} />
          ))}
          {/* flying pieces */}
          {active.filter((a) => a.flyP > 0 && a.flyP < 1).map((a, i) => {
            const p = a.dir === 1 ? Easing.out(Easing.quad)(a.flyP) : a.flyP;
            const [fx, fy, fr] = a.b.fly;
            const ox = GX + a.b.cx * MS;
            const oy = GY + a.b.cy * MS;
            return (
              <g key={i} opacity={a.dir === 1 ? 1 - a.flyP * 0.6 : 1} transform={`translate(${fx * p} ${fy * p + 260 * p * p * (a.dir === 1 ? 1 : 0)}) rotate(${fr * p} ${ox} ${oy})`}>
                <clipPath id={`c${i}`}>
                  <path d={bitePath(a.b)} />
                </clipPath>
                <g clipPath={`url(#c${i})`}>
                  <rect x={CARD.x} y={CARD.y} width={CARD.w} height={CARD.h} fill={PAPER} />
                  {MODS.filter((m) => m.on && inBite(a.b, m.x + 0.5, m.y + 0.5)).map((m) => (
                    <rect key={m.i} x={GX + m.x * MS} y={GY + m.y * MS} width={MS} height={MS} fill={DARK} />
                  ))}
                </g>
                <path d={bitePath(a.b)} fill="none" stroke="rgba(0,0,0,0.35)" strokeWidth={3} />
              </g>
            );
          })}
          {/* scanner reticle + laser */}
          <g opacity={sweeping ? 1 : 0.25}>
            {[[CARD.x - 26, CARD.y - 26, 1, 1], [CARD.x + CARD.w + 26, CARD.y - 26, -1, 1], [CARD.x - 26, CARD.y + CARD.h + 26, 1, -1], [CARD.x + CARD.w + 26, CARD.y + CARD.h + 26, -1, -1]].map(([x, y, sx, sy], i) => (
              <path key={i} d={`M ${x} ${y + 80 * sy} L ${x} ${y} L ${x + 80 * sx} ${y}`} fill="none" stroke={failed ? RED : CYAN} strokeWidth={9} strokeLinecap="round" />
            ))}
            {sweeping && (
              <g>
                <rect x={CARD.x - 10} y={laserY - 3} width={CARD.w + 20} height={6} fill={failed ? RED : CYAN} opacity={0.95} />
                <rect x={CARD.x - 10} y={laserY - 22} width={CARD.w + 20} height={44} fill={failed ? "rgba(255,77,94,0.18)" : "rgba(62,230,255,0.18)"} />
              </g>
            )}
          </g>
        </svg>
      </AbsoluteFill>

      {/* ---------- scanner status chip ---------- */}
      {status && (
        <div style={{ position: "absolute", top: 1290, width: "100%", display: "flex", justifyContent: "center" }}>
          <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: 46, letterSpacing: 4, color: status.color, background: "rgba(8,10,14,0.88)", border: `4px solid ${status.color}`, borderRadius: 40, padding: "12px 34px", transform: `scale(${okPulse})` }}>
            {status.text}
          </div>
        </div>
      )}

      {/* ---------- hook title ---------- */}
      <div style={{ position: "absolute", top: 232, width: "100%", textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: 78, lineHeight: 1.08, letterSpacing: -1, color: "#fff", opacity: 1 - titleOut, transform: `translateY(${-30 * titleOut}px)`, textShadow: "0 6px 30px rgba(0,0,0,0.9)" }}>
        RIP A CHUNK OFF.
        <br />
        <span style={{ color: interpolate(t, [T_STILL - 0.1, T_STILL + 0.1], [0, 1], clamp) > 0.5 ? ORANGE : "#fff" }}>WHY DOES IT STILL SCAN?</span>
      </div>

      {/* ---------- damage meter ---------- */}
      <div style={{ position: "absolute", top: 222, left: 70, width: 940, height: 186, opacity: hudO, transform: `translateY(${20 * (1 - Math.min(1, hudIn))}px)`, fontFamily: FONT }}>
        <div style={{ position: "absolute", inset: 0, borderRadius: 28, background: "rgba(8,10,14,0.86)", border: `4px solid ${over ? RED : "rgba(238,241,246,0.3)"}` }} />
        <div style={{ position: "absolute", left: 34, top: 18, fontSize: 34, fontWeight: 700, letterSpacing: 4, color: INK }}>TORN OFF</div>
        <div style={{ position: "absolute", left: 30, top: 56, fontSize: 92, fontWeight: 700, lineHeight: 1, color: over ? RED : ORANGE, fontVariantNumeric: "tabular-nums" }}>{Math.round(shownDamage)}%</div>
        <div style={{ position: "absolute", left: BAR.x - 70, top: 82, width: BAR.w, height: 46, borderRadius: 23, background: "rgba(238,241,246,0.12)", overflow: "hidden" }}>
          <div style={{ width: `${Math.min(100, (shownDamage / BAR.max) * 100)}%`, height: "100%", background: over ? RED : ORANGE, borderRadius: 23 }} />
        </div>
        <div style={{ position: "absolute", left: limitX - 70 - 4, top: 64, width: 8, height: 70, background: "#fff", borderRadius: 4, boxShadow: `0 0 ${10 + 30 * limitFlash}px #fff` }} />
        <div style={{ position: "absolute", left: BAR.x - 70, top: 136, fontSize: 32, fontWeight: 700, letterSpacing: 3, color: "rgba(238,241,246,0.72)" }}>HIGH ERROR-CORRECTION CODE</div>
        <div style={{ position: "absolute", left: limitX - 70 - 120, top: 18, width: 240, textAlign: "center", fontSize: 34, fontWeight: 700, letterSpacing: 3, color: "#fff", transform: `scale(${1 + 0.2 * limitFlash})` }}>30% LIMIT</div>
      </div>

      {/* ---------- legend during the check line ---------- */}
      <div style={{ position: "absolute", top: 250, width: "100%", display: "flex", justifyContent: "center", gap: 30, opacity: legendO * (1 - panelO * 0.0), fontFamily: FONT }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "14px 26px", borderRadius: 30, background: "rgba(8,10,14,0.88)", border: `4px solid ${CYAN}`, opacity: linkO }}>
          <div style={{ width: 40, height: 40, background: CYAN, borderRadius: 6 }} />
          <div style={{ fontSize: 40, fontWeight: 700, letterSpacing: 3, color: CYAN }}>YOUR LINK</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "14px 26px", borderRadius: 30, background: "rgba(8,10,14,0.88)", border: `4px solid ${ORANGE}`, opacity: interpolate(t, [T_EXTRA - 0.1, T_EXTRA + 0.3], [0, 1], clamp) }}>
          <div style={{ width: 40, height: 40, background: ORANGE, borderRadius: 6 }} />
          <div style={{ fontSize: 40, fontWeight: 700, letterSpacing: 3, color: ORANGE }}>CHECK BLOCKS</div>
        </div>
      </div>

      {/* ---------- simplified model panel ---------- */}
      <div style={{ position: "absolute", left: 60, top: PY - 150, width: 960, height: 400, borderRadius: 34, background: "rgba(8,10,14,0.9)", border: "4px solid rgba(238,241,246,0.25)", opacity: panelO }}>
        <div style={{ position: "absolute", top: 18, width: "100%", textAlign: "center", fontFamily: FONT, fontSize: 34, fontWeight: 700, letterSpacing: 5, color: "rgba(238,241,246,0.75)" }}>SIMPLIFIED MODEL</div>
      </div>
      <div style={{ position: "absolute", inset: 0, opacity: panelO }}>
        <Tile x={210} y={PY + 10} n={3} color={CYAN} label="LINK" />
        <Tag x={340} y={PY + 10} color={INK} o={1} size={80}>+</Tag>
        <Tile x={470} y={PY + 10} n={5} color={CYAN} label="" dashed o={loseP > 0 ? 1 : 0} />
        {loseP < 1 && <Tile x={470} y={PY + 10} n={5} color={CYAN} label={loseP > 0 ? "" : "LINK"} rot={-40 * loseP} dx={-60 * loseP} dy={420 * loseP} o={1 - loseP} />}
        {t >= T_REBUILDS && <Tile x={470} y={PY + 10} n={5} color={ORANGE} label="REBUILT" o={Math.min(1, rebuildIn)} rot={0} dy={-30 * (1 - Math.min(1, rebuildIn))} />}
        <Tag x={600} y={PY + 10} color={INK} o={Math.min(1, sumIn)} size={80}>=</Tag>
        <div style={{ opacity: Math.min(1, sumIn), transform: `scale(${0.7 + 0.3 * Math.min(1, sumIn)})`, transformOrigin: `${800}px ${PY + 10}px`, position: "absolute", inset: 0 }}>
          <Tile x={800} y={PY + 10} n={8} color={ORANGE} label="CHECK" />
        </div>
        <Tag x={540} y={PY + 200} color={ORANGE} o={interpolate(t, [T_REBUILDS - 0.3, T_REBUILDS], [0, 1], clamp)} size={44}>MISSING = 8 − 3</Tag>
      </div>

      {/* ---------- payoff ---------- */}
      <div style={{ position: "absolute", top: 230, width: "100%", textAlign: "center", fontFamily: FONT }}>
        <div style={{ fontWeight: 700, fontSize: 64, letterSpacing: 1, color: "#ffffff", opacity: Math.min(1, payA), transform: `translateY(${24 * (1 - Math.min(1, payA))}px)`, textShadow: "0 6px 30px rgba(0,0,0,0.9)" }}>
          IT NEVER NEEDED EVERY SQUARE.
        </div>
        <div style={{ fontWeight: 700, fontSize: 92, letterSpacing: -1, lineHeight: 1.1, color: ORANGE, opacity: Math.min(1, payB * 1.5), transform: `scale(${0.8 + 0.2 * payB})`, textShadow: "0 6px 30px rgba(0,0,0,0.9)" }}>
          JUST ENOUGH CLUES.
        </div>
      </div>

      <SeriesTag name="How It Works" n={9} accent={ORANGE} until={HOOK.end} />
      <Captions lines={timeline.lines} top={1440} accent={ORANGE} />
      <SeriesOutro name="How It Works" next={10} accent={ORANGE} />
    </AbsoluteFill>
  );
};
