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
import timelineJson from "../../../videos/night-vision/timeline.json";

// 3D (PLAYBOOK 2g). A fox in a dark forest clearing and a night-vision scope on a tripod, then the image
// intensifier tube cut open: photocathode, microchannel plate, phosphor screen.
// Palette: midnight navy, starlight white, night-vision green, electron cyan.
// SIMPLIFIED: the tube is drawn cut open and far larger than life; a real plate has millions of channels.
const timeline = timelineJson as { duration: number; lines: Line[] };
const line = (id: string) => timeline.lines.find((l) => l.id === id)!;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z'-]/g, "");
const at = (id: string, w: string) => line(id).words.find((x) => norm(x.text).startsWith(w))!.start;

const ACCENT = "#7dff6a";
const ELEC = "#5fe3ff";
const STAR = "#fff6d8";
const BG = "#060a14";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.inOut(Easing.cubic);
const ramp = (t: number, a: number, b: number, e: (x: number) => number = ease) => interpolate(t, [a, Math.max(b, a + 0.01)], [0, 1], { ...clamp, easing: e });
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const mixV = (a: number[], b: number[], k: number) => a.map((v, i) => mix(v, b[i], k)) as [number, number, number];
const rand = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

const HOOK = line("hook");
const FAINT = line("faint");
const COVER = line("cover");
const PLATE = line("plate");
const TRICK = line("trick");
const SCREEN = line("screen");
const PAYOFF = line("payoff");
const END = timeline.duration;
const T_CATCH = at("faint", "catches");
const T_BLOCK = at("cover", "block");
const T_NOTHING = at("cover", "nothing");
const T_HITS = at("plate", "hits");
const T_KNOCKS = at("plate", "knocks");
const T_TINY = at("trick", "tiny");
const T_THOUS = at("trick", "thousands");
const T_SLAM = at("screen", "slam");
const T_LIGHTS = at("screen", "lights");

// scope on its tripod: tube axis along world z, front (objective) facing the fox at the origin
const DEV: [number, number, number] = [0, 1.0, 5];
const Z_LENS = -0.55;
const Z_CATH = -0.3;
const Z_MCP = 0;
const Z_SCREEN = 0.25;
const Z_EYE = 0.55;
const TR = 0.24; // tube inner radius

// ---------- story curves ----------
// night-vision view amount (green circle on screen)
const nvAt = (t: number) => {
  if (t < FAINT.start + 0.2) return 1;
  if (t < SCREEN.start) return 1 - ramp(t, FAINT.start + 0.2, FAINT.start + 0.9);
  return ramp(t, T_LIGHTS + 0.2, T_LIGHTS + 1.0);
};
const lidAt = (t: number) => ramp(t, T_BLOCK - 0.1, T_NOTHING - 0.2, Easing.in(Easing.quad)) * (1 - ramp(t, PLATE.start - 0.2, PLATE.start + 0.5));
const dark = (t: number) => ramp(t, T_NOTHING - 0.3, T_NOTHING) * (1 - ramp(t, PLATE.start - 0.1, PLATE.start + 0.3));
const cutAt = (t: number) => ramp(t, PLATE.start, PLATE.start + 0.8) * (1 - ramp(t, T_LIGHTS + 0.2, T_LIGHTS + 0.9));
const screenGlow = (t: number) => (t < FAINT.start ? 1 : ramp(t, T_SLAM + 0.2, T_LIGHTS + 0.2));

