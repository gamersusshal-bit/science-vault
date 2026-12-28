import React, { useLayoutEffect } from "react";
import { AbsoluteFill, Audio, Easing, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Captions, Line } from "../../primitives/Captions";
import { HookTitle } from "../../primitives/HookTitle";
import { SeriesTag } from "../../primitives/SeriesTag";
import { SeriesOutro } from "../../primitives/SeriesOutro";
import { Stage3D } from "../../primitives/three/Stage3D";
import { FONT, useFonts } from "../../primitives/useFonts";
import timelineJson from "../../../videos/zipper-lock/timeline.json";

// 3D look (PLAYBOOK 2g test, technology on even dates). Palette: indigo denim, brass teeth, gunmetal slider,
// mint-green accent for the Y channel and the locked bumps. A generic zipper from simple shapes, enlarged; not any brand.
const timeline = timelineJson as { duration: number; lines: Line[] };
const line = (id: string) => timeline.lines.find((l) => l.id === id)!;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z']/g, "");
const at = (id: string, w: string) => line(id).words.find((x) => norm(x.text).startsWith(w))!.start;

const ACCENT = "#3ee6a0";
const BG = "#0e1630";
const BRASS = "#d9a640";
const DENIM = "#2c4a86";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.inOut(Easing.cubic);
const ramp = (t: number, a: number, b: number, e: (x: number) => number = ease) => interpolate(t, [a, b], [0, 1], { ...clamp, easing: e });
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const mixV = (a: number[], b: number[], k: number) => a.map((v, i) => mix(v, b[i], k)) as [number, number, number];

const HOOK = line("hook");
const TOP = line("top");
const DOWN = line("down");
const BUMP = line("bump");
const STRANGE = line("strange");
const HOLD = line("hold");
const PAYOFF = line("payoff");
const END = timeline.duration;
const T_LOCKED = at("hook", "locked");
const T_HITS = at("top", "hits");
const T_FORKS = at("down", "forks");
const T_SQUEEZES = at("bump", "squeezes");
const T_HOLDS = at("strange", "holds");
const T_PULL = at("hold", "pull");
const T_HOLD = at("hold", "hold");

const PITCH = 0.5;
const N = 22; // teeth per side
const Y_TOP = N * PITCH + 0.1; // top stop
const Y0 = 1.6; // slider height on frame 0 and the last frame

// slider height over time
const sliderY = (t: number) => {
  let y = Y0;
  y = mix(y, 5.6, ramp(t, 0.05, 0.85, Easing.out(Easing.cubic)));
  y = mix(y, Y_TOP - 0.5, ramp(t, TOP.start + 0.3, T_HITS + 0.15, Easing.inOut(Easing.quad)));
  y = mix(y, 1.0, ramp(t, DOWN.start + 0.15, T_FORKS + 0.6, Easing.inOut(Easing.quad)));
  y = mix(y, 4.2, ramp(t, BUMP.start + 0.1, BUMP.end, (x) => x));
  y = mix(y, Y_TOP - 0.5, ramp(t, STRANGE.start, STRANGE.start + 0.9, Easing.inOut(Easing.quad)));
  y = mix(y, Y0, ramp(t, PAYOFF.start + 0.4, END - 0.1, Easing.inOut(Easing.quad)));
  return y;
};
// slider visibility: it vanishes for "holds nothing" and comes back for the loop
const sliderOn = (t: number) => 1 - ramp(t, T_HOLDS - 0.3, T_HOLDS + 0.4) * (1 - ramp(t, PAYOFF.start - 0.1, PAYOFF.start + 0.4));

// how far apart the two sides are at height y (above the slider they fork into a V)
const openAt = (y: number, ys: number) => Math.min(1.5, Math.max(0, (y - (ys + 0.25)) * 0.32));

const Rig: React.FC<{ pos: number[]; look: number[]; fov: number }> = ({ pos, look, fov }) => {
  const { camera } = useThree();
  useLayoutEffect(() => {
    camera.position.set(pos[0], pos[1], pos[2]);
    camera.up.set(0, 1, 0);
    camera.lookAt(look[0], look[1], look[2]);
    (camera as THREE.PerspectiveCamera).fov = fov;
    camera.updateProjectionMatrix();
  });
  return null;
};

