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
import timelineJson from "../../../videos/mint-soda/timeline.json";

// 3D (PLAYBOOK 2g). A plain cola bottle on a picnic table and one mint: the soda geyser is physical, not chemical.
// Palette: sunny sky blue, grass green, cola brown, foam cream, mint white, sunshine yellow accent.
// SIMPLIFIED: the pits on the mint are drawn millions of times larger than life; slow motion is marked on screen.
const timeline = timelineJson as { duration: number; lines: Line[] };
const line = (id: string) => timeline.lines.find((l) => l.id === id)!;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z'-]/g, "");
const at = (id: string, w: string) => line(id).words.find((x) => norm(x.text).startsWith(w))!.start;

const ACCENT = "#ffd23a";
const COLA = "#5a2a12";
const FOAM = "#f6ead2";
const SKY = "#86cdf5";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.inOut(Easing.cubic);
const ramp = (t: number, a: number, b: number, e: (x: number) => number = ease) => interpolate(t, [a, Math.max(b, a + 0.01)], [0, 1], { ...clamp, easing: e });
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const mixV = (a: number[], b: number[], k: number) => a.map((v, i) => mix(v, b[i], k)) as [number, number, number];

const HOOK = line("hook");
const FIZZ = line("fizz");
const GAS = line("gas");
const PITS = line("pits");
const STRANGE = line("strange");
const BURST = line("burst");
const PAYOFF = line("payoff");
const END = timeline.duration;
const T_OPEN = at("fizz", "open");
const T_START = at("gas", "start");
const T_PITS = at("pits", "pits");
const T_CHEM = at("strange", "chemical");
const T_RUSH = at("burst", "rushes");
const REW_END = T_OPEN - 0.05; // rewind finished
const LOOP = END - 1.0;

// bottle geometry (table top at y = 0)
const BR = 0.55; // body radius
const BODY = 2.2;
const NECK_Y = 2.8;
const TOP_Y = 3.15;
const FULL = 2.1;

const rand = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

// ---------- story curves ----------
// fountain strength 0..1
const fountainAt = (t: number) => {
  if (t < FIZZ.start) return mix(0.3, 1, ramp(t, 0, 0.55, Easing.out(Easing.cubic)));
  if (t < REW_END) return 1 - ramp(t, FIZZ.start, REW_END - 0.1);
  if (t < BURST.start) return 0;
  const up = ramp(t, BURST.start + 0.2, T_RUSH + 0.3, Easing.out(Easing.cubic));
  return mix(up, 0.3, ramp(t, LOOP, END - 0.03));
};
// soda level (y of the surface)
const levelAt = (t: number) => {
  const low = 0.75;
  if (t < FIZZ.start) return mix(1.35, 1.2, ramp(t, 0, FIZZ.start, (x) => x));
  if (t < REW_END) return mix(1.2, FULL, ramp(t, FIZZ.start, REW_END));
  if (t < BURST.start) return FULL;
  const d = mix(FULL, low, ramp(t, BURST.start + 0.3, PAYOFF.start + 1.5, (x) => x));
  return t >= LOOP ? mix(d, 1.35, ramp(t, LOOP, END - 0.03)) : d;
};
// mint position
const mintAt = (t: number): { y: number; vis: number; spin: number } => {
  if (t < FIZZ.start) return { y: 0.08, vis: 1, spin: 0 };
  if (t < REW_END) {
    // rewound: flies back up out of the neck
    const k = ramp(t, FIZZ.start + 0.1, REW_END - 0.1);
    return { y: mix(0.08, 4.6, k), vis: k < 0.98 ? 1 : 0, spin: k * 6 };
  }
  if (t < GAS.start + 0.2) return { y: 4.6, vis: 0, spin: 0 };
  if (t < T_START) {
    // held above the open neck, lowering slowly: the wait
    const k = ramp(t, GAS.start + 0.2, T_START, (x) => x);
    return { y: mix(4.2, 3.55, k), vis: 1, spin: t * 1.5 };
  }
  // drops in; sinks to the bottom
  const dt = t - T_START;
  const y = Math.max(0.08, 3.55 - 4.9 * dt * dt * 1.6 - dt * 0.6);
  return { y, vis: 1, spin: T_START * 1.5 + dt * 3 };
};
const slowMo = (t: number) => t >= T_START + 0.25 && t < BURST.start + 0.2;

