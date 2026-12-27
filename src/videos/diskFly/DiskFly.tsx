import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, Line } from "../../primitives/Captions";
import { HookTitle } from "../../primitives/HookTitle";
import { SeriesTag } from "../../primitives/SeriesTag";
import { SeriesOutro } from "../../primitives/SeriesOutro";
import { FONT, useFonts } from "../../primitives/useFonts";
import timelineJson from "../../../videos/disk-fly/timeline.json";

// Flat look (PLAYBOOK 2g test: technology is flat on odd dates). Palette: graphite drive case, brushed-silver platter,
// teal accent for the air and the gap, amber for the voice coil and warnings. A generic drive, not any real product;
// the gap and the hair are drawn hugely enlarged and not to scale.
const timeline = timelineJson as { duration: number; lines: Line[] };
const line = (id: string) => timeline.lines.find((l) => l.id === id)!;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z']/g, "");
const at = (id: string, w: string) => line(id).words.find((x) => norm(x.text).startsWith(w))!.start;

const ACCENT = "#4de8c2";
const AMBER = "#ffb547";
const RED = "#ff5a5a";
const BG = "#0d1117";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.inOut(Easing.cubic);
const ramp = (t: number, a: number, b: number, e: (x: number) => number = ease) => interpolate(t, [a, b], [0, 1], { ...clamp, easing: e });
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

const HOOK = line("hook");
const SPIN = line("spin");
const STOP = line("stop");
const AIR = line("air");
const GAP = line("gap");
const HAIR = line("hair");
const PAYOFF = line("payoff");
const END = timeline.duration;
const T_FLYING = at("hook", "flying");
const T_SEVEN = at("spin", "seven");
const T_MINUTE = at("spin", "minute");
const T_DROPS = at("stop", "drops");
const T_PARK = at("stop", "park");
const T_DRAGS = at("air", "drags");
const T_CUSHION = at("air", "cushion");
const T_LIFTS = at("air", "lifts");
const T_WING = at("air", "wing");
const T_GAPW = at("gap", "gap");
const T_TEN = at("gap", "ten");
const T_HAIRW = at("hair", "hair");
const T_MOUNTAIN = at("hair", "mountain");

// worlds: A = the drive from above, B = side close-up of the head over the disk surface
const W_SIDE = STOP.start - 0.05;
const W_TOP2 = PAYOFF.start - 0.05;
const inSide = (t: number) => t >= W_SIDE && t < W_TOP2;

// disk speed (visual turns per second), and its integral for the angle
const speed = (t: number) => {
  if (t < STOP.start + 0.2) return 1.6 + 0.9 * ramp(t, SPIN.start, T_MINUTE);
  if (t < T_DRAGS - 0.4) return 2.5 * (1 - ramp(t, STOP.start + 0.2, T_DROPS + 0.1, Easing.out(Easing.quad)));
  return 2.5 * ramp(t, T_DRAGS - 0.4, T_DRAGS + 0.4);
};
const angleAt = (t: number) => {
  let a = 0;
  const dt = 1 / 30;
  for (let x = 0; x < t; x += dt) a += speed(x) * dt;
  return a * 360;
};

// ---------- world A: the drive seen from above ----------
const C = { x: 500, y: 900 };
const R = 400;
const PIVOT = { x: 905, y: 1330 };
const ARM = 610;
const A_RAMP = -88;
const A_FLY = -110;
const armAngle = (t: number) => {
  const swing = interpolate(t, [0, 0.45, 0.62, 0.8], [A_RAMP, A_FLY - 5, A_FLY + 1.5, A_FLY], { ...clamp, easing: Easing.out(Easing.quad) });
  const seek = Math.sin(t * 1.3) * 4 * ramp(t, 0.9, 1.6);
  const back = ramp(t, END - 0.75, END - 0.05, Easing.in(Easing.quad));
  return mix(swing + seek, A_RAMP, back);
};
const headPos = (deg: number) => ({ x: PIVOT.x + ARM * Math.cos((deg * Math.PI) / 180), y: PIVOT.y + ARM * Math.sin((deg * Math.PI) / 180) });

