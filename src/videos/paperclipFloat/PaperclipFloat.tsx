import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, Line } from "../../primitives/Captions";
import { HookTitle } from "../../primitives/HookTitle";
import { SeriesTag } from "../../primitives/SeriesTag";
import { SeriesOutro } from "../../primitives/SeriesOutro";
import { FONT, useFonts } from "../../primitives/useFonts";
import timelineJson from "../../../videos/paperclip-float/timeline.json";

// Flat look. Palette: dusk violet room, turquoise water, lime accent (the water's "skin"), hot-pink soap, steel clip.
const timeline = timelineJson as { duration: number; lines: Line[] };
const line = (id: string) => timeline.lines.find((l) => l.id === id)!;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z']/g, "");
const at = (id: string, w: string) => line(id).words.find((x) => norm(x.text).startsWith(w))!.start;

const LIME = "#b8ff3c";
const PINK = "#ff4fa3";
const WATER = "#2cc6d6";
const DEEP = "#0e6f8c";
const STEEL = "#c9d1dc";
const BG1 = "#2a1446";
const BG2 = "#120a24";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.inOut(Easing.cubic);
const ramp = (t: number, a: number, b: number, e: (x: number) => number = ease) => interpolate(t, [a, b], [0, 1], { ...clamp, easing: e });
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

const HOOK = line("hook");
const DROP = line("drop");
const SINK = line("sink");
const SKIN = line("skin");
const DENT = line("dent");
const SOAP = line("soap");
const PAYOFF = line("payoff");
const END = timeline.duration;
const T_FALL = at("drop", "falling");
const T_LANDS = at("sink", "lands");
const T_DROPS = at("sink", "drops");
const T_MOLS = at("skin", "molecules");
const T_GRAB = at("skin", "grab");
const T_PULLS = at("skin", "pulls");
const T_SKINW = at("skin", "skin");
const T_RESTS = at("dent", "rests");
const T_DENTW = at("dent", "dent");
const T_WEDGE = at("soap", "wedges");
const T_SLACK = at("soap", "slack");
const T_ZOOM = SKIN.start - 0.25; // cut into the molecules
const T_BACK = PAYOFF.start - 0.1; // cut back to the bowl
const T_REDROP = END - 0.75; // a new clip falls in: the last frame matches frame 0

// ---------- world A: the tank ----------
const SURF = 960; // water surface y
const BOTTOM = 1390;
const CLIP_X = 500;

// a Gem-style paperclip seen from above (local units, about 560 x 150)
const CLIP_PATH = "M 70 52 L 470 52 A 46 46 0 0 1 470 144 L 110 144 A 30 30 0 0 1 110 84 L 430 84 A 16 16 0 0 1 430 116 L 170 116";

const Clip: React.FC<{ x: number; y: number; tilt: number; squash?: number; scale?: number }> = ({ x, y, tilt, squash = 0.3, scale = 1 }) => (
  <g transform={`translate(${x} ${y}) rotate(${tilt}) scale(${scale} ${scale * squash}) translate(-270 -98)`}>
    <path d={CLIP_PATH} fill="none" stroke="#3a4250" strokeWidth={26} strokeLinecap="round" strokeLinejoin="round" />
    <path d={CLIP_PATH} fill="none" stroke={STEEL} strokeWidth={17} strokeLinecap="round" strokeLinejoin="round" />
    <path d={CLIP_PATH} fill="none" stroke="#ffffff" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" opacity={0.75} transform="translate(0 -4)" />
  </g>
);