// ---------- camera ----------
type Shot = { pos: number[]; look: number[]; fov: number };
const blend = (a: Shot, b: Shot, k: number): Shot => ({ pos: mixV(a.pos, b.pos, k), look: mixV(a.look, b.look, k), fov: mix(a.fov, b.fov, k) });
const START: Shot = { pos: [1.3, 1.3, 5.6], look: [0, 3.5, 0], fov: 68 };
const SIDE: Shot = { pos: [0.9, 1.9, 5.4], look: [0, 1.35, 0], fov: 52 };
const NECK: Shot = { pos: [1.0, 3.6, 3.9], look: [0, 2.9, 0], fov: 52 };
const MINT: Shot = { pos: [0.18, 0.42, 0.42], look: [0, 0.1, 0], fov: 50 };
const MINT2: Shot = { pos: [-0.26, 0.5, 0.32], look: [0, 0.1, 0], fov: 52 };
const WIDE: Shot = { pos: [1.6, 2.6, 8.4], look: [0, 4.0, 0], fov: 60 };
const NECK0: Shot = { pos: [0.9, 2.7, 3.0], look: [0, 3.6, 0], fov: 64 };
const SIDE2: Shot = { pos: [0.6, 1.7, 3.9], look: [0, 1.3, 0], fov: 52 };
const camAt = (t: number): Shot => {
  let s = blend(NECK0, START, ramp(t, 0.15, 1.3));
  s = blend(s, SIDE, ramp(t, FIZZ.start + 0.2, T_OPEN + 0.6));
  s = blend(s, SIDE2, ramp(t, T_OPEN + 0.6, GAS.start + 0.3, (x) => x));
  s = blend(s, NECK, ramp(t, GAS.start + 0.3, T_START - 0.3));
  s = blend(s, SIDE, ramp(t, T_START - 0.1, PITS.start + 0.1));
  s = blend(s, MINT, ramp(t, PITS.start + 0.1, T_PITS + 0.1));
  s = blend(s, MINT2, ramp(t, STRANGE.start, STRANGE.end));
  s = blend(s, WIDE, ramp(t, BURST.start, T_RUSH + 0.6));
  s = blend(s, START, ramp(t, PAYOFF.start + 0.4, LOOP));
  s = blend(s, NECK0, ramp(t, LOOP, END - 0.03));
  return s;
};
const closeAt = (t: number) => ramp(t, PITS.start + 0.4, T_PITS - 0.2) * (1 - ramp(t, BURST.start, BURST.start + 0.5));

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
const Picnic: React.FC = () => (
  <group>
    <mesh position={[0, -0.6, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[80, 80]} />
      <meshStandardMaterial color="#5fb35a" roughness={0.9} />
    </mesh>
    {/* table top with planks */}
    {Array.from({ length: 5 }, (_, i) => (
      <mesh key={i} position={[0, -0.09, -2.4 + i * 1.2]} receiveShadow castShadow>
        <boxGeometry args={[6.5, 0.18, 1.12]} />
        <meshStandardMaterial color={i % 2 ? "#c98a4b" : "#bf7f42"} roughness={0.75} />
      </mesh>
    ))}
    {/* distant trees and hills */}
    {Array.from({ length: 9 }, (_, i) => {
      const x = -14 + i * 3.5 + rand(i) * 1.5;
      const h = 3 + rand(i + 3) * 2.5;
      return (
        <group key={i} position={[x, -0.6, -16 - rand(i + 7) * 6]}>
          <mesh position={[0, h / 2 + 0.6, 0]}>
            <coneGeometry args={[1.3, h, 10]} />
            <meshStandardMaterial color={i % 2 ? "#3f8f4a" : "#4aa055"} roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.3, 0]}>
            <cylinderGeometry args={[0.18, 0.22, 0.8, 8]} />
            <meshStandardMaterial color="#7a5232" />
          </mesh>
        </group>
      );
    })}
    <mesh position={[0, -4, -30]}>
      <sphereGeometry args={[12, 24, 16]} />
      <meshStandardMaterial color="#7fc46f" roughness={1} />
    </mesh>
    <mesh position={[9, 14, -40]}>
      <sphereGeometry args={[2.6, 24, 16]} />
      <meshBasicMaterial color="#fff3b0" />
    </mesh>
  </group>
);

