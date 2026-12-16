import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, interpolateColors, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, Line } from "../../primitives/Captions";
import { SeriesTag } from "../../primitives/SeriesTag";
import { SeriesOutro } from "../../primitives/SeriesOutro";
import { FONT, useFonts } from "../../primitives/useFonts";
import timelineJson from "../../../videos/face-dark/timeline.json";

const timeline = timelineJson as { duration: number; lines: Line[] };
const line = (id: string) => timeline.lines.find((l) => l.id === id)!;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9']/g, "");
const wordStart = (id: string, w: string, nth = 0) => line(id).words.filter((x) => norm(x.text).startsWith(w))[nth].start;

// palette: midnight bedroom, infrared magenta (illustrative), violet depth, unlock mint
const IR = "#ff3d7f";
const VIOLET = "#7a5cff";
const MINT = "#3dffb5";
const CREAM = "#fff1f5";
const LOCKRED = "#ff4b4b";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.inOut(Easing.cubic);
const win = (t: number, a: number, b: number, c: number, d: number) => interpolate(t, [a, b, c, d], [0, 1, 1, 0], clamp);
const rnd = (i: number) => {
  const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

const HOOK = line("hook");
const METER = line("meter");
const DOTS = line("dots");
const PHOTO = line("photo");
const TWIST = line("twist");
const CLIMAX = line("climax");
const PAYOFF = line("payoff");
const T_OFF = wordStart("hook", "off");
const T_HOW = wordStart("hook", "how");
const T_PHONE = wordStart("hook", "phone");
const T_MAP = wordStart("meter", "map");
const T_FIRES = wordStart("dots", "fires");
const T_INFRA = wordStart("dots", "infrared");
const T_HOLD = wordStart("photo", "hold");
const T_FLAT = wordStart("photo", "flat");
const T_LOCKED = wordStart("photo", "locked");
const T_DEPTH = wordStart("twist", "depth");
const T_WHERE = wordStart("twist", "where");
const T_3D = wordStart("climax", "3d");
const T_MATCH = wordStart("climax", "match");
const T_UNLOCK = wordStart("climax", "unlocked");
const T_NEVER = wordStart("payoff", "never");
const T_MEASURED = wordStart("payoff", "measured");
const END = timeline.duration;

// ---------- world geometry ----------
const FX = 540;
const FY = 800;
const RX = 225;
const RY = 290;
const PX = 800; // phone centre
const PY = 1145;
const PW = 165;
const PH = 285;
const EMIT = { x: PX, y: PY - PH / 2 + 22 };

// face depth field (normalised coords, nx,ny in -1..1): dome + nose + brow, minus eye sockets
const depth = (nx: number, ny: number) => {
  const r2 = nx * nx + ny * ny;
  const dome = Math.sqrt(Math.max(0, 1 - r2)) * 0.62;
  const nose = 0.5 * Math.exp(-(nx * nx) / 0.012 - ((ny - 0.08) * (ny - 0.08)) / 0.06);
  const brow = 0.08 * Math.exp(-((ny + 0.28) * (ny + 0.28)) / 0.01) * (Math.abs(nx) < 0.6 ? 1 : 0);
  const eyes = 0.14 * Math.exp(-((Math.abs(nx) - 0.36) ** 2) / 0.015 - ((ny + 0.14) * (ny + 0.14)) / 0.008);
  const lips = 0.08 * Math.exp(-(nx * nx) / 0.04 - ((ny - 0.47) * (ny - 0.47)) / 0.005);
  return dome + nose + brow - eyes + lips;
};

type P = { nx: number; ny: number; z: number; i: number; c: number; r: number };
const COLS = 21;
const ROWS = 27;
const GRID: (P | null)[][] = [];
const PTS: P[] = [];
for (let r = 0; r < ROWS; r++) {
  const row: (P | null)[] = [];
  for (let c = 0; c < COLS; c++) {
    const nx = -1 + (2 * c) / (COLS - 1);
    const ny = -1 + (2 * r) / (ROWS - 1);
    if (nx * nx + ny * ny > 0.94) {
      row.push(null);
      continue;
    }
    const p = { nx, ny, z: depth(nx, ny), i: PTS.length, c, r };
    PTS.push(p);
    row.push(p);
  }
  GRID.push(row);
}

const Label: React.FC<{ x: number; y: number; color: string; opacity: number; size?: number; children: React.ReactNode }> = ({
  x, y, color, opacity, size = 46, children,
}) => (
  <div
    style={{
      position: "absolute", left: x, top: y, transform: "translate(-50%, -50%)", fontFamily: FONT, fontWeight: 700, fontSize: size,
      letterSpacing: 3, color, opacity, whiteSpace: "nowrap", padding: "8px 24px", borderRadius: 14,
      background: "rgba(10,6,20,0.85)", border: `2px solid ${color}99`, textShadow: "0 2px 10px rgba(0,0,0,0.9)",
    }}
  >
    {children}
  </div>
);

// stylised face (front), drawn in face-local coordinates centred at 0,0
const Face: React.FC<{ skin: string; line: string; hair: string; eyeOpen: number }> = ({ skin, line: ln, hair, eyeOpen }) => (
  <g>
    <rect x={-70} y={RY - 40} width={140} height={160} fill={skin} />
    <ellipse cx={-RX + 4} cy={10} rx={34} ry={60} fill={skin} />
    <ellipse cx={RX - 4} cy={10} rx={34} ry={60} fill={skin} />
    <ellipse cx={0} cy={0} rx={RX} ry={RY} fill={skin} />
    <path d={`M ${-RX - 10} -40 Q ${-RX - 10} ${-RY - 70} 0 ${-RY - 50} Q ${RX + 10} ${-RY - 70} ${RX + 10} -40 Q ${RX - 30} ${-RY + 60} 0 ${-RY + 50} Q ${-RX + 30} ${-RY + 60} ${-RX - 10} -40 Z`} fill={hair} />
    {[-1, 1].map((s) => (
      <g key={s}>
        <path d={`M ${s * 130 - 46} -95 Q ${s * 130} -118 ${s * 130 + 46} -95`} stroke={ln} strokeWidth={9} fill="none" strokeLinecap="round" />
        <ellipse cx={s * 82} cy={-40} rx={34} ry={3 + 16 * eyeOpen} fill={ln} opacity={0.9} />
      </g>
    ))}
    <path d="M 0 -20 L -24 70 Q 0 84 24 70" stroke={ln} strokeWidth={7} fill="none" strokeLinecap="round" />
    <path d="M -62 140 Q 0 172 62 140" stroke={ln} strokeWidth={9} fill="none" strokeLinecap="round" />
  </g>
);

export const FaceDark: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  // ---------- camera ----------
  const camT = [0, HOOK.end, METER.end, DOTS.end, PHOTO.start + 0.4, PHOTO.end, TWIST.start + 0.5, TWIST.end, T_MATCH, CLIMAX.end, PAYOFF.start + 0.8, END];
  const camX = [580, 580, 560, 560, 580, 580, 560, 560, 560, 580, 580, 580];
  const camY = [960, 960, 950, 950, 960, 960, 950, 950, 955, 960, 960, 960];
  const camZ = [1.0, 1.0, 1.1, 1.1, 1.02, 1.03, 1.12, 1.13, 1.08, 1.04, 1.0, 1.0];
  const cx = interpolate(t, camT, camX, { ...clamp, easing: ease });
  const cy = interpolate(t, camT, camY, { ...clamp, easing: ease });
  const z = interpolate(t, camT, camZ, { ...clamp, easing: ease });
  const hitAmp = t >= T_LOCKED ? 9 * Math.exp(-(t - T_LOCKED) * 5) : 0;
  const shx = Math.sin(frame * 2.3) * hitAmp;
  const shy = Math.cos(frame * 1.9) * hitAmp * 0.5;
  const cam = `translate(${540 + shx} ${960 + shy}) scale(${z}) translate(${-cx} ${-cy})`;

  // ---------- lamp: on at frame 0, clicks off on "off", back on at "measured" (loop) ----------
  const lamp = Math.max(interpolate(t, [T_OFF - 0.05, T_OFF + 0.1], [1, 0], clamp), interpolate(t, [T_MEASURED, T_MEASURED + 0.4], [0, 1], clamp));
  const room = interpolateColors(lamp, [0, 1], ["#06040c", "#2c1d2c"]);
  const screenOn = interpolate(t, [T_PHONE - 0.3, T_PHONE], [0, 1], clamp) * interpolate(t, [T_MEASURED + 0.2, T_MEASURED + 0.7], [1, 0], clamp);

  // ---------- infrared view + dots ----------
  const irView = win(t, T_FIRES - 0.1, T_FIRES + 0.5, CLIMAX.end, PAYOFF.start + 0.5) * (1 - win(t, T_HOLD - 0.2, T_HOLD + 0.3, PHOTO.end, TWIST.start + 0.4));
  const beam = win(t, T_FIRES - 0.1, T_FIRES + 0.3, T_MATCH, T_MATCH + 0.3);
  const fireK = interpolate(t, [T_FIRES, T_INFRA + 0.3], [0, 1], clamp);
  // meter: the map fills forehead to chin; part during "dots", the rest during the twist, full on "3D"
  const mapK = Math.max(
    interpolate(t, [T_MAP, T_MAP + 0.8], [0, 0.12], clamp),
    interpolate(t, [T_FIRES, DOTS.end], [0.12, 0.58], clamp),
    interpolate(t, [T_WHERE, T_3D], [0.58, 1], clamp),
  );
  const dotsOn = interpolate(t, [T_FIRES, T_FIRES + 0.3], [0, 1], clamp) * interpolate(t, [PAYOFF.start + 0.2, T_MEASURED], [1, 0], clamp);
  const shiftK = interpolate(t, [T_WHERE, T_WHERE + 1.0], [0, 1], { ...clamp, easing: ease });
  const meshK = interpolate(t, [T_3D - 0.4, T_3D + 0.4], [0, 1], clamp) * interpolate(t, [PAYOFF.start + 0.2, T_MEASURED], [1, 0], clamp);
  const yaw = meshK * Math.sin((t - T_3D) * 1.6) * 0.55;
  const unlocked = interpolate(t, [T_UNLOCK - 0.05, T_UNLOCK + 0.15], [0, 1], clamp);
  const matchOn = win(t, T_MATCH - 0.05, T_MATCH + 0.15, PAYOFF.start, PAYOFF.start + 0.4);

  // ---------- photo (break it) ----------
  const photoIn = interpolate(t, [T_HOLD - 0.2, T_HOLD + 0.35], [0, 1], { ...clamp, easing: Easing.out(Easing.back(1.2)) });
  const photoOut = interpolate(t, [TWIST.start - 0.1, TWIST.start + 0.45], [0, 1], { ...clamp, easing: Easing.in(Easing.cubic) });
  const photoY = 1500 - photoIn * 700 - photoOut * 1100;
  const photoOn = photoIn > 0.01 && photoOut < 0.99;
  const flatDots = interpolate(t, [T_FLAT - 0.4, T_FLAT + 0.2], [0, 1], clamp);
  const locked = win(t, T_LOCKED - 0.05, T_LOCKED + 0.1, TWIST.start, TWIST.start + 0.4);

  const L = (a: number, b: number) => win(t, a, a + 0.2, b - 0.2, b);

  // projected point
  const proj = (p: P, shift: number) => {
    const X = p.nx * RX;
    const Z = p.z * RX * 0.9;
    const xr = X * Math.cos(yaw) + Z * Math.sin(yaw);
    return { x: FX + xr + p.z * shift, y: FY + p.ny * RY };
  };
  const shiftPx = 62 * shiftK;
  const visible = (p: P) => (p.ny + 1) / 2 <= mapK + 0.0001;
  const depthCol = (zz: number) => interpolateColors(Math.min(1, zz / 1.1), [0, 0.5, 1], ["#5a2bd6", IR, "#ffe3ee"]);

  const skin = interpolateColors(irView, [0, 1], [interpolateColors(lamp, [0, 1], ["#140f1f", "#c99a85"]), "#4a4552"]);
  const lineCol = interpolateColors(irView, [0, 1], [interpolateColors(lamp, [0, 1], ["#0b0814", "#6b4338"]), "#1d1a22"]);
  const hair = interpolateColors(irView, [0, 1], [interpolateColors(lamp, [0, 1], ["#0d0a16", "#3a2420"]), "#2a2630"]);
  const faceO = 1 - meshK * 0.75;

  const lockCol = unlocked > 0.5 ? MINT : locked > 0.2 ? LOCKRED : CREAM;

  return (
    <AbsoluteFill style={{ background: room }}>
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <radialGradient id="lampGlow" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#ffcf8a" stopOpacity={0.55} />
            <stop offset="1" stopColor="#ffcf8a" stopOpacity={0} />
          </radialGradient>
          <radialGradient id="screenGlow" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#9fb6ff" stopOpacity={0.35} />
            <stop offset="1" stopColor="#9fb6ff" stopOpacity={0} />
          </radialGradient>
          <linearGradient id="beam" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor={IR} stopOpacity={0.45} />
            <stop offset="1" stopColor={IR} stopOpacity={0.04} />
          </linearGradient>
          <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="5" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <rect x={0} y={0} width={1080} height={1920} fill={room} />
        <g transform={cam}>
          {/* room: window, wall line, lamp */}
          <rect x={-200} y={1380} width={1500} height={800} fill={interpolateColors(lamp, [0, 1], ["#0a0712", "#3a2836"])} />
          <rect x={700} y={330} width={260} height={360} rx={10} fill={interpolateColors(lamp, [0, 1], ["#0d1030", "#4a3a58"])} stroke="#1c1830" strokeWidth={10} />
          {new Array(12).fill(0).map((_, i) => (
            <circle key={i} cx={720 + rnd(i) * 220} cy={350 + rnd(i + 30) * 320} r={2 + rnd(i + 7) * 2} fill="#dfe6ff" opacity={(1 - lamp) * (0.4 + 0.4 * Math.sin(t * 2 + i))} />
          ))}
          <circle cx={150} cy={560} r={330} fill="url(#lampGlow)" opacity={lamp} />
          <rect x={143} y={600} width={14} height={800} fill="#1a1420" />
          <path d="M 70 600 L 230 600 L 200 480 L 100 480 Z" fill={interpolateColors(lamp, [0, 1], ["#1d1626", "#ffd79c"])} />
          <ellipse cx={150} cy={1400} rx={80} ry={16} fill="#120d18" />

          {/* the face */}
          <g transform={`translate(${FX} ${FY})`} opacity={faceO}>
            <Face skin={skin} line={lineCol} hair={hair} eyeOpen={0.6 + 0.4 * Math.max(screenOn, lamp)} />
            {irView > 0.01 && (
              <ellipse cx={0} cy={0} rx={RX + 30} ry={RY + 40} fill="none" stroke={IR} strokeWidth={4} opacity={irView * 0.4} strokeDasharray="10 10" />
            )}
          </g>

          {/* infrared beam from the phone to the face */}
          {beam > 0.01 && (
            <path d={`M ${EMIT.x - 8} ${EMIT.y} L ${FX - RX - 30} ${FY - RY} L ${FX + RX + 30} ${FY - RY} L ${EMIT.x + 8} ${EMIT.y} Z`} fill="url(#beam)" opacity={beam * 0.9} />
          )}

          {/* meter rail: forehead to chin */}
          {(() => {
            const o = win(t, T_MAP - 0.2, T_MAP + 0.2, T_3D + 0.6, T_3D + 1.0) * (1 - photoIn + photoOut);
            const y0 = FY - RY;
            const y1 = FY + RY;
            const ym = y0 + (y1 - y0) * mapK;
            return (
              <g opacity={o}>
                <line x1={230} x2={230} y1={y0} y2={y1} stroke="#3b2f55" strokeWidth={10} strokeLinecap="round" />
                <line x1={230} x2={230} y1={y0} y2={ym} stroke={mapK >= 0.999 ? MINT : IR} strokeWidth={10} strokeLinecap="round" />
                <circle cx={230} cy={ym} r={18} fill={mapK >= 0.999 ? MINT : IR} filter="url(#glow)" />
                <line x1={210} x2={250} y1={y1} y2={y1} stroke={CREAM} strokeWidth={6} />
                {/* scan line across the face */}
                <line x1={FX - RX - 20} x2={FX + RX + 20} y1={ym} y2={ym} stroke={IR} strokeWidth={4} opacity={mapK < 0.999 && mapK > 0.01 ? 0.7 : 0} filter="url(#glow)" />
              </g>
            );
          })()}

          {/* dots on the real face */}
          {dotsOn > 0.01 && (
            <g opacity={dotsOn * (1 - photoIn + photoOut)}>
              {meshK > 0.01 &&
                GRID.map((row, r) =>
                  row.map((p, c) => {
                    if (!p) return null;
                    const a = proj(p, shiftPx);
                    const right = c + 1 < COLS ? GRID[r][c + 1] : null;
                    const down = r + 1 < ROWS ? GRID[r + 1][c] : null;
                    return (
                      <g key={`m${r}-${c}`}>
                        {right && (() => { const b = proj(right, shiftPx); return <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={unlocked > 0.5 ? MINT : depthCol(p.z)} strokeWidth={2.5} opacity={meshK * 0.8} />; })()}
                        {down && (() => { const b = proj(down, shiftPx); return <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={unlocked > 0.5 ? MINT : depthCol(p.z)} strokeWidth={2.5} opacity={meshK * 0.8} />; })()}
                      </g>
                    );
                  }),
                )}
              {PTS.map((p) => {
                if (!visible(p)) return null;
                const a = proj(p, shiftPx);
                const jx = (rnd(p.i) - 0.5) * 6;
                const jy = (rnd(p.i + 99) - 0.5) * 6;
                // fly-in from the emitter
                const k = Math.min(1, Math.max(0, fireK * 1.4 - rnd(p.i + 5) * 0.4));
                const x = EMIT.x + (a.x + jx - EMIT.x) * k;
                const y = EMIT.y + (a.y + jy - EMIT.y) * k;
                const col = shiftK > 0.05 ? interpolateColors(shiftK, [0, 1], [IR, depthCol(p.z)]) : IR;
                return <circle key={p.i} cx={x} cy={y} r={5.5 + p.z * 2.5 * shiftK} fill={unlocked > 0.5 ? MINT : col} opacity={k} />;
              })}
            </g>
          )}

          {/* twist: two sample beams, nose vs cheek */}
          {(() => {
            const o = win(t, T_WHERE, T_WHERE + 0.3, T_3D - 0.3, T_3D);
            if (o < 0.01) return null;
            const nose = PTS.reduce((b, p) => (Math.abs(p.nx) + Math.abs(p.ny - 0.12) < Math.abs(b.nx) + Math.abs(b.ny - 0.12) ? p : b), PTS[0]);
            const cheek = PTS.reduce((b, p) => (Math.abs(p.nx - 0.7) + Math.abs(p.ny - 0.2) < Math.abs(b.nx - 0.7) + Math.abs(b.ny - 0.2) ? p : b), PTS[0]);
            return (
              <g opacity={o} filter="url(#glow)">
                {[nose, cheek].map((p, i) => {
                  const a = proj(p, shiftPx);
                  const a0 = proj(p, 0);
                  return (
                    <g key={i}>
                      <line x1={EMIT.x} y1={EMIT.y} x2={a.x} y2={a.y} stroke={i ? VIOLET : "#ffe3ee"} strokeWidth={4} />
                      <circle cx={a0.x} cy={a0.y} r={14} fill="none" stroke={CREAM} strokeWidth={3} strokeDasharray="5 5" />
                      <line x1={a0.x} y1={a0.y} x2={a.x} y2={a.y} stroke={CREAM} strokeWidth={4} />
                      <circle cx={a.x} cy={a.y} r={16} fill={i ? VIOLET : "#ffe3ee"} />
                    </g>
                  );
                })}
              </g>
            );
          })()}

          {/* the photo: dots land in a flat, even grid */}
          {photoOn && (
            <g transform={`translate(${FX} ${photoY}) rotate(${-5 + photoOut * 20})`}>
              <rect x={-250} y={-320} width={500} height={620} rx={12} fill="#f4eee6" />
              <rect x={-220} y={-290} width={440} height={520} fill="#5d6f8a" />
              <g transform="translate(0 -20) scale(0.62)">
                <Face skin="#d7aa92" line="#5a3a30" hair="#3a2a24" eyeOpen={1} />
              </g>
              {new Array(15).fill(0).map((_, r) =>
                new Array(13).fill(0).map((__, c) => (
                  <circle key={`${r}-${c}`} cx={-198 + c * 33} cy={-268 + r * 34} r={5.5} fill={IR} opacity={flatDots * (rnd(r * 13 + c) < flatDots * 1.3 ? 1 : 0)} />
                )),
              )}
              <rect x={-220} y={-290} width={440} height={520} fill={LOCKRED} opacity={locked * 0.28} />
            </g>
          )}

          {/* the phone (generic, unbranded) */}
          <g transform={`translate(${PX + (locked > 0 ? Math.sin(frame * 3) * 10 * locked : 0)} ${PY}) rotate(-8)`}>
            <circle cx={0} cy={0} r={260} fill="url(#screenGlow)" opacity={screenOn * (1 - lamp * 0.5)} />
            <rect x={-PW / 2} y={-PH / 2} width={PW} height={PH} rx={30} fill="#0c0a12" stroke="#3a3446" strokeWidth={6} />
            <rect x={-PW / 2 + 12} y={-PH / 2 + 40} width={PW - 24} height={PH - 60} rx={18} fill={interpolateColors(screenOn, [0, 1], ["#050408", unlocked > 0.5 ? "#0f3a2e" : "#1a2148"])} />
            {[-26, -8, 8, 26].map((dx, i) => (
              <circle key={i} cx={dx} cy={-PH / 2 + 22} r={i === 1 ? 7 : 5} fill={beam > 0.1 && i !== 1 ? IR : "#2a2433"} filter={beam > 0.1 && i !== 1 ? "url(#glow)" : undefined} />
            ))}
            {/* lock icon */}
            <g opacity={screenOn} transform={`translate(0 ${10})`}>
              <path d={`M -26 -10 L -26 -34 Q -26 -60 0 -60 Q 26 -60 26 -34 L 26 ${-10 - unlocked * 0}`} stroke={lockCol} strokeWidth={9} fill="none"
                transform={`rotate(${unlocked * -30} 26 -10) translate(0 ${-unlocked * 14})`} />
              <rect x={-40} y={-12} width={80} height={62} rx={10} fill={lockCol} />
            </g>
            {matchOn > 0.01 && <circle cx={0} cy={20} r={70 + (t - T_MATCH) * 120} fill="none" stroke={MINT} strokeWidth={6} opacity={matchOn * Math.max(0, 1 - (t - T_MATCH) * 0.8)} />}
          </g>
        </g>
        <rect x={0} y={0} width={1080} height={1920} fill={MINT} opacity={unlocked * Math.max(0, 0.25 - (t - T_UNLOCK) * 0.3)} />
      </svg>

      {/* ---------- labels (one at a time) ---------- */}
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, transform: `translate(${shx}px, ${shy}px)` }}>
        <Label x={540} y={330} color={CREAM} size={52} opacity={win(t, T_HOW - 0.2, T_HOW + 0.1, HOOK.end, HOOK.end + 0.3)}>HOW DID IT SEE YOU?</Label>
        <Label x={540} y={330} color={IR} opacity={L(T_MAP, METER.end + 0.2)}>MAP: FOREHEAD TO CHIN</Label>
        <Label x={540} y={330} color={IR} opacity={L(T_INFRA - 0.2, DOTS.end + 0.2)}>INVISIBLE INFRARED DOTS</Label>
        <Label x={540} y={330} color={CREAM} opacity={L(T_FLAT - 0.2, T_LOCKED)}>FLAT</Label>
        <Label x={540} y={330} color={LOCKRED} size={52} opacity={L(T_LOCKED, TWIST.start + 0.2)}>LOCKED</Label>
        <Label x={540} y={330} color={CREAM} opacity={L(T_WHERE, T_3D - 0.1)}>NEAR SKIN SHIFTS THE DOT</Label>
        <Label x={540} y={330} color={IR} size={50} opacity={L(T_3D, T_MATCH)}>3D MAP</Label>
        <Label x={540} y={330} color={MINT} size={52} opacity={L(T_MATCH + 0.05, PAYOFF.start + 0.1)}>MATCH: UNLOCKED</Label>
        <Label x={540} y={330} color={CREAM} size={48} opacity={L(T_NEVER, END - 1.9)}>MEASURED, NOT SEEN</Label>
        <div
          style={{
            position: "absolute", left: 40, top: 1640, fontFamily: FONT, fontWeight: 700, fontSize: 34, letterSpacing: 3, color: CREAM,
            opacity: 0.6 * win(t, DOTS.start, DOTS.start + 0.4, PAYOFF.start, PAYOFF.start + 0.4),
          }}
        >
          SIMPLIFIED
        </div>
      </div>

      <SeriesTag name="How It Works" n={26} accent={IR} until={HOOK.end} />
      <Captions lines={timeline.lines} top={1440} accent={IR} />
      <SeriesOutro name="How It Works" next={27} accent={IR} />
      <Audio src={staticFile("face-dark/narration.wav")} />
      <Audio src={staticFile("face-dark/bed.wav")} volume={0.6} />
    </AbsoluteFill>
  );
};
