/* ==========================================================================
   SPROUTBOX — Real-Time 3D Scroll Film & Interactive Turntable (Three.js)
   Pure Vanilla ES Module · Zero External CDN · Ready for Future GLB/GLTF Swap
   ========================================================================== */

import * as THREE from "./vendor/three.module.js";
import { RoomEnvironment } from "./vendor/addons/environments/RoomEnvironment.js";
import { GLTFLoader } from "./vendor/addons/loaders/GLTFLoader.js";

/* --------------------------------------------------------------------------
   0. Shared Math Helpers & Software-WebGL Guard
   -------------------------------------------------------------------------- */
const _tmpColor = new THREE.Color();
const _targetBg = new THREE.Color();
const _tmpVec = new THREE.Vector3();

const prefersReducedMotion = window.matchMedia(
  "(prefers-reduced-motion: reduce)"
).matches;

function detectSoftwareWebGL() {
  try {
    const probe = document.createElement("canvas");
    const gl = probe.getContext("webgl2") || probe.getContext("webgl");
    if (!gl) return true;
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || "");
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

const isSoftwareGl = detectSoftwareWebGL();

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function lerpKeyframes(t, keys) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i];
    const b = keys[i + 1];
    if (t <= b[0]) {
      const local = smoothstep(a[0], b[0], t);
      return THREE.MathUtils.lerp(a[1], b[1], local);
    }
  }
  return keys[keys.length - 1][1];
}

/* --------------------------------------------------------------------------
   1. Procedural Canvas PBR Textures (Zero External 404s)
   -------------------------------------------------------------------------- */
function createNoiseCanvas(width, height, baseHex, grainAlpha, fibers) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, width, height);

  // Subtle paper speckling
  for (let i = 0; i < fibers * 6; i++) {
    const x = Math.random() * width;
    const y = Math.random() * height;
    const r = Math.random() * 1.9 + 0.35;
    const dark = Math.random() > 0.42;
    ctx.fillStyle = dark
      ? `rgba(48, 34, 20, ${Math.random() * grainAlpha})`
      : `rgba(255, 244, 224, ${Math.random() * grainAlpha * 0.7})`;
    ctx.fillRect(x, y, r, r);
  }

  // Organic fibrous streaks
  for (let i = 0; i < fibers; i++) {
    const x = Math.random() * width;
    const y = Math.random() * height;
    const len = 8 + Math.random() * 34;
    const ang = (Math.random() - 0.5) * 0.45;
    ctx.strokeStyle =
      Math.random() > 0.4
        ? `rgba(82, 56, 32, ${Math.random() * 0.14})`
        : `rgba(246, 233, 208, ${Math.random() * 0.12})`;
    ctx.lineWidth = Math.random() * 1.1 + 0.3;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }

  return canvas;
}

function makeTexture(canvas, maxAnisotropy, isColor = true) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

function createKraftFrontTexture(maxAnisotropy) {
  const c = createNoiseCanvas(1024, 720, "#C6A477", 0.18, 900);
  const ctx = c.getContext("2d");

  // Fine border crease frame
  ctx.strokeStyle = "rgba(48, 39, 30, 0.22)";
  ctx.lineWidth = 3;
  ctx.strokeRect(36, 36, 952, 648);

  // Subtle botanical sprout mark
  ctx.save();
  ctx.translate(512, 210);
  ctx.strokeStyle = "#355B3D";
  ctx.fillStyle = "#355B3D";
  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(0, 56);
  ctx.quadraticCurveTo(0, 0, -4, -36);
  ctx.stroke();

  // Left leaf
  ctx.beginPath();
  ctx.moveTo(-2, 4);
  ctx.bezierCurveTo(-56, -8, -74, -52, -24, -64);
  ctx.bezierCurveTo(-4, -38, -2, -14, -2, 4);
  ctx.fill();

  // Right leaf
  ctx.fillStyle = "#5B7843";
  ctx.beginPath();
  ctx.moveTo(-2, -12);
  ctx.bezierCurveTo(46, -24, 68, -68, 22, -78);
  ctx.bezierCurveTo(2, -52, -2, -28, -2, -12);
  ctx.fill();

  // Soil horizon line
  ctx.strokeStyle = "#583C28";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-58, 56);
  ctx.lineTo(58, 56);
  ctx.stroke();
  ctx.restore();

  // Brand typography
  ctx.fillStyle = "#30271E";
  ctx.textAlign = "center";
  ctx.font = "600 94px 'Barlow Condensed', sans-serif";
  ctx.fillText("SPROUTBOX", 512, 398);

  ctx.fillStyle = "#355B3D";
  ctx.font = "500 25px 'Barlow Condensed', sans-serif";
  ctx.fillText("BIODEGRADABLE  ·  PLANTABLE PACKAGING", 512, 444);

  // Subtle editorial hairline & tagline
  ctx.strokeStyle = "rgba(48, 39, 30, 0.35)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(220, 492);
  ctx.lineTo(804, 492);
  ctx.stroke();

  ctx.fillStyle = "#30271E";
  ctx.font = "italic 36px 'Cormorant Garamond', Georgia, serif";
  ctx.fillText("“Imagine a container whose end starts a life.”", 512, 558);

  ctx.fillStyle = "rgba(48, 39, 30, 0.72)";
  ctx.font = "500 20px 'Barlow Condensed', sans-serif";
  ctx.fillText("PROTECT IN TRANSIT   →   PLANT IN SOIL   →   GROW", 512, 624);

  return makeTexture(c, maxAnisotropy, true);
}

function createKraftBackTexture(maxAnisotropy) {
  const c = createNoiseCanvas(1024, 720, "#BE9B6E", 0.2, 950);
  const ctx = c.getContext("2d");

  ctx.strokeStyle = "rgba(48, 39, 30, 0.22)";
  ctx.lineWidth = 3;
  ctx.strokeRect(36, 36, 952, 648);

  ctx.fillStyle = "#30271E";
  ctx.textAlign = "left";
  ctx.font = "600 28px 'Barlow Condensed', sans-serif";
  ctx.fillText("CONCEPT SPECIFICATION  ·  SECOND PURPOSE", 92, 126);

  ctx.strokeStyle = "rgba(48, 39, 30, 0.35)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(92, 150);
  ctx.lineTo(932, 150);
  ctx.stroke();

  const rows = [
    ["01  OUTER SHELL", "Unbleached corrugated kraft cardboard"],
    ["02  BARRIER", "Thin protective separation liner"],
    ["03  NUTRIENT SHEET", "Water-activated fertiliser-paper layer"],
    ["04  SEEDS", "Selected botanical seeds (conditions vary)"],
  ];

  rows.forEach((row, idx) => {
    const y = 240 + idx * 96;
    ctx.fillStyle = "#355B3D";
    ctx.font = "600 24px 'Barlow Condensed', sans-serif";
    ctx.fillText(row[0], 92, y);

    ctx.fillStyle = "#30271E";
    ctx.font = "400 32px 'Cormorant Garamond', Georgia, serif";
    ctx.fillText(row[1], 360, y);

    ctx.strokeStyle = "rgba(48, 39, 30, 0.16)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(92, y + 32);
    ctx.lineTo(932, y + 32);
    ctx.stroke();
  });

  ctx.fillStyle = "#583C28";
  ctx.font = "italic 28px 'Cormorant Garamond', Georgia, serif";
  ctx.fillText("Remove non-paper shipping tape before placing in suitable soil.", 92, 628);

  return makeTexture(c, maxAnisotropy, true);
}