const Bottle: React.FC<{ level: number; wall: number }> = ({ level, wall }) => {
  const h = Math.max(0.05, level - 0.03);
  return (
    <group>
      {/* soda */}
      <mesh position={[0, 0.03 + h / 2, 0]}>
        <cylinderGeometry args={[BR - 0.04, BR - 0.05, h, 48]} />
        <meshStandardMaterial color={COLA} roughness={0.2} transparent opacity={0.82} emissive={COLA} emissiveIntensity={0.2} />
      </mesh>
      {/* glass-like plastic walls */}
      {wall > 0.02 && (
        <group>
          <mesh position={[0, BODY / 2, 0]} castShadow>
            <cylinderGeometry args={[BR, BR, BODY, 48, 1, true]} />
            <meshStandardMaterial color="#d9f1ff" roughness={0.05} metalness={0.1} transparent opacity={0.22 * wall} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
          <mesh position={[0, (BODY + NECK_Y) / 2, 0]}>
            <cylinderGeometry args={[0.21, BR, NECK_Y - BODY, 48, 1, true]} />
            <meshStandardMaterial color="#d9f1ff" roughness={0.05} transparent opacity={0.26 * wall} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
          <mesh position={[0, (NECK_Y + TOP_Y) / 2, 0]}>
            <cylinderGeometry args={[0.2, 0.21, TOP_Y - NECK_Y, 32, 1, true]} />
            <meshStandardMaterial color="#d9f1ff" roughness={0.05} transparent opacity={0.3 * wall} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
          <mesh position={[0, TOP_Y, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.205, 0.025, 8, 32]} />
            <meshStandardMaterial color="#ffffff" transparent opacity={0.8 * wall} />
          </mesh>
          {/* plain label band, no brand */}
          <mesh position={[0, 0.62, 0]}>
            <cylinderGeometry args={[BR + 0.005, BR + 0.005, 0.42, 48, 1, true]} />
            <meshStandardMaterial color="#e23b3b" roughness={0.5} transparent opacity={0.9 * wall} side={THREE.DoubleSide} />
          </mesh>
        </group>
      )}
    </group>
  );
};

const Mint: React.FC<{ y: number; spin: number; bubbling: number; t: number }> = ({ y, spin, bubbling, t }) => {
  const pits = useMemo(
    () =>
      Array.from({ length: 46 }, (_, i) => {
        const r = 0.15 * Math.sqrt(rand(i + 20));
        const a = rand(i + 40) * Math.PI * 2;
        return [Math.cos(a) * r, Math.sin(a) * r, 0.011 + rand(i + 60) * 0.009] as [number, number, number];
      }),
    []
  );
  return (
    <group position={[0, y, 0]} rotation={[0.25, spin, 0.1]}>
      <mesh scale={[1, 0.36, 1]} castShadow>
        <sphereGeometry args={[0.17, 40, 24]} />
        <meshStandardMaterial color="#fbfbf6" roughness={0.85} />
      </mesh>
      {/* pits on the top face (drawn huge), each with a trapped air pocket that grows a bubble */}
      {pits.map(([px, pz, pr], i) => {
        const yy = 0.061 * Math.sqrt(Math.max(0, 1 - (px * px + pz * pz) / 0.0289));
        const u = (t * (0.9 + rand(i) * 0.8) + rand(i + 90)) % 1;
        const grow = bubbling * u;
        return (
          <group key={i} position={[px, yy + 0.007, pz]}>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.001, 0]}>
              <circleGeometry args={[pr, 14]} />
              <meshStandardMaterial color="#5e574c" roughness={1} />
            </mesh>
            {bubbling > 0.02 && (
              <mesh position={[0, pr * 0.6 + grow * 0.03 + (u > 0.75 ? (u - 0.75) * 0.5 : 0), 0]}>
                <sphereGeometry args={[pr * (0.35 + grow * 0.75), 12, 10]} />
                <meshStandardMaterial color="#e8f7ff" roughness={0.05} transparent opacity={0.8} emissive="#ffffff" emissiveIntensity={0.25} />
              </mesh>
            )}
          </group>
        );
      })}
    </group>
  );
};

