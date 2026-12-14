import { useEffect, useRef, useState, type ReactNode } from "react";

import type { StudioLang, StudioTheme } from "@/lib/museum/i18n";

interface GoldenFuseLoaderProps {
  lang: StudioLang;
  theme: StudioTheme;
  brandName: string;
  brandSubtitle: string;
  monogram: ReactNode;
  loaded: boolean;
  sceneReady: boolean;
  onPreWarm: () => void;
  onFuseComplete: () => void;
  onSkip: () => void;
}

interface CrackSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  weight: number;
  primary: boolean;
}

interface FlakeParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vrot: number;
  tumble: number;
  vtumble: number;
  life: number;
  maxLife: number;
  goldBias: number;
  verts: { a: number; r: number }[];
}

interface EmberParticle {
  x: number;
  y: number;
  px1: number;
  py1: number;
  px2: number;
  py2: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  phase: number;
  freq: number;
  kind: "filament" | "dust" | "glint";
}

interface HazeParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  grow: number;
  rot: number;
  vrot: number;
  life: number;
  maxLife: number;
  alpha: number;
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Procedural organic kintsugi fracture mosaic (primary fissures + fine hairline veins)
function generateCrackNetwork(cols = 28, rows = 8): CrackSegment[] {
  const rand = mulberry32(88317);
  const pts: { x: number; y: number }[][] = [];
  for (let r = 0; r <= rows; r++) {
    const rowPts: { x: number; y: number }[] = [];
    for (let c = 0; c <= cols; c++) {
      const jx = c === 0 || c === cols ? 0 : (rand() - 0.5) * (0.82 / cols);
      const jy = r === 0 || r === rows ? 0 : (rand() - 0.5) * (0.82 / rows);
      rowPts.push({ x: c / cols + jx, y: r / rows + jy });
    }
    pts.push(rowPts);
  }

  const segs: CrackSegment[] = [];
  const addJaggedEdge = (
    a: { x: number; y: number },
    b: { x: number; y: number },
    primary: boolean,
  ) => {
    const mx = (a.x + b.x) * 0.5 + (rand() - 0.5) * 0.012;
    const my = (a.y + b.y) * 0.5 + (rand() - 0.5) * 0.025;
    const weight = primary ? 0.95 + rand() * 0.75 : 0.45 + rand() * 0.45;
    segs.push({ x1: a.x, y1: a.y, x2: mx, y2: my, weight, primary });
    segs.push({ x1: mx, y1: my, x2: b.x, y2: b.y, weight, primary });
  };

  for (let r = 0; r <= rows; r++) {
    for (let c = 0; c <= cols; c++) {
      const p = pts[r]?.[c];
      if (!p) continue;
      const right = pts[r]?.[c + 1];
      const down = pts[r + 1]?.[c];
      const diag = pts[r + 1]?.[c + 1];
      if (right && rand() > 0.12) addJaggedEdge(p, right, rand() > 0.42);
      if (down && rand() > 0.14) addJaggedEdge(p, down, rand() > 0.48);
      if (diag && rand() > 0.56) addJaggedEdge(p, diag, false);
    }
  }
  return segs;
}

// Pre-rendered offscreen sprite helpers (fast GPU drawImage blits at 60fps)
function makeRadialSprite(size: number, stops: [number, string][]): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const g = c.getContext("2d");
  if (!g) return c;
  const half = size / 2;
  const grad = g.createRadialGradient(half, half, 0, half, half, half);
  for (const [offset, color] of stops) {
    grad.addColorStop(offset, color);
  }
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  return c;
}

// Multi-lobe silky thermal haze stamp (looks like real curling vapor, never flat circles)
function makeWispyHazeSprite(size: number, isLight: boolean): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const g = c.getContext("2d");
  if (!g) return c;
  const lobes = [
    { x: 0.48, y: 0.52, r: 0.44, a: 0.55 },
    { x: 0.62, y: 0.42, r: 0.34, a: 0.42 },
    { x: 0.36, y: 0.44, r: 0.32, a: 0.38 },
    { x: 0.52, y: 0.64, r: 0.28, a: 0.3 },
  ];
  for (const l of lobes) {
    const cx = l.x * size;
    const cy = l.y * size;
    const rad = l.r * size;
    const grad = g.createRadialGradient(cx, cy, 0, cx, cy, rad);
    if (isLight) {
      grad.addColorStop(0, `rgba(98, 80, 58, ${(l.a * 0.85).toFixed(2)})`);
      grad.addColorStop(0.5, `rgba(154, 126, 88, ${(l.a * 0.35).toFixed(2)})`);
      grad.addColorStop(1, "rgba(154, 126, 88, 0)");
    } else {
      grad.addColorStop(0, `rgba(188, 152, 98, ${(l.a * 0.72).toFixed(2)})`);
      grad.addColorStop(0.48, `rgba(112, 88, 56, ${(l.a * 0.32).toFixed(2)})`);
      grad.addColorStop(1, "rgba(38, 32, 24, 0)");
    }
    g.fillStyle = grad;
    g.beginPath();
    g.arc(cx, cy, rad, 0, Math.PI * 2);
    g.fill();
  }
  return c;
}

