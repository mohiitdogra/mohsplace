import { useEffect, useState } from "react";
import { socialLinks } from "../../data/profile";
import type { SocialId } from "../../data/profile";
import "./Social.css";

function SocialIcon({ id }: { id: SocialId }) {
  if (id === "github") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true" className="social-svg">
        <path
          fill="currentColor"
          d="M12 .5C5.37.5 0 5.87 0 12.5c0 5.31 3.44 9.8 8.2 11.39.6.11.82-.26.82-.58 0-.28-.01-1.03-.02-2.02-3.34.73-4.04-1.61-4.04-1.61-.54-1.39-1.33-1.76-1.33-1.76-1.09-.74.08-.73.08-.73 1.2.09 1.84 1.24 1.84 1.24 1.07 1.84 2.81 1.31 3.5 1 .11-.78.42-1.31.76-1.61-2.66-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.12-.3-.54-1.52.12-3.18 0 0 1.01-.32 3.3 1.23a11.5 11.5 0 0 1 6.01 0c2.29-1.55 3.3-1.23 3.3-1.23.66 1.66.24 2.88.12 3.18.77.84 1.24 1.91 1.24 3.22 0 4.61-2.81 5.62-5.49 5.92.43.37.81 1.1.81 2.22 0 1.61-.01 2.9-.01 3.29 0 .32.22.7.82.58A12.01 12.01 0 0 0 24 12.5C24 5.87 18.63.5 12 .5Z"
        />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="social-svg">
      <rect
        x="2.5"
        y="2.5"
        width="19"
        height="19"
        rx="5.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
      />
      <circle
        cx="12"
        cy="12"
        r="4.3"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
      />
      <circle cx="17.3" cy="6.7" r="1.25" fill="currentColor" />
    </svg>
  );
}

export default function Social() {
  const [hoveredSocial, setHoveredSocial] = useState<SocialId | null>(null);

  useEffect(() => {
    if (hoveredSocial) {
      document.body.dataset.socialHover = hoveredSocial;
    } else {
      delete document.body.dataset.socialHover;
    }
    return () => {
      delete document.body.dataset.socialHover;
    };
  }, [hoveredSocial]);

  return (
    <section className="portfolio-section social-section" id="social">
      <div className="section-container social-layout">
        <div className="social-content">
          <p className="section-index">03 / SOCIAL</p>
          <h2 className="section-heading">
            SOCIAL<span>.</span>
          </h2>
          <p className="social-subtitle">
            Code, experiments, and everyday frames — hover a glass tube to form
            its mark.
          </p>

          <div className="social-tubes">
            {socialLinks.map((item) => {
              const isActive = hoveredSocial === item.id;
              return (
                <a
                  key={item.id}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`liquid-glass-tube water-ui ${
                    isActive ? "is-hovered" : ""
                  }`}
                  onMouseEnter={() => setHoveredSocial(item.id)}
                  onMouseLeave={() =>
                    setHoveredSocial((cur) => (cur === item.id ? null : cur))
                  }
                  onFocus={() => setHoveredSocial(item.id)}
                  onBlur={() =>
                    setHoveredSocial((cur) => (cur === item.id ? null : cur))
                  }
                  aria-label={`${item.platform} profile @${item.username}`}
                >
                  <span className="tube-icon-well" aria-hidden="true">
                    <SocialIcon id={item.id} />
                  </span>

                  <span className="tube-text">
                    <span className="tube-platform">{item.platform}</span>
                    <span className="tube-username">@{item.username}</span>
                  </span>

                  <span className="tube-arrow" aria-hidden="true">
                    ↗
                  </span>
                </a>
              );
            })}
          </div>
        </div>

        <div className="social-stage-space" aria-hidden="true" />
      </div>
    </section>
  );
}
