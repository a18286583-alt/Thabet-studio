import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

import type { MuseumApi, MuseumExhibitInput, MuseumOptions, MuseumPlan } from "@/lib/museum/engine";

import {
  createCentralSculptureAssembly,
  createFuturisticSkyline,
  createHolographicGlobeInstallation,
  createIndoorTree,
  createLoungeFurnitureGroup,
  createTaMonogram3D,
  createVitrinePedestal,
  type StudioMaterials,
} from "./geometry";
import {
  createBrandWallDecalTexture,
  createCalacattaOroFloorMaps,
  createDaylightSkyTexture,
  createFuturisticCeilingMaps,
  createGeometricStoneWallMaps,
  createKioskTexture,
  createMidnightSkyTexture,
  createScreenCanvasTexture,
  drawBrandWallDecal,
  drawKioskCanvas,
  KIOSK_ITEMS,
  type BrandWallIdentity,
  type QualityTier,
} from "./textures";

export interface StudioOptions extends MuseumOptions {
  identity: BrandWallIdentity;
  initialTheme?: "light" | "dark";
  initialLang?: "ar" | "en";
  onBrandAction?: () => void;
  onKioskSelect?: (sheetId: string) => void;
}

interface StopDef {
  id: string;
  c: [number, number, number]; // exhibit focal point
  n: [number, number, number]; // outward normal
  w: number;
  h: number;
  camPos: [number, number, number]; // comfortable viewing position
  camLook: [number, number, number]; // comfortable viewing target
  s: number; // arc parameter along scroll path
  mesh?: THREE.Mesh | undefined;
}

// Reusable module-level math objects (zero GC in render loop)
const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _vC = new THREE.Vector3();
const _raycaster = new THREE.Raycaster();
const _ndc = new THREE.Vector2();
const _targetQuat = new THREE.Quaternion();
const _lookMat = new THREE.Matrix4();
const _up = new THREE.Vector3(0, 1, 0);

interface HardwareProfile {
  isSoftwareGl: boolean;
  tier: QualityTier;
}

/**
 * 3-Tier Hardware Detection:
 *  - "desktop":  Verified REAL computer (immune to mobile "Desktop Site" mode spoofing).
 *  - "flagship": Modern high-end mobile (Snapdragon 8/7+ Adreno 7xx/8xx, Dimensity 9xxx,
 *                Exynos Xclipse 9xx, modern iPhone/iPad, or high-RAM 8GB+ octa-core Android).
 *  - "lite":     Mid-range/budget phones, older tablets, or software WebGL renderers.
 */
function detectHardwareProfile(): HardwareProfile {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return { isSoftwareGl: false, tier: "desktop" };
  }

  let gpuRenderer = "";
  let isSoftwareGl = false;
  try {
    const cv = document.createElement("canvas");
    const gl = cv.getContext("webgl2") || cv.getContext("webgl");
    if (!gl) {
      isSoftwareGl = true;
    } else {
      const ext = gl.getExtension("WEBGL_debug_renderer_info");
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      gpuRenderer = String(gl.getParameter(param) ?? "");
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpuRenderer);
    }
  } catch {
    isSoftwareGl = false;
  }

  if (isSoftwareGl) {
    return { isSoftwareGl: true, tier: "lite" };
  }

  const nav = navigator as Navigator & {
    userAgentData?: { mobile?: boolean };
    deviceMemory?: number;
  };
  const ua = nav.userAgent || "";
  const platform = nav.platform || "";
  const cores = nav.hardwareConcurrency || 0;
  const memGb = nav.deviceMemory || 0;
  const dpr = window.devicePixelRatio || 1;

  // 1. Hardware input capabilities (unspoofable by mobile "Request Desktop Site")
  const hasFinePointer = window.matchMedia("(pointer: fine)").matches;
  const hasHover = window.matchMedia("(hover: hover)").matches;
  const hasCoarsePrimary = window.matchMedia("(pointer: coarse)").matches;
  const hasNoHover = window.matchMedia("(hover: none)").matches;

  // 2. Mobile GPU signature check (remains mobile GPU even in Desktop Site mode)
  const isMobileGpu =
    /Adreno|Mali-|Mali\b|PowerVR|Immortalis|Xclipse|Tegra|Vivante|VideoCore|Maleoon|SGX|Apple A\d+/i.test(
      gpuRenderer,
    );

  // 3. Mobile OS / Client Hints / iPadOS desktop-spoof detection
  const isMobileClientHint = nav.userAgentData?.mobile === true;
  const isMobileUa =
    /Android|iPhone|iPad|iPod|Mobile|IEMobile|Opera Mini|BlackBerry|Silk|Kindle|PlayBook/i.test(ua);
  const isIpadDesktopSpoof =
    (/Macintosh/i.test(ua) || platform === "MacIntel") && (nav.maxTouchPoints || 0) > 1;
  const isTouchAppleGpu = /Apple GPU/i.test(gpuRenderer) && (nav.maxTouchPoints || 0) > 0;

  // 4. True physical screen dimensions (phones in Desktop Site scale innerWidth to 980px+,
  //    but window.screen keeps the phone's small physical CSS width ~360-440px)
  const screenShort = Math.min(window.screen?.width || 0, window.screen?.height || 0);
  const screenLong = Math.max(window.screen?.width || 0, window.screen?.height || 0);
  const isPhoneSizedPhysicalScreen = screenShort > 0 && (screenShort < 640 || screenLong < 960);

  const isRealDesktop =
    hasFinePointer &&
    hasHover &&
    !hasCoarsePrimary &&
    !hasNoHover &&
    !isMobileGpu &&
    !isMobileClientHint &&
    !isMobileUa &&
    !isIpadDesktopSpoof &&
    !isTouchAppleGpu &&
    !isPhoneSizedPhysicalScreen;

  if (isRealDesktop) {
    return { isSoftwareGl: false, tier: "desktop" };
  }

  // 5. Flagship mobile detection (Snapdragon 8/7+ Gen, Dimensity 9xxx, Exynos Xclipse, modern iPhone/iPad, 8GB+ Android)
  const isBudgetGpu =
    /Adreno\s*(?:\(TM\)\s*)?(?:[345]\d{2}|6[0123]\d)|Mali-(?:T|G[345]\d\b)|PowerVR\s*(?:GE|Rogue)/i.test(
      gpuRenderer,
    );
  const isFlagshipAndroidGpu =
    /Adreno\s*(?:\(TM\)\s*)?(?:[78]\d{2}|6[6789]\d)|Immortalis-G[789]\d{2}|Mali-G7[12]\d|Mali-G9\d{2}|Xclipse\s*9\d{2}|Maleoon\s*9\d{2}/i.test(
      gpuRenderer,
    );
  const isModernAppleMobile =
    (/iPhone|iPad/i.test(ua) || isIpadDesktopSpoof || isTouchAppleGpu) &&
    dpr >= 2 &&
    screenLong >= 812 &&
    (cores === 0 || cores >= 6);
  const isHighSpecAndroid = !isBudgetGpu && memGb >= 8 && cores >= 8;

  const tier: QualityTier =
    isFlagshipAndroidGpu || isModernAppleMobile || isHighSpecAndroid ? "flagship" : "lite";

  return { isSoftwareGl: false, tier };
}

function damp(current: number, target: number, lambda: number, dt: number): number {
  return THREE.MathUtils.lerp(current, target, 1 - Math.exp(-lambda * dt));
}

function makeGlowTube(points: THREE.Vector3[], radius: number, mat: THREE.Material): THREE.Mesh {
  const curve = new THREE.CatmullRomCurve3(points, false, "catmullrom", 0.05);
  const geo = new THREE.TubeGeometry(curve, Math.max(24, points.length * 14), radius, 8, false);
  return new THREE.Mesh(geo, mat);
}

/**
 * Builds the immersive futuristic Three.js Creative Technology Studio for THABET ALSOHIPY.
 */