// dissolved gas: tiny dots in the soda; they drift toward the mint once it lands
const Gas: React.FC<{ t: number; level: number; on: number; pull: number; mintY: number; close: number }> = ({ t, level, on, pull, mintY, close }) => {
  const pts = useMemo(() => Array.from({ length: 90 }, (_, i) => [rand(i + 300), rand(i + 400), rand(i + 500)]), []);
  if (on < 0.02) return null;
  return (
    <group>
      {pts.map(([a, b, c], i) => {
        const ang = a * Math.PI * 2 + t * 0.2;
        const rr = (BR - 0.1) * Math.sqrt(b);
        let x = Math.cos(ang) * rr;
        let z = Math.sin(ang) * rr;
        let y = 0.1 + c * (level - 0.2);
        const k = pull * ((t * 0.5 + c) % 1);
        x = mix(x, x * 0.25, k);
        z = mix(z, z * 0.25, k);
        y = mix(y, mintY + 0.05, k);
        return (
          <mesh key={i} position={[x, y, z]}>
            <sphereGeometry args={[0.034 * (1 - 0.8 * close), 6, 5]} />
            <meshBasicMaterial color="#ffe9c4" transparent opacity={on * 0.85} />
          </mesh>
        );
      })}
    </group>
  );
};

// slow fizz: a few lazy bubbles off the wall
const Fizz: React.FC<{ t: number; on: number; level: number }> = ({ t, on, level }) => {
  if (on < 0.02) return null;
  return (
    <group>
      {Array.from({ length: 12 }, (_, i) => {
        const u = (t * 0.35 + rand(i + 700)) % 1;
        const a = rand(i + 710) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(a) * 0.42, 0.15 + u * (level - 0.2), Math.sin(a) * 0.42]}>
            <sphereGeometry args={[0.05, 10, 8]} />
            <meshStandardMaterial color="#fff6e0" transparent opacity={on * 0.9} />
          </mesh>
        );
      })}
    </group>
  );
};

// bubble storm rising from the mint inside the bottle
const Storm: React.FC<{ t: number; on: number; level: number; mintY: number }> = ({ t, on, level, mintY }) => {
  if (on < 0.02) return null;
  return (
    <group>
      {Array.from({ length: 80 }, (_, i) => {
        const u = (t * (0.5 + rand(i + 800) * 0.6) + rand(i + 810)) % 1;
        const a = rand(i + 820) * Math.PI * 2;
        const spread = 0.05 + u * 0.38 * rand(i + 830);
        const y = mintY + 0.05 + u * (level - mintY);
        return (
          <mesh key={i} position={[Math.cos(a) * spread, y, Math.sin(a) * spread]}>
            <sphereGeometry args={[0.025 + u * 0.05, 8, 6]} />
            <meshStandardMaterial color="#fff3dc" transparent opacity={on * 0.85} />
          </mesh>
        );
      })}
    </group>
  );
};