// ---------- camera ----------
type Shot = { pos: number[]; look: number[]; fov: number };
const blend = (a: Shot, b: Shot, k: number): Shot => ({ pos: mixV(a.pos, b.pos, k), look: mixV(a.look, b.look, k), fov: mix(a.fov, b.fov, k) });
const NV: Shot = { pos: [0, 1.0, 5.6], look: [0.05, 0.5, 0], fov: 34 };
const NV0: Shot = { pos: [0.05, 0.95, 5.5], look: [0.07, 0.5, 0], fov: 31 };
const WIDE: Shot = { pos: [2.4, 1.9, 8.2], look: [0, 1.3, 2.2], fov: 52 };
const HIGH: Shot = { pos: [5.5, 6.5, 13], look: [0, 2.5, 2], fov: 60 };
const TUBE: Shot = { pos: [DEV[0] + 1.35, DEV[1] + 0.35, DEV[2] - 0.45], look: [DEV[0], DEV[1], DEV[2] - 0.35], fov: 46 };
const TUBE2: Shot = { pos: [DEV[0] + 0.85, DEV[1] - 0.15, DEV[2] - 0.2], look: [DEV[0], DEV[1], DEV[2] - 0.32], fov: 44 };
const MCP: Shot = { pos: [DEV[0] + 0.62, DEV[1] + 0.22, DEV[2] - 0.42], look: [DEV[0], DEV[1], DEV[2] + 0.03], fov: 44 };
const SCR: Shot = { pos: [DEV[0] + 0.9, DEV[1] + 0.2, DEV[2] + 0.75], look: [DEV[0], DEV[1], DEV[2] + 0.2], fov: 46 };
const camAt = (t: number): Shot => {
  let s = blend(NV0, NV, ramp(t, 0, HOOK.end, (x) => x));
  s = blend(s, WIDE, ramp(t, FAINT.start + 0.1, T_CATCH + 0.2));
  s = blend(s, HIGH, ramp(t, T_BLOCK - 0.3, T_NOTHING));
  s = blend(s, TUBE, ramp(t, PLATE.start - 0.1, PLATE.start + 1.1));
  s = blend(s, TUBE2, ramp(t, PLATE.start + 1.1, TRICK.start, (x) => x));
  s = blend(s, MCP, ramp(t, TRICK.start, T_TINY + 0.4));
  s = blend(s, SCR, ramp(t, SCREEN.start - 0.2, T_SLAM + 0.3));
  s = blend(s, NV, ramp(t, T_LIGHTS, T_LIGHTS + 1.0));
  s = blend(s, NV0, ramp(t, PAYOFF.start + 0.5, END - 0.03));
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

// colour in the night (nv = 0) or through the scope (nv = 1)
const tone = (night: string, green: string, nv: number) => new THREE.Color(night).lerp(new THREE.Color(green), nv);

// ---------- objects ----------
const Forest: React.FC<{ nv: number }> = ({ nv }) => {
  const trees = useMemo(
    () =>
      Array.from({ length: 26 }, (_, i) => {
        const a = (i / 26) * Math.PI * 2 + rand(i) * 0.2;
        const r = 5.5 + rand(i + 5) * 5;
        return [Math.cos(a) * r, Math.sin(a) * r - 2, 2.5 + rand(i + 9) * 2.5] as [number, number, number];
      }).filter(([, z]) => z < 0.8),
    []
  );
  const ground = tone("#0e1a1c", "#1f5a1c", nv);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[80, 80]} />
        <meshStandardMaterial color={ground} roughness={1} emissive={"#2a8f23"} emissiveIntensity={0.18 * nv} />
      </mesh>
      {trees.map(([x, z, h], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh position={[0, h / 2 + 0.5, 0]} castShadow>
            <coneGeometry args={[0.9 + rand(i + 30) * 0.5, h, 9]} />
            <meshStandardMaterial color={tone("#0d2024", "#3fa83a", nv)} roughness={0.9} emissive={"#3bd23a"} emissiveIntensity={0.22 * nv} />
          </mesh>
          <mesh position={[0, 0.25, 0]}>
            <cylinderGeometry args={[0.12, 0.15, 0.5, 7]} />
            <meshStandardMaterial color={tone("#151414", "#2e6b2a", nv)} />
          </mesh>
        </group>
      ))}
      {/* rocks */}
      {Array.from({ length: 6 }, (_, i) => (
        <mesh key={i} position={[-2.2 + i * 0.9, 0.12, 0.8 + rand(i + 70) * 1.2]} scale={[1, 0.6, 1]} castShadow>
          <sphereGeometry args={[0.18 + rand(i + 80) * 0.12, 12, 8]} />
          <meshStandardMaterial color={tone("#1b2128", "#4fbf45", nv)} emissive={"#3bd23a"} emissiveIntensity={0.2 * nv} />
        </mesh>
      ))}
    </group>
  );
};

