import { useEffect, useRef } from "react";
import { projects } from "../../data/projects";
import {
  GRID_U,
  GRID_V,
  SOCIAL_STEP,
  VERTEX_COUNT,
  createBlobGeometry,
  createGitHubLogoGeometry,
  createInstagramLogoGeometry,
  createMeWaveGeometry,
  createPaperAirplaneGeometry,
  createRandomBlobConfig,
  createSocialIdleGeometry,
  getProjectAnchorIndices,
  loadHandLogoGeometry,
  updateBlobGeometry,
  updateMeWaveGeometry,
  updateSocialIdleGeometry,
} from "./sculptureShapes";
import type { ShapeGeometry } from "./sculptureShapes";

type StagePose = {
  cx: number;
  cy: number;
  scale: number;
  scaleX?: number;
  scaleY?: number;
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

function shortestAngleDelta(target: number, current: number): number {
  return Math.atan2(Math.sin(target - current), Math.cos(target - current));
}

function lerpAngle(a: number, b: number, t: number): number {
  return a + shortestAngleDelta(b, a) * t;
}

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function smoothstep(t: number): number {
  const c = clamp01(t);
  return c * c * (3 - 2 * c);
}

function sampleSpline(points: readonly number[], t: number): number {
  const n = points.length;
  const scaled = clamp01(t) * (n - 1);
  const seg = Math.min(n - 2, Math.floor(scaled));
  const localT = scaled - seg;
  const p0 = points[Math.max(0, seg - 1)];
  const p1 = points[seg];
  const p2 = points[seg + 1];
  const p3 = points[Math.min(n - 1, seg + 2)];
  const t2 = localT * localT;
  const t3 = t2 * localT;
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * localT +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
  );
}

