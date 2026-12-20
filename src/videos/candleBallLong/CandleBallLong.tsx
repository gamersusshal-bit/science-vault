import React from "react";
import { AbsoluteFill, Audio, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions } from "../../primitives/Captions";
import { SeriesOutro } from "../../primitives/SeriesOutro";
import { FONT, useFonts } from "../../primitives/useFonts";
import { BG, EMBER, PAPER, RED, S, W, clamp, ramp, timeline, win } from "./shared";
import { T_R1, T_R2, World0, World1, World2, World3 } from "./worldsA";
import { T_R3, T_R4, World4, World5, World6, World7 } from "./worldsB";

/**
 * Weekly long video (1920x1080): "Fire in Space: Why This Flame Went Out but Kept Burning".
 * Eight worlds on one strip; the camera pans between them at each chapter:
 * 0 the drop whose flame goes out + four rule cards, 1 the candle that makes its own wind, 2 the drop shaft and orbit,
 * 3 soot vs the hungry blue flame, 4 a station fire and its fans, 5 Earth / Moon / orbit, 6 the cool flame, 7 the rules of Earth.
 * A RULES BROKEN 0/4 meter runs top right. All timing comes from the timeline.
 */
const STARTS = [0, ...["q1", "q2", "q3", "q4", "q5", "q6", "climax"].map(S)];
const WORLDS = [World0, World1, World2, World3, World4, World5, World6, World7];
const NAMES = ["", "WHY FIRE POINTS UP", "THE DROP SHAFT", "WHY CANDLES ARE YELLOW", "A REAL FIRE IN ORBIT", "FIRE ON THE MOON", "THE INVISIBLE FIRE"];
const QUESTIONS: [string, string, string][] = [
  ["q1", "WHY DOES FIRE POINT UP?", "wax"],
  ["q2", "HOW DO YOU TAKE WEIGHT AWAY?", "tower"],
  ["q3", "WHY IS A CANDLE YELLOW?", "soot"],
  ["q4", "WHAT IF THE FIRE IS REAL?", "canister"],
  ["q5", "WHICH WORLD BURNS BEST?", "between"],
  ["q6", "NO FLAME, NO FIRE?", "drop"],
];
const BROKEN = [T_R1, T_R2, T_R3, T_R4];

const Question: React.FC<{ t: number; id: string; n: number; text: string; next: string }> = ({ t, id, n, text, next }) => {
  const o = win(t, S(id) - 0.1, S(next) + 0.35, 0.4);
  if (o <= 0) return null;
  return (
    <AbsoluteFill style={{ background: `rgba(5,7,10,${0.66 * o})` }}>
      <div style={{ position: "absolute", left: 130, top: 330, opacity: o, fontFamily: FONT, fontWeight: 700, transform: `translateX(${(1 - o) * -60}px)` }}>
        <div style={{ width: 150 * o, height: 12, background: EMBER, borderRadius: 6 }} />
        <div style={{ fontSize: 40, color: EMBER, marginTop: 22 }}>Chapter {n}</div>
        <div style={{ fontSize: 104, lineHeight: 1.05, letterSpacing: -3, color: PAPER, marginTop: 6, textShadow: "0 8px 40px rgba(0,0,0,0.9)" }}>{text}</div>
      </div>
    </AbsoluteFill>
  );
};

const Meter: React.FC<{ t: number }> = ({ t }) => {
  const { fps } = useVideoConfig();
  const o = ramp(t, W("promise", "four") + 0.3, 0.5) * (1 - ramp(t, S("climax") - 0.6, 0.5));
  if (o <= 0) return null;
  const n = BROKEN.filter((x) => t >= x).length;
  return (
    <div style={{ position: "absolute", right: 64, top: 36, opacity: o, fontFamily: FONT, fontWeight: 700, display: "flex", alignItems: "center", gap: 16, background: "rgba(5,7,10,0.82)", border: `3px solid ${EMBER}99`, borderRadius: 18, padding: "10px 20px" }}>
      <div style={{ fontSize: 30, letterSpacing: 2, color: PAPER }}>RULES BROKEN</div>
      <div style={{ fontSize: 44, color: n ? RED : PAPER, minWidth: 70 }}>{n}/4</div>
      {BROKEN.map((b, i) => {
        const on = t >= b;
        const s = spring({ frame: Math.round((t - b) * fps), fps, config: { damping: 10, stiffness: 180 } });
        return (
          <div key={i} style={{ width: 44, height: 44, borderRadius: 10, background: on ? RED : "transparent", border: `3px solid ${on ? RED : "rgba(244,239,230,0.4)"}`, transform: `scale(${on ? 0.6 + 0.4 * s : 1})`, color: on ? BG : "rgba(244,239,230,0.7)", fontSize: 28, display: "flex", alignItems: "center", justifyContent: "center" }}>
            {i + 1}
          </div>
        );
      })}
    </div>
  );
};

export const CandleBallLong: React.FC = () => {
  useFonts();
  const t = useCurrentFrame() / useVideoConfig().fps;
  const cam = STARTS.slice(1).reduce((acc, st) => acc + ramp(t, st - 0.7, 1.3), 0);
  const ch = STARTS.filter((st) => t >= st - 0.1).length - 1;
  return (
    <AbsoluteFill style={{ backgroundColor: BG, overflow: "hidden" }}>
      <Audio src={staticFile("candle-ball-long/narration.wav")} />
      <Audio src={staticFile("candle-ball-long/bed.wav")} volume={0.6} />
      {WORLDS.map((World, i) => {
        if (Math.abs(cam - i) >= 1) return null;
        const push = 1 + 0.03 * interpolate(t, [STARTS[i], STARTS[i + 1] ?? timeline.duration], [0, 1], clamp);
        return (
          <AbsoluteFill key={i} style={{ transform: `translateX(${(i - cam) * 1920}px)`, overflow: "hidden" }}>
            <AbsoluteFill style={{ transform: `scale(${push})`, transformOrigin: "50% 46%" }}>
              <World t={t} />
            </AbsoluteFill>
          </AbsoluteFill>
        );
      })}
      {/* keeps captions readable over every world */}
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(5,7,10,0.75) 0px, rgba(5,7,10,0) 130px, rgba(5,7,10,0) 830px, rgba(5,7,10,0.8) 910px, rgba(5,7,10,0.9) 1080px)" }} />
      {QUESTIONS.map(([id, text, next], i) => <Question key={id} t={t} id={id} n={i + 1} text={text} next={next} />)}
      {ch > 0 && ch < 7 && (
        <div style={{ position: "absolute", left: 64, top: 40, fontFamily: FONT, fontWeight: 700, fontSize: 28, lineHeight: 1.35, color: "rgba(244,239,230,0.85)", textShadow: "0 2px 8px #000" }}>
          {ch} / 6 · {NAMES[ch]}
          <div style={{ fontSize: 24, color: "rgba(244,239,230,0.6)" }}>Simplified, not to scale</div>
        </div>
      )}
      <Meter t={t} />
      <SeriesOutro name="Why It Happens" next={28} accent={EMBER} seconds={3} top={775} />
      <Captions lines={timeline.lines} top={880} accent={EMBER} />
    </AbsoluteFill>
  );
};
