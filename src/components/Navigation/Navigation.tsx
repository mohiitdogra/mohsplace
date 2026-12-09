import type { CSSProperties } from "react";
import { navigationItems } from "./navigation.config";
import "./Navigation.css";

export default function Navigation() {
  return (
    <header className="site-header">
      <div className="site-header-inner">
        <a className="brand-mark water-ui" href="#top" aria-label="Mohsplace home">
          <img
            className="brand-logo"
            src="./images/mohlogo.png"
            alt="mohsplace logo"
          />
        </a>

        <nav className="central-nav" aria-label="Main navigation">
          {navigationItems.map((item, index) => (
            <a
              className="nav-word"
              href={item.href}
              key={item.label}
              style={{ "--item-index": index } as CSSProperties}
            >
              <span>{item.label}</span>
            </a>
          ))}
        </nav>
      </div>
    </header>
  );
}
