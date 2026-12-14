import * as THREE from "three";

import {
  createEarthHologramTexture,
  createGlobeWallBackdropTexture,
  createYemenFlagTextures,
  type QualityTier,
} from "./textures";

export interface StudioMaterials {
  darkBronze: THREE.MeshStandardMaterial;
  champagneGold: THREE.MeshStandardMaterial;
  sculptureMetal: THREE.MeshStandardMaterial;
  sculptureAccent: THREE.MeshStandardMaterial;
  podiumSurface: THREE.MeshStandardMaterial;
  amberLed: THREE.MeshStandardMaterial;
  charcoalFabric: THREE.MeshStandardMaterial;
  rugSurface: THREE.MeshStandardMaterial;
  obsidianGlass: THREE.MeshStandardMaterial;
  clearGlass: THREE.MeshStandardMaterial;
  darkStone: THREE.MeshStandardMaterial;
}

/**
 * Custom 3D extruded geometric T/A Monogram mounted in physical relief on the stone brand wall.
 */
export function createTaMonogram3D(mats: StudioMaterials): THREE.Group {
  const group = new THREE.Group();

  const extrudeOpts: THREE.ExtrudeGeometryOptions = {
    depth: 0.11,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.018,
    bevelSegments: 3,
  };

  // Architectural slanted T shape (coordinates in meters centered roughly around origin)
  const tShape = new THREE.Shape();
  tShape.moveTo(-0.72, 0.54);
  tShape.lineTo(0.16, 0.54);
  tShape.lineTo(0.05, 0.32);
  tShape.lineTo(-0.24, 0.32);
  tShape.lineTo(-0.47, -0.48);
  tShape.lineTo(-0.69, -0.48);
  tShape.lineTo(-0.46, 0.32);
  tShape.lineTo(-0.72, 0.32);
  tShape.closePath();

  const tGeo = new THREE.ExtrudeGeometry(tShape, extrudeOpts);
  const tMesh = new THREE.Mesh(tGeo, mats.darkBronze);
  tMesh.castShadow = true;
  group.add(tMesh);

  // Architectural interlocking geometric A shape beside T
  const aShape = new THREE.Shape();
  aShape.moveTo(-0.26, -0.48);
  aShape.lineTo(0.16, 0.54);
  aShape.lineTo(0.36, 0.54);
  aShape.lineTo(0.68, -0.48);
  aShape.lineTo(0.45, -0.48);
  aShape.lineTo(0.24, 0.22);
  aShape.lineTo(-0.02, -0.48);
  aShape.closePath();

  const aGeo = new THREE.ExtrudeGeometry(aShape, extrudeOpts);
  const aMesh = new THREE.Mesh(aGeo, mats.darkBronze);
  aMesh.castShadow = true;
  group.add(aMesh);

  // Champagne-gold floating architectural crossbar on the A
  const barShape = new THREE.Shape();
  barShape.moveTo(0.03, -0.18);
  barShape.lineTo(0.44, -0.18);
  barShape.lineTo(0.4, -0.32);
  barShape.lineTo(-0.02, -0.32);
  barShape.closePath();

  const barGeo = new THREE.ExtrudeGeometry(barShape, {
    ...extrudeOpts,
    depth: 0.13,
  });
  const barMesh = new THREE.Mesh(barGeo, mats.champagneGold);
  barMesh.castShadow = true;
  group.add(barMesh);

  // Subtle warm amber back-glow halo behind the extruded monogram
  const haloCv = document.createElement("canvas");
  haloCv.width = 256;
  haloCv.height = 256;
  const hctx = haloCv.getContext("2d")!;
  const hg = hctx.createRadialGradient(128, 128, 10, 128, 128, 120);
  hg.addColorStop(0, "rgba(168, 139, 101, 0.28)");
  hg.addColorStop(0.55, "rgba(112, 93, 70, 0.10)");
  hg.addColorStop(1, "rgba(112, 93, 70, 0)");
  hctx.fillStyle = hg;
  hctx.fillRect(0, 0, 256, 256);

  const haloTex = new THREE.CanvasTexture(haloCv);
  haloTex.colorSpace = THREE.SRGBColorSpace;
  const haloMat = new THREE.MeshBasicMaterial({
    map: haloTex,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const haloPlane = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.8), haloMat);
  haloPlane.position.set(-0.02, 0.02, -0.005);
  group.add(haloPlane);

  return group;
}

/**
 * Central Hero Landmark: Realistic 3D Republic of Yemen Flag on a Polished Stainless Steel Flagpole
 * mounted directly onto the preserved 3-Tier Illuminated Circular Platform & surrounded by the
 * preserved sweeping champagne-gold orbital rings.
 */