const TopWorld: React.FC<{ t: number }> = ({ t }) => {
  const ang = angleAt(t);
  const deg = armAngle(t);
  const h = headPos(deg);
  const meter = ramp(t, SPIN.start + 0.2, T_MINUTE + 0.2, (x) => x);
  const meterOn = t >= SPIN.start && t < STOP.start + 0.2 ? 1 : 0;
  const landed = ramp(t, 0.5, 0.62);
  const glow = 0.55 + 0.45 * Math.sin(t * 9);
  // camera: frame 0 close on the head, opens to the whole drive, then pushes in toward the head before the cut
  const backK = ramp(t, END - 0.8, END - 0.05);
  const zoom0 = t < W_SIDE ? mix(mix(1.7, 1.0, ramp(t, 0.35, 1.9)), 1.5, ramp(t, T_MINUTE, W_SIDE, Easing.in(Easing.cubic))) : mix(1.4, 1.0, ramp(t, W_TOP2, W_TOP2 + 1.2));
  const zoom = mix(zoom0, 1.7, backK);
  const fx = mix(t < W_SIDE ? mix(h.x, 540, ramp(t, 0.35, 1.9) * (1 - ramp(t, T_MINUTE, W_SIDE))) : mix(h.x, 540, ramp(t, W_TOP2, W_TOP2 + 1.2)), h.x, backK);
  const fy = mix(t < W_SIDE ? mix(h.y, 900, ramp(t, 0.35, 1.9) * (1 - ramp(t, T_MINUTE, W_SIDE))) : mix(h.y, 900, ramp(t, W_TOP2, W_TOP2 + 1.2)), h.y, backK);
  const tf = `translate(540 900) scale(${zoom}) translate(${-fx} ${-fy})`;
  const arcLen = 2 * Math.PI * (R + 26);
  return (
    <svg width={1080} height={1920} style={{ position: "absolute" }}>
      <defs>
        <radialGradient id="platter" cx="45%" cy="40%" r="70%">
          <stop offset="0%" stopColor="#f4f7fb" />
          <stop offset="55%" stopColor="#b9c2cf" />
          <stop offset="100%" stopColor="#7d8796" />
        </radialGradient>
        <linearGradient id="case" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#3b4352" />
          <stop offset="100%" stopColor="#222832" />
        </linearGradient>
        <linearGradient id="armg" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#d7dce4" />
          <stop offset="100%" stopColor="#8e97a6" />
        </linearGradient>
      </defs>
      <rect width={1080} height={1920} fill={BG} />
      <g transform={tf}>
        {/* drive case */}
        <rect x={40} y={360} width={1000} height={1160} rx={46} fill="url(#case)" />
        <rect x={70} y={390} width={940} height={1100} rx={34} fill="#1a1f27" />
        {[ [80, 400], [1000, 400], [80, 1480], [1000, 1480] ].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={14} fill="#596273" />
        ))}
        {/* platter */}
        <circle cx={C.x} cy={C.y} r={R + 6} fill="#0b0e13" />
        <circle cx={C.x} cy={C.y} r={R} fill="url(#platter)" />
        {Array.from({ length: 11 }, (_, i) => (
          <circle key={i} cx={C.x} cy={C.y} r={110 + i * 27} fill="none" stroke="#6f7a8a" strokeOpacity={0.22} strokeWidth={2} />
        ))}
        {/* spinning sheen and sector marks show the speed */}
        <g transform={`rotate(${ang} ${C.x} ${C.y})`}>
          {[0, 180].map((o) => (
            <path key={o} d={`M ${C.x} ${C.y} L ${C.x + R * Math.cos(((o - 14) * Math.PI) / 180)} ${C.y + R * Math.sin(((o - 14) * Math.PI) / 180)} A ${R} ${R} 0 0 1 ${C.x + R * Math.cos(((o + 14) * Math.PI) / 180)} ${C.y + R * Math.sin(((o + 14) * Math.PI) / 180)} Z`} fill="#ffffff" opacity={0.35} />
          ))}
          {Array.from({ length: 24 }, (_, i) => {
            const a = (i * 15 * Math.PI) / 180;
            return <line key={i} x1={C.x + (R - 40) * Math.cos(a)} y1={C.y + (R - 40) * Math.sin(a)} x2={C.x + (R - 8) * Math.cos(a)} y2={C.y + (R - 8) * Math.sin(a)} stroke="#4a5462" strokeOpacity={0.5} strokeWidth={4} />;
          })}
        </g>
        {/* motion blur rings */}
        {[150, 230, 320].map((r, i) => (
          <circle key={r} cx={C.x} cy={C.y} r={r} fill="none" stroke="#ffffff" strokeOpacity={0.08 + 0.05 * Math.sin(ang / 40 + i)} strokeWidth={30} strokeDasharray="120 60" transform={`rotate(${ang * 0.7} ${C.x} ${C.y})`} />
        ))}
        {/* the meter: a ring around the platter fills as it spins up */}
        {meterOn > 0 && (
          <circle cx={C.x} cy={C.y} r={R + 26} fill="none" stroke={ACCENT} strokeWidth={18} strokeLinecap="round" strokeDasharray={`${arcLen * meter} ${arcLen}`} transform={`rotate(-90 ${C.x} ${C.y})`} opacity={0.95} />
        )}
        {/* hub */}
        <circle cx={C.x} cy={C.y} r={86} fill="#9aa3b1" />
        <circle cx={C.x} cy={C.y} r={70} fill="#c3cad5" />
        {Array.from({ length: 6 }, (_, i) => {
          const a = ((i * 60 + ang) * Math.PI) / 180;
          return <circle key={i} cx={C.x + 46 * Math.cos(a)} cy={C.y + 46 * Math.sin(a)} r={9} fill="#5c6573" />;
        })}
        {/* parking ramp at the platter's edge */}
        <path d="M 890 640 L 980 610 L 1000 690 L 910 720 Z" fill="#2b313b" stroke="#596273" strokeWidth={4} />
        {/* voice coil behind the pivot */}
        <g transform={`rotate(${deg} ${PIVOT.x} ${PIVOT.y})`}>
          <path d={`M ${PIVOT.x - 30} ${PIVOT.y - 95} L ${PIVOT.x - 135} ${PIVOT.y - 70} L ${PIVOT.x - 135} ${PIVOT.y + 70} L ${PIVOT.x - 30} ${PIVOT.y + 95} Z`} fill="#c9853a" stroke={AMBER} strokeWidth={5} />
          {[0, 1, 2, 3].map((i) => <path key={i} d={`M ${PIVOT.x - 50 - i * 22} ${PIVOT.y - 85 + i * 6} L ${PIVOT.x - 50 - i * 22} ${PIVOT.y + 85 - i * 6}`} stroke="#8a5420" strokeWidth={6} />)}
          {/* the arm, tapering to the head */}
          <path d={`M ${PIVOT.x} ${PIVOT.y - 52} L ${PIVOT.x + ARM - 40} ${PIVOT.y - 14} L ${PIVOT.x + ARM - 40} ${PIVOT.y + 14} L ${PIVOT.x} ${PIVOT.y + 52} Z`} fill="url(#armg)" stroke="#5c6573" strokeWidth={3} />
          <path d={`M ${PIVOT.x + 120} ${PIVOT.y} L ${PIVOT.x + ARM - 60} ${PIVOT.y}`} stroke="#6f7a8a" strokeWidth={6} />
          {/* slider (the head) */}
          <rect x={PIVOT.x + ARM - 46} y={PIVOT.y - 22} width={54} height={44} rx={6} fill="#2a2f38" stroke={ACCENT} strokeWidth={4} />
        </g>
        <circle cx={PIVOT.x} cy={PIVOT.y} r={56} fill="#7d8796" />
        <circle cx={PIVOT.x} cy={PIVOT.y} r={26} fill="#3b4352" />
        {/* the head's glow: it is over the disk, but not touching */}
        <circle cx={h.x} cy={h.y} r={40 + 10 * glow} fill="none" stroke={ACCENT} strokeWidth={6} opacity={landed * (0.5 + 0.5 * glow)} />
        {/* jolt ring when it arrives */}
        {t > 0.5 && t < 1.3 && <circle cx={h.x} cy={h.y} r={40 + (t - 0.5) * 420} fill="none" stroke={ACCENT} strokeWidth={10} opacity={Math.max(0, 1 - (t - 0.5) / 0.8)} />}
      </g>
    </svg>
  );
};

