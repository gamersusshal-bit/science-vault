import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, Line } from "../../primitives/Captions";
import { HookTitle } from "../../primitives/HookTitle";
import { SeriesTag } from "../../primitives/SeriesTag";
import { SeriesOutro } from "../../primitives/SeriesOutro";
import { FONT, useFonts } from "../../primitives/useFonts";
import timelineJson from "../../../videos/speaker-sing/timeline.json";

// Flat look (PLAYBOOK 2g test: science is 3D on odd dates, so technology is flat today).
// Palette: deep teal-black studio, copper coil, slate magnet, paper-cream cone, hot pink accent for pushes of air.
// A generic speaker in cross-section; cone motion exaggerated and slowed (labelled SIMPLIFIED).
const timeline = timelineJson as { duration: number; lines: Line[] };
const line = (id: string) => timeline.lines.find((l) => l.id === id)!;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z']/g, "");
const at = (id: string, w: string) => line(id).words.find((x) => norm(x.text).startsWith(w))!.start;

const ACCENT = "#ff5fa2";
const BG = "#0b1a1c";
const COPPER = "#e08a4a";
const PAPER = "#f1e6cf";
const MINT = "#7ff0d0";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.inOut(Easing.cubic);
const ramp = (t: number, a: number, b: number, e: (x: number) => number = ease) => interpolate(t, [a, b], [0, 1], { ...clamp, easing: e });
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

const HOOK = line("hook");
const EAR = line("ear");
const STEADY = line("steady");
const COIL = line("coil");
const FLIP = line("flip");
const MUSIC = line("music");
const PAYOFF = line("payoff");
const END = timeline.duration;
const T_PAPER = at("ear", "paper");
const T_JUMPS = at("steady", "jumps");
const T_SILENCE = at("steady", "silence");
const T_MAGNET = at("coil", "magnet");
const T_FLIPS = at("flip", "flips");
const T_FLIP = at("flip", "flip");
const T_MUSIC = at("music", "music");

const PULSES = [0, 1, 2].map((i) => EAR.start + 0.25 + i * 1.15);
// world geometry (px, before zoom)
const CY = 900; // speaker axis
const X0 = 560; // cone rim at rest
const C = 820; // speed of the drawn pressure wave (slowed for the eye)
const EARX = 930;

// the song: a lively wobble used at the start and (shifted) at the end, so the loop matches
const thump = (t: number) => 46 * Math.exp(-((t - 0.55) ** 2) / 0.006) - 18 * Math.exp(-((t - 0.75) ** 2) / 0.006);
const song = (t: number) => thump(t) + 22 * Math.sin(2 * Math.PI * 2.6 * t + 0.6) + 12 * Math.sin(2 * Math.PI * 6.1 * t + 1.3) + 6 * Math.sin(2 * Math.PI * 11 * t);
const settle = (dt: number) => (dt <= 0 ? 0 : 1 - Math.exp(-dt * 9) * Math.cos(dt * 22));
const FLIP_F = 1.1;
const flipWave = (t: number) => Math.tanh(4 * Math.sin(2 * Math.PI * FLIP_F * (t - T_FLIP))) * 30;
// music: frequency ramps up through the line; phase is the integral of the frequency
const MUS0 = MUSIC.start;
const MUS1 = MUSIC.end;
const fMus = (t: number) => mix(1.5, 13, ramp(t, MUS0, MUS1 - 0.6, Easing.in(Easing.quad)));
const musPhase = (t: number) => {
  let p = 0;
  const steps = 60;
  const dt = (Math.max(MUS0, Math.min(t, MUS1 + 2)) - MUS0) / steps;
  for (let i = 0; i < steps; i++) p += fMus(MUS0 + (i + 0.5) * dt) * dt;
  return p;
};

/** cone displacement (px, + = pushed out toward the ear) */
const coneX = (t: number): number => {
  if (t < EAR.start) return song(t) * (1 - ramp(t, EAR.start - 0.35, EAR.start));
  if (t < STEADY.start) {
    // one single push for the "travel to your ear" demo
    return PULSES.reduce((a, p) => a + 52 * Math.exp(-((t - p) ** 2) / 0.02), 0);
  }
  if (t < FLIP.start) return 32 * settle(t - T_JUMPS); // steady current: jump once, then hold
  if (t < T_FLIP) return mix(32, 30, ramp(t, FLIP.start, T_FLIP));
  if (t < MUS0) return flipWave(t);
  if (t < PAYOFF.start) {
    const amp = mix(30, 24, ramp(t, MUS0, MUS1));
    const k = ramp(t, MUS0, MUS0 + 0.25);
    return mix(flipWave(t), amp * Math.sin(2 * Math.PI * (musPhase(t) + FLIP_F * (MUS0 - T_FLIP))), k);
  }
  // payoff: blend into the song, timed so the last frame equals frame 0
  const k = ramp(t, PAYOFF.start, PAYOFF.start + 0.5);
  return mix(24 * Math.sin(2 * Math.PI * (musPhase(t) + FLIP_F * (MUS0 - T_FLIP))) * (1 - k), song(t - END), k);
};
/** current through the coil, -1..1 (sign = direction) */
const current = (t: number) => {
  if (t >= STEADY.start && t < FLIP.start) return t >= T_JUMPS - 0.05 ? 1 : 0;
  return Math.max(-1, Math.min(1, coneX(t) / 26));
};

