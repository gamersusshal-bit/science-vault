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
import timelineJson from "../../../videos/airbag-burst/timeline.json";

// 3D look (PLAYBOOK 2g test: technology is 3D on even dates). A generic crash-test dummy in a simplified car interior.
// Palette: graphite cabin, mustard dummy, off-white bag, amber accent, cold blue-white gas. Slow motion; SIMPLIFIED.
const timeline = timelineJson as { duration: number; lines: Line[] };
const line = (id: string) => timeline.lines.find((l) => l.id === id)!;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z'-]/g, "");
const at = (id: string, w: string) => line(id).words.find((x) => norm(x.text).startsWith(w))!.start;

const ACCENT = "#ffb21f";
const BG = "#111318";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.inOut(Easing.cubic);
const ramp = (t: number, a: number, b: number, e: (x: number) => number = ease) => interpolate(t, [a, b], [0, 1], { ...clamp, easing: e });
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const mixV = (a: number[], b: number[], k: number) => a.map((v, i) => mix(v, b[i], k)) as [number, number, number];

const HOOK = line("hook");
const TARGET = line("target");
const NOBAG = line("nobag");
const SENSOR = line("sensor");
const STRANGE = line("strange");
const HOLES = line("holes");
const PAYOFF = line("payoff");
const END = timeline.duration;
const T_WHEEL = at("nobag", "wheel");
const T_FEELS = at("sensor", "feels");
const T_IGNITER = at("sensor", "igniter");
const T_TANK = at("strange", "tank");
const T_CHEM = at("strange", "chemical");
const T_GAS = at("strange", "gas");
const T_TINY = at("holes", "tiny");
const T_CATCH = at("holes", "catches");
const LOOP = END - 0.7;

// ---------- world layout ----------
const HIP: [number, number, number] = [0, 0.78, 0];
const HEAD_R = 0.3;
const TORSO = 1.12; // hip to head centre
const HUB: [number, number, number] = [1.0, 1.45, 0];
const WHEEL_TILT = 0.45; // wheel faces up and back toward the driver
const SENSOR_POS: [number, number, number] = [1.85, 0.5, 1.3];

const headAt = (lean: number): [number, number, number] => [HIP[0] + Math.sin(lean) * TORSO, HIP[1] + Math.cos(lean) * TORSO, 0];

// ---------- story curves ----------
// lean: 0 upright (against the seat), ~0.9 head on the wheel
const leanAt = (t: number) => {
  if (t < HOOK.end + 0.2) {
    // frame 0 already lurching; caught by the bag, then rebounds a little
    let a = mix(0.36, 0.6, ramp(t, 0, 0.55, Easing.out(Easing.quad)));
    a = mix(a, 0.42, ramp(t, 0.6, 1.6));
    return a;
  }
  if (t < TARGET.start + 0.4) return mix(0.42, 0, ramp(t, HOOK.end + 0.2, TARGET.start + 0.4)); // rewind
  if (t < NOBAG.start) return mix(0, 0.42, ramp(t, TARGET.start + 0.4, NOBAG.start, Easing.inOut(Easing.sin)));
  if (t < SENSOR.start) {
    let a = mix(0.42, 0.93, ramp(t, NOBAG.start, T_WHEEL, Easing.in(Easing.quad)));
    a = mix(a, 0.85, ramp(t, T_WHEEL, T_WHEEL + 0.25));
    return a;
  }
  if (t < HOLES.start) return mix(0.85, 0.15, ramp(t, SENSOR.start, SENSOR.start + 0.8));
  if (t < PAYOFF.start) return mix(0.15, 0.6, ramp(t, HOLES.start, T_CATCH + 0.4, Easing.out(Easing.quad)));
  if (t < LOOP) return mix(0.6, 0.0, ramp(t, PAYOFF.start + 0.2, LOOP - 0.1));
  return mix(0.0, 0.36, ramp(t, LOOP, END - 0.02, Easing.in(Easing.quad)));
};
// bag size 0..1 and squash 0..1 (soft, gas escaping)
const bagAt = (t: number) => {
  if (t < HOOK.end + 0.2) return mix(0.55, 1, ramp(t, 0, 0.32, Easing.out(Easing.cubic)));
  if (t < TARGET.start + 0.2) return 1 - ramp(t, HOOK.end + 0.2, TARGET.start + 0.2);
  if (t < T_CHEM) return 0;
  if (t < HOLES.start) return ramp(t, T_CHEM + 0.15, T_GAS + 0.6, Easing.out(Easing.cubic));
  if (t < PAYOFF.start) return 1;
  if (t < LOOP) return 1 - ramp(t, PAYOFF.start + 0.3, LOOP - 0.2);
  return mix(0, 0.55, ramp(t, LOOP + 0.05, END - 0.02, Easing.in(Easing.quad)));
};
const squashAt = (t: number) => ramp(t, T_TINY, T_CATCH + 0.5) * (1 - ramp(t, PAYOFF.start, PAYOFF.start + 0.6));

