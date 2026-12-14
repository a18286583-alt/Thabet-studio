import { useEffect, useRef, type ReactNode } from "react";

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

// Deterministic pseudo-random helper so procedural crack veins stay stable per card
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// World-locked kintsugi fracture vein network spanning the plaque (normalized 0..1)
function generateCrackNetwork(cols = 26, rows = 8): CrackSegment[] {
  const rand = mulberry32(42917);
  const pts: { x: number; y: number }[][] = [];
  for (let r = 0; r <= rows; r++) {
    const rowPts: { x: number; y: number }[] = [];
    for (let c = 0; c <= cols; c++) {
      const jx = c === 0 || c === cols ? 0 : (rand() - 0.5) * (0.72 / cols);
      const jy = r === 0 || r === rows ? 0 : (rand() - 0.5) * (0.72 / rows);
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
      if (right && rand() > 0.12) {
        segs.push({ x1: p.x, y1: p.y, x2: right.x, y2: right.y, weight: 0.65 + rand() * 0.9 });
      }
      if (down && rand() > 0.14) {
        segs.push({ x1: p.x, y1: p.y, x2: down.x, y2: down.y, weight: 0.6 + rand() * 0.85 });
      }
      if (diag && rand() > 0.58) {
        segs.push({ x1: p.x, y1: p.y, x2: diag.x, y2: diag.y, weight: 0.5 + rand() * 0.6 });
      }
    }
  }
  return segs;
}

const CRACK_NETWORK = generateCrackNetwork();

const PAD_X = 110;
const PAD_TOP = 128;
const PAD_BOTTOM = 90;