const Air: React.FC<{ t: number; hi: number }> = ({ t, hi }) => {
  const dots: React.ReactNode[] = [];
  const cols = 15;
  const rows = 26;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x0 = X0 + 40 + c * 30 + (r % 2) * 15;
      const y = CY - 395 + r * 31;
      // pressure wave leaves the cone and spreads, weaker off-axis
      const delay = (x0 - X0) / C;
      const off = 1 - Math.min(0.6, Math.abs(y - CY) / 700);
      const d = coneX(t - delay) * off * 0.9;
      const dPrev = coneX(t - delay - 1 / 30) * off * 0.9;
      const push = Math.min(1, Math.abs(d - dPrev) / 6 + Math.max(0, d) / 60);
      // the highlighted single pulse
      const lit = hi * Math.max(...PULSES.map((p) => Math.exp(-((x0 - (X0 + (t - p) * C)) ** 2) / 1800)));
      const color = lit > 0.3 ? ACCENT : push > 0.45 ? ACCENT : "#7fb6c2";
      dots.push(<circle key={`${r}-${c}`} cx={x0 + d} cy={y} r={7 + 3 * Math.max(push, lit)} fill={color} opacity={0.55 + 0.45 * Math.max(push, lit)} />);
    }
  }
  return <g>{dots}</g>;
};

const Ear: React.FC<{ glow: number }> = ({ glow }) => (
  <g transform={`translate(${EARX}, ${CY})`}>
    <ellipse cx={70} cy={0} rx={120 + 18 * glow} ry={200 + 18 * glow} fill={ACCENT} opacity={0.18 * glow} />
    <path d="M 120 -190 C 10 -200 -10 -100 10 -40 C 25 0 -5 30 20 80 C 40 130 40 190 110 200 L 150 200 L 150 -190 Z" fill="#e7b49a" stroke="#c98b70" strokeWidth={6} />
    <path d="M 100 -130 C 50 -130 40 -80 60 -40 C 75 -10 55 20 75 50" stroke="#b87561" strokeWidth={10} fill="none" strokeLinecap="round" />
    <circle cx={52} cy={6} r={22 + 8 * glow} fill={glow > 0.2 ? ACCENT : "#6b3a2e"} />
  </g>
);

const Speaker: React.FC<{ t: number; d: number; coilGlow: number; push: number }> = ({ t, d, coilGlow, push }) => {
  const rimTop = CY - 300;
  const rimBot = CY + 300;
  return (
    <g>
      {/* frame / basket */}
      <path d={`M 250 ${CY - 150} L ${X0 - 10} ${rimTop - 30} M 250 ${CY + 150} L ${X0 - 10} ${rimBot + 30}`} stroke="#3c5157" strokeWidth={16} strokeLinecap="round" />
      {/* permanent magnet with a pole piece through the coil */}
      <rect x={70} y={CY - 170} width={170} height={340} rx={18} fill="#56606b" stroke="#8a96a3" strokeWidth={6} />
      <rect x={70} y={CY - 170} width={85} height={340} rx={18} fill="#c84b4b" opacity={0.85} />
      <rect x={155} y={CY - 170} width={85} height={340} fill="#3b66c4" opacity={0.85} />
      <rect x={240} y={CY - 46} width={110} height={92} rx={10} fill="#8a96a3" />
      {/* field lines from the magnet, stronger while the coil is a magnet too */}
      {[-1, 1].map((s) =>
        [0, 1, 2].map((i) => (
          <path key={`${s}${i}`} d={`M 240 ${CY + s * (60 + i * 30)} C 330 ${CY + s * (130 + i * 55)}, 330 ${CY + s * (40 + i * 10)}, 352 ${CY + s * 30}`} stroke={MINT} strokeWidth={4} fill="none" opacity={0.25 + 0.6 * coilGlow} strokeDasharray="10 10" strokeDashoffset={-t * 60} />
        ))
      )}
      <g transform={`translate(${d}, 0)`}>
        {/* voice coil: copper winding on a former, moves with the cone */}
        <rect x={300} y={CY - 70} width={86} height={140} rx={10} fill={COPPER} stroke={coilGlow > 0.2 ? MINT : "#9a5a2c"} strokeWidth={6 + 6 * coilGlow} />
        {Array.from({ length: 8 }, (_, i) => (
          <line key={i} x1={306 + i * 10.5} y1={CY - 68} x2={306 + i * 10.5} y2={CY + 68} stroke="#a85f2c" strokeWidth={4} />
        ))}
        {coilGlow > 0.02 && <rect x={290} y={CY - 82} width={106} height={164} rx={16} fill="none" stroke={MINT} strokeWidth={4} opacity={coilGlow * (0.6 + 0.4 * Math.sin(t * 12))} />}
        {/* paper cone and the soft surround */}
        <path d={`M 386 ${CY - 70} L ${X0} ${rimTop} L ${X0 + 14} ${rimTop} L ${X0 + 14} ${rimBot} L ${X0} ${rimBot} L 386 ${CY + 70} Z`} fill={PAPER} stroke="#c9b893" strokeWidth={6} />
        <path d={`M 400 ${CY - 60} L ${X0 - 4} ${rimTop + 22} M 400 ${CY + 60} L ${X0 - 4} ${rimBot - 22}`} stroke="#d8c8a6" strokeWidth={4} />
        <ellipse cx={X0 + 4} cy={CY} rx={18} ry={70} fill="#e3d5b6" stroke="#c9b893" strokeWidth={4} />
      </g>
      {/* push arrow on the coil: direction follows the current */}
      {Math.abs(push) > 0.05 && (
        <g transform={`translate(${343 + d}, ${CY - 170}) scale(${push > 0 ? 1 : -1}, 1)`} opacity={Math.min(1, Math.abs(push) * 1.4)}>
          <rect x={-60} y={-14} width={90} height={28} rx={8} fill={MINT} />
          <path d="M 30 -40 L 80 0 L 30 40 Z" fill={MINT} />
        </g>
      )}
    </g>
  );
};

