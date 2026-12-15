import type { PortfolioProject } from "../types";

/**
 * Add new projects to this array to automatically display them in the Selected Work section.
 * The grid layout, numbering, and optional category filters adapt to any number of projects.
 */
export const projects: PortfolioProject[] = [
  {
    id: "lokal-reads",
    title: "Lokal Reads",
    category: "E-Commerce Web App",
    year: "Live",
    href: "http://lokalreads.runasp.net",
    domain: "lokalreads.runasp.net",
    image: "./previews/lokal-reads.png",
    description:
      "An online bookstore platform for discovering stories across genres, featuring book search, featured collections, cart management, and order tracking.",
    tags: ["ASP.NET", "E-Commerce", "Bootstrap", "Full-Stack"],
    preview: {
      headline: "Good Books. Brighter Days.",
      subline: "Bookstore catalog, cart & order flow",
      variant: "editorial",
    },
  },
  {
    id: "arcade-hub",
    title: "Arcade Hub",
    category: "Interactive Web App",
    year: "Live",
    href: "https://thearcadehub.vercel.app",
    domain: "thearcadehub.vercel.app",
    image: "./previews/arcade-hub.png",
    description:
      "A browser-based gaming playground combining retro arcade titles and brain games with leaderboards, player accounts, and customizable audio themes.",
    tags: ["Web Games", "Interactive UI", "Leaderboards", "Vercel"],
    preview: {
      headline: "Retro Soul. Modern Play.",
      subline: "Retro & brain games · High score library",
      variant: "arcade",
    },
  },
  {
    id: "offdrop",
    title: "OffDrop",
    category: "File Sharing Web App",
    year: "Live",
    href: "https://gooffdrop.vercel.app",
    domain: "gooffdrop.vercel.app",
    image: "./previews/offdrop.png",
    description:
      "An ephemeral, consent-gated file sharing app where files land in a sealed bundle inside the recipient's review box and unlock only after explicit acceptance.",
    tags: ["React", "Tailwind CSS", "Consent Gate", "Vercel"],
    preview: {
      headline: "Ephemeral, consent-gated file drops.",
      subline: "Sealed bundles · Consent Gate review",
      variant: "minimal",
    },
  },
];
