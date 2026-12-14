import * as THREE from "three";

import type { MuseumExhibitInput } from "@/lib/museum/engine";

export interface BrandWallIdentity {
  name: string;
  studioLabel: string;
  brandStatement: string;
  headline: string;
  monogram: string;
}

export const KIOSK_ITEMS: { id: string; labelEn: string; labelAr: string }[] = [
  { id: "works", labelEn: "Portfolio", labelAr: "معرض الأعمال" },
  { id: "about", labelEn: "About Me", labelAr: "من أنا" },
  { id: "skills", labelEn: "Skills", labelAr: "المهارات" },
  { id: "services", labelEn: "Services", labelAr: "الخدمات" },
  { id: "blog", labelEn: "Blog", labelAr: "المدونة" },
  { id: "contact", labelEn: "Contact", labelAr: "التواصل" },
];

function seededRandom(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export type QualityTier = "desktop" | "flagship" | "lite";

export interface StudioPbrTextureSet {
  map: THREE.Texture;
  normalMap: THREE.CanvasTexture | null;
  roughnessMap: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture | null;
  dispose: () => void;
}

interface PbrDeriveOptions {
  url: string;
  maxAniso: number;
  wrapS: THREE.Wrapping;
  wrapT: THREE.Wrapping;
  repeat: [number, number];
  normalStrength: number;
  roughnessRange: [number, number];
  roughnessMode: "marble" | "stone" | "brushedMetal";
  extractWarmEmissive?: boolean;
  tier?: QualityTier;
  skipNormalMap?: boolean;
}

function sampleIndex(v: number, size: number, mirrored: boolean): number {
  if (mirrored) {
    if (v < 0) return -v;
    if (v >= size) return size * 2 - 1 - v;
    return v;
  }
  return ((v % size) + size) % size;
}

/**
 * Loads a high-resolution studio texture asset and derives pixel-accurate tangent-space
 * Normal, calibrated Roughness, and optional warm Emissive PBR maps directly from its pixels.
 * On mobile, downscales albedo & derived maps to slash VRAM and CPU startup cost.
 */
function createDerivedPbrTextureSet(opts: PbrDeriveOptions): StudioPbrTextureSet {
  const {
    url,
    maxAniso,
    wrapS,
    wrapT,
    repeat,
    normalStrength,
    roughnessRange,
    roughnessMode,
    extractWarmEmissive = false,
    tier = "desktop",
    skipNormalMap = false,
  } = opts;
  const downscaleAlbedoWidth = tier === "lite" ? 768 : tier === "flagship" ? 1440 : 0;

  const configureTex = <T extends THREE.Texture>(tex: T, isSrgb: boolean): T => {
    if (isSrgb) tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = wrapS;
    tex.wrapT = wrapT;
    tex.repeat.set(repeat[0], repeat[1]);
    tex.anisotropy = maxAniso;
    tex.needsUpdate = true;
    return tex;
  };

  let normalMap: THREE.CanvasTexture | null = null;
  let normCv: HTMLCanvasElement | undefined;
  if (!skipNormalMap) {
    normCv = document.createElement("canvas");
    normCv.width = 4;
    normCv.height = 4;
    const nInit = normCv.getContext("2d")!;
    nInit.fillStyle = "rgb(128,128,255)";
    nInit.fillRect(0, 0, 4, 4);
    normalMap = configureTex(new THREE.CanvasTexture(normCv), false);
  }

  const roughCv = document.createElement("canvas");
  roughCv.width = 4;
  roughCv.height = 4;
  const rInit = roughCv.getContext("2d")!;
  const midRough = Math.round((roughnessRange[0] + roughnessRange[1]) * 0.5 * 255);
  rInit.fillStyle = `rgb(${midRough},${midRough},${midRough})`;
  rInit.fillRect(0, 0, 4, 4);
  const roughnessMap = configureTex(new THREE.CanvasTexture(roughCv), false);

  let emissiveMap: THREE.CanvasTexture | null = null;
  let emisCv: HTMLCanvasElement | undefined;
  if (extractWarmEmissive) {
    emisCv = document.createElement("canvas");
    emisCv.width = 4;
    emisCv.height = 4;
    const eInit = emisCv.getContext("2d")!;
    eInit.fillStyle = "#000000";
    eInit.fillRect(0, 0, 4, 4);
    emissiveMap = configureTex(new THREE.CanvasTexture(emisCv), true);
  }

  // Downscale 4MP source on mobile tiers (1440px flagship, 768px lite) while keeping native 4MP on real desktop
  const scaledAlbedoCv = downscaleAlbedoWidth > 0 ? document.createElement("canvas") : null;
  if (scaledAlbedoCv) {
    scaledAlbedoCv.width = 4;
    scaledAlbedoCv.height = 4;
    const mInit = scaledAlbedoCv.getContext("2d")!;
    mInit.fillStyle =
      roughnessMode === "marble" ? "#ebe7df" : roughnessMode === "stone" ? "#9c9386" : "#4a4e54";
    mInit.fillRect(0, 0, 4, 4);
  }

  let disposed = false;
  const loader = new THREE.TextureLoader();
  let rawLoadedTex: THREE.Texture | null = null;

  const map: THREE.Texture = scaledAlbedoCv
    ? configureTex(new THREE.CanvasTexture(scaledAlbedoCv), true)
    : configureTex(new THREE.Texture(), true);

  rawLoadedTex = loader.load(url, (loadedTex) => {
    if (disposed) {
      loadedTex.dispose();
      return;
    }
    const img = loadedTex.image as HTMLImageElement | undefined;
    if (!img || !img.width || !img.height) return;

    const aspect = img.height / img.width;

    if (scaledAlbedoCv) {
      const aw = Math.min(img.width, downscaleAlbedoWidth);
      const ah = Math.max(256, Math.round(aw * aspect));
      scaledAlbedoCv.width = aw;
      scaledAlbedoCv.height = ah;
      const aCtx = scaledAlbedoCv.getContext("2d")!;
      aCtx.drawImage(img, 0, 0, aw, ah);
      map.needsUpdate = true;
      loadedTex.dispose();
    } else {
      map.image = img;
      map.needsUpdate = true;
    }

    // Derive crisp 16:9 PBR data maps once on load (1280px desktop, 640px flagship, 384px lite)
    const w = tier === "desktop" ? 1280 : tier === "flagship" ? 640 : 384;
    const h = Math.max(128, Math.round(aspect * w));

    const srcCv = document.createElement("canvas");
    srcCv.width = w;
    srcCv.height = h;
    const srcCtx = srcCv.getContext("2d")!;
    srcCtx.drawImage(img, 0, 0, w, h);
    const pixels = srcCtx.getImageData(0, 0, w, h).data;

    // Precompute luminance & chroma buffers
    const total = w * h;
    const lum = new Float32Array(total);
    const sat = new Float32Array(total);
    for (let i = 0; i < total; i++) {
      const o = i * 4;
      const r = (pixels[o] ?? 0) / 255;
      const g = (pixels[o + 1] ?? 0) / 255;
      const b = (pixels[o + 2] ?? 0) / 255;
      lum[i] = 0.299 * r + 0.587 * g + 0.114 * b;
      const mx = Math.max(r, g, b);
      const mn = Math.min(r, g, b);
      sat[i] = mx - mn;
    }

    // 1. Pixel-accurate Sobel tangent-space Normal Map
    if (normCv && normalMap) {
      normCv.width = w;
      normCv.height = h;
      const nCtx = normCv.getContext("2d")!;
      const nImg = nCtx.createImageData(w, h);
      const nd = nImg.data;
      const mirX = wrapS === THREE.MirroredRepeatWrapping;
      const mirY = wrapT === THREE.MirroredRepeatWrapping;

      for (let y = 0; y < h; y++) {
        const ym = sampleIndex(y - 1, h, mirY) * w;
        const y0 = y * w;
        const yp = sampleIndex(y + 1, h, mirY) * w;
        for (let x = 0; x < w; x++) {
          const xm = sampleIndex(x - 1, w, mirX);
          const xp = sampleIndex(x + 1, w, mirX);

          const tl = lum[ym + xm] ?? 0;
          const tc = lum[ym + x] ?? 0;
          const tr = lum[ym + xp] ?? 0;
          const ml = lum[y0 + xm] ?? 0;
          const mr = lum[y0 + xp] ?? 0;
          const bl = lum[yp + xm] ?? 0;
          const bc = lum[yp + x] ?? 0;
          const br = lum[yp + xp] ?? 0;

          const dx = (tr + 2 * mr + br - (tl + 2 * ml + bl)) * normalStrength;
          const dy = (bl + 2 * bc + br - (tl + 2 * tc + tr)) * normalStrength;
          const dz = 1.0;
          const invLen = 1 / Math.hypot(dx, dy, dz);

          const idx = (y0 + x) * 4;
          nd[idx] = Math.round((-dx * invLen * 0.5 + 0.5) * 255);
          nd[idx + 1] = Math.round((dy * invLen * 0.5 + 0.5) * 255);
          nd[idx + 2] = Math.round((dz * invLen * 0.5 + 0.5) * 255);
          nd[idx + 3] = 255;
        }
      }
      nCtx.putImageData(nImg, 0, 0);
      normalMap.needsUpdate = true;
    }

    // 2. Calibrated Roughness Map strictly adhering to material PBR specs
    roughCv.width = w;
    roughCv.height = h;
    const rCtx = roughCv.getContext("2d")!;
    const rImg = rCtx.createImageData(w, h);
    const rd = rImg.data;
    const [rMin, rMax] = roughnessRange;
    const rand = seededRandom(roughnessMode === "brushedMetal" ? 9917 : 5113);

    for (let y = 0; y < h; y++) {
      const rowBrush = roughnessMode === "brushedMetal" ? (rand() - 0.5) * 0.045 : 0;
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        const l = lum[i] ?? 0;
        const s = sat[i] ?? 0;
        let roughVal = (rMin + rMax) * 0.5;

        if (roughnessMode === "marble") {
          const veinWeight = THREE.MathUtils.clamp((1 - l) * 1.45 + s * 1.15, 0, 1);
          roughVal = THREE.MathUtils.lerp(rMin, rMax, veinWeight);
        } else if (roughnessMode === "stone") {
          if (l < 0.16) {
            roughVal = 0.42;
          } else {
            const grain = Math.sin(x * 0.17 + y * 0.11) * 0.03;
            const normL = THREE.MathUtils.clamp((l - 0.16) / 0.72, 0, 1);
            roughVal = THREE.MathUtils.clamp(
              THREE.MathUtils.lerp(rMax, rMin, normL) + grain,
              rMin,
              rMax,
            );
          }
        } else {
          const microStreak = Math.sin(x * 0.04 + y * 0.85) * 0.018 + rowBrush;
          const panelTone = THREE.MathUtils.clamp((l - 0.12) / 0.5, 0, 1);
          roughVal = THREE.MathUtils.clamp(
            THREE.MathUtils.lerp(rMax, rMin, panelTone) + microStreak,
            rMin,
            rMax,
          );
        }

        const byte = Math.round(THREE.MathUtils.clamp(roughVal, 0.03, 0.98) * 255);
        const o = i * 4;
        rd[o] = byte;
        rd[o + 1] = byte;
        rd[o + 2] = byte;
        rd[o + 3] = 255;
      }
    }
    rCtx.putImageData(rImg, 0, 0);
    roughnessMap.needsUpdate = true;

    // 3. Optional Warm Recessed LED Slit Emissive Map (for Futuristic Metallic Ceiling)
    if (extractWarmEmissive && emisCv && emissiveMap) {
      emisCv.width = w;
      emisCv.height = h;
      const eCtx = emisCv.getContext("2d")!;
      const eImg = eCtx.createImageData(w, h);
      const ed = eImg.data;
      for (let i = 0; i < total; i++) {
        const o = i * 4;
        const r = pixels[o] ?? 0;
        const g = pixels[o + 1] ?? 0;
        const b = pixels[o + 2] ?? 0;
        const l = lum[i] ?? 0;
        if (l > 0.76 && r >= g - 6 && r > b + 12) {
          const boost = THREE.MathUtils.clamp((l - 0.76) / 0.22, 0, 1);
          ed[o] = Math.round(r * boost);
          ed[o + 1] = Math.round(g * boost);
          ed[o + 2] = Math.round(b * boost);
          ed[o + 3] = 255;
        } else {
          ed[o] = 0;
          ed[o + 1] = 0;
          ed[o + 2] = 0;
          ed[o + 3] = 255;
        }
      }
      eCtx.putImageData(eImg, 0, 0);
      emissiveMap.needsUpdate = true;
    }
  });

  return {
    map,
    normalMap,
    roughnessMap,
    emissiveMap,
    dispose() {
      disposed = true;
      map.dispose();
      rawLoadedTex?.dispose();
      normalMap?.dispose();
      roughnessMap.dispose();
      emissiveMap?.dispose();
    },
  };
}

