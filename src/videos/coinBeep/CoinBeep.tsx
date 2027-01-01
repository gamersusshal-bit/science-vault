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
import timelineJson from "../../../videos/coin-beep/timeline.json";

// 3D (PLAYBOOK 2g). A model metal detector coil sweeping a night beach, with the sand cut away to show a buried
// coin and a pebble. Palette: moonlit navy, pale sand, electric cyan pulses, coral echo, gold coin. SIMPLIFIED:
// fields drawn as rings (cyan down, coral back up), swirling currents drawn as light moving in the coin.
const timeline = timelineJson as { duration: number; lines: Line[] };
const line = (id: string) => timeline.lines.find((l) => l.id === id)!;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z'-]/g, "");
const at = (id: string, w: string) => line(id).words.find((x) => norm(x.text).startsWith(w))!.start;

const ACCENT = "#38e1ff";
const ECHO = "#ff5a7a";
const GOLD = "#f2c14e";
const BG = "#0a0f2a";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.inOut(Easing.cubic);
const ramp = (t: number, a: number, b: number, e: (x: number) => number = ease) => interpolate(t, [a, Math.max(b, a + 0.01)], [0, 1], { ...clamp, easing: e });
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const mixV = (a: number[], b: number[], k: number) => a.map((v, i) => mix(v, b[i], k)) as [number, number, number];

const HOOK = line("hook");
const PEBBLE = line("pebble");
const PULSE = line("pulse");
const SWIRL = line("swirl");
const STRANGE = line("strange");
const ECHOL = line("echo");
const PAYOFF = line("payoff");
const END = timeline.duration;
const T_SILENT = at("pebble", "silent");
const T_FIRES = at("pulse", "fires");
const T_HITS = at("swirl", "hits");
const T_SWIRLING = at("swirl", "swirling");
const T_MAGNET = at("strange", "magnet");
const T_REACHES = at("echo", "reaches");
const T_BEEPS = at("echo", "beeps");
const BEEP0 = 0.35;
const LOOP = END - 0.9;

const COIN = new THREE.Vector3(1.2, -0.75, 0.55);
const PEB = new THREE.Vector3(-2.0, -0.6, 0.55);
const COIL_Y = 0.32;
const COIL_R = 0.75;

// ---------- story curves ----------
const coilXAt = (t: number) => {
  if (t >= LOOP) return mix(COIN.x, -0.5, ramp(t, LOOP + 0.1, END, Easing.in(Easing.quad)));
  if (t < PEBBLE.start) return mix(-0.5, COIN.x, ramp(t, 0, BEEP0, Easing.out(Easing.quad)));
  if (t < PULSE.start) return mix(COIN.x, PEB.x, ramp(t, PEBBLE.start, PEBBLE.start + 1.3));
  return mix(PEB.x, COIN.x, ramp(t, PULSE.start + 0.2, SWIRL.start + 0.1, Easing.inOut(Easing.quad)));
};
// coin currents 0..1
const eddyAt = (t: number) => {
  if (t < PEBBLE.start) return ramp(t, BEEP0 - 0.08, BEEP0 + 0.08) * (1 - ramp(t, HOOK.end, PEBBLE.start + 0.3));
  if (t < SWIRL.start) return 0;
  return ramp(t, T_HITS, T_SWIRLING + 0.4) * (1 - ramp(t, LOOP + 0.2, END - 0.15));
};
// echo rings on/off
const echoOn = (t: number) => (t < PEBBLE.start + 0.2 ? ramp(t, BEEP0 - 0.15, BEEP0) * (1 - ramp(t, HOOK.end, PEBBLE.start + 0.2)) : ramp(t, T_MAGNET - 0.3, T_MAGNET + 0.2) * (1 - ramp(t, LOOP + 0.2, END - 0.15)));
const beepTimes = [BEEP0, T_BEEPS];
const beepAmt = (t: number) => Math.max(...beepTimes.map((b) => (t >= b ? Math.exp(-(t - b) * 4) : 0)));
const signalAt = (t: number, cx: number) => {
  const near = Math.max(0, 1 - Math.abs(cx - COIN.x) / 3.2);
  let s = 0.08 + 0.55 * near * near * (t > PULSE.start ? 1 : 0);
  if (t >= STRANGE.start) s = Math.max(s, 0.6);
  return Math.min(1, s + beepAmt(t));
};