function createKraftSideTexture(maxAnisotropy) {
  const c = createNoiseCanvas(512, 720, "#B89365", 0.2, 550);
  const ctx = c.getContext("2d");

  // Subtle flute stripes suggesting corrugated board
  ctx.strokeStyle = "rgba(72, 48, 26, 0.08)";
  ctx.lineWidth = 4;
  for (let x = 14; x < 512; x += 18) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 720);
    ctx.stroke();
  }

  ctx.strokeStyle = "rgba(48, 39, 30, 0.2)";
  ctx.lineWidth = 3;
  ctx.strokeRect(28, 28, 456, 664);

  // Side tuck icon + vertical label
  ctx.save();
  ctx.translate(256, 360);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = "#30271E";
  ctx.textAlign = "center";
  ctx.font = "600 32px 'Barlow Condensed', sans-serif";
  ctx.fillText("PLANTABLE  ·  BIODEGRADABLE  ·  KRAFT", 0, 10);
  ctx.restore();

  return makeTexture(c, maxAnisotropy, true);
}

function createKraftPlainTexture(maxAnisotropy) {
  return makeTexture(createNoiseCanvas(512, 512, "#C9A87C", 0.17, 500), maxAnisotropy, true);
}

function createKraftBumpTexture(maxAnisotropy) {
  const c = createNoiseCanvas(512, 512, "#808080", 0.35, 650);
  const ctx = c.getContext("2d");
  ctx.strokeStyle = "rgba(210, 210, 210, 0.14)";
  ctx.lineWidth = 3;
  for (let x = 8; x < 512; x += 16) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }
  return makeTexture(c, maxAnisotropy, false);
}

function createFertiliserPaperTexture(maxAnisotropy, integrated = false) {
  const c = createNoiseCanvas(768, 512, "#EFE4CE", 0.22, 1000);
  const ctx = c.getContext("2d");

  // Mineral & organic specks
  for (let i = 0; i < 420; i++) {
    const x = Math.random() * 768;
    const y = Math.random() * 512;
    const rx = 1.5 + Math.random() * 4.5;
    const ry = 1.2 + Math.random() * 3.0;
    const pick = Math.random();
    if (pick < 0.45) ctx.fillStyle = "rgba(118, 82, 56, 0.58)";
    else if (pick < 0.78) ctx.fillStyle = "rgba(53, 91, 61, 0.52)";
    else ctx.fillStyle = "rgba(120, 150, 90, 0.52)";
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.random() * Math.PI);
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Embedded seed silhouettes for Future Integrated mode
  if (integrated) {
    for (let i = 0; i < 54; i++) {
      const x = 40 + Math.random() * 688;
      const y = 40 + Math.random() * 432;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.random() * Math.PI);
      ctx.fillStyle = i % 2 === 0 ? "#5B3B22" : "#304F35";
      ctx.beginPath();
      ctx.ellipse(0, 0, 7.5, 4.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  return makeTexture(c, maxAnisotropy, true);
}

function createSoilTexture(maxAnisotropy) {
  const c = createNoiseCanvas(512, 512, "#46301F", 0.45, 1100);
  const ctx = c.getContext("2d");
  for (let i = 0; i < 900; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 1 + Math.random() * 3.8;
    ctx.fillStyle =
      Math.random() > 0.5 ? "rgba(28, 18, 12, 0.55)" : "rgba(118, 82, 56, 0.35)";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  return makeTexture(c, maxAnisotropy, true);
}

function createTurntableRingTexture(maxAnisotropy) {
  const size = 1024;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  ctx.clearRect(0, 0, size, size);

  const cx = size / 2;
  const cy = size / 2;
  ctx.strokeStyle = "rgba(48, 39, 30, 0.32)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 430, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = "rgba(48, 39, 30, 0.16)";
  ctx.beginPath();
  ctx.arc(cx, cy, 396, 0, Math.PI * 2);
  ctx.stroke();

  for (let deg = 0; deg < 360; deg += 5) {
    const rad = (deg * Math.PI) / 180;
    const major = deg % 30 === 0;
    const r1 = major ? 404 : 418;
    const r2 = 430;
    ctx.strokeStyle = major ? "rgba(53, 91, 61, 0.6)" : "rgba(48, 39, 30, 0.25)";
    ctx.lineWidth = major ? 2.5 : 1.5;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(rad) * r1, cy + Math.sin(rad) * r1);
    ctx.lineTo(cx + Math.cos(rad) * r2, cy + Math.sin(rad) * r2);
    ctx.stroke();
  }

  return makeTexture(c, maxAnisotropy, true);
}

function createContactShadowTexture() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d");
  const grad = ctx.createRadialGradient(256, 256, 18, 256, 256, 240);
  grad.addColorStop(0, "rgba(32, 24, 16, 0.42)");
  grad.addColorStop(0.55, "rgba(32, 24, 16, 0.16)");
  grad.addColorStop(1, "rgba(32, 24, 16, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

/* --------------------------------------------------------------------------
   2. Composite Multi-Part Procedural SproutBox Assembly
   -------------------------------------------------------------------------- */
function createSeedGeometry() {
  const points = [
    new THREE.Vector2(0.001, -0.14),
    new THREE.Vector2(0.07, -0.10),
    new THREE.Vector2(0.095, -0.02),
    new THREE.Vector2(0.08, 0.065),
    new THREE.Vector2(0.036, 0.13),
    new THREE.Vector2(0.001, 0.16),
  ];
  const geo = new THREE.LatheGeometry(points, 18);
  geo.scale(1, 1, 0.62);
  geo.computeVertexNormals();
  return geo;
}

function createLeafGeometry(length = 0.72, width = 0.28) {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(width, length * 0.28, width * 0.9, length * 0.78, 0, length);
  shape.bezierCurveTo(-width * 0.9, length * 0.78, -width, length * 0.28, 0, 0);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.014,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.006,
    bevelThickness: 0.006,
  });
  geo.center();
  // Slight organic bow
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const x = pos.getX(i);
    const z = pos.getZ(i);
    pos.setZ(i, z + Math.sin((y / length) * Math.PI) * 0.06 - Math.abs(x) * 0.09);
  }
  geo.translate(0, length * 0.45, 0);
  geo.computeVertexNormals();
  return geo;
}