// ---------- camera ----------
type Shot = { pos: number[]; look: number[]; fov: number };
const blend = (a: Shot, b: Shot, k: number): Shot => ({ pos: mixV(a.pos, b.pos, k), look: mixV(a.look, b.look, k), fov: mix(a.fov, b.fov, k) });
const OPEN: Shot = { pos: [2.3, 2.0, 4.6], look: [0.55, 1.25, 0], fov: 46 };
const SLOW: Shot = { pos: [1.7, 1.9, 4.0], look: [0.55, 1.3, 0], fov: 44 };
const SENSORSHOT: Shot = { pos: [2.9, 1.35, 3.6], look: [1.55, 0.7, 0.95], fov: 48 };
const HUBSHOT: Shot = { pos: [1.75, 2.15, 1.75], look: [1.0, 1.45, 0], fov: 40 };
const WIDE: Shot = { pos: [2.6, 2.3, 4.4], look: [0.7, 1.35, 0], fov: 46 };
const camAt = (t: number): Shot => {
  let s = OPEN;
  s = blend(s, SLOW, ramp(t, TARGET.start, NOBAG.start));
  s = blend(s, OPEN, ramp(t, NOBAG.start, T_WHEEL));
  s = blend(s, SENSORSHOT, ramp(t, SENSOR.start - 0.1, SENSOR.start + 0.8));
  const drift = ramp(t, STRANGE.start, HOLES.start, (x) => x);
  s = blend(s, { ...HUBSHOT, pos: [HUBSHOT.pos[0] + 0.45 * drift, HUBSHOT.pos[1] - 0.15 * drift, HUBSHOT.pos[2] - 0.35 * drift] }, ramp(t, T_IGNITER - 0.2, STRANGE.start + 0.7));
  s = blend(s, WIDE, ramp(t, HOLES.start - 0.2, HOLES.start + 0.6));
  s = blend(s, OPEN, ramp(t, PAYOFF.start, LOOP));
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

// ---------- objects ----------
const MUSTARD = "#e8b23a";
const Limb: React.FC<{ a: number[]; b: number[]; r: number; color: string }> = ({ a, b, r, color }) => {
  const A = new THREE.Vector3(...a);
  const B = new THREE.Vector3(...b);
  const mid = A.clone().add(B).multiplyScalar(0.5);
  const dir = B.clone().sub(A);
  const len = dir.length();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return (
    <mesh position={mid} quaternion={q} castShadow>
      <capsuleGeometry args={[r, Math.max(0.01, len - 2 * r), 8, 16]} />
      <meshStandardMaterial color={color} roughness={0.55} />
    </mesh>
  );
};

const Dummy: React.FC<{ lean: number; hit: number }> = ({ lean, hit }) => {
  const head = headAt(lean);
  const sh = [HIP[0] + Math.sin(lean) * 0.72, HIP[1] + Math.cos(lean) * 0.72, 0];
  const hands = [HUB[0] - 0.12, HUB[1] + 0.05, 0];
  return (
    <group>
      {/* torso */}
      <group position={HIP} rotation={[0, 0, -lean]}>
        <mesh position={[0, 0.36, 0]} castShadow>
          <capsuleGeometry args={[0.3, 0.42, 8, 20]} />
          <meshStandardMaterial color={MUSTARD} roughness={0.5} />
        </mesh>
        <mesh position={[0.29, 0.42, 0]} rotation={[0, Math.PI / 2, 0]}>
          <circleGeometry args={[0.09, 24]} />
          <meshStandardMaterial color="#1a1a1a" />
        </mesh>
        <mesh position={[0, 0.85, 0]} castShadow>
          <cylinderGeometry args={[0.09, 0.11, 0.2, 12]} />
          <meshStandardMaterial color="#3a3a3a" roughness={0.6} />
        </mesh>
      </group>
      {/* head with calibration marks */}
      <group position={head} rotation={[0, 0, -lean]}>
        <mesh castShadow>
          <sphereGeometry args={[HEAD_R, 40, 28]} />
          <meshStandardMaterial color={hit > 0.01 ? new THREE.Color(MUSTARD).lerp(new THREE.Color("#ff4a2a"), hit) : MUSTARD} roughness={0.45} />
        </mesh>
        {[0, Math.PI].map((r) => (
          <mesh key={r} position={[0, 0, HEAD_R + 0.002]} rotation={[0, 0, r]}>
            <circleGeometry args={[0.14, 32, 0, Math.PI / 2]} />
            <meshBasicMaterial color="#111" />
          </mesh>
        ))}
        <mesh position={[0, 0, HEAD_R + 0.001]}>
          <ringGeometry args={[0.13, 0.15, 32]} />
          <meshBasicMaterial color="#111" />
        </mesh>
      </group>
      {/* arms to the wheel, legs forward */}
      {[0.22, -0.22].map((z) => (
        <group key={z}>
          <Limb a={[sh[0], sh[1], z * 1.25]} b={[hands[0], hands[1], z * 1.1]} r={0.085} color={MUSTARD} />
          <Limb a={[HIP[0] + 0.1, HIP[1], z]} b={[0.85, 0.72, z]} r={0.12} color={MUSTARD} />
          <Limb a={[0.85, 0.72, z]} b={[1.15, 0.1, z]} r={0.1} color={MUSTARD} />
        </group>
      ))}
    </group>
  );
};

const Cabin: React.FC<{ seeThrough: number; wheelShake: number }> = ({ seeThrough, wheelShake }) => (
  <group>
    {/* floor */}
    <mesh position={[0.8, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[12, 8]} />
      <meshStandardMaterial color="#2a2d35" roughness={0.9} />
    </mesh>
    {/* seat */}
    <mesh position={[-0.05, 0.5, 0]} castShadow receiveShadow>
      <boxGeometry args={[1.0, 0.3, 1.1]} />
      <meshStandardMaterial color="#3b4150" roughness={0.8} />
    </mesh>
    <mesh position={[-0.55, 1.35, 0]} rotation={[0, 0, 0.12]} castShadow receiveShadow>
      <boxGeometry args={[0.25, 1.55, 1.1]} />
      <meshStandardMaterial color="#444b5c" roughness={0.8} />
    </mesh>
    <mesh position={[-0.62, 2.28, 0]} rotation={[0, 0, 0.12]} castShadow>
      <boxGeometry args={[0.24, 0.35, 0.6]} />
      <meshStandardMaterial color="#444b5c" roughness={0.8} />
    </mesh>
    {/* dashboard */}
    <mesh position={[2.15, 1.05, 0]} castShadow receiveShadow>
      <boxGeometry args={[1.3, 0.55, 2.0]} />
      <meshStandardMaterial color="#23262d" roughness={0.7} />
    </mesh>
    <mesh position={[1.62, 1.34, 0]}>
      <boxGeometry args={[0.2, 0.06, 2.0]} />
      <meshStandardMaterial color={ACCENT} emissive={ACCENT} emissiveIntensity={0.25} />
    </mesh>
    {/* windshield frame */}
    <mesh position={[2.3, 2.0, 0]} rotation={[0, 0, 0.75]}>
      <boxGeometry args={[0.06, 1.7, 3.0]} />
      <meshStandardMaterial color="#9fc6ff" transparent opacity={0.12} />
    </mesh>
    {/* steering column + wheel */}
    <group position={[HUB[0] + wheelShake * 0.02, HUB[1], 0]} rotation={[0, 0, -WHEEL_TILT]}>
      <mesh position={[0.45, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.06, 0.08, 0.9, 12]} />
        <meshStandardMaterial color="#2b2e36" roughness={0.6} />
      </mesh>
      <mesh rotation={[0, Math.PI / 2, 0]} castShadow>
        <torusGeometry args={[0.42, 0.055, 16, 48]} />
        <meshStandardMaterial color="#1c1e23" roughness={0.5} />
      </mesh>
      {[0, (2 * Math.PI) / 3, (4 * Math.PI) / 3].map((a) => (
        <mesh key={a} position={[0, Math.sin(a) * 0.21, Math.cos(a) * 0.21]} rotation={[a, 0, 0]}>
          <boxGeometry args={[0.04, 0.05, 0.42]} />
          <meshStandardMaterial color="#1c1e23" />
        </mesh>
      ))}
      {/* hub: the airbag module (see-through for the cutaway) */}
      <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.2, 0.2, 0.16, 32]} />
        <meshStandardMaterial color="#30333b" roughness={0.5} transparent opacity={1 - 0.88 * seeThrough} depthWrite={seeThrough < 0.3} />
      </mesh>
    </group>
  </group>
);

