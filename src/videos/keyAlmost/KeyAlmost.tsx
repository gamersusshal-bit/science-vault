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
import timelineJson from "../../../videos/key-almost/timeline.json";

// 3D look (PLAYBOOK 2g test). Palette: dark slate workshop, brass housing, steel core, mint accent (the line), red for the blocking pin.
const timeline = timelineJson as { duration: number; lines: Line[] };
const line = (id: string) => timeline.lines.find((l) => l.id === id)!;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z']/g, "");
const at = (id: string, w: string) => line(id).words.find((x) => norm(x.text).startsWith(w))!.start;

const ACCENT = "#41f2c4";
const RED = "#ff4a5a";
const BRASS = "#c9a14a";
const STEEL = "#aeb9c6";
const BG = "#0d131c";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.inOut(Easing.cubic);
const ramp = (t: number, a: number, b: number, e: (x: number) => number = ease) => interpolate(t, [a, b], [0, 1], { ...clamp, easing: e });
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const mixV = (a: number[], b: number[], k: number) => a.map((v, i) => mix(v, b[i], k)) as [number, number, number];

const HOOK = line("hook");
const LINE = line("line");
const FOUR = line("four");
const SPLIT = line("split");
const RIGHT = line("right");
const TRICK = line("trick");
const PAYOFF = line("payoff");
const END = timeline.duration;
const T_LINEW = at("line", "line");
const T_FOURW = at("four", "four");
const T_BLOCKS = at("four", "blocks");
const T_SPLITW = at("split", "split");
const T_SPRING = at("split", "spring");
const T_EDGE = at("right", "edge");
const T_NOTHING = at("trick", "nothing");
const T_TURNS = at("payoff", "turns");
const T_NOTCH2 = at("payoff", "one");
const T_NEVER = at("payoff", "never");

// ---------- the lock model ----------
const R = 1.0; // core (plug) radius; its top edge y = 1 is the line
const PIN_X = [-2.2, -1.1, 0, 1.1, 2.2];
const REST = -0.45; // key-pin tip with no key in
const RIGHT_CUTS = [0.35, -0.05, 0.25, 0.0, 0.4];
const KEY_PIN_LEN = RIGHT_CUTS.map((h) => 1 - h);
const WRONG_CUTS = [0.35, -0.05, -0.08, 0.0, 0.4]; // pin 3 cut one notch too deep
const BAD = 2;
const DRIVER_LEN = 0.85;
const SPRING_TOP = 3.3;

// top edge of a key blade at key-local x
const profile = (cuts: number[]) => {
  const pts: [number, number][] = [[-2.95, -0.45]];
  cuts.forEach((h, i) => {
    pts.push([PIN_X[i] - 0.13, h], [PIN_X[i] + 0.13, h]);
    if (i < cuts.length - 1) pts.push([(PIN_X[i] + PIN_X[i + 1]) / 2, Math.max(h, cuts[i + 1]) + 0.12]);
  });
  pts.push([2.75, 0.55], [3.6, 0.55]);
  return pts;
};
const profAt = (pts: [number, number][], x: number) => {
  if (x < pts[0][0]) return -Infinity;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[i + 1];
    if (x <= x1) return y0 + ((y1 - y0) * (x - x0)) / Math.max(1e-6, x1 - x0);
  }
  return pts[pts.length - 1][1];
};

const Rig: React.FC<{ pos: [number, number, number]; look: [number, number, number]; fov?: number }> = ({ pos, look, fov = 40 }) => {
  const { camera } = useThree();
  useLayoutEffect(() => {
    camera.position.set(...pos);
    camera.lookAt(...look);
    (camera as THREE.PerspectiveCamera).fov = fov;
    camera.updateProjectionMatrix();
  });
  return null;
};

