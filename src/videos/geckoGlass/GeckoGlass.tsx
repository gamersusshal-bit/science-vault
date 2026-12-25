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
import timelineJson from "../../../videos/gecko-glass/timeline.json";

// 3D look (PLAYBOOK 2g test, science on odd dates). Palette: night teal room, jade gecko with amber spots,
// cyan glass, amber for the molecular pull. Everything is drawn from simple shapes; not to scale.
const timeline = timelineJson as { duration: number; lines: Line[] };
const line = (id: string) => timeline.lines.find((l) => l.id === id)!;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z']/g, "");
const at = (id: string, w: string) => line(id).words.find((x) => norm(x.text).startsWith(w))!.start;

const ACCENT = "#ffb347";
const GLASS = "#8fe6ff";
const JADE = "#7fcf9c";
const JADE_D = "#3f8a63";
const SKIN = "#d9f0de";
const BG = "#0c1c26";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.inOut(Easing.cubic);
const ramp = (t: number, a: number, b: number, e: (x: number) => number = ease) => interpolate(t, [a, b], [0, 1], { ...clamp, easing: e });
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const mixV = (a: number[], b: number[], k: number) => a.map((v, i) => mix(v, b[i], k)) as [number, number, number];

const HOOK = line("hook");
const GRIP = line("grip");
const HAIRS = line("hairs");
const PULL = line("pull");
const PEEL = line("peel");
const HOLD = line("hold");
const PAYOFF = line("payoff");
const END = timeline.duration;
const T_ZOOM = at("grip", "zoom");
const T_SPLIT = at("hairs", "split");
const T_HUNDREDS = at("hairs", "hundreds");
const T_CLOSE = at("pull", "close");
const T_MOLS = at("pull", "molecules");
const T_LETGO = at("peel", "to");
const T_PEELS = at("peel", "peels");
const T_UP = at("peel", "up");
const T_TEN = at("hold", "ten");

// world switch times (each cut hides behind a short zoom flash)
const W2 = HAIRS.start - 0.04;
const W3 = PULL.start - 0.04;
const W4 = PEEL.start - 0.06;
const W5 = HOLD.start - 0.08;

// ---------- helpers ----------
const UP = new THREE.Vector3(0, 1, 0);
const Seg: React.FC<{ a: number[]; b: number[]; r: number; color: string; r2?: number; emissive?: string; ei?: number; opacity?: number }> = ({ a, b, r, color, r2, emissive, ei = 0, opacity = 1 }) => {
  const va = new THREE.Vector3(...a);
  const vb = new THREE.Vector3(...b);
  const d = vb.clone().sub(va);
  const len = Math.max(1e-4, d.length());
  const q = new THREE.Quaternion().setFromUnitVectors(UP, d.normalize());
  const mid = va.clone().add(vb).multiplyScalar(0.5);
  return (
    <mesh position={mid} quaternion={q} castShadow>
      <cylinderGeometry args={[r2 ?? r, r, len, 12]} />
      <meshStandardMaterial color={color} roughness={0.55} emissive={emissive ?? "#000"} emissiveIntensity={ei} transparent={opacity < 1} opacity={opacity} />
    </mesh>
  );
};

const Rig: React.FC<{ pos: number[]; look: number[]; fov: number; roll: number }> = ({ pos, look, fov, roll }) => {
  const { camera } = useThree();
  useLayoutEffect(() => {
    camera.position.set(pos[0], pos[1], pos[2]);
    camera.up.set(0, 1, 0);
    camera.lookAt(look[0], look[1], look[2]);
    camera.rotateZ(roll);
    (camera as THREE.PerspectiveCamera).fov = fov;
    camera.updateProjectionMatrix();
  });
  return null;
};

// ---------- world 1: the gecko under a glass ceiling ----------
type Leg = { hip: number[]; foot: number[]; side: number; front: boolean };
const LEGS: Leg[] = [
  { hip: [0.8, -0.4, 0.4], foot: [1.3, -0.02, 1.05], side: 1, front: true },
  { hip: [0.8, -0.4, -0.4], foot: [1.3, -0.02, -1.05], side: -1, front: true },
  { hip: [-0.7, -0.4, 0.4], foot: [-1.05, -0.02, 1.05], side: 1, front: false },
  { hip: [-0.7, -0.4, -0.4], foot: [-1.05, -0.02, -1.05], side: -1, front: false },
];

