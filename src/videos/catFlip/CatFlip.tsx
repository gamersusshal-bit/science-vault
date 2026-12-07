import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, Line } from "../../primitives/Captions";
import { SeriesTag } from "../../primitives/SeriesTag";
import { SeriesOutro } from "../../primitives/SeriesOutro";
import { FONT, useFonts } from "../../primitives/useFonts";
import timelineJson from "../../../videos/cat-flip/timeline.json";

const timeline = timelineJson as { duration: number; lines: Line[] };
const line = (id: string) => timeline.lines.find((l) => l.id === id)!;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z']/g, "");
const wordStart = (id: string, w: string) => line(id).words.find((x) => norm(x.text).startsWith(w))!.start;

// palette: deep indigo night room, sunflower-yellow accent, tabby orange cat, mint for "feet down", coral for fail
const YELLOW = "#ffd23f";
const MINT = "#6dffb0";
const CORAL = "#ff5d6c";
const FUR = "#ff9f43";
const FUR_DARK = "#c4621c";
const BELLY = "#ffe2bf";
const INK = "#f6f3ff";
const DIMINK = "rgba(246,243,255,0.7)";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.inOut(Easing.cubic);

const HOOK = line("hook");
const METER = line("meter");
const STIFF = line("stiff");
const FRONT = line("front");
const BACK = line("back");
const SWAP = line("swap");
const PAYOFF = line("payoff");
const T_HALF = wordStart("meter", "half");
const T_FLOOR = wordStart("meter", "floor");
const T_TOY = wordStart("stiff", "toy");
const T_LANDS = wordStart("stiff", "lands");
const T_BACKW = wordStart("stiff", "back");
const T_BENDS = wordStart("front", "bends");
const T_TUCKED = wordStart("front", "tucked");
const T_SPINS = wordStart("front", "spins");
const T_STRANGE = wordStart("back", "strange");
const T_OTHER = wordStart("back", "other");
const T_LITTLE = wordStart("back", "little");
const T_SWAPS = wordStart("swap", "swaps");
const T_CATCHES = wordStart("swap", "catches");
const T_FEET = wordStart("swap", "feet");
const T_TWISTED = wordStart("payoff", "twisted");

const deg = Math.PI / 180;

// ---------- roll angles of the two halves (0 = paws up, 180 = paws down) ----------
const frontRoll = (t: number) =>
  interpolate(t, [0, T_TUCKED, T_SPINS + 0.6, T_STRANGE, T_LITTLE + 0.4, T_SWAPS, T_CATCHES + 0.5, T_FEET], [0, 0, 110, 120, 195, 195, 186, 180], { ...clamp, easing: ease });
const backRoll = (t: number) =>
  interpolate(t, [0, T_TUCKED, T_SPINS + 0.6, T_STRANGE, T_LITTLE + 0.4, T_SWAPS, T_CATCHES + 0.6, T_FEET], [0, 0, -12, -13, -26, -26, 150, 180], { ...clamp, easing: ease });
// in-plane bend of the body (degrees each half tilts)
const bendAt = (t: number) => interpolate(t, [0, T_BENDS, T_BENDS + 0.5, T_CATCHES + 0.6, T_FEET + 0.1], [0, 0, 16, 14, 0], { ...clamp, easing: ease });
// leg tuck: 0 = extended, 1 = tucked
const frontTuck = (t: number) => interpolate(t, [T_TUCKED - 0.3, T_TUCKED + 0.2, T_SWAPS, T_SWAPS + 0.4], [0, 1, 1, 0], { ...clamp, easing: ease });
const backTuck = (t: number) => interpolate(t, [T_SWAPS, T_SWAPS + 0.4, T_FEET - 0.1, T_FEET + 0.3], [0, 1, 1, 0], { ...clamp, easing: ease });

