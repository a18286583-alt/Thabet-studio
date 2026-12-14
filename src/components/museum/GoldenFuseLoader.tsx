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
  onFuseComplete: () => void;
  onSkip: () => void;
}

interface CrackSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  weight: number;
}

interface FlakeParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vrot: number;
  life: number;
  maxLife: number;
  isGold: boolean;
  sides: number;
  aspect: number;
}

interface EmberParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  phase: number;
  bright: boolean;
}

interface MistParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  grow: number;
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

// World-locked kintsugi fracture network spanning the plaque (normalized 0..1)
function generateCrackNetwork(cols = 24, rows = 7): CrackSegment[] {
  const rand = mulberry32(42917);
  const pts: { x: number; y: number }[][] = [];
  for (let r = 0; r <= rows; r++) {
    const rowPts: { x: number; y: number }[] = [];
    for (let c = 0; c <= cols; c++) {
      const jx = c === 0 || c === cols ? 0 : (rand() - 0.5) * (0.7 / cols);
      const jy = r === 0 || r === rows ? 0 : (rand() - 0.5) * (0.7 / rows);
      rowPts.push({ x: c / cols + jx, y: r / rows + jy });
    }
    pts.push(rowPts);
  }

  const segs: CrackSegment[] = [];
  for (let r = 0; r <= rows; r++) {
    for (let c = 0; c <= cols; c++) {
      const p = pts[r]?.[c];
      if (!p) continue;
      const right = pts[r]?.[c + 1];
      const down = pts[r + 1]?.[c];
      const diag = pts[r + 1]?.[c + 1];
      if (right && rand() > 0.14) {
        segs.push({ x1: p.x, y1: p.y, x2: right.x, y2: right.y, weight: 0.65 + rand() * 0.85 });
      }
      if (down && rand() > 0.16) {
        segs.push({ x1: p.x, y1: p.y, x2: down.x, y2: down.y, weight: 0.6 + rand() * 0.8 });
      }
      if (diag && rand() > 0.6) {
        segs.push({ x1: p.x, y1: p.y, x2: diag.x, y2: diag.y, weight: 0.5 + rand() * 0.55 });
      }
    }
  }
  return segs;
}

// Pre-rendered offscreen radial sprite so drawing dozens of particles uses fast GPU drawImage blits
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

const CRACK_NETWORK = generateCrackNetwork();

const PAD_X = 110;
const PAD_TOP = 128;
const PAD_BOTTOM = 90;

// Choreographed timing:
// 1. Calm quote reading beat while WebGL finishes Frame 1 (min 1.15s total before ignition)
// 2. Smooth 2.45s molten-gold fuse dissolve once GPU is 100% free
const READ_BEAT_SEC = 0.9;
const BURN_SEC = 2.45;