export function createCentralSculptureAssembly(
  mats: StudioMaterials,
  maxAniso = 8,
  tier: QualityTier = "desktop",
): {
  root: THREE.Group;
  ringsGroup: THREE.Group;
  orbitalRings: THREE.Mesh[];
  updateFlag: (elapsed: number) => void;
  setFlagInterval: (minIntervalSec: number) => void;
} {
  const root = new THREE.Group();
  const isLite = tier === "lite";
  const isDesktop = tier === "desktop";
  const radialSegs = isDesktop ? 72 : tier === "flagship" ? 56 : 40;
  const ringSegs = isDesktop ? 96 : tier === "flagship" ? 72 : 52;

  // ---------------------------------------------------------------------------
  // PRESERVED: 3-Tier stepped circular illuminated platform + LED cove rings
  // ---------------------------------------------------------------------------
  const tiers: { r: number; h: number; y: number }[] = [
    { r: 3.18, h: 0.16, y: 0.08 },
    { r: 2.74, h: 0.16, y: 0.24 },
    { r: 2.26, h: 0.22, y: 0.43 },
  ];

  tiers.forEach((tier, idx) => {
    const cyl = new THREE.Mesh(
      new THREE.CylinderGeometry(tier.r, tier.r + 0.04, tier.h, radialSegs),
      mats.podiumSurface,
    );
    cyl.position.y = tier.y;
    cyl.receiveShadow = isDesktop;
    cyl.castShadow = isDesktop;
    root.add(cyl);

    // Beveled champagne-gold top lip trim on top platform
    if (idx === 2) {
      const lip = new THREE.Mesh(
        new THREE.TorusGeometry(tier.r - 0.02, 0.018, 10, ringSegs),
        mats.champagneGold,
      );
      lip.rotation.x = Math.PI / 2;
      lip.position.y = tier.y + tier.h * 0.5;
      root.add(lip);
    }

    // Concentric warm-amber recessed LED cove rings tucked beneath each step
    const ledRing = new THREE.Mesh(
      new THREE.TorusGeometry(tier.r + 0.015, idx === 0 ? 0.026 : 0.022, 10, ringSegs),
      mats.amberLed,
    );
    ledRing.rotation.x = Math.PI / 2;
    ledRing.position.y = tier.y - tier.h * 0.44;
    root.add(ledRing);
  });

  // Subtle amber uplight wash disc on top of the podium
  const washCv = document.createElement("canvas");
  washCv.width = 256;
  washCv.height = 256;
  const wctx = washCv.getContext("2d")!;
  const wg = wctx.createRadialGradient(128, 128, 18, 128, 128, 126);
  wg.addColorStop(0, "rgba(168, 139, 101, 0.22)");
  wg.addColorStop(0.6, "rgba(112, 93, 70, 0.08)");
  wg.addColorStop(1, "rgba(112, 93, 70, 0)");
  wctx.fillStyle = wg;
  wctx.fillRect(0, 0, 256, 256);
  const washTex = new THREE.CanvasTexture(washCv);
  washTex.colorSpace = THREE.SRGBColorSpace;
  const washMesh = new THREE.Mesh(
    new THREE.CircleGeometry(2.15, 48),
    new THREE.MeshBasicMaterial({
      map: washTex,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  washMesh.rotation.x = -Math.PI / 2;
  washMesh.position.y = 0.545;
  root.add(washMesh);

  // ---------------------------------------------------------------------------
  // PRESERVED: Two delicate sweeping polished champagne-gold orbital wire hoops
  // ---------------------------------------------------------------------------
  const ringsGroup = new THREE.Group();
  ringsGroup.position.y = 0.52;

  const orbitalRings: THREE.Mesh[] = [];
  const hoop1 = new THREE.Mesh(
    new THREE.TorusGeometry(2.18, 0.015, 8, isDesktop ? 110 : tier === "flagship" ? 80 : 56),
    mats.champagneGold,
  );
  hoop1.position.set(0.05, 2.52, 0.0);
  hoop1.rotation.set(0.24, 0.42, 0.18);
  ringsGroup.add(hoop1);
  orbitalRings.push(hoop1);

  const hoop2 = new THREE.Mesh(
    new THREE.TorusGeometry(1.76, 0.012, 8, isDesktop ? 96 : tier === "flagship" ? 72 : 48),
    mats.champagneGold,
  );
  hoop2.position.set(-0.08, 2.38, 0.04);
  hoop2.rotation.set(-0.32, -0.68, -0.22);
  ringsGroup.add(hoop2);
  orbitalRings.push(hoop2);

  root.add(ringsGroup);

  // ---------------------------------------------------------------------------
  // SURGICAL REPLACEMENT: Polished Stainless Steel Flagpole + 3D Yemen Flag
  // Mounted dead-center on the existing circular pedestal (y = 0.54), calibrated
  // for > 0.25m clearance from both surrounding orbital rings at all times.
  // ---------------------------------------------------------------------------
  const flagStandGroup = new THREE.Group();
  const pedestalTopY = 0.54;
  flagStandGroup.position.set(0, pedestalTopY, 0);

  // Physically based mirror-polished stainless steel / chrome material
  const chromeSteelMat = isLite
    ? new THREE.MeshStandardMaterial({
        color: new THREE.Color("#f0f3f7"),
        metalness: 0.96,
        roughness: 0.1,
        envMapIntensity: 1.5,
      })
    : new THREE.MeshPhysicalMaterial({
        color: new THREE.Color("#f0f3f7"),
        metalness: 0.98,
        roughness: 0.07,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        reflectivity: 1.0,
        envMapIntensity: 1.6,
      });

  // Slightly brushed satin stainless accent for precision grooves & grommet washers
  const brushedSteelMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#d5dbe3"),
    metalness: 0.92,
    roughness: 0.24,
    envMapIntensity: 1.25,
  });

  // Subtle grounded contact shadow disc directly beneath the stepped chrome base
  const shadowCv = document.createElement("canvas");
  shadowCv.width = 128;
  shadowCv.height = 128;
  const sctx = shadowCv.getContext("2d")!;
  const sg = sctx.createRadialGradient(64, 64, 14, 64, 64, 62);
  sg.addColorStop(0, "rgba(18, 22, 28, 0.42)");
  sg.addColorStop(0.65, "rgba(18, 22, 28, 0.18)");
  sg.addColorStop(1, "rgba(18, 22, 28, 0)");
  sctx.fillStyle = sg;
  sctx.fillRect(0, 0, 128, 128);
  const contactShadowTex = new THREE.CanvasTexture(shadowCv);
  const contactShadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.42, 40),
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      depthWrite: false,
    }),
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.008;
  flagStandGroup.add(contactShadow);

  // 1. Machined 3-stepped circular stainless steel base collar (LatheGeometry, flush at y = 0)
  const baseProfile: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.31, 0.0),
    new THREE.Vector2(0.31, 0.044),
    new THREE.Vector2(0.295, 0.052),
    new THREE.Vector2(0.235, 0.052),
    new THREE.Vector2(0.235, 0.094),
    new THREE.Vector2(0.222, 0.102),
    new THREE.Vector2(0.162, 0.102),
    new THREE.Vector2(0.156, 0.138),
    new THREE.Vector2(0.144, 0.146),
    new THREE.Vector2(0.064, 0.152),
    new THREE.Vector2(0.054, 0.188),
    new THREE.Vector2(0.046, 0.195),
  ];
  const baseFlange = new THREE.Mesh(new THREE.LatheGeometry(baseProfile, 56), chromeSteelMat);
  baseFlange.castShadow = true;
  baseFlange.receiveShadow = true;
  flagStandGroup.add(baseFlange);

  // Recessed satin accent shadow rings between chrome base tiers
  [
    { r: 0.237, y: 0.053 },
    { r: 0.163, y: 0.103 },
    { r: 0.062, y: 0.152 },
  ].forEach(({ r, y }) => {
    const groove = new THREE.Mesh(new THREE.TorusGeometry(r, 0.0045, 10, 48), brushedSteelMat);
    groove.rotation.x = Math.PI / 2;
    groove.position.y = y;
    flagStandGroup.add(groove);
  });

  // 2. Tall vertical tapered polished stainless steel flagpole shaft
  const shaftBottomY = 0.17;
  const shaftTopY = 3.5; // World-relative y = 0.54 + 3.50 = 4.04
  const shaftHeight = shaftTopY - shaftBottomY;
  const poleShaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.036, 0.045, shaftHeight, 40),
    chromeSteelMat,
  );
  poleShaft.position.y = shaftBottomY + shaftHeight * 0.5;
  poleShaft.castShadow = true;
  poleShaft.receiveShadow = true;
  flagStandGroup.add(poleShaft);

  // Precision machined shaft coupling ring at mid-height
  const midJoint = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.0055, 12, 36), brushedSteelMat);
  midJoint.rotation.x = Math.PI / 2;
  midJoint.position.y = 1.78;
  flagStandGroup.add(midJoint);

  // 3. Lathe-turned top crown collar & concave neck moulding beneath the finial
  const crownProfile: THREE.Vector2[] = [
    new THREE.Vector2(0.036, 3.44),
    new THREE.Vector2(0.056, 3.455),
    new THREE.Vector2(0.058, 3.485),
    new THREE.Vector2(0.044, 3.505),
    new THREE.Vector2(0.036, 3.545),
    new THREE.Vector2(0.048, 3.585),
    new THREE.Vector2(0.064, 3.605),
    new THREE.Vector2(0.052, 3.62),
  ];
  const crownCollar = new THREE.Mesh(new THREE.LatheGeometry(crownProfile, 44), chromeSteelMat);
  crownCollar.castShadow = true;
  flagStandGroup.add(crownCollar);

  // 4. Polished spherical chrome finial orb crowning the flagpole (top at world y = 4.38)
  const finialOrb = new THREE.Mesh(new THREE.SphereGeometry(0.112, 48, 36), chromeSteelMat);
  finialOrb.position.y = 3.725;
  finialOrb.castShadow = true;
  finialOrb.receiveShadow = true;
  flagStandGroup.add(finialOrb);

  // 5. Realistic 3D Republic of Yemen National Flag (official 3:2 ratio: 1.68m x 1.12m)
  // Positioned cleanly below the top collar (world y = 2.80 .. 3.92), rotated slightly toward
  // the viewer promenade so the red/white/black bands and cloth folds read majestically
  // with > 0.25m clearance from both surrounding orbital hoops.
  const flagRig = new THREE.Group();
  flagRig.rotation.y = 0.26;
  flagStandGroup.add(flagRig);

  const flagW = 1.68;
  const flagH = 1.12;
  const flagTopLocalY = 3.38; // World y = 0.54 + 3.38 = 3.92
  const flagCenterY = flagTopLocalY - flagH * 0.5;
  const hoistOffsetX = 0.088; // Slight clean air-gap bridged by the metallic attachment rings

  // Upper & lower chrome swivel pole rings + metallic wire attachment loops
  const attachYs = [flagTopLocalY - 0.042, flagTopLocalY - flagH + 0.042];
  attachYs.forEach((ay) => {
    // Swivel collar gripping the stainless steel pole
    const swivelRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.046, 0.0085, 12, 36),
      chromeSteelMat,
    );
    swivelRing.rotation.x = Math.PI / 2;
    swivelRing.position.y = ay;
    flagRig.add(swivelRing);

    // Metallic attachment loop bridging pole swivel ring into flag grommet
    const snapLoop = new THREE.Mesh(
      new THREE.TorusGeometry(0.032, 0.0046, 10, 28),
      brushedSteelMat,
    );
    snapLoop.position.set(0.068, ay, 0);
    snapLoop.rotation.x = 0.14;
    flagRig.add(snapLoop);

    // Chrome grommet eyelet set into the flag hoist corner
    const grommet = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.0052, 10, 24), chromeSteelMat);
    grommet.position.set(hoistOffsetX + 0.028, ay, 0.001);
    flagRig.add(grommet);
  });

  // Subdivided 3D cloth mesh calibrated per hardware tier
  const segX = isDesktop ? 56 : tier === "flagship" ? 40 : 26;
  const segY = isDesktop ? 36 : tier === "flagship" ? 24 : 16;
  const flagGeo = new THREE.PlaneGeometry(flagW, flagH, segX, segY);
  flagGeo.translate(flagW * 0.5, 0, 0);

  const posAttr = flagGeo.attributes["position"] as THREE.BufferAttribute;
  const vertCount = posAttr.count;
  const baseX = new Float32Array(vertCount);
  const baseY = new Float32Array(vertCount);
  for (let i = 0; i < vertCount; i++) {
    baseX[i] = posAttr.getX(i);
    baseY[i] = posAttr.getY(i);
  }

  const flagTextures = createYemenFlagTextures(maxAniso, tier);
  const flagMat = isLite
    ? new THREE.MeshStandardMaterial({
        map: flagTextures.map,
        roughness: 0.48,
        metalness: 0.04,
        side: THREE.DoubleSide,
      })
    : new THREE.MeshPhysicalMaterial({
        map: flagTextures.map,
        normalMap: flagTextures.normalMap,
        normalScale: new THREE.Vector2(0.32, 0.32),
        roughnessMap: flagTextures.roughnessMap,
        roughness: 0.46,
        metalness: 0.04,
        sheen: 0.72,
        sheenRoughness: 0.38,
        sheenColor: new THREE.Color("#f6f7fa"),
        side: THREE.DoubleSide,
      });

  const flagMesh = new THREE.Mesh(flagGeo, flagMat);
  flagMesh.position.set(hoistOffsetX, flagCenterY, 0);
  flagMesh.castShadow = isDesktop;
  flagMesh.receiveShadow = isDesktop;
  flagRig.add(flagMesh);

  root.add(flagStandGroup);

  // Smooth zero-GC procedural cloth wind & diagonal silk-fold animation (adaptable live via Adaptive FPS)
  let minTickInterval = isDesktop ? 0 : tier === "flagship" ? 0.022 : 0.036;
  let lastFlagTick = -1;
  const setFlagInterval = (sec: number) => {
    minTickInterval = Math.max(0, sec);
  };
  const updateFlag = (elapsed: number) => {
    if (minTickInterval > 0 && lastFlagTick >= 0 && elapsed - lastFlagTick < minTickInterval) {
      return;
    }
    lastFlagTick = elapsed;
    const t = elapsed;
    for (let i = 0; i < vertCount; i++) {
      const x0 = baseX[i]!;
      const y0 = baseY[i]!;
      const u = x0 / flagW; // 0 at hoist edge -> 1 at fly edge
      const v = (y0 + flagH * 0.5) / flagH; // 0 at bottom edge -> 1 at top edge

      // Pinning envelope keeps hoist edge locked to the grommets & rings
      const pin = Math.pow(u, 1.32);
      const wavePhase = u * 5.1 - t * 2.15 + v * 0.78;

      // Primary billowing wind wave
      const wave1 = Math.sin(wavePhase) * 0.088 * pin;
      // Diagonal ceremonial silk crease sweeping from upper-hoist toward lower-fly
      const diagFold = Math.sin(u * 4.35 - v * 2.75 - t * 1.55) * 0.044 * Math.pow(u, 1.08);
      // Fine fly-end fabric flutter harmonic
      const flutter = Math.sin(u * 9.8 - t * 3.85 + v * 2.1) * 0.019 * Math.pow(u, 1.95);
      const z = wave1 + diagFold + flutter;

      // Natural subtle gravity drape & vertical ripple along the free fly edge
      const droop = -0.095 * Math.pow(u, 1.68) * (0.86 + 0.14 * Math.sin(t * 1.35 - u * 2.4));
      const yRipple = Math.cos(u * 5.8 - t * 2.45 + v * 0.6) * 0.015 * Math.pow(u, 1.7);

      // Arc-length foreshortening so fabric gathers naturally without rubbery stretching
      const gatherX = x0 * (1.0 - 0.028 * u * (0.52 + 0.48 * Math.cos(wavePhase)));

      posAttr.setXYZ(i, gatherX, y0 + droop + yRipple, z);
    }
    posAttr.needsUpdate = true;
    flagGeo.computeVertexNormals();
  };

  // Initialize static cloth drape immediately for frame 0
  updateFlag(0.6);

  return { root, ringsGroup, orbitalRings, updateFlag, setFlagInterval };
}