/**
 * Calacatta Oro Marble Floor PBR maps (Glossy 0.05-0.12 roughness, white marble with gold veins)
 */
export function createCalacattaOroFloorMaps(
  maxAniso: number,
  tier: QualityTier = "desktop",
): StudioPbrTextureSet {
  return createDerivedPbrTextureSet({
    url: "/assets/aistudio/Calacatta-Oro-Marble_c4f7d4e1.jpg",
    maxAniso,
    wrapS: THREE.MirroredRepeatWrapping,
    wrapT: THREE.MirroredRepeatWrapping,
    repeat: [4.5, 9.2],
    normalStrength: 0.55,
    roughnessRange: [0.05, 0.12],
    roughnessMode: "marble",
    tier,
    skipNormalMap: tier === "lite",
  });
}

/**
 * Geometric Stone Wall PBR maps (High relief Sobel normal map, irregular 0.65-0.80 matte stone roughness)
 */
export function createGeometricStoneWallMaps(
  maxAniso: number,
  tier: QualityTier = "desktop",
): StudioPbrTextureSet {
  return createDerivedPbrTextureSet({
    url: "/assets/aistudio/Geometric-Stone-Wall_0efbb461.jpg",
    maxAniso,
    wrapS: THREE.MirroredRepeatWrapping,
    wrapT: THREE.RepeatWrapping,
    repeat: [1, 1],
    normalStrength: 3.4,
    roughnessRange: [0.65, 0.8],
    roughnessMode: "stone",
    tier,
  });
}

