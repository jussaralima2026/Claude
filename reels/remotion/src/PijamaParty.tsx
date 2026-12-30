import React from "react";
import {
  AbsoluteFill, Easing, OffthreadVideo, Sequence, interpolate, random, staticFile, useCurrentFrame,
} from "remotion";
import { continueRender, delayRender } from "remotion";

// Fontes servidas localmente (public/fonts)
const POPPINS = "PoppinsLocal";
const CINZEL = "CinzelLocal";
const fontHandle = delayRender("fonts");
Promise.all([
  ...["500", "600", "800", "900"].map((w) => new FontFace(POPPINS, `url(${staticFile(`fonts/Poppins-${w}-latin.woff2`)})`, { weight: w }).load()),
  new FontFace(CINZEL, `url(${staticFile("fonts/Cinzel-500-latin.woff2")})`, { weight: "500" }).load(),
]).then((faces) => { faces.forEach((f) => (document.fonts as any).add(f)); continueRender(fontHandle); });

// Manual da marca REVOLUTION
const GOLD = "#D08E00";
const GREEN = "#00613A";
const GOLD50 = "#E8C67F";
const GOLD_GRAD = "linear-gradient(100deg, #B27800 0%, #F4D88A 35%, #E9C25A 55%, #D08E00 100%)";

const FPS = 30;
const T = 10; // frames de transição
const END = 105; // cartão final
const ease = Easing.out(Easing.cubic);

type Shot = { file: string; dur: number; tr: "fade" | "diamond" | "flash" };
type Title = { at: number; dur: number; label?: string; lines: string[]; accent?: number; kind?: "big" | "name" };
export type PPProps = { shots: Shot[]; titles: Title[]; warm?: number };

export const ppLength = (shots: Shot[]) =>
  shots.reduce((a, s) => a + Math.round(s.dur * FPS), 0) - (shots.length - 1) * T + END - T;

// ---------- Ícone do leão (traçado do arquivo oficial) ----------
export const LionIcon: React.FC<{ size: number; color: string; draw?: number }> = ({ size, color, draw = 1 }) => {
  const dash = { strokeDasharray: 1, strokeDashoffset: 1 - draw } as const;
  const p = { pathLength: 1, fill: "none", stroke: color, strokeWidth: 16, strokeLinejoin: "miter" as const, style: dash };
  return (
    <svg width={size} height={size * 0.93} viewBox="740 -6 520 472">
      <path {...p} d="M875 12 H920 A26 26 0 0 0 972 12 H1027 A26 26 0 0 0 1079 12 H1124 V64 H875 Z" />
      <path {...p} d="M1000 111 H1136 L1234 210 L1000 447 L766 210 L862 111 Z" />
      <path {...p} d="M932 111 L843 210 L1030 397" />
      <path {...p} d="M1068 111 L1157 210 L1046 321" />
      <path {...p} d="M900 160 L966 180 V232 L1000 266 L1034 232 V180 L1100 160" />
      <path {...p} d="M1000 266 L954 312" />
      <path {...p} d="M1000 266 L1046 312" />
      <path {...p} d="M1000 279 L1039 318 L1000 357 L961 318 Z" />
    </svg>
  );
};

// ---------- Plano com movimento de câmera ----------
const ShotClip: React.FC<{ shot: Shot; idx: number; len: number }> = ({ shot, idx, len }) => {
  const f = useCurrentFrame();
  const p = f / len;
  const dir = idx % 4;
  const z = interpolate(p, [0, 1], dir % 2 === 0 ? [1.06, 1.14] : [1.14, 1.06]);
  const tx = interpolate(p, [0, 1], dir < 2 ? [-14, 14] : [14, -14]);
  // entrada
  const e = interpolate(f, [0, T], [0, 1], { extrapolateRight: "clamp", easing: ease });
  let clip: string | undefined;
  let opacity = 1;
  if (idx > 0) {
    if (shot.tr === "diamond") {
      const r = e * 1700;
      clip = `polygon(540px ${960 - r}px, ${540 + r}px 960px, 540px ${960 + r}px, ${540 - r}px 960px)`;
    } else opacity = e;
  }
  return (
    <AbsoluteFill style={{ clipPath: clip, opacity }}>
      <OffthreadVideo src={staticFile(`pp/${shot.file}`)} muted
        style={{ width: 1080, height: 1920, transform: `translateX(${tx}px) scale(${z})` }} />
    </AbsoluteFill>
  );
};

