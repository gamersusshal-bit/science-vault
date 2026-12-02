import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, Line } from "../../primitives/Captions";
import { SeriesTag } from "../../primitives/SeriesTag";
import { SeriesOutro } from "../../primitives/SeriesOutro";
import { FONT, useFonts } from "../../primitives/useFonts";
import timelineJson from "../../../videos/phone-tilt/timeline.json";

const timeline = timelineJson as { duration: number; lines: Line[] };
const line = (id: string) => timeline.lines.find((l) => l.id === id)!;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z']/g, "");
const wordStart = (id: string, w: string) => line(id).words.find((x) => norm(x.text).startsWith(w))!.start;

// palette: graphite lab, electric lime, magenta charge, warm white
const LIME = "#c6ff3d";
const MAG = "#ff3d8b";
const INK = "#f4f1ea";
const STEEL = "#8a93a6";
const BG1 = "#101217";
const BG2 = "#1b1f29";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.inOut(Easing.cubic);

const HOOK = line("hook");
const METER = line("meter");
const BREAK = line("break");
const SAG = line("sag");
const TRICK = line("trick");
const CLIMAX = line("climax");
const PAYOFF = line("payoff");
const T_SIDE = wordStart("hook", "sideways");
const T_HOW = wordStart("hook", "how");
const T_GAUGE = wordStart("meter", "gauge");
const T_ONE = wordStart("meter", "one");
const T_DROP = wordStart("break", "drop");
const T_ZERO = wordStart("break", "zero");
const T_TELL = wordStart("break", "tell");
const T_SPECK = wordStart("sag", "speck");
const T_SPRINGS = wordStart("sag", "springs");
const T_SAGGING = wordStart("sag", "sagging");
const T_FINGERS = wordStart("sag", "fingers");
const T_CLOSER = wordStart("trick", "closer");
const T_CHARGE = wordStart("trick", "charge");
const T_MEASURES = wordStart("trick", "measures");
const T_TURN = wordStart("climax", "turn");
const T_SWINGS = wordStart("climax", "swings");
const T_ROTATES = wordStart("climax", "rotates");
const T_FEELS = wordStart("payoff", "feels");

const kf = (t: number, pts: [number, number][], e = ease) => {
  const xs: number[] = [];
  const ys: number[] = [];
  pts.forEach(([x, y]) => {
    xs.push(xs.length ? Math.max(x, xs[xs.length - 1] + 0.001) : x);
    ys.push(y);
  });
  return interpolate(t, xs, ys, { ...clamp, easing: e });
};
const rnd = (i: number) => {
  const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};
const rad = (d: number) => (d * Math.PI) / 180;

// phone body, local coordinates (portrait)
const PW = 300;
const PH = 600;
const SW = 270; // screen
const SH = 540;
const CHIP = { x: 60, y: 170 }; // accelerometer position on the board

const Label: React.FC<{ x: number; y: number; o: number; color?: string; size?: number; bg?: string; children: React.ReactNode }> = ({
  x,
  y,
  o,
  color = INK,
  size = 40,
  bg,
  children,
}) =>
  o <= 0.01 ? null : (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        transform: "translate(-50%, -50%)",
        opacity: o,
        fontFamily: FONT,
        fontWeight: 700,
        fontSize: size,
        letterSpacing: 3,
        color,
        whiteSpace: "nowrap",
        background: bg,
        padding: bg ? "8px 22px" : undefined,
        borderRadius: 14,
        textShadow: bg ? undefined : "0 3px 14px rgba(0,0,0,0.95)",
      }}
    >
      {children}
    </div>
  );

/** an invented photo: mountains at sunset, 16:9 */
const Photo: React.FC<{ w: number }> = ({ w }) => {
  const h = (w * 9) / 16;
  return (
    <g>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} fill="#ff9e5e" />
      <rect x={-w / 2} y={-h / 2} width={w} height={h * 0.5} fill="#ffcf73" />
      <circle cx={w * 0.18} cy={-h * 0.05} r={h * 0.16} fill="#fff3c4" />
      <path d={`M ${-w / 2} ${h / 2} L ${-w * 0.28} ${-h * 0.08} L ${-w * 0.08} ${h * 0.2} L ${w * 0.12} ${-h * 0.18} L ${w / 2} ${h * 0.3} L ${w / 2} ${h / 2} Z`} fill="#5b3a6e" />
      <path d={`M ${-w / 2} ${h / 2} L ${-w * 0.1} ${h * 0.18} L ${w * 0.2} ${h * 0.36} L ${w / 2} ${h * 0.2} L ${w / 2} ${h / 2} Z`} fill="#2e2147" />
    </g>
  );
};