// ---------- world B: side view of the head over the disk surface ----------
const SURF = 1040; // y of the disk surface
const FLY_GAP = 46; // drawn gap (hugely enlarged)
const SideWorld: React.FC<{ t: number }> = ({ t }) => {
  const ang = angleAt(t);
  const surfShift = (ang / 360) * 900; // surface texture moves left with the spin
  // head height above the surface
  let gap = FLY_GAP;
  gap = mix(gap, 5, ramp(t, STOP.start + 0.3, T_DROPS + 0.15, Easing.in(Easing.quad)));
  const parkK = ramp(t, T_PARK - 0.25, T_PARK + 0.55);
  const unpark = ramp(t, T_DRAGS - 0.1, T_CUSHION + 0.2);
  const liftK = ramp(t, T_DRAGS + 0.1, T_LIFTS + 0.2, Easing.out(Easing.back(1.4)));
  // x position: over the disk, parked on the ramp at the right, then back
  const x = mix(mix(470, 880, parkK), 470, unpark);
  // y: dropped -> rises onto the ramp -> rides back, lifting onto the cushion
  const parkY = SURF - 150;
  let bottom = SURF - gap;
  bottom = mix(bottom, parkY, parkK);
  bottom = mix(bottom, mix(SURF - 12, SURF - FLY_GAP, liftK), unpark);
  const bob = Math.sin(t * 6) * 4 * ramp(t, T_LIFTS, T_LIFTS + 0.5);
  bottom += bob;
  const crash = t > T_DROPS - 0.15 && t < T_PARK - 0.2 ? 0.5 + 0.5 * Math.sin(t * 30) : 0;

  // camera: push in on the gap, then pull far out for the hair
  const zIn = ramp(t, T_GAPW - 0.3, T_TEN + 0.2);
  const zOut = ramp(t, HAIR.start - 0.1, T_MOUNTAIN - 0.1, Easing.inOut(Easing.cubic));
  const zoom = mix(mix(1.5, 3.2, zIn), 0.22, zOut);
  const fx = mix(mix(130 + x, x - 60, zIn), 0, zOut);
  const fy = mix(mix(1000, SURF - FLY_GAP / 2, zIn), 500, zOut);
  const tf = `translate(540 ${mix(900, 760, zIn * (1 - zOut))}) scale(${zoom}) translate(${-fx} ${-fy})`;

  const airOn = ramp(t, T_DRAGS - 0.2, T_DRAGS + 0.4) * (1 - ramp(t, HAIR.start, HAIR.start + 0.4));
  const hairK = ramp(t, HAIR.start + 0.1, T_MOUNTAIN + 0.2, Easing.out(Easing.cubic));
  const hairR = 1400;
  const hairCx = mix(-5200, -1080, hairK);
  const SL_W = 360;
  const SL_H = 130;
  const top = bottom - SL_H;
  const sliderPath = `M ${x - SL_W / 2} ${top} L ${x + SL_W / 2} ${top} L ${x + SL_W / 2} ${bottom - 40} L ${x + SL_W / 2 - 60} ${bottom} L ${x - SL_W / 2} ${bottom} Z`;
  return (
    <svg width={1080} height={1920} style={{ position: "absolute" }}>
      <defs>
        <linearGradient id="surf" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#e6ebf2" />
          <stop offset="18%" stopColor="#aab3c1" />
          <stop offset="100%" stopColor="#4d5563" />
        </linearGradient>
        <radialGradient id="hairg" cx="60%" cy="35%" r="70%">
          <stop offset="0%" stopColor="#a6774c" />
          <stop offset="100%" stopColor="#4a2f1b" />
        </radialGradient>
        <linearGradient id="bgB" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#101826" />
          <stop offset="100%" stopColor="#0a0d13" />
        </linearGradient>
      </defs>
      <rect width={1080} height={1920} fill="url(#bgB)" />
      <g transform={tf}>
        {/* the disk surface, a slab moving left */}
        <rect x={-9000} y={SURF} width={11000} height={900} fill="url(#surf)" />
        {Array.from({ length: 80 }, (_, i) => {
          const xx = (((i * 180 - surfShift) % 14400) + 14400) % 14400 - 9000;
          return <rect key={i} x={xx} y={SURF + 6} width={70} height={18} rx={4} fill={i % 3 === 0 ? "#7d8796" : "#c3cad5"} opacity={0.8} />;
        })}
        <rect x={820} y={SURF} width={2000} height={900} fill="#0a0d13" />
        {/* the next platter up: its underside makes the ceiling */}
        <g opacity={1 - zOut}>
          <rect x={-9000} y={-2400} width={11000} height={3000} fill="#5b6472" />
          <rect x={-9000} y={560} width={11000} height={40} fill="#9aa3b1" />
          {Array.from({ length: 60 }, (_, i) => {
            const xx = (((i * 240 - surfShift) % 14400) + 14400) % 14400 - 9000;
            return <rect key={i} x={xx} y={570} width={90} height={14} rx={4} fill="#c3cad5" opacity={0.6} />;
          })}
        </g>
        {/* parking ramp */}
        <path d={`M 860 ${SURF + 30} L 1200 ${parkY - 4} L 1500 ${parkY - 4} L 1500 ${SURF + 300} L 860 ${SURF + 300} Z`} fill="#2b313b" stroke="#596273" strokeWidth={5} />
        {/* air: streamlines dragged left by the surface and squeezed under the head */}
        {airOn > 0.01 &&
          Array.from({ length: 7 }, (_, i) => {
            const y0 = SURF - 12 - i * 34;
            const yMid = SURF - 8 - Math.min(i, 3) * ((FLY_GAP - 10) / 3);
            const d = `M 1120 ${y0} C 900 ${y0}, ${x + SL_W / 2 + 40} ${yMid}, ${x + SL_W / 2 - 40} ${yMid} L ${x - SL_W / 2 - 40} ${yMid} C ${x - SL_W / 2 - 200} ${yMid}, -100 ${y0 + 10}, -200 ${y0 + 10}`;
            return <path key={i} d={d} fill="none" stroke={ACCENT} strokeWidth={6} strokeLinecap="round" strokeDasharray="34 30" strokeDashoffset={t * 260 + i * 17} opacity={airOn * (i < 4 ? 0.95 : 0.45)} />;
          })}
        {/* lift: pressure under the head */}
        {airOn > 0.01 && (
          <g opacity={airOn * ramp(t, T_CUSHION - 0.2, T_CUSHION + 0.3)}>
            <rect x={x - SL_W / 2} y={bottom} width={SL_W - 40} height={Math.max(4, SURF - bottom)} fill={ACCENT} opacity={0.35} />
            {[-110, 0, 110].map((dx) => (
              <path key={dx} d={`M ${x + dx - 26} ${top - 30} L ${x + dx} ${top - 80} L ${x + dx + 26} ${top - 30} Z`} fill={ACCENT} opacity={0.6 + 0.4 * Math.sin(t * 8 + dx)} />
            ))}
          </g>
        )}
        {/* suspension: a thin spring arm pressing down on the head */}
        <path d={`M ${x + 30} ${top} L ${x + 30} ${top - 120} L ${x + 900} ${top - 220}`} fill="none" stroke="#c3cad5" strokeWidth={16} strokeLinejoin="round" />
        <path d={`M ${x - 40} ${top - 150} L ${x - 40} ${top - 30}`} stroke={AMBER} strokeWidth={8} opacity={ramp(t, T_LIFTS, T_LIFTS + 0.3) * airOn} />
        <path d={`M ${x - 60} ${top - 60} L ${x - 40} ${top - 22} L ${x - 20} ${top - 60}`} fill="none" stroke={AMBER} strokeWidth={8} opacity={ramp(t, T_LIFTS, T_LIFTS + 0.3) * airOn} />
        {/* the slider */}
        <path d={sliderPath} fill="#2a2f38" stroke={crash > 0 ? RED : ACCENT} strokeWidth={6} />
        <rect x={x - SL_W / 2 + 10} y={bottom - 24} width={26} height={20} fill={AMBER} />
        {/* the wing ghost, for 'like a wing' */}
        {t > T_WING - 0.1 && t < GAP.start + 0.2 && (
          <path d={`M ${x - 300} ${top - 300} C ${x - 120} ${top - 420}, ${x + 160} ${top - 400}, ${x + 300} ${top - 300} C ${x + 120} ${top - 320}, ${x - 120} ${top - 310}, ${x - 300} ${top - 300} Z`} fill="none" stroke="#ffffff" strokeWidth={6} opacity={0.75 * ramp(t, T_WING - 0.1, T_WING + 0.2)} />
        )}
        {/* crash warning */}
        {crash > 0 && <rect x={x - SL_W / 2 - 40} y={SURF - 16} width={SL_W + 80} height={28} rx={10} fill={RED} opacity={crash * 0.8} />}
        {/* the gap bracket */}
        {zIn > 0.3 && zOut < 0.5 && (
          <g opacity={ramp(t, T_TEN - 0.3, T_TEN) * (1 - zOut * 2)}>
            <path d={`M ${x - SL_W / 2 - 4} ${bottom} L ${x - SL_W / 2 - 34} ${bottom} L ${x - SL_W / 2 - 34} ${SURF} L ${x - SL_W / 2 - 4} ${SURF}`} fill="none" stroke={AMBER} strokeWidth={5} />
          </g>
        )}
        {/* the hair, rolling in like a mountain */}
        {hairK > 0 && (
          <g>
            <circle cx={hairCx} cy={SURF - hairR} r={hairR} fill="url(#hairg)" />
            {Array.from({ length: 30 }, (_, i) => {
              const a = (i / 30) * Math.PI * 2 + hairK * 2.2;
              return <path key={i} d={`M ${hairCx + hairR * Math.cos(a)} ${SURF - hairR + hairR * Math.sin(a)} l ${-160 * Math.sin(a)} ${160 * Math.cos(a)}`} stroke="#32200f" strokeWidth={26} opacity={0.55} />;
            })}
            <circle cx={hairCx} cy={SURF - hairR} r={hairR * 0.35} fill="#3a2412" opacity={0.6} />
          </g>
        )}
      </g>
    </svg>
  );
};