const rand = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

// inside the module: chemical pellets and the gas they become
const Inflator: React.FC<{ t: number; vis: number }> = ({ t, vis }) => {
  if (vis <= 0.01) return null;
  const burn = ramp(t, T_CHEM, T_GAS + 0.4);
  return (
    <group position={HUB} rotation={[0, 0, -WHEEL_TILT]} scale={vis}>
      {Array.from({ length: 10 }, (_, i) => {
        const a = (i / 10) * Math.PI * 2;
        const s = 1 - burn * (0.6 + 0.4 * rand(i));
        return (
          <mesh key={i} position={[0, Math.sin(a) * 0.11, Math.cos(a) * 0.11]} scale={Math.max(0.01, s)}>
            <sphereGeometry args={[0.05, 12, 10]} />
            <meshStandardMaterial color={ACCENT} emissive="#ff6a00" emissiveIntensity={0.3 + 2.5 * burn * (0.5 + 0.5 * Math.sin(t * 40 + i))} />
          </mesh>
        );
      })}
    </group>
  );
};

const Gas: React.FC<{ t: number; t0: number; t1: number; from: number[]; dir: number[]; spread: number; n: number; speed: number }> = ({ t, t0, t1, from, dir, spread, n, speed }) => {
  if (t < t0 || t > t1 + 0.8) return null;
  return (
    <group>
      {Array.from({ length: n }, (_, i) => {
        const born = t0 + ((i / n) * (t1 - t0) + 0.13 * rand(i)) ;
        const age = t - born;
        if (age < 0 || age > 0.8) return null;
        const d = age * speed;
        const p = [from[0] + dir[0] * d + (rand(i + 3) - 0.5) * spread * d, from[1] + dir[1] * d + (rand(i + 7) - 0.5) * spread * d, from[2] + dir[2] * d + (rand(i + 11) - 0.5) * spread * d];
        return (
          <mesh key={i} position={p as [number, number, number]}>
            <sphereGeometry args={[0.04 + 0.08 * age, 10, 8]} />
            <meshStandardMaterial color="#dff1ff" emissive="#8fc8ff" emissiveIntensity={0.6} transparent opacity={0.75 * (1 - age / 0.8)} depthWrite={false} />
          </mesh>
        );
      })}
    </group>
  );
};