function buildSproutBoxComposite(maxAnisotropy) {
  const root = new THREE.Group();
  root.name = "SproutBoxComposite";

  const W = 2.6;
  const H = 1.85;
  const D = 1.65;
  const T = 0.065;

  const frontTex = createKraftFrontTexture(maxAnisotropy);
  const backTex = createKraftBackTexture(maxAnisotropy);
  const sideTex = createKraftSideTexture(maxAnisotropy);
  const plainTex = createKraftPlainTexture(maxAnisotropy);
  const bumpTex = createKraftBumpTexture(maxAnisotropy);
  const fertTex = createFertiliserPaperTexture(maxAnisotropy, false);
  const fertFutureTex = createFertiliserPaperTexture(maxAnisotropy, true);
  const soilTex = createSoilTexture(maxAnisotropy);

  const matPlain = new THREE.MeshStandardMaterial({
    map: plainTex,
    bumpMap: bumpTex,
    bumpScale: 0.016,
    roughness: 0.88,
    metalness: 0.02,
  });

  const matInner = new THREE.MeshStandardMaterial({
    color: "#AC875B",
    bumpMap: bumpTex,
    bumpScale: 0.02,
    roughness: 0.94,
    metalness: 0.0,
  });

  const matFront = new THREE.MeshStandardMaterial({
    map: frontTex,
    bumpMap: bumpTex,
    bumpScale: 0.012,
    roughness: 0.84,
    metalness: 0.02,
  });

  const matBack = new THREE.MeshStandardMaterial({
    map: backTex,
    bumpMap: bumpTex,
    bumpScale: 0.012,
    roughness: 0.85,
    metalness: 0.02,
  });

  const matSide = new THREE.MeshStandardMaterial({
    map: sideTex,
    bumpMap: bumpTex,
    bumpScale: 0.015,
    roughness: 0.87,
    metalness: 0.02,
  });

  const matFluteEdge = new THREE.MeshStandardMaterial({
    color: "#7E5B37",
    roughness: 0.96,
    metalness: 0.0,
  });

  // Outer Shell Group (Layer 01)
  const shellGroup = new THREE.Group();
  shellGroup.name = "Layer01_OuterShell";
  root.add(shellGroup);

  const bottom = new THREE.Mesh(new THREE.BoxGeometry(W, T, D), matPlain);
  bottom.position.y = -H / 2 + T / 2;
  bottom.castShadow = true;
  bottom.receiveShadow = true;
  shellGroup.add(bottom);

  const frontWall = new THREE.Mesh(
    new THREE.BoxGeometry(W, H, T),
    [matFluteEdge, matFluteEdge, matFluteEdge, matFluteEdge, matFront, matInner]
  );
  frontWall.position.z = D / 2 - T / 2;
  frontWall.castShadow = true;
  frontWall.receiveShadow = true;
  shellGroup.add(frontWall);

  const backWall = new THREE.Mesh(
    new THREE.BoxGeometry(W, H, T),
    [matFluteEdge, matFluteEdge, matFluteEdge, matFluteEdge, matInner, matBack]
  );
  backWall.position.z = -D / 2 + T / 2;
  backWall.castShadow = true;
  backWall.receiveShadow = true;
  shellGroup.add(backWall);

  const leftWall = new THREE.Mesh(
    new THREE.BoxGeometry(T, H, D - T * 2),
    [matInner, matSide, matFluteEdge, matFluteEdge, matFluteEdge, matFluteEdge]
  );
  leftWall.position.x = -W / 2 + T / 2;
  leftWall.castShadow = true;
  leftWall.receiveShadow = true;
  shellGroup.add(leftWall);

  const rightWall = new THREE.Mesh(
    new THREE.BoxGeometry(T, H, D - T * 2),
    [matSide, matInner, matFluteEdge, matFluteEdge, matFluteEdge, matFluteEdge]
  );
  rightWall.position.x = W / 2 - T / 2;
  rightWall.castShadow = true;
  rightWall.receiveShadow = true;
  shellGroup.add(rightWall);

  // Subtle decorative kraft twine / belly band on front corner
  const twineMat = new THREE.MeshStandardMaterial({
    color: "#6E5236",
    roughness: 0.95,
    metalness: 0.0,
  });
  const seamStrip = new THREE.Mesh(
    new THREE.BoxGeometry(W + 0.016, 0.045, 0.016),
    twineMat
  );
  seamStrip.position.set(0, -H / 2 + 0.09, D / 2 + 0.004);
  shellGroup.add(seamStrip);

  // Hinged Side Flaps
  const leftFlapPivot = new THREE.Group();
  leftFlapPivot.position.set(-W / 2 + T / 2, H / 2, 0);
  const leftFlap = new THREE.Mesh(
    new THREE.BoxGeometry(D * 0.44, T * 0.8, D - T * 2.2),
    matPlain
  );
  leftFlap.position.set(D * 0.22, 0, 0);
  leftFlap.castShadow = true;
  leftFlap.receiveShadow = true;
  leftFlapPivot.add(leftFlap);
  shellGroup.add(leftFlapPivot);

  const rightFlapPivot = new THREE.Group();
  rightFlapPivot.position.set(W / 2 - T / 2, H / 2, 0);
  const rightFlap = new THREE.Mesh(
    new THREE.BoxGeometry(D * 0.44, T * 0.8, D - T * 2.2),
    matPlain
  );
  rightFlap.position.set(-D * 0.22, 0, 0);
  rightFlap.castShadow = true;
  rightFlap.receiveShadow = true;
  rightFlapPivot.add(rightFlap);
  shellGroup.add(rightFlapPivot);

  // Hinged Rear Main Lid + Front Tuck Flap
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, H / 2 + 0.01, -D / 2 + T / 2);
  const lidPanel = new THREE.Mesh(
    new THREE.BoxGeometry(W - 0.02, T, D - T),
    [matFluteEdge, matFluteEdge, matPlain, matInner, matFluteEdge, matFluteEdge]
  );
  lidPanel.position.set(0, 0, D / 2 - T / 2);
  lidPanel.castShadow = true;
  lidPanel.receiveShadow = true;
  lidPivot.add(lidPanel);

  // Green pull tab accent
  const lidTabMat = new THREE.MeshStandardMaterial({
    color: "#355B3D",
    roughness: 0.72,
    metalness: 0.04,
  });
  const lidSeal = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.022, 0.24), lidTabMat);
  lidSeal.position.set(0, T / 2 + 0.008, D - 0.22);
  lidPivot.add(lidSeal);

  const frontTuckPivot = new THREE.Group();
  frontTuckPivot.position.set(0, 0, D - T * 0.9);
  const frontTuck = new THREE.Mesh(new THREE.BoxGeometry(W - 0.09, T * 0.85, 0.36), matPlain);
  frontTuck.position.set(0, -0.02, 0.16);
  frontTuck.rotation.x = Math.PI / 2;
  frontTuck.castShadow = true;
  frontTuckPivot.add(frontTuck);
  lidPivot.add(frontTuckPivot);
  shellGroup.add(lidPivot);

  // Layer 02 — Thin Protective Cardboard Barrier
  const barrierGroup = new THREE.Group();
  barrierGroup.name = "Layer02_Barrier";
  const barrierShape = new THREE.Shape();
  const bw = W - T * 2.5;
  const bd = D - T * 2.5;
  barrierShape.moveTo(-bw / 2, -bd / 2);
  barrierShape.lineTo(bw / 2, -bd / 2);
  barrierShape.lineTo(bw / 2, bd / 2);
  barrierShape.lineTo(0.22, bd / 2);
  barrierShape.absarc(0, bd / 2, 0.22, 0, Math.PI, true);
  barrierShape.lineTo(-bw / 2, bd / 2);
  barrierShape.closePath();

  const barrierGeo = new THREE.ExtrudeGeometry(barrierShape, {
    depth: 0.04,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.01,
    bevelThickness: 0.008,
  });
  barrierGeo.rotateX(Math.PI / 2);
  barrierGeo.center();

  const barrierMat = new THREE.MeshStandardMaterial({
    color: "#D8BE9A",
    bumpMap: bumpTex,
    bumpScale: 0.01,
    roughness: 0.86,
    metalness: 0.0,
  });
  const barrierMesh = new THREE.Mesh(barrierGeo, barrierMat);
  barrierMesh.castShadow = true;
  barrierMesh.receiveShadow = true;
  barrierGroup.add(barrierMesh);
  barrierGroup.position.y = -0.35;
  root.add(barrierGroup);

  // Layer 03 — Fertiliser-Paper Sheet
  const fertGroup = new THREE.Group();
  fertGroup.name = "Layer03_Fertiliser";
  const fertMat = new THREE.MeshStandardMaterial({
    map: fertTex,
    bumpMap: bumpTex,
    bumpScale: 0.03,
    roughness: 0.96,
    metalness: 0.0,
  });
  const fertMesh = new THREE.Mesh(
    new THREE.BoxGeometry(bw - 0.08, 0.048, bd - 0.08),
    fertMat
  );
  fertMesh.castShadow = true;
  fertMesh.receiveShadow = true;
  fertGroup.add(fertMesh);
  fertGroup.position.y = -0.52;
  root.add(fertGroup);

  // Layer 04 — Seed Cluster inside box
  const seedGroup = new THREE.Group();
  seedGroup.name = "Layer04_Seeds";
  const seedGeo = createSeedGeometry();
  const seedMatDark = new THREE.MeshStandardMaterial({
    color: "#523620",
    roughness: 0.62,
    metalness: 0.04,
  });
  const seedMatMid = new THREE.MeshStandardMaterial({
    color: "#765238",
    roughness: 0.54,
    metalness: 0.05,
  });
  const seedMatSage = new THREE.MeshStandardMaterial({
    color: "#6C7B52",
    roughness: 0.58,
    metalness: 0.04,
  });

  const seedsInside = [];
  const seedMats = [seedMatDark, seedMatMid, seedMatSage];
  for (let i = 0; i < 16; i++) {
    const mesh = new THREE.Mesh(seedGeo, seedMats[i % 3]);
    const angle = (i / 16) * Math.PI * 2 + (i % 3) * 0.25;
    const radius = 0.22 + (i % 4) * 0.19;
    const basePos = new THREE.Vector3(
      Math.cos(angle) * radius * 1.25,
      (i % 2) * 0.04,
      Math.sin(angle) * radius * 0.72
    );
    mesh.position.copy(basePos);
    mesh.rotation.set(
      Math.PI * 0.45 + (i % 5) * 0.2,
      angle,
      (i % 3) * 0.5
    );
    mesh.scale.setScalar(0.92 + (i % 4) * 0.12);
    mesh.castShadow = true;
    seedGroup.add(mesh);
    seedsInside.push({ mesh, basePos, phase: i * 0.75 });
  }
  seedGroup.position.y = -0.66;
  root.add(seedGroup);

  // Sculpted Soil Bed & Growing Botanical Sprouts (for Scene 04!)
  const growthGroup = new THREE.Group();
  growthGroup.name = "SproutGrowth";
  const soilMat = new THREE.MeshStandardMaterial({
    map: soilTex,
    roughness: 0.98,
    metalness: 0.0,
  });
  const soilGeo = new THREE.SphereGeometry(1.18, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.52);
  soilGeo.scale(1.02, 0.36, 0.64);
  const soilMesh = new THREE.Mesh(soilGeo, soilMat);
  soilMesh.position.y = 0.35;
  soilMesh.receiveShadow = true;
  growthGroup.add(soilMesh);

  const stemMat = new THREE.MeshStandardMaterial({
    color: "#6A8A4B",
    roughness: 0.62,
    metalness: 0.02,
  });
  const leafMatBright = new THREE.MeshStandardMaterial({
    color: "#78965A",
    roughness: 0.46,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });
  const leafMatDeep = new THREE.MeshStandardMaterial({
    color: "#355B3D",
    roughness: 0.5,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });

  const sprouts = [];
  const sproutConfigs = [
    { x: -0.45, z: 0.06, h: 1.55, bend: -0.25, rotY: 0.4, scale: 0.92 },
    { x: 0.05, z: -0.05, h: 2.05, bend: 0.18, rotY: -0.35, scale: 1.1 },
    { x: 0.48, z: 0.12, h: 1.38, bend: 0.28, rotY: 1.1, scale: 0.86 },
  ];

  const leafGeoSmall = createLeafGeometry(0.68, 0.27);
  const leafGeoLarge = createLeafGeometry(0.84, 0.32);

  sproutConfigs.forEach((cfg, idx) => {
    const sg = new THREE.Group();
    sg.position.set(cfg.x, 0.54, cfg.z);

    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(cfg.bend * 0.4, cfg.h * 0.42, 0.04),
      new THREE.Vector3(cfg.bend, cfg.h, -0.02),
    ]);
    const stemGeo = new THREE.TubeGeometry(curve, 18, 0.036 * cfg.scale, 10, false);
    const stem = new THREE.Mesh(stemGeo, stemMat);
    stem.castShadow = true;
    sg.add(stem);

    const tip = curve.getPoint(1);
    const leafL = new THREE.Mesh(
      idx === 1 ? leafGeoLarge : leafGeoSmall,
      leafMatBright
    );
    leafL.position.copy(tip);
    leafL.rotation.set(0.32, cfg.rotY, 0.86);
    leafL.scale.setScalar(cfg.scale);
    leafL.castShadow = true;
    sg.add(leafL);

    const leafR = new THREE.Mesh(
      idx === 1 ? leafGeoLarge : leafGeoSmall,
      leafMatDeep
    );
    leafR.position.copy(tip);
    leafR.rotation.set(-0.24, cfg.rotY + Math.PI, -0.82);
    leafR.scale.setScalar(cfg.scale * 0.94);
    leafR.castShadow = true;
    sg.add(leafR);

    const mid = curve.getPoint(0.66);
    const leafM = new THREE.Mesh(leafGeoSmall, leafMatBright);
    leafM.position.copy(mid);
    leafM.rotation.set(0.4, cfg.rotY + 1.5, 0.72);
    leafM.scale.setScalar(cfg.scale * 0.62);
    sg.add(leafM);

    sg.scale.setScalar(0.001);
    growthGroup.add(sg);
    sprouts.push(sg);
  });

  growthGroup.scale.setScalar(0.001);
  growthGroup.visible = false;
  root.add(growthGroup);

  return {
    root,
    shellGroup,
    leftFlapPivot,
    rightFlapPivot,
    lidPivot,
    frontTuckPivot,
    barrierGroup,
    fertGroup,
    fertMat,
    fertTex,
    fertFutureTex,
    seedGroup,
    seedsInside,
    growthGroup,
    soilMesh,
    sprouts,
    materials: [
      matPlain,
      matInner,
      matFront,
      matBack,
      matSide,
      matFluteEdge,
      twineMat,
      lidTabMat,
      barrierMat,
      fertMat,
      seedMatDark,
      seedMatMid,
      seedMatSage,
      soilMat,
      stemMat,
      leafMatBright,
      leafMatDeep,
    ],
  };
}