const Label: React.FC<{ x: number; y: number; color: string; o: number; size?: number; children: React.ReactNode }> = ({ x, y, color, o, size = 38, children }) => (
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

// one half of the cat, drawn in local coords centred on (0,0), long axis horizontal.
// dir = -1 for the front half (head on the left), +1 for the back half (tail on the right)
const Half: React.FC<{ roll: number; tuck: number; dir: number; fur: string; dark: string; belly: string; time: number; grey?: boolean }> = ({ roll, tuck, dir, fur, dark, belly, time, grey }) => {
  const c = Math.cos(roll * deg); // +1 paws up, -1 paws down
  const s = Math.sin(roll * deg);
  const rx = 150;
  const ry = 82;
  const bellyY = -c; // screen direction of the belly: -1 up, +1 down
  const legLen = 40 + 95 * (1 - tuck);
  const legs: React.ReactNode[] = [];
  const offs = dir < 0 ? [-80, -30] : [30, 80];
  offs.forEach((ox, k) => {
    const baseX = ox + (dir < 0 ? -10 : 10);
    const baseY = bellyY * ry * 0.55;
    const vis = Math.abs(c);
    const spread = (1 - tuck) * (k === 0 ? -1 : 1) * 30 * dir;
    const ex = baseX + spread * vis + s * 18;
    const ey = baseY + bellyY * legLen * (0.25 + 0.75 * vis);
    const kneeX = (baseX + ex) / 2 + tuck * dir * 30;
    const kneeY = (baseY + ey) / 2;
    legs.push(
      <g key={k}>
        <path d={`M ${baseX} ${baseY} Q ${kneeX} ${kneeY} ${ex} ${ey}`} stroke={fur} strokeWidth={30} strokeLinecap="round" fill="none" />
        <circle cx={ex} cy={ey} r={19} fill={belly} />
      </g>,
    );
  });
  // stripes on the back (dorsal side = opposite the belly)
  const stripes: React.ReactNode[] = [];
  for (let i = 0; i < 4; i++) {
    const x = -105 + i * 70;
    const yy = -bellyY * ry * 0.55;
    stripes.push(<path key={i} d={`M ${x} ${yy - 26 * Math.abs(c) - 8} q 14 ${26 * Math.abs(c) + 8} 0 ${52 * Math.abs(c) + 16}`} stroke={dark} strokeWidth={14} strokeLinecap="round" fill="none" opacity={0.55 + 0.45 * Math.abs(c)} />);
  }
  const head =
    dir < 0 ? (
      <g transform={`translate(${-rx - 40}, ${-6})`}>
        {/* ears point to the back (dorsal) side */}
        <path d={`M -42 ${-bellyY * 40} L -58 ${-bellyY * 112} L -6 ${-bellyY * 64} Z`} fill={fur} />
        <path d={`M 22 ${-bellyY * 52} L 30 ${-bellyY * 116} L 54 ${-bellyY * 48} Z`} fill={fur} />
        <circle r={76} fill={fur} />
        <ellipse cx={-30} cy={bellyY * 34} rx={34} ry={26} fill={belly} />
        <circle cx={-34} cy={-bellyY * 6} r={11} fill="#1a1530" />
        <circle cx={14} cy={-bellyY * 10} r={11} fill="#1a1530" />
        <circle cx={-50} cy={bellyY * 26} r={8} fill={grey ? "#666" : "#ff7a9c"} />
      </g>
    ) : (
      <path
        d={`M ${rx - 10} ${-bellyY * 20} C ${rx + 90} ${-bellyY * 40 + 40 * Math.sin(time * 3)} ${rx + 130} ${-bellyY * 130} ${rx + 70 + 20 * Math.sin(time * 4)} ${-bellyY * 190}`}
        stroke={fur}
        strokeWidth={30}
        strokeLinecap="round"
        fill="none"
      />
    );
  return (
    <g>
      {head}
      {legs}
      <ellipse cx={0} cy={0} rx={rx} ry={ry} fill={fur} />
      {/* belly patch slides round as the half rolls */}
      <ellipse cx={0} cy={bellyY * ry * 0.5} rx={rx * 0.75} ry={ry * 0.45 * Math.abs(c) + 6} fill={belly} opacity={0.9} />
      {stripes}
    </g>
  );
};

const Cat: React.FC<{ x: number; y: number; scale: number; fr: number; br: number; bend: number; ft: number; bt: number; time: number; grey?: boolean; o?: number }> = ({ x, y, scale, fr, br, bend, ft, bt, time, grey, o = 1 }) => {
  const fur = grey ? "#9aa0b4" : FUR;
  const dark = grey ? "#6b7085" : FUR_DARK;
  const belly = grey ? "#c9ccd8" : BELLY;
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, opacity: o }}>
      <g transform={`translate(${x}, ${y}) scale(${scale})`}>
        <g transform={`rotate(${bend}) translate(130, 0)`}>
          <Half roll={br} tuck={bt} dir={1} fur={fur} dark={dark} belly={belly} time={time} grey={grey} />
        </g>
        <g transform={`rotate(${-bend}) translate(-130, 0)`}>
          <Half roll={fr} tuck={ft} dir={-1} fur={fur} dark={dark} belly={belly} time={time} grey={grey} />
        </g>
      </g>
    </svg>
  );
};

