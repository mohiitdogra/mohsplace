import { useEffect, useRef } from "react";
import { projects } from "../../data/projects";
import {
  GRID_U,
  GRID_V,
  VERTEX_COUNT,
  createBlobGeometry,
  createMeLoopGeometry,
  createPaperAirplaneGeometry,
  createRandomBlobConfig,
  getProjectAnchorIndices,
  updateBlobGeometry,
  updateMeLoopGeometry,
} from "./sculptureShapes";
import type { ShapeGeometry } from "./sculptureShapes";

type StagePose = {
  cx: number;
  cy: number;
  scale: number;
  yaw: number;
  pitch: number;
  roll: number;
  opacity: number;
};

type ColorBand = {
  rgb: string;
  alphaScale: number;
  minDepth: number;
  maxDepth: number;
};

const MESH_BANDS: ColorBand[] = [
  { rgb: "138, 82, 224", alphaScale: 0.42, minDepth: -0.2, maxDepth: 0.38 },
  { rgb: "88, 102, 232", alphaScale: 0.65, minDepth: 0.38, maxDepth: 0.68 },
  { rgb: "40, 134, 238", alphaScale: 0.9, minDepth: 0.68, maxDepth: 1.2 },
];

const DOT_BANDS: ColorBand[] = [
  { rgb: "152, 82, 226", alphaScale: 0.48, minDepth: -0.2, maxDepth: 0.32 },
  { rgb: "110, 96, 234", alphaScale: 0.72, minDepth: 0.32, maxDepth: 0.56 },
  { rgb: "62, 126, 240", alphaScale: 0.9, minDepth: 0.56, maxDepth: 0.78 },
  { rgb: "34, 152, 246", alphaScale: 1.0, minDepth: 0.78, maxDepth: 1.2 },
];

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function smoothstep(t: number): number {
  const c = clamp01(t);
  return c * c * (3 - 2 * c);
}

function getPoseForState(
  index: number,
  width: number,
  height: number,
  spinAngle: number,
  workOscillation: number,
  baseYaw: number,
  workBaseYaw: number,
  basePitch: number,
  contactStageRect?: DOMRect | null
): StagePose {
  const minDim = Math.min(width, height);
  const isMobile = width < 860;

  const contactCx = contactStageRect
    ? contactStageRect.left + contactStageRect.width * (isMobile ? 0.5 : 0.52)
    : width * (isMobile ? 0.5 : 0.73);
  const contactCy = contactStageRect
    ? contactStageRect.top + contactStageRect.height * 0.5
    : height * (isMobile ? 0.78 : 0.48);

  if (isMobile) {
    const mobilePoses: StagePose[] = [
      {
        cx: width * 0.56,
        cy: height * 0.23,
        scale: minDim * 0.24,
        yaw: baseYaw + spinAngle,
        pitch: basePitch + 0.12,
        roll: 0.08,
        opacity: 0.52,
      },
      // 1: Expanded Work blob centered in the Work stage with steady front hemisphere
      {
        cx: width * 0.5,
        cy: height * 0.54,
        scale: minDim * 0.36,
        yaw: workBaseYaw + workOscillation * 0.14,
        pitch: 0.08 + Math.cos(workOscillation * 0.7) * 0.05,
        roll: -0.04,
        opacity: 0.54,
      },
      {
        cx: width * 0.52,
        cy: height * 0.34,
        scale: minDim * 0.24,
        yaw: spinAngle * 0.9,
        pitch: 0.62,
        roll: 0.25,
        opacity: 0.32,
      },
      {
        cx: contactCx,
        cy: contactCy,
        scale: Math.min(minDim * 0.22, 115),
        yaw: -0.68,
        pitch: 0.24,
        roll: -0.18,
        opacity: 0.6,
      },
    ];
    return mobilePoses[index];
  }

  const desktopPoses: StagePose[] = [
    {
      cx: width * 0.73,
      cy: height * 0.5,
      scale: minDim * 0.29,
      yaw: baseYaw + spinAngle,
      pitch: basePitch + 0.1,
      roll: 0.06,
      opacity: 0.85,
    },
    // 1: Expanded Work blob centered in the white room, holding front nodes steady
    {
      cx: width * 0.5,
      cy: height * 0.58,
      scale: minDim * 0.4,
      yaw: workBaseYaw + workOscillation * 0.16,
      pitch: 0.08 + Math.cos(workOscillation * 0.7) * 0.05,
      roll: -0.03,
      opacity: 0.7,
    },
    {
      cx: width * 0.57,
      cy: height * 0.5,
      scale: minDim * 0.26,
      yaw: spinAngle * 0.85 + 0.4,
      pitch: 0.58,
      roll: 0.22,
      opacity: 0.44,
    },
    {
      cx: contactCx,
      cy: contactCy,
      scale: minDim * 0.24,
      yaw: -0.72,
      pitch: 0.22,
      roll: -0.2,
      opacity: 0.74,
    },
  ];
  return desktopPoses[index];
}