// ---------- Luz: vazamento dourado, bokeh, vinheta, grão ----------
const Light: React.FC<{ flashes: number[]; warm: number }> = ({ flashes, warm }) => {
  const f = useCurrentFrame();
  const flash = Math.max(0, ...flashes.map((s) => interpolate(f, [s - 4, s + 2, s + 16], [0, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })));
  const x1 = 30 + 25 * Math.sin(f / 70), y1 = 18 + 10 * Math.cos(f / 90);
  const x2 = 75 + 20 * Math.cos(f / 80), y2 = 80 + 8 * Math.sin(f / 60);
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <AbsoluteFill style={{
        mixBlendMode: "screen", opacity: (0.22 + flash * 0.55) * warm,
        background: `radial-gradient(circle at ${x1}% ${y1}%, rgba(255,196,90,0.85), rgba(255,160,40,0) 45%),
                     radial-gradient(circle at ${x2}% ${y2}%, rgba(232,198,127,0.6), rgba(208,142,0,0) 40%)`,
      }} />
      {Array.from({ length: 16 }).map((_, i) => {
        const sx = random(`x${i}`) * 1080, sy = random(`y${i}`) * 1920;
        const sp = 0.25 + random(`s${i}`) * 0.6;
        const r = 18 + random(`r${i}`) * 46;
        const y = ((sy - f * sp * 2) % 2100 + 2100) % 2100 - 90;
        const x = sx + Math.sin((f + i * 40) / 50) * 30;
        const tw = 0.12 + 0.18 * (0.5 + 0.5 * Math.sin((f + i * 23) / 18));
        return <div key={i} style={{
          position: "absolute", left: x, top: y, width: r, height: r, borderRadius: "50%",
          background: "radial-gradient(circle, rgba(255,222,150,0.95), rgba(208,142,0,0) 70%)",
          filter: "blur(3px)", opacity: tw * (0.5 + 0.5 * warm), mixBlendMode: "screen",
        }} />;
      })}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.5) 100%)" }} />
      <AbsoluteFill style={{ opacity: 0.07, mixBlendMode: "overlay" }}>
        <svg width="1080" height="1920">
          <filter id="g"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={f % 12} /></filter>
          <rect width="1080" height="1920" filter="url(#g)" />
        </svg>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ---------- Títulos ----------