export function createStudioEngine(
  canvas: HTMLCanvasElement,
  options: StudioOptions,
): MuseumApi | null {
  const { isSoftwareGl, tier: initialTier } = detectHardwareProfile();
  let activeTier: QualityTier = initialTier;
  const isDesktop = initialTier === "desktop";
  const isLite = initialTier === "lite";

  if (typeof document !== "undefined") {
    document.documentElement.dataset["deviceTier"] = activeTier;
  }

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !isSoftwareGl && !isLite,
      powerPreference: isLite ? "default" : "high-performance",
      alpha: false,
    });
  } catch {
    return null;
  }

  let currentTheme: "light" | "dark" = options.initialTheme ?? "dark";
  let currentLang: "ar" | "en" = options.initialLang ?? "ar";

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = currentTheme === "light" ? 1.04 : 1.0;
  renderer.setPixelRatio(
    isSoftwareGl
      ? 1
      : Math.min(
          window.devicePixelRatio || 1,
          isDesktop ? 2 : initialTier === "flagship" ? 1.5 : 1.15,
        ),
  );
  renderer.shadowMap.enabled = isDesktop;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const maxAniso = isSoftwareGl
    ? 1
    : isDesktop
      ? Math.min(16, renderer.capabilities.getMaxAnisotropy())
      : initialTier === "flagship"
        ? Math.min(6, renderer.capabilities.getMaxAnisotropy())
        : 2;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(currentTheme === "light" ? "#eef1f5" : "#17191b");
  scene.fog = new THREE.FogExp2(
    currentTheme === "light" ? "#f2efe9" : "#1a1c1e",
    currentTheme === "light" ? 0.0082 : 0.0108,
  );

  // Mandatory Studio IBL Environment Map enhanced with concentric golden overhead LED rings
  // so clearcoat Calacatta Oro marble floor & brushed metallic ceiling reflect the studio rings naturally
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new RoomEnvironment();
  const envRingMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color("#ffdca6").multiplyScalar(5.5),
  });
  const envOuterRing = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.24, 12, 64), envRingMat);
  envOuterRing.rotation.x = Math.PI / 2;
  envOuterRing.position.set(0, 6.2, 0);
  envScene.add(envOuterRing);
  const envInnerRing = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.18, 12, 64), envRingMat);
  envInnerRing.rotation.x = Math.PI / 2;
  envInnerRing.position.set(0, 5.4, 0);
  envScene.add(envInnerRing);

  const envRT = pmrem.fromScene(
    envScene,
    isDesktop ? 0.02 : initialTier === "flagship" ? 0.026 : 0.032,
  );
  envOuterRing.geometry.dispose();
  envInnerRing.geometry.dispose();
  envRingMat.dispose();
  scene.environment = envRT.texture;
  scene.environmentIntensity = currentTheme === "light" ? 1.18 : 0.92;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(52, 16 / 9, 0.15, 140);
  camera.rotation.order = "YXZ";

  // ---------------------------------------------------------------------------
  // 1. SHARED ARCHITECTURAL PBR MATERIALS
  //    - Walls: Geometric Stone Wall (Normal 0.74, Roughness 0.65-0.80)
  //    - Ceiling: Futuristic Metallic Titanium/Gunmetal (Metalness 0.90, Roughness 0.25-0.35, Anisotropic)
  // ---------------------------------------------------------------------------
  const stoneWallMaps = createGeometricStoneWallMaps(maxAniso, initialTier);
  const travertineMat = new THREE.MeshStandardMaterial({
    color: currentTheme === "light" ? "#f5f1ea" : "#b8afa2",
    map: stoneWallMaps.map,
    normalMap: stoneWallMaps.normalMap,
    normalScale: new THREE.Vector2(0.74, 0.74),
    roughnessMap: stoneWallMaps.roughnessMap,
    roughness: 1.0,
    metalness: 0.06,
    envMapIntensity: 0.68,
  });

  const ceilingMaps = createFuturisticCeilingMaps(maxAniso, initialTier);
  const travertineCeilingMat = isDesktop
    ? new THREE.MeshPhysicalMaterial({
        color: currentTheme === "light" ? "#a6aab2" : "#8d929a",
        map: ceilingMaps.map,
        normalMap: ceilingMaps.normalMap,
        normalScale: new THREE.Vector2(0.55, 0.55),
        roughnessMap: ceilingMaps.roughnessMap,
        roughness: 1.0,
        metalness: 0.9,
        anisotropy: 0.78,
        anisotropyRotation: 0,
        clearcoat: 0.18,
        clearcoatRoughness: 0.28,
        emissive: new THREE.Color("#ffe0b2"),
        emissiveMap: ceilingMaps.emissiveMap,
        emissiveIntensity: 0.85,
        envMapIntensity: 1.4,
      })
    : new THREE.MeshStandardMaterial({
        color: currentTheme === "light" ? "#a6aab2" : "#8d929a",
        map: ceilingMaps.map,
        normalMap: ceilingMaps.normalMap,
        normalScale: new THREE.Vector2(0.55, 0.55),
        roughnessMap: ceilingMaps.roughnessMap,
        roughness: 1.0,
        metalness: 0.9,
        emissive: new THREE.Color("#ffe0b2"),
        emissiveMap: ceilingMaps.emissiveMap,
        emissiveIntensity: 0.85,
        envMapIntensity: 1.35,
      });

  const archFasciaMat = new THREE.MeshStandardMaterial({
    color: currentTheme === "light" ? "#5c6066" : "#42464c",
    metalness: 0.88,
    roughness: 0.3,
    envMapIntensity: 1.28,
  });

  const makeMetalMat = (cfg: {
    color: string;
    metalness: number;
    roughness: number;
    clearcoat: number;
    clearcoatRoughness: number;
    envMapIntensity?: number;
  }) =>
    isLite
      ? new THREE.MeshStandardMaterial({
          color: cfg.color,
          metalness: cfg.metalness,
          roughness: cfg.roughness,
          envMapIntensity: cfg.envMapIntensity ?? 1.1,
        })
      : new THREE.MeshPhysicalMaterial({
          color: cfg.color,
          metalness: cfg.metalness,
          roughness: cfg.roughness,
          clearcoat: cfg.clearcoat,
          clearcoatRoughness: cfg.clearcoatRoughness,
          envMapIntensity: cfg.envMapIntensity ?? 1.15,
        });

  const mats: StudioMaterials = {
    darkBronze: makeMetalMat({
      color: currentTheme === "light" ? "#3b342b" : "#302a23",
      metalness: 0.84,
      roughness: 0.28,
      clearcoat: 0.28,
      clearcoatRoughness: 0.26,
    }),
    champagneGold: makeMetalMat({
      color: currentTheme === "light" ? "#d6b77a" : "#a88b65",
      metalness: currentTheme === "light" ? 0.95 : 0.92,
      roughness: currentTheme === "light" ? 0.16 : 0.22,
      clearcoat: 0.48,
      clearcoatRoughness: 0.18,
      envMapIntensity: currentTheme === "light" ? 1.48 : 1.25,
    }),
    sculptureMetal: makeMetalMat({
      color: currentTheme === "light" ? "#d6b77a" : "#705d46",
      metalness: 0.94,
      roughness: 0.2,
      clearcoat: 0.55,
      clearcoatRoughness: 0.16,
      envMapIntensity: 1.35,
    }),
    sculptureAccent: makeMetalMat({
      color: currentTheme === "light" ? "#a88b65" : "#292a29",
      metalness: 0.9,
      roughness: 0.24,
      clearcoat: 0.35,
      clearcoatRoughness: 0.2,
      envMapIntensity: 1.25,
    }),
    podiumSurface: makeMetalMat({
      color: currentTheme === "light" ? "#ebe5da" : "#252624",
      metalness: currentTheme === "light" ? 0.18 : 0.42,
      roughness: currentTheme === "light" ? 0.26 : 0.34,
      clearcoat: 0.45,
      clearcoatRoughness: 0.22,
    }),
    amberLed: new THREE.MeshStandardMaterial({
      color: currentTheme === "light" ? "#f5e7ce" : "#e8d7be",
      emissive: new THREE.Color(currentTheme === "light" ? "#d4b27a" : "#a88b65"),
      emissiveIntensity: currentTheme === "light" ? 1.9 : 1.45,
      roughness: 0.24,
      metalness: 0,
      toneMapped: false,
    }),
    charcoalFabric: new THREE.MeshStandardMaterial({
      color: currentTheme === "light" ? "#dcd5c9" : "#292a29",
      roughness: 0.88,
      metalness: 0.04,
    }),
    rugSurface: new THREE.MeshStandardMaterial({
      color: currentTheme === "light" ? "#e8e3da" : "#202120",
      roughness: 0.92,
      metalness: 0.03,
    }),
    obsidianGlass: makeMetalMat({
      color: currentTheme === "light" ? "#262c36" : "#151719",
      metalness: 0.42,
      roughness: 0.1,
      clearcoat: 0.9,
      clearcoatRoughness: 0.08,
    }),
    clearGlass: new THREE.MeshStandardMaterial({
      color: "#d9dfe6",
      metalness: 0.08,
      roughness: 0.08,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    }),
    darkStone: new THREE.MeshStandardMaterial({
      color: currentTheme === "light" ? "#dfd8cc" : "#242524",
      roughness: 0.7,
      metalness: 0.08,
    }),
  };

  // ---------------------------------------------------------------------------
  // 2. POLISHED CALACATTA ORO MARBLE FLOOR (Roughness 0.05-0.12, Metalness 0.0, Clearcoat 1.0)
  // ---------------------------------------------------------------------------
  const calacattaFloorMaps = createCalacattaOroFloorMaps(maxAniso, initialTier);

  const floorW = 38;
  const floorD = 44;

  const marbleOverlayMat = new THREE.MeshPhysicalMaterial({
    color: currentTheme === "light" ? "#f8f6f2" : "#ded8ce",
    map: calacattaFloorMaps.map,
    normalMap: calacattaFloorMaps.normalMap,
    normalScale: new THREE.Vector2(0.08, 0.08),
    roughnessMap: calacattaFloorMaps.roughnessMap,
    roughness: 1.0,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    ior: 1.54,
    reflectivity: 1.0,
    envMapIntensity: currentTheme === "light" ? 1.24 : 1.42,
  });
  const marbleFloorGeo = new THREE.PlaneGeometry(floorW, floorD);
  if (!isLite) marbleFloorGeo.computeTangents();
  const marbleFloor = new THREE.Mesh(marbleFloorGeo, marbleOverlayMat);
  marbleFloor.rotation.x = -Math.PI / 2;
  marbleFloor.position.set(0.5, 0, -1.0);
  marbleFloor.receiveShadow = isDesktop;
  scene.add(marbleFloor);

  // ---------------------------------------------------------------------------
  // 3. ARCHITECTURAL SHELL — STEPPED LEFT GEOMETRIC STONE WALL, MEZZANINE, METALLIC CEILING
  // ---------------------------------------------------------------------------
  // Left architectural stone wall with exact stepped diagonal profile (brand wall -> exhibition gallery)
  const leftWallShape = new THREE.Shape();
  leftWallShape.moveTo(-11.5, 0); // far left z = +11.5 (mapped along -z via rotation)
  leftWallShape.lineTo(13.2, 0); // far back z = -13.2
  leftWallShape.lineTo(13.2, 5.25); // exhibition wall top
  leftWallShape.lineTo(-0.45, 5.25); // diagonal knee cleanly before Screen 1
  leftWallShape.lineTo(-1.95, 7.65); // angled rise right after Brand Wall
  leftWallShape.lineTo(-11.5, 8.1); // top edge at foreground-left
  leftWallShape.closePath();

  const leftWallGeo = new THREE.ExtrudeGeometry(leftWallShape, {
    depth: 0.5,
    bevelEnabled: false,
  });
  // World-meter UVs (1 tile = 6.4m x 3.6m exact 16:9 ratio matching Geometric-Stone-Wall texture)
  const lwPos = leftWallGeo.attributes["position"];
  const lwUv = leftWallGeo.attributes["uv"];
  if (lwPos && lwUv) {
    for (let i = 0; i < lwPos.count; i++) {
      lwUv.setXY(i, (lwPos.getX(i) + 11.5) / 6.4, lwPos.getY(i) / 3.6);
    }
    lwUv.needsUpdate = true;
  }
  const leftWallMesh = new THREE.Mesh(leftWallGeo, travertineMat);
  leftWallMesh.rotation.y = Math.PI / 2; // +shapeX maps to -Z, extrusion goes toward +X
  leftWallMesh.position.set(-7.65, 0, 0);
  leftWallMesh.receiveShadow = true;
  scene.add(leftWallMesh);

  // Iconic continuous warm-amber recessed LED cove strip tracing the exact left-wall profile
  const leftLedStrip = makeGlowTube(
    [
      new THREE.Vector3(-7.13, 0.18, 8.85),
      new THREE.Vector3(-7.13, 7.82, 8.85),
      new THREE.Vector3(-7.13, 7.6, 1.95),
      new THREE.Vector3(-7.13, 5.28, 0.45),
      new THREE.Vector3(-7.13, 5.28, -12.6),
    ],
    0.036,
    mats.amberLed,
  );
  scene.add(leftLedStrip);

  // Subtle angled bottom amber plinth accent along foreground-left brand wall (behind lounge)
  const lowerSkirtLed = makeGlowTube(
    [
      new THREE.Vector3(-7.12, 1.22, 7.65),
      new THREE.Vector3(-7.12, 0.22, 1.4),
      new THREE.Vector3(-7.12, 0.18, -11.8),
    ],
    0.024,
    mats.amberLed,
  );
  scene.add(lowerSkirtLed);

  // Recessed Upper Second-Floor Studio Mezzanine above the exhibition wall (z = +1.5..-13.0, y = 5.3..9.1)
  const mezBackMat = new THREE.MeshStandardMaterial({
    color: currentTheme === "light" ? "#d9d2c7" : "#17191b",
    roughness: 0.74,
  });
  const mezBack = new THREE.Mesh(new THREE.BoxGeometry(0.4, 4.1, 16.5), mezBackMat);
  mezBack.position.set(-10.2, 7.25, -5.6);
  scene.add(mezBack);

  const mezFloorMat = new THREE.MeshStandardMaterial({
    color: currentTheme === "light" ? "#cec6b9" : "#252624",
    roughness: 0.58,
  });
  const mezFloor = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.24, 16.5), mezFloorMat);
  mezFloor.position.set(-8.6, 5.2, -5.6);
  scene.add(mezFloor);

  // Mezzanine warm interior architectural light strips
  const mezLed = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 13.6), mats.amberLed);
  mezLed.position.set(-9.1, 8.35, -5.8);
  scene.add(mezLed);

  // Mezzanine glass balustrade & dark bronze mullions
  const mezGlass = new THREE.Mesh(new THREE.PlaneGeometry(14.0, 1.3), mats.clearGlass);
  mezGlass.rotation.y = Math.PI / 2;
  mezGlass.position.set(-7.16, 5.95, -6.2);
  scene.add(mezGlass);

  for (let mz = 0.2; mz >= -12.4; mz -= 2.52) {
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.07, 3.9, 0.07), mats.darkBronze);
    mullion.position.set(-7.22, 7.25, mz);
    scene.add(mullion);
  }
  const mezHandrail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 14.0), mats.darkBronze);
  mezHandrail.position.set(-7.18, 6.62, -6.2);
  scene.add(mezHandrail);

  // Back-left dark architectural column framing the foreground entrance
  const leftColumn = new THREE.Mesh(new THREE.BoxGeometry(1.4, 9.6, 2.2), mats.darkStone);
  leftColumn.position.set(-7.5, 4.8, 10.65);
  scene.add(leftColumn);

  // Helper: normalize BoxGeometry UVs to consistent world-meter stone block scale (6.4m x 3.6m, 16:9)
  const applyWorldStoneUvs = (geo: THREE.BoxGeometry, w: number, h: number, d: number) => {
    const pos = geo.attributes["position"];
    const norm = geo.attributes["normal"];
    const uv = geo.attributes["uv"];
    if (!pos || !norm || !uv) return;
    for (let i = 0; i < pos.count; i++) {
      const nx = Math.abs(norm.getX(i));
      const ny = Math.abs(norm.getY(i));
      const px = pos.getX(i);
      const py = pos.getY(i);
      const pz = pos.getZ(i);
      if (nx > 0.5) {
        uv.setXY(i, (pz + d * 0.5) / 6.4, (py + h * 0.5) / 3.6);
      } else if (ny > 0.5) {
        uv.setXY(i, (px + w * 0.5) / 6.4, (pz + d * 0.5) / 3.6);
      } else {
        uv.setXY(i, (px + w * 0.5) / 6.4, (py + h * 0.5) / 3.6);
      }
    }
    uv.needsUpdate = true;
  };

  // Right architectural geometric stone wall & promenade enclosure
  const rightWallGeo = new THREE.BoxGeometry(0.6, 9.6, 28);
  applyWorldStoneUvs(rightWallGeo, 0.6, 9.6, 28);
  const rightWall = new THREE.Mesh(rightWallGeo, travertineMat);
  rightWall.position.set(10.6, 4.8, -1.8);
  rightWall.receiveShadow = true;
  scene.add(rightWall);

  // Rear-right architectural geometric stone wing framing the Blue Digital Globe wall
  const rearRightWallGeo = new THREE.BoxGeometry(8.2, 5.6, 0.55);
  applyWorldStoneUvs(rearRightWallGeo, 8.2, 5.6, 0.55);
  const rearRightWall = new THREE.Mesh(rearRightWallGeo, travertineMat);
  rearRightWall.position.set(7.5, 2.8, -12.5);
  rearRightWall.rotation.y = -0.18;
  rearRightWall.receiveShadow = true;
  scene.add(rearRightWall);

  // Futuristic Brushed Metallic Titanium/Gunmetal Ceiling with Anisotropic Tangents
  const ceilingSlabGeo = new THREE.PlaneGeometry(24, 38);
  ceilingSlabGeo.computeTangents();
  const ceilingSlab = new THREE.Mesh(ceilingSlabGeo, travertineCeilingMat);
  ceilingSlab.rotation.x = Math.PI / 2;
  ceilingSlab.position.set(1.2, 9.15, -1.0);
  scene.add(ceilingSlab);

  // Sculpted sweeping right-side curved brushed gunmetal arch fascia
  const archPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 36; i++) {
    const t = i / 36;
    const ang = -0.25 + t * (Math.PI * 0.88);
    const ax = 1.6 + Math.cos(ang) * 7.7;
    const ay = 4.2 + Math.sin(ang) * 4.85;
    const az = -3.8 + Math.cos(ang * 0.9) * 8.2;
    archPts.push(new THREE.Vector3(ax, Math.max(0.2, ay), az));
  }
  const archCurve = new THREE.CatmullRomCurve3(archPts);
  const archBeam = new THREE.Mesh(
    new THREE.TubeGeometry(archCurve, 64, 0.42, 12, false),
    archFasciaMat,
  );
  scene.add(archBeam);

  // Continuous warm-amber glowing cove rim hugging the inside of the sweeping right ceiling arch
  const archLedPts = archPts.map((p) => new THREE.Vector3(p.x - 0.32, p.y - 0.16, p.z + 0.08));
  const archLedCove = makeGlowTube(archLedPts, 0.068, mats.amberLed);
  scene.add(archLedCove);

  // Recessed dark acoustic track ring around ceiling aperture
  const ceilingTrack = new THREE.Mesh(new THREE.TorusGeometry(6.35, 0.18, 12, 96), mats.darkBronze);
  ceilingTrack.rotation.x = Math.PI / 2;
  ceilingTrack.position.set(2.0, 8.92, -4.4);
  scene.add(ceilingTrack);

  // ---------------------------------------------------------------------------
  // 4. TWO SUSPENDED CONCENTRIC AMBER LED CHANDELIER RINGS
  // ---------------------------------------------------------------------------
  const chandelierGroup = new THREE.Group();
  chandelierGroup.position.set(2.0, 0, -4.4);

  const buildLedRing = (radius: number, yPos: number, tube: number, cables: number) => {
    const ringHousing = new THREE.Mesh(
      new THREE.TorusGeometry(radius, tube * 1.45, 16, 110),
      mats.darkBronze,
    );
    ringHousing.rotation.x = Math.PI / 2;
    ringHousing.position.y = yPos + tube * 0.65;
    chandelierGroup.add(ringHousing);

    const ringGlow = new THREE.Mesh(
      new THREE.TorusGeometry(radius, tube * 0.92, 14, 110),
      mats.amberLed,
    );
    ringGlow.rotation.x = Math.PI / 2;
    ringGlow.position.y = yPos;
    chandelierGroup.add(ringGlow);

    const cableH = 9.15 - yPos;
    const cableMat = new THREE.MeshStandardMaterial({
      color: "#3d3a36",
      metalness: 0.7,
      roughness: 0.4,
    });
    for (let c = 0; c < cables; c++) {
      const a = (c / cables) * Math.PI * 2 + 0.35;
      const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, cableH, 6), cableMat);
      cable.position.set(Math.cos(a) * radius, yPos + cableH * 0.5, Math.sin(a) * radius);
      chandelierGroup.add(cable);
    }
  };

  buildLedRing(4.15, 7.28, 0.068, 6);
  buildLedRing(2.15, 6.22, 0.056, 4);
  scene.add(chandelierGroup);

  // ---------------------------------------------------------------------------
  // 5. PANORAMIC CURVED FLOOR-TO-CELLING GLASS WINDOWS & FUTURISTIC SKYLINE
  // ---------------------------------------------------------------------------
  const daylightSkyTex = createDaylightSkyTexture();
  const midnightSkyTex = createMidnightSkyTexture();
  const skyBackdropMat = new THREE.MeshBasicMaterial({
    map: currentTheme === "light" ? daylightSkyTex : midnightSkyTex,
    side: THREE.BackSide,
    fog: false,
  });
  const skyBackdrop = new THREE.Mesh(
    new THREE.CylinderGeometry(38, 38, 36, 48, 1, true, Math.PI * 0.62, Math.PI * 0.82),
    skyBackdropMat,
  );
  skyBackdrop.position.set(1.5, 10.5, -6.0);
  scene.add(skyBackdrop);

  const skyline = createFuturisticSkyline();
  scene.add(skyline);

  // Panoramic curved architectural window grid mullions & horizontal transoms (z ≈ -14.8)
  const winGroup = new THREE.Group();
  const winRadius = 15.8;
  const winCenterZ = -0.2;
  const winStartAng = -Math.PI * 0.72;
  const winEndAng = -Math.PI * 0.24;
  const vCols = 11;

  for (let i = 0; i <= vCols; i++) {
    const a = THREE.MathUtils.lerp(winStartAng, winEndAng, i / vCols);
    const mx = 1.6 + Math.cos(a) * winRadius;
    const mz = winCenterZ + Math.sin(a) * winRadius;
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.09, 9.6, 0.14), mats.darkBronze);
    mullion.position.set(mx, 4.8, mz);
    mullion.rotation.y = -a + Math.PI / 2;
    winGroup.add(mullion);
  }

  // Horizontal window transoms
  [1.4, 3.1, 4.75, 6.45, 8.15].forEach((ty) => {
    const pts: THREE.Vector3[] = [];
    for (let j = 0; j <= 24; j++) {
      const a = THREE.MathUtils.lerp(winStartAng, winEndAng, j / 24);
      pts.push(
        new THREE.Vector3(1.6 + Math.cos(a) * winRadius, ty, winCenterZ + Math.sin(a) * winRadius),
      );
    }
    const bar = makeGlowTube(pts, 0.042, mats.darkBronze);
    winGroup.add(bar);
  });

  // Exterior terrace walkway & greenery visible beyond the panoramic window
  const terraceWalkMat = new THREE.MeshStandardMaterial({
    color: currentTheme === "light" ? "#b6b1aa" : "#252624",
    roughness: 0.74,
  });
  const terraceWalk = new THREE.Mesh(new THREE.BoxGeometry(20, 0.35, 2.2), terraceWalkMat);
  terraceWalk.position.set(1.5, 4.5, -16.8);
  winGroup.add(terraceWalk);

  const extTree1 = createIndoorTree(mats, 0.95);
  extTree1.position.set(7.8, 4.55, -16.6);
  winGroup.add(extTree1);

  const extTree2 = createIndoorTree(mats, 0.72);
  extTree2.position.set(-4.2, 4.55, -16.7);
  winGroup.add(extTree2);

  scene.add(winGroup);

  // ---------------------------------------------------------------------------
  // 6. ARCHITECTURAL BRAND WALL — THABET ALSOHIPY + 3D T/A MONOGRAM + CTA BUTTON
  // ---------------------------------------------------------------------------
  const brandGroup = new THREE.Group();
  brandGroup.position.set(-7.11, 3.7, 3.8);
  brandGroup.rotation.y = Math.PI / 2;

  // Custom 3D extruded geometric T/A Monogram mounted in physical relief on left side of brand wall
  const taMonogram3D = createTaMonogram3D(mats);
  taMonogram3D.position.set(-2.05, 0.42, 0.01);
  taMonogram3D.scale.setScalar(1.08);
  brandGroup.add(taMonogram3D);

  // High-DPI stone-mounted architectural typography + "Explore My Work →" button
  let currentIdentity: BrandWallIdentity = { ...options.identity };
  let brandButtonHovered = false;
  const brandDecalTex = createBrandWallDecalTexture(
    currentIdentity,
    maxAniso,
    false,
    currentLang,
    currentTheme,
  );
  const brandDecalMat = new THREE.MeshBasicMaterial({
    map: brandDecalTex,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const brandDecalMesh = new THREE.Mesh(new THREE.PlaneGeometry(6.35, 3.175), brandDecalMat);
  brandDecalMesh.position.set(0.32, -0.04, 0.015);
  brandGroup.add(brandDecalMesh);

  // Invisible raycast proxy directly over the "Explore My Work →" wall button
  const brandBtnProxy = new THREE.Mesh(
    new THREE.PlaneGeometry(1.75, 0.45),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  brandBtnProxy.position.set(0.45, -0.78, 0.05);
  brandBtnProxy.userData = { kind: "brand-cta" };
  brandGroup.add(brandBtnProxy);
  scene.add(brandGroup);

  // Foreground-left indoor uplit tree & glass vitrine pedestal
  const frontTree = createIndoorTree(mats, 1.15);
  frontTree.position.set(-6.3, 0, 7.6);
  scene.add(frontTree);

  const vitrine = createVitrinePedestal(mats);
  vitrine.position.set(-5.9, 0, 6.2);
  scene.add(vitrine);

  // ---------------------------------------------------------------------------
  // 7. CENTRAL 3D REPUBLIC OF YEMEN FLAG ON STAINLESS STEEL FLAGPOLE + PRESERVED PODIUM & RINGS
  // ---------------------------------------------------------------------------
  const sculpture = createCentralSculptureAssembly(mats, maxAniso, initialTier);
  sculpture.root.position.set(2.1, 0, -4.5);
  scene.add(sculpture.root);

  // Foreground-left circular rug, curved charcoal lounge sofa, ottoman & coffee table
  const lounge = createLoungeFurnitureGroup(mats);
  lounge.position.set(-1.95, 0, 3.05);
  scene.add(lounge);

  // ---------------------------------------------------------------------------
  // 8. BACK-RIGHT BLUE ILLUMINATED DIGITAL GLOBE INSTALLATION
  // ---------------------------------------------------------------------------
  const globeInstall = createHolographicGlobeInstallation(mats, maxAniso);
  globeInstall.root.position.set(7.4, 2.75, -12.0);
  globeInstall.root.rotation.y = -0.18;
  scene.add(globeInstall.root);

  const globeTreeLeft = createIndoorTree(mats, 0.56);
  globeTreeLeft.position.set(4.1, 0, -11.4);
  scene.add(globeTreeLeft);

  const globeTreeRight = createIndoorTree(mats, 0.62);
  globeTreeRight.position.set(9.45, 0, -10.8);
  scene.add(globeTreeRight);

  // ---------------------------------------------------------------------------
  // 9. FOREGROUND-RIGHT STANDING ILLUMINATED DIRECTORY MONOLITH (INTERACTIVE)
  // ---------------------------------------------------------------------------
  const kioskGroup = new THREE.Group();
  kioskGroup.position.set(7.75, 2.28, 5.6);
  kioskGroup.rotation.y = -0.62;

  const kioskW = 2.38;
  const kioskH = 4.22;
  const kioskD = 0.24;

  const kioskBody = new THREE.Mesh(new THREE.BoxGeometry(kioskW, kioskH, kioskD), mats.darkBronze);
  kioskBody.castShadow = true;
  kioskBody.receiveShadow = true;
  kioskGroup.add(kioskBody);

  // Warm-amber continuous glowing perimeter LED frame around the obsidian monolith
  const kw2 = kioskW * 0.5 + 0.015;
  const kh2 = kioskH * 0.5 + 0.015;
  const kioskPerimeterLed = makeGlowTube(
    [
      new THREE.Vector3(-kw2, -kh2, 0.04),
      new THREE.Vector3(kw2, -kh2, 0.04),
      new THREE.Vector3(kw2, kh2, 0.04),
      new THREE.Vector3(-kw2, kh2, 0.04),
      new THREE.Vector3(-kw2, -kh2, 0.04),
    ],
    0.024,
    mats.amberLed,
  );
  kioskGroup.add(kioskPerimeterLed);

  let hoveredKioskIdx = -1;
  const kioskTex = createKioskTexture(maxAniso, -1, currentTheme, currentLang);
  const kioskFaceMat = new THREE.MeshStandardMaterial({
    map: kioskTex,
    emissive: new THREE.Color("#ffffff"),
    emissiveMap: kioskTex,
    emissiveIntensity: currentTheme === "light" ? 0.34 : 0.72,
    roughness: 0.16,
    metalness: 0.08,
  });
  const kioskFace = new THREE.Mesh(
    new THREE.PlaneGeometry(kioskW - 0.06, kioskH - 0.06),
    kioskFaceMat,
  );
  kioskFace.position.z = kioskD * 0.5 + 0.008;
  kioskFace.userData = { kind: "kiosk" };
  kioskGroup.add(kioskFace);
  scene.add(kioskGroup);

  // ---------------------------------------------------------------------------
  // 10. EXHIBITION DISPLAY STOPS (6 PORTFOLIO SCREENS + 5 SECTION STOPS)
  // ---------------------------------------------------------------------------
  // Stops 0..2: Three iconic framed digital displays on the main left travertine wall (exact reference layout!)
  // Stops 3..5: Additional portfolio digital displays along the rear-left / right exhibition wings
  // Stop 6: About Me (sculptural atrium monograph)
  // Stop 7: Skills (Blue Digital Globe installation)
  // Stop 8: Services (right promenade architectural display)
  // Stop 9: Social Identity (right promenade digital identity display)
  // Stop 10: Contact (Standing Illuminated Obsidian Monolith)
  const stopConfigs: {
    c: [number, number, number];
    n: [number, number, number];
    w: number;
    h: number;
    camPos: [number, number, number];
    camLook: [number, number, number];
    hasScreen: boolean;
  }[] = [
    // 0: Portfolio Work 01 (Main left wall front screen)
    {
      c: [-7.08, 2.52, -1.1],
      n: [1, 0, 0],
      w: 2.38,
      h: 3.38,
      camPos: [-2.1, 2.15, -0.7],
      camLook: [-7.08, 2.52, -1.1],
      hasScreen: true,
    },
    // 1: Portfolio Work 02 (Main left wall center screen)
    {
      c: [-7.08, 2.52, -4.6],
      n: [1, 0, 0],
      w: 2.28,
      h: 3.28,
      camPos: [-2.1, 2.15, -4.25],
      camLook: [-7.08, 2.52, -4.6],
      hasScreen: true,
    },
    // 2: Portfolio Work 03 (Main left wall far screen)
    {
      c: [-7.08, 2.52, -8.0],
      n: [1, 0, 0],
      w: 2.16,
      h: 3.12,
      camPos: [-2.2, 2.15, -7.65],
      camLook: [-7.08, 2.52, -8.0],
      hasScreen: true,
    },
    // 3: Portfolio Work 04 (Far left gallery continuation)
    {
      c: [-7.08, 2.48, -11.15],
      n: [1, 0, 0],
      w: 2.04,
      h: 2.94,
      camPos: [-2.4, 2.12, -10.65],
      camLook: [-7.08, 2.48, -11.15],
      hasScreen: true,
    },
    // 4: Portfolio Work 05 (Right-rear promenade north display)
    {
      c: [10.22, 2.52, -8.2],
      n: [-1, 0, 0],
      w: 2.22,
      h: 3.16,
      camPos: [5.4, 2.15, -8.1],
      camLook: [10.22, 2.52, -8.2],
      hasScreen: true,
    },
    // 5: Portfolio Work 06 (Right-rear promenade mid display)
    {
      c: [10.22, 2.52, -4.6],
      n: [-1, 0, 0],
      w: 2.22,
      h: 3.16,
      camPos: [5.5, 2.15, -4.6],
      camLook: [10.22, 2.52, -4.6],
      hasScreen: true,
    },
    // 6: About Me — Central Sculpture & Studio Philosophy Vista
    {
      c: [2.1, 2.85, -4.5],
      n: [0, 0, 1],
      w: 3.4,
      h: 4.6,
      camPos: [-0.85, 2.05, -0.55],
      camLook: [2.1, 2.85, -4.5],
      hasScreen: false,
    },
    // 7: Skills — Illuminated Blue Holographic Globe Wall
    {
      c: [7.4, 2.75, -12.0],
      n: [-0.18, 0, 0.98],
      w: 4.9,
      h: 4.15,
      camPos: [5.85, 2.28, -6.1],
      camLook: [7.4, 2.75, -12.0],
      hasScreen: false,
    },
    // 8: Services — Right Architectural Wing Display
    {
      c: [10.22, 2.52, -1.0],
      n: [-1, 0, 0],
      w: 2.28,
      h: 3.22,
      camPos: [5.45, 2.15, -1.1],
      camLook: [10.22, 2.52, -1.0],
      hasScreen: true,
    },
    // 9: Social Identity — Right Architectural Wing Display
    {
      c: [10.22, 2.52, 2.6],
      n: [-1, 0, 0],
      w: 2.28,
      h: 3.22,
      camPos: [5.4, 2.15, 2.5],
      camLook: [10.22, 2.52, 2.6],
      hasScreen: true,
    },
    // 10: Contact — Standing Obsidian Directory Monolith
    {
      c: [7.75, 2.28, 5.6],
      n: [-0.58, 0, 0.81],
      w: 2.38,
      h: 4.22,
      camPos: [4.6, 2.08, 9.8],
      camLook: [7.75, 2.28, 5.6],
      hasScreen: false,
    },
  ];

  const screenMeshes: (THREE.Mesh | null)[] = [];
  const screenTextures: (THREE.CanvasTexture | null)[] = [];
  const pickables: THREE.Object3D[] = [brandBtnProxy, kioskFace];

  // Add sculpture & globe click proxies so clicking either monumental landmark opens About / Skills!
  const sculptureHitProxy = new THREE.Mesh(
    new THREE.CylinderGeometry(1.7, 1.7, 5.2, 16),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  sculptureHitProxy.position.set(2.1, 2.8, -4.5);
  sculptureHitProxy.userData = { kind: "stop", index: 6 };
  scene.add(sculptureHitProxy);
  pickables.push(sculptureHitProxy);

  const globeHitProxy = new THREE.Mesh(
    new THREE.PlaneGeometry(5.0, 4.2),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  globeHitProxy.position.set(7.4, 2.75, -11.5);
  globeHitProxy.rotation.y = -0.18;
  globeHitProxy.userData = { kind: "stop", index: 7 };
  scene.add(globeHitProxy);
  pickables.push(globeHitProxy);

  const buildExhibitDisplays = (exhibits: MuseumExhibitInput[]) => {
    stopConfigs.forEach((cfg, i) => {
      if (!cfg.hasScreen) {
        screenMeshes[i] = null;
        screenTextures[i] = null;
        return;
      }
      const exhibit = exhibits[i] ?? {
        id: `stop-${i}`,
        image: "",
        title: `Exhibit ${i + 1}`,
        discipline: "Studio",
        year: "2026",
      };
      const tex = createScreenCanvasTexture(exhibit, i, maxAniso);
      screenTextures[i] = tex;

      const group = new THREE.Group();
      group.position.set(cfg.c[0], cfg.c[1], cfg.c[2]);
      group.rotation.y = Math.atan2(cfg.n[0], cfg.n[2]);

      // Deep dark-bronze architectural frame housing
      const frameMesh = new THREE.Mesh(
        new THREE.BoxGeometry(cfg.w + 0.18, cfg.h + 0.18, 0.16),
        mats.darkBronze,
      );
      frameMesh.position.z = -0.06;
      frameMesh.castShadow = true;
      group.add(frameMesh);

      // Subtle warm champagne-gold top hairline accent bar
      const topBar = new THREE.Mesh(
        new THREE.BoxGeometry(cfg.w + 0.12, 0.024, 0.18),
        mats.champagneGold,
      );
      topBar.position.set(0, cfg.h * 0.5 + 0.08, -0.05);
      group.add(topBar);

      // Luminous digital display glass surface
      const screenMat = new THREE.MeshStandardMaterial({
        map: tex,
        emissive: new THREE.Color("#ffffff"),
        emissiveMap: tex,
        emissiveIntensity: 0.78,
        roughness: 0.14,
        metalness: 0.08,
      });
      const screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(cfg.w, cfg.h), screenMat);
      screenMesh.position.z = 0.03;
      screenMesh.userData = { kind: "stop", index: i };
      group.add(screenMesh);

      scene.add(group);
      screenMeshes[i] = screenMesh;
      pickables.push(screenMesh);
    });
  };

  buildExhibitDisplays(options.exhibits);

  // ---------------------------------------------------------------------------
  // 11. ARCHITECTURAL LIGHTING RIG (Midnight Bronze Warm Atmospheric + Authentic Flag Gallery Key)
  // ---------------------------------------------------------------------------
  // Balanced warm-silver / dark-bronze hemisphere global bounce fill
  const hemiLight = new THREE.HemisphereLight(
    currentTheme === "light" ? "#eef5fc" : "#c5bbaa",
    currentTheme === "light" ? "#d8cbb8" : "#4a3e30",
    currentTheme === "light"
      ? isLite
        ? 1.48
        : initialTier === "flagship"
          ? 1.36
          : 1.28
      : isLite
        ? 0.92
        : initialTier === "flagship"
          ? 0.74
          : 0.64,
  );
  scene.add(hemiLight);

  // Primary directional architectural light entering from panoramic glass window (casts 2K soft shadows on real desktop)
  const keyLight = new THREE.DirectionalLight(
    currentTheme === "light" ? "#fffaf0" : "#e8e3db",
    currentTheme === "light" ? 2.2 : isLite ? 1.65 : initialTier === "flagship" ? 1.48 : 1.38,
  );
  keyLight.position.set(4.5, 10.5, -16.5);
  keyLight.target.position.set(-1.5, 0.5, 2.5);
  if (isDesktop) {
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 40;
    keyLight.shadow.camera.left = -15;
    keyLight.shadow.camera.right = 15;
    keyLight.shadow.camera.top = 13;
    keyLight.shadow.camera.bottom = -13;
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.normalBias = 0.02;
  }
  scene.add(keyLight);
  scene.add(keyLight.target);

  // Controlled warm-bronze chandelier downlight over the central podium & rings
  const ringLightTop = new THREE.PointLight(
    currentTheme === "light" ? "#f2d6a8" : "#d8c3a5",
    currentTheme === "light" ? 20 : isLite ? 19 : 15,
    26,
    1.45,
  );
  ringLightTop.position.set(2.0, 6.9, -4.4);
  scene.add(ringLightTop);

  // Architectural indirect wall graze light illuminating the THABET ALSOHIPY stone brand wall
  const brandWallLight = new THREE.PointLight(
    currentTheme === "light" ? "#fae4c3" : "#d9ccb8",
    currentTheme === "light" ? 18 : 15,
    20,
    1.45,
  );
  brandWallLight.position.set(-4.0, 4.5, 4.0);
  scene.add(brandWallLight);

  // Flagship + Real Desktop accent lights (4 extra lights giving flagship phones full gallery depth & flag brilliance)
  const ceilingFrontLight = new THREE.PointLight(
    currentTheme === "light" ? "#f7e2be" : "#e2c9a2",
    currentTheme === "light" ? 13 : 11,
    22,
    1.5,
  );
  ceilingFrontLight.position.set(1.2, 7.1, 5.4);

  const podiumWarmLight = new THREE.PointLight(
    currentTheme === "light" ? "#e6c289" : "#c5a882",
    currentTheme === "light" ? 12 : 8.5,
    14,
    1.5,
  );
  podiumWarmLight.position.set(2.1, 1.05, -3.3);

  const flagAccentLight = new THREE.PointLight(
    "#ffffff",
    currentTheme === "light" ? 4.5 : 10.5,
    9.5,
    1.55,
  );
  flagAccentLight.position.set(1.1, 4.35, -1.9);

  const globeBlueLight = new THREE.PointLight(
    currentTheme === "light" ? "#76a9d8" : "#8ea4b8",
    currentTheme === "light" ? 15 : 11,
    16,
    1.5,
  );
  globeBlueLight.position.set(6.5, 2.85, -10.0);

  // Real-Desktop-only architectural micro lights (12 total lights on verified desktop computers)
  const flagRimLight = new THREE.PointLight(
    currentTheme === "light" ? "#fff6e6" : "#f0dec2",
    currentTheme === "light" ? 6.5 : 8.5,
    11,
    1.5,
  );
  flagRimLight.position.set(3.4, 4.6, -6.2);

  const rightGalleryLight = new THREE.PointLight(
    currentTheme === "light" ? "#faebd2" : "#dcc8aa",
    currentTheme === "light" ? 14 : 11.5,
    20,
    1.45,
  );
  rightGalleryLight.position.set(6.8, 4.8, -1.8);

  const treeUplight = new THREE.PointLight(
    currentTheme === "light" ? "#e6c289" : "#b89c78",
    currentTheme === "light" ? 8.5 : 7.5,
    8.5,
    1.5,
  );
  treeUplight.position.set(-6.0, 1.15, 7.5);

  const kioskLight = new THREE.PointLight(
    currentTheme === "light" ? "#f2d097" : "#c5bbaa",
    currentTheme === "light" ? 10 : 9,
    12,
    1.5,
  );
  kioskLight.position.set(6.3, 2.4, 6.4);

  const flagshipAccentLights = [
    ceilingFrontLight,
    podiumWarmLight,
    flagAccentLight,
    globeBlueLight,
  ];
  const desktopOnlyLights = [flagRimLight, rightGalleryLight, treeUplight, kioskLight];

  const syncLightRigForTier = (nextTier: QualityTier) => {
    const useFlagshipLights = nextTier === "flagship" || nextTier === "desktop";
    const useDesktopLights = nextTier === "desktop";
    flagshipAccentLights.forEach((l) => {
      if (useFlagshipLights && !l.parent) scene.add(l);
      else if (!useFlagshipLights && l.parent) scene.remove(l);
    });
    desktopOnlyLights.forEach((l) => {
      if (useDesktopLights && !l.parent) scene.add(l);
      else if (!useDesktopLights && l.parent) scene.remove(l);
    });
    const isLight = currentTheme === "light";
    hemiLight.intensity = isLight
      ? nextTier === "lite"
        ? 1.48
        : nextTier === "flagship"
          ? 1.36
          : 1.28
      : nextTier === "lite"
        ? 0.92
        : nextTier === "flagship"
          ? 0.74
          : 0.64;
    keyLight.intensity = isLight
      ? 2.2
      : nextTier === "lite"
        ? 1.65
        : nextTier === "flagship"
          ? 1.48
          : 1.38;
    ringLightTop.intensity = isLight ? 20 : nextTier === "lite" ? 19 : 15;
  };

  syncLightRigForTier(activeTier);

  // ---------------------------------------------------------------------------
  // 12. SCROLL-DRIVEN CAMERA PATH (Catmull-Rom Trajectory + Exact Reference Start)
  // ---------------------------------------------------------------------------
  // Entrance waypoint at s = 0 frames the full panoramic architectural studio vista
  const entryPos = new THREE.Vector3(1.55, 2.02, 16.6);
  const entryLook = new THREE.Vector3(0.35, 2.88, -4.6);

  const waypoints: { pos: THREE.Vector3; look: THREE.Vector3; stopIndex: number }[] = [
    { pos: entryPos.clone(), look: entryLook.clone(), stopIndex: -1 },
    // Glide smoothly past left digital displays 0, 1, 2, 3
    {
      pos: new THREE.Vector3(-2.35, 2.08, -0.1),
      look: new THREE.Vector3(-7.08, 2.52, -1.1),
      stopIndex: 0,
    },
    {
      pos: new THREE.Vector3(-2.35, 2.08, -3.8),
      look: new THREE.Vector3(-7.08, 2.52, -4.6),
      stopIndex: 1,
    },
    {
      pos: new THREE.Vector3(-2.35, 2.08, -7.25),
      look: new THREE.Vector3(-7.08, 2.52, -8.0),
      stopIndex: 2,
    },
    {
      pos: new THREE.Vector3(-2.5, 2.06, -10.2),
      look: new THREE.Vector3(-7.08, 2.48, -11.15),
      stopIndex: 3,
    },
    // Orbit around the monumental twisted bronze ribbon sculpture (About Me)
    {
      pos: new THREE.Vector3(-0.3, 2.12, -10.5),
      look: new THREE.Vector3(2.1, 2.85, -4.5),
      stopIndex: 6,
    },
    // Approach the Illuminated Blue Digital Globe (Skills)
    {
      pos: new THREE.Vector3(5.3, 2.22, -6.75),
      look: new THREE.Vector3(7.4, 2.75, -12.0),
      stopIndex: 7,
    },
    // Promenade along right architectural wing (Works 4 & 5, Services, Socials)
    {
      pos: new THREE.Vector3(5.35, 2.12, -8.05),
      look: new THREE.Vector3(10.22, 2.52, -8.2),
      stopIndex: 4,
    },
    {
      pos: new THREE.Vector3(5.45, 2.12, -4.55),
      look: new THREE.Vector3(10.22, 2.52, -4.6),
      stopIndex: 5,
    },
    {
      pos: new THREE.Vector3(5.45, 2.12, -0.95),
      look: new THREE.Vector3(10.22, 2.52, -1.0),
      stopIndex: 8,
    },
    {
      pos: new THREE.Vector3(5.4, 2.12, 2.55),
      look: new THREE.Vector3(10.22, 2.52, 2.6),
      stopIndex: 9,
    },
    // Arrive before the standing obsidian Directory Monolith (Contact)
    {
      pos: new THREE.Vector3(4.6, 2.08, 9.8),
      look: new THREE.Vector3(7.75, 2.28, 5.6),
      stopIndex: 10,
    },
  ];

  const posCurve = new THREE.CatmullRomCurve3(
    waypoints.map((w) => w.pos),
    false,
    "centripetal",
    0.5,
  );
  const lookCurve = new THREE.CatmullRomCurve3(
    waypoints.map((w) => w.look),
    false,
    "centripetal",
    0.5,
  );

  const TOTAL_S = 100;
  const waypointCount = waypoints.length - 1;
  const stopParamMap = new Map<number, number>();
  waypoints.forEach((wp, idx) => {
    if (wp.stopIndex >= 0) {
      stopParamMap.set(wp.stopIndex, (idx / waypointCount) * TOTAL_S);
    }
  });

  const stops: StopDef[] = stopConfigs.map((cfg, i) => ({
    id: options.exhibits[i]?.id ?? `stop-${i}`,
    c: cfg.c,
    n: cfg.n,
    w: cfg.w,
    h: cfg.h,
    camPos: cfg.camPos,
    camLook: cfg.camLook,
    s: stopParamMap.get(i) ?? ((i + 1) / (stopConfigs.length + 1)) * TOTAL_S,
    mesh: screenMeshes[i] ?? undefined,
  }));

  // Ordered tour sequence matching the spatial path
  const tourOrder = waypoints.filter((w) => w.stopIndex >= 0).map((w) => w.stopIndex);

  // Camera & Scroll Interaction State
  let sCur = 0;
  let sTarget = 0;
  let velocity = 0;
  let lookYawOff = 0;
  let lookPitchOff = 0;
  let pointerX = 0;
  let pointerY = 0;
  let insetShare = 0;
  let insetCur = 0;

  let focusIndex = -1;
  let focusBlend = 0;
  let focusGoal = 0;
  let focusResolver: (() => void) | null = null;
  let lastActive = -99;

  const camPosCur = entryPos.clone();
  const camLookCur = entryLook.clone();

  // Resize & Responsive Dynamic FOV (wide architectural lens at start -> natural path FOV on move)
  let viewW = 1;
  let viewH = 1;
  let baseFov = 52;
  let startFov = 68;
  const updateSize = () => {
    const rect = canvas.getBoundingClientRect();
    viewW = Math.max(1, Math.round(rect.width || window.innerWidth));
    viewH = Math.max(1, Math.round(rect.height || window.innerHeight));
    renderer.setSize(viewW, viewH, false);
    const aspect = viewW / viewH;
    camera.aspect = aspect;
    baseFov = aspect < 0.85 ? 64 : aspect < 1.25 ? 56 : 52;
    startFov = aspect < 0.85 ? 78 : aspect < 1.25 ? 72 : 68;
    const introWeight = (1 - THREE.MathUtils.smoothstep(sCur, 0, 9.5)) * (1 - focusBlend);
    camera.fov = THREE.MathUtils.lerp(baseFov, startFov, introWeight);
    camera.updateProjectionMatrix();
  };
  updateSize();

  const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(updateSize) : null;
  ro?.observe(canvas);
  window.addEventListener("resize", updateSize);

  const onContextLost = (e: Event) => {
    e.preventDefault();
  };
  canvas.addEventListener("webglcontextlost", onContextLost);

  // Raycast helper for exhibits, brand wall CTA button, and standing directory monolith rows
  const raycastHit = (nx: number, ny: number) => {
    _ndc.set(nx, ny);
    _raycaster.setFromCamera(_ndc, camera);
    const hits = _raycaster.intersectObjects(pickables, false);
    return hits[0] ?? null;
  };

  const getKioskRowFromUv = (uv: THREE.Vector2 | undefined): number => {
    if (!uv) return -1;
    // Canvas y = (1 - uv.y) * 1360; rows centered at 266 + idx * 152
    const py = (1 - uv.y) * 1360;
    for (let i = 0; i < KIOSK_ITEMS.length; i++) {
      const cy = 266 + i * 152;
      if (Math.abs(py - cy) <= 58) return i;
    }
    return -1;
  };

  // Floor-plan export for the miniature studio map UI
  const routeSamples: [number, number][] = [];
  for (let i = 0; i <= 48; i++) {
    const p = posCurve.getPoint(i / 48);
    routeSamples.push([p.x, p.z]);
  }
  const museumPlan: MuseumPlan = {
    walls: [
      [
        [-7.2, 11.2],
        [-7.2, -13.2],
        [10.2, -13.2],
        [10.2, 11.2],
      ],
    ],
    solids: [[-7.6, -7.1, -13.2, 11.2]],
    circles: [
      [2.1, -4.5, 1.3],
      [-1.95, 3.05, 1.15],
    ],
    plinths: [[2.1, -4.5, 3.15]],
    arches: [[-7.2, 10.2, -13.2]],
    route: routeSamples,
    works: stops.map((st) => ({
      x: st.c[0],
      z: st.c[2],
      nx: st.n[0],
      nz: st.n[2],
      w: st.w,
      s: st.s,
    })),
  };

  // ---------------------------------------------------------------------------
  // 13. RENDER LOOP (Software-WebGL Paced + Zero GC)
  // ---------------------------------------------------------------------------
  let destroyed = false;
  let frameId = 0;
  let lastTime = performance.now();
  let elapsed = 0;
  let readyFired = false;

  const afterDraw = (cb: () => void) => {
    const gl = renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync !== "function") {
      frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (destroyed) return;
      const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (state === gl.UNSIGNALED) {
        frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        frameId = window.setTimeout(cb, 75);
      }
    };
    frameId = window.setTimeout(poll, 5);
  };

  let lastMoveT = -1;
  let lastMoveYaw = -999;

  // Silent Real-Time Adaptive FPS Auto-Tuner (auto-upgrades smooth phones & protects struggling devices)
  let adaptiveWarmup = 16;
  let adaptiveSamples = 0;
  let adaptiveSumMs = 0;
  let adaptiveStage = 0; // 0 = initial calibration, 1 = safety re-check, 2 = locked
  let adaptiveCooldownFrames = 0;

  const applyRuntimeTier = (nextTier: QualityTier) => {
    if (nextTier === activeTier) return;
    activeTier = nextTier;
    const dpr = window.devicePixelRatio || 1;
    if (nextTier === "lite") {
      renderer.setPixelRatio(Math.min(dpr, 1.15));
      renderer.shadowMap.enabled = false;
      keyLight.castShadow = false;
      sculpture.setFlagInterval(0.036);
    } else if (nextTier === "flagship") {
      renderer.setPixelRatio(Math.min(dpr, 1.45));
      renderer.shadowMap.enabled = false;
      keyLight.castShadow = false;
      sculpture.setFlagInterval(0.022);
    }
    syncLightRigForTier(nextTier);
    if (typeof document !== "undefined") {
      document.documentElement.dataset["deviceTier"] = nextTier;
    }
    updateSize();
  };

  let renderPaused = true;

  const tick = () => {
    if (destroyed) return;
    if (typeof document !== "undefined" && document.hidden) {
      lastTime = performance.now();
      frameId = window.setTimeout(tick, 220);
      return;
    }
    const now = performance.now();
    const rawMs = now - lastTime;
    const dt = Math.min(0.05, Math.max(0.001, rawMs / 1000));
    lastTime = now;
    elapsed += dt;

    // Sample real active frame times for silent Adaptive FPS auto-tuning (only after preloader clears)
    if (!renderPaused && !isSoftwareGl && adaptiveStage < 2 && rawMs > 4 && rawMs < 240) {
      if (adaptiveWarmup > 0) {
        adaptiveWarmup--;
      } else if (adaptiveCooldownFrames > 0) {
        adaptiveCooldownFrames--;
      } else {
        adaptiveSumMs += rawMs;
        adaptiveSamples++;
        if (adaptiveSamples >= 75) {
          const avgFps = 1000 / (adaptiveSumMs / adaptiveSamples);
          if (adaptiveStage === 0) {
            if (activeTier === "flagship" && avgFps < 36) {
              applyRuntimeTier("lite");
            } else if (activeTier === "lite" && avgFps >= 54) {
              applyRuntimeTier("flagship");
            } else if (activeTier === "desktop" && avgFps < 28) {
              // Gentle fallback for older integrated-GPU laptops while staying desktop tier
              renderer.shadowMap.enabled = false;
              keyLight.castShadow = false;
              renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
              updateSize();
            }
            adaptiveStage = 1;
            adaptiveCooldownFrames = 140;
          } else {
            // Second safety check: if an upgraded or flagship device dips under heavy scrolling, step down smoothly
            if (activeTier === "flagship" && avgFps < 34) {
              applyRuntimeTier("lite");
            }
            adaptiveStage = 2;
          }
          adaptiveSamples = 0;
          adaptiveSumMs = 0;
        }
      }
    }

    // Gentle living studio motion: Yemen flag flows in the breeze, orbital rings & blue globe revolve
    sculpture.updateFlag(elapsed);
    sculpture.ringsGroup.rotation.y = Math.sin(elapsed * 0.22) * 0.26;
    if (sculpture.orbitalRings[0]) sculpture.orbitalRings[0].rotation.z = 0.18 + elapsed * 0.12;
    if (sculpture.orbitalRings[1]) sculpture.orbitalRings[1].rotation.z = -0.22 - elapsed * 0.15;

    globeInstall.globeSphere.rotation.y = -0.35 + elapsed * 0.24;
    globeInstall.outerRingA.rotation.z = 0.25 + elapsed * 0.28;
    globeInstall.outerRingB.rotation.z = 0.4 - elapsed * 0.22;

    // Silky, weighted scroll momentum & fluid spline damping
    if (Math.abs(velocity) > 0.004 && focusGoal === 0) {
      sTarget = THREE.MathUtils.clamp(sTarget + velocity * dt * 1.12, 0, TOTAL_S);
      velocity *= Math.exp(-3.1 * dt);
    } else {
      velocity = 0;
    }

    sCur = damp(sCur, sTarget, 2.35, dt);
    insetCur = damp(insetCur, insetShare, 5.2, dt);

    // Focus transition blending
    focusBlend = damp(focusBlend, focusGoal, 4.4, dt);
    if (focusResolver && Math.abs(focusBlend - focusGoal) < 0.025) {
      const done = focusResolver;
      focusResolver = null;
      done();
    }

    // Smooth dynamic lens: wide panoramic FOV at start, easing naturally into path FOV as you move
    const introWeight = (1 - THREE.MathUtils.smoothstep(sCur, 0, 9.5)) * (1 - focusBlend);
    const targetFov = THREE.MathUtils.lerp(baseFov, startFov, introWeight);
    const nextFov = damp(camera.fov, targetFov, 3.6, dt);
    if (Math.abs(nextFov - camera.fov) > 0.01) {
      camera.fov = nextFov;
      camera.updateProjectionMatrix();
    }

    // Smooth camera position & gaze along the spline
    const t = THREE.MathUtils.clamp(sCur / TOTAL_S, 0, 1);
    posCurve.getPoint(t, _vA);
    lookCurve.getPoint(t, _vB);

    if (focusIndex >= 0 && focusBlend > 0.001) {
      const st = stops[focusIndex];
      if (st) {
        _vC.set(st.camPos[0], st.camPos[1], st.camPos[2]);
        _vA.lerp(_vC, focusBlend);
        _vC.set(st.camLook[0], st.camLook[1], st.camLook[2]);
        _vB.lerp(_vC, focusBlend);
      }
    }

    // Subtle pointer parallax & manual drag look offset (calmed when focused on a drawer sheet)
    const freeLook = 1 - focusBlend;
    lookYawOff = damp(lookYawOff, 0, 1.35, dt);
    lookPitchOff = damp(lookPitchOff, 0, 1.5, dt);

    camPosCur.lerp(_vA, 1 - Math.exp(-3.6 * dt));
    camLookCur.lerp(_vB, 1 - Math.exp(-3.8 * dt));

    camera.position.copy(camPosCur);
    _lookMat.lookAt(camera.position, camLookCur, _up);
    _targetQuat.setFromRotationMatrix(_lookMat);
    camera.quaternion.copy(_targetQuat);

    // Apply subtle interactive pointer look + drag look
    const pxYaw = (-pointerX * 0.036 + lookYawOff) * freeLook;
    const pyPitch = (pointerY * 0.02 + lookPitchOff) * freeLook;
    camera.rotateY(pxYaw);
    camera.rotateX(pyPitch);

    // Horizontal frustum offset when the monograph drawer is open (left in RTL Arabic, right in LTR English)
    if (insetCur > 0.002) {
      const dirSign = currentLang === "ar" ? -1 : 1;
      camera.setViewOffset(
        viewW,
        viewH,
        Math.round(viewW * insetCur * 0.45 * dirSign),
        0,
        viewW,
        viewH,
      );
    } else {
      camera.clearViewOffset();
    }

    // Determine active exhibit stop (-1 welcome atrium, -2 walking corridor, >=0 near stop)
    let activeIdx = -2;
    if (sCur < 3.6) {
      activeIdx = -1;
    } else {
      let bestDist = Infinity;
      let bestStop = -2;
      stops.forEach((st, idx) => {
        const d = Math.abs(st.s - sCur);
        if (d < bestDist) {
          bestDist = d;
          bestStop = idx;
        }
      });
      if (bestDist < 4.8) activeIdx = bestStop;
    }
    if (activeIdx !== lastActive) {
      lastActive = activeIdx;
      options.onActive?.(activeIdx);
    }

    // Report camera position & yaw only when changed to avoid idle DOM writes on mobile
    const forward = _vC.set(0, 0, -1).applyQuaternion(camera.quaternion);
    const yaw = Math.atan2(forward.x, -forward.z);
    if (Math.abs(t - lastMoveT) > 0.0004 || Math.abs(yaw - lastMoveYaw) > 0.004) {
      lastMoveT = t;
      lastMoveYaw = yaw;
      options.onMove?.(t, camera.position.x, camera.position.z, yaw);
    }

    renderer.render(scene, camera);

    if (!readyFired) {
      readyFired = true;
      options.onReady?.();
    }

    // While covered by the opaque entry curtain, throttle to a quiet 380ms warmup tick (<2% GPU)
    // so async PBR/project textures upload incrementally to VRAM instead of spiking when the curtain lifts
    if (renderPaused) {
      frameId = window.setTimeout(tick, 380);
      return;
    }

    if (isSoftwareGl) afterDraw(tick);
    else frameId = requestAnimationFrame(tick);
  };

  if (!isSoftwareGl) renderer.compile(scene, camera);
  frameId = requestAnimationFrame(tick);

  // ---------------------------------------------------------------------------
  // 14. PUBLIC MUSEUM / STUDIO API
  // ---------------------------------------------------------------------------
  const api: MuseumApi = {
    nudge(delta: number, free?: boolean, reach = 1) {
      if (focusGoal > 0.5) return;
      const clampedStep = THREE.MathUtils.clamp(delta * 0.78 * reach, -2.6, 2.6);
      sTarget = THREE.MathUtils.clamp(sTarget + clampedStep, 0, TOTAL_S);
      if (!free) {
        velocity = THREE.MathUtils.clamp(velocity + clampedStep * 0.34, -6.2, 6.2);
      }
    },
    fling(vel: number) {
      velocity = THREE.MathUtils.clamp(vel, -9.5, 9.5);
    },
    hold() {
      velocity = 0;
    },
    pointer(x: number, y: number) {
      pointerX = THREE.MathUtils.clamp(x, -1, 1);
      pointerY = THREE.MathUtils.clamp(y, -1, 1);

      // Update live 3D hover highlight on the wall "Explore My Work →" CTA & standing Directory Monolith
      const hit = raycastHit(x, y);
      const hitKind = hit?.object.userData["kind"];
      const nextBrandHover = hitKind === "brand-cta";
      if (nextBrandHover !== brandButtonHovered) {
        brandButtonHovered = nextBrandHover;
        drawBrandWallDecal(
          brandDecalTex.image as HTMLCanvasElement,
          currentIdentity,
          brandButtonHovered,
          currentLang,
          currentTheme,
        );
        brandDecalTex.needsUpdate = true;
      }

      const nextKioskRow = hitKind === "kiosk" ? getKioskRowFromUv(hit?.uv) : -1;
      if (nextKioskRow !== hoveredKioskIdx) {
        hoveredKioskIdx = nextKioskRow;
        drawKioskCanvas(
          kioskTex.image as HTMLCanvasElement,
          hoveredKioskIdx,
          currentTheme,
          currentLang,
        );
        kioskTex.needsUpdate = true;
      }
    },
    look(yawDelta: number, pitchDelta: number) {
      lookYawOff = THREE.MathUtils.clamp(lookYawOff + yawDelta, -0.58, 0.58);
      lookPitchOff = THREE.MathUtils.clamp(lookPitchOff + pitchDelta, -0.26, 0.28);
    },
    jump(s: number) {
      sTarget = THREE.MathUtils.clamp(s, 0, TOTAL_S);
    },
    goTo(index: number) {
      const st = stops[index];
      if (!st) return;
      velocity = 0;
      sTarget = st.s;
    },
    goToStart() {
      velocity = 0;
      sTarget = 0;
    },
    goToEnd() {
      velocity = 0;
      sTarget = TOTAL_S;
    },
    stepWork(dir: number) {
      velocity = 0;
      let nearestPos = -1;
      let bestDist = Infinity;
      tourOrder.forEach((stopIdx, orderPos) => {
        const st = stops[stopIdx];
        if (!st) return;
        const d = Math.abs(st.s - sTarget);
        if (d < bestDist) {
          bestDist = d;
          nearestPos = orderPos;
        }
      });

      if (sTarget < 3.0 && dir > 0) {
        const firstStop = tourOrder[0] ?? 0;
        sTarget = stops[firstStop]?.s ?? 0;
        return firstStop;
      }
      if (nearestPos === 0 && dir < 0 && bestDist < 3.5) {
        sTarget = 0;
        return -1;
      }
      const nextPos = THREE.MathUtils.clamp(nearestPos + dir, 0, Math.max(0, tourOrder.length - 1));
      const targetStop = tourOrder[nextPos] ?? 0;
      sTarget = stops[targetStop]?.s ?? 0;
      return targetStop;
    },
    walkTo(x: number, y: number) {
      const hit = raycastHit(x, y);
      const hitKind = hit?.object.userData["kind"];
      if (hitKind === "brand-cta") {
        if (options.onBrandAction) options.onBrandAction();
        else api.goTo(0);
        return true;
      }
      if (hitKind === "kiosk") {
        const row = getKioskRowFromUv(hit?.uv);
        if (row >= 0 && KIOSK_ITEMS[row]) {
          options.onKioskSelect?.(KIOSK_ITEMS[row].id);
          return true;
        }
      }
      return false;
    },
    pick(x: number, y: number) {
      const hit = raycastHit(x, y);
      if (!hit) return -1;
      const hitKind = hit.object.userData["kind"];
      const hitIndex = hit.object.userData["index"];
      if (hitKind === "stop" && typeof hitIndex === "number") {
        return hitIndex;
      }
      if (hitKind === "brand-cta") {
        return -10;
      }
      if (hitKind === "kiosk" && getKioskRowFromUv(hit.uv) >= 0) {
        return -11;
      }
      return -1;
    },
    focus(index: number) {
      const st = stops[index];
      if (!st) return Promise.resolve();
      focusIndex = index;
      sTarget = st.s;
      focusGoal = 1;
      return new Promise<void>((resolve) => {
        focusResolver = resolve;
        window.setTimeout(resolve, 650);
      });
    },
    setInset(fraction: number) {
      insetShare = THREE.MathUtils.clamp(fraction, 0, 0.72);
    },
    release() {
      focusGoal = 0;
      return new Promise<void>((resolve) => {
        focusResolver = () => {
          focusIndex = -1;
          resolve();
        };
        window.setTimeout(() => {
          focusIndex = -1;
          resolve();
        }, 550);
      });
    },
    updateExhibits(exhibits: MuseumExhibitInput[]) {
      exhibits.forEach((ex, i) => {
        const mesh = screenMeshes[i];
        if (!mesh) return;
        const oldTex = screenTextures[i];
        const nextTex = createScreenCanvasTexture(ex, i, maxAniso);
        screenTextures[i] = nextTex;
        const mat = mesh.material as THREE.MeshStandardMaterial;
        mat.map = nextTex;
        mat.emissiveMap = nextTex;
        mat.needsUpdate = true;
        oldTex?.dispose();
      });
    },
    plan() {
      return museumPlan;
    },
    destroy() {
      destroyed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro?.disconnect();
      window.removeEventListener("resize", updateSize);
      canvas.removeEventListener("webglcontextlost", onContextLost);

      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry?.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material?.dispose();
        }
      });
      stoneWallMaps.dispose();
      ceilingMaps.dispose();
      calacattaFloorMaps.dispose();
      archFasciaMat.dispose();
      brandDecalTex.dispose();
      kioskTex.dispose();
      daylightSkyTex.dispose();
      midnightSkyTex.dispose();
      envRT.dispose();
      screenTextures.forEach((t) => t?.dispose());
      renderer.dispose();
    },
  };

  // Expose live identity, theme, language, and render-pause helpers on the returned API
  const extApi = api as MuseumApi & {
    updateIdentity?: (id: BrandWallIdentity) => void;
    setTheme?: (theme: "light" | "dark") => void;
    setLang?: (lang: "ar" | "en") => void;
    setPaused?: (paused: boolean) => void;
  };

  extApi.setPaused = (paused: boolean) => {
    if (destroyed || renderPaused === paused) return;
    renderPaused = paused;
    if (!paused && readyFired) {
      lastTime = performance.now();
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      tick();
    }
  };

  extApi.updateIdentity = (nextId: BrandWallIdentity) => {
    currentIdentity = { ...nextId };
    drawBrandWallDecal(
      brandDecalTex.image as HTMLCanvasElement,
      currentIdentity,
      brandButtonHovered,
      currentLang,
      currentTheme,
    );
    brandDecalTex.needsUpdate = true;
  };

  extApi.setTheme = (theme: "light" | "dark") => {
    currentTheme = theme;
    const isLight = theme === "light";

    renderer.toneMappingExposure = isLight ? 1.04 : 1.0;
    scene.background = new THREE.Color(isLight ? "#eef1f5" : "#17191b");
    scene.fog = new THREE.FogExp2(isLight ? "#f2efe9" : "#1a1c1e", isLight ? 0.0082 : 0.0108);
    scene.environmentIntensity = isLight ? 1.18 : 0.92;

    skyBackdropMat.map = isLight ? daylightSkyTex : midnightSkyTex;
    skyBackdropMat.needsUpdate = true;
    terraceWalkMat.color.set(isLight ? "#b6b1aa" : "#252624");

    travertineMat.color.set(isLight ? "#f5f1ea" : "#b8afa2");
    travertineCeilingMat.color.set(isLight ? "#a6aab2" : "#8d929a");
    archFasciaMat.color.set(isLight ? "#5c6066" : "#42464c");
    mezBackMat.color.set(isLight ? "#d9d2c7" : "#17191b");
    mezFloorMat.color.set(isLight ? "#cec6b9" : "#252624");

    mats.darkBronze.color.set(isLight ? "#3b342b" : "#302a23");
    mats.champagneGold.color.set(isLight ? "#d6b77a" : "#a88b65");
    mats.champagneGold.metalness = isLight ? 0.95 : 0.92;
    mats.champagneGold.roughness = isLight ? 0.16 : 0.22;
    mats.champagneGold.envMapIntensity = isLight ? 1.48 : 1.25;
    mats.sculptureMetal.color.set(isLight ? "#d6b77a" : "#705d46");
    mats.sculptureAccent.color.set(isLight ? "#a88b65" : "#292a29");
    mats.podiumSurface.color.set(isLight ? "#ebe5da" : "#252624");
    mats.podiumSurface.metalness = isLight ? 0.18 : 0.42;
    mats.podiumSurface.roughness = isLight ? 0.26 : 0.34;
    mats.amberLed.color.set(isLight ? "#f5e7ce" : "#e8d7be");
    mats.amberLed.emissive.set(isLight ? "#d4b27a" : "#a88b65");
    mats.amberLed.emissiveIntensity = isLight ? 1.9 : 1.45;
    mats.charcoalFabric.color.set(isLight ? "#dcd5c9" : "#292a29");
    mats.rugSurface.color.set(isLight ? "#e8e3da" : "#202120");
    mats.obsidianGlass.color.set(isLight ? "#262c36" : "#151719");
    mats.darkStone.color.set(isLight ? "#dfd8cc" : "#242524");

    marbleOverlayMat.color.set(isLight ? "#f8f6f2" : "#ded8ce");
    marbleOverlayMat.envMapIntensity = isLight ? 1.24 : 1.42;

    hemiLight.color.set(isLight ? "#eef5fc" : "#c5bbaa");
    hemiLight.groundColor.set(isLight ? "#d8cbb8" : "#4a3e30");
    keyLight.color.set(isLight ? "#fffaf0" : "#e8e3db");
    ringLightTop.color.set(isLight ? "#f2d6a8" : "#d8c3a5");
    syncLightRigForTier(activeTier);
    ceilingFrontLight.color.set(isLight ? "#f7e2be" : "#e2c9a2");
    ceilingFrontLight.intensity = isLight ? 13 : 11;
    podiumWarmLight.color.set(isLight ? "#e6c289" : "#c5a882");
    podiumWarmLight.intensity = isLight ? 12 : 8.5;
    flagAccentLight.intensity = isLight ? 4.5 : 10.5;
    flagRimLight.color.set(isLight ? "#fff6e6" : "#f0dec2");
    flagRimLight.intensity = isLight ? 6.5 : 8.5;
    rightGalleryLight.color.set(isLight ? "#faebd2" : "#dcc8aa");
    rightGalleryLight.intensity = isLight ? 14 : 11.5;
    brandWallLight.color.set(isLight ? "#fae4c3" : "#d9ccb8");
    brandWallLight.intensity = isLight ? 18 : 15;
    treeUplight.color.set(isLight ? "#e6c289" : "#b89c78");
    treeUplight.intensity = isLight ? 8.5 : 7.5;
    globeBlueLight.color.set(isLight ? "#76a9d8" : "#8ea4b8");
    globeBlueLight.intensity = isLight ? 15 : 11;
    kioskLight.color.set(isLight ? "#f2d097" : "#c5bbaa");
    kioskLight.intensity = isLight ? 10 : 9;

    drawBrandWallDecal(
      brandDecalTex.image as HTMLCanvasElement,
      currentIdentity,
      brandButtonHovered,
      currentLang,
      currentTheme,
    );
    brandDecalTex.needsUpdate = true;

    kioskFaceMat.emissiveIntensity = isLight ? 0.34 : 0.72;
    drawKioskCanvas(
      kioskTex.image as HTMLCanvasElement,
      hoveredKioskIdx,
      currentTheme,
      currentLang,
    );
    kioskTex.needsUpdate = true;
  };

  extApi.setLang = (lang: "ar" | "en") => {
    currentLang = lang;
    drawBrandWallDecal(
      brandDecalTex.image as HTMLCanvasElement,
      currentIdentity,
      brandButtonHovered,
      currentLang,
      currentTheme,
    );
    brandDecalTex.needsUpdate = true;
    drawKioskCanvas(
      kioskTex.image as HTMLCanvasElement,
      hoveredKioskIdx,
      currentTheme,
      currentLang,
    );
    kioskTex.needsUpdate = true;
  };

  return api;
}