// wires from the coil down to a source; dots move with the current
const Wires: React.FC<{ t: number; flow: number; dc: number }> = ({ t, flow, dc }) => {
  const pathTop = `M 330 ${CY + 70} L 330 ${CY + 330} L 690 ${CY + 330}`;
  const pathBot = `M 360 ${CY + 70} L 360 ${CY + 300} L 690 ${CY + 300}`;
  const dots = Array.from({ length: 9 }, (_, i) => {
    const s = (((i * 70 + flow) % 630) + 630) % 630;
    const p = s < 260 ? { x: 330, y: CY + 70 + s } : { x: 330 + (s - 260), y: CY + 330 };
    return <circle key={i} cx={p.x} cy={p.y} r={9} fill={MINT} />;
  });
  return (
    <g>
      <path d={pathTop} stroke={COPPER} strokeWidth={10} fill="none" />
      <path d={pathBot} stroke={COPPER} strokeWidth={10} fill="none" />
      {dots}
      {/* the source: a battery (steady) or a signal box (changing) */}
      <g transform={`translate(700, ${CY + 270})`}>
        <rect x={0} y={0} width={200} height={100} rx={18} fill="#1d3337" stroke={dc > 0.5 ? "#ffd166" : ACCENT} strokeWidth={6} />
        {dc > 0.5 ? (
          <g>
            <rect x={36} y={30} width={110} height={40} rx={8} fill="#ffd166" />
            <rect x={146} y={40} width={16} height={20} fill="#ffd166" />
          </g>
        ) : (
          <path d={Array.from({ length: 20 }, (_, i) => `${i ? "L" : "M"} ${24 + i * 8} ${50 - 26 * Math.sin(i * 0.9 + t * 9)}`).join(" ")} stroke={ACCENT} strokeWidth={6} fill="none" />
        )}
      </g>
    </g>
  );
};

const Label: React.FC<{ t: number }> = ({ t }) => {
  let text = "";
  let color = "#ffffff";
  if (t >= EAR.start + 0.2 && t < STEADY.start) { text = "TARGET: YOUR EAR"; color = ACCENT; }
  if (t >= STEADY.start + 0.3 && t < T_SILENCE - 0.1) text = "STEADY CURRENT";
  if (t >= T_SILENCE - 0.1 && t < COIL.start) { text = "SILENCE"; color = ACCENT; }
  if (t >= T_MAGNET - 0.1 && t < FLIP.start) { text = "COIL = MAGNET, PUSHED"; color = MINT; }
  if (t >= T_FLIPS - 0.1 && t < MUSIC.start) { text = "FLIP CURRENT, FLIP PUSH"; color = MINT; }
  if (t >= MUSIC.start + 0.6 && t < PAYOFF.start) { text = "HUNDREDS OF FLIPS A SECOND"; color = ACCENT; }
  if (!text) return null;
  return (
    <div style={{ position: "absolute", top: 1345, width: "100%", textAlign: "center", zIndex: 45 }}>
      <span style={{ fontFamily: FONT, fontWeight: 700, fontSize: 52, letterSpacing: 2, color, background: "rgba(5,14,16,0.86)", padding: "10px 26px", borderRadius: 20 }}>{text}</span>
    </div>
  );
};