function interpolatePose(a: StagePose, b: StagePose, t: number): StagePose {
  const s = smoothstep(t);
  return {
    cx: lerp(a.cx, b.cx, s),
    cy: lerp(a.cy, b.cy, s),
    scale: lerp(a.scale, b.scale, s),
    yaw: lerp(a.yaw, b.yaw, s),
    pitch: lerp(a.pitch, b.pitch, s),
    roll: lerp(a.roll, b.roll, s),
    opacity: lerp(a.opacity, b.opacity, s),
  };
}

function computeScrollStageTarget(): number {
  const workEl = document.getElementById("work");
  const meEl = document.getElementById("me");
  const contactEl = document.getElementById("contact");

  if (!workEl || !meEl || !contactEl) return 0;

  const vh = window.innerHeight || 1;
  const scrollY = window.scrollY;
  const maxScroll = Math.max(1, document.documentElement.scrollHeight - vh);

  if (scrollY >= maxScroll - 8) {
    return 3;
  }

  const workTop = workEl.getBoundingClientRect().top;
  const meTop = meEl.getBoundingClientRect().top;
  const contactTop = contactEl.getBoundingClientRect().top;

  const enterStart = vh * 0.82;
  const enterEnd = vh * 0.14;
  const span = Math.max(1, enterStart - enterEnd);

  const pWork = clamp01((enterStart - workTop) / span);
  const pMe = clamp01((enterStart - meTop) / span);

  const contactTriggerStart = vh * 0.86;
  const remainingToBottom = Math.max(1, maxScroll - scrollY);
  const pContactFromRect = clamp01(
    (contactTriggerStart - contactTop) / (vh * 0.55)
  );
  const pContactFromBottom = clamp01(1 - remainingToBottom / (vh * 0.35));
  const pContact = Math.max(pContactFromRect, pContactFromBottom);

  return pWork + pMe + pContact;
}