/**
 * Futuristic Metallic Ceiling PBR maps (Dark titanium/gunmetal, brushed 0.25-0.35 roughness, warm seam glow)
 */
export function createFuturisticCeilingMaps(
  maxAniso: number,
  tier: QualityTier = "desktop",
): StudioPbrTextureSet {
  return createDerivedPbrTextureSet({
    url: "/assets/aistudio/Futuristic-Metallic-Ceiling_96252990.jpg",
    maxAniso,
    wrapS: THREE.MirroredRepeatWrapping,
    wrapT: THREE.MirroredRepeatWrapping,
    repeat: [2.0, 5.6],
    normalStrength: 2.35,
    roughnessRange: [0.25, 0.35],
    roughnessMode: "brushedMetal",
    extractWarmEmissive: true,
    tier,
  });
}

/**
 * Generates high-DPI transparent graphic decal for the monumental left stone brand wall:
 * Vertical bronze bar + THABET ALSOHIPY + CREATIVE TECHNOLOGY STUDIO + DESIGN · DEVELOP · INNOVATE + Explore My Work pill
 */
export function createBrandWallDecalTexture(
  identity: BrandWallIdentity,
  maxAniso: number,
  hoveredButton = false,
  lang: "ar" | "en" = "ar",
  theme: "light" | "dark" = "dark",
): THREE.CanvasTexture {
  const cv = document.createElement("canvas");
  cv.width = 2048;
  cv.height = 1024;
  drawBrandWallDecal(cv, identity, hoveredButton, lang, theme);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

export function drawBrandWallDecal(
  cv: HTMLCanvasElement,
  identity: BrandWallIdentity,
  hoveredButton = false,
  lang: "ar" | "en" = "ar",
  theme: "light" | "dark" = "dark",
) {
  const ctx = cv.getContext("2d")!;
  ctx.clearRect(0, 0, cv.width, cv.height);
  const isLight = theme === "light";

  // Subtle architectural glass scrim behind brand typography so letters stay razor-sharp on chiseled geometric stone
  const barX = 690;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(barX - 46, 196, 1340, 654, 28);
  const plateGrad = ctx.createLinearGradient(barX - 46, 196, barX + 1294, 850);
  if (isLight) {
    plateGrad.addColorStop(0, "rgba(248, 245, 238, 0.72)");
    plateGrad.addColorStop(1, "rgba(236, 230, 220, 0.56)");
  } else {
    plateGrad.addColorStop(0, "rgba(20, 22, 24, 0.68)");
    plateGrad.addColorStop(1, "rgba(30, 31, 30, 0.54)");
  }
  ctx.fillStyle = plateGrad;
  ctx.fill();
  ctx.strokeStyle = isLight ? "rgba(168, 139, 101, 0.42)" : "rgba(197, 187, 170, 0.24)";
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();

  // Vertical architectural Muted Copper (#A88B65) divider bar
  ctx.fillStyle = isLight ? "rgba(168, 139, 101, 0.94)" : "rgba(196, 165, 118, 0.94)";
  ctx.fillRect(barX, 236, 9, 326);

  const textX = barX + 68;

  ctx.save();
  ctx.shadowColor = isLight ? "rgba(255, 255, 255, 0.45)" : "rgba(10, 12, 14, 0.78)";
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 3;

  // Brand name: THABET ALSOHIPY (never translated)
  ctx.fillStyle = isLight ? "#17191B" : "#F2EDE4";
  ctx.font = '700 108px "Outfit", "IBM Plex Sans Arabic", sans-serif';
  ctx.textBaseline = "top";
  ctx.fillText(identity.name.toUpperCase(), textX, 244);

  // Studio identity: CREATIVE TECHNOLOGY STUDIO
  ctx.fillStyle = isLight ? "rgba(23, 25, 27, 0.84)" : "#D5CBB9";
  ctx.font = '500 42px "Outfit", "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText(identity.studioLabel.toUpperCase(), textX + 2, 378);

  // Subtle Muted Copper architectural rule (#A88B65)
  ctx.fillStyle = isLight ? "rgba(168, 139, 101, 0.84)" : "rgba(196, 165, 118, 0.82)";
  ctx.fillRect(textX + 2, 456, 520, 3);

  // Brand statement: DESIGN · DEVELOP · INNOVATE
  ctx.fillStyle = isLight ? "#17191B" : "#F2EDE4";
  ctx.font = '600 44px "Outfit", sans-serif';
  ctx.fillText(identity.brandStatement.toUpperCase(), textX + 2, 492);

  // Tagline
  ctx.fillStyle = isLight ? "rgba(23, 25, 27, 0.82)" : "rgba(222, 214, 200, 0.94)";
  ctx.font = '400 38px "IBM Plex Sans Arabic", "Outfit", sans-serif';
  const headline =
    lang === "ar"
      ? "نصمّم ونطوّر تجارب رقمية استثنائية."
      : identity.headline || "Building extraordinary digital experiences.";
  ctx.fillText(headline, textX + 2, 566, 1180);
  ctx.restore();

  // Architectural wall button: Muted Copper (#A88B65) primary pill in Midnight Bronze
  const bx = textX + 2;
  const by = 684;
  const bw = 540;
  const bh = 122;
  const br = 61;

  ctx.save();
  ctx.shadowColor = isLight ? "rgba(23, 25, 27, 0.2)" : "rgba(0, 0, 0, 0.42)";
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 10;
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, br);
  ctx.fillStyle = isLight
    ? hoveredButton
      ? "#292A29"
      : "#17191B"
    : hoveredButton
      ? "#B89B75"
      : "#A88B65";
  ctx.fill();
  ctx.restore();

  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, br);
  ctx.strokeStyle = isLight
    ? hoveredButton
      ? "rgba(168, 139, 101, 0.95)"
      : "rgba(168, 139, 101, 0.6)"
    : hoveredButton
      ? "rgba(232, 227, 219, 0.48)"
      : "rgba(197, 187, 170, 0.28)";
  ctx.lineWidth = hoveredButton ? 4 : 2.5;
  ctx.stroke();

  ctx.fillStyle = isLight ? "#E8E3DB" : "#17191B";
  ctx.font = '600 42px "IBM Plex Sans Arabic", "Outfit", sans-serif';
  ctx.textBaseline = "middle";
  const ctaText = lang === "ar" ? "استكشف أعمالي" : "Explore My Work";
  ctx.fillText(ctaText, bx + 58, by + bh / 2);

  // Crisp vector arrow inside button
  ctx.strokeStyle = isLight ? "#A88B65" : "#17191B";
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const ax = bx + bw - 96;
  const ay = by + bh / 2;
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.lineTo(ax + 38, ay);
  ctx.moveTo(ax + 24, ay - 13);
  ctx.lineTo(ax + 38, ay);
  ctx.lineTo(ax + 24, ay + 13);
  ctx.stroke();
}