const Fox: React.FC<{ t: number; nv: number }> = ({ t, nv }) => {
  const lift = ramp(t, 0.5, 0.85, Easing.out(Easing.back(2)));
  const loopLift = ramp(t, PAYOFF.start, END - 0.4) * 0; // held
  const head = mix(-0.35, 0.15, Math.min(1, lift + loopLift));
  const body = tone("#4a3428", "#6fd85e", nv);
  const em = 0.16 * nv;
  const eyeFlash = t > 0.6 ? Math.exp(-(t - 0.6) * 2.5) : 0;
  const eye = 0.6 + 2.2 * nv + 3 * eyeFlash;
  const tail = Math.sin(t * 2.2) * 0.25;
  return (
    <group position={[0, 0, 0]} rotation={[0, -0.7, 0]}>
      {/* body */}
      <mesh position={[0, 0.46, 0]} scale={[1, 0.48, 0.42]} castShadow>
        <sphereGeometry args={[0.45, 28, 20]} />
        <meshStandardMaterial color={body} roughness={0.8} emissive={"#7dff6a"} emissiveIntensity={em} />
      </mesh>
      {/* legs */}
      {[[-0.25, 0.12], [-0.25, -0.12], [0.25, 0.12], [0.25, -0.12]].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.15, z]} castShadow>
          <cylinderGeometry args={[0.035, 0.03, 0.36, 8]} />
          <meshStandardMaterial color={tone("#231814", "#6fd85e", nv)} emissive={"#7dff6a"} emissiveIntensity={em * 0.6} />
        </mesh>
      ))}
      {/* tail */}
      <mesh position={[-0.68, 0.5, 0]} rotation={[0, tail, 0.45]} scale={[2.1, 0.75, 0.75]} castShadow>
        <sphereGeometry args={[0.2, 18, 14]} />
        <meshStandardMaterial color={body} emissive={"#7dff6a"} emissiveIntensity={em} />
      </mesh>
      {/* head, turning up and toward the scope */}
      <group position={[0.5, 0.68, 0]} rotation={[0, mix(0.35, -0.75, lift), -head]} scale={0.92}>
        <mesh scale={[1.3, 0.8, 0.82]} castShadow>
          <sphereGeometry args={[0.2, 24, 18]} />
          <meshStandardMaterial color={body} emissive={"#7dff6a"} emissiveIntensity={em} />
        </mesh>
        <mesh position={[0.3, -0.06, 0]} rotation={[0, 0, -Math.PI / 2 - 0.15]} scale={[1, 1, 0.75]}>
          <coneGeometry args={[0.085, 0.26, 12]} />
          <meshStandardMaterial color={body} emissive={"#7dff6a"} emissiveIntensity={em} />
        </mesh>
        {[0.09, -0.09].map((z, i) => (
          <mesh key={i} position={[-0.02, 0.22, z]} rotation={[z > 0 ? 0.3 : -0.3, 0, 0]}>
            <coneGeometry args={[0.08, 0.26, 8]} />
            <meshStandardMaterial color={body} emissive={"#7dff6a"} emissiveIntensity={em} />
          </mesh>
        ))}
        {[0.085, -0.085].map((z, i) => (
          <mesh key={i} position={[0.15, 0.06, z]}>
            <sphereGeometry args={[0.035, 12, 10]} />
            <meshBasicMaterial color={new THREE.Color("#eaffc8").multiplyScalar(Math.min(1, eye / 3))} />
          </mesh>
        ))}
      </group>
    </group>
  );
};