// clip state in world A
const clipA = (t: number) => {
  // landing at the start (frame 0) and again at the end (loop)
  const land = (u: number) => {
    // u = seconds since the clip was let go 0.45 s above the landing
    const k = Math.min(1, Math.max(0, (u + 0.3) / 0.3));
    const y = mix(SURF - 260, SURF - 6, Easing.in(Easing.quad)(k));
    const bounce = u > 0 ? Math.sin(u * 18) * 10 * Math.exp(-u * 5) : 0;
    return { y: y + bounce, tilt: mix(-14, 0, k), landed: u > 0 ? u : -1 };
  };
  if (t >= T_REDROP) return { ...land(t - END), sink: 0 };
  if (t >= T_BACK) {
    // fresh water: a clip resting in its dent, nudged once so the payoff keeps moving
    const n = t - T_BACK;
    return { y: SURF - 6 + Math.sin(n * 5) * 6 * Math.exp(-n * 1.5), tilt: Math.sin(n * 2.2) * 3, landed: 1 + n, sink: 0 };
  }
  const s = land(t - 0.12);
  const sink = ramp(t, T_LANDS + 0.55, T_DROPS + 0.55, Easing.in(Easing.quad));
  return { y: mix(s.y, BOTTOM - 150, sink), tilt: s.tilt + 22 * ramp(t, T_LANDS + 0.45, T_LANDS + 0.9), landed: s.landed, sink };
};

const soapFilm = (t: number) => (t >= T_BACK ? 0 : ramp(t, T_LANDS, T_LANDS + 0.7, Easing.out(Easing.cubic)));