const Bag: React.FC<{ size: number; squash: number; holes: number; t: number }> = ({ size, squash, holes, t }) => {
  if (size <= 0.01) return null;
  // grows out of the hub toward the driver; squashed and softened as gas escapes
  const dir = new THREE.Vector3(-Math.cos(WHEEL_TILT), Math.sin(WHEEL_TILT), 0);
  const depth = 0.42 * size * (1 - 0.35 * squash);
  const c = new THREE.Vector3(...HUB).add(dir.clone().multiplyScalar(depth * 0.9));
  const wob = 1 + 0.04 * Math.sin(t * 30) * (1 - ramp(t, 0.5, 1.2)) ;
  return (
    <group position={c} rotation={[0, 0, -WHEEL_TILT]}>
      <mesh scale={[depth * wob, 0.62 * size * (1 + 0.08 * squash), 0.62 * size * (1 + 0.08 * squash)]} castShadow>
        <sphereGeometry args={[1, 48, 32]} />
        <meshStandardMaterial color="#f1eee6" roughness={0.85} />
      </mesh>
      {/* seam */}
      <mesh rotation={[0, Math.PI / 2, 0]} scale={[0.62 * size, 0.62 * size, 1]}>
        <torusGeometry args={[1.0, 0.012, 6, 64]} />
        <meshStandardMaterial color="#c9c3b5" />
      </mesh>
      {holes > 0.01 &&
        [0.35, -0.35].map((y) => (
          <mesh key={y} position={[0.15 * depth, y * size * 0.62, 0.5 * 0.62 * size]} rotation={[0, 0.25, 0]}>
            <circleGeometry args={[0.055, 24]} />
            <meshBasicMaterial color="#2a2a2a" transparent opacity={holes} />
          </mesh>
        ))}
    </group>
  );
};