const Sky: React.FC<{ nv: number; lid: number }> = ({ nv, lid }) => {
  const stars = useMemo(() => Array.from({ length: 160 }, (_, i) => {
    const a = rand(i + 1000) * Math.PI * 2;
    const e = 0.25 + rand(i + 1100) * 1.2;
    return [Math.cos(a) * Math.cos(e) * 40, Math.sin(e) * 40, Math.sin(a) * Math.cos(e) * 40 - 5, 0.08 + rand(i + 1200) * 0.14] as const;
  }), []);
  return (
    <group>
      {stars.map(([x, y, z, r], i) => (
        <mesh key={i} position={[x, y, z]}>
          <sphereGeometry args={[r, 6, 5]} />
          <meshBasicMaterial color={nv > 0.5 ? "#d8ffc8" : STAR} />
        </mesh>
      ))}
      {/* a thin moon low in the sky */}
      <mesh position={[-14, 16, -26]}>
        <sphereGeometry args={[1.6, 24, 18]} />
        <meshBasicMaterial color="#fff4cf" />
      </mesh>
      <mesh position={[-13.3, 16.35, -25]}>
        <sphereGeometry args={[1.62, 24, 18]} />
        <meshBasicMaterial color={BG} />
      </mesh>
      {/* the lid that blocks out the sky */}
      {lid > 0.01 && (
        <mesh position={[0, mix(40, 0, lid), 2]}>
          <sphereGeometry args={[14, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#05070b" side={THREE.DoubleSide} roughness={1} />
        </mesh>
      )}
    </group>
  );
};

// faint light: specks from the sky, bouncing off the fox into the scope
const Specks: React.FC<{ t: number; on: number }> = ({ t, on }) => {
  if (on < 0.02) return null;
  const L = [DEV[0], DEV[1], DEV[2] + Z_LENS];
  return (
    <group>
      {Array.from({ length: 36 }, (_, i) => {
        const u = (t * 0.55 + rand(i + 1300)) % 1;
        const S = [(rand(i + 1310) - 0.5) * 16, 14, (rand(i + 1320) - 0.5) * 10 - 2];
        const F = [0.2 + (rand(i + 1330) - 0.5) * 0.7, 0.45 + rand(i + 1340) * 0.35, (rand(i + 1350) - 0.5) * 0.4];
        const p = u < 0.55 ? mixV(S, F, u / 0.55) : mixV(F, L, (u - 0.55) / 0.45);
        return (
          <mesh key={i} position={p}>
            <sphereGeometry args={[0.07, 8, 6]} />
            <meshBasicMaterial color={STAR} transparent opacity={on * (u < 0.05 ? u * 20 : 1)} />
          </mesh>
        );
      })}
    </group>
  );
};

// the scope: tripod + tube; housing opens (cut-away) to show the parts
const Scope: React.FC<{ t: number; cut: number; glow: number }> = ({ t, cut, glow }) => {
  const shell = "#2f3a2a";
  return (
    <group position={DEV}>
      {/* tripod */}
      {[0, 2.1, 4.2].map((a, i) => (
        <mesh key={i} position={[Math.cos(a) * 0.28, -0.5, Math.sin(a) * 0.28 + 0.1]} rotation={[Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3]} castShadow>
          <cylinderGeometry args={[0.025, 0.03, 1.05, 8]} />
          <meshStandardMaterial color="#1a1d20" metalness={0.5} roughness={0.5} />
        </mesh>
      ))}
      <group rotation={[Math.PI / 2, 0, 0]}>
        {/* housing: the +x half fades away for the cut-away */}
        <mesh>
          <cylinderGeometry args={[TR + 0.04, TR + 0.04, 1.2, 40, 1, true, Math.PI, Math.PI]} />
          <meshStandardMaterial color={shell} roughness={0.6} metalness={0.3} side={THREE.DoubleSide} />
        </mesh>
        {cut < 0.98 && (
          <mesh>
            <cylinderGeometry args={[TR + 0.041, TR + 0.041, 1.2, 40, 1, true, 0, Math.PI]} />
            <meshStandardMaterial color={shell} roughness={0.6} metalness={0.3} side={THREE.DoubleSide} transparent opacity={1 - cut} />
          </mesh>
        )}
      </group>
      {/* objective lens ring + glass */}
      <mesh position={[0, 0, Z_LENS - 0.06]}>
        <torusGeometry args={[TR + 0.05, 0.035, 10, 40]} />
        <meshStandardMaterial color="#121414" metalness={0.6} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0, Z_LENS]} scale={[1, 1, 0.25]}>
        <sphereGeometry args={[TR, 28, 18]} />
        <meshStandardMaterial color="#8fb7ff" transparent opacity={0.45} roughness={0.05} />
      </mesh>
      {/* photocathode */}
      <mesh position={[0, 0, Z_CATH]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[TR - 0.01, TR - 0.01, 0.015, 40]} />
        <meshStandardMaterial color="#6e4bd8" emissive="#b49bff" emissiveIntensity={cut * (0.35 + 0.9 * Math.max(0, Math.sin(t * 9)) ** 6)} />
      </mesh>
      <group rotation={[Math.PI / 2, 0, 0]} position={[0, 0, Z_CATH]} />
      {/* microchannel plate with its channels */}
      <mesh position={[0, 0, Z_MCP]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[TR - 0.01, TR - 0.01, 0.1, 40, 1, true]} />
        <meshStandardMaterial color="#3a4048" metalness={0.5} roughness={0.4} side={THREE.DoubleSide} />
      </mesh>
      {Array.from({ length: 9 }, (_, r) =>
        Array.from({ length: 9 }, (_, c) => {
          const x = (c - 4) * 0.045;
          const y = (r - 4) * 0.045;
          if (Math.hypot(x, y) > TR - 0.03) return null;
          const hot = r === 4 && c === 4;
          return (
            <mesh key={`${r}-${c}`} position={[x, y, Z_MCP]} rotation={[Math.PI / 2 + 0.12, 0, 0]}>
              <cylinderGeometry args={[0.017, 0.017, 0.1, 10, 1, true]} />
              <meshStandardMaterial color={hot ? "#9fb8c8" : "#6d7a86"} metalness={0.4} roughness={0.35} side={THREE.DoubleSide} emissive={hot ? ELEC : "#000"} emissiveIntensity={hot ? 0.3 * cut : 0} />
            </mesh>
          );
        })
      )}
      {/* phosphor screen: glows green where electrons land */}
      <mesh position={[0, 0, Z_SCREEN]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[TR - 0.01, TR - 0.01, 0.015, 40]} />
        <meshStandardMaterial color={new THREE.Color("#1d2a1c").lerp(new THREE.Color(ACCENT), glow)} emissive={ACCENT} emissiveIntensity={1.6 * glow} />
      </mesh>
      {/* eyepiece */}
      <mesh position={[0, 0, Z_EYE]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[TR * 0.8, TR * 0.9, 0.14, 32]} />
        <meshStandardMaterial color="#151818" roughness={0.6} />
      </mesh>
      {glow > 0.05 && <pointLight position={[0.15, 0, Z_SCREEN + 0.05]} intensity={2.5 * glow} distance={1.6} color={ACCENT} />}
    </group>
  );
};