const KeyMesh: React.FC<{ cuts: number[]; tint: string }> = ({ cuts, tint }) => {
  const geo = useMemo(() => {
    const pts = profile(cuts);
    const s = new THREE.Shape();
    s.moveTo(-2.95, -0.72);
    s.lineTo(3.6, -0.72);
    for (let i = pts.length - 1; i >= 0; i--) s.lineTo(pts[i][0], pts[i][1]);
    s.lineTo(-2.95, -0.72);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.26, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2 });
    g.translate(0, 0, -0.13);
    return g;
  }, [cuts]);
  return (
    <group>
      <mesh geometry={geo} castShadow receiveShadow>
        <meshStandardMaterial color={tint} metalness={0.85} roughness={0.28} />
      </mesh>
      {/* bow */}
      <mesh position={[4.75, -0.08, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[1.25, 1.25, 0.3, 48]} />
        <meshStandardMaterial color={tint} metalness={0.85} roughness={0.3} />
      </mesh>
      <mesh position={[5.25, -0.08, 0]}>
        <torusGeometry args={[0.32, 0.12, 12, 32]} />
        <meshStandardMaterial color="#1a1f28" />
      </mesh>
    </group>
  );
};

const Spring: React.FC<{ bottom: number; x: number }> = ({ bottom, x }) => {
  const geo = useMemo(() => {
    const pts = Array.from({ length: 160 }, (_, i) => {
      const a = (i / 159) * Math.PI * 2 * 7;
      return new THREE.Vector3(Math.cos(a) * 0.16, i / 159, Math.sin(a) * 0.16);
    });
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 320, 0.028, 6, false);
  }, []);
  const h = Math.max(0.2, SPRING_TOP - bottom);
  return (
    <mesh geometry={geo} position={[x, bottom, 0]} scale={[1, h, 1]}>
      <meshStandardMaterial color="#e6ecf2" metalness={0.9} roughness={0.2} />
    </mesh>
  );
};

type LockState = { cuts: number[]; offset: number; turn: number; jolt: number; split: number; springPulse: number; glow: number; redGlow: number };

const pinTips = (s: LockState) => {
  const pts = profile(s.cuts);
  return PIN_X.map((x) => Math.max(REST, profAt(pts, x - s.offset)));
};