const Foot: React.FC<{ p: number[]; dir: number; flat: number }> = ({ p, dir, flat }) => (
  <group position={p as [number, number, number]} rotation={[0, dir, 0]}>
    <mesh scale={[1, 0.55, 1]}>
      <sphereGeometry args={[0.13, 16, 12]} />
      <meshStandardMaterial color={JADE} roughness={0.5} />
    </mesh>
    {[-0.9, -0.45, 0, 0.45, 0.9].map((a, i) => {
      const len = 0.3 + (i === 2 ? 0.05 : 0);
      const tip = [Math.cos(a) * len, 0.01 * flat, Math.sin(a) * len];
      return (
        <group key={i}>
          <Seg a={[0, 0, 0]} b={tip} r={0.04} color={JADE} />
          {/* the toe pad: wide, flat, pale underside pressed to the glass */}
          <mesh position={[tip[0], 0.01, tip[2]]} rotation={[0, -a, 0]} scale={[1.35, 0.35, 1]}>
            <sphereGeometry args={[0.075, 14, 10]} />
            <meshStandardMaterial color={SKIN} roughness={0.4} />
          </mesh>
        </group>
      );
    })}
  </group>
);

const Gecko: React.FC<{ t: number; attached: number[]; drop: number }> = ({ t, attached, drop }) => {
  // drop lowers the body (hanging by one foot); attached[i] 1 = foot on the glass, 0 = dangling
  const bodyY = -drop;
  const spots = useMemo(
    () => Array.from({ length: 16 }, (_, i) => {
      const u = (i * 0.618) % 1;
      const x = mix(-1.0, 1.0, u);
      const z = Math.sin(i * 2.3) * 0.32;
      return [x, -0.62, z, 0.05 + (i % 3) * 0.02];
    }),
    []
  );
  return (
    <group>
      <group position={[0, bodyY, 0]}>
        {/* body: back faces down (towards us), belly towards the glass */}
        <mesh position={[0, -0.42, 0]} scale={[1.35, 0.3, 0.55]} castShadow>
          <sphereGeometry args={[1, 32, 20]} />
          <meshStandardMaterial color={JADE} roughness={0.5} />
        </mesh>
        {spots.map((s, i) => (
          <mesh key={i} position={[s[0], s[1] + Math.abs(s[0]) * 0.12, s[2]]} scale={[1, 0.4, 1]}>
            <sphereGeometry args={[s[3], 10, 8]} />
            <meshStandardMaterial color={ACCENT} roughness={0.4} />
          </mesh>
        ))}
        {/* head */}
        <mesh position={[1.55, -0.36, 0]} scale={[0.6, 0.28, 0.42]} castShadow>
          <sphereGeometry args={[1, 28, 18]} />
          <meshStandardMaterial color={JADE} roughness={0.5} />
        </mesh>
        <mesh position={[1.2, -0.4, 0]} scale={[0.3, 0.24, 0.36]}>
          <sphereGeometry args={[1, 20, 14]} />
          <meshStandardMaterial color={JADE} roughness={0.5} />
        </mesh>
        {[1, -1].map((s) => (
          <group key={s}>
            <mesh position={[1.72, -0.46, 0.27 * s]}>
              <sphereGeometry args={[0.11, 18, 14]} />
              <meshStandardMaterial color="#ffd36b" roughness={0.2} emissive="#ffb347" emissiveIntensity={0.25} />
            </mesh>
            <mesh position={[1.76, -0.5, 0.33 * s]} scale={[0.25, 1, 0.25]}>
              <sphereGeometry args={[0.075, 10, 10]} />
              <meshStandardMaterial color="#111" />
            </mesh>
          </group>
        ))}
        {/* tail: a chain of shrinking spheres with a gentle wave */}
        {Array.from({ length: 12 }, (_, i) => {
          const k = i / 11;
          const x = -1.25 - k * 2.3;
          const z = Math.sin(k * 3 + t * 2.2) * 0.35 * k;
          return (
            <mesh key={i} position={[x, -0.36 + k * 0.1, z]} castShadow>
              <sphereGeometry args={[0.25 * (1 - k * 0.8), 16, 12]} />
              <meshStandardMaterial color={i % 3 === 1 ? JADE_D : JADE} roughness={0.5} />
            </mesh>
          );
        })}
      </group>
      {/* legs */}
      {LEGS.map((L, i) => {
        const a = attached[i];
        const hip = [L.hip[0], L.hip[1] + bodyY, L.hip[2]];
        const dangle = [L.hip[0] + (L.front ? 0.35 : -0.25), hip[1] - 0.75, L.hip[2] + 0.35 * L.side + Math.sin(t * 3 + i) * 0.08];
        const foot = mixV(dangle, L.foot, a);
        const knee = [(hip[0] + foot[0]) / 2, Math.max(hip[1], foot[1]) * 0.5 + mix(-0.5, 0.05, a), (hip[2] + foot[2]) / 2 + 0.25 * L.side];
        return (
          <group key={i}>
            <Seg a={hip} b={knee} r={0.09} r2={0.11} color={JADE} />
            <Seg a={knee} b={foot} r={0.06} r2={0.08} color={JADE} />
            <Foot p={foot} dir={L.side > 0 ? -Math.PI / 2 + (L.front ? 0.5 : -0.5) : Math.PI / 2 - (L.front ? 0.5 : -0.5)} flat={a} />
          </group>
        );
      })}
    </group>
  );
};