/* --------------------------------------------------------------------------
   3. Studio Lighting Rig & Renderer Helper
   -------------------------------------------------------------------------- */
function setupStudioEnvironment(container, initialBg) {
  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    powerPreference: "high-performance",
    alpha: false,
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.setPixelRatio(
    isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
  );
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.style.display = "block";
  renderer.domElement.style.width = "100%";
  renderer.domElement.style.height = "100%";
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(initialBg);
  scene.fog = new THREE.Fog(initialBg, 11.5, 24);

  // Zero-dependency procedural studio environment reflections
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();

  // Warm/Cool 3-point rig
  const hemi = new THREE.HemisphereLight(0xfaf4e8, 0x624d36, 0.92);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xfff1dc, 1.95);
  keyLight.position.set(5.5, 7.5, 6.2);
  keyLight.castShadow = !isSoftwareGl;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 24;
  keyLight.shadow.camera.left = -6;
  keyLight.shadow.camera.right = 6;
  keyLight.shadow.camera.top = 6;
  keyLight.shadow.camera.bottom = -6;
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.normalBias = 0.02;
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0xd9e6d4, 0.72);
  fillLight.position.set(-5.8, 3.0, 3.5);
  scene.add(fillLight);

  const rimLight = new THREE.DirectionalLight(0xffe7c2, 0.9);
  rimLight.position.set(-2.5, 4.8, -6.2);
  scene.add(rimLight);

  return { renderer, scene, keyLight, fillLight, hemi };
}

/* --------------------------------------------------------------------------
   4. Background Orbiting Elements (Counter-Scroll Parallax Ribbons & Seeds)
   -------------------------------------------------------------------------- */