// inside the tube: specks hit the photocathode and release electrons; the plate multiplies them; they hit the screen
const TubeFlow: React.FC<{ t: number; on: number }> = ({ t, on }) => {
  if (on < 0.02) return null;
  const photonsOn = ramp(t, PLATE.start + 0.6, PLATE.start + 1.0);
  const elecOn = ramp(t, T_HITS, T_KNOCKS + 0.2);
  const cascade = ramp(t, T_TINY, T_THOUS + 0.5, (x) => x); // 0..1 grows the spray
  const sprayToScreen = ramp(t, SCREEN.start - 0.3, T_SLAM + 0.2);
  const items: React.ReactNode[] = [];
  // photons: lens -> photocathode
  for (let i = 0; i < 14; i++) {
    const u = (t * 0.8 + rand(i + 1500)) % 1;
    const x = (rand(i + 1510) - 0.5) * 0.3;
    const y = (rand(i + 1520) - 0.5) * 0.3;
    items.push(
      <mesh key={`p${i}`} position={[x, y, mix(Z_LENS, Z_CATH, u)]}>
        <sphereGeometry args={[0.014, 8, 6]} />
        <meshBasicMaterial color={STAR} transparent opacity={on * photonsOn} />
      </mesh>
    );
  }
  // single electrons: photocathode -> plate (before the cascade is shown)
  for (let i = 0; i < 14; i++) {
    const u = (t * 0.8 + rand(i + 1500) + 0.0) % 1;
    const x = (rand(i + 1510) - 0.5) * 0.3;
    const y = (rand(i + 1520) - 0.5) * 0.3;
    items.push(
      <mesh key={`e${i}`} position={[x, y, mix(Z_CATH, Z_MCP - 0.05, u)]}>
        <sphereGeometry args={[0.012, 8, 6]} />
        <meshBasicMaterial color={ELEC} transparent opacity={on * elecOn} />
      </mesh>
    );
  }
  // the cascade out of the centre channel: count grows as it goes down the channel
  const n = Math.round(4 + 110 * cascade);
  for (let i = 0; i < n; i++) {
    const u = (t * 0.7 + rand(i + 1600)) % 1;
    const inChan = u < 0.45;
    const zz = inChan ? mix(Z_MCP - 0.05, Z_MCP + 0.05, u / 0.45) : mix(Z_MCP + 0.05, Z_SCREEN - 0.01, (u - 0.45) / 0.55);
    const zig = inChan ? Math.sin(u * 60) * 0.012 : 0;
    const spread = inChan ? 0 : ((u - 0.45) / 0.55) * (0.02 + 0.18 * sprayToScreen) * rand(i + 1610);
    const a = rand(i + 1620) * Math.PI * 2;
    const reach = inChan || sprayToScreen > 0.1 || u < 0.6;
    if (!reach) continue;
    items.push(
      <mesh key={`c${i}`} position={[zig + Math.cos(a) * spread, Math.sin(a) * spread, zz]}>
        <sphereGeometry args={[0.007, 6, 5]} />
        <meshBasicMaterial color={ELEC} transparent opacity={on * ramp(t, T_TINY - 0.2, T_TINY + 0.3)} />
      </mesh>
    );
  }
  return <group position={DEV}>{items}</group>;
};