const WorldA: React.FC<{ t: number }> = ({ t }) => {
  const c = clipA(t);
  const film = soapFilm(t);
  const dentDepth = c.sink > 0 || film > 0.6 ? 34 * (1 - ramp(t, T_LANDS + 0.4, T_LANDS + 0.6)) : c.landed >= 0 || t < T_REDROP ? 34 : 0;
  const onSurface = c.y < SURF + 4 && c.sink === 0;
  const d = onSurface && c.landed >= 0 ? dentDepth : 0;
  // surface with a dent under the clip and a gentle shimmer
  const pts: string[] = [];
  for (let x = -20; x <= 1100; x += 20) {
    const dent = d * Math.exp(-(((x - CLIP_X) / 330) ** 2));
    const wave = 4 * Math.sin(x / 70 + t * 2.4) + (film > 0 && film < 1 ? 10 * Math.sin(x / 30 - t * 20) * (1 - film) : 0);
    pts.push(`${x},${SURF + dent + wave}`);
  }
  const surfPath = `M ${pts.join(" L ")}`;
  const waterPath = `${surfPath} L 1100 ${BOTTOM + 200} L -20 ${BOTTOM + 200} Z`;
  // dropper + soap drop
  const dropperIn = ramp(t, DROP.start - 0.1, DROP.start + 0.35, Easing.out(Easing.back(1.4))) * (1 - ramp(t, SINK.end - 0.3, SINK.end));
  const DX = 950;
  const fallK = ramp(t, T_FALL, T_LANDS, Easing.in(Easing.quad));
  const dropY = mix(500, SURF - 14, fallK);
  const swell = ramp(t, DROP.start + 0.2, T_FALL);
  const dropVisible = t >= DROP.start && t < T_LANDS;
  // splash rings at the clip landing
  const u = c.landed;
  const ringK = u >= 0 ? Math.min(1, u / 0.9) : 0;
  // bubbles while it sinks
  const sinkK = c.sink;
  return (
    <svg width={1080} height={1920} style={{ position: "absolute" }}>
      <defs>
        <linearGradient id="pf-water" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={WATER} stopOpacity={0.92} />
          <stop offset="1" stopColor={DEEP} stopOpacity={0.98} />
        </linearGradient>
        <linearGradient id="pf-film" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={PINK} stopOpacity={0} />
          <stop offset="0.5" stopColor={PINK} stopOpacity={0.85} />
          <stop offset="1" stopColor={PINK} stopOpacity={0} />
        </linearGradient>
      </defs>
      {/* glass tank */}
      <rect x={50} y={640} width={980} height={BOTTOM - 600} rx={40} fill="rgba(255,255,255,0.05)" stroke="rgba(220,235,255,0.55)" strokeWidth={8} />
      <path d={waterPath} fill="url(#pf-water)" clipPath="url(#pf-tank)" />
      <clipPath id="pf-tank">
        <rect x={54} y={644} width={972} height={BOTTOM - 604} rx={36} />
      </clipPath>
      {/* caustic light bands */}
      {[0, 1, 2, 3].map((i) => (
        <rect key={i} x={120 + i * 230 + 40 * Math.sin(t * 1.3 + i)} y={SURF + 40} width={70} height={BOTTOM - SURF - 60} fill="#ffffff" opacity={0.05} transform={`skewX(-12)`} />
      ))}
      {/* surface line: the lime skin */}
      <path d={surfPath} fill="none" stroke={film > 0 ? PINK : LIME} strokeWidth={film > 0 ? 8 : 6} opacity={0.95} clipPath="url(#pf-tank)" />
      {film > 0 ? (
        <rect x={DX - 900 * film} y={SURF - 16} width={1800 * film} height={32} fill="url(#pf-film)" opacity={1 - ramp(t, SINK.end, SINK.end + 0.4)} clipPath="url(#pf-tank)" />
      ) : null}
      {/* splash rings + droplets on landing */}
      {u >= 0 && ringK < 1
        ? [0, 1].map((n) => {
            const k = Math.max(0, ringK - n * 0.25);
            return <ellipse key={n} cx={CLIP_X} cy={SURF + 8} rx={330 + 420 * k} ry={(330 + 420 * k) * 0.12} fill="none" stroke="#ffffff" strokeWidth={6} opacity={(1 - k) * 0.8} />;
          })
        : null}
      {u >= 0 && u < 0.6
        ? [-3, -2, -1, 1, 2, 3].map((n) => {
            const vx = n * 160;
            const yy = SURF - 10 - 520 * u + 900 * u * u;
            return <circle key={n} cx={CLIP_X + vx * u * 1.4} cy={yy - Math.abs(n) * 8} r={12 - Math.abs(n)} fill="#dff8ff" opacity={1 - u / 0.6} />;
          })
        : null}
      {/* the clip, drawn in front of the surface while it floats, behind the water tint once it sinks */}
      <g opacity={1}>
        <Clip x={CLIP_X} y={c.y} tilt={c.tilt} squash={mix(0.3, 0.55, sinkK)} scale={1.45} />
      </g>
      {t >= T_BACK + 0.3 && t < T_REDROP
        ? [-260, -90, 90, 260].map((dx, i) => {
            const k = ramp(t, T_BACK + 0.3 + i * 0.15, T_BACK + 0.9 + i * 0.15);
            const bob = Math.sin(t * 5 + i) * 8;
            const y0 = SURF + 150 - 60 * k + bob;
            return (
              <path key={i} d={`M ${CLIP_X + dx} ${y0} l 0 -80 m -26 26 l 26 -26 l 26 26`} stroke={LIME} strokeWidth={12} fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={k * (1 - ramp(t, T_REDROP - 0.3, T_REDROP))} />
            );
          })
        : null}
      {sinkK > 0 ? <path d={waterPath} fill={DEEP} opacity={0.25 * sinkK} clipPath="url(#pf-tank)" /> : null}
      {sinkK > 0 && sinkK < 1.2
        ? Array.from({ length: 9 }, (_, i) => {
            const bt = (t - (T_LANDS + 0.6) - i * 0.12) * 1.6;
            if (bt < 0 || bt > 1) return null;
            return <circle key={i} cx={CLIP_X - 140 + i * 34 + 10 * Math.sin(bt * 9 + i)} cy={mix(c.y, SURF + 20, bt)} r={8 + (i % 3) * 4} fill="none" stroke="#e8fbff" strokeWidth={4} opacity={1 - bt} />;
          })
        : null}
      {/* dropper */}
      {dropperIn > 0 ? (
        <g transform={`translate(${DX} ${mix(180, 0, dropperIn)})`} opacity={dropperIn}>
          <rect x={-34} y={180} width={68} height={170} rx={30} fill={PINK} />
          <rect x={-22} y={330} width={44} height={120} rx={8} fill="rgba(230,240,255,0.35)" stroke="rgba(240,248,255,0.8)" strokeWidth={5} />
          <path d="M -14 448 L 14 448 L 6 486 L -6 486 Z" fill="rgba(240,248,255,0.85)" />
        </g>
      ) : null}
      {dropVisible ? (
        <g transform={`translate(${DX} ${dropY})`}>
          <path d="M 0 -34 C 18 -8 26 6 26 16 A 26 26 0 0 1 -26 16 C -26 6 -18 -8 0 -34 Z" fill={PINK} transform={`scale(${mix(0.4, 1, swell)})`} />
          <circle cx={-8} cy={10} r={6} fill="#ffd6ea" />
        </g>
      ) : null}
      {/* the meter: how far the drop still has to fall */}
      {dropVisible && t > DROP.start + 0.4 ? (
        <line x1={DX} y1={dropY + 40} x2={DX} y2={SURF - 8} stroke="#ffffff" strokeWidth={6} strokeDasharray="16 16" opacity={0.6} />
      ) : null}
    </svg>
  );
};