/**
 * Standing foreground-right architectural directory monolith panel texture (Midnight Bronze Charcoal & Light Frosted Glass variants)
 */
export function createKioskTexture(
  maxAniso: number,
  hoveredIdx = -1,
  theme: "light" | "dark" = "dark",
  lang: "ar" | "en" = "ar",
): THREE.CanvasTexture {
  const cv = document.createElement("canvas");
  cv.width = 768;
  cv.height = 1360;
  drawKioskCanvas(cv, hoveredIdx, theme, lang);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

export function drawKioskCanvas(
  cv: HTMLCanvasElement,
  hoveredIdx = -1,
  theme: "light" | "dark" = "dark",
  lang: "ar" | "en" = "ar",
) {
  const ctx = cv.getContext("2d")!;
  const w = cv.width;
  const h = cv.height;
  const isLight = theme === "light";

  // Midnight Bronze charcoal glass panel (dark) or warm frosted ivory panel (light)
  const bg = ctx.createLinearGradient(0, 0, w, h);
  if (isLight) {
    bg.addColorStop(0, "#fdfcfa");
    bg.addColorStop(0.5, "#f5f2eb");
    bg.addColorStop(1, "#ece6db");
  } else {
    bg.addColorStop(0, "#17191b");
    bg.addColorStop(0.5, "#202120");
    bg.addColorStop(1, "#252624");
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle Warm Silver architectural reflection diagonal sheen
  const sheen = ctx.createLinearGradient(0, 0, w * 0.85, h * 0.55);
  sheen.addColorStop(0, isLight ? "rgba(255,255,255,0.65)" : "rgba(197,187,170,0.08)");
  sheen.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, w, h);

  // Top brand micro-label in Muted Copper (#A88B65)
  ctx.fillStyle = isLight ? "#705D46" : "#A88B65";
  ctx.font = '600 24px "Outfit", sans-serif';
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillText("THABET ALSOHIPY", 94, 118);

  ctx.fillStyle = isLight ? "rgba(23, 25, 27, 0.14)" : "rgba(197, 187, 170, 0.16)";
  ctx.fillRect(94, 158, w - 188, 2);

  // Six clickable navigation rows matching the reference monolith & requested menu
  const startY = 266;
  const rowH = 152;
  KIOSK_ITEMS.forEach((item, idx) => {
    const cy = startY + idx * rowH;
    const isHover = idx === hoveredIdx;

    if (isHover) {
      ctx.fillStyle = isLight ? "rgba(168, 139, 101, 0.14)" : "rgba(168, 139, 101, 0.16)";
      ctx.beginPath();
      ctx.roundRect(56, cy - 52, w - 112, 104, 14);
      ctx.fill();
      ctx.strokeStyle = isLight ? "rgba(112, 93, 70, 0.45)" : "rgba(168, 139, 101, 0.52)";
      ctx.lineWidth = 2.2;
      ctx.stroke();
    }

    // Minimalist rounded-square architectural icon frame
    const ix = 94;
    const iy = cy - 26;
    ctx.strokeStyle = isHover
      ? "#A88B65"
      : isLight
        ? "rgba(23, 25, 27, 0.78)"
        : "rgba(197, 187, 170, 0.78)";
    ctx.lineWidth = 3.0;
    ctx.beginPath();
    ctx.roundRect(ix, iy, 52, 52, 12);
    ctx.stroke();

    ctx.beginPath();
    if (idx === 0) {
      ctx.strokeRect(ix + 12, iy + 12, 11, 11);
      ctx.strokeRect(ix + 29, iy + 12, 11, 11);
      ctx.strokeRect(ix + 12, iy + 29, 28, 11);
    } else if (idx === 1) {
      ctx.arc(ix + 26, iy + 19, 7.5, 0, Math.PI * 2);
      ctx.moveTo(ix + 13, iy + 40);
      ctx.quadraticCurveTo(ix + 26, iy + 29, ix + 39, iy + 40);
    } else if (idx === 2) {
      ctx.moveTo(ix + 13, iy + 20);
      ctx.lineTo(ix + 26, iy + 12);
      ctx.lineTo(ix + 39, iy + 20);
      ctx.lineTo(ix + 26, iy + 28);
      ctx.closePath();
      ctx.moveTo(ix + 13, iy + 32);
      ctx.lineTo(ix + 26, iy + 40);
      ctx.lineTo(ix + 39, iy + 32);
    } else if (idx === 3) {
      ctx.arc(ix + 26, iy + 26, 12, 0, Math.PI * 2);
      ctx.moveTo(ix + 26, iy + 14);
      ctx.lineTo(ix + 26, iy + 38);
      ctx.moveTo(ix + 14, iy + 26);
      ctx.lineTo(ix + 38, iy + 26);
    } else if (idx === 4) {
      // Blog / editorial article lines
      ctx.moveTo(ix + 14, iy + 17);
      ctx.lineTo(ix + 38, iy + 17);
      ctx.moveTo(ix + 14, iy + 26);
      ctx.lineTo(ix + 38, iy + 26);
      ctx.moveTo(ix + 14, iy + 35);
      ctx.lineTo(ix + 28, iy + 35);
    } else {
      ctx.moveTo(ix + 12, iy + 18);
      ctx.lineTo(ix + 26, iy + 28);
      ctx.lineTo(ix + 40, iy + 18);
      ctx.moveTo(ix + 12, iy + 36);
      ctx.lineTo(ix + 40, iy + 36);
    }
    ctx.stroke();

    // Label (supports both Arabic and English cleanly)
    ctx.fillStyle = isHover ? (isLight ? "#17191B" : "#E8E3DB") : isLight ? "#292A29" : "#C5BBAA";
    ctx.font = '500 46px "IBM Plex Sans Arabic", "Outfit", sans-serif';
    ctx.textBaseline = "middle";
    ctx.fillText(lang === "ar" ? item.labelAr : item.labelEn, ix + 84, cy + 2);
  });

  // Signature bottom centered hairline bar
  ctx.fillStyle = isLight ? "rgba(112, 93, 70, 0.65)" : "rgba(168, 139, 101, 0.65)";
  ctx.fillRect(w / 2 - 58, h - 118, 116, 4);
}

/**
 * Generates high-craft futuristic digital exhibition display textures for left-wall screens & gallery panels
 */
export function createScreenCanvasTexture(
  exhibit: MuseumExhibitInput,
  index: number,
  maxAniso: number,
  onImageLoaded?: () => void,
): THREE.CanvasTexture {
  const cv = document.createElement("canvas");
  cv.width = 1024;
  cv.height = 1480;
  drawProceduralScreen(cv, exhibit, index);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;

  if (exhibit.image) {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      drawPhotoScreen(cv, img, exhibit, index);
      tex.needsUpdate = true;
      onImageLoaded?.();
    };
    img.src = exhibit.image;
  }

  return tex;
}

