import { useEffect, useRef, useState } from "react";
import { projects } from "../../data/projects";
import type { PortfolioProject } from "../../types";
import "./Work.css";

type WorkViewMode = "blob" | "grid";
type GridPhase = "hidden" | "visible" | "distorting";

function getDisplayDomain(href: string, domain?: string): string {
  if (domain) return domain;
  try {
    return new URL(href).hostname;
  } catch {
    return href.replace(/^https?:\/\//, "").split("/")[0] || href;
  }
}

type ThumbnailProps = {
  project: PortfolioProject;
  index: number;
  showClose?: boolean;
  onClose?: () => void;
};

function ProjectThumbnail({
  project,
  index,
  showClose = false,
  onClose,
}: ThumbnailProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const displayDomain = getDisplayDomain(project.href, project.domain);
  const showImage = Boolean(project.image) && !imageFailed;
  const variant = project.preview?.variant ?? "minimal";
  const indexLabel = String(index + 1).padStart(2, "0");

  return (
    <div className="squeeze-thumb">
      <div className="squeeze-chrome" aria-hidden="true">
        <span className="squeeze-dots">
          <i />
          <i />
          <i />
        </span>
        <span className="squeeze-domain">{displayDomain}</span>
        {showClose && onClose && (
          <button
            type="button"
            className="squeeze-close liquid-glass"
            onClick={(event) => {
              event.stopPropagation();
              onClose();
            }}
            aria-label={`Close ${project.title} preview`}
          >
            <span>×</span>
          </button>
        )}
      </div>

      {showImage ? (
        <img
          src={project.image}
          alt={`${project.title} website preview`}
          loading="lazy"
          onError={() => setImageFailed(true)}
        />
      ) : (
        <div className={`squeeze-fallback squeeze-fallback--${variant}`}>
          <span>{indexLabel}</span>
          <p>{project.preview?.headline ?? project.title}</p>
        </div>
      )}
    </div>
  );
}

type NodeCardProps = {
  project: PortfolioProject;
  index: number;
  isOpen: boolean;
  isPinned: boolean;
  onClose: () => void;
};

function SqueezeCard({
  project,
  index,
  isOpen,
  isPinned,
  onClose,
}: NodeCardProps) {
  return (
    <div
      className={`node-squeeze-card ${isOpen ? "is-open" : ""}`}
      role="dialog"
      aria-label={`${project.title} preview`}
      aria-hidden={!isOpen}
    >
      <div className="squeeze-inner">
        <ProjectThumbnail
          project={project}
          index={index}
          showClose={isPinned}
          onClose={onClose}
        />

        <div className="squeeze-body">
          <div className="squeeze-info">
            <span className="squeeze-category">{project.category}</span>
            <h3 className="squeeze-title">{project.title}</h3>
          </div>

          <a
            className="squeeze-visit liquid-glass liquid-glass--dark water-ui"
            href={project.href}
            target="_blank"
            rel="noopener noreferrer"
            tabIndex={isOpen ? 0 : -1}
          >
            <span>Visit Site</span>
            <span aria-hidden="true">↗</span>
          </a>
        </div>
      </div>
    </div>
  );
}

type GridCardProps = {
  project: PortfolioProject;
  index: number;
};

function GridProjectCard({ project, index }: GridCardProps) {
  const indexLabel = String(index + 1).padStart(2, "0");
  const displayDomain = getDisplayDomain(project.href, project.domain);

  return (
    <article
      className="work-grid-card"
      style={{ "--card-index": index } as React.CSSProperties}
    >
      <a
        className="work-grid-thumb-link water-ui"
        href={project.href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Open ${project.title} live website`}
      >
        <ProjectThumbnail project={project} index={index} />
      </a>

      <div className="work-grid-body">
        <div className="work-grid-meta">
          <span className="work-grid-category">
            {indexLabel} / {project.category}
          </span>
          {project.year && <span className="work-grid-status">{project.year}</span>}
        </div>

        <h3 className="work-grid-title">
          <a
            className="work-grid-title-link water-ui"
            href={project.href}
            target="_blank"
            rel="noopener noreferrer"
          >
            <span>{project.title}</span>
            <span aria-hidden="true">↗</span>
          </a>
        </h3>

        <p className="work-grid-description">{project.description}</p>

        {project.tags && project.tags.length > 0 && (
          <ul className="work-grid-tags" aria-label={`${project.title} technologies`}>
            {project.tags.map((tag) => (
              <li className="work-grid-tag" key={tag}>
                {tag}
              </li>
            ))}
          </ul>
        )}

        <div className="work-grid-footer">
          <span className="work-grid-url">{displayDomain}</span>
          <a
            className="squeeze-visit liquid-glass liquid-glass--dark water-ui"
            href={project.href}
            target="_blank"
            rel="noopener noreferrer"
          >
            <span>Visit Site</span>
            <span aria-hidden="true">↗</span>
          </a>
        </div>
      </div>
    </article>
  );
}

export default function Work() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const morphDisplaceRef = useRef<SVGFEDisplacementMapElement | null>(null);
  const morphTimerRef = useRef<number | null>(null);

  const [viewMode, setViewMode] = useState<WorkViewMode>("blob");
  const [gridPhase, setGridPhase] = useState<GridPhase>("hidden");
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [pinnedId, setPinnedId] = useState<string | null>(null);

  const activeId = viewMode === "blob" ? hoveredId ?? pinnedId : null;

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) {
          setPinnedId(null);
          setHoveredId(null);
        }
      },
      { threshold: 0.08 }
    );

    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    document.body.dataset.workView = viewMode;
    return () => {
      delete document.body.dataset.workView;
    };
  }, [viewMode]);

  useEffect(() => {
    document.body.dataset.workHover = activeId ? "true" : "false";
    return () => {
      delete document.body.dataset.workHover;
    };
  }, [activeId]);

  useEffect(() => {
    if (!pinnedId) return;

    const handleOutsideClick = (event: PointerEvent) => {
      const target = event.target as Element | null;
      if (!target?.closest(".work-node")) {
        setPinnedId(null);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setPinnedId(null);
        setHoveredId(null);
      }
    };

    document.addEventListener("pointerdown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("pointerdown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [pinnedId]);

  // Animate the dedicated SVG liquid-warp filter when distorting Grid back into Blob
  useEffect(() => {
    if (gridPhase !== "distorting") {
      morphDisplaceRef.current?.setAttribute("scale", "0");
      return;
    }

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (reducedMotion) return;

    let frameId = 0;
    const start = performance.now();
    const duration = 380;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const scale = Math.sin(progress * Math.PI * 0.85) * 32;
      morphDisplaceRef.current?.setAttribute("scale", scale.toFixed(1));
      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [gridPhase]);

  useEffect(() => {
    return () => {
      if (morphTimerRef.current !== null) {
        window.clearTimeout(morphTimerRef.current);
      }
    };
  }, []);

  const handleToggleView = (nextMode?: WorkViewMode) => {
    const target = nextMode ?? (viewMode === "blob" ? "grid" : "blob");
    if (target === viewMode) return;

    if (morphTimerRef.current !== null) {
      window.clearTimeout(morphTimerRef.current);
      morphTimerRef.current = null;
    }

    setHoveredId(null);
    setPinnedId(null);

    if (target === "grid") {
      setViewMode("grid");
      setGridPhase("visible");
      return;
    }

    // Switching back from Grid -> Blob: distort grid cards while mesh expands back out
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    setViewMode("blob");

    if (reducedMotion) {
      setGridPhase("hidden");
      return;
    }

    setGridPhase("distorting");
    morphTimerRef.current = window.setTimeout(() => {
      setGridPhase("hidden");
      morphTimerRef.current = null;
    }, 380);
  };

  const activeProjectIndex = projects.findIndex(
    (project) => project.id === activeId
  );
  const activeProject =
    activeProjectIndex >= 0 ? projects[activeProjectIndex] : null;

  const gridLayoutMode =
    projects.length === 1
      ? "single"
      : projects.length === 3
        ? "three"
        : projects.length >= 5
          ? "gallery"
          : "two";

  return (
    <section
      ref={sectionRef}
      className={`portfolio-section work-section work-section--${viewMode}`}
      id="work"
    >
      <svg className="work-morph-svg" aria-hidden="true" focusable="false">
        <filter
          id="work-morph-distortion"
          x="-20%"
          y="-20%"
          width="140%"
          height="140%"
        >
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.018 0.032"
            numOctaves="2"
            seed="14"
            result="noise"
          />
          <feDisplacementMap
            ref={morphDisplaceRef}
            in="SourceGraphic"
            in2="noise"
            scale="0"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </svg>

      <div className="section-container work-header-wrap">
        <div className="work-header">
          <div>
            <p className="section-index">01 / SELECTED WORK</p>
            <h2 className="section-heading">
              WORK<span>.</span>
            </h2>
          </div>

          <div className="work-meta">
            <div
              className={`work-view-toggle liquid-glass water-ui ${viewMode === "grid" ? "is-grid" : ""}`}
              role="group"
              aria-label="Work display mode"
            >
              <span className="toggle-pill-indicator" aria-hidden="true" />
              <button
                type="button"
                className={`toggle-option ${viewMode === "blob" ? "is-active" : ""}`}
                aria-pressed={viewMode === "blob"}
                onClick={() => handleToggleView("blob")}
              >
                Mesh
              </button>
              <button
                type="button"
                className={`toggle-option ${viewMode === "grid" ? "is-active" : ""}`}
                aria-pressed={viewMode === "grid"}
                onClick={() => handleToggleView("grid")}
              >
                Grid
              </button>
            </div>

            <p className="work-count">
              {String(projects.length).padStart(2, "0")}{" "}
              {projects.length === 1 ? "DEPLOYED PROJECT" : "DEPLOYED PROJECTS"}
            </p>
            <p className="work-hint">
              {viewMode === "blob"
                ? "HOVER OR TAP A HIGHLIGHTED NODE TO PREVIEW"
                : "SWITCH TO MESH TO EXPLORE INSIDE THE BLOB"}
            </p>
          </div>
        </div>
      </div>

      <div
        className={`work-nodes-stage ${viewMode === "grid" ? "is-collapsed" : ""}`}
        aria-label="Interactive project mesh nodes"
      >
        {projects.map((project, index) => {
          const isOpen = activeId === project.id;
          const isPinned = pinnedId === project.id;
          const indexLabel = String(index + 1).padStart(2, "0");

          return (
            <div
              key={project.id}
              data-project-node={project.id}
              className={`work-node ${isOpen ? "is-active" : ""}`}
              onMouseEnter={() => {
                if (viewMode === "blob") setHoveredId(project.id);
              }}
              onMouseLeave={() =>
                setHoveredId((current) =>
                  current === project.id ? null : current
                )
              }
            >
              <button
                type="button"
                className="work-node-trigger"
                aria-expanded={isOpen}
                aria-label={`${project.title} — ${project.category}`}
                tabIndex={viewMode === "blob" ? 0 : -1}
                onClick={() =>
                  setPinnedId((current) =>
                    current === project.id ? null : project.id
                  )
                }
                onFocus={() => {
                  if (viewMode === "blob") setHoveredId(project.id);
                }}
                onBlur={() =>
                  setHoveredId((current) =>
                    current === project.id ? null : current
                  )
                }
              >
                <span className="node-floating-label">
                  <span className="node-index">{indexLabel}</span>
                  <span>{project.title}</span>
                </span>

                <span className="node-point" aria-hidden="true">
                  <span className="node-point-ring" />
                  <span className="node-point-core" />
                </span>
              </button>

              <span className="node-tether" aria-hidden="true" />

              <SqueezeCard
                project={project}
                index={index}
                isOpen={isOpen}
                isPinned={isPinned}
                onClose={() => {
                  setPinnedId(null);
                  setHoveredId(null);
                }}
              />
            </div>
          );
        })}
      </div>

      {gridPhase !== "hidden" && (
        <div className="section-container work-grid-wrap">
          <div
            className={`work-grid work-grid--${gridLayoutMode} ${
              gridPhase === "distorting" ? "is-distorting" : "is-entering"
            }`}
          >
            {projects.map((project, index) => (
              <GridProjectCard key={project.id} project={project} index={index} />
            ))}
          </div>
        </div>
      )}

      {viewMode === "blob" && activeProject && (
        <div className="mobile-squeeze-wrap">
          <SqueezeCard
            project={activeProject}
            index={activeProjectIndex}
            isOpen={Boolean(activeProject)}
            isPinned={true}
            onClose={() => {
              setPinnedId(null);
              setHoveredId(null);
            }}
          />
        </div>
      )}
    </section>
  );
}