// ---------- camera ----------
type Shot = { pos: number[]; look: number[]; fov: number };
const blend = (a: Shot, b: Shot, k: number): Shot => ({ pos: mixV(a.pos, b.pos, k), look: mixV(a.look, b.look, k), fov: mix(a.fov, b.fov, k) });
const camAt = (t: number, cx: number): Shot => {
  const START: Shot = { pos: [1.2, 0.8, 4.0], look: [1.2, -0.55, 0.3], fov: 50 };
  const OPEN: Shot = { pos: [1.35, 0.8, 4.4], look: [1.2, -0.5, 0.3], fov: 50 };
  const FOLLOW: Shot = { pos: [cx, 1.0, 4.4], look: [cx, -0.3, 0.3], fov: 50 };
  const PULSE_S: Shot = { pos: [cx + 0.35, 0.35, 2.9], look: [cx, -0.3, 0.3], fov: 48 };
  const COIN_S: Shot = { pos: [1.75, -0.35, 2.7], look: [1.2, -0.6, 0.5], fov: 48 };
  const MID: Shot = { pos: [1.8, 0.1, 3.9], look: [1.2, -0.3, 0.45], fov: 50 };
  const ECHO_S: Shot = { pos: [0.9, 0.45, 3.9], look: [1.2, -0.8, 0.35], fov: 50 };
  let s = blend(START, OPEN, ramp(t, 0, HOOK.end, (x) => x));
  s = blend(s, FOLLOW, ramp(t, PEBBLE.start - 0.1, PEBBLE.start + 0.7));
  s = blend(s, PULSE_S, ramp(t, PULSE.start, T_FIRES + 0.5));
  s = blend(s, COIN_S, ramp(t, SWIRL.start - 0.15, T_HITS + 0.3));
  s = blend(s, MID, ramp(t, STRANGE.start, STRANGE.start + 1.0));
  s = blend(s, ECHO_S, ramp(t, ECHOL.start - 0.2, T_REACHES + 0.2));
  s = blend(s, OPEN, ramp(t, PAYOFF.start + 0.2, LOOP));
  s = blend(s, START, ramp(t, LOOP, END - 0.03));
  return s;
};

const Rig: React.FC<Shot> = ({ pos, look, fov }) => {
  const { camera } = useThree();
  useLayoutEffect(() => {
    camera.position.set(pos[0], pos[1], pos[2]);
    camera.lookAt(look[0], look[1], look[2]);
    (camera as THREE.PerspectiveCamera).fov = fov;
    camera.updateProjectionMatrix();
  });
  return null;
};

const rand = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