export function GoldenFuseLoader({
  lang,
  theme,
  brandName,
  brandSubtitle,
  monogram,
  loaded,
  sceneReady,
  onFuseComplete,
  onSkip,
}: GoldenFuseLoaderProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const barFillRef = useRef<HTMLSpanElement>(null);
  const completedRef = useRef(false);
  const onFuseCompleteRef = useRef(onFuseComplete);
  onFuseCompleteRef.current = onFuseComplete;

  // Phase controls CSS calm-down so top orbital emblem yields visual focus when the molten fuse ignites
  const [burning, setBurning] = useState(false);

  const isRtl = lang === "ar";
  const isLight = theme === "light";

  // Start the 2D particle fuse ONLY AFTER Three.js has finished Frame 1 & paused its 3D loop!
  // Zero GPU/main-thread contention = silky 60fps on both desktop and mobile.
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
    const maxEmbers = isCompact ? 68 : 115;
    const maxFlakes = isCompact ? 62 : 105;
    const maxMists = isCompact ? 18 : 28;

    // Pre-rendered offscreen stamps (eliminates 100+ per-frame createRadialGradient allocations)
    const brightSparkSprite = makeRadialSprite(32, [
      [0, "rgba(255, 252, 236, 1)"],
      [0.35, "rgba(244, 208, 134, 0.82)"],
      [0.72, "rgba(196, 148, 78, 0.28)"],
      [1, "rgba(168, 139, 101, 0)"],
    ]);
    const warmSparkSprite = makeRadialSprite(32, [
      [0, "rgba(250, 230, 180, 0.95)"],
      [0.45, "rgba(202, 158, 92, 0.58)"],
      [1, "rgba(168, 139, 101, 0)"],
    ]);
    const mistSprite = makeRadialSprite(
      64,
      isLight
        ? [
            [0, "rgba(116, 95, 68, 0.9)"],
            [0.52, "rgba(168, 139, 101, 0.4)"],
            [1, "rgba(168, 139, 101, 0)"],
          ]
        : [
            [0, "rgba(204, 168, 112, 0.82)"],
            [0.5, "rgba(122, 98, 66, 0.36)"],
            [1, "rgba(42, 36, 30, 0)"],
          ],
    );

    let raf = 0;
    let cw = cardEl.offsetWidth || 520;
    let ch = cardEl.offsetHeight || 120;
    let dpr = Math.min(window.devicePixelRatio || 1, isCompact ? 1.35 : 1.75);

    const resize = () => {
      cw = Math.max(240, cardEl.offsetWidth || 520);
      ch = Math.max(84, cardEl.offsetHeight || 120);
      dpr = Math.min(window.devicePixelRatio || 1, isCompact ? 1.35 : 1.75);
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
    const mists: MistParticle[] = [];

    const startTime = performance.now();
    let prevTime = startTime;
    let burnStateSet = false;
    const dir = isRtl ? 1 : -1;

    const jagOffset = (normY: number, t: number, amp: number, phaseShift = 0) =>
      Math.sin(normY * 14.5 + t * 4.2 + phaseShift) * amp * 0.46 +
      Math.sin(normY * 28.0 - t * 5.8 + phaseShift * 1.7) * amp * 0.31 +
      Math.cos(normY * 9.0 + t * 2.6 - phaseShift) * amp * 0.23;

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

      const burnT = Math.max(0, (elapsed - READ_BEAT_SEC) / BURN_SEC);
      if (burnT > 0.01 && !burnStateSet) {
        burnStateSet = true;
        setBurning(true);
      }

      // Smooth cubic ease-in at ignition, then silky constant glide across the plaque
      const easedBurn =
        burnT <= 0 ? 0 : burnT < 0.14 ? (burnT * burnT) / 0.14 : Math.min(1.2, burnT);

      const ignitionGlow = Math.min(1, Math.max(0, (elapsed - 0.3) / 0.6));
      const crackBandW = Math.min(72, cw * 0.16);
      const jagAmp = Math.min(11, cw * 0.02);
      const travelDist = cw + crackBandW * 1.16;
      const frontLocalX = isRtl ? easedBurn * travelDist : cw - easedBurn * travelDist;
      const backLocalX = frontLocalX - dir * crackBandW;

      if (barFillRef.current) {
        const barPct = Math.min(1, 0.22 + (elapsed / (READ_BEAT_SEC + BURN_SEC)) * 0.78);
        barFillRef.current.style.transform = `scaleX(${barPct.toFixed(3)})`;
      }

      // 1. GPU-composited rectangular inset clip-path on the HTML card (zero polygon text repaints!)
      // Positioned right under the center of the jagged canvas seam so the glowing molten seam masks it seamlessly.
      if (easedBurn <= 0.002) {
        cardEl.style.clipPath = "inset(0 0 0 0)";
        cardEl.style.opacity = "1";
      } else if ((isRtl && frontLocalX >= cw + 8) || (!isRtl && frontLocalX <= -8)) {
        cardEl.style.clipPath = "inset(0 100% 0 0)";
        cardEl.style.opacity = "0";
      } else {
        if (isRtl) {
          const cutLeft = Math.max(0, Math.min(cw, frontLocalX - jagAmp * 0.25));
          cardEl.style.clipPath = `inset(0 0 0 ${cutLeft.toFixed(1)}px)`;
        } else {
          const cutRight = Math.max(0, Math.min(cw, cw - frontLocalX - jagAmp * 0.25));
          cardEl.style.clipPath = `inset(0 ${cutRight.toFixed(1)}px 0 0)`;
        }
        cardEl.style.opacity = "1";
      }

      // 2. Spawn particles
      const frontActive = frontLocalX >= -12 && frontLocalX <= cw + 12;
      const backActive = backLocalX >= -10 && backLocalX <= cw + 10;

      if ((frontActive || ignitionGlow > 0.3) && mists.length < maxMists && Math.random() < 0.44) {
        const clampedFront = Math.max(0, Math.min(cw, frontLocalX));
        mists.push({
          x: PAD_X + clampedFront - dir * (6 + Math.random() * 20),
          y: PAD_TOP + Math.random() * ch * 0.7,
          vx: -dir * (16 + Math.random() * 24),
          vy: -(24 + Math.random() * 28),
          radius: 16 + Math.random() * 16,
          grow: 20 + Math.random() * 20,
          life: 0,
          maxLife: 1.0 + Math.random() * 0.75,
          alpha: isLight ? 0.16 + Math.random() * 0.08 : 0.12 + Math.random() * 0.06,
        });
      }

      if ((frontActive || ignitionGlow > 0.2) && embers.length < maxEmbers) {
        const spawnCount = frontActive ? (isCompact ? 2 : 3) : 1;
        const clampedFront = Math.max(0, Math.min(cw, frontLocalX));
        for (let i = 0; i < spawnCount; i++) {
          const ny = Math.random();
          const sx =
            PAD_X + clampedFront + jagOffset(ny, elapsed, jagAmp) + (Math.random() - 0.5) * 8;
          const sy = PAD_TOP + ny * ch;
          embers.push({
            x: sx,
            y: sy,
            vx: -dir * (18 + Math.random() * 54) + (Math.random() - 0.5) * 22,
            vy: -(26 + Math.random() * 72),
            size: 2.2 + Math.random() * 3.2,
            life: 0,
            maxLife: 0.5 + Math.random() * 0.85,
            phase: Math.random() * Math.PI * 2,
            bright: Math.random() > 0.38,
          });
        }
      }

      if (backActive && easedBurn > 0.04 && flakes.length < maxFlakes) {
        const clampedBack = Math.max(0, Math.min(cw, backLocalX));
        const spawnFlakes = isCompact ? 2 : 3;
        for (let i = 0; i < spawnFlakes; i++) {
          const ny = Math.random();
          flakes.push({
            x: PAD_X + clampedBack + jagOffset(ny, elapsed, jagAmp * 1.15, 2.2),
            y: PAD_TOP + ny * ch,
            vx: -dir * (24 + Math.random() * 62) + (Math.random() - 0.5) * 14,
            vy: (Math.random() - 0.55) * 40,
            size: 2.0 + Math.random() * 3.5,
            rot: Math.random() * Math.PI * 2,
            vrot: (Math.random() - 0.5) * 8.5,
            life: 0,
            maxLife: 0.65 + Math.random() * 0.85,
            isGold: Math.random() > 0.46,
            sides: Math.random() > 0.5 ? 4 : 3,
            aspect: 0.55 + Math.random() * 0.6,
          });
        }
      }

      // 3. Draw layers
      ctx.save();
      ctx.scale(dpr, dpr);
      const totalW = cw + PAD_X * 2;
      const totalH = ch + PAD_TOP + PAD_BOTTOM;
      ctx.clearRect(0, 0, totalW, totalH);

      // LAYER A: Soft golden-bronze atmospheric mist (fast drawImage blits)
      for (let i = mists.length - 1; i >= 0; i--) {
        const m = mists[i];
        if (!m) continue;
        m.life += dt;
        if (m.life >= m.maxLife) {
          mists.splice(i, 1);
          continue;
        }
        const t = m.life / m.maxLife;
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        m.radius += m.grow * dt;
        ctx.globalAlpha = Math.sin(t * Math.PI) * m.alpha;
        const d = m.radius * 2;
        ctx.drawImage(mistSprite, m.x - m.radius, m.y - m.radius, d, d);
      }
      ctx.globalAlpha = 1;

      // LAYER B: Cracked Kintsugi Gold-Veined Band clipped to plaque bounds
      if (easedBurn > 0.004 && ((isRtl && backLocalX < cw + 8) || (!isRtl && backLocalX > -8))) {
        ctx.save();
        drawRoundedRectPath(PAD_X, PAD_TOP, cw, ch, 14);
        ctx.clip();

        ctx.beginPath();
        const bandSteps = 14;
        for (let i = 0; i <= bandSteps; i++) {
          const ny = i / bandSteps;
          const x = PAD_X + frontLocalX + jagOffset(ny, elapsed, jagAmp);
          const y = PAD_TOP + ny * ch;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        for (let i = bandSteps; i >= 0; i--) {
          const ny = i / bandSteps;
          const x = PAD_X + backLocalX + jagOffset(ny, elapsed, jagAmp * 1.3, 2.2);
          const y = PAD_TOP + ny * ch;
          ctx.lineTo(x, y);
        }
        ctx.closePath();

        const bandGrad = ctx.createLinearGradient(PAD_X + frontLocalX, 0, PAD_X + backLocalX, 0);
        bandGrad.addColorStop(0, "rgba(38, 30, 21, 0.99)");
        bandGrad.addColorStop(0.58, "rgba(22, 20, 18, 0.95)");
        bandGrad.addColorStop(1, "rgba(18, 17, 16, 0.86)");
        ctx.fillStyle = bandGrad;
        ctx.fill();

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
          const heat = Math.max(0, 1 - Math.abs(frontLocalX - midLocalX) / (crackBandW * 1.05));
          if (heat <= 0.03) continue;

          ctx.strokeStyle = `rgba(218, 174, 98, ${(heat * 0.55).toFixed(2)})`;
          ctx.lineWidth = seg.weight * (1.6 + heat * 1.3);
          ctx.beginPath();
          ctx.moveTo(sx1, sy1);
          ctx.lineTo(sx2, sy2);
          ctx.stroke();

          ctx.strokeStyle = `rgba(255, 243, 210, ${(heat * heat * 0.9).toFixed(2)})`;
          ctx.lineWidth = Math.max(0.55, seg.weight * 0.7);
          ctx.beginPath();
          ctx.moveTo(sx1, sy1);
          ctx.lineTo(sx2, sy2);
          ctx.stroke();
        }
        ctx.restore();
      }

      // LAYER C: Molten Gold Plasma Corona & Glowing Jagged Seam
      if ((frontActive || (easedBurn <= 0.01 && ignitionGlow > 0.02)) && elapsed > 0.25) {
        const clampedFront = Math.max(0, Math.min(cw, frontLocalX));
        const edgeFade =
          frontLocalX < 0
            ? Math.max(0, 1 + frontLocalX / 14)
            : frontLocalX > cw
              ? Math.max(0, 1 - (frontLocalX - cw) / 14)
              : 1;
        const seamIntensity = (easedBurn <= 0.01 ? ignitionGlow * 0.85 : 1) * edgeFade;

        if (seamIntensity > 0.02) {
          ctx.save();
          ctx.globalCompositeOperation = "lighter";

          // Ambient golden aura using pre-rendered bright spark sprite stretched vertically
          ctx.globalAlpha = 0.5 * seamIntensity;
          ctx.drawImage(brightSparkSprite, PAD_X + clampedFront - 56, PAD_TOP - 28, 112, ch + 56);
          ctx.globalAlpha = 1;

          // Sculpted rising liquid-gold plasma wisps
          const wispCount = isCompact ? 4 : 5;
          for (let w = 0; w < wispCount; w++) {
            const phase = elapsed * (5.0 + w * 1.05) + w * 2.1;
            const wHeight = (24 + Math.sin(phase) * 12 + w * 4.5) * seamIntensity;
            const wWidth = 8.5 + (w % 3) * 4;
            const sway = Math.sin(phase * 0.85) * 6.5 - dir * 4.5;
            const baseY = PAD_TOP + (w / Math.max(1, wispCount - 1)) * ch * 0.66 + 6;
            const baseX =
              PAD_X + clampedFront + jagOffset(w / wispCount, elapsed, jagAmp) - dir * (w % 2) * 3;

            const wGrad = ctx.createLinearGradient(
              baseX,
              baseY + 12,
              baseX + sway,
              baseY - wHeight,
            );
            wGrad.addColorStop(0, `rgba(255, 250, 232, ${(0.82 * seamIntensity).toFixed(2)})`);
            wGrad.addColorStop(0.4, `rgba(235, 196, 122, ${(0.62 * seamIntensity).toFixed(2)})`);
            wGrad.addColorStop(0.76, `rgba(176, 134, 72, ${(0.25 * seamIntensity).toFixed(2)})`);
            wGrad.addColorStop(1, "rgba(168, 139, 101, 0)");

            ctx.fillStyle = wGrad;
            ctx.beginPath();
            ctx.moveTo(baseX - wWidth * 0.5, baseY + 12);
            ctx.quadraticCurveTo(
              baseX - wWidth * 0.62 + sway * 0.4,
              baseY - wHeight * 0.45,
              baseX + sway,
              baseY - wHeight,
            );
            ctx.quadraticCurveTo(
              baseX + wWidth * 0.62 + sway * 0.4,
              baseY - wHeight * 0.42,
              baseX + wWidth * 0.5,
              baseY + 12,
            );
            ctx.closePath();
            ctx.fill();
          }

          // Incandescent champagne-gold jagged seam line
          const seamSteps = 14;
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
          ctx.strokeStyle = `rgba(222, 180, 104, ${(0.72 * seamIntensity).toFixed(2)})`;
          ctx.lineWidth = 7.5;
          ctx.stroke();

          ctx.strokeStyle = `rgba(255, 248, 224, ${(0.96 * seamIntensity).toFixed(2)})`;
          ctx.lineWidth = 2.4;
          ctx.stroke();

          ctx.restore();
        }
      }

      // LAYER D: Crumbling Bronze & Gold-Leaf Flakes
      for (let i = flakes.length - 1; i >= 0; i--) {
        const f = flakes[i];
        if (!f) continue;
        f.life += dt;
        if (f.life >= f.maxLife) {
          flakes.splice(i, 1);
          continue;
        }
        const t = f.life / f.maxLife;
        f.vx *= 1 - dt * 1.1;
        f.vy += 12 * dt;
        f.x += f.vx * dt + Math.sin(f.life * 7.5 + f.rot) * 7 * dt;
        f.y += f.vy * dt;
        f.rot += f.vrot * dt;

        const alpha = (1 - t * t) * 0.92;
        const glint = 0.55 + 0.45 * Math.abs(Math.cos(f.rot * 1.8));
        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.rotate(f.rot);
        ctx.scale(1, f.aspect * (0.45 + 0.55 * Math.abs(Math.sin(f.rot))));

        ctx.beginPath();
        for (let s = 0; s < f.sides; s++) {
          const ang = (s / f.sides) * Math.PI * 2;
          const rad = f.size * (s % 2 === 0 ? 1 : 0.72);
          if (s === 0) ctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
          else ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
        }
        ctx.closePath();

        if (f.isGold) {
          ctx.fillStyle = `rgba(${Math.round(212 + glint * 40)}, ${Math.round(176 + glint * 55)}, ${Math.round(112 + glint * 68)}, ${alpha.toFixed(2)})`;
        } else {
          ctx.fillStyle = isLight
            ? `rgba(46, 39, 31, ${alpha.toFixed(2)})`
            : `rgba(74, 62, 48, ${alpha.toFixed(2)})`;
        }
        ctx.fill();
        ctx.restore();
      }

      // LAYER E: Rising Molten Gold Ember Particles (fast sprite drawImage blits)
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
        const prevX = e.x;
        const prevY = e.y;
        e.vx += Math.sin(e.life * 7 + e.phase) * 30 * dt;
        e.vx *= 1 - dt * 0.75;
        e.vy *= 1 - dt * 0.35;
        e.x += e.vx * dt;
        e.y += e.vy * dt;

        const flicker = 0.65 + 0.35 * Math.sin(e.life * 22 + e.phase);
        const alpha = (1 - t) * flicker;
        const rad = e.size * (1 - t * 0.48);

        ctx.globalAlpha = alpha * 0.48;
        ctx.strokeStyle = "#f4d494";
        ctx.lineWidth = Math.max(0.7, rad * 0.35);
        ctx.beginPath();
        ctx.moveTo(prevX, prevY);
        ctx.lineTo(e.x, e.y);
        ctx.stroke();

        ctx.globalAlpha = alpha;
        const sprite = e.bright ? brightSparkSprite : warmSparkSprite;
        const d = rad * 4.4;
        ctx.drawImage(sprite, e.x - d * 0.5, e.y - d * 0.5, d, d);
      }
      ctx.restore();

      ctx.restore();

      if (easedBurn >= 1.15 && !completedRef.current) {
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