const TitleCard: React.FC<{ t: Title }> = ({ t }) => {
  const f = useCurrentFrame();
  const out = interpolate(f, [t.dur - 10, t.dur], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const shift = interpolate(f, [t.dur - 10, t.dur], [0, -30], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const maxLen = Math.max(...t.lines.map((l) => l.length));
  const size = t.kind === "name" ? 76 : Math.min(150, Math.floor(840 / (0.68 * maxLen)));
  const bar = interpolate(f, [0, 16], [0, 1], { extrapolateRight: "clamp", easing: ease });
  const shade = interpolate(f, [0, 12, t.dur - 10, t.dur], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ opacity: shade, background: "linear-gradient(180deg, rgba(0,0,0,0) 45%, rgba(0,20,12,0.62) 78%, rgba(0,20,12,0.7) 100%)" }} />
      <div style={{ position: "absolute", left: 84, right: 150, bottom: 470, opacity: out, transform: `translateY(${shift}px)` }}>
        {t.label && (
          <div style={{ display: "flex", alignItems: "center", gap: 18, marginBottom: 18,
            opacity: interpolate(f, [4, 18], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }}>
            <div style={{ width: 70 * bar, height: 4, background: GOLD }} />
            <div style={{ fontFamily: POPPINS, fontWeight: 600, fontSize: 30, letterSpacing: "0.22em", color: GOLD50 }}>{t.label}</div>
          </div>
        )}
        {t.lines.map((line, i) => {
          const d = 6 + i * 7;
          const p = interpolate(f, [d, d + 16], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease });
          const acc = i === (t.accent ?? -1);
          return (
            <div key={i} style={{ overflow: "hidden", paddingBottom: "0.2em", marginBottom: "-0.2em" }}>
              <div style={{
                transform: `translateY(${(1 - p) * 110}%)`, fontFamily: POPPINS, fontWeight: t.kind === "name" ? 800 : 900,
                fontSize: size, lineHeight: 1.04, letterSpacing: "-0.015em", color: "#FFFFFF",
                ...(acc ? { backgroundImage: GOLD_GRAD, backgroundSize: "200% 100%",
                  backgroundPosition: `${interpolate(f, [0, t.dur], [100, 0])}% 0`,
                  WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" } : {}),
              }}>{line}</div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

// ---------- Cartão final: só o logo ----------
const EndCard: React.FC = () => {
  const f = useCurrentFrame();
  const e = interpolate(f, [0, 14], [0, 1], { extrapolateRight: "clamp", easing: ease });
  const draw = interpolate(f, [6, 42], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.inOut(Easing.cubic) });
  const word = interpolate(f, [36, 54], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease });
  const shine = interpolate(f, [50, 95], [-30, 130], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const r = e * 1700;
  return (
    <AbsoluteFill style={{ clipPath: `polygon(540px ${960 - r}px, ${540 + r}px 960px, 540px ${960 + r}px, ${540 - r}px 960px)`, background: GREEN }}>
      <AbsoluteFill style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='60' height='60'%3E%3Cpath d='M30 8 L52 30 L30 52 L8 30 Z' fill='none' stroke='%23ffffff' stroke-opacity='.06' stroke-width='2'/%3E%3C/svg%3E\")" }} />
      <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 44%, rgba(232,198,127,0.28), rgba(0,97,58,0) 55%)" }} />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 34, transform: `scale(${interpolate(f, [0, END], [0.97, 1.03])})`, marginTop: -120 }}>
        <LionIcon size={300} color={GOLD} draw={draw} />
        <div style={{ opacity: word, transform: `translateY(${(1 - word) * 20}px)`, textAlign: "center", position: "relative" }}>
          <div style={{ fontFamily: CINZEL, fontWeight: 500, fontSize: 104, letterSpacing: "0.02em", lineHeight: 1,
            backgroundImage: `linear-gradient(100deg, ${GOLD} ${shine - 12}%, #FFE7A8 ${shine}%, ${GOLD} ${shine + 12}%)`,
            WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }}><span style={{ fontSize: "1.28em" }}>R</span>EVOLUTIO<span style={{ fontSize: "1.28em" }}>N</span></div>
          <div style={{ fontFamily: POPPINS, fontWeight: 500, fontSize: 34, color: GOLD50, letterSpacing: "0.9em", marginTop: 18, paddingLeft: "0.9em" }}>AGENCY</div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ---------- Composição ----------
export const PijamaParty: React.FC<PPProps> = ({ shots, titles, warm = 1 }) => {
  let cursor = 0;
  const starts = shots.map((s) => { const st = cursor; cursor += Math.round(s.dur * FPS) - T; return st; });
  const endStart = cursor;
  const flashes = shots.map((s, i) => (s.tr === "flash" && i > 0 ? starts[i] : -999));
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {shots.map((s, i) => (
        <Sequence key={i} from={starts[i]} durationInFrames={Math.round(s.dur * FPS)}>
          <ShotClip shot={s} idx={i} len={Math.round(s.dur * FPS)} />
        </Sequence>
      ))}
      <Sequence from={0} durationInFrames={endStart + T}><Light flashes={flashes} warm={warm} /></Sequence>
      {titles.map((t, i) => (
        <Sequence key={`t${i}`} from={t.at} durationInFrames={t.dur}><TitleCard t={t} /></Sequence>
      ))}
      <Sequence from={endStart}><EndCard /></Sequence>
    </AbsoluteFill>
  );
};