// 4-point diamond glint star sprite for luxury champagne-gold sparkle motes
function makeStarGlintSprite(size: number): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const g = c.getContext("2d");
  if (!g) return c;
  const mid = size / 2;

  // Soft gold bloom center
  const halo = g.createRadialGradient(mid, mid, 0, mid, mid, mid * 0.75);
  halo.addColorStop(0, "rgba(255, 252, 240, 0.95)");
  halo.addColorStop(0.32, "rgba(244, 212, 144, 0.62)");
  halo.addColorStop(1, "rgba(196, 152, 84, 0)");
  g.fillStyle = halo;
  g.fillRect(0, 0, size, size);

  // Delicate cross flare rays
  g.fillStyle = "rgba(255, 250, 234, 0.92)";
  const arm = mid * 0.92;
  const waist = mid * 0.11;
  g.beginPath();
  g.moveTo(mid, mid - arm);
  g.quadraticCurveTo(mid + waist, mid - waist, mid + arm, mid);
  g.quadraticCurveTo(mid + waist, mid + waist, mid, mid + arm);
  g.quadraticCurveTo(mid - waist, mid + waist, mid - arm, mid);
  g.quadraticCurveTo(mid - waist, mid - waist, mid, mid - arm);
  g.closePath();
  g.fill();
  return c;
}

// Irregular organic shard polygon generator (pre-baked per flake)
function makeFlakeVerts(): { a: number; r: number }[] {
  const count = Math.random() > 0.45 ? 5 : 4;
  const verts: { a: number; r: number }[] = [];
  for (let i = 0; i < count; i++) {
    const base = (i / count) * Math.PI * 2;
    verts.push({
      a: base + (Math.random() - 0.5) * 0.42,
      r: 0.55 + Math.random() * 0.52,
    });
  }
  return verts;
}

const CRACK_NETWORK = generateCrackNetwork();

const PAD_X = 110;
const PAD_TOP = 128;
const PAD_BOTTOM = 90;

// Snappy choreographed cadence:
// - Reading beat runs in parallel with WebGL startup (min 0.95s from mount)
// - Kinetic 1.75s molten-gold dissolve -> zero tedious waiting
const MIN_MOUNT_READ_SEC = 0.95;
const BURN_SEC = 1.75;

