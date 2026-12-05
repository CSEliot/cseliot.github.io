/* RubiXO 3D Logo Viewer (Three.js r147 UMD, offline-capable) */
(function () {
  "use strict";

  const SLANT_TAN = Math.tan((13 * Math.PI) / 180);
  const EXTRUDE_DEPTH = 0.44;
  const BEVEL_THICKNESS = 0.10;
  const BEVEL_SIZE = 0.086;
  const FRONT_Z = EXTRUDE_DEPTH + BEVEL_THICKNESS;

  const state = {
    bg: "light-reflected", // light-reflected | dark | green | transparent
    mode: "full",          // full | xo-1x1
    camPreset: "front",
    floatEnabled: false,
    cubeSpinEnabled: false,
    bgCubeEnabled: true,
    uiHidden: false,
    circleGuide: false,
  };

  // Camera spherical orbit state
  const camState = {
    theta: 0,
    phi: Math.PI / 2 - 0.03,
    radius: 10.6,
    target: new THREE.Vector3(0, 0.92, 0),
    desiredTheta: 0,
    desiredPhi: Math.PI / 2 - 0.03,
    desiredRadius: 10.6,
    desiredTarget: new THREE.Vector3(0, 0.92, 0),
  };

  // --- Geometry helpers ---
  function shearPt(x, y) {
    return [x + y * SLANT_TAN, y];
  }

  function makePathFromPoints(pts, isHole) {
    const shape = isHole ? new THREE.Path() : new THREE.Shape();
    const sheared = pts.map(([x, y]) => shearPt(x, y));
    shape.moveTo(sheared[0][0], sheared[0][1]);
    for (let i = 1; i < sheared.length; i++) {
      shape.lineTo(sheared[i][0], sheared[i][1]);
    }
    shape.closePath();
    return { shape, points2D: sheared };
  }

  // Build rounded-chamfered squircle loop for wide athletic 'O'
  function squirclePoints(cx, cy, rx, ry, n, exp, clockwise) {
    const pts = [];
    for (let i = 0; i < n; i++) {
      const t = (i / n) * Math.PI * 2;
      const a = clockwise ? -t : t;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const x = cx + rx * Math.sign(ca) * Math.pow(Math.abs(ca), exp);
      const y = cy + ry * Math.sign(sa) * Math.pow(Math.abs(sa), exp);
      pts.push([x, y]);
    }
    return pts;
  }

  // --- 6 Custom Geometric Prism Glyphs (CCW outer, CW holes) ---
  function buildGlyphSpecs() {
    // R (width ~1.44, height 2.00)
    const rOuter = [
      [0.00, 0.00], [0.42, 0.00], [0.42, 0.84], [0.64, 0.84],
      [0.98, 0.00], [1.44, 0.00], [1.06, 0.88], [1.26, 1.04],
      [1.36, 1.24], [1.36, 1.72], [1.14, 1.98], [0.84, 2.00],
      [-0.08, 2.00], [0.00, 1.84],
    ];
    const rHole = [
      [0.42, 1.70], [0.86, 1.70], [1.00, 1.58],
      [1.00, 1.24], [0.86, 1.12], [0.42, 1.12],
    ];

    // u (width ~1.24, x-height 1.48)
    const uOuter = [
      [0.24, 0.00], [0.76, 0.00], [0.88, 0.14], [0.88, 0.00],
      [1.24, 0.00], [1.24, 1.48], [0.82, 1.48], [0.82, 0.44],
      [0.70, 0.34], [0.50, 0.34], [0.42, 0.44], [0.42, 1.48],
      [0.00, 1.48], [0.00, 0.28],
    ];

    // b (width ~1.30, cap height 2.00, bowl x-height 1.48)
    const bOuter = [
      [0.00, 0.00], [0.36, 0.00], [0.44, 0.12], [0.56, 0.00],
      [1.04, 0.00], [1.30, 0.26], [1.30, 1.22], [1.04, 1.48],
      [0.58, 1.48], [0.42, 1.36], [0.42, 2.00], [-0.08, 2.00],
      [0.00, 1.84],
    ];
    const bHole = [
      [0.44, 1.12], [0.80, 1.12], [0.90, 1.00],
      [0.90, 0.48], [0.80, 0.36], [0.44, 0.36],
    ];

    // i stem (x-height 1.48, matching u/b stroke 0.42); dot is a rotatable 3D Rubik's cube
    const iStem = [
      [0.00, 0.00], [0.42, 0.00], [0.42, 1.48], [0.00, 1.48],
    ];

    // X (unified blunt-chamfered geometric X, height 2.00, baseline 0.00, no dagger spikes)
    const xOuter = [
      [0.00, 0.00], [0.46, 0.00], [0.76, 0.62], [1.06, 0.00],
      [1.52, 0.00], [1.02, 1.00], [1.50, 2.00], [1.04, 2.00],
      [0.76, 1.40], [0.48, 2.00], [0.02, 2.00], [0.50, 1.00],
    ];

    // O (wide athletic rounded-squircle O, height 2.00, width 1.68 - unmistakably O, not 0)
    const oOuter = squirclePoints(0.84, 1.00, 0.84, 1.00, 32, 0.62, false);
    const oHole = squirclePoints(0.84, 1.00, 0.44, 0.62, 28, 0.68, true);

    return [
      {
        id: "R",
        parts: [{ outer: rOuter, holes: [rHole] }],
        width: 1.44,
        color: 0x00e86b,
        coreColor: 0x5effa8,
        lightAura: 0x00c85a,
        shadowColor: "rgba(0, 210, 100, 0.28)",
        floatPhase: 0.0,
      },
      {
        id: "u",
        parts: [{ outer: uOuter, holes: [] }],
        width: 1.24,
        color: 0xffc800,
        coreColor: 0xffe866,
        lightAura: 0xe6a200,
        shadowColor: "rgba(235, 175, 0, 0.30)",
        floatPhase: 1.1,
      },
      {
        id: "b",
        parts: [{ outer: bOuter, holes: [bHole] }],
        width: 1.30,
        color: 0xff6a00,
        coreColor: 0xffa64d,
        lightAura: 0xe85500,
        shadowColor: "rgba(240, 105, 12, 0.28)",
        floatPhase: 2.2,
      },
      {
        id: "i",
        parts: [
          { outer: iStem, holes: [] },
        ],
        width: 0.46,
        color: 0xdcf4ff,
        coreColor: 0xffffff,
        lightAura: 0x68bcf8,
        shadowColor: "rgba(95, 165, 225, 0.26)",
        floatPhase: 3.1,
      },
      {
        id: "X",
        parts: [{ outer: xOuter, holes: [] }],
        width: 1.52,
        color: 0xff1133,
        coreColor: 0xff5c73,
        lightAura: 0xe6082c,
        shadowColor: "rgba(235, 20, 55, 0.30)",
        floatPhase: 4.2,
      },
      {
        id: "O",
        parts: [{ outer: oOuter, holes: [oHole] }],
        width: 1.68,
        color: 0x0e7aff,
        coreColor: 0x5cb2ff,
        lightAura: 0x0864e6,
        shadowColor: "rgba(18, 120, 255, 0.30)",
        floatPhase: 5.1,
      },
    ];
  }

  // --- Scene Setup ---
  const viewport = document.getElementById("viewport");
  const canvas = document.getElementById("gl-canvas");

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    preserveDrawingBuffer: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;

  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(34, 16 / 9, 0.1, 120);

  // Build procedural studio softbox environment map for realistic metallic gunmetal sheen
  function createStudioEnvMap(glRenderer) {
    const pmrem = new THREE.PMREMGenerator(glRenderer);
    pmrem.compileEquirectangularShader();

    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x05070c);

    // Upper-left primary studio softbox (crisp diagonal metallic sheen across obsidian faces)
    const keyBox = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 3.6),
      new THREE.MeshBasicMaterial({ color: 0xeef4ff, side: THREE.DoubleSide })
    );
    keyBox.position.set(-8, 10, 11);
    keyBox.lookAt(0, 0, 0);
    envScene.add(keyBox);

    // Subtle cool right fill strip
    const fillBox = new THREE.Mesh(
      new THREE.PlaneGeometry(10, 2.5),
      new THREE.MeshBasicMaterial({ color: 0x5c84c8, side: THREE.DoubleSide })
    );
    fillBox.position.set(12, 3, 9);
    fillBox.lookAt(0, 0, 0);
    envScene.add(fillBox);

    // Overhead rim strip
    const topStrip = new THREE.Mesh(
      new THREE.PlaneGeometry(20, 2.2),
      new THREE.MeshBasicMaterial({ color: 0x9ab8e8, side: THREE.DoubleSide })
    );
    topStrip.position.set(0, 13, -2);
    topStrip.rotation.x = Math.PI / 2;
    envScene.add(topStrip);

    // Lower subtle bounce strip
    const bottomStrip = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 4),
      new THREE.MeshBasicMaterial({ color: 0x161d2b, side: THREE.DoubleSide })
    );
    bottomStrip.position.set(0, -10, 6);
    bottomStrip.rotation.x = -Math.PI / 2;
    envScene.add(bottomStrip);

    const rt = pmrem.fromScene(envScene, 0.028);
    pmrem.dispose();
    return rt.texture;
  }

  scene.environment = createStudioEnvMap(renderer);

  // Studio Lights (consistent upper-left key + subtle cool fill + crisp rim)
  const ambientLight = new THREE.AmbientLight(0xb8c8e0, 0.28);
  scene.add(ambientLight);

  const keyLight = new THREE.DirectionalLight(0xffffff, 1.35);
  keyLight.position.set(-6, 9, 11);
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0x7aa8f0, 0.42);
  fillLight.position.set(8, 2, 7);
  scene.add(fillLight);

  const rimLight = new THREE.DirectionalLight(0xdbeafe, 0.72);
  rimLight.position.set(0, 7, -9);
  scene.add(rimLight);

  // --- Shared Satin-Obsidian Prism Material ---
  const bodyMaterial = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0x0c1018),
    metalness: 0.84,
    roughness: 0.22,
    clearcoat: 0.88,
    clearcoatRoughness: 0.12,
    envMapIntensity: 1.55,
  });

  // --- Build 3D Letters + Neon Inset Tubes + Volumetric Glow Shells ---
  function createLoopTube(points2D, zPos, radius, radialSegs) {
    const pts3 = points2D.map(([x, y]) => new THREE.Vector3(x, y, zPos));
    const curve = new THREE.CatmullRomCurve3(pts3, true, "catmullrom", 0.08);
    const tubularSegs = Math.max(48, points2D.length * 6);
    return new THREE.TubeGeometry(curve, tubularSegs, radius, radialSegs, true);
  }

  const glyphSpecs = buildGlyphSpecs();
  const fullGroup = new THREE.Group();
  const reflectGroup = new THREE.Group();
  const shadowGroup = new THREE.Group();

  scene.add(fullGroup);
  scene.add(reflectGroup);
  scene.add(shadowGroup);

  const letterRecords = [];

  // Create soft radial shadow texture per letter color
  function createShadowTexture(rgbaColor) {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext("2d");
    const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
    grad.addColorStop(0, "rgba(18, 24, 38, 0.24)");
    grad.addColorStop(0.45, rgbaColor);
    grad.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  function buildLetterMesh(spec, isReflection) {
    const group = new THREE.Group();
    const coreMats = [];
    const glowMats = [];
    const auraMats = [];
    const coreMeshes = [];
    const glowMeshes = [];
    const auraMeshes = [];

    spec.parts.forEach((part) => {
      const outer = makePathFromPoints(part.outer, false);
      const holeLoops = [];
      part.holes.forEach((hPts) => {
        const hole = makePathFromPoints(hPts, true);
        outer.shape.holes.push(hole.shape);
        holeLoops.push(hole.points2D);
      });

      const extrudeGeo = new THREE.ExtrudeGeometry(outer.shape, {
        depth: EXTRUDE_DEPTH,
        bevelEnabled: true,
        bevelThickness: BEVEL_THICKNESS,
        bevelSize: BEVEL_SIZE,
        bevelOffset: 0,
        bevelSegments: 2,
        curveSegments: 12,
      });

      const bodyMesh = new THREE.Mesh(extrudeGeo, bodyMaterial);
      group.add(bodyMesh);

      // Inset neon rim on front bevel crease (leaves crisp dark outer chamfer lip outside!)
      const allLoops = [outer.points2D, ...holeLoops];
      allLoops.forEach((loopPts) => {
        // Razor-crisp inner neon filament
        const coreMat = new THREE.MeshBasicMaterial({
          color: spec.coreColor,
          transparent: isReflection,
          opacity: isReflection ? 0.50 : 1.0,
          toneMapped: false,
        });
        const coreGeo = createLoopTube(loopPts, FRONT_Z + 0.008, 0.017, 8);
        const coreMesh = new THREE.Mesh(coreGeo, coreMat);
        group.add(coreMesh);
        coreMats.push(coreMat);
        coreMeshes.push(coreMesh);

        // Rich saturated neon tube
        const glowMat = new THREE.MeshBasicMaterial({
          color: spec.color,
          transparent: true,
          opacity: isReflection ? 0.28 : 0.88,
          depthWrite: false,
          toneMapped: false,
        });
        const glowGeo = createLoopTube(loopPts, FRONT_Z + 0.005, 0.040, 8);
        const glowMesh = new THREE.Mesh(glowGeo, glowMat);
        group.add(glowMesh);
        glowMats.push(glowMat);
        glowMeshes.push(glowMesh);

        // Soft outer luminous aura
        const auraMat = new THREE.MeshBasicMaterial({
          color: spec.color,
          transparent: true,
          opacity: isReflection ? 0.12 : 0.22,
          depthWrite: false,
          toneMapped: false,
        });
        const auraGeo = createLoopTube(loopPts, FRONT_Z + 0.002, 0.095, 8);
        const auraMesh = new THREE.Mesh(auraGeo, auraMat);
        group.add(auraMesh);
        auraMats.push(auraMat);
        auraMeshes.push(auraMesh);
      });
    });

    return { group, coreMats, glowMats, auraMats, coreMeshes, glowMeshes, auraMeshes };
  }

  // Horizontal layout with even optical kerning for R-u-b-i-X-O
  const KERNING = [0.28, 0.27, 0.29, 0.34, 0.32, 0];
  let cursorX = 0;
  const fullPositions = [];
  glyphSpecs.forEach((spec, idx) => {
    fullPositions.push(cursorX);
    cursorX += spec.width + KERNING[idx];
  });
  const totalWidth = cursorX;
  const centerOffset = -totalWidth * 0.5 - 0.14;

  // Separate centered positions for 1:1 XO Icon mode
  const xoGap = 0.42;
  const xoTotal = glyphSpecs[4].width + xoGap + glyphSpecs[5].width;
  const xoPositions = {
    X: -xoTotal * 0.5 - 0.16,
    O: -xoTotal * 0.5 + glyphSpecs[4].width + xoGap - 0.16,
  };

  const FLOOR_Y = -0.34;

  glyphSpecs.forEach((spec, idx) => {
    const main = buildLetterMesh(spec, false);
    const refl = buildLetterMesh(spec, true);

    const xFull = fullPositions[idx] + centerOffset;
    main.group.position.set(xFull, 0, 0);
    fullGroup.add(main.group);

    refl.group.position.set(xFull, 0, 0);
    reflectGroup.add(refl.group);

    // Soft color-tinted floor shadow plane under each letter
    const shadowGeo = new THREE.PlaneGeometry(spec.width + 0.95, 1.35);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: createShadowTexture(spec.shadowColor),
      transparent: true,
      depthWrite: false,
      opacity: 0.9,
    });
    const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    shadowMesh.rotation.x = -Math.PI / 2;
    shadowMesh.position.set(xFull + spec.width * 0.5 + 0.18, FLOOR_Y + 0.008, EXTRUDE_DEPTH * 0.5);
    shadowGroup.add(shadowMesh);

    letterRecords.push({
      spec,
      main,
      refl,
      shadowMesh,
      xFull,
      isXO: spec.id === "X" || spec.id === "O",
    });
  });

  // Mirror reflection group beneath floor plane
  reflectGroup.scale.y = -1;
  reflectGroup.position.y = FLOOR_Y * 2 - 0.04;

  // --- Styled 3D Satin-Obsidian + Glowing-Rim Rubik's Cube Builder ---
  const CUBE_FACE_SPECS = [
    { axis: "z", dir: 1,  color: 0xff1133, lightColor: 0xe6082c }, // Front: Red (X)
    { axis: "z", dir: -1, color: 0xff6a00, lightColor: 0xe85500 }, // Back: Orange (b)
    { axis: "x", dir: 1,  color: 0x0e7aff, lightColor: 0x0864e6 }, // Right: Blue (O)
    { axis: "x", dir: -1, color: 0x00e86b, lightColor: 0x00c85a }, // Left: Green (R)
    { axis: "y", dir: 1,  color: 0xeef8ff, lightColor: 0x68bcf8 }, // Top: White (i)
    { axis: "y", dir: -1, color: 0xffc800, lightColor: 0xe6a200 }, // Bottom: Yellow (u)
  ];

  function createStyledRubiksCube(totalSize, opts) {
    const isRefl = !!(opts && opts.isReflection);
    const rimOpacity = isRefl ? 0.42 : (opts && opts.rimOpacity != null ? opts.rimOpacity : 0.95);
    const group = new THREE.Group();
    const step = totalSize / 3;
    const cubeletSize = step * 0.91;
    const rimSize = cubeletSize * 0.84;
    const coreSize = cubeletSize * 0.62;
    const tileDepth = cubeletSize * 0.055;

    const cubeletGeo = new THREE.BoxGeometry(cubeletSize, cubeletSize, cubeletSize);
    const rimGeo = new THREE.BoxGeometry(rimSize, rimSize, tileDepth);
    const innerGeo = new THREE.BoxGeometry(coreSize, coreSize, tileDepth * 1.18);

    const rimMats = [];
    const faceMats = CUBE_FACE_SPECS.map((f) => {
      const mat = new THREE.MeshBasicMaterial({
        color: f.color,
        transparent: true,
        opacity: rimOpacity,
        toneMapped: false,
      });
      rimMats.push({ mat, spec: f });
      return mat;
    });

    const halfOffset = cubeletSize * 0.5 + tileDepth * 0.35;

    for (let ix = -1; ix <= 1; ix++) {
      for (let iy = -1; iy <= 1; iy++) {
        for (let iz = -1; iz <= 1; iz++) {
          if (ix === 0 && iy === 0 && iz === 0) continue;
          const cell = new THREE.Group();
          cell.position.set(ix * step, iy * step, iz * step);

          const body = new THREE.Mesh(cubeletGeo, bodyMaterial);
          cell.add(body);

          // Attach glowing neon-framed dark-core stickers on exposed faces
          CUBE_FACE_SPECS.forEach((f, fIdx) => {
            const coord = f.axis === "x" ? ix : f.axis === "y" ? iy : iz;
            if (coord !== f.dir) return;

            const sticker = new THREE.Group();
            const rimMesh = new THREE.Mesh(rimGeo, faceMats[fIdx]);
            const innerMesh = new THREE.Mesh(innerGeo, bodyMaterial);
            innerMesh.position.z = tileDepth * 0.14;
            sticker.add(rimMesh);
            sticker.add(innerMesh);

            if (f.axis === "z") {
              sticker.position.z = f.dir * halfOffset;
              if (f.dir < 0) sticker.rotation.y = Math.PI;
            } else if (f.axis === "x") {
              sticker.position.x = f.dir * halfOffset;
              sticker.rotation.y = f.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
            } else {
              sticker.position.y = f.dir * halfOffset;
              sticker.rotation.x = f.dir > 0 ? -Math.PI / 2 : Math.PI / 2;
            }
            cell.add(sticker);
          });

          group.add(cell);
        }
      }
    }

    // Invisible generous hit-box for smooth individual click-drag rotation
    let hitMesh = null;
    if (!isRefl && opts && opts.cubeId) {
      const hitGeo = new THREE.BoxGeometry(totalSize * 1.18, totalSize * 1.18, totalSize * 1.18);
      const hitMat = new THREE.MeshBasicMaterial({
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      hitMesh = new THREE.Mesh(hitGeo, hitMat);
      hitMesh.userData.cubeId = opts.cubeId;
      group.add(hitMesh);
    }

    return { group, rimMats, hitMesh };
  }

  // Mount rotatable 3D Rubik's cube as the dot of 'i'
  const iRecord = letterRecords.find((r) => r.spec.id === "i");
  const I_CUBE_DEFAULT_ROT = new THREE.Euler(0.42, -0.62, 0.14);
  const iDotCube = createStyledRubiksCube(0.46, { cubeId: "i-cube", isReflection: false, rimOpacity: 0.96 });
  const iDotCubeRefl = createStyledRubiksCube(0.46, { isReflection: true });
  const iCubePos = new THREE.Vector3(0.21 + 1.84 * SLANT_TAN, 1.88, EXTRUDE_DEPTH * 0.5);
  iDotCube.group.position.copy(iCubePos);
  iDotCube.group.rotation.copy(I_CUBE_DEFAULT_ROT);
  iDotCubeRefl.group.position.copy(iCubePos);
  iDotCubeRefl.group.quaternion.copy(iDotCube.group.quaternion);
  iRecord.main.group.add(iDotCube.group);
  iRecord.refl.group.add(iDotCubeRefl.group);

  // Build Variety C Open 3D Isometric Cube Emblem for 1:1 view
  // 6 detached floating obsidian+neon pieces: 4 top diamond tiles (White/Green/Yellow/Orange) + Left Red X + Right Blue O
  function makeUnShearedPath(pts, isHole) {
    const shape = isHole ? new THREE.Path() : new THREE.Shape();
    shape.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) {
      shape.lineTo(pts[i][0], pts[i][1]);
    }
    shape.closePath();
    return { shape, points2D: pts };
  }

  function createEmblemPiece(outerPts, holePtsList, colorSpec, depth, bevelSize, bevelThickness, isRefl) {
    const pieceGroup = new THREE.Group();
    const outer = makeUnShearedPath(outerPts, false);
    const holeLoops = [];
    (holePtsList || []).forEach((h) => {
      const hole = makeUnShearedPath(h, true);
      outer.shape.holes.push(hole.shape);
      holeLoops.push(hole.points2D);
    });

    const geo = new THREE.ExtrudeGeometry(outer.shape, {
      depth,
      bevelEnabled: true,
      bevelThickness,
      bevelSize,
      bevelOffset: 0,
      bevelSegments: 2,
      curveSegments: 14,
    });
    const body = new THREE.Mesh(geo, bodyMaterial);
    pieceGroup.add(body);

    const frontZ = depth + bevelThickness;
    const coreMats = [];
    const glowMats = [];
    const auraMats = [];
    const allLoops = [outer.points2D, ...holeLoops];

    allLoops.forEach((loopPts) => {
      const coreMat = new THREE.MeshBasicMaterial({
        color: colorSpec.coreColor,
        transparent: isRefl,
        opacity: isRefl ? 0.50 : 1.0,
        toneMapped: false,
      });
      pieceGroup.add(new THREE.Mesh(createLoopTube(loopPts, frontZ + 0.008, 0.019, 8), coreMat));
      coreMats.push(coreMat);

      const glowMat = new THREE.MeshBasicMaterial({
        color: colorSpec.color,
        transparent: true,
        opacity: isRefl ? 0.28 : 0.90,
        depthWrite: false,
        toneMapped: false,
      });
      pieceGroup.add(new THREE.Mesh(createLoopTube(loopPts, frontZ + 0.005, 0.044, 8), glowMat));
      glowMats.push(glowMat);

      const auraMat = new THREE.MeshBasicMaterial({
        color: colorSpec.color,
        transparent: true,
        opacity: isRefl ? 0.12 : 0.24,
        depthWrite: false,
        toneMapped: false,
      });
      pieceGroup.add(new THREE.Mesh(createLoopTube(loopPts, frontZ + 0.002, 0.098, 8), auraMat));
      auraMats.push(auraMat);
    });

    return { group: pieceGroup, spec: colorSpec, coreMats, glowMats, auraMats };
  }

  function createVarietyCOpenEmblem(isRefl) {
    const group = new THREE.Group();
    const pieces = [];
    const tileDepth = 0.20;
    const faceDepth = 0.24;
    const bSize = 0.068;
    const bThick = 0.068;

    // 1. Top Face (+Y): 4 detached beveled square tiles in a 2x2 grid (White back, Green left, Yellow right, Orange front)
    const tilePts = squirclePoints(0, 0, 0.43, 0.43, 24, 0.32, false);
    const tileSpecs = [
      { x: -0.56, z: -0.56, color: 0xdcf4ff, coreColor: 0xffffff, lightAura: 0x68bcf8, id: "i", phase: 0.4 },
      { x: -0.56, z:  0.56, color: 0x00e86b, coreColor: 0x5effa8, lightAura: 0x00c85a, id: "R", phase: 1.4 },
      { x:  0.56, z: -0.56, color: 0xffc800, coreColor: 0xffe866, lightAura: 0xe6a200, id: "u", phase: 2.3 },
      { x:  0.56, z:  0.56, color: 0xff5500, coreColor: 0xff8c2b, lightAura: 0xe64a00, id: "b", phase: 3.2 },
    ];
    tileSpecs.forEach((ts) => {
      const p = createEmblemPiece(tilePts, [], ts, tileDepth, bSize, bThick, isRefl);
      p.group.rotation.x = -Math.PI / 2;
      p.group.position.set(ts.x, 1.14, ts.z);
      p.basePos = p.group.position.clone();
      p.floatAxis = new THREE.Vector3(0, 1, 0);
      p.phase = ts.phase;
      group.add(p.group);
      pieces.push(p);
    });

    // 2. Front-Left Face (+Z): Giant bold blunt-chamfered Crimson Red X
    const xFacePts = [
      [-0.92, -0.92], [-0.40, -0.92], [0.00, -0.34], [0.40, -0.92],
      [0.92, -0.92],  [0.34, 0.00],   [0.92, 0.92],  [0.40, 0.92],
      [0.00, 0.34],   [-0.40, 0.92],  [-0.92, 0.92], [-0.34, 0.00],
    ];
    const xColor = { id: "X", color: 0xff1133, coreColor: 0xff5c73, lightAura: 0xe6082c };
    const xPiece = createEmblemPiece(xFacePts, [], xColor, faceDepth, bSize, bThick, isRefl);
    xPiece.group.position.set(0, -0.04, 0.98);
    xPiece.basePos = xPiece.group.position.clone();
    xPiece.floatAxis = new THREE.Vector3(0, 0, 1);
    xPiece.phase = 4.2;
    group.add(xPiece.group);
    pieces.push(xPiece);

    // 3. Front-Right Face (+X): Giant bold wide rounded-squircle Electric Cobalt Blue O
    const oFaceOuter = squirclePoints(0, 0, 0.94, 0.94, 36, 0.42, false);
    const oFaceHole = squirclePoints(0, 0, 0.50, 0.50, 32, 0.54, true);
    const oColor = { id: "O", color: 0x0e7aff, coreColor: 0x5cb2ff, lightAura: 0x0864e6 };
    const oPiece = createEmblemPiece(oFaceOuter, [oFaceHole], oColor, faceDepth, bSize, bThick, isRefl);
    oPiece.group.rotation.y = Math.PI / 2;
    oPiece.group.position.set(0.98, -0.04, 0);
    oPiece.basePos = oPiece.group.position.clone();
    oPiece.floatAxis = new THREE.Vector3(1, 0, 0);
    oPiece.phase = 5.1;
    group.add(oPiece.group);
    pieces.push(oPiece);

    // Invisible hit-box for smooth direct drag-rotation
    let hitMesh = null;
    if (!isRefl) {
      const hitGeo = new THREE.BoxGeometry(2.7, 2.7, 2.7);
      const hitMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
      hitMesh = new THREE.Mesh(hitGeo, hitMat);
      hitMesh.userData.cubeId = "xo-emblem";
      group.add(hitMesh);
    }

    return { group, pieces, rimMats: [], hitMesh };
  }

  // Mount Variety C Open 3D Isometric Emblem as the standard 1:1 icon
  const XO_EMBLEM_DEFAULT_ROT = new THREE.Euler(0.50, -Math.PI / 4, 0.0, "XYZ");
  const xoEmblem = createVarietyCOpenEmblem(false);
  const xoEmblemRefl = createVarietyCOpenEmblem(true);
  const xoEmblemPos = new THREE.Vector3(0.0, 1.38, 0.0);
  xoEmblem.group.position.copy(xoEmblemPos);
  xoEmblem.group.rotation.copy(XO_EMBLEM_DEFAULT_ROT);
  xoEmblemRefl.group.position.copy(xoEmblemPos);
  xoEmblemRefl.group.quaternion.copy(xoEmblem.group.quaternion);
  fullGroup.add(xoEmblem.group);
  reflectGroup.add(xoEmblemRefl.group);

  // Soft studio contact shadow beneath the 1:1 emblem in Light Reflected mode
  const xoShadowGeo = new THREE.PlaneGeometry(3.8, 3.2);
  const xoShadowMat = new THREE.MeshBasicMaterial({
    map: createShadowTexture("rgba(30, 80, 160, 0.22)"),
    transparent: true,
    depthWrite: false,
    opacity: 0.92,
  });
  const xoEmblemShadow = new THREE.Mesh(xoShadowGeo, xoShadowMat);
  xoEmblemShadow.rotation.x = -Math.PI / 2;
  xoEmblemShadow.position.set(0, FLOOR_Y + 0.008, 0.15);
  shadowGroup.add(xoEmblemShadow);

  const interactiveCubes = [
    { id: "i-cube", main: iDotCube, refl: iDotCubeRefl, defaultRot: I_CUBE_DEFAULT_ROT },
    { id: "xo-emblem", main: xoEmblem, refl: xoEmblemRefl, defaultRot: XO_EMBLEM_DEFAULT_ROT },
  ];

  // Radial alpha-faded frosted studio floor (no hard horizon seam!)
  const floorAlphaCanvas = document.createElement("canvas");
  floorAlphaCanvas.width = 256;
  floorAlphaCanvas.height = 256;
  const faCtx = floorAlphaCanvas.getContext("2d");
  const faGrad = faCtx.createRadialGradient(128, 128, 16, 128, 128, 124);
  faGrad.addColorStop(0, "rgba(238, 242, 248, 0.78)");
  faGrad.addColorStop(0.55, "rgba(232, 238, 246, 0.45)");
  faGrad.addColorStop(1, "rgba(226, 233, 244, 0.0)");
  faCtx.fillStyle = faGrad;
  faCtx.fillRect(0, 0, 256, 256);
  const floorTex = new THREE.CanvasTexture(floorAlphaCanvas);

  const floorGeo = new THREE.PlaneGeometry(34, 20);
  const floorMat = new THREE.MeshBasicMaterial({
    map: floorTex,
    transparent: true,
    depthWrite: false,
  });
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.y = FLOOR_Y;
  scene.add(floorMesh);

  // Subtle floor fade mask behind reflection so bottom edges dissolve naturally
  const fadeCanvas = document.createElement("canvas");
  fadeCanvas.width = 64;
  fadeCanvas.height = 256;
  const fCtx = fadeCanvas.getContext("2d");
  const fGrad = fCtx.createLinearGradient(0, 0, 0, 256);
  fGrad.addColorStop(0, "rgba(232, 238, 247, 0.0)");
  fGrad.addColorStop(0.45, "rgba(232, 238, 247, 0.65)");
  fGrad.addColorStop(1, "rgba(226, 233, 244, 1.0)");
  fCtx.fillStyle = fGrad;
  fCtx.fillRect(0, 0, 64, 256);
  const fadeTex = new THREE.CanvasTexture(fadeCanvas);

  const reflFadePlane = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 3.2),
    new THREE.MeshBasicMaterial({
      map: fadeTex,
      transparent: true,
      depthWrite: false,
    })
  );
  reflFadePlane.position.set(0, FLOOR_Y - 1.65, 1.35);
  scene.add(reflFadePlane);

  // --- Mode & Background Switching ---
  function applyBackground(bg) {
    state.bg = bg;
    document.body.classList.remove("bg-light-reflected", "bg-dark", "bg-green", "bg-transparent");
    document.body.classList.add("bg-" + bg);

    const isLight = bg === "light-reflected";
    const isDark = bg === "dark";
    const isGreen = bg === "green";

    floorMesh.visible = isLight;
    reflectGroup.visible = isLight;
    shadowGroup.visible = isLight;
    reflFadePlane.visible = isLight;

    if (isGreen) {
      renderer.setClearColor(0x00ff00, 1);
    } else {
      renderer.setClearColor(0x000000, 0);
    }

    // Tune material sheen & glow blending per background so every color pops cleanly
    bodyMaterial.color.setHex(isDark ? 0x0b0e15 : 0x0e121c);
    bodyMaterial.envMapIntensity = isDark ? 1.75 : isLight ? 1.45 : 1.5;

    letterRecords.forEach(({ spec, main }) => {
      main.glowMats.forEach((m) => {
        if (isLight) {
          m.color.setHex(spec.lightAura);
          m.blending = THREE.NormalBlending;
          m.opacity = spec.id === "i" ? 0.65 : 0.82;
        } else if (isGreen) {
          m.color.setHex(spec.color);
          m.blending = THREE.NormalBlending;
          m.opacity = 0.90;
        } else {
          m.color.setHex(spec.color);
          m.blending = THREE.NormalBlending;
          m.opacity = 0.92;
        }
        m.needsUpdate = true;
      });

      main.auraMats.forEach((m) => {
        if (isLight) {
          m.color.setHex(spec.lightAura);
          m.blending = THREE.NormalBlending;
          m.opacity = spec.id === "i" ? 0.22 : 0.26;
        } else if (isGreen) {
          // Keep chroma-key perimeter tight so green cutout is razor-clean
          m.color.setHex(spec.color);
          m.blending = THREE.NormalBlending;
          m.opacity = 0.10;
        } else {
          m.color.setHex(spec.color);
          m.blending = THREE.AdditiveBlending;
          m.opacity = 0.28;
        }
        m.needsUpdate = true;
      });
    });

    interactiveCubes.forEach(({ main }) => {
      main.rimMats.forEach(({ mat, spec }) => {
        mat.color.setHex(isLight ? spec.lightColor : spec.color);
        mat.needsUpdate = true;
      });
    });

    // Update Variety C Open 1:1 emblem neon rims to match background mode
    xoEmblem.pieces.forEach((p) => {
      p.glowMats.forEach((m) => {
        if (isLight) {
          m.color.setHex(p.spec.lightAura);
          m.blending = THREE.NormalBlending;
          m.opacity = p.spec.id === "i" ? 0.65 : 0.84;
        } else {
          m.color.setHex(p.spec.color);
          m.blending = THREE.NormalBlending;
          m.opacity = 0.92;
        }
        m.needsUpdate = true;
      });
      p.auraMats.forEach((m) => {
        if (isLight) {
          m.color.setHex(p.spec.lightAura);
          m.blending = THREE.NormalBlending;
          m.opacity = p.spec.id === "i" ? 0.22 : 0.26;
        } else if (isGreen) {
          m.color.setHex(p.spec.color);
          m.blending = THREE.NormalBlending;
          m.opacity = 0.10;
        } else {
          m.color.setHex(p.spec.color);
          m.blending = THREE.AdditiveBlending;
          m.opacity = 0.30;
        }
        m.needsUpdate = true;
      });
    });

    document.querySelectorAll('[data-bg]').forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.bg === bg);
    });
  }

  function applyLogoMode(mode) {
    state.mode = mode;
    const isXO = mode === "xo-1x1";

    document.body.classList.toggle("mode-full", !isXO);
    document.body.classList.toggle("mode-xo-1x1", isXO);
    document.getElementById("btn-circle-guide").classList.toggle("is-hidden", !isXO);

    xoEmblem.group.visible = isXO;
    xoEmblemRefl.group.visible = isXO;
    xoEmblemShadow.visible = isXO;

    letterRecords.forEach((rec) => {
      const show = !isXO;
      rec.main.group.visible = show;
      rec.refl.group.visible = show;
      rec.shadowMesh.visible = show;
      rec.main.group.position.x = rec.xFull;
      rec.refl.group.position.x = rec.xFull;
      rec.shadowMesh.position.x = rec.xFull + rec.spec.width * 0.5 + 0.18;
    });

    document.querySelectorAll('[data-mode]').forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.mode === mode);
    });

    resizeRenderer();
    applyCameraPreset(state.camPreset, true);
  }

  // --- Camera Presets & Orbit Controls ---
  function applyCameraPreset(preset, snapImmediate) {
    state.camPreset = preset;
    const isXO = state.mode === "xo-1x1";
    const baseDist = isXO ? 9.0 : 12.6;
    const targetY = isXO ? 1.54 : 1.06;

    const presets = {
      front: { theta: 0, phi: Math.PI / 2 - 0.02, radius: baseDist },
      "hero-left": { theta: -0.44, phi: Math.PI / 2 - 0.14, radius: baseDist * 1.03 },
      "hero-right": { theta: 0.44, phi: Math.PI / 2 - 0.14, radius: baseDist * 1.03 },
      low: { theta: -0.18, phi: Math.PI / 2 + 0.24, radius: baseDist * 0.98 },
      top: { theta: 0.0, phi: Math.PI / 2 - 0.58, radius: baseDist * 1.06 },
    };

    const p = presets[preset] || presets.front;
    camState.desiredTheta = p.theta;
    camState.desiredPhi = p.phi;
    camState.desiredRadius = p.radius;
    camState.desiredTarget.set(0, targetY, EXTRUDE_DEPTH * 0.5);

    if (snapImmediate) {
      camState.theta = camState.desiredTheta;
      camState.phi = camState.desiredPhi;
      camState.radius = camState.desiredRadius;
      camState.target.copy(camState.desiredTarget);
    }

    document.querySelectorAll('[data-cam]').forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.cam === preset);
    });
  }

  // Pointer orbit / pan / zoom + direct individual cube rotation via raycaster
  const raycaster = new THREE.Raycaster();
  const pointerNDC = new THREE.Vector2();
  const worldAxisY = new THREE.Vector3(0, 1, 0);
  const worldAxisX = new THREE.Vector3(1, 0, 0);

  let dragMode = null;
  let activeCube = null;
  let lastX = 0;
  let lastY = 0;

  function pickCubeUnderPointer(e) {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointerNDC, camera);

    const targets = [];
    if (state.mode === "full" && iDotCube.hitMesh) {
      targets.push(iDotCube.hitMesh);
    } else if (state.mode === "xo-1x1" && xoEmblem.hitMesh) {
      targets.push(xoEmblem.hitMesh);
    }
    if (!targets.length) return null;

    const hits = raycaster.intersectObjects(targets, false);
    if (!hits.length) return null;
    const hitId = hits[0].object.userData.cubeId;
    return interactiveCubes.find((c) => c.id === hitId) || null;
  }

  canvas.addEventListener("contextmenu", (e) => e.preventDefault());

  canvas.addEventListener("pointerdown", (e) => {
    lastX = e.clientX;
    lastY = e.clientY;
    canvas.setPointerCapture(e.pointerId);

    if (e.button === 0 && !e.shiftKey) {
      const hitCube = pickCubeUnderPointer(e);
      if (hitCube) {
        dragMode = "cube";
        activeCube = hitCube;
        return;
      }
    }

    dragMode = e.button === 2 || e.shiftKey ? "pan" : "orbit";
    activeCube = null;
    document.querySelectorAll('[data-cam]').forEach((b) => b.classList.remove("is-active"));
  });

  canvas.addEventListener("pointermove", (e) => {
    if (!dragMode) {
      const hoverCube = pickCubeUnderPointer(e);
      canvas.style.cursor = hoverCube ? "move" : "grab";
      return;
    }

    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;

    if (dragMode === "cube" && activeCube) {
      activeCube.main.group.rotateOnWorldAxis(worldAxisY, dx * 0.014);
      activeCube.main.group.rotateOnWorldAxis(worldAxisX, dy * 0.014);
      activeCube.refl.group.quaternion.copy(activeCube.main.group.quaternion);
    } else if (dragMode === "orbit") {
      camState.desiredTheta -= dx * 0.007;
      camState.desiredPhi = Math.max(0.18, Math.min(Math.PI - 0.18, camState.desiredPhi - dy * 0.007));
    } else if (dragMode === "pan") {
      const panScale = camState.desiredRadius * 0.0014;
      camState.desiredTarget.x -= dx * panScale;
      camState.desiredTarget.y += dy * panScale;
    }
  });

  canvas.addEventListener("pointerup", (e) => {
    dragMode = null;
    activeCube = null;
    if (canvas.hasPointerCapture(e.pointerId)) {
      canvas.releasePointerCapture(e.pointerId);
    }
  });

  canvas.addEventListener("wheel", (e) => {
    e.preventDefault();
    const factor = e.deltaY > 0 ? 1.08 : 0.92;
    camState.desiredRadius = Math.max(3.2, Math.min(26, camState.desiredRadius * factor));
  }, { passive: false });

  // --- High-Res PNG Snapshot Export ---
  function savePNG() {
    const isXO = state.mode === "xo-1x1";
    const outW = isXO ? 1024 : 1920;
    const outH = isXO ? 1024 : 1080;

    const prevW = viewport.clientWidth || window.innerWidth;
    const prevH = viewport.clientHeight || window.innerHeight;
    const prevPixelRatio = renderer.getPixelRatio();

    renderer.setPixelRatio(1);
    renderer.setSize(outW, outH, false);
    camera.aspect = outW / outH;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);

    const outCanvas = document.createElement("canvas");
    outCanvas.width = outW;
    outCanvas.height = outH;
    const ctx = outCanvas.getContext("2d");

    if (state.bg === "light-reflected") {
      const grad = ctx.createRadialGradient(outW * 0.5, outH * 0.38, outW * 0.05, outW * 0.5, outH * 0.5, outW * 0.7);
      grad.addColorStop(0, "#f8fafd");
      grad.addColorStop(0.62, "#e7ecf4");
      grad.addColorStop(1, "#d8e0ec");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, outW, outH);
    } else if (state.bg === "dark") {
      const grad = ctx.createRadialGradient(outW * 0.5, outH * 0.42, outW * 0.05, outW * 0.5, outH * 0.5, outW * 0.68);
      grad.addColorStop(0, "#19202e");
      grad.addColorStop(0.68, "#0d1017");
      grad.addColorStop(1, "#07090d");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, outW, outH);
    } else if (state.bg === "green") {
      ctx.fillStyle = "#00ff00";
      ctx.fillRect(0, 0, outW, outH);
    }

    ctx.drawImage(renderer.domElement, 0, 0, outW, outH);

    const link = document.createElement("a");
    link.download = `rubixo-logo-${state.mode}-${state.bg}.png`;
    link.href = outCanvas.toDataURL("image/png");
    link.click();

    // Restore live canvas size
    renderer.setPixelRatio(prevPixelRatio);
    renderer.setSize(prevW, prevH, false);
    camera.aspect = prevW / prevH;
    camera.updateProjectionMatrix();
  }

  // --- UI Wiring ---
  document.querySelectorAll('[data-bg]').forEach((btn) => {
    btn.addEventListener("click", () => applyBackground(btn.dataset.bg));
  });

  document.querySelectorAll('[data-mode]').forEach((btn) => {
    btn.addEventListener("click", () => applyLogoMode(btn.dataset.mode));
  });

  document.querySelectorAll('[data-cam]').forEach((btn) => {
    btn.addEventListener("click", () => applyCameraPreset(btn.dataset.cam, false));
  });

  const btnFloat = document.getElementById("btn-float");
  btnFloat.addEventListener("click", () => {
    state.floatEnabled = !state.floatEnabled;
    btnFloat.textContent = state.floatEnabled ? "Float: On" : "Float: Off";
    btnFloat.classList.toggle("is-active", state.floatEnabled);
    if (!state.floatEnabled) {
      letterRecords.forEach((rec) => {
        rec.main.group.position.y = 0;
        rec.refl.group.position.y = 0;
      });
      xoEmblem.pieces.forEach((p, idx) => {
        p.group.position.copy(p.basePos);
        xoEmblemRefl.pieces[idx].group.position.copy(xoEmblemRefl.pieces[idx].basePos);
      });
    }
  });

  const btnCubeSpin = document.getElementById("btn-cube-spin");
  btnCubeSpin.addEventListener("click", () => {
    state.cubeSpinEnabled = !state.cubeSpinEnabled;
    btnCubeSpin.textContent = state.cubeSpinEnabled ? "Spin Cube: On" : "Spin Cube: Off";
    btnCubeSpin.classList.toggle("is-active", state.cubeSpinEnabled);
  });

  document.getElementById("btn-cube-reset").addEventListener("click", () => {
    interactiveCubes.forEach((c) => {
      c.main.group.rotation.copy(c.defaultRot);
      c.refl.group.quaternion.copy(c.main.group.quaternion);
    });
  });

  const btnCircleGuide = document.getElementById("btn-circle-guide");
  btnCircleGuide.addEventListener("click", () => {
    state.circleGuide = !state.circleGuide;
    document.body.classList.toggle("show-circle-guide", state.circleGuide);
    btnCircleGuide.classList.toggle("is-active", state.circleGuide);
  });

  function setUiHidden(hidden) {
    state.uiHidden = hidden;
    document.body.classList.toggle("ui-hidden", hidden);
    document.getElementById("btn-show-ui").classList.toggle("is-hidden", !hidden);
    resizeRenderer();
  }

  document.getElementById("btn-hide-ui").addEventListener("click", () => setUiHidden(true));
  document.getElementById("btn-show-ui").addEventListener("click", () => setUiHidden(false));
  document.getElementById("btn-shot").addEventListener("click", savePNG);

  window.addEventListener("keydown", (e) => {
    if (e.key === "h" || e.key === "H") {
      setUiHidden(!state.uiHidden);
    }
  });

  function resizeRenderer() {
    const rect = viewport.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width || window.innerWidth));
    const h = Math.max(1, Math.round(rect.height || window.innerHeight));
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  window.addEventListener("resize", resizeRenderer);
  if (typeof ResizeObserver !== "undefined") {
    const ro = new ResizeObserver(() => resizeRenderer());
    ro.observe(viewport);
  }

  // URL params support for quick views (?bg=light-reflected|dark|green|transparent&mode=full|xo-1x1&cam=front|hero-left|...&ui=0)
  const params = new URLSearchParams(window.location.search);
  const initBg = params.get("bg") || "light-reflected";
  const initMode = params.get("mode") || "full";
  const initCam = params.get("cam") || "front";
  if (params.get("ui") === "0") {
    setUiHidden(true);
  }

  applyBackground(initBg);
  applyLogoMode(initMode);
  applyCameraPreset(initCam, true);
  resizeRenderer();

  // --- Animation Loop ---
  const clock = new THREE.Clock();
  function animate() {
    requestAnimationFrame(animate);
    const t = clock.getElapsedTime();

    // Smooth camera damping
    const damp = 0.14;
    camState.theta += (camState.desiredTheta - camState.theta) * damp;
    camState.phi += (camState.desiredPhi - camState.phi) * damp;
    camState.radius += (camState.desiredRadius - camState.radius) * damp;
    camState.target.lerp(camState.desiredTarget, damp);

    const sinPhi = Math.sin(camState.phi);
    camera.position.set(
      camState.target.x + camState.radius * sinPhi * Math.sin(camState.theta),
      camState.target.y + camState.radius * Math.cos(camState.phi),
      camState.target.z + camState.radius * sinPhi * Math.cos(camState.theta)
    );
    camera.lookAt(camState.target);

    // Optional independent floating motion per detached piece
    if (state.floatEnabled) {
      letterRecords.forEach((rec) => {
        const yOff = Math.sin(t * 2.1 + rec.spec.floatPhase) * 0.095;
        rec.main.group.position.y = yOff;
        rec.refl.group.position.y = yOff;
      });
      xoEmblem.pieces.forEach((p, idx) => {
        const off = Math.sin(t * 2.1 + p.phase) * 0.065;
        p.group.position.copy(p.basePos).addScaledVector(p.floatAxis, off);
        xoEmblemRefl.pieces[idx].group.position.copy(xoEmblemRefl.pieces[idx].basePos).addScaledVector(p.floatAxis, off);
      });
    }

    // Optional gentle auto-spin on the active Rubik's cube / 1:1 emblem
    if (state.cubeSpinEnabled && dragMode !== "cube") {
      iDotCube.group.rotateOnWorldAxis(worldAxisY, 0.012);
      iDotCube.group.rotateOnWorldAxis(worldAxisX, 0.005);
      iDotCubeRefl.group.quaternion.copy(iDotCube.group.quaternion);

      xoEmblem.group.rotateOnWorldAxis(worldAxisY, 0.009);
      xoEmblemRefl.group.quaternion.copy(xoEmblem.group.quaternion);
    }

    renderer.render(scene, camera);
  }
  animate();
})();