// ---------- overlays ----------
const Label: React.FC<{ t: number }> = ({ t }) => {
  let text = "";
  let color = "#ffffff";
  if (t >= T_SEVEN && t < STOP.start) { text = "7,200 TURNS A MINUTE"; color = ACCENT; }
  if (t >= T_DROPS - 0.1 && t < T_PARK - 0.1) { text = "NO SPIN = CRASH"; color = RED; }
  if (t >= T_PARK && t < AIR.start) text = "PARKED ON A RAMP";
  if (t >= T_CUSHION && t < T_WING) { text = "AIR CUSHION"; color = ACCENT; }
  if (t >= T_WING && t < GAP.start) text = "LIKE A WING";
  if (t >= T_TEN && t < HAIR.start) { text = "UNDER 10 NANOMETRES"; color = AMBER; }
  if (t >= T_HAIRW && t < PAYOFF.start) { text = "ONE HUMAN HAIR"; color = "#e8b98a"; }
  if (!text) return null;
  return (
    <div style={{ position: "absolute", top: 1250, width: "100%", textAlign: "center", zIndex: 45 }}>
      <span style={{ fontFamily: FONT, fontWeight: 700, fontSize: 58, letterSpacing: 3, color, background: "rgba(8,12,18,0.8)", padding: "10px 30px", borderRadius: 20 }}>{text}</span>
    </div>
  );
};

