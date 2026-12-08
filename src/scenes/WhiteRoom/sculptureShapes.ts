export const GRID_V = 44; // latitude / lengthwise rings
export const GRID_U = 68; // longitude / cross-section points
export const VERTEX_COUNT = GRID_V * GRID_U;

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
 * Generates a continuous 3D sculpted Möbius / Torus energy loop for the "Me" section,
 * symbolizing continuous craft, focus, and iteration.
 */
export function updateMeLoopGeometry(
  target: ShapeGeometry,
  time: number
): void {
  const majorR = 0.78;
  const minorR = 0.28;

  for (let r = 0; r < GRID_V; r++) {
    const v = (r / (GRID_V - 1)) * Math.PI * 2;
    for (let c = 0; c < GRID_U; c++) {
      const idx = r * GRID_U + c;
      const u = (c / GRID_U) * Math.PI * 2;

      // Gentle trefoil-like organic breathing along the torus ring
      const wave = 1 + 0.14 * Math.sin(3 * u + time * 0.6) + 0.07 * Math.cos(2 * v - time * 0.5);
      const tubeR = minorR * wave;
      const ringR = majorR + tubeR * Math.cos(v + u * 0.5);

      const x = ringR * Math.cos(u);
      const z = ringR * Math.sin(u);
      const y =
        tubeR * Math.sin(v + u * 0.5) +
        0.16 * Math.sin(2 * u + time * 0.45);

      target.x[idx] = x;
      target.y[idx] = y;
      target.z[idx] = z;
      target.weight[idx] = 0.85 + 0.3 * Math.cos(v + u * 0.5);
      target.connectU[idx] = 1;
      target.connectV[idx] = r < GRID_V - 1 ? 1 : 0;
    }
  }
}

export function createMeLoopGeometry(): ShapeGeometry {
  const geom = allocateGeometry();
  updateMeLoopGeometry(geom, 0);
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