export const SpeakerSing: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const d = coneX(t);
  const I = current(t);
  const dc = t >= STEADY.start && t < FLIP.start ? 1 : 0;
  const flow = dc ? (t - T_JUMPS) * 260 * (t > T_JUMPS ? 1 : 0) : d * 4;
  const coilGlow = Math.max(ramp(t, T_MAGNET - 0.3, T_MAGNET + 0.2) * (1 - ramp(t, MUSIC.end, PAYOFF.start + 0.3)), 0.35 * Math.abs(I) * (t < EAR.start || t > PAYOFF.start ? 1 : 0));
  const pushArrow = t >= COIL.start && t < PAYOFF.start ? I : 0;
  const hi = t >= EAR.start && t < STEADY.start ? 1 : 0;
  // eardrum: glows when a push of air arrives
  const arr = (tt: number) => coneX(tt - (EARX - X0) / C);
  const earGlow = Math.min(1, Math.abs(arr(t) - arr(t - 1 / 30)) / 4 + Math.max(0, arr(t)) / 40 + (t > T_MUSIC - 0.1 && t < PAYOFF.start ? 0.6 : 0));
  const silenceDim = ramp(t, T_SILENCE - 0.2, T_SILENCE + 0.2) * (1 - ramp(t, COIL.start, COIL.start + 0.3));

  // camera: wide on the whole path; zoom on the coil for the mechanism; wide again for the music and the loop
  const zIn = ramp(t, COIL.start - 0.2, COIL.start + 0.7) * (1 - ramp(t, FLIP.end - 0.4, MUSIC.start + 0.4));
  const zEar = ramp(t, EAR.start, EAR.start + 1.6) * (1 - ramp(t, STEADY.start - 0.2, STEADY.start + 0.6));
  const scale = mix(1.1 + 0.32 * zEar, mix(1.75, 1.98, ramp(t, COIL.start + 0.7, FLIP.end - 0.4, (x) => x)), zIn) * (1 + 0.04 * ramp(t, MUSIC.start, MUSIC.end) * (1 - ramp(t, PAYOFF.start, PAYOFF.start + 0.6)));
  const fx = mix(mix(548, 640, zEar), 330, zIn);
  const fy = mix(CY, CY - 30, zIn);
  const shake = (t > T_MUSIC - 0.1 && t < PAYOFF.start ? 5 : 0) * Math.sin(t * 90);
  const hitFlash = Math.max(0, 1 - Math.abs(t - 0.55) / 0.12) * 0.3 + Math.max(0, 1 - Math.abs(t - T_MUSIC - 0.1) / 0.18) * 0.35 + Math.max(0, 1 - Math.abs(t - T_JUMPS - 0.05) / 0.12) * 0.25;

  return (
    <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 46%, #17363a 0%, ${BG} 70%)` }}>
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        <g transform={`translate(${540 + shake}, ${960}) scale(${scale}) translate(${-fx}, ${-fy})`}>
          <g opacity={1 - 0.45 * silenceDim}>
            <Air t={t} hi={hi} />
          </g>
          <Ear glow={earGlow} />
          <Wires t={t} flow={flow} dc={dc} />
          <Speaker t={t} d={d} coilGlow={coilGlow} push={pushArrow} />
        </g>
      </svg>
      <AbsoluteFill style={{ background: "radial-gradient(circle at 60% 47%, #ffffff 0%, #ffc2dc 40%, rgba(0,0,0,0) 80%)", opacity: hitFlash }} />
      {t >= HOOK.end + 0.2 && t < STEADY.start && (
        <div style={{ position: "absolute", top: 250, left: 56, zIndex: 40, fontFamily: FONT, fontSize: 34, fontWeight: 700, letterSpacing: 2, color: "#cfeee8", background: "rgba(5,14,16,0.72)", padding: "8px 20px", borderRadius: 14 }}>
          SIMPLIFIED · SLOWED DOWN
        </div>
      )}
      <Label t={t} />
      <HookTitle lines={["MAGNET, WIRE,", "PAPER.", "WHO'S SINGING?"]} until={HOOK.end} accent={ACCENT} top={170} />
      <SeriesTag name="How It Works" n={39} accent={ACCENT} from={HOOK.end + 0.2} until={HOOK.end + 2} />
      <Captions lines={timeline.lines} top={1440} accent={ACCENT} from={HOOK.end + 0.2} />
      <SeriesOutro name="How It Works" next={40} accent={ACCENT} />
      <Audio src={staticFile("speaker-sing/narration.wav")} />
      <Audio src={staticFile("speaker-sing/bed.wav")} volume={0.6} />
    </AbsoluteFill>
  );
};
