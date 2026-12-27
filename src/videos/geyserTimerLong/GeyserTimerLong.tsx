import React from "react";
import { AbsoluteFill, Audio, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions } from "../../primitives/Captions";
import { SeriesOutro } from "../../primitives/SeriesOutro";
import { FONT, useFonts } from "../../primitives/useFonts";
import { AMBER, BG, HOT, PAPER, PartIcon, S, TEAL, W, WATER, clamp, ramp, timeline, win } from "./shared";
import { World0, World1, World2, World3 } from "./worldsA";
import { World4, World5, World6, World7 } from "./worldsB";

/**
 * Weekly long video (1920x1080): "Why Old Faithful Erupts on a Timer, and When It Stopped".
 * Nine worlds on one strip; the camera pans between them at each chapter:
 * 0 Old Faithful erupting + the four parts, 1 hotter than boiling, 2 hot spring vs geyser and the camera dive,
 * 3 the trigger, 4 timing eruptions, 5 the 1959 quake and the drought, 6 why geysers are rare, 7 Enceladus, 8 back to Old Faithful.
 * A TIMER PARTS 0/4 meter runs top right. All timing comes from the timeline.
 */
const STARTS = [0, ...["q1", "q2", "q3", "q4", "q5", "q6", "climax", "payoff"].map(S)];
const Payoff: React.FC<{ t: number }> = ({ t }) => <World0 t={t} payoff />;
const WORLDS = [World0, World1, World2, World3, World4, World5, World6, World7, Payoff];
const NAMES = ["", "HOTTER THAN BOILING", "THE PINCH", "THE TRIGGER", "PREDICTING IT", "WHEN THE CLOCK BROKE", "WHY GEYSERS ARE RARE", "ANOTHER WORLD"];
const QUESTIONS: [string, string, string][] = [
  ["q1", "WHY DOESN'T IT BOIL?", "h1"],
  ["q2", "WHY DON'T HOT SPRINGS ERUPT?", "p1"],
  ["q3", "WHAT PULLS THE TRIGGER?", "t1"],
  ["q4", "HOW DO RANGERS PREDICT IT?", "c1"],
  ["q5", "CAN THE CLOCK BREAK?", "b1"],
  ["q6", "WHY ARE GEYSERS SO RARE?", "r1"],
  ["climax", "A GEYSER ON ANOTHER WORLD", "x1"],
];
const FOUND = [W("h5", "part"), W("p5", "part"), W("t6", "part"), W("b7", "part")];
const ORDER = [0, 2, 3, 1]; // heat, pinch, trigger, then water: which slot each found part lights

const Question: React.FC<{ t: number; id: string; n: number; text: string; next: string }> = ({ t, id, n, text, next }) => {
  const o = win(t, S(id) - 0.1, S(next) + 0.3, 0.4);
  if (o <= 0) return null;
  return (
    <AbsoluteFill style={{ background: `rgba(7,10,20,${0.64 * o})` }}>
      <div style={{ position: "absolute", left: 130, top: 320, opacity: o, fontFamily: FONT, fontWeight: 700, transform: `translateX(${(1 - o) * -60}px)` }}>
        <div style={{ width: 150 * o, height: 12, background: TEAL, borderRadius: 6 }} />
        <div style={{ fontSize: 40, color: TEAL, marginTop: 22 }}>{n <= 6 ? `Chapter ${n}` : "Finale"}</div>
        <div style={{ fontSize: 100, lineHeight: 1.05, letterSpacing: -3, color: PAPER, marginTop: 6, maxWidth: 1500, textShadow: "0 8px 40px rgba(0,0,0,0.9)" }}>{text}</div>
      </div>
    </AbsoluteFill>
  );
};

const Meter: React.FC<{ t: number }> = ({ t }) => {
  const { fps } = useVideoConfig();
  const o = ramp(t, S("promise"), 0.5) * (1 - ramp(t, S("climax") - 0.6, 0.5));
  if (o <= 0) return null;
  const n = FOUND.filter((x) => t >= x).length;
  return (
    <div style={{ position: "absolute", right: 64, top: 36, opacity: o, fontFamily: FONT, fontWeight: 700, display: "flex", alignItems: "center", gap: 14, background: "rgba(7,10,20,0.84)", border: `3px solid ${TEAL}99`, borderRadius: 18, padding: "8px 20px" }}>
      <div style={{ fontSize: 30, letterSpacing: 2, color: PAPER }}>TIMER PARTS</div>
      <div style={{ fontSize: 44, color: n ? TEAL : PAPER, minWidth: 66 }}>{n}/4</div>
      {[0, 1, 2, 3].map((slot) => {
        const foundIdx = ORDER.indexOf(slot);
        const at = FOUND[foundIdx];
        const on = t >= at;
        const s = spring({ frame: Math.round((t - at) * fps), fps, config: { damping: 10, stiffness: 180 } });
        const c = [HOT, WATER, TEAL, AMBER][slot];
        return (
          <svg key={slot} width={52} height={52} viewBox="-26 -26 52 52" style={{ transform: `scale(${on ? 0.7 + 0.3 * s : 0.9})`, border: `3px solid ${on ? c : "rgba(246,241,231,0.35)"}`, borderRadius: 12, background: on ? "rgba(255,255,255,0.08)" : "transparent" }}>
            <PartIcon kind={slot} x={0} y={0} s={0.75} on={on ? 1 : 0} t={t} />
          </svg>
        );
      })}
    </div>
  );
};

export const GeyserTimerLong: React.FC = () => {
  useFonts();
  const t = useCurrentFrame() / useVideoConfig().fps;
  const cam = STARTS.slice(1).reduce((acc, st) => acc + ramp(t, st - 0.7, 1.3), 0);
  const ch = STARTS.filter((st) => t >= st - 0.1).length - 1;
  return (
    <AbsoluteFill style={{ backgroundColor: BG, overflow: "hidden" }}>
      <Audio src={staticFile("geyser-timer-long/narration.wav")} />
      <Audio src={staticFile("geyser-timer-long/bed.wav")} volume={0.6} />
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
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(7,10,20,0.6) 0px, rgba(7,10,20,0) 120px, rgba(7,10,20,0) 830px, rgba(7,10,20,0.8) 910px, rgba(7,10,20,0.92) 1080px)" }} />
      {QUESTIONS.map(([id, text, next], i) => <Question key={id} t={t} id={id} n={i + 1} text={text} next={next} />)}
      {ch > 0 && ch < 8 && (
        <div style={{ position: "absolute", left: 64, top: 40, fontFamily: FONT, fontWeight: 700, fontSize: 28, lineHeight: 1.35, color: "rgba(246,241,231,0.88)", textShadow: "0 2px 8px #000" }}>
          {ch < 7 ? `${ch} / 6 · ` : ""}{NAMES[ch]}
          <div style={{ fontSize: 24, color: "rgba(246,241,231,0.62)" }}>Simplified, not to scale</div>
        </div>
      )}
      <Meter t={t} />
      <SeriesOutro name="Why It Happens" next={34} accent={TEAL} seconds={3} top={775} />
      <Captions lines={timeline.lines} top={880} accent={TEAL} />
    </AbsoluteFill>
  );
};