const GlassCeiling: React.FC<{ glow: number; gx?: number; gz?: number }> = ({ glow, gx = 1.3, gz = 1.05 }) => (
  <group>
    <mesh position={[0, 0.08, 0]}>
      <boxGeometry args={[40, 0.16, 40]} />
      <meshStandardMaterial color={GLASS} transparent opacity={0.16} roughness={0.05} metalness={0.1} depthWrite={false} />
    </mesh>
    {/* glints on the glass so it reads as a pane */}
    {[-6, -2.5, 2, 5.5].map((x, i) => (
      <mesh key={i} position={[x, -0.002, -1 + i]} rotation={[Math.PI / 2, 0, 0.6]}>
        <planeGeometry args={[0.35, 30]} />
        <meshBasicMaterial color="#e8fbff" transparent opacity={0.07} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
    ))}
    {/* room ceiling far above the glass, with window light */}
    <mesh position={[0, 7, 0]} rotation={[Math.PI / 2, 0, 0]}>
      <planeGeometry args={[80, 80]} />
      <meshBasicMaterial color="#173444" side={THREE.DoubleSide} />
    </mesh>
    {[[-4, -3], [3, -5], [6, 3], [-5, 5]].map(([x, z], i) => (
      <mesh key={`w${i}`} position={[x, 6.9, z]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2.4, 1.4]} />
        <meshBasicMaterial color="#9fe9ff" transparent opacity={0.35} side={THREE.DoubleSide} />
      </mesh>
    ))}
    {/* a floor far below, so the drop is felt */}
    <mesh position={[0, -14, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[80, 80]} />
      <meshStandardMaterial color="#112530" roughness={1} />
    </mesh>
    {/* contact glow where the foot grips */}
    <mesh position={[gx, -0.01, gz]} rotation={[Math.PI / 2, 0, 0]}>
      <circleGeometry args={[0.6, 32]} />
      <meshBasicMaterial color={ACCENT} transparent opacity={0.45 * glow} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} depthWrite={false} />
    </mesh>
  </group>
);

const Weight: React.FC<{ show: number; t: number }> = ({ show, t }) => {
  if (show <= 0) return null;
  const sway = Math.sin(t * 2.4) * 0.14 * show;
  const top = -0.95;
  const len = mix(0.2, 2.6, show);
  return (
    <group position={[0.2, 0, 0]} rotation={[0, 0, sway]}>
      {Array.from({ length: 9 }, (_, i) => {
        const y = top - (i / 8) * len;
        return (
          <mesh key={i} position={[0, y, 0]} rotation={[0, i % 2 ? Math.PI / 2 : 0, Math.PI / 2]}>
            <torusGeometry args={[0.11, 0.035, 8, 16]} />
            <meshStandardMaterial color="#c7d3db" metalness={0.9} roughness={0.3} />
          </mesh>
        );
      })}
      <mesh position={[0, top - len - 0.55, 0]} castShadow scale={[show, show, show]}>
        <cylinderGeometry args={[0.55, 0.8, 1.1, 6]} />
        <meshStandardMaterial color="#3a4048" metalness={0.6} roughness={0.5} />
      </mesh>
    </group>
  );
};