const Wire: React.FC<{ vis: number; pulse: number }> = ({ vis, pulse }) => {
  const curve = useMemo(
    () => new THREE.CatmullRomCurve3([new THREE.Vector3(...SENSOR_POS), new THREE.Vector3(1.6, 0.75, 1.0), new THREE.Vector3(1.3, 1.1, 0.45), new THREE.Vector3(HUB[0] + 0.15, HUB[1] - 0.1, 0.05)]),
    []
  );
  if (vis <= 0.01) return null;
  const p = curve.getPoint(Math.min(1, Math.max(0, pulse)));
  return (
    <group>
      <mesh>
        <tubeGeometry args={[curve, 48, 0.018, 8, false]} />
        <meshStandardMaterial color={ACCENT} emissive={ACCENT} emissiveIntensity={0.4} transparent opacity={vis} />
      </mesh>
      {pulse > 0 && pulse < 1.0 && (
        <mesh position={p}>
          <sphereGeometry args={[0.07, 16, 12]} />
          <meshBasicMaterial color="#fff3c0" />
        </mesh>
      )}
    </group>
  );
};

const Sensor: React.FC<{ t: number }> = ({ t }) => {
  const blink = t > T_FEELS - 0.1 && t < HOLES.start ? 0.5 + 0.5 * Math.sin(t * 25) : 0;
  return (
    <group position={SENSOR_POS}>
      <mesh castShadow>
        <boxGeometry args={[0.36, 0.2, 0.3]} />
        <meshStandardMaterial color="#3a3f4b" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.11, 0]}>
        <sphereGeometry args={[0.05, 16, 12]} />
        <meshStandardMaterial color="#ff3b2f" emissive="#ff3b2f" emissiveIntensity={0.3 + 2.5 * blink} />
      </mesh>
    </group>
  );
};

const Label: React.FC<{ t: number }> = ({ t }) => {
  let text = "";
  if (t >= TARGET.start + 1.2 && t < NOBAG.start) text = "FULL IN UNDER 1/20 OF A SECOND";
  if (t >= T_WHEEL - 0.05 && t < SENSOR.start) text = "NO BAG: HEAD MEETS WHEEL";
  if (t >= T_FEELS && t < T_IGNITER) text = "CRASH SENSOR";
  if (t >= T_IGNITER && t < STRANGE.start + 0.6) text = "SIGNAL FIRES THE IGNITER";
  if (t >= T_TANK - 0.1 && t < T_CHEM) text = "NO AIR TANK INSIDE";
  if (t >= T_CHEM && t < HOLES.start) text = "CHEMICAL → NITROGEN GAS";
  if (t >= T_TINY && t < PAYOFF.start) text = "VENT HOLES LET GAS OUT";
  if (!text) return null;
  return (
    <div style={{ position: "absolute", top: 1250, width: "100%", textAlign: "center", zIndex: 45 }}>
      <span style={{ fontFamily: FONT, fontWeight: 700, fontSize: 48, letterSpacing: 1.5, color: "#fff", background: "rgba(14,15,19,0.88)", padding: "10px 26px", borderRadius: 20, border: `3px solid ${ACCENT}` }}>{text}</span>
    </div>
  );
};