const HOLD_SEC = 1.25;
const BURN_SEC = 3.25;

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

  const isRtl = lang === "ar";
  const isLight = theme === "light";

  useEffect(() => {
    if (loaded) return;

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

    let raf = 0;
    let cw = cardEl.offsetWidth || 520;
    let ch = cardEl.offsetHeight || 120;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      cw = Math.max(240, cardEl.offsetWidth || 520);
      ch = Math.max(84, cardEl.offsetHeight || 120);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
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

    // Direction: RTL dissolves left -> right (keeping the beginning of the Arabic text visible longest);
    // LTR dissolves right -> left (matching the Fuse screenshots).
    const dir = isRtl ? 1 : -1;

    const jagOffset = (normY: number, t: number, amp: number, phaseShift = 0) => {
      return (
        Math.sin(normY * 14.5 + t * 4.4 + phaseShift) * amp * 0.45 +
        Math.sin(normY * 29.0 - t * 6.2 + phaseShift * 1.7) * amp * 0.32 +
        Math.cos(normY * 9.2 + t * 2.8 - phaseShift) * amp * 0.23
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
      const dt = Math.min(0.05, (now - prevTime) / 1000);
      prevTime = now;
      const elapsed = (now - startTime) / 1000;

      // Smooth progress: 0 during HOLD_SEC, then sweeps 0 -> 1.18 across BURN_SEC
      const burnT = Math.max(0, (elapsed - HOLD_SEC) / BURN_SEC);
      // Slight ease-in at ignition, then steady dramatic glide
      const easedBurn =
        burnT <= 0 ? 0 : burnT < 0.14 ? (burnT * burnT) / 0.14 : Math.min(1.22, burnT);

      const ignitionGlow = Math.min(1, Math.max(0, (elapsed - 0.35) / 0.85));
      const crackBandW = Math.min(76, cw * 0.165);
      const travelDist = cw + crackBandW * 1.18;
      const frontLocalX = isRtl ? easedBurn * travelDist : cw - easedBurn * travelDist;
      const backLocalX = frontLocalX - dir * crackBandW;

      // Update slim progress bar cleanly without React re-renders
      if (barFillRef.current) {
        const barPct = Math.min(1, elapsed / (HOLD_SEC + BURN_SEC));
        barFillRef.current.style.transform = `scaleX(${Math.max(0.06, barPct)})`;
      }

      // 1. Update HTML card jagged clip-path so typography gets consumed right at the molten gold seam
      const steps = 11;
      const jagAmp = Math.min(12, cw * 0.022);
      if (easedBurn <= 0.002) {
        cardEl.style.clipPath = "none";
        cardEl.style.opacity = "1";
      } else if ((isRtl && frontLocalX >= cw + 14) || (!isRtl && frontLocalX <= -14)) {
        cardEl.style.clipPath = "inset(0 100% 0 0)";
        cardEl.style.opacity = "0";
      } else {
        const polyPts: string[] = [];
        if (isRtl) {
          // Keep RIGHT portion (from jagged frontLocalX to 100%)
          for (let i = 0; i <= steps; i++) {
            const ny = i / steps;
            const px = Math.max(0, Math.min(cw, frontLocalX + jagOffset(ny, elapsed, jagAmp)));
            polyPts.push(`${((px / cw) * 100).toFixed(2)}% ${(ny * 100).toFixed(1)}%`);
          }
          polyPts.push("100% 100%", "100% 0%");
        } else {
          // Keep LEFT portion (from 0% to jagged frontLocalX)
          polyPts.push("0% 0%");
          for (let i = 0; i <= steps; i++) {
            const ny = i / steps;
            const px = Math.max(0, Math.min(cw, frontLocalX + jagOffset(ny, elapsed, jagAmp)));
            polyPts.push(`${((px / cw) * 100).toFixed(2)}% ${(ny * 100).toFixed(1)}%`);
          }
          polyPts.push("0% 100%");
        }
        cardEl.style.clipPath = `polygon(${polyPts.join(", ")})`;
        cardEl.style.opacity = "1";
      }

      // 2. Spawn particles while the molten gold front or cracked band is intersecting the card
      const frontActive = frontLocalX >= -14 && frontLocalX <= cw + 14;
      const backActive = backLocalX >= -12 && backLocalX <= cw + 12;

      // Trailing golden-bronze mist plume
      if ((frontActive || ignitionGlow > 0.25) && mists.length < 44 && Math.random() < 0.52) {
        const clampedFront = Math.max(0, Math.min(cw, frontLocalX));
        const sy = PAD_TOP + Math.random() * ch * 0.72;
        mists.push({
          x: PAD_X + clampedFront - dir * (4 + Math.random() * 24),
          y: sy,
          vx: -dir * (14 + Math.random() * 28),
          vy: -(24 + Math.random() * 32),
          radius: 14 + Math.random() * 18,
          grow: 22 + Math.random() * 24,
          life: 0,
          maxLife: 1.15 + Math.random() * 0.9,
          alpha: isLight ? 0.14 + Math.random() * 0.08 : 0.11 + Math.random() * 0.07,
        });
      }

      // Rising molten gold sparks & embers along the active seam
      if ((frontActive || ignitionGlow > 0.15) && embers.length < 150) {
        const spawnCount = frontActive ? 4 : 2;
        const clampedFront = Math.max(0, Math.min(cw, frontLocalX));
        for (let i = 0; i < spawnCount; i++) {
          const ny = Math.random();
          const sx =
            PAD_X + clampedFront + jagOffset(ny, elapsed, jagAmp) + (Math.random() - 0.5) * 10;
          const sy = PAD_TOP + ny * ch;
          embers.push({
            x: sx,
            y: sy,
            vx: -dir * (16 + Math.random() * 58) + (Math.random() - 0.5) * 26,
            vy: -(26 + Math.random() * 78),
            size: 1.1 + Math.random() * 2.4,
            life: 0,
            maxLife: 0.55 + Math.random() * 0.95,
            phase: Math.random() * Math.PI * 2,
            bright: Math.random() > 0.35,
          });
        }
      }

      // Crumbling dark-bronze & gold-leaf polygonal flakes breaking off the trailing fractured edge
      if (backActive && easedBurn > 0.04 && flakes.length < 130) {
        const clampedBack = Math.max(0, Math.min(cw, backLocalX));
        const spawnFlakes = 3;
        for (let i = 0; i < spawnFlakes; i++) {
          const ny = Math.random();
          const sx = PAD_X + clampedBack + jagOffset(ny, elapsed, jagAmp * 1.15, 2.2);
          const sy = PAD_TOP + ny * ch;
          flakes.push({
            x: sx,
            y: sy,
            vx: -dir * (24 + Math.random() * 68) + (Math.random() - 0.5) * 16,
            vy: (Math.random() - 0.55) * 44,
            size: 2.0 + Math.random() * 3.8,
            rot: Math.random() * Math.PI * 2,
            vrot: (Math.random() - 0.5) * 9.5,
            life: 0,
            maxLife: 0.75 + Math.random() * 0.95,
            isGold: Math.random() > 0.48,
            sides: Math.random() > 0.5 ? 4 : 3,
            aspect: 0.55 + Math.random() * 0.65,
          });
        }
      }

      // 3. Render Canvas Layers
      ctx.save();
      ctx.scale(dpr, dpr);
      const totalW = cw + PAD_X * 2;
      const totalH = ch + PAD_TOP + PAD_BOTTOM;
      ctx.clearRect(0, 0, totalW, totalH);

      // LAYER A: Warm champagne/bronze atmospheric vapor mist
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
        const fade = Math.sin(t * Math.PI) * m.alpha;
        const grad = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.radius);
        if (isLight) {
          grad.addColorStop(0, `rgba(116, 95, 68, ${fade.toFixed(3)})`);
          grad.addColorStop(0.55, `rgba(168, 139, 101, ${(fade * 0.45).toFixed(3)})`);
          grad.addColorStop(1, "rgba(168, 139, 101, 0)");
        } else {
          grad.addColorStop(0, `rgba(196, 162, 108, ${(fade * 0.85).toFixed(3)})`);
          grad.addColorStop(0.5, `rgba(118, 95, 64, ${(fade * 0.42).toFixed(3)})`);
          grad.addColorStop(1, "rgba(42, 36, 30, 0)");
        }
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // LAYER B: Glowing Cracked Gold-Veined Zone (Kintsugi Char Band) clipped to plaque rounded rect
      if (easedBurn > 0.004 && ((isRtl && backLocalX < cw + 8) || (!isRtl && backLocalX > -8))) {
        ctx.save();
        drawRoundedRectPath(PAD_X, PAD_TOP, cw, ch, 14);
        ctx.clip();

        // Build jagged polygon for the trailing cracked band between frontLocalX and backLocalX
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
          const x = PAD_X + backLocalX + jagOffset(ny, elapsed, jagAmp * 1.35, 2.2);
          const y = PAD_TOP + ny * ch;
          ctx.lineTo(x, y);
        }
        ctx.closePath();

        // Fill charred bronze-obsidian base
        const bandGrad = ctx.createLinearGradient(PAD_X + frontLocalX, 0, PAD_X + backLocalX, 0);
        bandGrad.addColorStop(0, "rgba(38, 30, 21, 0.98)");
        bandGrad.addColorStop(0.55, "rgba(22, 20, 18, 0.95)");
        bandGrad.addColorStop(1, "rgba(18, 17, 16, 0.88)");
        ctx.fillStyle = bandGrad;
        ctx.fill();

        // Clip to the jagged cracked band and draw world-locked glowing molten-gold fracture veins
        ctx.clip();
        ctx.lineCap = "round";
        const minNormX = Math.min(frontLocalX, backLocalX) / cw - 0.06;
        const maxNormX = Math.max(frontLocalX, backLocalX) / cw + 0.06;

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
          const distFromFront = Math.abs(frontLocalX - midLocalX);
          const heat = Math.max(0, 1 - distFromFront / (crackBandW * 1.05));
          if (heat <= 0.02) continue;

          // Warm outer gold bloom
          ctx.strokeStyle = `rgba(218, 174, 98, ${(heat * 0.55).toFixed(3)})`;
          ctx.lineWidth = seg.weight * (1.7 + heat * 1.4);
          ctx.beginPath();
          ctx.moveTo(sx1, sy1);
          ctx.lineTo(sx2, sy2);
          ctx.stroke();

          // Hot champagne-white core vein
          ctx.strokeStyle = `rgba(255, 243, 210, ${(heat * heat * 0.92).toFixed(3)})`;
          ctx.lineWidth = Math.max(0.55, seg.weight * 0.72);
          ctx.beginPath();
          ctx.moveTo(sx1, sy1);
          ctx.lineTo(sx2, sy2);
          ctx.stroke();
        }
        ctx.restore();
      }

      // LAYER C: Molten Gold Plasma Corona & Luminous Seam (pure gold/champagne — no orange fire!)
      if ((frontActive || (easedBurn <= 0.01 && ignitionGlow > 0.02)) && elapsed > 0.3) {
        const clampedFront = Math.max(0, Math.min(cw, frontLocalX));
        const edgeFade =
          frontLocalX < 0
            ? Math.max(0, 1 + frontLocalX / 16)
            : frontLocalX > cw
              ? Math.max(0, 1 - (frontLocalX - cw) / 16)
              : 1;
        const seamIntensity = (easedBurn <= 0.01 ? ignitionGlow * 0.85 : 1) * edgeFade;

        if (seamIntensity > 0.02) {
          ctx.save();
          ctx.globalCompositeOperation = "lighter";

          // Soft ambient molten-gold aura along the seam
          const auraX = PAD_X + clampedFront;
          const auraY = PAD_TOP + ch * 0.5;
          const auraR = Math.max(ch * 0.82, 76);
          const auraGrad = ctx.createRadialGradient(auraX, auraY, 4, auraX, auraY, auraR);
          auraGrad.addColorStop(0, `rgba(255, 240, 198, ${(0.42 * seamIntensity).toFixed(3)})`);
          auraGrad.addColorStop(0.35, `rgba(216, 176, 108, ${(0.24 * seamIntensity).toFixed(3)})`);
          auraGrad.addColorStop(0.7, `rgba(158, 120, 68, ${(0.08 * seamIntensity).toFixed(3)})`);
          auraGrad.addColorStop(1, "rgba(158, 120, 68, 0)");
          ctx.fillStyle = auraGrad;
          ctx.beginPath();
          ctx.ellipse(auraX, auraY, auraR * 0.58, auraR * 0.92, 0, 0, Math.PI * 2);
          ctx.fill();

          // Rising liquid-gold plasma wisps cresting softly above the seam
          const wispCount = 5;
          for (let w = 0; w < wispCount; w++) {
            const phase = elapsed * (5.2 + w * 1.1) + w * 2.1;
            const wHeight = (26 + Math.sin(phase) * 14 + w * 5) * seamIntensity;
            const wWidth = 9 + (w % 3) * 4.5;
            const sway = Math.sin(phase * 0.85) * 7 - dir * 5;
            const baseY = PAD_TOP + (w / (wispCount - 1)) * ch * 0.68 + 6;
            const baseX =
              PAD_X + clampedFront + jagOffset(w / wispCount, elapsed, jagAmp) - dir * (w % 2) * 3;

            const wGrad = ctx.createLinearGradient(
              baseX,
              baseY + 14,
              baseX + sway,
              baseY - wHeight,
            );
            wGrad.addColorStop(0, `rgba(255, 250, 232, ${(0.82 * seamIntensity).toFixed(3)})`);
            wGrad.addColorStop(0.38, `rgba(235, 196, 122, ${(0.64 * seamIntensity).toFixed(3)})`);
            wGrad.addColorStop(0.75, `rgba(176, 134, 72, ${(0.28 * seamIntensity).toFixed(3)})`);
            wGrad.addColorStop(1, "rgba(168, 139, 101, 0)");

            ctx.fillStyle = wGrad;
            ctx.beginPath();
            ctx.moveTo(baseX - wWidth * 0.5, baseY + 12);
            ctx.quadraticCurveTo(
              baseX - wWidth * 0.65 + sway * 0.4,
              baseY - wHeight * 0.45,
              baseX + sway,
              baseY - wHeight,
            );
            ctx.quadraticCurveTo(
              baseX + wWidth * 0.65 + sway * 0.4,
              baseY - wHeight * 0.42,
              baseX + wWidth * 0.5,
              baseY + 12,
            );
            ctx.closePath();
            ctx.fill();
          }

          // Razor-sharp incandescent champagne-gold edge line tracing the jagged seam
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
          ctx.strokeStyle = `rgba(222, 180, 104, ${(0.72 * seamIntensity).toFixed(3)})`;
          ctx.lineWidth = 7.5;
          ctx.stroke();

          ctx.strokeStyle = `rgba(255, 248, 224, ${(0.96 * seamIntensity).toFixed(3)})`;
          ctx.lineWidth = 2.4;
          ctx.stroke();

          ctx.restore();
        }
      }

      // LAYER D: Crumbling Dark-Bronze & Shimmering Gold-Leaf Flakes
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
        f.vy += 12 * dt; // subtle gravity + flutter
        f.x += f.vx * dt + Math.sin(f.life * 8 + f.rot) * 8 * dt;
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
          ctx.fillStyle = `rgba(${Math.round(212 + glint * 40)}, ${Math.round(176 + glint * 55)}, ${Math.round(112 + glint * 68)}, ${alpha.toFixed(3)})`;
        } else {
          ctx.fillStyle = isLight
            ? `rgba(46, 39, 31, ${alpha.toFixed(3)})`
            : `rgba(74, 62, 48, ${alpha.toFixed(3)})`;
        }
        ctx.fill();
        ctx.restore();
      }

      // LAYER E: Rising Molten Gold Ember Particles & Shimmering Dust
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
        e.vx += Math.sin(e.life * 7.5 + e.phase) * 34 * dt;
        e.vx *= 1 - dt * 0.75;
        e.vy *= 1 - dt * 0.35;
        e.x += e.vx * dt;
        e.y += e.vy * dt;

        const flicker = 0.65 + 0.35 * Math.sin(e.life * 24 + e.phase);
        const alpha = (1 - t) * flicker;
        const rad = e.size * (1 - t * 0.55);

        // Delicate golden spark streak
        ctx.strokeStyle = `rgba(244, 212, 148, ${(alpha * 0.55).toFixed(3)})`;
        ctx.lineWidth = Math.max(0.7, rad * 0.7);
        ctx.beginPath();
        ctx.moveTo(prevX, prevY);
        ctx.lineTo(e.x, e.y);
        ctx.stroke();

        // Glowing gold particle core
        const eg = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, rad * 2.8);
        if (e.bright) {
          eg.addColorStop(0, `rgba(255, 252, 236, ${alpha.toFixed(3)})`);
          eg.addColorStop(0.45, `rgba(238, 198, 122, ${(alpha * 0.78).toFixed(3)})`);
          eg.addColorStop(1, "rgba(182, 138, 72, 0)");
        } else {
          eg.addColorStop(0, `rgba(246, 224, 174, ${(alpha * 0.92).toFixed(3)})`);
          eg.addColorStop(0.5, `rgba(188, 146, 86, ${(alpha * 0.5).toFixed(3)})`);
          eg.addColorStop(1, "rgba(168, 139, 101, 0)");
        }
        ctx.fillStyle = eg;
        ctx.beginPath();
        ctx.arc(e.x, e.y, rad * 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      ctx.restore();

      // Trigger completion once the fuse & trailing dust finish dissolving the plaque
      if (easedBurn >= 1.16 && !completedRef.current) {
        completedRef.current = true;
        onFuseCompleteRef.current();
      }

      if (!completedRef.current || flakes.length > 0 || embers.length > 0) {
        raf = requestAnimationFrame(tick);
      }
    };

    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [loaded, isRtl, isLight]);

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
        sceneReady && !loaded ? "mu-load-can-skip" : "",
      ]
        .filter(Boolean)
        .join(" ")}
      role="status"
      aria-live="polite"
      aria-hidden={loaded}
      onClick={onSkip}
    >
      <div className="mu-load-aura" aria-hidden="true" />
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