/**
 * Large Blue Illuminated Digital Globe Installation (Back-Right Wall Feature)
 */
export function createHolographicGlobeInstallation(
  mats: StudioMaterials,
  maxAniso: number,
): {
  root: THREE.Group;
  globeSphere: THREE.Mesh;
  outerRingA: THREE.Mesh;
  outerRingB: THREE.Mesh;
} {
  const root = new THREE.Group();

  // Deep obsidian architectural wall screen frame
  const frameW = 4.9;
  const frameH = 4.15;
  const housing = new THREE.Mesh(
    new THREE.BoxGeometry(frameW + 0.24, frameH + 0.24, 0.28),
    mats.darkBronze,
  );
  housing.position.z = -0.14;
  root.add(housing);

  // Subtle cool-blue outer rim glow
  const backdropTex = createGlobeWallBackdropTexture(maxAniso);
  const backdropMat = new THREE.MeshBasicMaterial({ map: backdropTex });
  const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(frameW, frameH), backdropMat);
  backdrop.position.z = 0.01;
  root.add(backdrop);

  // Animated 3D Holographic Blue Digital Globe emerging cleanly from the installation center
  const earthTex = createEarthHologramTexture(maxAniso);
  const globeMat = new THREE.MeshStandardMaterial({
    map: earthTex,
    emissive: new THREE.Color("#2b6fa8"),
    emissiveMap: earthTex,
    emissiveIntensity: 0.85,
    roughness: 0.28,
    metalness: 0.2,
    transparent: true,
    opacity: 0.94,
  });
  const globeSphere = new THREE.Mesh(new THREE.SphereGeometry(1.36, 48, 36), globeMat);
  globeSphere.position.set(0, 0.02, 0.42);
  root.add(globeSphere);

  // Outer translucent atmospheric shell (restrained, non-neon)
  const atmoMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color("#739fc4"),
    transparent: true,
    opacity: 0.1,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const atmo = new THREE.Mesh(new THREE.SphereGeometry(1.46, 36, 28), atmoMat);
  atmo.position.copy(globeSphere.position);
  root.add(atmo);

  // Refined tilted orbital data rings around the holographic globe
  const ringMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color("#8ea8c2"),
    transparent: true,
    opacity: 0.46,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const outerRingA = new THREE.Mesh(new THREE.TorusGeometry(1.74, 0.014, 8, 96), ringMat);
  outerRingA.position.copy(globeSphere.position);
  outerRingA.rotation.set(1.12, 0.34, 0.25);
  root.add(outerRingA);

  const outerRingB = new THREE.Mesh(new THREE.TorusGeometry(1.98, 0.01, 8, 96), ringMat);
  outerRingB.position.copy(globeSphere.position);
  outerRingB.rotation.set(0.68, -0.52, 0.4);
  root.add(outerRingB);

  // Low sleek dark bench underneath the globe installation
  const bench = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.36, 0.95), mats.charcoalFabric);
  bench.position.set(0, -frameH * 0.5 - 0.48, 0.95);
  bench.castShadow = true;
  bench.receiveShadow = true;
  root.add(bench);

  return { root, globeSphere, outerRingA, outerRingB };
}