// the fountain of foam above the neck
const Fountain: React.FC<{ t: number; f: number }> = ({ t, f }) => {
  if (f < 0.02) return null;
  const H = 5.2 * f;
  return (
    <group position={[0, TOP_Y, 0]}>
      {Array.from({ length: 170 }, (_, i) => {
        const u = (t * 1.3 + rand(i + 900)) % 1;
        const a = rand(i + 910) * Math.PI * 2;
        const y = u * H;
        const spread = 0.08 + u * u * 1.5 * (0.4 + rand(i + 920));
        const fallOut = u > 0.8 ? (u - 0.8) * 2.5 : 0;
        return (
          <mesh key={i} position={[Math.cos(a) * (spread + fallOut * 0.6), y - fallOut * fallOut * 1.5, Math.sin(a) * (spread + fallOut * 0.6)]} castShadow={i % 4 === 0}>
            <sphereGeometry args={[0.12 + u * 0.26 + rand(i + 930) * 0.08, 12, 9]} />
            <meshStandardMaterial color={u < 0.15 ? "#d9b58c" : FOAM} roughness={0.7} transparent opacity={Math.min(1, 1.4 - u)} />
          </mesh>
        );
      })}
      {/* solid core jet */}
      <mesh position={[0, H * 0.4, 0]}>
        <cylinderGeometry args={[0.22, 0.17, H * 0.8, 20]} />
        <meshStandardMaterial color="#efdcbf" roughness={0.8} />
      </mesh>
    </group>
  );
};