export default function BackgroundSculpture() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );

    const blobConfig = createRandomBlobConfig();
    const workBaseYaw = blobConfig.baseYaw + 0.8;
    const projectAnchors = getProjectAnchorIndices(projects.length, workBaseYaw);

    const heroBlobGeom = createBlobGeometry(blobConfig);
    const workBlobGeom = createBlobGeometry(blobConfig);
    const meLoopGeom = createMeLoopGeometry();
    const airplaneGeom = createPaperAirplaneGeometry();

    const shapes: ShapeGeometry[] = [
      heroBlobGeom,
      workBlobGeom,
      meLoopGeom,
      airplaneGeom,
    ];

    const projX = new Float32Array(VERTEX_COUNT);
    const projY = new Float32Array(VERTEX_COUNT);
    const projDepth = new Float32Array(VERTEX_COUNT);
    const projWeight = new Float32Array(VERTEX_COUNT);
    const projBoost = new Float32Array(VERTEX_COUNT);
    const repelX = new Float32Array(VERTEX_COUNT);
    const repelY = new Float32Array(VERTEX_COUNT);

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    let targetStage = computeScrollStageTarget();
    let smoothStage = targetStage;

    let pointerScreenX = -9999;
    let pointerScreenY = -9999;
    let smoothCursorX = -9999;
    let smoothCursorY = -9999;
    let pointerNormX = 0;
    let pointerNormY = 0;
    let smoothNormX = 0;
    let smoothNormY = 0;
    let pointerActive = false;
    let pointerStrength = 0;

    let workTime = 0;
    let workTimeSpeed = 1;
    let gridCompress =
      document.body.dataset.workView === "grid" ? 1 : 0;
    let expandBurst = 0;
    let prevWorkView = document.body.dataset.workView ?? "blob";
    let cachedStageEl: HTMLElement | null = null;
    const cachedNodeEls = new Map<string, HTMLElement>();

    const startTime = performance.now();
    let lastTime = startTime;
    let frameId = 0;
    let isVisible = !document.hidden;

    const onScroll = () => {
      targetStage = computeScrollStageTarget();
    };

    const onPointerMove = (event: PointerEvent) => {
      pointerScreenX = event.clientX;
      pointerScreenY = event.clientY;
      pointerNormX = (event.clientX / Math.max(1, width) - 0.5) * 2;
      pointerNormY = (event.clientY / Math.max(1, height) - 0.5) * 2;
      if (!pointerActive) {
        smoothCursorX = pointerScreenX;
        smoothCursorY = pointerScreenY;
      }
      pointerActive = true;
    };

    const onPointerLeave = () => {
      pointerActive = false;
    };

    const onVisibilityChange = () => {
      isVisible = !document.hidden;
      if (isVisible) {
        lastTime = performance.now();
        if (!frameId) {
          frameId = requestAnimationFrame(render);
        }
      }
    };

    const onResize = () => {
      resize();
      onScroll();
    };

    const render = (now: number) => {
      if (!isVisible) {
        frameId = 0;
        return;
      }

      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const elapsed = (now - startTime) / 1000;
      const isReduced = reducedMotion.matches;

      const isWorkHovering = document.body.dataset.workHover === "true";
      const currentWorkView = document.body.dataset.workView ?? "blob";
      if (currentWorkView !== prevWorkView) {
        if (currentWorkView === "blob") {
          expandBurst = 1;
        }
        prevWorkView = currentWorkView;
      }

      if (isReduced) {
        smoothStage = targetStage;
        pointerStrength = 0;
        gridCompress = currentWorkView === "grid" ? 1 : 0;
        expandBurst = 0;
      } else {
        const stageFollow = 1 - Math.exp(-dt * 6.2);
        smoothStage += (targetStage - smoothStage) * stageFollow;

        const targetCompress = currentWorkView === "grid" ? 1 : 0;
        gridCompress +=
          (targetCompress - gridCompress) * (1 - Math.exp(-dt * 5.2));
        expandBurst *= Math.exp(-dt * 3.8);

        const cursorFollow = 1 - Math.exp(-dt * 14);
        smoothCursorX += (pointerScreenX - smoothCursorX) * cursorFollow;
        smoothCursorY += (pointerScreenY - smoothCursorY) * cursorFollow;

        const normFollow = 1 - Math.exp(-dt * 4.5);
        smoothNormX += (pointerNormX - smoothNormX) * normFollow;
        smoothNormY += (pointerNormY - smoothNormY) * normFollow;

        const targetStrength = pointerActive ? 1 : 0;
        pointerStrength +=
          (targetStrength - pointerStrength) * (1 - Math.exp(-dt * 6));

        // Gently slow and pause Work-blob motion while hovering or pinning a project node
        const targetSpeed = isWorkHovering ? 0 : 1;
        workTimeSpeed += (targetSpeed - workTimeSpeed) * (1 - Math.exp(-dt * 7));
        workTime += dt * workTimeSpeed;
      }

      const clampedStage = Math.max(0, Math.min(3, smoothStage));
      const indexA = Math.min(2, Math.floor(clampedStage));
      const indexB = Math.min(3, indexA + 1);
      const frac = clampedStage - indexA;
      const morphT = smoothstep(frac);

      const animTime = isReduced ? 0 : elapsed;

      if (indexA === 0 || indexB === 0) {
        updateBlobGeometry(heroBlobGeom, blobConfig, animTime, 1);
      }
      if (indexA === 1 || indexB === 1) {
        updateBlobGeometry(workBlobGeom, blobConfig, workTime * 0.72, 1.18);
      }
      if (indexA === 2 || indexB === 2) {
        updateMeLoopGeometry(meLoopGeom, animTime);
      }

      const contactStageEl =
        indexB === 3 ? document.querySelector(".contact-stage-space") : null;
      const contactRect = contactStageEl
        ? contactStageEl.getBoundingClientRect()
        : null;

      const spinAngle = animTime * blobConfig.spinSpeed;
      const workOscillation = Math.sin(workTime * 0.34);

      const poseA = getPoseForState(
        indexA,
        width,
        height,
        spinAngle,
        workOscillation,
        blobConfig.baseYaw,
        workBaseYaw,
        blobConfig.basePitch,
        contactRect
      );
      const poseB = getPoseForState(
        indexB,
        width,
        height,
        spinAngle,
        workOscillation,
        blobConfig.baseYaw,
        workBaseYaw,
        blobConfig.basePitch,
        contactRect
      );
      const pose = interpolatePose(poseA, poseB, frac);

      // Disable cursor repulsion in the Work section so project nodes stay steady under pointer
      const workPresence = clamp01(1 - Math.abs(clampedStage - 1) * 1.45);
      const effectiveCompress = smoothstep(gridCompress) * smoothstep(workPresence);
      const repelMask = 1 - smoothstep(workPresence);
      const effectivePointerStrength = pointerStrength * repelMask;
      const parallaxMask = 1 - smoothstep(workPresence) * 0.8;

      // Compress the expanded Work mesh gently when Grid view is active
      pose.scale *= 1 - 0.62 * effectiveCompress;
      pose.opacity *= 1 - 0.68 * effectiveCompress;

      const airplaneGlide =
        clampedStage > 2
          ? Math.sin(animTime * 1.4) * 0.06 * (clampedStage - 2)
          : 0;

      const yaw = pose.yaw + smoothNormX * 0.14 * parallaxMask;
      const pitch = pose.pitch + smoothNormY * 0.1 * parallaxMask + airplaneGlide;
      const roll =
        pose.roll +
        Math.cos(animTime * 1.1) * 0.04 * (clampedStage > 2 ? clampedStage - 2 : 0);

      const cosY = Math.cos(yaw);
      const sinY = Math.sin(yaw);
      const cosX = Math.cos(pitch);
      const sinX = Math.sin(pitch);
      const cosZ = Math.cos(roll);
      const sinZ = Math.sin(roll);

      const shapeA = shapes[indexA];
      const shapeB = shapes[indexB];

      const cameraDistance = 3.6;
      const repelRadius = width < 860 ? 110 : 155;
      const repelRadiusSq = repelRadius * repelRadius;
      const maxPush = width < 860 ? 30 : 48;
      const springFollow = isReduced ? 1 : 1 - Math.exp(-dt * 11);

      for (let i = 0; i < VERTEX_COUNT; i++) {
        let lx = lerp(shapeA.x[i], shapeB.x[i], morphT);
        let ly = lerp(shapeA.y[i], shapeB.y[i], morphT);
        let lz = lerp(shapeA.z[i], shapeB.z[i], morphT);

        // Brief particle swirl as the compressed mesh blooms back from Grid into Blob
        if (expandBurst > 0.01 && workPresence > 0.05) {
          const burstAmt = expandBurst * workPresence * 0.28;
          const phase = i * 0.37 + animTime * 4;
          lx += Math.cos(phase) * burstAmt;
          ly += Math.sin(phase * 1.3) * burstAmt;
          lz += Math.sin(phase * 0.7) * burstAmt;
        }

        const x1 = lx * cosY + lz * sinY;
        const z1 = -lx * sinY + lz * cosY;

        const y2 = ly * cosX - z1 * sinX;
        const z2 = ly * sinX + z1 * cosX;

        const rx = x1 * cosZ - y2 * sinZ;
        const ry = x1 * sinZ + y2 * cosZ;
        const rz = z2;

        const perspective = cameraDistance / Math.max(0.85, cameraDistance - rz);
        const baseSx = pose.cx + rx * pose.scale * perspective;
        const baseSy = pose.cy + ry * pose.scale * perspective;

        let targetOffX = 0;
        let targetOffY = 0;
        let localBoost = 0;

        if (effectivePointerStrength > 0.01) {
          const dx = baseSx - smoothCursorX;
          const dy = baseSy - smoothCursorY;
          const distSq = dx * dx + dy * dy;

          if (distSq < repelRadiusSq && distSq > 0.01) {
            const dist = Math.sqrt(distSq);
            const falloff = 1 - dist / repelRadius;
            const push = falloff * falloff * maxPush * effectivePointerStrength;
            const invDist = 1 / dist;

            const nx = dx * invDist;
            const ny = dy * invDist;
            targetOffX = (nx - ny * 0.22) * push;
            targetOffY = (ny + nx * 0.22) * push;
            localBoost = falloff;
          }
        }

        repelX[i] += (targetOffX - repelX[i]) * springFollow;
        repelY[i] += (targetOffY - repelY[i]) * springFollow;

        projX[i] = baseSx + repelX[i];
        projY[i] = baseSy + repelY[i];
        projDepth[i] = clamp01((rz + 1.15) / 2.3);
        projWeight[i] = lerp(shapeA.weight[i], shapeB.weight[i], morphT);
        projBoost[i] = localBoost;
      }

      ctx.clearRect(0, 0, width, height);

      const useU = morphT < 0.5 ? shapeA.connectU : shapeB.connectU;
      const useV = morphT < 0.5 ? shapeA.connectV : shapeB.connectV;

      // 1. Hide connecting lines on the Hero & Work blobs for a pure dotted wave look;
      // gently reveal subtle fold edges on the Me loop and Contact paper airplane
      const nonBlobLineFactor = smoothstep(clamp01((clampedStage - 1.2) / 0.65));

      if (nonBlobLineFactor > 0.01) {
        ctx.lineWidth = 0.6;
        for (let b = 0; b < MESH_BANDS.length; b++) {
          const band = MESH_BANDS[b];
          const lineAlpha =
            pose.opacity * 0.32 * band.alphaScale * nonBlobLineFactor;
          if (lineAlpha < 0.008) continue;

          ctx.beginPath();
          for (let r = 0; r < GRID_V; r++) {
            const rowOffset = r * GRID_U;
            for (let c = 0; c < GRID_U; c++) {
              const idx = rowOffset + c;
              const d = projDepth[idx];
              if (d < band.minDepth || d >= band.maxDepth) continue;

              const x0 = projX[idx];
              const y0 = projY[idx];

              if (useU[idx]) {
                const nextU = rowOffset + ((c + 1) % GRID_U);
                ctx.moveTo(x0, y0);
                ctx.lineTo(projX[nextU], projY[nextU]);
              }
              if (useV[idx] && r < GRID_V - 1) {
                const nextV = idx + GRID_U;
                ctx.moveTo(x0, y0);
                ctx.lineTo(projX[nextV], projY[nextV]);
              }
            }
          }
          ctx.strokeStyle = `rgba(${band.rgb}, ${lineAlpha.toFixed(3)})`;
          ctx.stroke();
        }
      }

      // 2. High-density iridescent particle dots forming the sculpted surface ribs
      for (let b = 0; b < DOT_BANDS.length; b++) {
        const band = DOT_BANDS[b];
        const dotAlpha = pose.opacity * band.alphaScale;
        if (dotAlpha < 0.01) continue;

        ctx.beginPath();
        for (let i = 0; i < VERTEX_COUNT; i++) {
          const d = projDepth[i];
          if (d < band.minDepth || d >= band.maxDepth) continue;

          const x = projX[i];
          const y = projY[i];
          const radius =
            (0.9 + d * 1.12 + projBoost[i] * 0.7) *
            Math.min(1.32, projWeight[i]);

          ctx.moveTo(x + radius, y);
          ctx.arc(x, y, radius, 0, Math.PI * 2);
        }
        ctx.fillStyle = `rgba(${band.rgb}, ${dotAlpha.toFixed(3)})`;
        ctx.fill();
      }

      // 3. Soft energy halos + cached DOM position sync for Work project anchor nodes
      if (!cachedStageEl || !cachedStageEl.isConnected) {
        cachedStageEl = document.querySelector<HTMLElement>(".work-nodes-stage");
        cachedNodeEls.clear();
      }
      const stageEl = cachedStageEl;
      if (stageEl) {
        const nodeVisibility =
          smoothstep(clamp01(1 - Math.abs(clampedStage - 1) * 2.1)) *
          (1 - smoothstep(gridCompress));
        stageEl.style.opacity = nodeVisibility.toFixed(3);
        stageEl.style.pointerEvents = nodeVisibility > 0.3 ? "auto" : "none";

        if (nodeVisibility > 0.01) {
          const stageRect = stageEl.getBoundingClientRect();
          const minLocalX = Math.min(92, stageRect.width * 0.2);
          const maxLocalX = Math.max(minLocalX, stageRect.width - minLocalX);
          const minLocalY = 44;
          const maxLocalY = Math.max(minLocalY, stageRect.height - 32);

          for (let i = 0; i < projects.length; i++) {
            const anchorIdx = projectAnchors[i];
            if (anchorIdx === undefined) continue;

            const rawLocalX = projX[anchorIdx] - stageRect.left;
            const rawLocalY = projY[anchorIdx] - stageRect.top;
            const localX = Math.max(minLocalX, Math.min(maxLocalX, rawLocalX));
            const localY = Math.max(minLocalY, Math.min(maxLocalY, rawLocalY));
            const vx = stageRect.left + localX;
            const vy = stageRect.top + localY;

            // Lightweight concentric halo without per-frame gradient allocations
            ctx.fillStyle = `rgba(46, 134, 244, ${(0.14 * nodeVisibility).toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(vx, vy, 20, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = `rgba(46, 134, 244, ${(0.28 * nodeVisibility).toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(vx, vy, 10, 0, Math.PI * 2);
            ctx.fill();

            const projectId = projects[i].id;
            let nodeEl = cachedNodeEls.get(projectId);
            if (!nodeEl || !nodeEl.isConnected) {
              nodeEl =
                stageEl.querySelector<HTMLElement>(
                  `[data-project-node="${projectId}"]`
                ) ?? undefined;
              if (nodeEl) cachedNodeEls.set(projectId, nodeEl);
            }
            if (nodeEl) {
              nodeEl.style.transform = `translate3d(${localX.toFixed(1)}px, ${localY.toFixed(1)}px, 0)`;
              nodeEl.dataset.alignX = vx > width * 0.56 ? "left" : "right";
              nodeEl.dataset.alignY = vy > height * 0.58 ? "up" : "down";
            }
          }
        }
      }

      frameId = requestAnimationFrame(render);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("pointerleave", onPointerLeave);
    window.addEventListener("blur", onPointerLeave);
    document.addEventListener("visibilitychange", onVisibilityChange);

    frameId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("blur", onPointerLeave);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="background-sculpture"
      aria-hidden="true"
    />
  );
}