/**
 * Foreground-Left Circular Rug, Curved Charcoal Lounge Sofa, Ottoman & Sculptural Coffee Table
 */
export function createLoungeFurnitureGroup(mats: StudioMaterials): THREE.Group {
  const group = new THREE.Group();

  // Recessed circular luxury rug (soft warm ivory-silver in Light Luxury, charcoal in Dark)
  const rug = new THREE.Mesh(new THREE.CylinderGeometry(2.55, 2.58, 0.025, 64), mats.rugSurface);
  rug.position.y = 0.013;
  rug.receiveShadow = true;
  group.add(rug);

  // Flush champagne-gold metallic floor inlay ring framing the circular lounge zone
  const floorRing = new THREE.Mesh(new THREE.TorusGeometry(2.82, 0.014, 8, 96), mats.champagneGold);
  floorRing.rotation.x = Math.PI / 2;
  floorRing.position.y = 0.014;
  group.add(floorRing);

  // Curved modular charcoal lounge bench (arc of smooth pillowed modules)
  const segs = 7;
  const arcRadius = 1.72;
  for (let i = 0; i < segs; i++) {
    const a = -2.45 + (i / (segs - 1)) * 1.92;
    const mod = new THREE.Group();
    mod.position.set(Math.cos(a) * arcRadius, 0, Math.sin(a) * arcRadius);
    mod.rotation.y = -a + Math.PI / 2;

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.14, 0.84), mats.darkBronze);
    plinth.position.y = 0.08;
    mod.add(plinth);

    const cushion = new THREE.Mesh(
      new THREE.CylinderGeometry(0.44, 0.46, 0.28, 24),
      mats.charcoalFabric,
    );
    cushion.scale.set(0.84, 1, 1.04);
    cushion.position.y = 0.27;
    cushion.castShadow = true;
    cushion.receiveShadow = true;
    mod.add(cushion);

    group.add(mod);
  }

  // Foreground low round upholstered charcoal ottoman (prominent in reference lower-left center)
  const ottomanGroup = new THREE.Group();
  ottomanGroup.position.set(0.56, 0, 1.18);
  const ottoBase = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.94, 0.1, 48), mats.darkBronze);
  ottoBase.position.y = 0.06;
  ottomanGroup.add(ottoBase);
  const ottoBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.96, 0.96, 0.34, 48),
    mats.charcoalFabric,
  );
  ottoBody.position.y = 0.26;
  ottoBody.castShadow = true;
  ottoBody.receiveShadow = true;
  ottomanGroup.add(ottoBody);
  const ottoTop = new THREE.Mesh(
    new THREE.SphereGeometry(0.96, 42, 16, 0, Math.PI * 2, 0, Math.PI * 0.22),
    mats.charcoalFabric,
  );
  ottoTop.scale.set(1, 0.26, 1);
  ottoTop.position.y = 0.38;
  ottomanGroup.add(ottoTop);
  group.add(ottomanGroup);

  // Dark bronze low round coffee table with black sculptural orb & delicate wire sculpture
  const tableGroup = new THREE.Group();
  tableGroup.position.set(-0.22, 0, 0.24);
  const tableTop = new THREE.Mesh(
    new THREE.CylinderGeometry(0.62, 0.62, 0.045, 48),
    mats.darkBronze,
  );
  tableTop.position.y = 0.44;
  tableTop.castShadow = true;
  tableGroup.add(tableTop);

  const tableRim = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.01, 8, 64), mats.champagneGold);
  tableRim.rotation.x = Math.PI / 2;
  tableRim.position.y = 0.445;
  tableGroup.add(tableRim);

  for (let l = 0; l < 3; l++) {
    const la = (l / 3) * Math.PI * 2;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.43, 10), mats.darkBronze);
    leg.position.set(Math.cos(la) * 0.42, 0.215, Math.sin(la) * 0.42);
    tableGroup.add(leg);
  }

  // Sculptural glossy black vessel + delicate champagne wire accent on the coffee table
  const vessel = new THREE.Mesh(
    new THREE.SphereGeometry(0.145, 24, 20),
    new THREE.MeshPhysicalMaterial({
      color: "#111216",
      roughness: 0.14,
      metalness: 0.4,
      clearcoat: 1,
    }),
  );
  vessel.position.set(0.04, 0.59, -0.02);
  tableGroup.add(vessel);

  const finial = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.007, 8, 36), mats.champagneGold);
  finial.position.set(0.04, 0.84, -0.02);
  finial.rotation.set(0.3, 0.6, 0.2);
  tableGroup.add(finial);

  group.add(tableGroup);

  return group;
}