function getPoseForState(
  index: number,
  width: number,
  height: number,
  spinAngle: number,
  animTime: number,
  workOscillation: number,
  baseYaw: number,
  workBaseYaw: number,
  basePitch: number,
  socialLogoFocus: number,
  socialStageRect?: DOMRect | null,
  contactStageRect?: DOMRect | null
): StagePose {
  const minDim = Math.min(width, height);
  const isMobile = width < 720;

  const socialCx = socialStageRect
    ? socialStageRect.left + socialStageRect.width * 0.5
    : width * (isMobile ? 0.5 : 0.72);
  const socialCy = socialStageRect
    ? socialStageRect.top + socialStageRect.height * 0.5
    : height * (isMobile ? 0.74 : 0.5);

  const contactCx = contactStageRect
    ? contactStageRect.left + contactStageRect.width * (isMobile ? 0.5 : 0.52)
    : width * (isMobile ? 0.5 : 0.73);
  const contactCy = contactStageRect
    ? contactStageRect.top + contactStageRect.height * 0.5
    : height * (isMobile ? 0.78 : 0.48);

  if (isMobile) {
    const mobilePoses: StagePose[] = [
      // 0: Hero energy blob
      {
        cx: width * 0.56,
        cy: height * 0.23,
        scale: minDim * 0.24,
        yaw: baseYaw + spinAngle,
        pitch: basePitch + 0.12,
        roll: 0.08,
        opacity: 0.52,
      },
      // 1: Expanded Work blob
      {
        cx: width * 0.5,
        cy: height * 0.54,
        scale: minDim * 0.36,
        yaw: workBaseYaw + workOscillation * 0.14,
        pitch: 0.08 + Math.cos(workOscillation * 0.7) * 0.05,
        roll: -0.04,
        opacity: 0.54,
      },
      // 2: Me expansive 4-layer flowing particle wave
      {
        cx: width * 0.52,
        cy: height * 0.56,
        scale: minDim * 0.34,
        scaleX: width * 0.42,
        scaleY: height * 0.28,
        yaw: -0.04 + Math.sin(animTime * 0.28) * 0.04,
        pitch: 0.12 + Math.cos(animTime * 0.22) * 0.03,
        roll: -0.02,
        opacity: 0.36,
      },
      // 3: Social showcase (larger floating moh hand logo or leveled GitHub/Instagram logo)
      {
        cx:
          socialCx +
          Math.sin(animTime * 0.65) * 8 * (1 - socialLogoFocus),
        cy:
          socialCy +
          Math.cos(animTime * 0.52) * 6 * (1 - socialLogoFocus),
        scale: lerp(Math.min(minDim * 0.31, 142), Math.min(minDim * 0.25, 118), socialLogoFocus),
        yaw: lerpAngle(-0.05 + Math.sin(animTime * 0.55) * 0.12, 0, socialLogoFocus),
        pitch: lerpAngle(0.03 + Math.cos(animTime * 0.45) * 0.07, 0, socialLogoFocus),
        roll: lerpAngle(Math.sin(animTime * 0.38) * 0.05, 0, socialLogoFocus),
        opacity: lerp(0.84, 0.9, socialLogoFocus),
      },
      // 4: Contact paper airplane (pointing right so it flies in from the left)
      {
        cx: contactCx,
        cy: contactCy,
        scale: Math.min(minDim * 0.22, 115),
        yaw: 0.84,
        pitch: 0.22,
        roll: 0.14,
        opacity: 0.64,
      },
    ];
    return mobilePoses[index];
  }

  const desktopPoses: StagePose[] = [
    // 0: Hero energy blob
    {
      cx: width * 0.73,
      cy: height * 0.5,
      scale: minDim * 0.29,
      yaw: baseYaw + spinAngle,
      pitch: basePitch + 0.1,
      roll: 0.06,
      opacity: 0.85,
    },
    // 1: Expanded Work blob
    {
      cx: width * 0.5,
      cy: height * 0.58,
      scale: minDim * 0.4,
      yaw: workBaseYaw + workOscillation * 0.16,
      pitch: 0.08 + Math.cos(workOscillation * 0.7) * 0.05,
      roll: -0.03,
      opacity: 0.7,
    },
    // 2: Me undulating 3D wave sheet (65-75% viewport width & height, center-right)
    {
      cx: width * 0.61,
      cy: height * 0.51,
      scale: minDim * 0.35,
      scaleX: width * 0.35,
      scaleY: height * 0.35,
      yaw: -0.05 + Math.sin(animTime * 0.28) * 0.05,
      pitch: 0.14 + Math.cos(animTime * 0.22) * 0.04,
      roll: -0.03,
      opacity: 0.62,
    },
    // 3: Social showcase (larger floating moh hand logo or leveled GitHub/Instagram logo)
    {
      cx:
        socialCx +
        Math.sin(animTime * 0.65) * 14 * (1 - socialLogoFocus),
      cy:
        socialCy +
        Math.cos(animTime * 0.52) * 11 * (1 - socialLogoFocus),
      scale: minDim * lerp(0.34, 0.27, socialLogoFocus),
      yaw: lerpAngle(-0.06 + Math.sin(animTime * 0.55) * 0.14, 0, socialLogoFocus),
      pitch: lerpAngle(0.04 + Math.cos(animTime * 0.45) * 0.08, 0, socialLogoFocus),
      roll: lerpAngle(Math.sin(animTime * 0.38) * 0.06, 0, socialLogoFocus),
      opacity: lerp(0.86, 0.92, socialLogoFocus),
    },
    // 4: Contact paper airplane (pointing right so it flies in from the left)
    {
      cx: contactCx,
      cy: contactCy,
      scale: minDim * 0.24,
      yaw: 0.88,
      pitch: 0.2,
      roll: 0.14,
      opacity: 0.78,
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
    scaleX: lerp(a.scaleX ?? a.scale, b.scaleX ?? b.scale, s),
    scaleY: lerp(a.scaleY ?? a.scale, b.scaleY ?? b.scale, s),
    yaw: lerpAngle(a.yaw, b.yaw, s),
    pitch: lerpAngle(a.pitch, b.pitch, s),
    roll: lerpAngle(a.roll, b.roll, s),
    opacity: lerp(a.opacity, b.opacity, s),
  };
}

/**
 * Computes continuous scroll stage [0..4] across:
 * Hero (0) -> Work (1) -> Me (2) -> Social (3) -> Contact (4).
 */
function computeScrollStageTarget(): number {
  const workEl = document.getElementById("work");
  const meEl = document.getElementById("me");
  const socialEl = document.getElementById("social");
  const contactEl = document.getElementById("contact");

  if (!workEl || !meEl || !socialEl || !contactEl) return 0;

  const vh = window.innerHeight || 1;
  const scrollY = window.scrollY;
  const maxScroll = Math.max(1, document.documentElement.scrollHeight - vh);

  if (scrollY >= maxScroll - 8) {
    return 4;
  }

  const workTop = workEl.getBoundingClientRect().top;
  const meTop = meEl.getBoundingClientRect().top;
  const socialTop = socialEl.getBoundingClientRect().top;
  const contactTop = contactEl.getBoundingClientRect().top;

  const enterStart = vh * 0.82;
  const enterEnd = vh * 0.14;
  const span = Math.max(1, enterStart - enterEnd);

  const pWork = clamp01((enterStart - workTop) / span);
  const pMe = clamp01((enterStart - meTop) / span);
  const pSocial = clamp01((enterStart - socialTop) / span);

  const contactStartTop = vh * 0.9;
  const contactEndTop = Math.max(vh * 0.14, vh - contactEl.offsetHeight);
  const pContactFromRect = clamp01(
    (contactStartTop - contactTop) / Math.max(1, contactStartTop - contactEndTop)
  );
  const pContact = Math.max(
    pContactFromRect,
    scrollY >= maxScroll - 6 ? 1 : 0
  );

  return pWork + pMe + pSocial + pContact;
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
    const meWaveGeom = createMeWaveGeometry(workBaseYaw);
    const socialIdleGeom = createSocialIdleGeometry();
    const socialBlendedGeom = createSocialIdleGeometry();
    let socialHandLoaded = false;
    const cancelHandLoad = loadHandLogoGeometry(socialIdleGeom, () => {
      socialHandLoaded = true;
    });
    const githubLogoGeom = createGitHubLogoGeometry();
    const instagramLogoGeom = createInstagramLogoGeometry();
    const airplaneGeom = createPaperAirplaneGeometry();

    const shapes: ShapeGeometry[] = [
      heroBlobGeom,
      workBlobGeom,
      meWaveGeom,
      socialBlendedGeom,
      airplaneGeom,
    ];

    const projX = new Float32Array(VERTEX_COUNT);
    const projY = new Float32Array(VERTEX_COUNT);
    const projDepth = new Float32Array(VERTEX_COUNT);
    const projWeight = new Float32Array(VERTEX_COUNT);
    const projBoost = new Float32Array(VERTEX_COUNT);
    const attractX = new Float32Array(VERTEX_COUNT);
    const attractY = new Float32Array(VERTEX_COUNT);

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
    let smoothYaw = blobConfig.baseYaw;
    let smoothPitch = blobConfig.basePitch + 0.1;
    let smoothRoll = 0.06;
    let githubWeight = 0;
    let instagramWeight = 0;
    let gridCompress =
      document.body.dataset.workView === "grid" ? 1 : 0;
    let expandBurst = 0;
    let prevWorkView = document.body.dataset.workView ?? "blob";
    let cachedStageEl: HTMLElement | null = null;
    let cachedContactHeadingEl: HTMLElement | null = null;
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
      const socialHover = document.body.dataset.socialHover ?? "";
      const currentWorkView = document.body.dataset.workView ?? "blob";
      if (currentWorkView !== prevWorkView) {
        if (currentWorkView === "blob") {
          expandBurst = 1;
        }
        prevWorkView = currentWorkView;
      }

      const targetGithub = socialHover === "github" ? 1 : 0;
      const targetInstagram = socialHover === "instagram" ? 1 : 0;

      if (isReduced) {
        smoothStage = targetStage;
        pointerStrength = 0;
        gridCompress = currentWorkView === "grid" ? 1 : 0;
        expandBurst = 0;
        githubWeight = targetGithub;
        instagramWeight = targetInstagram;
      } else {
        // Cap stage transition speed so fast scroll/jumps still glide cleanly through every animation
        const stageFollow = 1 - Math.exp(-dt * 3.2);
        const rawStageStep = (targetStage - smoothStage) * stageFollow;
        const maxStageStep = 0.92 * dt;
        smoothStage +=
          Math.abs(rawStageStep) > maxStageStep
            ? Math.sign(rawStageStep) * maxStageStep
            : rawStageStep;

        const targetCompress = currentWorkView === "grid" ? 1 : 0;
        gridCompress +=
          (targetCompress - gridCompress) * (1 - Math.exp(-dt * 4.2));
        expandBurst *= Math.exp(-dt * 3.0);

        const logoFollow = 1 - Math.exp(-dt * 5.2);
        githubWeight += (targetGithub - githubWeight) * logoFollow;
        instagramWeight += (targetInstagram - instagramWeight) * logoFollow;

        const cursorFollow = 1 - Math.exp(-dt * 9.5);
        smoothCursorX += (pointerScreenX - smoothCursorX) * cursorFollow;
        smoothCursorY += (pointerScreenY - smoothCursorY) * cursorFollow;

        const normFollow = 1 - Math.exp(-dt * 3.5);
        smoothNormX += (pointerNormX - smoothNormX) * normFollow;
        smoothNormY += (pointerNormY - smoothNormY) * normFollow;

        const targetStrength = pointerActive ? 1 : 0;
        pointerStrength +=
          (targetStrength - pointerStrength) * (1 - Math.exp(-dt * 4.8));

        const targetSpeed = isWorkHovering ? 0 : 1;
        workTimeSpeed += (targetSpeed - workTimeSpeed) * (1 - Math.exp(-dt * 5.5));
        workTime += dt * workTimeSpeed * 0.65;
      }

      const clampedStage = Math.max(0, Math.min(4, smoothStage));
      const indexA = Math.min(3, Math.floor(clampedStage));
      const indexB = Math.min(4, indexA + 1);
      const frac = clampedStage - indexA;
      const morphT = smoothstep(frac);

      const animTime = isReduced ? 0 : elapsed * 0.55;

      if (indexA === 0 || indexB === 0) {
        updateBlobGeometry(heroBlobGeom, blobConfig, animTime, 1);
      }
      if (indexA === 1 || indexB === 1) {
        updateBlobGeometry(workBlobGeom, blobConfig, workTime * 0.72, 1.18);
      }
      if (indexA === 2 || indexB === 2) {
        updateMeWaveGeometry(meWaveGeom, animTime, workBaseYaw);
      }
      if (indexA === 3 || indexB === 3) {
        if (!socialHandLoaded) {
          updateSocialIdleGeometry(socialIdleGeom, animTime);
        }
        const rawSum = githubWeight + instagramWeight;
        const wGit = rawSum > 1 ? githubWeight / rawSum : githubWeight;
        const wInsta = rawSum > 1 ? instagramWeight / rawSum : instagramWeight;
        const wIdle = Math.max(0, 1 - wGit - wInsta);

        for (let i = 0; i < VERTEX_COUNT; i++) {
          socialBlendedGeom.x[i] =
            socialIdleGeom.x[i] * wIdle +
            githubLogoGeom.x[i] * wGit +
            instagramLogoGeom.x[i] * wInsta;
          socialBlendedGeom.y[i] =
            socialIdleGeom.y[i] * wIdle +
            githubLogoGeom.y[i] * wGit +
            instagramLogoGeom.y[i] * wInsta;
          socialBlendedGeom.z[i] =
            socialIdleGeom.z[i] * wIdle +
            githubLogoGeom.z[i] * wGit +
            instagramLogoGeom.z[i] * wInsta;
          socialBlendedGeom.weight[i] =
            socialIdleGeom.weight[i] * wIdle +
            githubLogoGeom.weight[i] * wGit +
            instagramLogoGeom.weight[i] * wInsta;
        }
      }

      const socialLogoFocus = clamp01(githubWeight + instagramWeight);

      const socialStageEl =
        indexA === 3 || indexB === 3
          ? document.querySelector(".social-stage-space")
          : null;
      const socialRect = socialStageEl
        ? socialStageEl.getBoundingClientRect()
        : null;

      const contactStageEl =
        indexA === 4 || indexB === 4
          ? document.querySelector(".contact-stage-space")
          : null;
      const contactRect = contactStageEl
        ? contactStageEl.getBoundingClientRect()
        : null;

      const TAU = Math.PI * 2;
      const spinAngle = ((animTime * blobConfig.spinSpeed) % TAU + TAU) % TAU;
      const workOscillation = Math.sin(workTime * 0.34);

      const poseA = getPoseForState(
        indexA,
        width,
        height,
        spinAngle,
        animTime,
        workOscillation,
        blobConfig.baseYaw,
        workBaseYaw,
        blobConfig.basePitch,
        socialLogoFocus,
        socialRect,
        contactRect
      );
      const poseB = getPoseForState(
        indexB,
        width,
        height,
        spinAngle,
        animTime,
        workOscillation,
        blobConfig.baseYaw,
        workBaseYaw,
        blobConfig.basePitch,
        socialLogoFocus,
        socialRect,
        contactRect
      );
      let pose = interpolatePose(poseA, poseB, frac);
      let effectiveMorphT = morphT;

      // Me -> Social: Me loop breaks apart and scatters off-screen left & right out of sight (0..0.44),
      // stays completely out of sight across the midpoint (0.44..0.56), then sweeps in from off-screen into Social (0.56..1.0)
      const isMeToSocial = !isReduced && indexA === 2 && indexB === 3;
      const meExitEnd = 0.44;
      const socialEnterStart = 0.56;
      let meExitT = 0;
      let socialEnterT = 0;

      if (isMeToSocial) {
        if (frac <= meExitEnd) {
          meExitT = smoothstep(frac / meExitEnd);
          const fadeOut = 1 - smoothstep((meExitT - 0.25) / 0.65);
          pose = {
            ...poseA,
            opacity: poseA.opacity * fadeOut,
          };
          effectiveMorphT = 0;
        } else if (frac < socialEnterStart) {
          const midT = smoothstep(
            (frac - meExitEnd) / (socialEnterStart - meExitEnd)
          );
          pose = {
            ...interpolatePose(poseA, poseB, midT),
            opacity: 0,
          };
          effectiveMorphT = 1;
        } else {
          socialEnterT = smoothstep(
            (frac - socialEnterStart) / (1 - socialEnterStart)
          );
          const fadeIn = smoothstep(socialEnterT / 0.65);
          pose = {
            ...poseB,
            opacity: poseB.opacity * fadeIn,
          };
          effectiveMorphT = 1;
        }
      }

      // Social -> Contact: hand melts down into a sweeping liquid water wave that sways across the whole page
      // behind the Contact heading on the left, then sweeps back right and condenses into the paper airplane
      const isSocialToContact = !isReduced && indexA === 3 && indexB === 4;
      let spineXPoints: number[] | null = null;
      let spineYPoints: number[] | null = null;
      let waveSpreadEnv = 0;

      if (isSocialToContact) {
        if (!cachedContactHeadingEl || !cachedContactHeadingEl.isConnected) {
          cachedContactHeadingEl = document.querySelector<HTMLElement>(
            ".contact-content .section-heading"
          );
        }
        const headingRect = cachedContactHeadingEl
          ? cachedContactHeadingEl.getBoundingClientRect()
          : null;
        const isMobileView = width < 720;

        const leftTurnX = headingRect
          ? Math.max(
              width * 0.12,
              Math.min(width * 0.34, headingRect.left + headingRect.width * 0.45)
            )
          : width * (isMobileView ? 0.22 : 0.2);
        const leftTurnY = headingRect
          ? Math.max(
              height * 0.22,
              Math.min(height * 0.5, headingRect.top + headingRect.height * 0.5)
            )
          : height * (isMobileView ? 0.3 : 0.38);

        if (isMobileView) {
          spineXPoints = [
            poseA.cx,
            width * 0.78,
            leftTurnX,
            width * 0.26,
            poseB.cx,
          ];
          spineYPoints = [
            poseA.cy,
            height * 0.6,
            leftTurnY,
            height * 0.64,
            poseB.cy,
          ];
        } else {
          spineXPoints = [
            poseA.cx,
            lerp(poseA.cx, width * 0.52, 0.55),
            leftTurnX,
            width * 0.56,
            poseB.cx,
          ];
          spineYPoints = [
            poseA.cy,
            Math.min(height * 0.8, poseA.cy + height * 0.26),
            leftTurnY,
            height * 0.68,
            poseB.cy,
          ];
        }

        waveSpreadEnv = Math.pow(Math.sin(frac * Math.PI), 0.7);
        pose = {
          ...pose,
          opacity: Math.min(0.92, pose.opacity + Math.sin(frac * Math.PI) * 0.08),
        };
      }

      const workPresence = clamp01(1 - Math.abs(clampedStage - 1) * 1.45);
      const effectiveCompress = smoothstep(gridCompress) * smoothstep(workPresence);
      const socialPresence = smoothstep(
        clamp01(1 - Math.abs(clampedStage - 3) * 1.35)
      );
      const socialLogoPresence = socialPresence * socialLogoFocus;
      const meSocialActiveMask = isMeToSocial
        ? frac <= meExitEnd
          ? 1 - meExitT
          : frac < socialEnterStart
            ? 0
            : socialEnterT
        : 1;
      const attractMask =
        (1 - smoothstep(workPresence)) *
        (1 - socialLogoPresence * 0.85) *
        meSocialActiveMask;
      const parallaxMask =
        (1 - smoothstep(workPresence) * 0.8) * (1 - socialLogoPresence * 0.65);

      const effectivePointerStrength = pointerStrength * attractMask;

      pose.opacity *= 1 - 0.68 * effectiveCompress;

      const airplaneGlide =
        clampedStage > 3
          ? Math.sin(animTime * 1.4) * 0.06 * (clampedStage - 3)
          : 0;

      const targetYaw = pose.yaw + smoothNormX * 0.14 * parallaxMask;
      const targetPitch =
        pose.pitch + smoothNormY * 0.1 * parallaxMask + airplaneGlide;
      const targetRoll =
        pose.roll +
        Math.cos(animTime * 1.1) *
          0.04 *
          (clampedStage > 3 ? clampedStage - 3 : 0);

      if (isReduced) {
        smoothYaw = targetYaw;
        smoothPitch = targetPitch;
        smoothRoll = targetRoll;
      } else {
        const angleFollow = 1 - Math.exp(-dt * 3.8);
        smoothYaw += shortestAngleDelta(targetYaw, smoothYaw) * angleFollow;
        smoothPitch += shortestAngleDelta(targetPitch, smoothPitch) * angleFollow;
        smoothRoll += shortestAngleDelta(targetRoll, smoothRoll) * angleFollow;
      }

      const cosY = Math.cos(smoothYaw);
      const sinY = Math.sin(smoothYaw);
      const cosX = Math.cos(smoothPitch);
      const sinX = Math.sin(smoothPitch);
      const cosZ = Math.cos(smoothRoll);
      const sinZ = Math.sin(smoothRoll);

      const isWorkToMe = indexA === 1 && indexB === 2;
      const startBlend = smoothstep(clamp01(frac / 0.16));
      const endBlend = smoothstep(clamp01((frac - 0.84) / 0.16));
      const yawA = lerpAngle(
        smoothYaw,
        poseA.yaw + smoothNormX * 0.14 * parallaxMask,
        startBlend
      );
      const pitchA = lerpAngle(
        smoothPitch,
        poseA.pitch + smoothNormY * 0.1 * parallaxMask,
        startBlend
      );
      const rollA = lerpAngle(smoothRoll, poseA.roll, startBlend);
      const cosYA = Math.cos(yawA);
      const sinYA = Math.sin(yawA);
      const cosXA = Math.cos(pitchA);
      const sinXA = Math.sin(pitchA);
      const cosZA = Math.cos(rollA);
      const sinZA = Math.sin(rollA);

      const yawB = lerpAngle(
        poseB.yaw + smoothNormX * 0.14 * parallaxMask,
        smoothYaw,
        endBlend
      );
      const pitchB = lerpAngle(
        poseB.pitch + smoothNormY * 0.1 * parallaxMask,
        smoothPitch,
        endBlend
      );
      const rollB = lerpAngle(poseB.roll, smoothRoll, endBlend);
      const cosYB = Math.cos(yawB);
      const sinYB = Math.sin(yawB);
      const cosXB = Math.cos(pitchB);
      const sinXB = Math.sin(pitchB);
      const cosZB = Math.cos(rollB);
      const sinZB = Math.sin(rollB);

      const workToMeExpandX = smoothstep(clamp01(frac / 0.88));
      const workToMeUnfoldY = smoothstep(clamp01((frac - 0.04) / 0.92));
      const workToMeDepthT = smoothstep(frac);
      const workToMeBloom = !isReduced ? Math.sin(frac * Math.PI) : 0;

      const baseScaleX = isWorkToMe
        ? lerp(
            (poseA.scaleX ?? poseA.scale) * (1 - 0.62 * effectiveCompress),
            poseB.scaleX ?? poseB.scale,
            workToMeExpandX
          )
        : (pose.scaleX ?? pose.scale) * (1 - 0.62 * effectiveCompress);
      const baseScaleY = isWorkToMe
        ? lerp(
            (poseA.scaleY ?? poseA.scale) * (1 - 0.62 * effectiveCompress),
            poseB.scaleY ?? poseB.scale,
            workToMeUnfoldY
          )
        : (pose.scaleY ?? pose.scale) * (1 - 0.62 * effectiveCompress);

      const shapeA = shapes[indexA];
      const shapeB = shapes[indexB];

      const cameraDistance = 3.6;
      const attractRadius = width < 720 ? 115 : 165;
      const attractRadiusSq = attractRadius * attractRadius;
      const maxPull = width < 720 ? 13 : 20;
      const springFollow = isReduced ? 1 : 1 - Math.exp(-dt * 9);

      const offscreenMargin = Math.max(90, width * 0.08);
      const offscreenSpread = width * 0.35;

      for (let i = 0; i < VERTEX_COUNT; i++) {
        let particleMorphT = effectiveMorphT;
        let liquidAmt = 0;
        let liquidCrest = 0;
        let liquidSpineX = pose.cx;
        let liquidSpineY = pose.cy;
        let liquidWaveX = 0;
        let liquidWaveY = 0;
        let liquidWeight = 1;

        if (isSocialToContact && spineXPoints && spineYPoints) {
          const raw1 = Math.sin(i * 12.9898) * 43758.5453;
          const hash1 = raw1 - Math.floor(raw1);
          const raw2 = Math.sin(i * 78.233 + 1.7) * 24634.6345;
          const hash2 = raw2 - Math.floor(raw2);

          // Bottom of the hand melts first and flows forward into the sweeping wave
          const meltBias = clamp01((shapeA.y[i] + 0.95) / 1.9);
          const leadLag = (meltBias - 0.5) * 0.18 + (hash1 - 0.5) * 0.22;
          const s = clamp01(frac + leadLag * waveSpreadEnv);

          liquidAmt = Math.pow(Math.sin(s * Math.PI), 0.72);
          particleMorphT = smoothstep((s - 0.24) / 0.54);

          liquidSpineX = sampleSpline(spineXPoints, s);
          liquidSpineY = sampleSpline(spineYPoints, s);

          const ribbonBand = (hash2 - 0.5) * 2;
          const streamPhase = s * 7.4 - animTime * 1.9 + ribbonBand * 2.1;
          const ripplePhase = s * 15.5 + hash1 * 6.283 - animTime * 2.8;
          const meltSagY =
            Math.sin(clamp01(s / 0.44) * Math.PI) *
            (height * 0.16) *
            (0.35 + meltBias * 0.95);

          liquidCrest = Math.sin(streamPhase);
          liquidWaveX =
            (Math.cos(streamPhase * 0.85 + 0.6) * (width * 0.15) +
              Math.sin(ripplePhase * 0.7) * (width * 0.07) +
              ribbonBand * Math.sin(s * Math.PI * 2) * (width * 0.12)) *
            liquidAmt;
          liquidWaveY =
            (liquidCrest * (height * 0.18) +
              Math.cos(ripplePhase) * (height * 0.07) +
              ribbonBand * (height * 0.21) +
              meltSagY) *
            liquidAmt;
          liquidWeight = 0.78 + 0.58 * hash2;
        }

        let rx: number;
        let ry: number;
        let rz: number;

        if (isWorkToMe) {
          const ax = shapeA.x[i];
          const ay = shapeA.y[i];
          const az = shapeA.z[i];
          const ax1 = ax * cosYA + az * sinYA;
          const az1 = -ax * sinYA + az * cosYA;
          const ay2 = ay * cosXA - az1 * sinXA;
          const az2 = ay * sinXA + az1 * cosXA;
          const rxA = ax1 * cosZA - ay2 * sinZA;
          const ryA = ax1 * sinZA + ay2 * cosZA;

          const bx = shapeB.x[i];
          const by = shapeB.y[i];
          const bz = shapeB.z[i];
          const bx1 = bx * cosYB + bz * sinYB;
          const bz1 = -bx * sinYB + bz * cosYB;
          const by2 = by * cosXB - bz1 * sinXB;
          const bz2 = by * sinXB + bz1 * cosXB;
          const rxB = bx1 * cosZB - by2 * sinZB;
          const ryB = bx1 * sinZB + by2 * cosZB;

          const swirlPhase = i * 0.23 + animTime * 0.9;
          rx =
            lerp(rxA, rxB, workToMeExpandX) +
            (rxA * 0.14 + Math.sin(az2 * 2.4 + swirlPhase) * 0.06) *
              workToMeBloom;
          ry =
            lerp(ryA, ryB, workToMeUnfoldY) +
            Math.cos(ax * 2.2 + swirlPhase) * 0.08 * workToMeBloom;
          rz = lerp(az2, bz2, workToMeDepthT);
        } else {
          let lx = lerp(shapeA.x[i], shapeB.x[i], particleMorphT);
          let ly = lerp(shapeA.y[i], shapeB.y[i], particleMorphT);
          let lz = lerp(shapeA.z[i], shapeB.z[i], particleMorphT);

          // Subtle organic floating shimmer on the moh hand particles so it feels alive
          if (!isReduced && socialPresence > 0.05 && socialLogoFocus < 0.95) {
            const handWave = socialPresence * (1 - socialLogoFocus);
            lz += Math.sin(lx * 3.4 + ly * 2.2 + animTime * 1.5) * 0.055 * handWave;
            lx += Math.sin(ly * 3.1 + animTime * 1.2) * 0.014 * handWave;
            ly += Math.cos(lx * 2.9 + animTime * 1.1) * 0.014 * handWave;
          }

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

          rx = x1 * cosZ - y2 * sinZ;
          ry = x1 * sinZ + y2 * cosZ;
          rz = z2;
        }

        const perspective = cameraDistance / Math.max(0.85, cameraDistance - rz);
        const shapeScaleX = isSocialToContact
          ? baseScaleX * (1 - 0.68 * liquidAmt)
          : baseScaleX;
        const shapeScaleY = isSocialToContact
          ? baseScaleY * (1 - 0.68 * liquidAmt)
          : baseScaleY;
        let baseSx =
          (isSocialToContact ? liquidSpineX : pose.cx) +
          rx * shapeScaleX * perspective +
          liquidWaveX;
        let baseSy =
          (isSocialToContact ? liquidSpineY : pose.cy) +
          ry * shapeScaleY * perspective +
          liquidWaveY;

        // Me -> Social: tube scatters completely off-screen left & right out of sight, then sweeps inward into the hand
        if (isMeToSocial) {
          const hash = Math.sin(i * 12.9898) * 43758.5453;
          const rand = hash - Math.floor(hash);
          const verticalDrift =
            Math.sin(i * 0.43 + animTime * 1.6) * (height * 0.14);

          let side: number;
          if (frac <= meExitEnd) {
            side = baseSx >= poseA.cx ? 1 : -1;
          } else if (frac < socialEnterStart) {
            side = i % 2 === 0 ? 1 : -1;
          } else {
            const targetX = shapeB.x[i];
            side =
              Math.abs(targetX) > 0.03
                ? targetX >= 0
                  ? 1
                  : -1
                : i % 2 === 0
                  ? 1
                  : -1;
          }

          const offscreenX =
            side < 0
              ? -offscreenMargin - rand * offscreenSpread
              : width + offscreenMargin + rand * offscreenSpread;

          if (frac <= meExitEnd) {
            const exitTravel = Math.pow(meExitT, 0.72);
            baseSx = lerp(baseSx, offscreenX, exitTravel);
            baseSy +=
              ((baseSy - poseA.cy) * (0.45 + rand * 0.95) + verticalDrift) *
              exitTravel;
          } else if (frac < socialEnterStart) {
            baseSx = offscreenX;
          } else {
            baseSx = lerp(offscreenX, baseSx, socialEnterT);
            baseSy += verticalDrift * (1 - socialEnterT);
          }
        }

        let targetOffX = 0;
        let targetOffY = 0;
        let localBoost = 0;

        if (effectivePointerStrength > 0.01) {
          const toCursorX = smoothCursorX - baseSx;
          const toCursorY = smoothCursorY - baseSy;
          const distSq = toCursorX * toCursorX + toCursorY * toCursorY;

          if (distSq < attractRadiusSq && distSq > 0.01) {
            const dist = Math.sqrt(distSq);
            const falloff = 1 - dist / attractRadius;
            const rawHash = Math.sin(i * 12.9898) * 43758.5453;
            const particleRand = rawHash - Math.floor(rawHash);
            const particleResp = 0.68 + 0.52 * particleRand;

            // Cap pull below ~40% of distance so particles gently drift toward the cursor without collapsing or overshooting
            const pull =
              Math.min(maxPull, dist * 0.34) *
              falloff *
              falloff *
              particleResp *
              effectivePointerStrength;
            const invDist = 1 / dist;

            targetOffX = toCursorX * invDist * pull;
            targetOffY = toCursorY * invDist * pull;
            localBoost = falloff * Math.min(1, dist / 28) * 0.65;
          }
        }

        attractX[i] += (targetOffX - attractX[i]) * springFollow;
        attractY[i] += (targetOffY - attractY[i]) * springFollow;

        projX[i] = baseSx + attractX[i];
        projY[i] = baseSy + attractY[i];
        projDepth[i] = clamp01(
          (rz + 1.15) / 2.3 + liquidCrest * 0.38 * liquidAmt
        );
        const baseWeight = lerp(
          shapeA.weight[i],
          shapeB.weight[i],
          particleMorphT
        );
        projWeight[i] = lerp(baseWeight, liquidWeight, liquidAmt);
        projBoost[i] = localBoost;
      }

      // Clear full device-pixel backing buffer so fractional DPI scaling leaves zero bottom edge artifacts
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const useU =
        (isSocialToContact ? frac : effectiveMorphT) < 0.5
          ? shapeA.connectU
          : shapeB.connectU;
      const useV =
        (isSocialToContact ? frac : effectiveMorphT) < 0.5
          ? shapeA.connectV
          : shapeB.connectV;

      // Show crisp fold lines only on the Contact paper airplane
      const planeLineReveal = isSocialToContact
        ? smoothstep((frac - 0.76) / 0.22)
        : 1;
      const isMeOrContact =
        smoothstep(clamp01((clampedStage - 3.74) / 0.22)) * planeLineReveal;

      if (isMeOrContact > 0.01) {
        ctx.lineWidth = 0.6;
        for (let b = 0; b < MESH_BANDS.length; b++) {
          const band = MESH_BANDS[b];
          const lineAlpha =
            pose.opacity * 0.32 * band.alphaScale * isMeOrContact;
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

      // Render iridescent particle dots (sparsed cleanly in Social so logos stay crisp & airy)
      const extraDotFactor = isSocialToContact
        ? Math.max(1 - socialPresence, smoothstep(frac / 0.32))
        : 1 - socialPresence;
      const dotSizeBoost = 1 + socialPresence * 0.16;

      for (let b = 0; b < DOT_BANDS.length; b++) {
        const band = DOT_BANDS[b];
        const dotAlpha = pose.opacity * band.alphaScale;
        if (dotAlpha < 0.01) continue;

        ctx.beginPath();
        for (let i = 0; i < VERTEX_COUNT; i += SOCIAL_STEP) {
          const d = projDepth[i];
          if (d < band.minDepth || d >= band.maxDepth) continue;

          const x = projX[i];
          const y = projY[i];
          const radius =
            (0.9 + d * 1.12 + projBoost[i] * 0.7) *
            dotSizeBoost *
            Math.min(1.32, projWeight[i]);

          ctx.moveTo(x + radius, y);
          ctx.arc(x, y, radius, 0, Math.PI * 2);
        }
        ctx.fillStyle = `rgba(${band.rgb}, ${dotAlpha.toFixed(3)})`;
        ctx.fill();

        const extraAlpha = dotAlpha * extraDotFactor;
        if (extraAlpha >= 0.012) {
          ctx.beginPath();
          for (let i = 0; i < VERTEX_COUNT; i++) {
            if (i % SOCIAL_STEP === 0) continue;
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
          ctx.fillStyle = `rgba(${band.rgb}, ${extraAlpha.toFixed(3)})`;
          ctx.fill();
        }
      }

      // Stream of little particles trailing behind the paper plane as it condenses from liquid and hovers in Contact
      const planeStreamStrength =
        clampedStage >= 3.74
          ? smoothstep((clampedStage - 3.74) / 0.2)
          : 0;

      if (!isReduced && planeStreamStrength > 0.01) {
        const tailRow = (GRID_V - 1) * GRID_U;
        const tailCenterIdx = tailRow + Math.floor(GRID_U * 0.5);
        const tailLeftIdx = tailRow;
        const tailRightIdx = tailRow + GRID_U - 1;

        const anchors = [
          { x: projX[tailCenterIdx], y: projY[tailCenterIdx] },
          { x: projX[tailLeftIdx], y: projY[tailLeftIdx] },
          { x: projX[tailRightIdx], y: projY[tailRightIdx] },
        ];

        const flightBoost = isSocialToContact
          ? Math.sin(clamp01((frac - 0.68) / 0.32) * Math.PI)
          : 0;
        const baseLen = width < 720 ? 130 : 210;
        const streamLen = baseLen + flightBoost * (width < 720 ? 150 : 260);
        const streamCount = 110;

        for (let k = 0; k < streamCount; k++) {
          const anchor = anchors[k % 3];
          const phase = ((k / streamCount + animTime * 0.36) % 1 + 1) % 1;
          const dist = phase * streamLen;
          const wobble =
            Math.sin(phase * 8.5 + k * 1.37 - animTime * 2.4) *
            (3 + phase * 16);

          const px = anchor.x - dist;
          const py = anchor.y + dist * 0.14 + wobble;
          const radius = (1.85 - phase * 1.3) * (0.9 + (k % 3 === 0 ? 0.25 : 0));
          const alpha =
            pose.opacity *
            planeStreamStrength *
            Math.pow(1 - phase, 1.2) *
            0.92;

          if (alpha < 0.01 || radius <= 0.15) continue;

          const rgb = phase < 0.45 ? "54, 134, 242" : "136, 86, 228";
          ctx.fillStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(px, py, radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Sync Work anchor nodes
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
      cancelHandLoad();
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