const Splash: React.FC<{ t: number; t0: number; y: number }> = ({ t, t0, y }) => {
  const a = t - t0;
  if (a < 0 || a > 0.5) return null;
  return (
    <mesh position={[0, y + 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[0.1 + a * 0.8, 0.16 + a * 0.8, 40]} />
      <meshBasicMaterial color={FOAM} transparent opacity={0.9 * (1 - a / 0.5)} side={THREE.DoubleSide} />
    </mesh>
  );
};

// foam blobs flung sideways at the launch
const Spray: React.FC<{ t: number }> = ({ t }) => {
  if (t > 1.4) return null;
  return (
    <group position={[0, TOP_Y + 0.6, 0]}>
      {Array.from({ length: 22 }, (_, i) => {
        const a = (i / 22) * Math.PI * 2;
        const v = 1.6 + rand(i + 990) * 1.4;
        const tt = t + 0.12;
        return (
          <mesh key={i} position={[Math.cos(a) * v * tt, 2.2 * tt - 4.9 * tt * tt + rand(i + 991) * 0.5, Math.sin(a) * v * tt]}>
            <sphereGeometry args={[0.09 + rand(i + 992) * 0.08, 10, 8]} />
            <meshStandardMaterial color={FOAM} roughness={0.7} transparent opacity={1 - t / 1.4} />
          </mesh>
        );
      })}
    </group>
  );
};

const Label: React.FC<{ t: number }> = ({ t }) => {
  let text = "";
  if (t >= T_OPEN + 0.5 && t < GAS.start) text = "NO MINT: SLOW FIZZ";
  if (t >= GAS.start + 0.3 && t < T_START - 0.2) text = "DISSOLVED GAS";
  if (t >= T_PITS - 0.2 && t < STRANGE.start) text = "TINY PITS · DRAWN HUGE";
  if (t >= T_CHEM - 0.2 && t < BURST.start) text = "PHYSICAL, NOT CHEMICAL";
  if (t >= T_RUSH - 0.2 && t < PAYOFF.start) text = "ALL AT ONCE";
  if (!text) return null;
  return (
    <div style={{ position: "absolute", top: 1250, width: "100%", textAlign: "center", zIndex: 45 }}>
      <span style={{ fontFamily: FONT, fontWeight: 700, fontSize: 50, letterSpacing: 1.5, color: "#2b1a08", background: "rgba(255,248,225,0.94)", padding: "10px 26px", borderRadius: 20, border: `4px solid ${ACCENT}` }}>{text}</span>
    </div>
  );
};

const Chip: React.FC<{ text: string }> = ({ text }) => (
  <div style={{ position: "absolute", top: 250, right: 56, zIndex: 40, fontFamily: FONT, fontSize: 34, fontWeight: 700, letterSpacing: 2, color: "#2b1a08", background: ACCENT, padding: "8px 20px", borderRadius: 14 }}>{text}</div>
);

export const MintSoda: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const f = fountainAt(t);
  const level = levelAt(t);
  const m = mintAt(t);
  const close = closeAt(t);
  const wall = 1 - close;
  const landed = t >= T_START + 0.3;
  const bubbling = t < FIZZ.start ? 1 : landed ? ramp(t, T_START + 0.3, T_PITS) : 0;
  // slow motion inside: bubble clocks run at a quarter speed
  const tb = slowMo(t) ? T_START + 0.25 + (t - T_START - 0.25) * 0.3 : t;
  const stormOn = t < FIZZ.start ? 1 : t < REW_END ? 1 - ramp(t, FIZZ.start, FIZZ.start + 0.5) : landed ? ramp(t, T_START + 0.3, T_START + 0.8) * (1 - close * 0.8) : 0;
  const gasOn = ramp(t, GAS.start, GAS.start + 0.6) * (1 - ramp(t, BURST.start + 0.5, BURST.start + 1.2));
  const pull = ramp(t, STRANGE.start, T_CHEM + 0.5);

  const shot = camAt(t);
  const kick = (t0: number, a: number) => (t > t0 ? a * Math.exp(-(t - t0) * 6) : 0);
  const shakeAmt = (t < 0.6 ? 0.03 : 0) + kick(T_START + 0.3, 0.03) + kick(T_RUSH, 0.08) + (f > 0.5 ? 0.012 : 0);
  const camPos = [shot.pos[0] + Math.sin(t * 71) * shakeAmt, shot.pos[1] + Math.cos(t * 67) * shakeAmt, shot.pos[2]];
  const bg = new THREE.Color(SKY).lerp(new THREE.Color("#3a1c0c"), close).getStyle();
  const rewind = t >= FIZZ.start && t < REW_END + 0.2;

  return (
    <AbsoluteFill style={{ background: SKY }}>
      <Stage3D background={bg} dpr={0.6} camera={{ position: [1.5, 1.1, 6.6], fov: 62 }}>
        <Rig pos={camPos} look={shot.look} fov={shot.fov} />
        <pointLight position={[2, 4, 4]} intensity={18} distance={14} color="#fff6dd" />
        {close > 0.02 && <pointLight position={[0.2, 0.7, 0.6]} intensity={1.5 * close} distance={2} color="#ffe6c0" />}
        {close < 0.98 && <Picnic />}
        <Bottle level={level} wall={wall} />
        <Gas t={tb} level={level} on={gasOn} pull={pull} mintY={m.y} close={close} />
        <Fizz t={t} on={ramp(t, T_OPEN, T_OPEN + 0.4) * (1 - ramp(t, T_START, T_START + 0.4))} level={level} />
        {close < 0.3 && <Storm t={tb} on={stormOn} level={level} mintY={0.08} />}
        {m.vis > 0 && <Mint y={m.y} spin={m.spin} bubbling={bubbling} t={tb} />}
        <Fountain t={t} f={f} />
        <Splash t={t} t0={T_START + 0.39} y={FULL} />
        <Spray t={t} />
      </Stage3D>
      {rewind && <Chip text="◀◀ REWIND" />}
      {slowMo(t) && !rewind && <Chip text="SLOW MOTION · MODEL" />}
      <Label t={t} />
      <HookTitle lines={["ONE MINT.", "WHY DID IT ERUPT?"]} until={HOOK.end} accent={ACCENT} top={170} />
      <SeriesTag name="Why It Happens" n={40} accent={ACCENT} from={HOOK.end + 0.2} until={HOOK.end + 2} />
      <Captions lines={timeline.lines} top={1440} accent={ACCENT} from={HOOK.end + 0.2} />
      <SeriesOutro name="Why It Happens" next={41} accent={ACCENT} />
      <Audio src={staticFile("mint-soda/narration.wav")} />
      <Audio src={staticFile("mint-soda/bed.wav")} volume={0.6} />
    </AbsoluteFill>
  );
};