// one tooth: neck from the tape to the middle, a head in the middle with a bump on top and a hollow underneath
const Tooth: React.FC<{ side: number; glow: number; xray: number }> = ({ side, glow, xray }) => (
  <group>
    <mesh position={[side * 0.36, 0, 0]} castShadow receiveShadow>
      <boxGeometry args={[0.5, 0.2, 0.26]} />
      <meshStandardMaterial color={BRASS} metalness={0.75} roughness={0.28} transparent opacity={1 - 0.55 * xray} />
    </mesh>
    <mesh position={[side * 0.04, 0, 0]} castShadow receiveShadow>
      <boxGeometry args={[0.3, 0.22, 0.34]} />
      <meshStandardMaterial color={BRASS} metalness={0.75} roughness={0.25} transparent opacity={1 - 0.55 * xray} />
    </mesh>
    {/* bump on top of the head */}
    <mesh position={[side * 0.04, 0.12, 0]} castShadow>
      <sphereGeometry args={[0.075, 18, 12]} />
      <meshStandardMaterial color={glow > 0.02 ? ACCENT : "#e8b850"} emissive={ACCENT} emissiveIntensity={glow * 0.9} metalness={0.5} roughness={0.3} />
    </mesh>
    {/* hollow underneath */}
    <mesh position={[side * 0.04, -0.111, 0]} rotation={[Math.PI / 2, 0, 0]}>
      <circleGeometry args={[0.08, 18]} />
      <meshBasicMaterial color="#2a1a04" side={THREE.DoubleSide} />
    </mesh>
  </group>
);

const Zipper: React.FC<{ t: number; ys: number; pull: number; glow: number; xray: number }> = ({ t, ys, pull, glow, xray }) => {
  const teeth: React.ReactNode[] = [];
  for (const side of [-1, 1]) {
    for (let i = 0; i < N; i++) {
      const y = i * PITCH + (side > 0 ? PITCH / 2 : 0) + 0.2;
      const o = openAt(y, ys);
      const tug = pull * 0.025 * Math.sin(Math.min(1, (y / Y_TOP)) * Math.PI) * (1 + 0.3 * Math.sin(t * 30));
      const x = side * (o + tug);
      const tilt = side * Math.min(0.35, o * 0.35);
      // lock flash right after the slider passes this tooth on the way up
      const near = Math.max(0, 1 - Math.abs(y - (ys - 0.3)) / 0.6);
      teeth.push(
        <group key={`${side}-${i}`}>
          <group position={[x, y, 0]} rotation={[0, 0, tilt]}>
            <Tooth side={side} glow={Math.max(glow, near * Math.max(xray, t < 1.0 ? 1 : 0))} xray={xray * (Math.abs(y - ys) < 1.2 ? 1 : 0)} />
          </group>
          {/* tape segment (not tilted, so the tape reads as one strip) */}
          <mesh position={[x + side * 1.4, y, -0.02]} receiveShadow castShadow>
            <boxGeometry args={[1.6, PITCH + 0.04, 0.08]} />
            <meshStandardMaterial color={DENIM} roughness={0.95} />
          </mesh>
        </group>
      );
    }
  }
  return <group>{teeth}</group>;
};

// the slider: a gunmetal body with a Y-shaped channel (fork at the top, stem at the bottom), and a pull tab
const Slider: React.FC<{ ys: number; on: number; xray: number; yGlow: number }> = ({ ys, on, xray, yGlow }) => {
  if (on <= 0.01) return null;
  const o = on * (1 - 0.7 * xray);
  return (
    <group position={[0, ys + 0.35, 0]} scale={0.95 + 0.05 * on}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[1.5, 1.25, 0.62]} />
        <meshStandardMaterial color="#5d6478" metalness={0.85} roughness={0.25} transparent opacity={o} depthWrite={xray < 0.5} />
      </mesh>
      {/* the Y channel drawn on the front face */}
      {[
        { p: [0, -0.3, 0.32], r: 0, l: 0.65 },
        { p: [-0.32, 0.3, 0.32], r: 0.75, l: 0.85 },
        { p: [0.32, 0.3, 0.32], r: -0.75, l: 0.85 },
      ].map((s, i) => (
        <mesh key={i} position={s.p as [number, number, number]} rotation={[0, 0, s.r]}>
          <boxGeometry args={[0.1, s.l, 0.02]} />
          <meshBasicMaterial color={ACCENT} transparent opacity={on * (0.25 + 0.75 * yGlow)} />
        </mesh>
      ))}
      {/* pull tab */}
      <mesh position={[0, -0.75, 0.42]} rotation={[0.25, 0, 0]} castShadow>
        <boxGeometry args={[0.42, 1.1, 0.08]} />
        <meshStandardMaterial color="#6c7389" metalness={0.85} roughness={0.3} transparent opacity={on} />
      </mesh>
    </group>
  );
};

