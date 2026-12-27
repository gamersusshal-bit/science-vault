import React, { useLayoutEffect, useMemo } from "react";
import { AbsoluteFill, Audio, Easing, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Captions, Line } from "../../primitives/Captions";
import { HookTitle } from "../../primitives/HookTitle";
import { SeriesTag } from "../../primitives/SeriesTag";
import { SeriesOutro } from "../../primitives/SeriesOutro";
import { Stage3D } from "../../primitives/three/Stage3D";
import { FONT, useFonts } from "../../primitives/useFonts";
import timelineJson from "../../../videos/popcorn-pop/timeline.json";

// 3D look (PLAYBOOK 2g test, science on odd dates). Palette: dark brick-red kitchen, cast-iron pan over an orange burner,
// golden kernels, cream popped starch, sunflower-yellow accent, cool blue water and white steam inside the x-ray.
// Kernels drawn from simple shapes, enlarged and slowed down; not to scale.
const timeline = timelineJson as { duration: number; lines: Line[] };
const line = (id: string) => timeline.lines.find((l) => l.id === id)!;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z']/g, "");
const at = (id: string, w: string) => line(id).words.find((x) => norm(x.text).startsWith(w))!.start;

const ACCENT = "#ffcc33";
const BG = "#24100c";
const GOLD = "#e3972c";
const CREAM = "#fff1d2";
const WATER = "#4aa8ff";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.inOut(Easing.cubic);
const ramp = (t: number, a: number, b: number, e: (x: number) => number = ease) => interpolate(t, [a, b], [0, 1], { ...clamp, easing: e });
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const mixV = (a: number[], b: number[], k: number) => a.map((v, i) => mix(v, b[i], k)) as [number, number, number];

const HOOK = line("hook");
const HEAT = line("heat");
const WATERL = line("water");
const NICK = line("nick");
const PRESS = line("pressure");
const BURST = line("burst");
const PAYOFF = line("payoff");
const END = timeline.duration;
const T_EIGHTY = at("heat", "eighty");
const T_BOILS = at("water", "boils");
const T_TRAPS = at("water", "traps");
const T_LEAKS = at("nick", "leaks");
const T_NOPOP = at("nick", "no");
const T_TEN = at("pressure", "ten");
const T_RIPS = at("burst", "rips");
const T_FOAMS = at("burst", "foams");
const T_INSIDE = at("burst", "inside");
const T_FIRE = at("payoff", "fire");

// kernels on the pan: A pops in the hook, B is heated and pops at the climax, C has a nicked shell, D is the fresh one the loop ends on
const KA = [-1.5, 0, 0.9];
const KB = [0.2, 0, 0];
const KC = [1.9, 0, -0.9];
const KD = [-1.6, 0, -2.6];
const KR = 0.42; // kernel radius

// burst progress for A (hook) and B (climax)
const burstA = (t: number) => ramp(t, 0.5, 0.95, Easing.out(Easing.back(1.6)));
const burstB = (t: number) => ramp(t, T_RIPS - 0.05, T_FOAMS + 0.25, Easing.out(Easing.back(1.5)));
// jump after a burst: up and back down, then rest
const jump = (t: number, t0: number, h: number, dur: number) => {
  if (t < t0) return 0;
  const k = Math.min(1, (t - t0) / dur);
  const bounce = t - t0 > dur ? Math.max(0, Math.sin(((t - t0 - dur) / 0.25) * Math.PI)) * 0.12 * Math.exp(-(t - t0 - dur) * 6) : 0;
  return 4 * h * k * (1 - k) + bounce;
};
// pressure inside B (0..1)
const pressureB = (t: number) => ramp(t, T_BOILS - 0.2, T_RIPS, (x) => x * x * 0.6 + x * 0.4);
// temperature of the probe (degrees C)
const tempAt = (t: number) => mix(25, 150, ramp(t, HEAT.start + 0.2, WATERL.end, Easing.out(Easing.quad))) + 30 * ramp(t, PRESS.start, T_RIPS, (x) => x);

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

// deterministic pseudo-random
const rnd = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

