# mohsplace

A minimal, motion-led "white-room" personal portfolio for Mohit Dogra built with React 19, TypeScript, and Vite—featuring a scroll-driven HTML5 Canvas particle sculpture, SVG liquid-water UI distortion, controlled smooth scrolling, and interactive project previews.

**Repository:** https://github.com/mohiitdogra/mohsplace

---

## 1. Overview

**mohsplace** pairs a quiet, gallery-like architectural aesthetic (`#f4f4f3` white-room backdrop) with responsive, physics-inspired motion. As visitors scroll through the page, a full-viewport 3D-projected particle sculpture continuously morphs to match each section—from an interactive project mesh in **Work** to a flowing wave in **Me**, morphing brand emblems in **Social**, and a gliding paper airplane in **Contact**.

## 2. Core Features

- **Scroll-Driven 3D Particle Sculpture (`BackgroundSculpture`):** Full-screen HTML5 Canvas animation (`ErrorBoundary`-protected) that morphs smoothly across 5 continuous stages:
  1. **Hero (`#top`):** Organic rotating energy blob with pointer parallax and attraction.
  2. **Work (`#work`):** Expanded interactive mesh anchored to deployed project nodes.
  3. **Me (`#me`):** Undulating 3D particle wave behind bio and skill pills.
  4. **Social (`#social`):** Floating hand-logo geometry that morphs into the **GitHub** or **Instagram** emblem when hovering or focusing its glass tube link.
  5. **Contact (`#contact`):** Sweeping liquid transition condensing into a gliding paper airplane.
- **Dual Work Showcase (`Mesh` & `Grid` Views):** Toggle between exploring floating project nodes directly inside the mesh (hover or click/tap to pin a preview card) and a structured responsive card grid, bridged by an SVG `#work-morph-distortion` liquid-warp effect.
- **Controlled Smooth Scrolling (`useControlledScroll`):** Caps maximum scroll velocity across mouse wheel, keyboard (`PageUp`, `PageDown`, `Space`, `Home`, `End`), and navigation anchor clicks so section transitions and canvas morphs glide without abrupt jumps.
- **Zero-Idle-CPU SVG Water Distortion (`useWaterDistortion`):** Interactive `.water-ui` and `.nav-word` elements animate an SVG `feTurbulence` + `feDisplacementMap` ripple filter (`#water-distortion`) on hover/focus and sleep cleanly when inactive.
- **Custom Cursor & Glassmorphic UI:** Pointer-tracking `Cursor` component paired with frosted liquid-glass pills, project preview frames, and one-click email copying.
- **Reduced-Motion Accessibility:** Honors `prefers-reduced-motion: reduce` across controlled scrolling, canvas morphing, and SVG filter animations.

## 3. Showcased Work

Configured in `src/data/projects.ts`:

| # | Project | Category | Live Link |
| :--- | :--- | :--- | :--- |
| `01` | **Lokal Reads** | E-Commerce Web App | [lokalreads.runasp.net](http://lokalreads.runasp.net) |
| `02` | **Arcade Hub** | Interactive Web App | [thearcadehub.vercel.app](https://thearcadehub.vercel.app) |
| `03` | **OffDrop** | File Sharing Web App | [gooffdrop.vercel.app](https://gooffdrop.vercel.app) |

## 4. Tech Stack

| Layer | Technology |
| :--- | :--- |
| Framework | React 19 (`^19.0.0`) |
| Language | TypeScript (`~5.7.2`) |
| Build Tooling | Vite (`^6.2.0`), `@vitejs/plugin-react` |
| Graphics & Motion | HTML5 Canvas 2D, SVG Filters (`feTurbulence` / `feDisplacementMap`), `requestAnimationFrame` |
| Styling | Modular CSS with Custom Properties (`src/styles/variables.css`) |

## 5. Repository Structure

```text
mohsplace/
├── index.html                          # Document entry point & metadata
├── package.json                        # Scripts and React/TypeScript/Vite dependencies
├── tsconfig.json                       # Base TypeScript configuration
├── tsconfig.app.json                   # App TypeScript compiler settings
├── tsconfig.node.json                  # Vite config TypeScript settings
├── vite.config.ts                      # Vite configuration (base: "./")
├── public/
│   ├── images/mohlogo.png              # Brand mark & favicon
│   ├── previews/                       # Project preview screenshots (arcade-hub, lokal-reads, offdrop)
│   ├── moh-logo.png
│   └── moh-logo-dark.png
└── src/
    ├── main.tsx                        # React root mount (Cursor + App)
    ├── app/
    │   ├── App.tsx                     # Root composition (WhiteRoom, Navigation, sections)
    │   └── App.css
    ├── components/
    │   ├── Cursor/                     # Custom pointer-tracking cursor
    │   ├── Loader/                     # Loader component & styles
    │   └── Navigation/                 # Sticky header, brand logo & section links (WORK, ME, SOCIAL, CONTACT)
    ├── data/
    │   ├── profile.ts                  # Profile details, bio, email & social links
    │   ├── projects.ts                 # Selected Work project entries & preview metadata
    │   └── skills.ts                   # Skill groups rendered in the Me section
    ├── hooks/
    │   ├── useControlledScroll.ts      # Velocity-capped smooth scroll across wheel, keys & anchors
    │   ├── useMousePosition.ts         # Pointer coordinate tracking hook
    │   ├── useScrollProgress.ts        # Scroll progress helper hook
    │   └── useWaterDistortion.ts       # SVG feTurbulence / feDisplacementMap hover & focus animation
    ├── scenes/
    │   └── WhiteRoom/
    │       ├── WhiteRoom.tsx           # White-room backdrop, ErrorBoundary & SVG filter definitions
    │       ├── BackgroundSculpture.tsx # 5-stage scroll-driven Canvas 2D particle renderer
    │       ├── sculptureShapes.ts      # Parametric geometry generators (blobs, wave, logos, airplane)
    │       └── WhiteRoom.css
    ├── sections/
    │   ├── Hero/                       # Introduction & primary CTAs
    │   ├── Work/                       # Interactive Mesh/Grid project showcase & SqueezeCard previews
    │   ├── About/                      # 02 / ME section (bio, availability & skill pills)
    │   ├── Social/                     # 03 / SOCIAL section (hover-reactive GitHub & Instagram tubes)
    │   └── Contact/                    # 04 / CONTACT section (mailto link, Copy Email & footer)
    ├── styles/
    │   ├── globals.css                 # Shared global styles & liquid-glass utilities
    │   ├── reset.css                   # CSS reset
    │   ├── typography.css              # Editorial type scale
    │   └── variables.css               # Design tokens (ink, room wall, glass surfaces, spacing, fonts)
    └── types/
        └── index.ts                    # Shared TypeScript interfaces
```

## 6. Prerequisites

- **Node.js** (v18 or higher recommended) and **npm**

## 7. Local Development Setup

### Step 1: Clone the Repository

```bash
git clone https://github.com/mohiitdogra/mohsplace.git
cd mohsplace
```

### Step 2: Install Dependencies & Run Dev Server

```bash
npm install
npm run dev
```

`npm run dev` (or `npm start`) launches Vite with `--open` at `http://localhost:5173/`.

### Step 3: Type-Check & Build for Production

```bash
npm run build
```

Runs `tsc -b && vite build` and outputs the production bundle to `dist/`. You can preview the production build locally with:

```bash
npm run preview
```

## 8. Customizing Portfolio Content

- **Projects (`src/data/projects.ts`):** Add or edit entries in the `projects` array (and place preview screenshots in `public/previews/`). The Mesh nodes, Grid layout, and project counters adapt automatically.
- **Profile & Socials (`src/data/profile.ts`):** Update `portfolioProfile` (name, role, headline, bio, email) and `socialLinks`.
- **Skills (`src/data/skills.ts`):** Update `skillGroups` to customize the categories and pills shown in the **ME** section.
- **Design Tokens (`src/styles/variables.css`):** Adjust `--color-ink`, `--color-room-wall`, `--surface-glass`, typography, and spacing variables.

## 9. Deployment

`vite.config.ts` sets `base: "./"` for portable static hosting. Build the project with `npm run build` and deploy the `dist/` directory to any static host such as **Vercel**, **Netlify**, or **GitHub Pages**.