// ---------- objects ----------
const Beach: React.FC = () => (
  <group>
    {/* opaque top of the sand, with a few ripples */}
    <mesh position={[0, -0.05, -2.5]} receiveShadow>
      <boxGeometry args={[14, 0.1, 7]} />
      <meshStandardMaterial color="#c9a46a" roughness={0.95} />
    </mesh>
    {Array.from({ length: 10 }, (_, i) => (
      <mesh key={i} position={[-5 + i * 1.1 + rand(i) * 0.4, 0.005, -1.5 + rand(i + 3) * 2.3]} rotation={[-Math.PI / 2, 0, rand(i + 7)]}>
        <planeGeometry args={[0.9, 0.05]} />
        <meshStandardMaterial color="#a9874f" />
      </mesh>
    ))}
    {/* cut-away body of sand: see-through so the buried things show */}
    <mesh position={[0, -1.2, -2.5]}>
      <boxGeometry args={[14, 2.2, 7]} />
      <meshStandardMaterial color="#8d6c3e" roughness={1} transparent opacity={0.42} depthWrite={false} />
    </mesh>
    {/* layered stripes on the cut face */}
    {[-0.35, -0.9, -1.5, -2.0].map((y, i) => (
      <mesh key={i} position={[0, y, 1.005]}>
        <planeGeometry args={[14, 0.06]} />
        <meshBasicMaterial color="#d8b77e" transparent opacity={0.35} />
      </mesh>
    ))}
    {/* sand grains speckle on the cut face */}
    {Array.from({ length: 60 }, (_, i) => (
      <mesh key={`g${i}`} position={[-6 + 12 * rand(i + 20), -0.15 - 2.0 * rand(i + 40), 1.01]}>
        <circleGeometry args={[0.02 + 0.03 * rand(i + 60), 8]} />
        <meshBasicMaterial color="#e5c892" transparent opacity={0.5} />
      </mesh>
    ))}
    {/* sea and moon far behind */}
    <mesh position={[0, -0.2, -14]}>
      <planeGeometry args={[60, 6]} />
      <meshBasicMaterial color="#13245a" />
    </mesh>
    <mesh position={[4.5, 5.5, -20]}>
      <sphereGeometry args={[1.2, 32, 20]} />
      <meshBasicMaterial color="#f4f1dc" />
    </mesh>
  </group>
);

const Coil: React.FC<{ x: number; glow: number }> = ({ x, glow }) => (
  <group position={[x, COIL_Y, 0.3]}>
    <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
      <torusGeometry args={[COIL_R, 0.09, 20, 64]} />
      <meshStandardMaterial color="#20242e" roughness={0.4} metalness={0.5} emissive={ACCENT} emissiveIntensity={0.25 + 1.6 * glow} />
    </mesh>
    <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
      <torusGeometry args={[COIL_R * 0.72, 0.03, 10, 64]} />
      <meshBasicMaterial color={ACCENT} transparent opacity={0.6 + 0.4 * glow} />
    </mesh>
    {/* shaft up out of frame */}
    <mesh position={[-0.35, 1.7, -0.5]} rotation={[0.3, 0, 0.2]}>
      <cylinderGeometry args={[0.05, 0.05, 3.6, 12]} />
      <meshStandardMaterial color="#3a3f4c" metalness={0.6} roughness={0.35} />
    </mesh>
    <mesh position={[0, 0.08, 0]}>
      <boxGeometry args={[0.25, 0.12, 0.25]} />
      <meshStandardMaterial color="#2b303c" />
    </mesh>
  </group>
);