// ---------- a popcorn kernel: teardrop shell, x-ray insides, burst into a flake ----------
const Kernel: React.FC<{
  t: number;
  burst: number;
  xray?: number;
  pressure?: number;
  nick?: number;
  leak?: number;
  seed: number;
  jitter?: number;
}> = ({ t, burst, xray = 0, pressure = 0, nick = 0, leak = 0, seed, jitter = 0 }) => {
  const shellGeo = useMemo(() => {
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i <= 24; i++) {
      const u = i / 24;
      const a = u * Math.PI;
      const r = Math.sin(a) * (0.75 + 0.35 * u) * KR * 1.05;
      pts.push(new THREE.Vector2(Math.max(0.001, r), -Math.cos(a) * KR * 1.3));
    }
    return new THREE.LatheGeometry(pts, 40);
  }, []);
  const flakes = useMemo(
    () =>
      Array.from({ length: 16 }, (_, i) => {
        const th = rnd(seed * 31 + i) * Math.PI * 2;
        const ph = Math.acos(2 * rnd(seed * 17 + i * 3) - 1);
        const d = 0.2 + 0.3 * rnd(seed * 7 + i * 5);
        return { p: [Math.sin(ph) * Math.cos(th) * d, Math.cos(ph) * d * 0.8, Math.sin(ph) * Math.sin(th) * d], r: 0.17 + 0.15 * rnd(seed * 13 + i * 11) };
      }),
    [seed]
  );
  const cracks = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => {
        const th = rnd(seed * 3 + i * 7) * Math.PI * 2;
        const y = (rnd(seed * 5 + i * 13) - 0.5) * 0.9;
        const n = new THREE.Vector3(Math.cos(th), y, Math.sin(th)).normalize();
        const tan = new THREE.Vector3().crossVectors(n, new THREE.Vector3(0, 1, 0)).normalize();
        const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), tan.lengthSq() > 0 ? tan : new THREE.Vector3(1, 0, 0));
        return { pos: new THREE.Vector3(n.x * KR * 0.95, n.y * KR * 1.25, n.z * KR * 0.95), q };
      }),
    [seed]
  );
  const b = Math.max(0, burst);
  const shellO = mix(1, 0.2, xray) * (1 - ramp(b, 0.15, 0.5));
  const swell = 1 + 0.06 * pressure + Math.sin(t * 40) * 0.015 * pressure + jitter * Math.sin(t * 33) * 0.02;
  const crackOn = ramp(pressure, 0.55, 0.95) * (1 - ramp(b, 0.05, 0.3));
  return (
    <group>
      {/* the shell (hull) */}
      {shellO > 0.01 && (
        <group rotation={[0, 0, 1.15]} scale={swell}>
          <mesh geometry={shellGeo} castShadow receiveShadow>
            <meshStandardMaterial color={GOLD} roughness={0.28} metalness={0.05} emissive="#7a3a05" emissiveIntensity={0.25} transparent opacity={shellO} depthWrite={xray < 0.5} side={THREE.DoubleSide} />
          </mesh>
          {/* the pale tip cap */}
          <mesh position={[0, -KR * 1.25, 0]}>
            <sphereGeometry args={[KR * 0.32, 20, 16]} />
            <meshStandardMaterial color="#f1dcb0" roughness={0.6} transparent opacity={shellO} />
          </mesh>
          {/* a nick in the shell */}
          {nick > 0 && (
            <mesh position={[KR * 0.72, KR * 0.2, 0.05]} rotation={[0, 0, 0.4]}>
              <boxGeometry args={[0.06, 0.2, 0.16]} />
              <meshStandardMaterial color="#1a0a02" roughness={0.9} />
            </mesh>
          )}
          {/* glowing cracks under pressure */}
          {crackOn > 0.01 &&
            cracks.map((c, i) => (
              <mesh key={i} position={c.pos} quaternion={c.q}>
                <cylinderGeometry args={[0.01, 0.01, 0.08 + 0.12 * crackOn, 6]} />
                <meshBasicMaterial color="#ffe14a" transparent opacity={crackOn} />
              </mesh>
            ))}
        </group>
      )}
      {/* x-ray insides: starch, water, steam */}
      {xray > 0.01 && b < 0.3 && (
        <group>
          <mesh scale={[0.8, 1.05, 0.8]} rotation={[0, 0, 1.15]}>
            <sphereGeometry args={[KR * 0.82, 28, 20]} />
            <meshStandardMaterial color="#f3e2b8" transparent opacity={0.22 * xray} depthWrite={false} />
          </mesh>
          <mesh>
            <sphereGeometry args={[KR * (0.32 - 0.12 * pressure), 24, 16]} />
            <meshStandardMaterial color={WATER} emissive={WATER} emissiveIntensity={0.5} transparent opacity={0.85 * xray} />
          </mesh>
          {Array.from({ length: 12 }, (_, i) => {
            const k = (t * (0.6 + rnd(i) * 0.6) + rnd(i + 40)) % 1;
            const th = rnd(i + 9) * Math.PI * 2;
            const rr = KR * (0.15 + 0.55 * k) * (0.6 + 0.4 * pressure);
            const s = KR * (0.07 + 0.12 * pressure) * Math.sin(k * Math.PI);
            const on = ramp(t, T_BOILS - 0.3, T_BOILS + 0.2) * (pressure > 0.02 || leak > 0 ? 1 : 0);
            return (
              <mesh key={i} position={[Math.cos(th) * rr, (rnd(i + 3) - 0.5) * rr, Math.sin(th) * rr]}>
                <sphereGeometry args={[Math.max(0.005, s), 12, 8]} />
                <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.4} transparent opacity={on * xray * 0.9} />
              </mesh>
            );
          })}
        </group>
      )}
      {/* steam leaking out of the nick */}
      {leak > 0.01 &&
        Array.from({ length: 10 }, (_, i) => {
          const k = (t * 0.9 + i / 10) % 1;
          return (
            <mesh key={i} position={[0.05 + k * 0.3, 0.33 + k * 1.2, 0.08 + Math.sin(k * 6 + i) * 0.1]}>
              <sphereGeometry args={[0.04 + k * 0.13, 14, 10]} />
              <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.6} transparent opacity={(1 - k) * 0.7 * leak} depthWrite={false} />
            </mesh>
          );
        })}
      {/* the popped flake: starch foams out and the kernel turns inside out */}
      {b > 0.01 && (
        <group rotation={[0.3 * b, b * 1.2, 0]}>
          {flakes.map((f, i) => (
            <mesh key={i} position={[f.p[0] * b * 1.1, f.p[1] * b * 1.1, f.p[2] * b * 1.1]} castShadow>
              <sphereGeometry args={[f.r * b, 20, 14]} />
              <meshStandardMaterial color={CREAM} roughness={0.85} emissive="#5a3a10" emissiveIntensity={0.08} />
            </mesh>
          ))}
          {/* hull pieces, now on the inside and underneath */}
          {[0, 1, 2, 3].map((i) => {
            const a = (i / 4) * Math.PI * 2 + 0.4;
            const d = mix(KR * 0.6, 0.45, Math.min(1, b));
            return (
              <mesh key={i} position={[Math.cos(a) * d * 0.7, -0.35 * Math.min(1, b), Math.sin(a) * d * 0.7]} rotation={[a, a * 0.5, 0.8]} castShadow>
                <sphereGeometry args={[KR * 0.55, 16, 10, 0, 1.4, 0, 1.2]} />
                <meshStandardMaterial color={GOLD} roughness={0.3} side={THREE.DoubleSide} />
              </mesh>
            );
          })}
        </group>
      )}
    </group>
  );
};