// a dial reading one half's roll: needle up = paws up, needle down = feet down
const Dial: React.FC<{ x: number; y: number; roll: number; label: string; hi: number; done: number }> = ({ x, y, roll, label, hi, done }) => {
  const r = 108;
  const a = (roll - 90) * deg; // 0 -> up
  const nx = Math.cos(a - Math.PI) * 0; // unused
  void nx;
  const tipX = Math.sin(roll * deg) * r * 0.82;
  const tipY = -Math.cos(roll * deg) * r * 0.82;
  const col = done > 0.5 ? MINT : YELLOW;
  // arc travelled
  const sweep = Math.max(-179.9, Math.min(359.9, roll));
  const large = Math.abs(sweep) > 180 ? 1 : 0;
  const ex = Math.sin(sweep * deg) * (r - 14);
  const ey = -Math.cos(sweep * deg) * (r - 14);
  const arc = `M 0 ${-(r - 14)} A ${r - 14} ${r - 14} 0 ${large} ${sweep >= 0 ? 1 : 0} ${ex} ${ey}`;
  return (
    <div style={{ position: "absolute", left: x - 160, top: y - 160, width: 320, height: 360 }}>
      <svg width={320} height={320}>
        <g transform="translate(160,160)">
          <circle r={r + 14} fill="rgba(20,16,48,0.88)" stroke={hi > 0.5 ? col : "rgba(255,255,255,0.35)"} strokeWidth={hi > 0.5 ? 7 : 4} />
          {/* target zone at the bottom */}
          <path d={`M ${Math.sin(165 * deg) * r} ${-Math.cos(165 * deg) * r} A ${r} ${r} 0 0 1 ${Math.sin(195 * deg) * r} ${-Math.cos(195 * deg) * r}`} stroke={MINT} strokeWidth={16} fill="none" opacity={0.85} />
          {Math.abs(roll) > 1 && <path d={arc} stroke={col} strokeWidth={10} fill="none" opacity={0.6} strokeLinecap="round" />}
          <line x1={0} y1={0} x2={tipX} y2={tipY} stroke={INK} strokeWidth={10} strokeLinecap="round" />
          <circle cx={tipX} cy={tipY} r={20} fill={BELLY} stroke={FUR_DARK} strokeWidth={4} />
          <circle r={12} fill={INK} />
        </g>
      </svg>
      <div style={{ position: "absolute", top: 300, width: 320, textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: 36, letterSpacing: 3, color: hi > 0.5 ? col : DIMINK, textShadow: "0 3px 12px rgba(0,0,0,0.9)" }}>{label}</div>
    </div>
  );
};

