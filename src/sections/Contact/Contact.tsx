import { useState } from "react";
import { portfolioProfile } from "../../data/profile";
import "./Contact.css";

export default function Contact() {
  const [copied, setCopied] = useState(false);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(portfolioProfile.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section className="portfolio-section contact-section" id="contact">
      <div className="section-container contact-inner">
        <div className="contact-layout">
          <div className="contact-content">
            <p className="section-index">04 / START A CONVERSATION</p>
            <h2 className="section-heading">
              CONTACT<span>.</span>
            </h2>

            <p className="contact-prompt">
              Have a project, idea, or collaboration in mind? Reach out directly.
            </p>

            <div className="contact-actions">
              <a
                className="email-link water-ui"
                href={`mailto:${portfolioProfile.email}`}
              >
                {portfolioProfile.email}
              </a>

              <button
                type="button"
                className="copy-email-btn liquid-glass water-ui"
                onClick={handleCopyEmail}
              >
                <span>{copied ? "Copied" : "Copy Email"}</span>
              </button>
            </div>
          </div>

          <div className="contact-stage-space" aria-hidden="true" />
        </div>

        <footer className="site-footer">
          <span>{portfolioProfile.name.toUpperCase()}</span>
          <span>MOHSPLACE · {new Date().getFullYear()}</span>
        </footer>
      </div>
    </section>
  );
}