// ---------- HUD ----------
const Label: React.FC<{ t: number }> = ({ t }) => {
  let text = "";
  if (t >= T_CATCH && t < COVER.start) text = "STARLIGHT + SKYGLOW";
  if (t >= T_NOTHING && t < PLATE.start) text = "NO LIGHT IN: NOTHING";
  if (t >= T_HITS && t < TRICK.start) text = "LIGHT IN · ELECTRON OUT";
  if (t >= T_THOUS - 0.2 && t < SCREEN.start) text = "ONE IN · THOUSANDS OUT";
  if (t >= T_SLAM + 0.2 && t < PAYOFF.start) text = "GLOWING SCREEN";
  if (!text) return null;
  return (
    <div style={{ position: "absolute", top: 1250, width: "100%", textAlign: "center", zIndex: 45 }}>
      <span style={{ fontFamily: FONT, fontWeight: 700, fontSize: 50, letterSpacing: 1.5, color: "#eaffdf", background: "rgba(4,10,8,0.9)", padding: "10px 26px", borderRadius: 20, border: `3px solid ${ACCENT}` }}>{text}</span>
    </div>
  );
};

// electron counter: the meter the viewer waits on (1 -> thousands)
const Counter: React.FC<{ t: number }> = ({ t }) => {
  const vis = ramp(t, T_TINY - 0.3, T_TINY) * (1 - ramp(t, SCREEN.start + 0.2, SCREEN.start + 0.6));
  if (vis < 0.01) return null;
  const k = ramp(t, T_TINY, T_THOUS + 0.3, (x) => x);
  const v = Math.round(Math.pow(2, k * 12));
  return (
    <div style={{ position: "absolute", top: 250, left: 56, zIndex: 40, opacity: vis, fontFamily: FONT, fontWeight: 700, color: "#eaffdf", background: "rgba(4,10,8,0.82)", border: `2px solid ${ELEC}`, borderRadius: 20, padding: "12px 24px" }}>
      <div style={{ fontSize: 30, letterSpacing: 2, color: ELEC }}>ELECTRONS</div>
      <div style={{ fontSize: 68 }}>{v >= 4000 ? "THOUSANDS" : v.toLocaleString("en-US")}</div>
    </div>
  );
};

// the scope's round view: black outside the circle, with a green rim
const ScopeMask: React.FC<{ nv: number; t: number; dark: number }> = ({ nv, t, dark }) => {
  if (nv < 0.01 && dark < 0.01) return null;
  const k = Math.max(nv, dark);
  const snap = t >= 0 && t < 0.35 ? 0.85 + 0.15 * ramp(t, 0, 0.2, Easing.out(Easing.back(3))) : 1;
  const R = 520 * snap;
  return (
    <>
      <div style={{ position: "absolute", inset: 0, zIndex: 20, opacity: k, background: `radial-gradient(circle at 540px 900px, rgba(0,0,0,0) ${R - 14}px, rgba(125,255,106,0.55) ${R - 6}px, #000 ${R + 4}px)` }} />
      {/* faint tube noise inside the view */}
      <div style={{ position: "absolute", inset: 0, zIndex: 19, opacity: 0.18 * k, background: `repeating-linear-gradient(${(t * 997) % 180}deg, rgba(190,255,170,0.25) 0 2px, rgba(0,0,0,0) 2px 7px)` }} />
      {dark > 0.01 && <div style={{ position: "absolute", inset: 0, zIndex: 18, opacity: dark, background: `radial-gradient(circle at 540px 900px, #020402 0, #020402 ${R - 14}px, rgba(0,0,0,0) ${R - 13}px)` }} />}
    </>
  );
};

