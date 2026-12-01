import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, Line } from "../../primitives/Captions";
import { SeriesTag } from "../../primitives/SeriesTag";
import { SeriesOutro } from "../../primitives/SeriesOutro";
import { FONT, useFonts } from "../../primitives/useFonts";
import timelineJson from "../../../videos/moon-vanishes/timeline.json";

const timeline = timelineJson as { duration: number; lines: Line[] };
const line = (id: string) => timeline.lines.find((l) => l.id === id)!;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z']/g, "");
const wordStart = (id: string, w: string) => line(id).words.find((x) => norm(x.text).startsWith(w))!.start;

// palette: moonlit navy, silver moon, gold sun, teal sea
const GOLD = "#ffd56b";
const SILVER = "#dfe6f2";
const RED = "#ff5a5f";
const TEAL = "#2bb3b1";
const INK = "#eef4ff";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.inOut(Easing.cubic);

const HOOK = line("hook");
const METER = line("meter");
const BREAK = line("break");
const PULL = line("pull");
const TWIST = line("twist");
const CLIMAX = line("climax");
const PAYOFF = line("payoff");
const T_VANISH = wordStart("hook", "vanished");
const T_RISING = wordStart("hook", "rising");
const T_REDLINE = wordStart("meter", "red");
const T_NORMAL = wordStart("meter", "normal");
const T_STOPS = wordStart("break", "stops");
const T_HALF = wordStart("break", "halfway");
const T_NEAR = wordStart("pull", "near");
const T_FAR = wordStart("pull", "far");
const T_STRETCH = wordStart("pull", "stretching");
const T_BULGES = wordStart("pull", "bulges");
const T_SUN = wordStart("twist", "sun");
const T_HALF2 = wordStart("twist", "half");
const T_TWICE = wordStart("climax", "twice");
const T_LOWER = wordStart("climax", "lower");
const T_BIG = wordStart("payoff", "big");
const T_SMALL = wordStart("payoff", "small");

const kf = (t: number, pts: [number, number][], e = ease) => {
  const xs: number[] = [];
  const ys: number[] = [];
  pts.forEach(([x, y]) => {
    const px = xs.length ? Math.max(x, xs[xs.length - 1] + 0.001) : x;
    xs.push(px);
    ys.push(y);
  });
  return interpolate(t, xs, ys, { ...clamp, easing: e });
};
const lin = Easing.linear;
const rnd = (i: number) => {
  const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};
const deg = (d: number) => (d * Math.PI) / 180;

// ---------- geometry ----------
const EX = 540; // Earth centre
const EY = 575;
const ER = 140;
const MOON = { x: 905, y: EY, r: 40 };
const RED_Y = 930; // normal high tide on the wall
const LOW_Y = 1230; // low water
const HALF_Y = (RED_Y + LOW_Y) / 2;
const POLE_X = 300;

// harbour position on Earth, angle from the bulge axis (degrees)
const thetaAt = (t: number) =>
  kf(
    t,
    [
      [0, 102],
      [T_HALF + 0.2, 180],
      [BREAK.end + 0.3, 180],
      [PULL.end, 270],
      [CLIMAX.start, 270],
      [T_LOWER + 0.4, 630],
      [timeline.duration, 630 + 150],
    ],
    lin,
  );
// tidal range in px: Moon + Sun before, Sun only after
const rangeAt = (t: number) => kf(t, [[T_VANISH, 300], [T_VANISH + 1.2, 150]]);
const waterAt = (t: number) => {
  const th = deg(thetaAt(t));
  const frac = (1 + Math.cos(2 * th)) / 2;
  return LOW_Y - rangeAt(t) * frac;
};