const Simplified: React.FC<{ t: number }> = ({ t }) => {
  if (!inSide(t)) return null;
  return (
    <div style={{ position: "absolute", top: 250, left: 56, zIndex: 40, fontFamily: FONT, fontSize: 34, fontWeight: 700, letterSpacing: 2, color: "#c9d4e0", background: "rgba(8,12,18,0.65)", padding: "8px 20px", borderRadius: 14 }}>
      SIDE VIEW · NOT TO SCALE
    </div>
  );
};

export const DiskFly: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const flashAt = (c: number) => Math.max(0, 1 - Math.abs(t - c) / 0.13);
  const flash = Math.max(flashAt(W_SIDE), flashAt(W_TOP2));
  return (
    <AbsoluteFill style={{ background: BG }}>
      {inSide(t) ? <SideWorld t={t} /> : <TopWorld t={t} />}
      <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 50%, #ffffff 0%, #bff7ea 55%, rgba(0,0,0,0) 100%)", opacity: flash * 0.8 }} />
      <Simplified t={t} />
      <Label t={t} />
      <HookTitle lines={["THIS HEAD IS", "FLYING.", "ON WHAT?"]} until={HOOK.end} accent={ACCENT} />
      <SeriesTag name="How It Works" n={37} accent={ACCENT} from={HOOK.end + 0.2} until={HOOK.end + 2} />
      <Captions lines={timeline.lines} top={1440} accent={ACCENT} from={HOOK.end + 0.2} />
      <SeriesOutro name="How It Works" next={38} accent={ACCENT} />
      <Audio src={staticFile("disk-fly/narration.wav")} />
      <Audio src={staticFile("disk-fly/bed.wav")} volume={0.6} />
    </AbsoluteFill>
  );
};
