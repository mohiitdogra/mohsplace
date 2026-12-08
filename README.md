# mohsplace

A minimal, motion-led personal portfolio built with React, Vite and TypeScript.

## Run locally

```bash
npm install
npm start
```

The development server runs at `http://localhost:5173/`.

## Project structure

- `src/app` — application composition and page-level layout
- `src/components` — reusable interface components
- `src/scenes` — visual environments, including the white room
- `src/sections` — WORK, ME and CONTACT page sections
- `src/animations` — isolated animation setup and timelines
- `src/hooks` — reusable React hooks
- `src/data` — portfolio content and profile data
- `src/styles` — global reset, design tokens and typography
- `src/types` — shared TypeScript types
- `public` — static assets such as fonts, images and the resume

Keep component-specific styles beside their components. Keep shared design tokens in `src/styles/variables.css`. Animation logic belongs in `src/animations`, not inside large JSX components.