export const PhoneTilt: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  // ---------- phone pose ----------
  const pa =
    kf(t, [
      [T_SIDE - 0.05, 0],
      [T_SIDE + 0.45, 90],
      [METER.start, 90],
      [METER.start + 0.6, 0],
      [T_TURN, 0],
      [T_TURN + 0.8, 90],
    ]) +
    kf(t, [
      [PAYOFF.start, 0],
      [PAYOFF.start + 0.3, 1],
    ]) *
      10 *
      Math.sin((t - PAYOFF.start) * 2.6) +
    // tumble while falling
    kf(t, [
      [T_DROP, 0],
      [T_DROP + 0.3, 1],
      [BREAK.end - 0.25, 1],
      [BREAK.end, 0],
    ]) *
      7 *
      Math.sin((t - T_DROP) * 5);
  // screen content angle relative to the phone
  const ca = kf(t, [
    [T_HOW, 0],
    [T_HOW + 0.4, -90],
    [METER.start, -90],
    [METER.start + 0.6, 0],
    [T_ROTATES - 0.05, 0],
    [T_ROTATES + 0.35, -90],
  ]);
  const px = 540;
  const py = kf(t, [
    [METER.start, 640],
    [METER.start + 0.7, 520],
    [SAG.start - 0.2, 520],
    [SAG.start + 0.6, 470],
    [CLIMAX.start - 0.6, 470],
    [CLIMAX.start, 540],
  ]);
  const ps = kf(t, [
    [METER.start, 1.12],
    [METER.start + 0.7, 0.78],
    [SAG.start - 0.2, 0.78],
    [SAG.start + 0.6, 0.52],
    [CLIMAX.start - 0.6, 0.52],
    [CLIMAX.start, 0.82],
  ]);
  const landing = Math.exp(-Math.max(0, t - BREAK.end) * 7) * (t >= BREAK.end ? 1 : 0);
  const fallY = kf(t, [
    [T_DROP, 0],
    [T_DROP + 0.35, 40],
    [BREAK.end - 0.2, 40],
    [BREAK.end, 0],
  ]);
  const shake = 14 * landing * Math.sin(frame * 2.1);
  const hookPop = 1 + 0.06 * Math.exp(-Math.max(0, t - T_SIDE) * 4) * (t >= T_SIDE ? 1 : 0);

  // ---------- acceleration reading ----------
  const falling = kf(t, [
    [T_DROP + 0.15, 0],
    [T_DROP + 0.5, 1],
    [BREAK.end - 0.15, 1],
    [BREAK.end, 0],
  ]);
  const gRead = 1 - falling + 0.35 * landing * Math.abs(Math.sin(frame * 0.9)) + (falling > 0.5 ? 0.02 * rnd(frame) : 0);
  const sagIn = kf(t, [
    [SAG.start - 0.1, 1],
    [SAG.start + 0.2, 0.15],
    [T_SAGGING, 0.15],
    [T_SAGGING + 0.6, 1],
  ], Easing.out(Easing.back(2.2)));
  const tremor = 1.6 * Math.sin(t * 7.3) + 1.1 * Math.sin(t * 11.7);
  const S = (13 * sagIn + tremor * (t > SAG.start ? 1 : 0)) * (1 - falling); // sag, px in chip frame

  // ---------- inset (chip close-up) ----------
  const insetO = kf(t, [
    [T_GAUGE - 0.3, 0],
    [T_GAUGE + 0.3, 1],
  ]);
  const ix = 540;
  const iy = kf(t, [
    [SAG.start - 0.2, 1170],
    [SAG.start + 0.6, 1010],
    [CLIMAX.start - 0.6, 1010],
    [CLIMAX.start, 1160],
  ]);
  const is = kf(t, [
    [T_GAUGE - 0.3, 0.3],
    [T_GAUGE + 0.3, 0.95],
    [SAG.start - 0.2, 0.95],
    [SAG.start + 0.6, 1.3],
    [CLIMAX.start - 0.6, 1.42],
    [CLIMAX.start, 0.95],
  ]);
  const ox = S * Math.sin(rad(pa));
  const oy = S * Math.cos(rad(pa));
  const chargeO = kf(t, [
    [T_CLOSER - 0.1, 0],
    [T_CLOSER + 0.3, 1],
  ]);

  // chip position in world
  const cwx = px + ps * (CHIP.x * Math.cos(rad(pa)) - CHIP.y * Math.sin(rad(pa)));
  const cwy = py + fallY + ps * (CHIP.x * Math.sin(rad(pa)) + CHIP.y * Math.cos(rad(pa)));
  const xray = kf(t, [
    [METER.start, 0],
    [METER.start + 0.5, 1],
    [CLIMAX.start - 0.3, 1],
    [CLIMAX.start + 0.2, 0],
  ]);

  // ---------- chip drawing (chip frame, centred) ----------
  const FR = 190; // frame half size
  const M = 62; // proof mass half size
  const fingerYs = [-40, 0, 40];
  const gapBars: React.ReactNode[] = [];
  const chargeDots: React.ReactNode[] = [];
  const chipFingers = () => {
    const els: React.ReactNode[] = [];
    // horizontal fingers on left/right sides sense up/down (chip y); vertical fingers on top/bottom sense chip x
    [-1, 1].forEach((side) => {
      fingerYs.forEach((fy, k) => {
        // moving finger (on the mass)
        const x0 = side < 0 ? -M - 92 + ox : M + ox;
        els.push(<rect key={`mh${side}${k}`} x={x0} y={fy - 5 + oy} width={92} height={10} rx={4} fill={LIME} />);
        // fixed fingers above and below
        [-1, 1].forEach((ud) => {
          const yF = fy + ud * 26;
          const xF = side < 0 ? -FR : M + 26;
          els.push(<rect key={`fh${side}${k}${ud}`} x={xF} y={yF - 4} width={FR - M - 26} height={8} rx={3} fill={STEEL} />);
          const gap = Math.abs(yF - (fy + oy)) - 9;
          const n = Math.max(1, Math.round(34 / Math.max(3, gap)));
          for (let d = 0; d < n; d++) {
            const xx = (side < 0 ? -FR + 20 : M + 40) + (d * (FR - M - 70)) / Math.max(1, n - 1 || 1);
            chargeDots.push(<circle key={`ch${side}${k}${ud}${d}`} cx={(n === 1 ? (side < 0 ? -FR + 60 : M + 80) : xx) + 5 * Math.sin(t * 6 + d + k)} cy={(yF + fy + oy) / 2} r={4.5} fill={MAG} />);
          }
          gapBars.push(
            <rect key={`g${side}${k}${ud}`} x={side < 0 ? -FR : M + 26} y={Math.min(yF, fy + oy)} width={FR - M - 26} height={Math.abs(yF - fy - oy)} fill={MAG} opacity={0.08 + 0.5 * Math.max(0, (17 - gap) / 17)} />,
          );
        });
      });
    });
    [-1, 1].forEach((side) => {
      fingerYs.forEach((fx, k) => {
        const y0 = side < 0 ? -M - 92 + oy : M + oy;
        els.push(<rect key={`mv${side}${k}`} x={fx - 5 + ox} y={y0} width={10} height={92} rx={4} fill={LIME} />);
        [-1, 1].forEach((lr) => {
          const xF = fx + lr * 26;
          const yF = side < 0 ? -FR : M + 26;
          els.push(<rect key={`fv${side}${k}${lr}`} x={xF - 4} y={yF} width={8} height={FR - M - 26} rx={3} fill={STEEL} />);
          const gap = Math.abs(xF - (fx + ox)) - 9;
          const n = Math.max(1, Math.round(34 / Math.max(3, gap)));
          for (let d = 0; d < n; d++) {
            const yy = (side < 0 ? -FR + 20 : M + 40) + (d * (FR - M - 70)) / Math.max(1, n - 1 || 1);
            chargeDots.push(<circle key={`cv${side}${k}${lr}${d}`} cx={(xF + fx + ox) / 2} cy={(n === 1 ? (side < 0 ? -FR + 60 : M + 80) : yy) + 5 * Math.sin(t * 6 + d + k)} r={4.5} fill={MAG} />);
          }
          gapBars.push(
            <rect key={`gv${side}${k}${lr}`} x={Math.min(xF, fx + ox)} y={side < 0 ? -FR : M + 26} width={Math.abs(xF - fx - ox)} height={FR - M - 26} fill={MAG} opacity={0.08 + 0.5 * Math.max(0, (17 - gap) / 17)} />,
          );
        });
      });
    });
    return els;
  };
  const fingers = chipFingers();
  const spring = (cx: number, cy: number, ax: number, ay: number, k: number) => {
    const pts: string[] = [];
    const n = 8;
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      const x = ax + (cx - ax) * u;
      const y = ay + (cy - ay) * u;
      const nx = -(cy - ay);
      const ny = cx - ax;
      const L = Math.hypot(nx, ny) || 1;
      const amp = i === 0 || i === n ? 0 : (i % 2 ? 9 : -9);
      pts.push(`${x + (nx / L) * amp},${y + (ny / L) * amp}`);
    }
    return <polyline key={k} points={pts.join(" ")} fill="none" stroke={INK} strokeWidth={4} />;
  };

  // ---------- background streaks while falling ----------
  const streaks = Array.from({ length: 28 }, (_, i) => {
    const x = 40 + rnd(i) * 1000;
    const len = 120 + 200 * rnd(i + 4);
    const y = 1900 - (((t - T_DROP) * (1800 + 900 * rnd(i + 9)) + rnd(i + 2) * 1900) % 2200);
    return <rect key={i} x={x} y={y} width={4} height={len} rx={2} fill={INK} opacity={0.18 * falling} />;
  });
  const grid = Array.from({ length: 20 }, (_, i) => (
    <g key={i}>
      <line x1={i * 60} y1={0} x2={i * 60} y2={1920} stroke="#ffffff" strokeOpacity={0.035} />
      <line x1={0} y1={i * 100} x2={1080} y2={i * 100} stroke="#ffffff" strokeOpacity={0.035} />
    </g>
  ));

  const gaugeO = kf(t, [
    [HOOK.end - 0.1, 0],
    [HOOK.end + 0.25, 1],
  ]);
  const gaugeFill = Math.max(0, Math.min(1.25, gRead)) / 1.25;
  const zeroFlash = t >= T_ZERO && t < BREAK.end ? 0.5 + 0.5 * Math.sin(t * 18) : 0;

  return (
    <AbsoluteFill style={{ background: `linear-gradient(180deg, ${BG1} 0%, ${BG2} 60%, #12151c 100%)`, overflow: "hidden" }}>
      <Audio src={staticFile("phone-tilt/narration.wav")} />
      <Audio src={staticFile("phone-tilt/bed.wav")} volume={0.6} />
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        {grid}
        {streaks}
        {/* world-down arrow, always pointing at the floor */}
        <g opacity={0.5 * (1 - falling)}>
          <line x1={960} y1={420} x2={960} y2={760} stroke={INK} strokeWidth={4} strokeDasharray="12 10" />
          <polygon points="944,760 976,760 960,792" fill={INK} />
        </g>
        {/* floor */}
        <rect x={0} y={1395} width={1080} height={6} fill={LIME} opacity={0.25} />

        {/* callout from chip to inset */}
        {insetO > 0.01 && (
          <g opacity={insetO * 0.5}>
            <line x1={cwx} y1={cwy} x2={ix - 200 * is} y2={iy - 200 * is} stroke={LIME} strokeWidth={3} strokeDasharray="8 8" />
            <line x1={cwx} y1={cwy} x2={ix + 200 * is} y2={iy - 200 * is} stroke={LIME} strokeWidth={3} strokeDasharray="8 8" />
          </g>
        )}

        {/* ---------- the phone ---------- */}
        <g transform={`translate(${px + shake} ${py + fallY}) rotate(${pa}) scale(${ps * hookPop})`}>
          <rect x={-PW / 2 - 6} y={-PH / 2 - 6} width={PW + 12} height={PH + 12} rx={52} fill="#05060a" />
          <rect x={-PW / 2} y={-PH / 2} width={PW} height={PH} rx={46} fill="#2a2f3b" stroke="#596173" strokeWidth={4} />
          <rect x={-SW / 2} y={-SH / 2} width={SW} height={SH} rx={30} fill="#0b0d12" />
          <defs>
            <clipPath id="scr">
              <rect x={-SW / 2} y={-SH / 2} width={SW} height={SH} rx={30} />
            </clipPath>
          </defs>
          <g clipPath="url(#scr)" opacity={1 - 0.75 * xray}>
            <g transform={`rotate(${ca})`}>
              <Photo w={SW + (SH - 60 - SW) * (-ca / 90)} />
            </g>
          </g>
          {/* x-ray board */}
          <g opacity={xray}>
            <rect x={-SW / 2 + 20} y={-SH / 2 + 40} width={SW - 40} height={SH - 80} rx={18} fill="#16351f" opacity={0.85} />
            {[0, 1, 2, 3, 4].map((i) => (
              <line key={i} x1={-100} y1={-200 + i * 70} x2={100} y2={-170 + i * 70} stroke="#3e7a4a" strokeWidth={4} />
            ))}
            <rect x={-80} y={-150} width={110} height={110} rx={10} fill="#202020" />
          </g>
          <g opacity={insetO}>
            <rect x={CHIP.x - 24} y={CHIP.y - 24} width={48} height={48} rx={6} fill="#111" stroke={LIME} strokeWidth={4} />
            <rect x={CHIP.x - 30} y={CHIP.y - 30} width={60} height={60} rx={8} fill="none" stroke={LIME} strokeWidth={3} opacity={0.4 + 0.4 * Math.sin(t * 6)} />
          </g>
        </g>

        {/* ---------- inset: the accelerometer, hugely enlarged ---------- */}
        {insetO > 0.01 && (
          <g opacity={insetO} transform={`translate(${ix} ${iy}) scale(${is}) rotate(${pa})`}>
            <rect x={-FR - 14} y={-FR - 14} width={2 * FR + 28} height={2 * FR + 28} rx={22} fill="#0a0c10" stroke={LIME} strokeWidth={4} />
            <g opacity={chargeO}>{gapBars}</g>
            {fingers}
            {/* springs at the corners */}
            {[
              [-1, -1],
              [1, -1],
              [-1, 1],
              [1, 1],
            ].map(([sx, sy], k) => spring(sx * M + ox, sy * M + oy, sx * (FR - 4), sy * (FR - 4), k))}
            {[
              [-1, -1],
              [1, -1],
              [-1, 1],
              [1, 1],
            ].map(([sx, sy], k) => (
              <rect key={`a${k}`} x={sx * (FR - 4) - 12} y={sy * (FR - 4) - 12} width={24} height={24} fill={STEEL} />
            ))}
            {/* proof mass */}
            <rect x={-M + ox} y={-M + oy} width={2 * M} height={2 * M} rx={10} fill={LIME} />
            <rect x={-M + ox + 14} y={-M + oy + 14} width={2 * M - 28} height={2 * M - 28} rx={6} fill="#a5d82d" />
            <g opacity={chargeO}>{chargeDots}</g>
          </g>
        )}
        {/* gravity arrow on the mass (world down) */}
        <g opacity={kf(t, [[T_SAGGING - 0.1, 0], [T_SAGGING + 0.3, 1], [TRICK.start, 1], [TRICK.start + 0.4, 0]])}>
          <line x1={ix} y1={iy - 10} x2={ix} y2={iy + 120} stroke={INK} strokeWidth={8} />
          <polygon points={`${ix - 20},${iy + 120} ${ix + 20},${iy + 120} ${ix},${iy + 152}`} fill={INK} />
        </g>
      </svg>

      {/* ---------- HUD gauge ---------- */}
      {gaugeO > 0.01 && (
        <div style={{ position: "absolute", left: 140, top: 168, width: 800, height: 120, opacity: gaugeO, fontFamily: FONT }}>
          <div style={{ position: "absolute", left: 0, top: 0, width: 800, height: 120, borderRadius: 24, background: "rgba(10,12,16,0.92)", border: `3px solid ${falling > 0.5 ? MAG : LIME}` }} />
          <div style={{ position: "absolute", left: 28, top: 20, fontSize: 34, fontWeight: 700, letterSpacing: 4, color: STEEL }}>GAUGE</div>
          <div style={{ position: "absolute", left: 28, top: 58, fontSize: 48, fontWeight: 700, color: falling > 0.5 ? MAG : LIME, opacity: falling > 0.5 ? 0.6 + 0.4 * zeroFlash : 1 }}>
            {gRead.toFixed(2)} g
          </div>
          <div style={{ position: "absolute", left: 250, top: 50, width: 520, height: 26, borderRadius: 13, background: "#262b36" }} />
          <div style={{ position: "absolute", left: 250, top: 50, width: 520 * gaugeFill, height: 26, borderRadius: 13, background: falling > 0.5 ? MAG : LIME }} />
          <div style={{ position: "absolute", left: 250 + 520 / 1.25 - 3, top: 38, width: 6, height: 50, background: INK }} />
          <div style={{ position: "absolute", left: 250 + 520 / 1.25 - 40, top: 86, width: 80, textAlign: "center", fontSize: 30, fontWeight: 700, color: INK }}>1 g</div>
          <div style={{ position: "absolute", left: 238, top: 86, fontSize: 30, fontWeight: 700, color: STEEL }}>0</div>
        </div>
      )}

      {/* ---------- labels ---------- */}
      <Label x={820} y={335} o={kf(t, [[METER.start + 0.4, 0], [METER.start + 0.8, 1], [CLIMAX.start - 0.3, 1], [CLIMAX.start, 0]])} color={STEEL} size={34}>
        SIMPLIFIED MODEL
      </Label>
      <Label x={540} y={865} o={kf(t, [[T_GAUGE, 0], [T_GAUGE + 0.3, 1], [BREAK.start, 1], [BREAK.start + 0.3, 0]])} color={LIME} size={36}>
        INSIDE THE PHONE, ENLARGED
      </Label>
      <Label x={250} y={335} o={kf(t, [[T_DROP + 0.2, 0], [T_DROP + 0.5, 1], [BREAK.end - 0.2, 1], [BREAK.end, 0]])} color="#1a0a12" bg={MAG} size={44}>
        FREE FALL
      </Label>
      <Label x={540} y={895} o={kf(t, [[T_TELL - 0.3, 0], [T_TELL, 1], [BREAK.end - 0.1, 1], [BREAK.end + 0.2, 0]])} color={MAG} size={46}>
        WHICH WAY IS DOWN?
      </Label>
      <Label x={540} y={1335} o={kf(t, [[T_SPECK, 0], [T_SPECK + 0.3, 1], [T_SAGGING - 0.3, 1], [T_SAGGING, 0]])} color="#101217" bg={LIME} size={38}>
        SILICON WEIGHT
      </Label>
      <Label x={300} y={690} o={kf(t, [[T_SPRINGS, 0], [T_SPRINGS + 0.3, 1], [TRICK.start, 1], [TRICK.start + 0.3, 0]])} color={INK} size={36}>
        SPRINGS
      </Label>
      <Label x={780} y={690} o={kf(t, [[T_FINGERS - 0.2, 0], [T_FINGERS + 0.2, 1], [TRICK.start, 1], [TRICK.start + 0.3, 0]])} color={STEEL} size={36}>
        FINGERS
      </Label>
      <Label x={540} y={1335} o={kf(t, [[T_SAGGING, 0], [T_SAGGING + 0.3, 1], [TRICK.start, 1], [TRICK.start + 0.3, 0]])} color="#101217" bg={INK} size={38}>
        GRAVITY SAGS IT
      </Label>
      <Label x={540} y={690} o={kf(t, [[T_CLOSER, 0], [T_CLOSER + 0.3, 1], [CLIMAX.start - 0.3, 1], [CLIMAX.start, 0]])} color="#1a0a12" bg={MAG} size={42}>
        CLOSER GAP = MORE CHARGE
      </Label>
      <Label x={540} y={1335} o={kf(t, [[T_MEASURES, 0], [T_MEASURES + 0.3, 1], [CLIMAX.start - 0.3, 1], [CLIMAX.start, 0]])} color="#101217" bg={LIME} size={42}>
        CHIP READS: DOWN ↓
      </Label>
      <Label x={540} y={900} o={kf(t, [[T_SWINGS, 0], [T_SWINGS + 0.3, 1], [PAYOFF.start - 0.2, 1], [PAYOFF.start, 0]])} color={MAG} size={42}>
        THE SAG SWINGS SIDEWAYS
      </Label>
      <Label x={540} y={345} o={kf(t, [[T_ROTATES, 0], [T_ROTATES + 0.3, 1], [PAYOFF.start - 0.2, 1], [PAYOFF.start, 0]])} color="#101217" bg={LIME} size={42}>
        SCREEN ROTATES
      </Label>
      <Label x={540} y={900} o={kf(t, [[T_FEELS - 0.3, 0], [T_FEELS, 1]])} color="#101217" bg={LIME} size={46}>
        IT FEELS DOWN
      </Label>

      <SeriesTag name="How It Works" n={12} accent={LIME} until={HOOK.end} />
      <Captions lines={timeline.lines} top={1440} accent={LIME} />
      <SeriesOutro name="How It Works" next={13} accent={LIME} />
    </AbsoluteFill>
  );
};