// ---------- world 2: the hair forest on one toe pad ----------
const HAIR_LEN = 2.45;
const HAIR_TILT = 0.25;
const HERO_BASE = [-0.35, -2.6, 1.4];
const tipOf = (b: number[]) => [b[0] + Math.sin(HAIR_TILT) * HAIR_LEN, b[1] + Math.cos(HAIR_TILT) * HAIR_LEN, b[2]];
const HERO_TIP = tipOf(HERO_BASE);

const HairForest: React.FC<{ t: number; spread: number }> = ({ t, spread }) => {
  const bases = useMemo(() => {
    const out: number[][] = [];
    for (let r = 0; r < 6; r++) for (let c = 0; c < 15; c++) out.push([-4.2 + c * 0.6 + (r % 2) * 0.3, -2.6, -1.8 + r * 0.6]);
    return out;
  }, []);
  const branches = useMemo(() => Array.from({ length: 26 }, (_, i) => ({ a: (i / 26) * Math.PI * 2, r: 0.35 + ((i * 7) % 5) * 0.08, h: 0.28 + ((i * 3) % 4) * 0.03 })), []);
  return (
    <group>
      <mesh position={[0, 0.25, 0]}>
        <boxGeometry args={[30, 0.5, 20]} />
        <meshStandardMaterial color={GLASS} transparent opacity={0.22} roughness={0.05} depthWrite={false} />
      </mesh>
      <mesh position={[0, -0.002, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[30, 20]} />
        <meshBasicMaterial color="#c9f6ff" transparent opacity={0.08} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      {/* toe-pad skin, with ridges */}
      <mesh position={[0, -2.85, 0]} receiveShadow>
        <boxGeometry args={[30, 0.5, 20]} />
        <meshStandardMaterial color={SKIN} roughness={0.7} />
      </mesh>
      {Array.from({ length: 8 }, (_, i) => (
        <mesh key={i} position={[-6 + i * 1.7, -2.62, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.12, 0.12, 20, 10]} />
          <meshStandardMaterial color="#bfe0c7" roughness={0.7} />
        </mesh>
      ))}
      {bases.map((b, i) => {
        const tip = tipOf(b);
        const wob = Math.sin(t * 1.5 + i) * 0.03;
        return <Seg key={i} a={b} b={[tip[0] + wob, tip[1] - 0.05, tip[2]]} r={0.045} r2={0.03} color="#eef8f0" />;
      })}
      {/* the hero hair splits into a brush of tips, each ending in a flat pad */}
      {branches.map((br, i) => {
        const end = [HERO_TIP[0] + Math.cos(br.a) * br.r * spread * 0.55, HERO_TIP[1] - 0.05 + br.h * spread * 0.6, HERO_TIP[2] + Math.sin(br.a) * br.r * spread * 0.55];
        const endC = [Math.min(end[0], 20), Math.min(end[1], -0.03), end[2]];
        return (
          <group key={i}>
            <Seg a={[HERO_TIP[0], HERO_TIP[1] - 0.08, HERO_TIP[2]]} b={endC} r={0.01} color="#fff7e6" opacity={spread > 0.02 ? 1 : 0} />
            <mesh position={endC as [number, number, number]} scale={[1, 0.25, 1]} visible={spread > 0.02}>
              <sphereGeometry args={[0.04, 10, 8]} />
              <meshStandardMaterial color={ACCENT} emissive={ACCENT} emissiveIntensity={0.4 * spread} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
};

// ---------- world 3: tips pressed flat, molecules pulling ----------
const PADS = [-3.2, -1.6, 0, 1.6, 3.2];
const Pads: React.FC<{ t: number; press: number; pull: number }> = ({ t, press, pull }) => {
  const glassMols = useMemo(() => {
    const m: number[][] = [];
    for (let z = 0; z < 4; z++) for (let x = -9; x <= 9; x++) m.push([x * 0.45 + (z % 2) * 0.22, 0.12, -1.2 + z * 0.5]);
    return m;
  }, []);
  return (
    <group>
      <mesh position={[0, 0.7, 0]}>
        <boxGeometry args={[30, 1.2, 12]} />
        <meshStandardMaterial color={GLASS} transparent opacity={0.2} depthWrite={false} />
      </mesh>
      {glassMols.map((p, i) => (
        <mesh key={i} position={p as [number, number, number]}>
          <sphereGeometry args={[0.17, 16, 12]} />
          <meshStandardMaterial color="#7fdcff" roughness={0.3} emissive="#3ab7e8" emissiveIntensity={0.2 + 0.4 * pull} />
        </mesh>
      ))}
      {PADS.map((x, i) => {
        const lag = i * 0.06;
        const k = ramp(press, lag, lag + 0.6);
        const y = mix(-1.6, -0.38, k) + pull * 0.06 + Math.sin(t * 2 + i) * 0.02 * (1 - k);
        const tilt = mix(0.45 * (i % 2 ? 1 : -1), 0, k);
        return (
          <group key={i} position={[x, y, 0]} rotation={[0, 0, tilt]}>
            <Seg a={[0, -3.5, 0]} b={[0, -0.05, 0]} r={0.09} r2={0.07} color="#fff7e6" />
            <mesh castShadow>
              <cylinderGeometry args={[0.7, 0.75, 0.12, 32]} />
              <meshStandardMaterial color="#fff2d6" roughness={0.4} />
            </mesh>
            {[-0.45, -0.15, 0.15, 0.45].map((mx, j) => (
              <group key={j}>
                <mesh position={[mx, 0.12, 0]}>
                  <sphereGeometry args={[0.13, 14, 10]} />
                  <meshStandardMaterial color={ACCENT} emissive={ACCENT} emissiveIntensity={0.25 + 0.6 * pull} />
                </mesh>
                {/* the attraction: glowing pulses between pad molecules and glass molecules */}
                {pull > 0.01 && (
                  <mesh position={[mx, 0.12 + (0.0 - y) * 0.5 + 0.06, 0]}>
                    <cylinderGeometry args={[0.06, 0.06, Math.max(0.05, -y + 0.05), 8]} />
                    <meshBasicMaterial color="#ffd38a" transparent opacity={pull * (0.55 + 0.45 * Math.sin(t * 12 + i + j))} blending={THREE.AdditiveBlending} depthWrite={false} />
                  </mesh>
                )}
              </group>
            ))}
          </group>
        );
      })}
    </group>
  );
};

// ---------- world 4: the toe peels up from the tip ----------
const SEGS = 4;
const SEG_L = 1.25;
const ToePeel: React.FC<{ t: number; peel: number }> = ({ t, peel }) => {
  // nested segments: each rotates down from its joint; peel runs from the tip (last) backwards
  const angle = (i: number) => -0.32 * ramp(peel, (SEGS - 1 - i) / SEGS * 0.75, (SEGS - 1 - i) / SEGS * 0.75 + 0.4);
  const build = (i: number): React.ReactNode => {
    if (i >= SEGS) return null;
    const detached = angle(i) < -0.05;
    return (
      <group rotation={[0, 0, angle(i)]}>
        <mesh position={[SEG_L / 2, -0.32, 0]} scale={[SEG_L / 2 + 0.08, 0.26, 0.55]} castShadow>
          <sphereGeometry args={[1, 24, 16]} />
          <meshStandardMaterial color={JADE} roughness={0.5} />
        </mesh>
        <mesh position={[SEG_L / 2, -0.1, 0]} scale={[SEG_L / 2, 0.06, 0.5]}>
          <sphereGeometry args={[1, 20, 10]} />
          <meshStandardMaterial color={SKIN} roughness={0.5} />
        </mesh>
        {Array.from({ length: 9 }, (_, h) => {
          const x = 0.12 + (h / 8) * (SEG_L - 0.24);
          return (
            <group key={h}>
              <Seg a={[x, -0.06, 0.2]} b={[x + 0.05, 0.0, 0.2]} r={0.018} color="#fff7e6" />
              <Seg a={[x, -0.06, -0.15]} b={[x + 0.05, 0.0, -0.15]} r={0.018} color="#fff7e6" />
              <mesh position={[x + 0.05, 0.0, 0.03]} visible={!detached}>
                <boxGeometry args={[0.06, 0.012, 0.5]} />
                <meshBasicMaterial color={ACCENT} transparent opacity={0.7} />
              </mesh>
            </group>
          );
        })}
        <group position={[SEG_L, 0, 0]}>{build(i + 1)}</group>
      </group>
    );
  };
  return (
    <group>
      <mesh position={[0, 0.35, 0]}>
        <boxGeometry args={[30, 0.7, 10]} />
        <meshStandardMaterial color={GLASS} transparent opacity={0.22} depthWrite={false} />
      </mesh>
      {/* the rest of the foot, still stuck */}
      <mesh position={[-1.4, -0.45, 0]} scale={[1.2, 0.42, 0.75]} castShadow>
        <sphereGeometry args={[1, 24, 16]} />
        <meshStandardMaterial color={JADE} roughness={0.5} />
      </mesh>
      <group position={[-0.6, 0, 0]}>{build(0)}</group>
      {Array.from({ length: 10 }, (_, i) => (
        <mesh key={i} position={[Math.sin(i * 5.1 + t * 0.4) * 5, -1.5 + Math.cos(i * 2.3 + t * 0.3) * 1.2, 1 + (i % 3)]}>
          <sphereGeometry args={[0.025, 6, 6]} />
          <meshBasicMaterial color="#e9fbff" transparent opacity={0.4} />
        </mesh>
      ))}
    </group>
  );
};

// ---------- cameras ----------
type Shot = { pos: number[]; look: number[]; fov: number };
const blend = (a: Shot, b: Shot, k: number): Shot => ({ pos: mixV(a.pos, b.pos, k), look: mixV(a.look, b.look, k), fov: mix(a.fov, b.fov, k) });
const HERO: Shot = { pos: [0.2, -7.4, 3.2], look: [-0.7, -0.4, 0], fov: 46 };
const BASE_ROLL = -1.3;
const ORBIT: Shot = { pos: [-1.6, -7.2, 3.6], look: [-0.5, -0.35, 0.2], fov: 46 };
const TOE: Shot = { pos: [1.75, -0.95, 2.0], look: [1.3, -0.03, 1.05], fov: 34 };
const HANG: Shot = { pos: [4.2, -5.6, 7.8], look: [0.6, -2.0, 0.3], fov: 46 };

const camAt = (t: number): { shot: Shot; roll: number } => {
  if (t < W2) {
    const PUSH: Shot = { pos: [-0.9, -5.4, 2.6], look: [-0.2, -0.35, 0.1], fov: 46 };
    let s = blend(HERO, PUSH, ramp(t, 0.7, 2.3));
    s = blend(s, ORBIT, ramp(t, 2.3, T_ZOOM));
    s = blend(s, TOE, ramp(t, T_ZOOM - 0.1, W2, Easing.in(Easing.cubic)));
    return { shot: s, roll: mix(BASE_ROLL, 0, ramp(t, T_ZOOM - 0.1, W2)) + Math.PI * (1 - ramp(t, 0.05, 0.8, Easing.inOut(Easing.quad))) };
  }
  if (t < W3) {
    const a: Shot = { pos: [0.6, -1.7, 7.2], look: [0, -1.3, 0], fov: 42 };
    const b: Shot = { pos: [HERO_TIP[0] + 0.55, HERO_TIP[1] - 0.45, HERO_TIP[2] + 1.35], look: [HERO_TIP[0] + 0.05, HERO_TIP[1] - 0.05, HERO_TIP[2]], fov: 34 };
    const s = blend(a, b, ramp(t, T_SPLIT - 0.4, T_HUNDREDS + 0.2));
    return { shot: { ...s, pos: [s.pos[0] - 0.4 * ramp(t, W2, W3), s.pos[1], s.pos[2]] }, roll: 0 };
  }
  if (t < W4) {
    const a: Shot = { pos: [1.3, -2.4, 6.2], look: [0, -0.6, 0], fov: 42 };
    const b: Shot = { pos: [-0.6, -1.8, 5.0], look: [0, -0.5, 0], fov: 40 };
    return { shot: blend(a, b, ramp(t, W3, W4, (x) => x)), roll: 0 };
  }
  if (t < W5) {
    const a: Shot = { pos: [0.8, -1.0, 6.0], look: [0.8, -0.5, 0], fov: 42 };
    const b: Shot = { pos: [2.0, -1.7, 7.0], look: [1.6, -1.0, 0], fov: 44 };
    return { shot: blend(a, b, ramp(t, PEEL.start, T_UP + 0.3)), roll: 0 };
  }
  const drift = ramp(t, W5, PAYOFF.start + 0.2, (x) => x);
  const hang: Shot = { pos: [HANG.pos[0] - 2.6 * drift, HANG.pos[1] + 0.8 * drift, HANG.pos[2] - 1.2 * drift], look: HANG.look, fov: HANG.fov - 4 * drift };
  let s = blend(hang, HERO, ramp(t, PAYOFF.start + 0.2, PAYOFF.start + 1.6));
  const shake = t > T_TEN && t < T_TEN + 0.6 ? Math.sin((t - T_TEN) * 50) * 0.12 * Math.exp(-(t - T_TEN) * 6) : 0;
  s = { ...s, pos: [s.pos[0] + shake, s.pos[1] - shake, s.pos[2]] };
  return { shot: s, roll: BASE_ROLL * ramp(t, PAYOFF.start + 0.2, PAYOFF.start + 1.6) + Math.PI * ramp(t, END - 0.55, END - 0.02, Easing.in(Easing.quad)) };
};

// ---------- HTML overlays ----------
const STAGES = ["TOE", "HAIRS", "TIPS", "MOLECULES"];
const ZoomMeter: React.FC<{ t: number }> = ({ t }) => {
  const on = ramp(t, GRIP.start + 0.1, GRIP.start + 0.4) * (1 - ramp(t, W4 - 0.25, W4));
  if (on <= 0) return null;
  const stage = t < T_ZOOM ? -1 : t < W2 ? 0 : t < T_SPLIT ? 1 : t < W3 ? 2 : 3;
  const fill = (stage + 1) / 4;
  return (
    <div style={{ position: "absolute", top: 250, left: 56, opacity: on, fontFamily: FONT, zIndex: 40 }}>
      <div style={{ background: "rgba(6,16,22,0.72)", borderRadius: 26, padding: "16px 26px 18px", border: `4px solid ${stage === 3 ? ACCENT : "#3c5a66"}` }}>
        <div style={{ fontSize: 34, fontWeight: 700, letterSpacing: 2, color: "#cfe7ee" }}>ZOOM</div>
        <div style={{ position: "relative", marginTop: 12, width: 420, height: 16, borderRadius: 8, background: "#20343e" }}>
          <div style={{ width: `${fill * 100}%`, height: "100%", borderRadius: 8, background: ACCENT }} />
        </div>
        <div style={{ display: "flex", gap: 12, marginTop: 12 }}>
          {STAGES.map((s, i) => (
            <div key={s} style={{ fontSize: 26, fontWeight: 700, color: i <= stage ? (i === stage ? ACCENT : "#e8f4f7") : "#5d7480", letterSpacing: 1 }}>{s}</div>
          ))}
        </div>
      </div>
    </div>
  );
};

const Label: React.FC<{ t: number }> = ({ t }) => {
  let text = "";
  let color = "#ffffff";
  if (t >= GRIP.start && t < T_ZOOM) text = "NO GLUE  ·  NO SUCTION";
  if (t >= HAIRS.start + 0.05 && t < T_SPLIT) text = "MILLIONS OF HAIRS";
  if (t >= T_HUNDREDS && t < W3) { text = "HUNDREDS OF TIPS EACH"; color = ACCENT; }
  if (t >= T_MOLS && t < W4) { text = "MOLECULES PULL"; color = ACCENT; }
  if (t >= T_PEELS && t < W5) text = "PEEL IT UP";
  if (t >= T_TEN - 0.05 && t < PAYOFF.start) { text = "ONE FOOT ≈ 10 KG  (IN THEORY)"; color = ACCENT; }
  if (!text) return null;
  return (
    <div style={{ position: "absolute", top: 1250, width: "100%", textAlign: "center", zIndex: 45 }}>
      <span style={{ fontFamily: FONT, fontWeight: 700, fontSize: 60, letterSpacing: 3, color, background: "rgba(6,16,22,0.76)", padding: "10px 32px", borderRadius: 20 }}>{text}</span>
    </div>
  );
};

export const GeckoGlass: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const { shot, roll } = camAt(t);

  // gecko pose: scurrying feet at the start, one foot only during the hold
  const step = (i: number) => (t < GRIP.start ? 1 - 0.85 * Math.max(0, Math.sin(t * 7 + i * Math.PI * 0.5)) * (1 - ramp(t, 1.4, 2.2)) : 1);
  const hold = ramp(t, HOLD.start - 0.05, HOLD.start + 0.6) * (1 - ramp(t, PAYOFF.start + 0.3, PAYOFF.start + 1.3));
  const attached = [0, 1, 2, 3].map((i) => (i === 0 ? 1 : step(i) * (1 - hold)));
  attached[0] = step(0) * (t < GRIP.start ? 1 : 1);
  const weightShow = ramp(t, HOLD.start + 0.2, T_TEN, Easing.out(Easing.back(1.4))) * (1 - ramp(t, PAYOFF.start, PAYOFF.start + 0.8));
  const drop = 0.5 * hold + (t > T_TEN && t < T_TEN + 0.6 ? Math.sin((t - T_TEN) * 30) * 0.05 * Math.exp(-(t - T_TEN) * 6) : 0);
  const gripGlow = Math.max(ramp(t, GRIP.start, GRIP.start + 0.4) * (1 - ramp(t, T_ZOOM, T_ZOOM + 0.3)), hold);

  // zoom flashes at each world cut
  const flashAt = (c: number) => Math.max(0, 1 - Math.abs(t - c) / 0.14);
  const flash = Math.max(flashAt(W2), flashAt(W3), flashAt(W4), flashAt(W5));

  const spread = ramp(t, T_SPLIT, T_HUNDREDS + 0.3, Easing.out(Easing.cubic));
  const press = ramp(t, PULL.start, T_CLOSE + 0.2, (x) => x);
  const pull = ramp(t, T_MOLS - 0.1, T_MOLS + 0.3);
  const peel = ramp(t, T_LETGO, T_UP + 0.25, (x) => x);

  return (
    <AbsoluteFill style={{ background: BG }}>
      <Stage3D background={BG} dpr={0.6} camera={{ position: HERO.pos as [number, number, number], fov: HERO.fov }}>
        <Rig pos={shot.pos} look={shot.look} fov={shot.fov} roll={roll} />
        <fog attach="fog" args={[BG, 14, 34]} />
        <directionalLight position={[4, -9, 6]} intensity={2.2} color="#fff3e0" />
        <pointLight position={[-3, -3, 4]} intensity={10} distance={18} color="#9fe9ff" />
        {(t < W2 || t >= W5) && (
          <group>
            <GlassCeiling glow={gripGlow} />
            <Gecko t={t} attached={attached} drop={drop} />
            <Weight show={weightShow} t={t} />
          </group>
        )}
        {t >= W2 && t < W3 && <HairForest t={t} spread={spread} />}
        {t >= W3 && t < W4 && <Pads t={t} press={press} pull={pull} />}
        {t >= W4 && t < W5 && <ToePeel t={t} peel={peel} />}
      </Stage3D>
      <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 45%, #fff6e3 0%, #9fe9ff 60%, rgba(0,0,0,0) 100%)", opacity: flash * 0.85 }} />
      <ZoomMeter t={t} />
      <Label t={t} />
      <HookTitle lines={["UPSIDE DOWN.", "WHAT'S", "HOLDING IT?"]} until={HOOK.end} accent={ACCENT} />
      <SeriesTag name="Why It Happens" n={32} accent={ACCENT} from={HOOK.end + 0.2} until={HOOK.end + 2} />
      <Captions lines={timeline.lines} top={1440} accent={ACCENT} from={HOOK.end + 0.2} />
      <SeriesOutro name="Why It Happens" next={33} accent={ACCENT} />
      <Audio src={staticFile("gecko-glass/narration.wav")} />
      <Audio src={staticFile("gecko-glass/bed.wav")} volume={0.6} />
    </AbsoluteFill>
  );
};