function buildOrbitingEnvironment(scene) {
  const group = new THREE.Group();
  scene.add(group);

  // Two sweeping sculptural kraft/forest ribbons that cross in opposite directions on scroll
  const ribbonCurveA = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-9.5, -2.8, -3.6),
    new THREE.Vector3(-3.4, 0.6, -2.9),
    new THREE.Vector3(2.8, -1.6, -3.8),
    new THREE.Vector3(9.4, 2.4, -3.2),
  ]);
  const ribbonMatA = new THREE.MeshStandardMaterial({
    color: "#355B3D",
    roughness: 0.42,
    metalness: 0.08,
  });
  const ribbonA = new THREE.Mesh(
    new THREE.TubeGeometry(ribbonCurveA, 64, 0.34, 14, false),
    ribbonMatA
  );
  ribbonA.scale.set(1.0, 1.0, 0.35);
  group.add(ribbonA);

  const ribbonCurveB = new THREE.CatmullRomCurve3([
    new THREE.Vector3(9.2, -3.2, -4.4),
    new THREE.Vector3(2.5, 1.4, -4.0),
    new THREE.Vector3(-3.2, -0.8, -4.8),
    new THREE.Vector3(-9.4, 2.9, -4.2),
  ]);
  const ribbonMatB = new THREE.MeshStandardMaterial({
    color: "#C6A477",
    roughness: 0.58,
    metalness: 0.06,
  });
  const ribbonB = new THREE.Mesh(
    new THREE.TubeGeometry(ribbonCurveB, 64, 0.24, 12, false),
    ribbonMatB
  );
  ribbonB.scale.set(1.0, 1.0, 0.42);
  group.add(ribbonB);

  // Floating background botanical leaves & seeds (opposite drift directions)
  const seedGeo = createSeedGeometry();
  const leafGeo = createLeafGeometry(0.95, 0.36);

  const seedMatA = new THREE.MeshStandardMaterial({ color: "#583C28", roughness: 0.5 });
  const seedMatB = new THREE.MeshStandardMaterial({ color: "#8C6544", roughness: 0.46 });
  const leafMatA = new THREE.MeshStandardMaterial({
    color: "#78965A",
    roughness: 0.48,
    side: THREE.DoubleSide,
  });
  const leafMatB = new THREE.MeshStandardMaterial({
    color: "#355B3D",
    roughness: 0.52,
    side: THREE.DoubleSide,
  });

  const orbiters = [];
  const specs = [
    { type: "leaf", x: -4.4, y: 1.9, z: -1.6, dir: 1, spd: 1.1, scale: 0.9 },
    { type: "leaf", x: 4.5, y: -1.6, z: -1.8, dir: -1, spd: 1.3, scale: 1.05 },
    { type: "leaf", x: -3.2, y: -2.1, z: 0.9, dir: -1, spd: 0.9, scale: 0.72 },
    { type: "leaf", x: 3.9, y: 2.2, z: -2.2, dir: 1, spd: 1.25, scale: 0.85 },
    { type: "seed", x: -3.7, y: 0.4, z: 1.2, dir: 1, spd: 1.8, scale: 1.5 },
    { type: "seed", x: 4.1, y: 0.8, z: 0.8, dir: -1, spd: 2.1, scale: 1.65 },
    { type: "seed", x: -2.5, y: 2.4, z: -0.9, dir: -1, spd: 1.6, scale: 1.2 },
    { type: "seed", x: 2.8, y: -2.0, z: 1.1, dir: 1, spd: 1.9, scale: 1.35 },
    { type: "seed", x: -5.1, y: -0.8, z: -1.5, dir: 1, spd: 1.4, scale: 1.9 },
    { type: "seed", x: 5.2, y: 1.7, z: -1.4, dir: -1, spd: 1.5, scale: 1.75 },
    { type: "seed", x: -1.2, y: -2.6, z: -0.4, dir: 1, spd: 1.7, scale: 1.15 },
    { type: "seed", x: 1.4, y: 2.7, z: -1.1, dir: -1, spd: 1.3, scale: 1.25 },
  ];

  specs.forEach((s, i) => {
    const geo = s.type === "leaf" ? leafGeo : seedGeo;
    const mat =
      s.type === "leaf"
        ? i % 2 === 0 ? leafMatA : leafMatB
        : i % 2 === 0 ? seedMatA : seedMatB;
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(s.x, s.y, s.z);
    mesh.scale.setScalar(s.scale);
    mesh.rotation.set(i * 0.7, i * 1.1, i * 0.4);
    group.add(mesh);
    orbiters.push({ mesh, ...s, phase: i * 0.85 });
  });

  // Water droplets (appear during Scene 04 Planting & Watering)
  const dropGeo = new THREE.SphereGeometry(0.08, 12, 12);
  dropGeo.scale(0.85, 1.45, 0.85);
  const dropMat = new THREE.MeshPhysicalMaterial({
    color: "#CBE2D0",
    roughness: 0.08,
    metalness: 0.05,
    transparent: true,
    opacity: 0.0,
    clearcoat: 1.0,
  });
  const droplets = [];
  for (let i = 0; i < 14; i++) {
    const d = new THREE.Mesh(dropGeo, dropMat);
    const dx = (Math.random() - 0.5) * 4.4;
    const dz = (Math.random() - 0.5) * 2.2;
    d.position.set(dx, 2.5 + (i % 5) * 0.8, dz);
    group.add(d);
    droplets.push({ mesh: d, baseX: dx, baseZ: dz, offset: i * 0.28 });
  }

  return { group, ribbonA, ribbonB, ribbonMatA, ribbonMatB, orbiters, droplets, dropMat };
}

/* --------------------------------------------------------------------------
   5. Home Page Continuous Scroll-Film Controller
   -------------------------------------------------------------------------- */