export const AirbagBurst: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const lean = leanAt(t);
  const bag = bagAt(t);
  const squash = squashAt(t);
  const hit = Math.max(0, 1 - Math.abs(t - T_WHEEL) / 0.35) * (t >= T_WHEEL - 0.05 ? 1 : 0);
  const seeThrough = ramp(t, T_IGNITER, STRANGE.start + 0.5) * (1 - ramp(t, HOLES.start - 0.3, HOLES.start + 0.2));
  const wireVis = ramp(t, SENSOR.start, SENSOR.start + 0.5) * (1 - ramp(t, HOLES.start - 0.3, HOLES.start));
  const pulse = interpolate(t, [T_FEELS + 0.2, T_IGNITER + 0.1], [0, 1.02], clamp);
  const spark = t > T_IGNITER && t < T_IGNITER + 0.5 ? Math.exp(-(t - T_IGNITER) * 6) : 0;
  const holes = ramp(t, T_TINY - 0.2, T_TINY + 0.2) * (1 - ramp(t, PAYOFF.start, PAYOFF.start + 0.4));
  const target = (t > TARGET.start + 0.4 && t < T_WHEEL) ? 0.6 + 0.4 * Math.sin(t * 8) : 0;

  const shot = camAt(t);
  const kick = (t0: number, a: number) => (t > t0 ? a * Math.exp(-(t - t0) * 7) : 0);
  const shakeAmt = kick(0, 0.07) + kick(0.3, 0.05) + kick(T_WHEEL, 0.09) + kick(T_CATCH, 0.04) + kick(T_IGNITER, 0.03);
  const camPos = [shot.pos[0] + Math.sin(t * 71) * shakeAmt, shot.pos[1] + Math.cos(t * 67) * shakeAmt, shot.pos[2]];
  const flashRed = hit * 0.35;
  const head = headAt(lean);
  const ventDir1 = [0.1, 0.5, 1];
  const bagC = [HUB[0] - 0.3, HUB[1] + 0.2, 0.32];
  const rewind = t > HOOK.end + 0.2 && t < TARGET.start + 0.5;

  return (
    <AbsoluteFill style={{ background: BG }}>
      <Stage3D background={BG} dpr={0.6} camera={{ position: [2.3, 2.0, 4.6], fov: 46 }}>
        <Rig pos={camPos} look={shot.look} fov={shot.fov} />
        <pointLight position={[1.2, 2.6, 1.5]} intensity={6 + 40 * spark} distance={6} color={spark > 0.05 ? "#ffcf6a" : "#fff3dd"} />
        <Cabin seeThrough={seeThrough} wheelShake={Math.sin(t * 90) * hit} />
        <Dummy lean={lean} hit={hit} />
        <Sensor t={t} />
        <Wire vis={wireVis} pulse={pulse} />
        <Inflator t={t} vis={seeThrough} />
        <Gas t={t} t0={T_CHEM + 0.05} t1={T_GAS + 0.6} from={HUB} dir={[-0.8, 0.5, 0.15]} spread={1.4} n={36} speed={0.8} />
        <Bag size={bag} squash={squash} holes={holes} t={t} />
        <Gas t={t} t0={T_TINY} t1={PAYOFF.start} from={bagC} dir={ventDir1} spread={0.9} n={30} speed={0.9} />
        {target > 0 && (
          <mesh position={[(head[0] + HUB[0]) / 2 - 0.05, (head[1] + HUB[1]) / 2 + 0.05, 0.3]} rotation={[0, 0, Math.atan2(HUB[1] - head[1], HUB[0] - head[0])]}>
            <boxGeometry args={[Math.max(0.02, Math.hypot(HUB[0] - head[0], HUB[1] - head[1]) - HEAD_R - 0.15), 0.03, 0.03]} />
            <meshBasicMaterial color={ACCENT} transparent opacity={target} />
          </mesh>
        )}
        {spark > 0.02 && (
          <mesh position={HUB}>
            <sphereGeometry args={[0.12 + 0.25 * (1 - spark), 16, 12]} />
            <meshBasicMaterial color="#fff0b0" transparent opacity={spark} />
          </mesh>
        )}
      </Stage3D>
      <AbsoluteFill style={{ background: "radial-gradient(circle at 55% 45%, rgba(255,70,40,0.9) 0%, rgba(0,0,0,0) 70%)", opacity: flashRed }} />
      {rewind && (
        <div style={{ position: "absolute", top: 250, right: 56, zIndex: 40, fontFamily: FONT, fontSize: 40, fontWeight: 700, letterSpacing: 2, color: "#fff", background: "rgba(14,15,19,0.75)", padding: "8px 20px", borderRadius: 14 }}>
          ◀◀ REWIND
        </div>
      )}
      {t >= TARGET.start + 0.5 && t < SENSOR.start && (
        <div style={{ position: "absolute", top: 250, left: 56, zIndex: 40, fontFamily: FONT, fontSize: 34, fontWeight: 700, letterSpacing: 2, color: "#ffe2a8", background: "rgba(14,15,19,0.75)", padding: "8px 20px", borderRadius: 14 }}>
          SLOW MOTION · SIMPLIFIED
        </div>
      )}
      <Label t={t} />
      <HookTitle lines={["IT FILLS BEFORE", "YOU BLINK. HOW?"]} until={HOOK.end} accent={ACCENT} top={170} />
      <SeriesTag name="How It Works" n={39} accent={ACCENT} from={HOOK.end + 0.2} until={HOOK.end + 2} />
      <Captions lines={timeline.lines} top={1440} accent={ACCENT} from={HOOK.end + 0.2} />
      <SeriesOutro name="How It Works" next={40} accent={ACCENT} />
      <Audio src={staticFile("airbag-burst/narration.wav")} />
      <Audio src={staticFile("airbag-burst/bed.wav")} volume={0.6} />
    </AbsoluteFill>
  );
};