function drawPhotoScreen(
  cv: HTMLCanvasElement,
  img: HTMLImageElement,
  exhibit: MuseumExhibitInput,
  index: number,
) {
  const ctx = cv.getContext("2d")!;
  const w = cv.width;
  const h = cv.height;
  ctx.fillStyle = "#0b0d12";
  ctx.fillRect(0, 0, w, h);

  // Center-crop cover draw
  const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const dw = img.naturalWidth * scale;
  const dh = img.naturalHeight * scale;
  ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);

  // Subtle architectural scrim at bottom so display label stays legible
  const scrim = ctx.createLinearGradient(0, h * 0.62, 0, h);
  scrim.addColorStop(0, "rgba(23, 25, 27, 0)");
  scrim.addColorStop(0.65, "rgba(23, 25, 27, 0.78)");
  scrim.addColorStop(1, "rgba(23, 25, 27, 0.96)");
  ctx.fillStyle = scrim;
  ctx.fillRect(0, h * 0.62, w, h * 0.38);

  // Fine top-left Muted Copper index + Warm White bottom title
  ctx.fillStyle = "#A88B65";
  ctx.font = '600 26px "Outfit", sans-serif';
  ctx.textBaseline = "top";
  ctx.fillText(
    `${String(index + 1).padStart(2, "0")} · ${exhibit.discipline.toUpperCase()}`,
    64,
    h - 208,
  );

  ctx.fillStyle = "#E8E3DB";
  ctx.font = '600 62px "Outfit", sans-serif';
  ctx.fillText(exhibit.title, 64, h - 160, w - 128);

  ctx.fillStyle = "#C5BBAA";
  ctx.font = '400 28px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(exhibit.year ? `${exhibit.year} · THABET ALSOHIPY` : "THABET ALSOHIPY", 64, h - 76);
}