/**
 * Foreground-Left Dark Bronze Display Pedestal + Clear Glass Vitrine + Sculpted Futuristic Chrome Artifact
 */
export function createVitrinePedestal(mats: StudioMaterials): THREE.Group {
  const group = new THREE.Group();

  // Matte dark-bronze pedestal monolith
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.96, 1.02, 0.96), mats.darkBronze);
  plinth.position.y = 0.51;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  group.add(plinth);

  // Subtle illuminated warm deck inlay
  const deckLed = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.022, 0.84), mats.amberLed);
  deckLed.position.y = 1.03;
  group.add(deckLed);

  // Sculpted futuristic dark-chrome helmet / tech artifact inside the glass vitrine
  const artifact = new THREE.Group();
  artifact.position.y = 1.38;
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 32, 24),
    new THREE.MeshPhysicalMaterial({
      color: "#1b1e24",
      metalness: 0.92,
      roughness: 0.14,
      clearcoat: 1,
    }),
  );
  dome.scale.set(0.96, 1.04, 1.12);
  artifact.add(dome);

  const visor = new THREE.Mesh(
    new THREE.SphereGeometry(
      0.288,
      28,
      16,
      -Math.PI * 0.36,
      Math.PI * 0.72,
      Math.PI * 0.28,
      Math.PI * 0.34,
    ),
    mats.obsidianGlass,
  );
  visor.scale.set(0.96, 1.04, 1.12);
  visor.rotation.y = Math.PI * 0.22;
  artifact.add(visor);

  const visorTrim = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.008, 8, 48), mats.champagneGold);
  visorTrim.rotation.x = Math.PI / 2 - 0.16;
  visorTrim.position.y = -0.05;
  artifact.add(visorTrim);
  group.add(artifact);

  // Clear museum glass vitrine hood + subtle bronze corner edges
  const vitrine = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.88, 0.86), mats.clearGlass);
  vitrine.position.y = 1.48;
  vitrine.renderOrder = 4;
  group.add(vitrine);

  const edgeGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(0.864, 0.884, 0.864));
  const edgeLines = new THREE.LineSegments(
    edgeGeo,
    new THREE.LineBasicMaterial({ color: "#cbbba4", transparent: true, opacity: 0.38 }),
  );
  edgeLines.position.y = 1.48;
  group.add(edgeLines);

  return group;
}