function initHeroFilmStage(trackEl) {
  const canvasHost = trackEl.querySelector("[data-3d-canvas]");
  if (!canvasHost) return;

  const { renderer, scene, keyLight, hemi } = setupStudioEnvironment(canvasHost, "#F2E6D0");
  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 60);
  camera.position.set(0, 0.65, 8.2);

  // Subtle floor shadow & architectural turntable ring (revealed in Scene 05)
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 5.6),
    new THREE.MeshBasicMaterial({
      map: createContactShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.55,
    })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = -1.2;
  scene.add(shadowPlane);

  const ringPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(4.9, 4.9),
    new THREE.MeshBasicMaterial({
      map: createTurntableRingTexture(maxAniso),
      transparent: true,
      depthWrite: false,
      opacity: 0.0,
    })
  );
  ringPlane.rotation.x = -Math.PI / 2;
  ringPlane.position.y = -1.18;
  scene.add(ringPlane);

  // Build hero SproutBox composite
  const box = buildSproutBoxComposite(maxAniso);
  scene.add(box.root);

  // Keep reference for future GLB swap-in
  let customGlbModel = null;

  // Build counter-scrolling background ribbons, leaves & seeds
  const orbit = buildOrbitingEnvironment(scene);

  // Story UI beats & right-edge chapter dots
  const beats = Array.from(trackEl.querySelectorAll("[data-film-beat]"));
  const dots = Array.from(trackEl.querySelectorAll("[data-film-dot]"));
  const dockButtons = Array.from(trackEl.querySelectorAll("[data-inspect-state]"));
  const dockWrap = trackEl.querySelector("[data-inspect-dock]");
  const dockToggle = trackEl.querySelector("[data-dock-toggle]");
  const inspectHint = trackEl.querySelector("[data-inspect-hint]");

  let scrollTarget = 0;
  let scrollSmooth = 0;
  let prevScroll = 0;
  let dragYaw = 0;
  let dragPitch = 0;
  let targetDragYaw = 0;
  let targetDragPitch = 0;
  let isDragging = false;
  let lastPointerX = 0;
  let lastPointerY = 0;
  let inspectOverride = "auto"; // "auto" | "closed" | "open" | "exploded"
  let activeBeatIndex = 0;

  // Size handling
  function resize() {
    const w = canvasHost.clientWidth || window.innerWidth;
    const h = canvasHost.clientHeight || window.innerHeight;
    camera.aspect = w / h;
    // Slight pull-back on portrait phones so hero box fits cleanly
    camera.fov = w < 720 ? 44 : 34;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
  resize();
  window.addEventListener("resize", resize);

  // Track scroll progress within the film container
  function updateScrollTarget() {
    const rect = trackEl.getBoundingClientRect();
    const scrollable = Math.max(1, rect.height - window.innerHeight);
    scrollTarget = THREE.MathUtils.clamp(-rect.top / scrollable, 0, 1);
  }
  window.addEventListener("scroll", updateScrollTarget, { passive: true });
  updateScrollTarget();

  // Right-edge chapter dots click handler
  const beatStops = [0.02, 0.28, 0.52, 0.74, 0.96];
  dots.forEach((dot, idx) => {
    dot.addEventListener("click", () => {
      const rect = trackEl.getBoundingClientRect();
      const trackTop = rect.top + window.scrollY;
      const scrollable = Math.max(1, rect.height - window.innerHeight);
      const dest = trackTop + scrollable * beatStops[idx];
      window.scrollTo({
        top: dest,
        behavior: prefersReducedMotion ? "auto" : "smooth",
      });
    });
  });

  // Inspection dock controls (for final 360° beat or anytime)
  dockButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      inspectOverride = btn.getAttribute("data-inspect-state") || "closed";
      dockButtons.forEach((b) =>
        b.setAttribute("aria-pressed", String(b === btn))
      );
    });
  });

  if (dockToggle && dockWrap) {
    dockToggle.addEventListener("click", () => {
      const collapsed = dockWrap.classList.toggle("is-collapsed");
      dockToggle.setAttribute("aria-expanded", String(!collapsed));
      dockToggle.textContent = collapsed ? "Show controls" : "Hide controls";
    });
  }

  // Pointer drag-to-spin turntable interaction
  const stageEl = trackEl.querySelector(".film-sticky-stage");
  function onPointerDown(e) {
    if (e.target.closest("button, a, nav")) return;
    isDragging = true;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
    if (stageEl) stageEl.classList.add("is-grabbing");
  }
  function onPointerMove(e) {
    if (!isDragging) return;
    const dx = e.clientX - lastPointerX;
    const dy = e.clientY - lastPointerY;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
    targetDragYaw += dx * 0.0085;
    targetDragPitch = THREE.MathUtils.clamp(targetDragPitch + dy * 0.0055, -0.45, 0.55);
  }
  function onPointerUp() {
    isDragging = false;
    if (stageEl) stageEl.classList.remove("is-grabbing");
  }
  if (stageEl) {
    stageEl.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
  }

  // Color keyframes matching the SproutBox editorial palette
  const bgStops = [
    { p: 0.0, c: new THREE.Color("#F2E6D0") },
    { p: 0.25, c: new THREE.Color("#E8D6B9") },
    { p: 0.52, c: new THREE.Color("#E4E4D1") },
    { p: 0.74, c: new THREE.Color("#243F2A") },
    { p: 0.94, c: new THREE.Color("#F2E6D0") },
  ];

  function sampleBgColor(p, out) {
    if (p <= bgStops[0].p) return out.copy(bgStops[0].c);
    for (let i = 0; i < bgStops.length - 1; i++) {
      if (p <= bgStops[i + 1].p) {
        const local = smoothstep(bgStops[i].p, bgStops[i + 1].p, p);
        return out.copy(bgStops[i].c).lerp(bgStops[i + 1].c, local);
      }
    }
    return out.copy(bgStops[bgStops.length - 1].c);
  }

  // Update beat visibility & theme
  function syncOverlayUI(p) {
    let currentBeat = 0;
    if (p >= 0.84) currentBeat = 4;
    else if (p >= 0.63) currentBeat = 3;
    else if (p >= 0.40) currentBeat = 2;
    else if (p >= 0.19) currentBeat = 1;

    if (currentBeat !== activeBeatIndex) {
      activeBeatIndex = currentBeat;
      if (currentBeat < 4) inspectOverride = "auto";
    }

    beats.forEach((beat, idx) => {
      beat.classList.toggle("is-active", idx === currentBeat);
    });
    dots.forEach((dot, idx) => {
      dot.classList.toggle("is-active", idx === currentBeat);
      dot.setAttribute("aria-current", idx === currentBeat ? "true" : "false");
    });

    if (dockWrap) {
      dockWrap.classList.toggle("is-visible", p > 0.81);
    }
    if (inspectHint) {
      inspectHint.classList.toggle("is-visible", p > 0.84);
    }
  }

  // Software-WebGL-safe loop pacing
  let rafId = 0;
  let lastTime = performance.now();

  function afterDraw(cb) {
    const gl = renderer.getContext();
    const sync = gl.fenceSync && gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    if (!sync) {
      rafId = window.setTimeout(cb, 80);
      return;
    }
    gl.flush();
    const poll = () => {
      const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        rafId = window.setTimeout(poll, 6);
      } else {
        gl.deleteSync(sync);
        rafId = window.setTimeout(cb, 80);
      }
    };
    rafId = window.setTimeout(poll, 6);
  }

  function applySceneChoreography(p, dt, elapsed, scrollVel) {
    const isNarrow = (canvasHost.clientWidth || window.innerWidth) < 860;
    const xMult = isNarrow ? 0.0 : 1.0;

    // 1. Background & fog cross-fade
    sampleBgColor(p, _targetBg);
    scene.background.copy(_targetBg);
    scene.fog.color.copy(_targetBg);
    const inForest = smoothstep(0.60, 0.72, p) * (1 - smoothstep(0.80, 0.90, p));
    trackEl.classList.toggle("is-dark-scene", inForest > 0.45);
    keyLight.intensity = THREE.MathUtils.lerp(1.95, 2.25, inForest);
    hemi.intensity = THREE.MathUtils.lerp(0.92, 0.72, inForest);

    // 2. Hero SproutBox position & continuous film rotation across 5 chapters
    const targetX = lerpKeyframes(p, [
      [0.0, 2.38 * xMult],
      [0.26, -1.65 * xMult],
      [0.52, 2.08 * xMult],
      [0.74, -1.45 * xMult],
      [0.95, 1.92 * xMult],
    ]);
    const targetY = lerpKeyframes(p, [
      [0.0, isNarrow ? -0.92 : 0.04],
      [0.26, isNarrow ? -0.78 : 0.12],
      [0.52, isNarrow ? -0.95 : -0.18],
      [0.74, isNarrow ? -0.95 : -0.45],
      [0.95, isNarrow ? -0.85 : -0.05],
    ]);
    const targetZ = lerpKeyframes(p, [
      [0.0, 0.3],
      [0.26, 0.15],
      [0.52, -0.35],
      [0.74, 0.1],
      [0.95, 0.35],
    ]);

    // Dramatic continuous Y turnaround as user scrolls (like the coffee pouch video!)
    const filmYaw = lerpKeyframes(p, [
      [0.0, -0.48],
      [0.26, Math.PI + 0.32],   // Spins past 180° to showcase back spec panel
      [0.52, Math.PI * 2 - 0.56], // Completes full 360° for isometric explode
      [0.74, Math.PI * 2 + 0.35],
      [0.95, Math.PI * 2 - 0.32],
    ]);
    const filmPitch = lerpKeyframes(p, [
      [0.0, 0.2],
      [0.26, 0.14],
      [0.52, 0.42],
      [0.74, 0.28],
      [0.95, 0.24],
    ]);
    const filmRoll = lerpKeyframes(p, [
      [0.0, -0.06],
      [0.26, 0.04],
      [0.52, -0.03],
      [0.74, 0.02],
      [0.95, 0.0],
    ]);

    // Subtle organic breathing hover
    const floatY = prefersReducedMotion ? 0 : Math.sin(elapsed * 1.15) * 0.08;
    const activeObj = customGlbModel || box.root;

    activeObj.position.set(targetX, targetY + floatY, targetZ);
    activeObj.rotation.set(
      filmPitch + dragPitch,
      filmYaw + dragYaw,
      filmRoll
    );
    const scaleVal = isNarrow ? 0.74 : 1.08;
    activeObj.scale.setScalar(scaleVal);

    // 3. Lid Opening & Exploded Layer Kinematics
    let lidAmount = lerpKeyframes(p, [
      [0.0, 0.0],
      [0.34, 0.0],
      [0.48, 1.0],
      [0.82, 0.92],
      [0.95, 0.05],
    ]);
    let explodeAmount = lerpKeyframes(p, [
      [0.0, 0.0],
      [0.38, 0.0],
      [0.53, 1.0],
      [0.64, 0.0],
      [1.0, 0.0],
    ]);
    let growthAmount = lerpKeyframes(p, [
      [0.0, 0.0],
      [0.61, 0.0],
      [0.75, 1.0],
      [0.84, 0.85],
      [0.93, 0.0],
    ]);

    // Honor manual inspection dock toggle during final beat
    if (p > 0.80 && inspectOverride !== "auto") {
      if (inspectOverride === "closed") {
        lidAmount = 0.0;
        explodeAmount = 0.0;
        growthAmount = 0.0;
      } else if (inspectOverride === "open") {
        lidAmount = 1.0;
        explodeAmount = 0.0;
        growthAmount = 0.35;
      } else if (inspectOverride === "exploded") {
        lidAmount = 1.0;
        explodeAmount = 1.0;
        growthAmount = 0.0;
      }
    }

    // Damp mechanical hinges smoothly
    const lidAngle = THREE.MathUtils.lerp(0, -Math.PI * 0.68, lidAmount);
    box.lidPivot.rotation.x = THREE.MathUtils.damp(
      box.lidPivot.rotation.x,
      lidAngle,
      8,
      dt
    );
    box.leftFlapPivot.rotation.z = THREE.MathUtils.damp(
      box.leftFlapPivot.rotation.z,
      THREE.MathUtils.lerp(0, Math.PI * 0.58, lidAmount),
      8,
      dt
    );
    box.rightFlapPivot.rotation.z = THREE.MathUtils.damp(
      box.rightFlapPivot.rotation.z,
      THREE.MathUtils.lerp(0, -Math.PI * 0.58, lidAmount),
      8,
      dt
    );

    box.barrierGroup.position.y = THREE.MathUtils.damp(
      box.barrierGroup.position.y,
      THREE.MathUtils.lerp(-0.35, 1.25, explodeAmount),
      7,
      dt
    );
    box.fertGroup.position.y = THREE.MathUtils.damp(
      box.fertGroup.position.y,
      THREE.MathUtils.lerp(-0.52, 2.05, explodeAmount),
      7,
      dt
    );
    box.seedGroup.position.y = THREE.MathUtils.damp(
      box.seedGroup.position.y,
      THREE.MathUtils.lerp(-0.66, 2.85, explodeAmount),
      7,
      dt
    );

    // Individual seeds float & gently turn when exploded
    box.seedsInside.forEach((s) => {
      const hover = explodeAmount * Math.sin(elapsed * 1.9 + s.phase) * 0.14;
      s.mesh.position.y = s.basePos.y + hover;
      s.mesh.position.x = s.basePos.x * (1 + explodeAmount * 0.32);
      s.mesh.position.z = s.basePos.z * (1 + explodeAmount * 0.32);
      s.mesh.rotation.y += dt * (0.3 + explodeAmount * 0.8);
    });

    // Growth emergence inside open box
    const gScale = Math.max(0.001, growthAmount);
    box.growthGroup.visible = growthAmount > 0.01;
    box.growthGroup.scale.set(
      THREE.MathUtils.clamp(gScale * 1.15, 0.001, 1),
      THREE.MathUtils.clamp(gScale * 1.05, 0.001, 1),
      THREE.MathUtils.clamp(gScale * 1.15, 0.001, 1)
    );
    box.sprouts.forEach((sp, i) => {
      const stagger = THREE.MathUtils.clamp((growthAmount - i * 0.12) / 0.88, 0.001, 1);
      sp.scale.setScalar(stagger);
      sp.rotation.z = Math.sin(elapsed * 1.3 + i) * 0.035 * stagger;
    });

    // Ground contact shadow & turntable ring
    shadowPlane.position.set(targetX, targetY - 1.12, targetZ);
    shadowPlane.material.opacity = THREE.MathUtils.lerp(0.45, 0.25, explodeAmount);
    ringPlane.position.set(targetX, targetY - 1.1, targetZ);
    ringPlane.material.opacity = smoothstep(0.83, 0.94, p) * 0.85;
    ringPlane.rotation.z = dragYaw * 0.5;

    // 4. Counter-scrolling Background Ribbons & Orbiters (change direction with scroll!)
    orbit.ribbonA.position.x = THREE.MathUtils.lerp(-2.2, 2.8, p);
    orbit.ribbonA.position.y = Math.sin(p * Math.PI * 2) * 1.25;
    orbit.ribbonA.rotation.z = p * 0.65 - 0.25;

    orbit.ribbonB.position.x = THREE.MathUtils.lerp(2.6, -2.9, p);
    orbit.ribbonB.position.y = Math.cos(p * Math.PI * 2) * 1.1;
    orbit.ribbonB.rotation.z = -p * 0.72 + 0.28;

    orbit.ribbonMatA.color.set(inForest > 0.45 ? "#78965A" : "#355B3D");

    orbit.orbiters.forEach((o) => {
      // Opposite horizontal drift + spin reacting directly to scroll progress & velocity!
      const scrollShiftX = (p - 0.5) * 4.2 * o.dir;
      const scrollShiftY = Math.sin(p * Math.PI * 2.5 + o.phase) * 1.15;
      o.mesh.position.x = o.x + scrollShiftX;
      o.mesh.position.y = o.y + scrollShiftY + Math.sin(elapsed * 0.9 + o.phase) * 0.14;
      o.mesh.rotation.x += dt * 0.22 * o.dir + scrollVel * 12 * o.dir;
      o.mesh.rotation.y += dt * 0.35 * o.dir + scrollVel * 16 * o.dir;
    });

    // Water droplets fade in & glide down during Scene 04 Planting/Growth
    const dropAlpha = smoothstep(0.61, 0.69, p) * (1 - smoothstep(0.81, 0.89, p));
    orbit.dropMat.opacity = dropAlpha * 0.78;
    orbit.droplets.forEach((d) => {
      d.mesh.visible = dropAlpha > 0.01;
      const fall = ((elapsed * 1.45 + d.offset) % 1) * 3.8;
      d.mesh.position.y = 2.6 - fall;
      d.mesh.position.x = targetX + d.baseX * 0.45;
      d.mesh.position.z = targetZ + d.baseZ * 0.45;
    });

    // Subtle camera breathing & scroll zoom
    _tmpVec.set(0, 0.15, 0);
    camera.position.z = lerpKeyframes(p, [
      [0.0, 7.6],
      [0.26, 7.1],
      [0.52, 8.7],
      [0.74, 7.5],
      [0.95, 7.25],
    ]);
    camera.position.y = lerpKeyframes(p, [
      [0.0, 0.55],
      [0.52, 1.35],
      [0.74, 0.78],
      [0.95, 0.72],
    ]);
    camera.lookAt(_tmpVec);
  }

  function tick(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    const elapsed = now * 0.001;

    // Exponentially damp scroll target for buttery video-scrub feel
    scrollSmooth = prefersReducedMotion
      ? scrollTarget
      : THREE.MathUtils.damp(scrollSmooth, scrollTarget, 6.2, dt);

    const scrollVel = scrollSmooth - prevScroll;
    prevScroll = scrollSmooth;

    dragYaw = THREE.MathUtils.damp(dragYaw, targetDragYaw, 8, dt);
    dragPitch = THREE.MathUtils.damp(dragPitch, targetDragPitch, 8, dt);

    applySceneChoreography(scrollSmooth, dt, elapsed, scrollVel);
    syncOverlayUI(scrollSmooth);

    renderer.render(scene, camera);

    if (isSoftwareGl) afterDraw(() => tick(performance.now()));
    else rafId = window.requestAnimationFrame(tick);
  }

  if (isSoftwareGl) {
    applySceneChoreography(scrollSmooth, 0.016, 0, 0);
    syncOverlayUI(scrollSmooth);
    renderer.render(scene, camera);
    afterDraw(() => tick(performance.now()));
  } else {
    rafId = window.requestAnimationFrame(tick);
  }

  // Public API for seamless drop-in replacement with user's future custom GLB/GLTF model
  window.SproutBox3D = {
    loadCustomGLB(url) {
      return new Promise((resolve, reject) => {
        const loader = new GLTFLoader();
        loader.load(
          url,
          (gltf) => {
            const loaded = gltf.scene;
            const bounds = new THREE.Box3().setFromObject(loaded);
            const size = bounds.getSize(new THREE.Vector3());
            const center = bounds.getCenter(new THREE.Vector3());
            const maxDim = Math.max(size.x, size.y, size.z) || 1;
            loaded.scale.setScalar(2.6 / maxDim);
            loaded.position.sub(center.multiplyScalar(2.6 / maxDim));
            loaded.traverse((node) => {
              if (node.isMesh) {
                node.castShadow = true;
                node.receiveShadow = true;
              }
            });
            box.root.visible = false;
            if (customGlbModel) scene.remove(customGlbModel);
            customGlbModel = loaded;
            scene.add(customGlbModel);
            resolve(customGlbModel);
          },
          undefined,
          reject
        );
      });
    },
    getSceneState: () => ({ progress: scrollSmooth, beat: activeBeatIndex }),
    dispose() {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(rafId);
      renderer.dispose();
    },
  };
}