export const MoonVanishes: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const water = waterAt(t);
  const theta = thetaAt(t);
  const moonA = t < T_VANISH ? 1 : 0;
  const flash = t >= T_VANISH && t < T_VANISH + 0.9 ? 1 - (t - T_VANISH) / 0.9 : 0;
  const stretch = kf(t, [[T_VANISH, 90], [T_VANISH + 1.2, 30]]);
  // flashback: ghost Moon and its stretch
  const ghost = kf(t, [[PULL.start - 0.1, 0], [PULL.start + 0.4, 1], [TWIST.start + 0.2, 1], [T_SUN, 0]]);
  const ghostStretch = kf(t, [[T_STRETCH - 0.2, 0], [T_BULGES + 0.2, 60]]);
  const sunHi = kf(t, [[T_SUN - 0.2, 0], [T_SUN + 0.3, 1], [CLIMAX.start + 0.3, 1], [CLIMAX.start + 0.8, 0.35]]);
  const sunArrows = kf(t, [[T_SUN, 0], [T_SUN + 0.4, 1], [CLIMAX.start, 1], [CLIMAX.start + 0.4, 0]]);
  const moonArrows = kf(t, [[T_NEAR - 0.2, 0], [T_NEAR + 0.2, 1], [TWIST.start + 0.2, 1], [T_SUN, 0]]);
  const halfStamp = kf(t, [[T_HALF - 0.05, 0], [T_HALF + 0.2, 1], [BREAK.end + 0.5, 1], [PULL.start + 0.6, 0]]);
  const redHi = kf(t, [[T_REDLINE - 0.1, 0], [T_REDLINE + 0.2, 1], [METER.end + 0.3, 1], [METER.end + 0.8, 0.4]]);
  const sunLineA = kf(t, [[T_HALF2 - 0.1, 0], [T_HALF2 + 0.3, 1]]);
  const titleOut = kf(t, [[HOOK.end - 0.2, 0], [HOOK.end + 0.3, 1]]);
  // high tides counted during the one-day spin
  const highs = theta >= 360 && theta < 540 ? 1 : theta >= 540 ? 2 : 0;
  const dayA = kf(t, [[CLIMAX.start - 0.1, 0], [CLIMAX.start + 0.3, 1], [PAYOFF.start + 0.3, 1], [PAYOFF.start + 0.7, 0]]);
  const zoomSpace = kf(t, [[PULL.start, 1], [PULL.start + 0.6, 1.0], [TWIST.end, 1.0], [CLIMAX.start + 0.4, 1]]);

  // ocean envelope as a stretched ellipse (bulges exaggerated)
  const ocean = (s: number, col: string, op: number, dash?: string, k = 0) => (
    <ellipse key={k} cx={EX} cy={EY} rx={ER + 22 + s} ry={ER + 22 - s * 0.45} fill={dash ? "none" : col} stroke={dash ? col : "none"} strokeWidth={dash ? 5 : 0} strokeDasharray={dash} opacity={op} />
  );
  const harbourPt = { x: EX + (ER + 4) * Math.cos(deg(theta)), y: EY - (ER + 4) * Math.sin(deg(theta)) };

  // pull arrows from three points on Earth toward a body (right for Moon, left for Sun)
  const arrows = (side: 1 | -1, scale: number, col: string, op: number) => {
    const pts = [
      { x: EX + side * ER, len: 150 },
      { x: EX, len: 105 },
      { x: EX - side * ER, len: 70 },
    ];
    return (
      <g opacity={op}>
        {pts.map((p, i) => {
          const L = p.len * scale;
          const x2 = p.x + side * L;
          const y = EY + (i - 1) * 0;
          const yy = y - 38 + i * 0;
          return (
            <g key={i} transform={`translate(0 ${i === 1 ? 0 : i === 0 ? -0 : 0})`}>
              <line x1={p.x} y1={yy + i * 38} x2={x2} y2={yy + i * 38} stroke={col} strokeWidth={9} strokeLinecap="round" />
              <path d={`M ${x2 - side * 20} ${yy + i * 38 - 14} L ${x2 + side * 6} ${yy + i * 38} L ${x2 - side * 20} ${yy + i * 38 + 14}`} fill="none" stroke={col} strokeWidth={9} strokeLinejoin="round" strokeLinecap="round" />
            </g>
          );
        })}
      </g>
    );
  };

  const stars = Array.from({ length: 90 }).map((_, i) => (
    <circle key={i} cx={rnd(i) * 1080} cy={rnd(i + 200) * 1300} r={1 + 2 * rnd(i + 400)} fill="#fff" opacity={0.25 + 0.5 * Math.abs(Math.sin(t * (0.5 + rnd(i + 9)) + i))} />
  ));

  // waves on the sea surface
  const wave = (y: number, amp: number, ph: number) => {
    let d = `M 330 ${y}`;
    for (let x = 330; x <= 1100; x += 30) d += ` L ${x} ${y + amp * Math.sin(x / 55 + t * 2.2 + ph)}`;
    return d;
  };

  const banners: [number, number, string, string][] = [
    [METER.start, BREAK.start, "TARGET: THE RED LINE", RED],
    [BREAK.start, PULL.start, "IT STOPS ABOUT HALFWAY", GOLD],
    [PULL.start, TWIST.start, "FLASHBACK: HOW THE MOON MADE TIDES", SILVER],
    [TWIST.start, CLIMAX.start, "THE SUN STRETCHES TOO · ABOUT HALF", GOLD],
    [CLIMAX.start, PAYOFF.start, "ONE DAY · TWO HIGH TIDES", TEAL],
    [PAYOFF.start, timeline.duration + 1, "MOON: BIG TIDES · SUN: SMALL ONES", GOLD],
  ];

  return (
    <AbsoluteFill style={{ background: "linear-gradient(180deg, #050a1f 0%, #0b1736 55%, #0e2340 100%)", overflow: "hidden" }}>
      <Audio src={staticFile("moon-vanishes/narration.wav")} />
      <Audio src={staticFile("moon-vanishes/bed.wav")} volume={0.6} />

      <svg width={1080} height={1920} style={{ position: "absolute" }}>{stars}</svg>

      {/* ---------- space view ---------- */}
      <AbsoluteFill style={{ transform: `scale(${zoomSpace})`, transformOrigin: `${EX}px ${EY}px` }}>
        <svg width={1080} height={1920} style={{ position: "absolute", overflow: "visible" }}>
          {/* the Sun, far off to the left (not to scale) */}
          <circle cx={-150} cy={EY} r={230 + 30 * sunHi} fill={GOLD} opacity={0.18 + 0.25 * sunHi} style={{ filter: "blur(30px)" }} />
          <circle cx={-150} cy={EY} r={190} fill={GOLD} opacity={0.85} />
          {/* ocean envelope: ghost (with Moon) and current */}
          {ocean(30 + ghostStretch, SILVER, ghost * 0.9, "16 12", 1)}
          {ocean(stretch, "#2a8fd6", 0.55, undefined, 2)}
          {ocean(stretch, sunHi > 0.5 ? GOLD : "#7cc8ff", 0.9, "1 0", 3)}
          {/* Earth */}
          <circle cx={EX} cy={EY} r={ER} fill="#1f6fb2" />
          <path d={`M ${EX - 60} ${EY - 70} q 40 -20 70 10 q 20 30 -10 50 q -40 10 -60 -60 Z`} fill="#4fae6a" />
          <path d={`M ${EX + 20} ${EY + 20} q 50 -10 60 30 q -10 40 -50 30 q -30 -20 -10 -60 Z`} fill="#4fae6a" />
          <circle cx={EX} cy={EY} r={ER} fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth={3} />
          {/* harbour marker */}
          <circle cx={harbourPt.x} cy={harbourPt.y} r={13} fill={RED} stroke="#fff" strokeWidth={4} />
          {/* the Moon, then its disappearance */}
          <circle cx={MOON.x} cy={MOON.y} r={MOON.r} fill={SILVER} opacity={moonA} />
          <circle cx={MOON.x - 12} cy={MOON.y - 8} r={9} fill="#b9c3d3" opacity={moonA} />
          <circle cx={MOON.x + 12} cy={MOON.y + 14} r={6} fill="#b9c3d3" opacity={moonA} />
          {flash > 0 && (
            <>
              <circle cx={MOON.x} cy={MOON.y} r={MOON.r + 160 * (1 - flash)} fill="none" stroke={SILVER} strokeWidth={10 * flash} opacity={flash} />
              {Array.from({ length: 10 }).map((_, i) => {
                const a = (i / 10) * Math.PI * 2;
                const r = 30 + 140 * (1 - flash);
                return <circle key={i} cx={MOON.x + r * Math.cos(a)} cy={MOON.y + r * Math.sin(a)} r={6} fill={SILVER} opacity={flash} />;
              })}
            </>
          )}
          {/* ghost Moon for the flashback */}
          <circle cx={MOON.x} cy={MOON.y} r={MOON.r} fill="none" stroke={SILVER} strokeWidth={5} strokeDasharray="10 8" opacity={ghost} />
          {arrows(1, 1, SILVER, moonArrows)}
          {arrows(-1, 0.5, GOLD, sunArrows)}
        </svg>
        {/* in-world labels */}
        <div style={{ position: "absolute", left: MOON.x - 110, top: MOON.y + 56, width: 220, textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: 34, letterSpacing: 4, color: SILVER, opacity: Math.max(t < T_VANISH ? 1 : 0, ghost) }}>
          MOON
        </div>
        <div style={{ position: "absolute", left: 40, top: EY - 200, width: 440, fontFamily: FONT, fontWeight: 700, fontSize: 30, letterSpacing: 4, color: GOLD, opacity: (0.5 + 0.5 * sunHi) * titleOut }}>
          ← SUN
          <br />
          <span style={{ fontSize: 22, letterSpacing: 2 }}>FAR AWAY · NOT TO SCALE</span>
        </div>
        <div style={{ position: "absolute", left: EX + 40, top: EY - 215, width: 400, fontFamily: FONT, fontWeight: 700, fontSize: 30, letterSpacing: 3, color: SILVER, opacity: kf(t, [[T_NEAR, 0], [T_NEAR + 0.2, 1], [TWIST.start, 1], [T_SUN, 0]]) }}>
          NEAR SIDE: MOST
        </div>
        <div style={{ position: "absolute", left: EX - 440, top: EY + 120, width: 300, textAlign: "right", fontFamily: FONT, fontWeight: 700, fontSize: 30, letterSpacing: 3, color: SILVER, opacity: kf(t, [[T_FAR, 0], [T_FAR + 0.2, 1], [TWIST.start, 1], [T_SUN, 0]]) }}>
          FAR SIDE: LEAST
        </div>
        <div style={{ position: "absolute", left: EX - 250, top: EY + 180, width: 500, textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: 34, letterSpacing: 3, color: SILVER, opacity: kf(t, [[T_BULGES - 0.1, 0], [T_BULGES + 0.2, 1], [TWIST.start, 1], [T_SUN, 0]]) }}>
          TWO BULGES ⟷
        </div>
        <div style={{ position: "absolute", left: EX - 260, top: EY + 180, width: 520, textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: 34, letterSpacing: 3, color: GOLD, opacity: kf(t, [[T_HALF2 - 0.1, 0], [T_HALF2 + 0.2, 1], [CLIMAX.start, 1], [CLIMAX.start + 0.3, 0]]) }}>
          ABOUT HALF THE STRETCH
        </div>
        <div style={{ position: "absolute", left: harbourPt.x + 18, top: harbourPt.y - 20, fontFamily: FONT, fontWeight: 700, fontSize: 26, letterSpacing: 2, color: RED, opacity: kf(t, [[METER.start, 0], [METER.start + 0.3, 1], [PULL.start, 1], [PULL.start + 0.3, 0], [CLIMAX.start, 0], [CLIMAX.start + 0.3, 1]]) }}>
          HARBOR
        </div>
      </AbsoluteFill>

      {/* ---------- harbour ---------- */}
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        <rect x={0} y={810} width={1080} height={500} fill="#0a1a30" />
        {/* far shore silhouette */}
        <path d="M 330 860 Q 520 820 700 850 T 1080 840 L 1080 900 L 330 900 Z" fill="#11294a" />
        {/* sea */}
        <path d={`${wave(water, 6, 0)} L 1100 1310 L 330 1310 Z`} fill={TEAL} opacity={0.75} />
        <path d={wave(water, 6, 0)} stroke="#bff3ee" strokeWidth={4} fill="none" />
        <path d={wave(water + 40, 4, 1.7)} stroke="rgba(191,243,238,0.35)" strokeWidth={3} fill="none" />
        {/* boat riding the tide */}
        <g transform={`translate(760 ${water - 6 + 5 * Math.sin(t * 2.2 + 13)}) rotate(${3 * Math.sin(t * 1.7)})`}>
          <path d="M -90 0 L 90 0 L 65 34 L -65 34 Z" fill="#e8e1d0" />
          <rect x={-4} y={-120} width={8} height={120} fill="#e8e1d0" />
          <path d="M 4 -116 L 70 -20 L 4 -20 Z" fill={SILVER} opacity={0.9} />
        </g>
        {/* stone wall */}
        <rect x={60} y={820} width={270} height={490} fill="#3b4356" />
        {Array.from({ length: 9 }).map((_, r) =>
          Array.from({ length: 3 }).map((__, c) => <rect key={`${r}-${c}`} x={64 + c * 90 + (r % 2) * 45 - (r % 2 && c === 2 ? 45 : 0)} y={824 + r * 54} width={84} height={50} rx={6} fill="#4a5368" />),
        )}
        {/* wet mark on the wall below water */}
        <rect x={60} y={water} width={270} height={1310 - water} fill={TEAL} opacity={0.35} />
        {/* tide gauge */}
        <rect x={POLE_X - 18} y={850} width={36} height={430} fill="#f1f1f1" />
        {Array.from({ length: 15 }).map((_, i) => (
          <rect key={i} x={POLE_X - 18} y={860 + i * 28} width={i % 2 ? 18 : 36} height={6} fill="#1a1f2b" />
        ))}
        {/* red line: normal high tide */}
        <line x1={60} x2={1080} y1={RED_Y} y2={RED_Y} stroke={RED} strokeWidth={6 + 6 * redHi} strokeDasharray="26 14" opacity={0.75 + 0.25 * redHi} />
        {/* gold line: Sun-only high tide */}
        <line x1={60} x2={1080} y1={HALF_Y} y2={HALF_Y} stroke={GOLD} strokeWidth={6} strokeDasharray="26 14" opacity={sunLineA} />
      </svg>
      <div style={{ position: "absolute", left: 420, top: RED_Y - 58, fontFamily: FONT, fontWeight: 700, fontSize: 34, letterSpacing: 3, color: RED, opacity: 0.8 + 0.2 * redHi, transform: `scale(${1 + 0.08 * redHi})`, transformOrigin: "0 50%" }}>
        NORMAL HIGH TIDE
      </div>
      <div style={{ position: "absolute", left: 420, top: HALF_Y - 52, fontFamily: FONT, fontWeight: 700, fontSize: 34, letterSpacing: 3, color: GOLD, opacity: sunLineA }}>
        SUN-ONLY HIGH TIDE
      </div>
      <div style={{ position: "absolute", left: 470, top: 990, fontFamily: FONT, fontWeight: 700, fontSize: 54, letterSpacing: 4, color: "#10141f", background: GOLD, padding: "4px 20px", borderRadius: 12, opacity: halfStamp, transform: `rotate(-6deg) scale(${0.7 + 0.3 * halfStamp})` }}>
        STOPS HALFWAY
      </div>
      {/* one-day clock */}
      <div style={{ position: "absolute", left: 760, top: 1160, width: 250, padding: "8px 0", textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: 32, letterSpacing: 2, color: INK, background: "rgba(5,10,31,0.85)", borderRadius: 14, border: `3px solid ${TEAL}`, opacity: dayA }}>
        HIGH TIDES: <span style={{ color: GOLD, fontSize: 44 }}>{highs}</span>
      </div>
      <svg width={1080} height={1920} style={{ position: "absolute", opacity: dayA }}>
        <circle cx={880} cy={1100} r={42} fill="rgba(5,10,31,0.85)" stroke={TEAL} strokeWidth={4} />
        <path d={`M 880 1100 L 880 1058 A 42 42 0 ${interpolate(t, [CLIMAX.start, T_LOWER + 0.4], [0, 1], clamp) > 0.5 ? 1 : 0} 1 ${880 + 42 * Math.sin(2 * Math.PI * interpolate(t, [CLIMAX.start, T_LOWER + 0.4], [0.001, 0.999], clamp))} ${1100 - 42 * Math.cos(2 * Math.PI * interpolate(t, [CLIMAX.start, T_LOWER + 0.4], [0.001, 0.999], clamp))} Z`} fill={TEAL} opacity={0.8} />
        <text x={880} y={1040} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={26} fill={INK}>1 DAY</text>
      </svg>

      {/* ---------- HUD ---------- */}
      {banners.map(([a, b, txt, col], i) => {
        const o = kf(t, [[a - 0.05, 0], [a + 0.25, 1], [b - 0.25, 1], [b - 0.05, 0]]);
        return o > 0 ? (
          <div key={i} style={{ position: "absolute", top: 232, left: 60, width: 960, textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: 40, letterSpacing: 3, color: col, opacity: o, background: "rgba(5,10,31,0.8)", padding: "10px 0", borderRadius: 16 }}>
            {txt}
          </div>
        ) : null;
      })}
      <div style={{ position: "absolute", top: 310, width: "100%", textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: 26, letterSpacing: 3, color: "rgba(238,244,255,0.6)", opacity: titleOut }}>
        THOUGHT EXPERIMENT · BULGES EXAGGERATED · NOT TO SCALE
      </div>

      {/* ---------- hook title ---------- */}
      <div style={{ position: "absolute", top: 236, width: "100%", textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: 62, lineHeight: 1.12, color: "#fff", opacity: 1 - titleOut, textShadow: "0 6px 30px rgba(0,0,0,0.95)" }}>
        THE MOON IS GONE.
        <br />
        <span style={{ color: GOLD, fontSize: 54 }}>WHY IS THE SEA STILL RISING?</span>
      </div>
      <div style={{ position: "absolute", left: 360, top: 1240, fontFamily: FONT, fontWeight: 700, fontSize: 34, letterSpacing: 3, color: "#bff3ee", opacity: kf(t, [[T_RISING - 0.2, 0], [T_RISING, 1], [METER.end, 1], [METER.end + 0.3, 0]]) }}>
        WATER STILL RISING ↑
      </div>

      <SeriesTag name="What If" n={9} accent={GOLD} until={HOOK.end} />
      <Captions lines={timeline.lines} top={1440} accent={GOLD} />
      <SeriesOutro name="What If" next={10} accent={GOLD} />
    </AbsoluteFill>
  );
};