const TopStop: React.FC<{ glow: number }> = ({ glow }) => (
  <group position={[0, Y_TOP + 0.05, 0]}>
    {[-1, 1].map((s) => (
      <mesh key={s} position={[s * 0.35, 0, 0]} castShadow>
        <boxGeometry args={[0.32, 0.2, 0.34]} />
        <meshStandardMaterial color={BRASS} metalness={0.75} roughness={0.3} />
      </mesh>
    ))}
    <mesh position={[0, 0.02, 0.2]}>
      <torusGeometry args={[0.75, 0.05, 10, 40]} />
      <meshBasicMaterial color={ACCENT} transparent opacity={glow} />
    </mesh>
  </group>
);

// big arrows pulling the two sides apart
const PullArrow: React.FC<{ side: number; k: number; t: number }> = ({ side, k, t }) =>
  k > 0.01 ? (
    <group position={[side * (0.72 + 0.22 * k + 0.04 * Math.sin(t * 30)), 5.4, 0.75]} rotation={[0, 0, -side * Math.PI / 2]}>
      <mesh position={[0, 0.3, 0]}>
        <cylinderGeometry args={[0.11, 0.11, 0.6, 16]} />
        <meshStandardMaterial color={ACCENT} emissive={ACCENT} emissiveIntensity={0.5} transparent opacity={k} />
      </mesh>
      <mesh position={[0, 0.75, 0]}>
        <coneGeometry args={[0.26, 0.36, 20]} />
        <meshStandardMaterial color={ACCENT} emissive={ACCENT} emissiveIntensity={0.5} transparent opacity={k} />
      </mesh>
    </group>
  ) : null;

type Shot = { pos: number[]; look: number[]; fov: number };
const blend = (a: Shot, b: Shot, k: number): Shot => ({ pos: mixV(a.pos, b.pos, k), look: mixV(a.look, b.look, k), fov: mix(a.fov, b.fov, k) });
const WIDE: Shot = { pos: [3.2, 6.0, 12.5], look: [0, 5.6, 0], fov: 44 };
const closeUp = (ys: number): Shot => ({ pos: [1.5, ys + 1.4, 3.3], look: [0, ys + 0.6, 0], fov: 40 });
const HOOKSHOT: Shot = { pos: [2.7, 4.6, 7.6], look: [0, 3.9, 0], fov: 44 };
const FRONT: Shot = { pos: [0.4, 5.6, 10.2], look: [0, 5.4, 0], fov: 44 };

const camAt = (t: number, ys: number): Shot => {
  let s = HOOKSHOT;
  s = blend(s, WIDE, ramp(t, TOP.start - 0.1, TOP.start + 0.9));
  s = blend(s, closeUp(ys), ramp(t, BUMP.start - 0.3, BUMP.start + 0.6));
  s = blend(s, { pos: [2.6, ys - 1.0, 6.4], look: [0, ys - 1.7, 0], fov: 44 }, ramp(t, STRANGE.start - 0.2, STRANGE.start + 0.6));
  s = blend(s, FRONT, ramp(t, HOLD.start - 0.4, HOLD.start + 0.4));
  s = blend(s, { pos: [0.2, 5.5, 8.8], look: [0, 5.4, 0], fov: 44 }, ramp(t, HOLD.start + 0.4, HOLD.end, (x) => x));
  s = blend(s, HOOKSHOT, ramp(t, PAYOFF.start + 0.2, END - 0.4));
  return s;
};

const Label: React.FC<{ t: number }> = ({ t }) => {
  let text = "";
  let color = "#ffffff";
  if (t >= TOP.start + 0.3 && t < DOWN.start) { text = t >= T_HITS + 0.2 ? "ALL LOCKED" : "TARGET: TOP STOP"; color = ACCENT; }
  if (t >= T_FORKS - 0.2 && t < BUMP.start) text = "THE Y FORKS THEM APART";
  if (t >= T_SQUEEZES && t < STRANGE.start) { text = "BUMP INTO HOLLOW"; color = ACCENT; }
  if (t >= T_HOLDS - 0.2 && t < HOLD.start) text = "NO SLIDER";
  if (t >= T_HOLD - 0.1 && t < PAYOFF.start) { text = "STILL LOCKED"; color = ACCENT; }
  if (!text) return null;
  return (
    <div style={{ position: "absolute", top: 1250, width: "100%", textAlign: "center", zIndex: 45 }}>
      <span style={{ fontFamily: FONT, fontWeight: 700, fontSize: 56, letterSpacing: 3, color, background: "rgba(8,12,30,0.82)", padding: "10px 28px", borderRadius: 20 }}>{text}</span>
    </div>
  );
};