const Pan: React.FC<{ heat: number }> = ({ heat }) => (
  <group>
    <mesh position={[0, -0.12, 0]} receiveShadow>
      <cylinderGeometry args={[4.8, 4.5, 0.24, 64]} />
      <meshStandardMaterial color="#26262b" roughness={0.55} metalness={0.6} />
    </mesh>
    <mesh position={[0, 0.25, 0]}>
      <cylinderGeometry args={[5.05, 4.85, 0.75, 64, 1, true]} />
      <meshStandardMaterial color="#1c1c20" roughness={0.6} metalness={0.6} side={THREE.DoubleSide} />
    </mesh>
    <mesh position={[0, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <circleGeometry args={[4.5, 64]} />
      <meshStandardMaterial color="#141416" roughness={0.75} metalness={0.3} emissive="#ff5a14" emissiveIntensity={0.05 + 0.1 * heat} />
    </mesh>
    {/* handle */}
    <mesh position={[-7.2, 0.3, -1.5]} rotation={[0, 0.2, Math.PI / 2 - 0.08]}>
      <cylinderGeometry args={[0.32, 0.38, 4.6, 20]} />
      <meshStandardMaterial color="#1a1a1e" roughness={0.6} metalness={0.5} />
    </mesh>
    {/* burner glow below */}
    <mesh position={[0, -0.5, 0]} rotation={[Math.PI / 2, 0, 0]}>
      <torusGeometry args={[3.2, 0.18, 12, 64]} />
      <meshBasicMaterial color="#ff6a1a" transparent opacity={0.5 + 0.4 * heat} />
    </mesh>
    {/* stove top */}
    <mesh position={[0, -0.7, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[60, 60]} />
      <meshStandardMaterial color="#1b0d0a" roughness={0.9} />
    </mesh>
    {/* back wall tiles */}
    <mesh position={[0, 6, -10]}>
      <planeGeometry args={[60, 30]} />
      <meshStandardMaterial color="#4a1d14" roughness={1} />
    </mesh>
    {Array.from({ length: 12 }, (_, i) => (
      <mesh key={i} position={[-15 + i * 2.7, 6, -9.98]}>
        <planeGeometry args={[0.06, 30]} />
        <meshBasicMaterial color="#2c0f0a" />
      </mesh>
    ))}
    <pointLight position={[0, -0.2, 0]} intensity={4 + 6 * heat} distance={6} color="#ff6a1a" />
  </group>
);

// the meter: a probe thermometer standing by kernel B
const THERMO = [1.35, 0, 0.6];
const Thermometer: React.FC<{ temp: number; show: number }> = ({ temp, show }) => {
  const h = (c: number) => 0.35 + ((c - 20) / 180) * 2.6;
  const col = h(temp);
  return (
    <group position={[THERMO[0], -3 * (1 - show), THERMO[2]]} scale={0.55}>
      <mesh position={[0, 1.55, 0]}>
        <cylinderGeometry args={[0.16, 0.16, 3.2, 24]} />
        <meshStandardMaterial color="#e8f0ff" transparent opacity={0.28} roughness={0.05} depthWrite={false} />
      </mesh>
      <mesh position={[0, 0.2, 0]}>
        <sphereGeometry args={[0.24, 24, 16]} />
        <meshStandardMaterial color="#ff3b2f" emissive="#ff3b2f" emissiveIntensity={0.4} />
      </mesh>
      <mesh position={[0, col / 2 + 0.1, 0]}>
        <cylinderGeometry args={[0.08, 0.08, col, 16]} />
        <meshStandardMaterial color="#ff3b2f" emissive="#ff3b2f" emissiveIntensity={0.5} />
      </mesh>
      {[50, 100, 150].map((c) => (
        <mesh key={c} position={[0.17, h(c) + 0.1, 0]}>
          <boxGeometry args={[0.06, 0.03, 0.12]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
      ))}
      {/* the 180 target ring */}
      <mesh position={[0, h(180) + 0.1, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.24, 0.04, 10, 32]} />
        <meshBasicMaterial color={ACCENT} />
      </mesh>
    </group>
  );
};

// ---------- cameras ----------
type Shot = { pos: number[]; look: number[]; fov: number };
const blend = (a: Shot, b: Shot, k: number): Shot => ({ pos: mixV(a.pos, b.pos, k), look: mixV(a.look, b.look, k), fov: mix(a.fov, b.fov, k) });
const close = (k: number[], dy = 0): Shot => ({ pos: [k[0] + 0.4, k[1] + 1.2 + dy, k[2] + 2.9], look: [k[0], k[1] + 0.35 + dy * 0.8, k[2]], fov: 40 });
const xclose = (k: number[]): Shot => ({ pos: [k[0] + 0.3, k[1] + 1.0, k[2] + 2.3], look: [k[0], k[1] + 0.3, k[2]], fov: 38 });
const WIDE: Shot = { pos: [0.6, 4.8, 8.0], look: [0.2, 0.2, 0], fov: 42 };
const camAt = (t: number, jA: number): Shot => {
  let s = blend(close(KA), close(KA, jA * 0.6), 1);
  s = blend(s, { pos: [KB[0] + 1.6, 2.6, 5.2], look: [KB[0] + 0.6, 0.9, 0], fov: 44 }, ramp(t, HEAT.start - 0.2, HEAT.start + 1.4));
  s = blend(s, xclose(KB), ramp(t, WATERL.start - 0.3, WATERL.start + 0.5));
  s = blend(s, xclose(KC), ramp(t, NICK.start - 0.3, NICK.start + 0.5));
  s = blend(s, { ...xclose(KC), pos: [KC[0] + 0.6, 1.6, KC[2] + 2.6], look: [KC[0] + 0.3, 0.7, KC[2]] }, ramp(t, T_LEAKS, T_NOPOP));
  s = blend(s, xclose(KB), ramp(t, PRESS.start - 0.3, PRESS.start + 0.5));
  s = blend(s, { ...xclose(KB), pos: [KB[0] + 0.2, 0.85, KB[2] + 1.9], fov: 36 }, ramp(t, T_TEN - 0.4, T_RIPS - 0.1));
  s = blend(s, { pos: [KB[0] + 0.8, 2.1, KB[2] + 4.6], look: [KB[0], 1.0, KB[2]], fov: 44 }, ramp(t, T_RIPS - 0.05, T_RIPS + 0.5, Easing.out(Easing.cubic)));
  s = blend(s, WIDE, ramp(t, PAYOFF.start - 0.3, PAYOFF.start + 0.9));
  s = blend(s, close(KD), ramp(t, END - 1.3, END - 0.15));
  return s;
};

// ---------- overlays ----------
const Label: React.FC<{ t: number }> = ({ t }) => {
  let text = "";
  let color = "#ffffff";
  if (t >= T_EIGHTY && t < WATERL.start) { text = "TARGET: 180 °C"; color = ACCENT; }
  if (t >= T_BOILS && t < NICK.start) { text = "WATER → STEAM"; color = "#9fd2ff"; }
  if (t >= NICK.start + 0.2 && t < T_NOPOP) text = "NICKED SHELL";
  if (t >= T_NOPOP && t < PRESS.start) { text = "NO POP"; color = "#ff7a5c"; }
  if (t >= T_TEN && t < BURST.start) { text = "≈10× AIR PRESSURE"; color = ACCENT; }
  if (t >= T_INSIDE && t < PAYOFF.start) { text = "INSIDE OUT"; color = ACCENT; }
  if (!text) return null;
  return (
    <div style={{ position: "absolute", top: 1250, width: "100%", textAlign: "center", zIndex: 45 }}>
      <span style={{ fontFamily: FONT, fontWeight: 700, fontSize: 58, letterSpacing: 3, color, background: "rgba(30,10,6,0.8)", padding: "10px 30px", borderRadius: 20 }}>{text}</span>
    </div>
  );
};

const Simplified: React.FC<{ t: number }> = ({ t }) => {
  if (t < WATERL.start || t >= BURST.start) return null;
  return (
    <div style={{ position: "absolute", top: 250, left: 56, zIndex: 40, fontFamily: FONT, fontSize: 34, fontWeight: 700, letterSpacing: 2, color: "#f0d9c8", background: "rgba(30,10,6,0.65)", padding: "8px 20px", borderRadius: 14 }}>
      X-RAY · SIMPLIFIED
    </div>
  );
};

export const PopcornPop: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const bA = burstA(t);
  const jA = jump(t, 0.6, 1.4, 0.75);
  const bB = burstB(t);
  const jB = jump(t, T_RIPS + 0.15, 1.6, 0.85);
  const pB = pressureB(t) * (1 - ramp(t, T_RIPS, T_RIPS + 0.2));
  const xrayB = ramp(t, WATERL.start - 0.1, WATERL.start + 0.5) * (1 - ramp(t, NICK.start - 0.3, NICK.start)) + ramp(t, PRESS.start - 0.3, PRESS.start + 0.2) * (1 - ramp(t, T_RIPS - 0.1, T_RIPS + 0.1));
  const xrayC = ramp(t, NICK.start - 0.2, NICK.start + 0.3) * (1 - ramp(t, PRESS.start - 0.3, PRESS.start));
  const leakC = ramp(t, T_LEAKS - 0.6, T_LEAKS) * (1 - ramp(t, PRESS.start + 0.5, PRESS.start + 1.2));
  const heat = ramp(t, HEAT.start, WATERL.start);
  const temp = tempAt(t);
  const thermoShow = ramp(t, HEAT.start - 0.1, HEAT.start + 0.6, Easing.out(Easing.back(1.2))) * (1 - ramp(t, PAYOFF.start - 0.2, PAYOFF.start + 0.4));

  const shot = camAt(t, jA);
  const shakeAmt = 0.05 * Math.exp(-Math.max(0, t - 0.55) * 5) * (t > 0.5 ? 1 : 0) + 0.06 * Math.exp(-Math.max(0, t - T_RIPS) * 4) * (t > T_RIPS ? 1 : 0) + 0.004 * pB;
  const camPos = [shot.pos[0] + Math.sin(t * 71) * shakeAmt, shot.pos[1] + Math.cos(t * 67) * shakeAmt, shot.pos[2]];
  const restA = bA > 0.5 ? 0.4 : KR * 0.8;
  const flash = Math.max(0, 1 - Math.abs(t - 0.62) / 0.12) * 0.7 + Math.max(0, 1 - Math.abs(t - T_RIPS) / 0.14) * 0.8;
  const jitter = (k: number[]) => [k[0] + Math.sin(t * 47) * 0.012, k[1], k[2] + Math.cos(t * 39) * 0.012];

  return (
    <AbsoluteFill style={{ background: BG }}>
      <Stage3D background={BG} dpr={0.6} camera={{ position: [0, 2, 4], fov: 40 }}>
        <Rig pos={camPos} look={shot.look} fov={shot.fov} />
        <fog attach="fog" args={[BG, 12, 30]} />
        <spotLight position={[1, 8, 4]} angle={0.7} penumbra={0.6} intensity={28} color="#ffe2b8" castShadow />
        <pointLight position={[-3, 2.5, 3]} intensity={5} distance={14} color="#ffb070" />
        <Pan heat={heat} />
        {/* A: pops in the hook */}
        <group position={[KA[0] + Math.sin(t * 47) * 0.015 * (1 - bA), restA + jA, KA[2]]} rotation={[0, 0.3, jA * 1.2]}>
          <Kernel t={t} burst={bA} seed={1} jitter={1 - bA} />
        </group>
        {/* B: heated, x-rayed and popped at the climax */}
        <group position={[jitter(KB)[0], (bB > 0.5 ? 0.4 : KR * 0.8) + jB, jitter(KB)[2]]} rotation={[0, -0.4, jB * 1.4]}>
          <Kernel t={t} burst={bB} xray={xrayB} pressure={pB} seed={2} jitter={heat} />
        </group>
        {/* C: nicked shell, leaks steam and never pops */}
        <group position={[KC[0], KR * 0.8, KC[2]]} rotation={[0, -0.2, 0]}>
          <Kernel t={t} burst={0} xray={xrayC} pressure={0.15 * xrayC} nick={1} leak={leakC} seed={3} />
        </group>
        {/* D: a fresh kernel for the loop */}
        <group position={[KD[0] + Math.sin(t * 47) * 0.015, KR * 0.8, KD[2]]} rotation={[0, 0.3, 0]}>
          <Kernel t={t} burst={0} seed={4} jitter={1} />
        </group>
        <Thermometer temp={temp} show={thermoShow} />
      </Stage3D>
      <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 50%, #ffffff 0%, #ffe39a 55%, rgba(0,0,0,0) 100%)", opacity: flash }} />
      <Simplified t={t} />
      <Label t={t} />
      <HookTitle lines={["THIS SEED", "JUST EXPLODED.", "WHY?"]} until={HOOK.end} accent={ACCENT} />
      <SeriesTag name="Why It Happens" n={34} accent={ACCENT} from={HOOK.end + 0.2} until={HOOK.end + 2} />
      <Captions lines={timeline.lines} top={1440} accent={ACCENT} from={HOOK.end + 0.2} />
      <SeriesOutro name="Why It Happens" next={35} accent={ACCENT} />
      <Audio src={staticFile("popcorn-pop/narration.wav")} />
      <Audio src={staticFile("popcorn-pop/bed.wav")} volume={0.6} />
    </AbsoluteFill>
  );
};