/**
 * Architectural Stone Planter + Multi-Branch Uplit Indoor Tree (Instanced foliage clusters)
 */
export function createIndoorTree(mats: StudioMaterials, scale = 1): THREE.Group {
  const group = new THREE.Group();

  // Square honed charcoal-stone planter with warm amber base accent
  const planter = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.92, 1.02), mats.darkStone);
  planter.position.y = 0.46;
  planter.castShadow = true;
  planter.receiveShadow = true;
  group.add(planter);

  const baseLed = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.025, 1.04), mats.amberLed);
  baseLed.position.y = 0.04;
  group.add(baseLed);

  // Sculptural multi-branch trunk
  const barkMat = new THREE.MeshStandardMaterial({ color: "#3d2f24", roughness: 0.88 });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.09, 1.35, 10), barkMat);
  trunk.position.set(0, 1.45, 0);
  trunk.rotation.z = 0.06;
  group.add(trunk);

  const branchSpecs: [number, number, number, number, number, number][] = [
    [-0.18, 2.02, 0.08, 0.34, 0.0, 0.42],
    [0.2, 2.1, -0.06, -0.25, 0.2, -0.46],
    [0.04, 2.18, 0.16, 0.42, 0.1, -0.14],
    [-0.12, 2.24, -0.14, -0.38, -0.2, 0.26],
  ];
  branchSpecs.forEach(([bx, by, bz, rx, ry, rz]) => {
    const br = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.042, 0.72, 8), barkMat);
    br.position.set(bx, by, bz);
    br.rotation.set(rx, ry, rz);
    group.add(br);
  });

  // Instanced organic foliage clusters with warm-lit underside variation
  const leafCount = 140;
  const leafGeo = new THREE.IcosahedronGeometry(0.14, 1);
  const leafMat = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    roughness: 0.78,
    metalness: 0.05,
  });
  const leaves = new THREE.InstancedMesh(leafGeo, leafMat, leafCount);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  let s = 9173;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };

  for (let i = 0; i < leafCount; i++) {
    const theta = rand() * Math.PI * 2;
    const phi = Math.acos(2 * rand() - 1);
    const rad = 0.28 + Math.pow(rand(), 0.65) * 0.78;
    const lx = Math.sin(phi) * Math.cos(theta) * rad * 1.15;
    const ly = 2.42 + Math.cos(phi) * rad * 0.78;
    const lz = Math.sin(phi) * Math.sin(theta) * rad * 1.15;
    dummy.position.set(lx, ly, lz);
    const sc = 0.7 + rand() * 0.85;
    dummy.scale.set(sc * 1.2, sc * 0.72, sc);
    dummy.rotation.set(rand() * 3, rand() * 3, rand() * 3);
    dummy.updateMatrix();
    leaves.setMatrixAt(i, dummy.matrix);

    // Lower leaves catch warm amber uplight; upper leaves stay rich olive-emerald
    if (ly < 2.28) color.setRGB(0.42 + rand() * 0.14, 0.36 + rand() * 0.12, 0.16);
    else color.setRGB(0.14 + rand() * 0.09, 0.24 + rand() * 0.11, 0.12 + rand() * 0.05);
    leaves.setColorAt(i, color);
  }
  leaves.instanceMatrix.needsUpdate = true;
  if (leaves.instanceColor) leaves.instanceColor.needsUpdate = true;
  leaves.computeBoundingSphere();
  group.add(leaves);

  group.scale.setScalar(scale);
  return group;
}

