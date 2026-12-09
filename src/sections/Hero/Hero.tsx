import { portfolioProfile } from "../../data/profile";
import "./Hero.css";

export default function Hero() {
  return (
    <section className="portfolio-home" id="top" aria-label="Mohsplace introduction">
      <div className="section-container hero-inner">
        <p className="hero-eyebrow">{portfolioProfile.role}</p>

        <h1 className="hero-title">
          {portfolioProfile.name}
          <span>.</span>
        </h1>

        <p className="hero-subtitle">{portfolioProfile.headline}</p>

        <div className="hero-actions">
          <a
            className="hero-cta hero-cta-primary liquid-glass liquid-glass--dark water-ui"
            href="#work"
          >
            <span>View Selected Work</span>
            <span aria-hidden="true">↓</span>
          </a>
          <a
            className="hero-cta hero-cta-secondary liquid-glass water-ui"
            href="#contact"
          >
            <span>Get in Touch</span>
          </a>
        </div>
      </div>

      <div className="home-caption" aria-hidden="true">
        <span>MOHSPLACE — DIGITAL SPACE</span>
        <span>SCROLL TO EXPLORE</span>
      </div>
    </section>
  );
}
