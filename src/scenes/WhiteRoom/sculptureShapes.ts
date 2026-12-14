export const GRID_V = 48; // latitude / lengthwise rings
export const GRID_U = 72; // longitude / cross-section points
export const VERTEX_COUNT = GRID_V * GRID_U;
export const SOCIAL_STEP = 3; // use every 3rd vertex in Social so logos stay airy and uncramped

export type BlobHarmonic = {
  fx: number;
  fy: number;
  fz: number;
  amp: number;
  phase: number;
  speed: number;
};

export type RandomBlobConfig = {
  harmonics: BlobHarmonic[];
  baseYaw: number;
  basePitch: number;
  spinSpeed: number;
};

export type ShapeGeometry = {
  x: Float32Array;
  y: Float32Array;
  z: Float32Array;
  weight: Float32Array;
  connectU: Uint8Array;
  connectV: Uint8Array;
};

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function randRange(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

/**
 * Generates randomized multi-octave 3D wave parameters on every page load
 * so each visitor gets a unique organic energy blob.
 */
export function createRandomBlobConfig(): RandomBlobConfig {
  return {
    harmonics: [
      {
        fx: randRange(1.8, 3.1),
        fy: randRange(1.7, 2.9),
        fz: randRange(1.9, 3.2),
        amp: randRange(0.2, 0.28),
        phase: randRange(0, Math.PI * 2),
        speed: randRange(0.55, 0.9),
      },
      {
        fx: randRange(3.2, 4.8),
        fy: randRange(3.0, 4.6),
        fz: randRange(3.1, 4.9),
        amp: randRange(0.11, 0.17),
        phase: randRange(0, Math.PI * 2),
        speed: randRange(-0.85, -0.45),
      },
      {
        fx: randRange(4.8, 6.6),
        fy: randRange(4.4, 6.4),
        fz: randRange(4.6, 6.8),
        amp: randRange(0.055, 0.09),
        phase: randRange(0, Math.PI * 2),
        speed: randRange(0.7, 1.15),
      },
      {
        fx: randRange(2.1, 3.7),
        fy: randRange(2.4, 4.0),
        fz: randRange(1.6, 3.0),
        amp: randRange(0.09, 0.15),
        phase: randRange(0, Math.PI * 2),
        speed: randRange(-0.6, 0.6),
      },
    ],
    baseYaw: randRange(0, Math.PI * 2),
    basePitch: randRange(-0.35, 0.35),
    spinSpeed: randRange(0.16, 0.26) * (Math.random() > 0.5 ? 1 : -1),
  };
}

function allocateGeometry(): ShapeGeometry {
  return {
    x: new Float32Array(VERTEX_COUNT),
    y: new Float32Array(VERTEX_COUNT),
    z: new Float32Array(VERTEX_COUNT),
    weight: new Float32Array(VERTEX_COUNT),
    connectU: new Uint8Array(VERTEX_COUNT),
    connectV: new Uint8Array(VERTEX_COUNT),
  };
}

/**
 * Evaluates the live undulating randomized energy blob into an existing geometry buffer.
 * Called per frame when the blob is visible or morphing so it breathes like living energy.
 */
export function updateBlobGeometry(
  target: ShapeGeometry,
  config: RandomBlobConfig,
  time: number,
  expansionMultiplier = 1
): void {
  const h0 = config.harmonics[0];
  const h1 = config.harmonics[1];
  const h2 = config.harmonics[2];
  const h3 = config.harmonics[3];

  const t0 = h0.phase + time * h0.speed;
  const t1 = h1.phase + time * h1.speed;
  const t2 = h2.phase + time * h2.speed;
  const t3 = h3.phase + time * h3.speed;

  for (let r = 0; r < GRID_V; r++) {
    // Avoid exact pole overlap at 0 and PI so surface ribs flow cleanly
    const phi = 0.06 + (r / (GRID_V - 1)) * (Math.PI - 0.12);
    const sinPhi = Math.sin(phi);
    const cosPhi = Math.cos(phi);

    for (let c = 0; c < GRID_U; c++) {
      const idx = r * GRID_U + c;
      const theta = (c / GRID_U) * Math.PI * 2;

      const nx = sinPhi * Math.cos(theta);
      const ny = cosPhi;
      const nz = sinPhi * Math.sin(theta);

      // Layered 3D organic harmonic folds creating silky ridges like the reference mesh
      const w0 =
        Math.sin(nx * h0.fx + ny * h0.fy + t0) *
        Math.cos(nz * h0.fz - t0 * 0.6);
      const w1 =
        Math.sin(ny * h1.fx - nz * h1.fy + t1) *
        Math.cos(nx * h1.fz + t1 * 0.7);
      const w2 =
        Math.cos(nx * h2.fx + nz * h2.fy + ny * h2.fz + t2);
      const w3 =
        Math.sin(nx * h3.fx - ny * h3.fy + nz * h3.fz + t3);

      const displacement =
        1 +
        w0 * h0.amp +
        w1 * h1.amp +
        w2 * h2.amp +
        w3 * h3.amp;

      // Subtle tangential twist enhances the flowing liquid ribbon density
      const twist = (w0 * 0.14 + w1 * 0.09) * expansionMultiplier;
      const cosTw = Math.cos(twist);
      const sinTw = Math.sin(twist);
      const tx = nx * cosTw - nz * sinTw;
      const tz = nx * sinTw + nz * cosTw;

      const radius = displacement * expansionMultiplier;

      target.x[idx] = tx * radius;
      target.y[idx] = ny * radius;
      target.z[idx] = tz * radius;
      target.weight[idx] = clamp(0.8 + (displacement - 0.85) * 0.9, 0.65, 1.45);
      target.connectU[idx] = 1;
      target.connectV[idx] = r < GRID_V - 1 ? 1 : 0;
    }
  }
}

export function createBlobGeometry(config: RandomBlobConfig): ShapeGeometry {
  const geom = allocateGeometry();
  updateBlobGeometry(geom, config, 0, 1);
  return geom;
}

/**
 * Generates an organic, scattered 3D water-wave particle field for the "Me" section
 * using Gerstner-like orbital swells, crest spray dispersion, and deterministic per-particle
 * jitter so particles flow naturally like real water instead of sitting on straight grid lines.
 */
export function updateMeWaveGeometry(
  target: ShapeGeometry,
  time: number,
  alignYaw = 0
): void {
  for (let r = 0; r < GRID_V; r++) {
    // r = 0 is bottom (+y) and r = GRID_V - 1 is top (-y) on the WORK blob, so keep v = +1 (front/bottom) -> -1 (back/top)
    const v = 1 - (r / (GRID_V - 1)) * 2;

    for (let c = 0; c < GRID_U; c++) {
      const idx = r * GRID_U + c;
      const theta = (c / GRID_U) * Math.PI * 2;
      const thetaRel = theta - alignYaw;

      // Seamless triangle-wave unwrapping in [-1, 1] preserves left/right alignment with zero seam pop
      const u = (2 / Math.PI) * Math.asin(clamp(Math.cos(thetaRel), -1, 1));
      const frontBack = Math.sin(thetaRel);

      // Deterministic per-particle hashes break up all straight row/column lattice lines
      const rawA = Math.sin(idx * 12.9898 + 0.5) * 43758.5453;
      const hashA = rawA - Math.floor(rawA);
      const rawB = Math.sin(idx * 78.233 + 1.9) * 24634.6345;
      const hashB = rawB - Math.floor(rawB);
      const rawC = Math.sin(idx * 37.719 + 4.3) * 19283.4712;
      const hashC = rawC - Math.floor(rawC);

      const uEff = u + (hashA - 0.5) * 0.26;
      const vEff = v + (hashB - 0.5) * 0.28;

      // Overlapping Gerstner-style ocean wave trains (peaked crests, broad troughs, horizontal surge)
      const phase1 = uEff * 3.15 + vEff * 1.45 - time * 0.72;
      const phase2 = uEff * 5.05 - vEff * 2.55 - time * 0.54 + 1.3;
      const phase3 = uEff * 2.15 + vEff * 3.75 - time * 0.42 + 2.7;

      const surgeX =
        -Math.sin(phase1) * 0.14 -
        Math.sin(phase2) * 0.07 +
        Math.cos(phase3) * 0.05;

      const waveElevation =
        Math.cos(phase1) * 0.24 +
        Math.cos(phase2) * 0.12 +
        Math.cos(phase3) * 0.11;

      // Subtle foam/spray scatter lifted around wave crests for natural water texture
      const crestMask = clamp((waveElevation + 0.1) / 0.45, 0, 1);
      const sprayX = (hashC - 0.5) * (0.14 + crestMask * 0.18);
      const sprayY =
        (hashA - 0.5) * (0.12 + crestMask * 0.2) -
        crestMask * hashC * 0.14;
      const sprayZ = (hashB - 0.5) * (0.18 + crestMask * 0.16);

      const swirlX = Math.sin(vEff * 2.8 + time * 0.45 + hashC * 3.1) * 0.06;
      const sheetLift = (1 - frontBack) * 0.1;

      const x = uEff * 1.02 + surgeX + swirlX + sprayX + frontBack * 0.06;
      const y =
        vEff * 0.44 -
        waveElevation * 0.85 +
        uEff * 0.08 +
        sprayY -
        sheetLift;
      const z =
        vEff * 0.5 +
        waveElevation * 0.36 +
        frontBack * 0.26 +
        sprayZ;

      target.x[idx] = x;
      target.y[idx] = y;
      target.z[idx] = z;
      target.weight[idx] = clamp(
        0.64 + hashC * 0.48 + crestMask * 0.3,
        0.58,
        1.42
      );
      target.connectU[idx] = 0;
      target.connectV[idx] = 0;
    }
  }
}

export function createMeWaveGeometry(alignYaw = 0): ShapeGeometry {
  const geom = allocateGeometry();
  updateMeWaveGeometry(geom, 0, alignYaw);
  return geom;
}

/**
 * Generates a crisp 3D folded Paper Airplane across the 68 x 44 mesh for the Contact section:
 * - `v` runs from the pointed nose (0) back to the swept tail (1)
 * - `u` folds across left wingtip -> left inner fold -> bottom keel -> right inner fold -> right wingtip
 */
export function createPaperAirplaneGeometry(): ShapeGeometry {
  const geom = allocateGeometry();

  for (let r = 0; r < GRID_V; r++) {
    const v = r / (GRID_V - 1); // 0 = nose tip, 1 = tail edge
    // Swept-back length from nose (+1.18) to tail (-0.98)
    const noseTailZ = 1.18 - v * 2.16;
    const widthScale = Math.pow(v, 0.88);

    for (let c = 0; c < GRID_U; c++) {
      const idx = r * GRID_U + c;
      // Parameterize cross-section s in [-1, 1] continuously across the 4 paper creases
      const s = (c / (GRID_U - 1)) * 2 - 1;
      const absS = Math.abs(s);
      const signS = s < 0 ? -1 : 1;

      let x: number;
      let y: number;
      let z = noseTailZ;
      let weight = 0.95;

      if (absS <= 0.34) {
        // Center fuselage keel V-fold: drops from upper inner fold down to sharp bottom keel
        const t = absS / 0.34; // 0 = bottom keel center, 1 = upper inner crease
        x = signS * t * 0.2 * widthScale;
        y = (0.34 * (1 - t) - 0.03 * t) * widthScale;
        // Slight classic tail V-notch on the bottom keel
        z += (1 - t) * Math.pow(v, 2.2) * 0.24;
        weight = absS < 0.05 || absS > 0.3 ? 1.25 : 0.92;
      } else {
        // Outer wings: extend from upper inner crease out to swept wingtips with slight dihedral lift
        const t = (absS - 0.34) / 0.66; // 0 = inner crease, 1 = outer wingtip
        x = signS * (0.2 + t * 0.95) * widthScale;
        y = (-0.03 - t * 0.11 + t * t * 0.04) * widthScale;
        // Subtle swept-wing trailing edge curvature
        z -= Math.pow(t, 1.4) * v * 0.16;
        weight = t > 0.92 ? 1.28 : 0.9;
      }

      // Lift the nose very slightly for dynamic flight posture
      y -= (1 - v) * 0.08;

      geom.x[idx] = x;
      geom.y[idx] = y;
      geom.z[idx] = z;
      geom.weight[idx] = weight;
      // Keep cross-section connected cleanly except wrapping wingtip-to-wingtip
      geom.connectU[idx] = c < GRID_U - 1 ? 1 : 0;
      geom.connectV[idx] = r < GRID_V - 1 ? 1 : 0;
    }
  }

  return geom;
}

/**
 * Distributes any number of project anchor vertices evenly across the front-facing
 * mid-hemisphere of the Work blob so labels and squeeze-out cards stay separated
 * and legible as more projects are added over time.
 */
export function getProjectAnchorIndices(
  count: number,
  baseYaw: number
): number[] {
  if (count <= 0) return [];

  // Camera looks along +Z after yaw rotation; theta facing viewer satisfies
  // sin(theta + baseYaw) ~ +1 -> theta_front = PI/2 - baseYaw (with R_y convention).
  // Actually with x1 = x*cosY + z*sinY, z1 = -x*sinY + z*cosY and x = sinPhi*cosTheta, z = sinPhi*sinTheta:
  // z1 = sinPhi * sin(theta - yaw). Facing +Z means sin(theta - yaw) > 0, peak at theta = yaw + PI/2.
  const frontTheta = baseYaw + Math.PI * 0.5;
  const arcSpan = Math.min(Math.PI * 0.78, 0.55 + count * 0.18);

  const indices: number[] = [];
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0.5 : i / (count - 1);
    const thetaOffset = (t - 0.5) * arcSpan;
    const rawTheta = frontTheta + thetaOffset;
    const normTheta = ((rawTheta % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);

    const col = Math.round((normTheta / (Math.PI * 2)) * GRID_U) % GRID_U;

    // Alternate / stagger latitudes smoothly in the front equatorial band so nodes stay well below the header
    const stagger = count <= 2
      ? i === 0
        ? 0.43
        : 0.57
      : 0.36 + ((i * 0.61803398875) % 1) * 0.28;
    const row = clamp(Math.round(stagger * (GRID_V - 1)), 12, GRID_V - 13);

    indices.push(row * GRID_U + col);
  }

  return indices;
}

const GITHUB_INVERT_PATH =
  "M48.854 0C21.839 0 0 22 0 49.217c0 21.756 13.993 40.172 33.405 46.69 2.427.49 3.316-1.059 3.316-2.362 0-1.141-.08-5.052-.08-9.127-13.59 2.934-16.42-5.867-16.42-5.867-2.184-5.704-5.42-7.17-5.42-7.17-4.448-3.015.324-3.015.324-3.015 4.934.326 7.523 5.052 7.523 5.052 4.367 7.496 11.404 5.378 14.235 4.074.404-3.178 1.699-5.378 3.074-6.6-10.839-1.141-22.243-5.378-22.243-24.283 0-5.378 1.94-9.778 5.014-13.2-.485-1.222-2.184-6.275.486-13.038 0 0 4.125-1.304 13.426 5.052a46.97 46.97 0 0 1 12.214-1.63c4.125 0 8.33.571 12.213 1.63 9.302-6.356 13.427-5.052 13.427-5.052 2.67 6.763.97 11.816.485 13.038 3.155 3.422 5.015 7.822 5.015 13.2 0 18.905-11.404 23.06-22.324 24.283 1.78 1.548 3.316 4.481 3.316 9.126 0 6.6-.08 11.897-.08 13.526 0 1.304.89 2.853 3.316 2.364 19.412-6.52 33.405-24.935 33.405-46.691C97.707 22 75.788 0 48.854 0z";

function populateGeometryFromCanvas(
  target: ShapeGeometry,
  size: number,
  drawMask: (ctx: CanvasRenderingContext2D) => void,
  depthFn: (nx: number, ny: number, isEdge: boolean) => number,
  isPixelFilled?: (r: number, g: number, b: number, a: number) => boolean,
  stride = 1
): void {
  if (typeof document === "undefined") return;

  const offscreen = document.createElement("canvas");
  offscreen.width = size;
  offscreen.height = size;
  const ctx = offscreen.getContext("2d");
  if (!ctx) return;

  drawMask(ctx);
  const { data } = ctx.getImageData(0, 0, size, size);

  const edgePoints: Array<{ x: number; y: number; angle: number }> = [];
  const fillPoints: Array<{ x: number; y: number; angle: number }> = [];

  const isFilled = (px: number, py: number) => {
    if (px < 0 || py < 0 || px >= size || py >= size) return false;
    const off = (py * size + px) * 4;
    if (isPixelFilled) {
      return isPixelFilled(
        data[off],
        data[off + 1],
        data[off + 2],
        data[off + 3]
      );
    }
    return data[off + 3] > 110;
  };

  for (let py = 1; py < size - 1; py++) {
    for (let px = 1; px < size - 1; px++) {
      if (!isFilled(px, py)) continue;

      const nx = (px / (size - 1)) * 2 - 1;
      const ny = (py / (size - 1)) * 2 - 1;
      const angle = Math.atan2(ny, nx);

      const onBoundary =
        !isFilled(px - 1, py) ||
        !isFilled(px + 1, py) ||
        !isFilled(px, py - 1) ||
        !isFilled(px, py + 1);

      if (onBoundary) {
        edgePoints.push({ x: nx, y: ny, angle });
      } else if (px % 3 === 0 && py % 3 === 0) {
        fillPoints.push({ x: nx, y: ny, angle });
      }
    }
  }

  const slotCount = Math.ceil(VERTEX_COUNT / stride);
  const combined: Array<{ x: number; y: number; edge: boolean; angle: number }> = [];

  const edgeTarget = Math.min(edgePoints.length, Math.floor(slotCount * 0.58));
  for (let i = 0; i < edgeTarget; i++) {
    const p = edgePoints[Math.floor((i / edgeTarget) * edgePoints.length)];
    combined.push({ x: p.x, y: p.y, edge: true, angle: p.angle });
  }

  const remaining = slotCount - combined.length;
  if (fillPoints.length > 0) {
    for (let i = 0; i < remaining; i++) {
      const p = fillPoints[Math.floor((i / remaining) * fillPoints.length)];
      combined.push({ x: p.x, y: p.y, edge: false, angle: p.angle });
    }
  } else if (edgePoints.length > 0) {
    for (let i = 0; i < remaining; i++) {
      const p = edgePoints[Math.floor((i / remaining) * edgePoints.length)];
      combined.push({ x: p.x, y: p.y, edge: true, angle: p.angle });
    }
  }

  combined.sort((a, b) => a.angle - b.angle);

  for (let i = 0; i < VERTEX_COUNT; i++) {
    const slot = Math.floor(i / stride) % Math.max(1, combined.length);
    const pt = combined[slot];
    if (!pt) continue;
    target.x[i] = pt.x * 0.96;
    target.y[i] = pt.y * 0.96;
    target.z[i] = depthFn(pt.x, pt.y, pt.edge);
    target.weight[i] = pt.edge ? 1.24 : 0.94;
    target.connectU[i] = 0;
    target.connectV[i] = 0;
  }
}

function sampleMaskToGeometry(
  size: number,
  drawMask: (ctx: CanvasRenderingContext2D) => void,
  depthFn: (nx: number, ny: number, isEdge: boolean) => number,
  stride = 1
): ShapeGeometry {
  const geom = allocateGeometry();
  populateGeometryFromCanvas(geom, size, drawMask, depthFn, undefined, stride);
  return geom;
}

/**
 * Generates an accurate 3D particle silhouette of the official GitHub Octocat mark.
 */
export function createGitHubLogoGeometry(): ShapeGeometry {
  const size = 220;
  return sampleMaskToGeometry(
    size,
    (ctx) => {
      ctx.save();
      const pad = 16;
      const scale = (size - pad * 2) / 98;
      ctx.translate(pad, pad + 1);
      ctx.scale(scale, scale);
      ctx.fillStyle = "#000000";
      ctx.fill(new Path2D(GITHUB_INVERT_PATH));
      ctx.restore();
    },
    (nx, ny, isEdge) => {
      const r2 = Math.min(1, nx * nx + ny * ny);
      return (1 - r2) * 0.22 + (isEdge ? 0.08 : 0);
    },
    SOCIAL_STEP
  );
}

function pointOnRoundedSquare(
  s: number,
  half: number,
  radius: number
): { x: number; y: number } {
  const straight = (half - radius) * 2;
  const arcLen = (Math.PI * 0.5) * radius;
  const totalPerimeter = 4 * straight + 4 * arcLen;
  let d = (((s % 1) + 1) % 1) * totalPerimeter;

  const inner = half - radius;

  // Top edge (left -> right)
  if (d < straight) return { x: -inner + d, y: -half };
  d -= straight;
  // Top-right corner
  if (d < arcLen) {
    const a = -Math.PI * 0.5 + (d / arcLen) * (Math.PI * 0.5);
    return { x: inner + Math.cos(a) * radius, y: -inner + Math.sin(a) * radius };
  }
  d -= arcLen;
  // Right edge (top -> bottom)
  if (d < straight) return { x: half, y: -inner + d };
  d -= straight;
  // Bottom-right corner
  if (d < arcLen) {
    const a = (d / arcLen) * (Math.PI * 0.5);
    return { x: inner + Math.cos(a) * radius, y: inner + Math.sin(a) * radius };
  }
  d -= arcLen;
  // Bottom edge (right -> left)
  if (d < straight) return { x: inner - d, y: half };
  d -= straight;
  // Bottom-left corner
  if (d < arcLen) {
    const a = Math.PI * 0.5 + (d / arcLen) * (Math.PI * 0.5);
    return { x: -inner + Math.cos(a) * radius, y: inner + Math.sin(a) * radius };
  }
  d -= arcLen;
  // Left edge (bottom -> top)
  if (d < straight) return { x: -half, y: inner - d };
  d -= straight;
  // Top-left corner
  const a = Math.PI + (d / arcLen) * (Math.PI * 0.5);
  return { x: -inner + Math.cos(a) * radius, y: -inner + Math.sin(a) * radius };
}

/**
 * Generates an accurate, perfectly leveled parametric 3D Instagram glyph:
 * continuous 3-ring rounded squircle frame, 3-ring camera lens, and flash dot.
 */
export function createInstagramLogoGeometry(): ShapeGeometry {
  const geom = allocateGeometry();
  const activeCount = Math.ceil(VERTEX_COUNT / SOCIAL_STEP); // ~1152 points
  const pts: Array<{ x: number; y: number; z: number; weight: number }> = [];

  // 1. Outer rounded squircle frame (3 concentric ribbon layers for unbroken edges)
  const frameRings = [
    { half: 0.77, radius: 0.21, count: 185, z: 0.04 },
    { half: 0.83, radius: 0.24, count: 205, z: 0.07 },
    { half: 0.89, radius: 0.27, count: 220, z: 0.04 },
  ];
  for (const ring of frameRings) {
    for (let k = 0; k < ring.count; k++) {
      const p = pointOnRoundedSquare(k / ring.count, ring.half, ring.radius);
      pts.push({ x: p.x, y: p.y, z: ring.z, weight: 1.15 });
    }
  }

  // 2. Center camera lens (3 concentric rings)
  const lensRings = [
    { r: 0.3, count: 120, z: 0.14 },
    { r: 0.35, count: 148, z: 0.18 },
    { r: 0.4, count: 162, z: 0.14 },
  ];
  for (const ring of lensRings) {
    for (let k = 0; k < ring.count; k++) {
      const a = (k / ring.count) * Math.PI * 2;
      pts.push({
        x: Math.cos(a) * ring.r,
        y: Math.sin(a) * ring.r,
        z: ring.z,
        weight: 1.18,
      });
    }
  }

  // 3. Top-right flash dot
  const flashRemaining = Math.max(48, activeCount - pts.length);
  const flashCx = 0.48;
  const flashCy = -0.48;
  for (let k = 0; k < flashRemaining; k++) {
    const ringFrac = Math.sqrt((k + 0.5) / flashRemaining);
    const angle = k * 2.3999632; // golden angle spiral for uniform dot fill
    const r = ringFrac * 0.095;
    pts.push({
      x: flashCx + Math.cos(angle) * r,
      y: flashCy + Math.sin(angle) * r,
      z: 0.2,
      weight: 1.25,
    });
  }

  for (let i = 0; i < VERTEX_COUNT; i++) {
    const slot = Math.floor(i / SOCIAL_STEP) % pts.length;
    const p = pts[slot];
    geom.x[i] = p.x;
    geom.y[i] = p.y;
    geom.z[i] = p.z;
    geom.weight[i] = p.weight;
    geom.connectU[i] = 0;
    geom.connectV[i] = 0;
  }

  return geom;
}

/**
 * Calm undulating core sphere used in the Social section before hovering a platform card.
 */
export function updateSocialIdleGeometry(
  target: ShapeGeometry,
  time: number
): void {
  for (let r = 0; r < GRID_V; r++) {
    const phi = 0.08 + (r / (GRID_V - 1)) * (Math.PI - 0.16);
    const sinPhi = Math.sin(phi);
    const cosPhi = Math.cos(phi);

    for (let c = 0; c < GRID_U; c++) {
      const idx = r * GRID_U + c;
      const theta = (c / GRID_U) * Math.PI * 2;
      const nx = sinPhi * Math.cos(theta);
      const ny = cosPhi;
      const nz = sinPhi * Math.sin(theta);

      const ripple =
        1 +
        0.1 * Math.sin(nx * 2.5 + time * 0.7) * Math.cos(ny * 2.5 - time * 0.5);

      target.x[idx] = nx * ripple * 0.85;
      target.y[idx] = ny * ripple * 0.85;
      target.z[idx] = nz * ripple * 0.85;
      target.weight[idx] = 0.95 + (ripple - 1) * 1.4;
      target.connectU[idx] = 0;
      target.connectV[idx] = 0;
    }
  }
}

export function createSocialIdleGeometry(): ShapeGeometry {
  const geom = allocateGeometry();
  updateSocialIdleGeometry(geom, 0);
  return geom;
}

/**
 * Samples `./images/mohlogo.png` (hand silhouette with `"moh"` cutout text)
 * into the Social default particle geometry once the logo image loads.
 */
export function loadHandLogoGeometry(
  target: ShapeGeometry,
  onReady: () => void
): () => void {
  if (typeof Image === "undefined") return () => undefined;

  let cancelled = false;
  const img = new Image();
  img.src = "./images/mohlogo.png";

  img.onload = () => {
    if (cancelled) return;
    const size = 240;
    const pad = 10;
    populateGeometryFromCanvas(
      target,
      size,
      (ctx) => {
        ctx.clearRect(0, 0, size, size);
        ctx.drawImage(img, pad, pad, size - pad * 2, size - pad * 2);
      },
      (nx, ny, isEdge) => {
        const r2 = Math.min(1, nx * nx + ny * ny);
        return (1 - r2) * 0.22 + (isEdge ? 0.08 : 0);
      },
      (r, g, b, a) => a > 100 && r + g + b < 420,
      SOCIAL_STEP
    );
    onReady();
  };

  return () => {
    cancelled = true;
  };
}