const Coin: React.FC<{ t: number; eddy: number }> = ({ t, eddy }) => (
  <group position={COIN} rotation={[0.55, 0.2, 0]}>
    <mesh castShadow>
      <cylinderGeometry args={[0.42, 0.42, 0.08, 48]} />
      <meshStandardMaterial color={GOLD} metalness={0.9} roughness={0.25} emissive="#ff9a00" emissiveIntensity={0.06 + 0.4 * eddy} />
    </mesh>
    <mesh position={[0, 0.045, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[0.3, 0.34, 48]} />
      <meshStandardMaterial color="#d9a531" metalness={0.9} roughness={0.3} />
    </mesh>
    {/* swirling current: light racing round the coin */}
    {eddy > 0.02 &&
      [0.14, 0.24, 0.34].map((rr, k) =>
        Array.from({ length: 8 }, (_, i) => {
          const a = t * (5 - k) + (i / 8) * Math.PI * 2;
          return (
            <mesh key={`${k}-${i}`} position={[Math.cos(a) * rr, 0.06, Math.sin(a) * rr]}>
              <sphereGeometry args={[0.03, 8, 6]} />
              <meshBasicMaterial color="#fff3b0" transparent opacity={eddy} />
            </mesh>
          );
        })
      )}
  </group>
);

const Pebble: React.FC = () => (
  <group position={PEB}>
    <mesh scale={[1.2, 0.7, 0.9]} castShadow>
      <sphereGeometry args={[0.36, 24, 16]} />
      <meshStandardMaterial color="#7b7d82" roughness={0.85} />
    </mesh>
  </group>
);

// cyan rings heading down from the coil
const Pulses: React.FC<{ t: number; x: number; on: number }> = ({ t, x, on }) => {
  if (on < 0.02) return null;
  const period = 0.42;
  return (
    <group>
      {Array.from({ length: 3 }, (_, i) => {
        const u = ((t / period + i / 3) % 1);
        const d = u * 1.7;
        return (
          <mesh key={i} position={[x, COIL_Y - 0.1 - d, 0.45]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[COIL_R * (0.9 + 0.5 * u), 0.03, 8, 48]} />
            <meshBasicMaterial color={ACCENT} transparent opacity={on * (1 - u)} depthWrite={false} />
          </mesh>
        );
      })}
    </group>
  );
};

// coral rings rising from the coin to the coil
const Echoes: React.FC<{ t: number; on: number }> = ({ t, on }) => {
  if (on < 0.02) return null;
  const period = 0.5;
  return (
    <group>
      {Array.from({ length: 3 }, (_, i) => {
        const u = ((t / period + i / 3) % 1);
        const d = u * (COIL_Y - COIN.y - 0.1);
        return (
          <mesh key={i} position={[COIN.x, COIN.y + 0.1 + d, 0.5]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.42 + 0.35 * u, 0.035, 8, 48]} />
            <meshBasicMaterial color={ECHO} transparent opacity={on * (0.35 + 0.65 * u) * (u > 0.92 ? (1 - u) / 0.08 : 1)} depthWrite={false} />
          </mesh>
        );
      })}
    </group>
  );
};

const BeepRing: React.FC<{ t: number; t0: number; x: number }> = ({ t, t0, x }) => {
  const a = t - t0;
  if (a < -0.0 || a > 0.7) return null;
  return (
    <mesh position={[x, COIL_Y, 0.9]}>
      <ringGeometry args={[0.3 + a * 3.2, 0.5 + a * 3.2, 64]} />
      <meshBasicMaterial color="#e8fbff" transparent opacity={1 - a / 0.7} side={THREE.DoubleSide} depthWrite={false} />
    </mesh>
  );
};

const Label: React.FC<{ t: number }> = ({ t }) => {
  let text = "";
  if (t >= T_SILENT - 0.3 && t < PULSE.start) text = "PEBBLE: NO ECHO";
  if (t >= T_FIRES && t < SWIRL.start) text = "MAGNETIC PULSES";
  if (t >= T_SWIRLING - 0.3 && t < STRANGE.start) text = "CURRENTS SWIRL IN METAL";
  if (t >= T_MAGNET - 0.2 && t < ECHOL.start) text = "THE COIN'S OWN MAGNET";
  if (t >= T_BEEPS - 0.05 && t < PAYOFF.start) text = "ECHO HEARD: BEEP!";
  if (!text) return null;
  return (
    <div style={{ position: "absolute", top: 1250, width: "100%", textAlign: "center", zIndex: 45 }}>
      <span style={{ fontFamily: FONT, fontWeight: 700, fontSize: 50, letterSpacing: 1.5, color: "#fff", background: "rgba(8,12,34,0.88)", padding: "10px 26px", borderRadius: 20, border: `3px solid ${ACCENT}` }}>{text}</span>
    </div>
  );
};