/**
 * 3D Futuristic Architectural City Skyline visible outside the panoramic curved glass curtain wall
 */
export function createFuturisticSkyline(): THREE.Group {
  const group = new THREE.Group();

  const towerMatA = new THREE.MeshStandardMaterial({
    color: "#242629",
    roughness: 0.34,
    metalness: 0.48,
    emissive: "#574a3a",
    emissiveIntensity: 0.07,
  });
  const towerMatB = new THREE.MeshStandardMaterial({
    color: "#2f3134",
    roughness: 0.28,
    metalness: 0.54,
    emissive: "#705d46",
    emissiveIntensity: 0.08,
  });
  const spireMat = new THREE.MeshStandardMaterial({
    color: "#4a4844",
    roughness: 0.24,
    metalness: 0.72,
  });

  // Curated architectural supertall skyline silhouettes (matching the crisp towers visible through the glass)
  const towers: [number, number, number, number, number, boolean][] = [
    [-11.5, -24, 2.4, 15.5, 2.4, false],
    [-8.2, -28, 3.0, 21.0, 2.8, true],
    [-4.8, -23, 2.2, 14.5, 2.2, false],
    [-2.0, -31, 3.4, 24.5, 3.2, true],
    [1.4, -22, 1.9, 13.8, 1.9, false],
    [3.8, -26, 2.8, 22.8, 2.6, true],
    [6.6, -21, 2.2, 16.2, 2.2, false],
    [9.4, -27, 3.2, 26.2, 3.0, true],
    [12.8, -24, 2.6, 18.0, 2.4, false],
    [16.2, -29, 3.4, 22.0, 3.0, true],
    [-6.0, -36, 4.2, 28.0, 3.8, false],
    [0.5, -38, 4.0, 31.0, 3.6, true],
    [7.2, -35, 3.8, 29.0, 3.6, false],
    [14.0, -36, 4.4, 25.0, 4.0, false],
  ];

  towers.forEach(([tx, tz, tw, th, td, hasSpire], idx) => {
    const mat = idx % 2 === 0 ? towerMatA : towerMatB;
    const base = new THREE.Mesh(new THREE.BoxGeometry(tw, th, td), mat);
    base.position.set(tx, th * 0.5 - 2.2, tz);
    group.add(base);

    // Architectural stepped upper crown
    const crownH = th * 0.24;
    const crown = new THREE.Mesh(new THREE.BoxGeometry(tw * 0.66, crownH, td * 0.66), towerMatB);
    crown.position.set(tx, th + crownH * 0.5 - 2.2, tz);
    group.add(crown);

    if (hasSpire) {
      const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.18, 4.6, 8), spireMat);
      spire.position.set(tx, th + crownH + 2.1 - 2.2, tz);
      group.add(spire);
    }
  });

  return group;
}