const Lock: React.FC<{ s: LockState; t: number }> = ({ s, t }) => {
  const tips = pinTips(s);
  const angle = s.turn * (Math.PI / 2) + s.jolt;
  return (
    <group>
      {/* housing: back plate, section slabs between the chambers, top cap, front ring */}
      <mesh position={[0, 0.95, -1.25]} receiveShadow>
        <boxGeometry args={[6.8, 5.1, 0.3]} />
        <meshStandardMaterial color={BRASS} metalness={0.7} roughness={0.38} />
      </mesh>
      {[-3.15, -1.65, -0.55, 0.55, 1.65, 3.15].map((x, i) => (
        <mesh key={i} position={[x, 2.3, -0.42]} castShadow receiveShadow>
          <boxGeometry args={[i === 0 || i === 5 ? 0.5 : 0.6, 2.6, 1.4]} />
          <meshStandardMaterial color="#d9b25c" metalness={0.6} roughness={0.42} />
        </mesh>
      ))}
      <mesh position={[0, 3.75, -0.42]} castShadow>
        <boxGeometry args={[6.8, 0.3, 1.4]} />
        <meshStandardMaterial color="#d9b25c" metalness={0.6} roughness={0.42} />
      </mesh>
      {/* lower housing around the core (back half) */}
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[1.55, 1.55, 6.6, 48, 1, true, Math.PI / 2, Math.PI]} />
        <meshStandardMaterial color={BRASS} metalness={0.7} roughness={0.4} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[3.3, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry args={[1.28, 0.24, 16, 64]} />
        <meshStandardMaterial color="#e3c06a" metalness={0.8} roughness={0.25} />
      </mesh>
      {/* the line: top edge of the turning core */}
      <mesh position={[0, R, 0.25]}>
        <boxGeometry args={[6.6, 0.05, 0.05]} />
        <meshBasicMaterial color={ACCENT} transparent opacity={0.35 + 0.65 * s.glow} />
      </mesh>
      <mesh position={[0, R, 0.25]}>
        <boxGeometry args={[6.6, 0.16, 0.02]} />
        <meshBasicMaterial color={ACCENT} transparent opacity={0.25 * s.glow} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      {/* driver pins + springs stay in the housing */}
      {PIN_X.map((x, i) => {
        const keyTop = tips[i] + KEY_PIN_LEN[i];
        const turned = s.turn > 0.02;
        const bottom = turned ? Math.max(R, keyTop) : keyTop + s.split * 0.45 + (i === BAD ? s.springPulse * -0.35 : 0);
        const crossing = bottom < R - 0.03 && s.offset < 0.05;
        const red = crossing ? s.redGlow : 0;
        return (
          <group key={i}>
            <mesh position={[x, bottom + DRIVER_LEN / 2, 0]} castShadow>
              <cylinderGeometry args={[0.2, 0.2, DRIVER_LEN, 32]} />
              <meshStandardMaterial color={red > 0 ? RED : STEEL} metalness={0.8} roughness={0.25} emissive={RED} emissiveIntensity={red * 0.9} />
            </mesh>
            <Spring x={x} bottom={bottom + DRIVER_LEN} />
          </group>
        );
      })}
      {/* the turning core, with the key and the key pins */}
      <group rotation={[angle, 0, 0]}>
        <mesh rotation={[0, 0, Math.PI / 2]} receiveShadow castShadow>
          <cylinderGeometry args={[R, R, 6.4, 48, 1, false, Math.PI / 2, Math.PI]} />
          <meshStandardMaterial color="#56657a" metalness={0.75} roughness={0.3} side={THREE.DoubleSide} />
        </mesh>
        <group position={[s.offset, 0, 0]}>
          <KeyMesh cuts={s.cuts} tint={s.cuts === RIGHT_CUTS ? "#e0c46a" : "#e4e8ee"} />
        </group>
        {PIN_X.map((x, i) => {
          const tip = tips[i];
          const len = KEY_PIN_LEN[i];
          const onLine = Math.abs(tip + len - R) < 0.03 && s.offset < 0.05;
          return (
            <group key={i} position={[x, tip, 0]}>
              <mesh position={[0, 0.08, 0]} rotation={[Math.PI, 0, 0]} castShadow>
                <coneGeometry args={[0.2, 0.16, 32]} />
                <meshStandardMaterial color={BRASS} metalness={0.8} roughness={0.3} />
              </mesh>
              <mesh position={[0, 0.16 + (len - 0.16) / 2, 0]} castShadow>
                <cylinderGeometry args={[0.2, 0.2, len - 0.16, 32]} />
                <meshStandardMaterial color={BRASS} metalness={0.8} roughness={0.3} emissive={ACCENT} emissiveIntensity={onLine ? 0.35 * s.glow : 0} />
              </mesh>
            </group>
          );
        })}
      </group>
      {/* bench */}
      <mesh position={[0, -2.2, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial color="#1b2431" roughness={0.9} />
      </mesh>
      <mesh position={[0, -1.85, -0.2]} castShadow receiveShadow>
        <boxGeometry args={[7.2, 0.7, 3.4]} />
        <meshStandardMaterial color="#b3903f" metalness={0.6} roughness={0.45} />
      </mesh>
      {/* tiny dust motes in the light so the frame never sits still */}
      {Array.from({ length: 14 }, (_, i) => (
        <mesh key={`d${i}`} position={[Math.sin(i * 7.1 + t * 0.3) * 6, 1 + Math.cos(i * 3.3 + t * 0.2) * 3, 1.5 + (i % 4)]}>
          <sphereGeometry args={[0.03, 6, 6]} />
          <meshBasicMaterial color="#ffe9b0" transparent opacity={0.5} />
        </mesh>
      ))}
    </group>
  );
};

// ---------- the story, as a lock state + camera per moment ----------
const OUT = 7.5;
const state = (t: number): LockState => {
  // which key and how far in
  let cuts = WRONG_CUTS;
  let offset = 0;
  if (t < LINE.start + 0.1) offset = 3.2 * (1 - ramp(t, 0, 0.32, Easing.in(Easing.quad)));
  else if (t < FOUR.start) offset = OUT * ramp(t, LINE.start + 0.1, LINE.start + 0.8);
  else if (t < RIGHT.start - 0.05) offset = OUT * (1 - ramp(t, FOUR.start - 0.05, T_FOURW - 0.05, Easing.out(Easing.cubic)));
  else if (t < RIGHT.start + 0.75) offset = OUT * ramp(t, RIGHT.start - 0.05, RIGHT.start + 0.65);
  else if (t < T_NOTCH2 - 0.05) {
    cuts = RIGHT_CUTS;
    offset = OUT * (1 - ramp(t, RIGHT.start + 0.8, T_EDGE - 0.05, Easing.out(Easing.cubic)));
  } else {
    cuts = WRONG_CUTS;
    offset = OUT * (1 - ramp(t, T_NOTCH2 - 0.05, T_NEVER - 0.05, Easing.out(Easing.cubic))) + 3.2 * ramp(t, END - 0.4, END, Easing.in(Easing.quad));
  }
  // turning
  const turn = t >= T_NOTCH2 - 0.05 ? 0 : ramp(t, T_NOTHING, T_TURNS + 0.15, Easing.inOut(Easing.cubic));
  // jolts: the jammed key tries to turn
  const joltAt = (c: number) => (t > c && t < c + 0.5 ? Math.sin((t - c) * 40) * 0.05 * Math.exp(-(t - c) * 7) + 0.06 * Math.exp(-(t - c) * 10) : 0);
  const jolt = 1.6 * joltAt(0.36) + joltAt(T_BLOCKS + 0.05) + 1.4 * joltAt(T_NEVER + 0.05);
  const split = ramp(t, T_SPLITW - 0.1, T_SPLITW + 0.4) * (1 - ramp(t, RIGHT.start - 0.4, RIGHT.start));
  const springPulse = Math.max(0, Math.sin(Math.max(0, t - T_SPRING) * 9)) * Math.exp(-Math.max(0, t - T_SPRING) * 2) * (t > T_SPRING ? 1 : 0);
  const glow = Math.max(ramp(t, T_LINEW - 0.1, T_LINEW + 0.3) * (1 - ramp(t, FOUR.start + 0.3, FOUR.start + 0.6)), ramp(t, T_FOURW, T_FOURW + 0.3) * 0.8, ramp(t, T_EDGE, T_EDGE + 0.4) * (t < T_NOTCH2 ? 1 : 0));
  const redGlow = t < 2 ? ramp(t, 0.36, 0.5) : ramp(t, T_BLOCKS - 0.05, T_BLOCKS + 0.25) * (t < RIGHT.start ? 1 : 0) + (t > T_NEVER - 0.1 ? 1 : 0);
  return { cuts, offset, turn, jolt, split, springPulse, glow, redGlow };
};

type Shot = { pos: [number, number, number]; look: [number, number, number]; fov: number };
const HERO: Shot = { pos: [8.4, 4.6, 12.2], look: [0.4, 2.3, 0], fov: 40 };
const SIDE: Shot = { pos: [0, 2.0, 16.5], look: [0, 0.8, 0], fov: 38 };
const CLOSE: Shot = { pos: [0.9, 1.6, 7.4], look: [0, 1.1, 0], fov: 38 };
const ORBIT: Shot = { pos: [10.5, 4.2, 11.5], look: [0.3, 0.5, 0], fov: 40 };
const camAt = (t: number): Shot => {
  const blend = (a: Shot, b: Shot, k: number): Shot => ({ pos: mixV(a.pos, b.pos, k), look: mixV(a.look, b.look, k), fov: mix(a.fov, b.fov, k) });
  if (t >= T_NOTCH2 - 0.05) return HERO; // the loop: back to the opening shot
  let c = blend(HERO, SIDE, ramp(t, HOOK.end - 0.1, LINE.start + 1.2));
  c = blend(c, CLOSE, ramp(t, T_BLOCKS - 0.2, T_BLOCKS + 0.6));
  const drift = ramp(t, SPLIT.start, RIGHT.start);
  c = { ...c, pos: [c.pos[0] - 1.6 * drift * (1 - ramp(t, RIGHT.start, RIGHT.start + 1)), c.pos[1] + 1.2 * Math.sin(drift * Math.PI), c.pos[2]] };
  c = blend(c, SIDE, ramp(t, RIGHT.start, RIGHT.start + 1.0));
  c = blend(c, ORBIT, ramp(t, TRICK.start, T_NOTHING + 0.2));
  const jolt = state(t).jolt;
  return { ...c, pos: [c.pos[0] + jolt * 1.5, c.pos[1] - jolt, c.pos[2]] };
};

const Hud: React.FC<{ t: number; s: LockState }> = ({ t, s }) => {
  const on = ramp(t, LINE.start + 0.2, LINE.start + 0.5) * (1 - ramp(t, T_NOTCH2 - 0.2, T_NOTCH2));
  if (on <= 0) return null;
  const tips = pinTips(s);
  const n = s.offset < 0.05 ? tips.filter((tip, i) => Math.abs(tip + KEY_PIN_LEN[i] - R) < 0.03).length : 0;
  const done = n === 5;
  return (
    <div style={{ position: "absolute", top: 250, left: 60, opacity: on, fontFamily: FONT, color: "#fff", zIndex: 40 }}>
      <div style={{ background: "rgba(8,12,18,0.7)", borderRadius: 28, padding: "18px 30px", border: `4px solid ${done ? ACCENT : n === 4 ? RED : "#5a6676"}` }}>
        <div style={{ fontSize: 34, fontWeight: 700, letterSpacing: 2, color: done ? ACCENT : "#c9d3de" }}>PINS ON THE LINE</div>
        <div style={{ display: "flex", gap: 14, marginTop: 12 }}>
          {[0, 1, 2, 3, 4].map((i) => {
            const ok = s.offset < 0.05 && Math.abs(tips[i] + KEY_PIN_LEN[i] - R) < 0.03;
            return <div key={i} style={{ width: 58, height: 58, borderRadius: 14, background: ok ? ACCENT : s.offset < 0.05 ? RED : "#2a3442" }} />;
          })}
          <div style={{ fontSize: 60, fontWeight: 700, marginLeft: 10, lineHeight: "58px", fontVariantNumeric: "tabular-nums" }}>{n}/5</div>
        </div>
      </div>
    </div>
  );
};

const Label: React.FC<{ t: number }> = ({ t }) => {
  let text = "";
  let color = "#ffffff";
  if (t >= T_LINEW - 0.05 && t < FOUR.start) { text = "THE LINE"; color = ACCENT; }
  if (t >= T_BLOCKS && t < SPLIT.start) { text = "BLOCKED"; color = RED; }
  if (t >= T_SPLITW && t < T_SPRING - 0.05) text = "TWO PIECES";
  if (t >= T_SPRING - 0.05 && t < RIGHT.start) text = "SPRING";
  if (t >= T_EDGE && t < TRICK.start) { text = "ALL FIVE ON THE LINE"; color = ACCENT; }
  if (t >= T_TURNS - 0.1 && t < T_NOTCH2 - 0.05) { text = "IT TURNS"; color = ACCENT; }
  if (!text) return null;
  return (
    <div style={{ position: "absolute", top: 1250, width: "100%", textAlign: "center", zIndex: 45 }}>
      <span style={{ fontFamily: FONT, fontWeight: 700, fontSize: 64, letterSpacing: 3, color, background: "rgba(8,12,18,0.74)", padding: "10px 34px", borderRadius: 20 }}>{text}</span>
    </div>
  );
};

export const KeyAlmost: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const s = state(t);
  const cam = camAt(t);
  const flash = Math.max(1 - Math.abs(t - (T_NOTCH2 - 0.05)) / 0.18, 0);
  return (
    <AbsoluteFill style={{ background: BG }}>
      <Stage3D background={BG} dpr={0.6} camera={{ position: HERO.pos, fov: HERO.fov }}>
        <Rig pos={cam.pos} look={cam.look} fov={cam.fov} />
        <fog attach="fog" args={[BG, 16, 40]} />
        <pointLight position={[2, 5, 5]} intensity={18} distance={20} color="#fff1d6" />
        <Lock s={s} t={t} />
      </Stage3D>
      <AbsoluteFill style={{ background: "#eafff8", opacity: Math.min(1, flash) * 0.8 }} />
      <Hud t={t} s={s} />
      <Label t={t} />
      <HookTitle lines={["ONE NOTCH OFF.", "WHY WON'T", "IT TURN?"]} until={HOOK.end} accent={ACCENT} />
      <SeriesTag name="How It Works" n={34} accent={ACCENT} from={HOOK.end + 0.2} until={HOOK.end + 2} />
      <Captions lines={timeline.lines} top={1440} accent={ACCENT} from={HOOK.end + 0.2} />
      <SeriesOutro name="How It Works" next={35} accent={ACCENT} />
      <Audio src={staticFile("key-almost/narration.wav")} />
      <Audio src={staticFile("key-almost/bed.wav")} volume={0.6} />
    </AbsoluteFill>
  );
};