const Signal: React.FC<{ s: number; vis: number }> = ({ s, vis }) => {
  if (vis < 0.01) return null;
  const n = Math.round(s * 12);
  return (
    <div style={{ position: "absolute", top: 240, left: 56, width: 560, height: 150, opacity: vis, zIndex: 40 }}>
      <div style={{ position: "absolute", inset: 0, background: "rgba(8,12,34,0.78)", borderRadius: 24, border: "2px solid rgba(255,255,255,0.15)" }} />
      <div style={{ position: "absolute", left: 26, top: 14, fontFamily: FONT, fontWeight: 700, fontSize: 34, letterSpacing: 2, color: "#d6f6ff" }}>SIGNAL</div>
      <div style={{ position: "absolute", left: 26, top: 66, display: "flex", gap: 8, alignItems: "flex-end" }}>
        {Array.from({ length: 12 }, (_, i) => (
          <div key={i} style={{ width: 32, height: 24 + i * 3, borderRadius: 6, background: i < n ? (i >= 8 ? ECHO : ACCENT) : "rgba(56,225,255,0.14)" }} />
        ))}
      </div>
    </div>
  );
};

export const CoinBeep: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const cx = coilXAt(t);
  const eddy = eddyAt(t);
  const echo = echoOn(t);
  const beep = beepAmt(t);
  const pulsesOn = t < PEBBLE.start ? 0.6 : ramp(t, PEBBLE.start + 0.3, PEBBLE.start + 0.6);
  const shot = camAt(t, cx);
  const kick = (t0: number, a: number) => (t > t0 ? a * Math.exp(-(t - t0) * 7) : 0);
  const shakeAmt = kick(BEEP0, 0.05) + kick(T_BEEPS, 0.06);
  const camPos = [shot.pos[0] + Math.sin(t * 71) * shakeAmt, shot.pos[1] + Math.cos(t * 67) * shakeAmt, shot.pos[2]];
  const sigVis = ramp(t, PEBBLE.start, PEBBLE.start + 0.4) * (1 - ramp(t, SWIRL.start, SWIRL.start + 0.3)) + ramp(t, ECHOL.start - 0.3, ECHOL.start) * (1 - ramp(t, PAYOFF.start, PAYOFF.start + 0.4));

  return (
    <AbsoluteFill style={{ background: BG }}>
      <Stage3D background={BG} dpr={0.6} camera={{ position: [1.2, 0.8, 4.0], fov: 50 }}>
        <Rig pos={camPos} look={shot.look} fov={shot.fov} />
        <pointLight position={[cx, COIL_Y + 0.4, 0.8]} intensity={4 + 14 * beep} distance={4} color={ACCENT} />
        <pointLight position={[COIN.x, COIN.y + 0.3, 1.2]} intensity={1 + 3 * eddy} distance={2.5} color="#ffcf5a" />
        <pointLight position={[-3, 3, 4]} intensity={8} distance={14} color="#b9c8ff" />
        <Beach />
        <Pebble />
        <Coin t={t} eddy={eddy} />
        <Pulses t={t} x={cx} on={pulsesOn} />
        <Echoes t={t} on={echo} />
        <Coil x={cx} glow={beep} />
        {beepTimes.map((b, i) => (
          <BeepRing key={i} t={t} t0={b} x={COIN.x} />
        ))}
      </Stage3D>
      <Signal s={signalAt(t, cx)} vis={sigVis} />
      <Label t={t} />
      <HookTitle lines={["THE COIN IS BURIED.", "SO WHAT BEEPED?"]} until={HOOK.end} accent={ACCENT} top={170} />
      <SeriesTag name="How It Works" n={41} accent={ACCENT} from={HOOK.end + 0.2} until={HOOK.end + 2} />
      <Captions lines={timeline.lines} top={1440} accent={ACCENT} from={HOOK.end + 0.2} />
      <SeriesOutro name="How It Works" next={42} accent={ACCENT} />
      <Audio src={staticFile("coin-beep/narration.wav")} />
      <Audio src={staticFile("coin-beep/bed.wav")} volume={0.6} />
    </AbsoluteFill>
  );
};