/* --------------------------------------------------------------------------
   6. Construction Page — Interactive 3D Exploded-Layer Viewer
   -------------------------------------------------------------------------- */
function initConstruction3D(mountEl) {
  const { renderer, scene } = setupStudioEnvironment(mountEl, "#F8F1E4");
  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 40);
  camera.position.set(0, 2.2, 7.6);
  camera.lookAt(0, 0.35, 0);

  const box = buildSproutBoxComposite(maxAniso);
  scene.add(box.root);

  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(5.5, 5.5),
    new THREE.MeshBasicMaterial({
      map: createContactShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.42,
    })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = -1.0;
  scene.add(shadowPlane);

  let exploded = true;
  let archFuture = false;
  let yaw = -0.58;
  let pitch = 0.28;
  let targetYaw = -0.58;
  let targetPitch = 0.28;
  let dragging = false;
  let lastX = 0;
  let lastY = 0;

  function resize() {
    const w = mountEl.clientWidth || 600;
    const h = mountEl.clientHeight || 460;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
  resize();
  window.addEventListener("resize", resize);

  mountEl.addEventListener("pointerdown", (e) => {
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    mountEl.style.cursor = "grabbing";
  });
  window.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    targetYaw += (e.clientX - lastX) * 0.009;
    targetPitch = THREE.MathUtils.clamp(targetPitch + (e.clientY - lastY) * 0.006, -0.35, 0.85);
    lastX = e.clientX;
    lastY = e.clientY;
  });
  window.addEventListener("pointerup", () => {
    dragging = false;
    mountEl.style.cursor = "grab";
  });

  // Wire directly to existing Construction page segmented buttons
  document.querySelectorAll("[data-view-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      exploded = btn.getAttribute("data-view-mode") === "exploded";
    });
  });

  document.querySelectorAll("[data-arch-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      archFuture = btn.getAttribute("data-arch-mode") === "future";
      box.fertMat.map = archFuture ? box.fertFutureTex : box.fertTex;
      box.fertMat.needsUpdate = true;
    });
  });

  document.querySelectorAll("[data-layer-item] .layer-trigger").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.closest("[data-layer-item]")?.getAttribute("data-layer-item");
      if (id === "1") targetPitch = 0.2;
      if (id === "2") targetPitch = 0.42;
      if (id === "3") targetPitch = 0.52;
      if (id === "4") targetPitch = 0.62;
    });
  });

  let rafId = 0;
  let lastTime = performance.now();

  function tick(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;

    if (!dragging && !prefersReducedMotion) {
      targetYaw += dt * 0.14;
    }

    yaw = THREE.MathUtils.damp(yaw, targetYaw, 8, dt);
    pitch = THREE.MathUtils.damp(pitch, targetPitch, 8, dt);
    box.root.rotation.set(pitch, yaw, 0);

    const e = exploded ? 1 : 0;
    box.lidPivot.rotation.x = THREE.MathUtils.damp(
      box.lidPivot.rotation.x,
      THREE.MathUtils.lerp(0, -Math.PI * 0.72, e),
      7,
      dt
    );
    box.leftFlapPivot.rotation.z = THREE.MathUtils.damp(
      box.leftFlapPivot.rotation.z,
      THREE.MathUtils.lerp(0, Math.PI * 0.55, e),
      7,
      dt
    );
    box.rightFlapPivot.rotation.z = THREE.MathUtils.damp(
      box.rightFlapPivot.rotation.z,
      THREE.MathUtils.lerp(0, -Math.PI * 0.55, e),
      7,
      dt
    );

    box.barrierGroup.position.y = THREE.MathUtils.damp(
      box.barrierGroup.position.y,
      THREE.MathUtils.lerp(-0.35, 1.15, e),
      7,
      dt
    );
    box.fertGroup.position.y = THREE.MathUtils.damp(
      box.fertGroup.position.y,
      THREE.MathUtils.lerp(-0.52, 2.05, e),
      7,
      dt
    );
    box.seedGroup.visible = !archFuture;
    box.seedGroup.position.y = THREE.MathUtils.damp(
      box.seedGroup.position.y,
      THREE.MathUtils.lerp(-0.66, 2.85, e),
      7,
      dt
    );

    renderer.render(scene, camera);

    if (isSoftwareGl) {
      window.setTimeout(() => tick(performance.now()), 90);
    } else {
      rafId = window.requestAnimationFrame(tick);
    }
  }

  tick(performance.now());

  return () => {
    window.cancelAnimationFrame(rafId);
    renderer.dispose();
  };
}

/* --------------------------------------------------------------------------
   7. Auto-Mount Based on Page Data Attributes
   -------------------------------------------------------------------------- */
const heroFilmEl = document.querySelector('[data-sproutbox-stage="hero-film"]');
if (heroFilmEl) {
  initHeroFilmStage(heroFilmEl);
}

const constructionEl = document.querySelector('[data-sproutbox-stage="construction-viewer"]');
if (constructionEl) {
  initConstruction3D(constructionEl);
}