export const CatFlip: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const fr = frontRoll(t);
  const br = backRoll(t);
  const bend = bendAt(t);
  const ft = frontTuck(t);
  const bt = backTuck(t);

  // fall: the cat drops off a shelf at the start, then the camera follows it (wall scrolls up)
  const dropIn = interpolate(t, [0, 0.9], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });
  const scroll = t * 260 + 400 * dropIn;
  // toy demo: real cat moves aside
  const aside = interpolate(t, [STIFF.start - 0.3, STIFF.start + 0.3, FRONT.start - 0.3, FRONT.start + 0.2], [0, 1, 1, 0], { ...clamp, easing: ease });
  const land = interpolate(t, [T_FEET - 0.5, T_FEET + 0.05], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });
  const catY = interpolate(dropIn, [0, 1], [640, 1000]) + 120 * land + 6 * Math.sin(t * 2.2) * (1 - land);
  const catX = 540 + 250 * aside + 8 * Math.sin(t * 1.3);
  const catScale = 1.1 - 0.52 * aside;
  const floorUp = interpolate(t, [T_FEET - 0.7, T_FEET], [500, 0], { ...clamp, easing: Easing.out(Easing.quad) });
  const squash = t > T_FEET ? 1 - 0.08 * Math.exp(-(t - T_FEET) * 6) * Math.cos((t - T_FEET) * 20) : 1;

  // toy cat (rigid)
  const toyIn = interpolate(t, [T_TOY - 0.4, T_TOY], [0, 1], clamp);
  const toyOut = interpolate(t, [FRONT.start - 0.4, FRONT.start + 0.1], [1, 0], clamp);
  const toyFall = interpolate(t, [T_TOY, T_LANDS + 0.2], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });
  const toyY = 760 + 450 * toyFall;
  const toyBounce = t > T_LANDS + 0.2 ? -40 * Math.abs(Math.sin((t - T_LANDS - 0.2) * 7)) * Math.exp(-(t - T_LANDS - 0.2) * 3) : 0;
  const toyHit = interpolate(t, [T_BACKW - 0.2, T_BACKW + 0.2], [0, 1], clamp);

  const dialsIn = interpolate(t, [METER.start - 0.2, METER.start + 0.3], [0, 1], clamp);
  const targetPulse = interpolate(t, [T_HALF, T_HALF + 0.3, T_FLOOR, T_FLOOR + 0.4], [0, 1, 1, 0.4], clamp);
  const frontHi = t > T_TUCKED && t < T_STRANGE ? 1 : t > T_SWAPS ? 1 : 0;
  const backHi = t > T_OTHER - 0.2 ? 1 : 0;
  const done = t > T_FEET ? 1 : 0;

  const hookA = interpolate(t, [0, 0.2, HOOK.end - 0.1, METER.start + 0.1], [1, 1, 1, 0], clamp);
  const endA = interpolate(t, [PAYOFF.start - 0.1, PAYOFF.start + 0.4], [0, 1], clamp);
  const endB = interpolate(t, [T_TWISTED - 0.15, T_TWISTED + 0.35], [0, 1], clamp);
  const flash = interpolate(t, [T_FEET, T_FEET + 0.08, T_FEET + 0.5], [0, 0.55, 0], clamp);

  // curved arrows over the halves
  const arrowFront = t > T_TUCKED && t < T_STRANGE + 0.3 ? interpolate(t, [T_TUCKED, T_TUCKED + 0.3], [0, 1], clamp) : 0;
  const arrowBack = interpolate(t, [T_OTHER - 0.1, T_OTHER + 0.3, SWAP.start - 0.1, SWAP.start + 0.2], [0, 1, 1, 0], clamp);
  const arrowSwap = interpolate(t, [T_SWAPS, T_SWAPS + 0.3, T_FEET - 0.3, T_FEET], [0, 1, 1, 0], clamp);

  // wallpaper stripes
  const stripes: React.ReactNode[] = [];
  for (let i = -1; i < 12; i++) {
    const y = ((i * 200 - scroll) % 2400 + 2400) % 2400 - 200;
    stripes.push(<rect key={`s${i}`} x={0} y={y} width={1080} height={70} fill="rgba(255,255,255,0.035)" />);
  }
  const motes: React.ReactNode[] = [];
  for (let i = 0; i < 26; i++) {
    const x = (i * 197) % 1080;
    const y = ((((i * 331) % 1920) - scroll * (0.6 + (i % 3) * 0.25)) % 1920 + 1920) % 1920;
    motes.push(<circle key={`m${i}`} cx={x} cy={y} r={3 + (i % 3) * 2} fill={YELLOW} opacity={0.18} />);
  }
  // speed lines behind the cat while falling
  const speed: React.ReactNode[] = [];
  if (land < 1) {
    for (let i = 0; i < 7; i++) {
      const x = catX - 260 * catScale + i * 85 * catScale;
      const ph = ((t * 3 + i * 0.37) % 1);
      speed.push(<line key={`v${i}`} x1={x} y1={catY - 160 - ph * 140} x2={x} y2={catY - 260 - ph * 240} stroke="rgba(255,255,255,0.25)" strokeWidth={6} strokeLinecap="round" opacity={(1 - ph) * (1 - land)} />);
    }
  }

  return (
    <AbsoluteFill style={{ background: "linear-gradient(180deg, #221c55 0%, #2b2268 45%, #1a1442 100%)", overflow: "hidden" }}>
      <Audio src={staticFile("cat-flip/narration.wav")} />
      <Audio src={staticFile("cat-flip/bed.wav")} volume={0.6} />

      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
        {stripes}
        {motes}
        {/* shelf the cat drops from, scrolling away */}
        <g transform={`translate(0, ${-scroll * 0.9})`}>
          <rect x={0} y={420} width={620} height={36} rx={10} fill="#7a4f2e" />
          <rect x={0} y={456} width={620} height={18} fill="#5b3820" />
        </g>
        {speed}
        {/* cushion floor at the end */}
        <g transform={`translate(0, ${floorUp})`} opacity={t > T_FEET - 0.8 ? 1 : 0}>
          <rect x={0} y={1385} width={1080} height={700} fill="#3a2f7a" />
          <rect x={150} y={1335} width={780} height={90} rx={45} fill="#6a5ae0" />
          <rect x={170} y={1347} width={740} height={22} rx={11} fill="#8b7df0" />
        </g>
        {/* toy floor */}
        <g opacity={toyIn * toyOut}>
          <rect x={60} y={1290} width={470} height={30} rx={15} fill="#4a3f8f" />
        </g>
      </svg>

      {/* toy cat */}
      {toyIn * toyOut > 0.01 && (
        <>
          <Cat x={300} y={toyY + toyBounce} scale={0.5} fr={0} br={0} bend={0} ft={0} bt={0} time={0} grey o={toyIn * toyOut} />
          <Label x={300} y={toyY - 150} color={DIMINK} o={toyIn * toyOut * (1 - toyHit)} size={36}>
            STIFF TOY
          </Label>
          <Label x={300} y={1370} color={CORAL} o={toyHit * toyOut} size={40}>
            ✕ LANDED ON ITS BACK
          </Label>
          <Label x={780} y={640} color={YELLOW} o={toyIn * toyOut} size={36}>
            REAL CAT
          </Label>
        </>
      )}

      {/* the cat */}
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, transform: `scale(1, ${squash})`, transformOrigin: `540px ${catY + 120}px` }}>
        <Cat x={catX} y={catY} scale={catScale} fr={fr} br={br} bend={bend} ft={ft} bt={bt} time={t} o={1 - 0.35 * aside} />
      </div>

      {/* rotation arrows */}
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
        <defs>
          <marker id="ah" markerWidth="8" markerHeight="8" refX="4" refY="4" orient="auto">
            <path d="M0,0 L8,4 L0,8 Z" fill={YELLOW} />
          </marker>
          <marker id="ahc" markerWidth="8" markerHeight="8" refX="4" refY="4" orient="auto">
            <path d="M0,0 L8,4 L0,8 Z" fill={CORAL} />
          </marker>
          <marker id="ahm" markerWidth="8" markerHeight="8" refX="4" refY="4" orient="auto">
            <path d="M0,0 L8,4 L0,8 Z" fill={MINT} />
          </marker>
        </defs>
        {arrowFront > 0 && (
          <path d={`M ${catX - 330} ${catY - 150} A 150 160 0 1 0 ${catX - 120} ${catY + 170}`} stroke={YELLOW} strokeWidth={12} fill="none" markerEnd="url(#ah)" opacity={arrowFront} strokeDasharray="1000" strokeDashoffset={1000 * (1 - arrowFront)} />
        )}
        {arrowBack > 0 && (
          <path d={`M ${catX + 300} ${catY - 150} A 110 100 0 0 1 ${catX + 420} ${catY + 10}`} stroke={CORAL} strokeWidth={10} fill="none" markerEnd="url(#ahc)" opacity={arrowBack} />
        )}
        {arrowSwap > 0 && (
          <path d={`M ${catX + 330} ${catY - 150} A 150 160 0 1 1 ${catX + 120} ${catY + 170}`} stroke={MINT} strokeWidth={12} fill="none" markerEnd="url(#ahm)" opacity={arrowSwap} />
        )}
      </svg>

      {/* in-world labels */}
      <Label x={300} y={catY + 270} color={YELLOW} o={interpolate(t, [T_TUCKED, T_TUCKED + 0.3, T_STRANGE - 0.2, T_STRANGE], [0, 1, 1, 0], clamp)} size={38}>
        LEGS IN: SPINS FAST
      </Label>
      <Label x={780} y={catY + 270} color={DIMINK} o={interpolate(t, [T_SPINS, T_SPINS + 0.3, T_STRANGE - 0.2, T_STRANGE], [0, 1, 1, 0], clamp)} size={38}>
        LEGS OUT
      </Label>
      <Label x={540} y={catY + 300} color={CORAL} o={arrowBack} size={42}>
        OTHER WAY · ONLY A LITTLE
      </Label>
      <Label x={540} y={catY + 290} color={MINT} o={interpolate(t, [T_SWAPS + 0.2, T_SWAPS + 0.5, T_FEET - 0.4, T_FEET - 0.1], [0, 1, 1, 0], clamp)} size={40}>
        SWAP: BACK LEGS IN
      </Label>
      <Label x={540} y={catY - 300} color={YELLOW} o={interpolate(t, [T_BENDS, T_BENDS + 0.3, T_TUCKED + 0.2, T_TUCKED + 0.5], [0, 1, 1, 0], clamp)} size={40}>
        BENDS IN THE MIDDLE
      </Label>

      {/* dials: one per half */}
      <div style={{ opacity: dialsIn * (1 - 0.65 * aside) * (1 - endA) }}>
        <Dial x={300} y={330} roll={fr} label="FRONT HALF" hi={frontHi || done} done={done} />
        <Dial x={780} y={330} roll={br} label="BACK HALF" hi={backHi || done} done={done} />
        <Label x={540} y={255} color={MINT} o={targetPulse * (1 - done)} size={34}>
          GOAL:
        </Label>
        <Label x={540} y={300} color={MINT} o={targetPulse * (1 - done)} size={34}>
          HALF A TURN
        </Label>
        <Label x={540} y={330} color={MINT} o={done} size={44}>
          ✓
        </Label>
        <Label x={540} y={560} color={DIMINK} o={1 - aside} size={28}>
          SLOW MOTION · SIMPLIFIED
        </Label>
      </div>

      {/* hook title */}
      <div style={{ position: "absolute", top: 250, width: "100%", textAlign: "center", fontFamily: FONT, fontWeight: 700, opacity: hookA }}>
        <div style={{ fontSize: 66, letterSpacing: 2, color: INK, textShadow: "0 4px 20px rgba(0,0,0,0.9)" }}>UPSIDE DOWN.</div>
        <div style={{ fontSize: 66, letterSpacing: 2, color: YELLOW, textShadow: "0 4px 20px rgba(0,0,0,0.9)", opacity: interpolate(t, [0.9, 1.3], [0, 1], clamp) }}>NOTHING TO PUSH ON.</div>
      </div>

      <AbsoluteFill style={{ background: "#fff", opacity: flash }} />

      {/* payoff */}
      <div style={{ position: "absolute", top: 230, left: 60, width: 960, padding: "26px 0", borderRadius: 30, background: `rgba(20,14,50,${0.8 * endA})`, textAlign: "center", fontFamily: FONT }}>
        <div style={{ fontWeight: 700, fontSize: 84, letterSpacing: 3, color: INK, opacity: endA, transform: `translateY(${20 * (1 - endA)}px)`, textShadow: "0 4px 24px rgba(0,0,0,0.95)" }}>NO PUSH.</div>
        <div style={{ fontWeight: 700, fontSize: 70, lineHeight: 1.1, color: YELLOW, opacity: endB, transform: `scale(${0.8 + 0.2 * endB})`, textShadow: "0 6px 30px rgba(0,0,0,0.95)" }}>
          IT TWISTED
          <br />
          AGAINST ITSELF.
        </div>
      </div>

      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 62%, rgba(0,0,0,0.45) 100%)", pointerEvents: "none" }} />
      <SeriesTag name="Why It Happens" n={15} accent={YELLOW} until={HOOK.end} />
      <Captions lines={timeline.lines} top={1440} accent={YELLOW} />
      <SeriesOutro name="Why It Happens" next={16} accent={YELLOW} />
    </AbsoluteFill>
  );
};