export const ZipperLock: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const ys = sliderY(t);
  const on = sliderOn(t);
  const xray = ramp(t, BUMP.start - 0.2, BUMP.start + 0.4) * (1 - ramp(t, STRANGE.start - 0.2, STRANGE.start + 0.2));
  const yGlow = Math.max(ramp(t, T_FORKS - 0.3, T_FORKS) * (1 - ramp(t, BUMP.end - 0.2, BUMP.end + 0.2)), 0);
  const pull = ramp(t, T_PULL, T_PULL + 0.6) * (1 - ramp(t, PAYOFF.start - 0.2, PAYOFF.start + 0.3));
  const glow = ramp(t, T_HOLD - 0.15, T_HOLD + 0.2) * (1 - ramp(t, PAYOFF.start, PAYOFF.start + 0.5));
  const stopGlow = ramp(t, TOP.start + 0.2, TOP.start + 0.6) * (1 - ramp(t, DOWN.start, DOWN.start + 0.4)) * (0.6 + 0.4 * Math.sin(t * 8));

  const shot = camAt(t, ys);
  const kick = (t0: number, a: number) => (t > t0 ? a * Math.exp(-(t - t0) * 7) : 0);
  const shakeAmt = kick(0.85, 0.06) + kick(T_HITS + 0.15, 0.07) + kick(T_HOLD, 0.06) + 0.012 * pull;
  const camPos = [shot.pos[0] + Math.sin(t * 71) * shakeAmt, shot.pos[1] + Math.cos(t * 67) * shakeAmt, shot.pos[2]];
  const flash = Math.max(0, 1 - Math.abs(t - 0.88) / 0.12) * 0.35 + Math.max(0, 1 - Math.abs(t - T_HITS - 0.15) / 0.12) * 0.35;

  return (
    <AbsoluteFill style={{ background: BG }}>
      <Stage3D background={BG} dpr={0.6} camera={{ position: [2, 3, 5], fov: 44 }}>
        <Rig pos={camPos} look={shot.look} fov={shot.fov} />
        <fog attach="fog" args={[BG, 14, 34]} />
        <spotLight position={[3, 12, 7]} angle={0.7} penumbra={0.6} intensity={30} color="#fff1dc" castShadow />
        <pointLight position={[-3, 4, 4]} intensity={6} distance={16} color="#9cc4ff" />
        {/* the jacket behind: denim panel with stitching */}
        <mesh position={[0, 5, -0.35]} receiveShadow>
          <planeGeometry args={[40, 40]} />
          <meshStandardMaterial color="#1a2b52" roughness={1} />
        </mesh>
        {Array.from({ length: 16 }, (_, i) => (
          <mesh key={i} position={[-12 + i * 1.6, 5, -0.33]}>
            <planeGeometry args={[0.03, 40]} />
            <meshBasicMaterial color="#24396a" />
          </mesh>
        ))}
        <Zipper t={t} ys={ys} pull={pull} glow={glow} xray={xray} />
        <Slider ys={ys} on={on} xray={xray} yGlow={yGlow} />
        <TopStop glow={stopGlow} />
        <PullArrow side={-1} k={pull} t={t} />
        <PullArrow side={1} k={pull} t={t} />
      </Stage3D>
      <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 45%, #ffffff 0%, #c8ffe9 50%, rgba(0,0,0,0) 100%)", opacity: flash }} />
      {t >= BUMP.start && t < STRANGE.start && (
        <div style={{ position: "absolute", top: 250, left: 56, zIndex: 40, fontFamily: FONT, fontSize: 34, fontWeight: 700, letterSpacing: 2, color: "#d4e4ff", background: "rgba(8,12,30,0.7)", padding: "8px 20px", borderRadius: 14 }}>
          SEE-THROUGH · SIMPLIFIED
        </div>
      )}
      <Label t={t} />
      <HookTitle lines={["ONE PULL.", "EVERY TOOTH", "LOCKED. HOW?"]} until={HOOK.end} accent={ACCENT} top={170} />
      <SeriesTag name="How It Works" n={38} accent={ACCENT} from={HOOK.end + 0.2} until={HOOK.end + 2} />
      <Captions lines={timeline.lines} top={1440} accent={ACCENT} from={HOOK.end + 0.2} />
      <SeriesOutro name="How It Works" next={39} accent={ACCENT} />
      <Audio src={staticFile("zipper-lock/narration.wav")} />
      <Audio src={staticFile("zipper-lock/bed.wav")} volume={0.6} />
    </AbsoluteFill>
  );
};