export function GoldenFuseLoader({
  lang,
  theme,
  brandName,
  brandSubtitle,
  monogram,
  loaded,
  sceneReady,
  onPreWarm,
  onFuseComplete,
  onSkip,
}: GoldenFuseLoaderProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const barFillRef = useRef<HTMLSpanElement>(null);
  const mountTimeRef = useRef<number>(typeof performance !== "undefined" ? performance.now() : 0);
  const preWarmedRef = useRef(false);
  const completedRef = useRef(false);
  const onPreWarmRef = useRef(onPreWarm);
  onPreWarmRef.current = onPreWarm;
  const onFuseCompleteRef = useRef(onFuseComplete);
  onFuseCompleteRef.current = onFuseComplete;

  const [burning, setBurning] = useState(false);

  const isRtl = lang === "ar";
  const isLight = theme === "light";

  useEffect(() => {
    if (loaded || !sceneReady) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

    if (prefersReduced) {
      if (!completedRef.current) {
        completedRef.current = true;
        onFuseCompleteRef.current();
      }
      return;
    }

    const cardEl = cardRef.current;
    const canvas = canvasRef.current;
    if (!cardEl || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const isCompact = typeof window !== "undefined" && window.innerWidth < 640;
    const maxEmbers = isCompact ? 64 : 102;
    const maxFlakes = isCompact ? 42 : 72;
    const maxHaze = isCompact ? 12 : 20;

    // Pre-rendered offscreen sprite atlas (100% GPU-friendly blits)
    const hotCoreSprite = makeRadialSprite(32, [
      [0, "rgba(255, 253, 242, 1)"],
      [0.28, "rgba(248, 218, 152, 0.86)"],
      [0.62, "rgba(204, 156, 82, 0.3)"],
      [1, "rgba(168, 139, 101, 0)"],
    ]);
    const warmDustSprite = makeRadialSprite(24, [
      [0, "rgba(252, 234, 190, 0.96)"],
      [0.44, "rgba(214, 170, 98, 0.56)"],
      [1, "rgba(168, 139, 101, 0)"],
    ]);
    const starGlintSprite = makeStarGlintSprite(36);
    const hazeSprite = makeWispyHazeSprite(96, isLight);

    let raf = 0;
    let cw = cardEl.offsetWidth || 520;
    let ch = cardEl.offsetHeight || 120;
    let dpr = Math.min(window.devicePixelRatio || 1, isCompact ? 1.4 : 1.85);

    const resize = () => {
      cw = Math.max(240, cardEl.offsetWidth || 520);
      ch = Math.max(84, cardEl.offsetHeight || 120);
      dpr = Math.min(window.devicePixelRatio || 1, isCompact ? 1.4 : 1.85);
      const totalW = cw + PAD_X * 2;
      const totalH = ch + PAD_TOP + PAD_BOTTOM;
      canvas.width = Math.round(totalW * dpr);
      canvas.height = Math.round(totalH * dpr);
      canvas.style.width = `${totalW}px`;
      canvas.style.height = `${totalH}px`;
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(cardEl);

    const flakes: FlakeParticle[] = [];
    const embers: EmberParticle[] = [];
    const hazes: HazeParticle[] = [];

    const startTime = performance.now();
    // Subtract time already spent reading the quote while WebGL initialized so there is zero double-wait
    const alreadyReadSec = Math.max(0, (startTime - mountTimeRef.current) / 1000);
    const remainingReadSec = Math.max(0.18, MIN_MOUNT_READ_SEC - alreadyReadSec);
    let prevTime = startTime;
    let burnStateSet = false;
    const dir = isRtl ? 1 : -1;

    // Multi-frequency organic burning edge profile (no mechanical sine repetition)
    const jagOffset = (normY: number, t: number, amp: number, seed = 0) => {
      const y = normY;
      return (
        Math.sin(y * 11.3 + t * 3.1 + seed) * amp * 0.42 +
        Math.sin(y * 23.7 - t * 4.9 + seed * 1.9) * amp * 0.28 +
        Math.cos(y * 37.1 + t * 6.4 - seed * 0.7) * amp * 0.17 +
        Math.sin(y * 6.4 - t * 1.8 + seed * 2.5) * amp * 0.13
      );
    };

    const drawRoundedRectPath = (x: number, y: number, w: number, h: number, r: number) => {
      const rr = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + rr, y);
      ctx.lineTo(x + w - rr, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
      ctx.lineTo(x + w, y + h - rr);
      ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
      ctx.lineTo(x + rr, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
      ctx.lineTo(x, y + rr);
      ctx.quadraticCurveTo(x, y, x + rr, y);
      ctx.closePath();
    };

    const tick = (now: number) => {
      const dt = Math.min(0.045, Math.max(0.004, (now - prevTime) / 1000));
      prevTime = now;
      const elapsed = (now - startTime) / 1000;

      const burnT = Math.max(0, (elapsed - remainingReadSec) / BURN_SEC);
      if (burnT > 0.01 && !burnStateSet) {
        burnStateSet = true;
        setBurning(true);
      }

      // Smooth S-curve acceleration at ignition -> brisk gliding sweep
      const easedBurn =
        burnT <= 0 ? 0 : burnT < 0.14 ? (burnT * burnT) / 0.14 : Math.min(1.16, burnT);

      // Wake up Three.js to full 60fps right as the dissolve finishes (~220ms before curtain lifts)
      if (easedBurn >= 0.86 && !preWarmedRef.current) {
        preWarmedRef.current = true;
        onPreWarmRef.current();
      }

      const ignitionGlow = Math.min(1, Math.max(0, elapsed / Math.max(0.18, remainingReadSec)));
      const crackBandW = Math.min(76, cw * 0.17);
      const jagAmp = Math.min(10.5, cw * 0.019);
      const travelDist = cw + crackBandW * 1.15;
      const frontLocalX = isRtl ? easedBurn * travelDist : cw - easedBurn * travelDist;
      const backLocalX = frontLocalX - dir * crackBandW;

      if (barFillRef.current) {
        const barPct = Math.min(1, 0.25 + (elapsed / (remainingReadSec + BURN_SEC)) * 0.75);
        barFillRef.current.style.transform = `scaleX(${barPct.toFixed(3)})`;
      }

      // 1. Sync GPU-composited card inset clip-path just inside the molten front
      if (easedBurn <= 0.002) {
        cardEl.style.clipPath = "inset(0 0 0 0)";
        cardEl.style.opacity = "1";
      } else if ((isRtl && frontLocalX >= cw + jagAmp) || (!isRtl && frontLocalX <= -jagAmp)) {
        cardEl.style.clipPath = "inset(0 100% 0 0)";
        cardEl.style.opacity = "0";
      } else {
        if (isRtl) {
          const cutLeft = Math.max(0, Math.min(cw, frontLocalX - jagAmp * 0.4));
          cardEl.style.clipPath = `inset(0 0 0 ${cutLeft.toFixed(1)}px)`;
        } else {
          const cutRight = Math.max(0, Math.min(cw, cw - frontLocalX - jagAmp * 0.4));
          cardEl.style.clipPath = `inset(0 ${cutRight.toFixed(1)}px 0 0)`;
        }
        cardEl.style.opacity = "1";
      }

      // 2. Spawn layered VFX particles (stop spawning on exit tail so handoff to 3D is spotless)
      const allowSpawn = easedBurn < 0.96;
      const frontActive = allowSpawn && frontLocalX >= -10 && frontLocalX <= cw + 10;
      const backActive = allowSpawn && backLocalX >= -10 && backLocalX <= cw + 10;

      // Soft curling golden thermal haze
      if (
        allowSpawn &&
        (frontActive || ignitionGlow > 0.35) &&
        hazes.length < maxHaze &&
        Math.random() < 0.38
      ) {
        const clampedFront = Math.max(0, Math.min(cw, frontLocalX));
        hazes.push({
          x: PAD_X + clampedFront - dir * (10 + Math.random() * 26),
          y: PAD_TOP + (0.05 + Math.random() * 0.65) * ch,
          vx: -dir * (18 + Math.random() * 26),
          vy: -(28 + Math.random() * 34),
          radius: 20 + Math.random() * 20,
          grow: 24 + Math.random() * 22,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 0.7,
          life: 0,
          maxLife: 1.05 + Math.random() * 0.8,
          alpha: isLight ? 0.22 + Math.random() * 0.1 : 0.15 + Math.random() * 0.08,
        });
      }

      // 3-class Molten Gold Embers: Curved Shooting Filaments + Shimmering Gold Dust + Diamond Glints
      if ((frontActive || ignitionGlow > 0.18) && embers.length < maxEmbers) {
        const spawnCount = frontActive ? (isCompact ? 3 : 5) : 1;
        const clampedFront = Math.max(0, Math.min(cw, frontLocalX));
        for (let i = 0; i < spawnCount; i++) {
          const ny = Math.random();
          const sx =
            PAD_X + clampedFront + jagOffset(ny, elapsed, jagAmp) + (Math.random() - 0.5) * 7;
          const sy = PAD_TOP + ny * ch;
          const roll = Math.random();
          const kind: EmberParticle["kind"] =
            roll < 0.34 ? "filament" : roll < 0.84 ? "dust" : "glint";

          const speedMul = kind === "filament" ? 1.45 : kind === "glint" ? 0.82 : 1.0;
          embers.push({
            x: sx,
            y: sy,
            px1: sx,
            py1: sy,
            px2: sx,
            py2: sy,
            vx: (-dir * (20 + Math.random() * 68) + (Math.random() - 0.5) * 28) * speedMul,
            vy: -(30 + Math.random() * 88) * speedMul,
            size:
              kind === "filament"
                ? 1.8 + Math.random() * 1.9
                : kind === "glint"
                  ? 3.0 + Math.random() * 2.6
                  : 1.1 + Math.random() * 1.8,
            life: 0,
            maxLife:
              kind === "filament"
                ? 0.45 + Math.random() * 0.55
                : kind === "glint"
                  ? 0.65 + Math.random() * 0.7
                  : 0.7 + Math.random() * 0.95,
            phase: Math.random() * Math.PI * 2,
            freq: 5.5 + Math.random() * 6.5,
            kind,
          });
        }
      }

      // 3D-Tumbling Charred Bronze & Gleaming Gold-Leaf Flakes breaking off the fractured trailing edge
      if (backActive && easedBurn > 0.04 && flakes.length < maxFlakes) {
        const clampedBack = Math.max(0, Math.min(cw, backLocalX));
        const spawnFlakes = isCompact ? 2 : 3;
        for (let i = 0; i < spawnFlakes; i++) {
          const ny = Math.random();
          flakes.push({
            x: PAD_X + clampedBack + jagOffset(ny, elapsed, jagAmp * 1.2, 2.4),
            y: PAD_TOP + ny * ch,
            vx: -dir * (24 + Math.random() * 72) + (Math.random() - 0.5) * 18,
            vy: (Math.random() - 0.62) * 52,
            size: 2.1 + Math.random() * 3.8,
            rot: Math.random() * Math.PI * 2,
            vrot: (Math.random() - 0.5) * 7.5,
            tumble: Math.random() * Math.PI * 2,
            vtumble: (Math.random() > 0.5 ? 1 : -1) * (4.5 + Math.random() * 6.5),
            life: 0,
            maxLife: 0.75 + Math.random() * 0.95,
            goldBias: Math.random(),
            verts: makeFlakeVerts(),
          });
        }
      }

      // 3. Paint Canvas Layers
      ctx.save();
      ctx.scale(dpr, dpr);
      const totalW = cw + PAD_X * 2;
      const totalH = ch + PAD_TOP + PAD_BOTTOM;
      ctx.clearRect(0, 0, totalW, totalH);

      // LAYER A: Silky curling golden-bronze thermal haze plume
      for (let i = hazes.length - 1; i >= 0; i--) {
        const h = hazes[i];
        if (!h) continue;
        h.life += dt;
        if (h.life >= h.maxLife) {
          hazes.splice(i, 1);
          continue;
        }
        const t = h.life / h.maxLife;
        h.x += (h.vx + Math.sin(h.life * 3.2 + h.rot) * 14) * dt;
        h.y += h.vy * dt;
        h.radius += h.grow * dt;
        h.rot += h.vrot * dt;

        ctx.save();
        ctx.globalAlpha = Math.sin(t * Math.PI) * (1 - t * 0.25) * h.alpha;
        ctx.translate(h.x, h.y);
        ctx.rotate(h.rot);
        const d = h.radius * 2;
        ctx.drawImage(hazeSprite, -h.radius, -h.radius, d, d);
        ctx.restore();
      }
      ctx.globalAlpha = 1;

      // LAYER B: Plaque-Clipped Heat Scorch + Glowing Kintsugi Fractured Char Band
      if (easedBurn > 0.003 && ((isRtl && backLocalX < cw + 10) || (!isRtl && backLocalX > -10))) {
        ctx.save();
        drawRoundedRectPath(PAD_X, PAD_TOP, cw, ch, 14);
        ctx.clip();

        // B1. Subtle heat-bleed scorch & warm golden sheen slightly AHEAD of the jagged seam
        // Physically unifies the intact HTML text with the approaching molten gold front!
        const bleedW = 28;
        const bleedStartX = PAD_X + frontLocalX - dir * 4;
        const bleedEndX = PAD_X + frontLocalX + dir * bleedW;
        const bleedGrad = ctx.createLinearGradient(bleedStartX, 0, bleedEndX, 0);
        bleedGrad.addColorStop(0, "rgba(22, 17, 12, 0.72)");
        bleedGrad.addColorStop(0.35, "rgba(186, 140, 74, 0.22)");
        bleedGrad.addColorStop(1, "rgba(186, 140, 74, 0)");
        ctx.fillStyle = bleedGrad;
        const bx = Math.min(bleedStartX, bleedEndX);
        ctx.fillRect(bx, PAD_TOP, Math.abs(bleedEndX - bleedStartX), ch);

        // B2. Trailing jagged kintsugi char band (between frontLocalX and backLocalX)
        ctx.beginPath();
        const bandSteps = 18;
        for (let i = 0; i <= bandSteps; i++) {
          const ny = i / bandSteps;
          const x = PAD_X + frontLocalX + jagOffset(ny, elapsed, jagAmp);
          const y = PAD_TOP + ny * ch;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        for (let i = bandSteps; i >= 0; i--) {
          const ny = i / bandSteps;
          const x = PAD_X + backLocalX + jagOffset(ny, elapsed, jagAmp * 1.45, 2.4);
          const y = PAD_TOP + ny * ch;
          ctx.lineTo(x, y);
        }
        ctx.closePath();

        // Deep obsidian-bronze char body fading softly at the crumbling back edge
        const bandGrad = ctx.createLinearGradient(PAD_X + frontLocalX, 0, PAD_X + backLocalX, 0);
        bandGrad.addColorStop(0, "rgba(32, 24, 16, 0.99)");
        bandGrad.addColorStop(0.45, "rgba(21, 18, 15, 0.96)");
        bandGrad.addColorStop(0.84, "rgba(17, 15, 13, 0.78)");
        bandGrad.addColorStop(1, "rgba(17, 15, 13, 0.35)");
        ctx.fillStyle = bandGrad;
        ctx.fill();

        // Clip inside the jagged char band and paint world-locked incandescent gold veins
        ctx.clip();
        ctx.lineCap = "round";
        const minNormX = Math.min(frontLocalX, backLocalX) / cw - 0.05;
        const maxNormX = Math.max(frontLocalX, backLocalX) / cw + 0.05;

        for (let i = 0; i < CRACK_NETWORK.length; i++) {
          const seg = CRACK_NETWORK[i];
          if (!seg) continue;
          if (seg.x1 < minNormX && seg.x2 < minNormX) continue;
          if (seg.x1 > maxNormX && seg.x2 > maxNormX) continue;

          const sx1 = PAD_X + seg.x1 * cw;
          const sy1 = PAD_TOP + seg.y1 * ch;
          const sx2 = PAD_X + seg.x2 * cw;
          const sy2 = PAD_TOP + seg.y2 * ch;
          const midLocalX = (seg.x1 + seg.x2) * 0.5 * cw;
          const distNorm = Math.abs(frontLocalX - midLocalX) / (crackBandW * 1.04);
          const heat = Math.max(0, 1 - distNorm);
          if (heat <= 0.03) continue;

          // Subtle shimmering heat pulse inside molten veins
          const pulse = 0.86 + 0.14 * Math.sin(elapsed * 8.5 + i * 1.3);
          const hVal = heat * pulse;

          // Outer molten gold bloom
          ctx.strokeStyle = `rgba(218, 168, 86, ${(hVal * (seg.primary ? 0.62 : 0.38)).toFixed(2)})`;
          ctx.lineWidth = seg.weight * (1.75 + hVal * 1.45);
          ctx.beginPath();
          ctx.moveTo(sx1, sy1);
          ctx.lineTo(sx2, sy2);
          ctx.stroke();

          // White-gold liquid core
          if (seg.primary || heat > 0.38) {
            ctx.strokeStyle = `rgba(255, 246, 218, ${(hVal * hVal * 0.94).toFixed(2)})`;
            ctx.lineWidth = Math.max(0.5, seg.weight * 0.68);
            ctx.beginPath();
            ctx.moveTo(sx1, sy1);
            ctx.lineTo(sx2, sy2);
            ctx.stroke();
          }
        }
        ctx.restore();
      }

      // LAYER C: Incandescent Molten Gold Seam & Volumetric Corona (refined — no cartoon teardrops!)
      if ((frontActive || (easedBurn <= 0.01 && ignitionGlow > 0.02)) && elapsed > 0.22) {
        const clampedFront = Math.max(0, Math.min(cw, frontLocalX));
        const edgeFade =
          frontLocalX < 0
            ? Math.max(0, 1 + frontLocalX / 12)
            : frontLocalX > cw
              ? Math.max(0, 1 - (frontLocalX - cw) / 12)
              : 1;
        const seamPower = (easedBurn <= 0.01 ? ignitionGlow * 0.85 : 1) * edgeFade;

        if (seamPower > 0.02) {
          ctx.save();
          ctx.globalCompositeOperation = "lighter";

          // C1. Soft vertical champagne-gold light column radiating around the melting edge
          ctx.globalAlpha = 0.44 * seamPower;
          ctx.drawImage(hotCoreSprite, PAD_X + clampedFront - 64, PAD_TOP - 30, 128, ch + 60);

          // C2. Organic hot gold plasma pockets clustered closely along the active seam
          const nodeCount = isCompact ? 6 : 9;
          for (let n = 0; n < nodeCount; n++) {
            const ny = (n + 0.5) / nodeCount;
            const flutter = 0.72 + 0.28 * Math.sin(elapsed * (9.5 + n * 1.4) + n * 2.3);
            const nx = PAD_X + clampedFront + jagOffset(ny, elapsed, jagAmp) - dir * 1.5;
            const nyPos = PAD_TOP + ny * ch + Math.sin(elapsed * 6 + n) * 2.5;
            const rx = (14 + (n % 3) * 5) * flutter * seamPower;
            const ry = (18 + (n % 2) * 8) * flutter * seamPower;
            ctx.globalAlpha = 0.52 * flutter * seamPower;
            ctx.drawImage(hotCoreSprite, nx - rx, nyPos - ry * 1.25, rx * 2, ry * 2.2);
          }

          // C3. Delicate upward golden light crest rising softly off the top edge of the seam
          const topX = PAD_X + clampedFront + jagOffset(0.05, elapsed, jagAmp);
          const crestSway = Math.sin(elapsed * 6.8) * 5 - dir * 6;
          const crestH = (26 + Math.sin(elapsed * 9.2) * 8) * seamPower;
          const crestGrad = ctx.createLinearGradient(
            topX,
            PAD_TOP + 10,
            topX + crestSway,
            PAD_TOP - crestH,
          );
          crestGrad.addColorStop(0, `rgba(255, 250, 234, ${(0.72 * seamPower).toFixed(2)})`);
          crestGrad.addColorStop(0.42, `rgba(232, 192, 118, ${(0.44 * seamPower).toFixed(2)})`);
          crestGrad.addColorStop(1, "rgba(182, 138, 72, 0)");
          ctx.globalAlpha = 1;
          ctx.fillStyle = crestGrad;
          ctx.beginPath();
          ctx.moveTo(topX - 6, PAD_TOP + 10);
          ctx.quadraticCurveTo(
            topX - 7 + crestSway * 0.45,
            PAD_TOP - crestH * 0.48,
            topX + crestSway,
            PAD_TOP - crestH,
          );
          ctx.quadraticCurveTo(
            topX + 7 + crestSway * 0.45,
            PAD_TOP - crestH * 0.45,
            topX + 6,
            PAD_TOP + 10,
          );
          ctx.closePath();
          ctx.fill();

          // C4. Triple-pass molten gold edge filament (amber halo -> 24k gold -> incandescent white-gold)
          const seamSteps = 18;
          ctx.beginPath();
          for (let i = 0; i <= seamSteps; i++) {
            const ny = i / seamSteps;
            const x = PAD_X + clampedFront + jagOffset(ny, elapsed, jagAmp);
            const y = PAD_TOP + ny * ch;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.lineCap = "round";
          ctx.lineJoin = "round";

          ctx.strokeStyle = `rgba(196, 146, 72, ${(0.45 * seamPower).toFixed(2)})`;
          ctx.lineWidth = 10;
          ctx.stroke();

          ctx.strokeStyle = `rgba(242, 204, 126, ${(0.82 * seamPower).toFixed(2)})`;
          ctx.lineWidth = 4.2;
          ctx.stroke();

          ctx.strokeStyle = `rgba(255, 252, 240, ${(0.98 * seamPower).toFixed(2)})`;
          ctx.lineWidth = 1.65;
          ctx.stroke();

          ctx.restore();
        }
      }

      // LAYER D: 3D-Tumbling Charred Bronze & Gold-Leaf Flakes (with cooling incandescent rim)
      for (let i = flakes.length - 1; i >= 0; i--) {
        const f = flakes[i];
        if (!f) continue;
        f.life += dt;
        if (f.life >= f.maxLife) {
          flakes.splice(i, 1);
          continue;
        }
        const t = f.life / f.maxLife;
        const curl = Math.sin(f.life * 6.2 + f.tumble) * 18;
        f.vx *= 1 - dt * 1.15;
        f.vy += (8 + curl * 0.35) * dt;
        f.x += (f.vx + curl * 0.5) * dt;
        f.y += f.vy * dt;
        f.rot += f.vrot * dt;
        f.tumble += f.vtumble * dt;

        const alpha = (1 - t * t) * 0.94;
        const faceCos = Math.cos(f.tumble);
        const foreshorten = 0.22 + 0.78 * Math.abs(faceCos);
        const isGoldFace = f.goldBias > 0.42 || faceCos > 0.35;
        const specular = Math.pow(Math.abs(faceCos), 3);

        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.rotate(f.rot);
        ctx.scale(1, foreshorten);

        ctx.beginPath();
        for (let s = 0; s < f.verts.length; s++) {
          const v = f.verts[s];
          if (!v) continue;
          const vx = Math.cos(v.a) * f.size * v.r;
          const vy = Math.sin(v.a) * f.size * v.r;
          if (s === 0) ctx.moveTo(vx, vy);
          else ctx.lineTo(vx, vy);
        }
        ctx.closePath();

        if (isGoldFace) {
          const r = Math.min(255, Math.round(202 + specular * 53));
          const g = Math.min(252, Math.round(162 + specular * 76));
          const b = Math.min(230, Math.round(98 + specular * 102));
          ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(2)})`;
        } else {
          ctx.fillStyle = isLight
            ? `rgba(42, 34, 26, ${alpha.toFixed(2)})`
            : `rgba(58, 48, 36, ${alpha.toFixed(2)})`;
        }
        ctx.fill();

        // Cooling molten-gold rim right after the flake breaks away from the char band
        if (t < 0.34) {
          const rimHeat = (1 - t / 0.34) * 0.85;
          ctx.strokeStyle = `rgba(255, 232, 174, ${rimHeat.toFixed(2)})`;
          ctx.lineWidth = 0.85;
          ctx.stroke();
        }
        ctx.restore();
      }

      // LAYER E: 3-Class Luxury Molten Gold Particles (Curved Filaments + Stardust + Diamond Glints)
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (let i = embers.length - 1; i >= 0; i--) {
        const e = embers[i];
        if (!e) continue;
        e.life += dt;
        if (e.life >= e.maxLife) {
          embers.splice(i, 1);
          continue;
        }
        const t = e.life / e.maxLife;
        // Shift 3-point curved trail history (zero array allocations)
        e.px2 = e.px1;
        e.py2 = e.py1;
        e.px1 = e.x;
        e.py1 = e.y;

        // Organic thermal swirl + gentle buoyant lift
        const swirl = Math.sin(e.life * e.freq + e.phase);
        e.vx += swirl * (e.kind === "filament" ? 42 : 28) * dt;
        e.vx *= 1 - dt * (e.kind === "filament" ? 0.95 : 0.72);
        e.vy -= 14 * dt; // warm upward thermal draft
        e.vy *= 1 - dt * 0.42;
        e.x += e.vx * dt;
        e.y += e.vy * dt;

        const twinkle = 0.62 + 0.38 * Math.sin(e.life * 20 + e.phase);
        const fade = Math.sin(Math.min(1, t * 4.5) * (Math.PI / 2)) * (1 - t);
        const alpha = Math.max(0, fade * twinkle);
        const rad = e.size * (1 - t * 0.45);

        if (e.kind === "filament") {
          // Smooth curved molten gold comet arc
          ctx.globalAlpha = alpha * 0.78;
          ctx.strokeStyle = "#f7dda0";
          ctx.lineWidth = Math.max(0.7, rad * 0.55);
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(e.px2, e.py2);
          ctx.quadraticCurveTo(e.px1, e.py1, e.x, e.y);
          ctx.stroke();

          ctx.globalAlpha = alpha;
          const d = rad * 4.2;
          ctx.drawImage(hotCoreSprite, e.x - d * 0.5, e.y - d * 0.5, d, d);
        } else if (e.kind === "glint") {
          // 4-point luxury champagne-gold star glint
          ctx.globalAlpha = alpha;
          const d = rad * 4.8 * (0.7 + 0.45 * twinkle);
          ctx.drawImage(starGlintSprite, e.x - d * 0.5, e.y - d * 0.5, d, d);
        } else {
          // Fine rising champagne gold dust mote
          ctx.globalAlpha = alpha * 0.9;
          const d = rad * 3.8;
          ctx.drawImage(warmDustSprite, e.x - d * 0.5, e.y - d * 0.5, d, d);
        }
      }
      ctx.restore();

      ctx.restore();

      if (easedBurn >= 1.1 && !completedRef.current) {
        completedRef.current = true;
        onFuseCompleteRef.current();
        return;
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [loaded, sceneReady, isRtl, isLight]);

  const quoteLead =
    lang === "ar"
      ? "بعض المواقع لا تدخلها لتتصفّحها، بل لتعيش تجربة من الدهشة والانبهار..."
      : "Some websites aren’t meant to be browsed, but lived in pure wonder...";

  const quoteClimax =
    lang === "ar"
      ? "حيث يتحوّل الكود إلى فن، والتصميم إلى تجربة لا تُنسى."
      : "Where code turns into art, and design into an unforgettable experience.";

  const loadingStatusLabel =
    lang === "ar"
      ? sceneReady
        ? "القاعة جاهزة — اضغط في أي مكان للدخول فوراً"
        : "جارٍ تجهيز القاعة ثلاثية الأبعاد والإضاءة المعمارية..."
      : sceneReady
        ? "Studio ready — click anywhere to enter immediately"
        : "Preparing the 3D architectural studio and lighting...";

  return (
    <div
      className={[
        "mu-load",
        loaded ? "mu-loaded" : "",
        burning ? "mu-load-burning" : "",
        sceneReady && !loaded ? "mu-load-can-skip" : "",
      ]
        .filter(Boolean)
        .join(" ")}
      role="status"
      aria-live="polite"
      aria-hidden={loaded}
      onClick={onSkip}
    >
      <div className="mu-load-inner">
        <div className="mu-load-emblem" aria-hidden="true">
          <span className="mu-load-halo" />
          <span className="mu-load-ring mu-load-ring-outer" />
          <span className="mu-load-ring mu-load-ring-inner" />
          <span className="mu-load-mark">{monogram}</span>
        </div>

        <div className="mu-load-copy">
          <p className="mu-load-brand" dir="ltr">
            {brandName}
          </p>
          <p className="mu-load-sub">{brandSubtitle}</p>
        </div>

        <div className="mu-fuse-stage">
          <div ref={cardRef} className="mu-fuse-card">
            <p className="mu-fuse-lead">{quoteLead}</p>
            <p className="mu-fuse-climax">
              <span>{quoteClimax}</span>{" "}
              <span className="mu-fuse-spark" aria-hidden="true">
                ✨
              </span>
            </p>
          </div>
          <canvas ref={canvasRef} className="mu-fuse-canvas" aria-hidden="true" />
        </div>

        <div className="mu-load-bar" aria-hidden="true">
          <span ref={barFillRef} className="mu-load-bar-fill" />
        </div>
        <p className={sceneReady ? "mu-load-status mu-load-status-ready" : "mu-load-status"}>
          {loadingStatusLabel}
        </p>
      </div>
    </div>
  );
}