const T_ON = 0.4;
const offAt = (t: number) => (t < T_ON ? 1 : 0) + (t >= END - 0.45 ? 1 : 0);
const Eyes: React.FC<{ t: number }> = ({ t }) => {
  const blink = Math.abs(Math.sin(t * 2.3)) > 0.97 ? 0.15 : 1;
  return (
    <div style={{ position: "absolute", inset: 0, zIndex: 30, background: "#000" }}>
      {[790, 842].map((x, i) => (
        <div key={i} style={{ position: "absolute", left: x + Math.sin(t * 1.7) * 6, top: 800 + Math.cos(t * 1.3) * 4, width: 26, height: 26 * blink, borderRadius: "50%", background: "#f6ffd6", boxShadow: "0 0 26px 10px rgba(220,255,160,0.55)" }} />
      ))}
    </div>
  );
};

export const NightVision: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const nv = nvAt(t);
  const lid = lidAt(t);
  const dk = dark(t);
  const cut = cutAt(t);
  const glow = screenGlow(t);
  const specksOn = ramp(t, FAINT.start + 0.5, T_CATCH) * (1 - ramp(t, T_BLOCK + 0.3, T_NOTHING - 0.3));

  const shot = camAt(t);
  const kick = (t0: number, a: number) => (t > t0 ? a * Math.exp(-(t - t0) * 6) : 0);
  const shakeAmt = kick(0.6, 0.02) + kick(T_NOTHING - 0.2, 0.12) + kick(T_SLAM, 0.02) + (nv > 0.5 ? 0.004 : 0);
  const camPos = [shot.pos[0] + Math.sin(t * 71) * shakeAmt, shot.pos[1] + Math.cos(t * 67) * shakeAmt, shot.pos[2]];
  const bg = new THREE.Color(BG).lerp(new THREE.Color("#0c2a10"), nv).getStyle();

  return (
    <AbsoluteFill style={{ background: BG }}>
      <Stage3D background={bg} dpr={0.6} camera={{ position: [0.05, 0.95, 5.5], fov: 31 }}>
        <Rig pos={camPos} look={shot.look} fov={shot.fov} />
        <pointLight position={[-3, 6, 3]} intensity={10} distance={22} color="#9fb6ff" />
        {nv > 0.02 && <pointLight position={[1.5, 2.5, 3.5]} intensity={7 * nv} distance={9} color="#b8ffa8" />}
        <Sky nv={nv} lid={lid} />
        <Forest nv={nv} />
        <Fox t={t} nv={nv} />
        <Specks t={t} on={specksOn} />
        {nv < 0.98 && <Scope t={t} cut={cut} glow={glow} />}
        <TubeFlow t={t} on={cut} />
      </Stage3D>
      <ScopeMask nv={nv} t={t - T_ON} dark={dk} />
      {offAt(t) > 0 && <Eyes t={t} />}
      {t >= T_ON && t < T_ON + 0.25 && <div style={{ position: "absolute", inset: 0, zIndex: 31, background: ACCENT, opacity: 0.55 * (1 - (t - T_ON) / 0.25) }} />}
      {cut > 0.5 && (
        <div style={{ position: "absolute", top: 250, right: 56, zIndex: 40, fontFamily: FONT, fontSize: 32, fontWeight: 700, letterSpacing: 2, color: "#eaffdf", background: "rgba(4,10,8,0.8)", padding: "8px 18px", borderRadius: 14 }}>CUT OPEN · MODEL</div>
      )}
      <Counter t={t} />
      <Label t={t} />
      <HookTitle lines={["PITCH DARK.", "SO HOW DOES IT SEE?"]} until={HOOK.end} accent={ACCENT} top={170} />
      <SeriesTag name="How It Works" n={42} accent={ACCENT} from={HOOK.end + 0.2} until={HOOK.end + 2} />
      <Captions lines={timeline.lines} top={1440} accent={ACCENT} from={HOOK.end + 0.2} />
      <SeriesOutro name="How It Works" next={43} accent={ACCENT} />
      <Audio src={staticFile("night-vision/narration.wav")} />
      <Audio src={staticFile("night-vision/bed.wav")} volume={0.6} />
    </AbsoluteFill>
  );
};