function drawProceduralScreen(cv: HTMLCanvasElement, exhibit: MuseumExhibitInput, index: number) {
  const ctx = cv.getContext("2d")!;
  const w = cv.width;
  const h = cv.height;

  // Deep dark tech backdrop
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, "#10141d");
  bg.addColorStop(0.5, "#0a0d14");
  bg.addColorStop(1, "#0d111a");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  if (index === 0) {
    // Screen 1 — Sculptural Silver-Chrome Cybernetic Profile Silhouette (evoking left-most display in reference)
    const halo = ctx.createRadialGradient(w * 0.62, h * 0.42, 40, w * 0.56, h * 0.44, 540);
    halo.addColorStop(0, "rgba(205, 224, 250, 0.28)");
    halo.addColorStop(0.48, "rgba(96, 130, 180, 0.12)");
    halo.addColorStop(1, "rgba(10, 14, 22, 0)");
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, w, h);

    // Sculpted metallic bust silhouette in profile facing right
    ctx.save();
    const metal = ctx.createLinearGradient(w * 0.14, h * 0.18, w * 0.78, h * 0.78);
    metal.addColorStop(0, "#313744");
    metal.addColorStop(0.45, "#7f8b9e");
    metal.addColorStop(0.75, "#e2ebf8");
    metal.addColorStop(1, "#252b36");

    ctx.fillStyle = metal;
    ctx.beginPath();
    ctx.moveTo(w * 0.12, h * 0.92);
    ctx.quadraticCurveTo(w * 0.18, h * 0.66, w * 0.34, h * 0.58);
    ctx.quadraticCurveTo(w * 0.22, h * 0.44, w * 0.27, h * 0.27);
    ctx.bezierCurveTo(w * 0.33, h * 0.13, w * 0.64, h * 0.12, w * 0.71, h * 0.28);
    ctx.lineTo(w * 0.76, h * 0.36);
    ctx.lineTo(w * 0.71, h * 0.42);
    ctx.lineTo(w * 0.73, h * 0.48);
    ctx.quadraticCurveTo(w * 0.67, h * 0.55, w * 0.57, h * 0.56);
    ctx.quadraticCurveTo(w * 0.62, h * 0.72, w * 0.74, h * 0.92);
    ctx.closePath();
    ctx.fill();

    // Precision seam arcs across metallic cranium
    ctx.strokeStyle = "rgba(18, 22, 30, 0.65)";
    ctx.lineWidth = 4;
    for (let k = 0; k < 5; k++) {
      ctx.beginPath();
      ctx.arc(w * 0.46, h * 0.36, 110 + k * 42, -Math.PI * 0.7, Math.PI * 0.2);
      ctx.stroke();
    }

    // Crisp rim highlight along profile contour
    ctx.strokeStyle = "rgba(236, 245, 255, 0.85)";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(w * 0.63, h * 0.17);
    ctx.quadraticCurveTo(w * 0.72, h * 0.24, w * 0.755, h * 0.36);
    ctx.lineTo(w * 0.71, h * 0.42);
    ctx.lineTo(w * 0.728, h * 0.48);
    ctx.stroke();

    // Subtle luminous eye optic
    ctx.fillStyle = "#88D0FF";
    ctx.beginPath();
    ctx.ellipse(w * 0.66, h * 0.34, 16, 7, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (index === 1) {
    // Screen 2 — Luminous Cobalt & Amber Kinetic Infinity Sculpture (evoking center screen in reference)
    const glow = ctx.createRadialGradient(w * 0.5, h * 0.52, 20, w * 0.5, h * 0.52, 460);
    glow.addColorStop(0, "rgba(74, 162, 255, 0.45)");
    glow.addColorStop(0.55, "rgba(28, 76, 172, 0.18)");
    glow.addColorStop(1, "rgba(8, 12, 22, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    // Subtle reflective floor horizon inside screen
    const floorGlow = ctx.createRadialGradient(w * 0.5, h * 0.79, 8, w * 0.5, h * 0.79, 260);
    floorGlow.addColorStop(0, "rgba(255, 198, 120, 0.92)");
    floorGlow.addColorStop(0.35, "rgba(104, 186, 255, 0.45)");
    floorGlow.addColorStop(1, "rgba(10, 14, 24, 0)");
    ctx.fillStyle = floorGlow;
    ctx.fillRect(0, h * 0.62, w, h * 0.32);

    // Figure-8 luminous parametric ribbon curves
    for (let layer = 0; layer < 26; layer++) {
      const offset = (layer - 13) * 3.8;
      ctx.beginPath();
      for (let i = 0; i <= 180; i++) {
        const t = (i / 180) * Math.PI * 2;
        const px = w * 0.5 + Math.sin(t * 2) * (168 + offset * 0.65);
        const py = h * 0.46 + Math.sin(t) * (310 + offset * 0.35);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      const mix = layer / 26;
      ctx.strokeStyle =
        mix > 0.72
          ? `rgba(242, 188, 114, ${0.26 + (1 - Math.abs(mix - 0.82)) * 0.5})`
          : `rgba(116, 196, 255, ${0.14 + Math.sin(mix * Math.PI) * 0.44})`;
      ctx.lineWidth = 3.2;
      ctx.stroke();
    }
  } else if (index === 2) {
    // Screen 3 — Architectural Typographic Statement ("LET'S BUILD TOGETHER")
    const wash = ctx.createLinearGradient(0, 0, w, h);
    wash.addColorStop(0, "#202120");
    wash.addColorStop(1, "#17191B");
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = "#A88B65";
    ctx.fillRect(88, 220, 96, 4);

    ctx.fillStyle = "#E8E3DB";
    ctx.font = '600 112px "Outfit", sans-serif';
    ctx.textBaseline = "top";
    ctx.fillText("LET'S", 88, 280);
    ctx.fillText("BUILD", 88, 404);
    ctx.fillText("TOGETHER", 88, 528);

    ctx.fillStyle = "#C5BBAA";
    ctx.font = '400 34px "Plus Jakarta Sans", sans-serif';
    ctx.fillText("THABET ALSOHIPY", 88, 704);
    ctx.fillText("CREATIVE TECHNOLOGY STUDIO", 88, 756);

    ctx.fillStyle = "rgba(168, 139, 101, 0.58)";
    ctx.fillRect(88, 840, w - 176, 2);

    ctx.fillStyle = "#E8E3DB";
    ctx.font = '500 30px "Outfit", sans-serif';
    ctx.fillText("DESIGN · DEVELOP · INNOVATE", 88, 886);
  } else {
    // Architectural Midnight Bronze studio plate for additional exhibition stops
    const glow = ctx.createRadialGradient(w * 0.8, h * 0.18, 20, w * 0.8, h * 0.18, 520);
    glow.addColorStop(0, "rgba(168, 139, 101, 0.16)");
    glow.addColorStop(1, "rgba(23, 25, 27, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    // Architectural grid lines
    ctx.strokeStyle = "rgba(197, 187, 170, 0.08)";
    ctx.lineWidth = 1.5;
    for (let gx = 96; gx < w; gx += 128) {
      ctx.beginPath();
      ctx.moveTo(gx, 80);
      ctx.lineTo(gx, h - 80);
      ctx.stroke();
    }

    const plate = exhibit.plate;
    ctx.fillStyle = "#A88B65";
    ctx.font = '600 28px "Outfit", sans-serif';
    ctx.textBaseline = "top";
    ctx.fillText((plate?.kicker || exhibit.discipline).toUpperCase(), 88, 168);

    ctx.fillStyle = "#E8E3DB";
    ctx.font = '600 84px "Outfit", sans-serif';
    const heading = plate?.heading || exhibit.title;
    wrapText(ctx, heading, 88, 236, w - 176, 94);

    ctx.fillStyle = "rgba(168, 139, 101, 0.62)";
    ctx.fillRect(88, 476, 180, 3);

    if (plate?.subtitle) {
      ctx.fillStyle = "#C5BBAA";
      ctx.font = '400 34px "Plus Jakarta Sans", sans-serif';
      wrapText(ctx, plate.subtitle, 88, 520, w - 176, 48);
    }

    const lines = plate?.lines ?? [];
    lines.slice(0, 6).forEach((line, li) => {
      const ly = 690 + li * 92;
      ctx.fillStyle = "rgba(197, 187, 170, 0.14)";
      ctx.fillRect(88, ly - 18, w - 176, 1.5);
      ctx.fillStyle = "#A88B65";
      ctx.font = '600 24px "Outfit", sans-serif';
      ctx.fillText(String(li + 1).padStart(2, "0"), 88, ly + 8);
      ctx.fillStyle = "#E8E3DB";
      ctx.font = '500 34px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(line, 152, ly + 4, w - 240);
    });
  }

  // Subtle top-right & bottom exhibition readout on project screens 0..2
  if (index <= 2) {
    ctx.fillStyle = "#A88B65";
    ctx.font = '600 24px "Outfit", sans-serif';
    ctx.textBaseline = "top";
    ctx.fillText(
      `${String(index + 1).padStart(2, "0")} · ${exhibit.discipline.toUpperCase()}`,
      68,
      h - 196,
    );
    ctx.fillStyle = "#E8E3DB";
    ctx.font = '600 52px "Outfit", sans-serif';
    ctx.fillText(exhibit.title, 68, h - 150, w - 136);
  }
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
) {
  const words = text.split(" ");
  let line = "";
  let cy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, cy);
      line = word;
      cy += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, cy);
}

/**
 * Generates luminous holographic blue digital Earth & telemetry grid texture for the back-right globe wall
 */
export function createGlobeWallBackdropTexture(maxAniso: number): THREE.CanvasTexture {
  const cv = document.createElement("canvas");
  cv.width = 1024;
  cv.height = 1024;
  const ctx = cv.getContext("2d")!;
  const w = 1024;
  const h = 1024;

  // Deep cosmic cobalt gradient
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.5, 40, w * 0.5, h * 0.5, 580);
  bg.addColorStop(0, "#154990");
  bg.addColorStop(0.45, "#0a2148");
  bg.addColorStop(0.85, "#061022");
  bg.addColorStop(1, "#040812");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle holographic reticle grid
  ctx.strokeStyle = "rgba(86, 178, 255, 0.12)";
  ctx.lineWidth = 1.5;
  for (let i = 64; i < w; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, h);
    ctx.moveTo(0, i);
    ctx.lineTo(w, i);
    ctx.stroke();
  }

  // Outer glowing atmospheric halo
  const ring = ctx.createRadialGradient(w * 0.5, h * 0.5, 210, w * 0.5, h * 0.5, 360);
  ring.addColorStop(0, "rgba(74, 186, 255, 0.36)");
  ring.addColorStop(0.55, "rgba(38, 128, 240, 0.12)");
  ring.addColorStop(1, "rgba(10, 30, 68, 0)");
  ctx.fillStyle = ring;
  ctx.fillRect(0, 0, w, h);

  // Concentric technical telemetry rings
  [300, 345, 396].forEach((r, idx) => {
    ctx.strokeStyle = idx === 1 ? "rgba(128, 212, 255, 0.36)" : "rgba(82, 168, 255, 0.18)";
    ctx.lineWidth = idx === 1 ? 2.4 : 1.5;
    ctx.setLineDash(idx === 2 ? [16, 14] : []);
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.5, r, 0, Math.PI * 2);
    ctx.stroke();
  });
  ctx.setLineDash([]);

  // Subtle scattered star / data node constellations
  const rand = seededRandom(2026);
  for (let i = 0; i < 160; i++) {
    const sx = rand() * w;
    const sy = rand() * h;
    const sr = 1 + rand() * 2.4;
    ctx.fillStyle = `rgba(148, 222, 255, ${0.22 + rand() * 0.55})`;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle corner studio marks
  ctx.fillStyle = "rgba(148, 216, 255, 0.72)";
  ctx.font = '600 22px "Outfit", sans-serif';
  ctx.fillText("THABET ALSOHIPY · GLOBAL STUDIO", 52, 64);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

/**
 * Generates glowing stylized Earth continent texture for the animated 3D holographic blue globe
 */
export function createEarthHologramTexture(maxAniso: number): THREE.CanvasTexture {
  const cv = document.createElement("canvas");
  cv.width = 1024;
  cv.height = 512;
  const ctx = cv.getContext("2d")!;

  ctx.fillStyle = "#08254d";
  ctx.fillRect(0, 0, 1024, 512);

  // Latitude & longitude glowing lines
  ctx.strokeStyle = "rgba(88, 186, 255, 0.32)";
  ctx.lineWidth = 1.6;
  for (let x = 0; x <= 1024; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }
  for (let y = 0; y <= 512; y += 42.66) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1024, y);
    ctx.stroke();
  }

  // Stylized luminous landmasses (Europe, Africa, Middle East, Asia, Americas, Australia)
  const drawLand = (pts: [number, number][]) => {
    ctx.beginPath();
    pts.forEach(([x, y], i) => {
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.fillStyle = "rgba(92, 198, 255, 0.56)";
    ctx.fill();
    ctx.strokeStyle = "rgba(196, 240, 255, 0.92)";
    ctx.lineWidth = 2.6;
    ctx.stroke();
  };

  // Africa & Arabian Peninsula (centered nicely toward viewer!)
  drawLand([
    [472, 196],
    [548, 192],
    [578, 224],
    [594, 276],
    [562, 344],
    [536, 392],
    [504, 382],
    [492, 312],
    [454, 266],
    [454, 220],
  ]);
  drawLand([
    [570, 188],
    [624, 198],
    [634, 240],
    [592, 254],
    [568, 220],
  ]);
  // Europe
  drawLand([
    [466, 174],
    [492, 130],
    [544, 108],
    [592, 126],
    [588, 174],
    [532, 182],
  ]);
  // Asia
  drawLand([
    [592, 122],
    [720, 102],
    [828, 132],
    [846, 194],
    [790, 248],
    [734, 268],
    [684, 250],
    [640, 224],
    [598, 184],
  ]);
  // North America
  drawLand([
    [126, 108],
    [244, 96],
    [312, 140],
    [274, 206],
    [224, 232],
    [186, 214],
    [146, 166],
  ]);
  // South America
  drawLand([
    [246, 254],
    [312, 272],
    [336, 326],
    [304, 398],
    [272, 424],
    [252, 356],
    [234, 294],
  ]);
  // Australia
  drawLand([
    [784, 316],
    [864, 322],
    [874, 376],
    [814, 386],
    [774, 354],
  ]);

  // Glowing digital city hub nodes
  const nodes: [number, number][] = [
    [596, 214],
    [514, 152],
    [542, 176],
    [246, 162],
    [796, 188],
    [734, 228],
    [530, 352],
    [836, 356],
    [294, 322],
    [612, 228],
  ];
  nodes.forEach(([nx, ny]) => {
    const g = ctx.createRadialGradient(nx, ny, 1, nx, ny, 16);
    g.addColorStop(0, "rgba(235, 252, 255, 1)");
    g.addColorStop(0.4, "rgba(104, 214, 255, 0.7)");
    g.addColorStop(1, "rgba(104, 214, 255, 0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(nx, ny, 16, 0, Math.PI * 2);
    ctx.fill();
  });

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = maxAniso;
  return tex;
}

/**
 * Generates crisp architectural daylight sky backdrop behind the panoramic curved windows
 */
export function createDaylightSkyTexture(): THREE.CanvasTexture {
  const cv = document.createElement("canvas");
  cv.width = 512;
  cv.height = 512;
  const ctx = cv.getContext("2d")!;
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, "#9dc1e2");
  grad.addColorStop(0.32, "#c6dcf0");
  grad.addColorStop(0.68, "#e6eef6");
  grad.addColorStop(0.88, "#f7f5f0");
  grad.addColorStop(1, "#ede9e1");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Soft sunlit atmospheric cloud wisps
  const puff = ctx.createRadialGradient(256, 250, 20, 256, 250, 270);
  puff.addColorStop(0, "rgba(255, 253, 248, 0.72)");
  puff.addColorStop(1, "rgba(255, 253, 248, 0)");
  ctx.fillStyle = puff;
  ctx.fillRect(0, 0, 512, 512);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates serene Midnight Bronze architectural twilight sky backdrop behind the panoramic curved windows
 */
export function createMidnightSkyTexture(): THREE.CanvasTexture {
  const cv = document.createElement("canvas");
  cv.width = 512;
  cv.height = 512;
  const ctx = cv.getContext("2d")!;
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, "#121416");
  grad.addColorStop(0.36, "#17191b");
  grad.addColorStop(0.68, "#222425");
  grad.addColorStop(0.88, "#2d2b28");
  grad.addColorStop(1, "#252422");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle warm-bronze architectural horizon mist (no neon or harsh glare)
  const mist = ctx.createRadialGradient(256, 360, 24, 256, 360, 290);
  mist.addColorStop(0, "rgba(168, 139, 101, 0.14)");
  mist.addColorStop(0.55, "rgba(197, 187, 170, 0.06)");
  mist.addColorStop(1, "rgba(23, 25, 27, 0)");
  ctx.fillStyle = mist;
  ctx.fillRect(0, 0, 512, 512);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates realistic woven satin-weave PBR textures (albedo, micro-weave normal, roughness)
 * for the 3D Republic of Yemen national flag (#CE1126 red, #FFFFFF white, #000000 black).
 */
export function createYemenFlagTextures(
  maxAniso: number,
  tier: QualityTier = "desktop",
): {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture | null;
  roughnessMap: THREE.CanvasTexture | null;
} {
  // 1. High-resolution color/albedo map (exact 3:2 proportion, 3 equal horizontal stripes)
  const w = tier === "desktop" ? 1536 : tier === "flagship" ? 1024 : 768;
  const h = tier === "desktop" ? 1024 : tier === "flagship" ? 682 : 512;
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext("2d")!;

  const bandH = h / 3;

  // Exact official Republic of Yemen horizontal tricolor bands
  ctx.fillStyle = "#CE1126";
  ctx.fillRect(0, 0, w, Math.ceil(bandH));

  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, Math.floor(bandH), w, Math.ceil(bandH));

  ctx.fillStyle = "#000000";
  ctx.fillRect(0, Math.floor(bandH * 2), w, h - Math.floor(bandH * 2));

  // Fine woven textile warp & weft micro-grain for physical satin-cloth authenticity
  ctx.save();
  for (let y = 0; y < h; y += 4) {
    ctx.fillStyle = y % 8 === 0 ? "rgba(255,255,255,0.018)" : "rgba(0,0,0,0.02)";
    ctx.fillRect(0, y, w, 1.5);
  }
  for (let x = 0; x < w; x += 6) {
    ctx.fillStyle = x % 12 === 0 ? "rgba(255,255,255,0.014)" : "rgba(0,0,0,0.014)";
    ctx.fillRect(x, 0, 1.5, h);
  }
  ctx.restore();

  // Subtle stitched horizontal panel seams between red/white and white/black stripes
  [Math.round(bandH), Math.round(bandH * 2)].forEach((sy) => {
    ctx.strokeStyle = "rgba(0,0,0,0.16)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, sy);
    ctx.lineTo(w, sy);
    ctx.stroke();

    ctx.strokeStyle = "rgba(255,255,255,0.12)";
    ctx.lineWidth = 1;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(0, sy + 2);
    ctx.lineTo(w, sy + 2);
    ctx.stroke();
    ctx.setLineDash([]);
  });

  // Subtle reinforced hoist heading & double-stitched hem border along perimeter
  const hoistGrad = ctx.createLinearGradient(0, 0, 34, 0);
  hoistGrad.addColorStop(0, "rgba(255,255,255,0.09)");
  hoistGrad.addColorStop(0.7, "rgba(0,0,0,0.06)");
  hoistGrad.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = hoistGrad;
  ctx.fillRect(0, 0, 34, h);

  ctx.strokeStyle = "rgba(255,255,255,0.18)";
  ctx.lineWidth = 1.5;
  ctx.setLineDash([7, 5]);
  ctx.strokeRect(18, 12, w - 30, h - 24);
  ctx.setLineDash([]);

  // Subtle grommet reinforcement rings printed at hoist corners (backed by 3D chrome eyelets)
  const grommetY = [34, h - 34];
  grommetY.forEach((gy) => {
    ctx.fillStyle = "rgba(25,28,34,0.55)";
    ctx.beginPath();
    ctx.arc(28, gy, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(230,235,242,0.85)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(28, gy, 11, 0, Math.PI * 2);
    ctx.stroke();
  });

  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAniso;

  if (tier === "lite") {
    return { map, normalMap: null, roughnessMap: null };
  }

  // 2. Procedural woven twill fabric micro-normal map (linear space — desktop & flagship)
  const nSize = 256;
  const nCv = document.createElement("canvas");
  nCv.width = nSize;
  nCv.height = nSize;
  const nCtx = nCv.getContext("2d")!;
  const nImg = nCtx.createImageData(nSize, nSize);
  const nd = nImg.data;
  for (let py = 0; py < nSize; py++) {
    for (let px = 0; px < nSize; px++) {
      const weaveX = Math.sin((px / nSize) * Math.PI * 64 + (py % 4) * 0.8);
      const weaveY = Math.cos((py / nSize) * Math.PI * 64);
      const nx = weaveX * 0.22;
      const ny = weaveY * 0.22;
      const idx = (py * nSize + px) * 4;
      nd[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      nd[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      nd[idx + 2] = 248;
      nd[idx + 3] = 255;
    }
  }
  nCtx.putImageData(nImg, 0, 0);
  const normalMap = new THREE.CanvasTexture(nCv);
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(9, 6);
  normalMap.anisotropy = maxAniso;

  // 3. Procedural satin-fabric roughness map (linear space, subtle luster variation)
  const rCv = document.createElement("canvas");
  rCv.width = nSize;
  rCv.height = nSize;
  const rCtx = rCv.getContext("2d")!;
  const rImg = rCtx.createImageData(nSize, nSize);
  const rd = rImg.data;
  for (let py = 0; py < nSize; py++) {
    for (let px = 0; px < nSize; px++) {
      const thread = Math.sin((px / nSize) * Math.PI * 64) * Math.cos((py / nSize) * Math.PI * 64);
      const val = Math.round(112 + thread * 18); // ~0.37 - 0.51 satin sheen range
      const idx = (py * nSize + px) * 4;
      rd[idx] = val;
      rd[idx + 1] = val;
      rd[idx + 2] = val;
      rd[idx + 3] = 255;
    }
  }
  rCtx.putImageData(rImg, 0, 0);
  const roughnessMap = new THREE.CanvasTexture(rCv);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(9, 6);
  roughnessMap.anisotropy = maxAniso;

  return { map, normalMap, roughnessMap };
}