// ---------- world B: the surface, zoomed in to molecules ----------
const COLS = 12;
const ROWS = 8;
const GAP = 92;
const SURF_B = 720;
const WORLD_B_X0 = 540 - ((COLS - 1) * GAP) / 2;

const WorldB: React.FC<{ t: number }> = ({ t }) => {
  const appear = ramp(t, T_ZOOM, T_ZOOM + 0.5, Easing.out(Easing.cubic));
  const bonds = ramp(t, T_GRAB - 0.05, T_GRAB + 0.7);
  const taut = ramp(t, T_PULLS - 0.1, T_PULLS + 0.5);
  const skinGlow = ramp(t, T_SKINW - 0.1, T_SKINW + 0.3);
  const wireIn = ramp(t, DENT.start - 0.2, T_RESTS + 0.1, Easing.out(Easing.cubic));
  const dentK = ramp(t, T_RESTS - 0.25, T_RESTS + 0.35, Easing.out(Easing.back(1.5)));
  const soapIn = ramp(t, SOAP.start + 0.1, T_WEDGE, Easing.out(Easing.cubic));
  const wedge = ramp(t, T_WEDGE, T_WEDGE + 1.0);
  const slack = ramp(t, T_SLACK - 0.25, T_SLACK + 0.25);
  const plunge = ramp(t, T_SLACK - 0.1, T_SLACK + 0.9, Easing.in(Easing.quad));
  const R_WIRE = 120;
  const dentDepth = 120 * dentK * (1 - slack);
  // surface row positions: the dent under the wire, spreading apart where soap wedges in
  const surfY = (x: number) => SURF_B + dentDepth * Math.exp(-(((x - 540) / 260) ** 2)) + (1 - taut) * 10 * Math.sin(x / 40 + t * 7) + slack * 14 * Math.sin(x / 55 + t * 3);
  const spread = (i: number) => {
    const side = i < COLS / 2 ? -1 : 1;
    return wedge * side * (Math.abs(i - (COLS - 1) / 2) < 1 ? 46 : 20 + Math.abs(i - (COLS - 1) / 2) * 6);
  };
  const mol = (i: number, j: number) => {
    const baseX = WORLD_B_X0 + i * GAP + (j % 2) * 0 + 5 * Math.sin(t * 6 + i * 1.7 + j) * (j > 0 ? 1 : 1 - taut);
    if (j === 0) {
      const x = baseX + spread(i);
      return { x, y: surfY(x) };
    }
    const x = baseX + spread(i) * Math.max(0, 1 - j * 0.35);
    const sag = dentDepth * Math.exp(-(((x - 540) / 260) ** 2)) * Math.max(0, 1 - j * 0.3);
    return { x, y: SURF_B + j * GAP + sag + 5 * Math.cos(t * 5 + i + j * 2) };
  };
  const molR = 34;
  const wireY = mix(SURF_B - 700, SURF_B - R_WIRE + dentDepth - 4, wireIn) + plunge * 640;
  const soapMols = [2, 4, 6, 8, 10].map((k, n) => {
    const tx = WORLD_B_X0 + (k - 0.5) * GAP + (k < COLS / 2 ? -1 : 1) * wedge * 26 + (k - 0.5 > (COLS - 1) / 2 ? 0 : 0);
    const y0 = SURF_B - 560 - n * 40;
    const y = mix(y0, SURF_B - 10, soapIn);
    return { x: tx + (1 - soapIn) * (n - 2) * 40, y };
  });
  const surfaceBondW = mix(3, 12, taut) * (1 - slack * 0.75);
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", opacity: appear }}>
      <defs>
        <radialGradient id="pf-mol" cx="0.35" cy="0.35" r="0.7">
          <stop offset="0" stopColor="#c9fbff" />
          <stop offset="1" stopColor={WATER} />
        </radialGradient>
        <linearGradient id="pf-deep" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={DEEP} stopOpacity={0.55} />
          <stop offset="1" stopColor="#07344a" stopOpacity={0.95} />
        </linearGradient>
      </defs>
      <rect x={0} y={SURF_B - 20} width={1080} height={1920} fill="url(#pf-deep)" />
      {/* bonds */}
      {Array.from({ length: ROWS }, (_, j) =>
        Array.from({ length: COLS }, (_, i) => {
          const a = mol(i, j);
          const out: React.ReactNode[] = [];
          if (i < COLS - 1) {
            const b = mol(i + 1, j);
            const broken = j === 0 && slack > 0.5 && [1, 3, 5, 7, 9].includes(i);
            if (!broken)
              out.push(
                <line key={`h${i}-${j}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={j === 0 ? (skinGlow > 0 && slack < 0.5 ? LIME : "#d6fbff") : "#bff3ff"} strokeWidth={j === 0 ? surfaceBondW : 3} opacity={bonds * (j === 0 ? 1 : 0.45) * (j === 0 ? 1 - wedge * 0.5 : 1)} />,
              );
          }
          if (j < ROWS - 1) {
            const b = mol(i, j + 1);
            out.push(<line key={`v${i}-${j}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#bff3ff" strokeWidth={j === 0 ? mix(3, 7, taut) * (1 - slack * 0.6) : 3} opacity={bonds * (j === 0 ? 0.9 : 0.45)} />);
          }
          return out;
        }),
      )}
      {/* lime skin glow along the top row */}
      {skinGlow > 0 && slack < 1 ? (
        <path
          d={`M ${Array.from({ length: 49 }, (_, n) => {
            const x = WORLD_B_X0 - 40 + n * ((COLS - 1) * GAP + 80) / 48;
            return `${x},${surfY(x) - 4}`;
          }).join(" L ")}`}
          fill="none"
          stroke={LIME}
          strokeWidth={28}
          opacity={0.28 * skinGlow * (1 - slack)}
          strokeLinecap="round"
        />
      ) : null}
      {/* molecules */}
      {Array.from({ length: ROWS }, (_, j) =>
        Array.from({ length: COLS }, (_, i) => {
          const m = mol(i, j);
          return (
            <g key={`m${i}-${j}`} transform={`translate(${m.x} ${m.y})`}>
              <circle r={molR} fill="url(#pf-mol)" stroke="#08303f" strokeWidth={4} />
              <circle cx={-20} cy={-24} r={13} fill="#ffffff" opacity={0.85} />
              <circle cx={22} cy={-22} r={13} fill="#ffffff" opacity={0.85} />
            </g>
          );
        }),
      )}
      {/* pulling arrows on the surface row while it tightens */}
      {taut > 0 && taut < 1 && t < DENT.start
        ? [2, 9].map((i) => {
            const m = mol(i, 0);
            const dir = i < 6 ? -1 : 1;
            return <path key={i} d={`M ${m.x + dir * 50} ${m.y - 70} l ${dir * 90} 0 m ${-dir * 26} -22 l ${dir * 26} 22 l ${-dir * 26} 22`} stroke={LIME} strokeWidth={10} fill="none" strokeLinecap="round" opacity={taut * 1.2} />;
          })
        : null}
      {/* soap molecules: pink head, tail */}
      {soapIn > 0
        ? soapMols.map((s, n) => (
            <g key={n} transform={`translate(${s.x} ${s.y}) rotate(${(1 - soapIn) * (n % 2 ? 40 : -40)})`}>
              <line x1={0} y1={0} x2={0} y2={-120} stroke="#ffb3d6" strokeWidth={12} strokeLinecap="round" />
              <circle r={30} fill={PINK} stroke="#5a0f36" strokeWidth={4} />
            </g>
          ))
        : null}
      {/* the clip's wire, seen end-on */}
      {wireIn > 0 ? (
        <g transform={`translate(540 ${wireY})`}>
          <circle r={R_WIRE} fill="#7a8494" />
          <circle r={R_WIRE - 14} fill={STEEL} />
          <circle cx={-40} cy={-44} r={34} fill="#ffffff" opacity={0.6} />
        </g>
      ) : null}
    </svg>
  );
};

const Label: React.FC<{ t: number }> = ({ t }) => {
  let text = "";
  let color = "#ffffff";
  if (t >= T_FALL && t < T_LANDS) { text = "SOAP"; color = PINK; }
  if (t >= T_DROPS && t < SINK.end + 0.2) text = "STRAIGHT DOWN";
  if (t >= T_ZOOM + 0.3 && t < T_PULLS) { text = "CLEAN WATER, ZOOMED IN"; color = "#c9fbff"; }
  if (t >= T_SKINW - 0.05 && t < DENT.start) { text = "A SKIN"; color = LIME; }
  if (t >= T_DENTW - 0.1 && t < SOAP.start) { text = "A DENT"; color = LIME; }
  if (t >= T_WEDGE && t < T_SLACK - 0.1) { text = "SOAP"; color = PINK; }
  if (t >= T_SLACK - 0.1 && t < T_BACK) { text = "SLACK"; color = PINK; }
  if (!text) return null;
  return (
    <div style={{ position: "absolute", top: 300, width: "100%", textAlign: "center", zIndex: 45 }}>
      <span style={{ fontFamily: FONT, fontWeight: 700, fontSize: 64, letterSpacing: 3, color, background: "rgba(18,10,36,0.72)", padding: "10px 34px", borderRadius: 20 }}>{text}</span>
    </div>
  );
};

export const PaperclipFloat: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const inB = t >= T_ZOOM && t < T_BACK;
  // camera: zoom into the surface before the cut, and a slow push in world B
  const zoomOut = ramp(t, T_ZOOM - 0.45, T_ZOOM, Easing.in(Easing.cubic));
  const payPush = ramp(t, T_BACK, T_REDROP - 0.1);
  const sA = t >= T_BACK ? 1 + 0.18 * payPush * (1 - ramp(t, T_REDROP - 0.1, T_REDROP + 0.1)) : 1 + 2.4 * zoomOut;
  const pushB = 1 + 0.06 * ramp(t, T_ZOOM, T_BACK, (x) => x);
  const flash = Math.max(1 - Math.abs(t - T_ZOOM) / 0.18, 1 - Math.abs(t - T_BACK) / 0.16, 0);
  const shake = t < 1 && t > 0.12 ? Math.sin(t * 70) * 8 * Math.exp(-(t - 0.12) * 6) : 0;
  return (
    <AbsoluteFill style={{ background: `linear-gradient(180deg, ${BG1} 0%, ${BG2} 100%)` }}>
      {!inB ? (
        <AbsoluteFill style={{ transform: `translateY(${shake}px) scale(${sA})`, transformOrigin: `${CLIP_X}px ${SURF}px` }}>
          <WorldA t={t} />
        </AbsoluteFill>
      ) : (
        <AbsoluteFill style={{ transform: `scale(${pushB})`, transformOrigin: `540px ${SURF_B}px` }}>
          <WorldB t={t} />
        </AbsoluteFill>
      )}
      <AbsoluteFill style={{ background: "#f4fbff", opacity: Math.min(1, flash) * 0.8 }} />
      <Label t={t} />
      <HookTitle lines={["STEEL SINKS.", "WHY DOESN'T", "THIS?"]} until={HOOK.end} accent={LIME} />
      <SeriesTag name="Why It Happens" n={31} accent={LIME} from={HOOK.end + 0.2} until={HOOK.end + 2} />
      <Captions lines={timeline.lines} top={1440} accent={LIME} from={HOOK.end + 0.2} />
      <SeriesOutro name="Why It Happens" next={32} accent={LIME} />
      <Audio src={staticFile("paperclip-float/narration.wav")} />
      <Audio src={staticFile("paperclip-float/bed.wav")} volume={0.6} />
    </AbsoluteFill>
  );
};
